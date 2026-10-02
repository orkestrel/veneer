import type { TailwindReading } from './setupBrowser.js'
import { createTeardown, executeScenarios, requireValue } from '@orkestrel/test'
import { clickAccessible, matchesColor, readStyle, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	BODY_BACKGROUNDS,
	FACE_SCENARIOS,
	IMAGE_DEPARTURES,
	LEAKED_VALUES,
	TAILWIND_MEDIUM,
	TAILWIND_READINGS,
	THEME_SCENARIOS,
	applyFace,
	applyTheme,
	buildShowcase,
	collectBootstrapGroups,
	collectContrastSubjects,
	collectDepartures,
	collectPseudos,
	destroyShowcase,
	filterUnexplained,
	parseTheme,
	readFace,
	readPressed,
	readSurface,
	readTailwind,
	readTheme,
	resolveExpectation,
	resolveSpecimen,
	waitForPaint,
} from './setupBrowser.js'
import { adoptSheet } from './setupStyles.js'

const teardown = createTeardown()
afterEach(async () => {
	await teardown.destroy()
	destroyShowcase()
})

const PADDING: TailwindReading = requireValue(TAILWIND_READINGS[0])

describe('showcase mount', () => {
	it('mounts one page per build and removes it on destroy', async () => {
		const first = await buildShowcase()
		expect(document.querySelectorAll('main')).toHaveLength(1)
		expect(document.title).toBe('Veneer showcase')
		const second = await buildShowcase()
		expect(second).not.toBe(first)
		expect(document.querySelectorAll('main')).toHaveLength(1)
		destroyShowcase()
		expect(document.querySelectorAll('main')).toHaveLength(0)
		destroyShowcase()
		expect(document.querySelectorAll('main')).toHaveLength(0)
	})
})

describe('pressed readings', () => {
	it('reads the stylesheet set and color mode the header buttons announce', async () => {
		await buildShowcase()
		expect(readPressed('Bootstrap only')).toBe(true)
		expect(readPressed('Bootstrap with Tailwind')).toBe(false)
		expect(readFace()).toBe('bootstrap')
		expect(readTheme()).toBe('light')
		await clickAccessible('button', 'Bootstrap with Tailwind')
		await clickAccessible('button', 'Dark')
		expect(readFace()).toBe('tailwindcss')
		expect(readTheme()).toBe('dark')
	})

	it('refuses a pair that announces both or neither, and an absent button', () => {
		const both = render(
			'<button type="button" aria-pressed="true">Bootstrap only</button><button type="button" aria-pressed="true">Bootstrap with Tailwind</button>',
		)
		teardown.add(() => both.remove())
		expect(() => readFace()).toThrow('The Stylesheets buttons announce both as pressed')
		const neither = render(
			'<button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="false">Dark</button>',
		)
		teardown.add(() => neither.remove())
		expect(() => readTheme()).toThrow('The Color mode buttons announce neither as pressed')
		expect(() => readPressed('Archive')).toThrow(
			'No interactive element has the accessible name "Archive"',
		)
	})
})

describe('parseTheme', () => {
	it('reads the theme a theme or a variant name opens with', () => {
		expect(parseTheme('dark-390')).toBe('dark')
		expect(parseTheme('light-1280')).toBe('light')
		expect(parseTheme('light')).toBe('light')
		expect(parseTheme('desktop')).toBeUndefined()
		expect(parseTheme('darkness-390')).toBeUndefined()
		expect(parseTheme('')).toBeUndefined()
	})
})

describe('waitForPaint', () => {
	it('waits for a running finite animation to finish', async () => {
		const element = render('div', 'd-block')
		teardown.add(() => element.remove())
		const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 40 })
		expect(animation.playState).toBe('running')
		await waitForPaint()
		expect(animation.playState).toBe('finished')
	})
})

describe('applyFace and applyTheme', () => {
	it('select a stylesheet set and a color mode through the header buttons', async () => {
		await buildShowcase()
		await applyFace('tailwindcss')
		expect(readFace()).toBe('tailwindcss')
		expect(readTailwind(PADDING)).toBe('32px')
		await applyTheme('dark-390')
		expect(readTheme()).toBe('dark')
		expect(matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark)).toBe(
			true,
		)
		await applyFace('bootstrap')
		await applyTheme('light')
		expect(readTailwind(PADDING)).toBe('12px')
		expect(matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.light)).toBe(
			true,
		)
	})

	it('refuses a name that selects no theme and a page that renders no button', async () => {
		await expect(applyTheme('desktop')).rejects.toThrow('The name desktop selects no color mode')
		await expect(applyFace('tailwindcss')).rejects.toThrow(
			'No interactive element has the accessible name "Bootstrap with Tailwind"',
		)
	})
})

describe('specimen readings', () => {
	it('resolves a specimen figure by its caption title and refuses an absent or doubled one', async () => {
		await buildShowcase()
		expect(resolveSpecimen('Collapse stays visible').localName).toBe('figure')
		expect(() => resolveSpecimen('Shipping manifest')).toThrow(
			'Specimen "Shipping manifest" names 0 figures',
		)
		const twin = render(
			'<figure aria-labelledby="twin-title"><figcaption id="twin-title">Collapse stays visible</figcaption></figure>',
		)
		teardown.add(() => twin.remove())
		expect(() => resolveSpecimen('Collapse stays visible')).toThrow(
			'Specimen "Collapse stays visible" names 2 figures',
		)
	})

	it('resolves the narrow value below the md breakpoint and the default value from it', () => {
		const reading = requireValue(TAILWIND_READINGS.find(({ narrow }) => narrow !== undefined))
		expect(resolveExpectation(reading, 'tailwindcss', TAILWIND_MEDIUM - 1)).toBe(
			reading.narrow?.tailwindcss,
		)
		expect(resolveExpectation(reading, 'tailwindcss', TAILWIND_MEDIUM)).toBe(
			reading.values.tailwindcss,
		)
		expect(resolveExpectation(PADDING, 'bootstrap', 1)).toBe('12px')
	})

	it('reads every Tailwind reading the caption claims under both stylesheet sets', async () => {
		await buildShowcase()
		for (const face of ['bootstrap', 'tailwindcss'] as const) {
			await applyFace(face)
			expect(TAILWIND_READINGS.map(readTailwind)).toEqual(
				TAILWIND_READINGS.map((reading) => resolveExpectation(reading, face, innerWidth)),
			)
		}
		expect(readTailwind(PADDING)).not.toBe(PADDING.values.bootstrap)
		expect(() => readTailwind({ ...PADDING, subject: '.absent' })).toThrow(
			`Specimen "${PADDING.specimen}" holds no .absent`,
		)
	})
})

describe('population readings', () => {
	it('collects the Bootstrap groups up to the Tailwind group and the contrast subjects', async () => {
		expect(() => collectBootstrapGroups()).toThrow(
			"Cannot find element with locator: getByRole('main')",
		)
		expect(() => collectContrastSubjects()).toThrow(
			"Cannot find element with locator: getByRole('region', { name: 'Containers', exact: true })",
		)
		await buildShowcase()
		const blocks = collectBootstrapGroups()
		expect(blocks[0]?.id).toBe('group-layout')
		expect(blocks.map(({ id }) => id)).toContain('engine-states')
		expect(blocks.map(({ id }) => id)).not.toContain('group-tailwindcss')
		expect(blocks.map(({ id }) => id)).not.toContain('tailwindcss')
		expect(collectContrastSubjects().map(({ localName }) => localName)).toEqual([
			'h1',
			'p',
			'span',
			'a',
		])
	})

	it('collects only the pseudo-elements that generate a box', () => {
		const sheet = adoptSheet('.veneer-probe::before { content: "" }')
		teardown.add(() => sheet.release())
		const container = render(
			'<div class="veneer-probe"></div><div></div><ul><li>Pallet</li></ul><input placeholder="Port"><input type="file"><textarea></textarea>',
		)
		teardown.add(() => container.remove())
		expect([...container.querySelectorAll('div, li, input, textarea')].map(collectPseudos)).toEqual(
			[['::before'], [], ['::marker'], ['::placeholder'], ['::file-selector-button'], []],
		)
	})

	it('reads block-relative boxes that a growing earlier block does not move', () => {
		const container = render(
			'<section id="veneer-first"><p>Manifest</p></section><section id="veneer-second"><p>Customs</p><span hidden>Held</span></section><div id="veneer-fixed"><p style="position: fixed; top: 4px; left: 6px; width: 20px; height: 10px; margin: 0">Pinned</p></div>',
		)
		teardown.add(() => container.remove())
		const blocks = [...container.children]
		const before = readSurface(blocks)
		expect([...before.keys()]).toEqual(['veneer-first', 'veneer-second', 'veneer-fixed'])
		const second = requireValue(before.get('veneer-second'))
		expect([...second.keys()]).toEqual([
			'0 section in #veneer-second',
			'1 p in #veneer-second',
			'2 span in #veneer-second',
		])
		expect(second.get('2 span in #veneer-second')?.split('\n')[0]).toBe('box: none')
		expect(second.get('1 p in #veneer-second')?.split('\n')[0]).toMatch(/^box: 0 0 \d/u)
		expect(before.get('veneer-fixed')?.get('1 p in #veneer-fixed')?.split('\n')[0]).toBe(
			'box: 6 4 20 10',
		)

		requireValue(container.querySelector('#veneer-first p')).insertAdjacentHTML(
			'afterend',
			'<p>Inspection</p>',
		)
		const grown = collectDepartures(before, readSurface(blocks))
		expect(grown.map(({ block, element, property }) => `${block} ${element} ${property}`)).toEqual([
			'veneer-first 0 section in #veneer-first box',
			'veneer-first 0 section in #veneer-first block-size',
			'veneer-first 0 section in #veneer-first height',
			'veneer-first 0 section in #veneer-first perspective-origin',
			'veneer-first 0 section in #veneer-first transform-origin',
			'veneer-first 2 p in #veneer-first box',
		])
		expect(grown.at(-1)?.before).toBeUndefined()
	})

	it('pauses a running animation for the reading and plays it again', () => {
		const container = render('<section id="veneer-moving"><div>Loading</div></section>')
		teardown.add(() => container.remove())
		const target = requireValue(container.querySelector('div'))
		const animation = target.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: 1000,
			iterations: Infinity,
		})
		animation.currentTime = 500
		const reading = readSurface([...container.children])
		expect(reading.get('veneer-moving')?.get('1 div in #veneer-moving')).toContain('opacity: 0\n')
		expect(animation.playState).toBe('running')
		expect(() => readSurface([document.createElement('div')])).toThrow('A div block carries no id')
	})
})

describe('collectDepartures', () => {
	it('reports each differing property and each entry one reading lacks', () => {
		const before = new Map([
			[
				'route',
				new Map([
					['0 div in #route', 'box: 0 0 10 10\ndisplay: block'],
					['1 span in #route', 'box: 0 0 4 4\ncolor: red'],
				]),
			],
		])
		expect(collectDepartures(before, before)).toEqual([])
		const after = new Map([
			[
				'route',
				new Map([
					['0 div in #route', 'box: 0 0 10 12\ndisplay: block'],
					['2 em in #route', 'box: 0 0 4 4'],
				]),
			],
			['port', new Map([['0 div in #port', 'box: 1 1']])],
		])
		expect(collectDepartures(before, after)).toEqual([
			{
				block: 'route',
				element: '0 div in #route',
				property: 'box',
				before: '0 0 10 10',
				after: '0 0 10 12',
			},
			{
				block: 'route',
				element: '1 span in #route',
				property: 'box',
				before: 'box: 0 0 4 4\ncolor: red',
				after: undefined,
			},
			{
				block: 'route',
				element: '2 em in #route',
				property: 'box',
				before: undefined,
				after: 'box: 0 0 4 4',
			},
			{
				block: 'port',
				element: '0 div in #port',
				property: 'box',
				before: undefined,
				after: 'box: 1 1',
			},
		])
	})
})

describe('filterUnexplained', () => {
	it('keeps every departure the dropped image height does not account for', () => {
		const height = {
			block: 'object-fit',
			element: '3 img in #object-fit-object-fit',
			property: 'height',
			before: '64px',
			after: '33px',
		}
		const color = { ...height, property: 'color', before: 'rgb(0, 0, 0)', after: 'rgb(1, 1, 1)' }
		const elsewhere = { ...height, block: 'images' }
		expect(filterUnexplained([height])).toEqual([])
		expect(filterUnexplained([height, color, elsewhere])).toEqual([color, elsewhere])
		expect(IMAGE_DEPARTURES).toEqual(new Set(['object-fit', 'stretched-link']))
	})
})

describe('LEAKED_VALUES', () => {
	it('matches a leaked JavaScript value and spares the words that contain one', () => {
		for (const text of ['Port undefined', 'NaN pallets', '[object Object]', 'Owner: null']) {
			expect(text).toMatch(LEAKED_VALUES)
		}
		for (const text of ['Nullable fields', 'Banana crates', 'An object list', 'undefinedness']) {
			expect(text).not.toMatch(LEAKED_VALUES)
		}
	})
})

describe('statechart tables', () => {
	it('drives every stylesheet-set and color-mode row through the header buttons', async () => {
		await executeScenarios(FACE_SCENARIOS, buildShowcase)
		await executeScenarios(THEME_SCENARIOS, buildShowcase)
		expect(FACE_SCENARIOS.map(({ transition }) => transition.event)).toEqual([
			'tailwindcss',
			'bootstrap',
			'bootstrap',
			'tailwindcss',
		])
		expect(THEME_SCENARIOS.map(({ transition }) => transition.event)).toEqual([
			'dark',
			'light',
			'light',
			'dark',
		])
	}, 60_000)

	it('names the row whose assertion reads a state the button did not reach', async () => {
		const row = requireValue(FACE_SCENARIOS[0])
		await expect(
			executeScenarios(
				[{ ...row, transition: { ...row.transition, to: 'bootstrap' } }],
				buildShowcase,
			),
		).rejects.toThrow(row.transition.name)
	}, 30_000)
})
