import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import { attempt } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	adoptSheet,
	readProtocolPoint,
	readStyle,
	readToken,
	releasePointer,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
import {
	VeneerInterval,
	createVeneer,
	createVeneerForm,
	createVeneerInterval,
	createVeneerIntervalPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, isVeneerError } from '@src/core'
import { userEvent } from 'vitest/browser'
import { afterEach, describe, expect, it } from 'vitest'
import {
	CONSTRUCTION_CLEANUP_CASES,
	computeIntervalX,
	dragIntervalMouse,
	dragMouse,
	exerciseConstructionRollback,
	pressMouse,
	probeIntervalReload,
	releaseMouse,
	renderIntervalFixture,
} from '../../setupBrowser.js'

const teardown = createTeardown()

describe('VeneerInterval', () => {
	afterEach(async () => {
		await teardown.destroy()
		await releasePointer()
	})

	// Proves interval-1.
	it('lets a low value at most high minus gap stand and passes input and change', () => {
		const { root, form, host, low } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 50,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const seenInput = createRecorder<readonly [string]>()
		const seenForm = createRecorder<readonly [string]>()
		low.addEventListener('input', () => seenInput.handler(`input:${low.value}`))
		low.addEventListener('change', () => seenInput.handler(`change:${low.value}`))
		requireValue(form).addEventListener('input', () => seenForm.handler(`input:${low.value}`))
		requireValue(form).addEventListener('change', () => seenForm.handler(`change:${low.value}`))
		low.value = '65'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect([interval.low, interval.high]).toStrictEqual([65, 80])
		expect(low.value).toBe('65')
		expect(seenInput.calls).toStrictEqual([['input:65'], ['change:65']])
		expect(seenForm.calls).toStrictEqual([['input:65'], ['change:65']])
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('41.666667')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('66.666667')
	})

	// Proves interval-2.
	it('holds a low value over high minus gap at the limit and passes input and change when the held value moved', () => {
		const { root, form, host, low } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 50,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const seenInput = createRecorder<readonly [string]>()
		const seenForm = createRecorder<readonly [string]>()
		low.addEventListener('input', () => seenInput.handler(`input:${low.value}`))
		low.addEventListener('change', () => seenInput.handler(`change:${low.value}`))
		requireValue(form).addEventListener('input', () => seenForm.handler(`input:${low.value}`))
		requireValue(form).addEventListener('change', () => seenForm.handler(`change:${low.value}`))
		low.value = '90'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect([interval.low, interval.high]).toStrictEqual([70, 80])
		expect(low.value).toBe('70')
		expect(seenInput.calls).toStrictEqual([['input:70'], ['change:70']])
		expect(seenForm.calls).toStrictEqual([['input:70'], ['change:70']])
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('50')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('66.666667')
	})

	// Proves interval-3.
	it('lets a high value at least low plus gap stand and passes input and change', () => {
		const { root, form, host, high } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 50,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const seenInput = createRecorder<readonly [string]>()
		const seenForm = createRecorder<readonly [string]>()
		high.addEventListener('input', () => seenInput.handler(`input:${high.value}`))
		high.addEventListener('change', () => seenInput.handler(`change:${high.value}`))
		requireValue(form).addEventListener('input', () => seenForm.handler(`input:${high.value}`))
		requireValue(form).addEventListener('change', () => seenForm.handler(`change:${high.value}`))
		high.value = '70'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect([interval.low, interval.high]).toStrictEqual([50, 70])
		expect(high.value).toBe('70')
		expect(seenInput.calls).toStrictEqual([['input:70'], ['change:70']])
		expect(seenForm.calls).toStrictEqual([['input:70'], ['change:70']])
	})

	// Proves interval-4.
	it('holds a high value under low plus gap at the limit and passes input and change when the held value moved', () => {
		const { root, form, host, high } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 50,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const seenInput = createRecorder<readonly [string]>()
		const seenForm = createRecorder<readonly [string]>()
		high.addEventListener('input', () => seenInput.handler(`input:${high.value}`))
		high.addEventListener('change', () => seenInput.handler(`change:${high.value}`))
		requireValue(form).addEventListener('input', () => seenForm.handler(`input:${high.value}`))
		requireValue(form).addEventListener('change', () => seenForm.handler(`change:${high.value}`))
		high.value = '45'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect([interval.low, interval.high]).toStrictEqual([50, 60])
		expect(high.value).toBe('60')
		expect(seenInput.calls).toStrictEqual([['input:60'], ['change:60']])
		expect(seenForm.calls).toStrictEqual([['input:60'], ['change:60']])
	})

	// Proves interval-5.
	it('stops input and change when the held value equals the value before the event', () => {
		const { root, form, host, low, high } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 70,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const seen = createRecorder<readonly [string]>()
		for (const target of [low, high, requireValue(form)]) {
			target.addEventListener('input', (event) =>
				seen.handler(`input:${String(event.currentTarget === form)}`),
			)
			target.addEventListener('change', (event) =>
				seen.handler(`change:${String(event.currentTarget === form)}`),
			)
		}
		// Low is already at its 70 limit; asking 90 clamps back to 70 and stops both events.
		low.value = '90'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		// High is already at its 80 limit; asking 50 clamps back to 80 and stops both events.
		high.value = '50'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect([interval.low, interval.high]).toStrictEqual([70, 80])
		expect([low.value, high.value]).toStrictEqual(['70', '80'])
		expect(seen.count).toBe(0)
	})

	// Proves interval-6.
	it('follows form reset without sending events for native, bound, and prevented resets', async () => {
		const { root, form, host, low, high } = renderIntervalFixture({
			min: 0,
			max: 100,
			step: '5',
			low: 20,
			high: 80,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const nativeForm = requireValue(form)
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const events = createRecorder<readonly [string]>()
		nativeForm.addEventListener('input', () => events.handler('input'))
		nativeForm.addEventListener('change', () => events.handler('change'))
		low.value = '40'
		high.value = '60'
		interval.refresh()
		expect([interval.low, interval.high]).toStrictEqual([40, 60])
		// Prevented reset alone keeps the current values.
		const canceler = new AbortController()
		nativeForm.addEventListener('reset', (event) => event.preventDefault(), {
			signal: canceler.signal,
		})
		nativeForm.reset()
		await waitForDelay(20)
		canceler.abort()
		expect([interval.low, interval.high]).toStrictEqual([40, 60])
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('40')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('60')
		// Native allowed reset restores the authored default values (20 and 80) and updates the fill.
		nativeForm.reset()
		await waitForCondition(
			'native reset reread settles',
			() => interval.low === 20 && interval.high === 80,
		)
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('20')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('80')
		expect(events.count).toBe(0)
		// Bound reset through VeneerForm prevents native reset and writes the document defaults synchronously.
		const document = createForm({
			fields: [
				{ control: 'number', name: 'low', label: 'Lowest', default: 30 },
				{ control: 'number', name: 'high', label: 'Highest', default: 70 },
			],
		})
		const adapter = createVeneerForm(nativeForm, { document })
		teardown.add(() => adapter.destroy())
		interval.refresh()
		expect([interval.low, interval.high]).toStrictEqual([30, 70])
		low.value = '45'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(interval.low).toBe(45)
		const before = events.count
		nativeForm.reset()
		await waitForCondition(
			'bound reset reread settles',
			() => interval.low === 30 && interval.high === 70,
		)
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('30')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('70')
		expect(events.count).toBe(before)
	})

	// Proves interval-7.
	it('settles crossed initial and refreshed values so high holds and at min low takes min without sending events', () => {
		const { root, host, low, high } = renderIntervalFixture({
			min: 40,
			max: 100,
			step: '5',
			low: 80,
			high: 60,
			gap: 10,
		})
		teardown.add(() => root.remove())
		const events = createRecorder<readonly [string]>()
		host.addEventListener('input', () => events.handler('input'))
		host.addEventListener('change', () => events.handler('change'))
		// Boot: high (60) holds, low yields to 60 - 10 = 50.
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		expect([interval.low, interval.high]).toStrictEqual([50, 60])
		expect([low.value, high.value]).toStrictEqual(['50', '60'])
		expect(events.count).toBe(0)
		// Refresh with high below min + gap: low takes min (40) and high rises to min + gap (50).
		low.value = '45'
		high.value = '45'
		interval.refresh()
		expect([interval.low, interval.high]).toStrictEqual([40, 50])
		expect([low.value, high.value]).toStrictEqual(['40', '50'])
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('0')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('16.666667')
		expect(events.count).toBe(0)
	})

	it('writes nothing for a form reset that is still waiting when the engine is destroyed', async () => {
		const { root, form, host } = renderIntervalFixture({ low: 20, high: 80, form: true })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		requireValue(form).reset()
		interval.destroy()
		await waitForDelay(20)
		expect(host.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe(false)
		expect(host.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe(false)
	})

	// Proves interval-8.
	it('restores authored attributes and lets values pass without holding after destroy', () => {
		const { root, host, low } = renderIntervalFixture({
			min: 0,
			max: 100,
			low: 20,
			high: 60,
			gap: 10,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('20')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('60')
		interval.destroy()
		expect(interval.destroyed).toBe(true)
		expect(host.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe(false)
		expect(host.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe(false)
		const seen = createRecorder<readonly [string]>()
		low.addEventListener('input', () => seen.handler(low.value))
		low.value = '90'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(low.value).toBe('90')
		expect(seen.calls).toStrictEqual([['90']])
		// Calling refresh after destroy does nothing and writes no attributes.
		interval.refresh()
		expect(host.hasAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe(false)
	})

	it('leaves no engine property on the host before boot or after destroy, and paints the fill from the two values while live', () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const { root, host } = renderIntervalFixture({
			min: 0,
			max: 100,
			low: 20,
			high: 80,
			width: 400,
		})
		teardown.add(() => root.remove())
		const names = ATTRIBUTE_NAMES.veneer.interval
		const width = host.getBoundingClientRect().width
		const restLeft = readStyle(host, 'left', '::after')
		const restRight = readStyle(host, 'right', '::after')
		expect([
			host.hasAttribute(names.start),
			host.hasAttribute(names.end),
			host.style.getPropertyValue('--vn-interval-start'),
			host.style.getPropertyValue('--vn-interval-end'),
		]).toStrictEqual([false, false, '', ''])
		expect([
			readToken(host, '--vn-interval-start'),
			readToken(host, '--vn-interval-end'),
		]).toStrictEqual(['0', '100'])
		expect([restLeft, restRight]).toStrictEqual(['8px', '8px'])

		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const liveLeft = Number.parseFloat(readStyle(host, 'left', '::after'))
		const liveRight = Number.parseFloat(readStyle(host, 'right', '::after'))
		expect([host.getAttribute(names.start), host.getAttribute(names.end)]).toStrictEqual([
			'20',
			'80',
		])
		expect([
			readToken(host, '--vn-interval-start'),
			readToken(host, '--vn-interval-end'),
		]).toStrictEqual(['20', '80'])
		expect(liveLeft).toBeCloseTo(8 + ((width - 16) * 20) / 100, 1)
		expect(liveRight).toBeCloseTo(8 + ((width - 16) * 20) / 100, 1)
		expect(liveLeft).toBeGreaterThan(Number.parseFloat(restLeft))
		expect(liveRight).toBeGreaterThan(Number.parseFloat(restRight))

		interval.destroy()
		expect([
			host.hasAttribute(names.start),
			host.hasAttribute(names.end),
			host.style.getPropertyValue('--vn-interval-start'),
			host.style.getPropertyValue('--vn-interval-end'),
		]).toStrictEqual([false, false, '', ''])
		expect([
			readToken(host, '--vn-interval-start'),
			readToken(host, '--vn-interval-end'),
		]).toStrictEqual(['0', '100'])
		expect([readStyle(host, 'left', '::after'), readStyle(host, 'right', '::after')]).toStrictEqual(
			[restLeft, restRight],
		)
	})

	// Proves interval-9.
	it('throws INTERVAL_ANATOMY for invalid markup and INTERVAL_OPTIONS for invalid gap', () => {
		const badAnatomy = [
			'<div><input type="range" /><input type="range" /></div>',
			'<div data-vn-interval><input type="range" /></div>',
			'<div data-vn-interval><input type="range" /><input type="number" /></div>',
			'<div data-vn-interval><input type="range" /><input type="range" /><span>Extra</span></div>',
			'<div data-vn-interval class="range-vertical"><input type="range" /><input type="range" /></div>',
			'<div data-vn-interval><input type="range" class="range-vertical" /><input type="range" /></div>',
			'<div data-vn-interval><input type="range" min="0" max="100" /><input type="range" min="10" max="100" /></div>',
			'<div data-vn-interval><input type="range" min="0" max="100" /><input type="range" min="0" max="80" /></div>',
			'<div data-vn-interval><input type="range" min="0" max="100" step="1" /><input type="range" min="0" max="100" step="5" /></div>',
			'<div data-vn-interval><input type="range" min="50" max="50" /><input type="range" min="50" max="50" /></div>',
			'<div data-vn-interval><input type="range" step="10" value="25" /><input type="range" step="10" value="75" /></div>',
			'<div data-vn-interval><input type="range" step="10" value="20" /><input type="range" step="10" value="75" /></div>',
			'<div data-vn-interval><input type="range" value="20.5" /><input type="range" value="80" /></div>',
			'<div data-vn-interval><input type="range" max="1700000000001" step="0.1" value="1700000000000.35" /><input type="range" max="1700000000001" step="0.1" value="1700000000000.9" /></div>',
		]
		for (const markup of badAnatomy) {
			const root = render(markup)
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector<HTMLElement>(':scope > *'))
			const result = attempt(() => createVeneerInterval(host))
			expect(result.success).toBe(false)
			expect(!result.success && isVeneerError(result.error) ? result.error.code : undefined).toBe(
				'INTERVAL_ANATOMY',
			)
		}
		const badOptions = [{ gap: -5 }, { gap: 70 }, { gap: 3 }, { gap: Number.NaN }]
		for (const options of badOptions) {
			const { root, host } = renderIntervalFixture({ min: 40, max: 100, step: '5' })
			teardown.add(() => root.remove())
			const result = attempt(() => createVeneerInterval(host, options))
			expect(result.success).toBe(false)
			expect(!result.success && isVeneerError(result.error) ? result.error.code : undefined).toBe(
				'INTERVAL_OPTIONS',
			)
		}
		const badMarkupGap = renderIntervalFixture({ min: 40, max: 100, step: '5' })
		teardown.add(() => badMarkupGap.root.remove())
		badMarkupGap.host.setAttribute(ATTRIBUTE_NAMES.veneer.interval.gap, 'three')
		const markupResult = attempt(() => createVeneerInterval(badMarkupGap.host))
		expect(markupResult.success).toBe(false)
		expect(
			!markupResult.success && isVeneerError(markupResult.error)
				? markupResult.error.code
				: undefined,
		).toBe('INTERVAL_OPTIONS')
	})

	// Proves Unknown 2: a real pointer drag past high holds the thumb in the capture listener so target, form, and VeneerForm listeners all read the held value.
	it('holds the thumb during a real pointer drag so both the input and form listeners and VeneerForm read the held value', async () => {
		for (const text of [bootstrap, styles]) teardown.add(adoptSheet(text).release)
		const { root, form, host, low } = renderIntervalFixture({
			min: 0,
			max: 100,
			step: '1',
			low: 20,
			high: 60,
			gap: 10,
			form: true,
		})
		teardown.add(() => root.remove())
		const nativeForm = requireValue(form)
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const document = createForm({
			fields: [
				{ control: 'number', name: 'low', label: 'Lowest', default: 20 },
				{ control: 'number', name: 'high', label: 'Highest', default: 60 },
			],
		})
		const adapter = createVeneerForm(nativeForm, { document })
		teardown.add(() => adapter.destroy())
		const inputReads = createRecorder<readonly [string, number]>()
		const formReads = createRecorder<readonly [string, number]>()
		low.addEventListener('input', () => inputReads.handler('input', Number(low.value)))
		low.addEventListener('change', () => inputReads.handler('change', Number(low.value)))
		nativeForm.addEventListener('input', () => formReads.handler('input', Number(low.value)))
		nativeForm.addEventListener('change', () => formReads.handler('change', Number(low.value)))
		const box = host.getBoundingClientRect()
		const y = box.height / 2
		// Drag low from 20% all the way to 85% (past high at 60%, limit is 50).
		await dragIntervalMouse(
			host,
			{ x: computeIntervalX(box.width, 20, 'ltr'), y },
			{ x: computeIntervalX(box.width, 85, 'ltr'), y },
			8,
		)
		expect(interval.low).toBe(50)
		expect(low.value).toBe('50')
		expect(document.values.low).toBe(50)
		expect(inputReads.count).toBeGreaterThan(0)
		expect(inputReads.calls).toStrictEqual(formReads.calls)
		expect(inputReads.calls.every(([, value]) => value <= 50)).toBe(true)
		expect(inputReads.calls.filter(([type]) => type === 'change')).toStrictEqual([['change', 50]])
		// Dragging again from the held limit of 50 further right emits nothing on input or form.
		const countAfterFirst = inputReads.count
		await dragIntervalMouse(
			host,
			{ x: computeIntervalX(box.width, 50, 'ltr') - 4, y },
			{ x: computeIntervalX(box.width, 90, 'ltr'), y },
			6,
		)
		expect(interval.low).toBe(50)
		expect(low.value).toBe('50')
		expect(inputReads.count).toBe(countAfterFirst)
		expect(formReads.count).toBe(countAfterFirst)
	})

	// Proves Unknown 3: pageshow re-reads restored values without polling, and a return to a real iframe page probes which events the platform fires on form restoration.
	it('re-reads restored values on pageshow and observes that a return to the page restores the values with no input or change event', async () => {
		const { root, host, low, high } = renderIntervalFixture({
			min: 0,
			max: 100,
			low: 20,
			high: 80,
			gap: 10,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		// Simulate values restored in the DOM before pageshow fires.
		low.value = '45'
		high.value = '75'
		window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
		expect([interval.low, interval.high]).toStrictEqual([45, 75])
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.start)).toBe('45')
		expect(host.getAttribute(ATTRIBUTE_NAMES.veneer.interval.end)).toBe('75')
		// Return to a real iframe page to record which events Chromium fires on form restoration.
		const probe = await probeIntervalReload()
		expect(probe).toStrictEqual({ events: ['pageshow'], value: '42' })
	})

	it('boots marked hosts through createVeneerIntervalPlugin with default, plugin, markup, and factory precedence', () => {
		const first = renderIntervalFixture({ min: 0, max: 100, step: '5', low: 50, high: 60 })
		const second = renderIntervalFixture({
			min: 0,
			max: 100,
			step: '5',
			low: 50,
			high: 60,
			gap: 20,
		})
		teardown.add(() => first.root.remove())
		teardown.add(() => second.root.remove())
		const container = render('')
		teardown.add(() => container.remove())
		container.append(first.host, second.host)
		const scope = createVeneer(container, {
			plugins: [createVeneerIntervalPlugin({ gap: 15 })],
		})
		teardown.add(() => scope.destroy())
		// First host takes plugin option gap=15 -> high 60 holds, low yields to 45.
		expect([first.low.value, first.high.value]).toStrictEqual(['45', '60'])
		// Second host overrides plugin gap=15 with markup data-vn-gap=20 -> low yields to 40.
		expect([second.low.value, second.high.value]).toStrictEqual(['40', '60'])
		// Factory call with explicit options rebuilds from default + markup + factory option (ignoring plugin option).
		const rebuilt = createVeneerInterval(first.host, { gap: 5 })
		first.low.value = '55'
		first.low.dispatchEvent(new Event('input', { bubbles: true }))
		expect([rebuilt.low, rebuilt.high]).toStrictEqual([55, 60])
	})

	it('clamps decimal steps and step any without floating-point drift', () => {
		const decimal = renderIntervalFixture({
			min: 0,
			max: 1,
			step: '0.1',
			low: 0.2,
			high: 0.7,
			gap: 0.2,
		})
		const continuous = renderIntervalFixture({
			min: 0,
			max: 10,
			step: 'any',
			low: 2.5,
			high: 7.5,
			gap: 1.25,
		})
		teardown.add(() => decimal.root.remove())
		teardown.add(() => continuous.root.remove())
		const first = createVeneerInterval(decimal.host)
		const second = createVeneerInterval(continuous.host)
		teardown.add(() => first.destroy())
		teardown.add(() => second.destroy())
		decimal.low.value = '0.6'
		decimal.low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(first.low).toBe(0.5)
		expect(decimal.low.value).toBe('0.5')
		continuous.low.value = '8'
		continuous.low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(second.low).toBe(6.25)
	})

	// Proves interval-14 and interval-15.
	it('preserves the prior committed value across refresh inside an input listener so change passes only when the snapped value differs', () => {
		const { root, host, low, high } = renderIntervalFixture({
			min: 0,
			max: 100,
			step: '1',
			low: 50,
			high: 90,
			gap: 0,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const lowChanges = createRecorder<readonly [string]>()
		const highChanges = createRecorder<readonly [string]>()
		const hostChanges = createRecorder<readonly [string]>()
		low.addEventListener('input', () => {
			low.value = String(Math.round(Number(low.value) / 10) * 10)
			interval.refresh()
		})
		high.addEventListener('input', () => {
			high.value = String(Math.round(Number(high.value) / 10) * 10)
			interval.refresh()
		})
		low.addEventListener('change', () => lowChanges.handler(low.value))
		high.addEventListener('change', () => highChanges.handler(high.value))
		host.addEventListener('change', () => hostChanges.handler(`${low.value}:${high.value}`))
		// Snapped low moves from 50 to 60: the closing change passes.
		low.value = '64'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(interval.low).toBe(60)
		expect(lowChanges.calls).toStrictEqual([['60']])
		expect(hostChanges.calls).toStrictEqual([['60:90']])
		// Snapped low returns to committed 60: the closing change stays stopped.
		low.value = '63'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(lowChanges.calls).toStrictEqual([['60']])
		expect(hostChanges.calls).toStrictEqual([['60:90']])
		// Snapped high moves from 90 to 80: the closing change passes.
		high.value = '84'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect(interval.high).toBe(80)
		expect(highChanges.calls).toStrictEqual([['80']])
		expect(hostChanges.calls).toStrictEqual([['60:90'], ['60:80']])
	})

	// Proves interval-16 and interval-17.
	it('keeps thirteen-digit epoch values and zero-crossing decimal steps on the step grid', () => {
		const epoch = renderIntervalFixture({
			min: 1735689612345,
			max: 1735689622345,
			step: '1000',
			low: 1735689612345,
			high: 1735689622345,
		})
		const crossZero = renderIntervalFixture({
			min: -100,
			max: 100,
			step: '0.1',
			low: -10,
			high: 10,
		})
		teardown.add(() => epoch.root.remove())
		teardown.add(() => crossZero.root.remove())
		const first = createVeneerInterval(epoch.host)
		const second = createVeneerInterval(crossZero.host)
		teardown.add(() => first.destroy())
		teardown.add(() => second.destroy())
		expect([first.low, first.high]).toStrictEqual([1735689612345, 1735689622345])
		expect([epoch.low.value, epoch.high.value]).toStrictEqual(['1735689612345', '1735689622345'])
		epoch.low.value = '1735689613345'
		epoch.low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(first.low).toBe(1735689613345)
		expect(epoch.low.value).toBe('1735689613345')
		crossZero.low.value = '0.1'
		crossZero.low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(second.low).toBe(0.1)
		expect(crossZero.low.value).toBe('0.1')
	})

	// Proves interval-18. Chromium reports a range value in 15 significant digits, so a native value of
	// thirteen integer digits can stand off a grid of three decimals that the engine holds.
	it.each([
		{
			min: 0,
			max: 2000000000000,
			step: '0.125',
			low: 0.125,
			high: 0.375,
			native: [0.125, 0.375],
			asked: 0.2,
			held: 0.25,
		},
		{
			min: 1000000000000,
			max: 1000000000010,
			step: '0.125',
			low: 1000000000000.125,
			high: 1000000000000.375,
			native: [1000000000000.13, 1000000000000.38],
			asked: 1000000000000.2,
			held: 1000000000000.25,
		},
		{
			min: 1000000000000,
			max: 1000000000010,
			step: '0.1',
			low: 1000000000000.3,
			high: 1000000000000.7,
			native: [1000000000000.3, 1000000000000.7],
			asked: 1000000000000.52,
			held: 1000000000000.5,
		},
	])(
		'holds values on the step grid beside its native range inputs from $min to $max by $step',
		({ min, max, step, low, high, native, asked, held }) => {
			const fixture = renderIntervalFixture({ min, max, step, low, high })
			teardown.add(() => fixture.root.remove())
			expect([fixture.low.valueAsNumber, fixture.high.valueAsNumber]).toStrictEqual(native)
			const interval = createVeneerInterval(fixture.host)
			teardown.add(() => interval.destroy())
			expect([interval.low, interval.high]).toStrictEqual([low, high])
			expect([fixture.low.valueAsNumber, fixture.high.valueAsNumber]).toStrictEqual(native)
			fixture.low.value = String(asked)
			expect(fixture.low.valueAsNumber).toBe(held)
			fixture.low.dispatchEvent(new Event('input', { bubbles: true }))
			expect([interval.low, interval.high]).toStrictEqual([held, high])
			expect(fixture.low.valueAsNumber).toBe(held)
		},
	)

	// Proves interval-21.
	it('passes the closing change of a gesture that returned to its first value before a refresh inside the input listener moved it', () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 50, high: 90 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('input', () => {
			low.value = '60'
			interval.refresh()
		})
		low.addEventListener('change', () => changes.handler(low.value))
		low.value = '60'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.value = '50'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		expect(interval.low).toBe(60)
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['60']])
	})

	// Proves interval-22.
	it('keeps the first value of an open gesture across a refresh in a later task', async () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 50, high: 90 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
		for (const value of ['60', '50']) {
			low.value = value
			low.dispatchEvent(new Event('input', { bubbles: true }))
		}
		await waitForDelay(0)
		low.value = '60'
		interval.refresh()
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['60']])
	})

	// Proves interval-23.
	it.each([
		{ name: 'a press on the low input', thumb: 'low', event: new PointerEvent('pointerdown') },
		{ name: 'a press on the high input', thumb: 'high', event: new PointerEvent('pointerdown') },
		{ name: 'a key on the low input', thumb: 'low', event: new KeyboardEvent('keydown') },
		{ name: 'a key on the high input', thumb: 'high', event: new KeyboardEvent('keydown') },
	])(
		'measures the next change from the values that stand at $name after a gesture that never closed',
		({ thumb, event }) => {
			const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(low.value))
			low.value = '30'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			low.value = '40'
			interval.refresh()
			requireValue(host.querySelector(`[name="${thumb}"]`)).dispatchEvent(event)
			low.value = '20'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			low.dispatchEvent(new Event('change', { bubbles: true }))
			expect(changes.calls).toStrictEqual([['20']])
		},
	)

	// Proves interval-24.
	it('passes the closing change of a gesture whose key repeats after the value moved', () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		low.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
		low.value = '30'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, repeat: true }),
		)
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['30']])
	})

	// Proves interval-25.
	it('ends an open gesture at a form reset so a later refresh commits the values it settles', async () => {
		const { root, form, host, low } = renderIntervalFixture({
			step: '1',
			low: 20,
			high: 80,
			form: true,
		})
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		low.value = '30'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		requireValue(form).reset()
		await waitForCondition('the reset settles', () => interval.low === 20)
		low.value = '40'
		interval.refresh()
		low.value = '20'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['20']])
	})

	// Proves interval-26 and interval-27.
	it.each([
		{ name: 'a key on the same input', thumb: 'low', event: new KeyboardEvent('keydown') },
		{ name: 'a key on the other input', thumb: 'high', event: new KeyboardEvent('keydown') },
		{
			name: 'a second pointer on the same input',
			thumb: 'low',
			event: new PointerEvent('pointerdown', { pointerId: 2 }),
		},
		{
			name: 'a second pointer on the other input',
			thumb: 'high',
			event: new PointerEvent('pointerdown', { pointerId: 2 }),
		},
	])(
		'passes the closing change of a drag that $name interrupts after the value moved',
		({ thumb, event }) => {
			const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(low.value))
			low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
			low.value = '30'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			requireValue(host.querySelector(`[name="${thumb}"]`)).dispatchEvent(event)
			window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
			low.dispatchEvent(new Event('change', { bubbles: true }))
			expect(changes.calls).toStrictEqual([['30']])
		},
	)

	// Proves interval-26.
	it('passes the closing change of a real mouse drag with a key pressed while the button is down', async () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		const keys = createRecorder<readonly [string]>()
		low.addEventListener('keydown', (event) => keys.handler(event.key))
		low.addEventListener('change', () => changes.handler(low.value))
		const { width, height } = low.getBoundingClientRect()
		const end = readProtocolPoint(low, { x: width / 2, y: height / 2 })
		await pressMouse(readProtocolPoint(low, { x: width / 5, y: height / 2 }))
		await dragMouse(end)
		await waitForCondition('the drag moves the low value', () => interval.low > 40)
		await userEvent.keyboard('{Shift}')
		await releaseMouse(end)
		await waitForCondition('the drag closes', () => changes.count > 0).catch(() => undefined)
		expect(keys.calls).toStrictEqual([['Shift']])
		expect(changes.calls).toStrictEqual([[String(interval.low)]])
	})

	// Proves interval-31.
	it.each([
		{ name: 'low', closes: ['low', 'high'], told: ['low:30', 'high:70'] },
		{ name: 'high', closes: ['high', 'low'], told: ['high:70', 'low:30'] },
	])(
		'passes the closing change of each thumb where two pointers hold both and $name closes first',
		({ closes, told }) => {
			const { root, host, low, high } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(`low:${low.value}`))
			high.addEventListener('change', () => changes.handler(`high:${high.value}`))
			low.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }))
			high.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2 }))
			low.value = '30'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			high.value = '70'
			high.dispatchEvent(new Event('input', { bubbles: true }))
			for (const thumb of closes) {
				requireValue(host.querySelector(`[name="${thumb}"]`)).dispatchEvent(
					new Event('change', { bubbles: true }),
				)
				interval.refresh()
			}
			expect(changes.calls).toStrictEqual(told.map((change) => [change]))
		},
	)

	// Proves interval-31.
	it('passes the closing change of each thumb of a real two-finger drag', async () => {
		const { root, host, low, high } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(`low:${low.value}`))
		high.addEventListener('change', () => changes.handler(`high:${high.value}`))
		const { width, height } = low.getBoundingClientRect()
		const first = { ...readProtocolPoint(low, { x: width / 5, y: height / 2 }), id: 1 }
		const second = { ...readProtocolPoint(high, { x: (width * 4) / 5, y: height / 2 }), id: 2 }
		const ends = [
			{ ...first, x: first.x + width / 5 },
			{ ...second, x: second.x - width / 5 },
		]
		try {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
			await sendProtocol('Input.dispatchTouchEvent', {
				type: 'touchStart',
				touchPoints: [first, second],
			})
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: ends })
			await waitForCondition(
				'both fingers move their thumbs',
				() => interval.low > 30 && interval.high < 70,
			)
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
			await waitForCondition('both fingers close their gestures', () => changes.count > 1).catch(
				() => undefined,
			)
			expect(changes.calls).toStrictEqual([
				[`low:${String(interval.low)}`],
				[`high:${String(interval.high)}`],
			])
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})

	// Proves interval-32.
	it('commits a value that a refresh settles on one thumb while the gesture of the other is open', () => {
		const { root, host, low, high } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		high.addEventListener('change', () => changes.handler(high.value))
		low.value = '30'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		high.value = '70'
		interval.refresh()
		high.value = '80'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['80']])
	})

	// Proves interval-33.
	it.each([
		{ name: 'whole steps', step: '10', max: '100', low: '20', high: '80', moved: '30' },
		{ name: 'decimal steps', step: '0.1', max: '1', low: '0.3', high: '0.7', moved: '0.6' },
		{ name: 'a value under 0', step: '10', max: '100', low: '-20', high: '80', moved: '40' },
		{ name: 'any step', step: 'any', max: '100', low: '2.55', high: '80', moved: '3.55' },
		{
			name: 'a thirteen-digit scale',
			step: '0.1',
			max: '1700000000001',
			low: '1700000000000.3',
			high: '1700000000000.9',
			moved: '1700000000000.7',
		},
	])(
		'holds the values of its native inputs without a min attribute for $name',
		({ step, max, low, high, moved }) => {
			const root = render(
				`<div data-vn-interval>${[low, high].map((value) => `<input type="range" max="${max}" step="${step}" value="${value}" />`).join('')}</div>`,
			)
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-interval]'))
			const [first, second] = Array.from(host.querySelectorAll('input'))
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			expect([interval.low, interval.high]).toStrictEqual([
				first?.valueAsNumber,
				second?.valueAsNumber,
			])
			requireValue(first).value = moved
			first?.dispatchEvent(new Event('input', { bubbles: true }))
			expect(interval.low).toBe(Number(moved))
			expect(first?.valueAsNumber).toBe(Number(moved))
		},
	)

	// Proves interval-23 and interval-28.
	it.each([
		{
			name: 'a key after the release of the pointer',
			release: new PointerEvent('pointerup', { pointerId: 1 }),
			event: new KeyboardEvent('keydown'),
		},
		{
			name: 'a key after the browser took the pointer',
			release: new PointerEvent('pointercancel', { pointerId: 1 }),
			event: new KeyboardEvent('keydown'),
		},
		{
			name: 'the same pointer after its release was lost',
			release: new Event('blur'),
			event: new PointerEvent('pointerdown', { pointerId: 1 }),
		},
	])(
		'measures the next change from the values that stand at $name where the drag never closed',
		({ release, event }) => {
			const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(low.value))
			low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
			low.value = '30'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			window.dispatchEvent(release)
			low.value = '40'
			interval.refresh()
			low.dispatchEvent(event)
			low.value = '20'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			low.dispatchEvent(new Event('change', { bubbles: true }))
			expect(changes.calls).toStrictEqual([['20']])
		},
	)

	// Proves interval-34.
	it('passes the closing change of a drag during which the page finishes its load, and commits the restored value of the thumb at rest', () => {
		const { root, host, low, high } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(`low:${low.value}`))
		high.addEventListener('change', () => changes.handler(`high:${high.value}`))
		low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
		low.value = '30'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		high.value = '70'
		window.dispatchEvent(new PageTransitionEvent('pageshow'))
		expect([interval.low, interval.high]).toStrictEqual([30, 70])
		window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		high.value = '80'
		high.dispatchEvent(new Event('input', { bubbles: true }))
		high.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['low:30'], ['high:80']])
	})

	// Proves interval-37.
	it('passes the closing change of a real mouse drag that starts before construction and during which the page finishes its load', async () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const { width, height } = low.getBoundingClientRect()
		const end = readProtocolPoint(low, { x: width / 2, y: height / 2 })
		await pressMouse(readProtocolPoint(low, { x: width / 5, y: height / 2 }))
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		await dragMouse(end)
		await waitForCondition('the drag moves the low value', () => interval.low > 40)
		window.dispatchEvent(new PageTransitionEvent('pageshow'))
		await releaseMouse(end)
		await waitForCondition('the drag closes', () => changes.count > 0).catch(() => undefined)
		expect(changes.calls).toStrictEqual([[String(interval.low)]])
	})

	// Proves interval-38.
	it.each([
		{ name: 'nothing', drop: 0, interrupt: () => undefined },
		{
			name: 'the load of the page',
			drop: 0,
			interrupt: () => window.dispatchEvent(new PageTransitionEvent('pageshow')),
		},
		{ name: 'a key', drop: 0, interrupt: () => userEvent.keyboard('{Shift}') },
		{ name: 'a move off the slider', drop: 60, interrupt: dragMouse },
	])(
		'passes the change of a real press that moved the value before construction, with $name before the release',
		async ({ drop, interrupt }) => {
			const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(low.value))
			const { width, height } = low.getBoundingClientRect()
			const point = readProtocolPoint(low, { x: (width * 2) / 5, y: height / 2 })
			await pressMouse(point)
			await waitForCondition('the press moves the low value', () => low.valueAsNumber > 30)
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const end = { ...point, y: point.y + drop }
			await interrupt(end)
			await releaseMouse(end)
			await waitForCondition('the press closes', () => changes.count > 0).catch(() => undefined)
			expect(changes.calls).toStrictEqual([[String(interval.low)]])
			low.dispatchEvent(new Event('change', { bubbles: true }))
			expect(changes.count).toBe(1)
		},
	)

	// Proves interval-38.
	it('passes the change of a real finger press that moved the value before construction', async () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		const { width, height } = low.getBoundingClientRect()
		const point = { ...readProtocolPoint(low, { x: (width * 2) / 5, y: height / 2 }), id: 1 }
		try {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
			await waitForCondition('the press moves the low value', () => low.valueAsNumber > 30)
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			await sendProtocol('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
			await waitForCondition('the press closes', () => changes.count > 0).catch(() => undefined)
			expect(changes.calls).toStrictEqual([[String(interval.low)]])
		} finally {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})

	it('stops the unchanged change that follows a real press that precedes construction and moves no value', async () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const { width, height } = low.getBoundingClientRect()
		const point = readProtocolPoint(low, { x: (width * 2) / 5, y: height / 2 })
		await pressMouse(point)
		await waitForCondition('the press moves the low value', () => low.valueAsNumber > 30)
		await releaseMouse(point)
		await pressMouse(point)
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		await releaseMouse(point)
		low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([])
	})

	it('ends an open gesture at the load of a page over whose thumb a pointer only hovers', () => {
		const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
		teardown.add(() => root.remove())
		const interval = createVeneerInterval(host)
		teardown.add(() => interval.destroy())
		const changes = createRecorder<readonly [string]>()
		low.addEventListener('change', () => changes.handler(low.value))
		low.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1 }))
		low.value = '30'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		window.dispatchEvent(new PageTransitionEvent('pageshow'))
		// The load commits 30, so an unchanged change is stopped.
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([])
		low.value = '20'
		low.dispatchEvent(new Event('input', { bubbles: true }))
		low.dispatchEvent(new Event('change', { bubbles: true }))
		expect(changes.calls).toStrictEqual([['20']])
	})

	// Proves interval-35 and interval-36.
	it.each([
		{ name: 'finishes its load with no pointer down', held: [], persisted: false },
		{ name: 'returns from the back-forward cache', held: [1], persisted: true },
	])(
		'measures the next change from the values that stand where the page $name after a gesture that never closed',
		({ held, persisted }) => {
			const { root, host, low } = renderIntervalFixture({ step: '1', low: 20, high: 80 })
			teardown.add(() => root.remove())
			const interval = createVeneerInterval(host)
			teardown.add(() => interval.destroy())
			const changes = createRecorder<readonly [string]>()
			low.addEventListener('change', () => changes.handler(low.value))
			for (const pointerId of held)
				low.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId }))
			low.value = '30'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted }))
			low.value = '20'
			low.dispatchEvent(new Event('input', { bubbles: true }))
			low.dispatchEvent(new Event('change', { bubbles: true }))
			expect(changes.calls).toStrictEqual([['20']])
		},
	)

	it.each(CONSTRUCTION_CLEANUP_CASES)(
		'rolls back ownership and projections when construction fails with throwing release %s',
		(throwing) => {
			const { root, host } = renderIntervalFixture({ min: 0, max: 100, low: 20, high: 80 })
			teardown.add(() => root.remove())
			const result = exerciseConstructionRollback(
				host,
				createVeneerIntervalPlugin(),
				(context, failure) =>
					new VeneerInterval(host, {
						...context,
						own: (component) => {
							context.own(component)
							if (failure !== undefined) throw failure
						},
					}),
				throwing,
			)
			expect(result).toStrictEqual({
				original: true,
				destroyed: [true],
				released: [[true]],
				retained: undefined,
				restored: true,
				recovered: true,
			})
		},
	)
})
