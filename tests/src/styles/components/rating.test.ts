import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/components/_rating.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	paintImage,
	pressKeys,
	readColorContrast,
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
const SCORE = CLASS_NAMES.veneer.components.rating
const ENTRY = CLASS_NAMES.veneer.components.form.rating
const SCORES = [0, 2.5, 4.3, 5].map(
	(value) => `<meter class="${SCORE}" min="0" max="5" value="${value}">${value} of 5</meter>`,
)
const GROUP = `<div class="${ENTRY}">${[1, 2, 3, 4, 5].map((value) => `<input type="radio" name="score" value="${value}" aria-label="${value} stars">`).join('')}</div>`

describe('rating components', () => {
	afterEach(() => teardown.destroy())

	it('names the score and the entry and writes the rating component partial in one components block, beside a planted bootstrap control', () => {
		expect([SCORE, ENTRY]).toStrictEqual(['rating', 'form-rating'])
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					classes: [
						...new Set(
							readPlacement(adopted.sheet).flatMap(({ selector }) => selector.match(/\.[a-z-]+/gu)),
						),
					],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				classes: ['.rating', '.form-rating', '.was-validated', '.is-invalid'],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'fills five stars to the share of the score, a part of one star included, and outlines the rest in the same color, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-primary p-3 fs-1">${SCORES.join('<br>')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const score of fixture.querySelectorAll('meter')) {
				const box = score.getBoundingClientRect()
				expect(box.width / box.height).toBeCloseTo(5.625, 1)
				const shot = requireValue(
					await paintImage(await page.screenshot({ element: score, save: false })),
				)
				const star = shot.canvas.width / 5
				const ink = readStyle(score, 'color')
				// Each star reads at points across its middle, where the outline of an empty star is open.
				const shares = Array.from({ length: 5 }, (_, index) =>
					[0.35, 0.45, 0.55, 0.65].map((part) => {
						const { data } = shot.getImageData(
							Math.floor((index + part) * star),
							Math.floor(star / 2),
							1,
							1,
						)
						return matchesColor(`rgb(${[...data.slice(0, 3)].join(', ')})`, ink)
					}),
				)
				expect(shares).toStrictEqual(
					Array.from({ length: 5 }, (_, index) =>
						[0.35, 0.45, 0.55, 0.65].map((part) => index + part < score.value),
					),
				)
				// The outline of the last star is painted at every score.
				const ground = readStyle(requireValue(fixture.firstElementChild), 'background-color')
				const { data } = shot.getImageData(
					Math.floor(star * 4),
					0,
					Math.floor(star),
					shot.canvas.height,
				)
				expect(
					Array.from({ length: data.length / 4 }, (_, at) => at * 4).filter(
						(at) => !matchesColor(`rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})`, ground),
					).length,
				).toBeGreaterThan(star)
				expect(
					readColorContrast(requireValue(fixture.firstElementChild), ink),
				).toBeGreaterThanOrEqual(3)
			}
		},
		60_000,
	)

	it.each(CONTRAST_LOOKS)(
		'fills the stars up to the checked radio, moves with the arrow keys, rings the focused star, and dims a disabled group, in $name',
		async (look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="one-half"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-primary p-3 fs-3">${GROUP}</div>`,
			)
			teardown.add(() => fixture.remove())
			const stars = [...fixture.querySelectorAll('input')]
			const [first] = stars
			if (!first) throw new Error('Missing star')
			const outline = readStyle(first, 'mask-image', '::before')
			expect(new Set(stars.map((star) => readStyle(star, 'mask-image', '::before'))).size).toBe(1)
			first.focus()
			const readings = []
			for (const key of [
				' ',
				'{ArrowRight}{ArrowRight}',
				'{ArrowLeft}',
				'{ArrowLeft}{ArrowLeft}',
			]) {
				await pressKeys(key)
				readings.push(
					stars.filter((star) => readStyle(star, 'mask-image', '::before') !== outline).length,
				)
			}
			expect(readings).toStrictEqual([1, 3, 2, 5])
			const ringed = stars.filter((star) => readStyle(star, 'box-shadow') !== 'none')
			expect(ringed).toStrictEqual([document.activeElement])
			expect(readStyle(requireValue(ringed[0]), 'outline-style')).toBe('none')
			for (const star of stars) {
				const box = star.getBoundingClientRect()
				expect([box.width, box.height].every((length) => length >= 24)).toBe(true)
				expect(matchesColor(readStyle(star, 'color'), readStyle(first, 'color'))).toBe(true)
				star.disabled = true
				expect(readStyle(star, 'opacity')).toBe('0.5')
			}
		},
	)

	it('paints a required group left out in the invalid color under was-validated, and one a person rates in its own', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<form class="was-validated text-primary fs-3" data-bs-theme="light">${GROUP.replaceAll('<input', '<input required')}</form>`,
		)
		teardown.add(() => fixture.remove())
		const star = requireValue(fixture.querySelector('input'))
		const group = requireValue(star.parentElement)
		expect(matchesColor(readStyle(star, 'color'), readToken(star, '--bs-form-invalid-color'))).toBe(
			true,
		)
		star.checked = true
		expect(matchesColor(readStyle(star, 'color'), readStyle(group, 'color'))).toBe(true)
	})

	it('keeps the score and the checked stars apart from the empty ones under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div data-bs-theme="light" class="bg-body p-3 fs-1">${SCORES[1] ?? ''}${GROUP}</div>`,
		)
		teardown.add(() => fixture.remove())
		const score = requireValue(fixture.querySelector('meter'))
		const stars = [...fixture.querySelectorAll('input')]
		requireValue(stars[1]).checked = true
		await stageMedia({ forced: true })
		const canvas = render('<span style="color: CanvasText">Ink</span>')
		teardown.add(() => canvas.remove())
		const ink = readStyle(requireValue(canvas.querySelector('span')), 'color')
		const shots = []
		for (const element of [score, requireValue(stars[0]?.parentElement)]) {
			const shot = requireValue(await paintImage(await page.screenshot({ element, save: false })))
			const pitch = element === score ? shot.canvas.width / 5 : requireValue(stars[0]).offsetWidth
			const middle = Math.floor(shot.canvas.height / 2)
			shots.push(
				[0, 1, 3, 4].map((index) => {
					const { data } = shot.getImageData(Math.floor((index + 0.5) * pitch), middle, 1, 1)
					// Forced colors repaint a parsed color too, so the painted text is compared.
					return `rgb(${[...data.slice(0, 3)].join(', ')})` === ink
				}),
			)
		}
		expect(shots).toStrictEqual([
			[true, true, false, false],
			[true, true, false, false],
		])
	}, 60_000)
})
