import type {
	VeneerFloaterEventMap,
	VeneerFloaterInterface,
	VeneerFloaterPlace,
} from '@src/browser'
import type { MatrixCase } from '@orkestrel/test'
import * as engines from '@src/browser'
import {
	buildMatrixSubjects,
	captureError,
	createRecorder,
	filterMatrixDistinct,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	build,
	createKeyboardEvent,
	createPointerEvent,
	parkPointer,
	releaseMedia,
	render,
	sendProtocol,
	stageMedia,
	waitForFrame,
} from '@orkestrel/test/browser'
import { isVeneerError } from '@src/core'
import {
	VENEER_FLOATER_EVENTS,
	VENEER_FLOATER_LEAD,
	VeneerFloater,
	VeneerRegistry,
	computeFloaterPress,
	createBootstrapDropdown,
	createBootstrapModal,
	createVeneer,
	createVeneerFloater,
	createVeneerFloaterPlugin,
	createVeneerRovePlugin,
	readFloaterGeometry,
} from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import floaterMatrix from '../../fixtures/matrices/floater.md?raw'
import {
	CONSTRUCTION_CLEANUP_CASES,
	createCodeErrorListener,
	dragFloaterPointer,
	exerciseConstructionRollback,
	readFloaterState,
	renderFloaterFixture,
} from '../../setupBrowser.js'

const FOUR_PLACES: readonly VeneerFloaterPlace[] = Object.freeze([
	'top-start',
	'top-end',
	'bottom-end',
	'bottom-start',
])

const LIFECYCLE_EVENTS: Readonly<
	Record<
		string,
		(
			floater: VeneerFloaterInterface,
			host: HTMLElement,
			grip: HTMLButtonElement,
			drag: {
				readonly pointerId: number
				readonly end: { readonly x: number; readonly y: number }
			},
		) => unknown
	>
> = {
	move: (floater) => floater.move(floater.place === 'top-start' ? 'top-end' : 'top-start'),
	press: (_floater, _host, grip) => grip.click(),
	arrow: (_floater, _host, grip) =>
		grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowLeft' })),
	home: (_floater, _host, grip) =>
		grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'Home' })),
	grab: (_floater, _host, grip) => dragFloaterPointer(grip, 'mouse', 0, 0, { release: false }),
	travel: (_floater, _host, _grip, drag) =>
		sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			x: drag.end.x - 40,
			y: drag.end.y - 40,
			button: 'left',
			buttons: 1,
		}),
	release: async (_floater, _host, _grip, drag) => {
		const targetX = drag.end.x > 100 ? drag.end.x - 160 : drag.end.x + 160
		const targetY = drag.end.y > 100 ? drag.end.y - 160 : drag.end.y + 160
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			x: targetX,
			y: targetY,
			button: 'left',
			buttons: 1,
		})
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: targetX,
			y: targetY,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
	},
	escape: () => document.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' })),
	cancel: (_floater, _host, grip, drag) =>
		grip.dispatchEvent(createPointerEvent('pointercancel', { pointerId: drag.pointerId })),
	lost: async (floater, _host, grip, drag) => {
		for (const id of grip.hasPointerCapture(drag.pointerId) ? [drag.pointerId] : []) {
			grip.releasePointerCapture(id)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				x: drag.end.x + 2,
				y: drag.end.y,
				button: 'left',
				buttons: 1,
			})
			await waitForCondition('lostpointercapture ends gesture', () => !floater.captured)
		}
	},
	blur: () => window.dispatchEvent(new Event('blur')),
	focus: (_floater, host) => {
		const outside = host.ownerDocument.createElement('button')
		outside.type = 'button'
		outside.textContent = 'Outside'
		host.ownerDocument.body.append(outside)
		try {
			outside.focus()
		} finally {
			outside.remove()
		}
	},
	viewport: () => window.dispatchEvent(new Event('resize')),
	hide: async (_floater, host) => {
		host.hidden = true
		await waitForFrame()
		await waitForFrame()
	},
	disable: (_floater, _host, grip) => {
		grip.disabled = true
	},
	dragstart: (_floater, host) =>
		requireValue(host.parentElement).dispatchEvent(
			new DragEvent('dragstart', { bubbles: true, cancelable: true }),
		),
	destroy: (floater) => floater.destroy(),
}

const ENDING_TRIGGERS: Readonly<
	Record<
		string,
		(
			floater: VeneerFloaterInterface,
			host: HTMLElement,
			grip: HTMLButtonElement,
			drag: {
				readonly pointerId: number
				readonly end: { readonly x: number; readonly y: number }
			},
		) => unknown
	>
> = {
	release: (_floater, _host, _grip, drag) =>
		sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: drag.end.x,
			y: drag.end.y,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		}),
	disabled: (_floater, _host, grip, drag) => {
		grip.disabled = true
		return sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: drag.end.x,
			y: drag.end.y,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
	},
	vetoed: (_floater, host, _grip, drag) => {
		host.addEventListener(VENEER_FLOATER_EVENTS.move, (event) => event.preventDefault(), {
			once: true,
		})
		return sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: drag.end.x,
			y: drag.end.y,
			button: 'left',
			buttons: 0,
			clickCount: 1,
		})
	},
	escape: () => document.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' })),
	cancel: (_floater, _host, grip, drag) =>
		grip.dispatchEvent(createPointerEvent('pointercancel', { pointerId: drag.pointerId })),
	lost: async (floater, _host, grip, drag) => {
		grip.releasePointerCapture(drag.pointerId)
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			x: drag.end.x + 2,
			y: drag.end.y,
			button: 'left',
			buttons: 1,
		})
		await waitForCondition('lostpointercapture ends gesture', () => !floater.captured)
	},
	blur: () => window.dispatchEvent(new Event('blur')),
	focus: (_floater, host) => {
		const outside = host.ownerDocument.createElement('button')
		outside.type = 'button'
		outside.textContent = 'Outside'
		host.ownerDocument.body.append(outside)
		try {
			outside.focus()
		} finally {
			outside.remove()
		}
	},
	viewport: () => window.dispatchEvent(new Event('resize')),
	hide: async (_floater, host) => {
		host.hidden = true
		await waitForFrame()
		await waitForFrame()
	},
	disconnect: async (_floater, host) => {
		host.remove()
		await waitForFrame()
		await waitForFrame()
	},
	grip: async (_floater, _host, grip) => {
		grip.remove()
		await waitForFrame()
		await waitForFrame()
	},
	destroy: (floater) => floater.destroy(),
}

const SNAP_STEP_SEEDS: Readonly<
	Record<string, { readonly place: VeneerFloaterPlace; readonly expected: VeneerFloaterPlace }>
> = {
	'ltr:ArrowRight:free': { place: 'bottom-start', expected: 'bottom-end' },
	'rtl:ArrowLeft:free': { place: 'bottom-start', expected: 'bottom-end' },
	'ltr:ArrowLeft:free': { place: 'bottom-end', expected: 'bottom-start' },
	'rtl:ArrowRight:free': { place: 'bottom-end', expected: 'bottom-start' },
	'ltr:ArrowUp:free': { place: 'bottom-end', expected: 'top-end' },
	'rtl:ArrowUp:free': { place: 'bottom-end', expected: 'top-end' },
	'ltr:ArrowDown:free': { place: 'top-end', expected: 'bottom-end' },
	'rtl:ArrowDown:free': { place: 'top-end', expected: 'bottom-end' },
	'ltr:ArrowRight:spent': { place: 'bottom-end', expected: 'bottom-end' },
	'rtl:ArrowLeft:spent': { place: 'bottom-end', expected: 'bottom-end' },
	'ltr:ArrowLeft:spent': { place: 'bottom-start', expected: 'bottom-start' },
	'rtl:ArrowRight:spent': { place: 'bottom-start', expected: 'bottom-start' },
	'ltr:ArrowUp:spent': { place: 'top-end', expected: 'top-end' },
	'rtl:ArrowUp:spent': { place: 'top-end', expected: 'top-end' },
	'ltr:ArrowDown:spent': { place: 'bottom-end', expected: 'bottom-end' },
	'rtl:ArrowDown:spent': { place: 'bottom-end', expected: 'bottom-end' },
}

const SNAP_STEP_LABELS: Readonly<Record<string, string>> = {
	'ltr:ArrowRight': 'end',
	'rtl:ArrowLeft': 'end',
	'ltr:ArrowLeft': 'start',
	'rtl:ArrowRight': 'start',
	'ltr:ArrowUp': 'top',
	'rtl:ArrowUp': 'top',
	'ltr:ArrowDown': 'bottom',
	'rtl:ArrowDown': 'bottom',
}

const FREE_STEP_LABELS: Readonly<Record<string, string>> = {
	'ltr:ArrowRight': 'inline-up',
	'rtl:ArrowLeft': 'inline-up',
	'ltr:ArrowLeft': 'inline-down',
	'rtl:ArrowRight': 'inline-down',
	'ltr:ArrowUp': 'block-down',
	'rtl:ArrowUp': 'block-down',
	'ltr:ArrowDown': 'block-up',
	'rtl:ArrowDown': 'block-up',
}

const FREE_SPENT_POINTS: Readonly<
	Record<string, { readonly inline: number; readonly block: number }>
> = {
	'ltr:ArrowRight': { inline: 1, block: 0.5 },
	'rtl:ArrowLeft': { inline: 1, block: 0.5 },
	'ltr:ArrowLeft': { inline: 0, block: 0.5 },
	'rtl:ArrowRight': { inline: 0, block: 0.5 },
	'ltr:ArrowUp': { inline: 0.5, block: 0 },
	'rtl:ArrowUp': { inline: 0.5, block: 0 },
	'ltr:ArrowDown': { inline: 0.5, block: 1 },
	'rtl:ArrowDown': { inline: 0.5, block: 1 },
}

const CONSTRUCTION_CASES: ReadonlyArray<{
	readonly fault: string
	readonly run: () => void
}> = Object.freeze([
	{
		fault: 'grip-count',
		run: () => {
			const zero = renderFloaterFixture({ gripCount: 0, sheet: false })
			try {
				createVeneerFloater(zero.host)
			} finally {
				zero.cleanup()
			}
		},
	},
	{
		fault: 'grip-count',
		run: () => {
			const two = renderFloaterFixture({ gripCount: 2, sheet: false })
			try {
				createVeneerFloater(two.host)
			} finally {
				two.cleanup()
			}
		},
	},
	{
		fault: 'grip-group',
		run: () => {
			const rove = renderFloaterFixture({ gripInsideRove: true, sheet: false })
			try {
				createVeneerFloater(rove.host)
			} finally {
				rove.cleanup()
			}
		},
	},
	{
		fault: 'grip-group',
		run: () => {
			const group = renderFloaterFixture({ gripInsideFocusgroup: true, sheet: false })
			try {
				createVeneerFloater(group.host)
			} finally {
				group.cleanup()
			}
		},
	},
	{
		fault: 'static-host',
		run: () => {
			const fixed = renderFloaterFixture({ static: true, sheet: false })
			try {
				createVeneerFloater(fixed.host)
			} finally {
				fixed.cleanup()
			}
		},
	},
	{
		fault: 'unnamed-grip',
		run: () => {
			const bare = renderFloaterFixture({ gripLabel: '', sheet: false })
			try {
				createVeneerFloater(bare.host)
			} finally {
				bare.cleanup()
			}
		},
	},
	{
		fault: 'bad-options',
		run: () => {
			const fixture = renderFloaterFixture({ sheet: false })
			try {
				createVeneerFloater(fixture.host, { place: 'bottom-end', places: ['top-start', 'top-end'] })
			} finally {
				fixture.cleanup()
			}
		},
	},
	{
		fault: 'bad-options',
		run: () => {
			const fixture = renderFloaterFixture({ sheet: false })
			try {
				createVeneerFloater(fixture.host, { point: { inline: 0.2, block: 0.8 } })
			} finally {
				fixture.cleanup()
			}
		},
	},
	{
		fault: 'bad-options',
		run: () => {
			const fixture = renderFloaterFixture({ sheet: false })
			try {
				createVeneerFloater(fixture.host, {
					free: true,
					place: 'bottom-end',
					point: { inline: 0.2, block: 0.8 },
				})
			} finally {
				fixture.cleanup()
			}
		},
	},
	{
		fault: 'bad-options',
		run: () => {
			const fixture = renderFloaterFixture({ sheet: false })
			try {
				createVeneerFloater(fixture.host, { places: [] })
			} finally {
				fixture.cleanup()
			}
		},
	},
	{
		fault: 'bad-options',
		run: () => {
			const fixture = renderFloaterFixture({ sheet: false })
			try {
				createVeneerFloater(fixture.host, { step: 0 })
			} finally {
				fixture.cleanup()
			}
		},
	},
])

describe('Floater', () => {
	afterEach(async () => {
		await releaseMedia()
		await sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseReleased',
			x: 0,
			y: 0,
			button: 'left',
			buttons: 0,
		})
		await parkPointer()
	})

	it('moves between lifecycle states as floater.md rules for every event', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		const entries = [
			...buildMatrixSubjects({
				from: ['authored', 'placed', 'destroyed'],
				event: Object.keys(LIFECYCLE_EVENTS),
				origin: [''],
			}),
			...buildMatrixSubjects({
				from: ['captured'],
				event: Object.keys(LIFECYCLE_EVENTS),
				origin: ['authored', 'placed'],
			}),
		]
		for (const subject of entries) {
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const floater = createVeneerFloater(fixture.host)
			try {
				const placeFirst =
					subject.from === 'placed' || (subject.from === 'captured' && subject.origin === 'placed')
				for (const target of placeFirst ? (['top-start'] as const) : []) floater.move(target)
				const drag =
					subject.from === 'captured'
						? await dragFloaterPointer(grip, 'mouse', 0, 0, { release: false })
						: { pointerId: -1, end: { x: 0, y: 0 } }
				for (const item of subject.from === 'destroyed' ? [floater] : []) item.destroy()
				await requireValue(LIFECYCLE_EVENTS[String(subject.event)])(
					floater,
					fixture.host,
					grip,
					drag,
				)
				cases.push({
					subject,
					observed: { to: readFloaterState(floater, 'bottom-end') },
				})
			} finally {
				floater.destroy()
				fixture.cleanup()
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					x: 0,
					y: 0,
					button: 'left',
					buttons: 0,
				})
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'floater-2', 'to', 'placed'), cases).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it('settles gesture endings with the rest, change, and end outcomes floater.md rules', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Gesture endings',
		)
		const cases: MatrixCase[] = []
		const subjects = [
			...buildMatrixSubjects({
				origin: ['authored', 'placed'],
				moved: [true],
				ending: ['release', 'disabled'],
				at: ['other', 'origin'],
			}),
			...buildMatrixSubjects({
				origin: ['authored', 'placed'],
				moved: [false],
				ending: ['release', 'disabled'],
				at: ['origin'],
			}),
			...buildMatrixSubjects({
				origin: ['authored', 'placed'],
				moved: [true],
				ending: ['vetoed'],
				at: ['other'],
			}),
			...buildMatrixSubjects({
				origin: ['authored', 'placed'],
				moved: [true, false],
				ending: [
					'escape',
					'cancel',
					'lost',
					'blur',
					'focus',
					'viewport',
					'hide',
					'disconnect',
					'grip',
					'destroy',
				],
				at: ['other'],
			}),
		]
		for (const subject of subjects) {
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
			const ends = createRecorder<readonly [VeneerFloaterEventMap['end']]>()
			const gestureChanges: number[] = []
			const floater = createVeneerFloater(fixture.host, {
				on: {
					change: changes.handler,
					end: (event) => {
						gestureChanges.push(changes.count)
						ends.handler(event)
					},
				},
			})
			try {
				for (const target of subject.origin === 'placed' ? (['top-end'] as const) : [])
					floater.move(target)
				const originPlace = floater.place
				changes.clear()
				ends.clear()
				gestureChanges.length = 0
				const travel =
					subject.moved === false
						? { dx: 2, dy: 0 }
						: subject.at === 'origin'
							? { dx: -20, dy: 0 }
							: subject.origin === 'placed'
								? { dx: -260, dy: 200 }
								: { dx: -260, dy: -200 }
				const drag = await dragFloaterPointer(grip, 'mouse', travel.dx, travel.dy, {
					release: false,
				})
				await requireValue(ENDING_TRIGGERS[String(subject.ending)])(
					floater,
					fixture.host,
					grip,
					drag,
				)
				const endDetail = ends.calls[0]?.[0].detail
				const endRest = endDetail === undefined ? floater.place : endDetail.to
				const endChangeCount = gestureChanges[0] ?? changes.count
				cases.push({
					subject,
					observed: {
						rest: endRest === originPlace ? 'origin' : 'resolved',
						change: endChangeCount > 0 ? 'sent' : 'nothing',
						end: endDetail === undefined ? 'nothing' : endDetail.aborted ? 'aborted' : 'committed',
					},
				})
			} finally {
				floater.destroy()
				fixture.cleanup()
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					x: 0,
					y: 0,
					button: 'left',
					buttons: 0,
				})
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'floater-16', 'end', 'committed'), cases).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it('places snap, tied, and free releases as floater.md rules', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Releases',
		)
		const cases: MatrixCase[] = []
		// Nearest snap release.
		const nearest = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		const nearestFloater = createVeneerFloater(nearest.host)
		try {
			await dragFloaterPointer(requireValue(nearest.grip), 'mouse', -10, -220)
			cases.push({
				subject: { form: 'snap', at: 'nearest' },
				observed: { land: nearestFloater.place === 'top-end' ? 'nearest' : 'wrong' },
			})
		} finally {
			nearestFloater.destroy()
			nearest.cleanup()
		}
		// Tied snap release: starting at bottom (inline=0.5) and dragging straight up (dx=0) lands at exact inline=0.5, block=0; list order breaks the tie in both orders.
		const tiedResults: VeneerFloaterPlace[] = []
		for (const order of [
			['top-end', 'top-start', 'bottom'],
			['top-start', 'top-end', 'bottom'],
		] as const) {
			const tied = renderFloaterFixture({
				place: 'bottom',
				places: order,
				toolbar: false,
			})
			const tiedFloater = createVeneerFloater(tied.host)
			try {
				await dragFloaterPointer(requireValue(tied.grip), 'mouse', 0, -240)
				tiedResults.push(requireValue(tiedFloater.place))
			} finally {
				tiedFloater.destroy()
				tied.cleanup()
			}
		}
		cases.push({
			subject: { form: 'snap', at: 'tied' },
			observed: {
				land: tiedResults[0] === 'top-end' && tiedResults[1] === 'top-start' ? 'earlier' : 'wrong',
			},
		})
		// The same short travel toward each side lands ahead when the pointer still moves, and goes back after a rest.
		for (const dir of ['ltr', 'rtl'] as const)
			for (const [side, places] of [
				[-1, ['start', 'top', 'end']],
				[1, ['end', 'top', 'start']],
			] as const) {
				const lands: Array<VeneerFloaterPlace | undefined> = []
				for (const rest of [0, VENEER_FLOATER_LEAD.time + 60]) {
					const led = renderFloaterFixture({ place: 'top', width: 640, dir })
					const ledFloater = createVeneerFloater(led.host)
					const ledGrip = requireValue(led.grip)
					const room = readFloaterGeometry(led.host).inline
					try {
						await dragFloaterPointer(ledGrip, 'mouse', side * 8, 0, {
							beforeRelease: async (pointerId) => {
								const box = ledGrip.getBoundingClientRect()
								const x = box.left + box.width / 2
								const y = box.top + box.height / 2
								for (const share of [0.02, 0.1, 0.2])
									ledGrip.dispatchEvent(
										createPointerEvent('pointermove', {
											pointerId,
											clientX: x + side * share * room,
											clientY: y,
											bubbles: true,
										}),
									)
								await (rest === 0 ? undefined : waitForDelay(rest))
								ledGrip.dispatchEvent(
									createPointerEvent('pointerup', {
										pointerId,
										clientX: x,
										clientY: y,
										bubbles: true,
									}),
								)
							},
						})
						lands.push(ledFloater.place)
					} finally {
						ledFloater.destroy()
						led.cleanup()
					}
				}
				const ahead = dir === 'ltr' ? places[0] : places[2]
				cases.push({
					subject: { form: 'snap', at: 'led' },
					observed: {
						land:
							lands[0] === `top-${ahead}` && lands[1] === 'top'
								? 'ahead'
								: `${dir} ${lands.join(' ')}`,
					},
				})
			}
		// Free release clamped inside [0, 1].
		const free = renderFloaterFixture({ place: 'bottom-end', free: true })
		const freeFloater = createVeneerFloater(free.host)
		try {
			await dragFloaterPointer(requireValue(free.grip), 'mouse', -900, -700)
			cases.push({
				subject: { form: 'free', at: '' },
				observed: {
					land:
						freeFloater.place === undefined &&
						freeFloater.point.inline === 0 &&
						freeFloater.point.block === 0
							? 'clamped'
							: 'wrong',
				},
			})
		} finally {
			freeFloater.destroy()
			free.cleanup()
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it.each([
		{ mode: 'mouse', travel: 6, outcome: 'a drag that ends where it began', place: 'top' },
		{ mode: 'touch', travel: 6, outcome: 'a press', place: 'top-end' },
		{ mode: 'touch', travel: 12, outcome: 'a drag that ends where it began', place: 'top' },
	] as const)(
		'reads a wobble of $travel px by $mode as $outcome',
		async ({ mode, travel, place }) => {
			await stageMedia({ motion: false })
			const fixture = renderFloaterFixture({ place: 'top', width: 640 })
			const floater = createVeneerFloater(fixture.host)
			try {
				await dragFloaterPointer(requireValue(fixture.grip), mode, travel, 0)
				await waitForFrame()
				expect(floater.place).toBe(place)
				expect(floater.captured).toBe(false)
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		},
	)

	it('moves by arrow and Home keys in LTR and RTL for snap and free forms as floater.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Steps',
		)
		const cases: MatrixCase[] = []
		const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const
		for (const direction of ['ltr', 'rtl'] as const) {
			for (const key of arrows) {
				for (const room of ['free', 'spent'] as const) {
					const seed = requireValue(SNAP_STEP_SEEDS[`${direction}:${key}:${room}`])
					const snapFixture = renderFloaterFixture({
						place: seed.place,
						places: FOUR_PLACES,
						dir: direction,
					})
					const snapChanges = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
					const snapFloater = createVeneerFloater(snapFixture.host, {
						on: { change: snapChanges.handler },
					})
					try {
						requireValue(snapFixture.grip).dispatchEvent(createKeyboardEvent('keydown', { key }))
						const moved = snapFloater.place === seed.expected && snapChanges.count === 1
						const kept = snapFloater.place === seed.place && snapChanges.count === 0
						cases.push({
							subject: { form: 'snap', direction, key, room },
							observed: {
								target:
									room === 'spent'
										? kept
											? 'kept'
											: 'wrong'
										: moved
											? requireValue(SNAP_STEP_LABELS[`${direction}:${key}`])
											: 'wrong',
							},
						})
					} finally {
						snapFloater.destroy()
						snapFixture.cleanup()
					}
					const startPoint =
						room === 'free'
							? { inline: 0.5, block: 0.5 }
							: requireValue(FREE_SPENT_POINTS[`${direction}:${key}`])
					const freeFixture = renderFloaterFixture({
						inline: startPoint.inline,
						block: startPoint.block,
						free: true,
						step: 10,
						dir: direction,
					})
					const freeChanges = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
					const freeFloater = createVeneerFloater(freeFixture.host, {
						on: { change: freeChanges.handler },
					})
					try {
						requireValue(freeFixture.grip).dispatchEvent(createKeyboardEvent('keydown', { key }))
						const label = requireValue(FREE_STEP_LABELS[`${direction}:${key}`])
						const expectedInline =
							label === 'inline-up' ? 0.6 : label === 'inline-down' ? 0.4 : startPoint.inline
						const expectedBlock =
							label === 'block-up' ? 0.6 : label === 'block-down' ? 0.4 : startPoint.block
						const freeMoved =
							freeFloater.point.inline === expectedInline &&
							freeFloater.point.block === expectedBlock &&
							freeChanges.count === 1
						const freeKept =
							freeFloater.point.inline === startPoint.inline &&
							freeFloater.point.block === startPoint.block &&
							freeChanges.count === 0
						cases.push({
							subject: { form: 'free', direction, key, room },
							observed: {
								target:
									room === 'spent' ? (freeKept ? 'kept' : 'wrong') : freeMoved ? label : 'wrong',
							},
						})
					} finally {
						freeFloater.destroy()
						freeFixture.cleanup()
					}
				}
			}
			for (const form of ['snap', 'free'] as const) {
				const homeFixture = renderFloaterFixture({
					place: 'top-end',
					places: FOUR_PLACES,
					free: form === 'free',
					dir: direction,
				})
				const homeFloater = createVeneerFloater(homeFixture.host)
				try {
					homeFloater.move(form === 'free' ? { inline: 0.2, block: 0.3 } : 'top-start')
					requireValue(homeFixture.grip).dispatchEvent(
						createKeyboardEvent('keydown', { key: 'Home' }),
					)
					cases.push({
						subject: { form, direction, key: 'Home', room: '' },
						observed: { target: homeFloater.place === 'top-end' ? 'authored' : 'wrong' },
					})
				} finally {
					homeFloater.destroy()
					homeFixture.cleanup()
				}
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it('advances presses along places, returns from points and unlisted places, and holds a sole place as floater.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Presses',
		)
		const cases: MatrixCase[] = []
		const listed = renderFloaterFixture({ place: 'top-start', places: FOUR_PLACES })
		const listedFloater = createVeneerFloater(listed.host)
		try {
			await userEvent.click(requireValue(listed.grip))
			expect(listedFloater.place).toBe('top-end')
			listedFloater.move('bottom-start')
			await userEvent.click(requireValue(listed.grip))
			expect(listedFloater.place).toBe('top-start')
			cases.push({ subject: { at: 'listed' }, observed: { spot: 'next' } })
		} finally {
			listedFloater.destroy()
			listed.cleanup()
		}
		const pointFixture = renderFloaterFixture({
			inline: 0.25,
			block: 0.75,
			places: FOUR_PLACES,
			free: true,
		})
		const pointFloater = createVeneerFloater(pointFixture.host)
		try {
			await userEvent.click(requireValue(pointFixture.grip))
			cases.push({
				subject: { at: 'point' },
				observed: { spot: pointFloater.place === 'top-start' ? 'first' : 'wrong' },
			})
		} finally {
			pointFloater.destroy()
			pointFixture.cleanup()
		}
		cases.push({
			subject: { at: 'unlisted' },
			observed: {
				spot: computeFloaterPress('center', FOUR_PLACES) === 'top-start' ? 'first' : 'wrong',
			},
		})
		const sole = renderFloaterFixture({ place: 'bottom-end', places: ['bottom-end'] })
		const soleChanges = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
		const soleFloater = createVeneerFloater(sole.host, { on: { change: soleChanges.handler } })
		try {
			await userEvent.click(requireValue(sole.grip))
			cases.push({
				subject: { at: 'sole' },
				observed: {
					spot: soleFloater.place === 'bottom-end' && soleChanges.count === 0 ? 'kept' : 'wrong',
				},
			})
		} finally {
			soleFloater.destroy()
			sole.cleanup()
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it('turns a direct toolbar at start and end and keeps it unchanged without one or during capture as floater.md rules', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Turn',
		)
		const cases: MatrixCase[] = []
		for (const toolbar of [true, false]) {
			for (const side of [true, false]) {
				const authored = renderFloaterFixture({
					place: side ? 'end' : 'bottom-end',
					places: ['start', 'end', 'bottom-end', 'top'],
					toolbar,
				})
				const authoredFloater = createVeneerFloater(authored.host)
				try {
					const vertical =
						authored.toolbar?.getAttribute('aria-orientation') === 'vertical' &&
						authored.group?.classList.contains('btn-group-vertical') === true &&
						authored.group?.classList.contains('btn-group') === false
					const horizontal =
						authored.toolbar?.getAttribute('aria-orientation') === null &&
						authored.group?.classList.contains('btn-group') === true
					cases.push({
						subject: { from: 'authored', toolbar, side },
						observed: {
							turn: !toolbar ? 'kept' : vertical ? 'vertical' : horizontal ? 'horizontal' : 'wrong',
						},
					})
					authoredFloater.move(side ? 'start' : 'top')
					const placedVertical =
						authored.toolbar?.getAttribute('aria-orientation') === 'vertical' &&
						authored.group?.classList.contains('btn-group-vertical') === true
					const placedHorizontal =
						authored.toolbar?.getAttribute('aria-orientation') === null &&
						authored.group?.classList.contains('btn-group') === true
					cases.push({
						subject: { from: 'placed', toolbar, side },
						observed: {
							turn: !toolbar
								? 'kept'
								: placedVertical
									? 'vertical'
									: placedHorizontal
										? 'horizontal'
										: 'wrong',
						},
					})
					const beforeOrientation = authored.toolbar?.getAttribute('aria-orientation') ?? null
					await dragFloaterPointer(requireValue(authored.grip), 'mouse', -60, -40, {
						release: false,
					})
					const duringOrientation = authored.toolbar?.getAttribute('aria-orientation') ?? null
					cases.push({
						subject: { from: 'captured', toolbar, side },
						observed: { turn: duringOrientation === beforeOrientation ? 'kept' : 'wrong' },
					})
				} finally {
					authoredFloater.destroy()
					authored.cleanup()
					await sendProtocol('Input.dispatchMouseEvent', {
						type: 'mouseReleased',
						x: 0,
						y: 0,
						button: 'left',
						buttons: 0,
					})
				}
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it('answers every door and fault with the acceptance, refusal, throw, and default behavior floater.md rules', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Requests',
		)
		const cases: MatrixCase[] = []
		// move door
		for (const fault of [
			'nothing',
			'malformed',
			'unlisted',
			'point-on-snap',
			'hidden',
			'grip',
			'host',
			'vetoed',
			'reentrant',
			'same',
		] as const) {
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const reentrantResults: boolean[] = []
			const floater = createVeneerFloater(fixture.host, {
				on: {
					move: (event) => {
						for (const item of fault === 'vetoed' ? [event] : []) item.preventDefault()
						for (const item of fault === 'reentrant' ? [floater] : [])
							reentrantResults.push(item.move('bottom-start'))
					},
				},
			})
			try {
				for (const item of fault === 'hidden' ? [fixture.host] : []) item.hidden = true
				for (const item of fault === 'grip' ? [grip] : []) item.disabled = true
				for (const item of fault === 'host' ? [fixture.host] : [])
					item.setAttribute('aria-disabled', 'true')
				const malformedError =
					fault === 'malformed'
						? captureError(() => floater.move({ inline: 2, block: 0 }))
						: undefined
				const outcome =
					fault === 'malformed'
						? isVeneerError(malformedError) && malformedError.code === 'FLOATER_PLACE'
							? 'thrown'
							: 'wrong'
						: fault === 'unlisted'
							? floater.move('center')
								? 'accepted'
								: 'refused'
							: fault === 'point-on-snap'
								? floater.move({ inline: 0.5, block: 0.5 })
									? 'accepted'
									: 'refused'
								: fault === 'same'
									? floater.move('bottom-end')
										? 'accepted'
										: 'refused'
									: fault === 'reentrant'
										? (floater.move('top-start'), reentrantResults[0] ? 'accepted' : 'refused')
										: floater.move('top-start')
											? 'accepted'
											: 'refused'
				cases.push({ subject: { door: 'move', fault }, observed: { answer: outcome } })
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		}
		// arrow & home doors
		for (const door of ['arrow', 'home'] as const) {
			const key = door === 'arrow' ? 'ArrowLeft' : 'Home'
			for (const fault of [
				'nothing',
				'hidden',
				'grip',
				'host',
				'vetoed',
				'reentrant',
				'same',
				'shift',
				'control',
				'meta',
				'alt',
				'composing',
				'prevented',
			] as const) {
				const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
				const grip = requireValue(fixture.grip)
				const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
				const innerDefaults: boolean[] = []
				const floater = createVeneerFloater(fixture.host, {
					on: {
						change: changes.handler,
						move: (event) => {
							for (const item of fault === 'vetoed' ? [event] : []) item.preventDefault()
							for (const item of fault === 'reentrant' ? [grip] : []) {
								const nested = createKeyboardEvent('keydown', { key })
								item.dispatchEvent(nested)
								innerDefaults.push(nested.defaultPrevented)
							}
						},
					},
				})
				try {
					for (const target of door === 'home' && fault !== 'same' ? (['top-start'] as const) : [])
						floater.move(target)
					for (const target of door === 'arrow' && fault === 'same'
						? (['bottom-start'] as const)
						: [])
						floater.move(target)
					changes.clear()
					for (const item of fault === 'hidden' ? [fixture.host] : []) item.hidden = true
					for (const item of fault === 'grip' ? [grip] : []) item.disabled = true
					for (const item of fault === 'host' ? [fixture.host] : [])
						item.setAttribute('aria-disabled', 'true')
					const init: KeyboardEventInit = {
						key,
						shiftKey: fault === 'shift',
						ctrlKey: fault === 'control',
						metaKey: fault === 'meta',
						altKey: fault === 'alt',
						isComposing: fault === 'composing',
					}
					const event = createKeyboardEvent('keydown', init)
					for (const item of fault === 'prevented' ? [event] : []) item.preventDefault()
					const prevSpot = floater.place
					for (const item of fault === 'reentrant' ? [floater] : []) item.move('top-end')
					for (const item of fault === 'reentrant' ? [] : [grip]) item.dispatchEvent(event)
					const accepted = fault === 'reentrant' ? false : floater.place !== prevSpot
					const prevented =
						fault === 'reentrant' ? innerDefaults[0] === true : event.defaultPrevented
					cases.push({
						subject: { door, fault },
						observed: {
							answer: accepted ? 'accepted' : 'refused',
							default: prevented ? 'prevented' : 'kept',
						},
					})
				} finally {
					floater.destroy()
					fixture.cleanup()
				}
			}
		}
		// press door
		for (const fault of [
			'nothing',
			'hidden',
			'grip',
			'host',
			'vetoed',
			'reentrant',
			'same',
			'travelled',
		] as const) {
			const fixture = renderFloaterFixture({
				place: 'bottom-end',
				places: fault === 'same' ? ['bottom-end'] : FOUR_PLACES,
			})
			const grip = requireValue(fixture.grip)
			const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
			const afterEndChanges = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
			const ended = createRecorder<readonly [VeneerFloaterEventMap['end']]>()
			const floater = createVeneerFloater(fixture.host, {
				on: {
					change: (event) => {
						changes.handler(event)
						for (const item of ended.count > 0 ? [event] : []) afterEndChanges.handler(item)
					},
					end: ended.handler,
					move: (event) => {
						for (const item of fault === 'vetoed' ? [event] : []) item.preventDefault()
						for (const item of fault === 'reentrant' ? [grip] : []) item.click()
					},
				},
			})
			try {
				for (const item of fault === 'hidden' ? [fixture.host] : []) item.hidden = true
				for (const item of fault === 'grip' ? [grip] : []) item.disabled = true
				for (const item of fault === 'host' ? [fixture.host] : [])
					item.setAttribute('aria-disabled', 'true')
				for (const item of fault === 'travelled' ? [grip] : []) {
					// Real drag > slop keeps grip under pointer so Chromium fires a trailing native click after end.
					await dragFloaterPointer(item, 'mouse', -30, 0)
				}
				for (const item of fault === 'reentrant' ? [floater] : []) {
					item.move('top-start')
				}
				for (const item of fault === 'travelled' || fault === 'reentrant' ? [] : [grip])
					item.click()
				const accepted =
					fault === 'travelled'
						? afterEndChanges.count > 0
						: fault === 'reentrant'
							? changes.count > 1
							: changes.count > 0
				cases.push({
					subject: { door: 'press', fault },
					observed: { answer: accepted ? 'accepted' : 'refused' },
				})
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		}
		// grab door
		for (const fault of [
			'nothing',
			'hidden',
			'grip',
			'host',
			'vetoed',
			'reentrant',
			'prevented',
			'secondary',
		] as const) {
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const innerCaptured: boolean[] = []
			const floater = createVeneerFloater(fixture.host, {
				on: {
					start: (event) => {
						for (const item of fault === 'vetoed' ? [event] : []) item.preventDefault()
					},
					move: () => {
						for (const item of fault === 'reentrant' ? [grip] : []) {
							item.dispatchEvent(
								createPointerEvent('pointerdown', { button: 0, isPrimary: true, pointerId: 7 }),
							)
							innerCaptured.push(floater.captured)
						}
					},
				},
			})
			try {
				for (const item of fault === 'hidden' ? [fixture.host] : []) item.hidden = true
				for (const item of fault === 'grip' ? [grip] : []) item.disabled = true
				for (const item of fault === 'host' ? [fixture.host] : [])
					item.setAttribute('aria-disabled', 'true')
				const event = createPointerEvent('pointerdown', {
					button: fault === 'secondary' ? 2 : 0,
					isPrimary: true,
					pointerId: 5,
				})
				for (const item of fault === 'prevented' ? [event] : []) item.preventDefault()
				for (const item of fault === 'nothing' ? [grip] : [])
					await dragFloaterPointer(item, 'mouse', 0, 0, { release: false })
				for (const item of fault === 'reentrant' ? [floater] : []) item.move('top-start')
				for (const item of fault === 'nothing' || fault === 'reentrant' ? [] : [grip])
					item.dispatchEvent(event)
				cases.push({
					subject: { door: 'grab', fault },
					observed: {
						answer:
							fault === 'reentrant'
								? innerCaptured[0]
									? 'accepted'
									: 'refused'
								: floater.captured
									? 'accepted'
									: 'refused',
						...(fault === 'prevented'
							? {}
							: { default: event.defaultPrevented ? 'prevented' : 'kept' }),
					},
				})
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it('ends or keeps a gesture on Escape guards as floater.md rules', async () => {
		await stageMedia({ motion: false })
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Escape',
		)
		const cases: MatrixCase[] = []
		for (const guard of ['nothing', 'composing', 'prevented'] as const) {
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const floater = createVeneerFloater(fixture.host)
			try {
				await dragFloaterPointer(grip, 'mouse', -60, -40, { release: false })
				const event = createKeyboardEvent('keydown', {
					key: 'Escape',
					isComposing: guard === 'composing',
				})
				for (const item of guard === 'prevented' ? [event] : []) item.preventDefault()
				document.dispatchEvent(event)
				cases.push({
					subject: { door: 'escape', guard },
					observed: {
						gesture: floater.captured ? 'continues' : 'ends',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it('refuses invalid anatomy, unnamed grips, and invalid options with the codes floater.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Construction refusals',
		)
		const cases: MatrixCase[] = CONSTRUCTION_CASES.map(({ fault, run }) => {
			const error = captureError(run)
			return {
				subject: { fault },
				observed: { code: isVeneerError(error) ? error.code : '' },
			}
		})
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
	})

	it.each(['mouse', 'pen', 'touch'] as const)(
		'completes a real %s drag across the bounds and reports ordered events',
		async (mode) => {
			await stageMedia({ motion: false })
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			const grip = requireValue(fixture.grip)
			const order: string[] = []
			const floater = createVeneerFloater(fixture.host, {
				on: {
					start: () => order.push('start'),
					move: () => order.push('move'),
					change: () => order.push('change'),
					end: () => order.push('end'),
				},
			})
			try {
				await dragFloaterPointer(grip, mode, -260, -200)
				expect(floater.place).toBe('top-start')
				expect(floater.captured).toBe(false)
				expect(order).toStrictEqual(['start', 'move', 'change', 'end'])
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		},
	)

	it('measures free room after data-vn-captured ends the glide and reads no layout during pointermove', async () => {
		await stageMedia({ motion: true })
		const fixture = renderFloaterFixture({ place: 'top-start', free: true })
		const grip = requireValue(fixture.grip)
		const floater = createVeneerFloater(fixture.host)
		const reads = createRecorder<readonly [boolean]>()
		const moves = createRecorder<readonly [PointerEvent]>()
		try {
			// Slow the glide so the grip stays under the press point while mid-transition, proving data-vn-captured halts it before measurement.
			fixture.host.style.transitionDuration = '2s'
			floater.move('top-end')
			Object.defineProperty(fixture.host, 'getBoundingClientRect', {
				configurable: true,
				value: () => {
					reads.handler(fixture.host.hasAttribute('data-vn-captured'))
					return HTMLElement.prototype.getBoundingClientRect.call(fixture.host)
				},
			})
			const drag = await dragFloaterPointer(grip, 'mouse', 0, 0, { release: false })
			expect(reads.count).toBe(2)
			expect(reads.calls).toStrictEqual([[true], [true]])
			reads.clear()
			grip.addEventListener('pointermove', moves.handler)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				x: drag.start.x + 20,
				y: drag.start.y + 40,
				button: 'left',
				buttons: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				x: drag.start.x + 40,
				y: drag.start.y + 80,
				button: 'left',
				buttons: 1,
			})
			await waitForCondition('pointermove reached the grip', () => moves.count >= 2)
			expect(reads.count).toBe(0)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				x: drag.start.x + 40,
				y: drag.start.y + 80,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(floater.captured).toBe(false)
			expect(floater.point.block).toBeGreaterThan(0)
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('ends an active gesture when a Bootstrap modal opens mid-drag', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		const grip = requireValue(fixture.grip)
		const modalRoot = render(
			'<div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" class="btn-close" aria-label="Close"></button></div></div></div>',
		)
		const modalElement = requireValue(modalRoot.querySelector<HTMLElement>('.modal'))
		const ends = createRecorder<readonly [VeneerFloaterEventMap['end']]>()
		const floater = createVeneerFloater(fixture.host, { on: { end: ends.handler } })
		const modal = createBootstrapModal(modalElement, { backdrop: false })
		try {
			await dragFloaterPointer(grip, 'mouse', -120, -80, { release: false })
			expect(floater.captured).toBe(true)
			modal.show()
			await waitForCondition('modal aborts floater gesture', () => !floater.captured)
			expect(floater.place).toBe('bottom-end')
			expect(ends.count).toBe(1)
			expect(ends.calls[0]?.[0].detail.aborted).toBe(true)
		} finally {
			modal.dispose()
			modalRoot.remove()
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('moves at most two places on a double click of the grip and focuses no other control', async () => {
		const original = { width: innerWidth, height: innerHeight }
		await page.viewport(800, 600)
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'top-start', places: FOUR_PLACES, width: 600 })
		const grip = requireValue(fixture.grip)
		const other = build('button', { attributes: { type: 'button' }, text: 'Outside' })
		fixture.root.append(other)
		const toolbarButtons = Array.from(requireValue(fixture.toolbar).querySelectorAll('button'))
		const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
		const floater = createVeneerFloater(fixture.host, { on: { change: changes.handler } })
		try {
			await userEvent.dblClick(grip)
			expect(changes.count).toBeGreaterThanOrEqual(1)
			expect(changes.count).toBeLessThanOrEqual(2)
			expect(document.activeElement).not.toBe(other)
			for (const button of toolbarButtons) expect(document.activeElement).not.toBe(button)
			expect(document.activeElement === grip || document.activeElement === document.body).toBe(true)
		} finally {
			floater.destroy()
			fixture.cleanup()
			await page.viewport(original.width, original.height)
		}
	})

	it.each([
		[
			'a picture',
			`<img alt="Scan" class="d-block" width="360" height="320" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='320'%3E%3Crect width='360' height='320'/%3E%3C/svg%3E">`,
		],
		['a draggable item', '<div draggable="true" class="w-100 h-100">Oslo</div>'],
	] as const)(
		'completes a real mouse drag that leaves the grip over %s, starts no native drag, and lets one through at rest',
		async (_subject, markup) => {
			await stageMedia({ motion: false })
			const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
			fixture.box.insertAdjacentHTML('afterbegin', markup)
			const native = createRecorder<readonly [DragEvent]>()
			const ends = createRecorder<readonly [VeneerFloaterEventMap['end']]>()
			fixture.box.addEventListener('dragstart', native.handler)
			const floater = createVeneerFloater(fixture.host, { on: { end: ends.handler } })
			try {
				const { end } = await dragFloaterPointer(requireValue(fixture.grip), 'mouse', -80, -60, {
					release: false,
				})
				const mouse = { button: 'left', clickCount: 1 } as const
				for (const travel of [40, 80, 120]) {
					await waitForFrame()
					await sendProtocol('Input.dispatchMouseEvent', {
						...mouse,
						type: 'mouseMoved',
						x: end.x - travel,
						y: end.y - travel,
						buttons: 1,
					})
				}
				await waitForFrame()
				expect(floater.captured).toBe(true)
				await sendProtocol('Input.dispatchMouseEvent', {
					...mouse,
					type: 'mouseReleased',
					x: end.x - 120,
					y: end.y - 120,
					buttons: 0,
				})
				expect(ends.calls.map(([event]) => event.detail.aborted)).toStrictEqual([false])
				expect(floater.place).toBe('top-start')
				expect(native.count).toBe(0)
				const idle = new DragEvent('dragstart', { bubbles: true, cancelable: true })
				requireValue(fixture.box.firstElementChild).dispatchEvent(idle)
				expect(native.count).toBe(1)
				expect(idle.defaultPrevented).toBe(false)
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		},
	)

	it('distinguishes a trailing native click after a captured drag from a deliberate press on the grip', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		const grip = requireValue(fixture.grip)
		const rawClicks = createRecorder<readonly [MouseEvent]>()
		const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
		grip.addEventListener('click', rawClicks.handler)
		const floater = createVeneerFloater(fixture.host, { on: { change: changes.handler } })
		try {
			// Drag past slop toward top-start; host follows pointer so grip stays under pointer at release.
			await dragFloaterPointer(grip, 'mouse', -260, -200)
			// Chromium delivers a native click on the grip because the grip moved with the pointer.
			expect(rawClicks.count).toBe(1)
			// The engine suppresses that trailing click so only the drag committed.
			expect(changes.count).toBe(1)
			expect(floater.place).toBe('top-start')
			// A deliberate unmoved click now advances to the next listed place.
			await userEvent.click(grip)
			expect(changes.count).toBe(2)
			expect(floater.place).toBe('top-end')
			// Keyboard Space/Enter press on the focused grip also advances.
			grip.focus()
			await userEvent.keyboard('{Enter}')
			expect(changes.count).toBe(3)
			expect(floater.place).toBe('bottom-end')
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})

	it.each(['ltr', 'rtl'] as const)(
		'keeps the host under the pointer through a free drag in %s',
		async (dir) => {
			await stageMedia({ motion: false })
			const fixture = renderFloaterFixture({ inline: 0.5, block: 0.5, free: true, dir })
			const floater = createVeneerFloater(fixture.host)
			try {
				const grip = requireValue(fixture.grip)
				const events = createRecorder<readonly [PointerEvent]>()
				for (const name of ['pointerdown', 'pointerup'] as const)
					grip.addEventListener(name, events.handler)
				const before = fixture.host.getBoundingClientRect()
				await dragFloaterPointer(grip, 'mouse', 20, -60)
				const after = fixture.host.getBoundingClientRect()
				const [[down], [up]] = [requireValue(events.calls[0]), requireValue(events.calls[1])]
				expect(up.clientX - down.clientX).toBeGreaterThan(10)
				expect(after.left - before.left).toBeCloseTo(up.clientX - down.clientX, 0)
				expect(after.top - before.top).toBeCloseTo(up.clientY - down.clientY, 0)
			} finally {
				floater.destroy()
				fixture.cleanup()
			}
		},
	)

	it('gives a turned toolbar its authored groups back as the floater ends', () => {
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: ['bottom-end', 'end'] })
		const floater = createVeneerFloater(fixture.host)
		try {
			const authored = requireValue(fixture.toolbar).outerHTML
			expect(floater.move('end')).toBe(true)
			expect(fixture.toolbar?.outerHTML).not.toBe(authored)
			floater.destroy()
			expect(fixture.toolbar?.outerHTML).toBe(authored)
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('updates VeneerRove arrow axis when the floater writes aria-orientation on a toolbar after boot', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({
			place: 'bottom-end',
			places: ['bottom-end', 'end'],
			rove: true,
		})
		const buttons = Array.from(requireValue(fixture.toolbar).querySelectorAll('button'))
		const first = requireValue(buttons[0])
		const second = requireValue(buttons[1])
		const scope = createVeneer(fixture.box, {
			plugins: [createVeneerRovePlugin(), createVeneerFloaterPlugin()],
		})
		const floater = requireValue(
			new VeneerRegistry(document).component(createVeneerFloaterPlugin(), fixture.host),
		)
		try {
			first.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(document.activeElement).toBe(first)
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(second)
			// Moving to end turns the toolbar vertical after VeneerRove has already booted.
			expect(floater.move('end')).toBe(true)
			expect(fixture.toolbar?.getAttribute('aria-orientation')).toBe('vertical')
			first.focus()
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(first)
			await userEvent.keyboard('{ArrowDown}')
			expect(document.activeElement).toBe(second)
			// Returning to bottom-end restores horizontal roving.
			expect(floater.move('bottom-end')).toBe(true)
			expect(fixture.toolbar?.hasAttribute('aria-orientation')).toBe(false)
			first.focus()
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(second)
		} finally {
			scope.destroy()
			fixture.cleanup()
		}
	})

	it('keeps an open Bootstrap dropdown aligned with its toggle through a keyboard move of the floater', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({
			place: 'bottom-end',
			places: FOUR_PLACES,
			dropdown: true,
			width: 560,
		})
		const toggle = requireValue(fixture.dropdownToggle)
		const menu = requireValue(fixture.dropdownMenu)
		const grip = requireValue(fixture.grip)
		const floater = createVeneerFloater(fixture.host)
		const dropdown = createBootstrapDropdown(toggle)
		try {
			dropdown.show()
			await waitForFrame()
			expect(menu.classList.contains('show')).toBe(true)
			const beforeToggle = toggle.getBoundingClientRect()
			const beforeMenu = menu.getBoundingClientRect()
			expect(beforeMenu.left).toBeLessThan(beforeToggle.right)
			expect(beforeMenu.right).toBeGreaterThan(beforeToggle.left)
			grip.focus()
			await userEvent.keyboard('{ArrowLeft}')
			expect(floater.place).toBe('bottom-start')
			await waitForFrame()
			await waitForFrame()
			const afterToggle = toggle.getBoundingClientRect()
			const afterMenu = menu.getBoundingClientRect()
			expect(Math.abs(afterToggle.left - beforeToggle.left)).toBeGreaterThan(80)
			expect(afterMenu.left).toBeCloseTo(afterToggle.left, 0)
			expect(Math.abs(afterMenu.top - afterToggle.bottom)).toBeLessThan(200)
		} finally {
			dropdown.dispose()
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('boots via plugin with markup over plugin precedence and restores owned projections on destroy', () => {
		const valid = renderFloaterFixture({ place: 'top-end', places: FOUR_PLACES })
		const refused = renderFloaterFixture({ static: true, sheet: false })
		const root = build('section')
		root.append(refused.root, valid.root)
		document.body.append(root)
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('FLOATER_ANATOMY', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const scope = createVeneer(root, {
			plugins: [createVeneerFloaterPlugin({ place: 'top-start', places: FOUR_PLACES })],
		})
		try {
			expect(errors.count).toBe(1)
			const registry = new VeneerRegistry(document)
			const floater = requireValue(registry.component(createVeneerFloaterPlugin(), valid.host))
			// Markup data-vn-place="top-end" overrides plugin option place="top-start".
			expect(floater.place).toBe('top-end')
			expect(registry.component(createVeneerFloaterPlugin(), refused.host)).toBeUndefined()
			floater.move('top-start')
			expect(valid.host.getAttribute('data-vn-place')).toBe('top-start')
			scope.destroy()
			expect(floater.destroyed).toBe(true)
			expect(valid.host.getAttribute('data-vn-place')).toBe('top-end')
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			valid.cleanup()
			refused.cleanup()
			root.remove()
		}
	})

	it.each(CONSTRUCTION_CLEANUP_CASES)(
		'rolls back floater hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = renderFloaterFixture({ place: 'bottom-end', sheet: false })
			try {
				const result = exerciseConstructionRollback(
					fixture.host,
					engines.createVeneerFloaterPlugin(),
					(context, failure) =>
						new VeneerFloater(fixture.host, context, {
							on: {
								get start() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				)
				expect(result).toEqual({
					original: true,
					destroyed: [true],
					released: [[true]],
					retained: undefined,
					restored: true,
					recovered: true,
				})
			} finally {
				fixture.cleanup()
			}
		},
	)

	it('aborts an active drag when focus moves outside the host with no modal or window blur', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		const outside = document.createElement('button')
		outside.type = 'button'
		outside.textContent = 'Outside target'
		document.body.append(outside)
		const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
		const ends = createRecorder<readonly [VeneerFloaterEventMap['end']]>()
		const floater = createVeneerFloater(fixture.host, {
			on: { change: changes.handler, end: ends.handler },
		})
		try {
			const grip = requireValue(fixture.grip)
			await dragFloaterPointer(grip, 'mouse', -160, -120, { release: false })
			expect(floater.captured).toBe(true)
			outside.focus()
			expect(floater.captured).toBe(false)
			expect(floater.place).toBe('bottom-end')
			expect(fixture.host.hasAttribute('data-vn-captured')).toBe(false)
			expect(changes.count).toBe(0)
			expect(ends.calls.map(([event]) => event.detail)).toEqual([
				{ from: 'bottom-end', to: 'bottom-end', aborted: true },
			])
		} finally {
			floater.destroy()
			outside.remove()
			fixture.cleanup()
		}
	})

	it('refuses grip press, arrow keys, Home, and pointer drag when the host carries aria-disabled="true", while move still commits', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		const grip = requireValue(fixture.grip)
		const starts = createRecorder<readonly [VeneerFloaterEventMap['start']]>()
		const changes = createRecorder<readonly [VeneerFloaterEventMap['change']]>()
		const floater = createVeneerFloater(fixture.host, {
			on: { start: starts.handler, change: changes.handler },
		})
		try {
			floater.move('top-end')
			changes.clear()
			fixture.host.setAttribute('aria-disabled', 'true')
			grip.click()
			const arrow = createKeyboardEvent('keydown', { key: 'ArrowLeft' })
			const home = createKeyboardEvent('keydown', { key: 'Home' })
			grip.dispatchEvent(arrow)
			grip.dispatchEvent(home)
			await dragFloaterPointer(grip, 'mouse', -120, 120)
			expect(floater.place).toBe('top-end')
			expect(floater.captured).toBe(false)
			expect(starts.count).toBe(0)
			expect(changes.count).toBe(0)
			expect([arrow.defaultPrevented, home.defaultPrevented]).toEqual([false, false])
			// Public move writes attributes alone and commits on an aria-disabled host.
			expect(floater.move('bottom-start')).toBe(true)
			expect(floater.place).toBe('bottom-start')
			expect(changes.count).toBe(1)
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})

	it('constructs on a hidden host, reads authored rest, accepts move, refuses grip input, and operates after reveal', async () => {
		await stageMedia({ motion: false })
		const fixture = renderFloaterFixture({ place: 'bottom-end', places: FOUR_PLACES })
		fixture.host.hidden = true
		const grip = requireValue(fixture.grip)
		const floater = createVeneerFloater(fixture.host)
		try {
			expect(floater.place).toBe('bottom-end')
			expect(floater.point).toEqual({ inline: 1, block: 1 })
			// Grip input is refused while hidden.
			grip.click()
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowUp' }))
			expect(floater.place).toBe('bottom-end')
			// Public move commits while hidden.
			expect(floater.move('top-start')).toBe(true)
			expect(floater.place).toBe('top-start')
			// Once revealed, grip press and drag operate normally.
			fixture.host.hidden = false
			grip.click()
			expect(floater.place).toBe('top-end')
			await dragFloaterPointer(grip, 'mouse', 0, 220)
			expect(floater.place).toBe('bottom-end')
		} finally {
			floater.destroy()
			fixture.cleanup()
		}
	})
})
