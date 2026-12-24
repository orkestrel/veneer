import type { FormSubmission } from '@orkestrel/form'
import type { VeneerInterface } from '@src/browser'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { Form } from '@orkestrel/form'
import { Workspace, createWorkspace } from '@orkestrel/workspace'
import { createVeneer, createBootstrapPlugins, createVeneerAutocompletePlugin } from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	adoptSheet,
	clickAccessible,
	collectTabStops,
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
import { FixtureHolder } from '../../setup.js'
import {
	DOCUMENT_WIDTHS,
	recordBlockSizes,
	readMarkContrast,
	readTreeLines,
} from '../../setupBrowser.js'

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

	it.each([320, 360, 390, 440])(
		'keeps the phone document title readable and expansion bounded at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				const heading = requireValue(
					host.value?.querySelector<HTMLElement>('[data-documents-active]'),
				)
				const rename = page.getByRole('button', { name: 'Rename', exact: true }).element()
				const editor = requireValue(
					host.value?.querySelector<HTMLTextAreaElement>('#documents-text'),
				)
				console.info('Phone Workspace title', {
					width,
					visible: heading.clientWidth,
					content: heading.scrollWidth,
				})
				expect.soft(heading.clientWidth).toBeGreaterThanOrEqual(heading.scrollWidth)
				expect
					.soft(rename.getBoundingClientRect().top)
					.toBeGreaterThanOrEqual(heading.getBoundingClientRect().bottom)
				const compact = editor.getBoundingClientRect().height
				await page.getByRole('button', { name: 'Expand', exact: true }).click()
				console.info('Phone Workspace editor', {
					width,
					compact,
					expanded: editor.getBoundingClientRect().height,
				})
				expect.soft(editor.getBoundingClientRect().height).toBeGreaterThan(compact)
				expect.soft(editor.getBoundingClientRect().height).toBeLessThanOrEqual(innerHeight / 2)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('reads the solid document selection through its fill beside a transparent control', () => {
		const row = requireValue(
			host.value?.querySelector<HTMLElement>('[data-documents-list] > .active'),
		)
		expect(readMarkContrast(row)).toBeGreaterThanOrEqual(3)
		row.style.backgroundColor = 'transparent'
		expect(readMarkContrast(row)).toBe(1)
		row.style.removeProperty('background-color')
	})

	it('keeps the 148-character document name on one line with its full title', async () => {
		const name = `${'document-'.repeat(16)}.txt`
		expect(name).toHaveLength(148)
		await clickAccessible('button', 'Rename')
		await page
			.getByRole('dialog', { name: 'Rename document', exact: true })
			.getByLabelText('Document name (required)', { exact: true })
			.fill(name)
		await page
			.getByRole('dialog', { name: 'Rename document', exact: true })
			.getByRole('button', { name: 'Rename', exact: true })
			.click()
		await waitForCondition('document renamed', () => documents.value?.selected === name)
		const heading = requireValue(host.value?.querySelector<HTMLElement>('[data-documents-active]'))
		expect(heading.getBoundingClientRect().height).toBeLessThanOrEqual(
			parseFloat(getComputedStyle(heading).lineHeight) + 1,
		)
		expect(heading.title).toBe(name)
		const row = requireValue(
			host.value?.querySelector<HTMLElement>('[data-documents-path][aria-pressed="true"]'),
		)
		expect(row.querySelector('[title]')?.getAttribute('title')).toBe(name)
	})

	it('fills the editor to within 16 px of the pane bottom', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 844)
			const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
			const pane = requireValue(editor.closest('form')?.parentElement)
			expect(
				Math.abs(pane.getBoundingClientRect().bottom - editor.getBoundingClientRect().bottom),
			).toBeLessThanOrEqual(16)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('groups Rename and danger Remove on the header row', () => {
		const rename = page.getByRole('button', { name: 'Rename', exact: true }).element()
		const remove = page.getByRole('button', { name: 'Remove', exact: true }).element()
		expect(remove.classList.contains('btn-outline-danger')).toBe(true)
		expect(rename.classList.contains('btn-outline-secondary')).toBe(true)
		expect(rename.parentElement).toBe(remove.parentElement)
		expect(rename.parentElement?.classList.contains('btn-group-sm')).toBe(true)
		expect(rename.querySelector('svg')).not.toBeNull()
		expect(remove.querySelector('svg')).not.toBeNull()
	})

	it('shows the saved search match beneath its truncated document name with one clear', async () => {
		await page.getByLabelText('Find in saved text', { exact: true }).fill('KEYBOARD FOCUS')
		const list = requireValue(host.value?.querySelector('[data-documents-list]'))
		// A stock list group, so a selected document takes Bootstrap's solid active fill.
		expect([...list.classList]).toEqual(['list-group'])
		for (const row of list.children) {
			const snippet = requireValue(row.querySelector('[data-documents-snippet]'))
			expect(snippet.textContent?.toLowerCase()).toContain('keyboard focus')
			expect(snippet.querySelector('mark')?.textContent?.toLowerCase()).toBe('keyboard focus')
		}
		expect(
			page.getByLabelText('Find in saved text', { exact: true }).element().getAttribute('type'),
		).toBe('text')
	})

	it.each([390, 1280])('keeps Workspace pane scrolling unnested at %i px', async (width) => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(width, 844)
			for (const index of Array.from({ length: 30 }).keys())
				documents.value?.workspace?.write(`review-${index}.txt`, 'review text')
			await page.getByLabelText('Find in saved text', { exact: true }).fill('review')
			const list = requireValue(host.value?.querySelector<HTMLElement>('[data-documents-list]'))
			const rail = requireValue(list.parentElement?.parentElement)
			const frame = requireValue(rail.parentElement)
			expect(frame.scrollHeight).toBeLessThanOrEqual(frame.clientHeight + 1)
			expect(rail.scrollHeight > rail.clientHeight + 1).toBe(width >= 992)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
			expect(frame.getBoundingClientRect().height).toBeCloseTo(
				width >= 992 ? innerHeight * 0.75 : frame.scrollHeight,
				0,
			)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it.each([390, 1280])(
		'centres the Workspace empty block across its available pane and sets it under the recipe padding at %i px',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				documents.value?.destroy()
				const workspace = createWorkspace({ id: 'empty-layout' })
				documents.hold(new Documents(requireValue(host.value), { workspace }))
				const empty = requireValue(host.value?.querySelector<HTMLElement>('[data-documents-empty]'))
				expect(empty.checkVisibility()).toBe(true)
				const heading = requireValue(empty.querySelector('h2'))
				const box = empty.getBoundingClientRect()
				const content = requireValue(heading.parentElement).getBoundingClientRect()
				// The empty-state recipe drops vertical centering: the block starts under its own padding.
				const frame = requireValue(requireValue(heading.parentElement).parentElement)
				expect(
					Math.abs(content.top - box.top - Number.parseFloat(readStyle(frame, 'padding-top'))),
				).toBeLessThanOrEqual(1)
				expect(
					Math.abs((content.left + content.right) / 2 - (box.left + box.right) / 2),
				).toBeLessThanOrEqual(1)
				workspace.destroy()
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('loads actual Workspace core and Form with readable saved session seeds', async () => {
		const composition = requireValue(documents.value)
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
		expect(newButton.classList.contains('btn-outline-secondary')).toBe(true)
		for (const name of ['Rename', 'Remove'])
			expect(
				page
					.getByRole('button', { name, exact: true })
					.element()
					.classList.contains(name === 'Remove' ? 'btn-outline-danger' : 'btn-outline-secondary'),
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
		await clickAccessible('button', 'Confirm')
		expect(form.values.text).toBe('Second accepted text')
		expect(form.baseline.text).toBe('Second accepted text')
		expect(form.dirty).toBe(false)
		await editor.fill('')
		await clickAccessible('button', 'Save')
		expect(composition.workspace?.read('release-notes.txt')).toBe('')
		expect(form.dirty).toBe(false)
		await editor.fill('Temporary')
		await clickAccessible('button', 'Discard')
		await clickAccessible('button', 'Confirm')
		expect(editor.element()).toHaveProperty('value', '')
		expect(form.dirty).toBe(false)
		expect(form.status).toBe('editing')
	})

	it('refuses dirty and pending replacement actions and retains the selected draft', async () => {
		const composition = requireValue(documents.value)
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
			if (!(button instanceof HTMLButtonElement)) throw new Error(`${name} is not a button`)
			button.click()
		}
		expect(composition.selected).toBe('release-notes.txt')
		expect(form.values.text).toBe('Draft still here')
		expect(readPerception('Workspace status')).toBe(
			'Unsaved changes. Save or Discard before choosing, creating, renaming, or removing another document.',
		)
		await clickAccessible('button', 'Discard')
		await clickAccessible('button', 'Confirm')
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
		const composition = requireValue(documents.value)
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
		await clickAccessible('button', 'Confirm')
		expect([save, discard].map((button) => button.hasAttribute('disabled'))).toEqual([true, true])
		expect(document.activeElement).toBe(editor.element())
	})

	it('arms Discard on the first press, names the document and the loss, and discards on the second', async () => {
		const composition = requireValue(documents.value)
		const form = requireValue(composition.document)
		const discard = page.getByRole('button', { name: 'Discard', exact: true }).element()
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
		await editor.fill('A draft worth keeping')
		await clickAccessible('button', 'Discard')
		expect(form.values.text).toBe('A draft worth keeping')
		expect(discard.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(discard)
		expect(readPerception('Workspace status')).toBe(
			'Discard your changes to release-notes.txt? Its saved text stays. Choose Confirm to discard them.',
		)
		await pressKeys('{Escape}')
		expect(discard.hasAttribute('data-vn-armed')).toBe(false)
		expect(readPerception('Workspace status')).toBe(
			'Unsaved changes. Save or Discard before choosing, creating, renaming, or removing another document.',
		)
		await clickAccessible('button', 'Discard')
		await clickAccessible('button', 'Confirm')
		expect(form.dirty).toBe(false)
		expect(editor.element()).toHaveProperty('value', form.baseline.text)
		expect(readPerception('Workspace status')).toBe('Changes discarded.')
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
		await clickAccessible('button', 'Confirm')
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
		const composition = requireValue(documents.value)
		const own = requireValue(composition.workspace)
		expect(own.files().map((file) => file.path)).toEqual(Object.keys(DOCUMENT_SEEDS))
		composition.destroy()
		// Control: the store the screen created is cleared and released with it.
		expect(own.count).toBe(0)
		expect(own.emitter.destroyed).toBe(true)
		const workspace = createWorkspace({ id: 'handed-documents' })
		workspace.write({ 'release-notes.txt': 'Handed text' })
		const handed = new Documents(requireValue(host.value), { workspace })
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
		const composition = requireValue(documents.value)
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
		await clickAccessible('button', 'Confirm')
		expect(form.values.text).toBe('Submitted text')
	})

	it('creates an empty document from an editable unused default and preserves dialog cancel focus', async () => {
		const composition = requireValue(documents.value)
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
		const composition = requireValue(documents.value)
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
		const composition = requireValue(documents.value)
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
		const composition = requireValue(documents.value)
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

	it('confirms scalar removal with a second press, disarms safely, selects a neighbor, and recovers an empty workspace', async () => {
		const title = page.getByRole('heading', { name: 'release-notes.txt', exact: true }).element()
		const save = page.getByRole('button', { name: 'Save', exact: true }).element()
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
		const remove = page.getByRole('button', { name: 'Remove', exact: true }).element()
		const resting = remove.getBoundingClientRect().width
		const wrappers = [
			requireValue(title.closest<HTMLElement>('[data-documents-editor]')),
			requireValue(save.closest<HTMLElement>('[data-documents-editor]')),
			requireValue(editor.closest<HTMLElement>('[data-documents-editor]')),
		]
		for (const wrapper of wrappers) expect(wrapper.hidden).toBe(false)
		const composition = requireValue(documents.value)
		expect(page.getByRole('alertdialog').elements()).toHaveLength(0)
		await clickAccessible('button', 'Remove')
		expect(composition.workspace?.count).toBe(3)
		expect(remove.hasAttribute('data-vn-armed')).toBe(true)
		expect(remove.textContent).toBe(' Confirm')
		expect(remove.className).toContain('btn-outline-danger')
		expect(remove.getBoundingClientRect().width).toBeGreaterThanOrEqual(resting - 0.5)
		expect(document.activeElement).toBe(remove)
		expect(readPerception('Workspace status')).toBe(
			'Remove release-notes.txt? Its saved text will be removed from this page session. This cannot be undone. Choose Confirm to remove it.',
		)
		await pressKeys('{Escape}')
		expect(remove.hasAttribute('data-vn-armed')).toBe(false)
		expect(readPerception('Workspace status')).toBe('No unsaved changes.')
		expect(document.activeElement).toBe(remove)
		expect(composition.workspace?.count).toBe(3)
		await clickAccessible('button', 'Remove')
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'neighbor receives focus',
			() => document.activeElement?.textContent === 'accessibility-checklist.txt',
		)
		expect(composition.selected).toBe('accessibility-checklist.txt')
		expect(readPerception('Workspace status')).toBe('release-notes.txt removed.')
		expect(remove.textContent.trim()).toBe('Remove')
		while (requireValue(composition.workspace).count > 0) {
			await clickAccessible('button', 'Remove')
			await clickAccessible('button', 'Confirm')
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
		expect(newButton.classList.contains('btn-outline-secondary')).toBe(false)
		const empty = requireValue(wrappers[0]?.parentElement?.lastElementChild)
		expect([...empty.querySelectorAll('h2, p')].map((child) => child.textContent)).toEqual([
			'No documents yet',
			'Choose New to start writing.',
		])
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
		const composition = requireValue(documents.value)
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
		expect(requireValue(host.value).querySelectorAll('[data-documents-list] button')).toHaveLength(
			2,
		)
		expect(
			[...requireValue(host.value).querySelectorAll('[data-documents-list] button')].map((button) =>
				button.getAttribute('aria-label'),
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
				const composition = requireValue(documents.value)
				const workspace = requireValue(composition.workspace)
				for (const index of Array.from({ length: 25 }).keys())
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
				expect(editor.element()).toHaveProperty('rows', width >= 992 ? 14 : 10)
				const height = editor.element().getBoundingClientRect().height
				await clickAccessible('button', 'Expand')
				expect(editor.element()).toHaveProperty('rows', width >= 992 ? 28 : 16)
				expect(editor.element().getBoundingClientRect().height > height).toBe(width < 992)
				expect(editor.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(height)
				await clickAccessible('button', 'Reduce')
				expect(editor.element()).toHaveProperty('rows', width >= 992 ? 14 : 10)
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
		'holds the Workspace window from lg and flows naturally below it through document counts and Expand at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				const composition = requireValue(documents.value)
				const workspace = requireValue(composition.workspace)
				const navigation = page.getByRole('group', { name: 'Documents', exact: true }).element()
				const rail = requireValue(navigation.parentElement?.parentElement)
				const row = requireValue(rail.parentElement)
				const frame = requireValue(row.parentElement)
				const empty = requireValue(document.querySelector<HTMLElement>('[data-documents-empty]'))
				expect(row.classList.contains('svh-lg-75')).toBe(true)
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				expect(row.getBoundingClientRect().height).toBeCloseTo(
					width >= 992 ? innerHeight * 0.75 : row.scrollHeight,
					0,
				)
				// Control: without svh-lg-75 the window follows its documents, so the empty window is shorter
				// than the three-document window.
				row.classList.remove('svh-lg-75')
				await waitForFrame()
				const three = frame.getBoundingClientRect().height
				row.classList.add('svh-lg-75')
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
					await clickAccessible('button', 'Confirm')
				}
				expect(empty.hidden).toBe(false)
				await waitForFrame()
				watcher.disconnect()
				expect(JSON.stringify(watcher.sizes) === JSON.stringify(arrival)).toBe(width >= 992)
				row.classList.remove('svh-lg-75')
				await waitForFrame()
				const none = frame.getBoundingClientRect().height
				row.classList.add('svh-lg-75')
				await waitForFrame()
				expect(none).toBeLessThan(three)
				const resumed = recordBlockSizes([frame, row])
				await waitForFrame()
				await waitForFrame()
				expect(JSON.stringify(resumed.sizes) === JSON.stringify(arrival)).toBe(width >= 992)
				await clickAccessible('button', 'New')
				await page
					.getByRole('dialog', { name: 'New document', exact: true })
					.getByRole('button', { name: 'Create', exact: true })
					.click()
				await waitForCondition(
					'the empty workspace creates a document',
					() => composition.selected === 'untitled-1.txt',
				)
				for (const index of Array.from({ length: 25 }).keys())
					workspace.write(
						`review-notes-${index}-${'long-name'.repeat(8)}.txt`,
						'Overflow review text',
					)
				await page
					.getByRole('searchbox', { name: 'Find in saved text', exact: true })
					.fill('review')
				expect(navigation.getBoundingClientRect().height > row.clientHeight).toBe(width >= 992)
				// Only the rail scrolls from lg; narrow panes remain in document flow.
				expect(readStyle(rail, 'overflow-y')).toBe('auto')
				expect([
					rail.scrollHeight > rail.clientHeight,
					row.scrollHeight > row.clientHeight,
				]).toEqual(width >= 992 ? [true, false] : [false, false])
				await waitForFrame()
				resumed.disconnect()
				expect(JSON.stringify(resumed.sizes) === JSON.stringify(arrival)).toBe(width >= 992)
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
			const screen = requireValue(host.value)
			const row = requireValue(screen.querySelector<HTMLElement>('.svh-lg-75'))
			expect(row.scrollHeight).toBe(row.clientHeight)
			const first = requireValue(screen.querySelector<HTMLElement>('h2'))
			first.tabIndex = -1
			const planted = document.createElement('div')
			planted.className = 'overflow-y-auto svh-25'
			planted.appendChild(document.createElement('div')).className = 'svh-100'
			const walks: Array<readonly Element[]> = []
			for (const control of [false, true]) {
				for (const node of control ? [planted] : []) screen.append(node)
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
		const composition = requireValue(documents.value)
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
		expect(requireValue(host.value).querySelector('[data-documents-content]')).toBeNull()
		expect(document.querySelector('.modal-backdrop')).toBeNull()
		if (!(stale instanceof HTMLButtonElement)) throw new Error('New is not a button')
		stale.click()
		expect(workspace.count).toBe(0)
		expect(document.activeElement?.closest('[data-documents-content]')).toBeNull()
	})
})
