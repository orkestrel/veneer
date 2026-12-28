import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	parkPointer,
	pressKeys,
	readActiveElement,
	readStyle,
	releaseTouch,
	tapTouch,
} from '@orkestrel/test/browser'
import { BOOTSTRAP_POPOVER_EVENTS, createVeneer } from '@src/browser'
import { Popovers } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/popovers.html?raw'
import {
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectOpenTips,
	collectTipDepartures,
	enterShowcaseRegion,
	readTipFit,
	resetShowcase,
	resolveSpecimen,
	waitForNoTip,
	waitForPaint,
	waitForTip,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const FITS = Object.freeze({ inside: true, clear: true, still: true })

describe('Popovers', () => {
	describe('page', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Popovers')
			await applyPack(false)
			await applyTheme('light')
			await parkPointer()
		})

		afterEach(async () => {
			await releaseTouch()
			await parkPointer()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('opens nothing on load, and names each part of the panel at rest', () => {
			expect(collectOpenTips()).toHaveLength(0)
			const panel = requireValue(
				resolveSpecimen('Anatomy').querySelector<HTMLElement>('.popover.show'),
			)
			expect(panel.querySelector('.popover-header')?.textContent).toBe('popover-header')
			expect(panel.querySelector('.popover-body')?.textContent).toContain('popover-arrow')
			expect(panel.querySelectorAll('.popover-arrow')).toHaveLength(1)
			expect(document.querySelectorAll('[data-popovers] .popover.show')).toHaveLength(1)
		})

		it('opens each side on a press, and closes it on another popover, a press outside, and a second press', async () => {
			const figure = resolveSpecimen('Sides')
			figure.scrollIntoView({ block: 'center', behavior: 'instant' })
			const sides = [
				['Left', 'left', 'Held at customs'],
				['Top', 'top', 'Out for delivery'],
				['Bottom', 'bottom', 'Invoice paid'],
				['Right', 'right', 'At the depot'],
			] as const
			for (const [name, side, title] of sides) {
				await clickAccessible('button', name)
				const panel = await waitForTip(title)
				const trigger = requireValue(
					[...figure.querySelectorAll('button')].find((button) => button.innerText === name),
				)
				expect(panel.dataset.popperPlacement).toBe(side)
				expect(readTipFit(trigger, panel)).toStrictEqual(FITS)
			}
			await clickAccessible('button', 'Right')
			await waitForNoTip()
			await clickAccessible('button', 'Top')
			await waitForTip('Out for delivery')
			await userEvent.click(requireValue(figure.querySelector('figcaption')))
			await waitForNoTip()
		})

		it('shows the eight roles at rest and opens a popover in the role its trigger names', async () => {
			const figure = resolveSpecimen('Colors')
			const panels = [...figure.querySelectorAll<HTMLElement>('.popover')]
			expect(panels).toHaveLength(8)
			for (const [name, role] of [
				['Paid', 'success'],
				['Due', 'warning'],
				['Late', 'danger'],
			] as const) {
				await clickAccessible('button', name)
				const panel = await waitForTip(name)
				const rest = requireValue(figure.querySelector(`.popover-${role}`))
				expect(panel.matches(`.popover-${role}`)).toBe(true)
				expect(readStyle(panel, 'background-color')).toBe(readStyle(rest, 'background-color'))
			}
		})

		it('widens one text from Small to Large', async () => {
			const widths: number[] = []
			for (const name of ['Small', 'Default', 'Large']) {
				await clickAccessible('button', name)
				widths.push((await waitForTip('Loading window')).offsetWidth)
				await clickAccessible('button', name)
				await waitForNoTip()
			}
			expect(widths).toStrictEqual([192, 276, 400])
		})

		it('shows the whole panel of a named template on Enter', async () => {
			requireValue(resolveSpecimen('Rich content').querySelector('button')).focus()
			await pressKeys('{Enter}')
			const panel = await waitForTip('Rotterdam to Oslo')
			expect(panel.querySelectorAll('dl > dt')).toHaveLength(3)
			await pressKeys('{Enter}')
			await waitForNoTip()
		})

		it(
			'deletes the draft on the second press alone, and returns the focus on Cancel, Escape, and Delete',
			{ timeout: 30_000 },
			async () => {
				const figure = resolveSpecimen('Actions')
				const trigger = requireValue(figure.querySelector('button'))
				const line = requireValue(figure.querySelector('[role="status"]'))
				const height = figure.offsetHeight
				await userEvent.click(trigger)
				const panel = await waitForTip('Delete the draft?')
				expect(panel.getAttribute('role')).toBe('dialog')
				expect(panel.contains(readActiveElement() ?? null)).toBe(true)
				expect(line.textContent).toBe('INV-2048 is a draft.')
				await userEvent.click(page.getByRole('dialog').getByRole('button', { name: 'Cancel' }))
				await waitForNoTip()
				expect(readActiveElement()).toBe(trigger)
				expect(line.textContent).toBe('INV-2048 is kept as a draft.')

				await pressKeys('{Enter}')
				await waitForTip('Delete the draft?')
				await pressKeys('{Escape}')
				await waitForNoTip()
				expect(readActiveElement()).toBe(trigger)
				expect(line.textContent).toBe('INV-2048 is kept as a draft.')

				await pressKeys('{Enter}')
				await waitForTip('Delete the draft?')
				await pressKeys('{Tab}')
				expect(readActiveElement()?.innerText).toBe('Cancel')
				await pressKeys('{Tab}')
				expect(readActiveElement()?.innerText).toBe('Delete')
				await pressKeys('{Shift>}{Tab}{/Shift}')
				expect(readActiveElement()?.innerText).toBe('Cancel')
				await pressKeys('{Tab}{Enter}')
				await waitForNoTip()
				expect(readActiveElement()).toBe(trigger)
				expect(line.textContent).toBe('INV-2048 is deleted.')
				expect(trigger.innerText.trim()).toBe('Restore')

				await pressKeys('{Enter}')
				expect(line.textContent).toBe('INV-2048 is a draft.')
				expect(trigger.innerText.trim()).toBe('Delete')
				expect(collectOpenTips()).toHaveLength(0)
				expect(figure.offsetHeight).toBe(height)
				await pressKeys('{Enter}')
				await waitForTip('Delete the draft?')
			},
		)

		it('opens the form in its field, refuses a blank name, and writes the saved one', async () => {
			const figure = resolveSpecimen('Form')
			const trigger = requireValue(figure.querySelector('button'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			await userEvent.click(trigger)
			const panel = await waitForTip('Rename the berth')
			const field = requireValue(panel.querySelector('input'))
			const feedback = requireValue(panel.querySelector<HTMLElement>('[data-vn-feedback="name"]'))
			const message = requireValue(feedback.querySelector<HTMLElement>('[data-form-feedback]'))
			expect(readActiveElement()).toBe(field)
			await userEvent.clear(field)
			await pressKeys('{Enter}')
			expect([
				field.matches('.is-invalid'),
				field.getAttribute('aria-invalid'),
				message.hidden,
				message.textContent,
				field.getAttribute('aria-describedby')?.split(' ').includes(message.id) ?? false,
				readActiveElement() === field,
			]).toStrictEqual([true, 'true', false, 'Type a name.', true, true])
			await userEvent.type(field, '   {Enter}')
			expect([
				field.matches('.is-invalid'),
				message.hidden,
				readActiveElement() === field,
			]).toStrictEqual([true, false, true])
			await userEvent.clear(field)
			await userEvent.type(field, 'Quay 7{Enter}')
			await waitForNoTip()
			expect(line.textContent).toBe('The berth is named Quay 7.')
			expect(readActiveElement()).toBe(trigger)
			await pressKeys('{Enter}')
			const again = await waitForTip('Rename the berth')
			expect(again.querySelector('input')?.value).toBe('Quay 7')
		})

		it.each([
			[844, 'center'],
			[420, 'end'],
		] as const)(
			'keeps the form popover inside a 390 px view of height %i after a refusal',
			async (height, block) => {
				await page.viewport(390, height)
				const figure = resolveSpecimen('Form')
				const trigger = requireValue(figure.querySelector('button'))
				trigger.scrollIntoView({ block, behavior: 'instant' })
				await userEvent.click(trigger)
				const panel = await waitForTip('Rename the berth')
				expect(readTipFit(trigger, panel)).toStrictEqual(FITS)
				const field = requireValue(panel.querySelector('input'))
				await userEvent.clear(field)
				await pressKeys('{Enter}')
				await waitForPaint()
				expect([
					field.matches('.is-invalid'),
					panel.innerText.includes('Type a name.'),
				]).toStrictEqual([true, true])
				expect(readTipFit(trigger, panel)).toStrictEqual(FITS)
			},
		)

		it('opens the person card on hover and on focus, and holds it while the pointer or the focus is inside', async () => {
			const trigger = requireValue(resolveSpecimen('Person card').querySelector('button'))
			await userEvent.hover(trigger)
			const panel = await waitForTip('Lena Moss')
			await userEvent.hover(requireValue(panel.querySelector('a')))
			await waitForDelay(500)
			expect(collectOpenTips()).toStrictEqual([panel])
			await parkPointer()
			await waitForNoTip()

			trigger.focus()
			const card = await waitForTip('Lena Moss')
			await pressKeys('{Tab}')
			expect(readActiveElement()).toBe(card.querySelector('a'))
			await waitForDelay(500)
			expect(collectOpenTips()).toStrictEqual([card])
			await pressKeys('{Escape}')
			await waitForNoTip()
		})

		it('opens the person card on one tap, and closes it on a tap outside', async () => {
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Person card')
			figure.scrollIntoView({ block: 'center', behavior: 'instant' })
			await tapTouch(requireValue(figure.querySelector('button')))
			const card = await waitForTip('Lena Moss')
			expect(readTipFit(requireValue(figure.querySelector('button')), card)).toStrictEqual(FITS)
			await tapTouch(requireValue(document.querySelector('#popovers-card-body > span')))
			await waitForNoTip()
			expect(card.isConnected).toBe(false)
		})

		it('scrolls the long text under its header, and shows the same text in the sheet', async () => {
			await page.viewport(390, 420)
			const figure = resolveSpecimen('Long text')
			const trigger = requireValue(figure.querySelector('button'))
			await clickAccessible('button', 'Popover')
			const panel = await waitForTip('Loading notes')
			const body = requireValue(panel.querySelector<HTMLElement>('.popover-body'))
			expect(readTipFit(trigger, panel)).toStrictEqual(FITS)
			expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
			const text = body.textContent.replaceAll(/\s+/gu, ' ')
			await clickAccessible('button', 'Close the loading notes')
			await waitForNoTip()
			expect(readActiveElement()).toBe(trigger)

			await clickAccessible('button', 'Sheet')
			const sheet = requireValue(document.querySelector<HTMLElement>('#popovers-notes-sheet'))
			await waitForCondition(
				'the sheet shows',
				() => sheet.matches('.show:not(.showing)'),
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(sheet.querySelector('.offcanvas-body')?.textContent.replaceAll(/\s+/gu, ' ')).toBe(
				text,
			)
			expect(sheet.offsetWidth).toBe(innerWidth)
			expect(sheet.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
			await pressKeys('{Escape}')
			await waitForCondition('the sheet leaves', () => !sheet.matches('.show'), COMPONENT_WAIT)
		})

		it('fills the open panel in place with late content, and waits again on the next opening', async () => {
			const trigger = requireValue(resolveSpecimen('Late content').querySelector('button'))
			await userEvent.click(trigger)
			const panel = await waitForTip('Reading the rate')
			const side = panel.dataset.popperPlacement
			expect(panel.querySelectorAll('.spinner-border')).toHaveLength(1)
			expect(await waitForTip('1240.00')).toBe(panel)
			expect(panel.querySelector('strong')?.innerText).toBe('1240.00')
			expect(panel.querySelectorAll('.spinner-border')).toHaveLength(0)
			expect(panel.dataset.popperPlacement).toBe(side)
			await userEvent.click(trigger)
			await waitForNoTip()

			await userEvent.click(trigger)
			await waitForTip('Reading the rate')
			await userEvent.click(trigger)
			await waitForNoTip()
			// The answer takes 600 ms, so 800 ms reads whether closing the popover stopped it.
			await waitForDelay(800)
			await userEvent.click(trigger)
			await waitForTip('Reading the rate')
		})

		it('explains the field from the icon beside its label, and leaves the field free', async () => {
			const figure = resolveSpecimen('Help beside a label')
			const trigger = requireValue(figure.querySelector('button'))
			figure.scrollIntoView({ block: 'center', behavior: 'instant' })
			await clickAccessible('button', 'Tariff help')
			const panel = await waitForTip('The code has eight digits')
			const field = requireValue(figure.querySelector('input'))
			expect(readTipFit(field, panel)).toStrictEqual(FITS)
			expect(panel.querySelector('.popover-header')?.textContent).toBe('Tariff help')
			expect(Math.round(panel.getBoundingClientRect().left)).toBe(
				Math.round(trigger.getBoundingClientRect().left),
			)
			expect(panel.dataset.popperPlacement).toBe('top-start')
			await pressKeys('{Tab}')
			expect(readActiveElement()).toBe(field)
		})

		it('walks the two steps of the tour by keyboard, and leaves each control its own press', async () => {
			const figure = resolveSpecimen('Tour')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const [scan, seal, tour] = [...figure.querySelectorAll('button')]
			await userEvent.click(requireValue(scan))
			expect(line.textContent).toBe('NWF-20418 is scanned.')
			expect(collectOpenTips()).toHaveLength(0)

			requireValue(tour).focus()
			await pressKeys('{Enter}')
			const first = await waitForTip('Scan the parcel')
			expect(first.innerText).toContain('1 of 2')
			await pressKeys('{Tab}{Enter}')
			const second = await waitForTip('Seal the parcel')
			expect(second.innerText).toContain('2 of 2')
			expect(second.contains(readActiveElement() ?? null)).toBe(true)
			await pressKeys('{Tab}{Enter}')
			await waitForNoTip()
			expect(readActiveElement()).toBe(seal)
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('NWF-20418 is sealed.')

			requireValue(tour).focus()
			await pressKeys('{Enter}')
			await waitForTip('Scan the parcel')
			await pressKeys('{Escape}')
			await waitForNoTip()
			expect(readActiveElement()).toBe(scan)
		})

		it('keeps the refused button in the Tab order and shows its reason', async () => {
			const trigger = requireValue(resolveSpecimen('Unavailable control').querySelector('button'))
			trigger.focus()
			expect(readActiveElement()).toBe(trigger)
			expect(trigger.getAttribute('aria-disabled')).toBe('true')
			await pressKeys('{Enter}')
			await waitForTip('until its commercial invoice is uploaded')
			// The runner waits on an aria-disabled button until it is enabled, unless forced.
			await userEvent.click(trigger, { force: true })
			await waitForNoTip()
		})

		it('names every option, class, method, and event in its reference tables', () => {
			const names = ['Attributes and options', 'Classes', 'Methods and events'].map((title) =>
				[...resolveSpecimen(title).querySelectorAll('dt')].map((term) => term.innerText).join(' '),
			)
			for (const name of [
				'data-bs-title',
				'data-bs-content',
				'data-vn-popover',
				'data-bs-html',
				'data-bs-custom-class',
				'data-bs-template',
				'data-bs-placement',
				'data-bs-fallback-placements',
				'data-bs-offset',
				'data-bs-boundary',
				'data-bs-padding',
				'data-bs-popper-config',
				'data-bs-trigger',
				'data-bs-delay',
				'data-bs-animation',
				'data-bs-container',
				'data-bs-selector',
				'data-bs-auto-close="outside"',
				'data-bs-persistent',
				'data-bs-role="dialog"',
				'data-bs-return-focus',
				'data-bs-dismiss="popover"',
				'sanitize',
			])
				expect(names[0]).toContain(name)
			for (const name of [
				'popover-arrow',
				'popover-header',
				'popover-body',
				'bs-popover-auto',
				'popover-ROLE',
				'popover-sm',
				'popover-lg',
				'popover-scrollable',
			])
				expect(names[1]).toContain(name)
			for (const name of [
				'show()',
				'hide()',
				'toggle()',
				'enable()',
				'disable()',
				'update()',
				'setContent(content)',
				'toggleEnabled()',
				'dispose()',
				...Object.values(BOOTSTRAP_POPOVER_EVENTS),
			])
				expect(names[2]).toContain(name)
		})

		it.each([844, 420])(
			'stands every panel inside a 390 px view of height %i, clear of its trigger',
			{ timeout: 60_000 },
			async (height) => {
				await page.viewport(390, height)
				const triggers = [
					...document.querySelectorAll<HTMLElement>('[data-popovers] [data-bs-toggle="popover"]'),
				]
				expect(triggers.length).toBeGreaterThan(12)
				expect(await collectTipDepartures(triggers)).toStrictEqual([])
				await clickAccessible('button', 'Tour')
				const [scan, seal] = document.querySelectorAll('[data-popovers-step]')
				const first = await waitForTip('Scan the parcel')
				expect(readTipFit(requireValue(scan), first)).toStrictEqual(FITS)
				expect(readTipFit(requireValue(seal), first)).toStrictEqual(FITS)
				await clickAccessible('button', 'Next')
				const second = await waitForTip('Seal the parcel')
				expect(readTipFit(requireValue(scan), second)).toStrictEqual(FITS)
				expect(readTipFit(requireValue(seal), second)).toStrictEqual(FITS)
			},
		)
	})

	it('stands the stock specimens first, the ones with a Veneer badge after them, and the reference tables last', () => {
		const authored = new DOMParser().parseFromString(markup, 'text/html')
		const ranks = [...authored.querySelectorAll('[data-popovers] > div > figure')].map((figure) =>
			figure.querySelector('.card-body > dl')
				? 'table'
				: figure.querySelector(':scope > figcaption > .badge')
					? 'veneer'
					: 'stock',
		)
		expect(new Set(ranks)).toStrictEqual(new Set(['stock', 'veneer', 'table']))
		expect(ranks.lastIndexOf('stock')).toBeLessThan(ranks.indexOf('veneer'))
		expect(ranks.lastIndexOf('veneer')).toBeLessThan(ranks.indexOf('table'))
	})

	it('starts nothing until a press, and returns the authored specimens on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const scope = createVeneer(host)
		const popovers = new Popovers(host)
		try {
			expect(popovers.element).toBe(host)
			expect(popovers.destroyed).toBe(false)
			const words = host.innerText
			expect(collectOpenTips()).toHaveLength(0)
			requireValue(host.querySelector<HTMLElement>('[data-popovers-tour]')).click()
			await waitForTip('Scan the parcel')
			requireValue(host.querySelector<HTMLElement>('[data-popovers-step]')).click()
			expect(host.innerText).not.toBe(words)
			popovers.destroy()
			popovers.destroy()
			expect(popovers.destroyed).toBe(true)
			expect(collectOpenTips()).toHaveLength(0)
			expect(host.innerText).toBe(words)
			requireValue(host.querySelector<HTMLElement>('[data-popovers-tour]')).click()
			expect(collectOpenTips()).toHaveLength(0)
		} finally {
			popovers.destroy()
			scope.destroy()
			host.remove()
		}
	})
})
