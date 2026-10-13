import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import themesSheet from '../../../dist/src/styles/themes/index.css?raw'
import derived from '../../fixtures/styles/one-half.json'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	buildContrast,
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
	readStyle,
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
	createScrollspyPlugin,
	createFullscreenPlugin,
	FULLSCREEN_EVENTS,
	MODAL_EVENTS,
} from '@src/browser'
import { assert, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	DIALOG_STATUS,
	EXAMPLE_SECTIONS,
	PACK_STORAGE,
	PAGE_SECTIONS,
	TITLE,
	PREFERENCES_DATABASE,
	THEMES,
	THEME_STORAGE,
} from '../../../app/browser/constants.js'
import {
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	PACK_LABEL,
	PANE_TERMS,
	applyPack,
	collectContrastSubjects,
	collectStateMarks,
	collectTextSubjects,
	fillStorage,
	readMarkContrast,
	openContents,
	openGoTo,
	clickContents,
	enterShowcaseRegion,
	readDestinations,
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
			await clickContents('Files Resizable and collapsible panes')
			expect(location.hash).toBe('#files')
			expect(editor.isConnected).toBe(true)
			await clickContents('Workspace')
			expect(page.getByRole('textbox', { name: 'Document text', exact: true }).element()).toBe(
				editor,
			)
			expect(editor).toHaveProperty('value', 'Mounted Workspace draft')
			expect(
				page.getByRole('button', { name: 'New document', exact: true }).element(),
			).toHaveProperty('disabled', true)
			await clickAccessible('button', 'Save changes')
			expect(
				page.getByRole('button', { name: 'New document', exact: true }).element(),
			).toHaveProperty('disabled', false)
			showcase.destroy()
			expect(editor.isConnected).toBe(false)
		} finally {
			showcase.destroy()
		}
	})
	it.each(PANE_TERMS)('discovers Files panes through Contents search for %s', async (query) => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await openContents()
			await page.getByRole('searchbox', { name: 'Find a section', exact: true }).fill(query)
			expect(document.getElementById('contents-results')?.textContent).toBe('1 matching sections')
			const link = page.getByRole('region', { name: 'Contents', exact: true }).getByRole('link', {
				name: 'Files Resizable and collapsible panes',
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
						`${id === 'example-modal' ? 'Live components' : id === 'board-editor' ? 'Board' : 'Collapse'} · ${TITLE}`,
					)
					expect(
						document
							.querySelector(`#contents-panel a[href="#${owner}"]`)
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
				for (const name of ['Board', 'Settings', 'Records', 'Files', 'Workspace']) {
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
			expect(document.activeElement?.id).toBe('settings-title')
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
			expect(document.title).toBe(`Live components · ${TITLE}`)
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
			expect(document.title).toBe(`Live components · ${TITLE}`)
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

	it('refreshes hidden Scrollspy on reveal and preserves the carousel instance and selection', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const registry = new Registry(document)
			const host = requireValue(document.getElementById('engine-demo'))
			const spy = requireValue(registry.component(createScrollspyPlugin(), host))
			expect(spy.current).toBeUndefined()
			await clickContents('Live components')
			await waitForCondition(
				'revealed Scrollspy observes its sections',
				() => spy.current !== undefined,
			)
			const carousel = createCarousel(requireValue(document.getElementById('example-carousel')))
			carousel.select(1)
			await waitForCondition(
				'the real slide settles',
				() => carousel.index === 1 && !carousel.sliding,
			)
			await clickContents('Board')
			expect(carousel.cycling).toBe(false)
			await clickContents('Live components')
			expect(createCarousel(carousel.element)).toBe(carousel)
			expect(carousel.index).toBe(1)
			expect(registry.component(createScrollspyPlugin(), host)).toBe(spy)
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
			await clickAccessible('button', 'Save changes')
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
			await clickAccessible('button', 'Discard changes')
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
							await waitForFrame()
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
			await clickContents('Live components')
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
			await clickContents('Live components')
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
					const subjects = collectTextSubjects(root).map((subject) => ({
						subject: `${subject.localName}${subject.id === '' ? '' : `#${subject.id}`}${subject.classList.length === 0 ? '' : `.${[...subject.classList].join('.')}`} "${readName(subject) || subject.textContent.trim().slice(0, 48)}"`,
						foreground: readStyle(subject, 'color'),
						background: `rgba(${readBackdrop(subject, surface).join(', ')})`,
						ratio: readContrast(subject),
						bootstrap: stock.get(subject),
					}))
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

	// The cited 414px probe took 254.9s for 64 outlines; this reduced population still exceeds 15s.
	it("switches every outline button's text to its filled color on hover, press, and active", async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			await page.viewport(414, 896)
			showcase.start()
			const specimens = [
				...document.querySelectorAll<HTMLElement>('main .btn[class*="btn-outline-"]'),
			].filter(
				(button) =>
					button.closest('[data-workbench-screen]') !== null &&
					!button.closest('#board, #settings, #records, #workspace') &&
					!button.matches(':disabled, .disabled, [aria-disabled="true"]') &&
					!button.previousElementSibling?.matches('.btn-check'),
			)
			expect(specimens).toContain(document.querySelector('#engine-states .btn.active'))
			const choices = [
				...document.querySelectorAll<HTMLElement>(
					'header [aria-label="Color mode"] button[aria-pressed="false"]',
				),
			]
			expect(choices).toHaveLength(1)
			for (const button of [...specimens, ...choices]) {
				const screen = button.closest<HTMLElement>('[data-workbench-screen]')
				if (screen?.hidden) await enterShowcaseRegion(requireValue(screen.dataset.workbenchTitle))
				expect(
					isRendered(button),
					`${readName(button)} rendered (${button.getClientRects().length} rectangles)`,
				).toBe(true)
				const colors = await readOutlineColors(button)
				expect(colors.hover, `${readName(button)} hover`).not.toBe(colors.rest)
				expect(colors.press, `${readName(button)} press`).not.toBe(colors.rest)
				expect(colors.active, `${readName(button)} active`).not.toBe(colors.rest)
				expect([colors.hover, colors.press, colors.active]).toEqual([
					colors.solid,
					colors.solid,
					colors.solid,
				])
			}
			expect(readPerception('Showcase state')).toBe('Light color mode')
			console.info(
				'Outline states',
				JSON.stringify({
					width: innerWidth,
					specimens: specimens.length,
					choices: choices.length,
				}),
			)
			const planted = requireValue(
				document.querySelector<HTMLElement>('#engine-states .btn-outline-secondary'),
			)
			await clickContents('Engine-set states')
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
	}, 180_000)

	it.each(THEMES)(
		'reads every Workspace outline through its usable state in $label mode',
		async (theme) => {
			const showcase = new Showcase(document)
			try {
				showcase.start()
				await applyTheme(theme.value)
				await enterShowcaseRegion('Workspace')
				const workspace = requireValue(document.getElementById('workspace'))
				const population = new Set(
					workspace.querySelectorAll<HTMLElement>('.btn[class*="btn-outline-"]'),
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
				const navigation = page
					.getByRole('navigation', { name: 'Documents', exact: true })
					.element()
				if (!(navigation instanceof HTMLElement))
					throw new Error('Documents navigation is not HTML')
				const documents = navigation.innerText
				for (const button of new Set([
					resolveRendered('button', 'Rename document'),
					resolveRendered('button', 'Remove document'),
					resolveRendered('button', 'Expand editor'),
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
					if (label === 'Clear saved-text search') {
						await page
							.getByRole('searchbox', { name: 'Find in saved text', exact: true })
							.fill('keyboard focus')
						assert.equal(readPerception('Document search results'), '2 documents match saved text')
					}
					if (label === 'Discard changes') {
						await page
							.getByRole('textbox', { name: 'Document text', exact: true })
							.fill('Outline color draft')
						assert.include(readPerception('Workspace status'), 'Save changes or Discard changes')
					}
					if (dialog !== undefined) {
						await clickAccessible('button', dialog)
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
									.getByRole('textbox', { name: 'Document name', exact: true })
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
					const colors = await readOutlineColors(target)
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
					expect([colors.hover, colors.press, colors.active]).toEqual([
						colors.solid,
						colors.solid,
						colors.solid,
					])
					if (colors.rest !== colors.solid) {
						assert.notEqual(colors.hover, colors.rest, `${name} hover`)
						assert.notEqual(colors.press, colors.rest, `${name} press`)
						assert.notEqual(colors.active, colors.rest, `${name} active`)
					} else {
						assert.notEqual(
							colors.contrast.hover,
							resting.contrast,
							`${name} hover contrast changes`,
						)
						assert.notEqual(
							colors.contrast.press,
							resting.contrast,
							`${name} press contrast changes`,
						)
					}
					expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
					expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
					expect(active, `${name} active background changes`).not.toBe(resting.background)
					expect(editor).toHaveProperty('value', draft)
					expect(search).toHaveProperty('value', query)
					expect(input?.value).toBe(filename)
					reached.add(target)
					if (name === 'Clear saved-text search' || name === 'Discard changes') {
						await clickAccessible('button', name)
					}
					if (dialog !== undefined) {
						assert.equal(page.getByRole('dialog', { name: dialog, exact: true }).element(), modal)
						await page
							.getByRole('dialog', { name: dialog, exact: true })
							.getByRole('button', { name: 'Cancel', exact: true })
							.click()
						await waitForCondition(
							`${dialog} closes and returns focus`,
							() =>
								modal?.getAttribute('aria-hidden') === 'true' &&
								readName(requireValue(document.activeElement)) === dialog,
							COMPONENT_WAIT,
						)
					}
					expect(editor).toHaveProperty('value', baseline)
					expect(search).toHaveProperty('value', '')
					expect(navigation.innerText).toBe(documents)
				}
				expect(reached).toEqual(population)
				expect(reached).toEqual(
					new Set(workspace.querySelectorAll<HTMLElement>('.btn[class*="btn-outline-"]')),
				)
				expect(navigation.innerText).toBe(documents)
				expect(editor).toHaveProperty('value', baseline)
				expect(editor).toHaveProperty('rows', 14)
				if (theme.value === 'dark') {
					const control = resolveRendered('button', 'Rename document')
					await parkShowcasePointer()
					await waitForAnimations(control, COMPONENT_WAIT)
					const prior = control.style.cssText
					const background = readStyle(control, 'background-color')
					const contrast = readContrast(control)
					control.style.setProperty('background-color', background, 'important')
					try {
						const colors = await readOutlineColors(control)
						assert.equal(colors.rest, colors.solid)
						assert.equal(colors.contrast.hover, contrast)
						assert.equal(colors.contrast.press, contrast)
						console.info(
							'Workspace pinned-background control',
							JSON.stringify({ theme: theme.value, background, contrast, colors }),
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
			for (const width of [390, 767, 768, 769, 991, 992, 993, 1280]) {
				await page.viewport(width, width === 390 ? 844 : 800)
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
			await page.getByRole('searchbox', { name: 'Find a section', exact: true }).fill('Board')
			expect(document.getElementById('contents-results')?.textContent).toBe('2 matching sections')
			await page
				.getByRole('region', { name: 'Contents', exact: true })
				.getByRole('link', { name: 'Board', exact: true })
				.click()
			await waitForCondition(
				'Board is the current destination',
				() =>
					document
						.querySelector('#contents-panel a[aria-current="location"]')
						?.getAttribute('href') === '#board',
			)
			expect(document.querySelector('#board [data-board-add]')).not.toBeNull()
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
			const everything = readDestinations().contents
			// Control: with nothing visible, Enter leaves focus in the field.
			await typeAccessible('Find a section', 'harbor zzz')
			expect(results.textContent).toBe(
				'No matching sections. Clear your search to see all sections.',
			)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(field)
			await typeAccessible('Find a section', 'Panes')
			expect(results.textContent).toBe('1 matching sections')
			expect(isRendered(clear)).toBe(true)
			await pressKeys('{Enter}')
			const files = region
				.getByRole('link', { name: 'Files Resizable and collapsible panes', exact: true })
				.element()
			expect(document.activeElement).toBe(files)
			expect(panel.classList.contains('show')).toBe(true)
			await pressKeys('{Enter}')
			await waitForCondition(
				'the Files heading takes focus and the drawer folds',
				() =>
					document.activeElement?.id === 'files-title' &&
					readStyle(panel, 'visibility') === 'hidden',
				COMPONENT_WAIT,
			)
			expect(location.hash).toBe('#files')
			await openContents()
			expect(field).toHaveProperty('value', 'Panes')
			expect(results.textContent).toBe('1 matching sections')
			await region.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(document.activeElement).toBe(field)
			expect(field).toHaveProperty('value', '')
			expect(results.textContent).toBe('')
			expect(clear.hidden).toBe(true)
			expect(readDestinations().contents).toStrictEqual(everything)
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(
				region.getByRole('link', { name: 'Overview', exact: true }).element(),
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
			expect(document.activeElement).toBe(resolveRendered('button', 'Shipping and delivery'))
			for (const name of ['Tooltips', 'Popovers']) {
				await clickContents(name)
				await openContents()
				for (const link of panel.querySelectorAll('nav a')) {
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

	it('lands first and deep contents headings below the sticky header after a viewport resize', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const header = requireValue(document.querySelector('header'))
			const sticky = requireValue(document.querySelector<HTMLElement>('.sticky-lg-top'))
			for (const width of [1280, 390]) {
				await page.viewport(width, width === 390 ? 844 : 800)
				await waitForCondition(
					'the scroll offset follows the resized header',
					() =>
						Math.abs(
							Number.parseFloat(readStyle(document.documentElement, 'scroll-padding-top')) -
								header.getBoundingClientRect().height -
								8,
						) < 0.1,
					COMPONENT_WAIT,
				)
				for (const name of ['Live components', 'Containers']) {
					await clickContents(name)
					if (width === 390)
						assert.include(
							readStates(
								requireValue(document.querySelector('button[aria-controls="contents-panel"]')),
							),
							'collapsed',
						)
					const heading = page.getByRole('heading', { name, exact: true }).element()
					const carrier = requireValue(heading.closest('[data-workbench-screen]'))
					await waitForCondition(
						'the contents heading settles below the toolbar',
						() =>
							carrier.getBoundingClientRect().top >= header.getBoundingClientRect().bottom + 7 &&
							carrier.getBoundingClientRect().top <=
								header.getBoundingClientRect().bottom +
									Number.parseFloat(
										getComputedStyle(requireValue(header.nextElementSibling)).paddingTop,
									) +
									1,
						COMPONENT_WAIT,
					)
					expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(
						header.getBoundingClientRect().bottom,
					)
					if (width === 1280) {
						scrollBy({
							top: sticky.getBoundingClientRect().top - header.getBoundingClientRect().bottom + 8,
							behavior: 'instant',
						})
						await waitForFrame()
						const shell = requireValue(
							sticky.closest('.workbench-sidebar')?.parentElement?.parentElement,
						)
						const start = Number.parseFloat(readStyle(shell, 'padding-top'))
						const end = Number.parseFloat(readStyle(shell, 'padding-bottom'))
						const flow = shell.getBoundingClientRect().top + start
						assert.equal(
							sticky.getBoundingClientRect().top,
							Math.max(header.getBoundingClientRect().bottom, flow),
						)
						assert.equal(
							sticky.getBoundingClientRect().height +
								header.getBoundingClientRect().height +
								start +
								end,
							innerHeight,
						)
						assert.isAtMost(sticky.getBoundingClientRect().bottom + end, innerHeight)
						if (name === 'Live components')
							assert.isBelow(flow, header.getBoundingClientRect().bottom)
					}
					console.info(
						'contents offset',
						JSON.stringify({
							width,
							name,
							heading: heading.getBoundingClientRect().top,
							header: header.getBoundingClientRect().bottom,
							sticky: sticky.getBoundingClientRect().top,
						}),
					)
				}
				document.documentElement.style.scrollPaddingTop = '0px'
				await clickContents('Sortable list')
				const heading = page.getByRole('heading', { name: 'Sortable list', exact: true }).element()
				const carrier = requireValue(heading.closest('[data-workbench-screen]'))
				await waitForCondition(
					'the removed offset exposes the covered heading',
					() => Math.abs(carrier.getBoundingClientRect().top) < 1,
					COMPONENT_WAIT,
				)
				expect(heading.getBoundingClientRect().top).toBeLessThan(
					header.getBoundingClientRect().bottom,
				)
				document.documentElement.style.removeProperty('scroll-padding-top')
			}
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			history.replaceState(null, '', href)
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
			await clickContents('Live components')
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
					document.activeElement === resolveRendered('combobox', 'Go to'),
				COMPONENT_WAIT,
			)
			expect(countDialogs('Go to')).toBe(1)
			const field = resolveRendered('combobox', 'Go to')
			expect(field.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			const everything = readDestinations()
			expect(everything.palette.length).toBeGreaterThan(90)
			expect(everything.palette).toStrictEqual(everything.contents)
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
			await pressKeys('resizable')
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
			).toBe('#files')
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
				['panes', ['#files']],
				['resizable panes', ['#files']],
				['panes resizable', ['#files']],
				['form con', ['#form-controls']],
				['board', ['#board', '#clipboard-copy']],
				['harbor zzz', []],
			] as const) {
				await typeAccessible('Find a section', query)
				const contents = readDestinations().contents
				// The anchor is written out, so both lists agreeing on a wrong answer still fails.
				expect(contents).toStrictEqual(anchor)
				await openGoTo(false)
				await pressKeys(query)
				const reading = readDestinations()
				console.info('Destinations', JSON.stringify({ query, ...reading }))
				expect(reading.palette).toStrictEqual(contents)
				expect(results.textContent).toBe(
					anchor.length === 0
						? 'No matching sections. Clear your search to see all sections.'
						: `${anchor.length} matching sections`,
				)
				const empty = requireValue(modal.querySelector<HTMLElement>('[data-vn-empty]'))
				expect(empty.hidden).toBe(anchor.length > 0)
				await waitForCondition(
					'the Go to status settles',
					() =>
						modal.querySelector('output')?.textContent ===
						(anchor.length === 0 ? 'No matching sections' : `${anchor.length} matching sections`),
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
			const field = resolveRendered('combobox', 'Go to')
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
