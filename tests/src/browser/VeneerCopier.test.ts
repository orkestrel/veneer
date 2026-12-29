import type { VeneerCopierEventMap, VeneerCopierInterface } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { VeneerCopier } from '@src/browser'
import {
	createRecorder,
	requireValue,
	waitForAbort,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import {
	parkPointer,
	render,
	sendProtocol,
	readProtocolPoint,
	readAccessibilityNode,
} from '@orkestrel/test/browser'
import {
	VENEER_COPIER_DEFAULTS,
	VENEER_COPIER_DELAY,
	VENEER_COPIER_EVENTS,
	VENEER_COPIER_ICONS,
	createVeneer,
	createVeneerCopier,
	createVeneerCopierPlugin,
	VeneerRegistry,
	BootstrapTrap,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { readFace } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('Copier', () => {
	it('keeps the default label time when untyped code passes an undefined duration', async () => {
		const root = render('<pre>Dispatch note</pre><button type="button">Copy note</button>')
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const copier = createVeneerCopier(
			host,
			JSON.parse('{}', () => ({ duration: undefined })),
		)
		try {
			await userEvent.click(button)
			await copier.copy(button)
			await waitForDelay(150)
			expect(button.textContent).toBe('Copied')
		} finally {
			copier.destroy()
			root.remove()
		}
	})

	it('refuses an option it does not take with COPIER_OPTIONS and leaves the host free', () => {
		const root = render('<pre>Dispatch note</pre>')
		const host = requireValue(root.querySelector('pre'))
		try {
			for (const text of [
				'{"delay":80}',
				'{"format":"text/rtf"}',
				'{"describe":"Copied"}',
				'{"failure":7}',
				'{"duration":"80"}',
				'{"on":7}',
			])
				expect(() => createVeneerCopier(host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'COPIER_OPTIONS' }),
				)
			const copier = createVeneerCopier(host)
			expect(copier.destroyed).toBe(false)
			copier.destroy()
		} finally {
			root.remove()
		}
	})

	it('exposes detached button hold snapshots across feedback restoration', async () => {
		const root = render('<pre>Dispatch note</pre><button type="button">Copy note</button>')
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const copier = createVeneerCopier(host, { duration: 80 })
		try {
			expect(copier.buttons.size).toBe(0)
			expect(copier.alerts.size).toBe(0)
			await userEvent.click(button)
			await copier.copy(button)
			const retained = copier.buttons
			const hold = requireValue(retained.get(button))
			expect(button.textContent).toBe('Copied')
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(true)
			hold.attributes.acquire(button, 'data-export-proof')
			button.setAttribute('data-export-proof', 'held')
			const cleared = copier.buttons
			if (!(cleared instanceof Map)) throw new Error('Expected a map snapshot')
			cleared.clear()
			expect(copier.buttons.get(button)).toBe(hold)
			await waitForCondition('exported copy hold expires', () => copier.buttons.size === 0)
			expect(button.textContent).toBe('Copy note')
			expect(button.hasAttribute('data-export-proof')).toBe(false)
			expect(retained.get(button)).toBe(hold)
			await copier.copy(button)
			const replacement = requireValue(copier.buttons.get(button))
			expect(replacement).not.toBe(hold)
			replacement.attributes.acquire(button, 'data-export-proof')
			button.setAttribute('data-export-proof', 'held again')
			const snapshot = copier.buttons
			if (!(snapshot instanceof Map)) throw new Error('Expected a map snapshot')
			snapshot.clear()
			copier.destroy()
			expect(copier.buttons.size).toBe(0)
			expect(copier.alerts.size).toBe(0)
			expect(button.textContent).toBe('Copy note')
			expect(button.hasAttribute('data-export-proof')).toBe(false)
			expect(retained.get(button)).toBe(hold)
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})
	it('exposes detached alert hold snapshots across parent cleanup', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc =
			'<pre>Denied text</pre><button id="export-copy">Copy</button><output for="export-copy" role="status"></output>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'exported alert frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const output = requireValue(root.querySelector('output'))
		const copier = createVeneerCopier(host)
		try {
			expect(copier.alerts.size).toBe(0)
			await copier.copy(button)
			const retained = copier.alerts
			const hold = requireValue(retained.get(output))
			expect(output.getAttribute('role')).toBe('alert')
			// The failure holds its button too, beside the alert.
			expect(copier.buttons.size).toBe(1)
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			hold.attributes.acquire(output, 'data-export-proof')
			output.setAttribute('data-export-proof', 'held')
			const cleared = copier.alerts
			if (!(cleared instanceof Map)) throw new Error('Expected a map snapshot')
			cleared.clear()
			expect(copier.alerts.get(output)).toBe(hold)
			copier.destroy()
			expect(copier.alerts.size).toBe(0)
			expect(copier.buttons.size).toBe(0)
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(false)
			expect(retained.get(output)).toBe(hold)
			expect(output.getAttribute('role')).toBe('status')
			expect(output.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			copier.destroy()
			frame.remove()
		}
	})
	it('keeps every overlapping result while only the last attempt fills feedback', async () => {
		const root = render(
			'<pre id="overlap-host">Dispatch note</pre><button id="overlap-first" command="--copy" commandfor="overlap-host">First copy</button><output for="overlap-first"></output><button id="overlap-last" command="--copy" commandfor="overlap-host">Last copy</button><output for="overlap-last"></output>',
		)
		const host = requireValue(root.querySelector('pre'))
		const first = requireValue(root.querySelector<HTMLButtonElement>('#overlap-first'))
		const last = requireValue(root.querySelector<HTMLButtonElement>('#overlap-last'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			await userEvent.click(first)
			await Promise.all([copier.copy(first), copier.copy(last)])
			expect(results.count).toBe(2)
			expect(root.querySelector('output[for="overlap-first"]')?.textContent).toBe('')
			expect(root.querySelector('output[for="overlap-last"]')?.textContent).toBe('Copied')
		} finally {
			copier.destroy()
			root.remove()
		}
	})
	it('fills the invoking output after clearing repeat feedback and expires the copied hook', async () => {
		const root = render(
			'<pre id="feedback-host">Dispatch note</pre><button id="feedback-copy" command="--copy" commandfor="feedback-host">Copy note</button><output for="feedback-copy">Earlier feedback</output><output for="another-copy">Keep this</output>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const output = requireValue(root.querySelector('output'))
		const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver((records) => mutations.handler(records))
		const copier = createVeneerCopier(host, {
			duration: 30,
			describe: (error) => (error ? error.name : 'Note copied'),
		})
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			observer.observe(output, { childList: true })
			await userEvent.click(button)
			await copier.copy(button)
			expect([output.value, button.textContent]).toStrictEqual(['Note copied', 'Note copied'])
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(true)
			await copier.copy(button)
			expect(output.value).toBe('Note copied')
			const records = [...mutations.calls.flatMap(([batch]) => batch), ...observer.takeRecords()]
			expect(
				records.some((record) => record.removedNodes.length > 0 && record.addedNodes.length === 0),
			).toBe(true)
			expect(root.querySelector('output[for="another-copy"]')?.textContent).toBe('Keep this')
			await waitForCondition(
				'copied hook expires',
				() => !button.hasAttribute('data-vn-copier-copied'),
			)
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			await copier.copy(button)
			expect([output.value, button.textContent]).toStrictEqual(['NotSupportedError', 'Failed'])
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			observer.disconnect()
			copier.destroy()
			root.remove()
		}
	})

	it('labels each invoking button with the success word in its success paint until the duration ends', async () => {
		const root = render(
			'<pre id="paint-host">Dispatch note</pre><button id="paint-outline" class="btn btn-sm btn-outline-secondary" command="--copy" commandfor="paint-host"><svg aria-hidden="true" width="16" height="16"></svg> Copy note</button><button id="paint-fill" class="btn btn-primary" command="--copy" commandfor="paint-host">Copy<span class="visually-hidden"> link</span></button><button id="paint-icon" class="btn btn-outline-secondary" command="--copy" commandfor="paint-host"><svg aria-hidden="true" width="16" height="16"></svg><span class="visually-hidden">Copy number</span></button><button id="paint-item" class="dropdown-item" command="--copy" commandfor="paint-host">Copy</button><button id="paint-option" role="option" class="btn btn-outline-secondary" command="--copy" commandfor="paint-host">Copy the note</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const [outline, fill, icon, item, option] = Array.from(root.querySelectorAll('button'))
		if (!outline || !fill || !icon || !item || !option) throw new Error('Missing copy buttons')
		const resting = new Map(
			[outline, fill, icon, item].map((button) => [
				button,
				{ nodes: Array.from(button.childNodes), classes: button.className },
			]),
		)
		const widths = new Map(
			[outline, fill, icon, item].map((button) => [button, button.getBoundingClientRect().width]),
		)
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, {
			duration: 80,
			describe: () => 'Copied',
			on: { result: results.handler },
		})
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			await userEvent.click(host)
			for (const button of [outline, fill, icon, item, option]) await copier.copy(button)
			// An option names its action, so it keeps its label and paint; its output reports the copy.
			expect(option.textContent).toBe('Copy the note')
			expect(option.className).toBe('btn btn-outline-secondary')
			expect(option.hasAttribute('data-vn-copier-copied')).toBe(false)
			expect(outline.textContent).toBe(' Copied')
			expect(outline.firstElementChild?.tagName.toLowerCase()).toBe('svg')
			expect(outline.className).toBe('btn btn-sm btn-outline-success')
			expect(fill.textContent).toBe('Copied')
			expect(fill.className).toBe('btn btn-success')
			expect(icon.firstElementChild?.tagName.toLowerCase()).toBe('svg')
			expect(icon.querySelector('.visually-hidden')?.textContent).toBe('Copied')
			expect(icon.className).toBe('btn btn-outline-success')
			expect(item.textContent).toBe('Copied')
			expect(item.className).toBe('dropdown-item')
			for (const button of [outline, fill, icon, item]) {
				expect(button.hasAttribute('data-vn-copier-copied')).toBe(true)
				expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(
					requireValue(widths.get(button)) - 0.5,
				)
			}
			await waitForCondition('every button rests again', () =>
				[outline, fill, icon, item].every(
					(button) => !button.hasAttribute('data-vn-copier-copied'),
				),
			)
			for (const [button, rest] of resting) {
				expect(Array.from(button.childNodes)).toEqual(rest.nodes)
				expect(button.className).toBe(rest.classes)
				expect(button.hasAttribute('style')).toBe(false)
			}
			const authored = option.outerHTML
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			await copier.copy(option)
			expect(results.count).toBe(6)
			expect(results.calls.at(-1)?.[0].detail.error).toBeInstanceOf(DOMException)
			expect(option.outerHTML).toBe(authored)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('shows a spinner in the box of the icon while a write runs on, then its result', async () => {
		const root = render(
			'<pre id="wait-host">Dispatch note</pre><button id="wait-copy" class="btn btn-sm btn-body" aria-label="Copy" title="Copy" command="--copy" commandfor="wait-host"><svg class="bi" aria-hidden="true" width="16" height="16"></svg></button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#wait-host'))
		const button = requireValue(root.querySelector('button'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { duration: 400, on: { result: results.handler } })
		const rest = readFace(button)
		const held = Promise.withResolvers<undefined>()
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		// A clipboard whose write settles when the case says so stands in for a slow one.
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => held.promise },
			configurable: true,
		})
		try {
			const started = performance.now()
			const settled = copier.copy(button)
			expect(button.className).toBe('btn btn-sm btn-body')
			await waitForCondition('the spinner shows', () => button.ariaBusy === 'true')
			expect(VENEER_COPIER_DELAY).toBe(200)
			expect(performance.now() - started).toBeGreaterThan(VENEER_COPIER_DELAY - 5)
			expect(results.count).toBe(0)
			expect(button.querySelector('.spinner-border')).not.toBeNull()
			expect(button.className).toBe('btn btn-sm btn-outline-secondary')
			expect(readFace(button)).toStrictEqual(rest)
			expect(copier.buttons.has(button)).toBe(true)
			held.resolve(undefined)
			await settled
			const shown = performance.now()
			expect(results.calls.map(([event]) => event.detail)).toStrictEqual([
				{ text: 'Dispatch note' },
			])
			expect(copier.buttons.has(button)).toBe(true)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(true)
			expect(button.hasAttribute('aria-busy')).toBe(false)
			expect(button.querySelector('path')?.getAttribute('d')).toBe(VENEER_COPIER_ICONS.copied)
			expect(button.className).toBe('btn btn-sm btn-outline-success')
			expect(readFace(button)).toStrictEqual([rest[0], rest[1], 'Copied', 'Copied'])
			await waitForCondition('the button rests', () => copier.buttons.size === 0)
			expect(performance.now() - shown).toBeGreaterThan(300)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
			expect(readFace(button)).toStrictEqual(rest)
			expect(button.className).toBe('btn btn-sm btn-body')
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			await copier.copy(button)
			expect(button.querySelector('path')?.getAttribute('d')).toBe(VENEER_COPIER_ICONS.failed)
			expect(button.className).toBe('btn btn-sm btn-outline-danger')
			expect(readFace(button)).toStrictEqual([rest[0], rest[1], 'Failed', 'Failed'])
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			expect(results.calls.map(([event]) => event.detail)).toStrictEqual([
				{ text: 'Dispatch note' },
				{ text: 'Dispatch note', error: expect.any(DOMException) },
			])
			requireValue(copier.buttons.get(button)).release()
			expect(button.className).toBe('btn btn-sm btn-body')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(false)
			expect([button.ariaLabel, button.title]).toStrictEqual(['Copy', 'Copy'])
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			root.remove()
		}
	})

	it('trades the spinner of a slow write for its result with no resting look between them', async () => {
		const root = render(
			'<pre id="trade-host">Dispatch note</pre><button id="trade-copy" class="btn btn-body" command="--copy" commandfor="trade-host"><svg class="bi" aria-hidden="true" width="16" height="16"></svg> Copy</button><output for="trade-copy"></output>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const copier = createVeneerCopier(requireValue(root.querySelector('pre')))
		const held = Promise.withResolvers<undefined>()
		const looks = createRecorder<readonly [string]>()
		// The observer hears each task's writes together, so it reads each look the browser can paint.
		const watch = new MutationObserver(() => looks.handler(button.className))
		// A clipboard whose write settles when the case says so stands in for a slow one.
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => held.promise },
			configurable: true,
		})
		try {
			const settled = copier.copy(button)
			await waitForCondition('the spinner shows', () => button.ariaBusy === 'true')
			watch.observe(button, { attributes: true, childList: true })
			held.resolve(undefined)
			await settled
			expect(root.querySelector('output')?.value).toBe('Copied')
			expect(looks.calls).toStrictEqual([['btn btn-outline-success']])
		} finally {
			watch.disconnect()
			Reflect.deleteProperty(navigator, 'clipboard')
			copier.destroy()
			root.remove()
		}
	})

	it('rests the button of an overtaken write that ran slowly before its result reports', async () => {
		const root = render(
			'<pre id="overtaken-host">Dispatch note</pre><button class="btn btn-body" command="--copy" commandfor="overtaken-host">First</button><button class="btn btn-body" command="--copy" commandfor="overtaken-host">Second</button>',
		)
		document.body.append(root)
		const [first, second] = root.querySelectorAll('button')
		const busy = createRecorder<readonly [string | null | undefined]>()
		const copier = createVeneerCopier(requireValue(root.querySelector('pre')), {
			on: { result: () => busy.handler(first?.ariaBusy) },
		})
		const writes = [Promise.withResolvers<undefined>(), Promise.withResolvers<undefined>()]
		const queue = writes.values()
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: () => queue.next().value?.promise },
			configurable: true,
		})
		try {
			const early = copier.copy(first)
			await waitForCondition('the spinner shows', () => first?.ariaBusy === 'true')
			const late = copier.copy(second)
			writes[0]?.resolve(undefined)
			await early
			expect([busy.calls, first?.textContent, first?.className]).toStrictEqual([
				[[null]],
				'First',
				'btn btn-body',
			])
			writes[1]?.resolve(undefined)
			await late
			expect(busy.count).toBe(2)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			copier.destroy()
			root.remove()
		}
	})

	it('keeps feedback off for a zero or infinite duration and restores an armed label on destroy', async () => {
		const root = render(
			'<pre id="quiet-host">Dispatch note</pre><button id="quiet-copy" class="btn btn-outline-secondary" command="--copy" commandfor="quiet-host">Copy</button><output for="quiet-copy"></output>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const resting = button.outerHTML
		for (const duration of [0, Number.POSITIVE_INFINITY]) {
			const quiet = createVeneerCopier(host, { duration })
			const listeners = new AbortController()
			document.addEventListener('copy', (event) => event.preventDefault(), {
				signal: listeners.signal,
			})
			try {
				await userEvent.click(host)
				await quiet.copy(button)
				expect(button.outerHTML, `${duration}`).toBe(resting)
				const held = Promise.withResolvers<undefined>()
				Object.defineProperty(navigator, 'clipboard', {
					value: { writeText: () => held.promise },
					configurable: true,
				})
				const settled = quiet.copy(button)
				// A scheduled-time reading: a slow write marks its button at this delay.
				await waitForDelay(VENEER_COPIER_DELAY + 50)
				expect(button.outerHTML, `${duration}`).toBe(resting)
				held.resolve(undefined)
				await settled
				expect(button.outerHTML, `${duration}`).toBe(resting)
				Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
				await quiet.copy(button)
				expect(quiet.alerts.size, `${duration}`).toBe(1)
				expect(button.outerHTML, `${duration}`).toBe(resting)
			} finally {
				Reflect.deleteProperty(navigator, 'clipboard')
				listeners.abort()
				quiet.destroy()
			}
		}
		const lasting = createVeneerCopier(host)
		try {
			await lasting.copy(button)
			expect(button.textContent).toBe('Copied')
			expect(button.className).toBe('btn btn-outline-success')
			lasting.destroy()
			expect(button.textContent).toBe('Copy')
			expect(button.className).toBe('btn btn-outline-secondary')
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
		} finally {
			lasting.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('labels each invoking button with the failure word in its danger paint until the duration ends', async () => {
		const root = render(
			'<pre id="failure-host">Dispatch note</pre><pre id="failure-custom-host">Custom note</pre><button id="failure-outline" class="btn btn-sm btn-outline-secondary" command="--copy" commandfor="failure-host"><svg aria-hidden="true" width="16" height="16"></svg> Copy note</button><button id="failure-fill" class="btn btn-primary" command="--copy" commandfor="failure-host">Copy<span class="visually-hidden"> link</span></button><button id="failure-icon" class="btn btn-outline-secondary" command="--copy" commandfor="failure-host"><svg aria-hidden="true" width="16" height="16"></svg><span class="visually-hidden">Copy number</span></button><button id="failure-item" class="dropdown-item" command="--copy" commandfor="failure-host">Copy</button><button id="failure-success" class="btn btn-outline-success" command="--copy" commandfor="failure-host">Copy code</button><button id="failure-danger" class="btn btn-danger" command="--copy" commandfor="failure-host">Copy alert</button><button id="failure-option" role="option" class="btn btn-outline-secondary" command="--copy" commandfor="failure-host">Copy the note</button><button id="failure-custom" class="btn btn-outline-secondary" command="--copy" commandfor="failure-custom-host">Copy</button>',
		)
		document.body.append(root)
		const [host, custom] = Array.from(root.querySelectorAll('pre'))
		const [outline, fill, icon, item, success, danger, option, worded] = Array.from(
			root.querySelectorAll('button'),
		)
		if (
			!host ||
			!custom ||
			!outline ||
			!fill ||
			!icon ||
			!item ||
			!success ||
			!danger ||
			!option ||
			!worded
		)
			throw new Error('Missing copy fixture')
		const shown = [outline, fill, icon, item, success, danger, worded]
		const resting = new Map(
			shown.map((button) => [
				button,
				{ nodes: Array.from(button.childNodes), classes: button.className },
			]),
		)
		const widths = new Map(shown.map((button) => [button, button.getBoundingClientRect().width]))
		const copier = createVeneerCopier(host, { duration: 150 })
		const worder = createVeneerCopier(custom, { duration: 150, failure: 'Not copied' })
		// Without the clipboard API and with the selection copy canceled, every write fails.
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
		try {
			for (const button of [outline, fill, icon, item, success, danger, option])
				await copier.copy(button)
			await worder.copy(worded)
			// An option names its action, so it keeps its label and paint; its output reports the failure.
			expect(option.textContent).toBe('Copy the note')
			expect(option.className).toBe('btn btn-outline-secondary')
			expect(option.hasAttribute('data-vn-copier-failed')).toBe(false)
			expect(VENEER_COPIER_DEFAULTS.failure).toBe('Failed')
			expect(outline.textContent).toBe(' Failed')
			expect(outline.firstElementChild?.tagName.toLowerCase()).toBe('svg')
			expect(outline.className).toBe('btn btn-sm btn-outline-danger')
			expect(fill.textContent).toBe('Failed')
			expect(fill.className).toBe('btn btn-danger')
			expect(icon.firstElementChild?.tagName.toLowerCase()).toBe('svg')
			expect(icon.querySelector('.visually-hidden')?.textContent).toBe('Failed')
			expect(icon.className).toBe('btn btn-outline-danger')
			expect(item.textContent).toBe('Failed')
			expect(item.className).toBe('dropdown-item')
			// A button that rests in success paint still reports the failure in danger paint.
			expect(success.textContent).toBe('Failed')
			expect(success.className).toBe('btn btn-outline-danger')
			// A button that rests in danger paint keeps it.
			expect(danger.textContent).toBe('Failed')
			expect(danger.className).toBe('btn btn-danger')
			expect(worded.textContent).toBe('Not copied')
			expect(worded.className).toBe('btn btn-outline-danger')
			for (const button of shown) {
				expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
				expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
				expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(
					requireValue(widths.get(button)) - 0.5,
				)
			}
			await waitForCondition('every failed button rests again', () =>
				shown.every((button) => !button.hasAttribute('data-vn-copier-failed')),
			)
			for (const [button, rest] of resting) {
				expect(Array.from(button.childNodes)).toEqual(rest.nodes)
				expect(button.className).toBe(rest.classes)
				expect(button.hasAttribute('style')).toBe(false)
			}
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			worder.destroy()
			root.remove()
		}
	})

	it('keeps failure feedback off for a zero or non-finite duration and restores an armed failure label on destroy', async () => {
		const root = render(
			'<pre id="failure-quiet-host">Dispatch note</pre><button id="failure-quiet-copy" class="btn btn-outline-secondary" command="--copy" commandfor="failure-quiet-host">Copy</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
		try {
			for (const duration of [0, Number.POSITIVE_INFINITY, Number.NaN]) {
				const quiet = createVeneerCopier(host, { duration })
				try {
					await quiet.copy(button)
					expect(button.textContent, `${duration}`).toBe('Copy')
					expect(button.className, `${duration}`).toBe('btn btn-outline-secondary')
					expect(button.hasAttribute('data-vn-copier-failed'), `${duration}`).toBe(false)
					expect(quiet.buttons.size, `${duration}`).toBe(0)
				} finally {
					quiet.destroy()
				}
			}
			const lasting = createVeneerCopier(host)
			try {
				await lasting.copy(button)
				expect(button.textContent).toBe('Failed')
				expect(button.className).toBe('btn btn-outline-danger')
				expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
				lasting.destroy()
				expect(button.textContent).toBe('Copy')
				expect(button.className).toBe('btn btn-outline-secondary')
				expect(button.hasAttribute('data-vn-copier-failed')).toBe(false)
				expect(button.hasAttribute('style')).toBe(false)
			} finally {
				lasting.destroy()
			}
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			root.remove()
		}
	})

	it('keeps every overlapping result where one write fails while only the last attempt fills feedback', async () => {
		const root = render(
			'<pre id="mixed-host">Dispatch note</pre><button id="mixed-first" class="btn btn-outline-secondary" command="--copy" commandfor="mixed-host">First copy</button><output for="mixed-first"></output><button id="mixed-last" class="btn btn-outline-secondary" command="--copy" commandfor="mixed-host">Last copy</button><output for="mixed-last"></output>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const first = requireValue(root.querySelector<HTMLButtonElement>('#mixed-first'))
		const last = requireValue(root.querySelector<HTMLButtonElement>('#mixed-last'))
		const firstOutput = requireValue(root.querySelector('output[for="mixed-first"]'))
		const lastOutput = requireValue(root.querySelector('output[for="mixed-last"]'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { duration: 150, on: { result: results.handler } })
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			await userEvent.click(host)
			// The clipboard API is absent only while the failing attempt starts.
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			const failing = copier.copy(first)
			Reflect.deleteProperty(navigator, 'clipboard')
			await Promise.all([failing, copier.copy(last)])
			expect(results.count).toBe(2)
			expect(results.calls.map(([event]) => event.detail.error?.name)).toEqual(
				expect.arrayContaining(['NotSupportedError', undefined]),
			)
			expect(firstOutput.textContent).toBe('')
			expect(lastOutput.textContent).toBe('Copied')
			expect(first.textContent).toBe('First copy')
			expect(first.className).toBe('btn btn-outline-secondary')
			expect(first.hasAttribute('data-vn-copier-failed')).toBe(false)
			expect(last.textContent).toBe('Copied')
			expect(last.className).toBe('btn btn-outline-success')
			await waitForCondition(
				'the success feedback ends',
				() => !last.hasAttribute('data-vn-copier-copied'),
			)
			const succeeding = copier.copy(first)
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			const failed = copier.copy(last)
			Reflect.deleteProperty(navigator, 'clipboard')
			await Promise.all([succeeding, failed])
			expect(results.count).toBe(4)
			expect(results.calls.slice(2).map(([event]) => event.detail.error?.name)).toEqual(
				expect.arrayContaining(['NotSupportedError', undefined]),
			)
			expect(firstOutput.textContent).toBe('')
			expect(lastOutput.textContent).toBe(
				'Clipboard copying is unavailable. Select and copy the text instead.',
			)
			expect(first.textContent).toBe('First copy')
			expect(first.className).toBe('btn btn-outline-secondary')
			expect(first.hasAttribute('data-vn-copier-copied')).toBe(false)
			expect(last.textContent).toBe('Failed')
			expect(last.className).toBe('btn btn-outline-danger')
			expect(last.hasAttribute('data-vn-copier-failed')).toBe(true)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('restores the resting classes after a button crossed by two copiers, one failing, ends both windows', async () => {
		const root = render(
			'<pre id="cross-first">First note</pre><pre id="cross-second">Second note</pre><button id="cross-copy" class="btn btn-outline-secondary" command="--copy" commandfor="cross-first">Copy</button>',
		)
		document.body.append(root)
		const [first, second] = Array.from(root.querySelectorAll('pre'))
		const button = requireValue(root.querySelector('button'))
		if (!first || !second) throw new Error('Missing copy hosts')
		const one = createVeneerCopier(first, { duration: 150 })
		const two = createVeneerCopier(second, { duration: 150 })
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			await userEvent.click(first)
			await one.copy(button)
			expect(button.className).toBe('btn btn-outline-success')
			button.setAttribute('commandfor', 'cross-second')
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			await two.copy(button)
			Reflect.deleteProperty(navigator, 'clipboard')
			expect(button.textContent).toBe('Failed')
			expect(button.className).toBe('btn btn-outline-danger')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			await waitForCondition(
				'both feedback windows end',
				() =>
					!button.hasAttribute('data-vn-copier-copied') &&
					!button.hasAttribute('data-vn-copier-failed'),
			)
			expect(button.textContent).toBe('Copy')
			expect(button.className).toBe('btn btn-outline-secondary')
			expect(button.hasAttribute('style')).toBe(false)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			one.destroy()
			two.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('shows the result on the pressed button or the button it receives alone, and on each --copy button of the host without one', async () => {
		const root = render(
			'<pre id="bound-host">Dispatch note</pre><pre id="bound-other">Gate note</pre><button command="--copy" commandfor="bound-host">First</button><button command="--copy" commandfor="bound-host">Second</button><button command="--copy" commandfor="bound-other">Other</button><button command="--other" commandfor="bound-host">Bare</button>',
		)
		const buttons = Array.from(root.querySelectorAll('button'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const scope = createVeneer(root, { plugins: [createVeneerCopierPlugin()] })
		const copier = createVeneerCopier(requireValue(root.querySelector('pre')), {
			duration: 400,
			on: { result: results.handler },
		})
		try {
			await userEvent.click(requireValue(buttons[1]))
			await waitForCondition('the press copies', () => results.count === 1)
			expect(buttons.map((button) => button.textContent)).toStrictEqual([
				'First',
				'Copied',
				'Other',
				'Bare',
			])
			await waitForCondition('the pressed button rests', () => copier.buttons.size === 0)
			await copier.copy(buttons[0])
			expect(buttons.map((button) => button.textContent)).toStrictEqual([
				'Copied',
				'Second',
				'Other',
				'Bare',
			])
			await copier.copy()
			expect(buttons.map((button) => button.textContent)).toStrictEqual([
				'Copied',
				'Copied',
				'Other',
				'Bare',
			])
		} finally {
			copier.destroy()
			scope.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('shows only the later result on a button that a second copier paints inside the first window', async () => {
		const root = render(
			'<pre id="later-first">First note</pre><pre id="later-second">Second note</pre><button id="later-copy" class="btn btn-outline-secondary" command="--copy" commandfor="later-first">Copy</button>',
		)
		document.body.append(root)
		const [first, second] = Array.from(root.querySelectorAll('pre'))
		const button = requireValue(root.querySelector('button'))
		if (!first || !second) throw new Error('Missing copy hosts')
		const nodes = Array.from(button.childNodes)
		const attributes = Array.from(button.attributes, ({ name, value }) => [name, value])
		const one = createVeneerCopier(first, { duration: 150 })
		const two = createVeneerCopier(second, { duration: 600 })
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			await userEvent.click(first)
			await one.copy(button)
			expect(button.className).toBe('btn btn-outline-success')
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			await two.copy(button)
			Reflect.deleteProperty(navigator, 'clipboard')
			expect(button.className).toBe('btn btn-outline-danger')
			expect(button.textContent).toBe('Failed')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
			// A scheduled-time reading: a timer of the first duration, armed later, fires after the first window.
			await waitForDelay(150)
			expect(button.className).toBe('btn btn-outline-danger')
			expect(button.textContent).toBe('Failed')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
			await waitForCondition(
				'the second window ends',
				() => !button.hasAttribute('data-vn-copier-failed'),
			)
			expect(Array.from(button.childNodes)).toEqual(nodes)
			expect(button.className).toBe('btn btn-outline-secondary')
			expect(Array.from(button.attributes, ({ name, value }) => [name, value])).toEqual(attributes)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			one.destroy()
			two.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('names a labeled button by the failure word while it shows and returns its label after', async () => {
		const root = render(
			'<pre id="failure-name-host">Tracking note</pre><button id="failure-name-copy" class="btn btn-outline-secondary" aria-label="Copy tracking number" command="--copy" commandfor="failure-name-host">Copy</button><span id="failure-name-by">Copy by reference</span><button id="failure-name-linked" class="btn btn-outline-secondary" aria-labelledby="failure-name-by" command="--copy" commandfor="failure-name-host">Copy</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const labeled = requireValue(root.querySelector<HTMLButtonElement>('#failure-name-copy'))
		const linked = requireValue(root.querySelector<HTMLButtonElement>('#failure-name-linked'))
		// The window outlasts two accessibility reads and ends inside the wait's default budget.
		const copier = createVeneerCopier(host, { duration: 800 })
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
		try {
			expect((await readAccessibilityNode(labeled)).name).toBe('Copy tracking number')
			await copier.copy(labeled)
			await copier.copy(linked)
			expect((await readAccessibilityNode(labeled)).name).toBe('Failed')
			expect((await readAccessibilityNode(linked)).name).toBe('Failed')
			await waitForCondition(
				'failure windows end',
				() =>
					!labeled.hasAttribute('data-vn-copier-failed') &&
					!linked.hasAttribute('data-vn-copier-failed'),
			)
			expect(labeled.getAttribute('aria-label')).toBe('Copy tracking number')
			expect(linked.getAttribute('aria-labelledby')).toBe('failure-name-by')
			expect((await readAccessibilityNode(labeled)).name).toBe('Copy tracking number')
			expect((await readAccessibilityNode(linked)).name).toBe('Copy by reference')
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			root.remove()
		}
	})

	it('restores the resting label after a button moves between two copiers within the success window', async () => {
		const root = render(
			'<pre id="move-first">First note</pre><pre id="move-second">Second note</pre><button id="move-copy" class="btn btn-outline-secondary" command="--copy" commandfor="move-first">Copy</button>',
		)
		document.body.append(root)
		const [first, second] = Array.from(root.querySelectorAll('pre'))
		const button = requireValue(root.querySelector('button'))
		if (!first || !second) throw new Error('Missing copy hosts')
		const one = createVeneerCopier(first, { duration: 150 })
		const two = createVeneerCopier(second, { duration: 150 })
		try {
			await userEvent.click(first)
			await one.copy(button)
			expect(button.textContent).toBe('Copied')
			button.setAttribute('commandfor', 'move-second')
			await two.copy(button)
			await waitForCondition(
				'both success windows end',
				() => !button.hasAttribute('data-vn-copier-copied'),
			)
			expect(button.textContent).toBe('Copy')
			expect(button.className).toBe('btn btn-outline-secondary')
			expect(button.hasAttribute('style')).toBe(false)
		} finally {
			one.destroy()
			two.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('names a labeled button by the success word while it shows and returns its label after', async () => {
		const root = render(
			'<pre id="name-host">Tracking note</pre><button id="name-copy" class="btn btn-outline-secondary" aria-label="Copy tracking number" command="--copy" commandfor="name-host">Copy</button><span id="name-by">Copy by reference</span><button id="name-linked" class="btn btn-outline-secondary" aria-labelledby="name-by" command="--copy" commandfor="name-host">Copy</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const labeled = requireValue(root.querySelector<HTMLButtonElement>('#name-copy'))
		const linked = requireValue(root.querySelector<HTMLButtonElement>('#name-linked'))
		// The window outlasts two accessibility reads and ends inside the wait's default budget.
		const copier = createVeneerCopier(host, { duration: 800 })
		try {
			await userEvent.click(host)
			expect((await readAccessibilityNode(labeled)).name).toBe('Copy tracking number')
			await copier.copy(labeled)
			await copier.copy(linked)
			expect((await readAccessibilityNode(labeled)).name).toBe('Copied')
			expect((await readAccessibilityNode(linked)).name).toBe('Copied')
			await waitForCondition(
				'success windows end',
				() =>
					!labeled.hasAttribute('data-vn-copier-copied') &&
					!linked.hasAttribute('data-vn-copier-copied'),
			)
			expect(labeled.getAttribute('aria-label')).toBe('Copy tracking number')
			expect(linked.getAttribute('aria-labelledby')).toBe('name-by')
			expect((await readAccessibilityNode(labeled)).name).toBe('Copy tracking number')
			expect((await readAccessibilityNode(linked)).name).toBe('Copy by reference')
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('keeps a button whose text hides below sm icon-only while success shows', async () => {
		const frame = document.createElement('iframe')
		frame.style.width = '360px'
		document.body.append(frame)
		const target = requireValue(frame.contentDocument)
		for (const sheet of document.querySelectorAll('style, link[rel="stylesheet"]'))
			target.head.append(sheet.cloneNode(true))
		target.body.innerHTML =
			'<pre id="narrow-host">Narrow note</pre><button id="narrow-copy" class="btn btn-outline-secondary" command="--copy" commandfor="narrow-host"><svg aria-hidden="true" width="16" height="16"></svg><span class="d-none d-sm-inline">Copy</span></button>'
		const host = requireValue(target.querySelector('pre'))
		const button = requireValue(target.querySelector('button'))
		const copier = createVeneerCopier(host, { duration: 150 })
		try {
			expect(requireValue(button.querySelector('span')).checkVisibility()).toBe(false)
			await userEvent.click(frame)
			await copier.copy(button)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(true)
			expect(button.querySelector('svg')).not.toBeNull()
			const word = requireValue(button.querySelector('.visually-hidden'))
			expect(word.textContent).toBe('Copied')
			expect(
				Array.from(button.childNodes).some(
					(node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
				),
			).toBe(false)
		} finally {
			copier.destroy()
			frame.remove()
			await parkPointer()
		}
	})

	it('writes a named clipboard failure as an alert and restores its authored role', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc =
			'<pre id="denied-host">Denied text</pre><button id="denied-copy" command="--copy" commandfor="denied-host">Copy</button><output for="denied-copy" role="status"></output>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'denied feedback frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const output = requireValue(root.querySelector('output'))
		const copier = createVeneerCopier(host)
		try {
			await copier.copy(button)
			expect(output.value).toBe('Clipboard access was denied. Select and copy the text instead.')
			expect(output.getAttribute('role')).toBe('alert')
			// The button shows the failure word beside the alert, never the success state.
			expect(button.textContent).toBe('Failed')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(true)
			expect(button.hasAttribute('data-vn-copier-copied')).toBe(false)
			copier.destroy()
			expect(output.getAttribute('role')).toBe('status')
			expect(button.textContent).toBe('Copy')
			expect(button.hasAttribute('data-vn-copier-failed')).toBe(false)
		} finally {
			copier.destroy()
			frame.remove()
		}
	})
	it('copies through the selection fallback inside an active focus trap', async () => {
		const frame = document.createElement('iframe')
		frame.style.border = '0'
		frame.srcdoc =
			'<div id="panel" tabindex="-1"><pre>Trapped copy</pre><button>Copy</button></div><p>Outside the panel</p>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'trapped copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		Object.defineProperty(realm.navigator, 'clipboard', { value: undefined, configurable: true })
		const panel = requireValue(root.querySelector<HTMLElement>('#panel'))
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const trap = new BootstrapTrap(panel)
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		button.addEventListener('click', () => void copier.copy())
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste trapped copy')
		document.body.append(paste)
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('Stale clipboard')
			trap.activate()
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('trapped copy result', () => results.count === 1)
			expect(results.calls[0]?.[0].detail).toEqual({ text: 'Trapped copy' })
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('Trapped copy')
		} finally {
			trap.dispose()
			copier.destroy()
			paste.remove()
			frame.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('reports refusal when a page copy listener cancels the selection fallback', async () => {
		const frame = document.createElement('iframe')
		frame.style.border = '0'
		frame.srcdoc =
			'<pre id="copy-host">withheld text</pre><button commandfor="copy-host" command="--copy">Copy</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'canceled copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		Object.defineProperty(realm.navigator, 'clipboard', { value: undefined, configurable: true })
		root.addEventListener('copy', (event) => event.preventDefault())
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		button.addEventListener('click', () => void copier.copy())
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste canceled copy')
		document.body.append(paste)
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('Stale clipboard')
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('canceled copy result', () => results.count === 1)
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotSupportedError')
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).not.toBe('withheld text')
		} finally {
			copier.destroy()
			paste.remove()
			frame.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('copies a rejected write on a real click and restores the frame selection', async () => {
		const frame = document.createElement('iframe')
		frame.style.border = '0'
		frame.srcdoc =
			'<pre>Fallback α\nsecond line</pre><p>Keep this selection</p><button>Copy</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'fallback frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		const rejection = new realm.DOMException(
			'Clipboard write denied by the platform',
			'NotAllowedError',
		)
		const writes = createRecorder<readonly [string, boolean]>()
		// Desktop grants activated writes; this frame supplies the platform's denied-write boundary.
		Object.defineProperty(realm.navigator.clipboard, 'writeText', {
			value: (text: string) => {
				writes.handler(text, realm.navigator.userActivation.isActive)
				return Promise.reject(rejection)
			},
			configurable: true,
		})
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const selected = requireValue(root.querySelector('p')?.firstChild)
		const selection = requireValue(root.getSelection())
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		button.addEventListener('click', () => void copier.copy())
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste fallback result')
		document.body.append(paste)
		try {
			button.focus()
			selection.setBaseAndExtent(selected, 14, selected, 5)
			const before = selection.toString()
			const markup = root.documentElement.outerHTML
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('fallback copy result', () => results.count === 1)
			expect(writes.calls).toEqual([['Fallback α\nsecond line', true]])
			console.info('Fallback rejection:', rejection.name, rejection.message)
			expect(results.calls[0]?.[0].detail).toEqual({ text: 'Fallback α\nsecond line' })
			expect(selection.toString()).toBe(before)
			expect(selection.anchorNode).toBe(selected)
			expect(selection.anchorOffset).toBe(14)
			expect(selection.focusNode).toBe(selected)
			expect(selection.focusOffset).toBe(5)
			expect(root.activeElement).toBe(button)
			expect(root.documentElement.outerHTML).toBe(markup)
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('Fallback α\nsecond line')
		} finally {
			copier.destroy()
			paste.remove()
			frame.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('returns the authored role to an output whose failure feedback a later copy overtakes', async () => {
		const root = render(
			'<pre id="overtaken-host">Dispatch note</pre><button id="overtaken-first" command="--copy" commandfor="overtaken-host">First copy</button><output for="overtaken-first" role="status"></output><button id="overtaken-last" command="--copy" commandfor="overtaken-host">Last copy</button><output for="overtaken-last"></output>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const first = requireValue(root.querySelector<HTMLButtonElement>('#overtaken-first'))
		const last = requireValue(root.querySelector<HTMLButtonElement>('#overtaken-last'))
		const [overtaken, filled] = Array.from(root.querySelectorAll('output'))
		if (!overtaken || !filled) throw new Error('Missing copy outputs')
		const copier = createVeneerCopier(host)
		const listeners = new AbortController()
		document.addEventListener('copy', (event) => event.preventDefault(), {
			signal: listeners.signal,
		})
		try {
			await userEvent.click(host)
			Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
			const failing = copier.copy(first)
			expect(overtaken.getAttribute('role')).toBe('alert')
			const failed = copier.copy(last)
			await Promise.all([failing, failed])
			expect(overtaken.value).toBe('')
			expect(overtaken.getAttribute('role')).toBe('status')
			expect(filled.value).not.toBe('')
			expect(filled.getAttribute('role')).toBe('alert')
			expect([...copier.alerts.keys()]).toEqual([filled])
			requireValue(copier.alerts.get(filled)).release()
			expect(filled.hasAttribute('role')).toBe(false)
		} finally {
			Reflect.deleteProperty(navigator, 'clipboard')
			listeners.abort()
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('keeps the newest copy on the clipboard when an earlier write rejects after it', async () => {
		const frame = document.createElement('iframe')
		frame.style.border = '0'
		frame.srcdoc = '<pre>Earlier note</pre><p>Newest note</p><button>Copy</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'overtaken copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		const rejection = new realm.DOMException(
			'Clipboard write denied by the platform',
			'NotAllowedError',
		)
		const refusal = new AbortController()
		// Desktop grants activated writes; this frame supplies a write the platform denies late.
		Object.defineProperty(realm.navigator.clipboard, 'writeText', {
			value: (text: string) =>
				text === 'Earlier note'
					? waitForAbort(refusal.signal).then(() => Promise.reject(rejection))
					: navigator.clipboard.writeText(text),
			configurable: true,
		})
		const earlier = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const newest = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const first = createVeneerCopier(requireValue(root.querySelector('pre')), {
			on: { result: earlier.handler },
		})
		const second = createVeneerCopier(requireValue(root.querySelector('p')), {
			on: { result: newest.handler },
		})
		const button = requireValue(root.querySelector('button'))
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste overtaken copy')
		document.body.append(paste)
		try {
			await userEvent.click(paste)
			expect(navigator.userActivation.isActive).toBe(true)
			const pending = first.copy(button)
			await second.copy(button)
			expect(newest.calls.map(([event]) => event.detail)).toEqual([{ text: 'Newest note' }])
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(realm.navigator.userActivation.isActive).toBe(true)
			refusal.abort()
			await pending
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('Newest note')
			expect(earlier.calls.map(([event]) => event.detail)).toEqual([
				{ text: 'Earlier note', error: rejection },
			])
		} finally {
			first.destroy()
			second.destroy()
			paste.remove()
			frame.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it('reports the platform write rejection after transient activation ends', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc = '<pre>Denied after activation</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'expired activation frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		const host = requireValue(root.querySelector('pre'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			frame.focus()
			expect(root.hasFocus()).toBe(true)
			const rejection: unknown = await realm.navigator.clipboard
				.writeText('Platform rejection probe')
				.catch((error: unknown) => error)
			expect(rejection).toBeInstanceOf(realm.DOMException)
			if (!(rejection instanceof realm.DOMException)) throw new Error('Missing platform rejection')
			expect(rejection.name).toBe('NotAllowedError')
			await userEvent.click(frame)
			expect(realm.navigator.userActivation.isActive).toBe(true)
			// Opening a window consumes the activation that otherwise lasts Chromium's 5 seconds.
			realm.open('about:blank')?.close()
			expect(realm.navigator.userActivation.isActive).toBe(false)
			await copier.copy()
			expect(results.count).toBe(1)
			expect(results.calls[0]?.[0].detail.text).toBe('Denied after activation')
			const error = results.calls[0]?.[0].detail.error
			expect(error).toBeInstanceOf(realm.DOMException)
			expect(error?.name).toBe('NotAllowedError')
			expect(error?.message).toBe(rejection.message)
			expect(error?.message).not.toBe('The clipboard needs a secure context')
			expect(root.querySelector('textarea')).toBeNull()
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('leaves the document untouched when the write rejects after transient activation ends', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc = '<pre>Denied after activation</pre><button>Keep focus</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'untouched document frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		const focusouts = createRecorder<readonly [FocusEvent]>()
		const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new realm.MutationObserver((records) => mutations.handler(records))
		try {
			frame.focus()
			expect(root.hasFocus()).toBe(true)
			const rejection: unknown = await realm.navigator.clipboard
				.writeText('Platform rejection probe')
				.catch((error: unknown) => error)
			expect(rejection).toBeInstanceOf(realm.DOMException)
			if (!(rejection instanceof realm.DOMException)) throw new Error('Missing platform rejection')
			await userEvent.click(frame)
			expect(realm.navigator.userActivation.isActive).toBe(true)
			realm.open('about:blank')?.close()
			expect(realm.navigator.userActivation.isActive).toBe(false)
			button.focus()
			button.addEventListener('focusout', focusouts.handler)
			observer.observe(root.body, { childList: true, subtree: true })
			await copier.copy()
			const records = [...mutations.calls.flatMap(([batch]) => batch), ...observer.takeRecords()]
			expect(records).toHaveLength(0)
			expect(focusouts.count).toBe(0)
			expect(results.count).toBe(1)
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.text).toBe('Denied after activation')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotAllowedError')
			expect(detail.error?.message).toBe(rejection.message)
			expect(detail.error?.message).not.toBe('The clipboard needs a secure context')
		} finally {
			observer.disconnect()
			button.removeEventListener('focusout', focusouts.handler)
			copier.destroy()
			frame.remove()
		}
	})

	it('copies without the clipboard API on a real click and reports refusal after activation ends', async () => {
		const frame = document.createElement('iframe')
		frame.style.border = '0'
		frame.srcdoc =
			'<pre id="copy-host">withheld text</pre><button commandfor="copy-host" command="--copy">Copy</button>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		// The harness has no insecure origin, so this frame alone lacks the platform clipboard.
		Object.defineProperty(realm.navigator, 'clipboard', { value: undefined, configurable: true })
		const host = requireValue(root.querySelector('pre'))
		const button = requireValue(root.querySelector('button'))
		const markup = root.documentElement.outerHTML
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		// No success feedback, so the markup reading isolates the selection path's own trace.
		const copier = createVeneerCopier(host, { duration: 0, on: { result: results.handler } })
		button.addEventListener('click', () => void copier.copy())
		const paste = document.createElement('textarea')
		paste.setAttribute('aria-label', 'Paste without clipboard API')
		document.body.append(paste)
		try {
			const point = readProtocolPoint(button, { x: 10, y: 10 })
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mousePressed',
				...point,
				button: 'left',
				buttons: 1,
				clickCount: 1,
			})
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...point,
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(results.count).toBe(1)
			expect(realm.navigator.userActivation.isActive).toBe(true)
			expect(results.calls[0]?.[0].detail).toEqual({ text: 'withheld text' })
			expect(root.documentElement.outerHTML).toBe(markup)
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('withheld text')
			realm.open('about:blank')?.close()
			expect(realm.navigator.userActivation.isActive).toBe(false)
			await copier.copy()
			expect(results.count).toBe(2)
			const detail = requireValue(results.calls[1]?.[0].detail)
			expect(detail.text).toBe('withheld text')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotSupportedError')
			expect(detail.error?.message).toBe('This browser does not support the clipboard API')
			expect(root.documentElement.outerHTML).toBe(markup)
			expect(frame.contentDocument).toBe(root)
		} finally {
			copier.destroy()
			paste.remove()
			frame.remove()
			await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
		}
	})

	it.each([
		['<pre>  Clipboard α\nsecond line  </pre>', 'Clipboard α\nsecond line'],
		['<input value="  input value  ">', '  input value  '],
		['<textarea>  textarea value\n  </textarea>', '  textarea value\n  '],
		['<div>   </div>', ''],
	])('copies the current text of %s and reads it by real paste', async (markup, expected) => {
		const root = render(`${markup}<textarea aria-label="Paste result"></textarea>`)
		document.body.append(root)
		const host = requireValue(root.firstElementChild)
		expect(host).toBeInstanceOf(HTMLElement)
		if (!(host instanceof HTMLElement)) throw new Error('Missing copy host')
		const paste = requireValue(
			root.querySelector<HTMLTextAreaElement>('[aria-label="Paste result"]'),
		)
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			await userEvent.click(paste)
			await copier.copy()
			expect(results.calls[0]?.[0].detail).toEqual({ text: expected })
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe(expected)
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('leaves the clipboard unchanged and emits no result when copy is prevented', async () => {
		const root = render('<pre>replacement</pre><textarea aria-label="Paste control"></textarea>')
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const paste = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, {
			on: { copy: (event) => event.preventDefault(), result: results.handler },
		})
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('preserved control')
			await copier.copy()
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('preserved control')
			expect(results.count).toBe(0)
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('reports a NotAllowedError DOMException without activation in an insecure context', async () => {
		const frame = document.createElement('iframe')
		frame.srcdoc = '<pre>Insecure copy</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'insecure copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		// The harness serves no insecure origin, so this frame alone reports an insecure context.
		Object.defineProperty(realm, 'isSecureContext', { value: false, configurable: true })
		const host = requireValue(root.querySelector('pre'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			expect(realm.isSecureContext).toBe(false)
			expect(realm.navigator.clipboard).toBeInstanceOf(realm.Clipboard)
			expect(realm.navigator.userActivation.isActive).toBe(false)
			await expect(copier.copy()).resolves.toBeUndefined()
			expect(results.count).toBe(1)
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.text).toBe('Insecure copy')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotAllowedError')
			expect(detail.error?.message).toBe('The clipboard needs a secure context')
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('reports a NotSupportedError DOMException without activation when a secure context has no clipboard API', async () => {
		const frame = document.createElement('iframe')
		frame.srcdoc = '<pre>Unsupported copy</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'unsupported copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		Object.defineProperty(realm.navigator, 'clipboard', { value: undefined, configurable: true })
		const host = requireValue(root.querySelector('pre'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			expect(realm.isSecureContext).toBe(true)
			expect(realm.navigator.userActivation.isActive).toBe(false)
			await expect(copier.copy()).resolves.toBeUndefined()
			expect(results.count).toBe(1)
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.text).toBe('Unsupported copy')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotSupportedError')
			expect(detail.error?.message).toBe('This browser does not support the clipboard API')
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('reports a real permission rejection without rejecting copy', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc = '<pre>withheld text</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'copy frame loads')
		document.body.append(frame)
		await loaded
		const host = requireValue(frame.contentDocument?.querySelector('pre'))
		const realm = requireValue(frame.contentDocument?.defaultView)
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(host, { on: { result: results.handler } })
		try {
			await expect(copier.copy()).resolves.toBeUndefined()
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.text).toBe('withheld text')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotAllowedError')
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('dispatches copy as cancelable and result as not cancelable', async () => {
		const frame = document.createElement('iframe')
		frame.srcdoc = '<pre>Cancelability</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'cancelability copy frame loads')
		document.body.append(frame)
		await loaded
		const root = requireValue(frame.contentDocument)
		const realm = requireValue(root.defaultView)
		// The harness serves no insecure origin, so this frame alone reports an insecure context.
		Object.defineProperty(realm, 'isSecureContext', { value: false, configurable: true })
		const host = requireValue(root.querySelector('pre'))
		const seen = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_COPIER_EVENTS))
			host.addEventListener(name, seen.handler)
		const heard = createRecorder<readonly [Event]>()
		const copier = createVeneerCopier(host, {
			on: { copy: heard.handler, result: heard.handler },
		})
		try {
			await copier.copy()
			expect(heard.calls.map(([{ type }]) => type)).toStrictEqual([
				VENEER_COPIER_EVENTS.copy,
				VENEER_COPIER_EVENTS.result,
			])
			const declared = [
				['copy', true],
				['result', false],
			] as const
			for (const [key, cancelable] of declared) {
				const events = seen.calls.filter(([event]) => event.type === VENEER_COPIER_EVENTS[key])
				expect(events.length).toBeGreaterThan(0)
				expect(events.map(([event]) => event.cancelable)).toEqual(events.map(() => cancelable))
			}
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('releases ownership and hooks and stays inert after destroy', async () => {
		const host = document.createElement('pre')
		const copies = createRecorder<readonly [VeneerCopierEventMap['copy']]>()
		const external = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_COPIER_EVENTS.copy, external.handler)
		const copier = createVeneerCopier(host, { on: { copy: copies.handler } })
		copier.destroy()
		copier.destroy()
		await copier.copy()
		expect(external.count).toBe(0)
		host.dispatchEvent(new CustomEvent(VENEER_COPIER_EVENTS.copy, { detail: { text: 'control' } }))
		expect(external.count).toBe(1)
		expect(copier.destroyed).toBe(true)
		expect(copies.count).toBe(0)
		expect(new VeneerRegistry(document).component(createVeneerCopierPlugin(), host)).toBeUndefined()
	})

	it('pastes a table as a sanitized table and as tab-separated text', async () => {
		const root = render(
			`<table class="table" id="lanes" style="color: red" data-vn-copier-format="text/html" onclick="return false">
				<thead><tr><th scope="col">Lane</th><th scope="col">Parcels</th></tr></thead>
				<tbody><tr><td colspan="2">Gdynia<script>globalThis.planted = true</script></td></tr></tbody>
			</table><button type="button">Copy</button><div contenteditable="true" role="textbox" aria-label="Pasted table"></div><textarea aria-label="Pasted text"></textarea>`,
		)
		const button = requireValue(root.querySelector('button'))
		const rich = requireValue(root.querySelector<HTMLElement>('[contenteditable]'))
		const plain = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(requireValue(root.querySelector('table')), {
			on: { result: results.handler },
		})
		try {
			expect(copier.format).toBeUndefined()
			await userEvent.click(button)
			await copier.copy(button)
			await userEvent.click(rich)
			await userEvent.keyboard('{Control>}v{/Control}')
			const table = requireValue(rich.querySelector('table'))
			expect(Array.from(table.rows, (row) => row.innerText.split('\t'))).toEqual([
				['Lane', 'Parcels'],
				['Gdynia'],
			])
			expect(requireValue(table.querySelector('td')).colSpan).toBe(2)
			expect(table.className).toBe('table')
			expect(
				['thead > tr > th[scope="col"]', 'tbody > tr > td'].map(
					(cells) => table.querySelectorAll(`:scope > ${cells}`).length,
				),
			).toStrictEqual([2, 1])
			expect(rich.querySelectorAll('[id], [style], [onclick], script')).toHaveLength(0)
			await userEvent.click(plain)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(plain.value).toBe('Lane\tParcels\nGdynia')
			expect(copier.format).toBe('text/html')
			expect(results.calls.map(([event]) => event.detail)).toEqual([
				{ text: 'Lane\tParcels\nGdynia', format: 'text/html' },
			])
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})
	it('pastes an image as a picture of its own size and as its alternative text', async () => {
		const drawing = encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16"><path fill="#c00" d="M0 0h24v16H0z"/></svg>',
		)
		const root = render(
			`<figure><img alt="DSP-2048" src="data:image/svg+xml,${drawing}"><figcaption>Dock label</figcaption></figure><button type="button">Copy</button><div contenteditable="true" role="textbox" aria-label="Pasted picture"></div><textarea aria-label="Pasted text"></textarea>`,
		)
		const button = requireValue(root.querySelector('button'))
		const rich = requireValue(root.querySelector<HTMLElement>('[contenteditable]'))
		const plain = requireValue(root.querySelector('textarea'))
		await requireValue(root.querySelector('img')).decode()
		const copier = createVeneerCopier(requireValue(root.querySelector('figure')), {
			format: 'image/png',
		})
		try {
			await userEvent.click(button)
			await copier.copy(button)
			await userEvent.click(rich)
			await userEvent.keyboard('{Control>}v{/Control}')
			await waitForCondition('the picture arrives', () => rich.querySelector('img') !== null)
			const image = requireValue(rich.querySelector('img'))
			await image.decode()
			expect([image.naturalWidth, image.naturalHeight]).toEqual([24, 16])
			await userEvent.click(plain)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(plain.value).toBe('DSP-2048')
			expect(copier.format).toBe('image/png')
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})
	it('writes the plain text of a picture that no canvas can hold and clears the format it reported', async () => {
		const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="WIDTH" height="1"></svg>'
		const [small, wide] = ['8', '70000'].map(
			(width) => `data:image/svg+xml,${encodeURIComponent(drawing.replace('WIDTH', width))}`,
		)
		const root = render(
			`<img alt="DSP-2048" src="${requireValue(small)}"><button type="button">Copy</button><textarea aria-label="Pasted text"></textarea>`,
		)
		const image = requireValue(root.querySelector('img'))
		const button = requireValue(root.querySelector('button'))
		const plain = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
		const copier = createVeneerCopier(image, {
			format: 'image/png',
			on: { result: results.handler },
		})
		try {
			await image.decode()
			await userEvent.click(button)
			await copier.copy(button)
			expect(copier.format).toBe('image/png')
			image.src = requireValue(wide)
			await waitForCondition('the wide picture loads', () => image.naturalWidth === 70_000)
			await copier.copy(button)
			expect(copier.format).toBeUndefined()
			expect(results.calls.map(([event]) => event.detail)).toEqual([
				{ text: 'DSP-2048', format: 'image/png' },
				{ text: 'DSP-2048' },
			])
			expect(button.textContent).toBe('Copied')
			await userEvent.click(plain)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(plain.value).toBe('DSP-2048')
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})
	it('leaves the clipboard unwritten when a copy observer destroys the component', async () => {
		const root = render(
			'<pre>replacement</pre><textarea aria-label="Paste after destroy"></textarea>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const paste = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_COPIER_EVENTS.result, results.handler)
		const copier = createVeneerCopier(host)
		host.addEventListener(VENEER_COPIER_EVENTS.copy, () => copier.destroy(), { once: true })
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('destroy control')
			await copier.copy()
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('destroy control')
			expect(copier.destroyed).toBe(true)
			expect(results.count).toBe(0)
		} finally {
			copier.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it.each([
		{ words: 'an output', call: 1, value: '' },
		{ words: 'the button', call: 2, value: 'Copied' },
	])(
		'leaves the button at rest when the describe call that words $words destroys the copier',
		async ({ call, value }) => {
			const root = render(
				'<pre id="ended-host">Dispatch note</pre><button id="ended-copy" class="btn btn-outline-secondary" command="--copy" commandfor="ended-host">Copy note</button><output for="ended-copy"></output>',
			)
			document.body.append(root)
			const host = requireValue(root.querySelector('pre'))
			const button = requireValue(root.querySelector('button'))
			const resting = button.outerHTML
			const described = createRecorder<readonly []>()
			const copier = createVeneerCopier(host, {
				describe: () => {
					described.handler()
					if (described.count === call) copier.destroy()
					return 'Copied'
				},
			})
			try {
				await userEvent.click(button)
				await copier.copy(button)
				expect(copier.destroyed).toBe(true)
				expect(copier.buttons.size).toBe(0)
				expect(button.outerHTML).toBe(resting)
				expect(described.count).toBe(call)
				expect(root.querySelector('output')?.value).toBe(value)
			} finally {
				copier.destroy()
				root.remove()
				await parkPointer()
			}
		},
	)

	it('suppresses the result of an in-flight write after destroy', async () => {
		const host = document.createElement('pre')
		host.textContent = 'pending copy'
		document.body.append(host)
		const results = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_COPIER_EVENTS.result, results.handler)
		const copier = createVeneerCopier(host)
		try {
			// A focused document without transient activation leaves the write pending, so the case
			// grants activation and focus by a real click whatever an earlier case left behind.
			await userEvent.click(host)
			expect(document.hasFocus()).toBe(true)
			expect(navigator.userActivation.isActive).toBe(true)
			const pending = copier.copy()
			copier.destroy()
			await pending
			expect(results.count).toBe(0)
			expect(
				new VeneerRegistry(document).component(createVeneerCopierPlugin(), host),
			).toBeUndefined()
		} finally {
			copier.destroy()
			host.remove()
			await parkPointer()
		}
	})

	it.each([false, true])(
		'rolls back copier hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('pre')
			host.textContent = 'Authored copy text'
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerCopierPlugin()
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerCopierInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerCopier(
							host,
							{
								...context,
								own: (component) => {
									context.own(component)
									owned.handler(component)
								},
								release: (component) => {
									context.release(component)
									released.handler(component.destroyed)
									if (throwing) throw cleanup
								},
							},
							{
								on: {
									get result(): never {
										throw failure
									},
								},
							},
						),
				)
				expect(result.success).toBe(false)
				if (result.success) throw new Error('Expected construction refusal')
				expect.soft(result.error).toBe(failure)
				expect.soft(requireValue(owned.calls[0]?.[0]).destroyed).toBe(true)
				expect.soft(released.calls).toEqual([[true]])
				expect.soft(registry.component(plugin, host)).toBeUndefined()
				expect(host.outerHTML).toBe(markup)
			} finally {
				for (const [component] of owned.calls) {
					attempt(() => component.destroy())
					context.release(component)
				}
				host.remove()
			}
		},
	)
})
