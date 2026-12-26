import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_code.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	paintImage,
	parseCSSColor,
	pressKeys,
	readPixels,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAME = CLASS_NAMES.veneer.components.form.control.code

describe('code components', () => {
	afterEach(() => teardown.destroy())

	it('names the code field and writes the code component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAME).toBe('form-control-code')
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					selectors: [...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				selectors: [
					'.form-control-code',
					'.was-validated .form-control-code:valid, .form-control-code.is-valid',
					'.was-validated .form-control-code:invalid, .form-control-code.is-invalid',
				],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'draws one box for each character of maxlength, stands each typed character in the middle of its box, and scrolls nothing at the last one at 390 px, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3 vstack gap-3"><input class="form-control ${NAME}" maxlength="6"><input class="form-control ${NAME}" maxlength="6" data-typed="48"><input class="form-control form-control-lg ${NAME}" maxlength="4"><input class="form-control form-control-sm ${NAME}"><input class="form-control ${NAME}" maxlength="6" data-disabled><input class="form-control is-invalid ${NAME}" maxlength="6"></div>`,
			)
			teardown.add(() => fixture.remove())
			await page.viewport(390, 844)
			teardown.add(() => page.viewport(1280, 720))
			for (const [index, field] of [...fixture.querySelectorAll('input')].entries()) {
				const count = [6, 6, 4, 6, 6, 6][index] ?? 0
				const typed = field.dataset.typed ?? '482913'.slice(0, count)
				field.focus()
				await pressKeys(`{End}${typed}`)
				expect(field.value).toBe(typed)
				expect([field.scrollLeft, field.scrollWidth]).toStrictEqual([0, field.clientWidth])
				field.blur()
				field.disabled = field.dataset.disabled !== undefined
				const digits = field.value.length
				const shot = requireValue(
					await paintImage(await page.screenshot({ element: field, save: false })),
				)
				const { height, width } = shot.canvas
				const ground = readStyle(field, 'background-color')
				// The second row of the boxes stands over the digits, so it reads the boxes alone.
				const row = Math.ceil(field.clientTop + readPixels(field, 'padding-top')) + 1
				const colors = Array.from({ length: width }, (_, x) =>
					[...shot.getImageData(x, row, 1, 1).data.slice(0, 3)].join(', '),
				).map((channels) => `rgb(${channels})`)
				const ends = colors.flatMap((color, x) =>
					x > 2 &&
					x < width - 2 &&
					matchesColor(color, ground) &&
					!matchesColor(colors[x - 1] ?? '', ground)
						? [x]
						: [],
				)
				expect(ends).toHaveLength(count)
				const pitch = (requireValue(ends.at(-1)) - requireValue(ends[0])) / (count - 1)
				const middles = ends.map((end) => end - (pitch * 0.8) / 2)
				const ink = middles.map((middle) => {
					const left = Math.round(middle - pitch * 0.4)
					const span = Math.round(pitch * 0.8)
					const { data } = shot.getImageData(left, 6, span, height - 12)
					const tint = requireValue(parseCSSColor(colors[Math.round(middle)] ?? ''))
					return Array.from({ length: span }, (_, x) => x).filter((x) =>
						Array.from({ length: height - 12 }, (_row, y) => (y * span + x) * 4).some(
							(at) =>
								measureContrast(
									requireValue(parseCSSColor(`rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})`)),
									tint,
								) >= 2,
						),
					)
				})
				expect(ink.map((columns) => columns.length > 0)).toStrictEqual(
					Array.from({ length: count }, (_, box) => box < digits),
				)
				for (const columns of ink.filter((box) => box.length > 0))
					expect(
						Math.abs(
							(requireValue(columns[0]) + requireValue(columns.at(-1))) / 2 - (pitch * 0.8) / 2,
						),
					).toBeLessThanOrEqual(2.5)
			}
		},
		60_000,
	)

	it.each(CONTRAST_LOOKS)(
		'keeps the height, the ring, and the validation paint of a form control beside it, and stands the validation glyph clear of the boxes, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${['', ' form-control-lg', ' form-control-sm', ' is-invalid', ' is-valid'].map((extra) => `<div><input class="form-control${extra}"><input class="form-control${extra} ${NAME}" maxlength="6" value="482913"></div>`).join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const pair of fixture.querySelectorAll('div > div')) {
				const [stock, code] = pair.querySelectorAll('input')
				if (!stock || !code) throw new Error('Missing field')
				expect(code.offsetHeight).toBe(stock.offsetHeight)
				expect(readStyle(code, 'font-size')).toBe(readStyle(stock, 'font-size'))
				const paints = [stock, code].map((field) => {
					field.focus()
					return ['border-top-color', 'box-shadow'].map((name) => readStyle(field, name))
				})
				expect(paints[1]).toStrictEqual(paints[0])
				expect(paints[0]?.[1]).not.toBe('none')
			}
			const [plain, wrong, right] = ['', '.is-invalid', '.is-valid'].map((state) =>
				requireValue(fixture.querySelector<HTMLElement>(`.${NAME}${state}`)),
			)
			if (!plain || !wrong || !right) throw new Error('Missing field')
			for (const [field, icon] of [
				[wrong, '--vn-form-invalid-icon'],
				[right, '--vn-form-valid-icon'],
			] as const) {
				// The room of the glyph stands after the boxes, so the boxes keep their places.
				expect(field.offsetWidth - plain.offsetWidth).toBe(24)
				expect(readStyle(field, 'background-image').startsWith(readToken(field, icon))).toBe(true)
				expect(readStyle(field, 'background-image')).toContain('repeating-linear-gradient')
			}
		},
	)

	it('draws no box under forced colors and keeps its characters, its edge, and a system ring', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light"><input class="form-control ${NAME}" maxlength="6" value="482913"><input class="form-control is-invalid ${NAME}" maxlength="6" value="48"></div>`,
		)
		teardown.add(() => fixture.remove())
		const [field, wrong] = fixture.querySelectorAll('input')
		if (!field || !wrong) throw new Error('Missing field')
		expect(readStyle(field, 'background-image')).not.toBe('none')
		await stageMedia({ forced: true })
		field.focus()
		expect(readStyle(field, 'background-image')).toBe('none')
		expect(readStyle(wrong, 'background-image')).toBe(readToken(wrong, '--vn-form-invalid-icon'))
		expect(readStyle(field, 'border-top-width')).toBe('1px')
		expect(readStyle(field, 'outline-style')).toBe('solid')
	})
})
