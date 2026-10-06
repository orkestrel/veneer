import type { PartitionMemo, PartitionOptions, TailwindReading } from './setupBrowser.js'
import preflight from '../node_modules/tailwindcss/preflight.css?raw'
import { FACES, THEMES } from '@app/browser'
import { CLASS_NAMES } from '@src/core'
import {
	COLLAPSE_EVENTS,
	Registry,
	createButtonPlugin,
	createCollapse,
	createToast,
} from '@src/browser'
import {
	buildEnginePlugin,
	openContents,
	clickContents,
	collectOverflows,
	parseProgressFraction,
	readProgressLengths,
	readPanelLengths,
	buildConflict,
	buildOverlayHolds,
	readOverlayHolds,
	readTouchListeners,
	readAnchorStylesheet,
	isCDPSender,
	readCDPField,
	countCDPListeners,
	BROWSER_PROOFS,
	parkShowcasePointer,
	readStrayTipPanels,
	collectMissingShowcaseClasses,
	collectShowcaseReferences,
	collectShowcaseScrollers,
	collectFrozenShowcase,
	readFrozenShowcase,
	guardShowcaseScenarios,
	isModalSettled,
	clickDialogBackdrop,
	readShowcaseChrome,
	readOutlineColors,
	readOpenShowcase,
	collectShowcaseControls,
	collectShowcaseTabStops,
	walkShowcaseFocus,
	readShowcasePointer,
	settleShowcaseScroll,
	pressScrollKey,
	readScrollspySelection,
	readShowcaseWindow,
	observeShowcaseStability,
	observeShowcaseRefusal,
	REFUSAL_ATTRIBUTES,
	collectComponentSignatures,
	collectSelectorMatches,
	collectComponentPreservation,
	collectCurationCopies,
	collectPreservationIndex,
	mapReading,
	readTokenScales,
	attributeChromeToken,
	buildScrollspy,
	settleScrollspy,
} from './setupBrowser.js'
import {
	createRecorder,
	createTeardown,
	executeScenarios,
	requireValue,
	waitForCondition,
	waitForEvent,
	waitForDelay,
} from '@orkestrel/test'
import {
	MEDIA_STAGE,
	stageMedia,
	pressKeys,
	releaseMedia,
	build,
	clickAccessible,
	clickAccessibleWithin,
	hoverAccessible,
	waitForAnimations,
	waitForFrame,
	isOutsideViewport,
	createHarness,
	createPointerEvent,
	matchesColor,
	readName,
	readPerception,
	readRole,
	readStates,
	isRendered,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { page, userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'

describe('Scrollspy delivery witness', () => {
	it('waits for each realm at initial, changed, and unchanged intersections', async () => {
		const fixture = buildScrollspy()
		const oracle = await createOracle({ plugin: 'ScrollSpy', markup: fixture.markup })
		oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
		document.body.append(fixture.element)
		try {
			for (const spy of [
				requireValue(oracle.root.querySelector<HTMLElement>('#spy')),
				fixture.spy,
			]) {
				const realm = requireValue(spy.ownerDocument.defaultView)
				const readings = createRecorder<readonly [readonly IntersectionObserverEntry[]]>()
				const observer = new realm.IntersectionObserver(readings.handler, {
					root: spy,
					rootMargin: '0px 0px -25%',
					threshold: [0.1, 0.5, 1],
				})
				try {
					for (const id of ['first', 'second', 'café'])
						observer.observe(requireValue(spy.querySelector(`[id="${id}"]`)))
					await settleScrollspy(spy)
					expect(
						readings.calls.flatMap(([entries]) => entries.map((entry) => entry.target.id)),
					).toEqual(['first', 'second', 'café'])
					spy.scrollTo({ top: 420, behavior: 'instant' })
					await settleScrollspy(spy)
					expect(
						readings.calls
							.at(-1)?.[0]
							.some((entry) => entry.target.id === 'second' && entry.isIntersecting),
					).toBe(true)
					const count = readings.count
					spy.scrollTo({ top: 430, behavior: 'instant' })
					await settleScrollspy(spy)
					expect(readings.count).toBe(count)
				} finally {
					observer.disconnect()
				}
			}
		} finally {
			oracle.destroy()
			fixture.element.remove()
		}
	})
})

describe('consumer plugin recorder', () => {
	it.each([
		CLASS_NAMES.bootstrap.components.tooltip.base,
		CLASS_NAMES.bootstrap.components.popover.base,
	])('reads stray %s panels without the owned panel or nested specimens', (base) => {
		const stray = document.createElement('div')
		const owned = document.createElement('div')
		const main = document.createElement('main')
		const specimen = document.createElement('div')
		for (const element of [stray, owned, specimen]) element.classList.add(base)
		main.append(specimen)
		document.body.append(stray, owned, main)
		try {
			expect(readStrayTipPanels(owned)).toEqual([stray])
			expect(readStrayTipPanels(undefined)).toEqual([stray, owned])
			stray.remove()
			expect(readStrayTipPanels(owned)).toEqual([])
		} finally {
			stray.remove()
			owned.remove()
			main.remove()
		}
	})
	it('includes the composition proof in the authored browser proof population', () => {
		expect(BROWSER_PROOFS['./src/browser/integration.test.ts']).toContain(
			"describe('browser composition'",
		)
		expect(BROWSER_PROOFS['./src/browser/Veneer.test.ts']).toContain(
			"describe('engine contexts and routing'",
		)
	})
	it('reads computed author anchors and independently anchored geometry', () => {
		const root = render(
			'<button style="position:fixed;left:120px;top:180px;width:100px;height:40px;anchor-name:--reader-author, --reader-owned">Host</button><div style="position:fixed;position-anchor:--reader-author;left:anchor(left);top:anchor(bottom);width:10px;height:10px">Follower</div>',
		)
		try {
			expect(
				readAnchorStylesheet(
					requireValue(root.querySelector('button')),
					requireValue(root.querySelector('div')),
					'--reader-owned',
				),
			).toEqual([
				{ path: 'reference', property: 'anchor', value: '--reader-author' },
				{ path: 'follower', property: 'position', value: '120,220' },
			])
		} finally {
			root.remove()
		}
	})
	it('narrows a CDP session and its replies without the provider types', () => {
		expect(isCDPSender({ send: () => Promise.resolve(undefined) })).toBe(true)
		expect(isCDPSender({ send: 'DOM.getDocument' })).toBe(false)
		expect(isCDPSender(undefined)).toBe(false)
		expect(readCDPField({ object: { objectId: 'node-1' } }, ['object', 'objectId'])).toBe('node-1')
		expect(readCDPField({ object: 'node-1' }, ['object', 'objectId'])).toBeUndefined()
		expect(readCDPField(undefined, ['searchId'])).toBeUndefined()
		const reply = { listeners: [{ type: 'mouseover' }, { type: 'click' }, { type: 'mouseover' }] }
		expect(countCDPListeners(reply, 'mouseover')).toBe(2)
		expect(countCDPListeners(reply, 'keydown')).toBe(0)
		expect(countCDPListeners({ listeners: 'none' }, 'mouseover')).toBe(0)
	})
	it('reads native listeners with a sentinel control and restores the host attribute', async () => {
		const root = render('<button data-veneer-listeners="author">Host</button>')
		const host = requireValue(root.querySelector('button'))
		const controller = new AbortController()
		try {
			expect(await readTouchListeners(host)).toBe(0)
			host.addEventListener('mouseover', () => {}, { signal: controller.signal })
			expect(await readTouchListeners(host)).toBe(1)
			controller.abort()
			expect(await readTouchListeners(host)).toBe(0)
			expect(host.getAttribute('data-veneer-listeners')).toBe('author')
		} finally {
			controller.abort()
			root.remove()
		}
	})
	it('constructs a real registered family and rejects an unknown family', () => {
		const host = build('button')
		const hook = createRecorder<readonly [Event]>()
		const component = buildConflict('button', host, hook.handler)
		try {
			expect(new Registry(document).component(createButtonPlugin(), host)).toBe(component)
			host.dispatchEvent(new Event('toggle.vn.button'))
			expect(hook.count).toBe(1)
			expect(() => buildConflict('unknown', host, hook.handler)).toThrow('Unknown family unknown')
		} finally {
			component.destroy()
		}
		expect(new Registry(document).component(createButtonPlugin(), host)).toBeUndefined()
	})
	it('records creation, typed dispatch, and clearing around a real DOM lifetime', () => {
		const fixture = buildEnginePlugin()
		const registry = new Registry(document)
		const host = build('button')
		const component = fixture.plugin.create(host, registry)
		try {
			expect(fixture.creations.count).toBe(1)
			expect(fixture.plugin.is(component)).toBe(true)
			expect(registry.component(fixture.plugin, host)).toBe(component)
			requireValue(fixture.plugin.routes[0]).execute({ trigger: host, registry })
			expect(fixture.dispatches.calls[0]?.[0]).toBe(component)
			const event = new Event('mechanics-clear')
			fixture.plugin.clear?.execute(event, registry)
			expect(fixture.clears.calls[0]?.[0]).toBe(event)
			expect(fixture.clears.calls[0]?.[1].component(host)).toBe(component)
		} finally {
			component.destroy()
		}
		expect(registry.component(fixture.plugin, host)).toBeUndefined()
	})
})
import {
	BODY_BACKGROUNDS,
	BUTTON_SCENARIOS,
	ALERT_SCENARIOS,
	COMPONENT_TABLES,
	MODAL_SCENARIOS,
	NAVBAR_SCENARIOS,
	COMPONENT_WAIT,
	DIALOG_DROPDOWN_SCENARIOS,
	sequenceComponentScenarios,
	FACE_SCENARIOS,
	executeShowcaseHarness,
	LEAKED_VALUES,
	ORACLE_EVENTS,
	PREFLIGHT_PSEUDOS,
	TAILWIND_MEDIUM,
	TAILWIND_READINGS,
	THEME_SCENARIOS,
	TOAST_SCENARIOS,
	applyFace,
	applyTheme,
	buildAlert,
	buildJourney,
	indexByName,
	startJourneyVeneer,
	buildComponent,
	buildModal,
	buildPairScenarios,
	buildShowcase,
	clickDialogControl,
	clickNavigationControl,
	collectBootstrapGroups,
	collectContrastSubjects,
	collectDepartures,
	collectPartition,
	readPartitionRules,
	resolvePartitionProperty,
	readPartitionValue,
	comparePartitionRanks,
	collectOverlays,
	collectPseudos,
	compareTranscripts,
	DepartureLedger,
	matchesTipAnchors,
	TIP_TRANSCRIPT_SAMPLE,
	countDialogs,
	createKeyboardEvent,
	createOracle,
	createPlacementFixture,
	destroyShowcase,
	isDimension,
	parseTheme,
	readFace,
	readEngineOutput,
	readPlacementGeometry,
	readPressed,
	readSelection,
	readSurface,
	readTailwind,
	readTailwindSet,
	readTheme,
	recordTranscript,
	readTipTranscript,
	normalizeTipTranscript,
	dropTipPlacement,
	renderTranscriptReading,
	resolveExpectation,
	resolveSpecimen,
	runSteps,
	traverseFocus,
	waitForPaint,
} from './setupBrowser.js'
import {
	adoptSheet,
	attributeDeparture,
	collectPreflightPseudos,
	readClassLonghands,
	readLonghands,
} from './setupStyles.js'

const teardown = createTeardown()
afterEach(async () => {
	try {
		await teardown.destroy()
		destroyShowcase()
	} finally {
		await parkShowcasePointer()
	}
})

const PADDING: TailwindReading = requireValue(
	TAILWIND_READINGS.find(
		({ specimen, subject }) =>
			specimen === 'Tailwind padding on a Bootstrap button' && subject === 'button',
	),
)

describe('showcase mount', () => {
	it('opens Contents idempotently and folds it after a section pick', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const href = location.href
		try {
			await buildShowcase()
			const summary = requireValue(
				document.querySelector('summary[aria-controls="contents-panel"]'),
			)
			const panel = requireValue(document.getElementById('contents-panel'))
			await openContents()
			expect(readStates(summary)).toContain('expanded')
			expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
			await openContents()
			expect(readStates(summary)).toContain('expanded')
			await clickContents('Accordion')
			expect(location.hash).toBe('#accordion')
			expect(readStates(summary)).toContain('collapsed')
			expect(readStyle(panel, 'visibility')).toBe('hidden')
			expect(
				['show', 'showing', 'hiding'].filter((name) => panel.classList.contains(name)),
			).toEqual([])
			await expect(clickAccessibleWithin('Contents', 'link', 'Accordion')).rejects.toThrow(
				'Interactive target "Accordion" is not reachable inside "Contents"',
			)
			for (const name of ['Background', 'Float', 'Text']) {
				await clickContents(name)
				expect(location.hash).toBe(`#${name.toLowerCase()}`)
				expect(readStates(summary)).toContain('collapsed')
			}
			await page.viewport(1280, 800)
			await openContents()
			expect(isRendered(summary)).toBe(false)
			expect(readStates(summary)).toContain('collapsed')
			expect(isRendered(requireValue(panel.querySelector('nav')))).toBe(true)
		} finally {
			await parkShowcasePointer()
			history.replaceState(null, '', href)
			await page.viewport(original.width, original.height)
		}
	})
	it('prepares every journey mount at its declared viewport and color mode', async () => {
		try {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await buildJourney({ name: 'dark-390', width: 390, height: 844 }, true)
				expect([innerWidth, innerHeight, readTheme(), readFace()]).toEqual([
					390,
					844,
					'dark',
					'bootstrap',
				])
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
				expect([innerWidth, innerHeight, readTheme(), readFace()]).toEqual([
					1280,
					800,
					'light',
					'bootstrap',
				])
			} finally {
				await page.viewport(original.width, original.height)
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it.each([false, true])('declares motion %s before mounting the engine page', async (motion) => {
		try {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, motion)
				expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(!motion)
				startJourneyVeneer()
				const button = page.getByRole('button', { name: 'Depot hours', exact: true }).element()
				const panel = requireValue(
					document.getElementById(requireValue(button.getAttribute('aria-controls'))),
				)
				await clickAccessible('button', 'Depot hours')
				expect(
					panel
						.getAnimations()
						.some(
							(animation) =>
								animation instanceof CSSTransition && animation.playState === 'running',
						),
				).toBe(motion)
			} finally {
				destroyShowcase()
				if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it('refuses default motion while a reduced stage holds', async () => {
		try {
			try {
				await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
				await expect(
					buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true),
				).rejects.toThrow('Default-motion journey found reduced motion')
			} finally {
				destroyShowcase()
				if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it('indexes names while refusing missing and requested repeated names', () => {
		const root = render('<h3>Unique</h3><h3>Repeated</h3><h3>Repeated</h3><h3 hidden>Hidden</h3>')
		try {
			const lookup = indexByName('heading', { level: 3 })
			expect(readName(lookup('Unique'))).toBe('Unique')
			expect(() => lookup('Missing')).toThrow('Role heading name "Missing" resolves to 0 elements')
			expect(() => lookup('Repeated')).toThrow(
				'Role heading name "Repeated" resolves to 2 elements',
			)
			expect(() => lookup('Hidden')).toThrow('Role heading name "Hidden" resolves to 0 elements')
		} finally {
			root.remove()
		}
	})

	it('mounts one page per build and removes it on destroy', async () => {
		try {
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
		} finally {
			await parkShowcasePointer()
		}
	})
})

describe('component statechart setup', () => {
	it('removes the preceding popover before clicking the next specimen', async () => {
		const controller = new AbortController()
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await buildJourney(variant, true)
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'popover'))
			const first = requireValue(
				table.scenarios.find(({ specimen }) => specimen.control === 'Delivery status'),
			)
			const second = requireValue(
				table.scenarios.find(({ specimen }) => specimen.control === 'Billing status'),
			)
			const previous = await buildComponent(first, variant)
			await first.arrange(previous, 'shown')
			const panel = requireValue(
				document.getElementById(
					requireValue(previous.buttons?.get(previous.control)?.getAttribute('aria-describedby')),
				),
			)
			const context = await buildComponent(second, variant)
			const trigger = requireValue(context.buttons?.get(context.control))
			const readings =
				createRecorder<readonly [boolean, readonly Element[], Element | null, boolean]>()
			trigger.addEventListener(
				'pointerdown',
				(event) => {
					const box = trigger.getBoundingClientRect()
					readings.handler(
						panel.isConnected,
						readStrayTipPanels(undefined),
						document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
						event.isTrusted,
					)
				},
				{ signal: controller.signal },
			)
			await second.arrange(context, 'shown')
			expect(readings.calls).toEqual([[false, [], trigger, true]])
			expect(table.state(context)).toBe('shown')
			const owned = requireValue(
				document.getElementById(requireValue(trigger.getAttribute('aria-describedby'))),
			)
			await second.arrange(context, 'shown')
			expect(owned.isConnected).toBe(true)
			expect(readings.count).toBe(1)
		} finally {
			controller.abort()
			await parkShowcasePointer()
		}
	}, 30_000)
	it.each([true, false])('fires scrollend for ArrowDown with motion=%s', async (motion) => {
		try {
			await stageMedia({ motion })
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			startJourneyVeneer()
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-390'))
			const row = requireValue(table.scenarios[0])
			await row.arrange(row.specimen, 'Feedback')
			const region = page.getByRole('region', { name: row.specimen.region, exact: true }).element()
			const before = region.scrollTop
			expect(Math.ceil(before + region.clientHeight)).toBeLessThan(region.scrollHeight)
			expect(document.activeElement).toBe(region)
			const [events] = await Promise.all([
				waitForEvent<readonly [Event]>(
					(listener) => {
						region.addEventListener('scrollend', listener)
						return () => region.removeEventListener('scrollend', listener)
					},
					'the region emits scrollend for ArrowDown',
					COMPONENT_WAIT,
				),
				pressKeys('{ArrowDown}'),
			])
			expect(events[0].target).toBe(region)
			expect(region.scrollTop).toBeGreaterThan(before)
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	})
	it.each([true, false])(
		'reads scrollspy selection after the intersection wait with motion=%s',
		async (motion) => {
			try {
				await stageMedia({ motion })
				await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
				startJourneyVeneer()
				const table = requireValue(
					COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-390'),
				)
				const row = requireValue(table.scenarios[0])
				await row.arrange(row.specimen, 'Feedback')
				const region = page
					.getByRole('region', { name: row.specimen.region, exact: true })
					.element()
				const navigation = requireValue(row.specimen.navigation)
				if (!(region instanceof HTMLElement))
					throw new Error('Scrollspy region is not an HTML element')
				expect(readScrollspySelection(row.specimen)).toBe('Feedback')
				await pressScrollKey(region, '{End}', navigation)
				expect(readScrollspySelection(row.specimen)).toBe('Motion')
				await pressScrollKey(region, '{Home}', navigation)
				expect(readScrollspySelection(row.specimen)).toBe('Feedback')
				await pressScrollKey(region, '{PageDown}', navigation)
				expect(region.scrollTop).toBeGreaterThan(0)
				const top = region.scrollTop
				await pressScrollKey(region, '{PageUp}', navigation)
				expect(region.scrollTop).toBeLessThan(top)
				await pressScrollKey(region, '{ArrowDown}', navigation)
				const down = region.scrollTop
				await pressScrollKey(region, '{ArrowUp}', navigation)
				expect(region.scrollTop).toBeLessThan(down)
			} finally {
				await parkShowcasePointer()
				await releaseMedia()
			}
		},
	)
	it('settles a boundary End through the outer page and leaves Escape unchanged', async () => {
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			startJourneyVeneer()
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-390'))
			const row = requireValue(table.scenarios[0])
			await row.arrange(row.specimen, 'Motion')
			const region = page.getByRole('region', { name: row.specimen.region, exact: true }).element()
			const navigation = requireValue(row.specimen.navigation)
			if (!(region instanceof HTMLElement))
				throw new Error('Scrollspy region is not an HTML element')
			const top = region.scrollTop
			const before = scrollY
			expect(Math.ceil(top + region.clientHeight)).toBe(region.scrollHeight)
			expect(document.activeElement).toBe(region)
			await pressScrollKey(region, '{End}', navigation)
			expect(region.scrollTop).toBe(top)
			expect(scrollY).toBeGreaterThan(before)
			expect(document.activeElement).toBe(region)
			const settled = scrollY
			await settleShowcaseScroll()
			expect(scrollY).toBe(settled)
			await pressScrollKey(region, '{Escape}', navigation)
			expect(region.scrollTop).toBe(top)
			expect(readScrollspySelection(row.specimen)).toBe('Motion')
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	})
	it('refuses an unreachable scrollspy destination at the bottom before input or a scroll wait', async () => {
		const recorder = createRecorder<readonly [Event]>()
		const controller = new AbortController()
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			startJourneyVeneer()
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-390'))
			const row = requireValue(table.scenarios[0])
			await row.arrange(row.specimen, 'Motion')
			const region = page.getByRole('region', { name: row.specimen.region, exact: true }).element()
			const top = region.scrollTop
			expect(Math.ceil(top + region.clientHeight)).toBe(region.scrollHeight)
			region.blur()
			if (!(region instanceof HTMLElement))
				throw new Error('Scrollspy region is not an HTML element')
			document.addEventListener('keydown', recorder.handler, { signal: controller.signal })
			await expect(row.act(row.specimen, 'down:Feedback')).rejects.toThrow(
				'Scrolling {ArrowDown} cannot reach Feedback',
			)
			expect(recorder.count).toBe(0)
			expect(region.scrollTop).toBe(top)
			await expect(
				pressScrollKey(region, '{ArrowUp}', requireValue(row.specimen.navigation)),
			).rejects.toThrow('has focus outside its region: <body')
			expect(recorder.count).toBe(0)
		} finally {
			controller.abort()
			await parkShowcasePointer()
			await releaseMedia()
		}
	})
	it.each(
		MODAL_SCENARIOS.filter(
			({ specimen, transition }) =>
				specimen.control === 'Open the static dialog' &&
				(transition.event === 'escape:shown' || transition.event === 'backdrop:shown'),
		),
	)('records the modal bounce through $transition.event under reduced motion', async (row) => {
		const cleanup = createTeardown()
		cleanup.add(releaseMedia)
		cleanup.add(parkShowcasePointer)
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await stageMedia({ motion: false })
			await buildJourney(variant, false)
			const context = await buildComponent(row, variant)
			await row.arrange(context, row.transition.from)
			const host = page
				.getByRole('dialog', { name: requireValue(context.dialog), exact: true })
				.element()
			const records: MutationRecord[] = []
			const observer = new MutationObserver((mutations) => records.push(...mutations))
			observer.observe(host, { attributes: true, attributeOldValue: true, childList: true })
			try {
				if (row.transition.event === 'escape:shown') await pressKeys('{Escape}')
				else await clickDialogBackdrop(requireValue(context.dialog))
				await waitForCondition(
					'the modal bounce settles',
					() => isModalSettled(host),
					COMPONENT_WAIT,
				)
			} finally {
				records.push(...observer.takeRecords())
				observer.disconnect()
			}
			const changes = records.filter((record) => record.attributeName === 'class')
			const states = changes.map((record) => record.oldValue?.split(/\s+/u) ?? [])
			states.push([...host.classList])
			const name = CLASS_NAMES.bootstrap.components.modal.static
			expect(
				states.some((state, index) => !state.includes(name) && states[index + 1]?.includes(name)),
			).toBe(true)
			expect(
				states.some(
					(state, index) => state.includes(name) && states[index + 1]?.includes(name) === false,
				),
			).toBe(true)
			expect(isModalSettled(host)).toBe(true)
		} finally {
			await cleanup.destroy()
		}
	})

	it('settles the static dialog refusals before guarded acts return under reduced motion', async () => {
		const cleanup = createTeardown()
		cleanup.add(releaseMedia)
		cleanup.add(parkShowcasePointer)
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await stageMedia({ motion: false })
			await buildJourney(variant, false)
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'modal'))
			const rows = guardShowcaseScenarios(table).filter(
				({ specimen, transition }) =>
					specimen.control === 'Open the static dialog' &&
					(transition.event === 'escape:shown' || transition.event === 'backdrop:shown'),
			)
			expect(rows.map((row) => row.transition.event)).toEqual(['escape:shown', 'backdrop:shown'])
			for (const row of rows) {
				const context = await buildComponent(row, variant)
				await row.arrange(context, row.transition.from)
				const host = page
					.getByRole('dialog', { name: requireValue(context.dialog), exact: true })
					.element()
				await row.act(context, row.transition.event)
				expect(isModalSettled(host)).toBe(true)
			}
		} finally {
			await cleanup.destroy()
		}
	})

	it('settles accepted disclosure bursts and excludes refused clicks and sibling lifecycles', async () => {
		const cleanup = createTeardown()
		cleanup.add(releaseMedia)
		cleanup.add(parkShowcasePointer)
		try {
			const variant = { name: 'dark-390', width: 390, height: 844 }
			await buildJourney(variant, false)
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'collapse'))
			const row = requireValue(
				guardShowcaseScenarios(table).find(
					({ specimen, transition }) =>
						specimen.control === 'Expand details' &&
						transition.from === 'hidden' &&
						transition.event === '{Enter}{Enter}',
				),
			)
			const context = await buildComponent(row, variant)
			const trigger = requireValue(context.buttons?.get(context.control))
			const panel = requireValue(
				document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
			)
			const controller = new AbortController()
			cleanup.add(() => controller.abort())
			const events = createRecorder<readonly [Event]>()
			const inputs = createRecorder<readonly [Event]>()
			for (const name of Object.values(COLLAPSE_EVENTS))
				panel.addEventListener(name, events.handler, { signal: controller.signal })
			trigger.addEventListener('click', inputs.handler, { signal: controller.signal })
			const immediate = adoptSheet(`#${CSS.escape(panel.id)}.collapsing { transition: height 1s; }`)
			cleanup.add(() => immediate.release())
			const completion = new AbortController()
			cleanup.add(() => completion.abort())
			// Finishing native transitions makes both activations eligible before the next key arrives.
			trigger.addEventListener(
				'click',
				() => {
					for (const animation of panel.getAnimations()) animation.finish()
				},
				{ signal: completion.signal },
			)
			await row.arrange(context, row.transition.from)
			events.clear()
			inputs.clear()
			await row.act(context, row.transition.event)
			expect(inputs.count).toBe(2)
			expect(table.state(context)).toBe('hidden')
			expect(events.calls.map(([event]) => event.type)).toEqual([
				'show.bs.collapse',
				'shown.bs.collapse',
				'hide.bs.collapse',
				'hidden.bs.collapse',
			])
			await row.assert(context, row.transition.to)
			await row.arrange(context, row.transition.from)
			completion.abort()
			immediate.release()
			const delayed = adoptSheet(`#${CSS.escape(panel.id)}.collapsing { transition: opacity 1s; }`)
			cleanup.add(() => delayed.release())
			const outside = render('<div class="collapse">Unrelated panel</div>')
			cleanup.add(() => outside.remove())
			const sibling = requireValue(outside.querySelector<HTMLElement>('.collapse'))
			const component = createCollapse(sibling, { toggle: false })
			cleanup.add(() => component.destroy())
			const unrelated = createRecorder<readonly [Event]>()
			sibling.addEventListener('show.bs.collapse', unrelated.handler, { signal: controller.signal })
			trigger.addEventListener('click', () => component.show(), { signal: controller.signal })
			events.clear()
			inputs.clear()
			await row.act(context, row.transition.event)
			expect(inputs.count).toBe(2)
			expect(unrelated.count).toBe(1)
			expect(events.calls.map(([event]) => event.type)).toEqual([
				'show.bs.collapse',
				'shown.bs.collapse',
			])
			await row.assert(context, row.transition.to)
		} finally {
			await cleanup.destroy()
		}
	})

	it.each(
		NAVBAR_SCENARIOS.filter(
			({ specimen, transition }) =>
				specimen.navigation === 'Expands from xl' && transition.event === '{Escape}',
		),
	)(
		'settles disclosure arrangement at $transition.from when no CSS animation runs',
		async (row) => {
			try {
				const variant = { name: 'dark-390', width: 390, height: 844 }
				await buildJourney(variant, false)
				const context = await buildComponent(row, variant)
				const trigger = requireValue(context.buttons?.get(context.control))
				const panel = requireValue(
					document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
				)
				// Opacity stays unchanged, so only the engine's computed completion timer can settle this act.
				const sheet = adoptSheet('#navbar-expand-xl-menu.collapsing { transition: opacity 1s; }')
				const controller = new AbortController()
				const events = createRecorder<readonly [Event]>()
				try {
					for (const name of Object.values(COLLAPSE_EVENTS))
						panel.addEventListener(name, events.handler, { signal: controller.signal })
					await row.arrange(context, row.transition.from)
					expect(panel.getAnimations()).toEqual([])
					expect(events.calls.map(([event]) => event.type)).toEqual(
						row.transition.from === 'shown'
							? ['show.bs.collapse', 'shown.bs.collapse']
							: ['show.bs.collapse', 'shown.bs.collapse', 'hide.bs.collapse', 'hidden.bs.collapse'],
					)
					events.clear()
					await row.act(context, row.transition.event)
					await row.assert(context, row.transition.to)
					expect(events.calls).toEqual([])
				} finally {
					controller.abort()
					sheet.release()
				}
			} finally {
				await parkShowcasePointer()
				await releaseMedia()
			}
		},
	)
	it('waits for a component animation beyond the default condition budget', async () => {
		try {
			const root = render('<div>Settling component</div>')
			// 1,100 ms exceeds the library's 1,000 ms default and fits the 5,000 ms budget.
			const animation = root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1_100 })
			try {
				await waitForCondition(
					'the component animation finishes beyond the default budget',
					() => animation.playState === 'finished',
					COMPONENT_WAIT,
				)
				expect(animation.playState).toBe('finished')
			} finally {
				animation.cancel()
				root.remove()
			}
		} finally {
			await parkShowcasePointer()
		}
	})
	it('waits for a component animation beyond the default animation budget', async () => {
		try {
			const root = render('<div>Settling component</div>')
			// 1,100 ms exceeds the library's 1,000 ms default and fits the 5,000 ms budget.
			const animation = root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1_100 })
			try {
				await waitForAnimations(root, COMPONENT_WAIT)
				expect(animation.playState).toBe('finished')
			} finally {
				animation.cancel()
				root.remove()
			}
		} finally {
			await parkShowcasePointer()
		}
	})
	it('records Bootstrap accepting rapid sibling activations after both panels were initialized', async () => {
		try {
			await buildShowcase()
			const markup = page
				.getByRole('region', { name: 'Accordion', exact: true })
				.element().innerHTML
			const oracle = await createOracle({ plugin: 'Collapse', markup })
			try {
				const first = requireValue(
					oracle.document.querySelector<HTMLButtonElement>(
						'[data-bs-target="#accordion-default-shipping"]',
					),
				)
				const second = requireValue(
					oracle.document.querySelector<HTMLButtonElement>(
						'[data-bs-target="#accordion-default-returns"]',
					),
				)
				const panel = requireValue(oracle.document.getElementById('accordion-default-shipping'))
				second.click()
				await waitForCondition(
					'Bootstrap closes its initial panel',
					() => panel.classList.contains('collapse') && !panel.classList.contains('show'),
				)
				const secondPanel = requireValue(
					oracle.document.getElementById('accordion-default-returns'),
				)
				await waitForCondition(
					'Bootstrap opens the second panel',
					() =>
						secondPanel.classList.contains('collapse') && secondPanel.classList.contains('show'),
				)
				second.click()
				await waitForCondition(
					'Bootstrap closes the second panel',
					() =>
						secondPanel.classList.contains('collapse') && !secondPanel.classList.contains('show'),
				)
				const recorder = createRecorder<readonly [Event]>()
				for (const name of [
					'show.bs.collapse',
					'shown.bs.collapse',
					'hide.bs.collapse',
					'hidden.bs.collapse',
				])
					oracle.root.addEventListener(name, recorder.handler)
				first.click()
				second.click()
				await waitForCondition(
					'Bootstrap finishes both rapid activations',
					() => recorder.count === 4,
				)
				expect(recorder.calls.map(([event]) => event.type)).toEqual([
					'show.bs.collapse',
					'show.bs.collapse',
					'shown.bs.collapse',
					'shown.bs.collapse',
				])
				expect(first.getAttribute('aria-expanded')).toBe('true')
				expect(second.getAttribute('aria-expanded')).toBe('true')
			} finally {
				oracle.destroy()
			}
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)
	it('scopes a navigation toggle and refuses ambiguous or hidden controls', async () => {
		try {
			const root = render(
				'<nav aria-label="Harbor"><button>Toggle navigation</button></nav><nav aria-label="Notes"><button>Toggle navigation</button></nav>',
			)
			teardown.add(() => root.remove())
			const recorder = createRecorder<readonly [Event]>()
			root.addEventListener('click', recorder.handler)
			const navigation = page.getByRole('navigation', { name: 'Notes', exact: true })
			const control = navigation.getByRole('button').element()
			await clickNavigationControl('Notes', 'Toggle navigation')
			expect(recorder.calls[0]?.[0].target).toBe(control)
			expect(recorder.calls[0]?.[0].isTrusted).toBe(true)
			const duplicate = build('button', { text: 'Toggle navigation' })
			navigation.element().append(duplicate)
			await expect(clickNavigationControl('Notes', 'Toggle navigation')).rejects.toThrow(
				'Navigation "Notes" has 2 reachable buttons named "Toggle navigation"',
			)
			duplicate.remove()
			control.setAttribute('hidden', '')
			await expect(clickNavigationControl('Notes', 'Toggle navigation')).rejects.toThrow(
				'Navigation "Notes" has 0 reachable buttons named "Toggle navigation"',
			)
		} finally {
			await parkShowcasePointer()
		}
	})
	it('opens nested controls before reading their names and retains the region inventory', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			const button = requireValue(
				BUTTON_SCENARIOS.find(({ specimen }) => specimen.region === 'Live examples'),
			)
			const region = await buildComponent(button, variant)
			const nested = await buildComponent(requireValue(DIALOG_DROPDOWN_SCENARIOS[0]), variant)
			expect(countDialogs('Dialog example')).toBe(1)
			expect(nested.buttons?.get('Example menu')).toBe(
				page.getByRole('button', { name: 'Example menu', exact: true }).element(),
			)
			expect((await buildComponent(button, variant)).buttons).toBe(region.buttons)
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)
	it('scopes a dialog activation and refuses a duplicate or unreachable control', async () => {
		try {
			const root = render(
				'<div role="dialog" aria-label="Archive"><button>Close</button></div><div role="dialog" aria-label="Review"><button>Close</button></div>',
			)
			teardown.add(() => root.remove())
			const recorder = createRecorder<readonly [Event]>()
			root.addEventListener('click', recorder.handler)
			const dialog = page.getByRole('dialog', { name: 'Review', exact: true })
			const control = dialog.getByRole('button', { name: 'Close', exact: true }).element()
			await clickDialogControl('Review', 'Close')
			expect(recorder.calls[0]?.[0].target).toBe(control)
			expect(recorder.calls[0]?.[0].isTrusted).toBe(true)
			const duplicate = build('button', { text: 'Close' })
			dialog.element().append(duplicate)
			await expect(clickDialogControl('Review', 'Close')).rejects.toThrow(
				'Dialog "Review" has 2 reachable buttons named "Close"',
			)
			duplicate.remove()
			control.setAttribute('disabled', '')
			await expect(clickDialogControl('Review', 'Close')).rejects.toThrow(
				'Dialog "Review" has 0 reachable buttons named "Close"',
			)
		} finally {
			await parkShowcasePointer()
		}
	})
	it('chains compatible rows without losing rows or changing the input order', () => {
		const rows = [0, 1, 4, 7].map((index) => requireValue(BUTTON_SCENARIOS[index]))
		const before = [...rows]
		expect(sequenceComponentScenarios(rows)).toEqual([rows[0], rows[2], rows[1], rows[3]])
		expect(rows).toEqual(before)
		expect(sequenceComponentScenarios([])).toEqual([])
		expect(sequenceComponentScenarios([requireValue(rows[0]), requireValue(rows[0])])).toHaveLength(
			2,
		)
	})
	it('reuses one engine mount and restores a dismissed specimen before the next row', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			const button = requireValue(BUTTON_SCENARIOS[0])
			const alert = requireValue(ALERT_SCENARIOS[0])
			const first = await buildComponent(button, variant)
			const reused = await buildComponent(button, variant)
			expect(reused.buttons).toBe(first.buttons)
			expect(reused.tabs).toBe(first.tabs)
			const original = page.getByRole('main').element()
			const before = await buildComponent(alert, variant)
			expect(page.getByRole('main').element()).toBe(original)
			await clickAccessibleWithin('Alerts', 'button', 'Close')
			await waitForCondition(
				'alert leaves the page',
				() => !readPerception('Alerts').includes('Unsaved changes.'),
			)
			const after = await buildComponent(alert, variant)
			expect(after.buttons).not.toBe(before.buttons)
			expect(page.getByRole('main').element()).not.toBe(original)
			expect(readPerception('Alerts')).toContain('Unsaved changes.')
			destroyShowcase()
			expect(original.isConnected).toBe(false)
			expect(page.getByRole('main').elements()).toHaveLength(0)
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)

	it('declares distinct doors and an unchanged state in every component table', () => {
		expect(COMPONENT_TABLES.map(({ family }) => family)).toEqual([
			'button',
			'alert',
			'tooltip',
			'popover',
			'tab',
			'dropdown',
			'collapse',
			'accordion',
			'toast',
			'carousel',
			'offcanvas',
			'modal',
			'scrollspy-390',
			'navbar-390',
			'responsive-offcanvas-390',
			'scrollspy-1280',
			'navbar-1280',
			'responsive-offcanvas-1280',
		])
		for (const table of COMPONENT_TABLES) {
			expect(new Set(table.scenarios.map(({ transition }) => transition.name)).size).toBe(
				table.scenarios.length,
			)
			expect(table.scenarios.some(({ transition }) => transition.from === transition.to)).toBe(true)
		}
	})
	it('keeps wide navbar and drawer availability with an unchanged row in each table', () => {
		expect(
			requireValue(COMPONENT_TABLES.find(({ family }) => family === 'navbar-1280'))
				.scenarios.map(({ transition }) => transition.name)
				.sort(),
		).toEqual([
			'Expands from xxl hidden through click',
			'Expands from xxl shown through click',
			'Field notes hidden through click',
			'Field notes hidden through {Escape}',
			'Field notes shown through click',
		])
		expect(
			requireValue(COMPONENT_TABLES.find(({ family }) => family === 'responsive-offcanvas-1280'))
				.scenarios.map(({ transition }) => transition.event)
				.sort(),
		).toEqual(['0:click', 'escape:hidden', 'open:click'])
	})

	it('restores a dismissed toast only when the requested specimen has no show door', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			const dismiss = requireValue(
				TOAST_SCENARIOS.find(({ specimen }) => specimen.opener === undefined),
			)
			const show = requireValue(
				TOAST_SCENARIOS.find(({ specimen }) => specimen.opener !== undefined),
			)
			const before = await buildComponent(dismiss, variant)
			const original = page.getByRole('main').element()
			await clickAccessibleWithin(dismiss.specimen.region, 'button', dismiss.specimen.control)
			await waitForCondition(
				'the dismissed toast leaves the reading',
				() =>
					!readPerception(dismiss.specimen.region).includes(requireValue(dismiss.specimen.text)),
			)
			await buildComponent(show, variant)
			expect(page.getByRole('main').element()).toBe(original)
			const after = await buildComponent(dismiss, variant)
			expect(page.getByRole('main').element()).not.toBe(original)
			expect(after.buttons).not.toBe(before.buttons)
			expect(readPerception(dismiss.specimen.region)).toContain(dismiss.specimen.text)
			destroyShowcase()
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)
})

describe('traverseFocus', () => {
	it('reads role and name at each real Tab stop, passing a same-name control of another role', async () => {
		try {
			const root = render(
				'<button>Begin</button><button>Destination</button><input aria-label="Destination">',
			)
			teardown.add(() => root.remove())
			await clickAccessible('button', 'Begin')
			const reached = await traverseFocus('textbox', 'Destination')
			expect(document.activeElement).toBe(reached)
			expect([readRole(reached), readName(reached)]).toEqual(['textbox', 'Destination'])
		} finally {
			await parkShowcasePointer()
		}
	})

	it('refuses a hidden Tab stop before the destination', async () => {
		try {
			const root = render(
				'<button>Begin</button><button aria-hidden="true">Hidden</button><input aria-label="Destination">',
			)
			teardown.add(() => root.remove())
			await clickAccessible('button', 'Begin')
			await expect(traverseFocus('textbox', 'Destination')).rejects.toThrow(
				'Tab reached a hidden or disabled stop',
			)
		} finally {
			await parkShowcasePointer()
		}
	})

	it('refuses a missing destination after the available Tab order', async () => {
		try {
			const root = render('<button>Begin</button><button>End</button>')
			teardown.add(() => root.remove())
			await clickAccessible('button', 'Begin')
			await expect(traverseFocus('textbox', 'Destination')).rejects.toThrow(
				'Tab never reached textbox "Destination":',
			)
		} finally {
			await parkShowcasePointer()
		}
	})
})

describe('pressed readings', () => {
	it('reads the face and color mode the header buttons announce', async () => {
		try {
			await buildShowcase()
			expect(readPressed('Bootstrap')).toBe(true)
			expect(readPressed('Tailwind, no layer')).toBe(false)
			expect(readPressed('Tailwind + layer')).toBe(false)
			expect(readFace()).toBe('bootstrap')
			expect(readTheme()).toBe('light')
			await clickAccessible('button', 'Tailwind, no layer')
			expect(readFace()).toBe('unexcluded')
			await clickAccessible('button', 'Tailwind + layer')
			await clickAccessible('button', 'Dark')
			expect(readFace()).toBe('tailwindcss')
			expect(readTheme()).toBe('dark')
		} finally {
			await parkShowcasePointer()
		}
	})

	it('refuses a face group that announces two faces or none, and an absent button', () => {
		const both = render(
			'<button type="button" aria-pressed="true">Bootstrap</button><button type="button" aria-pressed="true">Tailwind, no layer</button><button type="button" aria-pressed="false">Tailwind + layer</button>',
		)
		teardown.add(() => both.remove())
		expect(() => readFace()).toThrow('The Stylesheets buttons announce 2 faces as pressed')
		for (const button of both.querySelectorAll('button'))
			button.setAttribute('aria-pressed', 'false')
		expect(() => readFace()).toThrow('The Stylesheets buttons announce 0 faces as pressed')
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
		try {
			const element = render('div', 'd-block')
			teardown.add(() => element.remove())
			const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 40 })
			expect(animation.playState).toBe('running')
			await waitForPaint()
			expect(animation.playState).toBe('finished')
		} finally {
			await parkShowcasePointer()
		}
	})
})

describe('applyFace and applyTheme', () => {
	it('select a face and a color mode through the header buttons', async () => {
		try {
			await buildShowcase()
			for (const face of ['bootstrap', 'unexcluded', 'tailwindcss'] as const) {
				await applyFace(face)
				expect(readFace()).toBe(face)
				for (const witness of TAILWIND_READINGS.slice(0, 2)) {
					expect(readTailwind(witness)).toBe(witness.values[face])
				}
			}
			await applyTheme('dark-390')
			expect(readTheme()).toBe('dark')
			expect(matchesColor(readStyle(document.body, 'background-color'), '#030712')).toBe(true)
			await applyFace('bootstrap')
			await applyTheme('light')
			expect(readTailwind(PADDING)).toBe('12px')
			expect(
				matchesColor(readStyle(document.body, 'background-color'), BODY_BACKGROUNDS.light),
			).toBe(true)
		} finally {
			await parkShowcasePointer()
		}
	})

	it('refuses a name that selects no theme and a page that renders no button', async () => {
		try {
			await expect(applyTheme('desktop')).rejects.toThrow('The name desktop selects no color mode')
			await expect(applyFace('tailwindcss')).rejects.toThrow(
				'No interactive element has the accessible name "Tailwind + layer"',
			)
		} finally {
			await parkShowcasePointer()
		}
	})
})

describe('specimen readings', () => {
	it('reports overflowing edges and ignores clipped, fixed, hidden, and zero-size controls', () => {
		const root = render(
			'<section id="control"><figure class="card" aria-labelledby="control-title" style="position:relative;width:100px;height:100px;margin:0;border:0"><div style="position:absolute;left:-2px;top:-2px;width:104px;height:104px" aria-hidden="true"></div><div style="position:absolute;inset:0;overflow:hidden"><div style="width:300px;height:300px"></div></div><div style="position:fixed;left:-100px;top:-100px;width:300px;height:300px"></div><div style="display:none;width:300px;height:300px"></div><div style="visibility:hidden;position:absolute;left:-50px;top:-50px;width:300px;height:300px"></div><div style="position:absolute;left:-50px;top:-50px;width:0;height:0"></div></figure></section>',
		)
		try {
			expect(collectOverflows(root)).toStrictEqual([
				{ figure: 'control-title', index: 0, edges: ['bottom', 'left', 'right', 'top'] },
			])
			const figure = requireValue(root.querySelector('figure'))
			figure.removeAttribute('aria-labelledby')
			expect(collectOverflows(root)[0]?.figure).toBe('control#1')
			const planted = requireValue(figure.firstElementChild)
			planted.setAttribute('style', 'position:absolute;left:-1px;top:-1px;width:102px;height:102px')
			expect(collectOverflows(root)).toStrictEqual([])
			planted.remove()
			expect(collectOverflows(root)).toStrictEqual([])
		} finally {
			root.remove()
		}
		expect(collectOverflows(document.createDocumentFragment())).toStrictEqual([])
	})
	it('reads progress fractions from a nonzero range and the content box of a stacked track', () => {
		const root = render(
			'<div role="progressbar" aria-label="Control" aria-valuenow="30" aria-valuemin="10" aria-valuemax="90" style="box-sizing:content-box;width:200px;padding:5px;border:2px solid"><div class="progress-bar" style="width:50px"></div></div><div class="progress-stacked" style="box-sizing:content-box;width:200px;padding:5px;border:2px solid"><div role="progressbar" aria-label="Stack control" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100" style="width:100px"><div class="progress-bar"></div></div></div>',
		)
		try {
			expect(readProgressLengths(root)).toStrictEqual([
				{ subject: 'Control', property: 'fill', actual: 50, expected: 50 },
				{ subject: 'Stack control', property: 'segment', actual: 100, expected: 100 },
			])
			const fill = requireValue(root.querySelector('.progress-bar'))
			fill.setAttribute('style', 'width:75px')
			expect(readProgressLengths(root)[0]?.actual).toBe(75)
			fill.setAttribute('style', 'width:50px')
			expect(readProgressLengths(root).every((row) => row.actual === row.expected)).toBe(true)
			const track = requireValue(root.querySelector('[role="progressbar"]'))
			for (const maximum of ['10', 'invalid']) {
				track.setAttribute('aria-valuemax', maximum)
				expect(() => readProgressLengths(root)).toThrow('Progress range is invalid')
			}
			track.setAttribute('aria-valuemax', '90')
			fill.remove()
			expect(() => readProgressLengths(root)).toThrow('Value is required')
		} finally {
			root.remove()
		}
		expect(readProgressLengths(document.createDocumentFragment())).toStrictEqual([])
	})
	it('reads half-stage panel dimensions and detects a displaced center', () => {
		const root = render(
			'<figure><div class="card-body"><div class="ratio" style="position:relative;width:200px;height:100px"><div class="z-3" style="position:absolute;left:0;top:0;width:100px;height:50px"></div><div class="z-2" style="position:absolute;left:50px;top:25px;width:100px;height:50px"></div><div class="z-1" style="position:absolute;right:0;bottom:0;width:100px;height:50px"></div></div></div></figure>',
		)
		try {
			expect(readPanelLengths(root).every((row) => row.actual === row.expected)).toBe(true)
			expect(
				readPanelLengths(root)
					.filter((row) => row.property === 'width')
					.map((row) => row.actual),
			).toStrictEqual([100, 100, 100])
			const center = requireValue(root.querySelector('.z-2'))
			const style = requireValue(center.getAttribute('style'))
			center.setAttribute('style', style.replace('left:50px', 'left:60px'))
			expect(
				readPanelLengths(root)
					.filter((row) => row.actual !== row.expected)
					.map((row) => row.property),
			).toStrictEqual(['x'])
			center.setAttribute('style', style)
			expect(readPanelLengths(root).every((row) => row.actual === row.expected)).toBe(true)
		} finally {
			root.remove()
		}
		expect(() => readPanelLengths(document.createElement('figure'))).toThrow('Value is required')
	})
	it('parses progress fractions and refuses invalid ranges', () => {
		expect(parseProgressFraction('30', '10', '90')).toBe(0.25)
		expect(parseProgressFraction('10', '10', '90')).toBe(0)
		expect(parseProgressFraction('90', '10', '90')).toBe(1)
		expect(parseProgressFraction('30', '10', '10')).toBeUndefined()
		expect(parseProgressFraction('30', '90', '10')).toBeUndefined()
		expect(parseProgressFraction('9', '10', '90')).toBeUndefined()
		expect(parseProgressFraction('91', '10', '90')).toBeUndefined()
		expect(parseProgressFraction('invalid', '10', '90')).toBeUndefined()
		expect(parseProgressFraction('30', 'invalid', '90')).toBeUndefined()
		expect(parseProgressFraction('30', '10', 'invalid')).toBeUndefined()
		expect(parseProgressFraction('Infinity', '10', '90')).toBeUndefined()
		expect(parseProgressFraction('', '10', '90')).toBeUndefined()
		expect(parseProgressFraction(null, '10', '90')).toBeUndefined()
	})
	it('uses the mapped sm minimum at an intermediate viewport', () => {
		const reading = requireValue(
			TAILWIND_READINGS.find(({ specimen }) => specimen === 'Mapped sm breakpoint'),
		)
		expect(resolveExpectation(reading, 'bootstrap', 600, 'light')).toBe('left')
		expect(resolveExpectation(reading, 'tailwindcss', 600, 'light')).toBe('center')
	})
	it('admits rendered chrome palette and radius pairs and refuses unrelated colors and geometry', () => {
		const root = render(
			'<header style="font-family: serif; color: #0d6efd; border-radius: 6px; width: 100px">Harbor</header>',
		)
		const element = requireValue(root.querySelector('header'))
		const theme = adoptSheet('body { --radius-md: 12px }')
		try {
			const scales = readTokenScales()
			const before = new Map([['0header', 'font-family: ' + readStyle(element, 'font-family')]])
			const departure = {
				block: 'header',
				element: '0header',
				property: 'color',
				before: readStyle(element, 'color'),
				after: 'rgb(21, 93, 252)',
			}
			element.style.color = '#155dfc'
			expect(readStyle(element, 'color')).toBe(departure.after)
			expect(attributeChromeToken(departure, [element], before, before, scales)).toBe('palette')
			element.style.color = '#123456'
			expect(
				attributeChromeToken(
					{ ...departure, after: readStyle(element, 'color') },
					[element],
					before,
					before,
					scales,
				),
			).toBeUndefined()
			const radius = requireValue(
				scales.find(
					({ property, before: literal }) =>
						property === 'border-top-left-radius' && literal === '6px',
				),
			)
			expect(radius.after).toBe('12px')
			element.style.borderTopLeftRadius = radius.after
			expect(
				attributeChromeToken(
					{
						...departure,
						property: radius.property,
						before: radius.before,
						after: readStyle(element, radius.property),
					},
					[element],
					before,
					before,
					scales,
				),
			).toBe('radius')
			const width = readStyle(element, 'width')
			element.style.width = '120px'
			expect(
				attributeChromeToken(
					{ ...departure, property: 'width', before: width, after: readStyle(element, 'width') },
					[element],
					before,
					before,
					scales,
				),
			).toBeUndefined()
		} finally {
			theme.release()
			root.remove()
		}
	})
	it('maps each token caption reading from its rendered Bootstrap subject through the record in both modes', async () => {
		const original = { width: innerWidth, height: innerHeight }
		try {
			await page.viewport(1280, 800)
			await buildShowcase()
			const rows = TAILWIND_READINGS.filter(({ specimen }) =>
				[
					'Primary button, page link, and focus ring',
					'Primary table colors',
					'Radius and shadow scales',
					'Mapped sm breakpoint',
					'Container, a name both systems declare',
					'Bootstrap table with bare cells',
					'Link in a Bootstrap alert',
				].includes(specimen),
			)
			for (const theme of ['light', 'dark'] as const) {
				await applyTheme(theme)
				await applyFace('bootstrap')
				const baseline = rows.map((reading) => readTailwind(reading))
				await applyFace('tailwindcss')
				const scales = readTokenScales()
				for (const [index, reading] of rows.entries()) {
					const element = requireValue(
						resolveSpecimen(reading.specimen).querySelector(reading.subject),
					)
					expect({
						specimen: reading.specimen,
						property: reading.property,
						theme,
						value: mapReading(element, reading.property, requireValue(baseline[index]), scales),
					}).toEqual({
						specimen: reading.specimen,
						property: reading.property,
						theme,
						value: resolveExpectation(reading, 'tailwindcss', 1280, theme),
					})
				}
			}
		} finally {
			await parkShowcasePointer()
			await page.viewport(original.width, original.height)
		}
	})
	it('documents the dark dropdown color outside the mapReading context prerequisite', async () => {
		try {
			await buildShowcase()
			await applyTheme('dark')
			await applyFace('bootstrap')
			const item = requireValue(
				document.querySelector('.dropdown-menu-dark .dropdown-item:not(.active):not(.disabled)'),
			)
			const before = readStyle(item, 'color')
			expect(before).toBe('rgb(222, 226, 230)')
			await applyFace('tailwindcss')
			expect(readStyle(item, 'color')).toBe('rgb(209, 213, 220)')
			expect(mapReading(item, 'color', before, readTokenScales())).toBe('rgb(229, 231, 235)')
		} finally {
			await parkShowcasePointer()
		}
	})
	it('documents the dark mark highlight background outside the mapReading context prerequisite', async () => {
		const mark = document.createElement('mark')
		try {
			await buildShowcase()
			await applyTheme('dark')
			await applyFace('bootstrap')
			// Bootstrap uses highlight-color for text; this carrier also reads it as a background.
			mark.style.backgroundColor = 'var(--bs-highlight-color)'
			document.body.append(mark)
			expect(mark.closest('[data-bs-theme]')?.getAttribute('data-bs-theme')).toBe('dark')
			const before = readStyle(mark, 'background-color')
			expect(before).toBe('rgb(222, 226, 230)')
			await applyFace('tailwindcss')
			expect(readStyle(mark, 'background-color')).toBe('rgb(209, 213, 220)')
			expect(mapReading(mark, 'background-color', before, readTokenScales())).toBe(
				'rgb(229, 231, 235)',
			)
		} finally {
			mark.remove()
			await parkShowcasePointer()
		}
	})
	it('maps palette and scale readings while keeping modal width independent of container width', async () => {
		try {
			await buildShowcase()
			await applyFace('tailwindcss')
			const scales = readTokenScales()
			const primary = requireValue(
				resolveSpecimen('Primary button, page link, and focus ring').querySelector('button'),
			)
			expect(mapReading(primary, 'color', 'rgb(222, 226, 230)', scales)).toBe('rgb(209, 213, 220)')
			expect(mapReading(primary, 'background-color', 'rgb(13, 110, 253)', scales)).toBe(
				'rgb(21, 93, 252)',
			)
			expect(mapReading(primary, 'padding-left', '12px', scales)).toBe('12px')
			expect(mapReading(primary, 'background-color', 'rgb(18, 52, 86)', scales)).toBe(
				'rgb(18, 52, 86)',
			)
			const container = document.createElement('div')
			container.className = 'container'
			const modal = document.createElement('div')
			modal.className = 'modal-xl'
			expect(mapReading(container, 'max-width', '1140px', scales)).toBe('1280px')
			expect(mapReading(modal, 'max-width', '1140px', scales)).toBe('1140px')
			const shadow = requireValue(
				scales.find(({ role, property }) => role === 'shadow' && property === 'box-shadow'),
			)
			expect(shadow.before).toBe('rgba(0, 0, 0, 0.15) 0px 8px 16px 0px')
			expect(mapReading(primary, 'box-shadow', shadow.before, scales)).toBe(
				'rgba(0, 0, 0, 0.1) 0px 4px 6px -1px, rgba(0, 0, 0, 0.1) 0px 2px 4px -2px',
			)
			await applyTheme('dark')
			expect(mapReading(primary, 'color', 'rgb(222, 226, 230)', scales)).toBe('rgb(229, 231, 235)')
		} finally {
			await parkShowcasePointer()
		}
	})
	it('resolves a specimen figure by its caption title and refuses an absent or doubled one', async () => {
		try {
			await buildShowcase()
			expect(resolveSpecimen('Collapse, a name both systems declare').localName).toBe('figure')
			expect(() => resolveSpecimen('Shipping manifest')).toThrow(
				'Specimen "Shipping manifest" names 0 figures',
			)
			const twin = render(
				'<figure aria-labelledby="twin-title"><figcaption id="twin-title">Collapse, a name both systems declare</figcaption></figure>',
			)
			teardown.add(() => twin.remove())
			expect(() => resolveSpecimen('Collapse, a name both systems declare')).toThrow(
				'Specimen "Collapse, a name both systems declare" names 2 figures',
			)
		} finally {
			await parkShowcasePointer()
		}
	})

	it('keeps set reader refusals and exact generated caption names', () => {
		const root = render(
			'<style>.lane-caption::before { content: "Generated " } .lane-caption::after { content: " end" }</style><figure aria-labelledby="lane-caption"><figcaption id="lane-caption" class="lane-caption"><span>Har</span><span>bor</span></figcaption><span style="opacity: .5">Value</span></figure><svg role="figure" aria-label="Vector"></svg>',
		)
		try {
			const reading = {
				...PADDING,
				specimen: 'Generated Harbor end',
				subject: 'span',
				property: 'opacity',
			}
			expect(resolveSpecimen(reading.specimen)).toBe(root.querySelector('figure'))
			expect(readTailwindSet([reading, reading])).toEqual([
				readTailwind(reading),
				readTailwind(reading),
			])
			expect(readTailwindSet([])).toEqual([])
			for (const [specimen, message] of [
				['Absent', 'Specimen "Absent" names 0 figures'],
				['Vector', 'Specimen "Vector" is not an HTML figure'],
				['Harbor', 'Specimen "Harbor" names 0 figures'],
			]) {
				const invalid = { ...reading, specimen: requireValue(specimen) }
				expect(() => readTailwind(invalid)).toThrow(message)
				expect(() => readTailwindSet([invalid])).toThrow(message)
			}
			const missing = { ...reading, subject: '.absent' }
			expect(() => readTailwindSet([missing])).toThrow(
				'Specimen "Generated Harbor end" holds no .absent',
			)
			const twin = requireValue(root.querySelector('figure')).cloneNode(true)
			root.append(twin)
			expect(() => readTailwindSet([reading])).toThrow(
				'Specimen "Generated Harbor end" names 2 figures',
			)
			expect(() => readTailwind(reading)).toThrow('Specimen "Generated Harbor end" names 2 figures')
		} finally {
			root.remove()
		}
	})

	it('keeps set readings equal to the single reader under every face', async () => {
		try {
			await buildShowcase()
			for (const face of ['bootstrap', 'unexcluded', 'tailwindcss'] as const) {
				await applyFace(face)
				expect(readTailwindSet(TAILWIND_READINGS)).toEqual(TAILWIND_READINGS.map(readTailwind))
			}
		} finally {
			await parkShowcasePointer()
		}
	}, 60_000)

	it('resolves the narrow value below the md breakpoint and the default value from it', () => {
		const reading = requireValue(TAILWIND_READINGS.find(({ narrow }) => narrow !== undefined))
		expect(resolveExpectation(reading, 'tailwindcss', TAILWIND_MEDIUM - 1)).toBe(
			reading.narrow?.tailwindcss,
		)
		expect(resolveExpectation(reading, 'tailwindcss', TAILWIND_MEDIUM)).toBe(
			reading.values.tailwindcss,
		)
		expect(resolveExpectation(PADDING, 'bootstrap', 1)).toBe('12px')
		const border = requireValue(
			TAILWIND_READINGS.find(
				({ specimen, subject }) =>
					specimen === 'Bootstrap table with bare cells' && subject === 'th',
			),
		)
		expect(resolveExpectation(border, 'tailwindcss', 390, 'light')).toBe('rgb(209, 213, 220)')
		expect(resolveExpectation(border, 'tailwindcss', 390, 'dark')).toBe('rgb(74, 85, 101)')
		expect(resolveExpectation(PADDING, 'tailwindcss', 390, 'dark')).toBe('32px')
	})

	describe.each([1280, 390])('at %i px', (width) => {
		it.each(['light', 'dark'] as const)(
			'reads every Tailwind reading the caption claims under the three faces in %s color mode',
			async (theme) => {
				const original = { width: innerWidth, height: innerHeight }
				try {
					await buildShowcase()
					await applyTheme(theme)
					await page.viewport(width, 1024)
					const readings: Array<{
						width: number
						theme: 'light' | 'dark'
						face: 'bootstrap' | 'unexcluded' | 'tailwindcss'
						values: string[]
					}> = []
					for (const face of ['bootstrap', 'unexcluded', 'tailwindcss'] as const) {
						await applyFace(face)
						readings.push({ width, theme, face, values: TAILWIND_READINGS.map(readTailwind) })
					}
					console.info('Tailwind specimen readings', JSON.stringify(readings))
					for (const { face, values } of readings) {
						expect(values, `${theme} ${width} ${face}`).toEqual(
							TAILWIND_READINGS.map((reading) => resolveExpectation(reading, face, width, theme)),
						)
					}
					await page.viewport(TAILWIND_MEDIUM, 1024)
					const alignment = requireValue(
						TAILWIND_READINGS.find(
							({ specimen, subject }) =>
								specimen === 'Responsive alignment at the md breakpoint' &&
								subject === '.text-center.text-md-start',
						),
					)
					const medium: string[] = []
					for (const face of ['bootstrap', 'unexcluded', 'tailwindcss'] as const) {
						await applyFace(face)
						medium.push(readTailwind(alignment))
					}
					console.info('Tailwind alignment at 768', JSON.stringify(medium))
					expect(medium).toEqual(['left', 'left', 'left'])
					expect(readTailwind(PADDING)).not.toBe(PADDING.values.bootstrap)
					expect(() => readTailwind({ ...PADDING, subject: '.absent' })).toThrow(
						`Specimen "${PADDING.specimen}" holds no .absent`,
					)
				} finally {
					await page.viewport(original.width, original.height)
					await parkShowcasePointer()
				}
			},
			// Rule R7: slowest 11,639.3 ms (390 px, dark; task75-u8-setup-1) times 1.1637, rounded up
			// to a second, plus the 5,000 ms ceiling is 19,000 ms; the 15,000 ms Vitest browser default fails that.
			19_000,
		)
	})
})

describe('component preservation readings', () => {
	it('counts a planted copy before a matching resolved rule and forces its departing tuple', () => {
		const element = document.createElement('p')
		element.className = 'cargo-probe'
		element.textContent = 'Departing cargo'
		document.body.append(element)
		teardown.add(() => element.remove())
		const before = {
			values: new Map([[element, readLonghands(element)]]),
			boxes: new Set([element]),
			text: new Set([element]),
		}
		const lifted = new CSSStyleSheet()
		const recipe = adoptSheet(
			'@layer bootstrap { .cargo-probe { opacity: .37 } :where(.cargo-probe) { opacity: .37 } }',
		)
		teardown.add(() => recipe.release())
		const after = { ...before, values: new Map([[element, readLonghands(element)]]) }
		const signatures = [{ key: 'cargo', elements: [element] }]
		const options = { sheets: [recipe.sheet], lifted, shared: new Set<string>(), tailwind: [] }
		for (const index of [undefined, collectPreservationIndex(signatures, [recipe.sheet, lifted])]) {
			const result = collectComponentPreservation(signatures, before, after, {
				...options,
				...(index ? { index } : {}),
			})
			expect(result.departures).toContainEqual(
				expect.objectContaining({
					longhand: 'opacity',
					before: '1',
					after: '0.37',
					cause: 'curated',
				}),
			)
			expect(result.causes.curated).toBe(1)
			expect(result.causes.resolved).toBe(0)
			const original = element.getAttribute('style')
			const forced = collectCurationCopies(signatures, result.departures, recipe.sheet)
			expect(forced.tested).toBe(1)
			expect(forced.hits).toEqual(result.departures)
			expect(element.getAttribute('style')).toBe(original)
			console.info(
				'Planted copy control',
				JSON.stringify({
					indexed: index !== undefined,
					causes: result.causes,
					tested: forced.tested,
					hits: forced.hits.length,
				}),
			)
		}
	})
	it('evaluates each distinct selector once per representative across sheets', () => {
		const recorder = createRecorder<readonly [Element, string]>()
		const name = `selector-recorder-${crypto.randomUUID()}`
		customElements.define(
			name,
			class extends HTMLElement {
				override matches<K extends keyof HTMLElementTagNameMap>(
					selector: K,
				): this is HTMLElementTagNameMap[K]
				override matches<K extends keyof SVGElementTagNameMap>(
					selector: K,
				): this is SVGElementTagNameMap[K]
				override matches<K extends keyof MathMLElementTagNameMap>(
					selector: K,
				): this is MathMLElementTagNameMap[K]
				override matches(selector: string): boolean
				override matches(selector: string): boolean {
					recorder.handler(this, selector)
					return super.matches(selector)
				}
			},
		)
		const carrier = document.createElement(name)
		carrier.classList.add('selector-carrier')
		const outside = document.createElement(name)
		const first = new CSSStyleSheet()
		const second = new CSSStyleSheet()
		const shared = { selector: '.selector-carrier' }
		const absent = { selector: '.selector-missing' }
		const sheets = new Map([
			[first, [shared, absent, shared]],
			[second, [absent, shared]],
		])
		const matches = collectSelectorMatches([carrier, outside, carrier], sheets)
		expect(recorder.calls).toEqual([
			[carrier, '.selector-carrier'],
			[outside, '.selector-carrier'],
			[carrier, '.selector-missing'],
			[outside, '.selector-missing'],
		])
		expect(matches.get(carrier)?.get(first)).toEqual([shared, shared])
		expect(matches.get(carrier)?.get(second)).toEqual([shared])
		expect(matches.get(outside)?.get(first)).toEqual([])
		expect(matches.get(outside)?.get(second)).toEqual([])
	})
	it('collects selector matches across sheets in scan order without evaluating conditions', async () => {
		const root = render(
			'<button class="selector-carrier">Harbor</button><span class="selector-carrier">Quay</span><i>Outside</i>',
		)
		const first = new CSSStyleSheet()
		first.replaceSync(
			'.selector-carrier { color: red } @media (width: 0px) { .selector-carrier { color: blue } } .selector-carrier::before { content: "Harbor" } .selector-carrier:hover { color: green }',
		)
		const second = new CSSStyleSheet()
		second.replaceSync(
			'.selector-carrier { color: black } button { color: white } .selector-carrier { color: gray }',
		)
		const empty = new CSSStyleSheet()
		try {
			await parkShowcasePointer()
			const elements = [...root.querySelectorAll('*')]
			const sheets = await readPartitionRules([first, second, empty])
			const matches = collectSelectorMatches(elements, sheets)
			expect([...matches.keys()]).toEqual(elements)
			for (const element of elements) {
				const actual = requireValue(matches.get(element))
				expect([...actual.keys()]).toEqual([first, second, empty])
				for (const [sheet, entries] of sheets) {
					const expected = entries.filter((entry) => element.matches(entry.selector))
					expect(actual.get(sheet)).toEqual(expected)
					for (const [index, entry] of expected.entries())
						expect(actual.get(sheet)?.[index]).toBe(entry)
				}
			}
			const button = requireValue(elements[0])
			expect(matches.get(button)?.get(first)).toHaveLength(2)
			expect(matches.get(button)?.get(second)).toHaveLength(3)
			expect(matches.get(requireValue(elements[2]))?.get(first)).toEqual([])
			expect(collectSelectorMatches([], sheets).size).toBe(0)
			expect(collectSelectorMatches([button], new Map()).get(button)?.size).toBe(0)
			await hoverAccessible('button', 'Harbor')
			expect(button.matches(':hover')).toBe(true)
			const hovered = collectSelectorMatches(elements, sheets)
			expect(hovered.get(button)?.get(first)).toHaveLength(3)
			expect(
				hovered
					.get(button)
					?.get(first)
					?.some(({ selector }) => selector.includes('::before')),
			).toBe(false)
		} finally {
			await parkShowcasePointer()
			root.remove()
		}
	})
	it('propagates the native invalid-selector error', () => {
		const element = document.createElement('div')
		const selector = '['
		const sheets = new Map([[new CSSStyleSheet(), [{ selector }]]])
		let native: unknown
		try {
			element.matches(selector)
		} catch (error) {
			native = error
		}
		expect(native).toBeInstanceOf(DOMException)
		if (!(native instanceof DOMException)) throw new Error('The native selector did not throw')
		expect(() => collectSelectorMatches([element], sheets)).toThrow(native.message)
		let actual: unknown
		try {
			collectSelectorMatches([element], sheets)
		} catch (error) {
			actual = error
		}
		expect(actual).toBeInstanceOf(DOMException)
		if (!(actual instanceof DOMException)) throw new Error('The helper did not throw')
		expect(actual.name).toBe(native.name)
		expect(actual.code).toBe(native.code)
	})
	it('reads nested media declarations through direct, uncached, and indexed preservation beside a flat control', () => {
		const root = render('<div class="card">Cargo</div>')
		const element = requireValue(root.querySelector('.card'))
		const baseline = adoptSheet('.card { opacity: 1 }')
		const before = {
			values: new Map([[element, readLonghands(element)]]),
			boxes: new Set([element]),
			text: new Set([element]),
		}
		baseline.release()
		try {
			for (const text of [
				'@layer base { .card { @media (min-width: 0px) { opacity: .5 } } }',
				'@layer base { @media (min-width: 0px) { .card { opacity: .5 } } }',
			]) {
				const recipe = adoptSheet(text)
				try {
					const signatures = [{ key: 'card', elements: [element] }]
					const options = {
						sheets: [recipe.sheet],
						lifted: new CSSStyleSheet(),
						shared: new Set<string>(),
						tailwind: [],
					}
					const after = {
						...before,
						values: new Map([[element, readLonghands(element)]]),
					}
					expect(after.values.get(element)?.get('opacity')).toBe('0.5')
					expect(attributeDeparture(element, 'opacity', { ...options, ancestors: new Map() })).toBe(
						'preflight',
					)
					const uncached = collectComponentPreservation(signatures, before, after, options)
					const indexed = collectComponentPreservation(signatures, before, after, {
						...options,
						index: collectPreservationIndex(signatures, [...options.sheets, options.lifted]),
					})
					for (const result of [uncached, indexed]) {
						expect(result.departures).toContainEqual(
							expect.objectContaining({ longhand: 'opacity', cause: 'preflight' }),
						)
						expect(result.causes.unattributed).toBe(0)
					}
					expect(indexed).toEqual(uncached)
				} finally {
					recipe.release()
				}
			}
		} finally {
			baseline.release()
			root.remove()
		}
	})
	it('shares preservation matches and refuses foreign sheets and missing representatives', () => {
		const root = render(
			'<section class="cargo"><div class="card">Cargo</div><div class="card">Freight</div></section>',
		)
		const elements = [...root.querySelectorAll('.card')]
		const element = requireValue(elements[0])
		const ancestor = requireValue(element.parentElement)
		const baseline = adoptSheet('.card { opacity: 1 } .cargo { white-space: normal }')
		const before = {
			values: new Map([ancestor, element].map((carrier) => [carrier, readLonghands(carrier)])),
			boxes: new Set(elements),
			text: new Set(elements),
		}
		const recipe = adoptSheet(
			'@layer base { .card { opacity: .5; overflow-y: auto } .cargo { white-space: nowrap } }',
		)
		try {
			baseline.release()
			const lifted = new CSSStyleSheet()
			const signatures = [{ key: 'card', elements }]
			const after = {
				...before,
				values: new Map([ancestor, element].map((carrier) => [carrier, readLonghands(carrier)])),
			}
			const options = {
				sheets: [recipe.sheet],
				lifted,
				shared: new Set<string>(),
				tailwind: [],
			}
			const index = collectPreservationIndex(signatures, [...options.sheets, options.lifted])
			const expected = collectComponentPreservation(signatures, before, after, options)
			expect(expected.causes.preflight).toBe(2)
			expect(expected.departures).toContainEqual(expect.objectContaining({ longhand: 'opacity' }))
			expect(expected.departures).toContainEqual(
				expect.objectContaining({
					longhand: 'overflow-x',
					through: 'overflow-y',
					cause: 'preflight',
				}),
			)
			expect(expected.departures).toContainEqual(
				expect.objectContaining({ longhand: 'text-wrap-mode', cause: 'inherited' }),
			)
			expect(
				collectComponentPreservation(signatures, before, after, { ...options, index }),
			).toEqual(expected)
			expect(
				collectComponentPreservation(signatures, before, after, {
					...options,
					index,
					coupled: false,
				}),
			).toEqual(
				collectComponentPreservation(signatures, before, after, { ...options, coupled: false }),
			)
			expect(
				collectComponentPreservation(signatures, before, after, {
					...options,
					index,
					coupled: false,
				}).departures,
			).toContainEqual(
				expect.objectContaining({
					longhand: 'overflow-x',
					through: undefined,
					cause: 'unattributed',
				}),
			)
			expect(
				collectComponentPreservation(signatures, before, after, {
					...options,
					index,
					inherited: new Set<string>(),
				}),
			).toEqual(
				collectComponentPreservation(signatures, before, after, {
					...options,
					inherited: new Set<string>(),
				}),
			)
			expect(
				collectComponentPreservation(signatures, before, after, {
					...options,
					index,
					inherited: new Set<string>(),
				}).departures,
			).toContainEqual(
				expect.objectContaining({ longhand: 'text-wrap-mode', cause: 'unattributed' }),
			)
			expect(() =>
				collectComponentPreservation(signatures, before, after, {
					...options,
					lifted: new CSSStyleSheet(),
					index,
				}),
			).toThrow('Component preservation index requires the same sheets')
			const missing = new Map(requireValue(index.get(element)))
			missing.delete(lifted)
			expect(() =>
				collectComponentPreservation(signatures, before, after, {
					...options,
					index: new Map([[element, missing]]),
				}),
			).toThrow('Component preservation index requires the same sheets')
			const extra = new Map(requireValue(index.get(element)))
			extra.set(new CSSStyleSheet(), [])
			expect(() =>
				collectComponentPreservation(signatures, before, after, {
					...options,
					index: new Map([[element, extra]]),
				}),
			).toThrow('Component preservation index requires the same sheets')
			expect(() =>
				collectComponentPreservation(signatures, before, after, { ...options, index: new Map() }),
			).toThrow('Component preservation index requires every representative')
		} finally {
			recipe.release()
			baseline.release()
			root.remove()
		}
	})
	it('refuses a detached component-descendant rule when collecting signatures', async () => {
		const root = render('<section class="card"><p>Cargo</p></section>')
		const sheet = new CSSStyleSheet()
		sheet.replaceSync('.card > p { color: red }')
		try {
			const rules = requireValue((await readPartitionRules([sheet])).get(sheet))
			expect(collectComponentSignatures(root, ['card'], rules)).toHaveLength(2)
			sheet.deleteRule(0)
			expect(requireValue(rules[0]).rule.parentStyleSheet).toBeNull()
			expect(() => collectComponentSignatures(root, ['card'], rules)).toThrow('Value is required')
		} finally {
			root.remove()
		}
	})
	it('keeps signature membership separate for repeated selectors under different conditions', async () => {
		const root = render(
			'<section class="card"><p>Cargo</p><span>Freight</span><i>Outside</i></section>',
		)
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@media (width: 0px) { .card > p { color: red } } @supports (display: block) { .card > p { color: blue } } @supports (display: unknown) { .card > span { color: red } } @media (min-width: 1px) { .card > span { color: blue } } @media (width: 0px) { .card > i { color: red } }',
		)
		try {
			const rules = requireValue((await readPartitionRules([sheet])).get(sheet))
			const groups = collectComponentSignatures(root, ['card'], rules)
			expect(groups.map(({ elements }) => elements.map((element) => element.localName))).toEqual([
				['section'],
				['p'],
				['span'],
			])
			expect(collectComponentSignatures(root, ['card'], [...rules].reverse())).toEqual(groups)
			expect(
				collectComponentSignatures(document.createDocumentFragment(), ['card'], rules),
			).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('keeps the declared overflow axis direct and attributes its coupled twin as dependent', () => {
		const root = render('<div class="overflow-y-auto">Harbor</div>')
		const element = requireValue(root.firstElementChild)
		const before = {
			values: new Map([[element, readLonghands(element)]]),
			boxes: new Set([element]),
			text: new Set([element]),
		}
		const recipe = adoptSheet('@layer utilities { .overflow-y-auto { overflow-y: auto } }')
		try {
			const signatures = [{ key: 'overflow-y-auto', elements: [element] }]
			const after = { ...before, values: new Map([[element, readLonghands(element)]]) }
			const options = {
				sheets: [recipe.sheet],
				lifted: new CSSStyleSheet(),
				shared: new Set(['overflow-y-auto']),
				tailwind: [],
			}
			const result = collectComponentPreservation(signatures, before, after, options)
			expect(result.departures.find(({ longhand }) => longhand === 'overflow-y')).toMatchObject({
				cause: 'utility',
				through: undefined,
			})
			expect(result.departures.find(({ longhand }) => longhand === 'overflow-x')).toMatchObject({
				cause: 'utility',
				through: 'overflow-y',
			})
			expect(result.causes.dependent).toBe(1)
			expect(
				collectComponentPreservation(signatures, before, after, {
					...options,
					coupled: false,
				}).departures.find(({ longhand }) => longhand === 'overflow-x'),
			).toMatchObject({ cause: 'unattributed', through: undefined })
		} finally {
			recipe.release()
			root.remove()
		}
	})
	it('counts logical twins once and attributes dependent colors only when both faces follow color', () => {
		const root = render('<div class="card rounded">Cargo</div>')
		const element = requireValue(root.querySelector('.card'))
		const baseline = adoptSheet(
			'.card { border-radius: 17px; color: rgb(1, 2, 3); text-decoration-color: rgb(4, 5, 6) }',
		)
		try {
			const signatures = collectComponentSignatures(root, ['card'], [])
			const before = {
				values: new Map([[element, readLonghands(element)]]),
				boxes: new Set([element]),
				text: new Set([element]),
			}
			baseline.release()
			const recipe = adoptSheet(
				'@layer bootstrap { .card { color: rgb(7, 8, 9) } } @layer utilities { .rounded { border-radius: 23px } }',
			)
			try {
				const after = { ...before, values: new Map([[element, readLonghands(element)]]) }
				const options = {
					sheets: [recipe.sheet],
					lifted: baseline.sheet,
					shared: new Set(['rounded']),
					tailwind: [],
				}
				const result = collectComponentPreservation(signatures, before, after, options)
				expect(result.causes.utility).toBe(4)
				expect(
					result.departures.find(({ longhand }) => longhand === 'border-top-left-radius'),
				).toMatchObject({
					logical: ['border-start-start-radius'],
					cause: 'utility',
					before: '17px',
					after: '23px',
				})
				expect(
					result.departures.some(({ longhand }) => longhand === 'border-start-start-radius'),
				).toBe(false)
				expect(result.causes.dependent).toBe(6)
				expect(result.departures.find(({ longhand }) => longhand === 'caret-color')).toMatchObject({
					cause: 'resolved',
					through: 'color',
				})
				expect(
					result.departures.find(({ longhand }) => longhand === 'text-decoration-color'),
				).toMatchObject({ cause: 'unattributed', through: undefined })
				expect(
					collectComponentPreservation(signatures, before, before, options).departures,
				).toEqual([])
			} finally {
				recipe.release()
			}
		} finally {
			baseline.release()
			root.remove()
		}
	})
	it('admits documented description-list spacing and refuses the same margin outside that figure', () => {
		const root = render(
			'<figure aria-labelledby="typography-documented-description-title"><span id="typography-documented-description-title">Description list in Bootstrap\'s markup</span><dl class="row"><dd class="col-sm-9">Cargo</dd><dd class="col-sm-8">Freight</dd></dl></figure>',
		)
		const baseline = adoptSheet('dl { margin-bottom: 16px } dd { margin-bottom: 8px }')
		try {
			const signatures = collectComponentSignatures(root, ['row', 'col-sm-9', 'col-sm-8'], [])
			const elements = signatures.flatMap((signature) => signature.elements)
			const before = {
				values: new Map(elements.map((element) => [element, readLonghands(element)])),
				boxes: new Set(elements),
				text: new Set(elements),
			}
			baseline.release()
			const recipe = adoptSheet('@layer base { dl, dd { margin-bottom: 0 } }')
			try {
				const after = {
					...before,
					values: new Map(elements.map((element) => [element, readLonghands(element)])),
				}
				const options = {
					sheets: [recipe.sheet],
					lifted: baseline.sheet,
					shared: new Set<string>(),
					tailwind: [],
				}
				const result = collectComponentPreservation(signatures, before, after, options)
				expect(result.causes.admitted).toBe(3)
				expect(result.causes.preflight).toBe(0)
				for (const departure of result.departures)
					expect(departure).toMatchObject({
						cause: 'admitted',
						reason: 'typography-documented-description',
						longhand: 'margin-bottom',
						logical: ['margin-block-end'],
						after: '0px',
					})
				requireValue(root.querySelector('figure')).removeAttribute('aria-labelledby')
				expect(
					collectComponentPreservation(signatures, before, after, options).causes.preflight,
				).toBe(3)
			} finally {
				recipe.release()
			}
		} finally {
			baseline.release()
			root.remove()
		}
	})
	it('groups component carriers and matching descendants while excluding bare content', async () => {
		const root = render(
			'<section class="card"><p>Styled child</p><span>Bare content</span></section><section class="card"><p>Same signature</p></section><section data-bs-theme="dark"><div class="card"></div></section>',
		)
		try {
			const sheet = new CSSStyleSheet()
			sheet.replaceSync(
				'.card > p { margin: 0 } @media (min-width: 99999px) { .card > span { opacity: .5 } }',
			)
			const rules = requireValue((await readPartitionRules([sheet])).get(sheet))
			const groups = collectComponentSignatures(root, ['card'], rules)
			expect(groups.map(({ elements }) => elements.length)).toEqual([2, 2, 1])
			expect(
				groups.flatMap(({ elements }) => elements).map((element) => element.localName),
			).toEqual(['section', 'section', 'p', 'p', 'div'])
			expect(
				collectComponentSignatures(root, ['card'], [])
					.flatMap(({ elements }) => elements)
					.map((element) => element.localName),
			).toEqual(['section', 'section', 'div'])
			expect(collectComponentSignatures(root, [], [])).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('reports a planted preflight departure and a lost box through the preservation assertion', () => {
		const root = render('<div class="card">Cargo</div>')
		const element = requireValue(root.querySelector('.card'))
		const baseline = adoptSheet('.card { opacity: 1 }')
		try {
			const signatures = collectComponentSignatures(root, ['card'], [])
			const before = {
				values: new Map([[element, readLonghands(element)]]),
				boxes: new Set([element]),
				text: new Set([element]),
			}
			baseline.release()
			const planted = adoptSheet('@layer base { .card { opacity: .5 } }')
			try {
				const after = { ...before, values: new Map([[element, readLonghands(element)]]) }
				const options = {
					sheets: [planted.sheet],
					lifted: baseline.sheet,
					shared: new Set<string>(),
					tailwind: [],
				}
				const result = collectComponentPreservation(signatures, before, after, options)
				expect(result.departures).toEqual([
					expect.objectContaining({
						longhand: 'opacity',
						before: '1',
						after: '0.5',
						cause: 'preflight',
					}),
				])
				expect(() => expect(result.departures).toEqual([])).toThrow('to deeply equal []')
				expect(
					collectComponentPreservation(signatures, before, before, options).departures,
				).toEqual([])
				expect(
					collectComponentPreservation(signatures, before, { ...after, boxes: new Set() }, options)
						.lost,
				).toEqual(['<div class="card">'])
			} finally {
				planted.release()
			}
		} finally {
			baseline.release()
			root.remove()
		}
	})
})

describe('population readings', () => {
	it('collects the Bootstrap groups up to the Tailwind group and the contrast subjects', async () => {
		try {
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
			await openContents()
			expect(collectContrastSubjects().map(({ localName }) => localName)).toEqual([
				'h1',
				'p',
				'span',
				'a',
			])
		} finally {
			await parkShowcasePointer()
		}
	})

	it('counts rendered dialogs and collects only the window-wide backdrops', () => {
		expect([countDialogs(), collectOverlays()]).toEqual([0, []])
		const container = render(
			'<div role="dialog" aria-label="Customs hold"></div><div role="dialog" aria-label="Berth plan" hidden></div><div class="modal-backdrop position-absolute"></div><div class="offcanvas-backdrop"></div>',
		)
		teardown.add(() => container.remove())
		expect([countDialogs(), countDialogs('Customs hold'), countDialogs('Berth plan')]).toEqual([
			1, 1, 0,
		])
		expect(collectOverlays()).toEqual([container.querySelector('.offcanvas-backdrop')])
	})

	it('collects only the pseudo-elements that generate a box', () => {
		expect(PREFLIGHT_PSEUDOS).toEqual(collectPreflightPseudos(preflight))
		expect(PREFLIGHT_PSEUDOS).toContain('::-webkit-search-decoration')
		const sheet = adoptSheet('.veneer-probe::before { content: "" }')
		teardown.add(() => sheet.release())
		const container = render(
			'<div class="veneer-probe"></div><div></div><ul><li>Pallet</li></ul><input placeholder="Port"><input type="file"><textarea></textarea><input type="search" placeholder="Find"><input placeholder="Port" value="Rotterdam">',
		)
		teardown.add(() => container.remove())
		expect([...container.querySelectorAll('div, li, input, textarea')].map(collectPseudos)).toEqual(
			[
				['::before'],
				[],
				['::marker', '::first-letter', '::first-line'],
				['::placeholder'],
				['::file-selector-button'],
				[],
				['::placeholder'],
				[],
			],
		)
	})

	it('excludes search decoration when Chromium returns the input style for its pseudo', async () => {
		try {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			await page.viewport(1280, 800)
			await buildShowcase()
			const sheet = adoptSheet('input[type="search"]::-webkit-search-decoration { opacity: 0.123 }')
			teardown.add(() => sheet.release())
			for (const name of ['Search shipments', 'Tracking number']) {
				const field = page.getByRole('searchbox', { name, exact: true }).element()
				expect(getComputedStyle(field, '::-webkit-search-decoration').opacity).toBe('1')
				expect(collectPseudos(field)).toEqual(['::placeholder'])
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it('excludes detached and hidden boxes and reads a backdrop only in the top layer', () => {
		expect(collectPseudos(build('li'))).toEqual([])
		const container = render('<input type="file" hidden><dialog>Manifest</dialog>')
		teardown.add(() => container.remove())
		expect(collectPseudos(requireValue(container.querySelector('input')))).toEqual([])
		const dialog = requireValue(container.querySelector('dialog'))
		expect(collectPseudos(dialog)).toEqual([])
		dialog.showModal()
		expect(collectPseudos(dialog)).toEqual(['::backdrop', '::first-letter', '::first-line'])
		dialog.close()
		expect(collectPseudos(dialog)).toEqual([])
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
			'1 p in #veneer-second::first-letter',
			'1 p in #veneer-second::first-line',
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
			'veneer-first 2 p in #veneer-first::first-letter box',
			'veneer-first 2 p in #veneer-first::first-line box',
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
	it('reads engine attributes while detecting and removing inline and class output changes', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await buildJourney(variant, false)
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'popover'))
			const row = requireValue(table.scenarios.find(({ transition }) => transition.to === 'shown'))
			const context = await buildComponent(row, variant)
			await row.arrange(context, row.transition.from)
			await row.act(context, row.transition.event)
			await row.assert(context, row.transition.to)
			const before = await readEngineOutput(context)
			const tip = requireValue(
				document.getElementById(
					requireValue(context.buttons?.get(context.control)?.getAttribute('aria-describedby')),
				),
			)
			const saved = tip.getAttribute('style')
			try {
				tip.style.setProperty('outline-color', 'rgb(1, 2, 3)')
				expect(await readEngineOutput(context)).not.toEqual(before)
			} finally {
				if (saved === null) tip.removeAttribute('style')
				else tip.setAttribute('style', saved)
			}
			expect(await readEngineOutput(context)).toEqual(before)
			try {
				tip.style.translate = '7px 7px'
				expect(await readEngineOutput(context)).toEqual(before)
			} finally {
				if (saved === null) tip.removeAttribute('style')
				else tip.setAttribute('style', saved)
			}
			expect(await readEngineOutput(context)).toEqual(before)
			tip.classList.remove('show')
			try {
				expect(await readEngineOutput(context)).not.toEqual(before)
			} finally {
				tip.classList.add('show')
			}
			expect(await readEngineOutput(context)).toEqual(before)
			const sheet = adoptSheet('.popover { outline-color: rgb(4, 5, 6) }')
			try {
				expect(await readEngineOutput(context)).toEqual(before)
			} finally {
				sheet.release()
			}
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	})
	it('maps logical declarations and compares their cascade ranks', () => {
		const style = document.createElement('div').style
		style.setProperty('border', 'var(--edge) solid')
		expect(readPartitionValue(style, 'border-top-width')).toBe('var(--edge) solid')
		expect(resolvePartitionProperty('margin-inline-end', new Map())).toBe('margin-right')
		expect(resolvePartitionProperty('padding-inline-start', new Map([['direction', 'rtl']]))).toBe(
			'padding-right',
		)
		expect(resolvePartitionProperty('inset-block-start', new Map())).toBe('top')
		expect(resolvePartitionProperty('inline-size', new Map())).toBe('width')
		expect(resolvePartitionProperty('border-start-end-radius', new Map())).toBe(
			'border-top-right-radius',
		)
		expect(
			resolvePartitionProperty('border-start-end-radius', new Map([['direction', 'rtl']])),
		).toBe('border-top-left-radius')
		expect(() =>
			resolvePartitionProperty('margin-inline-end', new Map([['writing-mode', 'vertical-rl']])),
		).toThrow('Partition requires horizontal writing mode')
		expect(comparePartitionRanks([1, -11, 0, 1, 0, 0], [0, 10, 0, 1, 0, 1])).toBeGreaterThan(0)
		expect(comparePartitionRanks([1, -11, 0, 1, 0, 0], [1, -2, 0, 1, 0, 1])).toBeLessThan(0)
		expect(comparePartitionRanks([0, 10, 0, 1, 0, 1], [0, 10, 0, 1, 0, 1])).toBe(0)
	})
	it('memoizes partition maps by element and Bootstrap reading and refuses foreign rules', async () => {
		const root = render('<div class="harbor quay"></div><div class="harbor"></div>')
		const element = requireValue(root.firstElementChild)
		const other = requireValue(root.lastElementChild)
		const bootstrap = new CSSStyleSheet()
		bootstrap.replaceSync('.harbor { margin-inline-start: 4px } .quay { color: red }')
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync(
			'.harbor { margin-left: 8px } @media (width: 0px) { .harbor { color: blue } }',
		)
		try {
			const rules = await readPartitionRules([bootstrap, tailwind])
			const memo: PartitionMemo = {
				rules,
				matches: new WeakMap(),
			}
			const options: PartitionOptions = {
				bootstrap,
				tailwind,
				rules,
				references: new Map([['harbor', new Map([['margin-left', '8px']])]]),
				utilities: ['harbor'],
				components: ['quay'],
				faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [bootstrap, tailwind] },
			}
			const reading = new Map([
				['direction', 'ltr'],
				['margin-left', '4px'],
				['color', 'rgb(255, 0, 0)'],
			])
			const subject = {
				key: 'harbor quay',
				element,
				values: { bootstrap: reading, unexcluded: reading, tailwindcss: reading },
			}
			const fresh = collectPartition([subject], options)
			expect(collectPartition([subject], { ...options, memo })).toEqual(fresh)
			const matched = requireValue(memo.matches.get(rules)?.get(element)?.get(reading))
			expect([...matched.keys()]).toEqual([bootstrap, tailwind])
			expect([...requireValue(matched.get(bootstrap)).keys()]).toEqual(['margin-left', 'color'])
			expect([...requireValue(matched.get(tailwind)).keys()]).toEqual(['margin-left'])
			expect(collectPartition([subject], { ...options, memo })).toEqual(fresh)
			expect(memo.matches.get(rules)?.get(element)?.get(reading)).toBe(matched)
			const changed = {
				...subject,
				values: { ...subject.values, tailwindcss: new Map([['margin-left', '8px']]) },
			}
			expect(collectPartition([changed], { ...options, memo })).toEqual(
				collectPartition([changed], options),
			)
			expect(memo.matches.get(rules)?.get(element)?.get(reading)).toBe(matched)
			const rtl = new Map(reading).set('direction', 'rtl')
			const redirected = { ...subject, values: { ...subject.values, bootstrap: rtl } }
			expect(collectPartition([redirected], { ...options, memo })).toEqual(
				collectPartition([redirected], options),
			)
			const rematched = requireValue(memo.matches.get(rules)?.get(element)?.get(rtl))
			expect(rematched).not.toBe(matched)
			expect([...requireValue(rematched.get(bootstrap)).keys()]).toEqual(['margin-right', 'color'])
			expect(memo.matches.get(rules)?.get(element)?.get(reading)).toBe(matched)
			const sibling = { ...subject, element: other }
			expect(collectPartition([sibling], { ...options, memo })).toEqual(
				collectPartition([sibling], options),
			)
			expect(memo.matches.get(rules)?.get(other)?.get(reading)).not.toBe(matched)
			expect([
				...requireValue(memo.matches.get(rules)?.get(other)?.get(reading)?.get(bootstrap)).keys(),
			]).toEqual(['margin-left'])
			const foreign = new Map(rules)
			expect(() => collectPartition([subject], { ...options, rules: foreign, memo })).toThrow(
				'Partition memo belongs to a different rules map',
			)
			expect(() => collectPartition([], { ...options, rules: foreign, memo })).toThrow(
				'Partition memo belongs to a different rules map',
			)
			expect(collectPartition([], { ...options, memo }).violations).toEqual([])
		} finally {
			root.remove()
		}
	})
	it('memoizes partition maps by rules identity when a memo record is re-spread', async () => {
		const root = render('<div class="harbor"></div>')
		const element = requireValue(root.firstElementChild)
		const bootstrap = new CSSStyleSheet()
		bootstrap.replaceSync('.harbor { margin-left: 4px }')
		const tailwind = new CSSStyleSheet()
		try {
			const rules = await readPartitionRules([bootstrap, tailwind])
			const memo: PartitionMemo = { rules, matches: new WeakMap() }
			const options: PartitionOptions = {
				bootstrap,
				tailwind,
				rules,
				memo,
				references: new Map(),
				utilities: [],
				components: ['harbor'],
				faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [bootstrap, tailwind] },
			}
			const reading = new Map([['margin-left', '4px']])
			const subject = {
				key: 'harbor',
				element,
				values: { bootstrap: reading, unexcluded: reading, tailwindcss: reading },
			}
			const result = collectPartition([subject], options)
			const elements = requireValue(memo.matches.get(rules))
			const readings = requireValue(elements.get(element))
			const matched = requireValue(readings.get(reading))
			const before = [...matched].map(([sheet, declarations]) => [sheet, [...declarations]])
			const foreign = new Map(rules)
			const spread = { ...memo, rules: foreign }
			expect(collectPartition([subject], { ...options, rules: foreign, memo: spread })).toEqual(
				result,
			)
			const recomputed = requireValue(spread.matches.get(foreign)?.get(element)?.get(reading))
			expect(recomputed).not.toBe(matched)
			expect(recomputed).toEqual(matched)
			expect(memo.matches.get(rules)).toBe(elements)
			expect(elements.get(element)).toBe(readings)
			expect(readings.get(reading)).toBe(matched)
			expect([...matched].map(([sheet, declarations]) => [sheet, [...declarations]])).toEqual(
				before,
			)
			expect(collectPartition([subject], options)).toEqual(result)
			expect(readings.get(reading)).toBe(matched)
		} finally {
			root.remove()
		}
	})
	it('maps a Bootstrap component color winner only when scales are supplied to the partition', async () => {
		const root = render('<div class="container">Harbor</div>')
		const element = requireValue(root.firstElementChild)
		const baseline = adoptSheet('@layer bootstrap { .container { background-color: #0d6efd } }')
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync('@layer utilities { .container { display: block } }')
		try {
			const bootstrap = readLonghands(element)
			baseline.release()
			const recipe = adoptSheet('@layer bootstrap { .container { background-color: #155dfc } }')
			try {
				const subjects = [
					{
						key: 'container',
						element,
						values: { bootstrap, unexcluded: bootstrap, tailwindcss: readLonghands(element) },
					},
				]
				const options = {
					bootstrap: baseline.sheet,
					tailwind,
					references: new Map([['container', readLonghands(element)]]),
					utilities: [],
					components: ['container'],
					rules: await readPartitionRules([baseline.sheet, tailwind, recipe.sheet]),
					faces: { unexcluded: [tailwind, baseline.sheet], tailwindcss: [recipe.sheet] },
					scales: readTokenScales(),
				}
				expect(collectPartition(subjects, { ...options, scales: undefined }).violations).toEqual([
					{
						key: 'container',
						clause: 2,
						face: 'tailwindcss',
						winner: 'bootstrap',
						longhand: 'background-color',
						expected: 'rgb(13, 110, 253)',
						read: 'rgb(21, 93, 252)',
					},
				])
				expect(collectPartition(subjects, options).violations).toEqual([])
			} finally {
				recipe.release()
			}
		} finally {
			baseline.release()
			root.remove()
		}
	})
	it('reads component winners and skips competing classes and resolved logical margins', async () => {
		const root = render('<div class="container p-2 me-auto concealed"></div>')
		const element = requireValue(root.firstElementChild)
		const built =
			'@layer bootstrap { .container { max-width: 200px } } .concealed:not(:focus) { padding: 0 !important } .p-2 { padding: 8px !important } .me-auto { margin-right: auto !important }'
		const compiled =
			'@layer utilities { .container { @media (width >= 1px) { @supports (display: block) { max-width: 320px } } @media (width < 1px) { max-width: 900px } } .p-2 { padding: 4px } .me-auto { margin-inline-end: auto } }'
		const recipe =
			'@layer bootstrap { .container { max-width: 200px } } .concealed:not(:focus) { padding: 0 !important } @layer utilities { .p-2 { padding: 4px } .me-auto { margin-inline-end: auto } }'
		const bootstrap = new CSSStyleSheet()
		bootstrap.replaceSync(built)
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync(compiled)
		const tuned = new CSSStyleSheet()
		tuned.replaceSync(recipe)
		const options = {
			bootstrap,
			tailwind,
			references: new Map(
				readClassLonghands(['container', 'p-2', 'me-auto'], [innerWidth], [compiled]).map((row) => [
					row.name,
					row.values,
				]),
			),
			utilities: ['p-2', 'me-auto'],
			components: ['container'],
			rules: await readPartitionRules([bootstrap, tailwind, tuned]),
			faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [tuned] },
		}
		expect(
			options.rules
				.get(tailwind)
				?.filter(({ rule }) => rule instanceof CSSNestedDeclarations)
				.map(({ selector, context, layer }) => ({ selector, context, layer })),
		).toEqual([
			{
				selector: '.container',
				context: '@media (width >= 1px) and @supports (display: block)',
				layer: 'utilities',
			},
			{ selector: '.container', context: '@media (width < 1px)', layer: 'utilities' },
		])
		try {
			const plain = adoptSheet(built)
			const baseline = readLonghands(element)
			const combined = adoptSheet(compiled)
			const unexcluded = readLonghands(element)
			combined.release()
			plain.release()
			const served = adoptSheet(recipe)
			try {
				const subject = {
					key: 'winner',
					element,
					values: { bootstrap: baseline, unexcluded, tailwindcss: readLonghands(element) },
				}
				const result = collectPartition([subject], options)
				expect(result.violations).toEqual([])
				expect(result.clauses).toEqual({ 1: 0, 2: 2, 3: 0 })
				expect(result.skipped[1]).toEqual({ competing: 4, resolved: 1, masked: 0, geometry: 0 })
				expect(result.skipped[3]).toEqual({ competing: 4, resolved: 1, masked: 0, geometry: 0 })
				expect(result.differences).toEqual({ utilities: 0, components: 1 })
				const control = collectPartition(
					[{ ...subject, values: { ...subject.values, unexcluded: baseline } }],
					options,
				)
				expect(control.violations).toEqual([
					{
						key: 'winner',
						longhand: 'max-width',
						face: 'unexcluded',
						winner: 'tailwindcss',
						expected: '320px',
						read: '200px',
						clause: 2,
					},
				])
			} finally {
				served.release()
			}
		} finally {
			root.remove()
		}
	})
	it('compares only longhands declared by the winning system under each face', async () => {
		const root = render('<div class="border-1"></div><div class="container"></div>')
		const elements = [...root.children]
		const built =
			'@layer bootstrap { .container { max-width: 200px } } .border-1 { border-width: 1px !important }'
		const compiled =
			'@layer utilities { .border-1 { border-width: 1px; border-style: solid } .container { max-width: 320px; visibility: collapse } }'
		const recipe =
			'@layer bootstrap { .container { max-width: 200px } } @layer utilities { .border-1 { border-width: 1px; border-style: solid } }'
		const bootstrap = new CSSStyleSheet()
		bootstrap.replaceSync(built)
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync(compiled)
		const tuned = new CSSStyleSheet()
		tuned.replaceSync(recipe)
		const options = {
			bootstrap,
			tailwind,
			references: new Map(
				readClassLonghands(['border-1', 'container'], [innerWidth], [compiled]).map((row) => [
					row.name,
					row.values,
				]),
			),
			utilities: ['border-1'],
			components: ['container'],
			rules: await readPartitionRules([bootstrap, tailwind, tuned]),
			faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [tuned] },
		}
		const plain = adoptSheet(built)
		try {
			const baseline = elements.map((element) => readLonghands(element))
			const combined = adoptSheet(compiled)
			const unexcluded = elements.map((element) => readLonghands(element))
			combined.release()
			plain.release()
			const served = adoptSheet(recipe)
			try {
				const subjects = elements.map((element, index) => ({
					key: element.className,
					element,
					values: {
						bootstrap: requireValue(baseline[index]),
						unexcluded: requireValue(unexcluded[index]),
						tailwindcss: readLonghands(element),
					},
				}))
				const result = collectPartition(subjects, options)
				expect(result.violations).toEqual([])
				expect(result.clauses).toEqual({ 1: 4, 2: 3, 3: 4 })
				expect(result.skipped[3]?.masked).toBe(4)
				const control = collectPartition(
					subjects.map((subject) => ({
						...subject,
						values: { ...subject.values, unexcluded: subject.values.bootstrap },
					})),
					options,
				)
				expect(
					control.violations
						.filter(({ key }) => key === 'border-1')
						.map(({ longhand, winner }) => [longhand, winner]),
				).toEqual([
					['border-top-style', 'tailwindcss'],
					['border-right-style', 'tailwindcss'],
					['border-bottom-style', 'tailwindcss'],
					['border-left-style', 'tailwindcss'],
				])
			} finally {
				served.release()
			}
		} finally {
			plain.release()
			root.remove()
		}
	})
	it('partitions a shared utility and detects a planted mismatch until its name is removed', async () => {
		const root = render('<div class="mt-3"></div>')
		const element = requireValue(root.firstElementChild)
		const bootstrap = new CSSStyleSheet()
		bootstrap.replaceSync('.mt-3 { margin-top: 16px }')
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync('@layer utilities { .mt-3 { margin-top: 12px } }')
		const references = new Map(
			readClassLonghands(['mt-3'], [innerWidth], ['.mt-3 { margin-top: 12px }']).map((row) => [
				row.name,
				row.values,
			]),
		)
		const options = {
			bootstrap,
			tailwind,
			references,
			utilities: ['mt-3'],
			components: [],
			rules: await readPartitionRules([bootstrap, tailwind]),
			faces: { unexcluded: [tailwind, bootstrap], tailwindcss: [tailwind] },
		}
		try {
			const plain = adoptSheet('.mt-3 { margin-top: 16px }')
			const baseline = readLonghands(element)
			plain.release()
			const tuned = adoptSheet('@layer utilities { .mt-3 { margin-top: 12px } }')
			try {
				const subject = {
					key: 'fixture',
					element,
					values: {
						bootstrap: baseline,
						unexcluded: baseline,
						tailwindcss: readLonghands(element),
					},
				}
				expect(collectPartition([subject], options).violations).toEqual([])
				const planted = adoptSheet('@layer utilities { .mt-3 { margin-top: 2px } }')
				try {
					const violations = collectPartition(
						[{ ...subject, values: { ...subject.values, tailwindcss: readLonghands(element) } }],
						options,
					).violations
					expect(
						violations.some(({ clause, longhand }) => clause === 1 && longhand === 'margin-top'),
					).toBe(true)
					element.className = ''
					const removed = readLonghands(element)
					expect(
						collectPartition(
							[
								{
									key: 'fixture',
									element,
									values: { bootstrap: removed, unexcluded: removed, tailwindcss: removed },
								},
							],
							options,
						).violations,
					).toEqual([])
					element.className = 'mt-3'
				} finally {
					planted.release()
				}
				expect(collectPartition([subject], options).violations).toEqual([])
			} finally {
				tuned.release()
			}
		} finally {
			root.remove()
		}
	})
	it('compares shared names in their page context and detects a changed border color', async () => {
		const root = render('<div style="--edge: rgb(1, 2, 3)"><div class="border table"></div></div>')
		const element = requireValue(root.querySelector('.border'))
		const text = ':root { --edge: black } .border, .table { border-color: var(--edge) }'
		const sheet = adoptSheet(text)
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync('.border { border-color: var(--foreign) }')
		const options = {
			bootstrap: sheet.sheet,
			tailwind,
			references: new Map(
				readClassLonghands(['border'], [innerWidth], [text]).map((row) => [row.name, row.values]),
			),
			utilities: ['border'],
			components: ['table'],
			rules: await readPartitionRules([sheet.sheet, tailwind]),
			faces: { unexcluded: [tailwind, sheet.sheet], tailwindcss: [sheet.sheet] },
		}
		try {
			const baseline = readLonghands(element)
			expect(baseline.get('border-top-color')).toBe('rgb(1, 2, 3)')
			expect(options.references.get('border')?.get('border-top-color')).not.toBe('rgb(1, 2, 3)')
			const subject = {
				key: 'context',
				element,
				values: { bootstrap: baseline, unexcluded: baseline, tailwindcss: baseline },
			}
			const result = collectPartition([subject], options)
			expect(result.violations).toEqual([])
			expect(result.clauses).toEqual({ 1: 0, 2: 8, 3: 4 })
			expect(result.skipped[1]?.resolved).toBe(4)
			const control = adoptSheet('.border { border-color: rgb(4, 5, 6) !important }')
			try {
				const changed = readLonghands(element)
				const violations = collectPartition(
					[
						{
							...subject,
							values: { ...subject.values, unexcluded: changed, tailwindcss: changed },
						},
					],
					options,
				).violations
				expect(violations).toHaveLength(12)
				expect(
					violations.every(
						({ expected, read }) => expected === 'rgb(1, 2, 3)' && read === 'rgb(4, 5, 6)',
					),
				).toBe(true)
			} finally {
				control.release()
			}
			expect(
				collectPartition(
					[
						{
							...subject,
							values: {
								...subject.values,
								unexcluded: readLonghands(element),
								tailwindcss: readLonghands(element),
							},
						},
					],
					options,
				).violations,
			).toEqual([])
		} finally {
			sheet.release()
			root.remove()
		}
	})
	it('derives unchanged observation windows from computed collapse timing and reduced motion', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await buildJourney(variant, true)
			const root = render('<div class="collapse" style="transition-delay: 0.025s"></div>')
			try {
				const panel = requireValue(root.firstElementChild)
				const before = panel.outerHTML
				const reference = render('<div class="collapsing" style="transition-delay: 0.025s"></div>')
				try {
					const style = getComputedStyle(requireValue(reference.firstElementChild))
					expect(readShowcaseWindow([panel], 'collapse')).toBe(
						Math.ceil(
							(Number.parseFloat(style.transitionDuration) +
								Number.parseFloat(style.transitionDelay)) *
								1000 +
								5,
						),
					)
					expect(readShowcaseWindow([panel], 'collapse')).toBeGreaterThan(150)
				} finally {
					reference.remove()
				}
				expect(panel.outerHTML).toBe(before)
				expect(root.children).toHaveLength(1)
				expect(readShowcaseWindow([panel], 'button')).toBe(5)
				expect(readShowcaseWindow([panel], 'dropdown')).toBe(5)
				await stageMedia({ motion: false })
				expect(readShowcaseWindow([panel], 'collapse')).toBe(5)
			} finally {
				root.remove()
				await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	})
	it.each(REFUSAL_ATTRIBUTES)(
		'rejects a transient delayed %s write even when its final value is restored',
		async (attribute) => {
			const root = render('<div class="fade" aria-expanded="false"></div>')
			const panel = requireValue(root.firstElementChild)
			let timer: ReturnType<typeof setTimeout> | undefined
			try {
				const before = panel.getAttribute(attribute)
				await expect(
					observeShowcaseStability([root], 'collapse', async () => {
						timer = setTimeout(
							() => {
								panel.setAttribute(attribute, 'changed')
								panel.setAttribute(attribute, requireValue(before))
							},
							Math.floor(readShowcaseWindow([panel], 'collapse') / 2),
						)
					}),
				).rejects.toThrow('Refusal changed state: delayed class, ARIA, or connection mutation')
				expect(panel.getAttribute(attribute)).toBe(before)
			} finally {
				clearTimeout(timer)
				root.remove()
			}
		},
	)
	it('rejects a transient delayed connection change even when the descendant is reattached', async () => {
		const root = render('<div><div class="fade" aria-expanded="false"></div></div>')
		const parent = requireValue(root.firstElementChild)
		const panel = requireValue(parent.firstElementChild)
		let timer: ReturnType<typeof setTimeout> | undefined
		try {
			const before = root.innerHTML
			await expect(
				observeShowcaseStability([root], 'collapse', async () => {
					timer = setTimeout(
						() => {
							panel.remove()
							parent.append(panel)
						},
						Math.floor(readShowcaseWindow([panel], 'collapse') / 2),
					)
				}),
			).rejects.toThrow('Refusal changed state: delayed class, ARIA, or connection mutation')
			expect(panel.isConnected).toBe(true)
			expect(panel.parentElement).toBe(parent)
			expect(root.innerHTML).toBe(before)
		} finally {
			clearTimeout(timer)
			root.remove()
		}
	})
	it('filters delayed sibling lifecycle events while rejecting root and descendant events', async () => {
		const root = render('<section><div class="toast"></div></section><div class="toast"></div>')
		const parent = requireValue(root.querySelector('section'))
		const panel = requireValue(parent.querySelector<HTMLElement>('.toast'))
		const sibling = requireValue(root.querySelector<HTMLElement>(':scope > .toast'))
		const inside = createToast(panel, { animation: false, dismiss: { automatic: false } })
		const outside = createToast(sibling, { animation: false, dismiss: { automatic: false } })
		const delivered = createRecorder<readonly [Event]>()
		const controller = new AbortController()
		let timer: ReturnType<typeof setTimeout> | undefined
		try {
			sibling.addEventListener('shown.bs.toast', delivered.handler, { signal: controller.signal })
			await observeShowcaseStability([panel], 'toast', async () => {
				timer = setTimeout(() => outside.show(), 0)
			})
			expect(delivered.count).toBe(1)
			expect(delivered.calls[0]?.[0].target).toBe(sibling)
			await expect(
				observeShowcaseStability([panel], 'toast', async () => {
					timer = setTimeout(() => inside.show(), 0)
				}),
			).rejects.toThrow('Refusal emitted a delayed lifecycle event')
			inside.hide()
			await expect(
				observeShowcaseStability([parent], 'toast', async () => {
					timer = setTimeout(() => inside.show(), 0)
				}),
			).rejects.toThrow('Refusal emitted a delayed lifecycle event')
		} finally {
			clearTimeout(timer)
			controller.abort()
			inside.destroy()
			outside.destroy()
			root.remove()
		}
	})

	it.each(COMPONENT_TABLES.filter(({ family }) => family === 'tooltip' || family === 'popover'))(
		'excludes a planted sibling from $family refusal roots while observing the trigger and its tips',
		async (table) => {
			const root = render(
				'<figure><button aria-controls="refusal-controlled" aria-describedby="refusal-described">Observed tip</button><button>Sibling tip</button><div id="refusal-controlled" role="tooltip">Controlled tip</div></figure><div id="refusal-described" role="tooltip">Described tip</div>',
			)
			const trigger = requireValue(root.querySelector('button'))
			const sibling = requireValue(root.querySelector('button + button'))
			const controlled = requireValue(root.querySelector('#refusal-controlled'))
			const described = requireValue(root.querySelector('#refusal-described'))
			const row = requireValue(table.scenarios[0])
			const context = {
				...row.specimen,
				control: 'Observed tip',
				buttons: new Map([['Observed tip', trigger]]),
			}
			const delivered = createRecorder<readonly [Event]>()
			const controller = new AbortController()
			let timer: ReturnType<typeof setTimeout> | undefined
			try {
				sibling.addEventListener(`shown.bs.${table.family}`, delivered.handler, {
					signal: controller.signal,
				})
				await observeShowcaseRefusal(
					{
						...row,
						transition: { ...row.transition, from: 'shown', to: 'shown' },
						act: async () => {
							timer = setTimeout(() => {
								sibling.setAttribute('aria-describedby', described.id)
								sibling.dispatchEvent(new Event(`shown.bs.${table.family}`, { bubbles: true }))
							}, 0)
						},
					},
					context,
					table.state,
					table.family,
				)
				expect(delivered.count).toBe(1)
				expect(delivered.calls[0]?.[0].target).toBe(sibling)
				for (const target of [trigger, controlled, described]) {
					await expect(
						observeShowcaseRefusal(
							{
								...row,
								transition: { ...row.transition, from: 'shown', to: 'shown' },
								act: async () => {
									timer = setTimeout(() => {
										target.dispatchEvent(new Event(`shown.bs.${table.family}`, { bubbles: true }))
									}, 0)
								},
							},
							context,
							table.state,
							table.family,
						),
					).rejects.toThrow('Refusal emitted a delayed lifecycle event')
				}
				await expect(
					observeShowcaseRefusal(
						{
							...row,
							transition: { ...row.transition, from: 'shown', to: 'shown' },
							act: async () => {
								trigger.removeAttribute('aria-describedby')
							},
						},
						context,
						table.state,
						table.family,
					),
				).rejects.toThrow(`Refusal changed state: ${row.transition.name}`)
			} finally {
				clearTimeout(timer)
				controller.abort()
				root.remove()
			}
		},
	)

	it('observes an engine target outside the refusal figure and excludes an unrelated outside element', async () => {
		const root = render(
			'<figure><button data-bs-target="#refusal-modal">Open dialog</button></figure><div id="refusal-modal" class="modal"></div><div id="refusal-unrelated"></div>',
		)
		const trigger = requireValue(root.querySelector('button'))
		const target = requireValue(root.querySelector('#refusal-modal'))
		const unrelated = requireValue(root.querySelector('#refusal-unrelated'))
		const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'modal'))
		const row = requireValue(table.scenarios[0])
		const context = {
			...row.specimen,
			control: 'Open dialog',
			buttons: new Map([['Open dialog', trigger]]),
		}
		const delivered = createRecorder<readonly [Event]>()
		const controller = new AbortController()
		let timer: ReturnType<typeof setTimeout> | undefined
		try {
			unrelated.addEventListener('hide.bs.modal', delivered.handler, { signal: controller.signal })
			await observeShowcaseRefusal(
				{
					...row,
					transition: { ...row.transition, from: 'hidden', to: 'hidden' },
					act: async () => {
						timer = setTimeout(() => {
							unrelated.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
						}, 0)
					},
				},
				context,
				table.state,
				table.family,
			)
			expect(delivered.count).toBe(1)
			expect(delivered.calls[0]?.[0].target).toBe(unrelated)
			await expect(
				observeShowcaseRefusal(
					{
						...row,
						transition: { ...row.transition, from: 'hidden', to: 'hidden' },
						act: async () => {
							timer = setTimeout(() => {
								target.dispatchEvent(new Event('hide.bs.modal', { bubbles: true }))
							}, 0)
						},
					},
					context,
					table.state,
					table.family,
				),
			).rejects.toThrow('Refusal emitted a delayed lifecycle event')
		} finally {
			clearTimeout(timer)
			controller.abort()
			root.remove()
		}
	})

	it('accepts a stable specimen before and after a change to its initial state', async () => {
		const root = render('<button aria-expanded="false">Stable</button>')
		try {
			await observeShowcaseStability([root], 'button', async () => {})
			expect(root.firstElementChild?.getAttribute('aria-expanded')).toBe('false')
			requireValue(root.firstElementChild).setAttribute('aria-expanded', 'true')
			await observeShowcaseStability([root], 'button', async () => {})
			expect(root.firstElementChild?.getAttribute('aria-expanded')).toBe('true')
		} finally {
			root.remove()
		}
	})

	it('keeps the scrollspy keyboard route visible after a boundary key scrolls the outer page', async () => {
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			startJourneyVeneer()
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'scrollspy-390'))
			for (const row of table.scenarios.slice(0, 3)) {
				await row.arrange(row.specimen, row.transition.from)
				const region = page.getByRole('region', { name: 'Live examples', exact: true }).element()
				expect(document.activeElement).toBe(region)
				expect(isOutsideViewport(region.getBoundingClientRect())).toBe(false)
				await row.act(row.specimen, row.transition.event)
				await row.assert(row.specimen, row.transition.to)
			}
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	}, 30_000)
	it('detects a style departure on an inserted open popover', async () => {
		try {
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await buildJourney(variant, false)
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'popover'))
			const row = requireValue(table.scenarios.find(({ transition }) => transition.to === 'shown'))
			const context = await buildComponent(row, variant)
			await row.arrange(context, row.transition.from)
			await row.act(context, row.transition.event)
			await row.assert(context, row.transition.to)
			const before = await readOpenShowcase(context)
			const sheet = adoptSheet('.popover-body { outline-color: rgb(1, 2, 3) }')
			try {
				expect(
					collectDepartures(before, await readOpenShowcase(context)).some(
						({ block, property }) => block === 'inserted-tip' && property === 'outline-color',
					),
				).toBe(true)
			} finally {
				sheet.release()
			}
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	})
	it('detects chrome changes outside the specimen sections and restores normalization', async () => {
		try {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, false)
			try {
				const before = await readShowcaseChrome('bootstrap')
				expect(await readShowcaseChrome('bootstrap', true)).toEqual(
					new Map([['chrome-banner', before.get('chrome-banner')]]),
				)
				const markup = document.body.innerHTML
				const sheet = adoptSheet('header { outline-color: rgb(1, 2, 3) }')
				try {
					expect(
						collectDepartures(before, await readShowcaseChrome('bootstrap')).some(
							({ block, property }) => block === 'chrome-banner' && property === 'outline-color',
						),
					).toBe(true)
					expect(document.body.innerHTML).toBe(markup)
					expect(
						collectDepartures(before, await readShowcaseChrome('bootstrap', true)).some(
							({ block, property }) => block === 'chrome-banner' && property === 'outline-color',
						),
					).toBe(true)
				} finally {
					sheet.release()
				}
			} finally {
				await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	})
	it('reads outline states, restores the active specimen, and detects a pinned foreground', async () => {
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			const button = requireValue(document.querySelector<HTMLElement>('#engine-states .btn.active'))
			const classes = button.className
			const colors = await readOutlineColors(button)
			expect([colors.hover, colors.press, colors.active]).toEqual([
				colors.solid,
				colors.solid,
				colors.solid,
			])
			expect(colors.rest).not.toBe(colors.solid)
			expect(button.className).toBe(classes)
			button.classList.add('text-body-emphasis')
			try {
				const refused = await readOutlineColors(button)
				expect([refused.hover, refused.press, refused.active]).toEqual([
					refused.rest,
					refused.rest,
					refused.rest,
				])
				expect(refused.hover).not.toBe(refused.solid)
			} finally {
				button.className = classes
			}
		} finally {
			await parkShowcasePointer()
			await releaseMedia()
		}
	})

	it('censuses controls, detects an occluded pointer route, and parks real hover', async () => {
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			try {
				startJourneyVeneer()
				const stops = collectShowcaseTabStops()
				expect(stops.length).toBeGreaterThan(0)
				expect(stops.every((control) => collectShowcaseControls().includes(control))).toBe(true)
				await clickAccessible('button', 'Light')
				await pressKeys('{Shift>}{Tab}{Tab}{Tab}{Tab}{/Shift}')
				const reached = await walkShowcaseFocus()
				expect(stops.filter((control) => !reached.includes(control))).toEqual([])
				const control = page.getByRole('button', { name: 'Light', exact: true }).element()
				expect(await readShowcasePointer(control)).toBe(true)
				const cover = render('<div style="position:fixed;inset:0;z-index:999999"></div>')
				try {
					expect(await readShowcasePointer(control)).toBe(false)
				} finally {
					cover.remove()
				}
				await hoverAccessible('button', 'Light')
				expect(control.matches(':hover')).toBe(true)
				await parkShowcasePointer()
				expect(control.matches(':hover')).toBe(false)
				const destination = page
					.getByRole('heading', { name: 'Images', exact: true, level: 3 })
					.element()
				const initial = scrollY
				destination.scrollIntoView({ behavior: 'smooth', block: 'start' })
				await waitForCondition('smooth scrolling begins', () => scrollY !== initial)
				await settleShowcaseScroll()
				expect(
					Math.abs(
						destination.getBoundingClientRect().top -
							page.getByRole('banner').element().getBoundingClientRect().bottom -
							8,
					),
				).toBeLessThan(1)
				const position = scrollY
				await waitForFrame()
				expect(scrollY).toBe(position)
			} finally {
				await parkShowcasePointer()
				await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	}, 120_000)
	it('rejects a delayed collapse reaction during an unchanged row', async () => {
		try {
			const table = requireValue(COMPONENT_TABLES.find(({ family }) => family === 'collapse'))
			const row = requireValue(
				table.scenarios.find(
					({ transition }) => transition.from === 'shown' && transition.event === '{Escape}',
				),
			)
			const variant = { name: 'light-1280', width: 1280, height: 800 }
			await buildJourney(variant, true)
			const context = await buildComponent(row, variant)
			await row.arrange(context, row.transition.from)
			const trigger = requireValue(context.buttons?.get(context.control))
			const panel = requireValue(
				document.getElementById(requireValue(trigger.getAttribute('aria-controls'))),
			)
			const controller = new AbortController()
			const delayed = createRecorder<readonly []>()
			trigger.addEventListener(
				'keydown',
				() => {
					setTimeout(() => {
						createCollapse(panel).hide()
						delayed.handler()
					}, 150)
				},
				{ signal: controller.signal, once: true },
			)
			try {
				const guarded = requireValue(guardShowcaseScenarios({ ...table, scenarios: [row] })[0])
				await expect(guarded.act(context, row.transition.event)).rejects.toThrow(
					/Refusal (changed state|emitted a delayed lifecycle event)/u,
				)
				expect(delayed.count).toBe(1)
			} finally {
				controller.abort()
				await parkShowcasePointer()
			}
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)

	it('detects missing leaves, global duplicate ids, and dangling inserted-tip references', async () => {
		try {
			await buildJourney({ name: 'light-1280', width: 1280, height: 800 }, true)
			startJourneyVeneer()
			expect(await collectMissingShowcaseClasses()).toEqual([])
			expect(collectShowcaseReferences()).toEqual([])
			for (const element of [...document.getElementsByClassName('alert-dismissible')])
				element.classList.remove('alert-dismissible')
			expect(await collectMissingShowcaseClasses()).toContain('alert-dismissible')
			const planted = render(
				'<span id="content"></span><button aria-describedby="missing-tip">Probe</button>',
			)
			try {
				expect(collectShowcaseReferences()).toContain('duplicate: content')
				expect(collectShowcaseReferences()).toContain('button aria-describedby: missing-tip')
			} finally {
				planted.remove()
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it('includes roleless computed scrollers and static active tabs in its census', async () => {
		try {
			await buildJourney({ name: 'light-390', width: 390, height: 844 }, false)
			try {
				const overflow = requireValue(document.getElementById('overflow'))
				const scroller = requireValue(collectShowcaseScrollers(overflow)[0])
				scroller.removeAttribute('role')
				expect(collectShowcaseScrollers(overflow)).toContain(scroller)
				const frozen = collectFrozenShowcase()
				const active = requireValue(frozen.find((element) => element.matches('.nav-link.active')))
				const before = readFrozenShowcase(frozen)
				active.classList.remove('active')
				expect(readFrozenShowcase(frozen)).not.toEqual(before)
			} finally {
				await releaseMedia()
			}
		} finally {
			await parkShowcasePointer()
		}
	})

	it('detects a generated first-letter outside the preflight pseudo population', () => {
		const host = render('<section id="pseudo-control"><p>Manifest</p></section>')
		const root = requireValue(host.firstElementChild)
		const before = readSurface([root])
		const sheet = adoptSheet('#pseudo-control p::first-letter { color: rgb(1, 2, 3) }')
		try {
			expect(PREFLIGHT_PSEUDOS).not.toContain('::first-letter')
			expect(
				collectDepartures(before, readSurface([root])).some(
					({ element, property, after }) =>
						element.endsWith('::first-letter') && property === 'color' && after === 'rgb(1, 2, 3)',
				),
			).toBe(true)
		} finally {
			sheet.release()
			host.remove()
		}
	})
	it('retains each failing row name and the error recorded by the harness', async () => {
		try {
			const row = requireValue(FACE_SCENARIOS[0])
			const harness = createHarness({
				scenarios: [
					{
						...row,
						assert: () => {
							throw new Error('Deliberately broken showcase row')
						},
					},
					requireValue(FACE_SCENARIOS[1]),
				],
				build: buildShowcase,
				state: readFace,
			})
			try {
				const failures = await executeShowcaseHarness(harness)
				expect(failures).toHaveLength(1)
				expect(failures[0]).toContain(`${row.transition.name}:`)
				expect(failures[0]).toContain('Deliberately broken showcase row')
				expect(harness.failures).toEqual([row.transition.name])
				expect(harness.passed).toBe(1)
			} finally {
				harness.destroy()
			}
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)

	// Rule R7: slowest 54,890.5 ms (task75-u9c-setup-1) times 1.1637, rounded up to a second, plus
	// the 5,000 ms ceiling is 69,000 ms; the 60,000 ms bound fails that.
	it('drives every face and color-mode row through the header buttons', async () => {
		try {
			await executeScenarios(FACE_SCENARIOS, buildShowcase)
			await executeScenarios(THEME_SCENARIOS, buildShowcase)
			const pairs = buildPairScenarios(FACES, THEMES)
			await executeScenarios(pairs, buildShowcase)
			expect(pairs.map(({ transition }) => transition.to)).toEqual([
				'bootstrap:light',
				'bootstrap:dark',
				'unexcluded:light',
				'unexcluded:dark',
				'tailwindcss:light',
				'tailwindcss:dark',
			])
			expect(readSelection()).toBe('tailwindcss:dark')
			expect(FACE_SCENARIOS.map(({ transition }) => transition.event)).toEqual([
				'bootstrap',
				'unexcluded',
				'tailwindcss',
				'bootstrap',
				'unexcluded',
				'tailwindcss',
				'bootstrap',
				'unexcluded',
				'tailwindcss',
			])
			expect(THEME_SCENARIOS.map(({ transition }) => transition.event)).toEqual([
				'dark',
				'light',
				'light',
				'dark',
			])
		} finally {
			await parkShowcasePointer()
		}
	}, 69_000)

	it('names the row whose assertion reads a state the button did not reach', async () => {
		try {
			const row = requireValue(FACE_SCENARIOS[1])
			await expect(
				executeScenarios(
					[{ ...row, transition: { ...row.transition, to: 'bootstrap' } }],
					buildShowcase,
				),
			).rejects.toThrow(row.transition.name)
		} finally {
			await parkShowcasePointer()
		}
	}, 30_000)
})

describe('Bootstrap oracle', () => {
	it('records overlay fixture focus and lock writes through real method drivers', async () => {
		const fixture = buildOverlayHolds()
		const oracle = await createOracle({ plugin: 'Offcanvas', markup: fixture.markup })
		try {
			const offcanvas = oracle.construct(
				requireValue(oracle.root.querySelector('#hold-offcanvas')),
				'Offcanvas',
			)
			const modal = oracle.construct(
				requireValue(oracle.root.querySelector('#hold-modal')),
				'Modal',
			)
			const transcript = await readOverlayHolds(
				requireValue(oracle.root.querySelector<HTMLElement>('#hold-overlays')),
				(family, method) => (family === 'modal' ? modal : offcanvas).call(method),
				true,
			)
			expect(transcript.map((checkpoint) => checkpoint.label)).toEqual([
				'trap-owner:modal-first:offcanvas:show',
				'trap-owner:modal-first:modal:show',
				'trap-owner:modal-first:modal:hide',
				'trap-owner:modal-first:offcanvas:hide',
			])
			expect(transcript[0]?.readings).toContainEqual({
				path: '$',
				property: 'trap',
				value: 'hold-opener',
			})
			expect(transcript[1]?.readings).toContainEqual({
				path: 'body',
				property: 'saved',
				value: 'hidden',
			})
			expect(transcript[3]?.readings).toContainEqual({
				path: 'body',
				property: 'overflow',
				value: '',
			})
		} finally {
			oracle.destroy()
		}
	})
	it('keeps raw placement order, normalizes each panel, and drops only placement writes', () => {
		const raw = readTipTranscript(TIP_TRANSCRIPT_SAMPLE)
		expect(raw[0]?.readings.map((reading) => reading.value)).toEqual([
			'["tooltip","show"]',
			'top',
			'top',
			'["popover","show"]',
			'right',
			'bottom',
			'top',
			'top',
			'shown.bs.tooltip',
		])
		const normalized = normalizeTipTranscript(readTipTranscript(TIP_TRANSCRIPT_SAMPLE))
		expect(
			normalized[0]?.readings
				.filter(
					(reading) =>
						reading.path === 'hint' && reading.property.endsWith('.data-popper-placement.after'),
				)
				.map((reading) => reading.value),
		).toEqual(['top', 'bottom', 'top'])
		expect(normalized[0]?.readings).toEqual([
			{ path: 'hint', property: 'writes[0].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'writes[1].class.after', value: '["tooltip","show"]' },
			{ path: 'detail', property: 'writes[2].data-popper-placement.after', value: 'right' },
			{ path: 'detail', property: 'writes[3].class.after', value: '["popover","show"]' },
			{ path: 'hint', property: 'writes[4].data-popper-placement.after', value: 'bottom' },
			{ path: 'hint', property: 'writes[5].data-popper-placement.after', value: 'top' },
			{ path: 'hint', property: 'data-popper-placement', value: 'top' },
			{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
		])
		expect(dropTipPlacement(readTipTranscript(TIP_TRANSCRIPT_SAMPLE))[0]?.readings).toEqual([
			{ path: 'hint', property: 'writes[0].class.after', value: '["tooltip","show"]' },
			{ path: 'detail', property: 'writes[1].class.after', value: '["popover","show"]' },
			{ path: 'hint', property: 'data-popper-placement', value: 'top' },
			{ path: '$', property: 'events[0].name', value: 'shown.bs.tooltip' },
		])
		expect(readTipTranscript(TIP_TRANSCRIPT_SAMPLE)).toEqual(raw)
		expect(TIP_TRANSCRIPT_SAMPLE[0]?.readings[0]?.property).toBe('writes[3].style.after')
	})
	it('consumes only owned rows from successful comparisons and keeps ledgers independent', ({
		task,
	}) => {
		const row = {
			scenario: 'ledger',
			path: '$::title',
			bootstrap: 'Before',
			engine: 'After',
			reason: 'Control',
			proof: 'Tip.test.ts: ledger control',
		}
		const foreign = { ...row, proof: 'Veneer.test.ts: foreign control' }
		const cited = { ...row, proof: `Tip.test.ts: ${task.name}` }
		const ledger = new DepartureLedger([row, cited, foreign], 'Tip')
		const separate = new DepartureLedger([row], 'Tip')
		const expected = [
			{ label: 'ledger', readings: [{ path: '$', property: 'title', value: 'Before' }] },
		]
		const actual = [
			{ label: 'ledger', readings: [{ path: '$', property: 'title', value: 'After' }] },
		]
		expect(ledger.rows).toEqual([row, cited])
		expect(ledger.unproven).toEqual([row, cited])
		expect(ledger.consumers(row)).toEqual([])
		expect(ledger.compare(expected, expected, [row]).unused).toEqual([row])
		expect(ledger.unused).toEqual([row, cited])
		expect(ledger.compare(expected, actual, [foreign])).toEqual({ differences: [], unused: [] })
		expect(ledger.unused).toEqual([row, cited])
		expect(ledger.compare(expected, actual, [row])).toEqual({ differences: [], unused: [] })
		expect(ledger.unused).toEqual([cited])
		expect(ledger.consumers(row)).toEqual([task.name])
		expect(ledger.unproven).toEqual([row, cited])
		expect(ledger.compare(expected, actual, [cited])).toEqual({ differences: [], unused: [] })
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([row])
		expect(ledger.consumers(foreign)).toEqual([])
		expect(separate.consumers(row)).toEqual([])
		expect(separate.unused).toEqual([row])
	})
	it('matches each panel to its described host and refuses swapped or absent anchors', () => {
		const root = render(
			'<button aria-describedby="author hint" style="anchor-name: --hint, --other">Hint</button><button aria-describedby="detail" style="anchor-name: --detail">Detail</button><div id="hint" class="tooltip" style="position-anchor: --hint"></div><div id="detail" class="popover" style="position-anchor: --detail"></div>',
		)
		try {
			expect(matchesTipAnchors(root)).toBe(true)
			const host = requireValue(root.querySelector<HTMLElement>('button'))
			host.style.setProperty('anchor-name', '--detail')
			expect(matchesTipAnchors(root)).toBe(false)
			host.style.setProperty('anchor-name', '--hint')
			host.removeAttribute('aria-describedby')
			expect(matchesTipAnchors(root)).toBe(false)
			root.replaceChildren()
			expect(matchesTipAnchors(root)).toBe(false)
		} finally {
			root.remove()
		}
	})
	it('distinguishes a null node from an omitted reading when matching departures', async () => {
		const root = render('<button>Host</button>')
		try {
			const transcript = await recordTranscript(root, (checkpoint) => {
				root.dispatchEvent(new MouseEvent('show.bs.tab', { relatedTarget: null }))
				checkpoint('node')
			})
			const reading = requireValue(
				transcript[0]?.readings.find((entry) => entry.property === 'events[0].relatedTarget'),
			)
			expect(reading.value).toBe('<none>')
			const expected = [{ label: 'node', readings: [reading] }]
			const missing = [{ label: 'node', readings: [] }]
			const actual = [{ label: 'node', readings: [{ ...reading, value: '$/button[1]' }] }]
			const row = {
				scenario: 'node',
				path: `${reading.path}::${reading.property}`,
				bootstrap: '<none>',
				engine: '$/button[1]',
				reason: 'Null node control',
				proof: 'setupBrowser.test.ts: distinguishes a null node',
			}
			expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
			expect(compareTranscripts(missing, actual, [row]).differences).toHaveLength(2)
			expect(compareTranscripts(missing, actual, [row]).unused).toEqual([row])
		} finally {
			root.remove()
		}
	})
	it('distinguishes an omitted reading from a recorded valueless reading in either direction', () => {
		const reading = { path: '$', property: 'writes[0].title.before', value: undefined }
		expect(renderTranscriptReading(undefined)).toBe('<absent>')
		expect(renderTranscriptReading(reading)).toBe('<unset>')
		expect(renderTranscriptReading({ ...reading, value: 'Title' })).toBe('Title')
		const expected = [{ label: 'presence', readings: [] }]
		const actual = [{ label: 'presence', readings: [reading] }]
		const row = {
			scenario: 'presence',
			path: '$::writes[0].title.before',
			bootstrap: '<absent>',
			engine: '<unset>',
			reason: 'Presence control',
			proof: 'recorded valueless reading',
		}
		expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
		expect(compareTranscripts(actual, expected, [row]).differences).toHaveLength(2)
		expect(
			compareTranscripts(expected, actual, [
				{ ...row, bootstrap: row.engine, engine: row.bootstrap },
			]).unused,
		).toHaveLength(1)
	})
	it('separates placement styles while retaining per-panel writes and event controls', () => {
		const expected = [
			{
				label: 'both',
				readings: [
					{ path: '$/div[2]', property: 'style', value: 'position:fixed' },
					{ path: '$/div[2]', property: 'writes[5].data-popper-placement.after', value: 'right' },
					{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
				],
			},
		]
		const normalized = readTipTranscript(expected)
		expect(normalized[0]?.readings).toEqual([
			{ path: '$/div[2]', property: 'writes[0].data-popper-placement.after', value: 'right' },
			{ path: '$', property: 'events[0].name', value: 'shown.bs.popover' },
		])
		const control = readTipTranscript([
			{
				label: 'both',
				readings: [
					{ path: '$/div[1]', property: 'writes[5].data-popper-placement.after', value: 'right' },
				],
			},
		])
		expect(compareTranscripts(normalized, control, []).differences).toHaveLength(3)
	})
	it('constructs both profiles and calls their retained handles', async () => {
		const oracle = await createOracle({
			plugin: 'Tooltip',
			markup: '<button title="Hint" data-bs-content="Body">Host</button>',
		})
		try {
			const host = requireValue(oracle.document.querySelector('button'))
			const tooltip = oracle.construct(host, 'Tooltip', { animation: false, trigger: 'manual' })
			const popover = oracle.construct(host, 'Popover', { animation: false, trigger: 'manual' })
			tooltip.call('show')
			popover.call('show')
			expect(oracle.root.querySelectorAll('.tooltip, .popover')).toHaveLength(2)
			popover.call('hide')
			expect(oracle.root.querySelector('.popover')).toBeNull()
			expect(oracle.root.querySelector('.tooltip')).not.toBeNull()
			tooltip.call('dispose')
			popover.call('dispose')
		} finally {
			oracle.destroy()
		}
	})
	it('records the frame console refusal without creating another instance on a handle call', async () => {
		const oracle = await createOracle({
			plugin: 'Tooltip',
			markup: '<button title="Hint">Host</button>',
		})
		try {
			const host = requireValue(oracle.document.querySelector('button'))
			oracle.construct(host, 'Tooltip')
			const popover = oracle.construct(host, 'Popover')
			expect(oracle.errors).toEqual([
				{
					path: '$',
					property: 'console.error[0]',
					value:
						"Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip.",
				},
			])
			popover.call('hide')
			expect(oracle.errors).toHaveLength(1)
		} finally {
			oracle.destroy()
		}
	})
	it('rejects a swapped shared-host description and normalizes unreferenced panels', async () => {
		const root = build('section')
		root.innerHTML =
			'<button aria-describedby="tooltip123">Host</button><div class="tooltip" id="tooltip123"></div><div class="popover" id="popover123"></div>'
		const host = requireValue(root.querySelector('button'))
		const expected = await recordTranscript(root, (checkpoint) => {
			checkpoint('tooltip')
			host.setAttribute('aria-describedby', 'popover123')
			checkpoint('popover')
			checkpoint('settled')
		})
		const actual = await recordTranscript(root, (checkpoint) => {
			host.setAttribute('aria-describedby', 'tooltip123')
			checkpoint('tooltip')
			host.setAttribute('aria-describedby', 'popover123')
			checkpoint('popover')
			host.setAttribute('aria-describedby', 'tooltip123')
			checkpoint('settled')
		})
		expect(compareTranscripts(expected.slice(-1), actual.slice(-1), []).differences).toEqual(
			expect.arrayContaining([expect.objectContaining({ property: 'aria-describedby' })]),
		)
		host.removeAttribute('aria-describedby')
		const unreferenced = await recordTranscript(root, (checkpoint) => checkpoint('unreferenced'))
		requireValue(root.querySelector('.tooltip')).id = 'tooltip987'
		requireValue(root.querySelector('.popover')).id = 'popover987'
		const renamed = await recordTranscript(root, (checkpoint) => checkpoint('unreferenced'))
		expect(compareTranscripts(unreferenced, renamed, []).differences).toEqual([])
	})
	it('preserves aria text whitespace and rejects a planted class difference', async () => {
		const expected = build('div', { attributes: { 'aria-label': 'two words' } })
		const actual = build('div', { attributes: { 'aria-label': 'two  words' } })
		const control = build('div', { classes: 'planted', attributes: { 'aria-label': 'two words' } })
		const transcripts = await Promise.all(
			[expected, actual, control].map((root) =>
				recordTranscript(root, (checkpoint) => checkpoint('read')),
			),
		)
		expect(
			compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[2]), [])
				.differences,
		).toHaveLength(1)
		expect(
			compareTranscripts(requireValue(transcripts[0]), requireValue(transcripts[1]), [])
				.differences,
		).toEqual([
			{
				checkpoint: 'read',
				path: '$',
				property: 'aria-label',
				expected: 'two words',
				actual: 'two  words',
			},
		])
	})
	it.each(['Dropdown', 'Tooltip', 'Popover'] as const)(
		'builds matched %s placement fixtures and releases their document state',
		async (plugin) => {
			const direction = document.documentElement.getAttribute('dir')
			const fixture = await createPlacementFixture({
				name: 'harness',
				plugin,
				placement: 'bottom',
				direction: 'rtl',
				transformed: true,
			})
			try {
				expect(fixture.oracle.window.innerWidth).toBe(innerWidth)
				expect(fixture.oracle.window.innerHeight).toBe(innerHeight)
				expect(fixture.oracle.document.documentElement.dir).toBe('rtl')
				expect(document.documentElement.dir).toBe('rtl')
				expect(fixture.wrapper.style.transform).toBe('translate(12px, 18px)')
				expect(fixture.expected.ownerDocument).toBe(fixture.oracle.document)
				expect(fixture.options.reference).toBe(fixture.toggle)
				expect(fixture.options.element).toBe(fixture.panel)
				const geometry = readPlacementGeometry(fixture.expected, fixture.expectedArrow)
				expect(geometry.box.width).toBeGreaterThan(0)
				expect(geometry.box.height).toBeGreaterThan(0)
				expect(geometry.placement).toBe(plugin === 'Dropdown' ? 'bottom-end' : 'bottom')
				expect(Boolean(geometry.arrow)).toBe(plugin !== 'Dropdown')
			} finally {
				fixture.destroy()
			}
			expect(document.documentElement.getAttribute('dir')).toBe(direction)
			expect(fixture.wrapper.isConnected).toBe(false)
			expect(fixture.panel.isConnected).toBe(false)
			expect(fixture.oracle.frame.isConnected).toBe(false)
		},
	)
	it('loads a distinct realm and measures userEvent reach with an outside control', async () => {
		const oracle = await createOracle({
			plugin: 'Alert',
			markup: '<button id="oracle-reach">Inside</button>',
		})
		const outside = document.createElement('button')
		outside.id = 'oracle-control'
		outside.textContent = 'Outside'
		document.body.prepend(outside)
		const control = createRecorder<readonly [Event]>()
		const inside = createRecorder<readonly [Event]>()
		outside.addEventListener('click', control.handler)
		const button = requireValue(oracle.document.querySelector('button'))
		button.addEventListener('click', inside.handler)
		try {
			expect(oracle.document).not.toBe(document)
			await userEvent.click(outside)
			expect(control.count).toBe(1)
			expect(control.calls[0]?.[0].isTrusted).toBe(true)
			await userEvent.click(button, { timeout: 300 })
			expect(inside.count).toBe(1)
			expect(inside.calls[0]?.[0].isTrusted).toBe(false)
			await userEvent.hover(outside)
			expect(() => userEvent.hover(button)).toThrow('hover is not a function')
		} finally {
			await parkShowcasePointer()
			outside.remove()
			oracle.destroy()
		}
	})

	it('compares Bootstrap alert dismissal against a second isolated Bootstrap frame', async () => {
		const fixture = buildAlert({ fade: true })
		const first = await createOracle({ plugin: 'Alert', markup: fixture.markup })
		try {
			const expected = await runSteps(first, [
				{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
			])
			const second = await createOracle({ plugin: 'Alert', markup: fixture.markup })
			try {
				const actual = await runSteps(second, [
					{ action: 'click', selector: 'button', until: 'closed.bs.alert' },
				])
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(expected[0]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[0].name', value: 'close.bs.alert' }),
						expect.objectContaining({ property: 'events[1].name', value: 'closed.bs.alert' }),
					]),
				)
				expect(first.root.querySelector('.alert')).toBeNull()
				expect(second.root.querySelector('.alert')).toBeNull()
			} finally {
				second.destroy()
			}
		} finally {
			first.destroy()
		}
	})

	it('keeps Bootstrap document listeners out of the test document', async () => {
		const fixture = buildAlert()
		const oracle = await createOracle({ plugin: 'Alert', markup: fixture.markup })
		document.body.append(fixture.element)
		try {
			requireValue(fixture.element.querySelector('button')).click()
			expect(fixture.element.isConnected).toBe(true)
			expect('bootstrap' in window).toBe(false)
			expect(oracle.root.querySelector('script')).toBeNull()
			expect(oracle.document.head.querySelector('script')?.src).toContain('bootstrap.bundle.js')
		} finally {
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it('uses trusted Tab traversal in the child realm and the main-document control', async () => {
		const root = build('div')
		root.append(
			build('button', { attributes: { id: 'first' }, text: 'First' }),
			build('button', { attributes: { id: 'second' }, text: 'Second' }),
		)
		const oracle = await createOracle({ plugin: 'Alert', markup: root.innerHTML })
		document.body.append(root)
		const inside = createRecorder<readonly [Event]>()
		const outside = createRecorder<readonly [Event]>()
		oracle.root.addEventListener('keydown', inside.handler)
		root.addEventListener('keydown', outside.handler)
		try {
			await runSteps(oracle, [{ action: 'tab', selector: '#first' }])
			expect(oracle.document.activeElement?.id).toBe('second')
			expect(inside.calls[0]?.[0].isTrusted).toBe(true)
			await runSteps({ ...oracle, root }, [{ action: 'tab', selector: '#first' }])
			expect(document.activeElement?.id).toBe('second')
			expect(outside.calls[0]?.[0].isTrusted).toBe(true)
		} finally {
			root.remove()
			oracle.destroy()
		}
	})

	it('compares Bootstrap modal show and hide against a second isolated Bootstrap frame', async () => {
		const fixture = buildModal({ fade: true })
		const first = await createOracle({ plugin: 'Modal', markup: fixture.markup })
		try {
			const expected = await runSteps(first, [
				{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
				{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
			])
			const second = await createOracle({ plugin: 'Modal', markup: fixture.markup })
			try {
				const actual = await runSteps(second, [
					{ action: 'call', selector: '.modal', method: 'show', until: 'shown.bs.modal' },
					{ action: 'click', selector: 'button', until: 'hidden.bs.modal' },
				])
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
				expect(expected[0]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[1].name', value: 'shown.bs.modal' }),
						expect.objectContaining({ property: 'focus', value: '$/div[1]' }),
					]),
				)
				expect(expected[1]?.readings).toEqual(
					expect.arrayContaining([
						expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
					]),
				)
				expect(first.root.querySelector('.modal-backdrop')).toBeNull()
			} finally {
				second.destroy()
			}
		} finally {
			first.destroy()
		}
	})

	it('reddens an extra transient class write even when final classes match', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('extra'))
		const actual = await recordTranscript(root, (checkpoint) => {
			root.classList.add('planted')
			root.classList.remove('planted')
			root.removeAttribute('class')
			checkpoint('extra')
		})
		expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
		expect(actual[0]?.readings).toContainEqual({
			path: '$',
			property: 'writes[0].class.after',
			value: '["planted"]',
		})
	})

	it('reddens a dropped wire event', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => {
			root.dispatchEvent(new Event('show.bs.modal', { bubbles: true }))
			checkpoint('dropped')
		})
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('dropped'))
		expect(compareTranscripts(expected, actual, []).differences.length).toBeGreaterThan(0)
	})

	it('reddens an orphan departure row', async () => {
		const root = build('div')
		const transcript = await recordTranscript(root, (checkpoint) => checkpoint('orphan'))
		const result = compareTranscripts(transcript, transcript, [
			{
				scenario: 'orphan',
				path: '$::class',
				bootstrap: '<absent>',
				engine: '["planted"]',
				reason: 'Control',
				proof: 'orphan',
			},
		])
		expect(result.differences.length).toBeGreaterThan(0)
		expect(result.unused).toHaveLength(1)
	})

	it('reddens a departure with the wrong expected value and accepts the exact row', async () => {
		const root = build('div')
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
		root.classList.add('planted')
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('wrong'))
		const row = {
			scenario: 'wrong',
			path: '$::class',
			bootstrap: '<unset>',
			engine: '["planted"]',
			reason: 'Control',
			proof: 'wrong',
		}
		expect(compareTranscripts(expected, actual, [row])).toEqual({ differences: [], unused: [] })
		const result = compareTranscripts(expected, actual, [{ ...row, bootstrap: '["wrong"]' }])
		expect(result.differences.length).toBeGreaterThan(0)
		expect(result.unused).toHaveLength(1)
	})

	it('records cancellation, stopped propagation, legacy payload, and every wire name', async () => {
		const root = build('div')
		const button = build('button')
		root.append(button)
		button.addEventListener('show.bs.modal', (event) => {
			event.preventDefault()
			event.stopPropagation()
		})
		const transcript = await recordTranscript(root, (checkpoint) => {
			for (const name of ORACLE_EVENTS)
				button.dispatchEvent(
					Object.assign(new Event(name, { bubbles: true, cancelable: true }), {
						relatedTarget: button,
						clickEvent: new Event('click'),
						direction: 'left',
						from: 0,
						to: 1,
					}),
				)
			checkpoint('events')
		})
		expect(
			transcript[0]?.readings
				.filter((reading) => reading.property.endsWith('.name'))
				.map((reading) => reading.value),
		).toEqual(ORACLE_EVENTS)
		expect(transcript[0]?.readings).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ property: 'events[12].defaultPrevented', value: 'true' }),
				expect.objectContaining({ property: 'events[0].relatedTarget', value: '$/button[1]' }),
				expect.objectContaining({ property: 'events[0].clickEvent', value: 'true' }),
				expect.objectContaining({ property: 'events[0].from', value: '0' }),
				expect.objectContaining({ property: 'events[0].to', value: '1' }),
			]),
		)
	})

	it('normalizes generated IDs by the referenced relationship and styles by property', async () => {
		const root = build('div')
		const host = build('button', { attributes: { 'aria-describedby': 'tooltip123' } })
		const tip = build('div', {
			attributes: { id: 'tooltip123', style: 'color:red; display:block' },
		})
		root.append(host, tip)
		const expected = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		host.setAttribute('aria-describedby', 'tooltip987')
		tip.id = 'tooltip987'
		tip.style.cssText = 'display: block; color: red'
		const actual = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		expect(compareTranscripts(expected, actual, []).differences).toEqual([])
		expect(expected[0]?.readings).toContainEqual({
			path: '$/div[1]',
			property: 'id',
			value: '@$/button[1]:aria-describedby[0]',
		})
		tip.style.color = 'blue'
		const control = await recordTranscript(root, (checkpoint) => checkpoint('ids'))
		expect(compareTranscripts(expected, control, []).differences.length).toBeGreaterThan(0)
	})

	it('builds safe markup and supplies real synthetic keyboard and pointer events', () => {
		const alert = buildAlert({ id: 'notice', text: '<em>Text</em>' })
		const modal = buildModal()
		expect(alert.markup).toBe(alert.element.outerHTML)
		expect(alert.element.textContent).toBe('<em>Text</em>')
		expect(alert.element.classList.contains('fade')).toBe(false)
		expect(
			modal.element.querySelector('.modal-dialog > .modal-content [data-bs-dismiss="modal"]'),
		).not.toBeNull()
		expect(createKeyboardEvent('keydown', { key: 'Escape' }).key).toBe('Escape')
		expect(createKeyboardEvent('keyup').bubbles).toBe(true)
		expect(createPointerEvent('pointerdown', { pointerType: 'touch' }).pointerType).toBe('touch')
	})

	it('drives real key, focus, hover, tab, scroll, and argument-bearing calls', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		try {
			const transcript = await runSteps(oracle, [
				{
					action: 'call',
					selector: '.modal',
					method: 'show',
					arguments: [oracle.root],
					until: 'shown.bs.modal',
				},
				{ action: 'focus', selector: 'button' },
				{ action: 'hover', selector: 'button' },
				{ action: 'tab', selector: 'button' },
				{ action: 'scroll', selector: '.modal', arguments: [0, 0] },
				{ action: 'key', selector: '.modal', key: 'Escape', until: 'hidden.bs.modal' },
			])
			expect(transcript).toHaveLength(6)
			expect(transcript[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[0].relatedTarget',
				value: '$',
			})
			expect(transcript[1]?.readings).toContainEqual({
				path: '$',
				property: 'focus',
				value: '$/div[1]/div[1]/div[1]/button[1]',
			})
			expect(transcript[5]?.readings).toEqual(
				expect.arrayContaining([
					expect.objectContaining({ property: 'events[1].name', value: 'hidden.bs.modal' }),
				]),
			)
			expect(() => oracle.call(oracle.root, 'absent')).toThrow('Unknown Bootstrap method')
			await expect(runSteps(oracle, [{ action: 'focus', selector: '.absent' }])).rejects.toThrow(
				'Missing step target',
			)
		} finally {
			oracle.destroy()
		}
	})

	it('subscribes the completion on a named host that leaves the root before it fires', async () => {
		const anchor = '<a href="#alert" data-bs-dismiss="alert">Dismiss</a>'
		const oracle = await createOracle({ plugin: 'Alert', markup: buildAlert().markup + anchor })
		try {
			const transcript = await runSteps(oracle, [
				{ action: 'click', selector: 'a', host: '#alert', until: 'closed.bs.alert' },
			])
			expect(transcript).toHaveLength(1)
			expect(transcript[0]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'events[1].name',
				value: 'closed.bs.alert',
			})
			expect(oracle.root.querySelector('#alert')).toBeNull()
			await expect(
				runSteps(oracle, [
					{ action: 'click', selector: 'a', host: '.absent', until: 'closed.bs.alert' },
				]),
			).rejects.toThrow('Missing step host')
		} finally {
			oracle.destroy()
		}
	})

	it('records click cancellation, scroll positions, and settled focus', async () => {
		const root = build('div')
		const anchor = build('a', { attributes: { href: '#nowhere' }, text: 'Cancel' })
		const box = build('div', { attributes: { style: 'height:50px;overflow:auto' } })
		box.append(build('div', { attributes: { style: 'height:300px' }, text: 'Tall' }))
		const field = build('button', { text: 'Focus' })
		root.append(anchor, box, field)
		document.body.append(root)
		anchor.addEventListener('click', (event) => event.preventDefault())
		try {
			const transcript = await runSteps({ root, call: () => undefined }, [
				{ action: 'click', selector: 'a' },
				{ action: 'scroll', selector: 'div', arguments: [120, 0] },
				{ action: 'focus', selector: 'button' },
				{ action: 'click', selector: 'button' },
			])
			expect(transcript[0]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'true',
			})
			expect(transcript[1]?.readings).toContainEqual({
				path: '$/div[1]',
				property: 'scroll',
				value: '120,0',
			})
			expect(transcript[2]?.readings).toContainEqual({
				path: '$',
				property: 'focus',
				value: '$/button[1]',
			})
			expect(transcript[3]?.readings).toContainEqual({
				path: '$',
				property: 'prevented',
				value: 'false',
			})
			field.style.display = 'none'
			const settled = await recordTranscript(root, (checkpoint) => checkpoint('hidden'))
			const focus = settled[0]?.readings.find((reading) => reading.property === 'focus')
			expect(focus?.value).toMatch(/body\[1\]$/)
		} finally {
			root.remove()
		}
	})

	it('resizes the oracle frame through the resize step and refuses a bad dimension', async () => {
		const oracle = await createOracle({ plugin: 'Modal', markup: buildModal().markup })
		try {
			const transcript = await runSteps(oracle, [{ action: 'resize', arguments: [1000, 700] }])
			expect(transcript).toHaveLength(1)
			expect(transcript[0]?.label).toBe('1:resize')
			expect([oracle.window.innerWidth, oracle.window.innerHeight]).toEqual([1000, 700])
			expect(isDimension(1000)).toBe(true)
			expect([isDimension(0), isDimension(1.5), isDimension('800')]).toEqual([false, false, false])
			await expect(runSteps(oracle, [{ action: 'resize', arguments: [0, 700] }])).rejects.toThrow(
				'Resize arguments must be positive integer dimensions',
			)
			await expect(
				runSteps({ root: oracle.root, call: oracle.call }, [
					{ action: 'resize', arguments: [900, 700] },
				]),
			).rejects.toThrow('Missing viewport resize driver')
		} finally {
			oracle.destroy()
		}
	})

	it('disconnects after a throwing scenario and permits a fresh recording', async () => {
		const root = build('div')
		await expect(
			recordTranscript(root, () => {
				throw new Error('scenario failure')
			}),
		).rejects.toThrow('scenario failure')
		root.classList.add('after')
		await waitForDelay(0)
		const transcript = await recordTranscript(root, (checkpoint) => checkpoint('fresh'))
		expect(transcript[0]?.readings.some((reading) => reading.property.startsWith('writes'))).toBe(
			false,
		)
	})
})
