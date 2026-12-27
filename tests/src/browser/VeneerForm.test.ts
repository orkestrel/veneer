import type { FormSubmission } from '@orkestrel/form'
import type { PluginInterface, VeneerFormEventMap, VeneerFormInterface } from '@src/browser'
import { attempt, STRING_LIMIT } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	createAdapterFormDocument,
	createPortFormDocument,
	renderComboboxFixture,
} from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { readContrast, readPixels, readStyle, render } from '@orkestrel/test/browser'
import {
	VeneerForm,
	createVeneerCombobox,
	createVeneerComboboxPlugin,
	createVeneerForm,
	createVeneerFormPlugin,
	VeneerRegistry,
	VENEER_FORM_EVENTS,
} from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import stylesheet from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'

const CHANGED = ATTRIBUTE_NAMES.veneer.form.changed

describe('VeneerForm', () => {
	it('releases a binding destroyed reentrantly from its initial native render hook', () => {
		const root = render('<form><input name="title"></form>')
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const registry = new VeneerRegistry(document)
		const plugin: PluginInterface<VeneerFormInterface> = createVeneerFormPlugin(() => model, {
			binding: { on: { render: () => registry.component(plugin, host)?.destroy() } },
		})
		const adapter = plugin.create(host, registry)
		try {
			expect(adapter.destroyed).toBe(true)
			expect(adapter.binding.destroyed).toBe(true)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(model.status).toBe('editing')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('refuses a binding read from the initial native render hook with its family code', () => {
		const root = render('<form><input name="title"></form>')
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const registry = new VeneerRegistry(document)
		const reads = createRecorder<readonly [unknown]>()
		const plugin: PluginInterface<VeneerFormInterface> = createVeneerFormPlugin(() => model, {
			binding: {
				on: {
					render: () => reads.handler(attempt(() => registry.component(plugin, host)?.binding)),
				},
			},
		})
		const adapter = plugin.create(host, registry)
		try {
			expect(reads.calls).toEqual([
				[
					{
						success: false,
						error: expect.objectContaining({
							code: 'FORM_BINDING',
							message: 'The native form binding is initializing',
						}),
					},
				],
			])
			expect(adapter.destroyed).toBe(false)
			expect(adapter.binding.destroyed).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('emits render after each binding render, after its own projection, without a veto', async () => {
		const root = render(
			'<form><input class="form-control" name="title"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const model = createForm({
			fields: [{ name: 'title', control: 'text', rule: { required: true } }],
		})
		const native = createRecorder<readonly []>()
		const renders = createRecorder<readonly [Event]>()
		const projected: boolean[] = []
		host.addEventListener(VENEER_FORM_EVENTS.render, () =>
			projected.push(input.classList.contains('is-invalid')),
		)
		const adapter = createVeneerForm(host, model, {
			binding: { on: { render: native.handler } },
			on: { render: renders.handler },
			guarded: false,
		})
		try {
			expect([native.count, renders.count]).toEqual([1, 1])
			expect(renders.calls[0]?.[0]).toMatchObject({
				type: VENEER_FORM_EVENTS.render,
				detail: null,
				bubbles: true,
				cancelable: false,
			})
			input.dispatchEvent(new Event('change', { bubbles: true }))
			expect([native.count, renders.count]).toEqual([1, 1])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(native.count).toBeGreaterThan(1)
			expect(renders.count).toBe(native.count)
			expect(projected.at(-1)).toBe(true)
			model.fill('title', 'Dispatch')
			expect(renders.count).toBe(native.count)
			expect(input.value).toBe('Dispatch')
			expect(projected.at(-1)).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('acknowledges repeated saves only after persistence and retains edits made in flight', async () => {
		const root = render(
			'<form><input name="title"><button type="submit">Save</button><button type="reset">Reset</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const model = createAdapterFormDocument()
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		const clean = createRecorder<readonly [Event]>()
		const adapter = createVeneerForm(host, model, {
			binding: { on: { submit: receipts.handler } },
			on: { clean: clean.handler },
		})
		try {
			await userEvent.type(input, ' saved')
			const saved = input.value
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(receipts.count).toBe(1)
			expect(model.dirty).toBe(true)
			expect(clean.count).toBe(0)
			const receipt = requireValue(receipts.calls[0]?.[0])
			await userEvent.type(input, ' newer')
			expect(model.accept(receipt)).toBe(true)
			expect(model.baseline.title).toBe(saved)
			expect(model.dirty).toBe(true)
			expect(model.status).toBe('editing')
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(model.accept(requireValue(receipts.calls[1]?.[0]))).toBe(true)
			expect(model.dirty).toBe(false)
			expect(clean.count).toBe(1)
			await userEvent.type(input, ' unsaved')
			await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
			await waitForCondition('reset restores the acknowledged baseline', () => !model.dirty)
			expect(input.value).toBe(model.baseline.title)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('frees the departure of a dirty document that ended', async () => {
		const root = render('<form><input name="title"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const adapter = createVeneerForm(host, model)
		try {
			await userEvent.type(requireValue(host.querySelector('input')), ' revised')
			model.destroy()
			expect(model.status).not.toBe('editing')
			const departure = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(departure)
			expect(departure.defaultPrevented).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('guards dirty departure and releases only its binding when destroyed', async () => {
		const root = render('<form><input name="title"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const adapter = createVeneerForm(host, model)
		try {
			await userEvent.type(requireValue(host.querySelector('input')), ' revised')
			const dirty = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(dirty)
			expect(dirty.defaultPrevented).toBe(true)
			adapter.destroy()
			adapter.destroy()
			expect(adapter.binding.destroyed).toBe(true)
			expect(model.status).toBe('editing')
			const released = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(released)
			expect(released.defaultPrevented).toBe(false)
			model.fill('title', 'Still owned')
			expect(model.values.title).toBe('Still owned')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('projects touched validation feedback and restores authored presentation', async () => {
		const root = render(
			'<form><input name="title" class="form-control authored" aria-describedby="hint"><button type="submit">Save</button></form><small id="hint">Hint</small><div class="authored-feedback"></div><aside class="authored-summary"></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const feedback = requireValue(root.querySelector<HTMLElement>('.authored-feedback'))
		const summary = requireValue(root.querySelector('aside'))
		const style = document.createElement('style')
		style.textContent = stylesheet
		root.prepend(style)
		const model = createForm({
			fields: [{ name: 'title', control: 'text', rule: { required: true } }],
		})
		const adapter = createVeneerForm(host, model, {
			binding: { feedback: new Map([['title', feedback]]), summary },
			guarded: false,
		})
		try {
			expect(input.classList.contains('is-invalid')).toBe(false)
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(input.getAttribute('aria-invalid')).toBe('true')
			expect(input.classList.contains('is-invalid')).toBe(true)
			expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(false)
			expect(feedback.classList.contains('invalid-feedback')).toBe(true)
			expect(feedback.classList.contains('d-block')).toBe(true)
			expect(readStyle(feedback, 'display')).toBe('block')
			expect(summary.classList.contains('alert-danger')).toBe(true)
			expect(feedback.textContent?.length).toBeGreaterThan(0)
			// The summary's links take alert-link while the alert shows: an ordinary link color reads
			// under 4.5:1 on the danger alert.
			const links = Array.from(summary.querySelectorAll<HTMLElement>('[data-form-summary] a'))
			expect(links.length).toBeGreaterThan(0)
			for (const link of links) {
				expect(link.classList.contains('alert-link')).toBe(true)
				expect(readContrast(link)).toBeGreaterThanOrEqual(4.5)
			}
			await userEvent.type(input, 'Valid')
			expect(input.classList.contains('is-invalid')).toBe(false)
			expect(feedback.querySelector<HTMLElement>('[data-form-feedback]')?.hidden).toBe(true)
			expect(feedback.classList.contains('d-block')).toBe(false)
			expect(readStyle(feedback, 'display')).toBe('none')
			expect(summary.classList.contains('alert-danger')).toBe(false)
			for (const link of summary.querySelectorAll('[data-form-summary] a'))
				expect(link.classList.contains('alert-link')).toBe(false)
			const event = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
			input.classList.add('external')
			adapter.destroy()
			expect(input.className).toBe('form-control authored external')
			expect(input.getAttribute('aria-describedby')).toBe('hint')
			expect(feedback.className).toBe('authored-feedback')
			expect(summary.className).toBe('authored-summary')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('pads the summary alert evenly by clearing its list margin while the alert shows', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><button type="submit">Save</button></form><aside class="authored-summary"></aside><ul class="control"><li>Control</li></ul>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const summary = requireValue(root.querySelector('aside'))
		const control = requireValue(root.querySelector('ul.control'))
		const style = document.createElement('style')
		style.textContent = stylesheet
		root.prepend(style)
		const model = createForm({
			fields: [{ name: 'title', control: 'text', rule: { required: true } }],
		})
		const adapter = createVeneerForm(host, model, { binding: { summary }, guarded: false })
		try {
			// Control: the same sheet gives a bare list its bottom margin, so a zero below is the projection.
			expect(getComputedStyle(control).marginBottom).toBe('16px')
			await userEvent.click(requireValue(host.querySelector('button')))
			const list = requireValue(summary.querySelector<HTMLElement>('[data-form-summary]'))
			expect(list.hidden).toBe(false)
			expect(list.classList.contains('mb-0')).toBe(true)
			expect(getComputedStyle(list).marginBottom).toBe('0px')
			const padding = parseFloat(getComputedStyle(summary).paddingBottom)
			const border = parseFloat(getComputedStyle(summary).borderBottomWidth)
			const gap = summary.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom
			expect(gap).toBeCloseTo(padding + border, 1)
			await userEvent.type(input, 'Valid')
			for (const entry of summary.querySelectorAll('[data-form-summary]'))
				expect(entry.classList.contains('mb-0')).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('shows a heading authored in the summary only while the alert shows and restores it on teardown', async () => {
		const authored = 'alert-heading fs-6 d-flex align-items-center gap-2 d-none'
		const root = render(
			`<form><input name="title" class="form-control"><button type="submit">Save</button></form><aside class="authored-summary"><h2 class="${authored}">Check the form</h2><div><h3 class="nested d-none">Nested</h3></div></aside><h2 class="outside d-none">Outside</h2>`,
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const summary = requireValue(root.querySelector('aside'))
		const heading = requireValue(summary.querySelector<HTMLElement>(':scope > h2'))
		const nested = requireValue(summary.querySelector<HTMLElement>('h3'))
		const outside = requireValue(root.querySelector<HTMLElement>('h2.outside'))
		const style = document.createElement('style')
		style.textContent = stylesheet
		root.prepend(style)
		const model = createForm({
			fields: [{ name: 'title', control: 'text', rule: { required: true } }],
		})
		const adapter = createVeneerForm(host, model, { binding: { summary }, guarded: false })
		try {
			expect(getComputedStyle(heading).display).toBe('none')
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(summary.classList.contains('alert-danger')).toBe(true)
			expect(heading.classList.contains('d-none')).toBe(false)
			expect(getComputedStyle(heading).display).toBe('flex')
			// Controls: a heading nested deeper than a child and one outside the summary keep their authoring.
			expect(getComputedStyle(nested).display).toBe('none')
			expect(getComputedStyle(outside).display).toBe('none')
			await userEvent.type(input, 'Valid')
			expect(summary.classList.contains('alert-danger')).toBe(false)
			expect(getComputedStyle(heading).display).toBe('none')
			await userEvent.clear(input)
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(getComputedStyle(heading).display).toBe('flex')
			adapter.destroy()
			expect(heading.className).toBe(authored)
			expect(getComputedStyle(heading).display).toBe('none')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('binds declared inserted and external controls while ignoring foreign form controls', async () => {
		const root = render(
			'<form id="adapter-settings"><input name="title"></form><input name="note" form="adapter-settings"><form><input name="title"></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text' },
			],
		})
		const adapter = createVeneerForm(host, model)
		try {
			await userEvent.type(requireValue(root.querySelector('input[form]')), 'External')
			expect(model.values.note).toBe('External')
			await userEvent.type(requireValue(root.querySelector('form:last-child input')), 'Foreign')
			expect(model.values.title).toBe('Dispatch')
			const original = requireValue(host.querySelector('input'))
			original.remove()
			const replacement = document.createElement('input')
			replacement.name = 'title'
			host.append(replacement)
			await waitForCondition(
				'replacement projects retained state',
				() => replacement.value === 'Dispatch',
			)
			await userEvent.type(replacement, ' changed')
			expect(model.values.title).toBe('Dispatch changed')
			expect(model.baseline.title).toBe('Dispatch')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('forwards native read errors without adopting an oversized value', async () => {
		const root = render('<form><input name="title"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const errors = createRecorder<readonly [unknown]>()
		const model = createAdapterFormDocument()
		const notices = createRecorder<readonly [unknown]>()
		const adapter = createVeneerForm(host, model, {
			binding: { on: { error: errors.handler } },
			on: { error: ({ detail }) => notices.handler(detail.error) },
		})
		try {
			input.value = 'x'.repeat(STRING_LIMIT + 1)
			input.dispatchEvent(new Event('input', { bubbles: true }))
			expect(errors.count).toBeGreaterThan(0)
			expect(notices.calls).toStrictEqual(errors.calls)
			expect(model.values.title).toBe('Dispatch')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('honors canceled native submission and destruction inside a dirty notification', async () => {
		const root = render('<form><input name="title"><button type="submit">Save</button></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		host.addEventListener('submit', (event) => event.preventDefault())
		const adapter = createVeneerForm(host, model, { binding: { on: { submit: receipts.handler } } })
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(receipts.count).toBe(0)
			host.addEventListener(VENEER_FORM_EVENTS.dirty, () => adapter.destroy(), { once: true })
			await userEvent.type(requireValue(host.querySelector('input')), 'x')
			expect(adapter.destroyed).toBe(true)
			expect(adapter.binding.destroyed).toBe(true)
			expect(model.dirty).toBe(true)
			expect(model.status).toBe('editing')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('tracks a real text edit and its reversal with one notification per transition', async () => {
		const root = render('<form><input class="form-control" name="title" value="Dispatch"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const dirty = createRecorder<readonly [Event]>()
		const clean = createRecorder<readonly [Event]>()
		const sentinel = createVeneerForm(host, createAdapterFormDocument(), {
			on: { dirty: dirty.handler, clean: clean.handler },
		})
		try {
			expect(sentinel.document.dirty).toBe(false)
			await userEvent.type(input, ' plan')
			expect(sentinel.document.dirty).toBe(true)
			expect(dirty.count).toBe(1)
			expect(dirty.calls[0]?.[0]).toMatchObject({ type: VENEER_FORM_EVENTS.dirty, detail: null })
			await userEvent.keyboard('{Control>}a{/Control}Dispatch')
			expect(input.value).toBe('Dispatch')
			expect(sentinel.document.dirty).toBe(false)
			expect(clean.count).toBe(1)
			expect(clean.calls[0]?.[0]).toMatchObject({ type: VENEER_FORM_EVENTS.clean, detail: null })
			input.dispatchEvent(new Event('change', { bubbles: true }))
			expect(clean.count).toBe(1)
			console.info(
				'sentinel-text',
				JSON.stringify({ browser: navigator.userAgent, dirty: dirty.count, clean: clean.count }),
			)
		} finally {
			sentinel.destroy()
			root.remove()
		}
	})

	it('dispatches every form event with the cancelability its event map declares', () => {
		const root = render('<form><input class="form-control" name="title" value="Dispatch"></form>')
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const model = createAdapterFormDocument()
		const declared: ReadonlyArray<readonly [keyof VeneerFormEventMap, boolean]> = [
			['dirty', false],
			['clean', false],
			['render', false],
			['error', false],
		]
		const seen = new Map<string, boolean>()
		for (const [name] of declared)
			host.addEventListener(VENEER_FORM_EVENTS[name], (event) =>
				seen.set(event.type, event.cancelable),
			)
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			model.fill('title', 'Other')
			model.fill('title', 'Dispatch')
			input.value = 'x'.repeat(STRING_LIMIT + 1)
			input.dispatchEvent(new Event('input', { bubbles: true }))
			for (const [name, cancelable] of declared)
				expect([name, seen.get(VENEER_FORM_EVENTS[name])]).toEqual([name, cancelable])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('binds checkboxes, radio groups, selects, multiple selects, and textareas through real input', async () => {
		const root = render(
			'<form><input type="checkbox" name="notify"><input type="checkbox" name="days" value="Monday" checked><input type="checkbox" name="days" value="Tuesday"><input type="radio" name="route" value="road" checked><input type="radio" name="route" value="sea"><select name="service"><option>Standard</option><option>Express</option></select><select name="ports" multiple><option selected>Rotterdam</option><option>Oslo</option></select><textarea name="note">Ready</textarea><button type="reset">Reset</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const sentinel = createVeneerForm(
			host,
			createForm({
				fields: [
					{ name: 'notify', control: 'confirm' },
					{
						name: 'days',
						control: 'checkbox',
						choices: [
							{ value: 'Monday', label: 'Monday' },
							{ value: 'Tuesday', label: 'Tuesday' },
						],
						default: ['Monday'],
					},
					{
						name: 'route',
						control: 'select',
						choices: [
							{ value: 'road', label: 'Road' },
							{ value: 'sea', label: 'Sea' },
						],
						default: 'road',
					},
					{
						name: 'service',
						control: 'select',
						choices: [
							{ value: 'Standard', label: 'Standard' },
							{ value: 'Express', label: 'Express' },
						],
						default: 'Standard',
					},
					{
						name: 'ports',
						control: 'checkbox',
						choices: [
							{ value: 'Rotterdam', label: 'Rotterdam' },
							{ value: 'Oslo', label: 'Oslo' },
						],
						default: ['Rotterdam'],
					},
					{ name: 'note', control: 'editor', default: 'Ready' },
				],
			}),
		)
		try {
			for (const { selector, typed } of [
				{ selector: 'input[name="notify"]', typed: [] },
				{ selector: 'input[value="Tuesday"]', typed: [] },
				{ selector: 'input[value="sea"]', typed: [] },
				{ selector: 'select[name="service"]', typed: ['{ArrowDown}{Enter}'] },
				{ selector: 'select[name="ports"]', typed: ['{ArrowDown}{Enter}'] },
				{ selector: 'textarea', typed: [' revised'] },
			]) {
				const control = requireValue(host.querySelector(selector))
				await userEvent.click(control)
				for (const keys of typed) await userEvent.keyboard(keys)
				expect(sentinel.document.dirty).toBe(true)
				await userEvent.click(requireValue(host.querySelector('button')))
				await waitForCondition(
					'reset restores the document baseline',
					() => !sentinel.document.dirty,
				)
				console.info(
					'sentinel-control',
					JSON.stringify({
						browser: navigator.userAgent,
						control: selector,
						dirty: true,
						reset: false,
					}),
				)
			}
		} finally {
			sentinel.destroy()
			root.remove()
		}
	})

	it('restores the acknowledged baseline synchronously and respects prior reset prevention', async () => {
		const root = render(
			'<form><input name="title" value="Dispatch"><button type="reset">Reset</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const readings: string[] = []
		const sentinel = createVeneerForm(host, createAdapterFormDocument(), {
			on: { clean: () => readings.push(input.value) },
		})
		try {
			await userEvent.type(input, ' changed')
			const edited = input.value
			host.addEventListener('reset', () => readings.push(input.value), { once: true })
			await userEvent.click(requireValue(host.querySelector('button')))
			await waitForCondition('clean follows reset', () => readings.length === 2)
			expect(edited).not.toBe('Dispatch')
			expect(readings).toEqual(['Dispatch', 'Dispatch'])
			await userEvent.type(input, ' kept')
			const retained = input.value
			host.addEventListener('reset', (event) => event.preventDefault(), {
				once: true,
				capture: true,
			})
			await userEvent.click(requireValue(host.querySelector('button')))
			await waitForDelay()
			expect(sentinel.document.dirty).toBe(true)
			expect(input.value).toBe(retained)
			host.reset()
			host.addEventListener('reset', (event) => event.preventDefault(), {
				once: true,
				capture: true,
			})
			host.reset()
			await waitForCondition('script reset reads clean', () => !sentinel.document.dirty)
			expect(readings).toHaveLength(3)
			await userEvent.type(input, ' pending')
			sentinel.destroy()
			host.reset()
			await waitForDelay()
			expect(readings).toHaveLength(3)
		} finally {
			sentinel.destroy()
			root.remove()
		}
	})

	it('reads no submit event from the native submit method and requires an explicit acknowledgement', async () => {
		const root = render(
			'<form><input name="title" value="Dispatch"></form><iframe title="Native submission destination"></iframe>',
		)
		const host = requireValue(root.querySelector('form'))
		const frame = requireValue(root.querySelector('iframe'))
		frame.name = crypto.randomUUID()
		host.target = frame.name
		host.action = '/tests/fixtures/bootstrap/pass.json'
		document.body.append(root)
		const submits = createRecorder<readonly [Event]>()
		const entries = createRecorder<readonly [FormDataEvent]>()
		host.addEventListener('formdata', entries.handler)
		const sentinel = createVeneerForm(host, createAdapterFormDocument())
		host.addEventListener('submit', submits.handler)
		try {
			await userEvent.type(requireValue(host.querySelector('input')), 'saved')
			expect(entries.count).toBe(0)
			host.submit()
			expect(entries.count).toBe(1)
			expect(entries.calls[0]?.[0].formData.get('title')).toBe(host.querySelector('input')?.value)
			expect(submits.count).toBe(0)
			expect(sentinel.document.dirty).toBe(true)
			const departure = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(departure)
			expect(departure.defaultPrevented).toBe(true)
			const prepared = sentinel.document.prepare()
			if (!prepared.success) throw new Error('Expected a valid native submission')
			sentinel.document.accept(prepared.value)
			expect(sentinel.document.dirty).toBe(false)
			expect(entries.count).toBe(1)
			console.info(
				'sentinel-native-submit',
				JSON.stringify({
					browser: navigator.userAgent,
					entries: entries.count,
					submits: submits.count,
					dirtyBeforeClean: true,
					dirtyAfterClean: sentinel.document.dirty,
				}),
			)
		} finally {
			sentinel.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'rolls back form hook getters and preserves the error when cleanup throws: %s',
		(throwing) => {
			const host = document.createElement('form')
			host.innerHTML = '<input name="title">'
			const model = createAdapterFormDocument()
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerFormPlugin(() => model)
			const context = registry.context(plugin)
			const owned = createRecorder<readonly [VeneerFormInterface]>()
			const released = createRecorder<readonly [boolean]>()
			const failure = new Error('Hook getter failed')
			const cleanup = new Error('Release failed')
			const markup = host.outerHTML
			try {
				const result = attempt(
					() =>
						new VeneerForm(
							host,
							model,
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
							registry.context(createVeneerComboboxPlugin()),
							{
								on: {
									get render(): never {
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
				expect(model.status).toBe('editing')
			} finally {
				for (const [component] of owned.calls) {
					attempt(() => component.destroy())
					context.release(component)
				}
				model.destroy()
				host.remove()
			}
		},
	)

	it('reserves one line of feedback height at rest so the content after a field keeps its top through an invalid blur and its repair, beside a form that reserves nothing, and restores authored classes', async () => {
		// Each pass builds the same form, once with the option and once without, and reads the content after
		// the field at rest, after an invalid blur, and after the repair.
		const readings: Array<{
			readonly reserve: boolean
			readonly classes: readonly boolean[]
			readonly display: string
			readonly rest: number
			readonly blurred: number
			readonly repaired: number
			readonly hostHeight: number
			readonly restHeight: number
			readonly margin: number
			readonly restored: string
		}> = []
		for (const reserve of [true, false]) {
			const root = render(
				'<form><input name="title" class="form-control" aria-label="Title"><div class="authored-feedback"></div><output class="after">Status</output></form>',
			)
			document.body.append(root)
			const style = document.createElement('style')
			style.textContent = stylesheet + styles
			root.prepend(style)
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const feedback = requireValue(host.querySelector<HTMLElement>('.authored-feedback'))
			const after = requireValue(host.querySelector<HTMLElement>('.after'))
			const model = createForm({
				fields: [{ name: 'title', control: 'text', rule: { required: true } }],
			})
			const adapter = createVeneerForm(host, model, {
				binding: { feedback: new Map([['title', feedback]]) },
				guarded: false,
				reserved: reserve,
			})
			try {
				const rest = after.getBoundingClientRect().top - host.getBoundingClientRect().top
				const restHeight = feedback.getBoundingClientRect().height
				const classes = [
					feedback.classList.contains('d-block'),
					feedback.classList.contains('min-lh-1'),
				]
				const display = readStyle(feedback, 'display')
				await userEvent.click(input)
				await userEvent.tab()
				await waitForCondition('the field refuses the blur', () =>
					input.classList.contains('is-invalid'),
				)
				const blurred = after.getBoundingClientRect().top - host.getBoundingClientRect().top
				const hostHeight = feedback.getBoundingClientRect().height
				const margin = readPixels(feedback, 'margin-top')
				await userEvent.type(input, 'Valid')
				await waitForCondition(
					'the field accepts the repair',
					() => !input.classList.contains('is-invalid'),
				)
				const repaired = after.getBoundingClientRect().top - host.getBoundingClientRect().top
				adapter.destroy()
				readings.push({
					reserve,
					classes,
					display,
					rest,
					blurred,
					repaired,
					hostHeight,
					restHeight,
					margin,
					restored: feedback.className,
				})
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		const [reserved, bare] = readings
		// At rest a reserved host is a block one line tall, and a bare host takes no space.
		expect(reserved?.classes).toEqual([true, true])
		expect(reserved?.display).toBe('block')
		expect(bare?.classes).toEqual([false, false])
		expect(bare?.display).toBe('none')
		// The reservation equals the shown line, so the content after the field never moves.
		expect(reserved?.restHeight).toBeCloseTo(requireValue(reserved).hostHeight, 1)
		expect(reserved?.blurred).toBeCloseTo(requireValue(reserved).rest, 1)
		expect(reserved?.repaired).toBeCloseTo(requireValue(reserved).rest, 1)
		// Control: without the option the same content moves by the host's height and its margin, and
		// returns when the repair hides the message.
		expect(requireValue(bare).blurred - requireValue(bare).rest).toBeCloseTo(
			requireValue(bare).hostHeight + requireValue(bare).margin,
			1,
		)
		expect(bare?.repaired).toBeCloseTo(requireValue(bare).rest, 1)
		expect(readings.map(({ restored }) => restored)).toEqual([
			'authored-feedback',
			'authored-feedback',
		])
	})

	it('marks a typed field changed while an untouched sibling stays clean, and clears the mark when a value returns to its saved value', async () => {
		const root = render(
			'<form><input class="form-control" name="title"><input class="form-control" name="note"><input class="form-control" type="number" step="any" name="price"></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const [title, note, price] = Array.from(host.querySelectorAll('input'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text', default: 'Ready' },
				{ name: 'price', control: 'number', default: 1.5 },
			],
		})
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			expect([title, note, price].map((control) => control?.hasAttribute(CHANGED))).toEqual([
				false,
				false,
				false,
			])
			await userEvent.type(requireValue(title), 'x')
			expect(model.values.title).toBe('Dispatchx')
			expect([title, note, price].map((control) => control?.hasAttribute(CHANGED))).toEqual([
				true,
				false,
				false,
			])
			expect(title?.getAttribute(CHANGED)).toBe('')
			// A, then B, then A again: the mark follows the value, not the history.
			await userEvent.keyboard('{Control>}a{/Control}Dispatch')
			expect(model.values.title).toBe('Dispatch')
			expect(title?.hasAttribute(CHANGED)).toBe(false)
			requireValue(price).focus()
			await userEvent.keyboard('{Control>}a{/Control}2')
			expect(price?.hasAttribute(CHANGED)).toBe(true)
			// A number typed as 1.50 parses to the saved 1.5, so it is no change.
			await userEvent.keyboard('{Control>}a{/Control}1.50')
			expect(model.values.price).toBe(1.5)
			expect([title, note, price].map((control) => control?.hasAttribute(CHANGED))).toEqual([
				false,
				false,
				false,
			])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('clears the changed mark on acceptance in the submit hook and later, on clear, and on native reset', async () => {
		const root = render(
			'<form><input name="title"><input name="note"><button type="submit">Save</button><button type="reset">Reset</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const save = requireValue(host.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text', default: 'Ready' },
			],
		})
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		const immediate = { accept: true }
		const adapter = createVeneerForm(host, model, {
			binding: {
				on: {
					submit: (submission, submitter) => {
						receipts.handler(submission, submitter)
						if (immediate.accept) model.accept(submission)
					},
				},
			},
			guarded: false,
		})
		try {
			await userEvent.type(title, ' one')
			expect(title.hasAttribute(CHANGED)).toBe(true)
			await userEvent.click(save)
			await waitForDelay()
			expect(model.baseline.title).toBe('Dispatch one')
			expect(title.hasAttribute(CHANGED)).toBe(false)
			immediate.accept = false
			await userEvent.type(title, ' two')
			await userEvent.click(save)
			await waitForDelay()
			expect(receipts.count).toBe(2)
			expect(title.hasAttribute(CHANGED)).toBe(true)
			expect(model.accept(requireValue(receipts.calls[1]?.[0]))).toBe(true)
			await waitForDelay()
			expect(title.hasAttribute(CHANGED)).toBe(false)
			await userEvent.type(title, ' three')
			expect(title.hasAttribute(CHANGED)).toBe(true)
			model.clear()
			await waitForDelay()
			expect(title.value).toBe('Dispatch one two')
			expect(title.hasAttribute(CHANGED)).toBe(false)
			await userEvent.type(title, ' four')
			expect(title.hasAttribute(CHANGED)).toBe(true)
			await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
			await waitForCondition('reset restores the saved title', () => !model.dirty)
			await waitForDelay()
			expect(title.value).toBe('Dispatch one two')
			expect(title.hasAttribute(CHANGED)).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the changed mark after an aborted receipt, through disable and enable, after a held receipt accepted behind a later edit, and on a list whose authored reset differs from its saved value', async () => {
		const root = render(
			'<form><input name="title"><select name="to" multiple><option selected>ada@harbor.test</option></select><button type="submit">Save</button><button type="reset">Reset</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const list = requireValue(host.querySelector('select'))
		const save = requireValue(host.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'to', control: 'list', default: ['ada@harbor.test'] },
			],
		})
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		const adapter = createVeneerForm(host, model, {
			binding: { on: { submit: receipts.handler } },
			guarded: false,
		})
		try {
			await userEvent.type(title, ' one')
			await userEvent.click(save)
			expect(model.abort(requireValue(receipts.calls[0]?.[0]))).toBe(true)
			await waitForDelay()
			expect(model.baseline.title).toBe('Dispatch')
			expect(title.hasAttribute(CHANGED)).toBe(true)
			model.disable('title')
			await waitForDelay()
			expect([title.disabled, title.hasAttribute(CHANGED)]).toEqual([true, true])
			model.enable('title')
			await waitForDelay()
			expect([title.disabled, title.hasAttribute(CHANGED)]).toEqual([false, true])
			await userEvent.click(save)
			await userEvent.type(title, ' two')
			expect(model.accept(requireValue(receipts.calls[1]?.[0]))).toBe(true)
			await waitForDelay()
			expect([model.baseline.title, model.values.title]).toEqual([
				'Dispatch one',
				'Dispatch one two',
			])
			expect(title.hasAttribute(CHANGED)).toBe(true)
			// The list is saved with a second entry, so its authored selection no longer equals the saved one.
			model.fill('to', ['ada@harbor.test', 'bo@harbor.test'])
			await waitForDelay()
			expect(list.hasAttribute(CHANGED)).toBe(true)
			const prepared = model.prepare()
			if (!prepared.success) throw new Error('Expected a valid preparation')
			expect(model.accept(prepared.value)).toBe(true)
			await waitForDelay()
			expect([title.hasAttribute(CHANGED), list.hasAttribute(CHANGED)]).toEqual([false, false])
			// Native reset restores the list's authored selection, which differs from the saved list, so the
			// list stays changed and dirty while the text field returns to its saved value.
			await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
			await waitForCondition('reset restores the authored list', () => list.options.length === 1)
			await waitForDelay()
			expect(model.values.to).toEqual(['ada@harbor.test'])
			expect(model.baseline.to).toEqual(['ada@harbor.test', 'bo@harbor.test'])
			expect(model.dirty).toBe(true)
			expect([title.hasAttribute(CHANGED), list.hasAttribute(CHANGED)]).toEqual([false, true])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('marks every member of a changed checkbox or radio group and a changed multiple select, and leaves an untouched multiple select clean', async () => {
		const root = render(
			'<form><input type="checkbox" name="days" value="Monday" checked><input type="checkbox" name="days" value="Tuesday"><input type="radio" name="route" value="road" checked><input type="radio" name="route" value="sea"><select name="ports" multiple><option selected>Rotterdam</option><option>Oslo</option></select><select name="extras" multiple><option>Pallet</option><option>Crate</option></select></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createForm({
			fields: [
				{
					name: 'days',
					control: 'checkbox',
					choices: [
						{ value: 'Monday', label: 'Monday' },
						{ value: 'Tuesday', label: 'Tuesday' },
					],
					default: ['Monday'],
				},
				{
					name: 'route',
					control: 'select',
					choices: [
						{ value: 'road', label: 'Road' },
						{ value: 'sea', label: 'Sea' },
					],
					default: 'road',
				},
				{
					name: 'ports',
					control: 'checkbox',
					choices: [
						{ value: 'Rotterdam', label: 'Rotterdam' },
						{ value: 'Oslo', label: 'Oslo' },
					],
					default: ['Rotterdam'],
				},
				{
					name: 'extras',
					control: 'checkbox',
					choices: [
						{ value: 'Pallet', label: 'Pallet' },
						{ value: 'Crate', label: 'Crate' },
					],
				},
			],
		})
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			await userEvent.click(requireValue(host.querySelector('input[value="Tuesday"]')))
			await userEvent.click(requireValue(host.querySelector('input[value="sea"]')))
			await userEvent.selectOptions(requireValue(host.querySelector('select[name="ports"]')), [
				'Rotterdam',
				'Oslo',
			])
			expect(model.values.ports).toEqual(['Rotterdam', 'Oslo'])
			const marks = Array.from(
				host.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
				(control) => [control.name, control.value, control.hasAttribute(CHANGED)],
			)
			expect(marks).toEqual([
				['days', 'Monday', true],
				['days', 'Tuesday', true],
				['route', 'road', true],
				['route', 'sea', true],
				['ports', 'Rotterdam', true],
				['extras', '', false],
			])
			// The untouched multiple select reads as an empty list against a saved value that holds no
			// answer, which the form counts as no change.
			expect(model.values.extras).toEqual([])
			expect(Object.hasOwn(model.baseline, 'extras')).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('marks a control drawn after a change on the next render', async () => {
		const root = render('<form><input name="title"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text', default: 'Ready' },
			],
		})
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			model.fill('note', 'Changed')
			const note = document.createElement('input')
			note.name = 'note'
			host.append(note)
			await waitForCondition(
				'the drawn control projects the changed note',
				() => note.value === 'Changed',
			)
			await waitForDelay()
			expect(note.hasAttribute(CHANGED)).toBe(true)
			expect(requireValue(host.querySelector('input[name="title"]')).hasAttribute(CHANGED)).toBe(
				false,
			)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('writes the changed mark only when it moves, so renders leave an untouched control and a control that stays changed unwritten', async () => {
		const root = render('<form><input name="title"><input name="note"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text', default: 'Ready' },
			],
		})
		const renders = createRecorder<readonly [Event]>()
		const adapter = createVeneerForm(host, model, {
			guarded: false,
			on: { render: renders.handler },
		})
		// Each record names the control and the attribute's value before the write.
		const writes: string[] = []
		const observer = new MutationObserver((records) => {
			for (const record of records)
				writes.push(
					`${record.target instanceof HTMLInputElement ? record.target.name : ''}:${String(record.oldValue)}`,
				)
		})
		observer.observe(host, { subtree: true, attributeFilter: [CHANGED], attributeOldValue: true })
		try {
			await userEvent.type(title, 'x')
			await waitForDelay()
			expect.soft(writes, 'the first change adds the mark once').toEqual(['title:null'])
			writes.length = 0
			const before = renders.count
			await userEvent.type(title, ' more')
			await waitForDelay()
			expect(renders.count).toBeGreaterThan(before)
			expect([title.hasAttribute(CHANGED), model.dirty]).toEqual([true, true])
			expect
				.soft(writes, 'renders that keep the title changed and the note untouched write nothing')
				.toEqual([])
		} finally {
			observer.disconnect()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('removes a projected changed mark on destroy and restores an authored one', async () => {
		const root = render(`<form><input name="title"><input name="note" ${CHANGED}></form>`)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const note = requireValue(host.querySelector<HTMLInputElement>('input[name="note"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', default: 'Dispatch' },
				{ name: 'note', control: 'text', default: 'Ready' },
			],
		})
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			// The adapter owns the mark while it is bound, so an unchanged field loses an authored one.
			expect(note.hasAttribute(CHANGED)).toBe(false)
			await userEvent.type(title, ' revised')
			expect(title.hasAttribute(CHANGED)).toBe(true)
			adapter.destroy()
			expect(title.hasAttribute(CHANGED)).toBe(false)
			expect(note.getAttribute(CHANGED)).toBe('')
			expect(model.values.title).toBe('Dispatch revised')
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('marks a changed invalid control with both is-invalid and the changed mark', async () => {
		const root = render(
			'<form><input class="form-control" name="title"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector('input'))
		const model = createForm({
			fields: [{ name: 'title', control: 'text', default: 'Dispatch', rule: { required: true } }],
		})
		const adapter = createVeneerForm(host, model, { guarded: false })
		try {
			await userEvent.click(title)
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			await userEvent.click(requireValue(host.querySelector('button')))
			await waitForCondition('the field refuses the empty title', () =>
				title.classList.contains('is-invalid'),
			)
			expect(title.getAttribute('aria-invalid')).toBe('true')
			expect(title.hasAttribute(CHANGED)).toBe(true)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it.each(['form-first', 'combobox-first'] as const)(
		'counts a required combobox one time in the summary, the feedback, the touches, and the receipt, %s',
		(order) => {
			const fixture = renderComboboxFixture({ form: true, required: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const summary = document.createElement('aside')
			fixture.root.after(summary)
			const model = createPortFormDocument({ required: true })
			const touches = createRecorder<readonly [string]>()
			model.emitter.on('touch', touches.handler)
			const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, model, {
				binding: { summary, on: { submit: receipts.handler } },
				guarded: false,
			})
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				expect([fixture.input.required, fixture.input.validity.valueMissing]).toEqual([true, true])
				form.requestSubmit()
				expect(document.activeElement).toBe(fixture.input)
				expect(
					Array.from(summary.querySelectorAll('li'), ({ textContent }) => textContent),
				).toEqual(['Destination port: This field is required'])
				expect(form.querySelectorAll('[data-form-feedback="port"]')).toHaveLength(1)
				expect(touches.calls).toEqual([['port'], ['note']])
				const [option] = fixture.listbox.querySelectorAll<HTMLElement>('[data-vn-value="riga"]')
				expect(combobox.select(requireValue(option))).toBe(true)
				form.requestSubmit()
				expect(summary.querySelectorAll('li')).toHaveLength(0)
				expect(receipts.calls.map(([receipt]) => receipt.values)).toEqual([{ port: 'riga' }])
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
				summary.remove()
			}
		},
	)

	it("refreshes a live combobox before the caller's write hook, routes the hook's throw to the binding error, and keeps an authored presentation", () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const presenter = document.createElement('button')
		presenter.type = 'button'
		presenter.textContent = 'Port'
		document.body.append(presenter)
		const model = createPortFormDocument({ required: true })
		const writes = createRecorder<readonly [HTMLElement, string]>()
		const errors = createRecorder<readonly [unknown, PropertyKey]>()
		const failure = new Error('Write hook failed')
		const combobox = createVeneerCombobox(fixture.host)
		const adapter = createVeneerForm(form, model, {
			guarded: false,
			binding: {
				presentations: new Map([[fixture.control, presenter]]),
				error: errors.handler,
				on: {
					write: (control) => {
						writes.handler(control, fixture.input.value)
						throw failure
					},
				},
			},
		})
		try {
			model.fill('port', 'riga')
			expect(writes.calls).toEqual([[fixture.control, 'Rīga']])
			expect(errors.calls).toEqual([[failure, 'write']])
			expect(fixture.input.value).toBe('Rīga')
			model.fill('port', undefined)
			fixture.next.focus()
			form.requestSubmit()
			expect(document.activeElement).toBe(presenter)
			expect(presenter.getAttribute('aria-invalid')).toBe('true')
		} finally {
			combobox.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
			presenter.remove()
		}
	})

	it('holds the summary hidden on blur faults, reveals it on refused submit, and hides it when the list empties', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><input name="note" class="form-control"><button type="submit">Save</button></form>' +
				'<aside class="authored-summary"><h2 class="d-none">Check the form</h2></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const note = requireValue(host.querySelector<HTMLInputElement>('input[name="note"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const heading = requireValue(summary.querySelector<HTMLElement>('h2'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text' },
			],
		})
		const adapter = createVeneerForm(host, model, { binding: { summary }, guarded: false })
		try {
			expect(summary.hidden).toBe(true)
			await userEvent.click(title)
			await userEvent.click(note)
			expect([
				title.classList.contains('is-invalid'),
				summary.hidden,
				summary.classList.contains('alert-danger'),
				heading.classList.contains('d-none'),
			]).toStrictEqual([true, true, false, true])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect([
				summary.hidden,
				summary.classList.contains('alert-danger'),
				heading.classList.contains('d-none'),
			]).toStrictEqual([false, true, false])
			await userEvent.type(title, 'Dispatch')
			expect([
				summary.hidden,
				summary.classList.contains('alert-danger'),
				heading.classList.contains('d-none'),
			]).toStrictEqual([true, false, true])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the summary hidden on a later blur fault after the list empties', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><input name="note" class="form-control"><button type="submit">Save</button></form><aside></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const note = requireValue(host.querySelector<HTMLInputElement>('input[name="note"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text' },
			],
		})
		const adapter = createVeneerForm(host, model, { binding: { summary }, guarded: false })
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(summary.hidden).toBe(false)
			await userEvent.type(title, 'Dispatch')
			expect(summary.hidden).toBe(true)
			await userEvent.clear(title)
			await userEvent.click(note)
			expect([title.classList.contains('is-invalid'), summary.hidden]).toStrictEqual([true, true])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(summary.hidden).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('opens the summary for a server refusal after the submit task, keeps it hidden on abort or duplicate submit, and clears on accept', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><button type="submit">Save</button></form><aside></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const model = createForm({
			fields: [{ name: 'title', control: 'text', default: 'Dispatch', rule: { required: true } }],
		})
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		const errors = createRecorder<readonly [unknown]>()
		const adapter = createVeneerForm(host, model, {
			binding: { summary, on: { submit: receipts.handler, error: errors.handler } },
			guarded: false,
		})
		try {
			// Submit 1: in flight; duplicate second submit must not open summary.
			await userEvent.click(requireValue(host.querySelector('button')))
			expect([receipts.count, summary.hidden]).toStrictEqual([1, true])
			await userEvent.click(requireValue(host.querySelector('button')))
			expect([errors.count, summary.hidden]).toStrictEqual([1, true])
			// Server refusal settling after the submit task (invalidate with receipt, then abort).
			await waitForDelay()
			const first = requireValue(receipts.calls[0]?.[0])
			model.invalidate('title', 'Already registered.', first)
			model.abort(first)
			expect([summary.hidden, summary.classList.contains('alert-danger')]).toStrictEqual([
				false,
				true,
			])
			await userEvent.type(title, ' 2')
			expect(summary.hidden).toBe(true)
			// Submit 2: plain abort (Cancel) keeps summary hidden.
			await userEvent.click(requireValue(host.querySelector('button')))
			const second = requireValue(receipts.calls[1]?.[0])
			await waitForDelay()
			model.abort(second)
			expect(summary.hidden).toBe(true)
			// Submit 3: abort followed synchronously by invalidate (Access.ts pattern) opens summary.
			await userEvent.click(requireValue(host.querySelector('button')))
			const third = requireValue(receipts.calls[2]?.[0])
			await waitForDelay()
			model.abort(third)
			model.invalidate('title', 'Refused by server.')
			expect([summary.hidden, summary.classList.contains('alert-danger')]).toStrictEqual([
				false,
				true,
			])
			await userEvent.type(title, ' 3')
			expect(summary.hidden).toBe(true)
			// Submit 4: accept clears and keeps summary hidden.
			await userEvent.click(requireValue(host.querySelector('button')))
			const fourth = requireValue(receipts.calls[3]?.[0])
			await waitForDelay()
			model.accept(fourth)
			expect(summary.hidden).toBe(true)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the summary hidden during deferred blur and opens it on a deferred refused submit', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><button type="button" data-other>Other</button><button type="submit">Save</button></form><aside></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const other = requireValue(host.querySelector<HTMLButtonElement>('[data-other]'))
		const submit = requireValue(host.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const model = createForm({
			fields: [{ name: 'title', control: 'text', rule: { required: true } }],
		})
		const adapter = createVeneerForm(host, model, {
			binding: { summary, defer: true },
			guarded: false,
		})
		try {
			await userEvent.click(title)
			await userEvent.click(other)
			expect([title.classList.contains('is-invalid'), summary.hidden]).toStrictEqual([true, true])
			await userEvent.click(title)
			await userEvent.click(submit)
			expect([summary.hidden, summary.classList.contains('alert-danger')]).toStrictEqual([
				false,
				true,
			])
			await userEvent.type(title, 'Dispatch')
			expect(summary.hidden).toBe(true)
			await userEvent.click(submit)
			expect(summary.hidden).toBe(true)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('hides the summary and clears refusal state on document clear and native reset', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><input name="note" class="form-control"><button type="submit">Save</button><button type="reset">Reset</button></form><aside></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const note = requireValue(host.querySelector<HTMLInputElement>('input[name="note"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text' },
			],
		})
		const adapter = createVeneerForm(host, model, { binding: { summary }, guarded: false })
		try {
			await userEvent.click(requireValue(host.querySelector('button[type="submit"]')))
			expect(summary.hidden).toBe(false)
			model.clear()
			expect(summary.hidden).toBe(true)
			await userEvent.click(title)
			await userEvent.click(note)
			expect([title.classList.contains('is-invalid'), summary.hidden]).toStrictEqual([true, true])
			await userEvent.click(requireValue(host.querySelector('button[type="submit"]')))
			expect(summary.hidden).toBe(false)
			await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
			expect(summary.hidden).toBe(true)
			await userEvent.click(title)
			await userEvent.click(note)
			expect([title.classList.contains('is-invalid'), summary.hidden]).toStrictEqual([true, true])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('updates summary.hidden after the binding render event and before render.vn.form, including after a post-blur refused submit', async () => {
		const root = render(
			'<form><input name="title" class="form-control"><input name="note" class="form-control"><button type="submit">Save</button></form><aside></aside>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const note = requireValue(host.querySelector<HTMLInputElement>('input[name="note"]'))
		const summary = requireValue(root.querySelector<HTMLElement>('aside'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text' },
			],
		})
		const bindingReads: boolean[] = []
		const adapterReads: boolean[] = []
		const adapter = createVeneerForm(host, model, {
			binding: { summary, on: { render: () => bindingReads.push(summary.hidden === true) } },
			on: { render: () => adapterReads.push(summary.hidden === true) },
			guarded: false,
		})
		try {
			// Initial mount hides the summary before render.vn.form.
			expect(adapterReads.at(-1)).toBe(true)
			// Blur fault keeps summary hidden on render.vn.form (blur both fields so submit adds no new touch).
			await userEvent.click(title)
			await userEvent.click(note)
			note.blur()
			expect(adapterReads.at(-1)).toBe(true)
			// Post-blur refused submit reveals summary and emits render.vn.form with summary.hidden === false,
			// even though the binding emits no new render because the summary list did not change.
			const beforeBinding = bindingReads.length
			const beforeAdapter = adapterReads.length
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(bindingReads.length).toBe(beforeBinding)
			expect(adapterReads.length).toBeGreaterThan(beforeAdapter)
			expect(adapterReads.at(-1)).toBe(false)
			// Fresh refused submit without prior blur: the first binding render runs before projection (true),
			// while the first render.vn.form runs after projection (false).
			title.blur()
			model.clear()
			bindingReads.length = 0
			adapterReads.length = 0
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(bindingReads[0]).toBe(true)
			expect(adapterReads[0]).toBe(false)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('restores authored summary hidden state on destroy whether authored shown, hidden, or inside a level pane', async () => {
		const root = render(
			'<form id="f-shown"><input name="title"><button type="submit">Save</button></form>' +
				'<aside id="s-shown"></aside>' +
				'<form id="f-hidden"><input name="title"><button type="submit">Save</button></form>' +
				'<aside id="s-hidden" hidden></aside>' +
				'<form id="f-level-hidden"><input name="title"><button type="submit">Save</button></form>' +
				'<form id="f-level-shown"><input name="title"><button type="submit">Save</button></form>' +
				'<div class="tab-content level">' +
				'<div id="s-level-hidden" class="tab-pane d-lg-block" hidden></div>' +
				'<div id="s-level-shown" class="tab-pane d-lg-block"></div>' +
				'</div>',
		)
		document.body.append(root)
		const style = document.createElement('style')
		style.textContent = `${stylesheet}\n${styles}`
		root.prepend(style)
		const pairs = [
			['#f-shown', '#s-shown', false],
			['#f-hidden', '#s-hidden', true],
			['#f-level-hidden', '#s-level-hidden', true],
			['#f-level-shown', '#s-level-shown', false],
		] as const
		const results: Array<readonly [boolean, boolean, boolean]> = []
		for (const [formSelector, summarySelector, authoredHidden] of pairs) {
			const form = requireValue(root.querySelector<HTMLFormElement>(formSelector))
			const summary = requireValue(root.querySelector<HTMLElement>(summarySelector))
			const model = createForm({
				fields: [{ name: 'title', control: 'text', rule: { required: true } }],
			})
			const adapter = createVeneerForm(form, model, { binding: { summary }, guarded: false })
			try {
				const atRest = summary.hidden === true
				await userEvent.click(requireValue(form.querySelector('button')))
				const afterRefusal = summary.hidden === true
				adapter.destroy()
				results.push([atRest, afterRefusal, summary.hasAttribute('hidden') === authoredHidden])
			} finally {
				adapter.destroy()
				model.destroy()
			}
		}
		root.remove()
		expect(results).toStrictEqual([
			[true, false, true],
			[true, false, true],
			[true, false, true],
			[true, false, true],
		])
	})
})
