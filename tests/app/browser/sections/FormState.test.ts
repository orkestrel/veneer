import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { clickAccessible, pressKeys, readClasses, render, typeInput } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { FormState, collectNames } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { page } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import markup from '../../../../app/browser/sections/form-state.html?raw'
import {
	readPaintedContrast,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
// Names the elements whose boxes hold through every state of the save.
const HELD =
	'.card, .card-body, .card-footer, .form-control, button, [data-vn-tone], [role="status"], figcaption'

describe('FormState', () => {
	describe('save state in words at 390 px', () => {
		const boxes = new Set<string>()
		const words: string[] = []
		const observers = new Set<MutationObserver>()

		// Records every held box of the figure and every sentence its live line speaks, at rest and at
		// each change of the figure, so a case reads the states that pass between its own steps.
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Form state')
			await applyPack(false)
			await applyTheme('light')
			await page.viewport(390, 844)
			await waitForPaint()
			boxes.clear()
			words.length = 0
			const figure = resolveSpecimen('Save state in words')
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

		it('names every save state in words, glyph, and tint beside the heading and moves nothing', async () => {
			const figure = resolveSpecimen('Save state in words')
			const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
			const input = requireValue(figure.querySelector('input'))
			expect(line.innerText.trim()).toBe('Saved at 09:40')
			await clickAccessible('button', 'Depot')
			expect(input.value).toBe('Depot 2, Lisbon')
			const save = page.elementLocator(figure).getByRole('button', { name: 'Save', exact: true })
			await save.click()
			await waitForCondition('the address is saved', () => words.length === 3, COMPONENT_WAIT)
			typeInput(input, '')
			await save.click()
			await waitForCondition('the address is refused', () => words.length === 6, COMPONENT_WAIT)
			expect(words).toStrictEqual([
				'Unsaved changes',
				'Saving',
				expect.stringMatching(/^Saved at \d\d:\d\d$/u),
				'Unsaved changes',
				'Saving',
				'Not saved. Enter an address.',
			])
			await waitForPaint()
			expect(line.dataset.vnTone).toBe('danger')
			expect(line.firstElementChild?.classList.contains('status-dot')).toBe(true)
			expect(readPaintedContrast(line)).toBeGreaterThan(4.5)
			expect([...boxes]).toHaveLength(1)
		})
	})

	describe.each([
		['default', 'light', false],
		['default', 'dark', false],
		['One Half', 'light', true],
		['One Half', 'dark', true],
	] as const)('change by two people in the %s pack and %s mode', (_pack, mode, packed) => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Form state')
			await applyPack(packed)
			await applyTheme(mode)
			await page.viewport(390, 844)
			await waitForPaint()
		}, 60_000)

		afterEach(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it('keeps or accepts a value a colleague set under the field, undoes the choice, holds the locked field, and moves nothing at 390 px', async () => {
			const root = document.documentElement
			const figure = resolveSpecimen('Change by two people')
			const held = [
				...figure.querySelectorAll('.card-body, .form-control, .btn, .level, [role="status"]'),
			]
			const [pallets, rate] = figure.querySelectorAll('input')
			const [keep, accept, undo] = figure.querySelectorAll('button')
			const line = requireValue(figure.querySelector('[role="status"]'))
			if (!pallets || !rate || !keep || !accept || !undo) throw new Error('Missing clash control')
			const boxes = new Set<string>()
			const observer = new MutationObserver(() => {
				const origin = figure.getBoundingClientRect()
				if (innerWidth === 390)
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
			})
			onTestFinished(() => observer.disconnect())
			observer.observe(figure, { attributes: true, childList: true, subtree: true })
			figure.setAttribute('data-observed', '')
			await waitForPaint()
			expect(root.scrollWidth).toBe(root.clientWidth)
			const clash = requireValue(
				document.getElementById(pallets.getAttribute('aria-describedby') ?? ''),
			)
			expect(clash.innerText.replaceAll(/\s+/gu, ' ').trim()).toBe(
				'Mara Lindqvist set 22 at 09:52.',
			)
			expect(clash.getBoundingClientRect().top).toBeGreaterThan(
				pallets.getBoundingClientRect().bottom,
			)
			expect(readPaintedContrast(clash)).toBeGreaterThan(4.5)
			expect([keep, accept].map((button) => button.getAttribute('aria-label'))).toStrictEqual([
				'Keep 24',
				'Accept 22',
			])
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(false)

			accept.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			expect(pallets.value).toBe('22')
			expect(document.activeElement).toBe(pallets)
			expect(line.textContent).toBe('Accepted 22 pallets.')
			expect(keep.checkVisibility({ visibilityProperty: true })).toBe(false)
			expect(undo.checkVisibility({ visibilityProperty: true })).toBe(true)

			undo.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			expect(pallets.value).toBe('24')
			expect(document.activeElement).toBe(keep)
			expect(line.textContent).toBe('The pallet count waits for your choice.')

			typeInput(pallets, '26')
			expect(keep.getAttribute('aria-label')).toBe('Keep 26')
			keep.focus({ preventScroll: true })
			await pressKeys('{Enter}')
			expect([pallets.value, line.textContent]).toStrictEqual(['26', 'Kept 26 pallets.'])
			expect(document.activeElement).toBe(pallets)
			await waitForPaint()
			expect([...boxes]).toHaveLength(1)

			expect(rate.readOnly).toBe(true)
			expect(rate.labels?.[0]?.querySelector('use')?.getAttribute('href')).toBe(
				'#form-state-glyph-lock-fill',
			)
			expect(
				document.getElementById(rate.getAttribute('aria-describedby') ?? '')?.innerText.trim(),
			).toBe('Locked: invoice INV-3081 holds this rate.')
			await page.viewport(1280, 844)
			await waitForPaint()
			expect(root.scrollWidth).toBe(root.clientWidth)
		}, 60_000)
	})

	it('returns focus to the last edited field when Save or Reset turns off on a clean guarded form', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-form-state]'))
		const form = requireValue(host.querySelector<HTMLFormElement>('form[data-vn-form]'))
		const reference = requireValue(form.querySelector<HTMLInputElement>('input[name="reference"]'))
		const save = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const reset = requireValue(form.querySelector<HTMLButtonElement>('button[type="reset"]'))
		const forms = new FormState(host)
		try {
			expect([save.disabled, reset.disabled]).toStrictEqual([true, true])
			reference.focus()
			typeInput(reference, 'Southbound parcels')
			expect([save.disabled, reset.disabled]).toStrictEqual([false, false])
			save.focus()
			save.click()
			expect([save.disabled, reset.disabled, document.activeElement]).toStrictEqual([
				true,
				true,
				reference,
			])
			typeInput(reference, 'Eastbound parcels')
			expect([save.disabled, reset.disabled]).toStrictEqual([false, false])
			reset.focus()
			reset.click()
			reset.click()
			expect([
				save.disabled,
				reset.disabled,
				reference.value,
				document.activeElement,
			]).toStrictEqual([true, true, 'Southbound parcels', reference])
		} finally {
			forms.destroy()
			fixture.remove()
		}
	})

	it('keeps an edit that follows an accepted value when the choice is undone, and answers nothing after destroy', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-form-state]'))
		const forms = new FormState(host)
		try {
			const field = requireValue(host.querySelector('[data-form-state-clash]'))
			const input = requireValue(field.querySelector('input'))
			const [keep, accept, undo] = field.querySelectorAll('button')
			if (!keep || !accept || !undo) throw new Error('Missing clash control')
			accept.click()
			typeInput(input, '30')
			undo.click()
			expect([input.value, keep.getAttribute('aria-label')]).toStrictEqual(['30', 'Keep 30'])
			forms.destroy()
			const after = host.innerHTML
			for (const button of [keep, accept, undo]) button.click()
			expect([host.innerHTML, input.value]).toStrictEqual([after, '30'])
		} finally {
			forms.destroy()
			fixture.remove()
		}
	})

	it('carries no style attribute and only registry classes in the form-state fragment', () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect(host.querySelectorAll('figure').length).toBeGreaterThan(0)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('shows one sentence when empty, when native email and core email both refuse a value, and when core email alone refuses it', () => {
		const fixture = render(markup)
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-form-state]'))
		const form = requireValue(host.querySelector<HTMLFormElement>('form[data-form-validation]'))
		const email = requireValue(form.querySelector<HTMLInputElement>('input[name="email"]'))
		const feedback = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="email"]'))
		const output = requireValue(form.querySelector('output'))
		const forms = new FormState(host)
		try {
			expect(output.value).toBe('Rendered 1 time')
			expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(true)

			form.requestSubmit()
			expect([
				email.classList.contains('is-invalid'),
				email.getAttribute('aria-invalid'),
				feedback.textContent,
			]).toStrictEqual([true, 'true', 'Enter a full email address.'])

			typeInput(email, 'not-an-email')
			form.requestSubmit()
			expect([
				email.validity.typeMismatch,
				email.classList.contains('is-invalid'),
				feedback.textContent,
			]).toStrictEqual([true, true, 'Enter a full email address.'])

			typeInput(email, 'user@localhost')
			form.requestSubmit()
			expect([
				email.validity.typeMismatch,
				email.classList.contains('is-invalid'),
				feedback.textContent,
			]).toStrictEqual([false, true, 'Enter a full email address.'])

			typeInput(email, 'user@example.com')
			expect([
				email.classList.contains('is-invalid'),
				feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden,
			]).toStrictEqual([false, true])

			forms.destroy()
			expect([feedback.querySelector('[data-form-feedback]'), feedback.textContent]).toStrictEqual([
				null,
				'Enter a full email address.',
			])
		} finally {
			forms.destroy()
			fixture.remove()
		}
	})

	it('starts the two bound forms alone until a press, and on destroy drops the save in progress and the bound forms', async () => {
		const host = document.createElement('div')
		host.innerHTML = markup
		document.body.append(host)
		const bound = [...host.querySelectorAll('figure:has([data-vn-form], [data-form-validation])')]
		const rest = [
			...host.querySelectorAll('figure:not(:has([data-vn-form], [data-form-validation]))'),
		]
		const before = rest.map((figure) => figure.innerHTML)
		const forms = new FormState(host)
		try {
			expect(forms.element).toBe(host)
			expect(rest.map((figure) => figure.innerHTML)).toStrictEqual(before)
			expect(bound.every((figure) => figure.querySelector('form[aria-busy]') !== null)).toBe(true)
			const line = requireValue(host.querySelector('[data-form-state-address] [role="status"]'))
			requireValue(
				host.querySelector<HTMLElement>('[data-form-state-address] [type="submit"]'),
			).click()
			expect(line.textContent).toBe('Saving')
			forms.destroy()
			forms.destroy()
			expect(forms.destroyed).toBe(true)
			for (const figure of bound) {
				const field = requireValue(figure.querySelector('input'))
				field.value = 'NP-15'
				field.dispatchEvent(new InputEvent('input', { bubbles: true }))
				expect(field.hasAttribute('data-vn-changed')).toBe(false)
			}
			const held = host.innerHTML
			// The answer is due 600 ms after the press, so its absence reads past that time.
			await waitForDelay(700)
			expect(host.innerHTML).toBe(held)
		} finally {
			forms.destroy()
			host.remove()
		}
	})
})
