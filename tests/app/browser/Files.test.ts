import { Files } from '@app/browser'
import { createSplitterPlugin, Registry } from '@src/browser'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { clickAccessible, readPerception, readStates } from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	buildShowcase,
	clickContents,
	destroyShowcase,
	dispatchIntakeSelection,
	dispatchFilesDrop,
} from '../../setupBrowser.js'

afterEach(() => {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
})

describe('Files', () => {
	it('admits equivalent picker and drop handler fixtures, preserving empty selections', async () => {
		await buildShowcase()
		await clickContents('Files')
		const input = page.getByLabelText('Add files', { exact: true }).element()
		expect(input).toBeInstanceOf(HTMLInputElement)
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		expect(input.multiple).toBe(true)
		expect(input.disabled).toBe(false)
		expect(input.accept).toBe(
			'.pdf,.png,.jpg,.jpeg,.txt,application/pdf,image/png,image/jpeg,text/plain',
		)
		const file = new File(['notes'], 'planning.txt', {
			type: 'text/plain',
			lastModified: 1700000000000,
		})
		dispatchIntakeSelection(input, [file])
		expect(input.value).toBe('')
		expect(input.files?.length).toBe(0)
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		dispatchFilesDrop(intake, [file])
		expect(readPerception('Files status')).toBe('1 file added. 2 held on this page.')
		expect(
			page.getByRole('button', { name: 'Select planning.txt, file-1', exact: true }).element(),
		).toBeDefined()
		expect(
			page.getByRole('button', { name: 'Select planning.txt, file-2', exact: true }).element(),
		).toBeDefined()
		dispatchIntakeSelection(input, [])
		expect(readPerception('Files status')).toBe('1 file added. 2 held on this page.')
		expect(readPerception('File list')).toContain('2 files')
	})

	it('refuses a mixed batch atomically and reports every issue from handler fixtures', async () => {
		await buildShowcase()
		await clickContents('Files')
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const valid = new File(['accepted'], 'accepted.txt', { type: 'text/plain' })
		const invalid = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'unaccepted.exe', {
			type: 'application/octet-stream',
		})
		dispatchIntakeSelection(input, [valid, invalid])
		expect(readPerception('Files status')).toBe(
			'No files added. unaccepted.exe must be PDF, PNG, JPEG, or plain text. unaccepted.exe exceeds 5 MiB.',
		)
		expect(readPerception('File list')).toContain('0 files')
		dispatchFilesDrop(requireValue(input.closest<HTMLElement>('[data-vn-intake]')), [
			valid,
			invalid,
		])
		expect(readPerception('File list')).toContain('0 files')
		expect(readPerception('Files status')).toContain('unaccepted.exe exceeds 5 MiB.')
		dispatchIntakeSelection(
			input,
			Array.from({ length: 6 }, () => valid),
		)
		expect(readPerception('Files status')).toBe('No files added. Choose up to 5 files per batch.')
		expect(readPerception('File list')).toContain('0 files')
	})

	it('vetoes additions beyond the held-list cap separately from the engine batch cap', async () => {
		await buildShowcase()
		await clickContents('Files')
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const batch = Array.from({ length: 5 }, (_, index) => new File(['text'], `record-${index}.txt`))
		dispatchIntakeSelection(input, batch)
		dispatchIntakeSelection(input, batch)
		expect(readPerception('File list')).toContain('10 files')
		dispatchIntakeSelection(input, [requireValue(batch[0])])
		expect(readPerception('Files status')).toBe(
			'No files added. Hold up to 10 files on this page. Remove files or reset to make room.',
		)
		expect(readPerception('File list')).toContain('10 files')
		expect(input.value).toBe('')
	})

	it('renders safe metadata and independent duplicate identities with removal focus', async () => {
		await buildShowcase()
		await clickContents('Files')
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const file = new File(['text'], '<img src=x onerror=throw(1)>.txt', {
			lastModified: 1700000000000,
		})
		dispatchIntakeSelection(input, [
			file,
			file,
			new File(['last'], 'last.txt', { type: 'text/plain' }),
		])
		expect(readPerception('File details')).toContain(file.name)
		expect(readPerception('File details')).toContain('Declared type Unknown')
		expect(readPerception('File details')).toContain('Size 4 bytes')
		expect(readPerception('File details')).toContain(
			new Date(1700000000000).toLocaleString('en-US'),
		)
		expect(document.querySelector('#files img')).toBeNull()
		const first = page
			.getByRole('button', { name: `Select ${file.name}, file-1`, exact: true })
			.element()
		const second = page
			.getByRole('button', { name: `Select ${file.name}, file-2`, exact: true })
			.element()
		expect(readStates(first)).toContain('pressed=true')
		expect(readStates(second)).toContain('pressed=false')
		await clickAccessible('button', `Select ${file.name}, file-2`)
		expect(document.activeElement).toBe(second)
		expect(readStates(second)).toContain('pressed=true')
		expect(readStates(first)).toContain('pressed=false')
		await clickAccessible('button', `Remove ${file.name}, file-1`)
		expect(readStates(second)).toContain('pressed=true')
		expect(document.activeElement).toBe(second)
		await clickAccessible('button', `Remove ${file.name}, file-2`)
		expect(document.activeElement).toBe(
			page.getByRole('button', { name: 'Select last.txt, file-3', exact: true }).element(),
		)
		expect(readPerception('File details')).toContain('last.txt')
		await clickAccessible('button', 'Remove last.txt, file-3')
		expect(document.activeElement).toBe(input)
		expect(readPerception('File details')).toContain('Select a file to review its details.')
		dispatchIntakeSelection(input, [file])
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		await clickAccessible('button', 'Reset files')
		expect(document.activeElement).toBe(input)
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
	})

	it('preserves expanded ratio, collapse, entries, and input focus across physical axes and hidden navigation', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await clickContents('Files')
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [new File(['text'], 'retained.txt')])
			const separator = page
				.getByRole('separator', { name: 'File list size', exact: true })
				.element()
			const panes = requireValue(separator.parentElement)
			const originalEngine = requireValue(
				new Registry(document).component(createSplitterPlugin(), panes),
			)
			await clickAccessible('button', 'Larger list')
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			expect(document.activeElement).toBe(
				page.getByRole('button', { name: 'Larger list', exact: true }).element(),
			)
			input.focus()
			await page.viewport(390, 844)
			await waitForCondition(
				'Files changes to stacked panes',
				() => separator.getAttribute('aria-orientation') === 'horizontal',
			)
			expect(originalEngine.destroyed).toBe(true)
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			expect(document.activeElement).toBe(input)
			await clickAccessible('button', 'Hide list')
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await page.viewport(1280, 800)
			await waitForCondition(
				'Files restores side-by-side collapsed panes',
				() => separator.getAttribute('aria-orientation') === 'vertical',
			)
			expect(separator.getAttribute('aria-valuenow')).toBe('0')
			await clickAccessible('button', 'Show list')
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			await page.viewport(767, 844)
			await waitForCondition(
				'Files stacks immediately below md',
				() => separator.getAttribute('aria-orientation') === 'horizontal',
			)
			await page.viewport(768, 844)
			await waitForCondition(
				'Files uses adjacent panes at md',
				() => separator.getAttribute('aria-orientation') === 'vertical',
			)
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			await clickContents('Board')
			await page.viewport(390, 844)
			expect(separator.getAttribute('aria-orientation')).toBe('vertical')
			await clickContents('Files')
			await waitForCondition(
				'Files deferred axis reconciliation',
				() => separator.getAttribute('aria-orientation') === 'horizontal',
			)
			expect(readPerception('File list')).toContain('retained.txt')
			expect(readPerception('File details')).toContain('retained.txt')
			await clickAccessible('button', 'Reset files')
			expect(separator.getAttribute('aria-valuenow')).toBe('45')
			expect(separator.getAttribute('aria-valuetext')).toBe('45%')
			expect(readPerception('File list')).toContain('0 files')
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('releases engine and attachment ownership before recreating on the same host', () => {
		const host = document.createElement('section')
		document.body.append(host)
		let files = new Files(host)
		try {
			const input = requireValue(host.querySelector('input'))
			dispatchIntakeSelection(input, [new File(['text'], 'single.txt')])
			expect(host.querySelector('[data-files-count]')?.textContent).toBe('1 file')
			files.destroy()
			files.destroy()
			expect(host.childNodes.length).toBe(0)
			files = new Files(host)
			const next = requireValue(host.querySelector('input'))
			dispatchIntakeSelection(next, [new File(['text'], 'single.txt')])
			expect(host.querySelector('[data-files-count]')?.textContent).toBe('1 file')
			expect(host.querySelectorAll('[data-files-entry]')).toHaveLength(1)
		} finally {
			files.destroy()
			host.remove()
		}
	})
})
