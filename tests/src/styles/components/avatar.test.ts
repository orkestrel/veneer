import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_avatar.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, matchesColor, readStyle, readToken, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const NAMES = CLASS_NAMES.veneer.components.avatar
const AVATAR = NAMES.base
const SIZE = TOKEN_NAMES.veneer.avatar.size
const SQUARE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='gray'/%3E%3C/svg%3E"
const WIDE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80'%3E%3Crect width='160' height='80' fill='gray'/%3E%3C/svg%3E"
const TALL =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='160'%3E%3Crect width='80' height='160' fill='gray'/%3E%3C/svg%3E"
const ICON =
	'<svg xmlns="http://www.w3.org/2000/svg" width="1.25em" height="1.25em" aria-hidden="true" fill="currentColor" viewBox="0 0 16 16"><path d="M3 14s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1zm5-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/></svg>'
// The six identity forms: a square, a wide, and a tall photo, one initial, two wide initials, and an
// icon, each carrying the classes that replace `%class%`.
const FORMS = [
	`<img class="%class%" src="${SQUARE}" alt="Square photo">`,
	`<img class="%class%" src="${WIDE}" alt="Wide photo">`,
	`<img class="%class%" src="${TALL}" alt="Tall photo">`,
	'<span class="%class%" role="img" aria-label="One initial">K</span>',
	'<span class="%class%" role="img" aria-label="Two initials">MW</span>',
	`<span class="%class%" role="img" aria-label="Icon">${ICON}</span>`,
].join('')
// Mail's padded stock composition, in which each form's content decides its size.
const STOCK =
	'd-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-circle p-2'
const NOTE = '<span>Harbor master on the night shift at the east quay</span>'

describe('avatar components', () => {
	afterEach(() => teardown.destroy())

	it('writes the avatar component partial in one components block, beside a planted bootstrap control', () => {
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
		const selectors = [
			`.${AVATAR}`,
			`.${NAMES.group}`,
			`.${NAMES.group} > :not(:first-child)`,
			`.${NAMES.ring}`,
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'components', layer: undefined }],
				layers: ['components'],
				selectors,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				selectors,
			},
		])
	})

	it.each([
		{ text: 'small', classes: 'small', size: 35 },
		{ text: 'body', classes: '', size: 40 },
		{ text: 'fs-5', classes: 'fs-5', size: 50 },
		{ text: 'fs-4', classes: 'fs-4', size: 60 },
	])(
		'gives the six identity forms one round $size px square in $text text, centered with no overflow, where a padded stock composition lets each form decide its size',
		async ({ classes, size }) => {
			// Bootstrap's `fs-4` reaches 1.5rem from its 1200 px breakpoint.
			await page.viewport(1280, 800)
			teardown.add(() => page.viewport(1280, 720))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const [fixture, stock, line] = [
				`<div class="d-flex flex-wrap align-items-center gap-2 ${classes}">${FORMS.replaceAll('%class%', AVATAR)}</div>`,
				`<div class="d-flex flex-wrap align-items-center gap-2 ${classes}">${FORMS.replaceAll('%class%', STOCK)}</div>`,
				`<p class="${classes}">${FORMS.replaceAll('%class%', AVATAR)}</p>`,
			].map((markup) => render(markup))
			if (fixture === undefined || stock === undefined || line === undefined)
				throw new Error('Missing avatar fixture')
			teardown.add(() => fixture.remove())
			teardown.add(() => stock.remove())
			teardown.add(() => line.remove())
			// The rendered container holds the row, whose children are the forms.
			const avatars = [...fixture.querySelectorAll<HTMLElement>(':scope > div > *')]
			const inline = [...line.querySelectorAll<HTMLElement>(':scope > p > *')]
			expect(avatars).toHaveLength(6)
			expect(inline).toHaveLength(6)
			for (const forms of [avatars, inline])
				expect(
					forms.map((avatar) => {
						const box = avatar.getBoundingClientRect()
						return [box.width, box.height]
					}),
				).toEqual(forms.map(() => [size, size]))
			// In a line of text each form is an inline flex box; a flex row blockifies it to a flex box.
			expect(inline.map((avatar) => readStyle(avatar, 'display'))).toEqual(
				inline.map(() => 'inline-flex'),
			)
			expect(avatars.map((avatar) => readStyle(avatar, 'display'))).toEqual(
				avatars.map(() => 'flex'),
			)
			for (const avatar of avatars) expect(readStyle(avatar, 'border-radius')).toBe('50%')
			// Each photo covers its circle, whatever its own shape.
			expect(
				avatars
					.filter((avatar) => avatar instanceof HTMLImageElement)
					.map((avatar) => readStyle(avatar, 'object-fit')),
			).toEqual(['cover', 'cover', 'cover'])
			const box = requireValue(avatars[0]).getBoundingClientRect()
			for (const avatar of avatars.filter((entry) => !(entry instanceof HTMLImageElement))) {
				const label = avatar.getAttribute('aria-label')
				expect(avatar.scrollWidth, `${label} width`).toBeLessThanOrEqual(avatar.clientWidth)
				expect(avatar.scrollHeight, `${label} height`).toBeLessThanOrEqual(avatar.clientHeight)
				const range = document.createRange()
				range.selectNodeContents(avatar)
				const content = range.getBoundingClientRect()
				const frame = avatar.getBoundingClientRect()
				expect(
					Math.abs(content.left + content.width / 2 - (frame.left + frame.width / 2)),
					`${label} horizontal center`,
				).toBeLessThanOrEqual(1)
				expect(
					Math.abs(content.top + content.height / 2 - (frame.top + frame.height / 2)),
					`${label} vertical center`,
				).toBeLessThanOrEqual(1)
				expect(content.width, `${label} content`).toBeGreaterThan(0)
				expect(frame.top, `${label} row`).toBe(box.top)
			}
			// Control: the padded stock composition gives the forms boxes of different sizes.
			const twins = [...stock.querySelectorAll<HTMLElement>(':scope > div > *')]
			expect(twins).toHaveLength(6)
			expect(
				new Set(
					twins.map((twin) => {
						const frame = twin.getBoundingClientRect()
						return `${frame.width}x${frame.height}`
					}),
				).size,
			).toBeGreaterThan(1)
		},
	)

	it('takes the size an avatar sets on itself over its font-size square, for every identity form', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="d-flex flex-wrap align-items-center gap-2 fs-5">${FORMS.replaceAll('%class%', AVATAR)}</div>`,
		)
		teardown.add(() => fixture.remove())
		const avatars = [...fixture.querySelectorAll<HTMLElement>(':scope > div > *')]
		expect(avatars).toHaveLength(6)
		// Control: with no size of its own, each form takes its 50 px font-size square.
		expect(avatars.map((avatar) => readToken(avatar, SIZE))).toEqual(avatars.map(() => '2.5em'))
		expect(
			avatars.map((avatar) => {
				const frame = avatar.getBoundingClientRect()
				return [frame.width, frame.height]
			}),
		).toEqual(avatars.map(() => [50, 50]))
		for (const [value, size] of [
			['3rem', 48],
			['72px', 72],
		] as const) {
			for (const avatar of avatars) avatar.style.setProperty(SIZE, value)
			expect(
				avatars.map((avatar) => {
					const frame = avatar.getBoundingClientRect()
					return [frame.width, frame.height]
				}),
				`${value}`,
			).toEqual(avatars.map(() => [size, size]))
		}
	})

	it('takes the size a font-size class sets on the avatar over the text around it, for every identity form, where a twin row without the class reads the text size', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const [sized, twin] = [`${AVATAR} fs-5`, AVATAR].map((classes) =>
			render(
				`<div class="d-flex flex-wrap align-items-center gap-2 small">${FORMS.replaceAll('%class%', classes)}</div>`,
			),
		)
		if (sized === undefined || twin === undefined) throw new Error('Missing avatar fixture')
		teardown.add(() => sized.remove())
		teardown.add(() => twin.remove())
		const [own, text] = [sized, twin].map((fixture) => [
			...fixture.querySelectorAll<HTMLElement>(':scope > div > *'),
		])
		if (own === undefined || text === undefined) throw new Error('Missing avatar rows')
		expect(own).toHaveLength(6)
		expect(text).toHaveLength(6)
		const [ownSquares, textSquares] = [own, text].map((forms) =>
			forms.map((avatar) => {
				const frame = avatar.getBoundingClientRect()
				return [frame.width, frame.height]
			}),
		)
		expect(ownSquares).toEqual(own.map(() => [50, 50]))
		// Control: with no font-size class on the avatars, each form takes the 35 px small text square.
		expect(textSquares).toEqual(text.map(() => [35, 35]))
	})

	it('keeps its square beside text that overfills a narrow flex row, where an unclassed twin of the same size shrinks', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="d-flex gap-2" style="width: 160px" data-row="avatar"><span class="${AVATAR}">MW</span>${NOTE}</div>` +
				`<div class="d-flex gap-2" style="width: 160px" data-row="twin"><span class="d-inline-flex align-items-center justify-content-center rounded-circle" style="inline-size: 2.5em; block-size: 2.5em">MW</span>${NOTE}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [avatar, twin] = ['avatar', 'twin'].map((row) =>
			requireValue(fixture.querySelector<HTMLElement>(`[data-row="${row}"] > :first-child`)),
		)
		if (avatar === undefined || twin === undefined) throw new Error('Missing flex row fixture')
		const frame = avatar.getBoundingClientRect()
		expect([frame.width, frame.height]).toEqual([40, 40])
		// Control: the twin's text pushes it below its own 40 px width.
		expect(twin.getBoundingClientRect().width).toBeLessThan(40)
	})

	it.each(CONTRAST_LOOKS)(
		'overlaps the avatars of a group by half their font size and paints each one over the one before it inside a 2 px ring in the surface color, beside a flex row without the class, in $name',
		(look) => {
			expect(NAMES).toStrictEqual({ base: 'avatar', group: 'avatar-group', ring: 'avatar-ring' })
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const people = ['MW', 'K', 'TB', '+3'].map(
				(text) =>
					`<span class="${AVATAR} ${NAMES.ring} bg-secondary-subtle text-secondary-emphasis fw-semibold">${text}</span>`,
			)
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${['', 'fs-5']
					.flatMap((size) => [NAMES.group, 'd-flex'].map((name) => `${name} ${size}`))
					.map((classes) => `<div class="${classes}">${people.join('')}</div>`)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const rows = [...requireValue(fixture.firstElementChild).children]
			const readings = rows.map((row) => {
				const boxes = [...row.children].map((avatar) => avatar.getBoundingClientRect())
				return {
					widths: boxes.map(({ width }) => width),
					steps: boxes.slice(1).map((box, index) => box.left - requireValue(boxes[index]).right),
				}
			})
			expect(readings).toEqual([
				{ widths: [40, 40, 40, 40], steps: [-8, -8, -8] },
				// Control: a flex row without the class sets the same avatars edge to edge.
				{ widths: [40, 40, 40, 40], steps: [0, 0, 0] },
				{ widths: [50, 50, 50, 50], steps: [-10, -10, -10] },
				{ widths: [50, 50, 50, 50], steps: [0, 0, 0] },
			])
			const [group] = rows
			const avatars = [...requireValue(group).children]
			for (const avatar of avatars) {
				const shadow = readStyle(avatar, 'box-shadow')
				expect(shadow.replace(/^.*\) /u, '')).toBe('0px 0px 0px 2px')
				expect(
					matchesColor(shadow.replace(/ 0px.*$/u, ''), readToken(avatar, '--bs-body-bg')),
				).toBe(true)
			}
			for (const next of avatars.slice(1)) {
				const box = next.getBoundingClientRect()
				expect(document.elementFromPoint(box.left + 2, box.top + box.height / 2)).toBe(next)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'melts the ring and the bg-body disc of a dot into another surface where --bs-body-bg holds its color and --bs-body-bg-rgb its three numbers, and leaves the disc without the twin or with a color in it, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="p-3" style="background-color: #dbeafe">${[
					'',
					'--bs-body-bg: #dbeafe',
					'--bs-body-bg: #dbeafe; --bs-body-bg-rgb: #dbeafe',
					'--bs-body-bg: #dbeafe; --bs-body-bg-rgb: 219, 234, 254',
				]
					.map(
						(tokens) =>
							`<span class="${NAMES.ring} bg-body rounded-circle d-inline-flex p-1" style="${tokens}"></span>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const surface = readStyle(requireValue(fixture.firstElementChild), 'background-color')
			expect(
				Array.from(fixture.querySelectorAll(`.${NAMES.ring}`), (disc) => [
					matchesColor(readStyle(disc, 'box-shadow').replace(/ 0px.*$/u, ''), surface),
					matchesColor(readStyle(disc, 'background-color'), surface),
				]),
			).toEqual([
				[false, false],
				[true, false],
				[true, false],
				[true, true],
			])
		},
	)
})
