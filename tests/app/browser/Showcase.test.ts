import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import themesSheet from '../../../dist/src/styles/themes/index.css?raw'
import onehalfSheet from '../../../dist/src/onehalf/index.css?raw'
import highcontrastSheet from '../../../dist/src/highcontrast/index.css?raw'
import derived from '../../fixtures/styles/onehalf.json'
import highcontrastDerived from '../../fixtures/styles/highcontrast.json'
import contentsMatrix from '../../fixtures/matrices/contents.md?raw'
import pagesMatrix from '../../fixtures/matrices/pages.md?raw'

import type { MatrixCase } from '@orkestrel/test'
import {
	appendMatrixConflict,
	buildMatrixSubjects,
	createRecorder,
	createTeardown,
	dropMatrixRow,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	scanMatrixSilent,
	scanMatrixUnlisted,
	waitForCondition,
} from '@orkestrel/test'
import {
	MEDIA_STAGE,
	buildContrast,
	driveHold,
	mount,
	clickAccessible,
	isRendered,
	parkPointer,
	readName,
	resolveRendered,
	matchesColor,
	parseCSSColor,
	readBackdrop,
	readColorContrast,
	readPerception,
	readStyle,
	readToken,
	releaseMedia,
	sendProtocol,
	stageMedia,
	waitForAnimations,
	waitForFrame,
	pressKeys,
	releasePointer,
} from '@orkestrel/test/browser'
import {
	VeneerHold,
	VeneerRegistry,
	createBootstrapModalPlugin,
	createVeneerTree,
	BOOTSTRAP_MODAL_EVENTS,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, assert, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	EXAMPLE_SECTIONS,
	GROUPS,
	OWNERSHIP,
	PACK_STORAGE,
	PAGE_SECTIONS,
	SECTIONS,
	TITLE,
	THEMES,
	THEME_STORAGE,
} from '../../../app/browser/constants.js'
import { createScreen } from '../../../app/browser/factories.js'
import { collectFamilies, collectFigures, collectNames } from '../../../app/browser/helpers.js'
import {
	CONTENTS_LINK_INPUTS,
	CONTENTS_LINK_MODIFIERS,
	CONTENTS_QUERIES,
	CONTENTS_WIDTHS,
	FIGURE_SAMPLES,
	FIGURE_WIDTHS,
	PAGE_WIDTHS,
	collectContentsRows,
	enterPage,
	readFigureSet,
	readLineBoxes,
	readPageFit,
	readTrend,
	driveContents,
	driveContentsLink,
	driveContentsSearch,
	readContents,
	readContentsLook,
	readContentsSearch,
	resetShowcase,
	stageContents,
	typeContents,
	readPaintedContrast,
	COMPONENT_WAIT,
	OVERLAID_CONTROLS,
	PACK_LABEL,
	PAGE_BACKGROUNDS,
	applyPack,
	buildShowcase,
	destroyShowcase,
	collectContrastSubjects,
	collectPlaceholderSubjects,
	collectStateMarks,
	collectTextSubjects,
	fillStorage,
	readMarkContrast,
	readShowcaseRings,
	readShowcaseTargets,
	collectBareFocus,
	collectBrowserOutlines,
	collectDarkRings,
	collectHeavyRings,
	plantBrowserOutline,
	plantHeavyRing,
	openContents,
	openGoTo,
	clickContents,
	fillScreens,
	readDestinations,
	readOpenGroups,
	readPalette,
	readPressed,
	waitForPaint,
	countDialogs,
	collectOverlays,
	applyTheme,
	readOutlineColors,
	collectVisibleCopy,
} from '../../setupBrowser.js'
import { POLICY_BANNED_TERMS } from '../../../configs/policy.js'
import { Showcase } from '../../../app/browser/Showcase.js'

const KEPT_DESTINATIONS = [
	{ id: 'overview', title: 'Overview' },
	{ id: 'prices', title: 'Prices' },
	{ id: 'files', title: 'Files' },
	{ id: 'sign-in', title: 'Sign in' },
] as const
// System resolves to one of these, so a sweep over the looks presses the fixed modes alone.
const FIXED_THEMES = THEMES.filter(({ value }) => value !== 'system')
// The sources that start and paint the shell. `createSpecimen` in `factories.ts` names the mode of
// one specimen frame, which is not the page's.
const SHELL_SOURCES = import.meta.glob<string>(
	['../../../app/browser/{Showcase,helpers,main}.ts', '../../../app/browser/index.html'],
	{ query: '?raw', import: 'default', eager: true },
)
const RING_DESTINATIONS = [
	{ id: 'prices', title: 'Prices' },
	{ id: 'sign-in', title: 'Sign in' },
	{ id: 'buttons', title: 'Buttons' },
] as const

// The families that `Reference.mount` hands to each screen.
const SCREEN_FAMILIES = collectFamilies(
	[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
	OWNERSHIP,
)

describe('Showcase', () => {
	beforeEach(() => {
		localStorage.removeItem(THEME_STORAGE)
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', location.pathname + location.search)
	})
	afterEach(async () => {
		if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
	})

	it('marks exact destinations and containing areas while showing only their switcher', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			for (const [name, id, area] of [
				['Overview', 'overview', 'overview'],
				['Settings', 'settings', 'board'],
				['Article', 'article', 'dispatch'],
				['Buttons', 'buttons', 'reference'],
			]) {
				await clickContents(requireValue(name))
				const banner = page.getByRole('navigation', { name: 'Primary', exact: true }).element()
				for (const link of banner.querySelectorAll('a')) {
					const target = link.getAttribute('href')?.slice(1)
					expect(link.getAttribute('aria-current')).toBe(
						target === id ? 'location' : target === area ? 'true' : null,
					)
				}
				const examples = requireValue(
					document.querySelector<HTMLElement>('nav[aria-label="Examples"]'),
				)
				const pages = requireValue(document.querySelector<HTMLElement>('nav[aria-label="Pages"]'))
				expect(isRendered(examples)).toBe(area === 'overview' || area === 'board')
				expect(isRendered(pages)).toBe(area === 'dispatch')
				for (const nav of [
					examples,
					pages,
					requireValue(document.querySelector('#contents-panel nav')),
				]) {
					for (const link of nav.querySelectorAll('a')) {
						const current = link.getAttribute('href') === `#${id}`
						const inline =
							id === 'overview' && nav === examples && link.getAttribute('href') === '#board'
						const row = link.closest('#contents-panel [role="treeitem"]')
						expect(link.getAttribute('aria-current')).toBe(
							current ? 'location' : inline ? 'true' : null,
						)
						// A link outside the Contents tree has no row to read.
						for (const owned of row === null ? [] : [row]) {
							assert.equal(owned.getAttribute('aria-current'), current ? 'location' : null)
							assert.isFalse(link.classList.contains('link-body-emphasis'))
							assert.isFalse(link.classList.contains('fw-semibold'))
						}
					}
				}
				expect(document.getElementById('contents')?.classList.contains('d-xl-none')).toBe(
					area !== 'reference',
				)
				expect(page.getByRole('main').element().classList.contains('col-xl-9')).toBe(
					area === 'reference',
				)
			}
			// Control: a missing destination marks no area or switcher link.
			location.hash = '#t1-absent'
			await waitForCondition('the missing heading arrives', () =>
				document.title.startsWith('Destination not found'),
			)
			expect(
				document.querySelectorAll(
					'header a[aria-current], nav[aria-label="Examples"] a[aria-current], nav[aria-label="Pages"] a[aria-current]',
				),
			).toHaveLength(0)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('lays the links of each area switcher in equal columns below lg and in one line from lg, with no sideways scroll', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		const readings: string[] = []
		try {
			showcase.start()
			for (const { area, name } of [
				{ area: 'board', name: 'Examples' },
				{ area: 'dispatch', name: 'Pages' },
			]) {
				location.hash = `#${area}`
				const nav = page.getByRole('navigation', { name, exact: true })
				await waitForCondition(`the ${name} switcher shows`, () => nav.elements().length === 1)
				for (const width of [320, 390, 700, 1280]) {
					await page.viewport(width, 800)
					await waitForPaint()
					const boxes = Array.from(nav.element().querySelectorAll('a'), (link) =>
						link.getBoundingClientRect(),
					)
					const lines = new Set(boxes.map(({ top }) => Math.round(top))).size
					const columns = new Set(boxes.map(({ left }) => Math.round(left))).size
					const widths = new Set(boxes.map((box) => Math.round(box.width))).size
					readings.push(
						`${name} ${width}: ${columns} by ${lines}, equal ${widths === 1}, scroll ${document.documentElement.scrollWidth > innerWidth}`,
					)
				}
			}
			expect(readings).toStrictEqual([
				'Examples 320: 2 by 3, equal true, scroll false',
				'Examples 390: 2 by 3, equal true, scroll false',
				'Examples 700: 3 by 2, equal true, scroll false',
				'Examples 1280: 6 by 1, equal false, scroll false',
				'Pages 320: 2 by 4, equal true, scroll false',
				'Pages 390: 2 by 4, equal true, scroll false',
				'Pages 700: 3 by 3, equal true, scroll false',
				'Pages 1280: 8 by 1, equal false, scroll false',
			])
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('projects direct, repeated, descendant, missing, and malformed destinations with truthful focus and titles', async () => {
		const showcase = new Showcase(document)
		try {
			history.replaceState(null, '', '#settings')
			showcase.start()
			await showcase.ready
			expect(document.activeElement).toBe(document.body)
			expect(document.getElementById('settings-title')?.hasAttribute('tabindex')).toBe(false)
			expect(document.title).toBe(`Settings · ${TITLE}`)
			expect(
				document.querySelector('[data-workbench-screen="board"]')?.hasAttribute('hidden'),
			).toBe(true)
			expect(() => resolveRendered('button', 'Help')).toThrow(
				'Interactive target "Help" is not visible and focus-reachable',
			)
			const inactive = requireValue(
				document.querySelector<HTMLElement>('[data-workbench-screen="board"]'),
			)
			inactive.hidden = false
			try {
				expect(resolveRendered('button', 'Help')).toBe(
					document.querySelector('#board [data-vn-popover="board-help"]'),
				)
			} finally {
				inactive.hidden = true
			}
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Settings', exact: true })
				.click()
			expect(document.activeElement?.id).toBe('settings-title')
			await pressKeys('{Tab}')
			expect(
				document.activeElement
					?.closest('[data-workbench-screen]')
					?.getAttribute('data-workbench-screen'),
			).toBe('settings')
			location.hash = '#example-carousel'
			await waitForCondition(
				'the descendant reveals its owner',
				() => document.activeElement?.id === 'example-carousel',
			)
			expect(document.title).toBe(`JavaScript · ${TITLE}`)
			expect(
				document.querySelector('#contents-panel a[aria-current="location"]')?.getAttribute('href'),
			).toBe('#javascript')
			location.hash = '#unlisted-destination'
			await waitForCondition(
				'the missing destination is named',
				() => document.activeElement?.id === 'missing-title',
			)
			expect(document.title).toBe(`Destination not found · ${TITLE}`)
			expect(location.hash).toBe('#unlisted-destination')
			location.hash = '#%E0%A4%A'
			await waitForCondition(
				'the malformed fragment is retained',
				() => location.hash === '#%E0%A4%A',
			)
			await waitForFrame()
			expect(document.activeElement?.id).toBe('missing-title')
			await page
				.elementLocator(requireValue(document.getElementById('missing')))
				.getByRole('link', { name: 'Overview', exact: true })
				.click()
			await waitForCondition(
				'Overview recovers the task',
				() => document.activeElement?.id === 'overview-title',
			)
			expect(document.getElementById('overview')?.hidden).toBe(false)
			expect(isRendered(requireValue(document.getElementById('board')))).toBe(true)
			await page
				.elementLocator(requireValue(document.getElementById('overview')))
				.getByRole('link', { name: 'Board', exact: true })
				.click()
			await waitForCondition(
				'Board focuses the same mounted task',
				() => document.activeElement?.id === 'board-title',
			)
			expect(document.getElementById('overview')?.hidden).toBe(true)
		} finally {
			showcase.destroy()
		}
	})

	it('preserves mounted drafts through native history and skips to the active main without routing', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Settings', exact: true })
				.click()
			await waitForCondition(
				'Settings arrives',
				() => document.activeElement?.id === 'settings-title',
			)
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Preserved draft')
			const input = requireValue(document.querySelector<HTMLInputElement>('#settings [name=name]'))
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Records', exact: true })
				.click()
			await waitForCondition(
				'Records arrives',
				() => document.activeElement?.id === 'records-title',
			)
			history.back()
			await waitForCondition(
				'Back restores Settings',
				() => document.activeElement?.id === 'settings-title',
			)
			expect(document.querySelector('#settings [name=name]')).toBe(input)
			expect(input.value).toBe('Preserved draft')
			history.forward()
			await waitForCondition(
				'Forward restores Records',
				() => document.activeElement?.id === 'records-title',
			)
			const skip = requireValue(document.querySelector<HTMLAnchorElement>('a[href="#content"]'))
			skip.focus()
			await pressKeys('{Enter}')
			expect(location.hash).toBe('#records')
			expect(document.activeElement?.id).toBe('content')
			expect(input.value).toBe('Preserved draft')
		} finally {
			showcase.destroy()
		}
	})

	it('keeps the owner and committed fragment when dismissal is refused and cancels stale arrivals', async () => {
		const showcase = new Showcase(document)
		const refusal = new AbortController()
		const lifetime = new AbortController()
		try {
			history.replaceState(null, '', '#javascript')
			showcase.start()
			const host = requireValue(document.getElementById('example-modal'))
			await clickAccessible('button', 'Dialog')
			const modal = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), host),
			)
			await waitForCondition(
				'the modal settles open',
				() => modal.phase === 'shown',
				COMPONENT_WAIT,
			)
			host.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, (event) => event.preventDefault(), {
				signal: refusal.signal,
			})
			location.hash = '#records'
			await waitForCondition(
				'refusal restores the committed fragment',
				() => location.hash === '#javascript',
			)
			expect(document.title).toBe(`JavaScript · ${TITLE}`)
			expect(isRendered(host)).toBe(true)
			expect(modal.phase).toBe('shown')
			refusal.abort()
			const arrivals = createRecorder<readonly [string]>()
			document.addEventListener(
				'focusin',
				(event) => {
					if (
						event.target instanceof HTMLElement &&
						['settings-title', 'records-title'].includes(event.target.id)
					)
						arrivals.handler(event.target.id)
				},
				{ signal: lifetime.signal },
			)
			host.addEventListener(
				BOOTSTRAP_MODAL_EVENTS.hide,
				() => {
					location.hash = '#records'
				},
				{ once: true },
			)
			location.hash = '#settings'
			await waitForCondition(
				'only the latest destination arrives',
				() => document.activeElement?.id === 'records-title',
				COMPONENT_WAIT,
			)
			expect(arrivals.calls).toEqual([['records-title']])
			expect(modal.phase).toBe('hidden')
			expect(collectOverlays()).toEqual([])
			expect(document.body.style.overflow).not.toBe('hidden')
			location.hash = '#javascript'
			await waitForCondition(
				'the owner returns',
				() => document.activeElement?.id === 'javascript-title',
			)
			modal.show()
			location.hash = '#settings'
			showcase.destroy()
			showcase.start()
			await waitForCondition(
				'the restarted mount owns arrival',
				() => document.activeElement?.id === 'settings-title',
			)
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(modal.isDisposed()).toBe(true)
		} finally {
			lifetime.abort()
			refusal.abort()
			showcase.destroy()
		}
	})

	it('mounts the page with the Bootstrap, styles, themes, One Half, and High contrast sheets under the light color mode', async () => {
		const showcase = new Showcase(document)
		try {
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			expect(document.getElementById('veneer-styles')).toBeNull()
			expect(document.getElementById('veneer-themes')).toBeNull()
			expect(document.getElementById('veneer-onehalf')).toBeNull()
			expect(document.getElementById('veneer-highcontrast')).toBeNull()
			showcase.start()
			expect(document.title).toBe(`Overview · ${TITLE}`)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(document.documentElement.hasAttribute('data-vn-theme')).toBe(false)
			const first = requireValue(document.getElementById('veneer-bootstrap'))
			const second = requireValue(document.getElementById('veneer-styles'))
			expect(first.parentElement).toBe(document.head)
			expect(first.textContent).toBe(bootstrapSheet)
			expect(first.nextElementSibling).toBe(second)
			expect(second.textContent).toBe(stylesSheet)
			const themes = requireValue(document.getElementById('veneer-themes'))
			expect(second.nextElementSibling).toBe(themes)
			expect(themes.textContent).toBe(themesSheet)
			const onehalf = requireValue(document.getElementById('veneer-onehalf'))
			expect(themes.nextElementSibling).toBe(onehalf)
			expect(onehalf.textContent).toBe(onehalfSheet)
			const highcontrast = requireValue(document.getElementById('veneer-highcontrast'))
			expect(onehalf.nextElementSibling).toBe(highcontrast)
			expect(highcontrast.textContent).toBe(highcontrastSheet)
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (entry) => entry.id),
			).toStrictEqual([
				'veneer-bootstrap',
				'veneer-styles',
				'veneer-themes',
				'veneer-onehalf',
				'veneer-highcontrast',
			])
			await clickContents('Sortable list')
			const handle = resolveRendered('button', 'Move Review orders')
			expect([readStyle(handle, 'cursor'), readStyle(handle, 'touch-action')]).toStrictEqual([
				'grab',
				'none',
			])
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Light color mode')
			expect(
				Array.from(document.querySelectorAll('header button[value]'), (button) => [
					button.textContent,
					button.getAttribute('aria-pressed'),
					button.classList.contains('active'),
				]),
			).toStrictEqual([
				['Light', 'false', false],
				['Dark', 'false', false],
				['System', 'true', true],
				['Default', 'true', true],
				['One Half', 'false', false],
				['High contrast', 'false', false],
			])
			showcase.destroy()
			expect(
				first.isConnected ||
					second.isConnected ||
					themes.isConnected ||
					onehalf.isConnected ||
					highcontrast.isConnected,
			).toBe(false)
		} finally {
			showcase.destroy()
		}
	})

	it('writes the selected color mode to data-bs-theme on the root element', async () => {
		const showcase = new Showcase(document)
		const root = document.documentElement
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')
			expect(
				Array.from(
					document.querySelectorAll('header [aria-label="Color mode"] button[aria-pressed="true"]'),
					(button) => button.textContent,
				),
			).toStrictEqual(['Dark'])
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('dark')

			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')

			await clickAccessible('button', 'Light')
			expect(root.getAttribute('data-bs-theme')).toBe('light')
			expect(readPerception('Showcase state')).toBe('Light color mode')
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('light')
			// Mode presses never write the pack: the attribute and its key stay absent throughout.
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
			expect(localStorage.getItem('veneer.workbench.pack')).toBeNull()

			// Control: pressing One Half in the Theme menu is what writes them, so their absence above is a reading.
			await clickAccessible('button', 'Theme: Default')
			await page.getByRole('banner').getByRole('button', { name: 'One Half', exact: true }).click()
			expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('onehalf')
		} finally {
			await parkPointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
		}
	})

	it('applies One Half beside either color mode and remembers each choice on its own', async () => {
		const showcase = new Showcase(document)
		const root = document.documentElement
		const brand = 'header a[href="#overview"] .text-bg-primary'
		const choices = 'header button[aria-pressed="true"]'
		try {
			showcase.start()
			const toggle = requireValue(
				document.querySelector<HTMLButtonElement>('header button.dropdown-toggle'),
			)
			// Control: Bootstrap's own look paints its own body and brand mark before a pack applies.
			const bootstrap = readStyle(requireValue(document.querySelector(brand)), 'background-color')
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.light),
			).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--vn-page-bg']),
			).toBe(false)
			expect(matchesColor(bootstrap, derived.light['--bs-primary'])).toBe(false)

			await clickAccessible('button', 'Theme: Default')
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
			await page.getByRole('banner').getByRole('button', { name: 'One Half', exact: true }).click()
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
			expect(readName(toggle)).toBe('Theme: One Half')
			expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
			expect(root.getAttribute('data-bs-theme')).toBe('light')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('onehalf')
			expect(localStorage.getItem('veneer.workbench.theme')).toBeNull()
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['System', 'One Half'])
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--vn-page-bg']),
			).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'color'), derived.light['--bs-body-color']),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(requireValue(document.querySelector(brand)), 'background-color'),
					derived.light['--bs-primary'],
				),
			).toBe(true)

			// Pressing the already applied item closes the menu and changes nothing.
			await clickAccessible('button', 'Theme: One Half')
			expect(toggle.getAttribute('aria-expanded')).toBe('true')
			await page.getByRole('banner').getByRole('button', { name: 'One Half', exact: true }).click()
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
			expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('onehalf')
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')

			await clickAccessible('button', 'Theme: One Half')
			await page
				.getByRole('banner')
				.getByRole('button', { name: 'High contrast', exact: true })
				.click()
			expect(toggle.getAttribute('aria-expanded')).toBe('false')
			expect(readName(toggle)).toBe('Theme: High contrast')
			expect(root.getAttribute('data-vn-theme')).toBe('highcontrast')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('highcontrast')
			expect(readPerception('Showcase state')).toBe('Light color mode with the High contrast theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['System', 'High contrast'])
			expect(
				matchesColor(
					readStyle(document.body, 'background-color'),
					highcontrastDerived.light['--vn-page-bg'],
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(document.body, 'color'),
					highcontrastDerived.light['--bs-body-color'],
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(requireValue(document.querySelector(brand)), 'background-color'),
					highcontrastDerived.light['--bs-primary'],
				),
			).toBe(true)

			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-vn-theme')).toBe('highcontrast')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('highcontrast')
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode with the High contrast theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark', 'High contrast'])
			const dark = [
				readStyle(document.body, 'background-color'),
				readStyle(document.body, 'color'),
				readStyle(requireValue(document.querySelector(brand)), 'background-color'),
			]
			expect(
				matchesColor(
					readStyle(document.body, 'background-color'),
					highcontrastDerived.dark['--vn-page-bg'],
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(document.body, 'color'),
					highcontrastDerived.dark['--bs-body-color'],
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(requireValue(document.querySelector(brand)), 'background-color'),
					highcontrastDerived.dark['--bs-primary'],
				),
			).toBe(true)

			showcase.destroy()
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
			showcase.start()
			expect(root.getAttribute('data-vn-theme')).toBe('highcontrast')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode with the High contrast theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark', 'High contrast'])
			expect([
				readStyle(document.body, 'background-color'),
				readStyle(document.body, 'color'),
				readStyle(requireValue(document.querySelector(brand)), 'background-color'),
			]).toStrictEqual(dark)

			await clickAccessible('button', 'Theme: High contrast')
			await page.getByRole('banner').getByRole('button', { name: 'Default', exact: true }).click()
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(localStorage.getItem('veneer.workbench.pack')).toBeNull()
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark', 'Default'])
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.dark),
			).toBe(true)
		} finally {
			await parkPointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
		}
	})

	it('reports a refused memory and keeps the chosen look', async () => {
		const showcase = new Showcase(document)
		const root = document.documentElement
		const teardown = createTeardown()
		try {
			showcase.start()
			const keys = fillStorage(localStorage)
			teardown.add(() => {
				for (const key of keys) localStorage.removeItem(key)
			})
			expect(() => localStorage.setItem('Z', '')).toThrow('exceeded the quota')

			await clickAccessible('button', 'Theme: Default')
			await page.getByRole('banner').getByRole('button', { name: 'One Half', exact: true }).click()
			expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
			expect(readPerception('Showcase state')).toBe(
				'Light color mode with the One Half theme. This browser could not remember the choice.',
			)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--vn-page-bg']),
			).toBe(true)
			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe(
				'Dark color mode with the One Half theme. This browser could not remember the choice.',
			)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.dark['--vn-page-bg']),
			).toBe(true)
			expect(localStorage.getItem('veneer.workbench.pack')).toBeNull()
			expect(localStorage.getItem('veneer.workbench.theme')).toBeNull()

			// Control: with room again, the same presses are remembered and the sentence carries no refusal.
			for (const key of keys) localStorage.removeItem(key)
			await clickAccessible('button', 'Light')
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('light')
			await clickAccessible('button', 'Theme: One Half')
			await page.getByRole('banner').getByRole('button', { name: 'Default', exact: true }).click()
			expect(readPerception('Showcase state')).toBe('Light color mode')
			await clickAccessible('button', 'Theme: Default')
			await page
				.getByRole('banner')
				.getByRole('button', { name: 'High contrast', exact: true })
				.click()
			expect(readPerception('Showcase state')).toBe('Light color mode with the High contrast theme')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('highcontrast')
		} finally {
			await teardown.destroy()
			await parkPointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
		}
	})

	it('reads every header button at 4.5:1 or more, pressed or not, in both color modes and all three themes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			// Between md and lg the banner shows Go to and Contents together.
			await stageMedia({ motion: false })
			await page.viewport(800, 900)
			showcase.start()
			await clickContents('Containers')
			const jump = resolveRendered('button', 'Go to')
			for (const [theme, pack, label, statusSuffix] of [
				['Light', undefined, 'Default', ''],
				['Dark', undefined, 'Default', ''],
				['Light', 'onehalf', 'One Half', ' with the One Half theme'],
				['Dark', 'onehalf', 'One Half', ' with the One Half theme'],
				['Light', 'highcontrast', 'High contrast', ' with the High contrast theme'],
				['Dark', 'highcontrast', 'High contrast', ' with the High contrast theme'],
			] as const) {
				await clickAccessible('button', theme)
				await applyPack(pack)
				await parkPointer()
				await waitForCondition(
					'the header buttons finish their color transitions',
					() =>
						Array.from(document.querySelectorAll('header .btn')).every(
							(button) => button.getAnimations().length === 0,
						),
					COMPONENT_WAIT,
				)
				const readings = Array.from(
					document.querySelectorAll('header [aria-label="Color mode"] button[value]'),
					(button) => ({
						name: button.textContent,
						pressed: button.getAttribute('aria-pressed'),
						foreground: readStyle(button, 'color'),
						background: readStyle(button, 'background-color'),
						ratio: readPaintedContrast(button),
					}),
				)
				console.info('Header contrast', JSON.stringify({ theme, pack, readings }))
				expect(readings.map(({ name, pressed }) => [name, pressed])).toStrictEqual([
					['Light', String(theme === 'Light')],
					['Dark', String(theme === 'Dark')],
					['System', 'false'],
				])
				expect(readings.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe(pack ?? null)
				const themeToggle = requireValue(
					document.querySelector<HTMLButtonElement>('header button.dropdown-toggle'),
				)
				expect(readPaintedContrast(themeToggle)).toBeGreaterThanOrEqual(4.5)
				await page.elementLocator(themeToggle).click()
				await waitForCondition(
					'the Theme menu opens for contrast readings',
					() => themeToggle.getAttribute('aria-expanded') === 'true',
					COMPONENT_WAIT,
				)
				await parkPointer()
				const items = Array.from(
					document.querySelectorAll<HTMLButtonElement>(
						'header .dropdown-menu button.dropdown-item',
					),
					(item) => ({
						name: item.textContent,
						pressed: item.getAttribute('aria-pressed'),
						ratio: readPaintedContrast(item),
					}),
				)
				expect(items.map(({ name, pressed }) => [name, pressed])).toStrictEqual([
					['Default', String(pack === undefined)],
					[PACK_LABEL, String(pack === 'onehalf')],
					['High contrast', String(pack === 'highcontrast')],
				])
				expect(items.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				await pressKeys('{Escape}')
				await waitForCondition(
					'the Theme menu closes on Escape',
					() => themeToggle.getAttribute('aria-expanded') === 'false',
					COMPONENT_WAIT,
				)
				const control = requireValue(
					document.querySelector<HTMLButtonElement>(
						'header [aria-label="Color mode"] button[aria-pressed="false"]',
					),
				)
				const colors = await readOutlineColors(control)
				expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
				expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
				expect(readPerception('Showcase state')).toBe(`${theme} color mode${statusSuffix}`)
				console.info(
					'Header interaction contrast',
					JSON.stringify({ theme, pack, control: control.textContent, contrast: colors.contrast }),
				)
				for (const button of document.querySelectorAll('header .btn[aria-pressed]')) {
					expect(button.classList.contains('btn-outline-dark')).toBe(theme === 'Light')
					expect(button.classList.contains('btn-outline-light')).toBe(theme === 'Dark')
					expect(button.classList.contains('text-body-emphasis')).toBe(false)
				}
				expect(
					Array.from(document.querySelectorAll('header .btn:not([aria-pressed])'), (button) => [
						readName(button),
						button.classList.contains('btn-body'),
						/btn-outline|btn-light/u.test(button.className),
					]),
				).toStrictEqual([
					[`Theme: ${label}`, true, false],
					['Go to', true, false],
					['Contents', true, false],
				])
				await parkPointer()
				await waitForAnimations(jump)
				const jumping = [readPaintedContrast(jump)]
				await userEvent.hover(jump)
				await waitForAnimations(jump)
				jumping.push(readPaintedContrast(jump))
				await driveHold(() => jump, 'Go to')
				await waitForAnimations(jump)
				jumping.push(readPaintedContrast(jump))
				await releasePointer()
				console.info('Go to contrast', JSON.stringify({ theme, pack, jumping }))
				expect(jumping.filter((ratio) => ratio < 4.5)).toEqual([])
				// The released press opens the palette, so Escape closes it before the next reading.
				const palette = requireValue(document.getElementById('go-to'))
				await waitForCondition(
					'the released press opens Go to',
					() => palette.classList.contains('show'),
					COMPONENT_WAIT,
				)
				await pressKeys('{Escape}')
				await waitForCondition(
					'Go to closes on Escape',
					() => collectOverlays().length === 0 && readStyle(palette, 'display') === 'none',
					COMPONENT_WAIT,
				)
				await parkPointer()
				const summary = requireValue(
					document.querySelector('button[aria-controls="contents-panel"]'),
				)
				const panel = requireValue(document.getElementById('contents-panel'))
				await waitForCondition(
					'the folded Contents summary finishes its color transition',
					() => !panel.classList.contains('show') && summary.getAnimations().length === 0,
					COMPONENT_WAIT,
				)
				expect(summary.classList.contains('active')).toBe(false)
				expect(readPaintedContrast(summary)).toBeGreaterThanOrEqual(4.5)
				await openContents()
				await parkPointer()
				await waitForCondition(
					'the expanded Contents summary finishes its color transition',
					() => panel.classList.contains('show') && summary.getAnimations().length === 0,
					COMPONENT_WAIT,
				)
				expect(summary.classList.contains('active')).toBe(false)
				expect(readPaintedContrast(summary)).toBeGreaterThanOrEqual(4.5)
				const subjects = collectContrastSubjects().map((subject) => ({
					text: subject.textContent,
					foreground: readStyle(subject, 'color'),
					background: readStyle(subject, 'background-color'),
					ratio: readPaintedContrast(subject),
				}))
				console.info('Showcase contrast', JSON.stringify({ theme, pack, subjects }))
				expect(subjects.map(({ text }) => text)).toEqual(
					expect.arrayContaining(['Containers', 'Reference', 'Layout', 'Container widths']),
				)
				expect(subjects.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(readPaintedContrast(contrast.refused)).toBeLessThan(4.5)
					expect(readPaintedContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
				await clickAccessible('button', 'Close contents')
				await waitForCondition(
					'navigation closes before changing theme',
					() => !panel.classList.contains('show'),
					COMPONENT_WAIT,
				)
			}
		} finally {
			await releasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 120_000)

	it('reads every kept example text at 4.5:1 and every state mark at 3:1 under One Half in both color modes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await stageMedia({ motion: false })
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const root = requireValue(document.querySelector('[data-workbench]'))
			const failures: string[] = []
			for (const theme of FIXED_THEMES) {
				await applyTheme(theme.value)
				await applyPack(true)
				for (const destination of KEPT_DESTINATIONS) {
					location.hash = `#${destination.id}`
					await waitForCondition(
						`${destination.title} arrives`,
						() => document.title === `${destination.title} · ${TITLE}`,
						COMPONENT_WAIT,
					)
					await waitForPaint()
					const surface = requireValue(parseCSSColor(readStyle(document.body, 'background-color')))
					const subjects = [
						...collectTextSubjects(root).map((subject) => ({
							subject: `${subject.localName}${subject.id === '' ? '' : `#${subject.id}`}${subject.classList.length === 0 ? '' : `.${[...subject.classList].join('.')}`} "${readName(subject) || subject.textContent.trim().slice(0, 48)}"`,
							foreground: readStyle(subject, 'color'),
							background: `rgba(${readBackdrop(subject, surface).join(', ')})`,
							ratio: readPaintedContrast(subject),
						})),
						// A shown placeholder is text a person sees, painted by its own pseudo-element.
						...collectPlaceholderSubjects(root).map((field) => ({
							subject: `${field.localName}${field.id === '' ? '' : `#${field.id}`} placeholder "${readName(field)}"`,
							foreground: getComputedStyle(field, '::placeholder').color,
							background: `rgba(${readBackdrop(field, surface).join(', ')})`,
							ratio: readColorContrast(field, readStyle(field, 'color', '::placeholder')),
						})),
					]
					const marks = collectStateMarks(root).map((mark) => ({
						mark: `${mark.localName}.${[...mark.classList].join('.')} "${readName(mark)}"`,
						ratio: readMarkContrast(mark),
					}))
					const heading = requireValue(document.getElementById(`${destination.id}-title`))
					// The destination heading is in the population, so an empty reading cannot pass.
					expect([destination.id, collectTextSubjects(heading).length > 0]).toStrictEqual([
						destination.id,
						true,
					])
					const below = subjects.filter(({ ratio }) => ratio < 4.5)
					const faint = marks.filter(({ ratio }) => ratio < 3)
					console.info(
						'One Half sweep',
						JSON.stringify({
							theme: theme.value,
							destination: destination.id,
							subjects: subjects.length,
							marks: marks.length,
							lowest: subjects.reduce(
								(lowest, reading) => (reading.ratio < lowest.ratio ? reading : lowest),
								requireValue(subjects[0]),
							),
							mark: marks.reduce(
								(lowest, reading) => Math.min(lowest, reading.ratio),
								Number.POSITIVE_INFINITY,
							),
							below,
							faint,
						}),
					)
					failures.push(
						...below.map(
							({ subject, foreground, background, ratio }) =>
								`${theme.value} ${destination.id} text ${subject} ${foreground} on ${background} ${ratio.toFixed(2)}`,
						),
						...faint.map(
							({ mark, ratio }) =>
								`${theme.value} ${destination.id} mark ${mark} ${ratio.toFixed(2)}`,
						),
					)
				}
				// Controls under the same pack and mode: the readings straddle each bar, so a reading that
				// ignored the composited surface could not pass both.
				for (const bar of [4.5, 3]) {
					const contrast = buildContrast(bar)
					mount(contrast.root)
					try {
						expect(readPaintedContrast(contrast.refused)).toBeLessThan(bar)
						expect(readPaintedContrast(contrast.accepted)).toBeGreaterThanOrEqual(bar)
					} finally {
						contrast.root.remove()
					}
				}
			}
			expect(failures).toEqual([])
		} finally {
			await parkPointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 300_000)

	it("shows each pack's own focus, never the browser's outline or the heavy solid ring, on every control Tab reaches and every target script focuses on Prices, Sign in, and Buttons in light, dark, and One Half, beside a planted browser outline and a planted heavy ring", async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await stageMedia({ motion: false })
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const failures: string[] = []
			const counts: number[] = []
			for (const theme of FIXED_THEMES) {
				await applyTheme(theme.value)
				for (const packed of [false, true]) {
					await applyPack(packed)
					const look = `${theme.value}${packed ? ' One Half' : ''}`
					for (const destination of RING_DESTINATIONS) {
						location.hash = `#${destination.id}`
						await waitForCondition(
							`${destination.title} arrives`,
							() => document.title === `${destination.title} · ${TITLE}`,
							COMPONENT_WAIT,
						)
						// `paint.test.ts` reads the ring of a slider's thumb, whose style Chromium computes for no script.
						const readings = await readShowcaseRings(`${OVERLAID_CONTROLS}, .form-range`)
						const targets = await readShowcaseTargets()
						expect(readings.length, `${look} ${destination.id}`).toBeGreaterThan(5)
						expect(targets.length, `${look} ${destination.id} targets`).toBeGreaterThan(0)
						counts.push(readings.length + targets.length)
						failures.push(
							...[
								...collectBareFocus(readings),
								...collectHeavyRings(readings),
								...collectBrowserOutlines(readings),
								...targets.filter(({ visible }) => !visible),
								...collectHeavyRings(targets),
								...collectBrowserOutlines(targets),
								...(packed ? collectDarkRings([...readings, ...targets]) : []),
							].map(
								({ name, label, style, width, shadow }) =>
									`${look} ${destination.id} ${name} "${label}" ${style} ${String(width)} ${shadow}`,
							),
						)
					}
					// Control: a button under a planted heavy ring draws the ring the shell leaves out.
					const scope = document.body.appendChild(document.createElement('div'))
					const planted = scope.appendChild(document.createElement('button'))
					planted.className = 'btn btn-primary'
					planted.textContent = 'Planted'
					const release = plantHeavyRing(scope)
					try {
						const readings = await readShowcaseRings()
						expect(
							collectHeavyRings(readings).map(({ label }) => label),
							`${look}`,
						).toEqual(['Planted'])
						expect(collectBareFocus(readings), `${look}`).toEqual([])
						expect(collectBrowserOutlines(readings), `${look}`).toEqual([])
					} finally {
						release()
						scope.remove()
					}
					// Control: a second planted button under a planted browser outline is the collector's only finding.
					const outlined = document.body.appendChild(document.createElement('div'))
					const second = outlined.appendChild(document.createElement('button'))
					second.className = 'btn btn-primary'
					second.textContent = 'Planted outline'
					const releaseOutline = plantBrowserOutline(outlined)
					try {
						const readings = await readShowcaseRings()
						expect(
							collectBrowserOutlines(readings).map(({ label }) => label),
							`${look}`,
						).toEqual(['Planted outline'])
						expect(collectBareFocus(readings), `${look}`).toEqual([])
					} finally {
						releaseOutline()
						outlined.remove()
					}
					// Control: under a planted browser outline every target draws it.
					const releaseTargets = plantBrowserOutline(document.body)
					try {
						const targets = await readShowcaseTargets()
						expect(collectBrowserOutlines(targets), `${look}`).toEqual(targets)
					} finally {
						releaseTargets()
					}
				}
				await applyPack(false)
			}
			console.info(
				'Focus ring sweep',
				JSON.stringify({
					reached: counts.reduce((total, count) => total + count, 0),
					failures: failures.length,
				}),
			)
			expect(failures).toEqual([])
		} finally {
			await parkPointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 600_000)

	it.each([
		['absent', undefined, undefined],
		['default', 'dark', 'default'],
	])(
		'restores the title, a %s data-bs-theme and data-vn-theme, the head, and the body on destroy',
		async (_label, attribute, pack) => {
			const root = document.documentElement
			const title = document.title
			const prior = root.getAttribute('data-bs-theme')
			const priorPack = root.getAttribute('data-vn-theme')
			const style = root.getAttribute('style')
			for (const padding of attribute === 'dark' ? ['17px'] : [])
				root.style.setProperty('scroll-padding-top', padding, 'important')
			document.title = 'Fictional host page'
			root.removeAttribute('data-bs-theme')
			for (const value of attribute === undefined ? [] : [attribute])
				root.setAttribute('data-bs-theme', value)
			root.removeAttribute('data-vn-theme')
			for (const value of pack === undefined ? [] : [pack])
				root.setAttribute('data-vn-theme', value)
			const showcase = new Showcase(document)
			try {
				const before = [
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('data-vn-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]
				showcase.start()
				await clickAccessible('button', attribute === 'dark' ? 'Light' : 'Dark')
				await applyPack('onehalf')
				expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('data-vn-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).not.toStrictEqual(before)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('data-vn-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
				expect(document.title).toBe('Fictional host page')
				expect(root.getAttribute('data-bs-theme')).toBe(attribute ?? null)
				expect(root.getAttribute('data-vn-theme')).toBe(pack ?? null)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('data-vn-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
			} finally {
				await parkPointer()
				showcase.destroy()
				localStorage.removeItem(PACK_STORAGE)
				document.title = title
				root.removeAttribute('data-bs-theme')
				for (const value of prior === null ? [] : [prior]) root.setAttribute('data-bs-theme', value)
				root.removeAttribute('data-vn-theme')
				for (const value of priorPack === null ? [] : [priorPack])
					root.setAttribute('data-vn-theme', value)
				root.removeAttribute('style')
				for (const value of style === null ? [] : [style]) root.setAttribute('style', value)
			}
		},
	)

	it('boots with only the current Contents group open and opens the destination group on every route', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		history.replaceState(null, '', '#buttons')
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			// Components holds Buttons, so it alone stands open on arrival.
			expect(readOpenGroups()).toStrictEqual(['components'])
			const tree = page.getByRole('tree', { name: 'Sections', exact: true })
			// The reader folds Components; a later arrival elsewhere leaves it folded.
			await tree.getByRole('treeitem', { name: 'Components', exact: true }).click()
			expect(readOpenGroups()).toStrictEqual([])
			await openGoTo()
			await page.getByRole('combobox', { name: 'Find a section', exact: true }).fill('Flex')
			await page.getByRole('option', { name: 'Flex', exact: true }).first().click()
			await waitForCondition(
				'Go to reaches Flex',
				() => location.hash === '#flex' && document.title.includes('Flex'),
				COMPONENT_WAIT,
			)
			expect(readOpenGroups()).toStrictEqual(['utilities'])
			location.hash = '#reboot'
			await waitForCondition(
				'the typed hash reaches Reboot',
				() => document.title.includes('Reboot'),
				COMPONENT_WAIT,
			)
			expect(readOpenGroups()).toStrictEqual(['content', 'utilities'])
			history.back()
			await waitForCondition(
				'the back button returns to Flex',
				() => location.hash === '#flex' && document.title.includes('Flex'),
				COMPONENT_WAIT,
			)
			expect(readOpenGroups()).toStrictEqual(['content', 'utilities'])
			await clickContents('Accordion')
			expect(readOpenGroups()).toStrictEqual(['content', 'components', 'utilities'])
			// A query reveals a match inside a collapsed group, and a blank field gives the groups back.
			const field = page.getByRole('searchbox', { name: 'Find a section', exact: true })
			await field.fill('Stylesheets')
			expect(readDestinations().contents).toStrictEqual(['#stylesheets'])
			await field.fill('')
			expect(readOpenGroups()).toStrictEqual(['content', 'components', 'utilities'])
			expect(
				isRendered(requireValue(document.querySelector('#contents-panel a[href="#stylesheets"]'))),
			).toBe(false)
		} finally {
			showcase.destroy()
			history.replaceState(null, '', href)
			await page.viewport(original.width, original.height)
		}
	})

	it('moves focus from the Contents search to the first match on Enter and keeps Clear and the count sentence', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			await showcase.ready
			await openContents()
			const panel = requireValue(document.getElementById('contents-panel'))
			const region = page.getByRole('region', { name: 'Contents', exact: true })
			const field = resolveRendered('searchbox', 'Find a section')
			const results = requireValue(document.getElementById('contents-results'))
			const clear = requireValue(document.getElementById('contents-clear'))
			expect(
				['autocomplete', 'autocapitalize', 'spellcheck', 'enterkeyhint'].map((name) =>
					field.getAttribute(name),
				),
			).toStrictEqual(['off', 'none', 'false', 'next'])
			// Every group arrives collapsed on the Overview, so no section link shows before a query.
			expect(readDestinations().contents).toStrictEqual([])
			// Control: with nothing visible, Enter leaves focus in the field.
			await region
				.getByRole('searchbox', { name: 'Find a section', exact: true })
				.fill('harbor zzz')
			expect(results.textContent).toBe('No matching sections')
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(field)
			await region
				.getByRole('searchbox', { name: 'Find a section', exact: true })
				.fill('Form controls')
			expect(results.textContent).toBe('1 matching section')
			expect(isRendered(clear)).toBe(true)
			await pressKeys('{Enter}')
			const treeHost = requireValue(panel.querySelector<HTMLElement>('[data-vn-tree]'))
			const files = region.getByRole('treeitem', { name: 'Form controls', exact: true }).element()
			expect(document.activeElement).toBe(files)
			expect(createVeneerTree(treeHost).current).toBe(files)
			expect(panel.classList.contains('show')).toBe(true)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the Files heading takes focus and the drawer folds',
				() =>
					document.activeElement?.id === 'form-controls-title' &&
					readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#form-controls')
			await openContents()
			expect(field).toHaveProperty('value', 'Form controls')
			expect(results.textContent).toBe('1 matching section')
			await region.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(document.activeElement).toBe(field)
			expect(field).toHaveProperty('value', '')
			expect(results.textContent).toBe('')
			expect(isRendered(clear)).toBe(false)
			// The cleared field gives back the collapsed groups, with the Forms group the arrival at
			// Form controls opened.
			expect(readDestinations().contents).toStrictEqual(
				SECTIONS.filter((section) => section.group === 'forms').map((section) => `#${section.id}`),
			)
			await pressKeys('{Enter}')
			const first = region.getByRole('treeitem', { name: 'Form controls', exact: true }).element()
			expect(document.activeElement).toBe(first)
			expect(createVeneerTree(treeHost).current).toBe(first)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('opens the real responsive drawer, traps focus, and dismisses it', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			const trigger = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(trigger.classList.contains('active')).toBe(false)
			expect(readStyle(panel, 'visibility')).toBe('hidden')
			expect(() => resolveRendered('treeitem', 'Containers')).toThrow(
				'Interactive target "Containers" is not visible and focus-reachable',
			)
			await openContents()
			expect(trigger.classList.contains('active')).toBe(false)
			expect(panel.getAttribute('role')).toBe('dialog')
			expect(panel.getAttribute('aria-modal')).toBe('true')
			expect(document.body.style.overflow).toBe('hidden')
			expect(collectOverlays()).not.toEqual([])
			expect(countDialogs()).toBe(1)
			expect(document.activeElement).toBe(panel)
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('button', 'Close contents'))
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(panel.contains(document.activeElement)).toBe(true)
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes navigation',
				() => readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(trigger)
			expect(trigger.classList.contains('active')).toBe(false)
			await openContents()
			await clickAccessible('button', 'Close contents')
			await waitForCondition(
				'dismiss closes navigation',
				() => readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(trigger)
		} finally {
			await parkPointer()
			showcase.destroy()
			history.replaceState(null, '', href)
			await page.viewport(original.width, original.height)
		}
	})

	it('follows a drawer link to its section, keeps every shown link clear, and releases the drawer across lg', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			const trigger = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			const panel = requireValue(document.getElementById('contents-panel'))
			await clickContents('Accordion')
			expect(location.hash).toBe('#accordion')
			expect(document.activeElement).toBe(document.getElementById('accordion-title'))
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('link', 'One item open, two closed'))
			// The strip holds one link per top-level figure; the last Tab leaves it for the first trigger.
			const strip = collectFigures(requireValue(document.getElementById('accordion'))).length
			await pressKeys('{Tab}'.repeat(strip))
			expect(document.activeElement).toBe(resolveRendered('button', 'Shipping and delivery'))
			await openContents()
			// The drawer opens with the current row in the view of its list, before any scroll here.
			expect(readContents().current).toBe('inside')
			const shown = [...panel.querySelectorAll('nav a')].filter(
				(link) => link.closest('[hidden]') === null,
			)
			// Only the Components group, which holds the destination, stands open.
			expect(shown.map((link) => link.getAttribute('href'))).toStrictEqual(
				SECTIONS.filter((section) => section.group === 'components').map(
					(section) => `#${section.id}`,
				),
			)
			for (const link of shown) {
				link.scrollIntoView({ block: 'center', behavior: 'instant' })
				const box = link.getBoundingClientRect()
				expect(
					link.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)),
				).toBe(true)
			}
			await page.viewport(1280, 800)
			await waitForCondition(
				'responsive navigation releases modal state',
				() =>
					readStyle(panel, 'position') === 'sticky' &&
					!panel.hasAttribute('aria-modal') &&
					collectOverlays().length === 0 &&
					document.body.style.overflow !== 'hidden',
				COMPONENT_WAIT,
			)
			expect(isRendered(trigger)).toBe(false)
			await page.viewport(390, 844)
			expect(isRendered(trigger)).toBe(true)
			await openContents()
			expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(390)
			await pressKeys('{Escape}')
			await waitForCondition(
				'narrow navigation closes',
				() => readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
		} finally {
			await parkPointer()
			showcase.destroy()
			history.replaceState(null, '', href)
			await page.viewport(original.width, original.height)
		}
	})

	it('restarts a mounted page instead of mounting a second one', async () => {
		const showcase = new Showcase(document)
		const title = document.title
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			showcase.start()
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual([
				'veneer-bootstrap',
				'veneer-styles',
				'veneer-themes',
				'veneer-onehalf',
				'veneer-highcontrast',
			])
			showcase.destroy()
			expect(document.title).toBe(title)
		} finally {
			await parkPointer()
			showcase.destroy()
		}
	})

	it('releases the main-region guard on destroy', () => {
		const showcase = new Showcase(document)
		const href = location.href
		try {
			showcase.start()
			const main = requireValue(document.querySelector('main'))
			fillScreens(main, createScreen, SECTIONS, SCREEN_FAMILIES)
			const link = requireValue(main.querySelector('a[href="#"]'))
			const form = requireValue(main.querySelector('#form-layout form'))
			const events = [
				[link, 'click'],
				[form, 'submit'],
			] as const
			expect(
				events.map(([target, name]) =>
					target.dispatchEvent(new Event(name, { bubbles: true, cancelable: true })),
				),
			).toStrictEqual([false, false])
			showcase.destroy()
			document.body.append(main)
			expect(
				events.map(([target, name]) =>
					target.dispatchEvent(new Event(name, { bubbles: true, cancelable: true })),
				),
			).toStrictEqual([true, true])
			main.remove()
		} finally {
			showcase.destroy()
			history.replaceState(null, '', href)
		}
	})

	it('keeps the mount through a persisted pagehide and destroys it on a later departure', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const main = requireValue(document.querySelector('main#content'))
			const bootstrap = requireValue(document.getElementById('veneer-bootstrap'))
			const styles = requireValue(document.getElementById('veneer-styles'))
			await clickAccessible('button', 'Dark')
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
			expect(main.isConnected).toBe(true)
			expect(bootstrap.parentElement).toBe(document.head)
			expect(styles.parentElement).toBe(document.head)
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
			expect(document.querySelector('main#content')).toBe(main)
			expect(readPerception('Showcase state')).toBe('Dark color mode')
			await clickAccessible('button', 'Light')
			expect(readPerception('Showcase state')).toBe('Light color mode')
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
			expect(main.isConnected).toBe(false)
			expect(bootstrap.isConnected).toBe(false)
			expect(styles.isConnected).toBe(false)
		} finally {
			await parkPointer()
			showcase.destroy()
		}
	})

	it('sets the missing shell destination in the structural label, the reading measure, and one primary beside a neutral action that stack on a phone', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			history.replaceState(null, '', '#unlisted-destination')
			showcase.start()
			const missing = requireValue(document.getElementById('missing'))
			const [label, lead] = missing.querySelectorAll('p')
			expect(label?.className).toBe(
				'd-flex align-items-center gap-2 small text-uppercase fw-semibold font-monospace text-body-secondary mb-2',
			)
			expect(lead?.classList.contains('mw-measure')).toBe(true)
			expect(missing.querySelectorAll('[class*="col-"]')).toHaveLength(0)
			const actions = Array.from(missing.querySelectorAll('.btn'))
			expect(actions.map((action) => [action.textContent, action.className])).toStrictEqual([
				['Overview', 'btn btn-primary'],
				['Reference', 'btn btn-body'],
			])
			expect(new Set(actions.map((action) => action.getBoundingClientRect().width))).toStrictEqual(
				new Set([missing.getBoundingClientRect().width]),
			)
			await page.viewport(1280, 844)
			// Control: from `sm` the actions share one row, and the lead's measure is under its column.
			expect(new Set(actions.map((action) => action.getBoundingClientRect().top)).size).toBe(1)
			expect(Number.parseFloat(readStyle(requireValue(lead), 'max-width'))).toBeLessThan(
				missing.getBoundingClientRect().width,
			)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('leaves root theme attributes and body classes written by another owner intact on destroy', () => {
		const root = document.documentElement
		const showcase = new Showcase(document)
		const peer = new VeneerHold()
		try {
			showcase.start()
			expect(document.body.classList.contains('bg-page')).toBe(true)
			expect(document.body.classList.contains('form-touch')).toBe(true)
			peer.attributes.acquire(root, 'data-vn-theme')
			root.setAttribute('data-vn-theme', 'onehalf')
			document.body.classList.add('text-break')
			showcase.destroy()
			expect(document.body.classList.contains('bg-page')).toBe(false)
			expect(document.body.classList.contains('form-touch')).toBe(false)
			expect(document.body.classList.contains('text-break')).toBe(true)
			expect(root.getAttribute('data-vn-theme')).toBe('onehalf')
			peer.release()
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
		} finally {
			peer.release()
			document.body.classList.remove('text-break')
			showcase.destroy()
		}
	})

	it('writes no banned term in any visible text or accessible name', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			fillScreens(document.body, createScreen, SECTIONS, SCREEN_FAMILIES)
			const copy = collectVisibleCopy(document.body)
			expect(copy.length).toBeGreaterThan(1000)
			expect(
				POLICY_BANNED_TERMS.flatMap((entry) =>
					copy
						.filter((text) => text.search(entry.pattern) !== -1)
						.map((text) => entry.term + ': ' + text),
				),
			).toStrictEqual([])
			expect(
				POLICY_BANNED_TERMS.flatMap((entry) =>
					['Just now']
						.filter((text) => text.search(entry.pattern) !== -1)
						.map((text) => entry.term + ': ' + text),
				),
			).toStrictEqual(['just: Just now'])
		} finally {
			showcase.destroy()
		}
	})
})

describe('shell', () => {
	const viewport = { width: innerWidth, height: innerHeight }

	beforeEach(() => {
		localStorage.removeItem(THEME_STORAGE)
		localStorage.removeItem(PACK_STORAGE)
		history.replaceState(null, '', location.pathname + location.search)
	})
	afterEach(async () => {
		await parkPointer()
		destroyShowcase()
		localStorage.removeItem(THEME_STORAGE)
		await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		await page.viewport(viewport.width, viewport.height)
	})

	it.each(['light', 'dark'] as const)(
		'presses the shell choice in force, paints the mode it resolves to, and stores it from the change event under an emulated %s preference',
		async (preference) => {
			const other = preference === 'light' ? 'dark' : 'light'
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: preference }],
			})
			await buildShowcase()
			const root = document.documentElement
			const words = { light: 'Light color mode', dark: 'Dark color mode' }
			const readings: unknown[] = []
			// System is in force with nothing stored, so its first press changes and stores nothing.
			for (const name of ['System', 'Light', 'Dark', 'System']) {
				await clickAccessible('button', name)
				readings.push([
					Array.from(
						document.querySelectorAll('header [aria-label="Color mode"] button'),
						(button) => [
							button.textContent,
							button.getAttribute('aria-pressed'),
							button.classList.contains('active'),
						],
					).filter(([, pressed, active]) => pressed === 'true' || active === true),
					root.getAttribute('data-bs-theme'),
					localStorage.getItem(THEME_STORAGE),
					readPerception('Showcase state'),
				])
			}
			expect(readings).toStrictEqual([
				[[['System', 'true', true]], preference, null, words[preference]],
				[[['Light', 'true', true]], 'light', 'light', words.light],
				[[['Dark', 'true', true]], 'dark', 'dark', words.dark],
				[[['System', 'true', true]], preference, 'system', words[preference]],
			])
			// Under System the page follows a preference that changes while it stands open.
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: other }],
			})
			await waitForCondition(
				'the page follows the changed preference',
				() => root.getAttribute('data-bs-theme') === other,
				COMPONENT_WAIT,
			)
			expect(readPressed('System')).toBe(true)
			expect(readPerception('Showcase state')).toBe(words[other])
			// Every mode toggle wears the outline of the mode in force, so none keeps the replaced one.
			expect([
				document.querySelectorAll(`header .btn-outline-${preference}`).length,
				document.querySelectorAll(`header .btn-outline-${other}`).length,
			]).toStrictEqual([3, 0])
		},
	)

	it.each([
		['light', 'light', 'Light'],
		['dark', 'dark', 'Dark'],
		['system', 'dark', 'System'],
		['auto', 'dark', 'System'],
		[undefined, 'dark', 'System'],
	] as const)(
		'starts the shell on the stored choice %s in the %s mode with %s pressed under a dark preference',
		async (stored, mode, label) => {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: 'dark' }],
			})
			for (const value of stored === undefined ? [] : [stored])
				localStorage.setItem(THEME_STORAGE, value)
			const showcase = new Showcase(document)
			try {
				showcase.start()
				// `start` returns with the mode painted, so no frame shows another one first.
				expect(document.documentElement.getAttribute('data-bs-theme')).toBe(mode)
				expect(
					Array.from(
						document.querySelectorAll('header [aria-label="Color mode"] [aria-pressed="true"]'),
						(button) => button.textContent,
					),
				).toStrictEqual([label])
				expect(localStorage.getItem(THEME_STORAGE)).toBe(stored ?? null)
			} finally {
				showcase.destroy()
			}
		},
	)

	it.each([
		['highcontrast', 'highcontrast', 'High contrast', highcontrastDerived.light['--vn-page-bg']],
		['onehalf', 'onehalf', 'One Half', derived.light['--vn-page-bg']],
		['unknown-pack', null, 'Default', PAGE_BACKGROUNDS.default.light],
		[undefined, null, 'Default', PAGE_BACKGROUNDS.default.light],
	] as const)(
		'starts the shell on the stored pack %s before the first frame paints',
		async (stored, attribute, label, background) => {
			await sendProtocol('Emulation.setEmulatedMedia', {
				features: [{ name: 'prefers-color-scheme', value: 'light' }],
			})
			await waitForFrame()
			for (const value of stored === undefined ? [] : [stored])
				localStorage.setItem(PACK_STORAGE, value)
			const showcase = new Showcase(document)
			try {
				showcase.start()
				// `start` appends every theme sheet and writes `data-vn-theme` synchronously, so no frame
				// paints in the wrong theme.
				expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe(attribute)
				expect(matchesColor(readStyle(document.body, 'background-color'), background)).toBe(true)
				expect(
					readName(requireValue(document.querySelector('header button.dropdown-toggle'))),
				).toBe(`Theme: ${label}`)
				expect(
					Array.from(
						document.querySelectorAll('header .dropdown-menu button[aria-pressed="true"]'),
						(button) => button.textContent,
					),
				).toStrictEqual([label])
				expect(localStorage.getItem(PACK_STORAGE)).toBe(stored ?? null)
			} finally {
				showcase.destroy()
			}
		},
	)

	it('keeps the shell choice and its memory while the preference changes and the Color modes specimen takes its own', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'dark' }],
		})
		await buildShowcase()
		await clickContents('Color modes')
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-color-scheme', value: 'light' }],
		})
		await waitForCondition(
			'the page follows the changed preference',
			() => document.documentElement.getAttribute('data-bs-theme') === 'light',
			COMPONENT_WAIT,
		)
		const choice = requireValue(document.getElementById('color-modes-choice'))
		await page.elementLocator(choice).getByRole('button', { name: 'Dark', exact: true }).click()
		expect(document.getElementById('color-modes-choice')?.dataset.bsTheme).toBe('dark')
		expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
		expect(localStorage.getItem(THEME_STORAGE)).toBeNull()
		expect(
			document.querySelector('header [aria-label="Color mode"] [aria-pressed="true"]')?.textContent,
		).toBe('System')
		// Control: the header's own press is what stores a choice.
		await page.getByRole('banner').getByRole('button', { name: 'Light', exact: true }).click()
		expect(localStorage.getItem(THEME_STORAGE)).toBe('light')
	})

	it.each([
		['no class', undefined],
		['its own class', 'text-break'],
	])('paints the shell body in the page color and gives back %s on destroy', (_label, authored) => {
		const prior = document.body.getAttribute('class')
		document.body.removeAttribute('class')
		for (const value of authored === undefined ? [] : [authored])
			document.body.setAttribute('class', value)
		const showcase = new Showcase(document)
		try {
			showcase.start()
			expect(document.body.classList.contains('bg-page')).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), PAGE_BACKGROUNDS.default.light),
			).toBe(true)
			showcase.destroy()
			expect(document.body.getAttribute('class')).toBe(authored ?? null)
		} finally {
			showcase.destroy()
			document.body.removeAttribute('class')
			for (const value of prior === null ? [] : [prior]) document.body.setAttribute('class', value)
		}
	})

	it('fits every section, example, and page inside 320 px without a sideways scroll', async () => {
		await stageMedia({ motion: false })
		await page.viewport(320, 800)
		await buildShowcase()
		const wide: string[] = []
		for (const { id } of SECTIONS) {
			location.hash = `#${id}`
			await waitForCondition(
				`the ${id} destination is active`,
				() => document.activeElement?.id === `${id}-title`,
			)
			// A toolbar folds between the route change and the paint that shows it.
			await waitForPaint()
			const { scrollWidth } = document.documentElement
			wide.push(...(scrollWidth > 320 ? [`${id} ${scrollWidth}`] : []))
		}
		expect(wide).toStrictEqual([])
	})

	it('bounds every shell lead and help paragraph by the reading measure and by no column', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		fillScreens(document.body, createScreen, SECTIONS, SCREEN_FAMILIES)
		const sections = GROUPS.flatMap((group) => group.sections)
		const words = new Set([
			...sections.map((section) => section.lead),
			...[...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].map((section) => section.note),
			'This address does not match an example or a reference page.',
		])
		const prose = Array.from(
			document.querySelectorAll<HTMLElement>('main p:not([id^="reference-"] *)'),
		).filter((paragraph) => words.has(paragraph.textContent))
		// Every destination has a lead, each example and page a note, and the missing page one lead.
		expect(prose.length).toBeGreaterThanOrEqual(
			sections.length + EXAMPLE_SECTIONS.length + PAGE_SECTIONS.length + 1,
		)
		expect(
			prose
				.filter((paragraph) => !paragraph.classList.contains('mw-measure'))
				.map((paragraph) => paragraph.textContent),
		).toStrictEqual([])
		expect(prose.filter((paragraph) => paragraph.closest('.row > .col-lg-8') !== null)).toEqual([])
		// Control: the same words without the class run past the measure the class holds.
		await clickContents('Stylesheets')
		const lead = requireValue(document.querySelector<HTMLElement>('#stylesheets > p'))
		const wide = document.createElement('p')
		wide.textContent = lead.textContent.repeat(4)
		lead.after(wide)
		try {
			expect(Number.parseFloat(readStyle(lead, 'max-width'))).toBeLessThan(
				wide.getBoundingClientRect().width,
			)
			expect(lead.getBoundingClientRect().width).toBeLessThanOrEqual(
				Number.parseFloat(readStyle(lead, 'max-width')) + 0.5,
			)
		} finally {
			wide.remove()
		}
	})

	it.each([320, 390, 500, 768, 1280])(
		'starts no shell footer line with a rule, keeps the three facts whole, and spaces Build from its digest at %i px',
		async (width) => {
			const meta = document.createElement('meta')
			meta.name = 'build-id'
			meta.content = 'abcdef0123456789abcdef'
			document.head.append(meta)
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				const facts = Array.from(
					document.querySelectorAll<HTMLElement>('footer:not(section footer) li'),
				)
				expect(facts.map((fact) => fact.innerText.trim())).toStrictEqual([
					expect.stringMatching(/^Bootstrap \d/u),
					expect.stringMatching(/^Bootstrap Icons \d/u),
					'Build abcdef012345',
				])
				const list = requireValue(facts[0]?.parentElement).getBoundingClientRect()
				const rules = Array.from(
					document.querySelectorAll('footer:not(section footer) .vr'),
				).filter(isRendered)
				expect(
					rules.filter((rule) => rule.getBoundingClientRect().left <= list.left + 1),
				).toHaveLength(0)
				const lines = new Set(facts.map((fact) => Math.round(fact.getBoundingClientRect().top)))
				const needed =
					facts.reduce((total, fact) => total + fact.getBoundingClientRect().width, 0) + 32
				// The facts share one line exactly where the column holds them.
				expect([width, lines.size]).toStrictEqual([
					width,
					needed <=
					requireValue(document.querySelector('footer:not(section footer) > div')).clientWidth - 32
						? 1
						: 2,
				])
				expect(document.documentElement.scrollWidth).toBe(width)
			} finally {
				meta.remove()
			}
		},
	)

	it.each([320, 390])(
		'keeps each mode button named on one row of the shell header, over one row of the areas that share its width, at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			const header = requireValue(document.querySelector('header'))
			const buttons = Array.from(header.querySelectorAll('.btn')).filter(isRendered)
			expect(buttons.map((button) => readName(button))).toStrictEqual([
				'Light',
				'Dark',
				'System',
				'Theme: Default',
				'Contents',
			])
			const themeToggle = requireValue(header.querySelector('button.dropdown-toggle'))
			expect(isRendered(requireValue(themeToggle.querySelector('span')))).toBe(false)
			expect(new Set(buttons.map((button) => button.getBoundingClientRect().top)).size).toBe(1)
			const navigation = page
				.getByRole('navigation', { name: 'Primary', exact: true })
				.element()
				.getBoundingClientRect()
			const areas = Array.from(header.querySelectorAll('nav a'))
			expect(areas.map((area) => [area.textContent, isRendered(area)])).toStrictEqual([
				['Overview', true],
				['Examples', true],
				['Pages', true],
				['Reference', true],
			])
			const boxes = areas.map((area) => area.getBoundingClientRect())
			expect(new Set(boxes.map((box) => box.top))).toStrictEqual(new Set([navigation.top]))
			// Each area is a target of 42 px, and the row runs from the first one to the last one.
			expect(new Set(boxes.map((box) => box.height))).toStrictEqual(new Set([42]))
			expect(boxes.at(0)?.left).toBeCloseTo(navigation.left, 0)
			expect(boxes.at(-1)?.right).toBeCloseTo(navigation.right, 0)
			// The brand row is a button's 31 px and the bar's 4 px over it, and the bottom border closes
			// the row of the areas.
			expect(navigation.top).toBe(35)
			expect(header.getBoundingClientRect().height).toBe(35 + navigation.height + 1)
			expect(document.documentElement.scrollWidth).toBe(width)
		},
	)

	it.each([undefined, 'onehalf', 'highcontrast'] as const)(
		'holds the brand, color mode buttons, theme toggle, Go to button, and menu button in one banner row at 320, 390, 768, and 1280 px under pack %s',
		async (pack) => {
			await buildShowcase()
			await applyPack(pack)
			const header = requireValue(document.querySelector('header'))
			const brand = requireValue(header.querySelector('a[href="#overview"]'))
			const themeToggle = requireValue(header.querySelector('button.dropdown-toggle'))
			const label =
				pack === 'onehalf' ? 'One Half' : pack === 'highcontrast' ? 'High contrast' : 'Default'
			const readings = []
			for (const width of [320, 390, 768, 1280]) {
				await page.viewport(width, 844)
				await waitForFrame()
				const buttons = Array.from(header.querySelectorAll('.btn')).filter(isRendered)
				const tops = new Set(
					buttons.map((button) => Math.round(button.getBoundingClientRect().top)),
				)
				const brandBox = brand.getBoundingClientRect()
				const rowTop = requireValue(buttons[0]).getBoundingClientRect().top
				const rowBottom = requireValue(buttons[0]).getBoundingClientRect().bottom
				readings.push({
					width,
					rows: tops.size,
					brandInRow: brandBox.bottom > rowTop && brandBox.top < rowBottom,
					wordShown: isRendered(requireValue(themeToggle.querySelector('span'))),
					toggleName: readName(themeToggle),
					outside: [brand, ...buttons]
						.filter((control) => control.getBoundingClientRect().right > width)
						.map((control) => readName(control)),
					overflow: document.documentElement.scrollWidth > width,
				})
			}
			expect(readings).toStrictEqual([
				{
					width: 320,
					rows: 1,
					brandInRow: true,
					wordShown: false,
					toggleName: `Theme: ${label}`,
					outside: [],
					overflow: false,
				},
				{
					width: 390,
					rows: 1,
					brandInRow: true,
					wordShown: false,
					toggleName: `Theme: ${label}`,
					outside: [],
					overflow: false,
				},
				{
					width: 768,
					rows: 1,
					brandInRow: true,
					wordShown: true,
					toggleName: `Theme: ${label}`,
					outside: [],
					overflow: false,
				},
				{
					width: 1280,
					rows: 1,
					brandInRow: true,
					wordShown: true,
					toggleName: `Theme: ${label}`,
					outside: [],
					overflow: false,
				},
			])
		},
	)

	it('keeps every control of the header inside the page and the areas on one row at each side of each breakpoint', async () => {
		await buildShowcase()
		const header = requireValue(document.querySelector('header'))
		const readings = []
		// A classic scrollbar takes up to 17 px of the window.
		const scrollbar = 17
		header.style.insetInlineEnd = `${scrollbar}px`
		for (const width of [320, 575, 576, 767, 768, 991, 992, 1199, 1200]) {
			await page.viewport(width, 844)
			await waitForFrame()
			const areas = Array.from(header.querySelectorAll('nav a'))
			readings.push({
				width,
				outside: Array.from(header.querySelectorAll('.btn, a:not(.visually-hidden-focusable)'))
					.filter(isRendered)
					.filter((control) => control.getBoundingClientRect().right > width - scrollbar)
					.map((control) => readName(control)),
				rows: new Set(areas.map((area) => area.getBoundingClientRect().top)).size,
			})
		}
		expect(readings.filter(({ outside, rows }) => outside.length > 0 || rows !== 1)).toStrictEqual(
			[],
		)
	})

	it('sets every shell pretitle in the structural label and every shell action but the primary in the neutral button', async () => {
		await buildShowcase()
		const label = [
			'small',
			'text-uppercase',
			'fw-semibold',
			'font-monospace',
			'text-body-secondary',
		]
		const pretitles = document.querySelectorAll(
			'#overview p:has(> .bi-layers-half), #overview-stack-title, [data-workbench-stage] > .mb-4:first-child > p, #reference > p:has(> svg), #missing > p:has(> svg)',
		)
		expect(pretitles.length).toBeGreaterThan(4)
		expect(
			Array.from(pretitles)
				.filter((pretitle) => !label.every((name) => pretitle.classList.contains(name)))
				.map((pretitle) => pretitle.textContent),
		).toStrictEqual([])
		const actions = document.querySelectorAll(
			'header .btn:not([aria-pressed]), #overview .btn:not(.btn-primary), [data-workbench-stage] > .mb-4:first-child .btn, #contents .btn, #missing .btn:not(.btn-primary)',
		)
		expect(actions.length).toBeGreaterThan(4)
		expect(
			Array.from(actions)
				.filter(
					(action) =>
						!action.classList.contains('btn-body') ||
						/btn-(?:outline-|light|secondary)/u.test(action.className),
				)
				.map((action) => action.textContent),
		).toStrictEqual([])
	})

	it('reads no system preference and writes no color mode outside the engine in any shell source', () => {
		const resolution =
			/prefers-color-scheme|matchMedia|setAttribute\(\s*'data-bs-theme'|dataset\.bsTheme\s*=/u
		expect(
			Object.keys(SHELL_SOURCES).map((path) => path.slice('../../../app/browser/'.length)),
		).toStrictEqual(expect.arrayContaining(['Showcase.ts', 'helpers.ts', 'index.html', 'main.ts']))
		expect(
			Object.entries(SHELL_SOURCES)
				.filter(([, source]) => resolution.test(source))
				.map(([path]) => path),
		).toStrictEqual([])
		// Control: each shape the engine replaces is one the pattern finds.
		for (const line of [
			"matchMedia('(prefers-color-scheme: dark)')",
			"root.setAttribute('data-bs-theme', theme)",
			"root.dataset.bsTheme = 'dark'",
		])
			expect(resolution.test(line)).toBe(true)
	})
})

describe('contents.md', () => {
	const viewport = { width: innerWidth, height: innerHeight }
	const matrix = parseMatrix('contents', contentsMatrix)
	const events = [
		...['open', 'close-button', 'escape', 'backdrop'],
		...['choose', 'arrive', 'widen', 'narrow'],
	]
	const acts = ['type', 'clear', 'clear-result', 'choose', 'enter', 'down']

	beforeEach(async () => {
		localStorage.removeItem(THEME_STORAGE)
		localStorage.removeItem(PACK_STORAGE)
		await stageMedia({ motion: false })
		await page.viewport(1280, 860)
		await buildShowcase()
	})
	afterEach(async () => {
		await parkPointer()
		await releaseMedia()
		await resetShowcase(viewport)
		localStorage.removeItem(THEME_STORAGE)
		localStorage.removeItem(PACK_STORAGE)
	})

	it('moves the one panel, its backdrop, and focus on each event as contents.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Panel')
		const subjects = [
			...buildMatrixSubjects({ width: ['phone'], panel: ['closed', 'open'], event: events }),
			...buildMatrixSubjects({ width: ['rail'], panel: ['standing'], event: events }),
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects) {
			await stageContents(String(subject.width), subject.panel === 'open')
			expect(readContents().to).toBe(subject.panel)
			const offered = await driveContents(String(subject.event))
			cases.push({ subject, observed: { offered, ...readContents() } })
		}
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(scanMatrixUnlisted(table, 'width', Object.keys(CONTENTS_WIDTHS))).toStrictEqual([])
		expect(scanMatrixUnlisted(table, 'panel', ['closed', 'open', 'standing'])).toStrictEqual([])
		expect(scanMatrixUnlisted(table, 'event', events)).toStrictEqual([])
		expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
		for (const key of ['offered', 'to', 'focus', 'current', 'backdrop'])
			expect(scanMatrixSilent(table, subjects, key)).toStrictEqual([])
		// Controls: each scanner names one planted fault.
		expect(scanMatrix(appendMatrixConflict(table, 'contents-1', 'to', 'closed'))).not.toHaveLength(
			0,
		)
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'contents-3', 'focus', 'panel'), cases),
		).not.toHaveLength(0)
		expect(scanMatrixUnlisted(table, 'event', ['swipe']).map(({ id }) => id)).toStrictEqual([
			'swipe',
		])
		expect(
			scanMatrixIdle(
				table,
				subjects.filter(({ width }) => width !== 'rail'),
			).map(({ id }) => id),
		).toStrictEqual(['contents-9', 'contents-10', 'contents-11'])
		expect(scanMatrixSilent(dropMatrixRow(table, 'contents-10'), subjects, 'to')).toHaveLength(1)
	}, 120_000)

	it.each(Object.keys(CONTENTS_WIDTHS))(
		'filters, counts, clears, and follows the rows of the list at the %s width as contents.md rules',
		async (width) => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Search')
			const subjects = buildMatrixSubjects({ query: Object.keys(CONTENTS_QUERIES), event: acts })
			const cases: MatrixCase[] = []
			for (const subject of subjects) {
				await stageContents(width, width === 'phone')
				const before = collectContentsRows()
				await typeContents(String(subject.query))
				await driveContentsSearch(String(subject.event))
				cases.push({ subject, observed: readContentsSearch(before) })
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			expect(scanMatrixUnlisted(table, 'query', Object.keys(CONTENTS_QUERIES))).toStrictEqual([])
			expect(scanMatrixUnlisted(table, 'event', acts)).toStrictEqual([])
			expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
			for (const key of ['rows', 'count', 'clear', 'result', 'view', 'lands', 'after'])
				expect(scanMatrixSilent(table, subjects, key)).toStrictEqual([])
			// Controls: a wrong word, an event no row names, and a dropped row are findings.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'contents-17', 'view', 'cut'), cases),
			).toHaveLength(3)
			expect(scanMatrixUnlisted(table, 'event', ['paste'])).toHaveLength(1)
			expect(scanMatrixSilent(dropMatrixRow(table, 'contents-22'), subjects, 'lands')).toHaveLength(
				2,
			)
			expect(
				scanMatrixIdle(
					table,
					subjects.filter(({ query }) => query !== 'empty'),
				).map(({ id }) => id),
			).toStrictEqual(['contents-14', 'contents-15', 'contents-16'])
		},
		120_000,
	)

	it.each(['light', 'dark'])(
		'paints each row alike on a phone and a desktop, in both themes of the %s mode, as contents.md rules',
		async (mode) => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Look')
			const axes = {
				row: ['group', 'destination', 'current'],
				pointer: ['rest', 'hover', 'focus'],
			}
			const looks = buildMatrixSubjects({
				mode: [mode],
				pack: ['default', 'onehalf'],
				width: Object.keys(CONTENTS_WIDTHS),
			})
			const cases: MatrixCase[] = []
			await stageContents('rail', false)
			requireValue(document.querySelector<HTMLElement>(`header button[value="${mode}"]`)).click()
			await waitForPaint()
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe(mode)
			for (const look of looks) {
				const width = String(look.width)
				await stageContents(width, false)
				await applyPack(look.pack === 'onehalf')
				await stageContents(width, width === 'phone')
				for (const { row, pointer } of buildMatrixSubjects(axes))
					cases.push({
						subject: { ...look, row: requireValue(row), pointer: requireValue(pointer) },
						observed: await readContentsLook(String(row), String(pointer)),
					})
				// The Veneer mark reads as a graphic on the pill of its row, current or not.
				const marks = ['a[aria-current] svg', 'a[href="#syntax"] svg'].map((selector) =>
					requireValue(document.querySelector(`#contents-panel ${selector}`)),
				)
				for (const mark of marks) expect(readPaintedContrast(mark)).toBeGreaterThanOrEqual(3)
				cases.push({
					subject: { ...look, row: 'opened', pointer: 'rest' },
					observed: await readContentsLook('opened', 'rest'),
				})
				await typeContents('matched')
				cases.push({
					subject: { ...look, row: 'count', pointer: 'rest' },
					observed: await readContentsLook('count', 'rest'),
				})
			}
			const subjects = cases.map(({ subject }) => subject)
			expect(subjects).toHaveLength(44)
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			expect(scanMatrixUnlisted(table, 'row', [...axes.row, 'opened', 'count'])).toStrictEqual([])
			expect(scanMatrixUnlisted(table, 'pointer', axes.pointer)).toStrictEqual([])
			expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
			for (const key of ['surface', 'ink', 'ring', 'place'])
				expect(scanMatrixSilent(table, subjects, key)).toStrictEqual([])
			// No rule names a width, a mode, or a theme, so no look can differ between them.
			expect(
				table.rows.flatMap((row) =>
					row.checks.filter(({ field }) => ['width', 'mode', 'pack'].includes(field)),
				),
			).toStrictEqual([])
			// Controls: a wrong word, a pointer no row names, a dropped row, and an absent row are findings.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'contents-30', 'ring', 'covered'), cases),
			).toHaveLength(4)
			expect(scanMatrixUnlisted(table, 'pointer', ['press'])).toHaveLength(1)
			expect(scanMatrixSilent(dropMatrixRow(table, 'contents-24'), subjects, 'ink')).toHaveLength(4)
			expect(
				scanMatrixIdle(
					table,
					subjects.filter(({ pointer }) => pointer !== 'hover'),
				).map(({ id }) => id),
			).toStrictEqual(['contents-24', 'contents-27'])
		},
		120_000,
	)

	it('keeps one element, one set of classes, and one set of columns on a phone and a desktop', async () => {
		const panel = requireValue(document.getElementById('contents-panel'))
		const list = requireValue(panel.querySelector('.offcanvas-body'))
		const readings = []
		for (const width of Object.keys(CONTENTS_WIDTHS)) {
			await stageContents(width, width === 'phone')
			expect(document.getElementById('contents-panel')).toBe(panel)
			const edge = panel.getBoundingClientRect().left
			const [title, field, group, link, mark] = [
				'#contents-title',
				'.form-control',
				'[aria-level="1"]',
				'a[aria-current]',
				'a svg',
			].map((selector) => requireValue(panel.querySelector(selector)))
			expect(isRendered(requireValue(title))).toBe(true)
			expect(list.scrollWidth).toBe(list.clientWidth)
			// Every point down the middle of the list belongs to a row, so no press falls between two.
			const { left, width: span } = requireValue(link).getBoundingClientRect()
			const { top } = requireValue(group).getBoundingClientRect()
			const bottom = Math.min(innerHeight, list.getBoundingClientRect().bottom)
			expect(
				Array.from({ length: Math.floor(bottom - top) }, (_, index) =>
					document.elementFromPoint(left + span / 2, top + index)?.closest('[role="treeitem"]'),
				).filter((row) => row === null || row === undefined),
			).toStrictEqual([])
			readings.push({
				classes: Array.from(panel.querySelectorAll('*'), (element) =>
					element.getAttribute('class'),
				),
				starts: [title, field, group, link].map(
					(part) => requireValue(part).getBoundingClientRect().left - edge,
				),
				glyph: readStyle(requireValue(mark), 'width'),
			})
		}
		expect(readings[1]).toStrictEqual(readings[0])
		// The title, the field, and the pills start on one line.
		expect(new Set(requireValue(readings[0]).starts)).toStrictEqual(new Set([16]))
	}, 60_000)

	it('follows a link row on Enter and click, leaves middle and modified actions to the browser, and moves roving focus on arrows as contents.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Link rows')
		const subjects = buildMatrixSubjects({
			input: [...CONTENTS_LINK_INPUTS],
			modifier: [...CONTENTS_LINK_MODIFIERS],
		})
		const cases: MatrixCase[] = []
		for (const subject of subjects) {
			await stageContents('rail', false)
			cases.push({
				subject,
				observed: await driveContentsLink(String(subject.input), String(subject.modifier)),
			})
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(scanMatrixUnlisted(table, 'input', [...CONTENTS_LINK_INPUTS])).toStrictEqual([])
		expect(scanMatrixUnlisted(table, 'modifier', [...CONTENTS_LINK_MODIFIERS])).toStrictEqual([])
		expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
		for (const key of ['default', 'follows', 'active'])
			expect(scanMatrixSilent(table, subjects, key)).toStrictEqual([])
		// Controls: a wrong outcome, an unlisted input, a dropped row, and a filtered axis are findings.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'contents-34', 'follows', 'browser'), cases),
		).toHaveLength(1)
		expect(scanMatrixUnlisted(table, 'input', ['space'])).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(table, 'contents-38'), subjects, 'follows')).toHaveLength(
			5,
		)
		expect(
			scanMatrixIdle(
				table,
				subjects.filter(({ input }) => input !== 'arrow'),
			).map(({ id }) => id),
		).toStrictEqual(['contents-39', 'contents-40'])
	}, 120_000)

	it('keeps every name of the contents on one line in the 320 px drawer and in the 1200 px rail, without sideways scroll', async () => {
		const wrapped: Record<string, readonly string[]> = {}
		const overflow: Record<string, number> = {}
		for (const [label, width, drawer] of [
			['320', 320, true],
			['1200', 1200, false],
		] as const) {
			await stageContents('rail', false)
			await page.viewport(width, 860)
			await waitForFrame()
			const trigger = requireValue(
				document.querySelector<HTMLElement>('button[aria-controls="contents-panel"]'),
			)
			for (const _ of drawer ? [0] : []) {
				await page.elementLocator(trigger).click()
				await waitForCondition(
					'the 320 px drawer opens',
					() => requireValue(document.getElementById('contents-panel')).classList.contains('show'),
					COMPONENT_WAIT,
				)
			}
			const list = requireValue(
				document.querySelector<HTMLElement>('#contents-panel .offcanvas-body'),
			)
			const treeHost = requireValue(
				document.querySelector<HTMLElement>('#contents-panel [data-vn-tree]'),
			)
			const tree = createVeneerTree(treeHost)
			for (const group of treeHost.querySelectorAll<HTMLElement>('[aria-level="1"]'))
				tree.expand(group)
			await waitForFrame()
			wrapped[label] = Array.from(
				treeHost.querySelectorAll<HTMLElement>('[role="treeitem"]'),
			).flatMap((row) => {
				const lines = readLineBoxes(row).length
				return lines > 1 ? [`${row.textContent.trim()} (${lines})`] : []
			})
			overflow[label] = list.scrollWidth - list.clientWidth
			for (const _ of drawer ? [0] : []) {
				await pressKeys('{Escape}')
				await waitForCondition(
					'the 320 px drawer closes',
					() => !requireValue(document.getElementById('contents-panel')).classList.contains('show'),
					COMPONENT_WAIT,
				)
			}
		}
		expect(wrapped).toStrictEqual({ '320': [], '1200': [] })
		expect(overflow).toStrictEqual({ '320': 0, '1200': 0 })
	}, 60_000)

	it.each(Object.keys(CONTENTS_WIDTHS))(
		'hides the Contents Clear button when the search field is empty and shows it when filled at the %s width',
		async (width) => {
			await stageContents(width, width === 'phone')
			const field = requireValue(document.querySelector<HTMLInputElement>('#contents-search'))
			const clear = requireValue(document.querySelector<HTMLButtonElement>('#contents-clear'))
			expect(field.placeholder).not.toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
			await typeContents('matched')
			expect(readStyle(clear, 'visibility')).toBe('visible')
			await driveContentsSearch('clear')
			expect(field.value).toBe('')
			expect(readStyle(clear, 'visibility')).toBe('hidden')
		},
	)
})

describe('Go to', () => {
	it('opens Go to from the header button and Control+K and lands on the chosen destination with its heading focused', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const modal = requireValue(document.getElementById('go-to'))
			const trigger = resolveRendered('button', 'Go to')
			expect(trigger.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			await clickAccessible('button', 'Go to')
			await waitForCondition(
				'Go to opens from its header button with its field focused',
				() =>
					modal.classList.contains('show') &&
					document.activeElement === resolveRendered('combobox', 'Find a section'),
				COMPONENT_WAIT,
			)
			expect(countDialogs('Go to')).toBe(1)
			const field = resolveRendered('combobox', 'Find a section')
			expect(field.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			const everything = readDestinations()
			expect(everything.palette.length).toBeGreaterThan(90)
			expect(everything.palette).toStrictEqual(
				GROUPS.flatMap((group) => group.sections).map((section) => `#${section.id}`),
			)
			expect(everything.palette).toEqual(
				expect.arrayContaining([
					'#keycaps',
					'#flush-controls',
					'#details',
					'#meters',
					'#button-states',
					'#focus-management',
					'#toast-queue',
					'#log-tail',
					'#clear-button',
					'#autocomplete',
					'#tree',
				]),
			)
			expect(field.getAttribute('aria-activedescendant')).toBe(
				modal.querySelector('a[href="#overview"]')?.id,
			)
			await pressKeys('sortable')
			expect(readDestinations().palette).toStrictEqual(['#sortable-list'])
			await pressKeys('{Enter}')
			await waitForCondition(
				'the Sortable list heading takes focus',
				() => document.activeElement?.id === 'sortable-list-title',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#sortable-list')
			expect(document.title).toBe(`Sortable list · ${TITLE}`)
			expect(modal.classList.contains('show')).toBe(false)
			expect(countDialogs('Go to')).toBe(0)
			expect(collectOverlays()).toEqual([])
			await openGoTo()
			expect(field).toHaveProperty('value', '')
			await pressKeys('files')
			expect(readDestinations().palette).toStrictEqual(['#files'])
			await pressKeys('{Enter}')
			await waitForCondition(
				'the Files heading takes focus',
				() => document.activeElement?.id === 'files-title',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#files')
			expect(
				document.querySelector('#contents-panel a[aria-current="location"]')?.getAttribute('href'),
			).toBeUndefined()
			// Control: Escape closes Go to without a destination and returns focus to its button.
			await clickAccessible('button', 'Go to')
			await waitForCondition(
				'Go to opens again from its header button',
				() => document.activeElement === field,
				COMPONENT_WAIT,
			)
			await pressKeys('{Escape}')
			await waitForCondition(
				'Go to closes on Escape',
				() => !modal.classList.contains('show') && readStyle(modal, 'display') === 'none',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(trigger)
			expect(location.hash).toBe('#files')
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('ignores Control+K while the Contents drawer or another dialog is open', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			await showcase.ready
			const modal = requireValue(document.getElementById('go-to'))
			expect(isRendered(requireValue(document.querySelector('[data-bs-target="#go-to"]')))).toBe(
				false,
			)
			await openContents()
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(panel.getAttribute('aria-modal')).toBe('true')
			await pressKeys('{Control>}k{/Control}')
			await waitForFrame()
			await waitForFrame()
			expect(modal.classList.contains('show')).toBe(false)
			expect(countDialogs('Go to')).toBe(0)
			expect(panel.contains(document.activeElement)).toBe(true)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the Contents drawer closes',
				() => readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			await clickContents('Modal')
			await clickAccessible('button', 'Default')
			const archive = requireValue(document.getElementById('modal-live-archive'))
			const dialog = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), archive),
			)
			await waitForCondition(
				'the archive dialog shows',
				() => dialog.phase === 'shown',
				COMPONENT_WAIT,
			)
			await pressKeys('{Control>}k{/Control}')
			await waitForFrame()
			await waitForFrame()
			expect(modal.classList.contains('show')).toBe(false)
			expect(dialog.phase).toBe('shown')
			expect(archive.contains(document.activeElement)).toBe(true)
			await pressKeys('{Escape}')
			await waitForCondition(
				'the archive dialog hides',
				() => dialog.phase === 'hidden',
				COMPONENT_WAIT,
			)
			// Control: with no drawer or dialog open, the same shortcut opens Go to at 390.
			await openGoTo()
			expect(countDialogs('Go to')).toBe(1)
			// The list is long, so it fills the phone, and the footer of keys leaves its room to the list.
			const { dialog: screen, narrow } = readPalette(modal)
			expect([screen, narrow]).toStrictEqual([[0, 0, 390, 844], []])
			expect(requireValue(modal.querySelector('.modal-footer')).checkVisibility()).toBe(false)
			await pressKeys('zq')
			await waitForCondition(
				'the empty list shows the words it speaks',
				() =>
					[...readPalette(modal).rows, readPalette(modal).spoken].join() ===
					'No matching sections,No matching sections',
				COMPONENT_WAIT,
			)
			// The first Escape empties the field, and the second one closes the dialog.
			await pressKeys('{Escape}')
			expect([
				modal.classList.contains('show'),
				requireValue(modal.querySelector('input')).value,
			]).toStrictEqual([true, ''])
			await pressKeys('{Escape}')
			await waitForCondition(
				'Go to closes',
				() => !modal.classList.contains('show'),
				COMPONENT_WAIT,
			)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})
})

describe('workbench styles', () => {
	afterEach(async () => {
		destroyShowcase()
		await releaseMedia()
	})

	it.each(['light', 'dark'])(
		'keeps current example links readable through interaction in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await stageMedia({ motion: false })
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyTheme(theme)
				await clickContents('Prices')
				await parkPointer()
				const link = requireValue(
					document.querySelector<HTMLElement>(
						'[data-workbench-examples] a[aria-current="location"]',
					),
				)
				expect(link.textContent).toBe('Prices')
				await waitForAnimations(link)
				expect(readPaintedContrast(link)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(link)
				await waitForAnimations(link)
				expect(readPaintedContrast(link)).toBeGreaterThanOrEqual(4.5)
				await driveHold(() => link, 'Prices')
				await waitForAnimations(link)
				expect(readPaintedContrast(link)).toBeGreaterThanOrEqual(4.5)
				await releasePointer()
				const idleExample = requireValue(
					document.querySelector<HTMLElement>('[data-workbench-examples] a:not([aria-current])'),
				)
				expect(idleExample.closest('.nav-body')).not.toBeNull()
				expect(idleExample.classList.contains('link-body-emphasis')).toBe(false)
				await parkPointer()
				await waitForAnimations(idleExample)
				expect(readPaintedContrast(idleExample)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(idleExample)
				await waitForAnimations(idleExample)
				expect(readPaintedContrast(idleExample)).toBeGreaterThanOrEqual(4.5)
				await enterPage('Dispatch')
				await parkPointer()
				const currentPage = requireValue(
					document.querySelector<HTMLElement>('[data-workbench-pages] a[aria-current="location"]'),
				)
				await waitForAnimations(currentPage)
				expect(readPaintedContrast(currentPage)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(currentPage)
				await waitForAnimations(currentPage)
				expect(readPaintedContrast(currentPage)).toBeGreaterThanOrEqual(4.5)
				const idlePage = requireValue(
					document.querySelector<HTMLElement>('[data-workbench-pages] a:not([aria-current])'),
				)
				expect(idlePage.closest('.nav-body')).not.toBeNull()
				expect(idlePage.classList.contains('link-body-emphasis')).toBe(false)
				await parkPointer()
				await waitForAnimations(idlePage)
				expect(readPaintedContrast(idlePage)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(idlePage)
				await waitForAnimations(idlePage)
				expect(readPaintedContrast(idlePage)).toBeGreaterThanOrEqual(4.5)
				await clickContents('Containers')
				for (const primary of page
					.getByRole('navigation', { name: 'Primary', exact: true })
					.element()
					.querySelectorAll('a')) {
					expect(readStyle(primary, 'font-weight') === '700').toBe(
						primary.hasAttribute('aria-current'),
					)
				}
				const current = requireValue(
					document.querySelector<HTMLElement>('#contents-panel a[aria-current="location"]'),
				)
				// The current row is a filled pill and reads in the pill's own ink.
				expect(current.getAttribute('role')).toBe('treeitem')
				expect(current.getAttribute('aria-current')).toBe('location')
				await parkPointer()
				// The link's color transition settles before its ink is read.
				await waitForAnimations(current)
				expect(
					matchesColor(
						readStyle(current, 'color'),
						readToken(current, '--bs-nav-pills-link-active-color'),
					),
				).toBe(true)
				expect(readPaintedContrast(current)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(current)
				await waitForAnimations(current)
				expect(readPaintedContrast(current)).toBeGreaterThanOrEqual(4.5)
				await driveHold(() => current, 'Containers')
				await waitForAnimations(current)
				expect(readPaintedContrast(current)).toBeGreaterThanOrEqual(4.5)
				await releasePointer()
				const idle = requireValue(document.querySelector('#contents-panel a:not([aria-current])'))
				expect(idle.hasAttribute('aria-current')).toBe(false)
				// An idle link takes the ink of the nav, so no class of its own names a color.
				expect(idle.closest('.nav-body')).not.toBeNull()
				expect(idle.classList.contains('link-body-emphasis')).toBe(false)
			} finally {
				await releasePointer()
				await page.viewport(original.width, original.height)
			}
		},
	)
})

describe('pages.md', () => {
	const viewport = { width: innerWidth, height: innerHeight }
	const matrix = parseMatrix('pages', pagesMatrix)

	beforeEach(async () => {
		localStorage.removeItem(THEME_STORAGE)
		await stageMedia({ motion: false })
	})
	afterEach(async () => {
		await parkPointer()
		await releaseMedia()
		await resetShowcase(viewport)
		localStorage.removeItem(THEME_STORAGE)
	})

	it.each(PAGE_WIDTHS)(
		'shows each part of a page once, and scrolls the table region alone, at %i px as pages.md rules',
		async (width) => {
			await page.viewport(width, 860)
			await buildShowcase()
			const table = filterMatrixRows(matrix, (row) => row.section === 'One list')
			const cases: MatrixCase[] = []
			for (const { id, title } of PAGE_SECTIONS) {
				await enterPage(title)
				cases.push({ subject: { page: id, width: `${width} px` }, observed: readPageFit() })
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: a second element with the name of the first one is a finding.
			const link = requireValue(document.querySelector('[data-article-bar] a'))
			link.after(link.cloneNode(true))
			const observed = readPageFit()
			expect(observed.repeated).toBe('link "Harborline Engineering"')
			expect(
				scanMatrixCases(table, [{ subject: { page: 'article', width: `${width} px` }, observed }]),
			).not.toHaveLength(0)
		},
		90_000,
	)

	it.each(['light', 'dark'])(
		'says the direction of a change in a word and an icon, and its judgment in a color, in %s mode as pages.md rules',
		async (mode) => {
			await page.viewport(1280, 860)
			await buildShowcase()
			await applyTheme(mode)
			await enterPage('Dispatch')
			const table = filterMatrixRows(matrix, (row) => row.section === 'Figure')
			const subjects = buildMatrixSubjects({ change: Object.keys(FIGURE_SAMPLES), mode: [mode] })
			const cases: MatrixCase[] = []
			for (const subject of subjects) {
				const { period, figure } = requireValue(FIGURE_SAMPLES[String(subject.change)])
				await page.getByRole('combobox', { name: 'Period', exact: true }).selectOptions(period)
				const badge = requireValue(document.querySelector(`[data-dispatch-change="${figure}"]`))
				cases.push({ subject, observed: readTrend(badge) })
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
			// Control: a planted outcome is a finding.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'pages-9', 'role', 'danger'), cases),
			).not.toHaveLength(0)
		},
		90_000,
	)

	it('stands two figures in a row on a phone and four from xl, and keeps an odd last one its width, as pages.md rules', async () => {
		await page.viewport(1280, 860)
		await buildShowcase()
		await enterPage('Dispatch')
		const set = requireValue(document.querySelector('[data-dispatch-metrics]'))
		const table = filterMatrixRows(matrix, (row) => row.section === 'Set')
		const cases: MatrixCase[] = []
		for (const count of [4, 3, 2]) {
			while (set.children.length > count) set.lastElementChild?.remove()
			for (const width of FIGURE_WIDTHS) {
				await page.viewport(width, 860)
				await waitForPaint()
				cases.push({
					subject: { count: String(count), screen: `${width} px` },
					observed: readFigureSet(set, 'Down 12 pts'),
				})
			}
		}
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		expect(
			scanMatrixUnlisted(
				table,
				'screen',
				FIGURE_WIDTHS.map((width) => `${width} px`),
			),
		).toStrictEqual([])
		// Control: the longer unit passes the edge of its card on the narrowest phone.
		await page.viewport(320, 860)
		await waitForPaint()
		expect(readFigureSet(set, 'Down 12 points')).toMatchObject({ whole: 'no' })
	}, 90_000)
})
