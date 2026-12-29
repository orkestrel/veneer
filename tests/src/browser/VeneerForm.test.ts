import type {
	FieldRule,
	FieldValue,
	FormField,
	FormInterface,
	FormSubmission,
} from '@orkestrel/form'
import type { PluginInterface, VeneerFormEventMap, VeneerFormInterface } from '@src/browser'
import { attempt, STRING_LIMIT } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	createAdapterFormDocument,
	createCodeErrorListener,
	createPortFormDocument,
	renderComboboxFixture,
} from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { adoptSheet, readContrast, readPixels, readStyle, render } from '@orkestrel/test/browser'
import {
	VeneerForm,
	createVeneer,
	createVeneerCombobox,
	createVeneerComboboxPlugin,
	createVeneerForm,
	createVeneerFormPlugin,
	createVeneerPassword,
	createVeneerTagger,
	createVeneerWizard,
	VeneerRegistry,
	VENEER_FORM_EVENTS,
} from '@src/browser'
import { isFormBindingError } from '@orkestrel/form/browser'
import { ATTRIBUTE_NAMES, isVeneerError } from '@src/core'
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
		const plugin: PluginInterface<VeneerFormInterface> = createVeneerFormPlugin({
			document: () => model,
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
		const plugin: PluginInterface<VeneerFormInterface> = createVeneerFormPlugin({
			document: () => model,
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
			'<form><input class="form-control" name="title"><input name="note" value="Old"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const note = requireValue(host.querySelector<HTMLInputElement>('[name="note"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text', default: 'Dispatch' },
			],
		})
		const native = createRecorder<readonly []>()
		const renders = createRecorder<readonly [Event]>()
		const projected: boolean[] = []
		const written: string[] = []
		host.addEventListener(VENEER_FORM_EVENTS.render, () => {
			projected.push(input.classList.contains('is-invalid'))
			written.push(note.value)
		})
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { on: { render: native.handler } },
			on: { render: renders.handler },
			guarded: false,
		})
		try {
			expect([native.count, renders.count]).toEqual([1, 1])
			expect(written).toStrictEqual(['Dispatch'])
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
		const adapter = createVeneerForm(host, {
			document: model,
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
			expect(input.value).toBe(`${saved} newer`)
			expect(model.dirty).toBe(true)
			expect(model.status).toBe('editing')
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(model.accept(requireValue(receipts.calls[1]?.[0]))).toBe(true)
			expect(model.dirty).toBe(false)
			expect(clean.count).toBe(1)
			await userEvent.type(input, ' unsaved')
			const unsaved = input.value
			await userEvent.click(requireValue(host.querySelector('button')))
			model.abort(requireValue(receipts.calls[2]?.[0]))
			expect([input.value, model.values.title, model.dirty]).toEqual([unsaved, unsaved, true])
			await userEvent.click(requireValue(host.querySelector('button[type="reset"]')))
			await waitForCondition('reset restores the acknowledged baseline', () => !model.dirty)
			expect(input.value).toBe(model.baseline.title)
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('marks the form and each submit button busy from a valid submit to its acceptance or its abort', async () => {
		const root = render(
			'<form id="busy"><input name="title" value="Dispatch"><button type="submit">Save</button><button type="reset">Discard</button></form><button type="submit" form="busy">Save and close</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host)
		try {
			const marks: Array<ReadonlyArray<string | null>> = []
			for (const settle of ['accept', 'abort'] as const) {
				await userEvent.click(requireValue(host.querySelector('[type="submit"]')))
				const receipt = requireValue(adapter.document.pending)
				marks.push(
					Array.from(root.querySelectorAll('form, button'), (part) =>
						part.getAttribute('aria-busy'),
					),
				)
				adapter.document[settle](receipt)
				marks.push(
					Array.from(root.querySelectorAll('form, button'), (part) =>
						part.getAttribute('aria-busy'),
					),
				)
			}
			expect(marks).toStrictEqual([
				['true', 'true', null, 'true'],
				['false', 'false', null, 'false'],
				['true', 'true', null, 'true'],
				['false', 'false', null, 'false'],
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('renders before the factory returns, then after each value and each return to the saved ones, and holds a draft that a fill of each field returns as a change', async () => {
		const root = render(
			'<form><input name="title" value="Dispatch"><input name="note" value="Fragile"><button type="submit">Save</button><button type="reset">Discard</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const note = requireValue(host.querySelector<HTMLInputElement>('[name="note"]'))
		const first = createRecorder<readonly [Event]>()
		const receipts: FormSubmission[] = []
		const adapter = createVeneerForm(host, {
			binding: { on: { submit: (receipt) => receipts.push(receipt) } },
			on: { render: first.handler },
		})
		try {
			expect(first.count).toBe(1)
			const model = adapter.document
			const heard: unknown[] = []
			const drafts: Array<readonly [boolean, string]> = []
			host.addEventListener('input', () => heard.push(model.values.title))
			host.addEventListener(VENEER_FORM_EVENTS.render, () =>
				drafts.push([model.dirty, JSON.stringify(model.values)]),
			)
			await userEvent.fill(input, 'Harbor')
			await waitForCondition('the render holds the typed value', () => drafts.length > 0)
			// The binding reads an input event at the document, after a listener of the form ran.
			expect(heard).toStrictEqual(['Dispatch'])
			// JSON drops an emptied field, so the draft holds no key for it.
			await userEvent.clear(note)
			await waitForCondition('the render holds the emptied field', () => !('note' in model.values))
			const draft = requireValue(drafts.at(-1))
			expect(draft).toStrictEqual([true, '{"title":"Harbor"}'])
			await userEvent.click(requireValue(host.querySelector('[type="reset"]')))
			await waitForCondition('a reset renders', () => drafts.at(-1)?.[0] === false)
			expect(note.value).toBe('Fragile')
			const stored = JSON.parse(draft[1])
			for (const { name } of model.schema.fields) model.fill(name, stored[name])
			expect([input.value, note.value, model.dirty]).toStrictEqual(['Harbor', '', true])
			await userEvent.click(requireValue(host.querySelector('[type="submit"]')))
			expect(drafts.at(-1)?.[0]).toBe(true)
			expect(model.accept(requireValue(receipts[0]))).toBe(true)
			// The render of an acceptance runs before accept returns, so a line written after it stays.
			const count = drafts.length
			expect(drafts.at(-1)).toStrictEqual([false, '{"title":"Harbor"}'])
			await waitForDelay(100)
			expect(drafts).toHaveLength(count)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('frees the departure of a dirty document that ended', async () => {
		const root = render('<form><input name="title"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const model = createAdapterFormDocument()
		const adapter = createVeneerForm(host, { document: model })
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
		const adapter = createVeneerForm(host, { document: model })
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
		const adapter = createVeneerForm(host, {
			document: model,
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
			model.invalidate('title', 'Taken')
			expect([
				input.hasAttribute(CHANGED),
				input.classList.contains('is-invalid'),
				feedback.textContent,
			]).toStrictEqual([true, true, 'Taken'])
			adapter.destroy()
			expect([
				input.hasAttribute(CHANGED),
				input.hasAttribute('aria-invalid'),
				feedback.textContent,
				summary.textContent,
			]).toStrictEqual([false, false, '', ''])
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { summary },
			guarded: false,
		})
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { summary },
			guarded: false,
		})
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
		const adapter = createVeneerForm(host, { document: model })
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { on: { submit: receipts.handler } },
		})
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
		const sentinel = createVeneerForm(host, {
			document: createAdapterFormDocument(),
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
			['submit', false],
			['refuse', false],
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
		const hooks = new Set<string>()
		const adapter = createVeneerForm(host, {
			document: model,
			guarded: false,
			on: {
				submit: ({ type }) => hooks.add(type),
				refuse: ({ type }) => hooks.add(type),
				dirty: ({ type }) => hooks.add(type),
				clean: ({ type }) => hooks.add(type),
				render: ({ type }) => hooks.add(type),
				error: ({ type }) => hooks.add(type),
			},
		})
		try {
			input.setCustomValidity('Needs attention')
			host.requestSubmit()
			input.setCustomValidity('')
			host.requestSubmit()
			model.abort(requireValue(model.pending))
			model.fill('title', 'Other')
			model.fill('title', 'Dispatch')
			input.value = 'x'.repeat(STRING_LIMIT + 1)
			input.dispatchEvent(new Event('input', { bubbles: true }))
			for (const [name, cancelable] of declared)
				expect([name, seen.get(VENEER_FORM_EVENTS[name])]).toEqual([name, cancelable])
			expect([...hooks].sort()).toStrictEqual(Object.values(VENEER_FORM_EVENTS).sort())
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
		const sentinel = createVeneerForm(host, {
			document: createForm({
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
		})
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
		const sentinel = createVeneerForm(host, {
			document: createAdapterFormDocument(),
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
		const sentinel = createVeneerForm(host, { document: createAdapterFormDocument() })
		host.addEventListener('submit', submits.handler)
		const saves = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_FORM_EVENTS.submit, saves.handler)
		try {
			await userEvent.type(requireValue(host.querySelector('input')), 'saved')
			expect(entries.count).toBe(0)
			host.submit()
			expect(entries.count).toBe(1)
			expect(entries.calls[0]?.[0].formData.get('title')).toBe(host.querySelector('input')?.value)
			expect([submits.count, saves.count]).toStrictEqual([0, 0])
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
			const plugin = createVeneerFormPlugin({ document: () => model })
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
								document: model,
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
			const adapter = createVeneerForm(host, {
				document: model,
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
		const adapter = createVeneerForm(host, { document: model, guarded: false })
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, { document: model, guarded: false })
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
		const adapter = createVeneerForm(host, { document: model, guarded: false })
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, { document: model, guarded: false })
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
		const adapter = createVeneerForm(host, { document: model, guarded: false })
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
			const adapter = createVeneerForm(form, {
				document: model,
				binding: { summary, on: { submit: receipts.handler } },
				guarded: false,
			})
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				expect([fixture.input.required, fixture.input.validity.customError]).toEqual([false, true])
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

	it.each(['combobox-first', 'form-first'] as const)(
		'binds a markup-read form with a combobox in either start order and reports one fault for an empty required select, %s',
		async (order) => {
			const required = renderComboboxFixture({ form: true, required: true })
			const requiredForm = requireValue(
				required.root instanceof HTMLFormElement ? required.root : undefined,
			)
			const feedback = document.createElement('div')
			feedback.className = 'invalid-feedback'
			feedback.setAttribute('data-vn-feedback', 'port')
			feedback.textContent = 'Choose a port from the list.'
			required.input.after(feedback)
			const summary = document.createElement('aside')
			summary.setAttribute('data-vn-summary', '')
			summary.hidden = true
			requiredForm.prepend(summary)

			const optional = renderComboboxFixture({ form: true })
			const optionalForm = requireValue(
				optional.root instanceof HTMLFormElement ? optional.root : undefined,
			)

			const disabled = renderComboboxFixture({ form: true, required: true })
			const disabledForm = requireValue(
				disabled.root instanceof HTMLFormElement ? disabled.root : undefined,
			)
			disabled.control.disabled = true

			const invalids = createRecorder<readonly [EventTarget | null]>()
			requiredForm.addEventListener('invalid', ({ target }) => invalids.handler(target), true)
			const refusals = createRecorder<readonly [readonly string[]]>()
			const submits = createRecorder<readonly [FormSubmission]>()

			const earlyRequired =
				order === 'combobox-first'
					? createVeneerCombobox(required.host, { message: 'Pick a listed port.' })
					: undefined
			const requiredAdapter = createVeneerForm(requiredForm, {
				guarded: false,
				on: {
					refuse: ({ detail }) => refusals.handler(detail.fields),
					submit: ({ detail }) => {
						submits.handler(detail.submission)
						requiredAdapter.document.accept(detail.submission)
					},
				},
			})
			const requiredCombobox =
				earlyRequired ?? createVeneerCombobox(required.host, { message: 'Pick a listed port.' })

			const earlyOptional =
				order === 'combobox-first' ? createVeneerCombobox(optional.host) : undefined
			const optionalAdapter = createVeneerForm(optionalForm, { guarded: false })
			const optionalCombobox = earlyOptional ?? createVeneerCombobox(optional.host)

			const earlyDisabled =
				order === 'combobox-first' ? createVeneerCombobox(disabled.host) : undefined
			const disabledAdapter = createVeneerForm(disabledForm, { guarded: false })
			const disabledCombobox = earlyDisabled ?? createVeneerCombobox(disabled.host)

			try {
				expect([required.input.required, required.input.validity.customError]).toEqual([
					false,
					true,
				])
				expect([
					optional.input.required,
					optional.input.validity.valid,
					optional.input.validationMessage,
				]).toEqual([false, true, ''])
				expect([
					disabled.input.required,
					disabled.input.validity.customError,
					disabled.input.validity.valid,
				]).toEqual([false, false, true])

				requiredForm.requestSubmit()
				expect(document.activeElement).toBe(required.input)
				expect(invalids.count).toBe(0)
				expect(refusals.calls).toEqual([[['port']]])
				expect(feedback.textContent).toBe('Choose a port from the list.')
				expect(
					Array.from(summary.querySelectorAll('li'), ({ textContent }) => textContent),
				).toEqual(['Destination port: Choose a port from the list.'])

				required.input.focus()
				required.input.value = 'Paris'
				required.next.focus()
				expect([
					required.input.required,
					required.input.validationMessage,
					required.control.validationMessage,
				]).toEqual([false, 'Pick a listed port.', 'Pick a listed port.'])

				const riga = requireValue(
					required.listbox.querySelector<HTMLElement>('[data-vn-value="riga"]'),
				)
				expect(requiredCombobox.select(riga)).toBe(true)
				expect([
					required.input.required,
					required.input.validity.valid,
					required.input.validationMessage,
				]).toEqual([false, true, ''])
				requiredForm.requestSubmit()
				expect(submits.count).toBe(1)
				expect(submits.calls[0]?.[0].values).toEqual({ port: 'riga' })

				required.input.focus()
				required.input.value = 'Atlantis'
				required.next.focus()
				expect([
					required.input.required,
					required.input.validationMessage,
					required.control.validationMessage,
				]).toEqual([false, 'Pick a listed port.', 'Pick a listed port.'])
			} finally {
				requiredCombobox.destroy()
				requiredAdapter.destroy()
				optionalCombobox.destroy()
				optionalAdapter.destroy()
				disabledCombobox.destroy()
				disabledAdapter.destroy()
				required.root.remove()
				optional.root.remove()
				disabled.root.remove()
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
		const adapter = createVeneerForm(form, {
			document: model,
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { summary },
			guarded: false,
		})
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { summary },
			guarded: false,
		})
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, {
			document: model,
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
		const adapter = createVeneerForm(host, {
			document: model,
			binding: { summary },
			guarded: false,
		})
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
		const adapter = createVeneerForm(host, {
			document: model,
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
			const adapter = createVeneerForm(form, {
				document: model,
				binding: { summary },
				guarded: false,
			})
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

	it('emits submit.vn.form with submission and submitter, accepts nothing, and stays sound through accept and reset inside the hook', async () => {
		const root = render(
			'<form><input name="title" value="Dispatch"><button type="submit" name="action" value="save">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const button = requireValue(host.querySelector('button'))
		const model = createForm({
			fields: [{ name: 'title', control: 'text', default: 'Dispatch', rule: { required: true } }],
		})
		const bubbled = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		root.addEventListener(VENEER_FORM_EVENTS.submit, (event) => {
			bubbled.handler(requireValue(event instanceof CustomEvent ? event : undefined))
		})
		const mode: { settle: 'none' | 'accept' | 'reset' } = { settle: 'none' }
		const adapter = createVeneerForm(host, {
			document: model,
			guarded: false,
			on: {
				submit: ({ detail: { submission } }) => {
					for (const action of mode.settle === 'accept' ? ['accept'] : [])
						expect(action === 'accept' && model.accept(submission)).toBe(true)
					for (const _ of mode.settle === 'reset' ? [0] : []) host.reset()
				},
			},
		})
		try {
			await userEvent.fill(input, 'Dispatch one')
			await userEvent.click(button)
			expect(bubbled.count).toBe(1)
			const first = requireValue(bubbled.calls[0]?.[0])
			expect([first.type, first.bubbles, first.cancelable]).toStrictEqual([
				VENEER_FORM_EVENTS.submit,
				true,
				false,
			])
			expect([first.detail.submission.values, first.detail.submitter]).toStrictEqual([
				{ title: 'Dispatch one' },
				button,
			])
			// The event accepts nothing on its own; the receipt remains pending until the caller settles it.
			expect(model.pending).toBe(first.detail.submission)
			expect(model.dirty).toBe(true)
			expect(model.accept(first.detail.submission)).toBe(true)
			expect([model.pending, model.dirty]).toStrictEqual([undefined, false])

			// Settling with document.accept inside the submit hook leaves the binding sound for a second submission.
			mode.settle = 'accept'
			await userEvent.fill(input, 'Dispatch one two')
			await userEvent.click(button)
			expect([bubbled.count, model.pending, model.dirty, model.baseline.title]).toStrictEqual([
				2,
				undefined,
				false,
				'Dispatch one two',
			])
			await userEvent.fill(input, 'Dispatch one two three')
			await userEvent.click(button)
			expect([bubbled.count, model.pending, model.dirty, model.baseline.title]).toStrictEqual([
				3,
				undefined,
				false,
				'Dispatch one two three',
			])

			// Settling with host.reset inside the submit hook leaves the binding sound for a second submission.
			mode.settle = 'reset'
			await userEvent.fill(input, 'Dispatch draft')
			await userEvent.click(button)
			expect([bubbled.count, model.pending, model.dirty, input.value]).toStrictEqual([
				4,
				undefined,
				false,
				'Dispatch one two three',
			])
			await userEvent.fill(input, 'Dispatch next')
			await userEvent.click(button)
			expect([
				bubbled.count,
				bubbled.calls[4]?.[0].detail.submission.values,
				model.pending,
				input.value,
			]).toStrictEqual([5, { title: 'Dispatch next' }, undefined, 'Dispatch one two three'])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('discovers feedback, summary, and reserved hosts from markup and lets caller feedback entries win', async () => {
		const sheets = [stylesheet, styles].map((text) => adoptSheet(text))
		const root = render(
			'<form data-vn-reserved>' +
				'<aside data-vn-summary></aside>' +
				'<input name="title" class="form-control">' +
				'<div data-vn-feedback="title" class="markup-title"></div>' +
				'<input name="note" class="form-control">' +
				'<div data-vn-feedback="note" class="markup-note"></div>' +
				'<button type="submit">Save</button>' +
				'</form>' +
				'<div class="caller-title"></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const summary = requireValue(host.querySelector<HTMLElement>('[data-vn-summary]'))
		const markupTitle = requireValue(host.querySelector<HTMLElement>('.markup-title'))
		const markupNote = requireValue(host.querySelector<HTMLElement>('.markup-note'))
		const callerTitle = requireValue(root.querySelector<HTMLElement>('.caller-title'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{ name: 'note', control: 'text', rule: { required: true } },
			],
		})
		const adapter = createVeneerForm(host, {
			document: model,
			guarded: false,
			binding: { feedback: new Map([['title', callerTitle]]) },
		})
		try {
			expect([
				summary.hidden,
				markupNote.classList.contains('invalid-feedback'),
				markupNote.classList.contains('d-block'),
				markupNote.classList.contains('min-lh-1'),
				callerTitle.classList.contains('min-lh-1'),
				markupTitle.classList.contains('invalid-feedback'),
			]).toStrictEqual([true, true, true, true, true, false])
			const rest = markupNote.getBoundingClientRect().height
			expect(rest).toBeGreaterThan(0)
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(markupNote.getBoundingClientRect().height).toBe(rest)
			expect([
				summary.hidden,
				summary.classList.contains('alert-danger'),
				callerTitle.querySelector('[data-form-feedback="title"]')?.textContent,
				markupTitle.querySelector('[data-form-feedback="title"]'),
				markupNote.querySelector('[data-form-feedback="note"]')?.textContent,
			]).toStrictEqual([false, true, 'This field is required', null, 'This field is required'])
		} finally {
			for (const sheet of sheets) sheet.release()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('paints the binding span placed beside a control and keeps its paint and place through a second refusal in a wizard, a combobox, and a tagger', async () => {
		const style = document.createElement('style')
		style.textContent = stylesheet
		const root = render(
			'<form id="span-wizard" data-vn-wizard>' +
				'<fieldset data-vn-wizard-step><legend>Step 1</legend>' +
				'<input class="form-control" name="title" required>' +
				'<div data-vn-combobox>' +
				'<select name="port" aria-label="Port" required><option value=""></option><option value="riga">Riga</option></select>' +
				'<input type="text" class="form-control" aria-label="Port" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="span-ports" autocomplete="off" hidden>' +
				'<div popover="manual"><div id="span-ports" role="listbox" aria-label="Ports"></div><p data-vn-empty hidden>None</p></div>' +
				'</div>' +
				'<div data-vn-tagger>' +
				'<select name="tags" aria-label="Tags" multiple required></select>' +
				'<div class="form-control tags"><ul data-vn-tokens></ul><input type="text" class="tags-input" aria-label="Tags" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="span-tags" autocomplete="off"></div>' +
				'<div popover="manual"><div id="span-tags" role="listbox" aria-label="Tags"></div></div>' +
				'</div>' +
				'<button type="button" commandfor="span-wizard" command="--next">Next</button>' +
				'</fieldset>' +
				'<fieldset data-vn-wizard-step><legend>Step 2</legend><button type="submit">Send</button></fieldset>' +
				'</form>',
		)
		root.prepend(style)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const portSelect = requireValue(host.querySelector<HTMLSelectElement>('select[name="port"]'))
		const tagsSelect = requireValue(host.querySelector<HTMLSelectElement>('select[name="tags"]'))
		const next = requireValue(host.querySelector<HTMLButtonElement>('button[command="--next"]'))
		const model = createForm({
			fields: [
				{ name: 'title', control: 'text', rule: { required: true } },
				{
					name: 'port',
					control: 'select',
					choices: [{ value: 'riga', label: 'Riga' }],
					open: true,
					rule: { required: true },
				},
				{ name: 'tags', control: 'list', rule: { required: true } },
			],
		})
		const combobox = createVeneerCombobox(
			requireValue(host.querySelector<HTMLElement>('[data-vn-combobox]')),
		)
		const tagger = createVeneerTagger(
			requireValue(host.querySelector<HTMLElement>('[data-vn-tagger]')),
		)
		const wizard = createVeneerWizard(host)
		const adapter = createVeneerForm(host, { document: model, guarded: false })
		try {
			const controls = [title, portSelect, tagsSelect]
			const spans = controls.map((control) =>
				requireValue(
					control.nextElementSibling instanceof HTMLElement
						? control.nextElementSibling
						: undefined,
				),
			)
			expect(
				spans.map((span) => [
					span.dataset.formFeedback,
					span.hidden,
					span.classList.contains('invalid-feedback'),
					span.classList.contains('d-block'),
				]),
			).toStrictEqual([
				['title', true, true, false],
				['port', true, true, false],
				['tags', true, true, false],
			])
			// First refusal through the wizard.
			await userEvent.click(next)
			expect(
				spans.map((span, index) => [
					controls[index]?.nextElementSibling === span,
					span.hidden,
					span.classList.contains('invalid-feedback'),
					span.classList.contains('d-block'),
					readStyle(span, 'display'),
				]),
			).toStrictEqual([
				[true, false, true, true, 'block'],
				[true, false, true, true, 'block'],
				[true, false, true, true, 'block'],
			])
			// Repair all three controls, then empty them again for a second refusal.
			await userEvent.type(title, 'Cargo')
			expect(
				combobox.select(requireValue(combobox.listbox.querySelector('[data-vn-value="riga"]'))),
			).toBe(true)
			expect(tagger.add('urgent')).toBe(true)
			expect(spans.map((span) => [span.hidden, span.classList.contains('d-block')])).toStrictEqual([
				[true, false],
				[true, false],
				[true, false],
			])
			await userEvent.clear(title)
			combobox.clear()
			expect(tagger.remove('urgent')).toBe(true)
			await userEvent.click(next)
			expect(
				spans.map((span, index) => [
					controls[index]?.nextElementSibling === span,
					span.hidden,
					span.classList.contains('invalid-feedback'),
					span.classList.contains('d-block'),
					readStyle(span, 'display'),
				]),
			).toStrictEqual([
				[true, false, true, true, 'block'],
				[true, false, true, true, 'block'],
				[true, false, true, true, 'block'],
			])
		} finally {
			wizard.destroy()
			combobox.destroy()
			tagger.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('reads a document from markup, applies messages and merged rules, destroys it after the binding, and retains a live value restored before the read', async () => {
		const root = render(
			'<form data-vn-reserved>' +
				'<input name="email" type="email" value="default@example.test" required>' +
				'<div data-vn-feedback="email"></div>' +
				'<input name="view" type="text" required>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const email = requireValue(host.querySelector<HTMLInputElement>('input[name="email"]'))
		const view = requireValue(host.querySelector<HTMLInputElement>('input[name="view"]'))
		const button = requireValue(host.querySelector('button'))
		// Simulate a browser-restored value that differs from defaultValue before the read.
		email.value = 'restored@example.test'
		const submits = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		const adapter = createVeneerForm(host, {
			guarded: false,
			messages: { required: 'Enter this value.' },
			rules: { view: { custom: (name) => (name === 'All' ? 'That name is taken.' : true) } },
			on: { submit: submits.handler },
		})
		const order: string[] = []
		const owned = adapter.document
		owned.emitter.on('abandon', () => order.push(`abandon:${String(adapter.binding.destroyed)}`))
		try {
			expect([email.value, owned.values.email, owned.dirty]).toStrictEqual([
				'restored@example.test',
				'restored@example.test',
				false,
			])
			// Blank view hits custom required message.
			await userEvent.click(button)
			expect([submits.count, document.activeElement]).toStrictEqual([0, view])
			expect(view.nextElementSibling?.textContent).toBe('Enter this value.')
			// Taken view hits merged custom validator before receipt and focuses view.
			await userEvent.fill(view, 'All')
			await userEvent.click(button)
			expect([submits.count, document.activeElement]).toStrictEqual([0, view])
			expect(view.nextElementSibling?.textContent).toBe('That name is taken.')
			// Valid view submits through submit.vn.form.
			await userEvent.fill(view, 'Harbor')
			await userEvent.click(button)
			expect(submits.count).toBe(1)
			expect(submits.calls[0]?.[0].detail.submission.values).toStrictEqual({
				email: 'restored@example.test',
				view: 'Harbor',
			})
			// Editing after the read and resetting returns to the pre-read baseline, not markup defaultValue.
			await userEvent.fill(email, 'edited@example.test')
			host.reset()
			expect([email.value, owned.values.email, owned.dirty]).toStrictEqual([
				'restored@example.test',
				'restored@example.test',
				false,
			])
			adapter.destroy()
			expect([owned.status, order]).toStrictEqual(['abandoned', ['abandon:true']])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('refuses invalid markup with FORM_MARKUP carrying the cause, refuses unknown rules keys with FORM_OPTIONS, and ignores messages and rules beside a borrowed document', () => {
		const empty = render('<form></form>')
		const unsupported = render('<form><input type="month" name="period"></form>')
		const nameless = render('<form><input name="vessel"><input required></form>')
		const radios = render(
			'<form><input type="radio" name="x" value="a"><input type="radio" name="x" value="a"></form>',
		)
		const boxes = render(
			'<form><input type="checkbox" name="x" value="a"><input type="checkbox" name="x" value="a"></form>',
		)
		const bare = render('<form><input type="radio" name="x"><input type="radio" name="x"></form>')
		const options = render(
			'<form><select name="x"><option>a</option><option>a</option></select></form>',
		)
		const spare = render(
			'<form><select name="x"><option value="">Choose</option><option value="">None</option><option>a</option></select><select name="y" multiple><option>a</option><option>a</option></select></form>',
		)
		const mixed = render('<form><input name="x"><textarea name="x"></textarea></form>')
		const anonymous = render('<form><input></form>')
		const weekly = render('<form><input type="week" name="period"></form>')
		const twins = render('<form><input name="x"><input name="x"></form>')
		const ghost = render(
			'<form><input name="x"><div data-vn-feedback="y">Enter a port.</div></form>',
		)
		const valid = render('<form><input name="title" required></form>')
		const borrowed = createAdapterFormDocument()
		const strict = createForm({
			fields: [{ control: 'text', name: 'title', rule: { required: true } }],
		})
		const refused = [
			...[empty, unsupported, nameless, mixed, anonymous, weekly, twins],
			...[radios, boxes, bare, options],
		]
		try {
			createVeneerForm(requireValue(spare.querySelector('form')), { guarded: false }).destroy()
			for (const container of refused) {
				const form = requireValue(container.querySelector('form'))
				const outcome = attempt(() => createVeneerForm(form, { guarded: false }))
				expect(outcome.success).toBe(false)
				const error = outcome.success ? undefined : outcome.error
				expect(isVeneerError(error) && error.code === 'FORM_MARKUP').toBe(true)
				expect(isFormBindingError(isVeneerError(error) ? error.context?.cause : undefined)).toBe(
					true,
				)
			}
			const nowhere = attempt(() =>
				createVeneerForm(requireValue(ghost.querySelector('form')), { guarded: false }),
			)
			expect(nowhere.success ? undefined : nowhere.error).toMatchObject({ code: 'FORM_MARKUP' })
			const host = requireValue(valid.querySelector('form'))
			const badRules = attempt(() =>
				createVeneerForm(host, {
					guarded: false,
					rules: { missing: { required: true } },
				}),
			)
			expect(badRules.success).toBe(false)
			expect(badRules.success ? undefined : badRules.error).toMatchObject({
				code: 'FORM_OPTIONS',
			})
			// Beside a borrowed document, messages and rules do not apply or throw.
			const adapter = createVeneerForm(host, {
				document: borrowed,
				guarded: false,
				messages: { required: 'Ignored' },
				rules: { missing: { required: true } },
			})
			expect(adapter.document).toBe(borrowed)
			adapter.destroy()
			expect(borrowed.status).toBe('editing')
			const second = createVeneerForm(host, {
				document: strict,
				guarded: false,
				messages: { required: 'Ignored' },
				rules: { title: { minimum: 99 } },
			})
			host.requestSubmit()
			expect(host.querySelector('[data-form-feedback]')?.textContent).toBe('This field is required')
			strict.fill('title', 'Dispatch')
			host.requestSubmit()
			expect(strict.pending?.values).toStrictEqual({ title: 'Dispatch' })
			second.destroy()
		} finally {
			borrowed.destroy()
			strict.destroy()
			for (const container of refused) container.remove()
			spare.remove()
			ghost.remove()
			valid.remove()
		}
	})

	it('reports an added unknown control name once with FORM_MARKUP and disables a removed required control until it returns', async () => {
		const root = render(
			'<form><input name="title" required><input name="note" value="Keep"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const title = requireValue(host.querySelector<HTMLInputElement>('input[name="title"]'))
		const button = requireValue(host.querySelector('button'))
		const errors = createRecorder<readonly [unknown]>()
		const submits = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: {
				error: ({ detail }) => errors.handler(detail.error),
				submit: (event) => {
					submits.handler(event)
					adapter.document.accept(event.detail.submission)
				},
			},
		})
		try {
			// Adding an unknown named control reports FORM_MARKUP once per name.
			const extra = document.createElement('input')
			extra.name = 'extra'
			extra.required = true
			host.append(extra)
			await waitForCondition('unknown control error arrives', () => errors.count === 1)
			expect(errors.calls[0]?.[0]).toMatchObject({
				code: 'FORM_MARKUP',
				context: { field: 'extra' },
			})
			const secondExtra = document.createElement('input')
			secondExtra.name = 'extra'
			host.append(secondExtra)
			await waitForDelay(10)
			expect(errors.count).toBe(1)

			// Removing the required control disables its field so the next submission passes.
			title.remove()
			await userEvent.click(button)
			expect([submits.count, adapter.document.disabled.has('title')]).toStrictEqual([1, true])
			expect(submits.calls[0]?.[0].detail.submission.values).toStrictEqual({ note: 'Keep' })

			// Re-adding the required control re-enables its field so empty submission is refused again.
			host.prepend(title)
			await waitForCondition(
				'returned control re-enables its field',
				() => !adapter.document.disabled.has('title'),
			)
			await userEvent.click(button)
			expect([
				submits.count,
				document.activeElement,
				title.classList.contains('is-invalid'),
			]).toStrictEqual([1, title, true])
			await userEvent.fill(title, 'Returned')
			await userEvent.click(button)
			expect([submits.count, submits.calls[1]?.[0].detail.submission.values]).toStrictEqual([
				2,
				{ title: 'Returned', note: 'Keep' },
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('covers hard markup combinations: blank textarea, required checkbox, radio group enabled and disabled, empty tagger, late select options, revealed password, flex-row control, and wizard on one host', async () => {
		const style = document.createElement('style')
		style.textContent = stylesheet
		const root = render(
			'<form id="hard-form" data-vn-wizard>' +
				'<fieldset data-vn-wizard-step><legend>Core</legend>' +
				'<textarea name="bio" required></textarea>' +
				'<input type="checkbox" name="terms" required>' +
				'<fieldset data-radio-group><legend>Route</legend>' +
				'<input type="radio" name="route" value="road" required>' +
				'<input type="radio" name="route" value="sea">' +
				'</fieldset>' +
				'<div data-vn-tagger>' +
				'<select name="tags" aria-label="Tags" multiple required></select>' +
				'<div class="form-control tags"><ul data-vn-tokens></ul><input type="text" class="tags-input" aria-label="Tags" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hard-tags" autocomplete="off"></div>' +
				'<div popover="manual"><div id="hard-tags" role="listbox" aria-label="Tags"></div></div>' +
				'</div>' +
				'<select name="port" required><option value="">Choose</option></select>' +
				'<div data-vn-password><input type="password" name="secret" autocomplete="current-password" required></div>' +
				'<div class="d-flex gap-2"><input class="form-control" name="code" required><button type="button">Check</button></div>' +
				'<button type="button" commandfor="hard-form" command="--next">Next</button>' +
				'</fieldset>' +
				'<fieldset data-vn-wizard-step><legend>Confirm</legend><button type="submit">Send</button></fieldset>' +
				'</form>',
		)
		root.prepend(style)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const bio = requireValue(host.querySelector<HTMLTextAreaElement>('textarea[name="bio"]'))
		const terms = requireValue(host.querySelector<HTMLInputElement>('input[name="terms"]'))
		const radioGroup = requireValue(host.querySelector<HTMLFieldSetElement>('[data-radio-group]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select[name="port"]'))
		const secret = requireValue(host.querySelector<HTMLInputElement>('input[name="secret"]'))
		const code = requireValue(host.querySelector<HTMLInputElement>('input[name="code"]'))
		const next = requireValue(host.querySelector<HTMLButtonElement>('button[command="--next"]'))
		const send = requireValue(host.querySelector<HTMLButtonElement>('button[type="submit"]'))
		// A required textarea holding only blanks is valid natively before binding.
		bio.value = '   '
		expect([bio.validity.valueMissing, bio.validity.valid]).toStrictEqual([false, true])
		const password = createVeneerPassword(
			requireValue(host.querySelector<HTMLElement>('[data-vn-password]')),
		)
		// Reveal the password into type="text" BEFORE reading the form.
		expect(password.reveal()).toBe(true)
		expect(secret.type).toBe('text')
		const tagger = createVeneerTagger(
			requireValue(host.querySelector<HTMLElement>('[data-vn-tagger]')),
		)
		const wizard = createVeneerWizard(host)
		const submits = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		const errors = createRecorder<readonly [unknown]>()
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: {
				submit: submits.handler,
				error: ({ detail }) => errors.handler(detail.error),
			},
		})
		try {
			// Password revealed before read still maps to control: 'password', and concealing raises no CONTROL error.
			expect(adapter.document.field('secret')?.control).toBe('password')
			expect(password.conceal()).toBe(true)
			expect([secret.type, errors.count]).toStrictEqual(['password', 0])

			// Single required checkbox carries no document rule and fails natively with platform copy.
			expect(adapter.document.field('terms')?.rule).toBeUndefined()
			expect([terms.validity.valueMissing, terms.validationMessage.length > 0]).toStrictEqual([
				true,
				true,
			])

			// Blanks read as absent in the document, so the document refuses required and blocks wizard advance.
			expect([
				adapter.document.values.bio,
				adapter.document.errors.some((error) => error.field === 'bio' && error.rule === 'required'),
			]).toStrictEqual([undefined, true])
			await userEvent.click(bio)
			await userEvent.keyboard('   ')
			next.focus()
			expect([adapter.document.values.bio, bio.validity.customError]).toStrictEqual([
				undefined,
				true,
			])
			await userEvent.click(next)
			expect([
				wizard.step.querySelector('legend')?.textContent,
				bio.classList.contains('is-invalid'),
				bio.nextElementSibling?.textContent,
				adapter.document.errors.some(
					(error) => error.field === 'route' && error.rule === 'required',
				),
				code.nextElementSibling?.classList.contains('invalid-feedback'),
				code.nextElementSibling?.classList.contains('d-block'),
				code.nextElementSibling?.textContent,
			]).toStrictEqual([
				'Core',
				true,
				'This field is required',
				true,
				true,
				true,
				'This field is required',
			])

			// Fill textarea, check checkbox, disable whole radio group, add tagger token, append select option late, fill secret & code.
			await userEvent.fill(bio, 'Manifest ready')
			await userEvent.click(terms)
			radioGroup.disabled = true
			await waitForCondition('disabled radio group excludes route field', () =>
				adapter.document.disabled.has('route'),
			)
			expect(tagger.add('urgent')).toBe(true)
			// Late option appended after read is accepted because single select reads open: true.
			select.add(new Option('Tallinn', 'tallinn'))
			select.value = 'tallinn'
			select.dispatchEvent(new Event('change', { bubbles: true }))
			await userEvent.fill(secret, 'harbor-secret-12')
			await userEvent.fill(code, 'A-42')

			// Advance wizard and submit.
			await userEvent.click(next)
			expect(wizard.step.querySelector('legend')?.textContent).toBe('Confirm')
			await userEvent.click(send)
			expect([errors.count, submits.count]).toStrictEqual([0, 1])
			expect(submits.calls[0]?.[0].detail.submission.values).toStrictEqual({
				bio: 'Manifest ready',
				terms: true,
				tags: ['urgent'],
				port: 'tallinn',
				secret: 'harbor-secret-12',
				code: 'A-42',
			})
		} finally {
			wizard.destroy()
			tagger.destroy()
			password.destroy()
			adapter.destroy()
			root.remove()
		}
	})

	it('destroys a read document once after the binding when a hook destroys the adapter during binding setup or throws, and guards no destroyed document', () => {
		const root = render('<form><input name="a" value="Seed"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const events: string[] = []
		const docs: FormInterface[] = []
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerFormPlugin()
		const adapter = createVeneerForm(host, {
			binding: {
				on: {
					render: () => {
						const live = registry.component(plugin, host)
						for (const doc of live ? [live.document] : []) {
							docs.push(doc)
							const destroy = doc.destroy.bind(doc)
							Object.defineProperty(doc, 'destroy', {
								configurable: true,
								value: () => {
									events.push(`destroy:novalidate=${String(host.hasAttribute('novalidate'))}`)
									destroy()
								},
							})
						}
						live?.destroy()
					},
				},
			},
		})
		try {
			expect([adapter.destroyed, adapter.binding.destroyed, docs[0]?.status, events]).toStrictEqual(
				[true, true, 'abandoned', ['destroy:novalidate=false']],
			)
			// Unknown 1: guarded beforeunload must not prevent departure or read a document destroyed in constructor.
			const leave = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(leave)
			expect(leave.defaultPrevented).toBe(false)

			// Destroy inside on.render (after beforeunload listener is attached) also disarms guarded beforeunload.
			const second = document.createElement('form')
			second.innerHTML = '<input name="a" value="Seed">'
			root.append(second)
			const reads: string[] = []
			const secondAdapter = createVeneerForm(second, {
				on: {
					render: () => {
						const live = registry.component(plugin, second)
						live?.document.fill('a', 'Changed')
						live?.destroy()
						for (const doc of live ? [live.document] : []) {
							Object.defineProperty(doc, 'dirty', {
								configurable: true,
								get: () => {
									reads.push('dirty')
									return true
								},
							})
						}
					},
				},
			})
			expect([secondAdapter.destroyed, secondAdapter.document.status]).toStrictEqual([
				true,
				'abandoned',
			])
			const secondLeave = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(secondLeave)
			expect([secondLeave.defaultPrevented, reads]).toStrictEqual([false, []])

			// Throwing after read inside constructor destroys the owned document once and rolls back registration.
			const third = document.createElement('form')
			third.innerHTML = '<input name="a" value="Seed">'
			root.append(third)
			const throwEvents: string[] = []
			const thirdDocs: FormInterface[] = []
			const outcome = attempt(() =>
				createVeneerForm(third, {
					on: Object.defineProperty({}, 'render', {
						enumerable: true,
						get: () => {
							const live = registry.component(plugin, third)
							for (const doc of live ? [live.document] : []) {
								thirdDocs.push(doc)
								const destroy = doc.destroy.bind(doc)
								Object.defineProperty(doc, 'destroy', {
									configurable: true,
									value: () => {
										throwEvents.push(
											`destroy:novalidate=${String(third.hasAttribute('novalidate'))}`,
										)
										destroy()
									},
								})
							}
							throw new Error('hook boom')
						},
					}),
				}),
			)
			expect([
				outcome.success,
				registry.component(plugin, third),
				thirdDocs[0]?.status,
				throwEvents,
			]).toStrictEqual([false, undefined, 'abandoned', ['destroy:novalidate=false']])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('clears the submit attempt on prepare so an edit after accept or abort inside the submit hook opens no summary alert', () => {
		const root = render(
			'<form><div data-vn-summary hidden></div><input name="item" required value="Bolt"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const summary = requireValue(host.querySelector<HTMLElement>('[data-vn-summary]'))
		const mode: { action: 'accept' | 'abort' } = { action: 'accept' }
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: {
				submit: ({ detail: { submission } }) => {
					for (const _ of mode.action === 'accept' ? [0] : []) adapter.document.accept(submission)
					for (const _ of mode.action === 'abort' ? [0] : []) adapter.document.abort(submission)
					adapter.document.fill('item', '')
				},
			},
		})
		try {
			host.requestSubmit()
			expect([summary.hidden, summary.classList.contains('alert-danger')]).toStrictEqual([
				true,
				false,
			])
			adapter.document.fill('item', 'Nut')
			mode.action = 'abort'
			host.requestSubmit()
			expect([summary.hidden, summary.classList.contains('alert-danger')]).toStrictEqual([
				true,
				false,
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('holds field reconciliation while a submission waits, reconciles after accept and abort, and preserves a page-disabled field when its control returns', async () => {
		const root = render(
			'<form><input name="city" value="Riga" required><input name="note" value="Keep"><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const city = requireValue(host.querySelector<HTMLInputElement>('input[name="city"]'))
		const receipts: FormSubmission[] = []
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: { submit: ({ detail: { submission } }) => receipts.push(submission) },
		})
		try {
			// Pending submission: removing a control must not disable its field until accept settles.
			host.requestSubmit()
			const first = requireValue(receipts[0])
			expect(adapter.document.pending).toBe(first)
			city.remove()
			await waitForDelay(15)
			expect(adapter.document.disabled.has('city')).toBe(false)
			expect(adapter.document.accept(first)).toBe(true)
			expect(adapter.document.disabled.has('city')).toBe(true)

			// Return control, wait for re-enable, submit again, remove while pending, then abort.
			host.prepend(city)
			await waitForCondition(
				'city re-enables on return',
				() => !adapter.document.disabled.has('city'),
			)
			host.requestSubmit()
			const second = requireValue(receipts[1])
			expect(adapter.document.pending).toBe(second)
			city.remove()
			await waitForDelay(15)
			expect(adapter.document.disabled.has('city')).toBe(false)
			expect(adapter.document.abort(second)).toBe(true)
			expect(adapter.document.disabled.has('city')).toBe(true)

			// Unknown 2: a field the page disabled before its control left stays disabled on return.
			host.prepend(city)
			await waitForCondition(
				'city re-enables before page disable',
				() => !adapter.document.disabled.has('city'),
			)
			adapter.document.disable('city')
			expect([adapter.document.disabled.has('city'), city.disabled]).toStrictEqual([true, true])
			city.remove()
			await waitForDelay(15)
			host.prepend(city)
			await waitForDelay(15)
			expect([adapter.document.disabled.has('city'), city.disabled]).toStrictEqual([true, true])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reconciles an externally associated control when the form id attribute changes', async () => {
		const root = render(
			'<form id="f1"><input name="a" value="ok"><div data-vn-feedback="ext"></div><button type="submit">Go</button></form><input form="f1" name="ext" required>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host, { guarded: false })
		try {
			expect(adapter.document.disabled.has('ext')).toBe(false)
			host.id = 'f2'
			await waitForCondition('external control disables after form id change', () =>
				adapter.document.disabled.has('ext'),
			)
			expect(adapter.document.disabled.has('ext')).toBe(true)
			host.id = 'f1'
			await waitForCondition(
				'external control re-enables when form id returns',
				() => !adapter.document.disabled.has('ext'),
			)
			expect(adapter.document.disabled.has('ext')).toBe(false)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('runs a document resolver once per createVeneerForm call and refuses an invalid document option with FORM_OPTIONS on a retained host', () => {
		const root = render('<form data-vn-form><input name="title" value="Dispatch"></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const first = createAdapterFormDocument()
		const second = createAdapterFormDocument()
		const calls = createRecorder<readonly [HTMLFormElement]>()
		const plugin = createVeneerFormPlugin()
		const registry = new VeneerRegistry(document)
		try {
			// Replace an unconfigured plugin-built host: resolver runs once.
			const automatic = plugin.create(host, registry)
			const configured = createVeneerForm(host, {
				document: (element) => {
					calls.handler(element)
					return first
				},
				guarded: false,
			})
			expect([automatic.destroyed, configured.document === first, calls.count]).toStrictEqual([
				true,
				true,
				1,
			])

			// Retained configured host with matching document: resolver runs once.
			calls.clear()
			const kept = createVeneerForm(host, {
				document: (element) => {
					calls.handler(element)
					return first
				},
			})
			expect([kept === configured, calls.count]).toStrictEqual([true, 1])

			// Retained configured host with mismatching document: resolver runs once and throws FORM_DOCUMENT.
			calls.clear()
			const mismatch = attempt(() =>
				createVeneerForm(host, {
					document: (element) => {
						calls.handler(element)
						return second
					},
				}),
			)
			expect([
				mismatch.success,
				!mismatch.success && isVeneerError(mismatch.error) ? mismatch.error.code : undefined,
				calls.count,
			]).toStrictEqual([false, 'FORM_DOCUMENT', 1])

			// Retained configured host with invalid document value throws FORM_OPTIONS, not FORM_DOCUMENT.
			const invalidOptions = Object.assign({}, JSON.parse('{"document":123}'))
			const bad = attempt(() => createVeneerForm(host, invalidOptions))
			expect([
				bad.success,
				!bad.success && isVeneerError(bad.error) ? bad.error.code : undefined,
			]).toStrictEqual([false, 'FORM_OPTIONS'])

			configured.destroy()
		} finally {
			first.destroy()
			second.destroy()
			root.remove()
		}
	})

	it('paints a bare feedback span only for the form whose control stands before it, even inside another form', () => {
		const root = render(
			'<form id="f1"></form><form id="f2"><input id="ext-f1" form="f1" name="ext" required><input id="own-f2" name="ext" required></form>',
		)
		document.body.append(root)
		const f1 = requireValue(root.querySelector<HTMLFormElement>('#f1'))
		const f2 = requireValue(root.querySelector<HTMLFormElement>('#f2'))
		const extF1 = requireValue(root.querySelector<HTMLInputElement>('#ext-f1'))
		const ownF2 = requireValue(root.querySelector<HTMLInputElement>('#own-f2'))
		const first = createVeneerForm(f1, { guarded: false })
		const second = createVeneerForm(f2, { guarded: false })
		try {
			const spanF1 = requireValue(
				extF1.nextElementSibling instanceof HTMLElement ? extF1.nextElementSibling : undefined,
			)
			const spanF2 = requireValue(
				ownF2.nextElementSibling instanceof HTMLElement ? ownF2.nextElementSibling : undefined,
			)
			f1.requestSubmit()
			expect([
				spanF1.classList.contains('invalid-feedback'),
				spanF1.classList.contains('d-block'),
				spanF2.classList.contains('invalid-feedback'),
				spanF2.classList.contains('d-block'),
			]).toStrictEqual([true, true, true, false])
			// Destroying f2 must not strip f1's span even though it sits inside f2.
			second.destroy()
			expect([
				spanF1.classList.contains('invalid-feedback'),
				spanF1.classList.contains('d-block'),
			]).toStrictEqual([true, true])
		} finally {
			second.destroy()
			first.destroy()
			root.remove()
		}
	})

	it('refuses invalid binding leaves with FORM_OPTIONS', () => {
		const root = render('<form><input name="a"></form>')
		const host = requireValue(root.querySelector('form'))
		try {
			for (const raw of [
				'{"binding":{"summary":"bad"}}',
				'{"binding":{"feedback":{}}}',
				'{"binding":{"defer":"yes"}}',
				'{"binding":{"unknown":true}}',
			]) {
				const outcome = attempt(() => createVeneerForm(host, JSON.parse(raw)))
				expect([
					outcome.success,
					!outcome.success && isVeneerError(outcome.error) ? outcome.error.code : undefined,
				]).toStrictEqual([false, 'FORM_OPTIONS'])
			}
		} finally {
			root.remove()
		}
	})

	it("takes the sentence a feedback host holds as its field's message for rule and native refusals, over a rule message", async () => {
		const root = render(
			'<form>' +
				'<div data-vn-summary hidden></div>' +
				'<input name="vessel" required minlength="4">' +
				'<div class="invalid-feedback" data-vn-feedback="vessel">\n  Enter the name   of the vessel.\n</div>' +
				'<input name="email" type="email" required>' +
				'<div class="invalid-feedback" data-vn-feedback="email">Enter a full email address.</div>' +
				'<input name="code" pattern="[A-Z]{2}-[0-9]{2}">' +
				'<div class="invalid-feedback" data-vn-feedback="code">Enter a code like AB-12.</div>' +
				'<input name="count" type="number" min="1" max="5">' +
				'<div class="invalid-feedback" data-vn-feedback="count">Enter a count from 1 to 5.</div>' +
				'<input name="note" required>' +
				'<div class="invalid-feedback" data-vn-feedback="note">   </div>' +
				'<input name="port" required>' +
				'<div class="invalid-feedback" data-vn-feedback="port"></div>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		const externalPort = document.createElement('div')
		externalPort.textContent = 'Choose a port.'
		root.append(externalPort)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const vessel = requireValue(form.querySelector<HTMLInputElement>('input[name="vessel"]'))
		const email = requireValue(form.querySelector<HTMLInputElement>('input[name="email"]'))
		const code = requireValue(form.querySelector<HTMLInputElement>('input[name="code"]'))
		const count = requireValue(form.querySelector<HTMLInputElement>('input[name="count"]'))
		const vesselHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="vessel"]'))
		const emailHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="email"]'))
		const codeHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="code"]'))
		const countHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="count"]'))
		const noteHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="note"]'))
		const summary = requireValue(form.querySelector<HTMLElement>('[data-vn-summary]'))
		const adapter = createVeneerForm(form, {
			guarded: false,
			rules: { vessel: { minimum: 4 } },
			messages: { required: 'Rule message.' },
			binding: { feedback: new Map([['port', externalPort]]) },
		})
		try {
			expect([
				adapter.document.field('vessel')?.message,
				adapter.document.field('email')?.message,
				adapter.document.field('code')?.message,
				adapter.document.field('count')?.message,
				adapter.document.field('note')?.message,
				adapter.document.field('port')?.message,
			]).toStrictEqual([
				'Enter the name of the vessel.',
				'Enter a full email address.',
				'Enter a code like AB-12.',
				'Enter a count from 1 to 5.',
				undefined,
				'Choose a port.',
			])

			form.requestSubmit()
			expect([
				vesselHost.textContent,
				emailHost.textContent,
				noteHost.querySelector('[data-form-feedback]')?.textContent,
				externalPort.textContent,
				summary.querySelectorAll('[data-form-summary] li').length,
			]).toStrictEqual([
				'Enter the name of the vessel.',
				'Enter a full email address.',
				'Rule message.',
				'Choose a port.',
				4,
			])

			// Rule + native refusal together on vessel, and native-only refusals on email, code, and count.
			await userEvent.fill(vessel, 'ab')
			await userEvent.fill(email, 'not-an-email')
			await userEvent.fill(code, 'bad')
			await userEvent.fill(count, '99')
			form.requestSubmit()
			expect([
				vesselHost.textContent,
				emailHost.textContent,
				codeHost.textContent,
				countHost.textContent,
			]).toStrictEqual([
				'Enter the name of the vessel.',
				'Enter a full email address.',
				'Enter a code like AB-12.',
				'Enter a count from 1 to 5.',
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('empties a feedback host that holds a sentence while the form lives and returns its authored nodes on teardown', () => {
		const root = render(
			'<form id="live-form" data-vn-reserved>' +
				'<input name="code" required>' +
				'<div class="invalid-feedback" data-vn-feedback="code">Enter a code like <code>NP-12</code>.</div>' +
				'<button type="submit">Save</button>' +
				'</form>' +
				'<form id="throw-form">' +
				'<input name="title" required>' +
				'<div class="invalid-feedback" data-vn-feedback="title">Enter a <code>title</code>.</div>' +
				'</form>' +
				'<form id="reentrant-form">' +
				'<input name="name" required>' +
				'<div class="invalid-feedback" data-vn-feedback="name">Enter a <code>name</code>.</div>' +
				'</form>' +
				'<form id="ended-form">' +
				'<input name="port" required>' +
				'<div class="invalid-feedback" data-vn-feedback="port">Enter a <code>port</code>.</div>' +
				'</form>',
		)
		document.body.append(root)
		const liveForm = requireValue(root.querySelector<HTMLFormElement>('#live-form'))
		const liveHost = requireValue(liveForm.querySelector<HTMLElement>('[data-vn-feedback="code"]'))
		const liveCode = requireValue(liveHost.querySelector('code'))
		const liveAuthored = [...liveHost.childNodes]
		const adapter = createVeneerForm(liveForm, { guarded: false })
		try {
			// While live and untouched, the reserved host holds only the hidden binding span and no visible text.
			const liveSpan = requireValue(liveHost.querySelector<HTMLElement>('[data-form-feedback]'))
			expect([
				liveHost.childNodes.length,
				liveHost.firstElementChild === liveSpan,
				liveSpan.hidden,
				liveHost.innerText,
				liveHost.classList.contains('d-block'),
				liveHost.classList.contains('min-lh-1'),
				liveCode.isConnected,
			]).toStrictEqual([1, true, true, '', true, true, false])

			liveForm.requestSubmit()
			expect([liveSpan.hidden, liveHost.textContent]).toStrictEqual([
				false,
				'Enter a code like NP-12.',
			])

			adapter.destroy()
			expect([...liveHost.childNodes]).toStrictEqual(liveAuthored)
			expect([
				liveHost.querySelector('code') === liveCode,
				liveHost.className,
				liveHost.querySelector('[data-form-feedback]'),
			]).toStrictEqual([true, 'invalid-feedback', null])

			// Restore exact nodes after a construction throw that runs after hosts are emptied.
			const throwForm = requireValue(root.querySelector<HTMLFormElement>('#throw-form'))
			const throwHost = requireValue(
				throwForm.querySelector<HTMLElement>('[data-vn-feedback="title"]'),
			)
			const throwAuthored = [...throwHost.childNodes]
			const emptiedBeforeThrow: number[] = []
			const thrown = attempt(() =>
				createVeneerForm(throwForm, {
					guarded: false,
					on: Object.defineProperty({}, 'render', {
						enumerable: true,
						get: () => {
							emptiedBeforeThrow.push(throwHost.childNodes.length)
							throw new Error('hook boom')
						},
					}),
				}),
			)
			expect([thrown.success, emptiedBeforeThrow]).toStrictEqual([false, [0]])
			expect([...throwHost.childNodes]).toStrictEqual(throwAuthored)

			// Restore exact nodes after reentrant destroy inside initial binding render.
			const reentrantForm = requireValue(root.querySelector<HTMLFormElement>('#reentrant-form'))
			const reentrantHost = requireValue(
				reentrantForm.querySelector<HTMLElement>('[data-vn-feedback="name"]'),
			)
			const reentrantAuthored = [...reentrantHost.childNodes]
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerFormPlugin()
			const reentrant = createVeneerForm(reentrantForm, {
				guarded: false,
				binding: { on: { render: () => registry.component(plugin, reentrantForm)?.destroy() } },
			})
			expect([
				reentrant.destroyed,
				reentrantHost.querySelector('[data-form-feedback]'),
			]).toStrictEqual([true, null])
			expect([...reentrantHost.childNodes]).toStrictEqual(reentrantAuthored)

			// Restore exact nodes after a hook ends the adapter and then fails its construction.
			const endedForm = requireValue(root.querySelector<HTMLFormElement>('#ended-form'))
			const endedHost = requireValue(
				endedForm.querySelector<HTMLElement>('[data-vn-feedback="port"]'),
			)
			const endedAuthored = [...endedHost.childNodes]
			const emptiedAtEnd: number[] = []
			const ended = attempt(() =>
				createVeneerForm(endedForm, {
					guarded: false,
					binding: {
						on: {
							get render(): () => void {
								const live = registry.component(plugin, endedForm)
								for (const component of live === undefined ? [] : [live]) {
									emptiedAtEnd.push(endedHost.childNodes.length)
									component.destroy()
									throw new Error('ended')
								}
								return () => undefined
							},
						},
					},
				}),
			)
			expect([ended.success, emptiedAtEnd]).toStrictEqual([false, [0]])
			expect([...endedHost.childNodes]).toStrictEqual(endedAuthored)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('refuses a sentence beside a borrowed document with FORM_OPTIONS and a sentence that names no field with FORM_MARKUP', () => {
		const root = render(
			'<form id="borrowed">' +
				'<input name="title" required>' +
				'<div class="invalid-feedback" data-vn-feedback="title">Enter a title.</div>' +
				'</form>' +
				'<form id="borrowed-empty">' +
				'<input name="title" required>' +
				'<div class="invalid-feedback" data-vn-feedback="title">   </div>' +
				'</form>' +
				'<form id="unknown-text">' +
				'<input name="title" required>' +
				'<div class="invalid-feedback" data-vn-feedback="ghost">Missing field.</div>' +
				'</form>' +
				'<form id="unknown-blank">' +
				'<input name="title" required>' +
				'<div class="invalid-feedback" data-vn-feedback="ghost">   </div>' +
				'</form>',
		)
		const external = document.createElement('div')
		external.textContent = 'External sentence.'
		root.append(external)
		document.body.append(root)
		const borrowed = requireValue(root.querySelector<HTMLFormElement>('#borrowed'))
		const borrowedHost = requireValue(
			borrowed.querySelector<HTMLElement>('[data-vn-feedback="title"]'),
		)
		const borrowedNodes = [...borrowedHost.childNodes]
		const borrowedEmpty = requireValue(root.querySelector<HTMLFormElement>('#borrowed-empty'))
		const unknownText = requireValue(root.querySelector<HTMLFormElement>('#unknown-text'))
		const unknownHost = requireValue(
			unknownText.querySelector<HTMLElement>('[data-vn-feedback="ghost"]'),
		)
		const unknownNodes = [...unknownHost.childNodes]
		const unknownBlank = requireValue(root.querySelector<HTMLFormElement>('#unknown-blank'))
		const model = createAdapterFormDocument()
		const blankBorrowed = createVeneerForm(borrowedEmpty, { document: model, guarded: false })
		const blankUnknown = createVeneerForm(unknownBlank, { guarded: false })
		try {
			const direct = attempt(() => createVeneerForm(borrowed, { document: model, guarded: false }))
			expect([
				direct.success,
				!direct.success && isVeneerError(direct.error) ? direct.error.code : undefined,
				!direct.success && isVeneerError(direct.error)
					? direct.error.message.includes('title')
					: false,
				!direct.success && isVeneerError(direct.error) ? direct.error.context?.field : undefined,
				model.status,
			]).toStrictEqual([false, 'FORM_OPTIONS', true, 'title', 'editing'])
			expect([...borrowedHost.childNodes]).toStrictEqual(borrowedNodes)

			const resolved = attempt(() =>
				createVeneerForm(borrowedEmpty, {
					document: () => model,
					binding: { feedback: new Map([['title', external]]) },
					guarded: false,
				}),
			)
			blankBorrowed.destroy()
			const resolvedFresh = attempt(() =>
				createVeneerForm(borrowedEmpty, {
					document: () => model,
					binding: { feedback: new Map([['title', external]]) },
					guarded: false,
				}),
			)
			expect([
				resolved.success,
				resolvedFresh.success,
				!resolvedFresh.success && isVeneerError(resolvedFresh.error)
					? resolvedFresh.error.code
					: undefined,
				!resolvedFresh.success && isVeneerError(resolvedFresh.error)
					? resolvedFresh.error.message.includes('title')
					: false,
				external.textContent,
			]).toStrictEqual([true, false, 'FORM_OPTIONS', true, 'External sentence.'])

			const unknown = attempt(() => createVeneerForm(unknownText, { guarded: false }))
			expect([
				unknown.success,
				!unknown.success && isVeneerError(unknown.error) ? unknown.error.code : undefined,
				!unknown.success && isVeneerError(unknown.error) ? unknown.error.context?.field : undefined,
			]).toStrictEqual([false, 'FORM_MARKUP', 'ghost'])
			expect([...unknownHost.childNodes]).toStrictEqual(unknownNodes)

			expect(blankUnknown.document.field('title')?.rule?.required).toBe(true)
		} finally {
			blankBorrowed.destroy()
			blankUnknown.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the words of a custom rule and of an invalidation beside an authored sentence', async () => {
		const root = render(
			'<form>' +
				'<input name="vessel" required>' +
				'<div class="invalid-feedback" data-vn-feedback="vessel">Enter a vessel.</div>' +
				'<input name="port" required>' +
				'<div class="invalid-feedback" data-vn-feedback="port">Enter a port.</div>' +
				'<input name="code">' +
				'<div class="invalid-feedback" data-vn-feedback="code">Enter a code.</div>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const vessel = requireValue(form.querySelector<HTMLInputElement>('input[name="vessel"]'))
		const code = requireValue(form.querySelector<HTMLInputElement>('input[name="code"]'))
		const vesselHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="vessel"]'))
		const portHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="port"]'))
		const codeHost = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="code"]'))
		const adapter = createVeneerForm(form, {
			guarded: false,
			rules: {
				vessel: {
					custom: (value) => (value === 'Blocked' ? 'Vessel is blocked.' : true),
				},
				port: {
					custom: () => 'Port is closed.',
				},
			},
		})
		try {
			// Custom rule alone on vessel; named rule plus custom on port.
			await userEvent.fill(vessel, 'Blocked')
			form.requestSubmit()
			expect([vesselHost.textContent, portHost.textContent]).toStrictEqual([
				'Vessel is blocked.',
				'Enter a port.\nPort is closed.',
			])

			// External invalidation alone on code, and named rule plus invalidation on vessel.
			await userEvent.clear(vessel)
			await userEvent.fill(code, 'NP-12')
			adapter.document.invalidate('code', 'Code already taken.')
			form.requestSubmit()
			adapter.document.invalidate('vessel', 'Server refused vessel.')
			expect([codeHost.textContent, vesselHost.textContent]).toStrictEqual([
				'Code already taken.',
				'Enter a vessel.\nServer refused vessel.',
			])

			// Authored setCustomValidity keeps its own text.
			adapter.document.clear()
			code.setCustomValidity('Browser custom check.')
			form.requestSubmit()
			expect(codeHost.textContent).toBe('Browser custom check.')
			code.setCustomValidity('')
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reads feedback host sentences at construction alone and ignores a host added or changed later', async () => {
		const root = render(
			'<form>' +
				'<input name="title" required>' +
				'<input name="note" required>' +
				'<div class="invalid-feedback" data-vn-feedback="title">Enter a title.</div>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const errors = createRecorder<readonly [unknown]>()
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: { error: ({ detail }) => errors.handler(detail.error) },
		})
		try {
			const lateNote = document.createElement('div')
			lateNote.setAttribute('data-vn-feedback', 'note')
			lateNote.textContent = 'Late note sentence.'
			const lateGhost = document.createElement('div')
			lateGhost.setAttribute('data-vn-feedback', 'ghost')
			lateGhost.textContent = 'Late ghost sentence.'
			form.append(lateNote, lateGhost)
			await waitForDelay(15)

			expect([
				adapter.document.field('title')?.message,
				adapter.document.field('note')?.message,
				errors.count,
			]).toStrictEqual(['Enter a title.', undefined, 0])

			form.requestSubmit()
			expect([
				requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="title"]')).textContent,
				lateNote.textContent,
			]).toStrictEqual(['Enter a title.', 'Late note sentence.'])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('takes the sentence from the first feedback host in document order when two hosts name one field', () => {
		const root = render(
			'<form>' +
				'<input name="title" required>' +
				'<div id="first" class="invalid-feedback" data-vn-feedback="title">First sentence.</div>' +
				'<div id="second" class="invalid-feedback" data-vn-feedback="title">Second sentence.</div>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const first = requireValue(form.querySelector<HTMLElement>('#first'))
		const second = requireValue(form.querySelector<HTMLElement>('#second'))
		const adapter = createVeneerForm(form, { guarded: false })
		try {
			const firstSpan = requireValue(first.querySelector<HTMLElement>('[data-form-feedback]'))
			expect([
				adapter.document.field('title')?.message,
				first.childNodes.length,
				first.firstElementChild === firstSpan,
				firstSpan.hidden,
				first.innerText,
				second.textContent,
			]).toStrictEqual(['First sentence.', 1, true, true, '', 'Second sentence.'])

			form.requestSubmit()
			expect([first.textContent, second.textContent]).toStrictEqual([
				'First sentence.',
				'Second sentence.',
			])

			adapter.destroy()
			expect([first.textContent, second.textContent]).toStrictEqual([
				'First sentence.',
				'Second sentence.',
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('moves focus from the submit control to the first field refused outside the schema', async () => {
		const root = render(
			'<form>' +
				'<input name="alpha" required>' +
				'<input name="beta" required>' +
				'<div id="hidden-pane" hidden><input name="gamma" required></div>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const gamma = requireValue(form.querySelector<HTMLInputElement>('input[name="gamma"]'))
		const pane = requireValue(form.querySelector<HTMLElement>('#hidden-pane'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const submissions: FormSubmission[] = []
		const revealed = createRecorder<readonly [string]>()
		const adapter = createVeneerForm(form, {
			guarded: false,
			binding: {
				reveal: (name) => {
					revealed.handler(name)
					pane.hidden = false
				},
			},
			on: { submit: ({ detail }) => submissions.push(detail.submission) },
		})
		try {
			await userEvent.fill(alpha, 'One')
			await userEvent.fill(beta, 'Two')
			adapter.document.fill('gamma', 'Three')
			await userEvent.click(submit)
			expect(document.activeElement).toBe(submit)
			const first = requireValue(submissions[0])
			adapter.document.invalidate('beta', 'Beta refused.', first)
			adapter.document.invalidate('gamma', 'Gamma refused.', first)
			adapter.document.abort(first)
			await waitForCondition(
				// The seat on the submit control, form-63.
				'outside refusal moves focus from submit control to first refused field',
				() => document.activeElement === beta,
			)
			expect([document.activeElement, revealed.calls]).toStrictEqual([beta, []])

			await userEvent.fill(beta, 'Two fixed')
			adapter.document.fill('gamma', 'Three fixed')
			await userEvent.click(submit)
			expect(document.activeElement).toBe(submit)
			const second = requireValue(submissions[1])
			adapter.document.abort(second)
			adapter.document.invalidate('gamma', 'Gamma refused inside hidden pane.')
			await waitForCondition(
				'abort followed by invalidation reveals and focuses a hidden refused field',
				() => document.activeElement === gamma,
			)
			expect([document.activeElement, pane.hidden, revealed.calls]).toStrictEqual([
				gamma,
				false,
				[['gamma']],
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('moves focus from the document body to the first field refused outside the schema', async () => {
		const root = render(
			'<form>' +
				'<input name="alpha" required>' +
				'<input name="beta" required>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const submissions: FormSubmission[] = []
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: { submit: ({ detail }) => submissions.push(detail.submission) },
		})
		try {
			await userEvent.fill(alpha, 'One')
			await userEvent.fill(beta, 'Two')
			await userEvent.click(submit)
			submit.blur()
			expect(document.activeElement).toBe(document.body)
			const receipt = requireValue(submissions[0])
			adapter.document.invalidate('beta', 'Beta refused.', receipt)
			adapter.document.abort(receipt)
			await waitForCondition(
				// The seat on the body, form-64.
				'outside refusal moves focus from body to first refused field',
				() => document.activeElement === beta,
			)
			expect(document.activeElement).toBe(beta)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('leaves focus on another field during an outside refusal', async () => {
		const root = render(
			'<form>' +
				'<input name="alpha" required>' +
				'<input name="beta" required>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const submissions: FormSubmission[] = []
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: { submit: ({ detail }) => submissions.push(detail.submission) },
		})
		try {
			await userEvent.fill(alpha, 'One')
			await userEvent.fill(beta, 'Two')
			await userEvent.click(submit)
			alpha.focus()
			expect(document.activeElement).toBe(alpha)
			const receipt = requireValue(submissions[0])
			adapter.document.invalidate('beta', 'Beta refused.', receipt)
			adapter.document.abort(receipt)
			await waitForDelay(20)
			// The seat on another field, form-65.
			expect([document.activeElement, beta.getAttribute('aria-invalid')]).toStrictEqual([
				alpha,
				'true',
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reports refused schema and native fields one time in schema order behind focus and render, and repeats on a second refused submit', async () => {
		const root = render(
			'<form>' +
				'<button type="submit">Save</button>' +
				'<input name="alpha" required>' +
				'<input name="beta" type="email" required>' +
				'<input type="checkbox" name="gamma" required>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const gamma = requireValue(form.querySelector<HTMLInputElement>('input[name="gamma"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const log: string[] = []
		const snapshots: Array<{
			readonly fields: readonly string[]
			readonly bubbles: boolean
			readonly cancelable: boolean
			readonly active: Element | null
		}> = []
		const adapter = createVeneerForm(form, {
			guarded: false,
			rules: {
				alpha: { custom: (value) => (value === 'Blocked' ? 'Alpha blocked.' : true) },
			},
			on: {
				render: () => log.push('render'),
				refuse: (event) => {
					log.push('refuse')
					snapshots.push({
						fields: event.detail.fields,
						bubbles: event.bubbles,
						cancelable: event.cancelable,
						active: document.activeElement,
					})
				},
			},
		})
		try {
			// Both native check and schema rule refuse alpha and beta, while gamma fails natively alone.
			await userEvent.fill(beta, 'not-an-email')
			log.length = 0
			await userEvent.click(submit)
			expect(snapshots).toStrictEqual([
				{
					fields: ['alpha', 'beta', 'gamma'],
					bubbles: true,
					cancelable: false,
					active: alpha,
				},
			])
			expect(log.at(-2)).toBe('render')
			expect(log.at(-1)).toBe('refuse')

			// Two refused submits in a row emit refuse.vn.form one time each.
			await userEvent.click(submit)
			expect(snapshots).toHaveLength(2)
			expect(snapshots[1]).toStrictEqual({
				fields: ['alpha', 'beta', 'gamma'],
				bubbles: true,
				cancelable: false,
				active: alpha,
			})

			// Native-only refusal on gamma (no schema error).
			await userEvent.fill(alpha, 'Valid')
			await userEvent.fill(beta, 'ada@example.test')
			snapshots.length = 0
			await userEvent.click(submit)
			expect(snapshots).toStrictEqual([
				{
					fields: ['gamma'],
					bubbles: true,
					cancelable: false,
					active: gamma,
				},
			])

			// Schema-only refusal on alpha (passes native validity).
			await userEvent.click(gamma)
			await userEvent.fill(alpha, 'Blocked')
			snapshots.length = 0
			await userEvent.click(submit)
			expect(snapshots).toStrictEqual([
				{
					fields: ['alpha'],
					bubbles: true,
					cancelable: false,
					active: alpha,
				},
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reveals a listed summary and emits render before reporting a refusal', async () => {
		const root = render(
			'<form>' +
				'<aside data-vn-summary hidden></aside>' +
				'<input name="alpha" required>' +
				'<input name="beta">' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const summary = requireValue(form.querySelector<HTMLElement>('[data-vn-summary]'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const events: Array<readonly [string, boolean, Element | null]> = []
		const fields: Array<readonly string[]> = []
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: {
				render: () => events.push(['render', summary.hidden === true, document.activeElement]),
				refuse: ({ detail }) => {
					events.push(['refuse', summary.hidden === true, document.activeElement])
					fields.push(detail.fields)
				},
			},
		})
		try {
			await userEvent.click(alpha)
			await userEvent.click(beta)
			beta.blur()
			expect([summary.hidden, fields]).toStrictEqual([true, []])

			events.length = 0
			await userEvent.click(submit)
			expect(events).toStrictEqual([
				['render', false, alpha],
				['refuse', false, alpha],
			])
			expect(fields).toStrictEqual([['alpha']])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('omits undeclared controls from refused field names', async () => {
		const root = render(
			'<form>' +
				'<input name="alpha" required>' +
				'<input name="ghost" required>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const model = createForm({
			fields: [{ name: 'alpha', control: 'text', rule: { required: true } }],
		})
		const refusals: Array<readonly string[]> = []
		const submits = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		const adapter = createVeneerForm(form, {
			document: model,
			guarded: false,
			on: {
				refuse: ({ detail }) => refusals.push(detail.fields),
				submit: submits.handler,
			},
		})
		try {
			await userEvent.click(submit)
			expect(refusals).toStrictEqual([['alpha']])

			await userEvent.fill(alpha, 'Declared')
			await userEvent.click(submit)
			expect([refusals, submits.count]).toStrictEqual([[['alpha']], 1])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('reports an outside refusal one time in schema order behind binding focus and render', async () => {
		const root = render(
			'<form>' +
				'<aside data-vn-summary hidden></aside>' +
				'<input name="alpha" required>' +
				'<input name="beta" required>' +
				'<input name="gamma" required>' +
				'<button type="submit">Save</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const summary = requireValue(form.querySelector<HTMLElement>('[data-vn-summary]'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const gamma = requireValue(form.querySelector<HTMLInputElement>('input[name="gamma"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const submissions: FormSubmission[] = []
		const log: string[] = []
		const snapshots: Array<{
			readonly fields: readonly string[]
			readonly active: Element | null
			readonly summaryHidden: boolean
		}> = []
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: {
				submit: ({ detail }) => submissions.push(detail.submission),
				render: () => log.push('render'),
				refuse: ({ detail }) => {
					log.push('refuse')
					snapshots.push({
						fields: detail.fields,
						active: document.activeElement,
						summaryHidden: summary.hidden === true,
					})
				},
			},
		})
		try {
			await userEvent.fill(alpha, 'One')
			await userEvent.fill(beta, 'Two')
			await userEvent.fill(gamma, 'Three')
			await userEvent.click(submit)
			const first = requireValue(submissions[0])
			log.length = 0
			adapter.document.invalidate('gamma', 'Gamma refused.', first)
			adapter.document.invalidate('beta', 'Beta refused.', first)
			adapter.document.abort(first)
			// Refusal waits for the binding's focus microtask.
			expect([snapshots.length, summary.hidden]).toStrictEqual([0, false])
			await waitForCondition('outside refusal emits after focus', () => snapshots.length === 1)
			expect(snapshots[0]).toStrictEqual({
				fields: ['beta', 'gamma'],
				active: gamma,
				summaryHidden: false,
			})
			expect(log.at(-2)).toBe('render')
			expect(log.at(-1)).toBe('refuse')

			// Abort followed by invalidations in one task also reports one time in schema order.
			await userEvent.fill(beta, 'Two fixed')
			await userEvent.fill(gamma, 'Three fixed')
			await userEvent.click(submit)
			const second = requireValue(submissions[1])
			log.length = 0
			adapter.document.abort(second)
			adapter.document.invalidate('gamma', 'Gamma refused again.')
			adapter.document.invalidate('alpha', 'Alpha refused.')
			expect(snapshots).toHaveLength(1)
			await waitForCondition('second outside refusal emits', () => snapshots.length === 2)
			expect(snapshots[1]).toStrictEqual({
				fields: ['alpha', 'gamma'],
				active: gamma,
				summaryHidden: false,
			})
			expect(log.at(-2)).toBe('render')
			expect(log.at(-1)).toBe('refuse')
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('skips refusal events on blur, reset, accept, passing or pending submits, plain abort, overtaken abort, and idle invalidation', async () => {
		const root = render(
			'<form>' +
				'<input name="alpha" required>' +
				'<input name="beta">' +
				'<button type="submit">Save</button>' +
				'<button type="reset">Reset</button>' +
				'</form>',
		)
		document.body.append(root)
		const form = requireValue(root.querySelector('form'))
		const alpha = requireValue(form.querySelector<HTMLInputElement>('input[name="alpha"]'))
		const beta = requireValue(form.querySelector<HTMLInputElement>('input[name="beta"]'))
		const submit = requireValue(form.querySelector<HTMLButtonElement>('button[type="submit"]'))
		const reset = requireValue(form.querySelector<HTMLButtonElement>('button[type="reset"]'))
		const submissions: FormSubmission[] = []
		const refusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const adapter = createVeneerForm(form, {
			guarded: false,
			on: {
				submit: ({ detail }) => submissions.push(detail.submission),
				refuse: refusals.handler,
			},
		})
		try {
			// Blur validation emits nothing.
			await userEvent.click(alpha)
			await userEvent.click(beta)
			expect([alpha.classList.contains('is-invalid'), refusals.count]).toStrictEqual([true, 0])

			// Reset and clear emit nothing.
			await userEvent.click(reset)
			adapter.document.clear()
			expect(refusals.count).toBe(0)

			// Canceled submit emits nothing.
			form.addEventListener('submit', (event) => event.preventDefault(), {
				once: true,
				capture: true,
			})
			await userEvent.click(submit)
			expect(refusals.count).toBe(0)

			// Passing submit, duplicate pending submit, and accept emit nothing.
			await userEvent.fill(alpha, 'One')
			await userEvent.click(submit)
			await userEvent.click(submit)
			const first = requireValue(submissions[0])
			expect(adapter.document.accept(first)).toBe(true)
			expect(refusals.count).toBe(0)

			// Plain abort without rule-less errors emits nothing, even when a render microtask invalidates later.
			await userEvent.click(submit)
			const second = requireValue(submissions[1])
			form.addEventListener(
				VENEER_FORM_EVENTS.render,
				() => queueMicrotask(() => adapter.document.invalidate('alpha', 'Late microtask.')),
				{ once: true },
			)
			adapter.document.abort(second)
			await waitForDelay(20)
			expect(refusals.count).toBe(0)
			await userEvent.fill(alpha, 'One fixed')

			// Aborted receipt overtaken by clear before settlement emits nothing.
			await userEvent.click(submit)
			const third = requireValue(submissions[2])
			adapter.document.abort(third)
			adapter.document.invalidate('alpha', 'Overtaken.')
			adapter.document.clear()
			await waitForDelay(20)
			expect(refusals.count).toBe(0)

			// Invalidation followed by accept emits nothing.
			await userEvent.click(submit)
			const fourth = requireValue(submissions[3])
			adapter.document.invalidate('alpha', 'Accepted anyway.', fourth)
			expect(adapter.document.accept(fourth)).toBe(true)
			await waitForDelay(20)
			expect(refusals.count).toBe(0)

			// Idle invalidation without a pending receipt emits nothing.
			adapter.document.invalidate('alpha', 'Idle refusal.')
			await waitForDelay(20)
			expect(refusals.count).toBe(0)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('survives destruction, reset, and resubmission inside a refusal handler and emits nothing from a destroyed adapter', async () => {
		const root = render(
			'<form id="destroy-sync"><input name="alpha" required><button type="submit">Save</button></form>' +
				'<form id="destroy-before"><input name="alpha" value="One" required><button type="submit">Save</button></form>' +
				'<form id="destroy-outside"><input name="alpha" value="One" required><button type="submit">Save</button></form>' +
				'<form id="reset-inside"><aside data-vn-summary hidden></aside><input name="alpha" required><button type="submit">Save</button></form>' +
				'<form id="resubmit-inside"><input name="alpha" value="Initial" required><button type="submit">Save</button></form>',
		)
		document.body.append(root)
		const destroySyncForm = requireValue(root.querySelector<HTMLFormElement>('#destroy-sync'))
		const destroyBeforeForm = requireValue(root.querySelector<HTMLFormElement>('#destroy-before'))
		const destroyOutsideForm = requireValue(root.querySelector<HTMLFormElement>('#destroy-outside'))
		const resetInsideForm = requireValue(root.querySelector<HTMLFormElement>('#reset-inside'))
		const resetSummary = requireValue(
			resetInsideForm.querySelector<HTMLElement>('[data-vn-summary]'),
		)
		const resubmitInsideForm = requireValue(root.querySelector<HTMLFormElement>('#resubmit-inside'))
		const resubmitAlpha = requireValue(
			resubmitInsideForm.querySelector<HTMLInputElement>('input[name="alpha"]'),
		)

		const syncRefusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const destroySync = createVeneerForm(destroySyncForm, {
			guarded: false,
			on: {
				refuse: (event) => {
					syncRefusals.handler(event)
					destroySync.destroy()
				},
			},
		})

		const beforeReceipts: FormSubmission[] = []
		const beforeRefusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const destroyBefore = createVeneerForm(destroyBeforeForm, {
			guarded: false,
			on: {
				submit: ({ detail }) => beforeReceipts.push(detail.submission),
				refuse: beforeRefusals.handler,
			},
		})

		const outsideReceipts: FormSubmission[] = []
		const outsideRefusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const destroyOutside = createVeneerForm(destroyOutsideForm, {
			guarded: false,
			on: {
				submit: ({ detail }) => outsideReceipts.push(detail.submission),
				refuse: (event) => {
					outsideRefusals.handler(event)
					destroyOutside.destroy()
				},
			},
		})

		const resetRefusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const resetInside = createVeneerForm(resetInsideForm, {
			guarded: false,
			on: {
				refuse: (event) => {
					resetRefusals.handler(event)
					resetInsideForm.reset()
				},
			},
		})

		const resubmitReceipts: FormSubmission[] = []
		const resubmitRefusals = createRecorder<readonly [VeneerFormEventMap['refuse']]>()
		const resubmitSubmits = createRecorder<readonly [VeneerFormEventMap['submit']]>()
		const resubmitInside = createVeneerForm(resubmitInsideForm, {
			guarded: false,
			on: {
				refuse: (event) => {
					resubmitRefusals.handler(event)
					resubmitAlpha.value = 'Fixed'
					resubmitAlpha.dispatchEvent(new Event('input', { bubbles: true }))
					resubmitInsideForm.requestSubmit()
				},
				submit: (event) => {
					resubmitSubmits.handler(event)
					resubmitReceipts.push(event.detail.submission)
				},
			},
		})

		try {
			// Destroy inside sync refusal handler, then submit again while destroyed.
			destroySyncForm.requestSubmit()
			expect([
				syncRefusals.count,
				destroySync.destroyed,
				destroySync.binding.destroyed,
			]).toStrictEqual([1, true, true])
			destroySyncForm.addEventListener('submit', (event) => event.preventDefault())
			destroySyncForm.requestSubmit()
			expect(syncRefusals.count).toBe(1)

			// Destroy before outside refusal microtask settles emits nothing.
			destroyBeforeForm.requestSubmit()
			const beforeReceipt = requireValue(beforeReceipts[0])
			destroyBefore.document.invalidate('alpha', 'Late.', beforeReceipt)
			destroyBefore.document.abort(beforeReceipt)
			destroyBefore.destroy()
			await waitForDelay(20)
			expect([destroyBefore.destroyed, beforeRefusals.count]).toStrictEqual([true, 0])

			// Destroy inside outside refusal handler.
			destroyOutsideForm.requestSubmit()
			const outsideReceipt = requireValue(outsideReceipts[0])
			destroyOutside.document.invalidate('alpha', 'Taken.', outsideReceipt)
			destroyOutside.document.abort(outsideReceipt)
			await waitForCondition('outside refusal fires and destroys', () => destroyOutside.destroyed)
			expect([outsideRefusals.count, destroyOutside.binding.destroyed]).toStrictEqual([1, true])

			// Reset inside refusal handler clears summary without emitting again.
			resetInsideForm.requestSubmit()
			expect([resetRefusals.count, resetSummary.hidden]).toStrictEqual([1, true])

			// Resubmit synchronously inside an outside refusal handler prepares a fresh receipt cleanly.
			resubmitInsideForm.requestSubmit()
			const initialReceipt = requireValue(resubmitReceipts[0])
			resubmitInside.document.invalidate('alpha', 'Retry.', initialReceipt)
			resubmitInside.document.abort(initialReceipt)
			await waitForCondition(
				'reentrant submit inside refusal handler prepares a second receipt',
				() => resubmitSubmits.count === 2,
			)
			expect([
				resubmitRefusals.count,
				resubmitSubmits.count,
				resubmitSubmits.calls[1]?.[0].detail.submission.values,
			]).toStrictEqual([1, 2, { alpha: 'Fixed' }])
		} finally {
			destroySync.destroy()
			destroyBefore.destroy()
			destroyOutside.destroy()
			resetInside.destroy()
			resubmitInside.destroy()
			root.remove()
		}
	})

	it('places a message with no element after the last control of its field and keeps no line for it under reserved', () => {
		const sheets = [stylesheet, styles].map((text) => adoptSheet(text))
		const root = render(
			'<form data-vn-reserved>' +
				'<input class="form-control" name="vessel" required aria-label="Vessel">' +
				'<input type="radio" name="berth" value="north" required aria-label="North">' +
				'<input type="radio" name="berth" value="south" aria-label="South">' +
				'<input type="checkbox" name="crew" value="pilot" aria-label="Pilot">' +
				'<input type="checkbox" name="crew" value="mate" aria-label="Mate">' +
				'</form>',
		)
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host, { guarded: false, rules: { crew: { minimum: 1 } } })
		try {
			const spans = ['vessel', 'berth', 'crew'].map((name) =>
				requireValue(host.querySelector<HTMLElement>(`[data-form-feedback="${name}"]`)),
			)
			const places = ['[name="vessel"]', '[value="south"]', '[value="mate"]']
			expect(spans.map((span, index) => span.matches(`${places[index]} + span`))).toStrictEqual([
				true,
				true,
				true,
			])
			expect(
				spans.map((span) => [
					span.classList.contains('min-lh-1'),
					span.getBoundingClientRect().height,
				]),
			).toStrictEqual([
				[false, 0],
				[false, 0],
				[false, 0],
			])
			host.requestSubmit()
			expect(
				spans.map((span) => span.textContent !== '' && span.getBoundingClientRect().height > 0),
			).toStrictEqual([true, true, true])
		} finally {
			adapter.destroy()
			root.remove()
			for (const sheet of sheets) sheet.release()
		}
	})

	it('paints the changed mark on form-control-flush alone', () => {
		const sheets = [stylesheet, styles].map((text) => adoptSheet(text))
		const root = render(
			'<form>' +
				'<input class="form-control" name="plain" aria-label="Plain">' +
				'<input class="form-control form-control-flush" name="flush" aria-label="Flush">' +
				'<textarea class="form-control" name="note" aria-label="Note"></textarea>' +
				'<select class="form-select" name="port" aria-label="Port"><option>Riga</option><option>Oslo</option></select>' +
				'<input class="form-check-input" type="checkbox" name="terms" aria-label="Terms">' +
				'<input class="form-range" type="range" name="speed" aria-label="Speed">' +
				'</form>',
		)
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host, { guarded: false })
		try {
			const controls = [...host.querySelectorAll<HTMLElement>('[name]')]
			for (const control of controls) control.style.transition = 'none'
			for (const [name, value] of Object.entries({
				plain: 'A',
				flush: 'A',
				note: 'A',
				port: 'Oslo',
				terms: true,
				speed: 9,
			}))
				adapter.document.fill(name, value)
			expect(controls.map((control) => control.hasAttribute(CHANGED))).toStrictEqual(
				controls.map(() => true),
			)
			const painted = controls.filter((control) => {
				const [marked, bare] = [true, false].map((mark) => {
					control.toggleAttribute(CHANGED, mark)
					const style = getComputedStyle(control)
					return [...style].map((name) => style.getPropertyValue(name)).join('|')
				})
				return marked !== bare
			})
			expect(painted.map((control) => control.getAttribute('name'))).toStrictEqual(['flush'])
		} finally {
			adapter.destroy()
			root.remove()
			for (const sheet of sheets) sheet.release()
		}
	})

	it('hands feedback, summary, defer, reveal, presentations, on, and error of the binding option to the binding', async () => {
		const root = render(
			'<form><input name="vessel" required><input name="port" required><button type="button">Port</button><button type="submit">Save</button></form><p></p><aside></aside>',
		)
		const host = requireValue(root.querySelector('form'))
		const vessel = requireValue(host.querySelector<HTMLInputElement>('[name="vessel"]'))
		const port = requireValue(host.querySelector<HTMLInputElement>('[name="port"]'))
		const proxy = requireValue(host.querySelector<HTMLButtonElement>('[type="button"]'))
		const save = requireValue(host.querySelector<HTMLButtonElement>('[type="submit"]'))
		const feedback = requireValue(root.querySelector('p'))
		const summary = requireValue(root.querySelector('aside'))
		const reveals = createRecorder<readonly [string]>()
		const receipts = createRecorder<readonly [FormSubmission]>()
		const errors = createRecorder<readonly [unknown, string]>()
		const failure = new Error('No berth')
		const adapter = createVeneerForm(host, {
			guarded: false,
			binding: {
				feedback: new Map([['vessel', feedback]]),
				summary,
				defer: true,
				reveal: (name) => {
					reveals.handler(name)
					vessel.hidden = false
				},
				presentations: new Map([[port, proxy]]),
				on: {
					submit: (receipt) => {
						receipts.handler(receipt)
						throw failure
					},
				},
				error: errors.handler,
			},
		})
		try {
			const press = { bubbles: true, isPrimary: true, pointerId: 1 }
			save.dispatchEvent(new PointerEvent('pointerdown', press))
			vessel.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
			expect(vessel.classList.contains('is-invalid')).toBe(false)
			save.dispatchEvent(new PointerEvent('pointercancel', press))
			await waitForCondition('the held blur ends', () => vessel.classList.contains('is-invalid'))
			vessel.hidden = true
			proxy.hidden = true
			host.requestSubmit()
			expect(reveals.calls).toStrictEqual([['vessel']])
			expect(document.activeElement).toBe(vessel)
			expect([
				feedback.textContent,
				summary.querySelectorAll('li').length,
				proxy.getAttribute('aria-invalid'),
			]).toStrictEqual(['This field is required', 2, 'true'])
			adapter.document.fill('vessel', 'Dispatch')
			adapter.document.fill('port', 'Riga')
			host.requestSubmit()
			expect(receipts.count).toBe(1)
			expect(errors.calls).toStrictEqual([[failure, 'submit']])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('prevents the native submission of a passed submit and of a refused one with no listener of its own', async () => {
		const root = render(
			'<form action="/tests/fixtures/bootstrap/pass.json"><input name="vessel" required></form><iframe title="Native submission destination"></iframe>',
		)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const frame = requireValue(root.querySelector('iframe'))
		frame.name = crypto.randomUUID()
		host.target = frame.name
		const sends = createRecorder<readonly [Event]>()
		const states: boolean[] = []
		host.addEventListener('formdata', sends.handler)
		root.addEventListener('submit', (event) => states.push(event.defaultPrevented))
		const adapter = createVeneerForm(host, { guarded: false })
		try {
			host.requestSubmit()
			input.value = 'Dispatch'
			host.requestSubmit()
			await waitForDelay()
			expect(adapter.document.pending?.values).toStrictEqual({ vessel: 'Dispatch' })
			expect(states).toStrictEqual([true, true])
			expect(sends.count).toBe(0)
			adapter.document.accept(requireValue(adapter.document.pending))
			const passes = createRecorder<readonly [Event]>()
			host.addEventListener('submit.vn.form', passes.handler)
			host.requestSubmit()
			await waitForDelay()
			expect([passes.count, states, sends.count]).toStrictEqual([1, [true, true, true], 0])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reports a failed read, a failed write, a submit under a waiting receipt, and a control of an unknown name in error.vn.form', async () => {
		const root = render(
			'<form><input name="vessel" value="Dispatch"><input name="port" value="Riga"></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const vessel = requireValue(host.querySelector<HTMLInputElement>('[name="vessel"]'))
		const port = requireValue(host.querySelector<HTMLInputElement>('[name="port"]'))
		const codes: unknown[] = []
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: { error: ({ detail }) => codes.push(Reflect.get(Object(detail.error), 'code')) },
		})
		try {
			vessel.value = 'x'.repeat(STRING_LIMIT + 1)
			vessel.dispatchEvent(new Event('input', { bubbles: true }))
			expect([...new Set(codes.splice(0))]).toStrictEqual(['CONTROL'])
			expect(adapter.document.values.vessel).toBe('Dispatch')
			vessel.value = 'Dispatch'
			vessel.dispatchEvent(new Event('input', { bubbles: true }))
			port.type = 'number'
			adapter.document.fill('port', 'Oslo')
			expect([...new Set(codes.splice(0))]).toStrictEqual(['CONTROL'])
			expect(port.value).toBe('')
			port.type = 'text'
			adapter.binding.refresh()
			await waitForDelay()
			expect([port.value, codes]).toStrictEqual(['Oslo', []])
			host.requestSubmit()
			expect(codes).toStrictEqual([])
			host.requestSubmit()
			expect(codes.splice(0)).toStrictEqual(['PENDING'])
			const extra = document.createElement('input')
			extra.name = 'extra'
			host.append(extra)
			await waitForCondition('the unknown name is reported', () => codes.length > 0)
			expect(codes).toStrictEqual(['FORM_MARKUP'])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('refuses an option of no row, a value of another form, and a resolver of another value with FORM_OPTIONS', () => {
		const root = render('<form><input name="vessel"></form>')
		const host = requireValue(root.querySelector('form'))
		try {
			const outcomes = [
				...[
					'{ "documents": true }',
					'{ "document": 5 }',
					'{ "rules": 5 }',
					'{ "rules": { "vessel": { "required": "yes" } } }',
					'{ "messages": 5 }',
					'{ "messages": { "required": 5 } }',
					'{ "binding": 5 }',
					'{ "guarded": "yes" }',
					'{ "reserved": 1 }',
					'{ "on": 5 }',
					'{ "on": { "submit": 5 } }',
				].map((raw) => ({
					raw,
					outcome: attempt(() => createVeneerForm(host, JSON.parse(raw))),
				})),
				...['{}', 'null'].map((raw) => ({
					raw,
					outcome: attempt(() => createVeneerForm(host, { document: () => JSON.parse(raw) })),
				})),
			]
			for (const { raw, outcome } of outcomes)
				expect([
					raw,
					!outcome.success && isVeneerError(outcome.error) ? outcome.error.code : undefined,
				]).toStrictEqual([raw, 'FORM_OPTIONS'])
			expect(host.hasAttribute('novalidate')).toBe(false)
			const rows: ReadonlyArray<{ readonly markup: string; readonly rule: FieldRule }> = [
				{ markup: '<select name="entry"><option>a</option></select>', rule: { minimum: 1 } },
				{ markup: '<input name="entry" type="checkbox">', rule: { maximum: 1 } },
				{ markup: '<input name="entry">', rule: { step: 5 } },
				{ markup: '<input name="entry" type="number">', rule: { pattern: '^1' } },
				{ markup: '<input name="entry" type="date">', rule: { minimum: 5 } },
				{ markup: '<input name="entry" type="file">', rule: { email: true } },
			]
			for (const { markup, rule } of rows) {
				const container = render(`<form>${markup}</form>`)
				const outcome = attempt(() =>
					createVeneerForm(requireValue(container.querySelector('form')), {
						rules: { entry: rule },
					}),
				)
				container.remove()
				expect([
					markup,
					!outcome.success && isVeneerError(outcome.error) ? outcome.error.code : undefined,
				]).toStrictEqual([markup, 'FORM_OPTIONS'])
			}
			const adapter = createVeneerForm(host, { document: () => undefined })
			expect(adapter.document.field('vessel')?.control).toBe('text')
			adapter.destroy()
		} finally {
			root.remove()
		}
	})

	it('sets novalidate while it lives and leaves the checks of a form that the plugin refused to the browser', () => {
		const root = render(
			'<form data-vn-form><input name="vessel" required aria-label="Vessel"></form>' +
				'<form data-vn-form><input name="period" type="month" required aria-label="Period"></form>',
		)
		const [bound, refused] = [...root.querySelectorAll('form')]
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('FORM_MARKUP', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const scope = createVeneer(root, { plugins: [createVeneerFormPlugin()] })
		const submits = createRecorder<readonly [EventTarget | null]>()
		const checks = createRecorder<readonly [Event]>()
		root.addEventListener('submit', ({ target }) => submits.handler(target))
		requireValue(refused).addEventListener('invalid', checks.handler, { capture: true })
		try {
			expect([
				errors.count,
				requireValue(bound).noValidate,
				requireValue(refused).noValidate,
			]).toStrictEqual([1, true, false])
			requireValue(refused).requestSubmit()
			expect([submits.count, checks.count]).toStrictEqual([0, 1])
			requireValue(bound).requestSubmit()
			expect(submits.calls).toStrictEqual([[bound]])
			scope.destroy()
			expect(requireValue(bound).noValidate).toBe(false)
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it('hides the sentence of a field before the start and shows it for each rule of an attribute and of rules but custom', async () => {
		const sheets = [stylesheet, styles].map((text) => adoptSheet(text))
		const words = 'Enter a vessel.'
		const rows: ReadonlyArray<{
			readonly attributes: string
			readonly rule?: FieldRule
			readonly value: string
		}> = [
			{ attributes: 'required', value: '' },
			{ attributes: 'minlength="4"', value: 'ab' },
			{ attributes: 'pattern="[A-Z]+"', value: 'ab' },
			{ attributes: 'type="email"', value: 'ab' },
			{ attributes: 'type="url"', value: 'ab' },
			{ attributes: 'type="number" min="5"', value: '1' },
			{ attributes: 'type="number" max="5"', value: '9' },
			{ attributes: 'type="number" step="5"', value: '3' },
			{ attributes: '', rule: { required: true }, value: '' },
			{ attributes: '', rule: { minimum: 4 }, value: 'ab' },
			{ attributes: '', rule: { maximum: 1 }, value: 'ab' },
			{ attributes: 'type="number"', rule: { step: 5 }, value: '3' },
			{ attributes: '', rule: { pattern: '^[A-Z]+$' }, value: 'ab' },
			{ attributes: '', rule: { email: true }, value: 'ab' },
			{ attributes: '', rule: { url: true }, value: 'ab' },
			{ attributes: '', rule: { integer: true }, value: 'ab' },
			{ attributes: '', rule: { alphanumeric: true }, value: 'a b' },
		]
		try {
			for (const { attributes, rule, value } of rows) {
				const root = render(
					`<form><input name="vessel" aria-label="Vessel" ${attributes}><div class="invalid-feedback" data-vn-feedback="vessel">${words}</div></form>`,
				)
				const host = requireValue(root.querySelector('form'))
				const feedback = requireValue(host.querySelector<HTMLElement>('.invalid-feedback'))
				expect(readStyle(feedback, 'display')).toBe('none')
				const adapter = createVeneerForm(host, {
					guarded: false,
					rules: rule === undefined ? {} : { vessel: rule },
				})
				try {
					await userEvent.fill(requireValue(host.querySelector('input')), value)
					host.requestSubmit()
					expect([
						attributes,
						rule,
						readStyle(feedback, 'display'),
						feedback.innerText,
					]).toStrictEqual([attributes, rule, 'block', words])
				} finally {
					adapter.destroy()
					root.remove()
				}
			}
			// The browser counts a text over its maxlength only after a person edited it.
			for (const { attributes, answer, shown } of [
				{ attributes: 'maxlength="4"', answer: true, shown: words },
				{ attributes: 'required', answer: 'That name is taken.', shown: 'That name is taken.' },
			] as const) {
				const root = render(
					`<form><input name="vessel" value="Dispatch" aria-label="Vessel" ${attributes}><div class="invalid-feedback" data-vn-feedback="vessel">${words}</div></form>`,
				)
				const host = requireValue(root.querySelector('form'))
				const adapter = createVeneerForm(host, {
					guarded: false,
					rules: { vessel: { custom: () => answer } },
				})
				try {
					await userEvent.type(requireValue(host.querySelector('input')), '{End}{Backspace}')
					host.requestSubmit()
					expect([
						attributes,
						requireValue(host.querySelector<HTMLElement>('.invalid-feedback')).innerText,
					]).toStrictEqual([attributes, shown])
				} finally {
					adapter.destroy()
					root.remove()
				}
			}
		} finally {
			for (const sheet of sheets) sheet.release()
		}
	})

	it('words the required attribute and each rule of rules by messages, and no rule that an attribute alone states', async () => {
		const worded = [
			'<input name="vessel" required>',
			'<textarea name="note" required></textarea>',
			'<select name="port" required><option value="">Choose</option><option>Riga</option></select>',
			'<select name="ports" multiple required><option>Riga</option></select>',
			'<input name="berth" type="radio" value="north" required>',
			'<input name="count" type="number" required>',
			'<input name="day" type="date" required>',
			'<input name="seal" type="password" required>',
		]
		const root = render(
			`<form>${worded.join('')}` +
				'<input name="terms" type="checkbox" required>' +
				'<input name="paper" type="file" required>' +
				'<input name="email" type="email">' +
				'<input name="site" type="url">' +
				'</form>',
		)
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host, {
			guarded: false,
			rules: { email: { email: true } },
			messages: { required: 'Enter it.', email: 'Enter an address.', url: 'Enter a link.' },
		})
		try {
			await userEvent.fill(requireValue(host.querySelector('[name="email"]')), 'ab')
			await userEvent.fill(requireValue(host.querySelector('[name="site"]')), 'ab')
			host.requestSubmit()
			const read = new Map(
				[...host.querySelectorAll<HTMLElement>('[data-form-feedback]')].map((span) => [
					span.dataset.formFeedback,
					span.textContent,
				]),
			)
			expect(
				['vessel', 'note', 'port', 'ports', 'berth', 'count', 'day', 'seal', 'email'].map((name) =>
					read.get(name),
				),
			).toStrictEqual([...worded.map(() => 'Enter it.'), 'Enter an address.'])
			for (const name of ['terms', 'paper', 'site']) {
				expect(read.get(name)).not.toBe('')
				expect(['Enter it.', 'Enter a link.']).not.toContain(read.get(name))
			}
		} finally {
			adapter.destroy()
			root.remove()
		}
		const rows: ReadonlyArray<{ readonly rule: FieldRule; readonly attributes: string }> = [
			{ rule: { required: true }, attributes: '' },
			{ rule: { minimum: 4 }, attributes: 'value="ab"' },
			{ rule: { maximum: 1 }, attributes: 'value="ab"' },
			{ rule: { step: 5 }, attributes: 'type="number" value="3"' },
			{ rule: { pattern: '^[A-Z]+$' }, attributes: 'value="ab"' },
			{ rule: { email: true }, attributes: 'value="ab"' },
			{ rule: { url: true }, attributes: 'value="ab"' },
			{ rule: { integer: true }, attributes: 'value="ab"' },
			{ rule: { alphanumeric: true }, attributes: 'value="a b"' },
		]
		const names = rows.map(({ rule }) => Object.keys(rule).join(''))
		const ruled = render(
			`<form>${rows.map(({ attributes }, index) => `<input name="${names[index]}" ${attributes}>`).join('')}</form>`,
		)
		const form = requireValue(ruled.querySelector('form'))
		const second = createVeneerForm(form, {
			guarded: false,
			rules: Object.fromEntries(rows.map(({ rule }, index) => [names[index], rule])),
			messages: Object.fromEntries(names.map((name) => [name, `Words of ${name}.`])),
		})
		try {
			form.requestSubmit()
			expect(
				[...form.querySelectorAll('[data-form-feedback]')].map((span) => span.textContent),
			).toStrictEqual(names.map((name) => `Words of ${name}.`))
		} finally {
			second.destroy()
			ruled.remove()
		}
	})

	it('writes back a required that a script removes, and refuses a blank field at times by custom', async () => {
		const root = render(
			'<form><input name="vessel" required><input name="port"><input name="route" value="sea"></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const vessel = requireValue(host.querySelector('input'))
		const adapter = createVeneerForm(host, {
			guarded: false,
			rules: {
				port: {
					custom: (value, values) =>
						value !== undefined || values.route !== 'sea' || 'Choose a port.',
				},
			},
		})
		try {
			vessel.required = false
			await waitForCondition('the attribute returns', () => vessel.required)
			host.requestSubmit()
			expect(adapter.document.errors.map(({ field, message }) => [field, message])).toStrictEqual([
				['vessel', 'This field is required'],
				['port', 'Choose a port.'],
			])
			adapter.document.fill({ vessel: 'Dispatch', route: 'road' })
			host.requestSubmit()
			expect(adapter.document.pending?.values).toStrictEqual({ vessel: 'Dispatch', route: 'road' })
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('writes the control, its message, and its changed mark on fill with no input and no change event', () => {
		const root = render('<form><input name="vessel" required></form>')
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const events = createRecorder<readonly [Event]>()
		for (const type of ['input', 'change']) host.addEventListener(type, events.handler)
		const adapter = createVeneerForm(host, { guarded: false })
		try {
			host.requestSubmit()
			expect(input.classList.contains('is-invalid')).toBe(true)
			adapter.document.fill('vessel', 'Dispatch')
			expect([
				input.value,
				input.classList.contains('is-invalid'),
				input.hasAttribute(CHANGED),
				events.count,
			]).toStrictEqual(['Dispatch', false, true, 0])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('ends a waiting receipt and aborts its signal on a form reset and on clear', () => {
		const root = render('<form><input name="vessel" value="Dispatch"></form>')
		const host = requireValue(root.querySelector('form'))
		const adapter = createVeneerForm(host, { guarded: false })
		const model = adapter.document
		try {
			host.requestSubmit()
			const first = requireValue(model.pending)
			expect(first.signal.aborted).toBe(false)
			host.reset()
			expect([first.signal.aborted, model.pending, model.accept(first)]).toStrictEqual([
				true,
				undefined,
				false,
			])
			host.requestSubmit()
			const second = requireValue(model.pending)
			expect(second.signal.aborted).toBe(false)
			model.clear()
			expect([second.signal.aborted, model.pending, model.accept(second)]).toStrictEqual([
				true,
				undefined,
				false,
			])
			host.requestSubmit()
			expect(model.pending?.values).toStrictEqual({ vessel: 'Dispatch' })
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('reports CONTROL and passes no submit under a radio or a checkbox added with a value that its set lacked at the start', () => {
		for (const type of ['radio', 'checkbox']) {
			const root = render(
				`<form><input type="${type}" name="route" value="road"><input type="${type}" name="route" value="sea"></form>`,
			)
			const host = requireValue(root.querySelector('form'))
			const codes: unknown[] = []
			const adapter = createVeneerForm(host, {
				guarded: false,
				on: { error: ({ detail }) => codes.push(Reflect.get(Object(detail.error), 'code')) },
			})
			try {
				const added = document.createElement('input')
				added.type = type
				added.name = 'route'
				added.value = 'air'
				host.append(added)
				added.checked = true
				host.requestSubmit()
				expect([type, [...new Set(codes)], adapter.document.pending]).toStrictEqual([
					type,
					['CONTROL'],
					undefined,
				])
				added.remove()
				host.requestSubmit()
				expect(adapter.document.pending).toBeDefined()
			} finally {
				adapter.destroy()
				root.remove()
			}
		}
	})

	it('keeps a field of a passed document in the check while its control is off the page', () => {
		const root = render('<form><input name="vessel"><input name="port" value="Riga"></form>')
		const host = requireValue(root.querySelector('form'))
		const model = createForm({
			fields: [
				{ control: 'text', name: 'vessel', rule: { required: true } },
				{ control: 'text', name: 'port' },
			],
		})
		const adapter = createVeneerForm(host, { document: model, guarded: false })
		try {
			requireValue(host.querySelector('input')).remove()
			host.requestSubmit()
			expect([
				model.pending,
				model.disabled.size,
				model.errors.map(({ field }) => field),
			]).toStrictEqual([undefined, 0, ['vessel']])
		} finally {
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('names a message on its control after the authored help while the message shows', () => {
		const root = render(
			'<form><small id="help">As painted on the hull.</small><input name="vessel" required aria-describedby="help"><div data-vn-feedback="vessel"></div></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const input = requireValue(host.querySelector('input'))
		const adapter = createVeneerForm(host, { guarded: false })
		try {
			const span = requireValue(host.querySelector('[data-vn-feedback] [data-form-feedback]'))
			expect(input.getAttribute('aria-describedby')).toBe('help')
			host.requestSubmit()
			expect(span.id).not.toBe('')
			expect(input.getAttribute('aria-describedby')).toBe(`help ${span.id}`)
			adapter.document.fill('vessel', 'Dispatch')
			expect(input.getAttribute('aria-describedby')).toBe('help')
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('binds each element under its control of a passed document over the value of the markup and refuses it under another control', () => {
		const choices = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
		const options = '<option selected>a</option><option>b</option><option>c</option>'
		const rows: ReadonlyArray<{
			readonly markup: string
			readonly field: FormField
			readonly value: FieldValue
			readonly entries: readonly string[]
		}> = [
			...['text', 'email', 'url', 'tel', 'search'].map((type) => ({
				markup: `<input type="${type}" name="entry" value="old">`,
				field: { control: 'text', name: 'entry' } as const,
				value: 'fresh',
				entries: ['fresh'],
			})),
			{
				markup: '<textarea name="entry">old</textarea>',
				field: { control: 'editor', name: 'entry' },
				value: 'fresh',
				entries: ['fresh'],
			},
			{
				markup: `<select name="entry">${options}</select>`,
				field: { control: 'select', name: 'entry', choices },
				value: 'b',
				entries: ['b'],
			},
			{
				markup: choices
					.map(({ value }) => `<input type="radio" name="entry" value="${value}">`)
					.join(''),
				field: { control: 'select', name: 'entry', choices },
				value: 'b',
				entries: ['b'],
			},
			{
				markup: `<select name="entry" multiple>${options}</select>`,
				field: { control: 'list', name: 'entry' },
				value: ['b', 'c'],
				entries: ['b', 'c'],
			},
			{
				markup: '<input type="checkbox" name="entry" value="yes">',
				field: { control: 'confirm', name: 'entry' },
				value: true,
				entries: ['yes'],
			},
			{
				markup: choices
					.map(({ value }) => `<input type="checkbox" name="entry" value="${value}">`)
					.join(''),
				field: { control: 'checkbox', name: 'entry', choices },
				value: ['b', 'c'],
				entries: ['b', 'c'],
			},
			{
				markup: '<input type="datetime-local" name="entry" value="2026-01-01T08:00">',
				field: { control: 'datetime', name: 'entry' },
				value: '2026-02-03T10:00',
				entries: ['2026-02-03T10:00'],
			},
			...['range', 'number'].map((type) => ({
				markup: `<input type="${type}" name="entry" value="3">`,
				field: { control: 'number', name: 'entry' } as const,
				value: 7,
				entries: ['7'],
			})),
			{
				markup: '<input type="date" name="entry" value="2026-01-01">',
				field: { control: 'date', name: 'entry' },
				value: '2026-02-03',
				entries: ['2026-02-03'],
			},
			{
				markup: '<input type="time" name="entry" value="08:00">',
				field: { control: 'time', name: 'entry' },
				value: '10:00',
				entries: ['10:00'],
			},
			{
				markup: '<input type="color" name="entry" value="#000000">',
				field: { control: 'color', name: 'entry' },
				value: '#aabbcc',
				entries: ['#aabbcc'],
			},
			{
				markup: '<input type="password" name="entry" value="old">',
				field: { control: 'password', name: 'entry' },
				value: 'fresh',
				entries: ['fresh'],
			},
		]
		for (const { markup, field, value, entries } of rows) {
			const root = render(`<form>${markup}</form>`)
			const host = requireValue(root.querySelector('form'))
			const model = createForm({ fields: [field] }, { values: { entry: value } })
			const other = createForm({ fields: [{ control: 'file', name: 'entry' }] })
			try {
				const wrong = attempt(() => createVeneerForm(host, { document: other, guarded: false }))
				expect([
					markup,
					!wrong.success && isFormBindingError(wrong.error) ? wrong.error.code : undefined,
				]).toStrictEqual([markup, 'CONTROL'])
				const adapter = createVeneerForm(host, { document: model, guarded: false })
				expect([markup, new FormData(host).getAll('entry')]).toStrictEqual([markup, entries])
				adapter.destroy()
			} finally {
				model.destroy()
				other.destroy()
				root.remove()
			}
		}
		const root = render('<form><input type="file" name="entry"></form>')
		const host = requireValue(root.querySelector('form'))
		const model = createForm({ fields: [{ control: 'file', name: 'entry' }] })
		try {
			const adapter = createVeneerForm(host, { document: model, guarded: false })
			const files = new DataTransfer()
			files.items.add(new File(['Dispatch'], 'papers.txt'))
			const input = requireValue(host.querySelector('input'))
			input.files = files.files
			input.dispatchEvent(new Event('input', { bubbles: true }))
			expect(model.values.entry).toStrictEqual(['papers.txt'])
			adapter.destroy()
		} finally {
			model.destroy()
			root.remove()
		}
		for (const control of ['select', 'checkbox'])
			expect(
				attempt(() =>
					createForm(JSON.parse(`{"fields":[{"control":"${control}","name":"entry"}]}`)),
				).success,
			).toBe(false)
	})

	it('throws each refusal at a factory call and reports it one time at the start of a plugin, a wrong pair of element and control excepted', () => {
		const root = render(
			'<form id="markup" data-vn-form><input name="period" type="month"></form>' +
				'<form id="options" data-vn-form><input name="vessel"></form>' +
				'<form id="pair" data-vn-form><input name="count" type="number"></form>',
		)
		const forms = [...root.querySelectorAll('form')]
		const model = createForm({ fields: [{ control: 'text', name: 'count' }] })
		const rules = { port: { required: true } }
		const reports = createRecorder<readonly [ErrorEvent]>()
		const listeners = ['FORM_MARKUP', 'FORM_OPTIONS'].map((code) =>
			createCodeErrorListener(code, reports.handler),
		)
		const errors = createRecorder<readonly [ErrorEvent]>()
		window.addEventListener('error', errors.handler, { capture: true })
		for (const listener of listeners) window.addEventListener('error', listener, { capture: true })
		const plugin = createVeneerFormPlugin({
			rules,
			document: (element) => (element.id === 'pair' ? model : undefined),
		})
		const registry = new VeneerRegistry(document)
		try {
			expect(
				forms.map((form) => {
					const outcome = attempt(() =>
						createVeneerForm(form, {
							rules,
							document: (element) => (element.id === 'pair' ? model : undefined),
						}),
					)
					return outcome.success ? undefined : Reflect.get(Object(outcome.error), 'code')
				}),
			).toStrictEqual(['FORM_MARKUP', 'FORM_OPTIONS', 'CONTROL'])
			expect(errors.count).toBe(0)
			const scope = createVeneer(root, { plugins: [plugin] })
			for (const form of forms)
				for (const type of ['input', 'change', 'focusin'])
					requireValue(form.querySelector('input')).dispatchEvent(
						new Event(type, { bubbles: true }),
					)
			expect([
				errors.count,
				reports.calls.map(([event]) => Reflect.get(Object(event.error), 'code')),
				forms.map((form) => [registry.component(plugin, form), form.noValidate]),
			]).toStrictEqual([
				2,
				['FORM_MARKUP', 'FORM_OPTIONS'],
				[
					[undefined, false],
					[undefined, false],
					[undefined, false],
				],
			])
			scope.destroy()
		} finally {
			for (const listener of listeners)
				window.removeEventListener('error', listener, { capture: true })
			window.removeEventListener('error', errors.handler, { capture: true })
			model.destroy()
			root.remove()
		}
	})

	it('gives the rules and the binding of a plugin to every form and stops a form that lacks a key of the rules with FORM_OPTIONS', () => {
		const root = render(
			'<form data-vn-form><input name="port"></form>' +
				'<form data-vn-form><input name="port"></form>' +
				'<form data-vn-form><input name="vessel"></form>',
		)
		const forms = [...root.querySelectorAll('form')]
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('FORM_OPTIONS', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const receipts = createRecorder<readonly [FormSubmission]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerFormPlugin({
					guarded: false,
					rules: { port: { required: true } },
					binding: { on: { submit: receipts.handler } },
				}),
			],
		})
		try {
			expect([errors.count, forms.map((form) => form.noValidate)]).toStrictEqual([
				1,
				[true, true, false],
			])
			for (const form of forms.slice(0, 2)) {
				form.requestSubmit()
				const input = requireValue(form.querySelector('input'))
				expect(input.classList.contains('is-invalid')).toBe(true)
				input.value = 'Riga'
				form.requestSubmit()
			}
			expect(receipts.calls.map(([receipt]) => receipt.values)).toStrictEqual([
				{ port: 'Riga' },
				{ port: 'Riga' },
			])
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it('counts characters, compares numbers and dates, and counts chosen values for minimum and maximum', () => {
		const rows: ReadonlyArray<{
			readonly type: string
			readonly rule: FieldRule
			readonly values: readonly string[]
		}> = [
			{ type: 'text', rule: { minimum: 3, maximum: 5 }, values: ['ab', 'abc', 'abcde', 'abcdef'] },
			{ type: 'number', rule: { minimum: 3, maximum: 5 }, values: ['2', '3', '5', '6'] },
			{
				type: 'date',
				rule: { minimum: '2026-02-02', maximum: '2026-02-04' },
				values: ['2026-02-01', '2026-02-02', '2026-02-04', '2026-02-05'],
			},
			{
				type: 'time',
				rule: { minimum: '08:00', maximum: '10:00' },
				values: ['07:59', '08:00', '10:00', '10:01'],
			},
			{
				type: 'datetime-local',
				rule: { minimum: '2026-02-02T08:00', maximum: '2026-02-02T10:00' },
				values: ['2026-02-02T07:59', '2026-02-02T08:00', '2026-02-02T10:00', '2026-02-02T10:01'],
			},
		]
		for (const { type, rule, values } of rows) {
			const root = render(`<form><input name="entry" type="${type}"></form>`)
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const adapter = createVeneerForm(host, { guarded: false, rules: { entry: rule } })
			const refusals = values.map((value) => {
				input.value = value
				input.dispatchEvent(new Event('input', { bubbles: true }))
				return adapter.document.errors.map((error) => error.rule)
			})
			adapter.destroy()
			root.remove()
			expect([type, refusals]).toStrictEqual([type, [['minimum'], [], [], ['maximum']]])
		}
		const chosen = { minimum: 1, maximum: 1 }
		const root = render(
			'<form><input name="crew" type="checkbox" value="pilot"><input name="crew" type="checkbox" value="mate">' +
				'<select name="ports" multiple><option>Riga</option><option>Oslo</option></select>' +
				'<input name="papers" type="file" multiple></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const select = requireValue(host.querySelector('select'))
		const papers = requireValue(host.querySelector<HTMLInputElement>('[type="file"]'))
		const adapter = createVeneerForm(host, {
			guarded: false,
			rules: { crew: chosen, ports: chosen, papers: chosen },
		})
		try {
			const refusals = [0, 1, 2].map((count) => {
				for (const [index, tick] of [
					...host.querySelectorAll<HTMLInputElement>('[name="crew"]'),
				].entries())
					tick.checked = index < count
				for (const [index, option] of [...select.options].entries()) option.selected = index < count
				const files = new DataTransfer()
				for (const name of ['a.txt', 'b.txt'].slice(0, count)) files.items.add(new File([], name))
				papers.files = files.files
				for (const control of host.querySelectorAll('[name]'))
					control.dispatchEvent(new Event('input', { bubbles: true }))
				return adapter.document.errors.map(({ field, message }) => [field, message])
			})
			expect(refusals).toStrictEqual([
				['crew', 'ports', 'papers'].map((name) => [name, 'Must be at least 1']),
				[],
				['crew', 'ports', 'papers'].map((name) => [name, 'Must be at most 1']),
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('refuses an empty list for required and hands custom the chosen values, and passes empty checkboxes, an empty file, and an unticked confirm', () => {
		const lists = createRecorder<readonly [string, FieldValue | undefined]>()
		const [ports, crew, papers, terms] = ['ports', 'crew', 'papers', 'terms'].map(
			(name): FieldRule => ({
				required: true,
				custom: (value) => {
					lists.handler(name, value)
					return true
				},
			}),
		)
		const rules = {
			ports: requireValue(ports),
			crew: requireValue(crew),
			papers: requireValue(papers),
			terms: requireValue(terms),
		}
		const choices = ['pilot', 'mate'].map((value) => ({ value, label: value }))
		const model = createForm({
			fields: [
				{ control: 'list', name: 'ports', rule: rules.ports },
				{ control: 'checkbox', name: 'crew', choices, rule: rules.crew },
				{ control: 'file', name: 'papers', rule: rules.papers },
				{ control: 'confirm', name: 'terms', rule: rules.terms },
			],
		})
		expect(lists.calls.slice(0, 2)).toStrictEqual([
			['ports', undefined],
			['crew', undefined],
		])
		lists.clear()
		createForm(model.schema, { values: { ports: [], crew: [] } }).destroy()
		expect(lists.calls.slice(0, 2)).toStrictEqual([
			['ports', []],
			['crew', []],
		])
		for (const options of [{ rules }, { document: model }]) {
			lists.clear()
			const root = render(
				'<form><select name="ports" multiple><option>Riga</option><option>Oslo</option></select>' +
					'<input name="crew" type="checkbox" value="pilot"><input name="crew" type="checkbox" value="mate">' +
					'<input name="papers" type="file"><input name="terms" type="checkbox"></form>',
			)
			const host = requireValue(root.querySelector('form'))
			const adapter = createVeneerForm(host, { ...options, guarded: false })
			try {
				host.requestSubmit()
				expect(adapter.document.errors.map(({ field, rule }) => [field, rule])).toStrictEqual([
					['ports', 'required'],
				])
				expect(Object.fromEntries(lists.calls)).toMatchObject({ ports: [], crew: [] })
				for (const option of requireValue(host.querySelector('select')).options)
					option.selected = true
				for (const tick of host.querySelectorAll<HTMLInputElement>('[name="crew"]'))
					tick.checked = true
				lists.clear()
				host.requestSubmit()
				expect(Object.fromEntries(lists.calls)).toMatchObject({
					ports: ['Riga', 'Oslo'],
					crew: ['pilot', 'mate'],
				})
				expect(adapter.document.errors).toStrictEqual([])
			} finally {
				adapter.destroy()
				root.remove()
			}
		}
		model.destroy()
	})

	it('hands one receipt to a listener of submit.vn.form, to on, and to on of the binding', () => {
		const root = render(
			'<form><input name="vessel" value="Dispatch"><input name="papers" type="file"></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const file = new File(['Dispatch'], 'papers.txt')
		const files = new DataTransfer()
		files.items.add(file)
		requireValue(host.querySelector<HTMLInputElement>('[type="file"]')).files = files.files
		const receipts: FormSubmission[] = []
		root.addEventListener('submit.vn.form', (event) =>
			receipts.push(
				requireValue(event instanceof CustomEvent ? event : undefined).detail.submission,
			),
		)
		const adapter = createVeneerForm(host, {
			guarded: false,
			on: { submit: ({ detail }) => receipts.push(detail.submission) },
			binding: { on: { submit: (receipt) => receipts.push(receipt) } },
		})
		try {
			host.requestSubmit()
			expect(receipts.map((receipt) => receipt === adapter.document.pending)).toStrictEqual([
				true,
				true,
				true,
			])
			expect(receipts[0]?.values).toStrictEqual({ vessel: 'Dispatch', papers: ['papers.txt'] })
			expect(new FormData(host).get('papers')).toBeInstanceOf(File)
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('returns the saved values and no message on a reset, and a multiple select to the options that it held before the start', () => {
		const root = render(
			'<form><input name="vessel" value="Dispatch" required>' +
				'<select name="ports" multiple><option selected>Riga</option><option>Oslo</option><option>Turku</option></select></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const vessel = requireValue(host.querySelector('input'))
		const select = requireValue(host.querySelector('select'))
		requireValue(select.options[1]).selected = true
		const adapter = createVeneerForm(host, { guarded: false })
		const model = adapter.document
		try {
			vessel.value = ''
			host.requestSubmit()
			expect(vessel.classList.contains('is-invalid')).toBe(true)
			host.reset()
			const span = requireValue(host.querySelector<HTMLElement>('[data-form-feedback="vessel"]'))
			expect([vessel.value, vessel.classList.contains('is-invalid'), span.hidden]).toStrictEqual([
				'Dispatch',
				false,
				true,
			])
			model.fill('vessel', 'Second')
			model.fill('ports', ['Turku'])
			host.requestSubmit()
			expect(model.accept(requireValue(model.pending))).toBe(true)
			model.fill('vessel', 'Third')
			host.reset()
			expect([vessel.value, model.baseline.ports]).toStrictEqual(['Second', ['Turku']])
			expect([...select.selectedOptions].map((option) => option.value)).toStrictEqual([
				'Riga',
				'Oslo',
			])
		} finally {
			adapter.destroy()
			root.remove()
		}
	})

	it('opens a kept document on its saved values under a second form and returns to them on clear', () => {
		const model = createForm(
			{ fields: [{ control: 'text', name: 'vessel' }] },
			{ values: { vessel: 'Dispatch' } },
		)
		const readings = [0, 1].map(() => {
			const root = render('<form><input name="vessel"></form>')
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const adapter = createVeneerForm(host, { document: model, guarded: false })
			const opened = [input.value, model.dirty]
			model.fill('vessel', `${input.value} two`)
			model.accept(requireValue(host.requestSubmit() ?? model.pending))
			model.fill('vessel', 'Draft')
			model.clear()
			const cleared = [input.value, model.dirty]
			adapter.destroy()
			root.remove()
			return [opened, cleared]
		})
		model.destroy()
		expect(readings).toStrictEqual([
			[
				['Dispatch', false],
				['Dispatch two', false],
			],
			[
				['Dispatch two', false],
				['Dispatch two two', false],
			],
		])
	})

	it.each([
		{
			name: 'a checkbox',
			markup: '<input type="checkbox" name="terms">',
			keys: ' ',
			answer: true,
		},
		{
			name: 'a radio',
			markup:
				'<input type="radio" name="terms" value="road" checked><input type="radio" name="terms" value="sea">',
			keys: '{ArrowDown}',
			answer: 'sea',
		},
		{
			name: 'a select',
			markup: '<select name="terms"><option>Road</option><option>Sea</option></select>',
			keys: '{ArrowDown}',
			answer: 'Sea',
		},
		{
			name: 'a range input',
			markup: '<input type="range" name="terms" value="50">',
			keys: '{ArrowRight}',
			answer: 51,
		},
	])(
		'keeps the choice that a person makes in $name where a page listener of the input event writes a line',
		async ({ markup, keys, answer }) => {
			const root = render(`<form><p></p>${markup}</form>`)
			const host = requireValue(root.querySelector('form'))
			const line = requireValue(root.querySelector('p'))
			const control = requireValue(root.querySelector<HTMLElement>('[name="terms"]'))
			const form = createVeneerForm(host, { guarded: false })
			const choices: unknown[] = []
			for (const element of host.elements)
				element.addEventListener('input', () => {
					line.textContent = 'Unsaved changes'
				})
			host.addEventListener('change', () => choices.push(new FormData(host).get('terms')))
			try {
				control.focus()
				await userEvent.keyboard(keys)
				await waitForCondition('the choice ends', () => choices.length > 0)
				await waitForDelay(0)
				expect(line.textContent).toBe('Unsaved changes')
				expect(form.document.values.terms).toBe(answer)
				expect(new FormData(host).get('terms')).toBe(answer === true ? 'on' : String(answer))
				expect(choices).toStrictEqual([answer === true ? 'on' : String(answer)])
			} finally {
				form.destroy()
				root.remove()
			}
		},
	)

	it('reads the select shortfall message again after VeneerForm destroys before a live combobox', () => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const native = fixture.control.validationMessage
		const combobox = createVeneerCombobox(fixture.host)
		const adapter = createVeneerForm(form, {
			guarded: false,
			messages: { required: 'Choose a port.' },
		})
		try {
			expect(fixture.input.validationMessage).toBe('Choose a port.')
			adapter.destroy()
			expect(fixture.control.validationMessage).toBe(native)
			expect(fixture.input.validationMessage).toBe(native)
		} finally {
			combobox.destroy()
			adapter.destroy()
			fixture.root.remove()
		}
	})
})
