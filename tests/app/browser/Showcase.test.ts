import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	buildContrast,
	mount,
	clickAccessible,
	clickDisclosure,
	isRendered,
	isReachable,
	readName,
	readRole,
	readStates,
	resolveRendered,
	readContrast,
	readPerception,
	readStyle,
	waitForFrame,
	resolveAccessible,
	pressKeys,
	releasePointer,
} from '@orkestrel/test/browser'
import {
	Registry,
	createBootstrapPlugins,
	createVeneer,
	createModal,
	createToast,
	createToastPlugin,
} from '@src/browser'
import { assert, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { DIALOG_STATUS, TITLE } from '../../../app/browser/constants.js'
import {
	COMPONENT_WAIT,
	collectContrastSubjects,
	openContents,
	clickContents,
	countDialogs,
	collectOverlays,
	applyTheme,
	readPanelLengths,
	resolveSpecimen,
	Z_INDEX_SELECTORS,
	parkShowcasePointer,
	readOutlineColors,
} from '../../setupBrowser.js'
import { Showcase } from '../../../app/browser/Showcase.js'

describe('Showcase', () => {
	it('holds each z-index panel at half its stage', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const showcase = new Showcase(document)
		try {
			showcase.start()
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
			main = requireValue(document.querySelector('main'))
			const element = requireValue(document.getElementById('example-toast'))
			element.classList.add('show')
			await clickAccessible('button', 'Dismiss notification')
			const existing = requireValue(registry.component(createToastPlugin(), element))
			expect(existing.visible).toBe(false)
			await clickAccessible('button', 'Show notification')
			expect(registry.component(createToastPlugin(), element)).toBe(existing)
			expect(existing.visible).toBe(true)
			await clickAccessible('button', 'Show the upload toast')
			const owned = requireValue(
				registry.component(
					createToastPlugin(),
					requireValue(document.getElementById('toasts-live-toast')),
				),
			)
			await clickAccessible('button', 'Show the upload toast')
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
	it('mounts the page with the Bootstrap sheet and then the styles sheet under the light color mode', () => {
		const showcase = new Showcase(document)
		try {
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			expect(document.getElementById('veneer-styles')).toBeNull()
			showcase.start()
			expect(document.title).toBe(TITLE)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			const first = requireValue(document.getElementById('veneer-bootstrap'))
			const second = requireValue(document.getElementById('veneer-styles'))
			expect(first.parentElement).toBe(document.head)
			expect(first.textContent).toBe(bootstrapSheet)
			expect(first.nextElementSibling).toBe(second)
			expect(second.textContent).toBe(stylesSheet)
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (entry) => entry.id),
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles'])
			const handle = resolveRendered('button', 'Move Review orders')
			expect([readStyle(handle, 'cursor'), readStyle(handle, 'touch-action')]).toStrictEqual([
				'grab',
				'none',
			])
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Light color mode')
			expect(
				Array.from(document.querySelectorAll('header button'), (button) => [
					button.textContent,
					button.getAttribute('aria-pressed'),
					button.classList.contains('active'),
				]),
			).toStrictEqual([
				['Light', 'true', true],
				['Dark', 'false', false],
			])
			showcase.destroy()
			expect(first.isConnected || second.isConnected).toBe(false)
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
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')
			expect(
				Array.from(
					document.querySelectorAll('header button[aria-pressed="true"]'),
					(button) => button.textContent,
				),
			).toStrictEqual(['Dark'])

			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Dark color mode')

			await clickAccessible('button', 'Light')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(readPerception('Showcase state')).toBe('Light color mode')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('reads every header button at 4.5:1 or more, pressed or not, in both color modes', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			for (const theme of ['Light', 'Dark']) {
				await clickAccessible('button', theme)
				await parkShowcasePointer()
				await waitForCondition(
					'the header buttons finish their color transitions',
					() =>
						Array.from(document.querySelectorAll('header button')).every(
							(button) => button.getAnimations().length === 0,
						),
					COMPONENT_WAIT,
				)
				const readings = Array.from(document.querySelectorAll('header button'), (button) => ({
					name: button.textContent,
					pressed: button.getAttribute('aria-pressed'),
					foreground: readStyle(button, 'color'),
					background: readStyle(button, 'background-color'),
					ratio: readContrast(button),
				}))
				console.info('Header contrast', JSON.stringify({ theme, readings }))
				expect(readings.map(({ name, pressed }) => [name, pressed])).toStrictEqual([
					['Light', String(theme === 'Light')],
					['Dark', String(theme === 'Dark')],
				])
				expect(readings.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				const control = requireValue(
					document.querySelector<HTMLButtonElement>('header button[aria-pressed="false"]'),
				)
				const colors = await readOutlineColors(control)
				expect(colors.contrast.hover).toBeGreaterThanOrEqual(4.5)
				expect(colors.contrast.press).toBeGreaterThanOrEqual(4.5)
				expect(readPerception('Showcase state')).toBe(`${theme} color mode`)
				console.info(
					'Header interaction contrast',
					JSON.stringify({ theme, contrast: colors.contrast }),
				)
				for (const button of document.querySelectorAll('header .btn')) {
					expect(button.classList.contains('btn-outline-dark')).toBe(theme === 'Light')
					expect(button.classList.contains('btn-outline-light')).toBe(theme === 'Dark')
					expect(button.classList.contains('text-body-emphasis')).toBe(false)
				}
				const summary = requireValue(
					document.querySelector('summary[aria-controls="contents-panel"]'),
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
				console.info('Showcase contrast', JSON.stringify({ theme, subjects }))
				expect(subjects).toHaveLength(4)
				expect(subjects.filter(({ ratio }) => ratio < 4.5)).toEqual([])
				const contrast = buildContrast(4.5)
				mount(contrast.root)
				try {
					expect(readContrast(contrast.refused)).toBeLessThan(4.5)
					expect(readContrast(contrast.accepted)).toBeGreaterThanOrEqual(4.5)
				} finally {
					contrast.root.remove()
				}
			}
		} finally {
			await parkShowcasePointer()
			await releasePointer()
			showcase.destroy()
		}
	}, 60_000)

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

	it.each([
		['absent', undefined],
		['dark', 'dark'],
	])(
		'restores the title, a %s data-bs-theme, the head, and the body on destroy',
		async (_label, attribute) => {
			const root = document.documentElement
			const title = document.title
			const prior = root.getAttribute('data-bs-theme')
			const style = root.getAttribute('style')
			if (attribute === 'dark') root.style.setProperty('scroll-padding-top', '17px', 'important')
			document.title = 'Fictional host page'
			if (attribute === undefined) root.removeAttribute('data-bs-theme')
			else root.setAttribute('data-bs-theme', attribute)
			const showcase = new Showcase(document)
			try {
				const before = [
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]
				showcase.start()
				await clickAccessible('button', attribute === 'dark' ? 'Light' : 'Dark')
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).not.toStrictEqual(before)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
				expect(document.title).toBe('Fictional host page')
				expect(root.getAttribute('data-bs-theme')).toBe(attribute ?? null)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					root.getAttribute('style'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
			} finally {
				await parkShowcasePointer()
				showcase.destroy()
				document.title = title
				if (prior === null) root.removeAttribute('data-bs-theme')
				else root.setAttribute('data-bs-theme', prior)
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
			for (const width of [390, 768, 1280]) {
				await page.viewport(width, width === 390 ? 844 : 800)
				for (const theme of ['Light', 'Dark']) {
					await clickAccessible('button', theme)
					await page.getByRole('heading', { name: 'Veneer', exact: true }).click()
					await parkShowcasePointer()
					await waitForFrame()
					const box = header.getBoundingClientRect()
					expect(box.height).toBeLessThanOrEqual(innerHeight * 0.3)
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
					expect(
						width < 768 ||
							requireValue(bar.firstElementChild).getBoundingClientRect().right <
								requireValue(groups[0]).getBoundingClientRect().left,
					).toBe(true)
					console.info('Header height', JSON.stringify({ width, theme, height: box.height }))
					expect({
						position: readStyle(header, 'position'),
						top: readStyle(header, 'top'),
						zIndex: readStyle(header, 'z-index'),
					}).toStrictEqual({ position: 'sticky', top: '0px', zIndex: '3' })
				}
			}
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			await page.viewport(original.width, original.height)
		}
	})

	it('folds the contents into a drawer under the lg breakpoint and opens it from the Contents disclosure', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		const showcase = new Showcase(document)
		try {
			await page.viewport(390, 844)
			showcase.start()
			const summary = requireValue(
				document.querySelector('summary[aria-controls="contents-panel"]'),
			)
			const panel = requireValue(document.getElementById('contents-panel'))
			const disclosure = requireValue(summary.closest('details'))
			const header = page.getByRole('banner').element()
			expect(isRendered(summary)).toBe(true)
			expect(readStates(summary)).toContain('collapsed')
			expect(readStyle(panel, 'position')).toBe('fixed')
			expect(readStyle(panel, 'visibility')).toBe('hidden')
			expect(() => resolveRendered('link', 'Containers')).toThrow(
				'Interactive target "Containers" is not visible and focus-reachable',
			)
			await clickDisclosure('Contents')
			await waitForCondition(
				'the disclosed Contents drawer settles open',
				() =>
					readStyle(panel, 'visibility') === 'visible' &&
					panel.classList.contains('show') &&
					!panel.classList.contains('showing') &&
					!panel.classList.contains('hiding'),
				COMPONENT_WAIT,
			)
			expect(readStates(summary)).toContain('expanded')
			expect(readStyle(panel, 'transform')).toBe('none')
			const navigations = [...panel.querySelectorAll('nav')].filter(isRendered)
			expect(navigations).toHaveLength(1)
			const links = [...requireValue(navigations[0]).querySelectorAll('a')]
			expect(links).toHaveLength(78)
			expect(links.every((link) => isRendered(link) && isReachable(link))).toBe(true)
			expect(countDialogs()).toBe(0)
			expect(collectOverlays()).toEqual([])
			expect(document.activeElement).toBe(summary)
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('link', 'Containers'))
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(summary)
			expect(readStates(summary)).toContain('expanded')
			for (const route of ['Escape', 'heading', 'Accordion']) {
				await openContents()
				if (route === 'Escape') await pressKeys('{Escape}')
				else if (route === 'heading')
					await page.getByRole('heading', { name: 'Veneer', exact: true }).click()
				else await clickContents('Accordion')
				await waitForCondition(
					`the Contents drawer folds after ${route}`,
					() =>
						readStyle(panel, 'visibility') === 'hidden' &&
						!['show', 'showing', 'hiding'].some((name) => panel.classList.contains(name)),
					COMPONENT_WAIT,
				)
				expect(readStates(summary)).toContain('collapsed')
				if (route === 'Escape') assert.equal(document.activeElement, summary)
			}
			expect(location.hash).toBe('#accordion')
			const heading = page
				.getByRole('heading', { name: 'Accordion', exact: true, level: 3 })
				.element()
			await waitForCondition(
				'the picked Accordion heading settles under the header',
				() =>
					Math.abs(
						heading.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 8,
					) < 1,
				COMPONENT_WAIT,
			)
			// Fragment navigation leaves the body active; the next native Tab starts in the section.
			expect(document.activeElement).toBe(document.body)
			await userEvent.keyboard('{Tab}')
			const landing = requireValue(document.activeElement)
			expect(landing).toBe(resolveRendered('button', 'Shipping and delivery'))
			expect(landing.matches('button.accordion-button')).toBe(true)
			expect(landing.closest('section')?.id).toBe('accordion')
			console.info(
				'Contents pick Tab landing',
				JSON.stringify({
					role: readRole(landing),
					name: readName(landing),
					section: landing.closest('section')?.id,
				}),
			)
			for (const name of ['Tooltips', 'Popovers']) {
				await clickContents(name)
				const section = page.getByRole('region', { name, exact: true }).element()
				section.scrollIntoView({ block: 'start', behavior: 'instant' })
				await openContents()
				for (const link of links) {
					link.scrollIntoView({ block: 'center', behavior: 'instant' })
					const box = link.getBoundingClientRect()
					expect(
						link.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)),
						`${name}: ${readName(link)}`,
					).toBe(true)
				}
			}
			await page.viewport(1280, 800)
			await waitForCondition(
				'the open drawer becomes the sticky sidebar',
				() =>
					readStyle(panel, 'position') === 'sticky' &&
					!disclosure.open &&
					!['show', 'showing', 'hiding'].some((name) => panel.classList.contains(name)),
				COMPONENT_WAIT,
			)
			expect(isRendered(summary)).toBe(false)
			const styles = [...document.body.querySelectorAll('[style]')].map((element) => [
				element,
				element.getAttribute('style'),
			])
			disclosure.open = true
			await waitForCondition(
				'the planted disclosure toggle is consumed',
				() => summary.classList.contains('active'),
				COMPONENT_WAIT,
			)
			expect(isRendered(summary)).toBe(false)
			expect([...document.querySelectorAll('#contents nav')].filter(isRendered)).toHaveLength(1)
			expect(
				[...document.body.querySelectorAll('[style]')].map((element) => [
					element,
					element.getAttribute('style'),
				]),
			).toEqual(styles)
			await page.getByRole('heading', { name: 'Veneer', exact: true }).click()
			await waitForCondition('the planted disclosure folds', () => !disclosure.open, COMPONENT_WAIT)
			await page.viewport(390, 844)
			await openContents()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(resolveRendered('link', 'Containers'))
			await pressKeys('{Shift>}{Tab}{Tab}{/Shift}')
			expect(document.activeElement).toBe(resolveRendered('button', 'Dark'))
			await waitForCondition(
				'the Contents drawer folds after focusout',
				() =>
					readStyle(panel, 'visibility') === 'hidden' &&
					!['show', 'showing', 'hiding'].some((name) => panel.classList.contains(name)),
				COMPONENT_WAIT,
			)
			expect(readStates(summary)).toContain('collapsed')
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
						Number.parseFloat(document.documentElement.style.scrollPaddingTop) ===
						header.getBoundingClientRect().height + 8,
					COMPONENT_WAIT,
				)
				for (const name of ['Live components', 'Containers']) {
					await clickContents(name)
					if (width === 390)
						assert.include(
							readStates(
								requireValue(document.querySelector('summary[aria-controls="contents-panel"]')),
							),
							'collapsed',
						)
					const heading = page.getByRole('heading', { name, exact: true, level: 3 }).element()
					await waitForCondition(
						'the contents heading settles below the toolbar',
						() =>
							Math.abs(
								heading.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 8,
							) < 1,
						COMPONENT_WAIT,
					)
					expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(
						header.getBoundingClientRect().bottom,
					)
					if (width === 1280) {
						assert.equal(sticky.getBoundingClientRect().top, header.getBoundingClientRect().bottom)
						assert.equal(sticky.getBoundingClientRect().bottom, innerHeight)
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
				await clickContents('Live components')
				const heading = page
					.getByRole('heading', { name: 'Live components', exact: true, level: 3 })
					.element()
				await waitForCondition(
					'the removed offset exposes the covered heading',
					() => Math.abs(heading.getBoundingClientRect().top) < 1,
					COMPONENT_WAIT,
				)
				expect(heading.getBoundingClientRect().top).toBeLessThan(
					header.getBoundingClientRect().bottom,
				)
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

	it('mounts a fresh page under the defaults on a second start after destroy', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			showcase.destroy()
			expect(document.querySelectorAll('main#content')).toHaveLength(0)

			showcase.start()
			expect(document.title).toBe(TITLE)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles'])
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Light color mode')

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
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap', 'veneer-styles'])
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
			await clickAccessible('button', 'Show the upload toast')
			expect(upload.visible).toBe(true)
			upload.hide()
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
			resolveAccessible('link', 'Open the export')
			const linked = { x: scrollX, y: scrollY, href }
			await clickAccessible('link', 'Open the export')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(linked)
			resolveAccessible('button', 'Book shipment')
			const submitted = { x: scrollX, y: scrollY, href }
			await clickAccessible('button', 'Book shipment')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(submitted)
			await clickAccessible('link', 'Feedback')
			expect(location.hash).toBe('#feedback')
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
			const form = requireValue(main.querySelector('form'))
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
