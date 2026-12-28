import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readClasses,
	readProtocolPoint,
	readStyle,
	render,
	sendProtocol,
	sendTouch,
} from '@orkestrel/test/browser'
import { createVeneerDrag } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { Sortable, collectNames } from '@app/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/sortable-list.html?raw'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	moveNativeDrag,
	moveTouchDrag,
	readOffsetBoxes,
	readShownRows,
	releaseMouse,
	releaseNativeDrag,
	releaseTouchDrag,
	resetShowcase,
	resolveSpecimen,
	startNativeDrag,
	startTouchDrag,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const GRIPS = ['Dispatch priorities', 'Parcel board', 'Tile grid', 'Returns queue']
const TITLES = [...GRIPS, 'Lanes with rules', 'Stops on a route', 'Shelf that takes links']

describe('Sortable', () => {
	// The way into a section reads its title at the width of a desk, so each entry returns to the phone.
	describe.each(LOOKS)('the page Sortable list at 390 px in %s, %s', (_pack, theme, half) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(half)
			await applyTheme(theme)
			await enterShowcaseRegion('Sortable list')
			await page.viewport(390, 844)
			await waitForPaint()
		}, 120_000)

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(TITLES)(
			'keeps the figure %s inside the page, gives each grip a target of 44 px at the row end, and reads every word at 4.5 to 1',
			(title) => {
				const figure = resolveSpecimen(title)
				expect(document.documentElement.scrollWidth).toBe(390)
				expect(figure.getBoundingClientRect().right).toBeLessThanOrEqual(390)
				const body = requireValue(figure.querySelector('.card-body'))
				expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth)
				for (const grip of figure.querySelectorAll('[draggable="true"]')) {
					const box = grip.getBoundingClientRect()
					expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
					expect(readStyle(grip, 'touch-action')).toBe('none')
					const row = requireValue(grip.closest('li, tr'))
					expect(row.getBoundingClientRect().right - box.right).toBeLessThanOrEqual(20)
					expect(grip.getAttribute('aria-label')).toMatch(/^Move \S/u)
					expect(grip.getAttribute('aria-label')).toBe(grip.getAttribute('title'))
					expect([...row.querySelectorAll('a, button, input')].at(-1)).toBe(grip)
					expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth)
					for (const control of row.querySelectorAll('.btn-group'))
						expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(box.left)
				}
				const words = [...body.querySelectorAll('span, p, td, th, li, label, output, a')].filter(
					(node) =>
						node.checkVisibility() &&
						[...node.childNodes].some((child) => child.nodeType === 3 && child.nodeValue?.trim()),
				)
				expect(words.length).toBeGreaterThan(0)
				for (const word of words) expect(readPaintedContrast(word)).toBeGreaterThanOrEqual(4.5)
			},
		)

		it.each(GRIPS)(
			'moves the first row of the figure %s past the second by a touch on its grip',
			async (title) => {
				const host = requireValue(
					resolveSpecimen(title).querySelector<HTMLElement>('[data-vn-drag]'),
				)
				const [row, next] = [...host.children].map((item) => requireValue(item))
				const target = requireValue(next)
				const grip = requireValue(
					requireValue(row).querySelector<HTMLElement>('button[draggable="true"]'),
				)
				host.scrollIntoView({ block: 'center', behavior: 'instant' })
				await waitForPaint()
				const box = target.getBoundingClientRect()
				try {
					await startTouchDrag(grip)
					await moveTouchDrag(target, { x: box.width - 10, y: box.height - 6 })
					await sendTouch('touchEnd')
					await waitForCondition('the row lands second', () => host.children[0] === target)
					expect(host.children[1]).toBe(row)
				} finally {
					await releaseTouchDrag()
				}
			},
			60_000,
		)

		it('fills Dock 1 by touch, then refuses the next load by touch, mouse, key, and button, and writes ranks and totals after each move', async () => {
			const figure = resolveSpecimen('Lanes with rules')
			const [waiting, first, second] = [
				...figure.querySelectorAll<HTMLElement>('[data-vn-drag]'),
			].map((lane) => requireValue(lane))
			const lanes = [waiting, first, second].map((lane) => requireValue(lane))
			const sums = [...figure.querySelectorAll<HTMLElement>('[data-sortable-sum]')]
			const grips = new Map(
				[...figure.querySelectorAll<HTMLElement>('[draggable="true"]')].map((grip) => [
					grip.closest('li')?.getAttribute('aria-label') ?? '',
					grip,
				]),
			)
			const source = requireValue(waiting)
			const dock = requireValue(first)
			const cool = requireValue(second)
			const spoken = lanes.map((lane) => requireValue(lane.nextElementSibling))
			expect(sums.map((sum) => sum.innerText)).toStrictEqual([
				'Loads 3, 2,720 kg',
				'Loads 2 of 3, 2,120 kg',
				'Loads 1, 1,500 kg, none chilled',
			])
			expect(spoken.map((line) => line.textContent)).toStrictEqual(['', '', ''])
			const rest = spoken.map((line) => line.getBoundingClientRect().height)
			expect(rest).toStrictEqual([1, 1, 1])
			dock.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			try {
				const last = requireValue(grips.get('PCL-4104'))
				await startTouchDrag(last)
				await moveTouchDrag(dock, { x: 60, y: 20 })
				expect(dock.hasAttribute('data-vn-over')).toBe(true)
				expect(dock.classList.contains('drag-danger')).toBe(false)
				await sendTouch('touchEnd')
				await waitForCondition('the load stands on Dock 1', () => dock.contains(last))
				expect(sums.map((sum) => sum.innerText)).toStrictEqual([
					'Loads 2, 2,100 kg',
					'Loads 3 of 3, 2,740 kg',
					'Loads 1, 1,500 kg, none chilled',
				])
				expect(
					[...dock.querySelectorAll('[data-sortable-rank]')].map((rank) => rank.textContent),
				).toStrictEqual(['1', '2', '3'])
				const next = requireValue(grips.get('PCL-4103'))
				const row = requireValue(next.closest('li'))
				await startTouchDrag(next)
				await moveTouchDrag(dock, { x: 60, y: 24 })
				expect(dock.classList.contains('drag-danger')).toBe(true)
				expect(figure.querySelector('[data-vn-insert]')).toBeNull()
				const tint = readStyle(dock, 'background-color')
				expect(readStyle(requireValue(dock.firstElementChild), 'background-color')).toBe(tint)
				for (const word of dock.querySelectorAll('li span'))
					expect(readPaintedContrast(word)).toBeGreaterThanOrEqual(4.5)
				await sendTouch('touchEnd')
				await expect.poll(() => spoken[1]?.textContent).toBe('Dock 1 holds 3 loads at most.')
				expect([dock.classList.contains('drag-danger'), row.parentElement]).toStrictEqual([
					false,
					source,
				])
				await releaseTouchDrag()
				await startNativeDrag(next)
				await moveNativeDrag(dock, { x: 60, y: 28 })
				await waitForCondition('the full lane takes the danger class', () =>
					dock.classList.contains('drag-danger'),
				)
				await releaseMouse(readProtocolPoint(dock, { x: 60, y: 28 }))
				await waitForCondition(
					'the lane returns to rest',
					() => !dock.classList.contains('drag-danger'),
				)
				expect(row.parentElement).toBe(source)
				next.focus({ preventScroll: true })
				await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
				expect([row.parentElement, document.activeElement]).toStrictEqual([source, next])
				const forward = requireValue(row.querySelector<HTMLElement>('[command="--forward"]'))
				expect(forward).toHaveProperty('disabled', true)
				await expect.poll(() => spoken[1]?.textContent).toBe('Dock 1 holds 3 loads at most.')
				expect(spoken.map((line) => line.getBoundingClientRect().height > 1)).toStrictEqual([
					false,
					true,
					false,
				])
				// A full lane still reorders, and its ranks follow.
				last.focus({ preventScroll: true })
				await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
				expect(
					[...dock.children].map((item) => [
						item.querySelector('[data-sortable-rank]')?.textContent,
						item.getAttribute('aria-label'),
					]),
				).toStrictEqual([
					['1', 'PCL-4104'],
					['2', 'PCL-4098'],
					['3', 'PCL-4099'],
				])
				const chilled = requireValue(grips.get('PCL-4099'))
				chilled.focus({ preventScroll: true })
				await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
				await expect.poll(() => spoken[2]?.textContent).toBe('Dock 2 takes no chilled loads.')
				expect([dock.contains(chilled), document.activeElement]).toStrictEqual([true, chilled])
				last.focus({ preventScroll: true })
				await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
				expect([cool.contains(last), document.activeElement]).toStrictEqual([true, last])
				expect(sums.map((sum) => sum.innerText)).toStrictEqual([
					'Loads 2, 2,100 kg',
					'Loads 2 of 3, 2,120 kg',
					'Loads 2, 2,120 kg, none chilled',
				])
				expect(spoken.map((line) => line.getBoundingClientRect().height)).toStrictEqual(rest)
			} finally {
				await releaseTouchDrag()
			}
		}, 60_000)

		it('moves a stop by touch, mouse, and key, keeps the width of every cell, and writes the ranks and arrival times again', async () => {
			const figure = resolveSpecimen('Stops on a route')
			const table = requireValue(figure.querySelector('table'))
			const host = requireValue(table.tBodies[0])
			const output = requireValue(table.nextElementSibling)
			const row = requireValue(host.rows[0])
			const grip = requireValue(row.querySelector<HTMLElement>('[draggable="true"]'))
			const widths = [...table.rows].map((line) =>
				[...line.cells].map((cell) => cell.getBoundingClientRect().width.toFixed()),
			)
			expect(output.localName).toBe('output')
			expect(table.querySelector('output')).toBeNull()
			const height = output.getBoundingClientRect().height
			expect(height).toBe(1)
			host.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			try {
				await startTouchDrag(grip)
				await moveTouchDrag(requireValue(host.rows[2]), { x: 60, y: 45 })
				const target = requireValue(host.rows[3])
				expect(target.getAttribute('data-vn-insert')).toBe('top')
				const line = getComputedStyle(target, '::after')
				expect([line.borderTopWidth, line.width]).toStrictEqual([
					'2px',
					`${target.getBoundingClientRect().width}px`,
				])
				expect(
					[...table.rows].map((item) =>
						[...item.cells].map((cell) => cell.getBoundingClientRect().width.toFixed()),
					),
				).toStrictEqual(widths)
				await sendTouch('touchEnd')
				await waitForCondition('the stop lands third', () => host.rows[2] === row)
				expect(readShownRows(table)).toStrictEqual(['1', '2', '3', '4'])
				expect(
					[...host.rows].map((item) => [
						item.getAttribute('aria-label'),
						item.querySelector('[data-sortable-time]')?.textContent,
					]),
				).toStrictEqual([
					['North Yard', '08:40'],
					['Pier 4', '08:55'],
					['Elm Street', '09:20'],
					['Mill Road', '09:50'],
				])
				await expect.poll(() => output.textContent).toBe('Moved to position 3 of 4')
				await releaseTouchDrag()
				await startNativeDrag(grip)
				await moveNativeDrag(requireValue(host.rows[0]), { x: 60, y: 8 })
				await waitForCondition(
					'the line marks the first stop',
					() => host.rows[0]?.getAttribute('data-vn-insert') === 'top',
				)
				await releaseMouse(readProtocolPoint(requireValue(host.rows[0]), { x: 60, y: 8 }))
				await waitForCondition('the stop lands first', () => host.rows[0] === row)
				grip.focus({ preventScroll: true })
				await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
				expect([host.rows[1], document.activeElement]).toStrictEqual([row, grip])
				const down = requireValue(row.querySelector<HTMLElement>('[command="--next"]'))
				down.focus({ preventScroll: true })
				await pressKeys(' ')
				await pressKeys(' ')
				// The last stop has nowhere to go down, so its button closes and the grip takes the focus.
				expect([host.rows[3], document.activeElement]).toStrictEqual([row, grip])
				expect(
					[...host.rows].map((item) => item.querySelector('[data-sortable-time]')?.textContent),
				).toStrictEqual(['08:40', '08:55', '09:25', '09:50'])
				expect(readShownRows(table)).toStrictEqual(['1', '2', '3', '4'])
				expect(output.getBoundingClientRect().height).toBe(height)
			} finally {
				await releaseTouchDrag()
			}
		}, 60_000)

		it('adds a dropped link, refuses a drop without one, and adds a pasted address in the same row form while the focus holds', async () => {
			const figure = resolveSpecimen('Shelf that takes links')
			const zone = requireValue(figure.querySelector<HTMLElement>('.drop-zone'))
			const field = requireValue(figure.querySelector('input'))
			const add = requireValue(figure.querySelector('button'))
			const line = requireValue(figure.querySelector<HTMLElement>('[role="status"]'))
			const surface = requireValue(line.closest<HTMLElement>('[data-vn-tone]'))
			const spoken = createRecorder<readonly [string]>()
			const observer = new MutationObserver(() => spoken.handler(line.textContent))
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			const height = surface.getBoundingClientRect().height
			const address = 'https://track.northline.example/parcels/PCL-4102?lane=7'
			const drags = [
				['text/uri-list', address, 'bg-primary-subtle'],
				['text/plain', 'PCL-4102', 'bg-danger-subtle'],
				['text/uri-list', address, 'bg-primary-subtle'],
				['text/uri-list', 'mailto:dock@northline.example', 'bg-primary-subtle'],
			] as const
			field.focus({ preventScroll: true })
			zone.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			try {
				for (const [index, [mimeType, data, tint]] of drags.entries()) {
					for (const type of ['dragEnter', 'dragOver'])
						await sendProtocol('Input.dispatchDragEvent', {
							type,
							...readProtocolPoint(zone, { x: 20, y: 20 }),
							data: { items: [{ mimeType, data }], dragOperationsMask: 1 },
						})
					await waitForCondition(`drag ${index} paints the shelf`, () =>
						zone.classList.contains(tint),
					)
					await sendProtocol('Input.dispatchDragEvent', {
						type: 'drop',
						...readProtocolPoint(zone, { x: 20, y: 20 }),
						data: { items: [{ mimeType, data }], dragOperationsMask: 1 },
					})
					await waitForCondition(`drop ${index} is answered`, () => spoken.count === index + 1)
					expect(zone.className).toBe('drop-zone rounded-3 p-3')
					expect(document.activeElement).toBe(field)
					expect(readPaintedContrast(line)).toBeGreaterThanOrEqual(4.5)
				}
				expect(spoken.calls.map(([words]) => words)).toStrictEqual([
					'Added track.northline.example.',
					'Refused. There is no link to add.',
					'Refused. The shelf holds that link.',
					'Refused. That is not a web address.',
				])
				expect(surface.dataset.vnTone).toBe('danger')
				spoken.clear()
				const feedback = requireValue(
					figure.querySelector<HTMLElement>('[data-vn-feedback="address"]'),
				)
				await userEvent.fill(field, 'northline.example')
				await pressKeys('{Enter}')
				expect([
					field.classList.contains('is-invalid'),
					field.value,
					feedback.textContent,
				]).toStrictEqual([true, 'northline.example', 'Enter a web address.'])
				expect(field.getAttribute('aria-invalid')).toBe('true')
				await userEvent.fill(field, ' https://rates.northline.example/gdynia-hull ')
				await userEvent.click(add)
				expect([
					field.classList.contains('is-invalid'),
					field.value,
					feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden,
				]).toStrictEqual([false, '', true])
				expect(field.hasAttribute('aria-invalid')).toBe(false)
				expect(document.activeElement).toBe(field)
				expect(line.textContent).toBe('Added rates.northline.example.')
				const links = [...figure.querySelectorAll('a')]
				expect(
					links.map((link) => [
						link.href,
						link.rel,
						[...link.children].map((part) => part.textContent),
					]),
				).toStrictEqual([
					[address, 'noopener noreferrer', ['track.northline.example', '/parcels/PCL-4102?lane=7']],
					[
						'https://rates.northline.example/gdynia-hull',
						'noopener noreferrer',
						['rates.northline.example', '/gdynia-hull'],
					],
				])
				const [one, two] = links.map((link) => requireValue(link.closest('li')))
				expect(requireValue(one).className).toBe(requireValue(two).className)
				expect(requireValue(one).parentElement?.children).toHaveLength(2)
				for (const link of links)
					for (const part of link.children)
						expect(readPaintedContrast(part)).toBeGreaterThanOrEqual(4.5)
				expect(document.documentElement.scrollWidth).toBe(390)
				expect(surface.getBoundingClientRect().height).toBe(height)
			} finally {
				observer.disconnect()
				await sendProtocol('Input.dispatchDragEvent', {
					type: 'dragCancel',
					x: 0,
					y: 0,
					data: { items: [], dragOperationsMask: 1 },
				})
				await releaseNativeDrag()
			}
		}, 60_000)
	})

	it('styles the sortable-list markup from the registry alone, with no style attribute', () => {
		const fixture = render(markup)
		try {
			expect(fixture.querySelectorAll('[style], style')).toHaveLength(0)
			expect(fixture.querySelectorAll('[data-sortable]')).toHaveLength(1)
			const names = new Set(collectNames(CLASS_NAMES))
			expect(
				[...readClasses(fixture)].filter((name) => !names.has(name) && !/^bi(?:-|$)/u.test(name)),
			).toStrictEqual([])
		} finally {
			fixture.remove()
		}
	})

	it('moves nothing on load, leaves the rows as they stand on destroy, and answers no control after it', async () => {
		const fixture = render(markup)
		const root = requireValue(fixture.querySelector<HTMLElement>('[data-sortable]'))
		const lane = requireValue(root.querySelector<HTMLElement>('[data-sortable-limit]'))
		const zone = requireValue(root.querySelector<HTMLElement>('.drop-zone'))
		const form = requireValue(root.querySelector('form'))
		const field = requireValue(form.querySelector('input'))
		const line = requireValue(root.querySelector('[role="status"]'))
		const words = [root.textContent, line.textContent]
		const boxes = readOffsetBoxes(root.querySelectorAll('.list-group-item'), root)
		const sortable = new Sortable(root)
		try {
			expect([sortable.element, sortable.destroyed]).toStrictEqual([root, false])
			await waitForPaint()
			expect(line.textContent).toBe(words[1])
			expect(form.getAttribute('aria-busy')).toBe('false')
			expect(boxes.length).toBeGreaterThan(0)
			expect(lane.nextElementSibling?.localName).toBe('output')
			sortable.destroy()
			sortable.destroy()
			expect(sortable.destroyed).toBe(true)
			expect(root.querySelectorAll('output')).toHaveLength(0)
			expect(form.hasAttribute('aria-busy')).toBe(false)
			expect(root.textContent).toBe(words[0])
			field.value = 'https://track.northline.example/parcels'
			form.addEventListener('submit', (event) => event.preventDefault(), { once: true })
			form.requestSubmit()
			expect(root.querySelectorAll('.drop-zone a')).toHaveLength(0)
			zone.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true }))
			expect(zone.className).toBe('drop-zone rounded-3 p-3')
			const drag = createVeneerDrag(lane)
			drag.destroy()
			expect([root.textContent, line.textContent]).toStrictEqual(words)
		} finally {
			sortable.destroy()
			fixture.remove()
		}
	})
})
