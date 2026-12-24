import { requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	matchesColor,
	readBackdrop,
	readPerception,
	readStates,
	readToken,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Files', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([390])(
		'keeps Files pane scrolling unnested and centres its empty block at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const list = page.getByRole('region', { name: 'File list', exact: true }).element()
			const empty = requireValue(list.querySelector<HTMLElement>('[data-files-empty]'))
			const heading = requireValue(empty.querySelector('h3'))
			const box = empty.getBoundingClientRect()
			const content = requireValue(heading.parentElement).getBoundingClientRect()
			expect(
				Math.abs((box.top + box.bottom) / 2 - (content.top + content.bottom) / 2),
			).toBeLessThanOrEqual(1)
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing file input')
			for (const batch of [0, 1])
				dispatchIntakeSelection(
					input,
					Array.from(
						{ length: 5 },
						(_, index) =>
							new File(['text'], `long-file-${batch}-${index}-${'name'.repeat(20)}.txt`, {
								type: 'text/plain',
							}),
					),
				)
			const frame = requireValue(document.querySelector<HTMLElement>('[data-files-frame]'))
			const window = requireValue(frame.closest<HTMLElement>('[data-vn-intake]'))
			expect(frame.scrollHeight).toBeLessThanOrEqual(frame.clientHeight + 1)
			expect(window.scrollHeight).toBeLessThanOrEqual(window.clientHeight + 1)
			expect(list.scrollHeight > list.clientHeight + 1).toBe(width >= 992)
			expect(window.clientHeight).toBeCloseTo(
				width >= 992 ? innerHeight * 0.75 - 2 : window.scrollHeight,
				0,
			)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		},
	)

	it('admits equivalent picker and drop handler fixtures, preserving empty selections', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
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

	it('renders safe metadata and independent duplicate identities with removal focus', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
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
		const details = readPerception('File details')
		expect(details).toContain(file.name)
		expect(details).toContain('Declared type Unknown')
		expect(details).toContain('Size 4 bytes')
		// The last-modified time reads in the one date form every page uses, in UTC.
		expect(details).toContain('Nov 14, 2023, 22:13 UTC')
		// The header names the file once, so the list that follows it holds no Name row to repeat it.
		expect(details).toContain(
			`${file.name} Unknown type · 4 bytes Declared type Unknown Size 4 bytes Last modified Nov 14, 2023, 22:13 UTC`,
		)
		expect(details).not.toContain('Name ')
		expect(document.querySelector('#files img')).toBeNull()
		const first = page
			.getByRole('button', { name: `Select ${file.name}, file-1`, exact: true })
			.element()
		const second = page
			.getByRole('button', { name: `Select ${file.name}, file-2`, exact: true })
			.element()
		expect(readStates(first)).toContain('pressed=true')
		expect(readStates(second)).toContain('pressed=false')
		expect(first.textContent).toContain('Unknown type · 4 bytes · file-1')
		expect(first.firstElementChild?.firstElementChild?.classList.contains('bi-file-earmark')).toBe(
			true,
		)
		expect(first.parentElement?.classList.contains('active')).toBe(true)
		expect(second.parentElement?.classList.contains('active')).toBe(false)
		expect(
			matchesColor(getComputedStyle(first).color, readToken(first, '--bs-list-group-active-color')),
		).toBe(true)
		expect(
			matchesColor(
				readBackdrop(first, CANVAS_COLOR),
				readToken(first, '--bs-list-group-active-bg'),
			),
		).toBe(true)
		expect(getComputedStyle(requireValue(first.lastElementChild?.lastElementChild)).color).toBe(
			getComputedStyle(first).color,
		)
		const remove = page
			.getByRole('button', { name: `Remove ${file.name}, file-1`, exact: true })
			.element()
		expect(remove.textContent).toBe('')
		expect(remove.firstElementChild?.classList.contains('bi-x-lg')).toBe(true)
		expect(getComputedStyle(remove).textDecorationLine).toBe('none')
		expect(remove.classList.contains('btn-outline-light')).toBe(true)
		await page.getByRole('button', { name: `Select ${file.name}, file-2`, exact: true }).click()
		expect(document.activeElement).toBe(second)
		expect(readStates(second)).toContain('pressed=true')
		expect(readStates(first)).toContain('pressed=false')
		expect(first.parentElement?.classList.contains('active')).toBe(false)
		expect(second.parentElement?.classList.contains('active')).toBe(true)
		// The Remove control follows its row: danger at rest, light on the selected row's solid fill.
		expect([
			remove.classList.contains('btn-outline-danger'),
			remove.classList.contains('btn-outline-light'),
		]).toEqual([true, false])
		await page.getByRole('button', { name: `Remove ${file.name}, file-1`, exact: true }).click()
		expect(readStates(second)).toContain('pressed=true')
		expect(document.activeElement).toBe(second)
		await page.getByRole('button', { name: `Remove ${file.name}, file-2`, exact: true }).click()
		expect(document.activeElement).toBe(
			page.getByRole('button', { name: 'Select last.txt, file-3', exact: true }).element(),
		)
		expect(readPerception('File details')).toContain('last.txt')
		await page.getByRole('button', { name: 'Remove last.txt, file-3', exact: true }).click()
		expect(document.activeElement).toBe(input)
		expect(readPerception('File details')).toContain('Add a file to see its details.')
		dispatchIntakeSelection(input, [file])
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		await page.getByRole('button', { name: 'Confirm', exact: true }).click()
		expect(document.activeElement).toBe(input)
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
	})
})
