import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	matchesColor,
	pressKeys,
	readClasses,
	readName,
	readStyle,
	readToken,
	typeInput,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Conversation, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/conversation.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	dispatchIntakeSelection,
	enterShowcaseRegion,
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

// Names the elements of each figure whose boxes hold through every state. A log scrolls inside a
// fixed box, a badge fits its word, and a comment list grows by contract, so none of them stands here.
const HELD = new Map([
	[
		'Question thread',
		'.card, .card-header, [data-conversation-log], .card-footer, .card-footer .form-control, [role="status"], [data-vn-tone], [data-conversation-clock], [data-conversation-stop], [type="submit"], figcaption',
	],
	[
		'Proposed change',
		'.card, .card-body, dd, [data-vn-tone], [role="status"], .level, button, figcaption',
	],
	[
		'Work steps',
		'.card, .card-body, [data-vn-tone], [role="status"], [data-conversation-count], time, [data-conversation-run], [data-conversation-mark], dd, figcaption',
	],
	[
		'Chat',
		'.card-header, [data-conversation-log], .card-footer [data-vn-tone], .card-footer [role="status"], .card-footer .form-control',
	],
	['Comments', '[data-conversation-vote], [data-conversation-answer-to]'],
	['Pinned note', '.card, .card-body, button, figcaption'],
	['Agent thread', '[data-conversation-agent] > .card > .card-header'],
])

describe('Conversation', () => {
	describe.each(LOOKS)(
		'conversation in the %s pack and %s mode at 390 px',
		(_pack, mode, packed) => {
			const boxes = new Map<string, Set<string>>()
			const words = new Map<string, string[]>()
			const observers = new Set<MutationObserver>()

			// Records every held box of a figure and every sentence its live line speaks, at rest and at
			// each change of the figure, so a case reads the states that pass between its own steps.
			beforeEach(async () => {
				await page.viewport(1280, 844)
				await buildShowcase()
				await enterShowcaseRegion('Conversation')
				await applyPack(packed)
				await applyTheme(mode)
				await page.viewport(390, 844)
				await waitForPaint()
				boxes.clear()
				words.clear()
				for (const [title, selector] of HELD) {
					const figure = resolveSpecimen(title)
					const held = [...figure.querySelectorAll(selector)]
					const line = figure.querySelector('[role="status"]')
					const shapes = new Set<string>()
					const spoken: string[] = []
					boxes.set(title, shapes)
					words.set(title, spoken)
					const observer = new MutationObserver((records) => {
						const origin = figure.getBoundingClientRect()
						shapes.add(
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
							spoken.push(line?.textContent ?? '')
					})
					observer.observe(figure, { attributes: true, childList: true, subtree: true })
					observers.add(observer)
					figure.setAttribute('data-observed', '')
				}
				await waitForPaint()
			})

			afterEach(async () => {
				for (const observer of observers) observer.disconnect()
				observers.clear()
				localStorage.removeItem(PACK_STORAGE)
				await resetShowcase(VIEWPORT)
			})

			it('folds the last exchange to a line on Ask, streams, stops, and refreshes an answer in a fixed log, and grows the field to six lines', async () => {
				const figure = resolveSpecimen('Question thread')
				const spoken = requireValue(words.get('Question thread'))
				const log = requireValue(figure.querySelector<HTMLElement>('[data-conversation-log]'))
				const field = requireValue(figure.querySelector('textarea'))
				const ask = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
				const stop = requireValue(figure.querySelector<HTMLElement>('[data-conversation-stop]'))
				const latest = requireValue(figure.querySelector<HTMLElement>('[data-conversation-latest]'))
				const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
				const earlier = requireValue(figure.querySelector('[data-conversation-earlier]'))
				expect(readStyle(stop, 'visibility')).toBe('hidden')
				expect(log.scrollHeight - log.clientHeight - log.scrollTop).toBeLessThanOrEqual(1)

				await clickAccessible('button', 'Ask')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Enter a question'])
				expect(document.activeElement).toBe(field)
				expect(earlier.children).toHaveLength(2)

				await pressKeys('Does fuel raise the rate?')
				await pressKeys('{Enter}')
				expect(latest.getAttribute('aria-busy')).toBe('true')
				expect(readStyle(stop, 'visibility')).toBe('visible')
				expect(line.querySelectorAll('.spinner-border-sm')).toHaveLength(1)
				await waitForCondition(
					'the answer ends',
					() => latest.getAttribute('aria-busy') === 'false',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Reading', 'Writing', 'Answered'])
				expect(document.activeElement).toBe(field)
				expect(field.value).toBe('')
				expect(readStyle(stop, 'visibility')).toBe('hidden')
				expect(line.dataset.vnTone).toBe('success')
				expect(line.querySelectorAll('.status-dot')).toHaveLength(1)
				expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
				expect(latest.querySelector('h2')?.textContent).toBe('Does fuel raise the rate?')
				expect(latest.querySelector('[data-conversation-answer]')?.textContent.trim()).toBe(
					'The sample rate is 148.00 euros for each pallet to Lisbon. It holds until 2027-03-31, and fuel adds 4.2% to each invoice.',
				)
				expect(log.scrollHeight - log.clientHeight - log.scrollTop).toBeLessThanOrEqual(1)

				const toggles = [...earlier.querySelectorAll('button')]
				const folded = requireValue(toggles[2])
				expect(toggles).toHaveLength(3)
				expect(folded.textContent.replace(/\s+/gu, ' ').trim()).toBe(
					'What does Northline Freight charge to Lisbon? 09:40',
				)
				expect(new Set(toggles.map((toggle) => toggle.offsetHeight)).size).toBe(1)
				folded.focus()
				await pressKeys('{Enter}')
				const panel = requireValue(
					document.getElementById(requireValue(folded.getAttribute('aria-controls'))),
				)
				await waitForCondition(
					'the folded exchange opens',
					() => panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(folded.getAttribute('aria-expanded')).toBe('true')
				expect(panel.innerText).toContain('Northline Freight charges 148.00 euros')
				expect(document.activeElement).toBe(folded)
				const [frame, open] = [log, panel].map((node) => node.getBoundingClientRect())
				expect(requireValue(open).bottom).toBeGreaterThan(requireValue(frame).top)
				expect(requireValue(open).top).toBeLessThan(requireValue(frame).bottom)

				const time = requireValue(latest.querySelector('time'))
				await clickAccessible('button', 'Refresh')
				await waitForCondition(
					'the rates are read again',
					() => spoken.at(-1) === 'Refreshed',
					COMPONENT_WAIT,
				)
				expect(spoken.splice(0)).toStrictEqual(['Refreshing', 'Refreshed'])
				expect(time.textContent).toBe(
					new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(0, 'second'),
				)
				expect(document.activeElement).toBe(figure.querySelector('[data-conversation-refresh]'))

				typeInput(field, 'Which lane costs less?')
				await clickAccessible('button', 'Ask')
				await waitForCondition(
					'the answer starts',
					() => spoken.at(-1) === 'Writing',
					COMPONENT_WAIT,
				)
				stop.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Reading', 'Writing', 'Stopped'])
				expect(document.activeElement).toBe(ask)
				expect(latest.innerText).toContain('Stopped before the end.')
				expect(latest.innerText).not.toContain('Refresh')
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)

				const jump = requireValue(figure.querySelector<HTMLElement>('button[command="--follow"]'))
				expect(jump.checkVisibility()).toBe(false)
				const notes = requireValue(latest.querySelector<HTMLElement>('.accordion-button'))
				for (const toggle of [...toggles.slice(0, 2), notes]) {
					toggle.focus()
					await pressKeys('{Enter}')
				}
				await waitForCondition(
					'the earlier exchanges open',
					() => log.querySelectorAll('.collapse.show').length === 4,
					COMPONENT_WAIT,
				)
				expect(log.scrollHeight).toBeGreaterThan(log.clientHeight + 48)
				log.scrollTo({ top: log.scrollHeight, behavior: 'instant' })
				await waitForPaint()
				log.scrollTo({ top: 0, behavior: 'instant' })
				await waitForCondition(
					'the log offers its end',
					() => jump.checkVisibility(),
					COMPONENT_WAIT,
				)
				await clickAccessible('button', 'Latest answer')
				await waitForCondition(
					'the log returns to its end',
					() => !jump.checkVisibility(),
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(log)
				expect(log.scrollHeight - log.clientHeight - log.scrollTop).toBeLessThanOrEqual(1)
				await waitForPaint()
				expect([...requireValue(boxes.get('Question thread'))]).toHaveLength(1)

				const height = Number.parseFloat(readStyle(field, 'line-height'))
				const region = log.getBoundingClientRect().height
				const lines: number[] = []
				for (const count of [1, 3, 6, 9]) {
					typeInput(field, Array.from({ length: count }, () => 'Lane').join('\n'))
					lines.push(Math.round(field.offsetHeight / height))
				}
				expect(lines).toStrictEqual([1, 3, 6, 6])
				expect(field.scrollHeight).toBeGreaterThan(field.clientHeight)
				expect(log.getBoundingClientRect().height).toBe(region)
			}, 30_000)

			it('strikes each held value beside its replacement, answers with Accept or Decline, and hands the focus to Undo and back', async () => {
				const figure = resolveSpecimen('Proposed change')
				const spoken = requireValue(words.get('Proposed change'))
				const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
				const undo = requireValue(figure.querySelector<HTMLElement>('[data-conversation-undo]'))
				const [accept, decline] = figure.querySelectorAll<HTMLElement>(
					'[data-conversation-answers]',
				)
				expect(figure.querySelectorAll('.btn-primary')).toHaveLength(1)
				expect(
					[...figure.querySelectorAll('dd')].map((value) =>
						value.textContent.replace(/\s+/gu, ' ').trim(),
					),
				).toStrictEqual([
					'From 148.00 to 151.50 euros',
					'From 2027-03-31 to 2027-06-30',
					'Added 4.2%',
				])
				for (const value of figure.querySelectorAll('del')) {
					expect(readStyle(value, 'text-decoration-line')).toBe('line-through')
					expect(readPaintedContrast(value)).toBeGreaterThan(4.5)
				}
				expect(readStyle(undo, 'visibility')).toBe('hidden')
				for (const [button, word, tone] of [
					[requireValue(accept), 'Accepted', 'success'],
					[requireValue(decline), 'Declined', 'secondary'],
				] as const) {
					button.focus()
					await pressKeys('{Enter}')
					expect(button.getAttribute('aria-disabled')).toBe('true')
					await waitForCondition(
						`the change reads ${word}`,
						() => spoken.length === 2,
						COMPONENT_WAIT,
					)
					expect(spoken.splice(0)).toStrictEqual([
						'Saving',
						expect.stringMatching(new RegExp(`^${word} at \\d\\d:\\d\\d$`, 'u')),
					])
					expect(document.activeElement).toBe(undo)
					expect(readStyle(button, 'visibility')).toBe('hidden')
					expect(line.dataset.vnTone).toBe(tone)
					expect(line.querySelectorAll('.status-dot')).toHaveLength(1)
					await waitForPaint()
					expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
					await pressKeys('{Enter}')
					await waitForPaint()
					expect(spoken.splice(0)).toStrictEqual(['Undone. Waiting again'])
					expect(document.activeElement).toBe(accept)
				}
				expect([...requireValue(boxes.get('Proposed change'))]).toHaveLength(1)
			})

			it('opens a step to what it sent and received, keeps the rest behind a count that reads their state, and moves nothing through a done and a stopped check', async () => {
				const figure = resolveSpecimen('Work steps')
				const spoken = requireValue(words.get('Work steps'))
				const run = requireValue(figure.querySelector<HTMLElement>('[data-conversation-run]'))
				const marks = [...figure.querySelectorAll<HTMLElement>('[data-conversation-mark]')]
				const badges = marks.map((mark) => requireValue(mark.querySelector('.badge')))
				const [first, , , rest, fourth] = marks
				const panel = requireValue(document.getElementById('conversation-step-1'))
				const count = requireValue(document.getElementById('conversation-rest'))
				expect(requireValue(fourth).checkVisibility()).toBe(false)
				for (const [toggle, target] of [
					[requireValue(first), panel],
					[requireValue(rest), count],
				] as const) {
					toggle.focus()
					await pressKeys('{Enter}')
					await waitForCondition(
						'the panel opens',
						() => target.classList.contains('show'),
						COMPONENT_WAIT,
					)
					expect(document.activeElement).toBe(toggle)
					expect(toggle.getAttribute('aria-expanded')).toBe('true')
				}
				expect(requireValue(fourth).checkVisibility()).toBe(true)
				await waitForPaint()
				expect(panel.innerText).toContain('Nothing yet')
				boxes.get('Work steps')?.clear()

				await clickAccessible('button', 'Run')
				expect(run.innerText).toBe('Stop')
				await waitForCondition(
					'the count reads a step at work',
					() => badges[3]?.textContent === 'Working',
					COMPONENT_WAIT,
				)
				await waitForCondition('the check ends', () => run.innerText === 'Run', COMPONENT_WAIT)
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual([
					'Reading',
					'Matching',
					'Pricing',
					'Comparing',
					'Filing',
					'Done. 5 steps passed.',
				])
				expect(badges.map((badge) => badge.textContent)).toStrictEqual(marks.map(() => 'Done'))
				expect(panel.innerText).toContain('Invoice INV-3084')
				expect(panel.innerText).toContain('27 pallets, 4,131.00')
				expect(document.activeElement).toBe(run)

				await clickAccessible('button', 'Run')
				await waitForCondition(
					'the second step starts',
					() => spoken.at(-1) === 'Matching',
					COMPONENT_WAIT,
				)
				await pressKeys('{Enter}')
				await waitForPaint()
				const ends = [...figure.querySelectorAll('[data-conversation-step] .badge')].map(
					(badge) => badge.textContent,
				)
				const cut = ends.indexOf('Stopped')
				expect(cut).toBeGreaterThan(0)
				expect(new Set(ends.slice(0, cut))).toStrictEqual(new Set(['Done']))
				expect(new Set(ends.slice(cut + 1))).toStrictEqual(new Set(['Skipped']))
				expect(spoken.at(-1)).toBe(`Stopped. ${ends.length - cut} steps not finished.`)
				for (const badge of badges) expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
				expect([...requireValue(boxes.get('Work steps'))]).toHaveLength(1)
			}, 30_000)

			it('marks the working step with aria-current="step" and a spinner on the quiet accordion surface and clears both when the step settles', async () => {
				const figure = resolveSpecimen('Work steps')
				const run = requireValue(figure.querySelector<HTMLElement>('[data-conversation-run]'))
				const rest = requireValue(figure.querySelector<HTMLElement>('[data-conversation-rest]'))
				const steps = [...figure.querySelectorAll<HTMLElement>('[data-conversation-step]')]
				const marks = [...figure.querySelectorAll<HTMLElement>('[data-conversation-mark]')]
				const first = requireValue(steps[0])
				const second = requireValue(steps[1])
				const fourth = requireValue(steps[3])
				const restMark = requireValue(rest.querySelector<HTMLElement>('[data-conversation-mark]'))

				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					const heights = marks.map((mark) => mark.getBoundingClientRect().height)

					await clickAccessible('button', 'Run')
					await waitForCondition(
						`the first step works at ${width} px`,
						() => first.querySelector('.badge')?.textContent === 'Working',
						COMPONENT_WAIT,
					)
					expect(first.getAttribute('aria-current')).toBe('step')
					expect([...figure.querySelectorAll('[aria-current]')]).toStrictEqual([first])
					expect(first.querySelectorAll('.spinner-border.spinner-border-sm')).toHaveLength(1)
					expect(first.querySelectorAll('.status-dot')).toHaveLength(0)
					expect(
						matchesColor(readStyle(first, 'background-color'), readToken(first, '--bs-body-bg')),
					).toBe(true)
					expect(
						matchesColor(
							readStyle(requireValue(marks[0]), 'background-color'),
							readToken(first, '--bs-body-bg'),
						),
					).toBe(true)
					expect(marks.map((mark) => mark.getBoundingClientRect().height)).toStrictEqual(heights)

					await waitForCondition(
						`the second step works at ${width} px`,
						() => second.querySelector('.badge')?.textContent === 'Working',
						COMPONENT_WAIT,
					)
					expect(first.hasAttribute('aria-current')).toBe(false)
					expect(first.querySelectorAll('.spinner-border')).toHaveLength(0)
					expect(first.querySelectorAll('.status-dot.status-dot-success')).toHaveLength(1)
					expect(second.getAttribute('aria-current')).toBe('step')
					expect(second.querySelectorAll('.spinner-border.spinner-border-sm')).toHaveLength(1)

					await waitForCondition(
						`the fourth step works behind the count at ${width} px`,
						() => fourth.querySelector('.badge')?.textContent === 'Working',
						COMPONENT_WAIT,
					)
					expect(fourth.getAttribute('aria-current')).toBe('step')
					expect([...figure.querySelectorAll('[aria-current]')]).toStrictEqual([fourth])
					expect(rest.hasAttribute('aria-current')).toBe(false)
					expect(fourth.querySelectorAll('.spinner-border.spinner-border-sm')).toHaveLength(1)
					expect(restMark.querySelectorAll('.spinner-border.spinner-border-sm')).toHaveLength(1)
					expect(restMark.querySelectorAll('.status-dot')).toHaveLength(0)
					expect(marks.map((mark) => mark.getBoundingClientRect().height)).toStrictEqual(heights)

					await waitForCondition(
						`the check finishes at ${width} px`,
						() => run.innerText === 'Run',
						COMPONENT_WAIT,
					)
					expect(figure.querySelectorAll('[aria-current]')).toHaveLength(0)
					expect(figure.querySelectorAll('.spinner-border')).toHaveLength(0)
					expect(figure.querySelectorAll('[data-conversation-mark] .status-dot')).toHaveLength(
						marks.length,
					)
					expect(marks.map((mark) => mark.getBoundingClientRect().height)).toStrictEqual(heights)

					await clickAccessible('button', 'Run')
					await waitForCondition(
						`the first step starts before stop at ${width} px`,
						() => first.querySelector('.badge')?.textContent === 'Working',
						COMPONENT_WAIT,
					)
					expect(first.getAttribute('aria-current')).toBe('step')
					expect(first.querySelectorAll('.spinner-border.spinner-border-sm')).toHaveLength(1)
					await clickAccessible('button', 'Stop')
					await waitForCondition(
						`the check stops at ${width} px`,
						() => run.innerText === 'Run',
						COMPONENT_WAIT,
					)
					expect(figure.querySelectorAll('[aria-current]')).toHaveLength(0)
					expect(figure.querySelectorAll('.spinner-border')).toHaveLength(0)
					expect(figure.querySelectorAll('[data-conversation-mark] .status-dot')).toHaveLength(
						marks.length,
					)
					expect(marks.map((mark) => mark.getBoundingClientRect().height)).toStrictEqual(heights)
				}
			}, 30_000)

			it('sends a message with its files, answers it, refuses a fourth file, and retries a message the connection lost, beside a log that holds its box', async () => {
				const figure = resolveSpecimen('Chat')
				const spoken = requireValue(words.get('Chat'))
				const log = requireValue(figure.querySelector<HTMLElement>('[data-conversation-log]'))
				const list = requireValue(figure.querySelector('[data-conversation-messages]'))
				const field = requireValue(figure.querySelector('textarea'))
				const input = requireValue(figure.querySelector<HTMLInputElement>('[type="file"]'))
				const card = requireValue(figure.querySelector<HTMLElement>('.card'))
				const rest = card.offsetHeight
				const [theirs, own] = ['.bg-body-secondary', 'p.bg-primary-subtle'].map((selector) =>
					requireValue(list.querySelector<HTMLElement>(selector)),
				)
				for (const bubble of [requireValue(theirs), requireValue(own)]) {
					expect(readPaintedContrast(bubble)).toBeGreaterThan(4.5)
					expect(readStyle(bubble, 'border-top-left-radius')).not.toBe('0px')
				}
				const [sheet, left, right] = [list, theirs, own].map((node) =>
					requireValue(node).getBoundingClientRect(),
				)
				expect(requireValue(right).right).toBeCloseTo(requireValue(sheet).right, 0)
				expect(requireValue(right).left).toBeGreaterThan(requireValue(sheet).left + 16)
				expect(requireValue(left).right).toBeLessThan(requireValue(sheet).right - 16)

				await clickAccessible('button', 'Send')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Write a message or attach a file.'])
				expect(document.activeElement).toBe(field)

				dispatchIntakeSelection(input, [new File(['f'], 'pier.txt', { type: 'text/plain' })])
				await clickAccessible('button', 'Remove pier.txt')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['1 file attached.', 'No files attached.'])
				expect(document.activeElement).toBe(figure.querySelector('[data-conversation-browse]'))

				dispatchIntakeSelection(input, [
					new File(['a'], 'seal-photo.png', { type: 'image/png' }),
					new File(['b'], 'route.txt', { type: 'text/plain' }),
				])
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['2 files attached.'])
				dispatchIntakeSelection(input, [
					new File(['c'], 'gate.txt', { type: 'text/plain' }),
					new File(['d'], 'dock.txt', { type: 'text/plain' }),
				])
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Not attached. A message holds up to 3 files.'])
				dispatchIntakeSelection(input, [new File(['e'], 'route.zip', { type: 'application/zip' })])
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual([
					'Not attached. route.zip must be PDF, PNG, JPEG, or plain text.',
				])
				await clickAccessible('button', 'Remove route.txt')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['1 file attached.'])

				field.focus()
				await pressKeys('The driver has the seal list.')
				await pressKeys('{Enter}')
				await waitForCondition(
					'the reply arrives',
					() => spoken.at(-1)?.includes('replied') === true,
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual([
					'Sending',
					expect.stringMatching(/^Sent at \d\d:\d\d\. Marta Lindqvist is writing\.$/u),
					expect.stringMatching(/^Marta Lindqvist replied at \d\d:\d\d\.$/u),
				])
				expect(document.activeElement).toBe(field)
				expect(field.value).toBe('')
				const [sent, reply] = [...list.children].slice(-2)
				expect(requireValue(sent).textContent).toContain('The driver has the seal list.')
				expect(requireValue(sent).textContent).toContain('seal-photo.png')
				expect(requireValue(sent).querySelector('.badge')?.textContent).toBe('Sent')
				expect(requireValue(reply).textContent).toContain('Received.')
				expect(log.scrollHeight - log.clientHeight - log.scrollTop).toBeLessThanOrEqual(1)
				expect(card.offsetHeight).toBe(rest)

				await clickAccessible('switch', 'Take the connection offline')
				typeInput(field, 'Line one\nLine two')
				await clickAccessible('button', 'Send')
				await waitForCondition(
					'the message is lost',
					() => spoken.at(-1) === 'Not sent. The connection is offline.',
					COMPONENT_WAIT,
				)
				expect(
					requireValue(card.querySelector<HTMLElement>('form [data-vn-tone]')).dataset.vnTone,
				).toBe('danger')
				const lost = requireValue(list.lastElementChild)
				const badge = requireValue(lost.querySelector('.badge'))
				expect(badge.textContent).toBe('Not sent')
				expect(lost.querySelectorAll('.status-dot-danger')).toHaveLength(1)
				expect(lost.querySelectorAll('br')).toHaveLength(1)
				await waitForPaint()
				expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
				await clickAccessible('switch', 'Take the connection offline')
				await clickAccessible('button', 'Retry')
				expect(document.activeElement).toBe(field)
				await waitForCondition(
					'the message arrives',
					() => badge.textContent === 'Sent',
					COMPONENT_WAIT,
				)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
				expect([...requireValue(boxes.get('Chat'))]).toHaveLength(1)
			}, 30_000)

			it('counts a vote in the same button, replies under a comment, clears a reply, and posts a comment from one form', async () => {
				const figure = resolveSpecimen('Comments')
				const spoken = requireValue(words.get('Comments'))
				const list = requireValue(figure.querySelector('[data-conversation-list]'))
				const replies = requireValue(figure.querySelector('[data-conversation-replies]'))
				const field = requireValue(figure.querySelector('textarea'))
				const label = requireValue(figure.querySelector('form label'))
				const form = requireValue(figure.querySelector('form'))
				const clear = requireValue(figure.querySelector<HTMLElement>('[data-conversation-clear]'))
				const vote = requireValue(figure.querySelector<HTMLElement>('[data-conversation-vote]'))
				const badge = requireValue(vote.querySelector('.badge'))
				const height = form.offsetHeight
				expect(readName(vote)).toBe('Vote 4 for Piotr Nowak')
				vote.focus()
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(readName(vote)).toBe('Voted 5 for Piotr Nowak')
				expect(vote.querySelector('use')?.getAttribute('href')).toBe(
					'#conversation-glyph-hand-thumbs-up-fill',
				)
				expect(badge.classList.contains('bg-success-subtle')).toBe(true)
				expect(readPaintedContrast(badge)).toBeGreaterThan(4.5)
				await pressKeys('{Enter}')
				await waitForPaint()
				expect(readName(vote)).toBe('Vote 4 for Piotr Nowak')
				expect(document.activeElement).toBe(vote)
				expect(spoken.splice(0)).toStrictEqual(['Vote added. 5 votes.', 'Vote removed. 4 votes.'])
				expect([...requireValue(boxes.get('Comments'))]).toHaveLength(1)

				await clickAccessible('button', 'Post')
				await waitForPaint()
				expect(spoken.splice(0)).toStrictEqual(['Write a comment first.'])
				expect(document.activeElement).toBe(field)

				expect(readStyle(clear, 'visibility')).toBe('hidden')
				await clickAccessible('button', 'Reply to Piotr Nowak')
				expect(document.activeElement).toBe(field)
				expect(label.textContent).toBe('Reply to Piotr Nowak')
				expect(form.offsetHeight).toBe(height)
				await clickAccessible('button', 'Clear')
				expect(document.activeElement).toBe(field)
				expect(label.textContent).toBe('Comment')
				expect(readStyle(clear, 'visibility')).toBe('hidden')

				await clickAccessible('button', 'Reply to Piotr Nowak')
				await pressKeys('The credit note is due.')
				await clickAccessible('button', 'Post')
				await waitForPaint()
				expect(replies.children).toHaveLength(2)
				expect(replies.lastElementChild?.textContent).toContain('The credit note is due.')
				expect(label.textContent).toBe('Comment')
				expect(replies.getBoundingClientRect().left).toBeGreaterThan(
					list.getBoundingClientRect().left,
				)
				typeInput(field, 'Paid on 2027-01-20.')
				await clickAccessible('button', 'Post')
				await waitForPaint()
				expect(list.lastElementChild?.textContent).toContain('Paid on 2027-01-20.')
				expect(list.children).toHaveLength(3)
				expect(document.activeElement?.textContent.trim()).toBe('Post')
				expect(spoken.splice(0)).toStrictEqual([
					expect.stringMatching(/^Posted at \d\d:\d\d\. 3 comments\.$/u),
					expect.stringMatching(/^Posted at \d\d:\d\d\. 4 comments\.$/u),
				])
				expect(form.offsetHeight).toBe(height)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			})

			it('points the arrow of a pinned note at its button, names the speaker, keeps the focus on the button, and moves nothing', async () => {
				const figure = resolveSpecimen('Pinned note')
				const button = requireValue(figure.querySelector('button'))
				expect(button.hasAttribute('aria-describedby')).toBe(false)
				button.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the note opens',
					() => button.hasAttribute('aria-describedby'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const note = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-describedby'))),
				)
				const arrow = requireValue(note.querySelector('.popover-arrow')).getBoundingClientRect()
				const target = button.getBoundingClientRect()
				expect(note.classList.contains('show')).toBe(true)
				expect(note.querySelector('.popover-header')?.textContent).toBe('Astrid Solheim')
				expect(
					readPaintedContrast(requireValue(note.querySelector('.popover-body'))),
				).toBeGreaterThan(4.5)
				expect((arrow.left + arrow.right) / 2).toBeGreaterThan(target.left)
				expect((arrow.left + arrow.right) / 2).toBeLessThan(target.right)
				expect(note.getBoundingClientRect().left).toBeGreaterThanOrEqual(0)
				expect(note.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth)
				expect(document.activeElement).toBe(button)
				await pressKeys('{Enter}')
				await waitForCondition('the note closes', () => !note.isConnected, COMPONENT_WAIT)
				expect(document.activeElement).toBe(button)
				expect([...requireValue(boxes.get('Pinned note'))]).toHaveLength(1)
			})

			it('folds earlier turns, opens tool payloads that scroll inside themselves, approves or declines the change into a receipt, and undoes both at 390 px and 1280 px', async () => {
				const figure = resolveSpecimen('Agent thread')
				const turns = requireValue(figure.querySelector('[data-conversation-turns]'))
				const confirm = requireValue(
					figure.querySelector<HTMLElement>('[data-conversation-confirm]'),
				)
				const form = requireValue(
					figure.querySelector<HTMLFormElement>('[data-conversation-approve]'),
				)
				const proposal = requireValue(form.querySelector('[data-conversation-proposal]'))
				const departure = requireValue(
					form.querySelector<HTMLSelectElement>('[data-conversation-departure]'),
				)
				const approve = requireValue(form.querySelector<HTMLElement>('[type="submit"]'))
				const decline = requireValue(form.querySelector<HTMLElement>('[data-conversation-decline]'))
				const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
				const undo = requireValue(figure.querySelector<HTMLElement>('[data-conversation-undo]'))
				const confirmBox = [confirm.offsetWidth, confirm.offsetHeight]
				const initial = [...turns.querySelectorAll<HTMLElement>(':scope > .accordion-item')]
				expect(initial).toHaveLength(3)
				expect(
					initial.map((item) => item.querySelector('button')?.getAttribute('aria-expanded')),
				).toStrictEqual(['false', 'false', 'true'])
				expect(initial[2]?.querySelector('.accordion-collapse')?.classList.contains('show')).toBe(
					true,
				)
				expect(proposal.textContent.replace(/\s+/gu, ' ').trim()).toBe(
					'Move HL-24072 to the sailing of 2027-01-22 from Antwerp. The customer gets a message.',
				)
				expect(readStyle(undo, 'visibility')).toBe('hidden')

				const toolToggle = requireValue(initial[1]?.querySelector<HTMLElement>('button'))
				expect(toolToggle.querySelectorAll('.status-dot-success')).toHaveLength(1)
				expect(toolToggle.querySelector('.font-monospace')?.textContent).toBe('find_sailings')
				expect(toolToggle.querySelector('.badge')?.textContent).toBe('Done')
				toolToggle.focus()
				await pressKeys('{Enter}')
				const toolPanel = requireValue(
					document.getElementById(requireValue(toolToggle.getAttribute('aria-controls'))),
				)
				await waitForCondition(
					'the tool turn opens',
					() => toolPanel.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const blocks = [...toolPanel.querySelectorAll<HTMLElement>('pre.overflow-auto')]
				expect(blocks).toHaveLength(2)
				expect(requireValue(blocks[1]).scrollWidth).toBeGreaterThan(
					requireValue(blocks[1]).clientWidth,
				)
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)

				const anchorPanel = requireValue(
					initial[2]?.querySelector<HTMLElement>('.accordion-collapse'),
				)
				approve.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor folds on approve',
					() =>
						!anchorPanel.classList.contains('show') &&
						!anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const approved = [...turns.querySelectorAll<HTMLElement>(':scope > .accordion-item')]
				expect(approved).toHaveLength(5)
				expect(approved[3]?.querySelector('.font-monospace')?.textContent).toBe(
					'reschedule_shipment',
				)
				expect(approved[3]?.querySelectorAll('.status-dot-success')).toHaveLength(1)
				expect(approved[3]?.querySelector('.badge')?.textContent).toBe('Done')
				expect(approved[4]?.querySelector('[data-conversation-summary]')?.textContent).toBe(
					'Done. HL-24072 sails on 2027-01-22.',
				)
				expect(approved[4]?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true')
				expect(line.querySelector('[role="status"]')?.textContent).toBe('Approved.')
				expect(line.dataset.vnTone).toBe('success')
				expect(line.querySelectorAll('.status-dot')).toHaveLength(1)
				expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
				expect(document.activeElement).toBe(undo)
				expect([confirm.offsetWidth, confirm.offsetHeight]).toStrictEqual(confirmBox)

				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor reopens on undo after approve',
					() =>
						anchorPanel.classList.contains('show') && !anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(turns.querySelectorAll(':scope > .accordion-item')).toHaveLength(3)
				expect(initial[2]?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true')
				expect(document.activeElement).toBe(approve)
				expect([confirm.offsetWidth, confirm.offsetHeight]).toStrictEqual(confirmBox)

				decline.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor folds on decline',
					() =>
						!anchorPanel.classList.contains('show') &&
						!anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const declined = [...turns.querySelectorAll<HTMLElement>(':scope > .accordion-item')]
				expect(declined).toHaveLength(4)
				expect(declined[3]?.querySelector('[data-conversation-summary]')?.textContent).toBe(
					'No change made.',
				)
				expect(declined[3]?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true')
				expect(line.querySelector('[role="status"]')?.textContent).toBe('Declined.')
				expect(line.dataset.vnTone).toBe('secondary')
				expect(line.querySelectorAll('.status-dot')).toHaveLength(1)
				expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
				expect(document.activeElement).toBe(undo)
				expect([confirm.offsetWidth, confirm.offsetHeight]).toStrictEqual(confirmBox)

				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor reopens on undo after decline',
					() =>
						anchorPanel.classList.contains('show') && !anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(turns.querySelectorAll(':scope > .accordion-item')).toHaveLength(3)
				expect(document.activeElement).toBe(approve)
				expect([confirm.offsetWidth, confirm.offsetHeight]).toStrictEqual(confirmBox)

				departure.value = '2027-01-25|Antwerp'
				departure.dispatchEvent(new Event('change', { bubbles: true }))
				expect(proposal.textContent.replace(/\s+/gu, ' ').trim()).toBe(
					'Move HL-24072 to the sailing of 2027-01-25 from Antwerp. The customer gets a message.',
				)
				approve.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor folds on second approve',
					() =>
						!anchorPanel.classList.contains('show') &&
						!anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect(
					turns.lastElementChild?.querySelector('[data-conversation-summary]')?.textContent,
				).toBe('Done. HL-24072 sails on 2027-01-25.')
				await pressKeys('{Enter}')
				await waitForCondition(
					'the anchor reopens on second undo',
					() =>
						anchorPanel.classList.contains('show') && !anchorPanel.classList.contains('collapsing'),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				expect([...requireValue(boxes.get('Agent thread'))]).toHaveLength(1)

				await page.viewport(1280, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
			}, 30_000)
		},
	)

	it('carries no style attribute and only registry classes in the conversation section and its templates', () => {
		const template = document.createElement('template')
		template.innerHTML = markup
		const roots = [
			template.content,
			...[...template.content.querySelectorAll('template')].map((nested) => nested.content),
		]
		expect(roots).toHaveLength(9)
		expect(template.content.querySelectorAll('figure')).toHaveLength(7)
		const registry = new Set(collectNames(CLASS_NAMES))
		for (const root of roots) {
			expect(root.querySelectorAll('[style]')).toHaveLength(0)
			expect([...readClasses(root)].filter((name) => !registry.has(name))).toStrictEqual([])
		}
	})

	it('changes nothing on load and stops the conversation work in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const before = host.innerHTML
		const conversation = new Conversation(host)
		try {
			expect(conversation.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			const run = requireValue(host.querySelector<HTMLElement>('[data-conversation-run]'))
			const count = requireValue(host.querySelector('[data-conversation-count]'))
			run.click()
			await waitForCondition('the check counts', () => count.textContent === '1 of 5')
			conversation.destroy()
			conversation.destroy()
			expect(conversation.destroyed).toBe(true)
			run.click()
			await waitForPaint()
			expect(count.textContent).toBe('1 of 5')
		} finally {
			conversation.destroy()
			host.remove()
		}
	})

	it('keeps the agent thread anchor geometry and toggle contract at 390 px and 1200 px', async () => {
		const rects: Record<string, readonly number[]> = {}
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterShowcaseRegion('Conversation')
		await applyPack(false)
		await applyTheme('light')
		try {
			const figure = resolveSpecimen('Agent thread')
			const anchor = requireValue(figure.querySelector<HTMLElement>('[data-conversation-anchor]'))
			const toggle = requireValue(anchor.querySelector<HTMLElement>('button'))
			const panel = requireValue(anchor.querySelector<HTMLElement>('.accordion-collapse'))
			const confirm = requireValue(figure.querySelector<HTMLElement>('[data-conversation-confirm]'))
			const approve = requireValue(
				figure.querySelector<HTMLElement>('[data-conversation-approve] [type="submit"]'),
			)
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-conversation-undo]'))
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const origin = figure.getBoundingClientRect()
				const toggleBox = toggle.getBoundingClientRect()
				const panelBox = panel.getBoundingClientRect()
				const confirmBox = confirm.getBoundingClientRect()
				rects[`open-${width}`] = [
					Math.round(toggleBox.width * 10) / 10,
					Math.round(toggleBox.height * 10) / 10,
					Math.round(panelBox.width * 10) / 10,
					Math.round(panelBox.height * 10) / 10,
					Math.round((confirmBox.top - origin.top) * 10) / 10,
					Math.round(confirmBox.height * 10) / 10,
				]
			}
			approve.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'anchor collapses after approve',
				() =>
					toggle.getAttribute('aria-expanded') === 'false' &&
					!panel.classList.contains('show') &&
					!panel.classList.contains('collapsing'),
				COMPONENT_WAIT,
			)
			for (const width of [390, 1200]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const toggleBox = toggle.getBoundingClientRect()
				const panelBox = panel.getBoundingClientRect()
				rects[`closed-${width}`] = [
					Math.round(toggleBox.width * 10) / 10,
					Math.round(toggleBox.height * 10) / 10,
					Math.round(panelBox.width * 10) / 10,
					Math.round(panelBox.height * 10) / 10,
				]
			}
			undo.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'anchor reopens after undo',
				() =>
					toggle.getAttribute('aria-expanded') === 'true' &&
					panel.classList.contains('show') &&
					!panel.classList.contains('collapsing'),
				COMPONENT_WAIT,
			)
			await page.viewport(1200, 844)
			await waitForPaint()
			expect(toggle.classList.contains('collapsed')).toBe(false)
			expect(rects).toStrictEqual({
				'open-390': [338, 40, 338, 102, 289, 290.2],
				'open-1200': [816, 40, 816, 60, 255, 223.2],
				'closed-390': [338, 40, 0, 0],
				'closed-1200': [816, 40, 0, 0],
			})
		} finally {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		}
	}, 60_000)
})
