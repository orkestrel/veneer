import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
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
import { page } from 'vitest/browser'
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

	it.each(['light', 'dark'])(
		'shows the whole ring of a focused tags host over the buttons on both sides of it in an input-group, with and without a contrast scope, in %s',
		async (mode) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles]) {
				const sheet = adoptSheet(text)
				teardown.add(() => sheet.release())
			}
			const results = []
			for (const scope of ['', CLASS_NAMES.veneer.modifiers.contrast.field]) {
				const fixture = render(
					`<div data-bs-theme="${mode}" class="bg-body p-4 ${scope}"><div class="input-group" style="width: 16rem"><button type="button" class="btn btn-body">-</button><div class="form-control tags"><input class="tags-input" aria-label="Recipients"></div><button type="button" class="btn btn-body">+</button></div></div>`,
				)
				teardown.add(() => fixture.remove())
				const surface = requireValue(fixture.firstElementChild)
				const host = requireValue(surface.querySelector('.tags'))
				const origin = surface.getBoundingClientRect()
				const box = host.getBoundingClientRect()
				const before = requireValue(
					await paintImage(await page.screenshot({ element: surface, save: false })),
				)
				requireValue(host.querySelector('input')).focus()
				const after = requireValue(
					await paintImage(await page.screenshot({ element: surface, save: false })),
				)
				const scale = after.canvas.width / origin.width
				const changed = [box.left - 2, box.right + 2].map((x) => {
					const [resting, focused] = [before, after].map((shot) =>
						shot
							.getImageData(
								Math.round((x - origin.left + 0.5) * scale - 0.5),
								Math.round((box.top + 12 - origin.top + 0.5) * scale - 0.5),
								1,
								1,
							)
							.data.join(','),
					)
					return resting !== focused
				})
				results.push({ layer: readStyle(host, 'z-index'), changed })
				fixture.remove()
			}
			expect(results).toStrictEqual([
				{ layer: '5', changed: [true, true] },
				{ layer: '5', changed: [true, true] },
			])
		},
	)
})
