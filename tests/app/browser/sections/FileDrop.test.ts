import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	readContrast,
	readStyle,
	readToken,
	sendFileDrag,
} from '@orkestrel/test/browser'
import { FileDrop } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/file-drop.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the page.
const HELD =
	'.card, .card-body, .card-footer, button, time, [data-tone], [role="status"], figcaption'

describe('FileDrop', () => {
	describe('page-wide drop at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('File drop')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Page-wide drop')
			const held = [...figure.querySelectorAll(HELD)]
			const line = figure.querySelector('[role="status"]')
			const observer = new MutationObserver((records) => {
				const origin = figure.getBoundingClientRect()
				boxes.add(
					held
						.map((node) => node.getBoundingClientRect())
						.map((box) =>
							[box.top - origin.top, box.left - origin.left, box.width, box.height]
								.map((length) => length.toFixed(1))
								.join(' '),
						)
						.join('\n'),
				)
				if (records.some((record) => record.target === line && record.type === 'childList'))
					words.push(line?.textContent ?? '')
			})
			observer.observe(figure, { attributes: true, childList: true, subtree: true })
			observers.add(observer)
			figure.setAttribute('data-observed', '')
			await waitForPaint()
		})

		afterEach(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('tints the whole page under a file drag and reports each batch in one line that holds its box', async () => {
			const figure = resolveSpecimen('Page-wide drop')
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			const input = requireValue(host.querySelector('input'))
			const line = requireValue(host.querySelector<HTMLElement>('[data-tone]'))
			const rest = readStyle(host, 'background-color')
			expect(readStyle(host, 'outline-style')).toBe('none')
			expect(readStyle(line, 'background-color')).toBe('rgba(0, 0, 0, 0)')
			await sendFileDrag('dragEnter', 'heading', 'Papers for HB-2041', ['over.txt'])
			try {
				await sendFileDrag('dragOver', 'heading', 'Papers for HB-2041', ['over.txt'])
				await waitForCondition('the page reads the drag', () => host.matches('[data-vn-over]'))
				await waitForPaint()
				expect(
					matchesColor(
						readStyle(host, 'background-color'),
						readToken(host, '--bs-primary-bg-subtle'),
					),
				).toBe(true)
			} finally {
				await sendFileDrag('dragCancel', 'heading', 'Papers for HB-2041', ['over.txt'])
			}
			await waitForCondition('the drag leaves the page', () => !host.matches('[data-vn-over]'))
			await waitForPaint()
			expect(readStyle(host, 'background-color')).toBe(rest)

			const presses: Event[] = []
			input.addEventListener('click', (event) => {
				event.preventDefault()
				presses.push(event)
			})
			await clickAccessible('button', 'Browse')
			expect(presses).toHaveLength(1)
			dispatchIntakeSelection(input, [new File(['a'], 'rate-sheet.txt', { type: 'text/plain' })])
			await waitForPaint()
			expect(words.at(-1)).toBe('Added rate-sheet.txt. 1 held on this page.')
			expect(line.classList.contains('bg-success-subtle')).toBe(true)
			for (const [files, text] of [
				[
					[new File(['a'], 'route.zip', { type: 'application/zip' })],
					'Refused. route.zip must be PDF, PNG, JPEG, or plain text.',
				],
				[
					[
						new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'dock-photo.png', {
							type: 'image/png',
						}),
					],
					'Refused. dock-photo.png exceeds 5 MiB.',
				],
				[
					Array.from(
						{ length: 6 },
						(_, index) => new File(['a'], `page-${index}.txt`, { type: 'text/plain' }),
					),
					'Refused. Choose up to 5 files per batch.',
				],
			] as const) {
				dispatchFilesDrop(host, files)
				await waitForPaint()
				expect(words.at(-1)).toBe(text)
				expect(line.classList.contains('bg-danger-subtle')).toBe(true)
				expect(readContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
			}
			dispatchFilesDrop(requireValue(figure.querySelector<HTMLElement>('h2')), [
				new File(['a'], 'seal.txt', { type: 'text/plain' }),
				new File(['b'], 'route.txt', { type: 'text/plain' }),
			])
			await waitForPaint()
			expect(words.at(-1)).toBe('Added 2 files. 3 held on this page.')
			// An unreadable restriction refuses the batch the way an unreadable drop entry does.
			input.accept = 'text/*'
			dispatchFilesDrop(host, [new File(['a'], 'seal.txt', { type: 'text/plain' })])
			await waitForPaint()
			expect(words.at(-1)).toBe('Refused. An entry could not be read as a file.')
			expect([...boxes]).toHaveLength(1)
		})

		it('states the count held after each accepted batch, so the same file added a second time changes the status and no box', async () => {
			const figure = resolveSpecimen('Page-wide drop')
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			const input = requireValue(host.querySelector('input'))
			const line = requireValue(host.querySelector<HTMLElement>('[data-tone]'))
			const sheet = new File(['a'], 'rate-sheet.txt', { type: 'text/plain' })
			const shown: string[] = []
			dispatchIntakeSelection(input, [sheet])
			await waitForPaint()
			shown.push(line.innerText.trim())
			dispatchFilesDrop(host, [sheet])
			await waitForPaint()
			shown.push(line.innerText.trim())
			expect(shown).toStrictEqual([
				'Added rate-sheet.txt. 1 held on this page.',
				'Added rate-sheet.txt. 2 held on this page.',
			])
			expect([...boxes]).toHaveLength(1)
		})
	})

	it('starts nothing until a file arrives and takes none after destroy', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerText
		const papers = new FileDrop(host)
		try {
			expect(papers.element).toBe(host)
			expect(host.innerText).toBe(before)
			const frame = requireValue(host.querySelector<HTMLElement>('[data-file-drop-page]'))
			const input = requireValue(frame.querySelector('input'))
			const line = requireValue(frame.querySelector('[role="status"]'))
			dispatchIntakeSelection(input, [new File(['a'], 'seal.txt', { type: 'text/plain' })])
			expect(line.textContent).toBe('Added seal.txt. 1 held on this page.')
			papers.destroy()
			papers.destroy()
			expect(papers.destroyed).toBe(true)
			const presses: Event[] = []
			input.addEventListener('click', (event) => {
				event.preventDefault()
				presses.push(event)
			})
			requireValue(frame.querySelector('button')).click()
			dispatchIntakeSelection(input, [new File(['a'], 'route.txt', { type: 'text/plain' })])
			expect(presses).toHaveLength(0)
			expect(line.textContent).toBe('Added seal.txt. 1 held on this page.')
		} finally {
			papers.destroy()
			host.remove()
		}
	})
})
