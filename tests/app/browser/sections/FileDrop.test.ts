import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	pressKeys,
	readClasses,
	readProtocolPoint,
	readStyle,
	readToken,
	sendFileDrag,
	sendProtocol,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { FileDrop, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { commands, page, server } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/file-drop.html?raw'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	readLabelFindings,
	readLineBoxes,
	readOffsetBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const SPECIMENS = ['Upload queue', 'Picture and portrait', 'Folder field', 'Drop overlay']
// Names the elements whose boxes hold through every state of the page.
const HELD =
	'.card, .card-body, .card-footer, button, time, [data-vn-tone], [role="status"], figcaption'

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
			const line = requireValue(host.querySelector<HTMLElement>('[data-vn-tone]'))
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
			expect(line.dataset.vnTone).toBe('success')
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
				expect(line.dataset.vnTone).toBe('danger')
				expect(readPaintedContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
			}
			dispatchFilesDrop(requireValue(figure.querySelector<HTMLElement>('h2')), [
				new File(['a'], 'seal.txt', { type: 'text/plain' }),
				new File(['b'], 'route.txt', { type: 'text/plain' }),
			])
			await waitForPaint()
			expect(words.at(-1)).toBe('Added 2 files. 3 held on this page.')
			// A malformed restriction refuses the whole batch by its format and names no file.
			input.accept = 'text/*'
			dispatchFilesDrop(host, [new File(['a'], 'seal.txt', { type: 'text/plain' })])
			await waitForPaint()
			expect(words.at(-1)).toBe('Refused. A file must be PDF, PNG, JPEG, or plain text.')
			expect([...boxes]).toHaveLength(1)
		})

		it('states the count held after each accepted batch, so the same file added a second time changes the status and no box', async () => {
			const figure = resolveSpecimen('Page-wide drop')
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			const input = requireValue(host.querySelector('input'))
			const line = requireValue(host.querySelector<HTMLElement>('[data-vn-tone]'))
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

	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		const words = new Map<string, string[]>()
		const observers = new Set<MutationObserver>()

		// One mount serves every case of a look: each case drives its own figure and reads its own log.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('File drop')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
			for (const title of SPECIMENS) {
				const line = requireValue(resolveSpecimen(title).querySelector('[role="status"]'))
				const spoken: string[] = []
				words.set(title, spoken)
				const observer = new MutationObserver(() => spoken.push(line.textContent))
				observer.observe(line, { childList: true })
				observers.add(observer)
			}
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			for (const observer of observers) observer.disconnect()
			observers.clear()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the specimen %s inside its frame with a gap between its blocks at 390 px and 1280 px, and its text over 4.5:1',
			async (title) => {
				const root = document.documentElement
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(readLineBoxes(frame).filter((box) => box.right > edge)).toStrictEqual([])
					const blocks = [...frame.children].map((block) => block.getBoundingClientRect())
					expect(
						blocks.filter((box, index) => {
							const next = blocks[index + 1]
							return next !== undefined && next.top - box.bottom < 4
						}),
					).toStrictEqual([])
				}
				expect(
					[...figure.querySelectorAll('p, label, li, [role="status"], button, figcaption span')]
						.filter((element) => element.checkVisibility() && readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('counts each finished upload, retries the one whose connection closes, stops one, and removes one on the second press, while each row holds its box and the focus stays on its button', async () => {
			const figure = resolveSpecimen('Upload queue')
			const spoken = requireValue(words.get('Upload queue'))
			const list = requireValue(figure.querySelector('ul'))
			const samples = requireValue(figure.querySelector('[data-file-drop-samples]'))
			await clickAccessible('button', 'Samples')
			expect(document.activeElement).toBe(samples)
			expect(list.children).toHaveLength(3)
			expect(readLabelFindings(figure)).toStrictEqual([])
			const shapes = new Set<string>()
			const observer = new MutationObserver(() =>
				shapes.add(
					readOffsetBoxes(list.querySelectorAll('li, button, .progress'), list).join('\n'),
				),
			)
			observer.observe(list, { attributes: true, childList: true, subtree: true })
			const [sheet, form, photo] = [...list.children].map((row) => ({
				button: requireValue(row.querySelector('button')),
				track: requireValue(row.querySelector('.progress')),
				facts: requireValue(row.querySelector<HTMLElement>(':scope > p')),
			}))
			if (!sheet || !form || !photo) throw new Error('Missing upload row')
			try {
				form.button.focus()
				await waitForCondition(
					'the connection of the customs form closes',
					() => form.button.title === 'Retry customs-form.pdf',
					{ budget: 5000 },
				)
				expect(document.activeElement).toBe(form.button)
				expect(form.facts.innerText.replace(/\s+/gu, ' ')).toBe('Failed Connection closed, 640 KiB')
				expect(readPaintedContrast(requireValue(form.facts.firstElementChild))).toBeGreaterThan(4.5)
				await waitForCondition(
					'the photo ends',
					() => photo.button.title === 'Remove dock-photo.png',
					{
						budget: 5000,
					},
				)
				await pressKeys('{Enter}')
				expect(form.button.getAttribute('aria-label')).toBe('Stop customs-form.pdf')
				expect(form.track.getAttribute('aria-valuenow')).toBe('0')
				expect(form.track.firstElementChild?.getAttribute('data-vn-share')).toBe('0')
				await pressKeys('{Enter}')
				expect(form.facts.innerText.replace(/\s+/gu, ' ')).toBe('Stopped 640 KiB')
				await pressKeys('{Enter}')
				await waitForCondition(
					'the customs form ends',
					() => form.button.title === 'Remove customs-form.pdf',
					{
						budget: 5000,
					},
				)
				expect(document.activeElement).toBe(form.button)
				expect(form.track.getAttribute('aria-valuetext')).toBe('Uploaded, 100%')
				await waitForAnimations(list)
				const bar = requireValue(form.track.firstElementChild)
				expect(bar.getAttribute('data-vn-share')).toBe('100')
				expect([...bar.classList].some((name) => name.startsWith('col-'))).toBe(false)
				expect(bar.getBoundingClientRect().width).toBeCloseTo(
					form.track.getBoundingClientRect().width,
					0,
				)
				await pressKeys('{Enter}')
				expect(form.button.classList.contains('btn-danger')).toBe(true)
				expect(list.children).toHaveLength(3)
				expect([...shapes].slice(1)).toStrictEqual([])
				await pressKeys('{Enter}')
				expect(list.children).toHaveLength(2)
				expect(document.activeElement).toBe(photo.button)
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual([
					'0 of 3 files uploaded.',
					'1 of 3 files uploaded.',
					'1 of 3 files uploaded, 1 failed.',
					'2 of 3 files uploaded, 1 failed.',
					'2 of 3 files uploaded.',
					'2 of 3 files uploaded, 1 stopped.',
					'2 of 3 files uploaded.',
					'3 of 3 files uploaded.',
					'Press Remove again to remove customs-form.pdf.',
					// The second press puts the button to rest, then removes, in one task.
					'3 of 3 files uploaded.',
					'2 of 2 files uploaded.',
				])
				const registry = new Set<string>(collectNames(CLASS_NAMES))
				expect(list.querySelectorAll('[style]')).toHaveLength(0)
				expect(
					[...readClasses(list)].filter((name) => !registry.has(name) && !/^bi(?:-|$)/u.test(name)),
				).toStrictEqual([])
				for (const _ of [0, 1, 2, 3]) await pressKeys('{Enter}')
				expect(list.innerText.trim()).toBe('None yet')
				expect(document.activeElement).toBe(figure.querySelector('input'))
				await waitForPaint()
				expect(spoken.splice(0).at(-1)).toBe('No files uploaded.')
				const input = requireValue(figure.querySelector('input'))
				const width = figure.getBoundingClientRect().width
				dispatchIntakeSelection(input, [new File(['a'], `${'manifest'.repeat(12)}.txt`)])
				expect(list.children).toHaveLength(1)
				expect(figure.getBoundingClientRect().width).toBe(width)
				expect(list.scrollWidth).toBe(list.clientWidth)
				await clickAccessible('button', `Stop ${'manifest'.repeat(12)}.txt`)
			} finally {
				observer.disconnect()
			}
		}, 60_000)

		it('fills a square tile and a round frame with the chosen pictures, refuses a file that is no picture, and gives each frame back on Remove', async () => {
			const figure = resolveSpecimen('Picture and portrait')
			const spoken = requireValue(words.get('Picture and portrait'))
			const held = [...figure.querySelectorAll('.card-body, .ratio, button, [role="status"]')]
			const rest = readOffsetBoxes(held, figure)
			const [tile, frame] = [...figure.querySelectorAll<HTMLElement>('[data-vn-intake]')].map(
				(host) => ({
					host,
					input: requireValue(host.querySelector('input')),
					image: requireValue(host.querySelector('img')),
					box: requireValue(host.querySelector('.ratio')),
					buttons: [...host.querySelectorAll('button')],
				}),
			)
			if (!tile || !frame) throw new Error('Missing picture frame')
			const [choose, remove] = tile.buttons
			if (!choose || !remove) throw new Error('Missing picture button')
			for (const { box } of [tile, frame]) {
				const { width, height } = box.getBoundingClientRect()
				expect(Math.abs(width - height)).toBeLessThan(1)
			}
			expect(readStyle(tile.box, 'border-radius')).not.toBe(readStyle(frame.box, 'border-radius'))
			expect(remove.disabled).toBe(true)
			const canvas = document.createElement('canvas')
			canvas.width = 40
			canvas.height = 20
			requireValue(canvas.getContext('2d')).fillRect(0, 0, 40, 20)
			const pixels = await new Promise<Blob>((resolve) =>
				canvas.toBlob((blob) => resolve(requireValue(blob))),
			)
			const urls: string[] = []
			for (const [part, name] of [
				[tile, 'dock-damage.png'],
				[frame, 'driver.png'],
				[tile, 'dock-seal.png'],
			] as const) {
				dispatchFilesDrop(part.host, [new File([pixels], name, { type: 'image/png' })])
				await waitForCondition(`${name} shows`, () => part.image.alt === name)
				urls.push(part.image.src)
				await part.image.decode()
				const box = part.image.getBoundingClientRect()
				expect(Math.abs(box.width - box.height)).toBeLessThan(1)
				expect(readStyle(part.image, 'object-fit')).toBe('cover')
				expect(
					part.buttons.map((button) => [button.innerText.trim(), button.disabled]),
				).toStrictEqual([
					['Replace', false],
					['', false],
				])
			}
			await expect(fetch(requireValue(urls[0]))).rejects.toThrow('Failed to fetch')
			expect((await fetch(requireValue(urls[2]))).ok).toBe(true)
			dispatchFilesDrop(tile.host, [new File(['a'], 'route.pdf', { type: 'application/pdf' })])
			dispatchFilesDrop(tile.host, [new File(['a'], 'torn.png', { type: 'image/png' })])
			await waitForCondition(
				'the torn picture is reported',
				() => spoken.at(-1) === 'torn.png could not be shown.',
			)
			expect(tile.image.src).toBe(urls[2])
			await page.elementLocator(remove).click()
			expect(remove.classList.contains('btn-danger')).toBe(true)
			expect(tile.image.src).toBe(urls[2])
			await page.elementLocator(remove).click()
			expect(document.activeElement).toBe(choose)
			expect([
				remove.disabled,
				choose.innerText.trim(),
				tile.image.checkVisibility(),
			]).toStrictEqual([true, 'Choose', false])
			await expect(fetch(requireValue(urls[2]))).rejects.toThrow('Failed to fetch')
			expect((await fetch(requireValue(urls[1]))).ok).toBe(true)
			await waitForPaint()
			expect(spoken.splice(0)).toStrictEqual([
				'Parcel photo shows dock-damage.png.',
				'Driver portrait shows driver.png.',
				'Parcel photo shows dock-seal.png.',
				'route.pdf is not a picture.',
				'torn.png could not be shown.',
				'Press Remove again to remove parcel photo.',
				// The second press restores the line that stood before arming, then removes, in one task.
				'torn.png could not be shown.',
				'Parcel photo removed.',
			])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)

		it('lists every file of a dropped folder at every depth, and refuses a folder past the limit while the list holds', async () => {
			const figure = resolveSpecimen('Folder field')
			const spoken = requireValue(words.get('Folder field'))
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
			const rest = readOffsetBoxes([host, line], figure)
			const root = 'tmp/drag/section-folder'
			for (const path of ['small/manifest.txt', 'small/lanes/gdynia.txt', 'small/lanes/hull.txt'])
				await commands.writeFile(`${root}/${path}`, 'parcels')
			for (let index = 0; index < 11; index += 1)
				await commands.writeFile(`${root}/large/label-${index}.txt`, 'label')
			host.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			for (const [index, folder] of ['small', 'large'].entries()) {
				for (const type of ['dragEnter', 'dragOver', 'drop'])
					await sendProtocol('Input.dispatchDragEvent', {
						type,
						...readProtocolPoint(host, { x: 20, y: 20 }),
						data: {
							items: [],
							files: [`${server.config.root}/${root}/${folder}`],
							dragOperationsMask: 1,
						},
					})
				await waitForCondition(`the ${folder} folder is read`, () => spoken.length === index + 1)
				expect(
					[...figure.querySelectorAll('li')].map((row) => row.innerText.split(/\s+/u)[0]),
				).toStrictEqual(['gdynia.txt', 'hull.txt', 'manifest.txt'])
			}
			expect(spoken.splice(0)).toStrictEqual([
				'Read 3 files from the folder.',
				'Refused. The folder holds more than 10 files.',
			])
			expect(line.dataset.vnTone).toBe('danger')
			expect(readPaintedContrast(requireValue(line.lastElementChild))).toBeGreaterThan(4.5)
			expect(readOffsetBoxes([host, line], figure)).toStrictEqual(rest)
		}, 60_000)

		it('covers the frame while a file is dragged over it, names the file in work after the release, then leaves, and moves no box', async () => {
			const figure = resolveSpecimen('Drop overlay')
			const spoken = requireValue(words.get('Drop overlay'))
			const host = requireValue(figure.querySelector<HTMLElement>('[data-vn-intake]'))
			const panel = requireValue(host.querySelector<HTMLElement>('[data-file-drop-panel]'))
			const held = [host, ...figure.querySelectorAll('.card, button, [role="status"]')]
			const rest = readOffsetBoxes(held, figure)
			const outline = document.activeElement
			const drag = ['heading', 'Lane rates', ['rates.txt']] as const
			expect(panel.checkVisibility()).toBe(false)
			await sendFileDrag('dragEnter', ...drag)
			try {
				await sendFileDrag('dragOver', ...drag)
				await waitForCondition('the panel covers the frame', () => panel.checkVisibility())
				await waitForPaint()
				expect(panel.innerText.trim()).toBe('Release to add the files')
				expect(readPaintedContrast(requireValue(panel.lastElementChild))).toBeGreaterThan(4.5)
				expect(readOffsetBoxes([panel], host)).toStrictEqual(readOffsetBoxes([host], host))
				const box = host.getBoundingClientRect()
				const under = document.elementFromPoint(box.left + 20, box.top + 20)
				expect(panel.contains(under)).toBe(false)
				await sendFileDrag('dragCancel', ...drag)
				await waitForCondition('the panel leaves with the drag', () => !panel.checkVisibility())
				expect(spoken).toStrictEqual([])
				await commands.writeFile('tmp/drag/rates.txt', 'rates')
				for (const type of ['dragEnter', 'dragOver', 'drop'])
					await sendProtocol('Input.dispatchDragEvent', {
						type,
						...readProtocolPoint(requireValue(host.querySelector('h2')), { x: 10, y: 10 }),
						data: {
							items: [],
							files: [`${server.config.root}/tmp/drag/rates.txt`],
							dragOperationsMask: 1,
						},
					})
			} finally {
				await sendFileDrag('dragCancel', ...drag)
			}
			await waitForCondition(
				'the panel names the file in work',
				() => panel.checkVisibility() && panel.innerText.trim() === 'Processing rates.txt',
				{ interval: 5 },
			)
			expect(panel.querySelector('.spinner-border')?.checkVisibility()).toBe(true)
			await waitForCondition('the panel leaves after the work', () => !panel.checkVisibility())
			expect(document.activeElement).toBe(outline)
			await waitForPaint()
			dispatchFilesDrop(host, [new File(['a'], 'route.zip', { type: 'application/zip' })])
			await waitForPaint()
			expect(panel.checkVisibility()).toBe(false)
			expect(spoken.splice(0)).toStrictEqual([
				'Processing rates.txt',
				'Added rates.txt. 1 held on this page.',
				'Refused. route.zip must be PDF, PNG, JPEG, or plain text.',
			])
			expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
		}, 60_000)
	})

	it('starts no upload on load, then stops the runs, revokes each picture, and answers no control after destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const files = new FileDrop(host)
		try {
			const queue = requireValue(host.querySelector('[data-file-drop-queue]'))
			const samples = requireValue(queue.querySelector<HTMLElement>('[data-file-drop-samples]'))
			const list = requireValue(queue.querySelector('ul'))
			const status = requireValue(queue.querySelector('[role="status"]'))
			const photo = requireValue(host.querySelector<HTMLElement>('[data-file-drop-picture]'))
			const image = requireValue(photo.querySelector('img'))
			const panel = requireValue(host.querySelector('[data-file-drop-panel]'))
			await waitForDelay(700)
			expect(list.innerText.trim()).toBe('None yet')
			expect(status.textContent).toBe('No files uploaded.')
			samples.click()
			expect(list.children).toHaveLength(3)
			const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>'
			dispatchFilesDrop(photo, [new File([drawing], 'seal.svg', { type: 'image/svg+xml' })])
			await waitForCondition('the picture shows', () => image.alt === 'seal.svg')
			const { src } = image
			expect((await fetch(src)).ok).toBe(true)
			files.destroy()
			await expect(fetch(src)).rejects.toThrow('Failed to fetch')
			const after = queue.innerHTML
			await waitForDelay(1300)
			samples.click()
			for (const button of list.querySelectorAll('button')) button.click()
			requireValue(panel.parentElement).setAttribute('data-vn-over', '')
			await waitForDelay(0)
			expect(queue.innerHTML).toBe(after)
			expect(panel.classList.contains('d-none')).toBe(true)
		} finally {
			files.destroy()
			host.remove()
		}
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

	it('keeps a later upload count on Escape as another file finishes while Remove is armed', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const files = new FileDrop(host)
		try {
			const queue = requireValue(host.querySelector('[data-file-drop-queue]'))
			const samples = requireValue(queue.querySelector<HTMLElement>('[data-file-drop-samples]'))
			const list = requireValue(queue.querySelector('ul'))
			const line = requireValue(queue.querySelector<HTMLElement>('[data-vn-tone]'))
			const status = requireValue(queue.querySelector('[role="status"]'))
			samples.click()
			const sheet = requireValue(list.children[0]?.querySelector('button'))
			const photo = requireValue(list.children[2]?.querySelector('button'))
			await waitForCondition(
				'the first upload finishes',
				() => sheet.title === 'Remove rate-sheet.txt',
				{ budget: 5000 },
			)
			sheet.click()
			expect(sheet.classList.contains('btn-danger')).toBe(true)
			expect(status.textContent).toBe('Press Remove again to remove rate-sheet.txt.')
			expect(line.dataset.vnTone).toBe('warning')
			await waitForCondition(
				'the remaining upload finishes',
				() => photo.title === 'Remove dock-photo.png',
				{ budget: 5000 },
			)
			expect(sheet.classList.contains('btn-danger')).toBe(true)
			expect(status.textContent).toBe('2 of 3 files uploaded, 1 failed.')
			expect(line.dataset.vnTone).toBe('danger')
			await pressKeys('{Escape}')
			expect(sheet.classList.contains('btn-danger')).toBe(false)
			expect(status.textContent).toBe('2 of 3 files uploaded, 1 failed.')
			expect(line.dataset.vnTone).toBe('danger')
		} finally {
			files.destroy()
			host.remove()
		}
	})

	it('keeps a later picture status on Escape as the other frame decodes while Remove is armed', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const files = new FileDrop(host)
		try {
			const card = requireValue(host.querySelector('[data-file-drop-pictures]'))
			const line = requireValue(card.querySelector<HTMLElement>('[data-vn-tone]'))
			const status = requireValue(card.querySelector('[role="status"]'))
			const [photo, portrait] = [...card.querySelectorAll<HTMLElement>('[data-file-drop-picture]')]
			const photoHost = requireValue(photo)
			const portraitHost = requireValue(portrait)
			const photoImage = requireValue(photoHost.querySelector('img'))
			const portraitImage = requireValue(portraitHost.querySelector('img'))
			const remove = requireValue(
				photoHost.querySelector<HTMLButtonElement>('[data-file-drop-remove]'),
			)
			const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>'
			dispatchFilesDrop(photoHost, [new File([drawing], 'seal.svg', { type: 'image/svg+xml' })])
			await waitForCondition('the photo shows', () => photoImage.alt === 'seal.svg')
			remove.click()
			expect(remove.classList.contains('btn-danger')).toBe(true)
			expect(status.textContent).toBe('Press Remove again to remove parcel photo.')
			expect(line.dataset.vnTone).toBe('warning')
			dispatchFilesDrop(portraitHost, [
				new File([drawing], 'driver.svg', { type: 'image/svg+xml' }),
			])
			await waitForCondition('the portrait shows', () => portraitImage.alt === 'driver.svg')
			expect(remove.classList.contains('btn-danger')).toBe(true)
			expect(status.textContent).toBe('Driver portrait shows driver.svg.')
			expect(line.dataset.vnTone).toBe('success')
			await pressKeys('{Escape}')
			expect(remove.classList.contains('btn-danger')).toBe(false)
			expect(status.textContent).toBe('Driver portrait shows driver.svg.')
			expect(line.dataset.vnTone).toBe('success')
		} finally {
			files.destroy()
			host.remove()
		}
	})
})
