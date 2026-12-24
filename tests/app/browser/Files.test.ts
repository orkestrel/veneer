import { Files } from '@app/browser'
import {
	createVeneerSplitterPlugin,
	emitEngineEvent,
	VENEER_INTAKE_EVENTS,
	VeneerRegistry,
	VENEER_SPLITTER_EVENTS,
} from '@src/browser'
import { TOKEN_NAMES } from '@src/core'
import { createRecorder, requireValue, waitForCondition, waitForEvent } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	clickAccessible,
	createDragEvent,
	matchesColor,
	pressKeys,
	readBackdrop,
	readColorContrast,
	readContrast,
	readPerception,
	readStates,
	readStyle,
	readToken,
	traverseAccessibleWithin,
	waitForFrame,
	sendProtocol,
	readProtocolPoint,
} from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	buildShowcase,
	applyTheme,
	destroyShowcase,
	dispatchIntakeSelection,
	dispatchFilesDrop,
	FILE_CAPTURE_ACTIONS,
	releaseNativeDrag,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

describe('Files', () => {
	afterEach(() => {
		destroyShowcase()
		history.replaceState(null, '', `${location.pathname}${location.search}`)
	})

	it.each([320, 360, 390, 440])(
		'keeps phone file feedback natural and resize controls aligned at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
				const slot = requireValue(status.parentElement)
				const size = page.getByRole('group', { name: 'List size', exact: true }).element()
				const hide = page.getByRole('button', { name: 'Hide list', exact: true }).element()
				console.info('Phone Files geometry', {
					width,
					slot: slot.clientHeight,
					status: status.clientHeight,
					size: size.getBoundingClientRect().left,
					hide: hide.getBoundingClientRect().left,
				})
				expect.soft(slot.clientHeight).toBe(status.clientHeight)
				expect.soft(size.getBoundingClientRect().left).toBe(hide.getBoundingClientRect().left)
			} finally {
				destroyShowcase()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each([390, 1280])(
		'keeps Files pane scrolling unnested and centres its empty block at %i px',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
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
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each(['light', 'dark'])(
		"paints the selected file row with Bootstrap's solid active fill around a Remove control that reads on it in %s",
		async (theme) => {
			await buildShowcase()
			await applyTheme(theme)
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing file input')
			dispatchIntakeSelection(input, [new File(['text'], 'selected.txt', { type: 'text/plain' })])
			const remove = page
				.getByRole('button', { name: 'Remove selected.txt, file-1', exact: true })
				.element()
			const row = requireValue(remove.parentElement)
			expect(row.classList.contains('active')).toBe(true)
			expect(
				matchesColor(readBackdrop(row, CANVAS_COLOR), readToken(row, '--bs-list-group-active-bg')),
			).toBe(true)
			expect(remove.classList.contains('btn-outline-light')).toBe(true)
			expect(readContrast(row, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
			// The glyph-only Remove takes Bootstrap's light outline on the solid row, which reads at the
			// non-text bar where the danger outline would not.
			const glyph = readColorContrast(row, readStyle(remove, 'color'))
			const edge = readColorContrast(row, readStyle(remove, 'border-top-color'))
			console.info('Files selected Remove', JSON.stringify({ theme, glyph, edge }))
			expect(Math.min(glyph, edge)).toBeGreaterThanOrEqual(3)
		},
	)

	it('paints the whole intake window during a file drag and clears it on departure', async () => {
		await buildShowcase()
		await applyTheme('light')
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
		const bar = page.getByRole('group', { name: 'Panes', exact: true })
		const window = requireValue(bar.element().parentElement)
		const band = requireValue(window.firstElementChild)
		const input = page.getByLabelText('Add files', { exact: true }).element()
		const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
		expect(window.getAttribute('data-vn-intake')).toBe(input.id)
		expect(band.contains(input)).toBe(true)
		expect(band.contains(status)).toBe(true)
		expect(input.getBoundingClientRect().height).toBeGreaterThan(0)
		expect(status.getBoundingClientRect().width).toBeCloseTo(
			band.getBoundingClientRect().width - 32,
			0,
		)
		expect(
			bar
				.getByRole('button')
				.elements()
				.map((button) => button.textContent),
		).toEqual(['Hide list', 'Reset', 'Smaller list', 'Larger list'])
		expect(window.hasAttribute('data-vn-over')).toBe(false)
		const transfer = new DataTransfer()
		transfer.items.add(new File(['over'], 'over.txt', { type: 'text/plain' }))
		window.dispatchEvent(
			createDragEvent('dragenter', { dataTransfer: transfer, bubbles: true, cancelable: true }),
		)
		window.dispatchEvent(
			createDragEvent('dragover', { dataTransfer: transfer, bubbles: true, cancelable: true }),
		)
		expect(window.hasAttribute('data-vn-over')).toBe(true)
		expect(getComputedStyle(window).outlineStyle).toBe('dashed')
		expect(getComputedStyle(window).outlineWidth).toBe('2px')
		// The band paints a translucent surface, so the window's tint shows through it and covers the
		// whole window; an opaque band would keep its own tone beside the tint.
		const tint = readBackdrop(window, CANVAS_COLOR)
		expect(matchesColor(tint, readToken(window, '--bs-primary-bg-subtle'))).toBe(true)
		const list = page.getByRole('region', { name: 'File list', exact: true }).element()
		expect(matchesColor(readBackdrop(list, CANVAS_COLOR), tint)).toBe(true)
		const shown = readBackdrop(band, CANVAS_COLOR)
		expect(
			Math.max(
				...tint.slice(0, 3).map((channel, index) => Math.abs(channel - requireValue(shown[index]))),
			),
		).toBeLessThanOrEqual(8)
		expect(readContrast(band, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
		expect(band.hasAttribute('data-vn-over')).toBe(false)
		window.dispatchEvent(createDragEvent('dragleave', { dataTransfer: transfer, bubbles: true }))
		expect(window.hasAttribute('data-vn-over')).toBe(false)
		expect(readPerception('Files status')).toBe('No files added.')
		expect(readPerception('File list')).toContain('0 files')
	})

	it('translates sparse refusal event fixtures without blaming good.txt after unreadable gaps', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		const bad = new File(['bad'], 'bad.exe')
		const good = new File(['good'], 'good.txt')
		// Event fixtures prove application translation; they do not fabricate unreadable native items.
		emitEngineEvent(
			intake,
			VENEER_INTAKE_EVENTS.refuse,
			{
				by: 'drop',
				files: [bad, good],
				issues: [
					{ reason: 'payload', index: 0 },
					{ reason: 'format', index: 1 },
				],
			},
			false,
		)
		expect(readPerception('Files status')).not.toContain('good.txt')
		expect(readPerception('Files status')).toBe(
			'A dropped entry could not be read as a file. Choose files with Add files instead. A file must be PDF, PNG, JPEG, or plain text.',
		)
		expect(readPerception('File list')).toContain('0 files')
		emitEngineEvent(
			intake,
			VENEER_INTAKE_EVENTS.refuse,
			{
				by: 'drop',
				files: [bad, good],
				issues: [
					{ reason: 'count' },
					{ reason: 'payload', index: 0 },
					{ reason: 'format', index: 1 },
					{ reason: 'size', index: 1 },
					{ reason: 'payload', index: 2 },
				],
			},
			false,
		)
		expect(readPerception('Files status')).toBe(
			'Choose up to 5 files per batch. A dropped entry could not be read as a file. Choose files with Add files instead. A file must be PDF, PNG, JPEG, or plain text. A file exceeds 5 MiB. A dropped entry could not be read as a file. Choose files with Add files instead.',
		)
		expect(readPerception('File list')).toContain('0 files')
		dispatchFilesDrop(intake, [bad, good])
		expect(readPerception('Files status')).toBe(
			'No files added. bad.exe must be PDF, PNG, JPEG, or plain text.',
		)
		dispatchIntakeSelection(input, [bad, good])
		expect(readPerception('Files status')).toBe(
			'No files added. bad.exe must be PDF, PNG, JPEG, or plain text.',
		)
	})

	it.each(FILE_CAPTURE_ACTIONS)(
		'retires native capture without late movement or completion on %s',
		async (action) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const input = page.getByLabelText('Add files', { exact: true }).element()
				if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
				dispatchIntakeSelection(input, [new File(['text'], 'retained.txt')])
				await traverseAccessibleWithin('Files', 'button', 'Reset')
				const reset = page.getByRole('button', { name: 'Reset', exact: true }).element()
				const separator = page
					.getByRole('separator', { name: 'File list size', exact: true })
					.element()
				const panes = requireValue(separator.parentElement)
				const registry = new VeneerRegistry(document)
				const engine = requireValue(registry.component(createVeneerSplitterPlugin(), panes))
				const ends = createRecorder<[Event]>()
				panes.addEventListener(VENEER_SPLITTER_EVENTS.end, ends.handler)
				separator.scrollIntoView({ block: 'center', behavior: 'instant' })
				const rect = separator.getBoundingClientRect()
				const point = readProtocolPoint(separator, { x: rect.width / 2, y: rect.height / 2 })
				const destination = readProtocolPoint(separator, {
					x: rect.width / 2 + 90,
					y: rect.height / 2,
				})
				const pressed = waitForEvent<[Event]>(
					(listener) => separator.addEventListener('pointerdown', listener, { once: true }),
					'the separator press',
				)
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mousePressed',
					...point,
					button: 'left',
					buttons: 1,
					clickCount: 1,
				})
				const [press] = await pressed
				const pointer = press instanceof PointerEvent ? press.pointerId : 0
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...destination,
					button: 'left',
					buttons: 1,
				})
				await waitForCondition('Files native drag moves the expanded ratio', () => engine.size > 45)
				const moved = engine.size
				expect(engine.resizing).toBe(true)
				expect(separator.hasPointerCapture(pointer)).toBe(true)
				expect(document.activeElement).toBe(reset)
				const proposals = createRecorder<[Event]>()
				panes.addEventListener(VENEER_SPLITTER_EVENTS.change, proposals.handler)
				const banner = document.documentElement.style.getPropertyValue(
					TOKEN_NAMES.veneer.sticky.size,
				)
				// A held file arms Reset on its first press, so the second press resets.
				for (const keys of action === 'Reset' ? ['{Enter}{Enter}'] : []) await pressKeys(keys)
				for (const width of action === 'Reset' ? [] : [390]) await page.viewport(width, 844)
				await waitForCondition('Files retires the captured controller', () => engine.destroyed)
				panes.removeEventListener(VENEER_SPLITTER_EVENTS.change, proposals.handler)
				// An axis flip also changes the banner's height, and the sticky engine's write on the root
				// runs the splitter's geometry check before Files reconciles, so the engine cancels the
				// gesture back to the ratio it started from before Files recreates it on the new axis.
				// Reset retires the engine without a proposal or a completion.
				expect({
					banner:
						document.documentElement.style.getPropertyValue(TOKEN_NAMES.veneer.sticky.size) !==
						banner,
					proposals: proposals.calls.map(([event]): unknown =>
						event instanceof CustomEvent ? event.detail : undefined,
					),
					ends: ends.calls.map(([event]): unknown =>
						event instanceof CustomEvent ? event.detail : undefined,
					),
				}).toEqual(
					action === 'Reset'
						? { banner: false, proposals: [], ends: [] }
						: {
								banner: true,
								proposals: [{ from: moved, to: 45, by: 'restore' }],
								ends: [{ from: 45, to: 45, canceled: true }],
							},
				)
				const current = requireValue(registry.component(createVeneerSplitterPlugin(), panes))
				expect(current).not.toBe(engine)
				expect(engine.resizing).toBe(false)
				expect(separator.hasPointerCapture(pointer)).toBe(false)
				expect(current.destroyed).toBe(false)
				expect(current.resizing).toBe(false)
				expect(current.collapsed).toBe(false)
				expect(current.size).toBe(45)
				expect(separator.getAttribute('aria-orientation')).toBe(
					action === 'Reset' ? 'vertical' : 'horizontal',
				)
				expect(separator.getAttribute('aria-valuenow')).toBe(String(current.size))
				expect(readPerception('File list')).toContain(
					action === 'Reset' ? '0 files' : '1 file retained.txt',
				)
				expect(readPerception('File details')).toContain(
					action === 'Reset'
						? 'File details No file selected Add a file to see its details.'
						: 'retained.txt',
				)
				expect(readPerception('Files status')).toBe(
					action === 'Reset'
						? 'Files reset. No files added.'
						: '1 file added. 1 held on this page.',
				)
				expect(document.activeElement).toBe(action === 'Reset' ? input : reset)
				const changes = createRecorder<[Event]>()
				panes.addEventListener(VENEER_SPLITTER_EVENTS.change, changes.handler)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...destination,
					button: 'left',
					buttons: 1,
				})
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...destination,
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				await waitForFrame()
				expect(current.size).toBe(45)
				expect(current.resizing).toBe(false)
				expect(changes.count).toBe(0)
				expect(ends.count).toBe(action === 'Reset' ? 0 : 1)
			} finally {
				await releaseNativeDrag()
				await page.viewport(original.width, original.height)
			}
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

	it('refuses a mixed batch atomically and reports every issue from handler fixtures', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const valid = new File(['accepted'], 'accepted.txt', { type: 'text/plain' })
		const invalid = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'unaccepted.exe', {
			type: 'application/octet-stream',
		})
		dispatchIntakeSelection(input, [valid, invalid])
		const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
		expect(status.classList.contains('alert-danger')).toBe(true)
		expect(status.firstElementChild?.classList.contains('bi-exclamation-octagon-fill')).toBe(true)
		expect(status.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
		// A refusal paints as a danger alert whose text reads at 4.5:1 on its own surface, where the
		// light-mode danger text color alone read 4.25:1 on the band.
		expect(
			matchesColor(
				readStyle(status, 'background-color'),
				readToken(status, '--bs-danger-bg-subtle'),
			),
		).toBe(true)
		expect(readContrast(status, CANVAS_COLOR)).toBeGreaterThanOrEqual(4.5)
		expect(readPerception('Files status')).toBe(
			'unaccepted.exe: must be PDF, PNG, JPEG, or plain text. unaccepted.exe: exceeds 5 MiB.',
		)
		const rows = status.querySelectorAll('ul.list-unstyled.mb-0 > li')
		expect(rows).toHaveLength(2)
		expect(rows[0]?.textContent).toBe('unaccepted.exe: must be PDF, PNG, JPEG, or plain text.')
		expect(rows[1]?.textContent).toBe('unaccepted.exe: exceeds 5 MiB.')
		expect(readPerception('File list')).toContain('0 files')
		dispatchFilesDrop(requireValue(input.closest<HTMLElement>('[data-vn-intake]')), [
			valid,
			invalid,
		])
		expect(readPerception('File list')).toContain('0 files')
		expect(readPerception('Files status')).toContain('unaccepted.exe: exceeds 5 MiB.')
		dispatchIntakeSelection(
			input,
			Array.from({ length: 6 }, () => valid),
		)
		expect(readPerception('Files status')).toBe('No files added. Choose up to 5 files per batch.')
		expect(readPerception('File list')).toContain('0 files')
		dispatchIntakeSelection(input, [valid])
		expect(status.classList.contains('alert-danger')).toBe(false)
		expect(status.children).toHaveLength(0)
		expect(matchesColor(readStyle(status, 'background-color'), 'rgba(0, 0, 0, 0)')).toBe(true)
		expect(readPerception('File list')).toContain('1 file')
	})

	it('vetoes additions beyond the held-list cap separately from the engine batch cap', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const batch = Array.from({ length: 5 }, (_, index) => new File(['text'], `record-${index}.txt`))
		dispatchIntakeSelection(input, batch)
		dispatchIntakeSelection(input, batch)
		expect(readPerception('File list')).toContain('10 files')
		dispatchIntakeSelection(input, [requireValue(batch[0])])
		expect(readPerception('Files status')).toBe(
			'No files added. Hold up to 10 files on this page. Remove files or Reset to make room.',
		)
		expect(readPerception('File list')).toContain('10 files')
		expect(input.value).toBe('')
		expect(
			page
				.getByRole('status', { name: 'Files status', exact: true })
				.element()
				.classList.contains('alert-danger'),
		).toBe(true)
	})

	it.each(['Hide list', 'Larger list', 'Select planning.txt, file-1'])(
		'returns the status to a count of held files after %s, where a refusal no longer holds',
		async (action) => {
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [new File(['plan'], 'planning.txt', { type: 'text/plain' })])
			dispatchIntakeSelection(input, [new File(['bad'], 'unaccepted.exe')])
			const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
			expect(status.classList.contains('alert-danger')).toBe(true)
			await clickAccessible('button', action)
			expect(readPerception('Files status')).toBe('1 file held on this page.')
			expect(status.classList.contains('alert-danger')).toBe(false)
			expect(status.children).toHaveLength(0)
		},
	)

	it('returns the status to a count of held files after a keyboard resize of the panes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 844)
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [new File(['bad'], 'unaccepted.exe')])
			expect(readPerception('Files status')).toBe(
				'No files added. unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
			)
			await traverseAccessibleWithin('Files', 'separator', 'File list size')
			await pressKeys('{ArrowRight}')
			expect(
				page
					.getByRole('separator', { name: 'File list size', exact: true })
					.element()
					.getAttribute('aria-valuenow'),
			).toBe('50')
			expect(readPerception('Files status')).toBe('No files added.')
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it.each([390, 1280])(
		'holds the Files window from lg and flows naturally below it through counts and refusals at %i px',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const input = page.getByLabelText('Add files', { exact: true }).element()
				if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
				const window = requireValue(
					page.getByRole('group', { name: 'Panes', exact: true }).element().parentElement,
				)
				const batch = Array.from(
					{ length: 5 },
					(_, index) => new File(['text'], `record-${index}.txt`, { type: 'text/plain' }),
				)
				const heights = [window.getBoundingClientRect().height]
				dispatchIntakeSelection(input, [requireValue(batch[0])])
				heights.push(window.getBoundingClientRect().height)
				dispatchIntakeSelection(input, [new File(['bad'], 'unaccepted.exe')])
				heights.push(window.getBoundingClientRect().height)
				dispatchIntakeSelection(
					input,
					Array.from({ length: 6 }, () => requireValue(batch[0])),
				)
				heights.push(window.getBoundingClientRect().height)
				dispatchIntakeSelection(input, batch)
				dispatchIntakeSelection(input, batch.slice(0, 4))
				expect(readPerception('Files status')).toBe('4 files added. 10 held on this page.')
				dispatchIntakeSelection(input, [requireValue(batch[0])])
				expect(readPerception('Files status')).toContain('No files added. Hold up to 10 files')
				heights.push(window.getBoundingClientRect().height)
				expect(
					heights.every((height) => Math.round(height) === Math.round(requireValue(heights[0]))),
				).toBe(width >= 992)
				expect(requireValue(heights[2]) > requireValue(heights[1])).toBe(width < 992)
				expect(requireValue(heights[3]) > requireValue(heights[1])).toBe(width < 992)
				expect(requireValue(heights[4]) > requireValue(heights[1])).toBe(width < 992)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each([390, 1280])(
		'caps the list at 55 percent and leaves the details the rest, with the declared type and size readable, at %i px',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const input = page.getByLabelText('Add files', { exact: true }).element()
				if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
				dispatchIntakeSelection(input, [new File(['plan'], 'planning.txt', { type: 'text/plain' })])
				const vertical = width < 768
				const separator = page
					.getByRole('separator', { name: 'File list size', exact: true })
					.element()
				await traverseAccessibleWithin('Files', 'separator', 'File list size')
				await pressKeys('{End}')
				expect(separator.getAttribute('aria-valuenow')).toBe('55')
				expect(separator.getAttribute('aria-valuemax')).toBe('55')
				await pressKeys(vertical ? '{ArrowDown}' : '{ArrowRight}')
				expect(separator.getAttribute('aria-valuenow')).toBe('55')
				expect(
					page
						.getByRole('button', { name: 'Larger list', exact: true })
						.element()
						.getAttribute('aria-disabled'),
				).toBe('true')
				// The cap leaves the details the larger part of what the handle does not take.
				const host = requireValue(separator.parentElement)
				const details = page.getByRole('region', { name: 'File details', exact: true }).element()
				const extent = vertical
					? host.getBoundingClientRect().height
					: host.getBoundingClientRect().width
				const share = vertical
					? details.getBoundingClientRect().height
					: details.getBoundingClientRect().width
				expect(
					width >= 992 ? share / (extent - 24) : details.scrollHeight / details.clientHeight,
				).toBeCloseTo(width >= 992 ? 0.45 : 1, 2)
				// The header names the file, so the list reads the declared type, the size, and the time.
				expect(Array.from(details.querySelectorAll('dt'), (term) => term.textContent)).toEqual([
					'Declared type',
					'Size',
					'Last modified',
				])
				// At 390 the cap keeps the declared type and the size inside the pane without a scroll.
				const frame = details.getBoundingClientRect()
				for (const term of Array.from(details.querySelectorAll('dt')).slice(0, 2)) {
					const value = requireValue(term.nextElementSibling).getBoundingClientRect()
					expect(value.bottom, `${term.textContent}`).toBeLessThanOrEqual(frame.bottom)
				}
				expect(details.scrollTop).toBe(0)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('keeps the declared type and size readable beside a long file name at 320 px', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(320, 844)
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [
				new File(
					['Note'],
					'Planning notes for the October workspace review and the follow-up file intake and pane sizing checks.txt',
					{ type: 'text/plain' },
				),
			])
			const details = page.getByRole('region', { name: 'File details', exact: true }).element()
			const frame = details.getBoundingClientRect()
			const terms = Array.from(details.querySelectorAll('dt'))
			expect(terms.map((term) => term.textContent)).toEqual([
				'Declared type',
				'Size',
				'Last modified',
			])
			// The name wraps over several lines in the header and appears nowhere else in the pane.
			expect(details.textContent?.split('Planning notes').length).toBe(2)
			for (const term of terms.slice(0, 2)) {
				const value = requireValue(term.nextElementSibling).getBoundingClientRect()
				expect(value.bottom, `${term.textContent}`).toBeLessThanOrEqual(frame.bottom)
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it.each([
		[320, 2],
		[390, 2],
		[1280, 1],
	])(
		'keeps Reset on the row of Hide list and wraps only the list size group at %i px, over %i rows',
		async (width, rows) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const bar = page.getByRole('group', { name: 'Panes', exact: true }).element()
				const [hide, reset, smaller, larger] = Array.from(bar.querySelectorAll('button'))
				const middles = [hide, reset, smaller, larger].map((button) => {
					const box = requireValue(button).getBoundingClientRect()
					return Math.round((box.top + box.bottom) / 2)
				})
				// Reset shares Hide list's row at every width, and the group holds the second row alone.
				expect(middles[1]).toBe(middles[0])
				expect(middles[3]).toBe(middles[2])
				expect(new Set(middles).size).toBe(rows)
				expect(Math.sign(requireValue(middles[2]) - requireValue(middles[0]))).toBe(
					rows === 2 ? 1 : 0,
				)
				// The group sits at the trailing edge of the bar's content, as Reset did.
				const content = bar.getBoundingClientRect().right - 16
				expect(requireValue(larger).getBoundingClientRect().right).toBeCloseTo(content, 0)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each([1280, 390])(
		'starts the details at the toolbar content edge with the list hidden, and keeps the handle focusable, at %i px',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Files', exact: true })
					.click()
				const input = page.getByLabelText('Add files', { exact: true }).element()
				if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
				dispatchIntakeSelection(input, [new File(['plan'], 'planning.txt', { type: 'text/plain' })])
				await clickAccessible('button', 'Hide list')
				const show = page.getByRole('button', { name: 'Show list', exact: true }).element()
				const separator = page
					.getByRole('separator', { name: 'File list size', exact: true })
					.element()
				const details = page.getByRole('region', { name: 'File details', exact: true }).element()
				const heading = requireValue(details.querySelector('h2'))
				// The toolbar pads its content by one step and the pane by one step, so the two content
				// edges meet only when the separator takes no room.
				expect(heading.getBoundingClientRect().left).toBeCloseTo(
					show.getBoundingClientRect().left,
					0,
				)
				const vertical = width < 768
				const handle = separator.getBoundingClientRect()
				expect(vertical ? handle.height : handle.width).toBe(0)
				const host = requireValue(separator.parentElement)
				expect(
					vertical ? details.getBoundingClientRect().top : details.getBoundingClientRect().left,
				).toBe(vertical ? host.getBoundingClientRect().top : host.getBoundingClientRect().left)
				separator.focus()
				expect(document.activeElement).toBe(separator)
				await clickAccessible('button', 'Show list')
				expect(separator.getBoundingClientRect()[vertical ? 'height' : 'width']).toBe(24)
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
	)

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
		expect(readPerception('File details')).toContain(file.name)
		expect(readPerception('File details')).toContain('Declared type Unknown')
		expect(readPerception('File details')).toContain('Size 4 bytes')
		// The last-modified time reads in the one date form every page uses, in UTC.
		expect(readPerception('File details')).toContain('Nov 14, 2023, 22:13 UTC')
		// The header names the file once, so the list that follows it holds no Name row to repeat it.
		expect(readPerception('File details')).toContain(
			`${file.name} Unknown type · 4 bytes Declared type Unknown Size 4 bytes Last modified Nov 14, 2023, 22:13 UTC`,
		)
		expect(readPerception('File details')).not.toContain('Name ')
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
		await clickAccessible('button', `Select ${file.name}, file-2`)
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
		expect(readPerception('File details')).toContain('Add a file to see its details.')
		dispatchIntakeSelection(input, [file])
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		await clickAccessible('button', 'Reset')
		await clickAccessible('button', 'Confirm')
		expect(document.activeElement).toBe(input)
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
	})

	it('arms Reset while files are held, names the loss inside the status cell, and resets on the second press', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 844)
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [
				new File(['one'], 'manifest.txt', { type: 'text/plain' }),
				new File(['two'], 'invoice.txt', { type: 'text/plain' }),
			])
			const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
			const cell = requireValue(status.parentElement).getBoundingClientRect().height
			const reset = page.getByRole('button', { name: 'Reset', exact: true }).element()
			await clickAccessible('button', 'Reset')
			expect(readPerception('File list')).toContain('2 files')
			expect(reset.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(reset)
			expect(readPerception('Files status')).toBe(
				'Reset removes every held file and restores the list size. Choose Confirm to reset.',
			)
			// The warning fits the cell the refusal sizer holds from lg, so the window keeps its height.
			expect(requireValue(status.parentElement).getBoundingClientRect().height).toBe(cell)
			await pressKeys('{Escape}')
			expect(reset.hasAttribute('data-vn-armed')).toBe(false)
			expect(readPerception('Files status')).toBe('2 files held on this page.')
			await clickAccessible('button', 'Reset')
			await clickAccessible('button', 'Confirm')
			expect(readPerception('File list')).toContain('0 files')
			expect(readPerception('Files status')).toBe('Files reset. No files added.')
			expect(document.activeElement).toBe(input)
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it('resets the list size on the first press of Reset while no file is held', async () => {
		await buildShowcase()
		await page
			.getByRole('navigation', { name: 'Examples', exact: true })
			.getByRole('link', { name: 'Files', exact: true })
			.click()
		const separator = page.getByRole('separator', { name: 'File list size', exact: true }).element()
		await clickAccessible('button', 'Larger list')
		expect(separator.getAttribute('aria-valuenow')).toBe('50')
		const reset = page.getByRole('button', { name: 'Reset', exact: true }).element()
		await clickAccessible('button', 'Reset')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		expect(separator.getAttribute('aria-valuenow')).toBe('45')
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
	})

	it('preserves expanded ratio, collapse, entries, and input focus across physical axes and hidden navigation', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			const input = page.getByLabelText('Add files', { exact: true }).element()
			if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(input, [new File(['text'], 'retained.txt')])
			const separator = page
				.getByRole('separator', { name: 'File list size', exact: true })
				.element()
			const panes = requireValue(separator.parentElement)
			const frame = requireValue(panes.parentElement)
			const window = requireValue(frame.closest<HTMLElement>('[data-vn-intake]'))
			expect(window.classList.contains('svh-lg-75')).toBe(true)
			for (const retired of ['ratio', 'ratio-21x9', 'vh-100'])
				expect(frame.classList.contains(retired)).toBe(false)
			expect(window.getBoundingClientRect().height).toBeCloseTo(innerHeight * 0.75, 0)
			const originalEngine = requireValue(
				new VeneerRegistry(document).component(createVeneerSplitterPlugin(), panes),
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
			expect(window.classList.contains('svh-lg-75')).toBe(true)
			for (const retired of ['ratio', 'ratio-21x9', 'vh-100'])
				expect(frame.classList.contains(retired)).toBe(false)
			expect(frame.scrollHeight).toBe(frame.clientHeight)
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
			expect(frame.scrollHeight).toBe(frame.clientHeight)
			await page.viewport(768, 844)
			await waitForCondition(
				'Files uses adjacent panes at md',
				() => separator.getAttribute('aria-orientation') === 'vertical',
			)
			expect(frame.scrollHeight).toBe(frame.clientHeight)
			expect(separator.getAttribute('aria-valuenow')).toBe('50')
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Board', exact: true })
				.click()
			await page.viewport(320, 844)
			expect(separator.getAttribute('aria-orientation')).toBe('vertical')
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Files', exact: true })
				.click()
			await waitForCondition(
				'Files deferred axis reconciliation',
				() => separator.getAttribute('aria-orientation') === 'horizontal',
			)
			expect(readPerception('File list')).toContain('retained.txt')
			expect(readPerception('File details')).toContain('retained.txt')
			await settleShowcaseScroll()
			const list = page.getByRole('region', { name: 'File list', exact: true }).element()
			const remove = page
				.getByRole('button', { name: 'Remove retained.txt, file-1', exact: true })
				.element()
			expect(list.scrollHeight).toBe(list.clientHeight)
			expect(frame.scrollHeight).toBe(frame.clientHeight)
			expect(remove.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				list.getBoundingClientRect().top,
			)
			expect(remove.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				list.getBoundingClientRect().bottom,
			)
			// The banner wraps to two rows at 320, so the first row can start under the fold; the
			// document scroll reaches it whole and the list itself never scrolls.
			// The root scrolls smoothly and lands on a whole pixel, so the reading rounds the box.
			remove.scrollIntoView({ block: 'nearest' })
			await waitForCondition('the document scroll reaches Remove whole', () => {
				const box = remove.getBoundingClientRect()
				return Math.round(box.top) >= 0 && Math.round(box.bottom) <= innerHeight
			})
			const reached = remove.getBoundingClientRect()
			expect(list.scrollTop).toBe(0)
			expect(
				remove.contains(
					document.elementFromPoint(
						reached.left + reached.width / 2,
						reached.top + reached.height / 2,
					),
				),
			).toBe(true)
			await clickAccessible('button', 'Reset')
			await clickAccessible('button', 'Confirm')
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
		try {
			const first = new Files(host)
			try {
				const input = requireValue(host.querySelector('input'))
				dispatchIntakeSelection(input, [new File(['text'], 'single.txt')])
				expect(host.querySelector('[data-files-count]')?.textContent).toBe('1 file')
				first.destroy()
				first.destroy()
				expect(host.childNodes.length).toBe(0)
			} finally {
				first.destroy()
			}
			const second = new Files(host)
			try {
				const next = requireValue(host.querySelector('input'))
				dispatchIntakeSelection(next, [new File(['text'], 'single.txt')])
				expect(host.querySelector('[data-files-count]')?.textContent).toBe('1 file')
				expect(host.querySelectorAll('[data-files-entry]')).toHaveLength(1)
			} finally {
				second.destroy()
			}
		} finally {
			host.remove()
		}
	})
})
