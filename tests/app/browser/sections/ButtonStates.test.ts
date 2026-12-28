import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	pressKeys,
	readClasses,
	readStyle,
	sendProtocol,
	typeInput,
} from '@orkestrel/test/browser'
import { ButtonStates } from '@app/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import { collectNames } from '../../../../app/browser/helpers.js'
import markup from '../../../../app/browser/sections/button-states.html?raw'
import collapse from '../../../../app/browser/sections/collapse.html?raw'
import contrast from '../../../../app/browser/sections/contrast.html?raw'
import focus from '../../../../app/browser/sections/focus-management.html?raw'
import javascript from '../../../../app/browser/sections/javascript.html?raw'
import tokens from '../../../../app/browser/sections/tokens.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readOffsetBoxes,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the save.
const HELD =
	'.card, .card-body, .card-footer, .form-control, .level, button, [data-vn-tone], [role="status"], figcaption'
// Every look in which a specimen of this file holds its geometry.
const LOOKS = [
	{ name: 'light', pack: false, theme: 'light' },
	{ name: 'dark', pack: false, theme: 'dark' },
	{ name: 'One Half light', pack: true, theme: 'light' },
	{ name: 'One Half dark', pack: true, theme: 'dark' },
] as const

describe('ButtonStates', () => {
	describe('button to receipt at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Button states')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Button to receipt')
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

		it('holds the save button through Saving, writes a receipt with Undo, and gives the reason of a refused rate in the same line', async () => {
			const figure = resolveSpecimen('Button to receipt')
			const input = requireValue(figure.querySelector('input'))
			const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
			const undo = requireValue(figure.querySelector<HTMLElement>('[data-button-states-undo]'))
			expect(readStyle(undo, 'visibility')).toBe('hidden')
			typeInput(input, '151.5')
			const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			await press.click()
			expect(save.innerText.trim()).toBe('Saving')
			expect(save.getAttribute('aria-disabled')).toBe('true')
			await waitForCondition(
				'the rate is saved',
				() => save.innerText.trim() === 'Save',
				COMPONENT_WAIT,
			)
			expect(words.at(-1)).toMatch(/^Saved 151\.50 at \d\d:\d\d\.$/u)
			expect(input.value).toBe('151.50')

			await clickAccessible('button', 'Undo')
			expect(input.value).toBe('148.00')
			expect(words.at(-1)).toBe('Undone. The rate is 148.00.')
			expect(document.activeElement).toBe(save)
			expect(readStyle(undo, 'visibility')).toBe('hidden')

			const refusal = requireValue(figure.querySelector<HTMLElement>('[data-vn-feedback="rate"]'))
			for (const [value, text, reason] of [
				['212', 'Not saved. The limit is 200.00.', 'The limit is 200.00.'],
				['', 'Not saved. Enter a rate.', 'Enter a rate.'],
			] as const) {
				typeInput(input, value)
				await press.click()
				await waitForCondition('the rate is refused', () => words.at(-1) === text, COMPONENT_WAIT)
				expect(save.getAttribute('aria-disabled')).toBe('false')
				expect(input.classList.contains('is-invalid')).toBe(true)
				expect(input.getAttribute('aria-invalid')).toBe('true')
				expect(refusal.textContent.trim()).toBe(reason)
				expect(refusal.classList.contains('d-block')).toBe(true)
				expect(readStyle(undo, 'visibility')).toBe('hidden')
			}
			expect([...boxes]).toHaveLength(1)
		})

		it('saves a decimal rate with at most two decimal places and refuses every other text with a reason, in a line that holds its box', async () => {
			const figure = resolveSpecimen('Button to receipt')
			const input = requireValue(figure.querySelector('input'))
			const save = requireValue(figure.querySelector<HTMLElement>('[type="submit"]'))
			const press = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			const outcomes: Array<readonly [string, string | undefined, string]> = []
			const typed = ['0x10', '0.001', '199.999', '1e2', 'forty', '0.00', '199.99', '150', '.5']
			for (const text of typed) {
				typeInput(input, text)
				await press.click()
				await waitForCondition(
					`the save of ${text} settles`,
					() => save.getAttribute('aria-disabled') === 'false',
					COMPONENT_WAIT,
				)
				outcomes.push([text, words.at(-1)?.replace(/ at .+$/u, ''), input.value])
			}
			expect(outcomes).toStrictEqual([
				['0x10', 'Not saved. Enter it as 148.50.', '0x10'],
				['0.001', 'Not saved. Enter it as 148.50.', '0.001'],
				['199.999', 'Not saved. Enter it as 148.50.', '199.999'],
				['1e2', 'Not saved. Enter it as 148.50.', '1e2'],
				['forty', 'Not saved. Enter it as 148.50.', 'forty'],
				['0.00', 'Not saved. Enter a rate.', '0.00'],
				['199.99', 'Saved 199.99', '199.99'],
				['150', 'Saved 150.00', '150.00'],
				['.5', 'Saved 0.50', '0.50'],
			])
			expect(input.classList.contains('is-invalid')).toBe(false)
			expect(input.getAttribute('aria-invalid')).toBeNull()
			expect(
				figure
					.querySelector<HTMLElement>('[data-vn-feedback="rate"]')
					?.classList.contains('d-block'),
			).toBe(false)
			expect([...boxes]).toHaveLength(1)
		}, 30_000)
	})

	describe.each(LOOKS)('foundation specimens at 390 px in $name', ({ pack, theme }) => {
		// The buttons of the header that set a look stand in reach at a desktop width.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(pack)
			await applyTheme(theme)
			await page.viewport(390, 844)
		})

		afterEach(async () => {
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('swaps an action for a question and its two answers in one box, lands on Cancel, and gives the focus back on Cancel, Escape, and the answer', async () => {
			await enterShowcaseRegion('Button states')
			await waitForPaint()
			const figure = resolveSpecimen('Question in place')
			const panel = page.elementLocator(figure)
			const close = panel.getByRole('button', { name: 'Close', exact: true })
			const cancel = panel.getByRole('button', { name: 'Cancel', exact: true })
			const release = requireValue(
				figure.querySelector<HTMLElement>('[data-button-states-load] [data-button-states-ask]'),
			)
			const input = requireValue(figure.querySelector('input'))
			const [note, loads] = [...figure.querySelectorAll('[role="status"]')]
			const held = [
				...figure.querySelectorAll('.card, .level, .form-control, [role="status"], figcaption'),
			]
			const saved = input.value
			const boxes = readOffsetBoxes(held, figure)

			// The form with no change closes with no question.
			await close.click()
			expect(note?.textContent).toBe('Closed. Nothing had changed.')
			expect(panel.getByRole('alertdialog').elements()).toHaveLength(0)

			typeInput(input, 'Ring at gate 7.')
			await close.click()
			const question = panel.getByRole('alertdialog', { name: 'Leave without saving?' }).element()
			expect(question.textContent.replace(/\s+/gu, ' ').trim()).toBe(
				'Leave without saving? Leave Cancel',
			)
			expect(document.activeElement).toBe(cancel.element())
			expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
			expect(readPaintedContrast(requireValue(question.querySelector('span')))).toBeGreaterThan(4.5)
			for (const button of figure.querySelectorAll('.card-body button'))
				expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(close.element())
			expect(input.value).toBe('Ring at gate 7.')

			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(cancel.element())
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(close.element())
			expect(input.value).toBe('Ring at gate 7.')

			await pressKeys('{Enter}')
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement?.textContent.trim()).toBe('Leave')
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(close.element())
			expect(input.value).toBe(saved)
			expect(note?.textContent).toBe('Closed. The note keeps its saved text.')

			release.focus()
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(cancel.element())
			await pressKeys('{Shift>}{Tab}{/Shift}')
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(release)
			expect(release.innerText.trim()).toBe('Book')
			expect(loads?.textContent).toBe('NF-2041 is released.')
			expect(loads?.parentElement?.dataset.vnTone).toBe('warning')
			await waitForPaint()
			expect(readOffsetBoxes(held, figure)).toStrictEqual(boxes)
			for (const words of [note, figure.querySelector('[data-button-states-badge] > :last-child')])
				expect(readPaintedContrast(requireValue(words))).toBeGreaterThan(4.5)

			// The way back asks nothing, because a booking loses nothing.
			await pressKeys('{Enter}')
			expect(release.innerText.trim()).toBe('Release')
			expect(loads?.textContent).toBe('NF-2041 is booked.')
			expect(loads?.parentElement?.dataset.vnTone).toBe('success')
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
			expect(requireValue(document.scrollingElement).scrollWidth).toBeLessThanOrEqual(innerWidth)
		}, 30_000)

		it('lists the six heading sizes at the size of Bootstrap and moves one heading alone with its token', async () => {
			await enterShowcaseRegion('Tokens')
			await waitForPaint()
			const figure = resolveSpecimen('Headings')
			const sizes = Object.values(TOKEN_NAMES.veneer.heading).map(({ size }) => size)
			const samples = [1, 2, 3, 4, 5, 6].map((level) =>
				requireValue(figure.querySelector(`.h${level}`)),
			)
			const second = requireValue(sizes[1])
			onTestFinished(() => void document.documentElement.style.removeProperty(second))
			const readings = ['', '3rem'].map((value) => {
				document.documentElement.style.setProperty(second, value)
				return samples.map((sample) => Number.parseFloat(readStyle(sample, 'font-size')).toFixed(1))
			})
			// Bootstrap's responsive sizes at a width of 390 px and a root size of 16 px.
			expect(readings).toStrictEqual([
				['27.9', '24.7', '23.1', '21.6', '20.0', '16.0'],
				['27.9', '48.0', '23.1', '21.6', '20.0', '16.0'],
			])
			expect(
				[...figure.querySelectorAll('tbody th > code')].map((code) => code.textContent),
			).toStrictEqual(sizes)
			for (const cell of figure.querySelectorAll('tbody td:last-child'))
				expect(cell.textContent).toMatch(/rem/u)
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
			expect(requireValue(document.scrollingElement).scrollWidth).toBeLessThanOrEqual(innerWidth)
		}, 30_000)

		it('raises unmarked controls under prefers-contrast: more, keeps the stock group at the paint of Bootstrap, and holds every box', async () => {
			await enterShowcaseRegion('Contrast')
			await waitForPaint()
			const specimen = resolveSpecimen('Device preference')
			expect(specimen.scrollWidth).toBeLessThanOrEqual(specimen.clientWidth)
			// The showcase root wears every scope, so a copy of the specimen reads the page outside it.
			const host = document.body.appendChild(document.createElement('div'))
			host.className = 'p-3'
			onTestFinished(() => host.remove())
			host.append(specimen.cloneNode(true))
			const figure = requireValue(host.querySelector('figure'))
			const groups = [
				requireValue(figure.querySelector('#contrast-preference-raised')),
				requireValue(figure.querySelector('#contrast-preference-stock')),
				requireValue(specimen.querySelector('#contrast-preference-raised')),
			]
			const readings = []
			for (const value of ['no-preference', 'more']) {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [{ name: 'prefers-contrast', value }],
				})
				await waitForCondition(
					`the page reads prefers-contrast: ${value}`,
					() => matchMedia(`(prefers-contrast: ${value})`).matches,
				)
				await waitForPaint()
				readings.push({
					paints: groups.map((group) =>
						[
							['.btn-outline-success', 'color'],
							['.form-check-input', 'border-top-color'],
							['.form-control', 'border-top-color'],
							['[disabled]', 'opacity'],
						].map(([selector = '', property = '']) =>
							readStyle(requireValue(group.querySelector(selector)), property),
						),
					),
					boxes: readOffsetBoxes(
						figure.querySelectorAll('button, input, label, figcaption'),
						figure,
					),
				})
			}
			const [rest, more] = readings
			const [open, stock, shown] = requireValue(rest).paints
			const [raised, kept, held] = requireValue(more).paints
			// At rest the unmarked group takes the paint of Bootstrap, and the preference alone raises it.
			expect(open).toStrictEqual(stock)
			expect(kept).toStrictEqual(stock)
			expect(raised?.filter((value, index) => value === open?.[index])).toStrictEqual([])
			// The reference wears the scopes, so its own group shows the raised paint on any device.
			expect([shown, held]).toStrictEqual([raised, raised])
			expect(requireValue(more).boxes).toStrictEqual(requireValue(rest).boxes)
			expect(requireValue(document.scrollingElement).scrollWidth).toBeLessThanOrEqual(innerWidth)
		}, 30_000)

		it('lists the rules for a page without script, whose own Disclosure specimen shows each panel and no trigger in a frame without script', async () => {
			await enterShowcaseRegion('JavaScript')
			await waitForPaint()
			const figure = resolveSpecimen('Without script')
			expect(
				[...figure.querySelectorAll('dt')].map((name) => name.textContent.trim()),
			).toStrictEqual([
				'collapse',
				'accordion-collapse',
				'tab-pane',
				'data-bs-toggle',
				'data-bs-dismiss',
				'data-vn-confirm',
				'data-vn-menu',
				'data-vn-separator',
				'command',
			])
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
			const specimen = resolveSpecimen('Disclosure')
			const sheets = [...document.head.querySelectorAll('style[id^="veneer-"]')]
			expect(sheets).toHaveLength(5)
			const frame = document.createElement('iframe')
			onTestFinished(() => frame.remove())
			// Without `allow-scripts`, the frame runs no script, and the page still reads its styles.
			frame.setAttribute('sandbox', 'allow-same-origin')
			frame.width = '390'
			frame.srcdoc = `<!doctype html>${sheets.map((sheet) => sheet.outerHTML).join('')}${specimen.outerHTML}`
			const loaded = new Promise((resolve) => {
				frame.addEventListener('load', resolve, { once: true })
			})
			document.body.append(frame)
			await loaded
			const inner = requireValue(frame.contentDocument)
			for (const { name, value } of document.documentElement.attributes)
				inner.documentElement.setAttribute(name, value)
			const shown = [specimen, inner].map((root) =>
				[...root.querySelectorAll('.card-body :is([role="tabpanel"], .collapse, button)')]
					.filter((part) => part.checkVisibility({ visibilityProperty: true }))
					.map((part) => part.id || part.textContent.trim()),
			)
			expect(shown).toStrictEqual([
				['details-tab', 'notes-tab', 'details-pane', 'Expand'],
				['details-pane', 'example-collapse', 'notes-pane'],
			])
			for (const words of inner.querySelectorAll('.collapse > p, #notes-pane > p'))
				expect(readPaintedContrast(words)).toBeGreaterThan(4.5)
			expect(requireValue(inner.scrollingElement).scrollWidth).toBeLessThanOrEqual(390)
		}, 30_000)

		it('walks Tab in the shown order through the row with reading-flow-visual, and in the source order through the row without it', async () => {
			await enterShowcaseRegion('Focus management')
			await waitForPaint()
			const figure = resolveSpecimen('Reading order')
			const rows = [...figure.querySelectorAll('[role="group"]')]
			const buttons = [...figure.querySelectorAll<HTMLElement>('.card-body button')]
			expect(rows.map((row) => row.classList.contains('reading-flow-visual'))).toStrictEqual([
				true,
				false,
			])
			expect(
				rows.map((row) =>
					[...row.querySelectorAll('button')]
						.toSorted((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
						.map((button) => button.textContent.trim()),
				),
			).toStrictEqual([
				['Quote', 'Book', 'Invoice'],
				['Quote', 'Book', 'Invoice'],
			])
			requireValue(buttons.find((button) => button.textContent.trim() === 'Quote')).focus()
			const walk = []
			for (let step = 0; step < 5; step += 1) {
				await pressKeys('{Tab}')
				const active = requireValue(document.activeElement)
				expect(active.matches(':focus-visible')).toBe(true)
				walk.push(active.textContent.trim())
			}
			expect(walk).toStrictEqual(['Book', 'Invoice', 'Invoice', 'Quote', 'Book'])
			for (const button of buttons)
				expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
		}, 30_000)

		it('keeps the closed terms in reach of a search and opens them with their trigger on a match', async () => {
			await enterShowcaseRegion('Collapse')
			await waitForPaint()
			const figure = resolveSpecimen('Searchable panel')
			const trigger = requireValue(figure.querySelector('button'))
			const terms = requireValue(figure.querySelector('.collapse'))
			const term = requireValue(terms.querySelector('[id]'))
			const opened: string[] = []
			terms.addEventListener('shown.bs.collapse', (event) => opened.push(event.type))
			const readings = []
			const [box] = readOffsetBoxes([trigger], figure)
			for (const hash of ['', term.id]) {
				location.hash = hash === '' ? 'collapse' : hash
				await waitForCondition(
					'the panel answers the address',
					() => opened.length === (hash === '' ? 0 : 1),
					COMPONENT_WAIT,
				)
				await waitForPaint()
				readings.push([
					trigger.getAttribute('aria-expanded'),
					terms.getAttribute('hidden'),
					term.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) &&
						term.getBoundingClientRect().height > 0,
				])
			}
			expect(readings).toStrictEqual([
				['false', 'until-found', false],
				['true', null, true],
			])
			expect(document.activeElement).toBe(term)
			expect(readPaintedContrast(term)).toBeGreaterThan(4.5)
			expect(readOffsetBoxes([trigger], figure)).toStrictEqual([box])
			expect(trigger.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
			expect(figure.scrollWidth).toBeLessThanOrEqual(figure.clientWidth)
			await page.elementLocator(trigger).click()
			await waitForCondition(
				'the press closes the panel and seals it',
				() => terms.getAttribute('hidden') === 'until-found',
				COMPONENT_WAIT,
			)
			expect(trigger.getAttribute('aria-expanded')).toBe('false')
		}, 30_000)
	})

	describe('two-press button beside the question', () => {
		afterEach(() => resetShowcase(VIEWPORT))

		it('puts every load back on the second press of the two-press button beside the question', async () => {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterShowcaseRegion('Button states')
			const figure = resolveSpecimen('Question in place')
			const panel = page.elementLocator(figure)
			const line = requireValue(figure.querySelector<HTMLElement>('[data-button-states-line]'))
			const [, loads] = [...figure.querySelectorAll('[role="status"]')]
			const reset = requireValue(figure.querySelector<HTMLButtonElement>('#button-states-reset'))
			await panel.getByRole('button', { name: 'Release', exact: true }).first().click()
			await panel.getByRole('alertdialog').getByRole('button', { name: 'Release' }).click()
			expect(loads?.textContent).toBe('NF-2041 is released.')
			await panel.getByRole('button', { name: 'Reset', exact: true }).click()
			expect([
				reset.classList.contains('btn-danger'),
				reset.hasAttribute('data-vn-armed'),
				loads?.textContent,
				line.dataset.vnTone,
			]).toStrictEqual([true, true, 'Press Reset again to book every load.', 'warning'])
			await panel.getByRole('button', { name: 'Reset', exact: true }).click()
			expect([
				reset.classList.contains('btn-body'),
				reset.classList.contains('btn-danger'),
				reset.hasAttribute('data-vn-armed'),
				loads?.textContent,
				line.dataset.vnTone,
			]).toStrictEqual([true, false, false, 'Every load is booked.', 'secondary'])
			expect(
				[...figure.querySelectorAll('[data-button-states-badge]')].map((badge) =>
					badge.textContent.trim(),
				),
			).toStrictEqual(['Booked', 'Booked'])
		})

		it('turns direct-child level panes from aria-busy, aria-pressed, and aria-expanded without active', async () => {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterShowcaseRegion('Button states')
			const figure = resolveSpecimen('Parts that follow state')
			const panel = page.elementLocator(figure)
			const sync = requireValue(figure.querySelector<HTMLElement>('[data-button-states-sync]'))
			const pin = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="button"]'))
			const details = requireValue(figure.querySelector<HTMLElement>('[data-bs-toggle="collapse"]'))
			expect(figure.querySelectorAll('.tab-pane.active')).toHaveLength(0)

			const syncPanes = [...requireValue(sync.querySelector('.level')).children]
			const pinPanes = [...requireValue(pin.querySelector('.level')).children]
			const detailsPanes = [...requireValue(details.querySelector('.level')).children]
			expect(syncPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])
			expect(pinPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])
			expect(detailsPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])

			const restSyncBox = sync.getBoundingClientRect()
			await panel.getByRole('button', { name: 'Sync', exact: true }).click()
			expect(sync.getAttribute('aria-busy')).toBe('true')
			expect(syncPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'hidden',
				'visible',
			])
			expect(sync.getBoundingClientRect().width).toBe(restSyncBox.width)
			await waitForCondition(
				'the sync rests',
				() => sync.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			expect(syncPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'visible',
				'hidden',
			])

			const restPinBox = pin.getBoundingClientRect()
			await panel.getByRole('button', { name: 'Pin', exact: true }).click()
			expect(pin.getAttribute('aria-pressed')).toBe('true')
			expect(pinPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'hidden',
				'visible',
			])
			expect(pin.getBoundingClientRect().width).toBe(restPinBox.width)
			expect(panel.getByRole('button', { name: 'Pin', exact: true }).element()).toBe(pin)

			const restDetailsBox = details.getBoundingClientRect()
			await panel.getByRole('button', { name: 'Details', exact: true }).click()
			await waitForCondition(
				'the details expand',
				() => details.getAttribute('aria-expanded') === 'true',
				COMPONENT_WAIT,
			)
			expect(detailsPanes.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual([
				'hidden',
				'visible',
			])
			expect(details.getBoundingClientRect().width).toBe(restDetailsBox.width)
			expect(panel.getByRole('button', { name: 'Details', exact: true }).element()).toBe(details)
		})
	})

	it.each([
		['button-states', markup],
		['collapse', collapse],
		['contrast', contrast],
		['focus-management', focus],
		['javascript', javascript],
		['tokens', tokens],
	])('names only registry classes and no style attribute in %s', (_name, text) => {
		const template = document.createElement('template')
		template.innerHTML = text
		// Bootstrap's carousel markup carries `slide`, which its script reads and no sheet names.
		const admitted: ReadonlySet<string> = new Set([...collectNames(CLASS_NAMES), 'slide'])
		expect([...readClasses(template.content)].filter((name) => !admitted.has(name))).toStrictEqual(
			[],
		)
		expect(template.content.querySelectorAll('[style]')).toHaveLength(0)
		// Control: a planted class outside the registry and a planted style attribute are both read.
		const planted = document.createElement('span')
		planted.className = 'veneer-planted'
		planted.setAttribute('style', 'color: red')
		template.content.append(planted)
		expect([...readClasses(template.content)].filter((name) => !admitted.has(name))).toStrictEqual([
			'veneer-planted',
		])
		expect(template.content.querySelectorAll('[style]')).toHaveLength(1)
	})

	it('starts nothing until a press and drops the save in progress on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const states = new ButtonStates(host)
		try {
			expect(states.element).toBe(host)
			const save = requireValue(host.querySelector<HTMLElement>('[type="submit"]'))
			expect(save.getAttribute('aria-busy')).toBe('false')
			expect(save.getAttribute('aria-disabled')).toBeNull()
			save.click()
			expect(save.getAttribute('aria-busy')).toBe('true')
			expect(save.getAttribute('aria-disabled')).toBe('true')
			states.destroy()
			states.destroy()
			expect(states.destroyed).toBe(true)
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			states.destroy()
			host.remove()
		}
	})
})
