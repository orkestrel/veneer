import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import themesSheet from '../../../dist/src/styles/themes/index.css?raw'
import derived from '../../fixtures/styles/one-half.json'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	buildContrast,
	driveHold,
	sendProtocol,
	mount,
	clickAccessible,
	isRendered,
	readName,
	readStates,
	resolveRendered,
	matchesColor,
	parseCSSColor,
	readBackdrop,
	readContrast,
	readPerception,
	readRole,
	readStyle,
	readToken,
	waitForAnimations,
	waitForFrame,
	resolveAccessible,
	pressKeys,
	releasePointer,
	typeAccessible,
} from '@orkestrel/test/browser'
import {
	Registry,
	createBootstrapPlugins,
	createVeneer,
	createModal,
	createModalPlugin,
	createToast,
	createToastPlugin,
	createCarousel,
	createFullscreenPlugin,
	FULLSCREEN_EVENTS,
	MODAL_EVENTS,
	OFFCANVAS_EVENTS,
} from '@src/browser'
import * as browser from '@src/browser'
import { CLASS_NAMES, OVERLAY_ATTRIBUTES, TIP_ATTRIBUTES, TOKEN_NAMES } from '@src/core'
import { afterEach, assert, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	DIALOG_STATUS,
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	GROUPS,
	LAUNCH_PLANS,
	OWNERSHIP,
	PACK_STORAGE,
	PAGE_SECTIONS,
	SEARCH_ATTRIBUTES,
	SECTIONS,
	TITLE,
	PREFERENCES_DATABASE,
	THEMES,
	THEME_STORAGE,
} from '../../../app/browser/constants.js'
import { createExample, createSection } from '../../../app/browser/factories.js'
import { collectFamilies, collectFigures, collectNames } from '../../../app/browser/helpers.js'
import {
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	PACK_LABEL,
	PANE_TERMS,
	applyPack,
	buildShowcase,
	destroyShowcase,
	collectContrastSubjects,
	collectPlaceholderSubjects,
	collectStateMarks,
	collectTextSubjects,
	readPlaceholderContrast,
	fillStorage,
	CONTRAST_LOOKS,
	readFocusRing,
	readMarkContrast,
	readShowcaseRings,
	collectBareFocus,
	collectHeavyRings,
	plantHeavyRing,
	openContents,
	openGoTo,
	clickContents,
	enterExample,
	enterShowcaseRegion,
	readDestinations,
	readOpenGroups,
	readArrivalOffset,
	readStageOverflow,
	enterPage,
	readShellSheets,
	collectAutocompleteFields,
	collectRequiredFields,
	REQUIRED_FIELD_IDS,
	SUMMARY_HOOKS,
	listTrailingSummaries,
	readListboxOptions,
	countDialogs,
	collectOverlays,
	applyTheme,
	readPanelLengths,
	resolveSpecimen,
	Z_INDEX_SELECTORS,
	parkShowcasePointer,
	readOutlineColors,
	settleShowcaseScroll,
	holdPreferenceFixture,
} from '../../setupBrowser.js'
import { Showcase } from '../../../app/browser/Showcase.js'

beforeEach(() => {
	localStorage.removeItem(THEME_STORAGE)
	localStorage.removeItem(PACK_STORAGE)
	history.replaceState(null, '', location.pathname + location.search)
})

describe('Showcase', () => {
	it.each(['overview', 'buttons', 'dispatch'])(
		'leaves native focus alone on a fresh #%s mount',
		async (id) => {
			const showcase = new Showcase(document)
			try {
				history.replaceState(null, '', `#${id}`)
				showcase.start()
				await showcase.ready
				const heading = requireValue(document.getElementById(`${id}-title`))
				expect(document.activeElement).toBe(document.body)
				expect(heading.hasAttribute('tabindex')).toBe(false)
				// Control: the same destination reached by a person focuses its heading.
				await clickContents(
					id === 'overview' ? 'Overview' : id === 'buttons' ? 'Buttons' : 'Dispatch',
				)
				expect(document.activeElement).toBe(heading)
				expect(heading.getAttribute('tabindex')).toBe('-1')
			} finally {
				showcase.destroy()
			}
		},
	)

	it('shows one h1 on every destination and heads the Board with an h2 only beside the Overview opening', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			history.replaceState(null, '', '#overview')
			showcase.start()
			await showcase.ready
			const readHeadings = (): readonly string[] =>
				[...document.querySelectorAll('main h1')]
					.filter((heading) => isRendered(heading))
					.map((heading) => heading.id)
			expect(readHeadings()).toStrictEqual(['overview-title'])
			expect(requireValue(document.getElementById('board-title')).localName).toBe('h2')
			expect(requireValue(document.getElementById('board-title')).className).toBe(
				'fs-3 fw-semibold mb-1',
			)
			// The Board alone is its own page, so its heading is the h1 there.
			await page
				.getByRole('navigation', { name: 'Primary', exact: true })
				.getByRole('link', { name: 'Examples', exact: true })
				.click()
			await waitForCondition(
				'the Board arrival focuses its heading',
				() => document.activeElement?.id === 'board-title' && location.hash === '#board',
				COMPONENT_WAIT,
			)
			expect(readHeadings()).toStrictEqual(['board-title'])
			expect(requireValue(document.getElementById('board-title')).localName).toBe('h1')
			await enterExample('Settings')
			expect(readHeadings()).toStrictEqual(['settings-title'])
			// Back at the Overview, the opening takes the h1 again and the Board returns to an h2.
			await page
				.getByRole('navigation', { name: 'Primary', exact: true })
				.getByRole('link', { name: 'Overview', exact: true })
				.click()
			await waitForCondition(
				'the Overview arrival focuses its heading',
				() => document.activeElement?.id === 'overview-title',
				COMPONENT_WAIT,
			)
			expect(readHeadings()).toStrictEqual(['overview-title'])
			expect(requireValue(document.getElementById('board-title')).localName).toBe('h2')
		} finally {
			showcase.destroy()
			history.replaceState(null, '', location.pathname + location.search)
			await page.viewport(original.width, original.height)
		}
	})

	it('names the close control of every Harborline page toast Close notification', async () => {
		try {
			await buildShowcase()
			const hosts = [
				...document.querySelectorAll(
					'[data-mail-notifications], [data-dispatch-notifications], [data-accounts-notifications]',
				),
			]
			expect(hosts).toHaveLength(3)
			const closes = hosts.map((host) => {
				const template = host.querySelector('template[data-vn-toast]')
				const root = template instanceof HTMLTemplateElement ? template.content : host
				return requireValue(root.querySelector('[data-bs-dismiss="toast"]'))
			})
			expect(closes.map((close) => readName(close))).toStrictEqual([
				'Close notification',
				'Close notification',
				'Close notification',
			])
			// Control: a reference toast names its own toast, so the reading can tell the two apart.
			const reference = requireValue(document.querySelector('#toasts [data-bs-dismiss="toast"]'))
			expect(readName(reference)).not.toBe('Close notification')
		} finally {
			destroyShowcase()
		}
	})

	it.each([
		['board', 'Examples'],
		['dispatch', 'Pages'],
	])(
		'lands a fresh #%s load at its rest clearance behind the browser fragment scroll',
		async (id, carrierName) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			try {
				await page.viewport(390, 844)
				history.replaceState(null, '', `#${id}`)
				showcase.start()
				await showcase.ready
				await settleShowcaseScroll()
				const carrier = page.getByRole('navigation', { name: carrierName, exact: true }).element()
				expect(carrier.getBoundingClientRect().top).toBeCloseTo(72, 1)
				// The browser scrolls to the fragment on its own once the document loads, after the entry
				// script's arrival; the shell arrives again in the frame after `load`.
				requireValue(document.getElementById(id)).scrollIntoView({
					block: 'start',
					behavior: 'instant',
				})
				await waitForFrame()
				expect(carrier.getBoundingClientRect().top).toBeLessThan(72)
				window.dispatchEvent(new Event('load'))
				await waitForCondition(
					'the shell arrives again behind the browser scroll',
					() => Math.abs(carrier.getBoundingClientRect().top - 72) < 1,
					COMPONENT_WAIT,
				)
				expect(document.activeElement).toBe(document.body)
				// Control: a second `load` never fires in a document, and a later explicit scroll stands.
				scrollBy({ top: 120, behavior: 'instant' })
				window.dispatchEvent(new Event('load'))
				await waitForFrame()
				await waitForFrame()
				expect(carrier.getBoundingClientRect().top).toBeLessThan(72)
			} finally {
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('mounts three ordered sheets without app rules or root inline geometry', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			expect(readShellSheets()).toEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
			expect(document.documentElement.hasAttribute('style')).toBe(false)
			const body = requireValue(document.querySelector('[data-workbench-body]'))
			expect(body.classList.contains('mt-5')).toBe(true)
			for (const sheet of [bootstrapSheet, stylesSheet, themesSheet])
				expect(sheet).not.toContain('--workbench')
			for (const element of [document.documentElement, body, page.getByRole('banner').element()]) {
				const style = getComputedStyle(element)
				expect(Array.from(style).filter((name) => name.startsWith('--workbench-'))).toEqual([])
			}
			const control = document.head.appendChild(document.createElement('style'))
			try {
				control.id = 'planted-app-sheet'
				expect(readShellSheets()).toContain('planted-app-sheet')
			} finally {
				control.remove()
			}
		} finally {
			showcase.destroy()
		}
	})

	it('declares autocomplete only on applicable fields across the mounted app', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			const fields = collectAutocompleteFields()
			expect(fields.length).toBeGreaterThan(100)
			expect(
				fields.filter(({ applies, token }) => (applies ? !token : token !== undefined)),
			).toEqual([])
			const credentials = fields.filter(
				({ element }) =>
					element.closest('#sign-in') !== null && element.getAttribute('type') !== 'checkbox',
			)
			expect(credentials.map(({ token }) => token)).toEqual([
				'username',
				'current-password',
				'name',
				'email',
				'new-password',
				'new-password',
			])
			expect(
				fields
					.filter(({ element, applies }) => applies && !element.closest('#sign-in'))
					.map(({ token }) => token),
			).toEqual(expect.arrayContaining(['off']))
			expect(
				fields.filter(
					({ element, applies, token }) =>
						applies && !element.closest('#sign-in, #settings') && token !== 'off',
				),
			).toEqual([])
			for (const id of ['go-to-input', 'mail-compose-to']) {
				const field = fields.find(({ element }) => element.id === id)
				assert.equal(field?.token, 'off', id)
			}
			expect(
				fields
					.filter(({ element, applies }) => applies && element.closest('#settings'))
					.map(({ token }) => token),
			).toEqual(['organization', 'email', 'off', 'off'])
			const control = document.createElement('div')
			control.innerHTML = '<input><input type="checkbox" autocomplete="off">'
			expect(
				collectAutocompleteFields(control).filter(({ applies, token }) =>
					applies ? !token : token !== undefined,
				),
			).toHaveLength(2)
		} finally {
			showcase.destroy()
		}
	})

	it('names every required field with (required) in its label across the mounted app', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			const fields = collectRequiredFields()
			expect(fields.map(({ element }) => element.id)).toEqual(
				expect.arrayContaining([...REQUIRED_FIELD_IDS]),
			)
			expect(
				fields
					.filter(({ marked }) => !marked)
					.map(({ element, label }) => `${element.id}: ${label}`),
			).toEqual([])
			// Control: a planted required field with a bare label is the one field the census reports.
			const planted = document.createElement('input')
			planted.id = 'planted-bare'
			planted.required = true
			page.getByRole('main').element().append(planted)
			try {
				expect(
					collectRequiredFields()
						.filter(({ marked }) => !marked)
						.map(({ element }) => element.id),
				).toEqual(['planted-bare'])
			} finally {
				planted.remove()
			}
		} finally {
			showcase.destroy()
		}
	})

	it('heads every form summary with its icon and check name and leads the fields of its form', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			const headings = SUMMARY_HOOKS.map((hook) => {
				const host = requireValue(document.querySelector<HTMLElement>(`[${hook}]`))
				const heading = requireValue(host.querySelector<HTMLElement>(':scope > h2'))
				return [
					hook,
					heading.classList.contains('fs-6'),
					heading.querySelector('svg.bi-exclamation-octagon') !== null,
					heading.textContent.replaceAll(/\s+/gu, ' ').trim() === host.getAttribute('aria-label'),
					getComputedStyle(heading).display,
				]
			})
			expect(headings).toStrictEqual(SUMMARY_HOOKS.map((hook) => [hook, true, true, true, 'none']))
			expect(listTrailingSummaries(SUMMARY_HOOKS)).toStrictEqual([])
			// Control: a planted form whose summary follows its two fields, so the order reading can fail.
			const planted = document.createElement('form')
			planted.innerHTML =
				'<input id="planted-first" name="first"><input id="planted-second" name="second"><div data-planted-summary></div>'
			document.body.append(planted)
			try {
				expect(listTrailingSummaries(['data-planted-summary'])).toStrictEqual([
					'data-planted-summary follows planted-first',
					'data-planted-summary follows planted-second',
				])
			} finally {
				planted.remove()
			}
		} finally {
			showcase.destroy()
		}
	})

	it('marks exact destinations and containing areas while showing only their switcher', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			for (const [name, id, area] of [
				['Overview', 'overview', 'overview'],
				['Board', 'board', 'board'],
				['Settings', 'settings', 'board'],
				['Dispatch', 'dispatch', 'dispatch'],
				['Mail', 'mail', 'dispatch'],
				['Buttons', 'buttons', 'reference'],
				['Reference', 'reference', 'reference'],
			]) {
				await clickContents(requireValue(name))
				const banner = page.getByRole('navigation', { name: 'Primary', exact: true }).element()
				for (const link of banner.querySelectorAll('a')) {
					const target = link.getAttribute('href')?.slice(1)
					expect(link.getAttribute('aria-current')).toBe(
						target === id ? 'location' : target === area ? 'true' : null,
					)
					expect(link.classList.contains('active')).toBe(target === area)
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
						// The Contents row carries the current mark, and its link is the active pill.
						assert.equal(link.classList.contains('active'), current || inline)
						if (row !== null) {
							assert.equal(row.getAttribute('aria-current'), current ? 'location' : null)
							assert.equal(link.classList.contains('link-body-emphasis'), !current)
							assert.isFalse(link.classList.contains('fw-semibold'))
						}
					}
				}
				expect(document.getElementById('contents')?.classList.contains('d-lg-none')).toBe(
					area !== 'reference',
				)
				expect(page.getByRole('main').element().classList.contains('col-lg-9')).toBe(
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
					'header a.active, nav[aria-label="Examples"] a.active, nav[aria-label="Pages"] a.active',
				),
			).toHaveLength(0)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it.each([1280, 992])(
		'keeps the fixed banner above rail and page layers after scrolling at %i',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			try {
				await page.viewport(width, width === 992 ? 480 : 800)
				showcase.start()
				for (const name of ['Buttons', 'Clearfix', 'Dispatch', 'Article']) {
					await clickContents(name)
					const banner = page.getByRole('banner').element()
					for (const top of [900, document.documentElement.scrollHeight]) {
						scrollTo({ top, behavior: 'instant' })
						await settleShowcaseScroll()
						expect(banner.getBoundingClientRect().top).toBe(0)
						for (const button of [...banner.querySelectorAll('button')].filter(isRendered)) {
							const box = button.getBoundingClientRect()
							expect(
								button.contains(
									document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
								),
							).toBe(true)
						}
						for (const x of [width / 8, (width * 5) / 8])
							expect(banner.contains(document.elementFromPoint(x, 20))).toBe(true)
						// Control: below the banner the main column belongs to the page.
						expect(banner.contains(document.elementFromPoint((width * 5) / 8, 100))).toBe(false)
					}
				}
			} finally {
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each(['offcanvas', 'dropdown', 'modal', 'toast', 'tooltip', 'popover'])(
		'dismisses the page-owned %s before hiding its destination',
		async (family) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			const outside = mount(document.createElement('div'))
			outside.className = 'toast'
			const borrowed = createToast(outside, { dismiss: { automatic: false } })
			try {
				await page.viewport(family === 'offcanvas' ? 390 : 1280, 900)
				showcase.start()
				const destination =
					family === 'modal' ? 'Mail' : family === 'popover' ? 'Article' : 'Dispatch'
				await enterPage(destination)
				const owner = requireValue(document.getElementById(destination.toLowerCase()))
				if (family === 'offcanvas') await clickAccessible('button', 'Views')
				if (family === 'dropdown')
					await page
						.getByRole('navigation', { name: 'Harborline Dispatch', exact: true })
						.getByRole('button', { name: 'Switch to', exact: true })
						.click()
				if (family === 'modal') await clickAccessible('button', 'Compose')
				if (family === 'toast') {
					await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
					await page.getByRole('button', { name: 'Actions for HL-24071', exact: true }).click()
					await page
						.getByRole('row')
						.filter({ has: page.getByRole('rowheader', { name: 'HL-24071', exact: true }) })
						.getByRole('button', { name: 'Mark delivered', exact: true })
						.click()
				}
				if (family === 'tooltip')
					await userEvent.hover(resolveRendered('button', 'About shipments out'))
				if (family === 'popover') await clickAccessible('button', 'Footnote 1')
				const selector =
					family === 'dropdown'
						? '.dropdown-menu.show'
						: family === 'offcanvas'
							? '.offcanvas-lg.show'
							: `.${family}.show`
				await waitForCondition(
					'the page-owned layer opens',
					() => [...document.querySelectorAll(selector)].some(isRendered),
					COMPONENT_WAIT,
				)
				const opened = requireValue([...document.querySelectorAll(selector)].find(isRendered))
				borrowed.show()
				expect(isRendered(owner)).toBe(true)
				if (family === 'modal' || family === 'offcanvas') {
					const refusal = new AbortController()
					let refused = false
					opened.addEventListener(
						family === 'modal' ? MODAL_EVENTS.hide : OFFCANVAS_EVENTS.hide,
						(event) => {
							event.preventDefault()
							refused = true
						},
						{ signal: refusal.signal },
					)
					try {
						location.hash = '#board'
						await waitForCondition(
							'refused page dismissal restores the committed destination',
							() => refused && location.hash === `#${destination.toLowerCase()}`,
							COMPONENT_WAIT,
						)
						assert.isTrue(isRendered(owner))
						assert.isTrue(opened.classList.contains('show'))
					} finally {
						refusal.abort()
					}
				}
				location.hash = '#board'
				await waitForCondition(
					'Board receives focus after departure',
					() => document.activeElement?.id === 'board-title',
					COMPONENT_WAIT,
				)
				expect(opened.isConnected && opened.classList.contains('show')).toBe(false)
				expect(isRendered(owner)).toBe(false)
				expect(
					[
						...document.querySelectorAll(
							'.modal-backdrop, .offcanvas-backdrop, .tooltip, .popover',
						),
					].filter(isRendered),
				).toHaveLength(0)
				// Control: a toast outside this page's ownership survives its departure.
				expect(borrowed.visible).toBe(true)
			} finally {
				await parkShowcasePointer()
				borrowed.destroy()
				outside.remove()
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('retains page session state across destinations and keeps page chrome independent of theme choices', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 900)
			showcase.start()
			await enterPage('Mail')
			await page.getByRole('searchbox', { name: 'Search mail', exact: true }).fill('customs')
			const message = requireValue(
				document.querySelector<HTMLButtonElement>('#mail .list-group button'),
			)
			await clickAccessible('button', readName(message))
			await pressKeys('{Tab}{Tab}')
			expect(readName(requireValue(document.activeElement))).toBe('Reply')
			await pressKeys('{Tab}')
			expect(readName(requireValue(document.activeElement))).toBe('Archive')
			await pressKeys('{Enter}')
			expect(readPerception('Search results')).toContain('No messages')
			await clickContents('Board')
			await enterPage('Mail')
			expect(readPerception('Search results')).toContain('No messages')
			expect(
				page.getByRole('searchbox', { name: 'Search mail', exact: true }).element(),
			).toHaveProperty('value', 'customs')
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Archive', exact: true })
				.click()
			expect(readPerception('Search results')).toContain('1 of 2 messages in Archive')
			await enterPage('Launch')
			const buttons = [
				...requireValue(document.getElementById('launch')).querySelectorAll('button'),
			]
			const classes = buttons.map((button) => button.className)
			for (const theme of ['dark', 'light']) {
				await applyTheme(theme)
				await applyPack(true)
				expect(buttons.map((button) => button.className)).toEqual(classes)
				await applyPack(false)
			}
			const prices = [
				...requireValue(document.getElementById('launch')).querySelectorAll('[data-launch-price]'),
			]
			const monthly = LAUNCH_PLANS.flatMap((plan) =>
				plan.monthly === undefined ? [] : [plan.monthly],
			)
			expect(prices.map((price) => price.textContent)).toEqual(
				monthly.map((amount) => `$${amount}`),
			)
			await clickAccessible('switch', 'Bill annually (two months free)')
			expect(prices.map((price) => price.textContent)).toEqual(
				monthly.map((amount) => `$${Math.round((amount * 10) / 12)}`),
			)
			// Control: returning to monthly restores the undiscounted values.
			await clickAccessible('switch', 'Bill annually (two months free)')
			expect(prices.map((price) => price.textContent)).toEqual(
				monthly.map((amount) => `$${amount}`),
			)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('announces copying beside the matching button through authored Copier outputs', async () => {
		const original = { width: innerWidth, height: innerHeight }
		await page.viewport(1280, 900)
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await enterPage('Dispatch')
			await page.getByRole('tab', { name: 'Shipments', exact: true }).click()
			await page.getByRole('button', { name: 'Actions for HL-24071', exact: true }).click()
			const copy = page.getByRole('button', { name: 'Copy HL-24071', exact: true })
			const output = requireValue(copy.element().nextElementSibling)
			for (const button of document.querySelectorAll<HTMLButtonElement>(
				'[data-dispatch-copy], [data-article-copy], #clipboard-copy button[command="--copy"], #command-palette button[command="--copy"]',
			)) {
				expect(button.id).not.toBe('')
				expect(document.querySelectorAll(`#${CSS.escape(button.id)}`)).toHaveLength(1)
				expect(document.querySelector(`output[for="${CSS.escape(button.id)}"]`)).not.toBeNull()
			}
			const other = requireValue(
				document.querySelector('[data-dispatch-copy][commandfor="dispatch-tracking-HL-24072"]')
					?.nextElementSibling,
			)
			await copy.click()
			await waitForCondition(
				'the copied row reports beside its button',
				() => output.textContent === 'Copied',
			)
			expect(output.textContent).toBe('Copied')
			expect(other.textContent).toBe('')
			await clickContents('Clipboard copy')
			const specimen = requireValue(document.querySelector('#clipboard-copy figure'))
			const button = requireValue(
				specimen.querySelector<HTMLButtonElement>('button[command="--copy"]'),
			)
			await clickAccessible('button', readName(button))
			await waitForCondition(
				'the reference output reports the copy',
				() => specimen.querySelector('output')?.textContent === 'Copied',
			)
			expect(other.textContent).toBe('')
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('keeps the separate Workspace draft mounted through Contents navigation and disposes its markup', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickContents('Workspace')
			expect(location.hash).toBe('#workspace')
			expect(document.title).toBe(`Workspace · ${TITLE}`)
			expect(document.activeElement?.id).toBe('workspace-title')
			const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
			await page
				.getByRole('textbox', { name: 'Document text', exact: true })
				.fill('Mounted Workspace draft')
			await clickContents('Files')
			expect(location.hash).toBe('#files')
			expect(editor.isConnected).toBe(true)
			await clickContents('Workspace')
			expect(page.getByRole('textbox', { name: 'Document text', exact: true }).element()).toBe(
				editor,
			)
			expect(editor).toHaveProperty('value', 'Mounted Workspace draft')
			expect(page.getByRole('button', { name: 'New', exact: true }).element()).toHaveProperty(
				'disabled',
				true,
			)
			await clickAccessible('button', 'Save')
			expect(page.getByRole('button', { name: 'New', exact: true }).element()).toHaveProperty(
				'disabled',
				false,
			)
			showcase.destroy()
			expect(editor.isConnected).toBe(false)
		} finally {
			showcase.destroy()
		}
	})
	it.each(PANE_TERMS)('discovers Files panes through Contents search for %s', async (_query) => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await openGoTo()
			await page.getByRole('combobox', { name: 'Find a section', exact: true }).fill('Files')
			const link = page.getByRole('dialog', { name: 'Go to', exact: true }).getByRole('option', {
				name: 'Files',
				exact: true,
			})
			expect(link.element().getAttribute('href')).toBe('#files')
			await link.click()
			await waitForCondition(
				'Files heading receives focus',
				() => document.activeElement?.id === 'files-title',
			)
			expect(
				document.getElementById('files')?.closest<HTMLElement>('[data-workbench-screen]')?.hidden,
			).toBe(false)
		} finally {
			showcase.destroy()
		}
	})

	it('arrives at an Overview descendant from Board with the same mounted task and header clearance', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				history.replaceState(null, '', '#board')
				showcase.start()
				const board = requireValue(document.getElementById('board'))
				location.hash = '#overview-title'
				await waitForCondition(
					'Overview descendant receives focus',
					() => document.activeElement?.id === 'overview-title',
				)
				expect(location.hash).toBe('#overview-title')
				expect(document.title).toBe(`Overview · ${TITLE}`)
				expect(document.getElementById('overview')?.hidden).toBe(false)
				expect(document.getElementById('board')).toBe(board)
				expect(isRendered(board)).toBe(true)
				expect(
					document.querySelector('header a[aria-current="location"]')?.getAttribute('href'),
				).toBe('#overview')
				await settleShowcaseScroll()
				expect(
					requireValue(document.activeElement).getBoundingClientRect().top,
				).toBeGreaterThanOrEqual(page.getByRole('banner').element().getBoundingClientRect().bottom)
				showcase.destroy()
			}
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('arrives at visible owner headings for closed component descendants without opening them', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				showcase.start()
				for (const id of ['example-modal', 'board-editor', 'collapse-hidden-panel']) {
					const target = requireValue(document.getElementById(id))
					const owner =
						id === 'example-modal'
							? 'live-components'
							: id === 'board-editor'
								? 'board'
								: 'collapse'
					location.hash = `#${id}`
					await waitForCondition(
						'closed descendant falls back to its owner heading',
						() => document.activeElement?.id === `${owner}-title`,
					)
					expect(location.hash).toBe(`#${id}`)
					expect(document.title).toBe(
						`${id === 'example-modal' ? 'JavaScript' : id === 'board-editor' ? 'Board' : 'Collapse'} · ${TITLE}`,
					)
					expect(
						document
							.querySelector(
								`${owner === 'board' ? '[data-workbench-examples]' : '#contents-panel'} a[href="#${owner}"]`,
							)
							?.getAttribute('aria-current'),
					).toBe('location')
					expect(isRendered(target)).toBe(false)
					expect(readStyle(target, 'display')).toBe('none')
					expect(target.hasAttribute('aria-modal')).toBe(false)
					expect(collectOverlays()).toEqual([])
					if (id === 'collapse-hidden-panel')
						assert.include(readStates(resolveRendered('button', 'Delivery details')), 'collapsed')
					await settleShowcaseScroll()
					expect(
						requireValue(document.activeElement).getBoundingClientRect().top,
					).toBeGreaterThanOrEqual(
						page.getByRole('banner').element().getBoundingClientRect().bottom,
					)
				}
				showcase.destroy()
			}
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('uses the same Board from Overview through the wide and narrow example links', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			for (const width of [1280, 390]) {
				await page.viewport(width, 844)
				history.replaceState(null, '', '#overview')
				showcase.start()
				const board = requireValue(document.getElementById('board'))
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Board', exact: true })
					.click()
				await waitForCondition(
					'Board arrives from the visible example link',
					() => document.activeElement?.id === 'board-title',
				)
				expect(location.hash).toBe('#board')
				expect(document.getElementById('board')).toBe(board)
				expect(document.getElementById('overview')?.hidden).toBe(true)
				expect(isRendered(board)).toBe(true)
				for (const name of EXAMPLE_SECTIONS.map(({ title }) => title)) {
					await page
						.getByRole('navigation', { name: 'Examples', exact: true })
						.getByRole('link', { name, exact: true })
						.click()
					await waitForCondition(
						'the example heading receives focus',
						() => document.activeElement?.id === `${name.toLowerCase()}-title`,
					)
					await settleShowcaseScroll()
					const navigation = page
						.getByRole('navigation', { name: 'Examples', exact: true })
						.element()
						.getBoundingClientRect()
					const header = page.getByRole('banner').element().getBoundingClientRect()
					expect(
						navigation.top,
						`${name} navigation clears the header at ${width}`,
					).toBeGreaterThanOrEqual(header.bottom)
					expect(navigation.bottom).toBeLessThanOrEqual(innerHeight)
				}
				showcase.destroy()
			}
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
			expect(() => resolveRendered('button', 'Add card')).toThrow(
				'Interactive target "Add card" is not visible and focus-reachable',
			)
			const inactive = requireValue(
				document.querySelector<HTMLElement>('[data-workbench-screen="board"]'),
			)
			inactive.hidden = false
			try {
				expect(resolveRendered('button', 'Add card')).toBe(
					document.querySelector('#board [data-board-add]'),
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
			).toBe('#live-components')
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
			await clickAccessible('link', 'Go to Overview')
			await waitForCondition(
				'Overview recovers the task',
				() => document.activeElement?.id === 'overview-title',
			)
			expect(document.getElementById('overview')?.hidden).toBe(false)
			expect(isRendered(requireValue(document.getElementById('board')))).toBe(true)
			await clickAccessible('link', 'Try the board')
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
			history.replaceState(null, '', '#live-components')
			showcase.start()
			const host = requireValue(document.getElementById('example-modal'))
			await clickAccessible('button', 'Open dialog')
			const modal = requireValue(new Registry(document).component(createModalPlugin(), host))
			await waitForCondition(
				'the modal settles open',
				() => modal.phase === 'shown',
				COMPONENT_WAIT,
			)
			host.addEventListener(MODAL_EVENTS.hide, (event) => event.preventDefault(), {
				signal: refusal.signal,
			})
			location.hash = '#records'
			await waitForCondition(
				'refusal restores the committed fragment',
				() => location.hash === '#live-components',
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
				MODAL_EVENTS.hide,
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
			location.hash = '#live-components'
			await waitForCondition(
				'the owner returns',
				() => document.activeElement?.id === 'live-components-title',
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
			expect(modal.destroyed).toBe(true)
		} finally {
			lifetime.abort()
			refusal.abort()
			showcase.destroy()
		}
	})

	it('preserves the carousel instance and selection across a departure and return', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickContents('JavaScript')
			const carousel = createCarousel(requireValue(document.getElementById('example-carousel')))
			carousel.select(1)
			await waitForCondition(
				'the real slide settles',
				() => carousel.index === 1 && !carousel.sliding,
			)
			await clickContents('Board')
			expect(carousel.cycling).toBe(false)
			await clickContents('JavaScript')
			expect(createCarousel(carousel.element)).toBe(carousel)
			expect(carousel.index).toBe(1)
		} finally {
			showcase.destroy()
		}
	})

	it('settles acquired fullscreen through its public exit before hiding the destination', async () => {
		const showcase = new Showcase(document)
		const refusal = new AbortController()
		try {
			history.replaceState(null, '', '#fullscreen-toggle')
			showcase.start()
			const host = requireValue(document.getElementById('fullscreen-preview'))
			const fullscreen = requireValue(
				new Registry(document).component(createFullscreenPlugin(), host),
			)
			await clickAccessible('button', 'Fullscreen')
			await waitForCondition('the real browser acquires fullscreen', () => fullscreen.active)
			expect(document.fullscreenElement).toBe(host)
			expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('true')
			host.addEventListener(FULLSCREEN_EVENTS.exit, (event) => event.preventDefault(), {
				signal: refusal.signal,
			})
			location.hash = '#records'
			await waitForCondition(
				'refused fullscreen exit retains its route',
				() => location.hash === '#fullscreen-toggle',
			)
			expect(fullscreen.active).toBe(true)
			expect(isRendered(host)).toBe(true)
			refusal.abort()
			location.hash = '#records'
			await waitForCondition(
				'successful exit admits Records',
				() => document.activeElement?.id === 'records-title',
			)
			expect(fullscreen.active).toBe(false)
			expect(document.fullscreenElement).toBeNull()
			expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('false')
			expect(isRendered(host)).toBe(false)
		} finally {
			refusal.abort()
			if (document.fullscreenElement !== null) await document.exitFullscreen()
			showcase.destroy()
		}
	})

	it('acknowledges a pending captured save while inactive without replacing newer input or stealing focus', async () => {
		const showcase = new Showcase(document)
		history.replaceState(null, '', '#settings')
		showcase.start()
		await showcase.ready
		const block = await holdPreferenceFixture(PREFERENCES_DATABASE)
		try {
			await page
				.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				.fill('navigation@example.com')
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Snapshot A')
			await clickAccessible('button', 'Save')
			await page
				.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
				.fill('Draft B')
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Board', exact: true })
				.click()
			await waitForCondition(
				'Board arrives during the save',
				() => document.activeElement?.id === 'board-title',
			)
			block.release()
			await block.done
			await waitForCondition(
				'the captured receipt is acknowledged',
				() =>
					document
						.querySelector('#settings [data-settings-status]')
						?.textContent?.includes('Newer changes are not saved') === true,
			)
			expect(document.activeElement?.id).toBe('board-title')
			await page
				.getByRole('navigation', { name: 'Examples', exact: true })
				.getByRole('link', { name: 'Settings', exact: true })
				.click()
			await waitForCondition(
				'Settings returns',
				() => document.activeElement?.id === 'settings-title',
			)
			expect(
				requireValue(document.querySelector<HTMLInputElement>('#settings [name=name]')).value,
			).toBe('Draft B')
			// Discard drops the draft, so its first press arms it and the second discards.
			await clickAccessible('button', 'Discard')
			await clickAccessible('button', 'Confirm')
			expect(
				requireValue(document.querySelector<HTMLInputElement>('#settings [name=name]')).value,
			).toBe('Snapshot A')
		} finally {
			block.release()
			await block.done
			showcase.destroy()
		}
	})
	it('holds each z-index panel at half its stage', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickContents('Z-index')
			await applyTheme('dark')
			for (const width of [1280, 390]) {
				await page.viewport(width, 800)
				const figure = resolveSpecimen('Index over source order')
				const readings = readPanelLengths(figure)
				expect([...new Set(readings.map((row) => row.subject))].sort()).toStrictEqual([
					'z-1',
					'z-2',
					'z-3',
				])
				console.info('Z-index', JSON.stringify({ width, readings }))
				expect
					.soft(
						readings.filter((row) => Math.abs(row.actual - row.expected) > 1),
						`${width}`,
					)
					.toStrictEqual([])
				const panels = [...figure.querySelectorAll(Z_INDEX_SELECTORS.panels)]
				const classes = panels.map((panel) => panel.className)
				try {
					for (const panel of panels) {
						panel.classList.remove('col-6')
						panel.classList.add('w-75', 'h-75')
						if (panel.classList.contains('z-2')) {
							panel.classList.remove('bottom-0', 'end-0')
							panel.classList.add('top-50', 'start-50')
						}
					}
					const broken = readPanelLengths(figure).filter(
						(row) => Math.abs(row.actual - row.expected) > 1,
					)
					console.info('Z-index control', JSON.stringify({ width, broken }))
					expect(broken).not.toStrictEqual([])
				} finally {
					for (const [index, panel] of panels.entries())
						panel.className = requireValue(classes[index])
				}
				expect
					.soft(readPanelLengths(figure).filter((row) => Math.abs(row.actual - row.expected) > 1))
					.toStrictEqual([])
			}
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})
	it('keeps every specimen layer under the sticky header at narrow and wide viewports', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		const engine = createVeneer(document, { plugins: [createToastPlugin()] })
		try {
			showcase.start()
			// Short destinations need scroll runway to place each painted layer behind the header.
			const runway = document.createElement('div')
			runway.className = 'min-vh-100'
			document.querySelector('main')?.append(runway)
			const header = requireValue(document.querySelector('header'))
			const body = requireValue(
				document.querySelector('figure[aria-labelledby="tooltips-placements-title"] > .card-body'),
			)
			const tooltip = requireValue(body.querySelector('.tooltip.show.position-relative'))
			for (const width of [390, 1280]) {
				await page.viewport(width, width === 390 ? 844 : 800)
				await clickAccessible('button', 'Light')
				await parkShowcasePointer()
				await waitForFrame()
				const layers = [...document.querySelectorAll('main *')].filter(
					(element) => Number.parseFloat(getComputedStyle(element).zIndex) >= 3,
				)
				expect(layers).toContain(tooltip)
				try {
					for (const removed of [false, true]) {
						if (removed) body.classList.remove('z-0')
						for (const element of removed ? [tooltip] : layers) {
							const screen = element.closest<HTMLElement>('[data-workbench-screen]')
							if (screen !== null && screen.hidden) {
								location.hash = `#${screen.dataset.workbenchScreen}`
								await waitForCondition('the layer destination is visible', () => !screen.hidden)
							}
							// Hidden panels paint nothing; the viewport toast is proved while shown.
							if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
								continue
							if (element.matches('.toast-container.position-fixed')) {
								assert.isNull(element.querySelector('.toast.show'))
								continue
							}
							const message = `${width}: section ${element.closest('section')?.id}, figure ${element.closest('figure')?.getAttribute('aria-labelledby')}, ${element.className}, removed=${removed}`
							element.scrollIntoView({ block: 'start', behavior: 'instant' })
							scrollBy({
								top:
									element.getBoundingClientRect().top - header.getBoundingClientRect().bottom + 8,
								behavior: 'instant',
							})
							await waitForCondition(
								'the layer scrolls under the banner',
								() =>
									Math.min(
										element.getBoundingClientRect().bottom,
										header.getBoundingClientRect().bottom,
										innerHeight,
									) -
										Math.max(
											element.getBoundingClientRect().top,
											header.getBoundingClientRect().top,
											0,
										) >=
									4,
							)
							const box = element.getBoundingClientRect()
							const banner = header.getBoundingClientRect()
							const left = Math.max(box.left, banner.left, 0)
							const right = Math.min(box.right, banner.right, innerWidth)
							const top = Math.max(box.top, banner.top, 0)
							const bottom = Math.min(box.bottom, banner.bottom, innerHeight)
							assert.isAbove(right - left, 0, message)
							assert.isAtLeast(bottom - top, 4, message)
							const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
							assert.isTrue((removed ? tooltip : header).contains(hit), message)
						}
						if (!removed) {
							await clickContents('Toasts')
							await clickAccessible('button', 'Show the upload toast')
							const toast = requireValue(document.getElementById('toasts-live-toast'))
							await waitForCondition(
								'the upload toast finishes opening',
								() =>
									toast.classList.contains('show') &&
									!toast.classList.contains('showing') &&
									toast.getAnimations().length === 0,
								COMPONENT_WAIT,
							)
							const close = requireValue(toast.querySelector('.btn-close'))
							const box = close.getBoundingClientRect()
							assert.isTrue(
								toast.contains(
									document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
								),
								`${width}: the upload toast close control is uncovered`,
							)
							await clickAccessible('button', 'Close the upload toast')
							await waitForCondition(
								'the upload toast closes',
								() => !toast.classList.contains('show'),
								COMPONENT_WAIT,
							)
						}
					}
				} finally {
					body.classList.add('z-0')
				}
			}
		} finally {
			await parkShowcasePointer()
			engine.destroy()
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	}, 60_000)
	it('destroys only its own toasts and preserves a toast registered by the engine first', async () => {
		const showcase = new Showcase(document)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const registry = new Registry(document)
		let main: HTMLElement | undefined
		try {
			showcase.start()
			await clickContents('JavaScript')
			main = requireValue(document.querySelector('main'))
			const element = requireValue(document.getElementById('example-toast'))
			const slot = document.createComment('borrowed toast')
			element.before(slot)
			document.body.append(element)
			element.classList.add('show')
			await clickAccessible('button', 'Dismiss notification')
			const existing = requireValue(registry.component(createToastPlugin(), element))
			slot.replaceWith(element)
			expect(existing.visible).toBe(false)
			await clickAccessible('button', 'Show notification')
			expect(registry.component(createToastPlugin(), element)).toBe(existing)
			expect(existing.visible).toBe(true)
			await clickContents('Toasts')
			await clickAccessible('button', 'Show the upload toast')
			const owned = requireValue(
				registry.component(
					createToastPlugin(),
					requireValue(document.getElementById('toasts-live-toast')),
				),
			)
			await clickAccessible('button', 'Show the upload toast')
			await clickContents('JavaScript')
			showcase.destroy()
			expect(owned.destroyed).toBe(true)
			expect(existing.destroyed).toBe(false)
			document.body.append(main)
			await clickAccessible('button', 'Dismiss notification')
			expect(existing.visible).toBe(false)
			engine.destroy()
			expect(existing.destroyed).toBe(true)
		} finally {
			await parkShowcasePointer()
			engine.destroy()
			showcase.destroy()
			main?.remove()
		}
	})
	it('mounts the page with the Bootstrap, styles, and themes sheets under the light color mode', async () => {
		const showcase = new Showcase(document)
		try {
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			expect(document.getElementById('veneer-styles')).toBeNull()
			expect(document.getElementById('veneer-themes')).toBeNull()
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
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (entry) => entry.id),
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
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
				['Light', 'true', true],
				['Dark', 'false', false],
				['One Half', 'false', false],
			])
			showcase.destroy()
			expect(first.isConnected || second.isConnected || themes.isConnected).toBe(false)
		} finally {
			showcase.destroy()
		}
	})

	it('leaves a host stylesheet in place across color modes and destroy', async () => {
		const host = document.createElement('style')
		host.id = 'host-sheet'
		host.textContent = '.harbor-host { color: inherit; }'
		document.head.append(host)
		const head = Array.from(document.head.childNodes)
		const showcase = new Showcase(document)
		const after = document.createElement('meta')
		try {
			showcase.start()
			document.head.append(after)
			for (const label of ['Dark', 'Light']) {
				await clickAccessible('button', label)
				expect(Array.from(document.head.childNodes).slice(0, head.length)).toStrictEqual(head)
				expect(document.head.lastChild).toBe(after)
				expect(host.textContent).toBe('.harbor-host { color: inherit; }')
			}
			showcase.destroy()
			expect(Array.from(document.head.childNodes)).toStrictEqual([...head, after])
			expect(host.textContent).toBe('.harbor-host { color: inherit; }')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			host.remove()
			after.remove()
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
					document.querySelectorAll('header button[aria-pressed="true"]'),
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

			// Control: the One Half press is what writes them, so their absence above is a reading.
			await clickAccessible('button', 'One Half')
			expect(root.getAttribute('data-vn-theme')).toBe('one-half')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('one-half')
		} finally {
			await parkShowcasePointer()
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
			// Control: Bootstrap's own look paints its own body and brand mark before One Half applies.
			const bootstrap = readStyle(requireValue(document.querySelector(brand)), 'background-color')
			expect(
				matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.light),
			).toBe(true)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--bs-body-bg']),
			).toBe(false)
			expect(matchesColor(bootstrap, derived.light['--bs-primary'])).toBe(false)

			await clickAccessible('button', 'One Half')
			expect(root.getAttribute('data-vn-theme')).toBe('one-half')
			expect(root.getAttribute('data-bs-theme')).toBe('light')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('one-half')
			expect(localStorage.getItem('veneer.workbench.theme')).toBeNull()
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Light', 'One Half'])
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--bs-body-bg']),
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

			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-vn-theme')).toBe('one-half')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('one-half')
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode with the One Half theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark', 'One Half'])
			const dark = [
				readStyle(document.body, 'background-color'),
				readStyle(document.body, 'color'),
				readStyle(requireValue(document.querySelector(brand)), 'background-color'),
			]
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.dark['--bs-body-bg']),
			).toBe(true)
			expect(matchesColor(readStyle(document.body, 'color'), derived.dark['--bs-body-color'])).toBe(
				true,
			)
			expect(
				matchesColor(
					readStyle(requireValue(document.querySelector(brand)), 'background-color'),
					derived.dark['--bs-primary'],
				),
			).toBe(true)

			showcase.destroy()
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
			showcase.start()
			expect(root.getAttribute('data-vn-theme')).toBe('one-half')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode with the One Half theme')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark', 'One Half'])
			expect([
				readStyle(document.body, 'background-color'),
				readStyle(document.body, 'color'),
				readStyle(requireValue(document.querySelector(brand)), 'background-color'),
			]).toStrictEqual(dark)

			await clickAccessible('button', 'One Half')
			expect(root.hasAttribute('data-vn-theme')).toBe(false)
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(localStorage.getItem('veneer.workbench.pack')).toBeNull()
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')
			expect(
				Array.from(document.querySelectorAll(choices), (button) => button.textContent),
			).toStrictEqual(['Dark'])
			expect(
				matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.dark),
			).toBe(true)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
		}
	})

	it('reports a refused memory and keeps the chosen look', async () => {
		const showcase = new Showcase(document)
		const root = document.documentElement
		let keys: readonly string[] = []
		try {
			showcase.start()
			keys = fillStorage(localStorage)
			expect(() => localStorage.setItem('Z', '')).toThrow('exceeded the quota')

			await clickAccessible('button', 'One Half')
			expect(root.getAttribute('data-vn-theme')).toBe('one-half')
			expect(readPerception('Showcase state')).toBe(
				'Light color mode with the One Half theme. This browser could not remember the choice.',
			)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.light['--bs-body-bg']),
			).toBe(true)
			await clickAccessible('button', 'Dark')
			expect(root.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe(
				'Dark color mode with the One Half theme. This browser could not remember the choice.',
			)
			expect(
				matchesColor(readStyle(document.body, 'background-color'), derived.dark['--bs-body-bg']),
			).toBe(true)
			expect(localStorage.getItem('veneer.workbench.pack')).toBeNull()
			expect(localStorage.getItem('veneer.workbench.theme')).toBeNull()

			// Control: with room again, the same presses are remembered and the sentence carries no refusal.
			for (const key of keys) localStorage.removeItem(key)
			keys = []
			await clickAccessible('button', 'Light')
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')
			expect(localStorage.getItem('veneer.workbench.theme')).toBe('light')
			await clickAccessible('button', 'One Half')
			expect(readPerception('Showcase state')).toBe('Light color mode')
			await clickAccessible('button', 'One Half')
			expect(readPerception('Showcase state')).toBe('Light color mode with the One Half theme')
			expect(localStorage.getItem('veneer.workbench.pack')).toBe('one-half')
		} finally {
			for (const key of keys) localStorage.removeItem(key)
			await parkShowcasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
		}
	})

	it('reads every header button at 4.5:1 or more, pressed or not, in both color modes and both themes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			// Between md and lg the banner shows Go to and Contents together.
			await page.viewport(800, 900)
			showcase.start()
			await clickContents('Containers')
			for (const [theme, pack] of [
				['Light', false],
				['Dark', false],
				['Light', true],
				['Dark', true],
			] as const) {
				await clickAccessible('button', theme)
				await applyPack(pack)
				await parkShowcasePointer()
				await waitForCondition(
					'the header buttons finish their color transitions',
					() =>
						Array.from(document.querySelectorAll('header button')).every(
							(button) => button.getAnimations().length === 0,
						),
					COMPONENT_WAIT,
				)
				const readings = Array.from(
					document.querySelectorAll('header button[value]'),
					(button) => ({
						name: button.textContent,
						pressed: button.getAttribute('aria-pressed'),
						foreground: readStyle(button, 'color'),
						background: readStyle(button, 'background-color'),
						ratio: readContrast(button),
					}),
				)
				console.info('Header contrast', JSON.stringify({ theme, pack, readings }))
				expect(readings.map(({ name, pressed }) => [name, pressed])).toStrictEqual([
					['Light', String(theme === 'Light')],
					['Dark', String(theme === 'Dark')],
					[PACK_LABEL, String(pack)],
				])
				expect(readings.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				expect(document.documentElement.getAttribute('data-vn-theme')).toBe(
					pack ? 'one-half' : null,
				)
				const control = requireValue(
					document.querySelector<HTMLButtonElement>('header button[aria-pressed="false"]'),
				)
				const colors = await readOutlineColors(control)
				expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
				expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
				expect(readPerception('Showcase state')).toBe(
					`${theme} color mode${pack ? ' with the One Half theme' : ''}`,
				)
				console.info(
					'Header interaction contrast',
					JSON.stringify({ theme, pack, control: control.textContent, contrast: colors.contrast }),
				)
				for (const button of document.querySelectorAll('header .btn')) {
					expect(button.classList.contains('btn-outline-dark')).toBe(theme === 'Light')
					expect(button.classList.contains('btn-outline-light')).toBe(theme === 'Dark')
					expect(button.classList.contains('text-body-emphasis')).toBe(false)
				}
				const jump = resolveRendered('button', 'Go to')
				const jumping = await readOutlineColors(jump)
				console.info(
					'Go to contrast',
					JSON.stringify({ theme, pack, rest: readContrast(jump), contrast: jumping.contrast }),
				)
				expect(readContrast(jump)).toBeGreaterThanOrEqual(4.5)
				expect(jumping.contrast.hover).toBeGreaterThanOrEqual(4.5)
				expect(jumping.contrast.press).toBeGreaterThanOrEqual(4.5)
				await parkShowcasePointer()
				const summary = requireValue(
					document.querySelector('button[aria-controls="contents-panel"]'),
				)
				await waitForCondition(
					'the folded Contents summary finishes its color transition',
					() => readStates(summary).includes('collapsed') && summary.getAnimations().length === 0,
					COMPONENT_WAIT,
				)
				expect(readContrast(summary)).toBeGreaterThanOrEqual(4.5)
				await openContents()
				await parkShowcasePointer()
				await waitForCondition(
					'the expanded Contents summary finishes its color transition',
					() => readStates(summary).includes('expanded') && summary.getAnimations().length === 0,
					COMPONENT_WAIT,
				)
				expect(readContrast(summary)).toBeGreaterThanOrEqual(4.5)
				const subjects = collectContrastSubjects().map((subject) => ({
					text: subject.textContent,
					foreground: readStyle(subject, 'color'),
					background: readStyle(subject, 'background-color'),
					ratio: readContrast(subject),
				}))
				console.info('Showcase contrast', JSON.stringify({ theme, pack, subjects }))
				expect(subjects.map(({ text }) => text)).toEqual(
					expect.arrayContaining(['Containers', 'Reference', 'Layout', 'Container widths']),
				)
				expect(subjects.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(readContrast(contrast.refused)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
				await clickAccessible('button', 'Close contents')
				await waitForCondition(
					'navigation closes before changing theme',
					() => readStates(summary).includes('collapsed'),
					COMPONENT_WAIT,
				)
			}
		} finally {
			await parkShowcasePointer()
			await releasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 120_000)

	it('reads every example and page text at 4.5:1 and every state mark at 3:1 under One Half in both color modes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const root = requireValue(document.querySelector('[data-workbench]'))
			const failures: string[] = []
			for (const theme of THEMES) {
				await applyTheme(theme.value)
				for (const destination of [
					{ id: 'overview', title: 'Overview' },
					...EXAMPLE_SECTIONS,
					...PAGE_SECTIONS,
				]) {
					location.hash = `#${destination.id}`
					await waitForCondition(
						`${destination.title} arrives`,
						() => document.title === `${destination.title} · ${TITLE}`,
						COMPONENT_WAIT,
					)
					await applyPack(false)
					const stock = new Map(
						collectTextSubjects(root).map((subject) => [subject, readContrast(subject)]),
					)
					await applyPack(true)
					const surface = requireValue(parseCSSColor(readStyle(document.body, 'background-color')))
					const subjects = [
						...collectTextSubjects(root).map((subject) => ({
							subject: `${subject.localName}${subject.id === '' ? '' : `#${subject.id}`}${subject.classList.length === 0 ? '' : `.${[...subject.classList].join('.')}`} "${readName(subject) || subject.textContent.trim().slice(0, 48)}"`,
							foreground: readStyle(subject, 'color'),
							background: `rgba(${readBackdrop(subject, surface).join(', ')})`,
							ratio: readContrast(subject),
							bootstrap: stock.get(subject),
						})),
						// A shown placeholder is text a person sees, painted by its own pseudo-element.
						...collectPlaceholderSubjects(root).map((field) => ({
							subject: `${field.localName}${field.id === '' ? '' : `#${field.id}`} placeholder "${readName(field)}"`,
							foreground: getComputedStyle(field, '::placeholder').color,
							background: `rgba(${readBackdrop(field, surface).join(', ')})`,
							ratio: readPlaceholderContrast(field),
							bootstrap: undefined,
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
							bootstrap: subjects
								.filter(({ bootstrap }) => bootstrap !== undefined && bootstrap < 4.5)
								.map(({ subject, bootstrap }) => ({ subject, bootstrap })),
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
						expect(readContrast(contrast.refused)).toBeLessThan(bar)
						expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(bar)
					} finally {
						contrast.root.remove()
					}
				}
				await applyPack(false)
			}
			expect(failures).toEqual([])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 300_000)

	it("shows Bootstrap's own focus, never the heavy solid ring, on every control Tab reaches on the Overview, every example, and every page in light, dark, and One Half, beside a planted heavy ring", async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const failures: string[] = []
			let reached = 0
			for (const theme of THEMES) {
				await applyTheme(theme.value)
				for (const packed of [false, true]) {
					await applyPack(packed)
					const look = `${theme.value}${packed ? ' One Half' : ''}`
					for (const destination of [
						{ id: 'overview', title: 'Overview' },
						...EXAMPLE_SECTIONS,
						...PAGE_SECTIONS,
					]) {
						location.hash = `#${destination.id}`
						await waitForCondition(
							`${destination.title} arrives`,
							() => document.title === `${destination.title} · ${TITLE}`,
							COMPONENT_WAIT,
						)
						const readings = await readShowcaseRings()
						expect(readings.length, `${look} ${destination.id}`).toBeGreaterThan(5)
						reached += readings.length
						failures.push(
							...[...collectBareFocus(readings), ...collectHeavyRings(readings)].map(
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
					} finally {
						release()
						scope.remove()
					}
				}
				await applyPack(false)
			}
			console.info('Focus ring sweep', JSON.stringify({ reached, failures: failures.length }))
			expect(failures).toEqual([])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 600_000)

	it("draws Bootstrap's focus ring around the focused Contents result pill and inside the tree row in light, dark, and One Half at 1280 and 390 px", async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			for (const width of [1280, 390]) {
				const showcase = new Showcase(document)
				try {
					await page.viewport(width, 844)
					showcase.start()
					await showcase.ready
					for (const look of CONTRAST_LOOKS) {
						await applyTheme(look.mode)
						await applyPack(look.pack)
						// From lg the rail stands beside the Reference only; below it the drawer opens anywhere.
						if (width < 992) await openContents()
						else {
							location.hash = '#reference'
							await waitForCondition(
								'the Reference arrives',
								() => document.title === `Reference · ${TITLE}`,
								COMPONENT_WAIT,
							)
						}
						await typeAccessible('Find a section', 'form controls')
						await pressKeys('{Enter}')
						const result = page
							.getByRole('region', { name: 'Contents', exact: true })
							.getByRole('link', { name: 'Form controls', exact: true })
							.element()
						const label = `${look.name} at ${width}`
						expect(document.activeElement, `${label}`).toBe(result)
						const linked = readFocusRing(result)
						// The arrow keys then move focus to the Forms group row above the result.
						await pressKeys('{ArrowUp}')
						const group = requireValue(document.activeElement)
						expect(readRole(group), `${label}`).toBe('treeitem')
						expect(group.getAttribute('aria-level'), `${label}`).toBe('1')
						// The result is a pill: Bootstrap's own nav-link ring paints 0.25rem around it, and the
						// pill's inset in its row and the rail's end gutter keep that ring inside the scroller,
						// which clips its inline axis.
						const scroller = requireValue(result.closest('.offcanvas-body'))
						const clip = scroller.getBoundingClientRect().left + scroller.clientLeft
						const pill = result.getBoundingClientRect()
						expect(
							[pill.left - 4 >= clip, pill.right + 4 <= clip + scroller.clientWidth],
							`${label}`,
						).toEqual([true, true])
						for (const [control, ring, shadow] of [
							[result, linked, / 0px 0px 0px 4px$/],
							[group, readFocusRing(group), / 0px 0px 0px 4px inset$/],
						] as const) {
							expect(ring.visible, `${label}`).toBe(true)
							// Bootstrap's 0.25rem translucent ring, around the pill and inside the group row, with
							// no outline beside it.
							expect(ring.style, `${label}`).toBe('none')
							expect(ring.shadow, `${label}`).toMatch(shadow)
							expect(
								matchesColor(
									ring.shadow.slice(0, ring.shadow.indexOf(')') + 1),
									readToken(control, '--bs-focus-ring-color'),
								),
								`${label}`,
							).toBe(true)
							expect(collectHeavyRings([ring]), `${label}`).toEqual([])
						}
						await clickAccessible('button', 'Clear')
						if (width < 992) {
							const summary = requireValue(
								document.querySelector('button[aria-controls="contents-panel"]'),
							)
							await clickAccessible('button', 'Close contents')
							await waitForCondition(
								'the drawer closes before the next look',
								() => readStates(summary).includes('collapsed'),
								COMPONENT_WAIT,
							)
						}
					}
				} finally {
					await parkShowcasePointer()
					showcase.destroy()
					localStorage.removeItem(PACK_STORAGE)
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	}, 240_000)

	// Keep the complete census, partitioned by the existing groups as reference sections grow.
	it.each([
		'shell',
		...GROUPS.filter((group) => group.sections.length > 0).map((group) => group.id),
	])(
		'paints every outline button through its contrast scope on hover, press, and active in %s',
		async (group) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			try {
				await page.viewport(414, 896)
				showcase.start()
				const specimens = [
					...document.querySelectorAll<HTMLElement>('main .btn[class*="btn-outline-"]'),
				].filter(
					(button) =>
						([...PAGE_SECTIONS, ...EXAMPLE_SECTIONS, ...SECTIONS].find(
							(section) =>
								section.id ===
								button.closest<HTMLElement>('[data-workbench-screen]')?.dataset.workbenchScreen,
						)?.group ?? 'shell') === group &&
						button.closest('[data-workbench-screen]') !== null &&
						!button.closest('#board, #settings, #records, #workspace') &&
						!button.closest('[data-sign-in-sizer]') &&
						!button.matches(':disabled, .disabled, [aria-disabled="true"], [aria-hidden="true"]') &&
						!button.previousElementSibling?.matches('.btn-check'),
				)
				expect(specimens).not.toContain(document.querySelector('#engine-states .btn.active'))
				const choices =
					group === 'shell'
						? [
								...document.querySelectorAll<HTMLElement>(
									'header [aria-label="Color mode"] button[aria-pressed="false"]',
								),
							]
						: []
				expect(choices).toHaveLength(group === 'shell' ? 1 : 0)
				for (const button of [...specimens, ...choices]) {
					const screen = button.closest<HTMLElement>('[data-workbench-screen]')
					if (screen?.hidden) await enterShowcaseRegion(requireValue(screen.dataset.workbenchTitle))
					const referenceDialog = button.closest<HTMLElement>(
						'[data-workbench-screen] > * .modal[id]',
					)
					const referenceOpener =
						referenceDialog === null
							? null
							: screen?.querySelector<HTMLElement>(
									`[data-bs-toggle="modal"][data-bs-target="#${CSS.escape(referenceDialog.id)}"]`,
								)
					if (referenceOpener && referenceDialog !== null && !isRendered(button)) {
						await page
							.getByRole('button', { name: readName(referenceOpener), exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForAnimations(referenceDialog, COMPONENT_WAIT)
					}
					if (button.closest('[data-accounts-table]') !== null) await page.viewport(1280, 896)
					const pane = button.closest('#dispatch .tab-pane')
					if (pane !== null && !isRendered(pane)) {
						await page
							.getByRole('button', { name: 'Views', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						const tab = requireValue(
							document.getElementById(requireValue(pane.getAttribute('aria-labelledby'))),
						)
						await page
							.getByRole('tab', { name: readName(tab), exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					}
					const filters = button.closest('[data-accounts-filters]') !== null
					if (filters && !isRendered(button))
						await page
							.getByRole('button', { name: 'Filters', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					if (button.matches('[data-dispatch-undo]')) {
						await page
							.getByRole('button', { name: 'Views', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await page
							.getByRole('tab', { name: 'Shipments', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await page
							.getByRole('button', { name: 'Actions for HL-24071', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await page
							.getByRole('region', { name: 'Shipments', exact: true })
							.getByRole('button', { name: 'Mark delivered', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					}
					if (button.matches('[data-mail-undo]')) {
						const message = requireValue(document.querySelector('#mail .list-group button'))
						await clickAccessible('button', readName(message))
						await page
							.getByRole('button', { name: 'Archive', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					}
					if (button.closest('#mail-reader') !== null && !isRendered(button)) {
						const message = requireValue(document.querySelector('#mail .list-group button'))
						await clickAccessible('button', readName(message))
					}
					const dialog = button.closest<HTMLElement>('[data-launch-modal]')
					if (dialog !== null && !isRendered(dialog)) {
						await page
							.getByRole('button', { name: 'Contact sales', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForAnimations(dialog, COMPONENT_WAIT)
					}
					if (button.closest('#accounts-editor') !== null && !isRendered(button))
						await page
							.getByRole('button', { name: 'New', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					if (button.closest('#mail-compose') !== null && !isRendered(button))
						await page
							.getByRole('button', { name: 'Compose', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					if (button.matches('[data-sign-in-signout]')) {
						await page
							.getByRole('button', { name: 'Fill', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await page
							.getByRole('button', { name: 'Sign in', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the sample sign-in exposes Sign out',
							() => isRendered(button),
							COMPONENT_WAIT,
						)
					}
					// An empty state's button renders only while the page's search matches nothing, so the
					// person types a query that matches nothing into that page's search field.
					const empty = button.closest(
						'[data-mail-empty], [data-dispatch-empty], [data-accounts-empty], [data-price-empty]',
					)
					const search =
						empty === null
							? undefined
							: page.getByRole('searchbox', {
									name: empty.matches('[data-mail-empty]')
										? 'Search mail'
										: empty.matches('[data-dispatch-empty]')
											? 'Find shipment'
											: empty.matches('[data-price-empty]')
												? 'Find a product'
												: 'Find account',
									exact: true,
								})
					if (search !== undefined) await search.fill('zz no such record')
					if (button.matches('[command="--follow"]')) {
						const log = page.getByRole('log', { name: 'Dispatch activity', exact: true })
						await clickAccessible('log', 'Dispatch activity')
						await pressKeys('{Control>}{End}{/Control}')
						await waitForCondition(
							'the log reaches its newest entry before measuring Jump',
							() =>
								log.element().scrollHeight - log.element().clientHeight - log.element().scrollTop <=
								1,
							COMPONENT_WAIT,
						)
						await pressKeys('{Control>}{Home}{/Control}')
					}
					await waitForCondition(
						`${screen?.id} ${readName(button)} is ready for outline measurement`,
						() => isRendered(button),
						COMPONENT_WAIT,
					)
					expect(
						isRendered(button),
						`${screen?.id} ${button.outerHTML} rendered (${button.getClientRects().length} rectangles)`,
					).toBe(true)
					const colors = await readOutlineColors(button)
					const scoped =
						button.closest('.contrast-outline') !== null &&
						button.matches(
							'.btn-outline-secondary, .btn-outline-primary, .btn-outline-success, .btn-outline-danger',
						)
					const pressed = scoped ? readStyle(button, '--bs-body-bg').trim() : colors.solid
					expect(matchesColor(colors.hover, scoped ? colors.rest : colors.solid)).toBe(true)
					expect(matchesColor(colors.press, pressed)).toBe(true)
					expect(matchesColor(colors.active, pressed)).toBe(true)
					expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
					expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
					if (dialog !== null) {
						await page.getByRole('button', { name: 'Cancel', exact: true }).click()
						await waitForCondition(
							'the Launch dialog closes',
							() => !isRendered(button),
							COMPONENT_WAIT,
						)
					}
					if (referenceOpener && referenceDialog !== null) {
						const dismissal = requireValue(
							referenceDialog.querySelector<HTMLElement>(
								'button[data-bs-dismiss="modal"]:not(:disabled):not(.disabled)',
							),
						)
						await page
							.getByRole('dialog', { name: readName(referenceDialog), exact: true })
							.getByRole('button', { name: readName(dismissal), exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the reference dialog closes',
							() => !isRendered(button),
							COMPONENT_WAIT,
						)
					}
					if (button.matches('[data-dispatch-undo], [data-mail-undo]'))
						await page
							.getByRole('button', { name: 'Undo', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					if (button.matches('[data-sign-in-signout]'))
						await page
							.getByRole('button', { name: 'Sign out', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
					if (button.closest('#accounts-editor, #mail-compose') !== null) {
						await page
							.getByRole('button', { name: 'Cancel', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the editor closes before the next outline',
							() => !isRendered(button),
							COMPONENT_WAIT,
						)
					}
					if (button.closest('#mail-reader') !== null) {
						await page
							.getByRole('button', { name: 'Close message', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the reader closes before the next outline',
							() => !isRendered(button),
							COMPONENT_WAIT,
						)
					}
					// The measured button clears the query, so the page returns to its records.
					if (search !== undefined) {
						await page
							.getByRole('button', { name: readName(button), exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the empty state clears its query before the next outline',
							() => {
								const field = search.element()
								return (
									!isRendered(button) && field instanceof HTMLInputElement && field.value === ''
								)
							},
							COMPONENT_WAIT,
						)
					}
					if (filters) {
						await page
							.getByRole('button', { name: 'Close filters', exact: true })
							.click({ timeout: COMPONENT_WAIT.budget })
						await waitForCondition(
							'the filters close before the next outline',
							() => !isRendered(button),
							COMPONENT_WAIT,
						)
					}
					if (button.closest('[data-accounts-table]') !== null) await page.viewport(414, 896)
				}
				expect(readPerception('Showcase state')).toBe('Light color mode')
				console.info(
					'Outline states',
					JSON.stringify({
						group,
						width: innerWidth,
						specimens: specimens.length,
						choices: choices.length,
					}),
				)
				await clickContents('Buttons')
				const planted = page
					.getByRole('figure', { name: 'Outline variants', exact: true })
					.getByRole('button', { name: 'Secondary', exact: true })
					.element()
				if (!(planted instanceof HTMLElement)) throw new Error('The outline control is not HTML')
				planted.classList.add('text-body-emphasis')
				try {
					const colors = await readOutlineColors(planted)
					expect([colors.hover, colors.press, colors.active]).toEqual([
						colors.rest,
						colors.rest,
						colors.rest,
					])
					expect(colors.hover).not.toBe(colors.solid)
				} finally {
					planted.classList.remove('text-body-emphasis')
				}
			} finally {
				await parkShowcasePointer()
				await releasePointer()
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
		180_000,
	)

	it.each(THEMES)(
		'reads every Workspace secondary action through its usable state in $label mode',
		async (theme) => {
			const showcase = new Showcase(document)
			try {
				showcase.start()
				await applyTheme(theme.value)
				await enterShowcaseRegion('Workspace')
				const workspace = requireValue(document.getElementById('workspace'))
				const population = new Set(
					workspace.querySelectorAll<HTMLElement>(
						'.btn-outline-secondary, [data-documents-rename], [data-documents-remove], [data-documents-clear], [data-documents-expand]',
					),
				)
				const reached = new Set<HTMLElement>()
				const editor = page.getByRole('textbox', { name: 'Document text', exact: true }).element()
				if (!(editor instanceof HTMLTextAreaElement))
					throw new Error('Document text is not a textarea')
				const search = page
					.getByRole('searchbox', { name: 'Find in saved text', exact: true })
					.element()
				if (!(search instanceof HTMLInputElement))
					throw new Error('Saved-text search is not an input')
				const baseline = editor.value
				const navigation = page.getByRole('group', { name: 'Documents', exact: true }).element()
				if (!(navigation instanceof HTMLElement))
					throw new Error('Documents navigation is not HTML')
				const documents = navigation.innerText
				for (const button of new Set([
					resolveRendered('button', 'Rename'),
					resolveRendered('button', 'Remove'),
					resolveRendered('button', 'Expand'),
					...population,
				])) {
					const label = readName(button)
					const modal = button.closest<HTMLElement>('.modal')
					const dialog =
						modal === null
							? undefined
							: requireValue(
									requireValue(
										document.getElementById(requireValue(modal.getAttribute('aria-labelledby'))),
									).textContent,
								).trim()
					if (label === 'Clear') {
						await page
							.getByRole('searchbox', { name: 'Find in saved text', exact: true })
							.fill('keyboard focus')
						assert.equal(readPerception('Document search results'), '2 documents match saved text')
					}
					if (label === 'Discard') {
						await page
							.getByRole('textbox', { name: 'Document text', exact: true })
							.fill('Outline color draft')
						assert.include(readPerception('Workspace status'), 'Save or Discard')
					}
					if (dialog !== undefined) {
						await clickAccessible('button', dialog.replace(' document', ''))
						await waitForCondition(
							`${dialog} receives focus`,
							() => modal?.contains(document.activeElement) === true,
							COMPONENT_WAIT,
						)
					}
					const name = readName(button)
					const target = resolveRendered('button', name)
					expect(target).toBe(button)
					expect(
						isRendered(target),
						`${theme.label} ${dialog ?? 'Workspace'} ${name} rendered`,
					).toBe(true)
					expect(readStates(target)).not.toContain('disabled')
					const query = search.value
					const draft = editor.value
					const input =
						dialog !== undefined && dialog !== 'Remove document'
							? page
									.getByRole('dialog', { name: dialog, exact: true })
									.getByRole('textbox', { name: 'Document name (required)', exact: true })
									.element()
							: undefined
					if (input !== undefined && !(input instanceof HTMLInputElement))
						throw new Error('Document name is not an input')
					const filename = input?.value
					await parkShowcasePointer()
					await waitForAnimations(target, COMPONENT_WAIT)
					const resting = {
						background: readStyle(target, 'background-color'),
						contrast: readContrast(target),
					}
					expect(resting.contrast).toBeGreaterThanOrEqual(4.5)
					await userEvent.hover(target)
					await waitForAnimations(target, COMPONENT_WAIT)
					const hover = readContrast(target)
					await driveHold(() => target, name)
					await waitForAnimations(target, COMPONENT_WAIT)
					const press = readContrast(target)
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						x: -1,
						y: -1,
						button: 'left',
						buttons: 0,
						clickCount: 1,
					})
					await releasePointer()
					const colors = { contrast: { hover, press } }
					const selected = target.classList.contains('active')
					let active: string
					try {
						target.classList.add('active')
						await waitForAnimations(target, COMPONENT_WAIT)
						active = readStyle(target, 'background-color')
					} finally {
						target.classList.toggle('active', selected)
						await waitForAnimations(target, COMPONENT_WAIT)
					}
					console.info(
						'Workspace outline state',
						JSON.stringify({
							theme: theme.value,
							name,
							dialog,
							colors,
							resting,
							active,
						}),
					)
					expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
					expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
					if (target.classList.contains('btn-secondary'))
						assert.notEqual(active, resting.background, `${name} active background changes`)
					expect(editor).toHaveProperty('value', draft)
					expect(search).toHaveProperty('value', query)
					expect(input?.value).toBe(filename)
					reached.add(target)
					if (name === 'Clear' || name === 'Discard') {
						await clickAccessible('button', name)
						// Discard drops the draft, so its first press arms it and the second discards.
						if (name === 'Discard') await clickAccessible('button', 'Confirm')
					}
					if (dialog !== undefined) {
						const overlay = page.getByRole(
							dialog === 'Remove document' ? 'alertdialog' : 'dialog',
							{
								name: dialog,
								exact: true,
							},
						)
						assert.equal(overlay.element(), modal)
						await overlay.getByRole('button', { name: 'Cancel', exact: true }).click()
						await waitForCondition(
							`${dialog} closes and returns focus`,
							() =>
								modal?.getAttribute('aria-hidden') === 'true' &&
								readName(requireValue(document.activeElement)) === dialog.replace(' document', ''),
							COMPONENT_WAIT,
						)
					}
					expect(editor).toHaveProperty('value', baseline)
					expect(search).toHaveProperty('value', '')
					expect(navigation.innerText).toBe(documents)
				}
				expect(reached).toEqual(population)
				expect(reached).toEqual(
					new Set(
						workspace.querySelectorAll<HTMLElement>(
							'.btn-outline-secondary, [data-documents-rename], [data-documents-remove], [data-documents-clear], [data-documents-expand]',
						),
					),
				)
				expect(navigation.innerText).toBe(documents)
				expect(editor).toHaveProperty('value', baseline)
				expect(editor).toHaveProperty('rows', innerWidth >= 992 ? 14 : 10)
				if (theme.value === 'dark') {
					const control = resolveRendered('button', 'New')
					await parkShowcasePointer()
					await waitForAnimations(control, COMPONENT_WAIT)
					const prior = control.style.cssText
					const background = readStyle(control, 'background-color')
					const contrast = readContrast(control)
					control.style.setProperty('background-color', background, 'important')
					try {
						await userEvent.hover(control)
						await waitForAnimations(control, COMPONENT_WAIT)
						assert.equal(readContrast(control), contrast)
						await driveHold(() => control, 'New')
						await waitForAnimations(control, COMPONENT_WAIT)
						assert.isBelow(readContrast(control), 4.5)
						await sendProtocol('Input.dispatchMouseEvent', {
							type: 'mouseReleased',
							x: -1,
							y: -1,
							button: 'left',
							buttons: 0,
							clickCount: 1,
						})
						await releasePointer()
						console.info(
							'Workspace pinned-background control',
							JSON.stringify({ theme: theme.value, background, contrast }),
						)
					} finally {
						control.style.cssText = prior
					}
				}
				console.info(
					'Workspace outline population',
					JSON.stringify({
						theme: theme.value,
						population: population.size,
						reached: reached.size,
					}),
				)
			} finally {
				await parkShowcasePointer()
				await releasePointer()
				showcase.destroy()
			}
		},
		60_000,
	)

	it.each([
		['absent', undefined, undefined],
		['dark', 'dark', undefined],
		['default', 'dark', 'default'],
	])(
		'restores the title, a %s data-bs-theme and data-vn-theme, the head, and the body on destroy',
		async (_label, attribute, pack) => {
			const root = document.documentElement
			const title = document.title
			const prior = root.getAttribute('data-bs-theme')
			const priorPack = root.getAttribute('data-vn-theme')
			const style = root.getAttribute('style')
			if (attribute === 'dark') root.style.setProperty('scroll-padding-top', '17px', 'important')
			document.title = 'Fictional host page'
			if (attribute === undefined) root.removeAttribute('data-bs-theme')
			else root.setAttribute('data-bs-theme', attribute)
			if (pack === undefined) root.removeAttribute('data-vn-theme')
			else root.setAttribute('data-vn-theme', pack)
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
				await clickAccessible('button', 'One Half')
				expect(root.getAttribute('data-vn-theme')).toBe('one-half')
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
				await parkShowcasePointer()
				showcase.destroy()
				localStorage.removeItem(PACK_STORAGE)
				document.title = title
				if (prior === null) root.removeAttribute('data-bs-theme')
				else root.setAttribute('data-bs-theme', prior)
				if (priorPack === null) root.removeAttribute('data-vn-theme')
				else root.setAttribute('data-vn-theme', priorPack)
				if (style === null) root.removeAttribute('style')
				else root.setAttribute('style', style)
			}
		},
	)

	it('keeps the compact sticky header within its bounds at narrow and wide viewports', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const header = requireValue(document.querySelector('header'))
			const bar = requireValue(header.firstElementChild)
			const brand = requireValue(bar.querySelector('a[href="#overview"]'))
			for (const width of [320, 360, 375, 390, 767, 768, 769, 991, 992, 993, 1280]) {
				await page.viewport(width, width < 576 ? 844 : 800)
				for (const theme of ['Light', 'Dark']) {
					await clickAccessible('button', theme)
					await applyPack(theme === 'Dark')
					await parkShowcasePointer()
					await waitForFrame()
					const box = header.getBoundingClientRect()
					expect(box.height).toBeLessThanOrEqual(innerHeight * 0.3)
					// One row: every rendered banner button, One Half included, shares the Light button's top,
					// and the banner keeps its ruled height, 40px below md and 43px from md.
					const controls = [...header.querySelectorAll('.btn')].filter(isRendered)
					const row = resolveRendered('button', 'Light').getBoundingClientRect()
					const mark = brand.getBoundingClientRect()
					console.info(
						'Header row',
						JSON.stringify({
							width,
							theme,
							pack: theme === 'Dark',
							height: box.height,
							bar: bar.getBoundingClientRect().width,
							brand: [mark.width, mark.top, mark.bottom],
							group: requireValue(
								header.querySelector('[aria-label="Color mode"]')?.parentElement,
							).getBoundingClientRect().width,
							controls: controls.map((control) => [
								control.textContent,
								control.getBoundingClientRect().width,
								control.getBoundingClientRect().top,
							]),
						}),
					)
					expect(controls.map((control) => control.textContent)).toEqual(
						expect.arrayContaining(['Light', 'Dark', PACK_LABEL]),
					)
					// Go to joins the row from md and stays out of it below, so the 390 row keeps its room.
					const jump = requireValue(header.querySelector('[data-bs-target="#go-to"]'))
					expect(isRendered(jump)).toBe(width >= 768)
					expect(controls.includes(requireValue(jump.closest('.btn')))).toBe(width >= 768)
					console.info(
						'Banner widths',
						JSON.stringify({
							width,
							theme,
							bar: [bar.clientWidth, bar.scrollWidth],
							parts: [...bar.children].filter(isRendered).map((part) => {
								const rect = part.getBoundingClientRect()
								return [part.tagName, Math.round(rect.left), Math.round(rect.right)]
							}),
						}),
					)
					expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth)
					expect(
						controls.filter((control) => control.getBoundingClientRect().right > innerWidth),
					).toEqual([])
					expect(
						controls.filter((control) => control.getBoundingClientRect().top !== row.top),
					).toEqual([])
					expect(row.top).toBeLessThan(mark.bottom)
					expect(box.height).toBeCloseTo(width < 768 ? 40 : 43, 0)
					const groups = [...header.querySelectorAll('[role="group"]')]
					expect(groups.length).toBeGreaterThan(0)
					for (const group of groups) {
						const buttons = [...group.querySelectorAll('button')]
						expect(new Set(buttons.map((button) => button.getBoundingClientRect().top)).size).toBe(
							1,
						)
						expect(group.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth)
						expect(group.getBoundingClientRect().left).toBeGreaterThanOrEqual(0)
						for (const button of buttons) {
							const style = getComputedStyle(button)
							expect(button.getBoundingClientRect().height).toBeCloseTo(
								Number.parseFloat(style.lineHeight) +
									Number.parseFloat(style.paddingTop) +
									Number.parseFloat(style.paddingBottom) +
									Number.parseFloat(style.borderTopWidth) +
									Number.parseFloat(style.borderBottomWidth),
								1,
							)
						}
					}
					expect(brand.getBoundingClientRect().right).toBeLessThan(
						requireValue(groups[0]).getBoundingClientRect().left,
					)
					expect({
						position: readStyle(header, 'position'),
						top: readStyle(header, 'top'),
						zIndex: readStyle(header, 'z-index'),
					}).toStrictEqual({ position: 'fixed', top: '0px', zIndex: '1030' })
				}
			}
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			localStorage.removeItem(PACK_STORAGE)
			await page.viewport(original.width, original.height)
		}
	}, 60_000)

	it('discloses Contents groups by keyboard, filters the Tree, and follows a leaf without losing current state', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			await openContents()
			const tree = page.getByRole('tree', { name: 'Sections', exact: true })
			const board = requireValue(tree.element().querySelector('a[href="#engine-states"]'))
			const parent = tree.getByRole('treeitem', { name: 'Getting started', exact: true })
			// The Overview holds no reference section, so the group arrives collapsed.
			expect(parent.element().getAttribute('aria-expanded')).toBe('false')
			expect(isRendered(board)).toBe(false)
			await parent.click()
			expect(parent.element().getAttribute('aria-expanded')).toBe('true')
			expect(isRendered(board)).toBe(true)
			expect(requireValue(board.parentElement).getBoundingClientRect().height).toBeCloseTo(
				board.getBoundingClientRect().height,
				1,
			)
			await parent.click()
			expect(parent.element().getAttribute('aria-expanded')).toBe('false')
			expect(
				isRendered(requireValue(tree.element().querySelector('a[href="#engine-states"]'))),
			).toBe(false)
			await pressKeys('{ArrowRight}{ArrowRight}')
			expect(document.activeElement?.textContent).toBe('Stylesheets')
			// State classes is the seventh row of Getting started.
			await pressKeys('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}')
			expect(document.activeElement?.textContent).toBe('State classes')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the Tree leaf reaches Board',
				() => document.activeElement?.id === 'engine-states-title',
				COMPONENT_WAIT,
			)
			expect(
				document
					.querySelector('#contents-panel [role="treeitem"][aria-current="location"] a')
					?.getAttribute('href'),
			).toBe('#engine-states')
			await openContents()
			await page
				.getByRole('searchbox', { name: 'Find a section', exact: true })
				.fill('state classes')
			expect(readDestinations().contents).toEqual(['#engine-states'])
			await pressKeys('{Enter}{ArrowLeft}')
			expect(document.activeElement?.textContent?.trim()).toBe('Getting started')
			await parent.click()
			await pressKeys('{ArrowRight}')
			expect(readDestinations().contents).toEqual(['#engine-states'])
			await page
				.getByRole('region', { name: 'Contents', exact: true })
				.getByRole('button', { name: 'Clear', exact: true })
				.click()
			expect(document.activeElement?.id).toBe('contents-search')
			expect(tree.element().querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
			// The cleared field gives the groups back as they stood before the query: Getting started,
			// which the reader opened and the arrival keeps open, and no other.
			expect(readDestinations().contents).toStrictEqual(
				SECTIONS.filter((section) => section.group === 'getting-started').map(
					(section) => `#${section.id}`,
				),
			)
			expect(
				document.querySelectorAll('#contents-panel [role="treeitem"][aria-current="location"]'),
			).toHaveLength(1)
		} finally {
			showcase.destroy()
		}
	})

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

	it('filters local navigation, reports no results, clears search, and marks the destination', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await showcase.ready
			await openContents()
			await page
				.getByRole('searchbox', { name: 'Find a section', exact: true })
				.fill('no matching section')
			expect(document.getElementById('contents-results')?.textContent).toContain(
				'No matching sections',
			)
			await page
				.getByRole('region', { name: 'Contents', exact: true })
				.getByRole('button', { name: 'Clear', exact: true })
				.click()
			expect(document.activeElement?.id).toBe('contents-search')
			await page
				.getByRole('searchbox', { name: 'Find a section', exact: true })
				.fill('Keyboard hints')
			expect(document.getElementById('contents-results')?.textContent).toBe('1 matching section')
			await page
				.getByRole('region', { name: 'Contents', exact: true })
				.getByRole('link', { name: 'Keyboard hints', exact: true })
				.click()
			await waitForCondition(
				'Board is the current destination',
				() =>
					document
						.querySelector('#contents-panel a[aria-current="location"]')
						?.getAttribute('href') === '#keyboard-hints',
			)
			expect(document.querySelector('#keyboard-hints kbd')).not.toBeNull()
		} finally {
			showcase.destroy()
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
			await typeAccessible('Find a section', 'harbor zzz')
			expect(results.textContent).toBe(
				'No matching sections. Clear your search to see all sections.',
			)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(field)
			await typeAccessible('Find a section', 'Form controls')
			expect(results.textContent).toBe('1 matching section')
			expect(isRendered(clear)).toBe(true)
			await pressKeys('{Enter}')
			const files = region.getByRole('link', { name: 'Form controls', exact: true }).element()
			expect(document.activeElement).toBe(files)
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
			expect(clear.hidden).toBe(true)
			// The cleared field gives back the collapsed groups, with the Forms group the arrival at
			// Form controls opened.
			expect(readDestinations().contents).toStrictEqual(
				SECTIONS.filter((section) => section.group === 'forms').map((section) => `#${section.id}`),
			)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(
				region.getByRole('link', { name: 'Form controls', exact: true }).element(),
			)
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('opens the real responsive drawer, traps focus, dismisses it, and releases it across lg', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			const trigger = requireValue(document.querySelector('button[aria-controls="contents-panel"]'))
			const panel = requireValue(document.getElementById('contents-panel'))
			expect(readStates(trigger)).toContain('collapsed')
			expect(readStyle(panel, 'visibility')).toBe('hidden')
			expect(() => resolveRendered('link', 'Containers')).toThrow(
				'Interactive target "Containers" is not visible and focus-reachable',
			)
			await openContents()
			expect(readStates(trigger)).toContain('expanded')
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
			expect(readStates(trigger)).toContain('collapsed')
			await openContents()
			await clickAccessible('button', 'Close contents')
			await waitForCondition(
				'dismiss closes navigation',
				() => readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			expect(document.activeElement).toBe(trigger)
			await clickContents('Accordion')
			expect(location.hash).toBe('#accordion')
			expect(document.activeElement).toBe(document.getElementById('accordion-title'))
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('link', 'One item open, two closed'))
			await pressKeys('{Tab}{Tab}{Tab}')
			expect(document.activeElement).toBe(resolveRendered('button', 'Shipping and delivery'))
			for (const name of ['Tooltips', 'Popovers']) {
				await clickContents(name)
				await openContents()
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
			}
			for (const width of [992, 993, 1280]) {
				await page.viewport(width, 800)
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
			}
			for (const width of [991, 390, 320]) {
				await page.viewport(width, 844)
				expect(isRendered(trigger)).toBe(true)
				await openContents()
				expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(width)
				await pressKeys('{Escape}')
				await waitForCondition(
					'narrow navigation closes',
					() => readStyle(panel, 'visibility') === 'hidden',
					COMPONENT_WAIT,
				)
			}
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			history.replaceState(null, '', href)
			await page.viewport(original.width, original.height)
		}
	})

	it('lands example, page, and reference carriers at their rest clearance after a viewport resize', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			showcase.start()
			// 375, 360, and 320 read the banner's one row below sm, where a second row would sit over
			// the 72px rest offset.
			for (const width of [1280, 390, 375, 360, 320]) {
				await page.viewport(width, 844)
				for (const name of ['Board', 'Dispatch', 'Containers', 'Sortable list']) {
					await clickContents(name)
					const heading = requireValue(document.activeElement)
					const carrier =
						name === 'Board' || name === 'Dispatch'
							? page
									.getByRole('navigation', {
										name: name === 'Board' ? 'Examples' : 'Pages',
										exact: true,
									})
									.element()
							: requireValue(heading.closest('[data-workbench-screen]'))
					expect(await readArrivalOffset(carrier)).toBeCloseTo(72, 1)
					expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(72)
					expect(readStageOverflow(page.getByRole('main').element())).toBe(0)
					expect(document.documentElement.hasAttribute('style')).toBe(false)
					// Control: an explicit page scroll moves the carrier away from its arrival offset.
					scrollBy({ top: 120, behavior: 'instant' })
					expect(await readArrivalOffset(carrier)).toBeLessThan(72)
				}
			}
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	}, 60_000)

	it('ignores a click on the header of a destroyed mount, also after a second start', async () => {
		const showcase = new Showcase(document)
		const prior = document.documentElement.getAttribute('data-bs-theme')
		try {
			showcase.start()
			const stale = requireValue(
				Array.from(document.querySelectorAll('header button')).find(
					(button) => button.textContent === 'Dark',
				),
			)
			if (!(stale instanceof HTMLButtonElement)) throw new Error('The Dark button is not a button')
			showcase.destroy()
			stale.click()
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe(prior)

			showcase.start()
			stale.click()
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(readPerception('Showcase state')).toBe('Light color mode')

			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('mounts a fresh page under the remembered mode on a second start after destroy', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			showcase.destroy()
			expect(document.querySelectorAll('main#content')).toHaveLength(0)

			showcase.start()
			expect(document.title).toBe(`Overview · ${TITLE}`)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Dark color mode')

			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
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
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles', 'veneer-themes'])
			showcase.destroy()
			expect(document.title).toBe(title)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('shows the example toast and follows the example dialog through the engine until destroyed', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickContents('JavaScript')
			const status = requireValue(document.getElementById('dialog-status'))
			expect(status.textContent).toBe(DIALOG_STATUS.close)
			const modal = createModal(requireValue(document.getElementById('example-modal')))
			modal.show()
			await waitForCondition(
				'the status reports the open dialog',
				() => status.textContent === DIALOG_STATUS.open,
				COMPONENT_WAIT,
			)
			modal.hide()
			await waitForCondition(
				'the status reports the closed dialog',
				() => status.textContent === DIALOG_STATUS.close,
				COMPONENT_WAIT,
			)

			const trigger = requireValue(document.getElementById('show-notification'))
			const toast = createToast(requireValue(document.getElementById('example-toast')))
			expect(toast.visible).toBe(false)
			await page.getByRole('button', { name: 'Show notification', exact: true }).click()
			expect(toast.visible).toBe(true)
			toast.hide()
			expect(toast.visible).toBe(false)
			const upload = createToast(requireValue(document.getElementById('toasts-live-toast')))
			await clickContents('Toasts')
			await clickAccessible('button', 'Show the upload toast')
			expect(upload.visible).toBe(true)
			upload.hide()
			await clickContents('Collapse')
			await clickAccessible('button', 'Delivery details')
			expect([toast.visible, upload.visible]).toStrictEqual([false, false])
			showcase.destroy()
			trigger.click()
			expect(toast.visible).toBe(false)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
		}
	})

	it('keeps the page in place for a placeholder link and a specimen form, and follows an in-page anchor', async () => {
		const showcase = new Showcase(document)
		const href = location.href
		try {
			showcase.start()
			await clickContents('Alerts')
			resolveAccessible('link', 'Open the export')
			await settleShowcaseScroll()
			const linked = { x: scrollX, y: scrollY, href: location.href }
			await clickAccessible('link', 'Open the export')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(linked)
			await clickContents('Form layout')
			resolveAccessible('button', 'Book shipment')
			await settleShowcaseScroll()
			const submitted = { x: scrollX, y: scrollY, href: location.href }
			await clickAccessible('button', 'Book shipment')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(submitted)
			await clickContents('Accordion')
			expect(location.hash).toBe('#accordion')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			history.replaceState(null, '', href)
		}
	})

	it('releases the main-region guard on destroy', () => {
		const showcase = new Showcase(document)
		const href = location.href
		try {
			showcase.start()
			const main = requireValue(document.querySelector('main'))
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
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('destroys the mount on pagehide and listens again after the next start', () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			expect(document.querySelectorAll('main#content')).toHaveLength(0)
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			expect(document.getElementById('veneer-styles')).toBeNull()
			showcase.start()
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			expect(document.querySelectorAll('main#content')).toHaveLength(0)
		} finally {
			showcase.destroy()
		}
	})
})

describe('Go to', () => {
	it('dismisses Go to on Back before focusing the arriving page heading', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			history.replaceState(null, '', '#dispatch')
			showcase.start()
			await showcase.ready
			await page
				.getByRole('navigation', { name: 'Pages', exact: true })
				.getByRole('link', { name: 'Mail', exact: true })
				.click()
			await waitForCondition(
				'the Mail heading receives focus',
				() => document.activeElement?.id === 'mail-title',
				COMPONENT_WAIT,
			)
			await openGoTo(false)
			// Control: dismissal without navigation releases the dialog and keeps the page.
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape dismisses Go to without departing Mail',
				() => countDialogs('Go to') === 0,
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#mail')
			expect(collectOverlays()).toEqual([])
			await openGoTo(false)
			expect(countDialogs('Go to')).toBe(1)
			history.back()
			await waitForCondition(
				'Back restores the Dispatch page',
				() => location.hash === '#dispatch' && document.title === `Dispatch · ${TITLE}`,
				COMPONENT_WAIT,
			)
			await waitForCondition(
				'page departure dismisses Go to',
				() => countDialogs('Go to') === 0,
				COMPONENT_WAIT,
			)
			expect(collectOverlays()).toEqual([])
			expect(document.activeElement?.id).toBe('dispatch-title')
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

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
					'#keyboard-hints',
					'#flush-controls',
					'#native-disclosures',
					'#native-meters',
					'#pending-paint',
					'#overlay-focus',
					'#toaster',
					'#follow-log',
					'#clear-command',
					'#remote-suggestions',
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

	it('finds the same destinations as the Contents search for the same query', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			await openContents()
			const modal = requireValue(document.getElementById('go-to'))
			const search = resolveRendered('searchbox', 'Find a section')
			const results = requireValue(document.getElementById('contents-results'))
			for (const [query, anchor] of [
				['panes', []],
				['resizable panes', []],
				['panes resizable', []],
				['form con', ['#form-controls']],
				['board', ['#keyboard-hints', '#clipboard-copy']],
				['harbor zzz', []],
			] as const) {
				await page.getByRole('searchbox', { name: 'Find a section', exact: true }).fill(query)
				const contents = readDestinations().contents
				// The anchor is written out, so both lists agreeing on a wrong answer still fails.
				expect(contents).toStrictEqual(anchor)
				await openGoTo(false)
				await page.getByRole('combobox', { name: 'Find a section', exact: true }).fill(query)
				const reading = readDestinations()
				console.info('Destinations', JSON.stringify({ query, ...reading }))
				expect(
					reading.palette.filter((href) => SECTIONS.some((section) => href === `#${section.id}`)),
				).toStrictEqual(contents)
				const sentence =
					anchor.length === 1 ? '1 matching section' : `${anchor.length} matching sections`
				expect(results.textContent).toBe(
					anchor.length === 0
						? 'No matching sections. Clear your search to see all sections.'
						: sentence,
				)
				const empty = requireValue(modal.querySelector<HTMLElement>('[data-vn-empty]'))
				expect(empty.hidden).toBe(reading.palette.length > 0)
				await waitForCondition(
					'the Go to status settles',
					() =>
						modal.querySelector('output')?.textContent ===
						(reading.palette.length === 0
							? 'No matching sections'
							: `${reading.palette.length} matching ${reading.palette.length === 1 ? 'section' : 'sections'}`),
					COMPONENT_WAIT,
				)
				await pressKeys('{Escape}')
				await waitForCondition(
					'Go to closes and returns focus to its button',
					() =>
						!modal.classList.contains('show') &&
						document.activeElement === resolveRendered('button', 'Go to'),
					COMPONENT_WAIT,
				)
				expect(readDestinations().contents).toStrictEqual(contents)
				expect(search).toHaveProperty('value', query)
			}
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('lists the last destination under Recent on the next open', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(1280, 800)
			showcase.start()
			await showcase.ready
			const recent = requireValue(document.querySelector<HTMLElement>('#go-to [data-vn-recent]'))
			await openGoTo(false)
			// Control: before any pick the Recent group holds no option and stays hidden.
			expect(recent.hidden).toBe(true)
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
			for (const [query, heading] of [
				['accordion', 'accordion-title'],
				['tooltips', 'tooltips-title'],
			] as const) {
				if (!recent.closest('.modal')?.classList.contains('show')) await openGoTo(false)
				await pressKeys(query)
				await pressKeys('{Enter}')
				await waitForCondition(
					`the ${query} heading takes focus`,
					() => document.activeElement?.id === heading,
					COMPONENT_WAIT,
				)
			}
			await openGoTo(false)
			const field = resolveRendered('combobox', 'Find a section')
			expect(recent.hidden).toBe(false)
			expect(readListboxOptions(recent)).toStrictEqual(['Tooltips', 'Accordion'])
			expect(field.getAttribute('aria-activedescendant')).toBe(
				recent.querySelector('[role="option"]')?.id,
			)
			await pressKeys('accor')
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
			expect(readDestinations().palette).toStrictEqual(['#accordion'])
			await pressKeys('{Control>}a{/Control}{Backspace}')
			expect(readListboxOptions(recent)).toStrictEqual(['Tooltips', 'Accordion'])
			await pressKeys('{ArrowDown}{Enter}')
			await waitForCondition(
				'the Accordion heading takes focus from its Recent copy',
				() => document.activeElement?.id === 'accordion-title',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#accordion')
			await openGoTo(false)
			expect(readListboxOptions(recent)).toStrictEqual(['Accordion', 'Tooltips'])
			await pressKeys('{Escape}')
		} finally {
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it.each([1280, 390])(
		"sets each Go to option's glyph under its group label's text and its text further in, at %i",
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			try {
				await page.viewport(width, 844)
				showcase.start()
				await showcase.ready
				const modal = requireValue(document.getElementById('go-to'))
				const range = document.createRange()
				const readText = (element: Element): Node =>
					requireValue(
						Array.from(element.childNodes).find((node) => node.nodeType === Node.TEXT_NODE),
					)
				// The shortcut needs a focused element to receive its keys.
				page.getByRole('banner').getByRole('button').first().element().focus()
				// One spacer step, 0.25rem, at the root's font size.
				const step = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.25
				const phases: Array<{
					readonly options: number
					readonly recent: number
					readonly glyphs: readonly number[]
					readonly texts: readonly number[]
					readonly indents: readonly number[]
					readonly heights: readonly number[]
					readonly slots: readonly number[]
				}> = []
				const controls: number[] = []
				for (const phase of ['opened', 'recent']) {
					await openGoTo()
					const glyphs: number[] = []
					const texts: number[] = []
					const indents: number[] = []
					const heights: number[] = []
					const slots: number[] = []
					let options = 0
					let recent = 0
					const groups = Array.from(modal.querySelectorAll('[role="group"]')).filter(isRendered)
					for (const group of groups) {
						const label = requireValue(group.querySelector('[role="presentation"]'))
						const labelGlyph = requireValue(label.querySelector('svg'))
						range.selectNodeContents(requireValue(label.lastChild))
						const labelLeft = range.getBoundingClientRect().left
						const labelGlyphLeft = labelGlyph.getBoundingClientRect().left
						for (const option of group.querySelectorAll('[role="option"]:not([hidden])')) {
							const glyph = requireValue(option.querySelector('svg'))
							range.selectNodeContents(readText(option))
							const textLeft = range.getBoundingClientRect().left
							const glyphLeft = glyph.getBoundingClientRect().left
							// The glyph sits under the label's text; the option's text sits further in.
							glyphs.push(glyphLeft - labelLeft)
							texts.push(textLeft - labelLeft)
							indents.push(glyphLeft - labelGlyphLeft)
							heights.push(option.getBoundingClientRect().height)
							slots.push(glyph.getBoundingClientRect().width)
							options += 1
							if (group.hasAttribute('data-vn-recent')) recent += 1
						}
					}
					phases.push({ options, recent, glyphs, texts, indents, heights, slots })
					if (phase === 'opened') {
						const group = requireValue(groups[0])
						const label = requireValue(group.querySelector('[role="presentation"]'))
						range.selectNodeContents(requireValue(label.lastChild))
						const labelLeft = range.getBoundingClientRect().left
						const plain = group.appendChild(document.createElement('a'))
						// A stock item with text only starts its text under the label's glyph.
						plain.className = 'dropdown-item'
						plain.setAttribute('role', 'option')
						plain.textContent = 'Plain option'
						range.selectNodeContents(requireValue(plain.firstChild))
						const left = range.getBoundingClientRect().left
						plain.remove()
						controls.push(left - labelLeft)
						await pressKeys('sortable')
						await pressKeys('{Enter}')
						await waitForCondition(
							'the Sortable list heading takes focus',
							() => document.activeElement?.id === 'sortable-list-title',
							COMPONENT_WAIT,
						)
					}
				}
				await pressKeys('{Escape}')
				// Control: a text-only stock item starts left of the label's text, so the setback can fail.
				expect(controls).toHaveLength(1)
				expect(requireValue(controls[0])).toBeLessThan(0)
				const [opened, again] = phases
				// Every destination the Contents lists reads on the first open, and the Recent copy joins on
				// the next.
				expect(requireValue(opened).options).toBe(readDestinations().palette.length)
				expect(requireValue(opened).recent).toBe(0)
				expect(requireValue(again).recent).toBe(1)
				expect(requireValue(again).options).toBe(requireValue(opened).options + 1)
				for (const reading of phases) {
					// An option's glyph starts at its label's text, and its text sits at least four spacer steps
					// further in, so every group indents as a tree does.
					expect(Math.min(...reading.glyphs)).toBeGreaterThanOrEqual(-0.5)
					expect(Math.max(...reading.glyphs)).toBeLessThanOrEqual(0.5)
					expect(Math.min(...reading.texts)).toBeGreaterThanOrEqual(4 * step)
					expect(Math.min(...reading.indents)).toBeGreaterThanOrEqual(4 * step)
				}
				console.info(
					`go-to rows at ${width}: height ${Math.min(...phases.flatMap((reading) => reading.heights))}, indent ${Math.min(...phases.flatMap((reading) => reading.indents))}, slot ${Math.min(...phases.flatMap((reading) => reading.slots))}`,
				)
			} finally {
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each([320, 360, 390, 440])(
		'keeps the Go to key hints on one row and the Contents tree under its field without a blank band at %i',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			const showcase = new Showcase(document)
			try {
				await page.viewport(width, 844)
				showcase.start()
				await showcase.ready
				page.getByRole('banner').getByRole('button').first().element().focus()
				await openGoTo()
				const modal = requireValue(document.getElementById('go-to'))
				const hints = Array.from(modal.querySelectorAll('.modal-footer > span')).filter(isRendered)
				// Below sm the header's close button stands for the Escape hint, so two hints remain.
				expect(hints.map((hint) => hint.textContent.trim())).toEqual(
					width < 576
						? ['↑ ↓  to move', 'Enter  to go']
						: ['↑ ↓  to move', 'Enter  to go', 'Esc  to close'],
				)
				const tops = hints.map((hint) => hint.getBoundingClientRect().top)
				expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1)
				// Control: the Escape hint, shown at this width, joins the row only where it fits.
				const escape = requireValue(modal.querySelector<HTMLElement>('.modal-footer > span.d-none'))
				escape.classList.remove('d-none')
				// The footer grows upward under a full-height dialog, so both tops are read after the change.
				const shown =
					escape.getBoundingClientRect().top - requireValue(hints[0]).getBoundingClientRect().top
				escape.classList.add('d-none')
				expect(shown > 1).toBe(width < 390)
				await pressKeys('{Escape}')
				await waitForCondition(
					'Go to closes',
					() => readStyle(modal, 'display') === 'none',
					COMPONENT_WAIT,
				)
				await openContents()
				const field = requireValue(document.getElementById('contents-search')?.parentElement)
				const first = requireValue(
					document.querySelector('#contents-panel [role="treeitem"]:not([hidden])'),
				)
				// At rest the empty count reserves no line, so the tree's first group sits within one
				// spacer of the field, the gap the count and the group's own margin make.
				const gap = first.getBoundingClientRect().top - field.getBoundingClientRect().bottom
				const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
				expect(requireValue(document.getElementById('contents-results')).textContent).toBe('')
				expect(gap).toBeLessThanOrEqual(rem)
				// Control: a query shows its count in that place, between the field and the tree.
				await typeAccessible('Find a section', 'form')
				const count = requireValue(document.getElementById('contents-results'))
				expect(count.textContent).not.toBe('')
				expect(count.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					field.getBoundingClientRect().bottom,
				)
				await clickAccessible('button', 'Clear')
			} finally {
				showcase.destroy()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it.each([
		['light', 1280],
		['dark', 1280],
		['light', 390],
		['dark', 390],
	])(
		"paints the current Contents link as Bootstrap's active pill inside the rail and Go to's active option with the same solid fill in %s at %i px",
		async (theme, width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await applyTheme(theme)
				await clickContents('Buttons')
				if (width < 992) await openContents()
				await parkShowcasePointer()
				const link = requireValue(
					document.querySelector<HTMLElement>('#contents-panel a[aria-current="location"]'),
				)
				await waitForAnimations(link)
				const row = requireValue(link.parentElement)
				const idle = requireValue(
					document.querySelector<HTMLElement>(
						'#contents-panel [role="treeitem"]:not([hidden]) a:not([aria-current])',
					),
				)
				const scroller = requireValue(link.closest<HTMLElement>('.offcanvas-body'))
				expect(row.getAttribute('aria-current')).toBe('location')
				// The link is the pill: Bootstrap's solid active fill and ink, its radius, and its padding.
				expect(
					matchesColor(
						readStyle(link, 'background-color'),
						readToken(link, '--bs-nav-pills-link-active-bg'),
					),
				).toBe(true)
				expect(
					matchesColor(
						readStyle(link, 'color'),
						readToken(link, '--bs-nav-pills-link-active-color'),
					),
				).toBe(true)
				const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
				expect(Number.parseFloat(readStyle(link, 'border-top-left-radius'))).toBe(
					Number.parseFloat(readToken(link, '--bs-nav-pills-border-radius')) * rem,
				)
				expect(Number.parseFloat(readStyle(link, 'padding-inline-start'))).toBeGreaterThan(0)
				expect(readStyle(link, 'font-weight')).toBe(readStyle(idle, 'font-weight'))
				expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
				// The row paints nothing, so the fill never reaches the rail's edge or its end gutter.
				expect(readStyle(row, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				const pill = link.getBoundingClientRect()
				const rail = scroller.getBoundingClientRect()
				const start = pill.left - rail.left
				const end =
					rail.right - Number.parseFloat(readStyle(scroller, 'padding-right')) - pill.right
				console.info(
					'Contents pill',
					JSON.stringify({
						theme,
						width,
						start,
						end,
						height: pill.height,
						radius: readStyle(link, 'border-top-left-radius'),
						fill: readStyle(link, 'background-color'),
						contrast: readContrast(link),
					}),
				)
				expect(start).toBeGreaterThanOrEqual(
					Number.parseFloat(readStyle(row, 'padding-inline-start')),
				)
				expect(end).toBeGreaterThanOrEqual(-0.5)
				const fill = readStyle(link, 'background-color')
				if (width < 992) {
					await clickAccessible('button', 'Close contents')
					await waitForCondition(
						'the drawer closes',
						() =>
							readStyle(requireValue(document.getElementById('contents-panel')), 'visibility') ===
							'hidden',
						COMPONENT_WAIT,
					)
				}
				page.getByRole('banner').getByRole('button').first().element().focus()
				await openGoTo()
				const active = requireValue(
					document.querySelector<HTMLElement>('#go-to [role="option"][aria-selected="true"]'),
				)
				const rest = requireValue(
					document.querySelector<HTMLElement>('#go-to [role="option"]:not([aria-selected="true"])'),
				)
				expect(
					matchesColor(
						readStyle(active, 'background-color'),
						readToken(active, '--bs-dropdown-link-active-bg'),
					),
				).toBe(true)
				expect(
					matchesColor(
						readStyle(active, 'color'),
						readToken(active, '--bs-dropdown-link-active-color'),
					),
				).toBe(true)
				// Both solid fills are the primary, as Bootstrap's pill and dropdown item draw them.
				expect(matchesColor(readStyle(active, 'background-color'), fill)).toBe(true)
				expect(readStyle(active, 'font-weight')).toBe(readStyle(rest, 'font-weight'))
				await pressKeys('{Escape}')
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
				await page.viewport(original.width, original.height)
			}
		},
	)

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
			await clickAccessible('button', 'Open the archive dialog')
			const archive = requireValue(document.getElementById('modal-live-archive'))
			const dialog = requireValue(new Registry(document).component(createModalPlugin(), archive))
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
			expect(modal.querySelector('.modal-dialog')?.getBoundingClientRect().width).toBeLessThan(390)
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

// The shell's rendered styles: the sticky reference rail, the current link's contrast through
// interaction, and the native schemes, resizing, and empty targets under either look. These cases
// read the mounted shell, which `Showcase` composes, and sit beside its proofs because the app owns
// no sheet of its own.
describe('workbench styles', () => {
	afterEach(destroyShowcase)

	it.each([
		{ width: 992, height: 480 },
		{ width: 992, height: 844 },
		{ width: 1280, height: 480 },
		{ width: 1280, height: 844 },
	])('fits the reference rail inside its padded viewport at $width × $height', async (viewport) => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(viewport.width, viewport.height)
			await buildShowcase()
			// The reference page that scrolls farthest, so the sticky rail pins at every height.
			await clickContents('Flex')
			const header = page.getByRole('banner').element()
			const column = page.getByRole('region', { name: 'Contents', exact: true }).element()
			const rail = requireValue(document.getElementById('contents-panel'))
			const scroller = requireValue(rail.querySelector<HTMLElement>('.offcanvas-body'))
			const main = page.getByRole('main').element()
			expect(column.classList.contains('col-lg-3')).toBe(true)
			expect(main.classList.contains('col-lg-9')).toBe(true)
			expect(column.getBoundingClientRect().width).toBeCloseTo(
				requireValue(column.parentElement).getBoundingClientRect().width / 4,
				1,
			)
			expect(readStyle(rail, 'position')).toBe('sticky')
			expect(readStyle(rail, 'top')).toBe('0px')
			scrollTo({ top: 0, behavior: 'instant' })
			await waitForFrame()
			expect(scroller.getBoundingClientRect().top).toBeCloseTo(
				document.getElementById('flex')?.getBoundingClientRect().top ?? -1,
				1,
			)
			scrollTo({ top: 900, behavior: 'instant' })
			await waitForFrame()
			expect(rail.getBoundingClientRect().top).toBe(0)
			expect(scroller.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				header.getBoundingClientRect().bottom,
			)
			expect(rail.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight)
			expect(readStyle(scroller, 'overflow-y')).toBe('auto')
			expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
			const last = requireValue(Array.from(scroller.querySelectorAll('a')).at(-1))
			await clickContents(requireValue(last.textContent))
			expect(scroller.scrollTop).toBeGreaterThan(0)
			expect(last.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				scroller.getBoundingClientRect().top,
			)
			expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				scroller.getBoundingClientRect().bottom + 1,
			)
			expect(
				scroller.getBoundingClientRect().right - last.getBoundingClientRect().right,
			).toBeGreaterThanOrEqual(16)
			// Control: the main column is normal flow and is not the rail's scroll owner.
			expect(readStyle(main, 'position')).toBe('static')
			expect(readStyle(main, 'overflow-y')).toBe('visible')
		} finally {
			await page.viewport(original.width, original.height)
		}
	})

	it.each(['light', 'dark'])(
		'keeps current example links readable through interaction in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyTheme(theme)
				for (const name of EXAMPLE_SECTIONS.map(({ title }) => title)) {
					await clickContents(name)
					await parkShowcasePointer()
					const link = requireValue(
						document.querySelector<HTMLElement>(
							'[data-workbench-examples] a[aria-current="location"]',
						),
					)
					expect(link.textContent).toBe(name)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					await userEvent.hover(link)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					await driveHold(() => link, name)
					await waitForAnimations(link)
					expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
					await releasePointer()
				}
				await clickContents('Reference')
				for (const link of page
					.getByRole('navigation', { name: 'Primary', exact: true })
					.element()
					.querySelectorAll('a')) {
					expect(link.classList.contains('active')).toBe(link.hasAttribute('aria-current'))
				}
				await clickContents('Containers')
				const current = requireValue(
					document.querySelector<HTMLElement>('#contents-panel a[aria-current="location"]'),
				)
				// The current row's link is Bootstrap's active pill and reads in the pill's own ink.
				const row = requireValue(current.parentElement)
				expect(row.getAttribute('aria-current')).toBe('location')
				await parkShowcasePointer()
				// The link's color transition settles before its ink is read.
				await waitForAnimations(current)
				expect(
					matchesColor(
						readStyle(current, 'color'),
						readToken(current, '--bs-nav-pills-link-active-color'),
					),
				).toBe(true)
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await userEvent.hover(current)
				await waitForAnimations(current)
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await driveHold(() => current, 'Containers')
				await waitForAnimations(current)
				expect(readContrast(current)).toBeGreaterThanOrEqual(4.5)
				await releasePointer()
				const idle = requireValue(document.querySelector('#contents-panel a:not([aria-current])'))
				expect(idle.hasAttribute('aria-current')).toBe(false)
				expect(idle.classList.contains('link-body-emphasis')).toBe(true)
			} finally {
				await parkShowcasePointer()
				await releasePointer()
				await page.viewport(original.width, original.height)
			}
		},
	)
	it.each(['light', 'dark'])(
		"paints every page list's active row with Bootstrap's solid active fill, no start edge, and the rest weight in %s",
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(1280, 844)
				await buildShowcase()
				await applyTheme(theme)
				const readings: Array<readonly unknown[]> = []
				for (const [destination, list, prefix] of [
					['Mail', '[data-mail-folderlist]', '--bs-nav-pills-link-active'],
					['Mail', '[data-mail-messages]', '--bs-list-group-active'],
					['Dispatch', '#dispatch-sidebar [role="tablist"]', '--bs-nav-pills-link-active'],
					['Dispatch', '[data-dispatch-views]', '--bs-nav-pills-link-active'],
					['Accounts', '[data-accounts-stages]', '--bs-nav-pills-link-active'],
					['Article', '#article-toc', '--bs-list-group-active'],
					['Workspace', '[data-documents-list]', '--bs-list-group-active'],
				] as const) {
					await clickContents(destination)
					const host = requireValue(document.querySelector<HTMLElement>(list))
					const rows = (): HTMLElement[] => [
						...host.querySelectorAll<HTMLElement>(':is(.nav-link, .list-group-item)'),
					]
					// A list that selects nothing at rest is chosen through its first row, as a person would.
					// The Article contents mark their section on their own, so they are only waited for.
					if (
						destination !== 'Article' &&
						!rows().some((row) => row.classList.contains('active'))
					) {
						const first = requireValue(rows()[0])
						await clickAccessible(requireValue(readRole(first)), readName(first))
					}
					await waitForCondition(
						`${destination} marks an active row in ${list}`,
						() => rows().some((row) => row.classList.contains('active')),
						COMPONENT_WAIT,
					)
					await parkShowcasePointer()
					const active = requireValue(rows().find((row) => row.classList.contains('active')))
					const rest = requireValue(rows().find((row) => !row.classList.contains('active')))
					await waitForAnimations(active)
					readings.push([
						destination,
						list,
						matchesColor(readStyle(active, 'background-color'), readToken(active, `${prefix}-bg`)),
						matchesColor(readStyle(active, 'color'), readToken(active, `${prefix}-color`)),
						readStyle(active, 'border-inline-start-width') ===
							readStyle(rest, 'border-inline-start-width'),
						readStyle(active, 'font-weight') === readStyle(rest, 'font-weight'),
						readContrast(active) >= 4.5,
					])
				}
				expect(readings).toHaveLength(7)
				expect(readings).toEqual(
					readings.map((reading) => [...reading.slice(0, 2), true, true, true, true, true]),
				)
			} finally {
				await parkShowcasePointer()
				await page.viewport(original.width, original.height)
			}
		},
		120_000,
	)

	it.each(['light', 'dark'])(
		'resolves native color schemes, resizable textareas, and empty targets in %s',
		async (theme) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				for (const width of [
					320, 390, 575, 576, 577, 767, 768, 769, 991, 992, 993, 1199, 1200, 1201, 1280,
				]) {
					await page.viewport(width, 844)
					await buildShowcase()
					await applyTheme(`${theme}-${width}`)
					await clickContents('Board')
					const columns = Array.from(
						requireValue(document.querySelector('[data-board-columns]')).children,
						(column) => column.getBoundingClientRect(),
					)
					expect(columns.length, `${theme}/${width}: Board columns present`).toBeGreaterThan(1)
					const first = requireValue(columns[0])
					for (const column of columns) {
						expect(column.width, `${theme}/${width}: Board column width`).toBeGreaterThan(0)
						expect(column.height, `${theme}/${width}: Board column height`).toBeGreaterThan(0)
						expect(
							width < 992 ? column.left : column.top,
							`${theme}/${width}: Board column alignment`,
						).toBeCloseTo(width < 992 ? first.left : first.top, 1)
					}
					for (const [index, column] of columns.slice(1).entries()) {
						const previous = requireValue(columns[index])
						expect(
							width < 992 ? column.top : column.left,
							`${theme}/${width}: separated Board columns`,
						).toBeGreaterThanOrEqual(width < 992 ? previous.bottom : previous.right)
					}
					const comparison = requireValue(document.querySelector('#records .table-responsive'))
					expect(readStyle(comparison, 'scrollbar-color')).toBe(
						readStyle(document.documentElement, 'scrollbar-color'),
					)
					expect(readStyle(comparison, 'scrollbar-color')).toBe('auto')
					expect(readStyle(document.documentElement, 'color-scheme')).toBe(
						theme === 'dark' ? 'dark' : 'normal',
					)
					await applyPack(true)
					expect(readStyle(document.documentElement, 'color-scheme')).toBe(theme)
					await applyPack(false)
					expect(
						readStyle(requireValue(document.querySelector('#settings textarea')), 'resize'),
					).toBe('vertical')
					expect(
						requireValue(document.querySelector('#board-complete')).getBoundingClientRect().height,
					).toBeGreaterThanOrEqual(width >= 992 ? 128 : 96)
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
				}
			} finally {
				await page.viewport(original.width, original.height)
			}
		},
		60_000,
	)
})

// Each name opens a credential the browser or a password manager would fill.
const CREDENTIAL = /user|login|e-?mail|account|pass|credential|identifier|phone|card/iu
// A field is a search or a filter when it says so by type, by role, or by the words that name it.
const QUERY = /^(find|search|filter)\b/iu
// The input types the browser reads as a possible username.
const TEXTUAL: ReadonlySet<string> = new Set(['text', 'email', 'search', 'tel', 'url'])
const BOOTSTRAP_NAMES: ReadonlySet<string> = new Set(collectNames(CLASS_NAMES.bootstrap))
// Veneer's own classes are the names its registry adds beyond Bootstrap's.
const VENEER_NAMES: ReadonlySet<string> = new Set(
	collectNames(CLASS_NAMES.veneer).filter((name) => !BOOTSTRAP_NAMES.has(name)),
)
const VENEER_TOKENS: readonly string[] = collectNames(TOKEN_NAMES.veneer)
// Veneer's two opt-in attributes keep Bootstrap's prefix; every other one carries its own.
const VENEER_ATTRIBUTES: ReadonlySet<string> = new Set([
	TIP_ATTRIBUTES.persistent,
	OVERLAY_ATTRIBUTES.return,
])
const FAMILIES = collectFamilies(
	[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
	OWNERSHIP,
)
const ENGINE_SECTIONS: ReadonlySet<string> = new Set(ENGINE_ROWS.flatMap((row) => row.sections))
// A Bootstrap-titled section's header names Bootstrap, so a Veneer figure inside it needs its own mark.
const BOOTSTRAP_KINDS: ReadonlySet<string | undefined> = new Set([
	'bootstrap-class',
	'veneer-engine',
])

/** Reads the selectors a rule list declares inside the elements layer, pseudo-elements cut. */
function collectElementSelectors(rules: CSSRuleList, inside: boolean): readonly string[] {
	return [...rules].flatMap((rule) => {
		if (rule instanceof CSSLayerBlockRule)
			return collectElementSelectors(rule.cssRules, inside || rule.name === 'elements')
		if (rule instanceof CSSStyleRule)
			return inside ? [rule.selectorText.replaceAll(/::[-\w]+(\([^)]*\))?/gu, '')] : []
		if (rule instanceof CSSGroupingRule) return collectElementSelectors(rule.cssRules, inside)
		return []
	})
}

/** Reads each style rule a rule list declares, with the layer that holds it. */
function collectLayerRules(
	rules: CSSRuleList,
	layer: string,
): ReadonlyArray<{ readonly layer: string; readonly rule: CSSStyleRule }> {
	return [...rules].flatMap((rule) => {
		if (rule instanceof CSSLayerBlockRule) return collectLayerRules(rule.cssRules, rule.name)
		if (rule instanceof CSSStyleRule) return [{ layer, rule }]
		if (rule instanceof CSSGroupingRule) return collectLayerRules(rule.cssRules, layer)
		return []
	})
}

const STYLES = new CSSStyleSheet()
STYLES.replaceSync(stylesSheet)
// The built sheet's elements layer is Veneer's default skin for an unclassed element.
const ELEMENT_SELECTORS: readonly string[] = collectElementSelectors(STYLES.cssRules, false)
const CANCEL = '::-webkit-search-cancel-button'

/** Lists what in one subtree only Veneer provides: classes, attributes, tokens, commands, exports, and element defaults. */
function readVeneer(root: Element): readonly string[] {
	const found = new Set<string>()
	// A caption that names a browser export, such as `returnFocus` or `Trap`, shows Veneer's engine API.
	for (const code of root.querySelectorAll(':scope > figcaption code')) {
		const name = code.textContent.trim()
		if (name in browser) found.add(`${name}()`)
	}
	for (const node of [root, ...root.querySelectorAll('*')]) {
		for (const name of node.classList) if (VENEER_NAMES.has(name)) found.add(`.${name}`)
		for (const attribute of node.attributes) {
			if (attribute.name.startsWith('data-vn-') || VENEER_ATTRIBUTES.has(attribute.name))
				found.add(`[${attribute.name}]`)
			if (attribute.name === 'command' && attribute.value.startsWith('--'))
				found.add(`[command="${attribute.value}"]`)
		}
		for (const selector of ELEMENT_SELECTORS) {
			let matched = false
			try {
				matched = selector.trim() !== '' && node.matches(selector)
			} catch {
				// A state pseudo-class this engine cannot match stands for a state the rest rule covers.
			}
			if (matched) found.add(node.localName)
		}
	}
	for (const token of VENEER_TOKENS) if (root.textContent.includes(token)) found.add(token)
	return [...found]
}

/** Reads whether a figure's caption carries the Veneer badge. */
function readBadge(figure: Element): boolean {
	return [...(figure.querySelector(':scope > figcaption')?.querySelectorAll('.badge') ?? [])].some(
		(badge) => badge.textContent.trim() === 'Veneer',
	)
}

/** Reads the words a field is known by: its labels, its own name, and its placeholder. */
function readWords(field: HTMLInputElement): string {
	return [
		...[...(field.labels ?? [])].map((label) => label.textContent),
		field.getAttribute('aria-label') ?? '',
		field.placeholder,
	]
		.map((words) => words.replaceAll(/\s+/gu, ' ').trim())
		.filter((words) => words !== '')
		.join(' | ')
}

/** Collects the mounted showcase's search and filter fields. */
function collectQueries(root: Element): readonly HTMLInputElement[] {
	return [...root.querySelectorAll('input')].filter(
		(field) =>
			field.type === 'search' ||
			field.getAttribute('role') === 'searchbox' ||
			readWords(field)
				.split(' | ')
				.some((words) => QUERY.test(words)),
	)
}

describe('search and filter fields', () => {
	afterEach(() => destroyShowcase())

	it('keeps every credential field inside a form whose username field is no search or filter field', async () => {
		await buildShowcase()
		const root = document.querySelector('[data-workbench]') ?? document.body
		const passwords = [...root.querySelectorAll('input')].filter(
			(field) => field.type === 'password',
		)
		// The population holds the specimen and page credential fields, so an empty one fails here.
		expect(passwords.map((field) => field.id)).toEqual(
			expect.arrayContaining(['floating-labels-password', 'reboot-password', 'sign-in-password']),
		)
		// The browser groups every formless field into one form and fills the field before a
		// formless password as its username, so a formless password reaches the shell's search.
		expect(passwords.filter((field) => field.form === null).map((field) => field.id)).toEqual([])
		const queries = collectQueries(root)
		const usernames = [...new Set(passwords.flatMap((field) => field.form ?? []))].flatMap(
			(form) => {
				const fields = [...form.elements].filter(
					(element): element is HTMLInputElement => element instanceof HTMLInputElement,
				)
				const first = fields.findIndex((field) => field.type === 'password')
				const username = fields
					.slice(0, first)
					.filter((field) => TEXTUAL.has(field.type))
					.at(-1)
				return username === undefined ? [] : [username]
			},
		)
		expect(usernames.length).toBeGreaterThan(0)
		// Inside a form, the browser takes the last text field before the first password as the
		// username, so no search or filter field may stand there.
		expect(
			usernames
				.filter((field) => queries.includes(field))
				.map((field) => field.id || readWords(field)),
		).toEqual([])
	})

	it('gives every search and filter field the attributes that keep autofill out', async () => {
		await buildShowcase()
		const root = document.querySelector('[data-workbench]') ?? document.body
		const fields = collectQueries(root)
		expect(fields.map((field) => field.id)).toEqual(
			expect.arrayContaining(['contents-search', 'go-to-input', 'accounts-search', 'mail-search']),
		)
		// Control: the reading names a missing hint on a field that lacks it.
		const control = document.createElement('input')
		control.type = 'search'
		expect(
			Object.keys(SEARCH_ATTRIBUTES).filter(
				(name) => control.getAttribute(name) !== SEARCH_ATTRIBUTES[name],
			),
		).toHaveLength(Object.keys(SEARCH_ATTRIBUTES).length)
		expect(Object.keys(SEARCH_ATTRIBUTES)).toEqual(
			expect.arrayContaining([
				'autocomplete',
				'data-1p-ignore',
				'data-lpignore',
				'data-bwignore',
				'data-form-type',
			]),
		)
		const failures = fields.flatMap((field) => {
			const label = field.id || readWords(field)
			const missing = Object.keys(SEARCH_ATTRIBUTES).filter(
				(name) => field.getAttribute(name) !== SEARCH_ATTRIBUTES[name],
			)
			const problems = [
				...missing.map((name) => `${label}: ${name}`),
				...(field.name !== '' && CREDENTIAL.test(field.name)
					? [`${label}: name ${field.name}`]
					: []),
				// A text field keeps its search role in markup only where a component owns its keys.
				...(field.type === 'search' ||
				['searchbox', 'combobox'].includes(field.getAttribute('role') ?? '')
					? []
					: [`${label}: type ${field.type}`]),
			]
			return problems
		})
		expect(failures).toEqual([])
	})
})

describe('native search cancel control', () => {
	afterEach(() => destroyShowcase())

	it('hides the native cancel control only on a search field that a Clear button follows', async () => {
		// The engine resolves no computed style for this pseudo-element, so the proof reads the rule.
		const hidden = collectLayerRules(STYLES.cssRules, '').filter(
			({ rule }) =>
				rule.selectorText.includes(CANCEL) && rule.style.getPropertyValue('display') === 'none',
		)
		expect(hidden.map(({ layer }) => layer)).toStrictEqual(['composables'])
		const selector = hidden.map(({ rule }) => rule.selectorText.replaceAll(CANCEL, '')).join(', ')
		await buildShowcase()
		const fields = [...document.querySelectorAll<HTMLInputElement>('input[type="search"]')]
		const cleared = fields.filter((field) =>
			[...(field.parentElement?.children ?? [])].some(
				(sibling) =>
					sibling.matches('button[command="--clear"]') &&
					Boolean(field.compareDocumentPosition(sibling) & Node.DOCUMENT_POSITION_FOLLOWING),
			),
		)
		expect(cleared.map((field) => field.id)).toEqual(
			expect.arrayContaining(['contents-search', 'mail-search', 'clear-destination']),
		)
		// Every search field a Clear button serves has that button after it in its group.
		const served = [...document.querySelectorAll('button[command="--clear"][commandfor]')].flatMap(
			(button) => {
				const target = document.getElementById(button.getAttribute('commandfor') ?? '')
				return target instanceof HTMLInputElement && target.type === 'search' ? [target] : []
			},
		)
		expect(served.length).toBeGreaterThan(0)
		expect(served.filter((field) => !cleared.includes(field)).map((field) => field.id)).toEqual([])
		// A search field without a Clear button keeps the browser's own cancel control.
		expect(fields.length).toBeGreaterThan(cleared.length)
		expect(
			fields
				.filter((field) => field.matches(selector) !== cleared.includes(field))
				.map((field) => field.id || readWords(field)),
		).toEqual([])
	})
})

describe('Veneer provenance badges', () => {
	it('marks each figure that shows a Veneer class, attribute, token, command, or element default inside a Bootstrap section, and no other', () => {
		const failures = SECTIONS.flatMap((section) => {
			const element = createSection(document, section, FAMILIES)
			return collectFigures(element).flatMap((figure) => {
				const veneer = readVeneer(figure)
				const expected = BOOTSTRAP_KINDS.has(section.kind) && veneer.length > 0
				const badge = readBadge(figure)
				return badge === expected
					? []
					: [
							`${section.id} ${figure.id}: badge ${String(badge)}, shows ${veneer.join(' ') || 'Bootstrap only'}`,
						]
			})
		})
		expect(failures).toEqual([])
	})

	it('reads a planted Veneer class and a planted badge as failures', () => {
		const section = SECTIONS.find((entry) => entry.id === 'badge')
		if (section === undefined) throw new Error('The Badge section is missing')
		const element = createSection(document, section, FAMILIES)
		const [figure] = collectFigures(element)
		if (figure === undefined) throw new Error('The Badge section holds no figure')
		expect(readVeneer(figure)).toEqual([])
		figure.querySelector('.card-body')?.firstElementChild?.classList.add('keycap')
		expect(readVeneer(figure)).toEqual(['.keycap'])
		expect(readBadge(figure)).toBe(false)
		const badge = document.createElement('span')
		badge.className = 'badge text-bg-secondary'
		badge.textContent = 'Veneer'
		figure.querySelector('figcaption')?.append(badge)
		expect(readBadge(figure)).toBe(true)
	})

	it('names the engine in the header of each section the engine table lists', () => {
		expect(ENGINE_SECTIONS.size).toBeGreaterThan(0)
		expect(
			SECTIONS.filter(
				(section) => ENGINE_SECTIONS.has(section.id) && section.kind !== 'veneer-engine',
			).map((section) => `${section.id}: ${String(section.kind)}`),
		).toEqual([])
	})

	it('titles each section that owns only Veneer classes as Veneer', () => {
		const owners = new Map<string, boolean>()
		for (const owner of OWNERSHIP)
			owners.set(
				owner.section,
				(owners.get(owner.section) ?? true) &&
					[...VENEER_NAMES].some(
						(name) => name === owner.prefix || name.startsWith(`${owner.prefix}-`),
					) &&
					![...BOOTSTRAP_NAMES].some(
						(name) => name === owner.prefix || name.startsWith(`${owner.prefix}-`),
					),
			)
		const veneer = [...owners].filter(([, only]) => only).map(([id]) => id)
		expect(veneer.length).toBeGreaterThan(0)
		expect(
			SECTIONS.filter(
				(section) =>
					veneer.includes(section.id) &&
					section.kind !== 'veneer-class' &&
					section.kind !== 'native',
			).map((section) => `${section.id}: ${String(section.kind)}`),
		).toEqual([])
	})

	it('marks the Contents and Go to rows of Veneer sections only in the groups that hold Bootstrap sections', async () => {
		await buildShowcase()
		try {
			const mixed = new Set(
				GROUPS.filter((group) =>
					group.sections.some((section) => section.kind === 'bootstrap-class'),
				).map((group) => group.id),
			)
			const failures = SECTIONS.flatMap((section) => {
				const expected =
					mixed.has(section.group) && (section.kind === 'veneer-class' || section.kind === 'native')
				return [
					document.querySelector(`#contents-panel a[href="#${CSS.escape(section.id)}"]`),
					document.querySelector(`#go-to a[role="option"][href="#${CSS.escape(section.id)}"]`),
				].flatMap((link) => {
					const badge = [...(link?.querySelectorAll('.badge') ?? [])].some(
						(entry) => entry.textContent.trim() === 'Veneer',
					)
					return link !== null && badge === expected
						? []
						: [`${section.id} ${link?.closest('#go-to') ? 'Go to' : 'Contents'}: ${String(badge)}`]
				})
			})
			expect(failures).toEqual([])
		} finally {
			destroyShowcase()
		}
	})

	it('marks each example and page run that Veneer exports, and no run from another package', () => {
		const failures = [...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].flatMap((example) => {
			const stage = createExample(document, example)
			return [...stage.querySelectorAll('dl dt')].flatMap((term) => {
				const name = term.querySelector('code')?.textContent ?? ''
				const expected = name in browser
				const badge = [...term.querySelectorAll('.badge')].some(
					(entry) => entry.textContent.trim() === 'Veneer',
				)
				return badge === expected ? [] : [`${example.id} ${name}: ${String(badge)}`]
			})
		})
		expect(failures).toEqual([])
	})
})
