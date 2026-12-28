import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readStyle,
	readToken,
	releaseMedia,
	render,
	sendProtocol,
	stageMedia,
	waitForFrame,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { readMarkContrast } from '../../../setupBrowser.js'

const teardown = createTeardown()
describe('input tags paint', () => {
	afterEach(() => teardown.destroy())

	it('paints the form-control wrapper from the focus token when its input or a chip holds focus', async () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<div class="form-control tags" style="--vn-form-focus-border:rgb(123,45,67)"><span class="chip">Desk<button class="chip-remove" type="button">×</button></span><input class="tags-input" aria-label="Tags" autocomplete="off"></div><div class="form-control"><input aria-label="Control" autocomplete="off"></div>',
		)
		teardown.add(() => fixture.remove())
		const wrapper = requireValue(fixture.querySelector('.tags'))
		requireValue(fixture.querySelector('input')).focus()
		await waitForFrame()
		await waitForCondition(
			'the wrapper focus transition settles',
			() => readStyle(wrapper, 'border-top-color') === 'rgb(123, 45, 67)',
		)
		expect(readStyle(wrapper, 'border-top-color')).toBe('rgb(123, 45, 67)')
		requireValue(fixture.querySelector('button')).focus()
		await waitForFrame()
		expect(readStyle(wrapper, 'border-top-color')).toBe('rgb(123, 45, 67)')
		expect(readStyle(requireValue(wrapper.nextElementSibling), 'border-top-color')).not.toBe(
			'rgb(123, 45, 67)',
		)
	})

	it('stands as high as a stock field beside it, empty and with a chip', () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const fixture = render(
			'<input class="form-control" aria-label="Stock"><div class="form-control tags"><input class="tags-input" aria-label="Empty"></div><div class="form-control tags"><span class="chip">Desk</span><input class="tags-input" aria-label="Held"></div><div class="form-control tags"><input aria-label="Bare"></div>',
		)
		teardown.add(() => fixture.remove())
		const [stock, empty, held, bare] = Array.from(
			fixture.querySelectorAll('.form-control'),
			(field) => field.getBoundingClientRect().height,
		)
		expect([empty, held]).toStrictEqual([stock, stock])
		// Control: a field without the class keeps the height of a stock field inside the frame.
		expect(bare).toBeGreaterThan(requireValue(stock))
	})

	it.each([
		{ name: 'bare', tokens: '' },
		{ name: 'spaced', tokens: '\n\t' },
	])(
		'starts the text of an empty field where a stock field beside it starts its own, over a $name token list',
		({ tokens }) => {
			for (const text of [bootstrap, styles]) {
				const sheet = adoptSheet(text)
				teardown.add(() => sheet.release())
			}
			const list =
				'class="d-flex flex-wrap gap-1 list-unstyled m-0" data-vn-tokens aria-label="Tags"'
			const fixture = render(
				`<input class="form-control" aria-label="Stock"><div class="form-control tags"><ul ${list}>${tokens}</ul><input class="tags-input" aria-label="Empty"></div><div class="form-control tags"><ul ${list}><li class="chip">Desk</li></ul><input class="tags-input" aria-label="Held"></div>`,
			)
			teardown.add(() => fixture.remove())
			const stock = requireValue(fixture.querySelector('input'))
			const [empty, held] = Array.from(
				fixture.querySelectorAll('.tags'),
				(field) =>
					requireValue(field.querySelector('input')).getBoundingClientRect().left -
					field.getBoundingClientRect().left,
			)
			expect(empty).toBe(
				Number.parseFloat(readStyle(stock, 'border-left-width')) +
					Number.parseFloat(readStyle(stock, 'padding-left')),
			)
			// Control: a held chip takes its own width and the gap before the text.
			expect(held).toBeGreaterThan(requireValue(empty) + 6)
		},
	)

	it('shows the placeholder only while the field holds no chip', () => {
		for (const text of [bootstrap, styles]) {
			const sheet = adoptSheet(text)
			teardown.add(() => sheet.release())
		}
		const input =
			'<input class="tags-input" aria-label="Status" placeholder="For example, Delayed">'
		const fixture = render(
			[
				'<ul data-vn-tokens aria-label="Statuses"></ul>',
				'<span aria-hidden="true">Glyph</span>',
				'<ul data-vn-tokens aria-label="Statuses"><li class="chip">Delayed</li></ul>',
				'<span class="chip">Delayed</span>',
			]
				.map((held) => `<div class="form-control tags">${held}${input}</div>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const fields = Array.from(fixture.querySelectorAll('input'))
		expect(fields.map((field) => readStyle(field, 'opacity', '::placeholder'))).toStrictEqual([
			'1',
			'1',
			'0',
			'0',
		])
		for (const chip of fixture.querySelectorAll('.chip')) chip.remove()
		expect(fields.map((field) => readStyle(field, 'opacity', '::placeholder'))).toStrictEqual([
			'1',
			'1',
			'1',
			'1',
		])
	})

	it.each(['light', 'dark'])(
		'paints the invalid border and focus ring on a refused tags field at rest and in focus, without a scope, inside contrast-field, and under prefers-contrast: more, in %s',
		async (mode) => {
			teardown.add(() => releaseMedia())
			teardown.add(async () => {
				await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
			})
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles]) {
				const sheet = adoptSheet(text)
				teardown.add(() => sheet.release())
			}
			const fieldScope = CLASS_NAMES.veneer.modifiers.contrast.field
			const forms = [
				'<div class="form-control tags" data-case="aria"><input class="tags-input" aria-invalid="true" aria-label="Refused"></div>',
				'<div class="form-control tags is-invalid" data-case="authored"><input class="tags-input" aria-label="Authored"></div>',
				'<div class="form-control tags" data-case="plain"><input class="tags-input" aria-label="Plain"></div>',
				'<input class="form-control is-invalid" data-case="reference" aria-label="Reference">',
			].join('')
			const arrangements = [
				{ name: 'plain', scope: '', contrast: 'no-preference' },
				{ name: 'contrast-field', scope: fieldScope, contrast: 'no-preference' },
				{ name: 'prefers-contrast', scope: '', contrast: 'more' },
			] as const
			for (const arrangement of arrangements) {
				await sendProtocol('Emulation.setEmulatedMedia', {
					features: [
						{ name: 'prefers-reduced-motion', value: 'reduce' },
						{ name: 'prefers-contrast', value: arrangement.contrast },
					],
				})
				await waitForCondition(
					`the page reads prefers-contrast: ${arrangement.contrast}`,
					() => matchMedia(`(prefers-contrast: ${arrangement.contrast})`).matches,
				)
				const fixture = render(
					`<div data-bs-theme="${mode}" class="bg-body p-3 ${arrangement.scope}">${forms}</div>`,
				)
				teardown.add(() => fixture.remove())
				const reference = requireValue(
					fixture.querySelector<HTMLElement>('[data-case="reference"]'),
				)
				reference.focus()
				const invalidRing = readStyle(reference, 'box-shadow')
				reference.blur()
				for (const name of ['aria', 'authored'] as const) {
					const frame = requireValue(fixture.querySelector<HTMLElement>(`[data-case="${name}"]`))
					const input = requireValue(frame.querySelector('input'))
					const invalidBorder = readToken(frame, '--bs-form-invalid-border-color')
					expect(
						matchesColor(readStyle(frame, 'border-top-color'), invalidBorder),
						`${mode} ${arrangement.name} ${name} rest`,
					).toBe(true)
					expect(
						readMarkContrast(frame),
						`${mode} ${arrangement.name} ${name} contrast`,
					).toBeGreaterThanOrEqual(3)
					input.focus()
					expect(
						matchesColor(readStyle(frame, 'border-top-color'), invalidBorder),
						`${mode} ${arrangement.name} ${name} focus border`,
					).toBe(true)
					expect(
						readStyle(frame, 'box-shadow'),
						`${mode} ${arrangement.name} ${name} focus ring`,
					).toBe(invalidRing)
					input.blur()
				}
				const plain = requireValue(fixture.querySelector<HTMLElement>('[data-case="plain"]'))
				const plainInput = requireValue(plain.querySelector('input'))
				const invalidBorder = readToken(plain, '--bs-form-invalid-border-color')
				expect(
					matchesColor(readStyle(plain, 'border-top-color'), invalidBorder),
					`${mode} ${arrangement.name} plain rest`,
				).toBe(false)
				plainInput.focus()
				expect(
					matchesColor(readStyle(plain, 'border-top-color'), invalidBorder),
					`${mode} ${arrangement.name} plain focus`,
				).toBe(false)
				fixture.remove()
			}
		},
	)
})
