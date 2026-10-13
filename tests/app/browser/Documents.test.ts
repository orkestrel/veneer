import type { FormSubmission } from '@orkestrel/form'
import type { VeneerInterface } from '@src/browser'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { Form } from '@orkestrel/form'
import { Workspace } from '@orkestrel/workspace'
import { createVeneer, createBootstrapPlugins } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	createPortfolio,
	expandCaptures,
	mount,
	pressKeys,
	readPerception,
	readStyle,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, inject, it } from 'vitest'
import { page } from 'vitest/browser'
import { Documents } from '../../../app/browser/Documents.js'
import { DOCUMENT_SEEDS } from '../../../app/browser/constants.js'
import { adoptSheet } from '../../setupStyles.js'
import { DOCUMENT_WIDTHS } from '../../setupBrowser.js'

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
				.getByRole('navigation', { name: 'Documents', exact: true })
				.element()
				.firstElementChild?.classList.contains('list-group'),
		).toBe(true)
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
		expect(status.classList.contains('text-danger-emphasis')).toBe(true)
		const states = ['workspace-failed']
		const variants = [{ name: 'light-1280', width: 1280, height: 844 }]
		const portfolio = createPortfolio({
			states,
			variants,
			variant: 'light-1280',
			directory: '../../../tmp/captures/states',
			enabled: inject('capture') === true,
		})
		const placed = new Set<string>()
		await portfolio.place('workspace-failed', requireValue(host))
		placed.add('workspace-failed')
		expect([...placed]).toEqual(states)
		expect(portfolio.files).toEqual(expandCaptures(states, variants))
		expect(new Set(portfolio.files).size).toBe(portfolio.files.length)
		expect(portfolio.paths.map((path) => path.split(/[\\/]/u).at(-1))).toEqual(
			inject('capture') ? portfolio.files : [],
		)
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
		expect(status.classList.contains('text-danger-emphasis')).toBe(false)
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
			dialog.getByRole('textbox', { name: 'Document name', exact: true }).element(),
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
			dialog.getByRole('textbox', { name: 'Document name', exact: true }).element(),
		).toHaveProperty('value', 'untitled-2.txt')
		await pressKeys('{Escape}')
		await waitForCondition(
			'new trigger regains focus',
			() => document.activeElement?.hasAttribute('data-documents-new') === true,
		)
		expect(composition.workspace?.count).toBe(4)
	})

	it('rejects blank, slashed, backslashed, and colliding create names; trims valid names case-sensitively', async () => {
		const composition = requireValue(documents)
		await clickAccessible('button', 'New')
		const dialog = page.getByRole('dialog', { name: 'New document', exact: true })
		const input = dialog.getByRole('textbox', { name: 'Document name', exact: true })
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
		const input = dialog.getByRole('textbox', { name: 'Document name', exact: true })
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
		await dialog.getByRole('textbox', { name: 'Document name', exact: true }).fill('renamed.txt')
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
				const navigation = page
					.getByRole('navigation', { name: 'Documents', exact: true })
					.element()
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
