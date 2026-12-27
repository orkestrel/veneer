import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	hoverAccessible,
	parkPointer,
	pressKeys,
	readActiveElement,
	readColorContrast,
	readProtocolPoint,
	readStyle,
	sendProtocol,
} from '@orkestrel/test/browser'
import { BOOTSTRAP_TOOLTIP_EVENTS, createVeneer } from '@src/browser'
import { Tooltips } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/tooltips.html?raw'
import {
	applyPack,
	applyTheme,
	buildShowcase,
	collectOpenTips,
	collectTipDepartures,
	enterShowcaseRegion,
	pressMouse,
	readTipFit,
	releaseMouse,
	resetShowcase,
	resolveSpecimen,
	waitForNoTip,
	waitForTip,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const FITS = Object.freeze({ inside: true, clear: true, still: true })

describe('Tooltips', () => {
	describe('page', () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Tooltips')
			await applyPack(false)
			await applyTheme('light')
			await parkPointer()
		})

		afterEach(async () => {
			await parkPointer()
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('opens nothing on load, and names each part of the tooltip at rest', () => {
			expect(collectOpenTips()).toHaveLength(0)
			const tip = requireValue(resolveSpecimen('Anatomy').querySelector('.tooltip.show'))
			expect(tip.querySelector('.tooltip-inner')?.textContent).toContain('tooltip-arrow')
			expect(tip.querySelectorAll('.tooltip-arrow')).toHaveLength(1)
		})

		it('opens each side on hover and on focus', async () => {
			for (const [name, side, title] of [
				['Left', 'left', 'To the left'],
				['Above', 'top', 'Tooltip on top'],
				['Below', 'bottom', 'Tooltip below'],
				['Right', 'right', 'To the right'],
			] as const) {
				await hoverAccessible('button', name)
				expect((await waitForTip(title)).dataset.popperPlacement).toBe(side)
			}
			await parkPointer()
			await waitForNoTip()
			requireValue(resolveSpecimen('Sides').querySelector('button')).focus()
			await waitForTip('To the left')
			await pressKeys('{Tab}')
			await waitForTip('Tooltip on top')
		})

		it('reads a title as markup and drops the control the sanitizer refuses', async () => {
			const [html, sanitized] = resolveSpecimen('Markup in a tooltip').querySelectorAll('button')
			await userEvent.hover(requireValue(html))
			const first = await waitForTip('Ships first')
			expect(first.querySelector('strong')?.innerText).toBe('first')
			await userEvent.hover(requireValue(sanitized))
			const second = await waitForTip('Kept text')
			expect(second.querySelector('em')?.innerText).toBe('text')
			expect(second.querySelectorAll('button')).toHaveLength(0)
		})

		it('waits its delay before it shows, and opens the click tooltip on a press alone', async () => {
			await hoverAccessible('button', 'Delay')
			await waitForDelay(200)
			expect(collectOpenTips()).toHaveLength(0)
			await waitForTip('Waited 600 milliseconds')
			await parkPointer()
			await waitForNoTip()

			await hoverAccessible('button', 'Click')
			await waitForDelay(200)
			expect(collectOpenTips()).toHaveLength(0)
			await clickAccessible('button', 'Click')
			await waitForTip('Opened by a press')
			await userEvent.click(
				requireValue(resolveSpecimen('Delay and click').querySelector('figcaption')),
			)
			await waitForNoTip()
		})

		it('opens a tooltip for each child of the group, and for a child that arrives later', async () => {
			const figure = resolveSpecimen('Delegated group')
			const group = requireValue(figure.querySelector('.btn-group'))
			await hoverAccessible('button', 'Oslo')
			const tip = await waitForTip('Leaves on 2027-01-08')
			expect(figure.contains(tip)).toBe(true)
			const late = requireValue(group.lastElementChild).cloneNode()
			if (!(late instanceof HTMLElement)) throw new Error('The clone is no HTML element')
			late.textContent = 'Riga'
			late.dataset.bsTitle = 'Leaves on 2027-01-14'
			group.append(late)
			await userEvent.hover(late)
			await waitForTip('Leaves on 2027-01-14')
		})

		it('explains the disabled button from the wrapper that takes the focus', async () => {
			const figure = resolveSpecimen('Disabled trigger')
			const wrapper = requireValue(figure.querySelector<HTMLElement>('span[tabindex="0"]'))
			expect(wrapper.querySelector('button')?.disabled).toBe(true)
			wrapper.focus()
			await waitForTip('Berth booking opens at 06:00')
			await pressKeys('{Escape}')
		})

		it('names each icon of the toolbar on hover and on focus, and keeps the last page its button', async () => {
			const figure = resolveSpecimen('Toolbar of icons')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const [previous, next, add] = [...figure.querySelectorAll('button')].map((button) =>
				requireValue(button),
			)
			// `userEvent` names its target by a selector it proves unique in the whole showcase, which takes
			// seconds an act, so the mouse goes to the point where a person sees the button.
			figure.scrollIntoView({ block: 'center', behavior: 'instant' })
			for (const [button, name] of [
				[requireValue(previous), 'Previous'],
				[requireValue(next), 'Next'],
				[requireValue(add), 'Add page'],
			] as const) {
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...readProtocolPoint(button),
				})
				expect((await waitForTip(name)).innerText.trim()).toBe(name)
				expect(button.getAttribute('aria-label')).toBe(name)
			}
			await parkPointer()
			await waitForNoTip()
			requireValue(next).focus()
			await waitForTip('Next')
			await pressKeys('{Enter}{Enter}')
			expect(line.textContent).toBe('Page 4 of 4')
			expect(next?.getAttribute('aria-disabled')).toBe('true')
			expect(readActiveElement()).toBe(next)
			await pressKeys('{Enter}')
			expect(line.textContent).toBe('Page 4 of 4')
			for (const [button, turned] of [
				[requireValue(add), 'Page 5 of 5'],
				[requireValue(previous), 'Page 4 of 5'],
			] as const) {
				const { x, y, width, height } = button.getBoundingClientRect()
				const reached = document.elementFromPoint(x + width / 2, y + height / 2)
				expect(reached?.closest('button')).toBe(button)
				await pressMouse(readProtocolPoint(button))
				await releaseMouse(readProtocolPoint(button))
				expect(line.textContent).toBe(turned)
			}
			expect(next?.getAttribute('aria-disabled')).toBe('false')
		})

		it('shows a file name in full only while its column cuts it', async () => {
			await page.viewport(390, 844)
			const [short, long] =
				resolveSpecimen('Cut-off name').querySelectorAll<HTMLElement>('.text-truncate')
			const whole = requireValue(short)
			const cut = requireValue(long)
			await waitForCondition('the long name takes the focus', () => cut.tabIndex === 0)
			expect(cut.scrollWidth).toBeGreaterThan(cut.clientWidth)
			expect(whole.tabIndex).toBe(-1)
			await userEvent.hover(whole)
			await waitForDelay(300)
			expect(collectOpenTips()).toHaveLength(0)
			await userEvent.hover(cut)
			const tip = await waitForTip('certificate-of-origin.pdf')
			expect(readTipFit(cut, tip)).toStrictEqual(FITS)
			await parkPointer()
			await waitForNoTip()
			cut.focus()
			await waitForTip('certificate-of-origin.pdf')
			await page.viewport(1000, 844)
			await waitForNoTip()
			expect(cut.scrollWidth).toBe(cut.clientWidth)
			expect(cut.hasAttribute('tabindex')).toBe(false)
			await userEvent.hover(cut)
			await waitForDelay(300)
			expect(collectOpenTips()).toHaveLength(0)
		})

		it('shows the eight roles at rest and opens a tooltip in the role its trigger names', async () => {
			const figure = resolveSpecimen('Colors')
			expect(figure.querySelectorAll('.tooltip')).toHaveLength(8)
			for (const [name, role, title] of [
				['Paid', 'success', 'cleared on 2026-09-30'],
				['Due', 'warning', 'is due on 2026-10-14'],
				['Late', 'danger', 'was due on 2026-09-16'],
			] as const) {
				await hoverAccessible('button', name)
				const tip = await waitForTip(title)
				const rest = requireValue(figure.querySelector(`.tooltip-${role} .tooltip-inner`))
				expect(readStyle(requireValue(tip.firstElementChild?.nextElementSibling), 'color')).toBe(
					readStyle(rest, 'color'),
				)
				expect(tip.matches(`.tooltip-${role}`)).toBe(true)
			}
		})

		it('names every option, class, method, and event in its reference tables', () => {
			const names = ['Attributes and options', 'Classes', 'Methods and events'].map((title) =>
				[...resolveSpecimen(title).querySelectorAll('dt')].map((term) => term.innerText).join(' '),
			)
			for (const name of [
				'data-bs-title',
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
				'sanitize',
			])
				expect(names[0]).toContain(name)
			for (const name of ['tooltip-arrow', 'tooltip-inner', 'bs-tooltip-auto', 'tooltip-ROLE'])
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
				...Object.values(BOOTSTRAP_TOOLTIP_EVENTS),
			])
				expect(names[2]).toContain(name)
		})

		it.each([
			{ theme: 'light', pack: false },
			{ theme: 'dark', pack: false },
			{ theme: 'light', pack: true },
			{ theme: 'dark', pack: true },
		])(
			'fills the resting Light and Dark tooltips at 3:1 or more against the surface behind each in the $theme mode with One Half $pack',
			{ timeout: 60_000 },
			async ({ theme, pack }) => {
				await applyPack(pack)
				await applyTheme(theme)
				const readings = ['light', 'dark'].map((role) => {
					const tip = requireValue(
						resolveSpecimen('Colors').querySelector<HTMLElement>(`.tooltip-${role}.show`),
					)
					const fill = readStyle(
						requireValue(tip.querySelector('.tooltip-inner')),
						'background-color',
					)
					const contrast = readColorContrast(requireValue(tip.parentElement), fill)
					return { role, opacity: readStyle(tip, 'opacity'), contrast }
				})
				expect(readings.map(({ role, opacity }) => [role, opacity])).toStrictEqual([
					['light', '1'],
					['dark', '1'],
				])
				expect(readings.filter(({ contrast }) => contrast < 3)).toStrictEqual([])
			},
		)

		it.each([844, 420])(
			'stands every tooltip inside a 390 px view of height %i, clear of its trigger',
			{ timeout: 60_000 },
			async (height) => {
				await page.viewport(390, height)
				const triggers = [
					...document.querySelectorAll<HTMLElement>(
						'[data-tooltips] [data-bs-toggle="tooltip"]:not([data-bs-selector], [data-tooltips-name]), [data-tooltips] [data-tip]',
					),
				]
				expect(triggers.length).toBeGreaterThan(12)
				expect(await collectTipDepartures(triggers)).toStrictEqual([])
			},
		)
	})

	it('starts nothing until a person acts, and returns the authored specimens on destroy', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const scope = createVeneer(host)
		const tooltips = new Tooltips(host)
		try {
			expect(tooltips.element).toBe(host)
			const cut = requireValue([...host.querySelectorAll<HTMLElement>('.text-truncate')].at(-1))
			// The host stands outside the showcase, so it carries none of the sheets that cut a name.
			Object.assign(cut.style, {
				display: 'block',
				overflow: 'hidden',
				whiteSpace: 'nowrap',
				width: '120px',
			})
			const words = host.innerText
			await waitForCondition('the cut name takes the focus', () => cut.hasAttribute('tabindex'))
			expect(collectOpenTips()).toHaveLength(0)
			requireValue(host.querySelector<HTMLElement>('[data-tooltips-page="1"]')).click()
			expect(host.innerText).not.toBe(words)
			tooltips.destroy()
			tooltips.destroy()
			expect(tooltips.destroyed).toBe(true)
			expect(cut.hasAttribute('tabindex')).toBe(false)
			expect(host.innerText).toBe(words)
			expect(host.querySelectorAll('[aria-disabled]')).toHaveLength(0)
			requireValue(host.querySelector<HTMLElement>('[data-tooltips-page="1"]')).click()
			expect(host.innerText).toBe(words)
		} finally {
			tooltips.destroy()
			scope.destroy()
			host.remove()
		}
	})
})
