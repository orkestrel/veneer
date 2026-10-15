import type { FormSubmission } from '@orkestrel/form'
import type { VeneerInterface } from '@src/browser'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { Form } from '@orkestrel/form'
import { Workspace, createWorkspace } from '@orkestrel/workspace'
import { createVeneer, createBootstrapPlugins } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	clickAccessible,
	describeTree,
	matchesColor,
	mount,
	pressKeys,
	readContrast,
	readPerception,
	readStyle,
	readToken,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { Documents } from '../../../app/browser/Documents.js'
import { DOCUMENT_SEEDS } from '../../../app/browser/constants.js'
import { adoptSheet } from '../../setupStyles.js'
import { DOCUMENT_WIDTHS, collectTabStops, recordBlockSizes } from '../../setupBrowser.js'

let documents: Documents | undefined
let host: HTMLElement | undefined
let sheet: ReturnType<typeof adoptSheet> | undefined
let scope: VeneerInterface | undefined

beforeEach(() => {
	sheet = adoptSheet(bootstrapSheet + stylesSheet)
	host = mount(document.createElement('section'))
	host.className = 'p-3'
	documents = new Documents(host)
	scope = createVeneer(host, { plugins: createBootstrapPlugins() })
})

afterEach(() => {
	documents?.destroy()
	scope?.destroy()
	host?.remove()
	sheet?.release()
	documents = undefined
	host = undefined
	sheet = undefined
	scope = undefined
})

describe('Documents', () => {
	it('loads actual Workspace core and Form with readable saved session seeds', async () => {
		const composition = requireValue(documents)
		const workspace = requireValue(composition.workspace)
		expect(workspace).toBeInstanceOf(Workspace)
		expect(composition.document).toBeInstanceOf(Form)
		expect(workspace.id).toBe('showcase-documents')
		expect(workspace.files().map((file) => file.path)).toEqual([
			'release-notes.txt',
			'accessibility-checklist.txt',
			'handoff.txt',
		])
		expect(
			page.getByRole('textbox', { name: 'Document text', exact: true }).element(),
		).toHaveProperty('value', DOCUMENT_SEEDS['release-notes.txt'])
		await clickAccessible('button', 'accessibility-checklist.txt')
		expect(composition.selected).toBe('accessibility-checklist.txt')
		expect(composition.document?.values.text).toContain('Check keyboard focus')
		expect(composition.document?.dirty).toBe(false)
		expect(document.activeElement?.id).toBe('documents-text')
		const heading = page
			.getByRole('heading', { name: 'accessibility-checklist.txt', exact: true })
			.element()
		const pill = requireValue(heading.nextElementSibling)
		expect(pill.textContent).toBe('Saved')
		expect(pill.classList.contains('bg-success-subtle')).toBe(true)
		expect(pill.classList.contains('text-success-emphasis')).toBe(true)
		const newButton = page.getByRole('button', { name: 'New', exact: true }).element()
		expect(newButton.previousElementSibling).toBe(
			page.getByRole('heading', { name: 'Documents', exact: true }).element(),
		)
		expect(newButton.classList.contains('btn-secondary')).toBe(true)
		for (const name of ['Rename', 'Remove'])
			expect(
				page.getByRole('button', { name, exact: true }).element().classList.contains('btn-link'),
			).toBe(true)
		const save = page.getByRole('button', { name: 'Save', exact: true }).element()
		const discard = page.getByRole('button', { name: 'Discard', exact: true }).element()
		const status = page.getByRole('status', { name: 'Workspace status', exact: true }).element()
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
		expect(save.parentElement).toBe(discard.parentElement)
		expect(status.getBoundingClientRect().top).toBeGreaterThanOrEqual(
			save.getBoundingClientRect().bottom,
		)
		expect(status.getBoundingClientRect().bottom).toBeLessThan(editor.getBoundingClientRect().top)
		expect(
			page
				.getByRole('group', { name: 'Documents', exact: true })
				.element()
				.classList.contains('list-group'),
		).toBe(true)
	})

	it('lists the documents as one labelled group of buttons that press, and not as a navigation landmark', async () => {
		const readTree = (): readonly string[] =>
			describeTree(requireValue(host))
				.split('\n')
				.map((line) => line.trim())
		expect(readTree()).toContain('group "Documents"')
		expect(readTree()).toContain('button "release-notes.txt" [pressed=true]')
		expect(readTree()).toContain('button "accessibility-checklist.txt" [pressed=false]')
		expect(readTree().filter((line) => line.startsWith('navigation'))).toStrictEqual([])
		expect(
			requireValue(host).querySelectorAll('[data-documents-list] [aria-current]'),
		).toHaveLength(0)
		await clickAccessible('button', 'accessibility-checklist.txt')
		expect(readTree()).toContain('button "release-notes.txt" [pressed=false]')
		expect(readTree()).toContain('button "accessibility-checklist.txt" [pressed=true]')
		// Control: the reading names a navigation landmark when one is planted.
		const planted = document.createElement('nav')
		planted.setAttribute('aria-label', 'Planted')
		requireValue(host).append(planted)
		try {
			expect(readTree()).toContain('navigation "Planted"')
		} finally {
			planted.remove()
		}
	})

	it('acknowledges exact receipts repeatedly and discards to the accepted baseline, including empty text', async () => {
		const composition = requireValue(documents)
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
		expect(form.values.text).toBe('Second accepted text')
		expect(form.baseline.text).toBe('Second accepted text')
		expect(form.dirty).toBe(false)
		await editor.fill('')
		await clickAccessible('button', 'Save')
		expect(composition.workspace?.read('release-notes.txt')).toBe('')
		expect(form.dirty).toBe(false)
		await editor.fill('Temporary')
		await clickAccessible('button', 'Discard')
		expect(editor.element()).toHaveProperty('value', '')
		expect(form.dirty).toBe(false)
		expect(form.status).toBe('editing')
	})

	it('refuses dirty and pending replacement actions and retains the selected draft', async () => {
		const composition = requireValue(documents)
		const form = requireValue(composition.document)
		await page.getByRole('textbox', { name: 'Document text', exact: true }).fill('Draft still here')
		const pill = requireValue(
			page.getByRole('heading', { name: 'release-notes.txt', exact: true }).element()
				.nextElementSibling,
		)
		expect(pill.textContent).toBe('Unsaved')
		expect(pill.classList.contains('bg-warning-subtle')).toBe(true)
		expect(pill.classList.contains('text-warning-emphasis')).toBe(true)
		expect(pill.classList.contains('bg-success-subtle')).toBe(false)
		for (const name of ['New', 'Rename', 'Remove', 'handoff.txt']) {
			const button = page.getByRole('button', { name, exact: true }).element()
			expect(button).toHaveProperty('disabled', true)
			if (button instanceof HTMLButtonElement) button.click()
		}
		expect(composition.selected).toBe('release-notes.txt')
		expect(form.values.text).toBe('Draft still here')
		expect(readPerception('Workspace status')).toBe(
			'Unsaved changes. Save or Discard before choosing, creating, renaming, or removing another document.',
		)
		await clickAccessible('button', 'Discard')
		const prepared = form.prepare()
		if (!prepared.success) throw new Error('Expected a valid document receipt')
		expect(pill.textContent).toBe('Saving')
		expect(pill.classList.contains('bg-secondary-subtle')).toBe(true)
		expect(pill.classList.contains('text-secondary-emphasis')).toBe(true)
		expect(pill.classList.contains('bg-warning-subtle')).toBe(false)
		expect(page.getByRole('button', { name: 'New', exact: true }).element()).toHaveProperty(
			'disabled',
			true,
		)
		form.abort(prepared.value)
		expect(pill.textContent).toBe('Saved')
		expect(pill.classList.contains('bg-success-subtle')).toBe(true)
		expect(pill.classList.contains('bg-secondary-subtle')).toBe(false)
		expect(page.getByRole('button', { name: 'New', exact: true }).element()).toHaveProperty(
			'disabled',
			false,
		)
		await clickAccessible('button', 'handoff.txt')
		expect(composition.selected).toBe('handoff.txt')
	})

	it('preserves the draft and baseline after a refused saved receipt and retries with actual Workspace', async () => {
		const composition = requireValue(documents)
		const workspace = requireValue(composition.workspace)
		const form = requireValue(composition.document)
		const baseline = form.baseline.text
		workspace.emitter.once('write', (file) => workspace.remove(file.path))
		await page.getByRole('textbox', { name: 'Document text', exact: true }).fill('Retry this text')
		await clickAccessible('button', 'Save')
		expect(form.values.text).toBe('Retry this text')
		expect(form.baseline.text).toBe(baseline)
		expect(form.dirty).toBe(true)
		expect(form.pending).toBeUndefined()
		expect(readPerception('Workspace status')).toContain('could not be saved')
		const status = page.getByRole('status', { name: 'Workspace status', exact: true }).element()
		expect(status.classList.contains('alert-danger')).toBe(true)
		expect(status.firstElementChild?.classList.contains('bi-exclamation-octagon-fill')).toBe(true)
		expect(status.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
		// A failure paints as a danger alert whose text reads at 4.5:1 on its own surface, and the
		// failed draft stays savable, so Save keeps its place beside the sentence.
		expect(
			matchesColor(
				readStyle(status, 'background-color'),
				readToken(status, '--bs-danger-bg-subtle'),
			),
		).toBe(true)
		expect(readContrast(status, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
		expect(
			page.getByRole('button', { name: 'Save', exact: true }).element().hasAttribute('disabled'),
		).toBe(false)
		expect(
			page.getByRole('textbox', { name: 'Document text', exact: true }).element(),
		).toHaveProperty('disabled', false)
		expect(page.getByRole('button', { name: 'New', exact: true }).element()).toHaveProperty(
			'disabled',
			true,
		)
		workspace.write('release-notes.txt', typeof baseline === 'string' ? baseline : '')
		await clickAccessible('button', 'Save')
		expect(workspace.read('release-notes.txt')).toBe('Retry this text')
		expect(form.baseline.text).toBe('Retry this text')
		expect(form.dirty).toBe(false)
		expect(status.classList.contains('alert-danger')).toBe(false)
		expect(status.children).toHaveLength(0)
		expect(matchesColor(readStyle(status, 'background-color'), 'rgba(0, 0, 0, 0)')).toBe(true)
	})

	it('disables Save and Discard while the draft matches the saved text and moves focus to the text before the focused one goes inactive', async () => {
		const save = page.getByRole('button', { name: 'Save', exact: true }).element()
		const discard = page.getByRole('button', { name: 'Discard', exact: true }).element()
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
		// Control: a draft that differs from the saved text leaves both actions with something to do.
		await editor.fill('A draft that differs')
		expect([save, discard].map((button) => button.hasAttribute('disabled'))).toEqual([false, false])
		await clickAccessible('button', 'Save')
		expect([save, discard].map((button) => button.hasAttribute('disabled'))).toEqual([true, true])
		expect(document.activeElement).toBe(editor.element())
		await editor.fill('Another draft')
		await clickAccessible('button', 'Discard')
		expect([save, discard].map((button) => button.hasAttribute('disabled'))).toEqual([true, true])
		expect(document.activeElement).toBe(editor.element())
	})

	it('shows Save and Discard as inactive when the draft is clean at open', () => {
		expect(
			['Save', 'Discard'].map((name) =>
				page.getByRole('button', { name, exact: true }).element().hasAttribute('disabled'),
			),
		).toEqual([true, true])
	})

	it('dims the document rows it withholds beside the selected row, so a withheld row reads as inactive', async () => {
		const names = ['release-notes.txt', 'accessibility-checklist.txt', 'handoff.txt']
		expect(
			names.map((name) =>
				readStyle(page.getByRole('button', { name, exact: true }).element(), 'opacity'),
			),
		).toEqual(['1', '1', '1'])
		await page.getByRole('textbox', { name: 'Document text', exact: true }).fill('Draft still here')
		expect(page.getByRole('button', { name: 'handoff.txt', exact: true }).element()).toHaveProperty(
			'disabled',
			true,
		)
		expect(
			names.map((name) =>
				readStyle(page.getByRole('button', { name, exact: true }).element(), 'opacity'),
			),
		).toEqual(['1', '0.5', '0.5'])
		await clickAccessible('button', 'Discard')
		expect(
			names.map((name) =>
				readStyle(page.getByRole('button', { name, exact: true }).element(), 'opacity'),
			),
		).toEqual(['1', '1', '1'])
	})

	it('keeps Clear in place while the results sentence changes between one line and two', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 844)
			const search = page.getByRole('searchbox', { name: 'Find in saved text', exact: true })
			const results = page
				.getByRole('status', { name: 'Document search results', exact: true })
				.element()
			const clear = requireValue(results.nextElementSibling)
			const row = requireValue(results.parentElement)
			await search.fill('keyboard focus')
			const lines = results.getBoundingClientRect().height
			const rest = clear.getBoundingClientRect().top - row.getBoundingClientRect().top
			await search.fill('no such text anywhere')
			expect(readPerception('Document search results')).toContain('No saved text matches')
			// Control: the sentence now wraps onto a second line, which moved a centred Clear.
			expect(results.getBoundingClientRect().height).toBeGreaterThan(lines)
			expect(clear.getBoundingClientRect().top - row.getBoundingClientRect().top).toBeCloseTo(
				rest,
				1,
			)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('edits a handed store as found and leaves it to its caller, beside the seeded store it creates and releases', () => {
		const composition = requireValue(documents)
		const own = requireValue(composition.workspace)
		expect(own.files().map((file) => file.path)).toEqual(Object.keys(DOCUMENT_SEEDS))
		composition.destroy()
		// Control: the store the screen created is cleared and released with it.
		expect(own.count).toBe(0)
		expect(own.emitter.destroyed).toBe(true)
		const workspace = createWorkspace({ id: 'handed-documents' })
		workspace.write({ 'release-notes.txt': 'Handed text' })
		const handed = new Documents(requireValue(host), { workspace })
		try {
			expect(handed.workspace).toBe(workspace)
			expect(workspace.files().map((file) => file.path)).toEqual(['release-notes.txt'])
			expect(
				page.getByRole('textbox', { name: 'Document text', exact: true }).element(),
			).toHaveProperty('value', 'Handed text')
			handed.destroy()
			expect(workspace.read('release-notes.txt')).toBe('Handed text')
			expect(workspace.emitter.destroyed).toBe(false)
		} finally {
			handed.destroy()
			workspace.destroy()
		}
	})

	it('keeps edits made during a synchronous Workspace write dirty against the submitted receipt', async () => {
		const composition = requireValue(documents)
		const workspace = requireValue(composition.workspace)
		const form = requireValue(composition.document)
		workspace.emitter.once('write', () => form.fill('text', 'Later edit'))
		await page.getByRole('textbox', { name: 'Document text', exact: true }).fill('Submitted text')
		await clickAccessible('button', 'Save')
		expect(workspace.read('release-notes.txt')).toBe('Submitted text')
		expect(form.baseline.text).toBe('Submitted text')
		expect(form.values.text).toBe('Later edit')
		expect(form.dirty).toBe(true)
		await clickAccessible('button', 'Discard')
		expect(form.values.text).toBe('Submitted text')
	})

	it('creates an empty document from an editable unused default and preserves dialog cancel focus', async () => {
		const composition = requireValue(documents)
		await clickAccessible('button', 'New')
		const dialog = page.getByRole('dialog', { name: 'New document', exact: true })
		await waitForCondition(
			'new name receives focus',
			() => document.activeElement?.id === 'documents-new-name',
		)
		expect(
			dialog.getByRole('textbox', { name: 'Document name (required)', exact: true }).element(),
		).toHaveProperty('value', 'untitled-1.txt')
		await dialog.getByRole('button', { name: 'Create', exact: true }).click()
		await waitForCondition(
			'created editor receives focus',
			() => document.activeElement?.id === 'documents-text',
		)
		expect(composition.selected).toBe('untitled-1.txt')
		expect(composition.workspace?.read('untitled-1.txt')).toBe('')
		expect(composition.document?.dirty).toBe(false)
		await clickAccessible('button', 'New')
		await waitForCondition(
			'unused default receives focus',
			() => document.activeElement?.id === 'documents-new-name',
		)
		expect(
			dialog.getByRole('textbox', { name: 'Document name (required)', exact: true }).element(),
		).toHaveProperty('value', 'untitled-2.txt')
		await pressKeys('{Escape}')
		await waitForCondition(
			'new trigger regains focus',
			() => document.activeElement?.hasAttribute('data-documents-new') === true,
		)
		expect(composition.workspace?.count).toBe(4)
	})

	it('places the feedback of each name field right after it and before its help in the New and Rename dialogs', () => {
		for (const dialog of ['new', 'rename']) {
			const field = requireValue(document.getElementById(`documents-${dialog}-name`))
			const feedback = requireValue(document.getElementById(`documents-${dialog}-error`))
			const help = requireValue(document.getElementById(`documents-${dialog}-help`))
			expect(field.nextElementSibling).toBe(feedback)
			expect(feedback.nextElementSibling).toBe(help)
			// Control: a help moved ahead of the feedback reads the defect.
			field.after(help)
			expect(field.nextElementSibling).toBe(help)
			expect(feedback.nextElementSibling).not.toBe(help)
		}
	})

	it('rejects blank, slashed, backslashed, and colliding create names; trims valid names case-sensitively', async () => {
		const composition = requireValue(documents)
		await clickAccessible('button', 'New')
		const dialog = page.getByRole('dialog', { name: 'New document', exact: true })
		const input = dialog.getByRole('textbox', { name: 'Document name (required)', exact: true })
		await waitForCondition(
			'new document is shown',
			() => document.activeElement?.id === 'documents-new-name',
		)
		for (const name of ['  ', 'folder/document.txt', 'folder\\document.txt', 'release-notes.txt']) {
			await input.fill(name)
			await dialog.getByRole('button', { name: 'Create', exact: true }).click()
			expect(input.element().getAttribute('aria-invalid')).toBe('true')
			expect(input.element()).toHaveProperty('value', name)
			expect(document.activeElement).toBe(input.element())
			expect(dialog.element().textContent).toContain(
				name === 'release-notes.txt'
					? 'A document with this name already exists. Choose another name.'
					: 'Enter a name without slash or backslash.',
			)
			expect(composition.workspace?.count).toBe(3)
			expect(composition.workspace?.read('release-notes.txt')).toBe(
				DOCUMENT_SEEDS['release-notes.txt'],
			)
			expect(composition.workspace?.read('handoff.txt')).toBe(DOCUMENT_SEEDS['handoff.txt'])
		}
		await input.fill('  Release-notes.txt  ')
		await dialog.getByRole('button', { name: 'Create', exact: true }).click()
		await waitForCondition(
			'case-sensitive document selected',
			() => composition.selected === 'Release-notes.txt',
		)
		expect(composition.workspace?.has('release-notes.txt')).toBe(true)
		expect(composition.workspace?.has('Release-notes.txt')).toBe(true)
	})

	it('refuses rename collision before Workspace.move and preserves both saved texts and insertion order', async () => {
		const composition = requireValue(documents)
		const workspace = requireValue(composition.workspace)
		const moves = createRecorder<readonly [string, string]>()
		workspace.emitter.on('move', moves.handler)
		await clickAccessible('button', 'Rename')
		const dialog = page.getByRole('dialog', { name: 'Rename document', exact: true })
		const input = dialog.getByRole('textbox', { name: 'Document name (required)', exact: true })
		await waitForCondition(
			'rename name receives focus',
			() => document.activeElement?.id === 'documents-rename-name',
		)
		await input.fill('handoff.txt')
		await dialog.getByRole('button', { name: 'Rename', exact: true }).click()
		expect(moves.count).toBe(0)
		expect(workspace.read('release-notes.txt')).toBe(DOCUMENT_SEEDS['release-notes.txt'])
		expect(workspace.read('handoff.txt')).toBe(DOCUMENT_SEEDS['handoff.txt'])
		expect(input.element().getAttribute('aria-invalid')).toBe('true')
		expect(input.element()).toHaveProperty('value', 'handoff.txt')
		expect(document.activeElement).toBe(input.element())
		expect(dialog.element().textContent).toContain(
			'A document with this name already exists. Choose another name.',
		)
		await input.fill('  final-notes.txt  ')
		await dialog.getByRole('button', { name: 'Rename', exact: true }).click()
		await waitForCondition(
			'rename trigger regains focus',
			() => document.activeElement?.hasAttribute('data-documents-rename') === true,
		)
		expect(moves.calls).toEqual([['release-notes.txt', 'final-notes.txt']])
		expect(workspace.files().map((file) => file.path)).toEqual([
			'final-notes.txt',
			'accessibility-checklist.txt',
			'handoff.txt',
		])
		expect(composition.selected).toBe('final-notes.txt')
		expect(composition.document?.dirty).toBe(false)
	})

	it('validates a missing rename source without overwriting another document', async () => {
		const composition = requireValue(documents)
		await clickAccessible('button', 'Rename')
		const dialog = page.getByRole('dialog', { name: 'Rename document', exact: true })
		await waitForCondition(
			'rename source is shown',
			() => document.activeElement?.id === 'documents-rename-name',
		)
		composition.workspace?.remove('release-notes.txt')
		await dialog
			.getByRole('textbox', { name: 'Document name (required)', exact: true })
			.fill('renamed.txt')
		await dialog.getByRole('button', { name: 'Rename', exact: true }).click()
		expect(composition.workspace?.has('renamed.txt')).toBe(false)
		expect(dialog.element().textContent).toContain('no longer available')
	})

	it('confirms scalar removal, cancels safely, selects a neighbor, and recovers an empty workspace', async () => {
		const title = page.getByRole('heading', { name: 'release-notes.txt', exact: true }).element()
		const save = page.getByRole('button', { name: 'Save', exact: true }).element()
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
		const wrappers = [
			requireValue(title.parentElement?.parentElement),
			requireValue(save.parentElement?.parentElement),
			requireValue(editor.parentElement),
		]
		for (const wrapper of wrappers) expect(wrapper.hidden).toBe(false)
		const composition = requireValue(documents)
		await clickAccessible('button', 'Remove')
		const dialog = page.getByRole('dialog', { name: 'Remove document', exact: true })
		await waitForCondition(
			'removal initially focuses Cancel',
			() => document.activeElement?.hasAttribute('data-documents-cancel') === true,
		)
		expect(dialog.element().textContent).toContain('Remove release-notes.txt?')
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'remove trigger regains focus',
			() => document.activeElement?.hasAttribute('data-documents-remove') === true,
		)
		expect(composition.workspace?.count).toBe(3)
		await clickAccessible('button', 'Remove')
		await waitForCondition(
			'Cancel focuses before confirmed removal',
			() => document.activeElement?.hasAttribute('data-documents-cancel') === true,
		)
		await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
		await waitForCondition(
			'neighbor receives focus',
			() => document.activeElement?.textContent === 'accessibility-checklist.txt',
		)
		await waitForCondition(
			'first removal settles',
			() => document.getElementById('documents-remove')?.getAttribute('aria-hidden') === 'true',
		)
		expect(composition.selected).toBe('accessibility-checklist.txt')
		while (requireValue(composition.workspace).count > 0) {
			await clickAccessible('button', 'Remove')
			await waitForCondition(
				'removal confirmation receives focus',
				() => document.activeElement?.hasAttribute('data-documents-cancel') === true,
			)
			await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
			await waitForCondition(
				'removal dialog closes',
				() => document.getElementById('documents-remove')?.getAttribute('aria-hidden') === 'true',
			)
		}
		await waitForCondition(
			'empty recovery receives focus',
			() => document.activeElement?.hasAttribute('data-documents-new') === true,
		)
		expect(composition.selected).toBeUndefined()
		expect(composition.document).toBeUndefined()
		for (const wrapper of wrappers) {
			expect(wrapper.hidden).toBe(true)
			expect(wrapper.getBoundingClientRect().height).toBe(0)
		}
		const newButton = page.getByRole('button', { name: 'New', exact: true }).element()
		expect(newButton.classList.contains('btn-primary')).toBe(true)
		expect(newButton.classList.contains('btn-secondary')).toBe(false)
		const empty = requireValue(wrappers[0]?.parentElement?.lastElementChild)
		expect(
			[...empty.children]
				.filter((child) => child.tagName === 'P')
				.map((child) => child.textContent),
		).toEqual(['No documents yet.', 'Choose New to start writing.'])
		expect(readPerception('Workspace status')).toContain('removed')
		await clickAccessible('button', 'New')
		await page
			.getByRole('dialog', { name: 'New document', exact: true })
			.getByRole('button', { name: 'Create', exact: true })
			.click()
		await waitForCondition(
			'empty workspace creates a document',
			() => composition.selected === 'untitled-1.txt',
		)
		expect(composition.document?.dirty).toBe(false)
	})

	it('searches literal saved text case-insensitively with deduplicated Workspace order and keeps a filtered editor', async () => {
		const composition = requireValue(documents)
		const search = page.getByRole('searchbox', { name: 'Find in saved text', exact: true })
		const results = page
			.getByRole('status', { name: 'Document search results', exact: true })
			.element()
		const clear = requireValue(results.nextElementSibling)
		const height = requireValue(results.parentElement).getBoundingClientRect().height
		expect(clear.classList.contains('invisible')).toBe(true)
		expect(getComputedStyle(clear).visibility).toBe('hidden')
		const help = requireValue(search.element().parentElement?.nextElementSibling)
		expect(help.textContent?.trim()).toBe('Names and unsaved changes are not searched.')
		await search.fill('KEYBOARD FOCUS')
		expect(clear.classList.contains('invisible')).toBe(false)
		expect(getComputedStyle(clear).visibility).toBe('visible')
		expect(requireValue(results.parentElement).getBoundingClientRect().height).toBe(height)
		expect(readPerception('Document search results')).toBe('2 documents match saved text')
		expect(requireValue(host).querySelectorAll('[data-documents-list] button')).toHaveLength(2)
		expect(
			[...requireValue(host).querySelectorAll('[data-documents-list] button')].map(
				(button) => button.textContent,
			),
		).toEqual(['release-notes.txt', 'accessibility-checklist.txt'])
		await page
			.getByRole('textbox', { name: 'Document text', exact: true })
			.fill('Unsaved-only needle')
		await search.fill('Unsaved-only needle')
		expect(readPerception('Document search results')).toContain('No saved text matches')
		expect(
			page.getByRole('textbox', { name: 'Document text', exact: true }).element(),
		).toHaveProperty('value', 'Unsaved-only needle')
		expect(composition.selected).toBe('release-notes.txt')
		await search.fill('release-notes.txt')
		expect(readPerception('Document search results')).toContain('No saved text matches')
		await search.fill('.*')
		expect(readPerception('Document search results')).toContain('No saved text matches')
		await clickAccessible('button', 'Clear')
		expect(document.activeElement?.id).toBe('documents-query')
		expect(clear.classList.contains('invisible')).toBe(true)
		expect(requireValue(results.parentElement).getBoundingClientRect().height).toBe(height)
		expect(readPerception('Document search results')).toBe('3 saved documents')
		expect(composition.document?.dirty).toBe(true)
	})

	it('withholds search during IME composition and clears immediately while composing', async () => {
		const search = page.getByRole('searchbox', { name: 'Find in saved text', exact: true })
		await search.fill('keyboard focus')
		const input = search.element()
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
		await search.fill('handoff')
		expect(readPerception('Document search results')).toBe('2 documents match saved text')
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
		expect(readPerception('Document search results')).toBe('1 document matches saved text')
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
		await search.fill('still composing')
		await clickAccessible('button', 'Clear')
		expect(readPerception('Document search results')).toBe('3 saved documents')
		expect(search.element()).toHaveProperty('value', '')
	})

	it.each(DOCUMENT_WIDTHS)(
		'keeps long text, names, expansion, and navigation usable at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				const composition = requireValue(documents)
				const workspace = requireValue(composition.workspace)
				for (let index = 0; index < 25; index += 1)
					workspace.write(
						`review-notes-${index}-${'long-name'.repeat(8)}.txt`,
						'Overflow review text',
					)
				await page
					.getByRole('searchbox', { name: 'Find in saved text', exact: true })
					.fill('review')
				const navigation = page.getByRole('group', { name: 'Documents', exact: true }).element()
				const rail = requireValue(navigation.parentElement?.parentElement)
				const horizontal = requireValue(rail.nextElementSibling)
				const vertical = requireValue(horizontal.nextElementSibling)
				expect(horizontal.tagName).toBe('HR')
				expect(vertical.classList.contains('vr')).toBe(true)
				expect(getComputedStyle(horizontal).display).toBe(width >= 992 ? 'none' : 'block')
				expect(getComputedStyle(vertical).display).toBe(width >= 992 ? 'block' : 'none')
				expect(navigation.scrollHeight).toBe(navigation.clientHeight)
				expect(navigation.getBoundingClientRect().height).toBeGreaterThan(448)
				expect(navigation.scrollWidth).toBeLessThanOrEqual(navigation.clientWidth)
				const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
				await editor.fill('Long review paragraph.\n'.repeat(80))
				expect(readStyle(editor.element(), 'resize')).toBe('vertical')
				const twin = mount(document.createElement('iframe'))
				try {
					const native = requireValue(twin.contentDocument)
					const list = native.createElement('nav')
					for (const name of workspace.files()) {
						const item = native.createElement('p')
						item.textContent = name.path
						list.append(item)
					}
					const textarea = native.createElement('textarea')
					native.body.append(list, textarea)
					expect(native.styleSheets).toHaveLength(0)
					expect(list.scrollHeight).toBe(list.clientHeight)
					expect(list.getBoundingClientRect().height).toBeGreaterThan(448)
					expect(requireValue(native.defaultView).getComputedStyle(textarea).resize).toBe('both')
				} finally {
					twin.remove()
				}
				expect(editor.element()).toHaveProperty('rows', 14)
				const height = editor.element().getBoundingClientRect().height
				await clickAccessible('button', 'Expand')
				expect(editor.element()).toHaveProperty('rows', 28)
				expect(editor.element().getBoundingClientRect().height).toBeGreaterThan(height)
				await clickAccessible('button', 'Reduce')
				expect(editor.element()).toHaveProperty('rows', 14)
				expect(editor.element().getBoundingClientRect().height).toBe(height)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
				await clickAccessible('button', 'Save')
				expect(composition.document?.dirty).toBe(false)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each(DOCUMENT_WIDTHS)(
		'holds the Workspace window at one height for zero, three, and many documents and through Expand at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				const composition = requireValue(documents)
				const workspace = requireValue(composition.workspace)
				const navigation = page.getByRole('group', { name: 'Documents', exact: true }).element()
				const rail = requireValue(navigation.parentElement?.parentElement)
				const row = requireValue(rail.parentElement)
				const frame = requireValue(row.parentElement)
				const empty = requireValue(document.querySelector<HTMLElement>('[data-documents-empty]'))
				const dialog = page.getByRole('dialog', { name: 'Remove document', exact: true })
				expect(row.classList.contains('svh-75')).toBe(true)
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				expect(row.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.75, 0)
				// Control: without svh-75 the window follows its documents, so the empty window is shorter
				// than the three-document window.
				row.classList.remove('svh-75')
				await waitForFrame()
				const three = frame.getBoundingClientRect().height
				row.classList.add('svh-75')
				await waitForFrame()
				// The recording reports every size the window and its row take, so a change between two
				// awaited steps cannot pass unseen.
				const watcher = recordBlockSizes([frame, row])
				await waitForFrame()
				await waitForFrame()
				const arrival = [...watcher.sizes]
				expect(arrival).toHaveLength(2)
				await clickAccessible('button', 'Expand')
				expect(workspace.count).toBe(3)
				await clickAccessible('button', 'Reduce')
				while (workspace.count > 0) {
					await clickAccessible('button', 'Remove')
					await waitForCondition(
						'removal confirmation receives focus',
						() => document.activeElement?.hasAttribute('data-documents-cancel') === true,
					)
					await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
					await waitForCondition(
						'removal dialog closes',
						() =>
							document.getElementById('documents-remove')?.getAttribute('aria-hidden') === 'true',
					)
				}
				expect(empty.hidden).toBe(false)
				await waitForFrame()
				watcher.disconnect()
				expect(watcher.sizes).toEqual(arrival)
				row.classList.remove('svh-75')
				await waitForFrame()
				const none = frame.getBoundingClientRect().height
				row.classList.add('svh-75')
				await waitForFrame()
				expect(none).toBeLessThan(three)
				const resumed = recordBlockSizes([frame, row])
				await waitForFrame()
				await waitForFrame()
				expect(resumed.sizes).toEqual(arrival)
				await clickAccessible('button', 'New')
				await page
					.getByRole('dialog', { name: 'New document', exact: true })
					.getByRole('button', { name: 'Create', exact: true })
					.click()
				await waitForCondition(
					'the empty workspace creates a document',
					() => composition.selected === 'untitled-1.txt',
				)
				for (let index = 0; index < 25; index += 1)
					workspace.write(
						`review-notes-${index}-${'long-name'.repeat(8)}.txt`,
						'Overflow review text',
					)
				await page
					.getByRole('searchbox', { name: 'Find in saved text', exact: true })
					.fill('review')
				expect(navigation.getBoundingClientRect().height).toBeGreaterThan(row.clientHeight)
				// From lg the rail scrolls inside the window and the row doesn't; below lg the row scrolls
				// the stacked pair.
				expect(readStyle(rail, 'overflow-y')).toBe('auto')
				expect([
					rail.scrollHeight > rail.clientHeight,
					row.scrollHeight > row.clientHeight,
				]).toEqual(width >= 992 ? [true, false] : [false, true])
				await waitForFrame()
				resumed.disconnect()
				expect(resumed.sizes).toEqual(arrival)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
		120_000,
	)

	it('keeps the Workspace window out of the Tab order at 390 beside a planted scroller that takes focus', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(390, 844)
			const screen = requireValue(host)
			const row = requireValue(screen.querySelector<HTMLElement>('.svh-75.overflow-y-auto'))
			// Below lg the row scrolls the stacked rail and editor as one.
			expect(row.scrollHeight).toBeGreaterThan(row.clientHeight)
			const first = requireValue(screen.querySelector<HTMLElement>('h2'))
			first.tabIndex = -1
			const planted = document.createElement('div')
			planted.className = 'overflow-y-auto svh-25'
			planted.appendChild(document.createElement('div')).className = 'svh-100'
			const walks: Array<readonly Element[]> = []
			for (const control of [false, true]) {
				if (control) screen.append(planted)
				walks.push(await collectTabStops(screen, first))
			}
			planted.remove()
			const [natural, withControl] = walks
			expect(requireValue(natural).length).toBeGreaterThan(3)
			// A scroller with focusable children and no tabindex is no stop of its own.
			expect(requireValue(natural)).not.toContain(row)
			expect(requireValue(natural)).not.toContain(planted)
			expect(requireValue(withControl)).toContain(planted)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('releases bindings and Bootstrap overlays, clears saved text, and ignores stale controls', async () => {
		const composition = requireValue(documents)
		const workspace = requireValue(composition.workspace)
		const form = requireValue(composition.document)
		const stale = page.getByRole('button', { name: 'New', exact: true }).element()
		await clickAccessible('button', 'New')
		await waitForCondition(
			'new document is modal',
			() => document.querySelector('#documents-new')?.hasAttribute('aria-modal') === true,
		)
		composition.destroy()
		composition.destroy()
		expect(composition.destroyed).toBe(true)
		expect(composition.workspace).toBeUndefined()
		expect(composition.document).toBeUndefined()
		expect(workspace.count).toBe(0)
		expect(workspace.emitter.destroyed).toBe(true)
		expect(form.status).toBe('abandoned')
		expect(requireValue(host).querySelector('[data-documents-content]')).toBeNull()
		expect(document.querySelector('.modal-backdrop')).toBeNull()
		if (stale instanceof HTMLButtonElement) stale.click()
		expect(workspace.count).toBe(0)
		expect(document.activeElement?.closest('[data-documents-content]')).toBeNull()
	})
})
