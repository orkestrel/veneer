import type { FormSubmission } from '@orkestrel/form'
import type { VeneerInterface } from '@src/browser'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import {
	BootstrapButton,
	createVeneer,
	createBootstrapPlugins,
	createVeneerAutocompletePlugin,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, clickAccessible, mount, pressKeys, readName } from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { Documents } from '../../../app/browser/Documents.js'
import { FixtureHolder } from '../../setup.js'
import { COMPONENT_WAIT, readTreeLines, waitForPaint } from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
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

	it('lists the documents as one labelled group of buttons that mark the open document with aria-current, and not as a navigation landmark', async () => {
		const root = requireValue(host.value)
		expect(readTreeLines(root)).toContain('group "Documents"')
		expect(
			root.querySelector('[data-documents-path="release-notes.txt"]')?.getAttribute('aria-current'),
		).toBe('true')
		expect(
			root
				.querySelector('[data-documents-path="accessibility-checklist.txt"]')
				?.hasAttribute('aria-current'),
		).toBe(false)
		expect(root.querySelectorAll('[data-documents-list] [aria-pressed]')).toHaveLength(0)
		expect(readTreeLines(root).filter((line) => line.startsWith('navigation'))).toStrictEqual([])
		await clickAccessible('button', 'accessibility-checklist.txt')
		expect(
			root.querySelector('[data-documents-path="release-notes.txt"]')?.hasAttribute('aria-current'),
		).toBe(false)
		expect(
			root
				.querySelector('[data-documents-path="accessibility-checklist.txt"]')
				?.getAttribute('aria-current'),
		).toBe('true')
		await clickAccessible('button', 'accessibility-checklist.txt')
		expect(
			root
				.querySelector('[data-documents-path="accessibility-checklist.txt"]')
				?.getAttribute('aria-current'),
		).toBe('true')
		expect(root.querySelectorAll('[data-documents-list] [aria-pressed]')).toHaveLength(0)
		// Remove moves focus to the surviving current document row.
		await clickAccessible('button', 'Remove')
		await clickAccessible('button', 'Remove')
		expect(document.activeElement).toBe(
			root.querySelector('[data-documents-list] [aria-current="true"]'),
		)
		// Control: the reading names a navigation landmark when one is planted.
		const planted = document.createElement('nav')
		planted.setAttribute('aria-label', 'Planted')
		root.append(planted)
		try {
			expect(readTreeLines(root)).toContain('navigation "Planted"')
		} finally {
			planted.remove()
		}
	})

	it('toggles the editor height through BootstrapButton with one computed name and aria-pressed in both states', async () => {
		try {
			const root = requireValue(host.value)
			const expand = requireValue(
				root.querySelector<HTMLButtonElement>('button[data-documents-expand]'),
			)
			const editor = requireValue(root.querySelector<HTMLTextAreaElement>('#documents-text'))
			const control = BootstrapButton.getInstance(expand)
			expect(control).not.toBeNull()
			expect(expand.getAttribute('data-bs-toggle')).toBe('button')
			expect(expand.hasAttribute('aria-expanded')).toBe(false)
			for (const [width, collapsedRows, expandedRows] of [
				[1200, 14, 28],
				[390, 10, 16],
			] as const) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(expand.getAttribute('aria-pressed')).toBe('false')
				expect(expand.classList.contains('active')).toBe(false)
				expect(control?.isActive()).toBe(false)
				expect(readName(expand)).toBe('Expand')
				await expect.element(expand).toHaveAccessibleName('Expand')
				expect(editor.rows).toBe(collapsedRows)
				await page.getByRole('button', { name: 'Expand', exact: true }).click()
				expect(expand.getAttribute('aria-pressed')).toBe('true')
				expect(expand.hasAttribute('aria-expanded')).toBe(false)
				expect(expand.classList.contains('active')).toBe(true)
				expect(control?.isActive()).toBe(true)
				expect(readName(expand)).toBe('Expand')
				await expect.element(expand).toHaveAccessibleName('Expand')
				expect(editor.rows).toBe(expandedRows)
				await page.getByRole('button', { name: 'Expand', exact: true }).click()
				expect(expand.getAttribute('aria-pressed')).toBe('false')
				expect(expand.classList.contains('active')).toBe(false)
				expect(control?.isActive()).toBe(false)
				expect(readName(expand)).toBe('Expand')
				await expect.element(expand).toHaveAccessibleName('Expand')
				expect(editor.rows).toBe(collapsedRows)
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('keeps the New dialog open with focus on the field on the first press of Create for an empty name at 390 px and 1200 px, and clears the refusal when a valid name is typed', async () => {
		try {
			const root = requireValue(host.value)
			const create = page.getByRole('button', { name: 'New', exact: true })
			const createDialog = page.getByRole('dialog', { name: 'New document', exact: true })
			const createInput = requireValue(root.querySelector<HTMLInputElement>('#documents-new-name'))
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				await create.click()
				await waitForCondition(
					'New dialog focuses its name input',
					() => document.activeElement === createInput,
					COMPONENT_WAIT,
				)
				await page.elementLocator(createInput).fill('')
				await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
				expect(createDialog.elements()).toHaveLength(1)
				expect(createDialog.element().classList.contains('show')).toBe(true)
				expect(document.activeElement).toBe(createInput)
				expect(createInput.classList.contains('is-invalid')).toBe(true)
				expect(createInput.getAttribute('aria-invalid')).toBe('true')
				const feedback = requireValue(
					createDialog.element().querySelector<HTMLElement>('[data-form-feedback="name"]'),
				)
				expect(feedback.hidden).toBe(false)
				expect(feedback.textContent).toBe('Enter a name without slash or backslash.')
				await page.elementLocator(createInput).fill('bad/name.txt')
				expect(createInput.classList.contains('is-invalid')).toBe(true)
				expect(feedback.hidden).toBe(false)
				await page.elementLocator(createInput).fill('   ')
				await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
				expect(createInput.classList.contains('is-invalid')).toBe(true)
				expect(requireValue(documents.value).selected).toBe('release-notes.txt')
				await page.elementLocator(createInput).fill('valid-name.txt')
				expect(createInput.classList.contains('is-invalid')).toBe(false)
				expect(createInput.getAttribute('aria-invalid')).toBeNull()
				expect(feedback.hidden).toBe(true)
				await createDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
				await waitForCondition(
					'Cancel closes the New dialog',
					() => page.getByRole('dialog').elements().length === 0,
					COMPONENT_WAIT,
				)
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('refuses a name in use in both dialogs, clears the refusal when a valid name is typed, and refuses the same name again when typed a second time', async () => {
		const root = requireValue(host.value)
		const create = page.getByRole('button', { name: 'New', exact: true })
		const rename = page.getByRole('button', { name: 'Rename', exact: true })
		const createDialog = page.getByRole('dialog', { name: 'New document', exact: true })
		const renameDialog = page.getByRole('dialog', { name: 'Rename document', exact: true })
		const createInput = requireValue(root.querySelector<HTMLInputElement>('#documents-new-name'))
		const renameInput = requireValue(root.querySelector<HTMLInputElement>('#documents-rename-name'))
		await create.click()
		await waitForCondition(
			'New dialog opens with focus on its field',
			() => document.activeElement === createInput,
			COMPONENT_WAIT,
		)
		await page.elementLocator(createInput).fill('release-notes.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		const createFeedback = requireValue(
			createDialog.element().querySelector<HTMLElement>('[data-form-feedback="name"]'),
		)
		expect(createDialog.element().classList.contains('show')).toBe(true)
		expect(document.activeElement).toBe(createInput)
		expect(createInput.classList.contains('is-invalid')).toBe(true)
		expect(createInput.getAttribute('aria-invalid')).toBe('true')
		expect(createFeedback.hidden).toBe(false)
		expect(createFeedback.textContent).toBe(
			'A document with this name already exists. Choose another name.',
		)
		await page.elementLocator(createInput).fill('draft-note.txt')
		expect(createInput.classList.contains('is-invalid')).toBe(false)
		expect(createInput.getAttribute('aria-invalid')).toBeNull()
		expect(createFeedback.hidden).toBe(true)
		await page.elementLocator(createInput).fill('release-notes.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		expect(createDialog.element().classList.contains('show')).toBe(true)
		expect(document.activeElement).toBe(createInput)
		expect(createInput.classList.contains('is-invalid')).toBe(true)
		expect(createInput.getAttribute('aria-invalid')).toBe('true')
		expect(createFeedback.hidden).toBe(false)
		expect(createFeedback.textContent).toBe(
			'A document with this name already exists. Choose another name.',
		)
		await page.elementLocator(createInput).fill('draft-note.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		await waitForCondition(
			'Create closes after a valid name',
			() => page.getByRole('dialog').elements().length === 0,
			COMPONENT_WAIT,
		)
		expect(requireValue(documents.value).selected).toBe('draft-note.txt')
		await rename.click()
		await waitForCondition(
			'Rename dialog opens with focus on its field',
			() => document.activeElement === renameInput,
			COMPONENT_WAIT,
		)
		await page.elementLocator(renameInput).fill('')
		await renameDialog.getByRole('button', { name: 'Rename', exact: true }).click()
		const renameFeedback = requireValue(
			renameDialog.element().querySelector<HTMLElement>('[data-form-feedback="name"]'),
		)
		expect(renameDialog.element().classList.contains('show')).toBe(true)
		expect(document.activeElement).toBe(renameInput)
		expect(renameInput.classList.contains('is-invalid')).toBe(true)
		expect(renameFeedback.hidden).toBe(false)
		expect(renameFeedback.textContent).toBe('Enter a name without slash or backslash.')
		await page.elementLocator(renameInput).fill('handoff.txt')
		expect(renameInput.classList.contains('is-invalid')).toBe(false)
		expect(renameFeedback.hidden).toBe(true)
		await renameDialog.getByRole('button', { name: 'Rename', exact: true }).click()
		expect(renameDialog.element().classList.contains('show')).toBe(true)
		expect(document.activeElement).toBe(renameInput)
		expect(renameInput.classList.contains('is-invalid')).toBe(true)
		expect(renameInput.getAttribute('aria-invalid')).toBe('true')
		expect(renameFeedback.hidden).toBe(false)
		expect(renameFeedback.textContent).toBe(
			'A document with this name already exists. Choose another name.',
		)
		await page.elementLocator(renameInput).fill('revised-note.txt')
		expect(renameInput.classList.contains('is-invalid')).toBe(false)
		expect(renameInput.getAttribute('aria-invalid')).toBeNull()
		expect(renameFeedback.hidden).toBe(true)
		await page.elementLocator(renameInput).fill('handoff.txt')
		await renameDialog.getByRole('button', { name: 'Rename', exact: true }).click()
		expect(renameDialog.element().classList.contains('show')).toBe(true)
		expect(document.activeElement).toBe(renameInput)
		expect(renameInput.classList.contains('is-invalid')).toBe(true)
		expect(renameFeedback.hidden).toBe(false)
		expect(renameFeedback.textContent).toBe(
			'A document with this name already exists. Choose another name.',
		)
		await page.elementLocator(renameInput).fill('revised-note.txt')
		await renameDialog.getByRole('button', { name: 'Rename', exact: true }).click()
		await waitForCondition(
			'Rename closes after a valid name',
			() => page.getByRole('dialog').elements().length === 0,
			COMPONENT_WAIT,
		)
		expect(requireValue(documents.value).selected).toBe('revised-note.txt')
	})

	it('keeps the name sentence for empty and slash refusals after invalidate reports a taken name and after reopening', async () => {
		const root = requireValue(host.value)
		const create = page.getByRole('button', { name: 'New', exact: true })
		const createDialog = page.getByRole('dialog', { name: 'New document', exact: true })
		const createInput = requireValue(root.querySelector<HTMLInputElement>('#documents-new-name'))
		await create.click()
		await waitForCondition(
			'New dialog opens with focus on its name field',
			() => document.activeElement === createInput,
			COMPONENT_WAIT,
		)
		await page.elementLocator(createInput).fill('release-notes.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		const feedback = requireValue(
			createDialog.element().querySelector<HTMLElement>('[data-form-feedback="name"]'),
		)
		expect(feedback.textContent).toBe(
			'A document with this name already exists. Choose another name.',
		)
		await page.elementLocator(createInput).fill('')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		expect([feedback.hidden, feedback.textContent]).toStrictEqual([
			false,
			'Enter a name without slash or backslash.',
		])
		await page.elementLocator(createInput).fill('bad\\name.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		expect([feedback.hidden, feedback.textContent]).toStrictEqual([
			false,
			'Enter a name without slash or backslash.',
		])
		await createDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'Cancel closes New dialog',
			() => page.getByRole('dialog').elements().length === 0,
			COMPONENT_WAIT,
		)
		await create.click()
		await waitForCondition(
			'reopened New dialog focuses its name field',
			() => document.activeElement === createInput,
			COMPONENT_WAIT,
		)
		await page.elementLocator(createInput).fill('bad/name.txt')
		await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
		const reopened = requireValue(
			createDialog.element().querySelector<HTMLElement>('[data-form-feedback="name"]'),
		)
		expect([reopened.hidden, reopened.textContent]).toStrictEqual([
			false,
			'Enter a name without slash or backslash.',
		])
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
		await clickAccessible('button', 'Discard')
		expect(editor.element()).toHaveProperty('value', '')
		expect(form.dirty).toBe(false)
		expect(form.status).toBe('editing')
	})

	it('keeps Rename in place while Remove is armed, so a press on Rename opens its dialog', async () => {
		await page.viewport(1280, 900)
		try {
			const root = requireValue(host.value)
			const rename = requireValue(
				root.querySelector<HTMLButtonElement>('button[data-documents-rename]'),
			)
			const remove = requireValue(root.querySelector<HTMLButtonElement>('#documents-remove'))
			const status = requireValue(root.querySelector('[data-documents-status]'))
			const rest = rename.getBoundingClientRect().toJSON()
			const width = remove.getBoundingClientRect().width
			await userEvent.click(remove)
			expect(remove.hasAttribute('data-vn-armed')).toBe(true)
			expect(rename.getBoundingClientRect().toJSON()).toStrictEqual(rest)
			expect(remove.getBoundingClientRect().width).toBe(width)
			await expect.element(remove).toHaveAccessibleName('Remove')
			expect(remove.classList.contains('btn-danger')).toBe(true)
			expect(remove.classList.contains('btn-outline-danger')).toBe(false)
			expect(status.textContent).toBe('Press Remove again. This is permanent.')
			await userEvent.click(rename)
			await expect
				.element(page.getByRole('dialog', { name: 'Rename document', exact: true }))
				.toBeVisible()
			expect(remove.hasAttribute('data-vn-armed')).toBe(false)
			expect(remove.classList.contains('btn-outline-danger')).toBe(true)
			expect(remove.classList.contains('btn-danger')).toBe(false)
			expect(requireValue(documents.value).workspace?.has('release-notes.txt')).toBe(true)
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('focuses dialog inputs and returns focus to New, Rename, and the editor at 390 px and 1200 px', async () => {
		try {
			const root = requireValue(host.value)
			const create = page.getByRole('button', { name: 'New', exact: true })
			const rename = page.getByRole('button', { name: 'Rename', exact: true })
			const createButton = create.element()
			const renameButton = rename.element()
			const editorField = requireValue(root.querySelector<HTMLTextAreaElement>('#documents-text'))
			const createDialog = page.getByRole('dialog', { name: 'New document', exact: true })
			const renameDialog = page.getByRole('dialog', { name: 'Rename document', exact: true })
			const createInput = requireValue(root.querySelector<HTMLInputElement>('#documents-new-name'))
			const renameInput = requireValue(
				root.querySelector<HTMLInputElement>('#documents-rename-name'),
			)
			for (const [index, width] of [390, 1200].entries()) {
				await page.viewport(width, 844)
				await waitForPaint()
				await create.click()
				await waitForCondition(
					'New dialog focuses its name input',
					() => document.activeElement === createInput,
					COMPONENT_WAIT,
				)
				await createDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
				await waitForCondition(
					'Cancel on New returns focus to New',
					() =>
						page.getByRole('dialog').elements().length === 0 &&
						document.activeElement === createButton,
					COMPONENT_WAIT,
				)
				await create.click()
				await waitForCondition(
					'reopened New dialog focuses its name input',
					() => document.activeElement === createInput,
					COMPONENT_WAIT,
				)
				await createDialog.getByRole('button', { name: 'Create', exact: true }).click()
				await waitForCondition(
					'Create moves focus to the document editor',
					() =>
						page.getByRole('dialog').elements().length === 0 &&
						document.activeElement === editorField,
					COMPONENT_WAIT,
				)
				await rename.click()
				await waitForCondition(
					'Rename dialog focuses its name input',
					() => document.activeElement === renameInput,
					COMPONENT_WAIT,
				)
				await renameDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
				await waitForCondition(
					'Cancel on Rename returns focus to Rename',
					() =>
						page.getByRole('dialog').elements().length === 0 &&
						document.activeElement === renameButton,
					COMPONENT_WAIT,
				)
				await rename.click()
				await waitForCondition(
					'reopened Rename dialog focuses its name input',
					() => document.activeElement === renameInput,
					COMPONENT_WAIT,
				)
				await page.elementLocator(renameInput).fill(`renamed-${index}.txt`)
				await renameDialog.getByRole('button', { name: 'Rename', exact: true }).click()
				await waitForCondition(
					'Rename returns focus to Rename',
					() =>
						page.getByRole('dialog').elements().length === 0 &&
						document.activeElement === renameButton,
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(renameButton)
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('paints the workspace status with data-vn-tone, status-dot, and output for Remove and Discard across clean, dirty, armed, and failed states', async () => {
		const root = requireValue(host.value)
		const composition = requireValue(documents.value)
		const strip = requireValue(root.querySelector<HTMLElement>('[data-documents-strip]'))
		const dot = requireValue(strip.firstElementChild)
		const status = requireValue(root.querySelector<HTMLOutputElement>('[data-documents-status]'))
		const remove = requireValue(root.querySelector<HTMLButtonElement>('#documents-remove'))
		const discard = requireValue(root.querySelector<HTMLButtonElement>('#documents-discard'))
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
		expect([
			strip.dataset.vnTone,
			dot.classList.contains('status-dot'),
			dot.getAttribute('aria-hidden'),
			status.getAttribute('for'),
			status.textContent,
		]).toStrictEqual([
			'secondary',
			true,
			'true',
			'documents-remove documents-discard',
			'No unsaved changes.',
		])
		await userEvent.click(remove)
		expect([strip.dataset.vnTone, status.textContent]).toStrictEqual([
			'warning',
			'Press Remove again. This is permanent.',
		])
		await pressKeys('{Escape}')
		expect([strip.dataset.vnTone, status.textContent]).toStrictEqual([
			'secondary',
			'No unsaved changes.',
		])
		await editor.fill('Unsaved draft text')
		expect([strip.dataset.vnTone, status.textContent]).toStrictEqual([
			'secondary',
			'Unsaved changes. Save or Discard first.',
		])
		await userEvent.click(discard)
		expect([
			strip.dataset.vnTone,
			status.textContent,
			discard.classList.contains('btn-danger'),
		]).toStrictEqual(['warning', 'Press Discard again to drop your changes.', true])
		await pressKeys('{Escape}')
		expect([
			strip.dataset.vnTone,
			status.textContent,
			discard.classList.contains('btn-body'),
		]).toStrictEqual(['secondary', 'Unsaved changes. Save or Discard first.', true])
		// Removing the open path from the workspace causes Save to fail on the real store.
		composition.workspace?.remove('release-notes.txt')
		await clickAccessible('button', 'Save')
		expect([
			strip.dataset.vnTone,
			status.textContent,
			status.classList.contains('alert'),
			status.classList.contains('alert-danger'),
			strip.querySelector('svg'),
		]).toStrictEqual(['danger', 'Not saved. Your draft stays. Save again.', false, false, null])
		await userEvent.click(discard)
		expect(strip.dataset.vnTone).toBe('warning')
		await pressKeys('{Escape}')
		expect([strip.dataset.vnTone, status.textContent]).toStrictEqual([
			'danger',
			'Not saved. Your draft stays. Save again.',
		])
	})

	it('keeps the document editor in place across status sentences at 390 px and 1280 px', async () => {
		try {
			const root = requireValue(host.value)
			const composition = requireValue(documents.value)
			const form = requireValue(root.querySelector<HTMLFormElement>('[data-documents-form]'))
			const editorField = requireValue(root.querySelector<HTMLTextAreaElement>('#documents-text'))
			const remove = requireValue(root.querySelector<HTMLButtonElement>('#documents-remove'))
			const discard = requireValue(root.querySelector<HTMLButtonElement>('#documents-discard'))
			const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const offsets: number[] = []
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				await userEvent.click(remove)
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				await pressKeys('{Escape}')
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				await editor.fill(`Draft at ${width}`)
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				await userEvent.click(discard)
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				await pressKeys('{Escape}')
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				const saved = composition.workspace?.read('release-notes.txt') ?? ''
				composition.workspace?.remove('release-notes.txt')
				await clickAccessible('button', 'Save')
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				composition.workspace?.write('release-notes.txt', saved)
				await clickAccessible('button', 'Save')
				offsets.push(
					Math.round(editorField.getBoundingClientRect().top - form.getBoundingClientRect().top),
				)
				expect(offsets).toStrictEqual(offsets.map(() => offsets[0]))
			}
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})
})
