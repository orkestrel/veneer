import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	matchesColor,
	pressKeys,
	readBackdrop,
	readClasses,
	readName,
	readPerception,
	readStates,
	readStyle,
	readToken,
} from '@orkestrel/test/browser'
import { createVeneerIntake } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { collectNames } from '../../../app/browser/helpers.js'
import { ICONS } from '../../../app/browser/templates.js'
import {
	buildShowcase,
	collectTextNodes,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	enterExample,
	readLabelFindings,
	resetShowcase,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const NOTE = new File(['notes'], 'planning.txt', { type: 'text/plain' })
const REFUSED = new File(['0'], 'first.exe', { type: 'application/octet-stream' })
// The registry's classes, and the tokens each icon's own markup carries.
const ADMITTED: ReadonlySet<string> = new Set([
	...collectNames(CLASS_NAMES),
	...Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
])

describe('Files', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it.each([320, 1280])(
		'keeps the pane bar in place while the status under it changes its height, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Files')
			const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
			const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
			const strip = requireValue(intake.querySelector('[data-files-strip]'))
			const bar = page.getByRole('group', { name: 'List pane', exact: true }).element()
			const places: number[] = []
			const heights: number[] = []
			for (const batch of [[], [NOTE], [REFUSED, REFUSED, REFUSED]]) {
				dispatchIntakeSelection(input, batch)
				places.push(bar.getBoundingClientRect().top - intake.getBoundingClientRect().top)
				heights.push(Math.round(strip.getBoundingClientRect().height))
			}
			expect(Math.max(...places) - Math.min(...places)).toBeLessThanOrEqual(0.5)
			// Control: the batch of three refusals grows the status, so the bar had a cause to move.
			expect(new Set(heights).size).toBeGreaterThan(1)
		},
	)

	it('speaks the armed Reset, a refusal of one file, a refusal of two files, and an add one time each through the status output', async () => {
		await buildShowcase()
		await enterExample('Files')
		const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const secondRefused = new File(['0'], 'second.exe', { type: 'application/octet-stream' })
		const spoken: string[] = []
		const observer = new MutationObserver(() => spoken.push(status.textContent))
		observer.observe(status, { childList: true, characterData: true, subtree: true })
		try {
			dispatchIntakeSelection(input, [NOTE])
			await Promise.resolve()
			expect(spoken).toStrictEqual(['1 file added. 1 held on this page.'])
			dispatchIntakeSelection(input, [REFUSED])
			await Promise.resolve()
			expect(spoken).toStrictEqual([
				'1 file added. 1 held on this page.',
				'No files added. first.exe must be PDF, PNG, JPEG, or plain text.',
			])
			dispatchIntakeSelection(input, [REFUSED, secondRefused])
			await Promise.resolve()
			expect(spoken).toHaveLength(3)
			expect(
				Array.from(status.querySelectorAll('ul.list-unstyled > li'), (row) => row.textContent),
			).toStrictEqual([
				'first.exe: must be PDF, PNG, JPEG, or plain text.',
				'second.exe: must be PDF, PNG, JPEG, or plain text.',
			])
			await page.getByRole('button', { name: 'Reset', exact: true }).click()
			await Promise.resolve()
			expect(spoken).toHaveLength(4)
			expect(spoken[3]).toBe('Press Reset again to remove every held file.')
		} finally {
			observer.disconnect()
		}
	})

	it('draws one dashed drop boundary at rest, around the Add files help and input, and marks the whole window until a drag leaves', async () => {
		await buildShowcase()
		await enterExample('Files')
		const intake = requireValue(document.querySelector<HTMLElement>('#files [data-vn-intake]'))
		const zone = requireValue(intake.querySelector<HTMLElement>('.card-header .drop-zone'))
		expect(['rounded-3', 'p-3'].every((name) => zone.classList.contains(name))).toBe(true)
		expect(readStyle(zone, 'outline-width')).toBe('2px')
		expect(
			[intake, ...intake.querySelectorAll('*')].filter(
				(element) => readStyle(element, 'outline-style') === 'dashed',
			),
		).toStrictEqual([zone])
		expect(
			['#files-help', '#files-input', 'label', '[data-files-strip]'].map(
				(selector) => zone.querySelector(selector) !== null,
			),
		).toStrictEqual([true, true, false, false])
		const [label, strip] = ['label', '[data-files-strip]'].map((selector) =>
			requireValue(intake.querySelector(selector)).getBoundingClientRect(),
		)
		const box = zone.getBoundingClientRect()
		expect(requireValue(label).bottom).toBeLessThanOrEqual(box.top)
		expect(requireValue(strip).top).toBeGreaterThanOrEqual(box.bottom)
		const rest = readStyle(intake, 'background-color')
		const transfer = new DataTransfer()
		transfer.items.add(NOTE)
		intake.dispatchEvent(
			new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: transfer }),
		)
		expect(intake.hasAttribute('data-vn-over')).toBe(true)
		expect(readStyle(intake, 'outline-style')).toBe('dashed')
		expect(readStyle(intake, 'background-color')).not.toBe(rest)
		intake.dispatchEvent(
			new DragEvent('dragleave', { bubbles: true, cancelable: true, dataTransfer: transfer }),
		)
		expect(readStyle(intake, 'outline-style')).not.toBe('dashed')
		expect(readStyle(intake, 'background-color')).toBe(rest)
	})

	it('states its size and count limits in the markup of the window, which alone refuse a sixth file and a byte over 5 MiB', async () => {
		await buildShowcase()
		await enterExample('Files')
		const intake = requireValue(document.querySelector<HTMLElement>('#files [data-vn-intake]'))
		expect([
			intake.getAttribute('data-vn-limit-size'),
			intake.getAttribute('data-vn-limit-count'),
		]).toStrictEqual(['5242880', '5'])
		const six = Array.from({ length: 6 }, () => NOTE)
		const large = new File([new Uint8Array(5_242_881)], 'large.txt', { type: 'text/plain' })
		const input = requireValue(intake.querySelector('input'))
		dispatchIntakeSelection(input, six)
		expect(readPerception('Files status')).toBe('No files added. Choose up to 5 files per batch.')
		dispatchIntakeSelection(input, [large])
		expect(readPerception('Files status')).toBe('No files added. large.txt exceeds 5 MiB.')
		// The window's markup, borrowed by an intake that names no limit, refuses the same batches.
		const copy = intake.cloneNode(true)
		if (!(copy instanceof HTMLElement)) throw new Error('A cloned element is an element')
		intake.after(copy)
		const refusals = createRecorder<[readonly string[]]>()
		const accepted = createRecorder<[number]>()
		const borrowed = requireValue(copy.querySelector('input'))
		const alone = createVeneerIntake(copy, {
			on: {
				refuse: (event) => refusals.handler(event.detail.issues.map((issue) => issue.reason)),
				accept: (event) => accepted.handler(event.detail.files.length),
			},
		})
		try {
			for (const batch of [six, [large], six.slice(1)]) dispatchIntakeSelection(borrowed, batch)
			expect(refusals.calls).toStrictEqual([[['count']], [['size']]])
			expect(accepted.calls).toStrictEqual([[5]])
		} finally {
			alone.destroy()
			copy.remove()
		}
	})

	it.each([
		[320, ['Hide', 'Reset']],
		[390, ['Hide', 'Reset']],
		[768, ['Hide', 'Smaller', 'Larger', 'Reset']],
		[1280, ['Hide', 'Smaller', 'Larger', 'Reset']],
	])(
		'stands the pane toolbar controls at natural widths in one row without overflow at %i px, naming %j',
		async (width, names) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterExample('Files')
			const bar = page.getByRole('group', { name: 'List pane', exact: true }).element()
			expect(bar.classList.contains('btn-toolbar')).toBe(true)
			const buttons = Array.from(bar.querySelectorAll<HTMLElement>('button')).filter((button) =>
				button.checkVisibility(),
			)
			expect(buttons.map((button) => readName(button))).toStrictEqual(names)
			const boxes = buttons.map((button) => button.getBoundingClientRect())
			expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(1)
			expect(
				boxes.every((box, index) => index === 0 || box.left > requireValue(boxes[index - 1]).left),
			).toBe(true)
			expect(requireValue(boxes.at(-1)).left - requireValue(boxes.at(-2)).right).toBeGreaterThan(8)
			expect(bar.querySelector('.btn-group.btn-group-sm')?.querySelectorAll('button')).toHaveLength(
				2,
			)
			expect(
				buttons.filter(
					(button) => !['btn', 'btn-body'].every((name) => button.classList.contains(name)),
				),
			).toStrictEqual([])
			requireValue(buttons[0]).focus()
			const stops = [readName(requireValue(document.activeElement))]
			for (const _ of buttons.slice(1)) {
				await pressKeys('{Tab}')
				stops.push(readName(requireValue(document.activeElement)))
			}
			expect(stops).toStrictEqual(names)
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
		},
	)

	it('offers no size control and no separator while its panes stack at 390 px, keeps Hide and Reset working there, and grows the list by Larger at 1280 px', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterExample('Files')
		const list = requireValue(document.querySelector<HTMLElement>('#files-primary'))
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const bar = page.getByRole('group', { name: 'List pane', exact: true })
		const separator = page.getByRole('separator', { name: 'File list size', exact: true })
		dispatchIntakeSelection(input, [NOTE])
		expect(
			Array.from(bar.element().querySelectorAll('button'))
				.filter((button) => button.checkVisibility())
				.map((button) => readName(button)),
		).toStrictEqual(['Hide', 'Reset'])
		expect(separator.elements()).toHaveLength(0)
		// A page-wide Splitter plugin adopts every marked host, so the stacked panes carry no marker
		// and no size.
		const panes = requireValue(document.querySelector<HTMLElement>('[data-files-panes]'))
		expect([panes.hasAttribute('data-vn-splitter'), [...panes.style]]).toStrictEqual([false, []])
		expect(
			Array.from(document.querySelectorAll('#files [role="separator"]')).filter((element) =>
				element.checkVisibility(),
			),
		).toStrictEqual([])
		// The list carries the edge between the stacked panes, so the edge leaves with it.
		const edge = requireValue(list.querySelector(':scope > .border-bottom'))
		expect(edge.checkVisibility()).toBe(true)
		await bar.getByRole('button', { name: 'Hide', exact: true }).click()
		expect(list.checkVisibility()).toBe(false)
		// A hidden list stays hidden across the breakpoint in both directions.
		await page.viewport(1280, 844)
		await waitForCondition('the separator returns', () => separator.elements().length === 1)
		expect(list.checkVisibility()).toBe(false)
		expect(panes.hasAttribute('data-vn-splitter')).toBe(true)
		await page.viewport(390, 844)
		// The sheet hides the separator before the window hears of its width and drops the engine.
		await waitForCondition(
			'the separator and its engine leave',
			() => separator.elements().length === 0 && !panes.hasAttribute('data-vn-splitter'),
		)
		expect(list.checkVisibility()).toBe(false)
		expect([panes.hasAttribute('data-vn-splitter'), [...panes.style]]).toStrictEqual([false, []])
		await bar.getByRole('button', { name: 'Show', exact: true }).click()
		expect(list.checkVisibility()).toBe(true)
		await bar.getByRole('button', { name: 'Hide', exact: true }).click()
		await bar.getByRole('button', { name: 'Reset', exact: true }).click()
		await bar.getByRole('button', { name: 'Reset', exact: true }).click()
		expect(list.checkVisibility()).toBe(true)
		expect(document.activeElement).toBe(input)
		await page.viewport(1280, 844)
		await waitForCondition('the separator returns again', () => separator.elements().length === 1)
		expect(edge.checkVisibility()).toBe(false)
		expect(bar.getByRole('button', { name: 'Smaller', exact: true }).elements()).toHaveLength(1)
		const width = list.getBoundingClientRect().width
		await bar.getByRole('button', { name: 'Larger', exact: true }).click()
		expect(list.getBoundingClientRect().width).toBeGreaterThan(width)
	}, 30_000)

	it('reads each status through the shared status dot and tint, fills every tone but the neutral one, and turns the armed Reset red', async () => {
		await buildShowcase()
		await enterExample('Files')
		const strip = requireValue(document.querySelector<HTMLElement>('[data-files-strip]'))
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const reset = page.getByRole('button', { name: 'Reset', exact: true })
		const dot = requireValue(strip.firstElementChild)
		const tints = /\b(?:bg|text)-\w+-(?:subtle|emphasis)\b/gu
		expect(strip.hasAttribute('data-vn-tone')).toBe(true)
		expect(strip.classList.contains('align-items-center')).toBe(true)
		expect(strip.querySelectorAll('[data-files-tone]')).toHaveLength(0)
		expect(strip.querySelector('.min-lh-2')).toBeNull()
		expect(strip.dataset.vnTone).toBe('secondary')
		expect(dot.classList.contains('status-dot')).toBe(true)
		expect(dot.getAttribute('aria-hidden')).toBe('true')
		expect(readStyle(strip, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		for (const [batch, tone, clear] of [
			[[NOTE], 'success', false],
			[[REFUSED], 'danger', false],
		] as const) {
			dispatchIntakeSelection(input, batch)
			expect(strip.dataset.vnTone).toBe(tone)
			expect(dot.classList.contains('status-dot')).toBe(true)
			expect(dot.classList.contains('invisible')).toBe(false)
			expect(strip.className.match(tints)).toBeNull()
			expect(readStyle(strip, 'background-color') === 'rgba(0, 0, 0, 0)').toBe(clear)
		}
		await reset.click()
		expect(strip.dataset.vnTone).toBe('warning')
		expect(dot.classList.contains('status-dot')).toBe(true)
		expect(strip.className.match(tints)).toBeNull()
		expect(readStyle(strip, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
		expect([...reset.element().classList]).toContain('btn-danger')
		expect([...reset.element().classList]).not.toContain('btn-body')
		await pressKeys('{Escape}')
		expect(strip.dataset.vnTone).toBe('danger')
		expect(readPerception('Files status')).toBe(
			'No files added. first.exe must be PDF, PNG, JPEG, or plain text.',
		)
		expect(dot.classList.contains('status-dot')).toBe(true)
		expect(strip.className.match(tints)).toBeNull()
		expect(readStyle(strip, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
		expect([...reset.element().classList]).toContain('btn-body')
		expect([...reset.element().classList]).not.toContain('btn-danger')
		await reset.click()
		await reset.click()
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
		expect(strip.dataset.vnTone).toBe('success')
		expect(dot.classList.contains('status-dot')).toBe(true)
		expect(strip.className.match(tints)).toBeNull()
		expect(readStyle(strip, 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
		expect([...reset.element().classList]).toContain('btn-body')
	})

	it('sets the window as one card on the body surface, under one structural label a section, with monospace figures where they stand alone', async () => {
		await buildShowcase()
		await enterExample('Files')
		const stage = requireValue(document.querySelector('#files'))
		const intake = requireValue(stage.querySelector('[data-vn-intake]'))
		expect(['card', 'shadow-sm'].every((name) => intake.classList.contains(name))).toBe(true)
		expect(intake.querySelectorAll('.card')).toHaveLength(0)
		expect(intake.parentElement?.closest('.card') ?? null).toBeNull()
		const labels = Array.from(intake.querySelectorAll('label, h2'))
		expect(labels.map((label) => label.textContent)).toStrictEqual([
			'Add files',
			'Your files',
			'File details',
		])
		expect(
			labels.filter(
				(label) =>
					!label.matches('.small.text-uppercase.fw-semibold.font-monospace.text-body-secondary'),
			),
		).toStrictEqual([])
		const input = page.getByLabelText('Add files', { exact: true }).element()
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		expect(readName(input)).toBe('Add files')
		expect(readPerception('File list')).toContain('Choose files, or drop them on this window.')
		dispatchIntakeSelection(input, [NOTE])
		const figures = Array.from(intake.querySelectorAll<HTMLElement>('.font-monospace'))
			.filter((element) => !element.matches('.text-uppercase'))
			.map((element) => element.textContent)
		expect(figures).toEqual(expect.arrayContaining(['5 bytes', 'text/plain']))
		// A figure inside a sentence, and the count pill, keep the body face.
		const face = readStyle(document.body, 'font-family')
		const count = requireValue(intake.querySelector('[data-files-count]'))
		const sentences = ['#files-help', 'output'].flatMap((selector) => {
			const sentence = requireValue(intake.querySelector(selector))
			return [sentence, ...sentence.querySelectorAll('*')]
		})
		expect(
			[count, ...sentences].filter((element) => readStyle(element, 'font-family') !== face),
		).toStrictEqual([])
		expect([...count.classList].sort()).toStrictEqual([
			'badge',
			'bg-secondary-subtle',
			'border',
			'border-secondary-subtle',
			'rounded-pill',
			'text-secondary-emphasis',
		])
	})

	it('carries only registry and icon class tokens, short command labels, and no style attribute but the size its splitter writes, through every state', async () => {
		await buildShowcase()
		await enterExample('Files')
		const stage = requireValue(document.querySelector<HTMLElement>('#files'))
		const input = requireValue(stage.querySelector<HTMLInputElement>('#files-input'))
		const tokens = new Set(readClasses(stage))
		for (const batch of [[NOTE, NOTE], [REFUSED], [REFUSED, REFUSED]]) {
			dispatchIntakeSelection(input, batch)
			for (const token of readClasses(stage)) tokens.add(token)
		}
		expect(stage.querySelector('[data-files-strip]')?.getAttribute('data-vn-tone')).toBe('danger')
		expect(tokens.has('btn-close-white')).toBe(true)
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
		const splitter = requireValue(stage.querySelector<HTMLElement>('[data-files-panes]'))
		// The panes hold a Splitter from 768 px; under it they stack and nothing writes a style.
		const sized = innerWidth >= 768
		expect(Array.from(stage.querySelectorAll('[style]'))).toStrictEqual(sized ? [splitter] : [])
		expect([...splitter.style]).toStrictEqual(sized ? ['--vn-splitter-size'] : [])
		const reset = requireValue(stage.querySelector<HTMLButtonElement>('[data-files-reset]'))
		const collapse = requireValue(stage.querySelector<HTMLButtonElement>('[data-files-collapse]'))
		const labels = new Set(readLabelFindings(stage))
		collapse.click()
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		collapse.click()
		reset.click()
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		for (const finding of readLabelFindings(stage)) labels.add(finding)
		// Each held file's selector is a list row, whose name and facts are content and no command.
		expect([...labels]).toStrictEqual(['files: planning.txtText · 5 bytes'])
		reset.click()
		expect(stage.querySelectorAll('[data-vn-files] > li')).toHaveLength(0)
		expect(readLabelFindings(stage)).toStrictEqual([])
		// Control: a planted class outside the registry and a planted style attribute are both read.
		const planted = stage.appendChild(document.createElement('span'))
		planted.className = 'veneer-planted'
		planted.setAttribute('style', 'color: red')
		expect([...readClasses(stage)].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
		])
		expect(Array.from(stage.querySelectorAll('[style]'))).toStrictEqual(
			sized ? [splitter, planted] : [planted],
		)
	})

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
			const details = page.getByRole('region', { name: 'File details', exact: true }).element()
			// The holds are one file, then ten, which is the count the page takes.
			for (const [hold, batches] of [[1], [4, 5]].entries()) {
				for (const size of batches)
					dispatchIntakeSelection(
						input,
						Array.from(
							{ length: size },
							(_, index) =>
								new File(['text'], `long-file-${hold}-${size}-${index}-${'name'.repeat(20)}.txt`, {
									type: 'text/plain',
								}),
						),
					)
				for (const pane of [list, details]) {
					expect(pane.scrollHeight).toBeLessThanOrEqual(pane.clientHeight + 1)
					const bounds = pane.getBoundingClientRect()
					const words = Array.from(
						pane.querySelectorAll('h2, dt, dd, [data-files-count], .font-monospace'),
					)
						.flatMap((element) => [...collectTextNodes(element)])
						.flatMap((node) =>
							[...(node.textContent ?? '').matchAll(/\S+/gu)].map((word) => {
								const range = document.createRange()
								range.setStart(node, word.index)
								range.setEnd(node, word.index + word[0].length)
								return { word: word[0], boxes: [...range.getClientRects()] }
							}),
						)
					expect(words.length).toBeGreaterThan(3)
					expect(
						words.filter(
							({ boxes }) =>
								boxes.length !== 1 ||
								boxes.some(
									(edge) =>
										edge.left < bounds.left ||
										edge.right > bounds.right ||
										edge.top < bounds.top ||
										edge.bottom > bounds.bottom,
								),
						),
					).toStrictEqual([])
				}
			}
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
			// Control: a height set on the window squeezes the panes from 768 px, and each pane reads it;
			// under that width the stacked panes keep their height, and the frame reads the overflow.
			window.style.setProperty('height', '37.5rem', 'important')
			for (const squeezed of width >= 768 ? [list, details] : [frame])
				expect(squeezed.scrollHeight).toBeGreaterThan(squeezed.clientHeight + 1)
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
		expect(Array.from(input.files ?? [])).toStrictEqual([file])
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		dispatchFilesDrop(intake, [file])
		expect(Array.from(input.files ?? [])).toStrictEqual([file, file])
		expect(readPerception('Files status')).toBe('1 file added. 2 held on this page.')
		expect(
			page.getByRole('button', { name: 'Select planning.txt', exact: true }).elements(),
		).toHaveLength(2)
		dispatchIntakeSelection(input, [])
		expect(Array.from(input.files ?? [])).toStrictEqual([file, file])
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
		const twin = new File(['text'], '<img src=x onerror=throw(1)>.txt', {
			lastModified: 1700000000000,
		})
		dispatchIntakeSelection(input, [
			file,
			twin,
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
		const selectors = page.getByRole('button', { name: `Select ${file.name}`, exact: true })
		const first = selectors.nth(0).element()
		const second = selectors.nth(1).element()
		expect(first.getAttribute('aria-current')).toBe('true')
		expect(second.getAttribute('aria-current')).toBeNull()
		expect(first.hasAttribute('aria-pressed')).toBe(false)
		expect(second.hasAttribute('aria-pressed')).toBe(false)
		expect(readStates(first)).toContain('current')
		expect(readStates(second)).not.toContain('current')
		expect(first.textContent).toContain('Unknown type · 4 bytes')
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
		const removes = page.getByRole('button', { name: `Remove ${file.name}, 4 bytes`, exact: true })
		const remove = removes.nth(0).element()
		expect(remove.textContent).toBe('')
		expect(remove.classList.contains('btn-close')).toBe(true)
		expect(remove.classList.contains('btn-close-white')).toBe(true)
		await selectors.nth(1).click()
		expect(document.activeElement).toBe(second)
		expect(second.getAttribute('aria-current')).toBe('true')
		expect(first.getAttribute('aria-current')).toBeNull()
		expect(readStates(second)).toContain('current')
		expect(readStates(first)).not.toContain('current')
		expect(first.parentElement?.classList.contains('active')).toBe(false)
		expect(second.parentElement?.classList.contains('active')).toBe(true)
		// The Remove control follows its row: plain at rest, white on the selected row's solid fill.
		expect(remove.classList.contains('btn-close-white')).toBe(false)
		expect(removes.nth(1).element().classList.contains('btn-close-white')).toBe(true)
		const removeSecond = removes.nth(1).element()
		const removeLast = page
			.getByRole('button', { name: 'Remove last.txt, 4 bytes', exact: true })
			.element()
		await removes.nth(0).click()
		expect(second.getAttribute('aria-current')).toBe('true')
		expect(document.activeElement).toBe(removeSecond)
		await page.getByRole('button', { name: `Remove ${file.name}, 4 bytes`, exact: true }).click()
		expect(document.activeElement).toBe(removeLast)
		expect(readPerception('File details')).toContain('last.txt')
		await page.getByRole('button', { name: 'Remove last.txt, 4 bytes', exact: true }).click()
		expect(document.activeElement).toBe(input)
		expect(readPerception('File details')).toContain('Add a file to see its details.')
		dispatchIntakeSelection(input, [file])
		expect(readPerception('Files status')).toBe('1 file added. 1 held on this page.')
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		expect(document.activeElement).toBe(input)
		expect(readPerception('Files status')).toBe('Files reset. No files added.')
	})

	it('keeps the file input equal to the held list after an add, a removal, and a clear', async () => {
		await buildShowcase()
		await enterExample('Files')
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		const first = new File(['one'], 'first.txt', { type: 'text/plain' })
		const second = new File(['two'], 'second.txt', { type: 'text/plain' })
		dispatchIntakeSelection(input, [first])
		expect(Array.from(input.files ?? [])).toStrictEqual([first])
		dispatchFilesDrop(intake, [second])
		expect(Array.from(input.files ?? [])).toStrictEqual([first, second])
		await page.getByRole('button', { name: 'Remove first.txt, 3 bytes', exact: true }).click()
		expect(Array.from(input.files ?? [])).toStrictEqual([second])
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		await page.getByRole('button', { name: 'Reset', exact: true }).click()
		expect(Array.from(input.files ?? [])).toStrictEqual([])
	})

	it('moves focus to the next remove button after a removal and to the file input after the last one', async () => {
		await buildShowcase()
		await enterExample('Files')
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const first = new File(['one'], 'first.txt', { type: 'text/plain' })
		const second = new File(['two'], 'second.txt', { type: 'text/plain' })
		const third = new File(['three'], 'third.txt', { type: 'text/plain' })
		dispatchIntakeSelection(input, [first, second, third])
		const removeFirst = page
			.getByRole('button', { name: 'Remove first.txt, 3 bytes', exact: true })
			.element()
		const removeSecond = page
			.getByRole('button', { name: 'Remove second.txt, 3 bytes', exact: true })
			.element()
		const removeThird = page
			.getByRole('button', { name: 'Remove third.txt, 5 bytes', exact: true })
			.element()
		await page.getByRole('button', { name: 'Remove first.txt, 3 bytes', exact: true }).click()
		expect(document.activeElement).toBe(removeSecond)
		expect(removeFirst.isConnected).toBe(false)
		await page.getByRole('button', { name: 'Remove second.txt, 3 bytes', exact: true }).click()
		expect(document.activeElement).toBe(removeThird)
		await page.getByRole('button', { name: 'Remove third.txt, 5 bytes', exact: true }).click()
		expect(document.activeElement).toBe(input)
	})

	it('restores a multi-file refusal list as the same list element when an armed Reset disarms', async () => {
		await buildShowcase()
		await enterExample('Files')
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const strip = requireValue(document.querySelector<HTMLElement>('[data-files-strip]'))
		const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
		const reset = page.getByRole('button', { name: 'Reset', exact: true })
		const secondRefused = new File(['0'], 'second.exe', { type: 'application/octet-stream' })
		dispatchIntakeSelection(input, [NOTE])
		dispatchIntakeSelection(input, [REFUSED, secondRefused])
		const list = requireValue(status.querySelector('ul'))
		expect(Array.from(list.querySelectorAll('li'), (row) => row.textContent)).toStrictEqual([
			'first.exe: must be PDF, PNG, JPEG, or plain text.',
			'second.exe: must be PDF, PNG, JPEG, or plain text.',
		])
		await reset.click()
		expect([status.textContent, strip.dataset.vnTone]).toStrictEqual([
			'Press Reset again to remove every held file.',
			'warning',
		])
		expect(status.querySelector('ul')).toBeNull()
		await pressKeys('{Escape}')
		expect(status.querySelector('ul')).toBe(list)
		expect(strip.dataset.vnTone).toBe('danger')
		expect(Array.from(list.querySelectorAll('li'), (row) => row.textContent)).toStrictEqual([
			'first.exe: must be PDF, PNG, JPEG, or plain text.',
			'second.exe: must be PDF, PNG, JPEG, or plain text.',
		])
	})

	it('keeps a later refused drop written while Reset is armed after Escape disarms Reset', async () => {
		await buildShowcase()
		await enterExample('Files')
		const input = requireValue(document.querySelector<HTMLInputElement>('#files-input'))
		const intake = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		const strip = requireValue(document.querySelector<HTMLElement>('[data-files-strip]'))
		const status = page.getByRole('status', { name: 'Files status', exact: true }).element()
		const reset = page.getByRole('button', { name: 'Reset', exact: true })
		const secondRefused = new File(['0'], 'second.exe', { type: 'application/octet-stream' })
		const thirdRefused = new File(['0'], 'third.exe', { type: 'application/octet-stream' })
		dispatchIntakeSelection(input, [NOTE])
		dispatchIntakeSelection(input, [REFUSED, secondRefused])
		await reset.click()
		expect([status.textContent, strip.dataset.vnTone]).toStrictEqual([
			'Press Reset again to remove every held file.',
			'warning',
		])
		dispatchFilesDrop(intake, [secondRefused, thirdRefused])
		const later = requireValue(status.querySelector('ul'))
		expect(strip.dataset.vnTone).toBe('danger')
		await pressKeys('{Escape}')
		expect(status.querySelector('ul')).toBe(later)
		expect(strip.dataset.vnTone).toBe('danger')
		expect([...reset.element().classList]).toContain('btn-body')
		expect(Array.from(later.querySelectorAll('li'), (row) => row.textContent)).toStrictEqual([
			'second.exe: must be PDF, PNG, JPEG, or plain text.',
			'third.exe: must be PDF, PNG, JPEG, or plain text.',
		])
	})
})
