import { requireValue, waitForCondition } from '@orkestrel/test'
import { parkPointer, pressKeys, readClasses, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { createBootstrapModal, createBootstrapOffcanvas } from '@src/browser'
import { Modals, collectNames } from '@app/browser'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import modal from '../../../../app/browser/sections/modal.html?raw'
import offcanvas from '../../../../app/browser/sections/offcanvas.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readLineBoxes,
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
const SPECIMENS = [
	['Modal', 'Dialogs that ask', ['Delete', 'Rate', 'Book', 'Plan']],
	['Modal', 'Password shown one time', ['Issue']],
	['Offcanvas', 'Action sheet', ['Actions']],
] as const

describe('Modals', () => {
	describe.each(LOOKS)('specimens in the %s pack and %s mode at 390 px', (_pack, mode, packed) => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Modal')
			await applyPack(packed)
			await applyTheme(mode)
		}, 120_000)

		beforeEach(async () => {
			await parkPointer()
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps the %s specimen %s inside the page at 390 px and 1280 px, closed and with each layer open, and its text over 4.5:1',
			async (region, title, openers) => {
				const root = document.documentElement
				await enterShowcaseRegion(region)
				const figure = resolveSpecimen(title)
				const frame = requireValue(figure.firstElementChild)
				const buttons = [...frame.querySelectorAll<HTMLElement>('[data-bs-target]')]
				expect(buttons.map((button) => button.innerText.trim())).toStrictEqual([...openers])
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(root.scrollWidth).toBe(root.clientWidth)
					const edge = frame.getBoundingClientRect().right
					expect(
						readLineBoxes(requireValue(figure.querySelector('figcaption'))).filter(
							(box) => box.right > edge,
						),
					).toStrictEqual([])
					const blocks = [...frame.children]
						.filter((block) => block.checkVisibility({ visibilityProperty: true }))
						.map((block) => block.getBoundingClientRect())
						.map((box, index, all) => {
							const next = all[index + 1]
							return next ? Math.max(next.top - box.bottom, next.left - box.right) : Infinity
						})
					expect(blocks.filter((space) => space < 4)).toStrictEqual([])
					for (const button of buttons) {
						const layer = requireValue(
							document.querySelector<HTMLElement>(requireValue(button.dataset.bsTarget)),
						)
						button.focus()
						await pressKeys('{Enter}')
						await waitForCondition(
							`the layer of ${button.innerText} rests open`,
							() =>
								layer.matches('.show:not(.showing)') &&
								layer.getAnimations({ subtree: true }).length === 0 &&
								layer.contains(document.activeElement),
							COMPONENT_WAIT,
						)
						const surface = layer.querySelector('.modal-content') ?? layer
						const box = surface.getBoundingClientRect()
						expect([box.left >= 0, box.right <= innerWidth, box.top >= 0]).toStrictEqual([
							true,
							true,
							true,
						])
						expect(layer.scrollWidth).toBe(layer.clientWidth)
						// A dialog and the column of a sheet keep a reading width on a wide page.
						expect(
							[...surface.querySelectorAll('.btn, .list-group')].filter(
								(part) => part.getBoundingClientRect().width > 640,
							),
						).toStrictEqual([])
						expect(
							[...surface.querySelectorAll('.btn-primary')].filter((part) =>
								part.checkVisibility({ visibilityProperty: true }),
							).length,
						).toBeLessThan(2)
						const texts = [...surface.querySelectorAll<HTMLElement>('*')].filter(
							(element) =>
								element.checkVisibility({ visibilityProperty: true }) &&
								element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
								element.closest('.visually-hidden, [aria-disabled="true"], [data-vn-tone]') ===
									null &&
								[...element.childNodes].some(
									(node) => node instanceof Text && node.data.trim() !== '',
								),
						)
						expect(texts.length).toBeGreaterThan(1)
						expect(
							texts
								.filter((element) => readPaintedContrast(element) < 4.5)
								.map((element) => element.outerHTML),
						).toStrictEqual([])
						for (const line of surface.querySelectorAll<HTMLElement>('[data-vn-tone]'))
							expect(line.dataset.vnTone).toBe('secondary')
						requireValue(layer.querySelector<HTMLElement>('[data-bs-dismiss]')).click()
						await waitForPaint()
						// A guarded dialog arms its dismiss button on the first close and leaves on the second.
						requireValue(
							layer.querySelector<HTMLElement>('[data-vn-armed]') ??
								layer.querySelector<HTMLElement>('[data-bs-dismiss]'),
						).click()
						await waitForCondition(
							`the focus is on ${button.innerText} again`,
							() =>
								!layer.checkVisibility({ visibilityProperty: true }) &&
								document.activeElement === button,
							COMPONENT_WAIT,
						)
					}
				}
				const texts = [...figure.querySelectorAll('*')].filter(
					(element) =>
						element.checkVisibility({ visibilityProperty: true }) &&
						element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
						element.closest('.visually-hidden') === null &&
						[...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ''),
				)
				expect(
					texts
						.filter((element) => readPaintedContrast(element) < 4.5)
						.map((element) => element.outerHTML),
				).toStrictEqual([])
			},
			60_000,
		)

		it('deletes a lane only after its name is typed, and says so where the dialog opened', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Dialogs that ask')
			const opener = requireValue(
				figure.querySelector<HTMLElement>('[data-bs-target="#modal-ask-delete"]'),
			)
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const dialog = requireValue(figure.querySelector<HTMLElement>('#modal-ask-delete'))
			const send = requireValue(dialog.querySelector<HTMLElement>('[type="submit"]'))
			const content = requireValue(dialog.querySelector('.modal-content'))
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog rests open',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			const height = line.getBoundingClientRect().height
			const box = content.getBoundingClientRect()
			const field = requireValue(dialog.querySelector('input'))
			await userEvent.click(field)
			await pressKeys('OSL-BE{Enter}')
			expect([send.getAttribute('aria-disabled'), dialog.checkVisibility()]).toStrictEqual([
				'true',
				true,
			])
			send.click()
			expect([
				createBootstrapModal(dialog).isShown(),
				document.activeElement === field,
			]).toStrictEqual([true, true])
			await pressKeys('R')
			expect(send.getAttribute('aria-disabled')).toBe('false')
			expect(content.getBoundingClientRect()).toStrictEqual(box)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the line says the lane is gone',
				() => line.innerText.trim() === 'Lane OSL-BER deleted.',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(opener)
			expect([line.dataset.vnTone, line.getBoundingClientRect().height]).toStrictEqual([
				'success',
				height,
			])
			// The next opening asks again.
			expect([field.value, send.getAttribute('aria-disabled')]).toStrictEqual(['', 'true'])
		}, 60_000)

		it('takes a rating from five radios with a note, and sends none before a score is picked', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Dialogs that ask')
			const opener = requireValue(
				figure.querySelector<HTMLElement>('[data-bs-target="#modal-ask-rate"]'),
			)
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const dialog = requireValue(figure.querySelector<HTMLElement>('#modal-ask-rate'))
			const send = requireValue(dialog.querySelector<HTMLElement>('[type="submit"]'))
			const content = requireValue(dialog.querySelector('.modal-content'))
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog rests open',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			const box = content.getBoundingClientRect()
			const scores = [...dialog.querySelectorAll<HTMLInputElement>('[type="radio"]')]
			expect(scores.map((score) => score.value)).toStrictEqual(['1', '2', '3', '4', '5'])
			send.click()
			expect(createBootstrapModal(dialog).isShown()).toBe(true)
			const [first, second] = scores
			requireValue(first).focus()
			await pressKeys(' {ArrowRight}{ArrowRight}{ArrowRight}')
			expect([scores[3]?.checked, send.getAttribute('aria-disabled')]).toStrictEqual([
				true,
				'false',
			])
			await waitForCondition(
				'the picked score stands apart',
				() =>
					readStyle(requireValue(scores[3]?.nextElementSibling), 'background-color') !==
					readStyle(requireValue(second?.nextElementSibling), 'background-color'),
				COMPONENT_WAIT,
			)
			await userEvent.type(requireValue(dialog.querySelector('textarea')), 'Early at the dock.')
			expect(content.getBoundingClientRect()).toStrictEqual(box)
			send.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the line says the score',
				() => line.innerText.trim() === 'Nordvik Haulage rated 4 of 5, with a note.',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(opener)
			expect(scores.some((score) => score.checked)).toBe(false)
		}, 60_000)

		it('guards an unsent rating from Escape and closes on a second Cancel press or when clean', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Dialogs that ask')
			const opener = requireValue(
				figure.querySelector<HTMLElement>('[data-bs-target="#modal-ask-rate"]'),
			)
			const dialog = requireValue(figure.querySelector<HTMLElement>('#modal-ask-rate'))
			const cancel = requireValue(dialog.querySelector<HTMLButtonElement>('#modal-ask-rate-cancel'))
			const note = requireValue(dialog.querySelector<HTMLElement>('[role="status"]'))
			const calm = note.textContent
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the clean rating dialog opens',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the clean rating dialog closes at once',
				() =>
					!dialog.checkVisibility({ visibilityProperty: true }) &&
					document.activeElement === opener,
				COMPONENT_WAIT,
			)

			await pressKeys('{Enter}')
			await waitForCondition(
				'the rating dialog reopens for dirty close',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			await userEvent.type(requireValue(dialog.querySelector('textarea')), 'Late arrival.')
			await pressKeys('{Escape}')
			expect([
				createBootstrapModal(dialog).isShown(),
				document.activeElement === cancel,
				cancel.classList.contains('btn-danger'),
				note.textContent,
				note.parentElement?.dataset.vnTone,
			]).toStrictEqual([true, true, true, 'Press Cancel again to discard this rating.', 'warning'])
			await pressKeys('{Escape}')
			expect([
				createBootstrapModal(dialog).isShown(),
				cancel.hasAttribute('data-vn-armed'),
				note.textContent,
				note.parentElement?.dataset.vnTone,
			]).toStrictEqual([true, false, calm, 'secondary'])
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(cancel)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dirty rating dialog closes on the armed Cancel press',
				() =>
					!dialog.checkVisibility({ visibilityProperty: true }) &&
					document.activeElement === opener,
				COMPONENT_WAIT,
			)
			expect([
				cancel.classList.contains('btn-body'),
				note.textContent,
				note.parentElement?.dataset.vnTone,
				requireValue(dialog.querySelector('textarea')).value,
			]).toStrictEqual([true, calm, 'secondary', ''])
		}, 60_000)

		it('shows the parts of a price that make its total, and books at that total', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Dialogs that ask')
			const opener = requireValue(
				figure.querySelector<HTMLElement>('[data-bs-target="#modal-ask-book"]'),
			)
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const dialog = requireValue(figure.querySelector<HTMLElement>('#modal-ask-book'))
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog rests open',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			const sums = [...dialog.querySelectorAll<HTMLElement>('tr')].map((row) =>
				Number(requireValue(row.lastElementChild).textContent.replaceAll(/[^\d.]/gu, '')),
			)
			const total = requireValue(sums.at(-1))
			expect(sums.length).toBeGreaterThan(3)
			expect(sums.slice(0, -1).reduce((sum, part) => sum + part, 0)).toBeCloseTo(total, 2)
			const ends = [...dialog.querySelectorAll('td')].map(
				(cell) => requireValue(readLineBoxes(cell)[0]).right,
			)
			expect(new Set(ends.map((end) => Math.round(end))).size).toBe(1)
			requireValue(dialog.querySelector<HTMLElement>('[type="submit"]')).focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the line says the price',
				() => line.innerText.trim() === 'Booked for EUR 1,260.50.',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(opener)
		}, 60_000)

		it('walks three steps in one frame with Back and Next, and says each step', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Dialogs that ask')
			const opener = requireValue(
				figure.querySelector<HTMLElement>('[data-bs-target="#modal-ask-plan"]'),
			)
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const dialog = requireValue(figure.querySelector<HTMLElement>('#modal-ask-plan'))
			const content = requireValue(dialog.querySelector<HTMLElement>('.modal-content'))
			const status = requireValue(dialog.querySelector<HTMLElement>('[data-vn-wizard-status]'))
			const steps = [
				...dialog.querySelectorAll<HTMLFieldSetElement>('fieldset[data-vn-wizard-step]'),
			]
			const legends = steps.map((step) => requireValue(step.querySelector<HTMLElement>('legend')))
			const footers = steps.map((step) =>
				requireValue(step.querySelector<HTMLElement>('.modal-footer')),
			)
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog rests open',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			const contentBox = content.getBoundingClientRect()
			const footerBox = requireValue(footers[0]).getBoundingClientRect()
			const said = [status.innerText]
			expect(steps.map(({ hidden }) => hidden)).toStrictEqual([false, true, true])
			await userEvent.selectOptions(requireValue(dialog.querySelector('select')), 'Bergen')
			await userEvent.click(
				requireValue(requireValue(steps[0]).querySelector<HTMLElement>('[command="--next"]')),
			)
			said.push(status.innerText)
			expect(document.activeElement).toBe(legends[1])
			expect([
				content.getBoundingClientRect(),
				requireValue(footers[1]).getBoundingClientRect(),
			]).toStrictEqual([contentBox, footerBox])
			await userEvent.click(
				requireValue(requireValue(steps[1]).querySelector<HTMLElement>('[command="--next"]')),
			)
			said.push(status.innerText)
			expect(document.activeElement).toBe(legends[2])
			expect([
				content.getBoundingClientRect(),
				requireValue(footers[2]).getBoundingClientRect(),
			]).toStrictEqual([contentBox, footerBox])
			await userEvent.click(
				requireValue(requireValue(steps[2]).querySelector<HTMLElement>('[command="--previous"]')),
			)
			said.push(status.innerText)
			expect(document.activeElement).toBe(legends[1])
			expect([
				content.getBoundingClientRect(),
				requireValue(footers[1]).getBoundingClientRect(),
			]).toStrictEqual([contentBox, footerBox])
			const carrier = requireValue(dialog.querySelector<HTMLElement>('[value="Baltic Road"]'))
			carrier.focus()
			await pressKeys(' ')
			await userEvent.click(
				requireValue(requireValue(steps[1]).querySelector<HTMLElement>('[command="--next"]')),
			)
			said.push(status.innerText)
			expect(document.activeElement).toBe(legends[2])
			expect(said).toStrictEqual([
				'Step 1 of 3: Route',
				'Step 2 of 3: Carrier',
				'Step 3 of 3: Check',
				'Step 2 of 3: Carrier',
				'Step 3 of 3: Check',
			])
			expect(
				[...dialog.querySelectorAll<HTMLElement>('[data-modals-value]')].map(
					(value) => value.innerText,
				),
			).toStrictEqual(['Bergen', 'Berlin', 'Baltic Road'])
			await userEvent.click(
				requireValue(requireValue(steps[2]).querySelector<HTMLElement>('[type="submit"]')),
			)
			await waitForCondition(
				'the dialog closes and the line says the lane',
				() =>
					!dialog.checkVisibility({ visibilityProperty: true }) &&
					line.innerText.trim() === 'Bergen to Berlin goes with Baltic Road.',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(opener)
			opener.focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog opens on Route again',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			expect([status.innerText, steps.map(({ hidden }) => hidden)]).toStrictEqual([
				'Step 1 of 3: Route',
				[false, true, true],
			])
			expect(requireValue(dialog.querySelector<HTMLSelectElement>('select')).value).toBe('Oslo')
			await pressKeys('{Escape}')
			await waitForCondition(
				'the reopened dialog closes back to its opener',
				() =>
					!dialog.checkVisibility({ visibilityProperty: true }) &&
					document.activeElement === opener,
				COMPONENT_WAIT,
			)
		}, 60_000)

		it('shows a password one time, asks one time before it goes, and never says it on the page', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Password shown one time')
			const opener = requireValue(figure.querySelector<HTMLElement>('[data-bs-target]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const dialog = requireValue(figure.querySelector<HTMLElement>('.modal'))
			const secret = requireValue(dialog.querySelector('code'))
			const note = requireValue(dialog.querySelector<HTMLElement>('[role="status"]'))
			const close = requireValue(dialog.querySelector<HTMLButtonElement>('#modal-secret-close'))
			const content = requireValue(dialog.querySelector('.modal-content'))
			const seen: string[] = []
			for (const [ending, said] of [
				['Done', 'Password issued to Mara Lind.'],
				['Close', 'The password closed before Done.'],
			] as const) {
				expect(secret.textContent).toBe('')
				opener.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the dialog rests open',
					() => createBootstrapModal(dialog).phase === 'shown',
					COMPONENT_WAIT,
				)
				const password = secret.textContent
				expect(password).toMatch(/^[\da-zA-Z]{4}(?:-[\da-zA-Z]{4}){2}$/u)
				seen.push(password)
				const box = content.getBoundingClientRect()
				const calm = note.innerText
				await pressKeys('{Escape}')
				expect([
					createBootstrapModal(dialog).isShown(),
					document.activeElement === close,
					close.classList.contains('btn-danger'),
					close.hasAttribute('data-vn-armed'),
				]).toStrictEqual([true, true, true, true])
				expect(note.innerText).not.toBe(calm)
				expect(note.parentElement?.dataset.vnTone).toBe('warning')
				expect(content.getBoundingClientRect()).toStrictEqual(box)
				expect(secret.textContent).toBe(password)
				const done = requireValue(dialog.querySelector<HTMLElement>('[data-modals-done]'))
				await (ending === 'Done' ? userEvent.click(done) : pressKeys('{Enter}'))
				await waitForCondition(
					`the line says ${said}`,
					() => line.innerText.trim() === said,
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(opener)
				expect(document.body.textContent).not.toContain(password)
				expect([
					close.classList.contains('btn-body'),
					note.textContent,
					note.parentElement?.dataset.vnTone,
				]).toStrictEqual([true, calm, 'secondary'])
			}
			expect(new Set(seen).size).toBe(2)
		}, 60_000)

		it('copies the password from its button', async () => {
			await enterShowcaseRegion('Modal')
			const figure = resolveSpecimen('Password shown one time')
			const dialog = requireValue(figure.querySelector<HTMLElement>('.modal'))
			requireValue(figure.querySelector<HTMLElement>('[data-bs-target]')).focus()
			await pressKeys('{Enter}')
			await waitForCondition(
				'the dialog rests open',
				() => createBootstrapModal(dialog).phase === 'shown',
				COMPONENT_WAIT,
			)
			const copy = requireValue(dialog.querySelector<HTMLElement>('[command="--copy"]'))
			const width = copy.getBoundingClientRect().width
			await userEvent.click(copy)
			await waitForCondition(
				'the button says Copied',
				() => copy.innerText.trim() === 'Copied',
				COMPONENT_WAIT,
			)
			expect(copy.getBoundingClientRect().width).toBeGreaterThanOrEqual(width)
			const password = requireValue(dialog.querySelector('code')).textContent
			const paste = render('<textarea aria-label="Paste"></textarea>')
			try {
				// The clipboard is read by a paste, which needs no permission.
				await userEvent.click(requireValue(dialog.querySelector('[data-modals-done]')))
				await waitForCondition('the dialog closes', () => !dialog.checkVisibility(), COMPONENT_WAIT)
				requireValue(paste.querySelector('textarea')).focus()
				await pressKeys('{Control>}v{/Control}')
				await waitForCondition(
					'the paste holds the password',
					() => paste.querySelector('textarea')?.value === password,
					COMPONENT_WAIT,
				)
			} finally {
				paste.remove()
			}
		}, 60_000)

		it('raises a sheet no higher than its actions, runs one, arms the delete, and leaves on Cancel', async () => {
			await enterShowcaseRegion('Offcanvas')
			const figure = resolveSpecimen('Action sheet')
			const opener = requireValue(figure.querySelector<HTMLElement>('[data-bs-target]'))
			const line = requireValue(figure.querySelector<HTMLElement>('[data-modals-line]'))
			const sheet = requireValue(figure.querySelector<HTMLElement>('.offcanvas'))
			const actions = [...sheet.querySelectorAll<HTMLElement>('.list-group-item')]
			const cancel = requireValue(sheet.querySelector<HTMLElement>('.offcanvas-body .btn'))
			const remove = requireValue(actions.at(-1))
			const rest = line.innerText.trim()
			expect(actions.map((action) => action.textContent.trim())).toStrictEqual([
				'Share',
				'Duplicate',
				'Print',
				'Delete',
			])
			for (const [press, said] of [
				['cancel', rest],
				['share', 'Shipment NWF-55120 shared.'],
				['delete', 'Shipment NWF-55120 deleted.'],
			] as const) {
				opener.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					'the sheet rests open',
					() => sheet.matches('.show:not(.showing)') && sheet.getAnimations().length === 0,
					COMPONENT_WAIT,
				)
				const box = sheet.getBoundingClientRect()
				expect([box.left, box.width, Math.round(box.bottom)]).toStrictEqual([0, 390, 844])
				expect(box.height).toBeLessThan(844 * 0.75)
				expect(requireValue(sheet.querySelector('.offcanvas-body')).scrollHeight).toBe(
					requireValue(sheet.querySelector('.offcanvas-body')).clientHeight,
				)
				expect(box.bottom - cancel.getBoundingClientRect().bottom).toBeLessThan(40)
				expect(actions.every((action) => action.getBoundingClientRect().height >= 40)).toBe(true)
				expect(Number.parseFloat(readStyle(sheet, 'border-top-left-radius'))).toBeGreaterThan(8)
				expect(readStyle(remove, 'color')).not.toBe(readStyle(requireValue(actions[0]), 'color'))
				const target = { cancel, share: requireValue(actions[0]), delete: remove }[press]
				const armed = press === 'delete' ? 1 : 0
				for (let count = 0; count < armed; count += 1) {
					target.focus()
					await pressKeys('{Enter}')
					expect([
						createBootstrapOffcanvas(sheet).isShown(),
						target.textContent.trim(),
					]).toStrictEqual([true, 'Confirm'])
					expect(sheet.querySelector<HTMLElement>('[role="status"]')?.innerText).toContain(
						'3 labels',
					)
					expect(sheet.getBoundingClientRect()).toStrictEqual(box)
					expect(document.activeElement).toBe(target)
				}
				target.focus()
				await pressKeys('{Enter}')
				await waitForCondition(
					`the focus is on the opener after ${press}`,
					() =>
						!sheet.checkVisibility({ visibilityProperty: true }) &&
						document.activeElement === opener,
					COMPONENT_WAIT,
				)
				expect(line.innerText.trim()).toBe(said)
			}
		}, 60_000)
	})

	it.each([
		['Modal', modal],
		['Offcanvas', offcanvas],
	])(
		'carries no style attribute and only registry and glyph classes in every added specimen of %s',
		(region, markup) => {
			const titles = SPECIMENS.filter(([home]) => home === region).map(([, title]) => title)
			const host = document.createElement('div')
			host.innerHTML = markup
			const figures = [...host.querySelectorAll('figure')].filter((figure) =>
				titles.some(
					(title) => title === figure.querySelector('figcaption .fw-semibold')?.textContent.trim(),
				),
			)
			expect(figures).toHaveLength(titles.length)
			const registry = new Set<string>(collectNames(CLASS_NAMES))
			for (const figure of figures) {
				expect(figure.querySelectorAll('[style]')).toHaveLength(0)
				// A `bi-NAME` class names a Bootstrap Icons glyph and carries no rule.
				for (const glyph of figure.querySelectorAll('svg.bi'))
					glyph.classList.remove(...[...glyph.classList].filter((name) => name.startsWith('bi-')))
				expect([...readClasses(figure)].filter((name) => !registry.has(name))).toStrictEqual([])
			}
		},
	)

	it.each([
		['Modal', modal],
		['Offcanvas', offcanvas],
	])('starts nothing on load and answers no control of %s after destroy', (_region, markup) => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-modals]'))
		const before = host.innerHTML
		const modals = new Modals(host)
		try {
			expect(modals.element).toBe(host)
			expect(host.innerHTML).toBe(before)
			modals.destroy()
			modals.destroy()
			expect(modals.destroyed).toBe(true)
			for (const target of host.querySelectorAll<HTMLElement>(
				'[command], [data-modals-said], [data-modals-done]',
			))
				target.click()
			// A sent form would leave the page, so the event alone stands for the press.
			for (const form of host.querySelectorAll('form')) form.dispatchEvent(new Event('submit'))
			for (const layer of host.querySelectorAll('.modal, .offcanvas'))
				for (const name of ['show', 'hidden'])
					for (const family of ['modal', 'offcanvas'])
						layer.dispatchEvent(new Event(`${name}.bs.${family}`))
			expect(host.innerHTML).toBe(before)
		} finally {
			modals.destroy()
			fixture.remove()
		}
	})
})
