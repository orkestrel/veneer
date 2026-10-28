import type { ComponentHooks, VeneerIntakeEventMap, VeneerIntakeInterface } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue } from '@orkestrel/test'
import { createDragEvent } from '@orkestrel/test/browser'
import {
	createVeneerIntake,
	createVeneerIntakePlugin,
	createVeneer,
	VeneerIntake,
	VeneerRegistry,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import {
	createEngineErrorListener,
	dispatchIntakeSelection,
	renderIntakeFixture,
} from '../../setupBrowser.js'

describe('Intake', () => {
	it('refuses a live input owner before reading constructor options', () => {
		const { host, input } = renderIntakeFixture()
		const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
		const first = new VeneerIntake(host, input, context)
		const reads = createRecorder<readonly []>()
		const failure = new Error('Intake options read')
		try {
			expect(
				() =>
					new VeneerIntake(host, input, context, {
						get on(): never {
							reads.handler()
							throw failure
						},
					}),
			).toThrow(expect.objectContaining({ code: 'INTAKE_OWNER' }))
			expect(reads.count).toBe(0)
			expect(context.component(host)).toBe(first)
			expect(first.destroyed).toBe(false)
		} finally {
			first.destroy()
			host.remove()
		}
	})

	it('rechecks input ownership after an owner constructs inside options', () => {
		const { host, input } = renderIntakeFixture()
		const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
		try {
			expect(
				() =>
					new VeneerIntake(host, input, context, {
						get on(): ComponentHooks<VeneerIntakeEventMap> {
							const inner = new VeneerIntake(host, input, context)
							expect(context.component(host)).toBe(inner)
							return {}
						},
					}),
			).toThrow(expect.objectContaining({ code: 'INTAKE_OWNER' }))
			expect(requireValue(context.component(host)).destroyed).toBe(false)
		} finally {
			context.component(host)?.destroy()
			host.remove()
		}
	})

	it('matches every event cancelability to the admission contract', () => {
		const { host, input } = renderIntakeFixture()
		const events = createRecorder<readonly [Event]>()
		const intake = createVeneerIntake(host, input, {
			on: { intake: events.handler, accept: events.handler, refuse: events.handler },
		})
		try {
			dispatchIntakeSelection(input, [new File(['receipt'], 'receipt.txt')])
			input.accept = '.pdf'
			dispatchIntakeSelection(input, [new File(['receipt'], 'receipt.txt')])
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['intake.vn.intake', true],
				['accept.vn.intake', false],
				['refuse.vn.intake', false],
			])
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('delivers immutable picker and fixture-drop snapshots and resets same-file selection before hooks', () => {
		const { host, input } = renderIntakeFixture()
		const accept = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, input, {
			on: { intake: () => expect(input.value).toBe(''), accept: accept.handler },
		})
		const file = new File(['pdf'], 'Report.PDF', { type: 'application/pdf' })
		input.accept = '.pdf'
		try {
			dispatchIntakeSelection(input, [file])
			dispatchIntakeSelection(input, [file])
			const transfer = new DataTransfer()
			transfer.items.add(file)
			const drop = createDragEvent('drop', { dataTransfer: transfer })
			host.dispatchEvent(drop)
			expect(drop.defaultPrevented).toBe(true)
			expect(accept.count).toBe(3)
			expect(accept.calls.map(([event]) => event.detail.by)).toEqual(['picker', 'picker', 'drop'])
			for (const [event] of accept.calls) {
				expect(event.detail.files).toEqual([file])
				expect(event.cancelable).toBe(false)
				expect(Object.isFrozen(event.detail)).toBe(true)
				expect(Object.isFrozen(event.detail.files)).toBe(true)
				expect(Object.isFrozen(file)).toBe(false)
			}
			expect(intake.input).toBe(input)
			expect(intake.element).toBe(host)
			expect(intake.over).toBe(false)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('refuses mixed batches atomically with count before indexed format and size boundaries', () => {
		const { host, input } = renderIntakeFixture()
		input.multiple = true
		input.accept = '.txt'
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const intake = createVeneerIntake(host, input, {
			limit: { size: 3, count: 1 },
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		try {
			dispatchIntakeSelection(input, [new File(['abc'], 'ok.txt')])
			expect(accepted.count).toBe(1)
			dispatchIntakeSelection(input, [new File(['abc'], 'ok.txt'), new File(['abcd'], 'bad.png')])
			expect(accepted.count).toBe(1)
			expect(refused.calls[0]?.[0].detail.issues).toEqual([
				{ reason: 'count' },
				{ reason: 'format', index: 1 },
				{ reason: 'size', index: 1 },
			])
			expect(refused.calls[0]?.[0].cancelable).toBe(false)
			expect(Object.isFrozen(refused.calls[0]?.[0].detail.issues)).toBe(true)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('enforces native multiple and malformed accept while accepting extension files with empty MIME', () => {
		const { host, input } = renderIntakeFixture()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const intake = createVeneerIntake(host, input, {
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		try {
			input.accept = ' , .PDF, '
			dispatchIntakeSelection(input, [new File([''], 'report.PDF')])
			expect(accepted.count).toBe(1)
			dispatchIntakeSelection(input, [new File([''], 'a.pdf'), new File([''], 'b.pdf')])
			expect(refused.calls[0]?.[0].detail.issues).toEqual([{ reason: 'count' }])
			input.accept = 'text/*'
			dispatchIntakeSelection(input, [new File([''], 'a.pdf')])
			expect(refused.calls[1]?.[0].detail.issues).toEqual([{ reason: 'payload' }])
			input.accept = ', ,'
			dispatchIntakeSelection(input, [new File([''], 'a.pdf')])
			expect(refused.calls[2]?.[0].detail.issues).toEqual([{ reason: 'payload' }])
			dispatchIntakeSelection(input, [])
			input.dispatchEvent(new Event('cancel'))
			expect(refused.count).toBe(3)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('snapshots validation and suppresses recursive, vetoed, disabled, detached, and destroyed delivery', () => {
		const { host, input } = renderIntakeFixture()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		// Each admitted selection reaches the hook once, so one mode is consumed per dispatch.
		const modes = ['snapshot', 'veto', 'disabled', 'detached', 'destroy'].values()
		const intake: VeneerIntakeInterface = createVeneerIntake(host, input, {
			on: {
				accept: accepted.handler,
				refuse: refused.handler,
				intake: (event) => {
					expect(event.cancelable).toBe(true)
					const mode = modes.next().value
					if (mode === 'snapshot') {
						input.accept = '.no'
						dispatchIntakeSelection(input, [new File([''], 'recursive.txt')])
					} else if (mode === 'veto') event.preventDefault()
					else if (mode === 'disabled') input.disabled = true
					else if (mode === 'detached') input.remove()
					else intake?.destroy()
				},
			},
		})
		try {
			dispatchIntakeSelection(input, [new File([''], 'ok.txt')])
			expect(accepted.count).toBe(1)
			input.accept = ''
			dispatchIntakeSelection(input, [new File([''], 'a')])
			dispatchIntakeSelection(input, [new File([''], 'a')])
			input.disabled = false
			dispatchIntakeSelection(input, [new File([''], 'a')])
			host.append(input)
			dispatchIntakeSelection(input, [new File([''], 'a')])
			expect(accepted.count).toBe(1)
			expect(refused.count).toBe(0)
			expect(intake.destroyed).toBe(true)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('keeps nearest disabled intake ownership and leaves text drags and effectAllowed untouched', () => {
		const parent = renderIntakeFixture()
		const child = renderIntakeFixture()
		parent.host.append(child.host)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const outer = createVeneerIntake(parent.host, parent.input, {
			on: { accept: accepted.handler },
		})
		const inner = createVeneerIntake(child.host, child.input)
		child.host.setAttribute('aria-disabled', 'true')
		try {
			const transfer = new DataTransfer()
			transfer.items.add(new File([''], 'a.txt'))
			const effect = transfer.effectAllowed
			const drop = createDragEvent('drop', { dataTransfer: transfer })
			child.host.dispatchEvent(drop)
			expect(drop.defaultPrevented).toBe(true)
			expect(accepted.count).toBe(0)
			expect(transfer.effectAllowed).toBe(effect)
			const text = new DataTransfer()
			text.setData('text/plain', 'a')
			for (const payload of [text, new DataTransfer()]) {
				const event = createDragEvent('drop', { dataTransfer: payload })
				parent.host.dispatchEvent(event)
				expect(event.defaultPrevented).toBe(false)
			}
			child.host.removeAttribute('aria-disabled')
			const fieldset = document.createElement('fieldset')
			fieldset.disabled = true
			child.input.replaceWith(fieldset)
			fieldset.append(child.input)
			child.host.dispatchEvent(createDragEvent('drop', { dataTransfer: transfer }))
			expect(accepted.count).toBe(0)
		} finally {
			inner.destroy()
			outer.destroy()
			parent.host.remove()
		}
	})

	it('clears owned hover on exit, Escape, blur, and drop and preserves author changes on teardown', () => {
		const { host, input } = renderIntakeFixture()
		host.setAttribute('data-vn-over', 'authored')
		const intake = createVeneerIntake(host, input)
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'a'))
		try {
			for (const ending of ['leave', 'escape', 'blur', 'drop']) {
				host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
				expect(intake.over).toBe(true)
				expect(host.getAttribute('data-vn-over')).toBe('')
				if (ending === 'leave')
					host.dispatchEvent(createDragEvent('dragleave', { dataTransfer: transfer }))
				else if (ending === 'escape')
					document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
				else if (ending === 'blur') window.dispatchEvent(new Event('blur'))
				else host.dispatchEvent(createDragEvent('drop', { dataTransfer: transfer }))
				expect(intake.over).toBe(false)
			}
			intake.destroy()
			expect(host.getAttribute('data-vn-over')).toBe('authored')
			const replacement = createVeneerIntake(host, input)
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			host.setAttribute('data-vn-over', 'later')
			replacement.destroy()
			expect(host.getAttribute('data-vn-over')).toBe('later')
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('rejects invalid construction, preserves native selections, and releases identity for recreation', () => {
		const { host, input } = renderIntakeFixture()
		const selection = new DataTransfer()
		selection.items.add(new File([''], 'selected.txt'))
		input.files = selection.files
		const intake = createVeneerIntake(host, input)
		try {
			expect(input.files?.length).toBe(1)
			expect(createVeneerIntake(host, input)).toBe(intake)
			const other = document.createElement('input')
			other.type = 'file'
			host.append(other)
			expect(() => createVeneerIntake(host, other)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OWNER' }),
			)
			const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
			expect(() => new VeneerIntake(host, input, context)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OWNER' }),
			)
			intake.destroy()
			expect(input.files?.length).toBe(1)
			for (const size of [-1, 0.5, Infinity, Number.MAX_SAFE_INTEGER + 1])
				expect(() => createVeneerIntake(host, input, { limit: { size } })).toThrow(
					expect.objectContaining({ code: 'INTAKE_LIMIT' }),
				)
			for (const count of [0, -1, 0.5, Infinity])
				expect(() => createVeneerIntake(host, input, { limit: { count } })).toThrow(
					expect.objectContaining({ code: 'INTAKE_LIMIT' }),
				)
			const next = createVeneerIntake(host, input, { limit: { size: 0, count: 1 } })
			expect(next).not.toBe(intake)
			next.destroy()
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('boots an exact punctuation-bearing input id through the real scope and tears it down', () => {
		const { host, input } = renderIntakeFixture()
		input.id = 'file:input[exact]'
		host.setAttribute('data-vn-intake', input.id)
		const scope = createVeneer(host, { plugins: [createVeneerIntakePlugin()] })
		try {
			const component = requireValue(
				new VeneerRegistry(document).component(createVeneerIntakePlugin(), host),
			)
			expect(component.input).toBe(input)
			scope.destroy()
			expect(component.destroyed).toBe(true)
			expect(
				new VeneerRegistry(document).component(createVeneerIntakePlugin(), host),
			).toBeUndefined()
		} finally {
			scope.destroy()
			host.remove()
		}
	})

	it('releases the admission guard after a throwing DOM hook and rolls back failed hook binding', () => {
		const { host, input } = renderIntakeFixture()
		const failure = new Error('Intake hook failure')
		const errors = createRecorder<readonly [ErrorEvent]>()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const listener = createEngineErrorListener(failure, errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const recovered = new AbortController()
		const intake = createVeneerIntake(host, input, {
			on: {
				intake: () => {
					if (!recovered.signal.aborted) throw failure
				},
				accept: accepted.handler,
			},
		})
		try {
			dispatchIntakeSelection(input, [new File([''], 'a')])
			recovered.abort()
			dispatchIntakeSelection(input, [new File([''], 'b')])
			expect(errors.count).toBe(1)
			expect(accepted.count).toBe(2)
			intake.destroy()
			const on = Object.defineProperty({}, 'intake', {
				enumerable: true,
				get: () => {
					throw failure
				},
			})
			expect(() => createVeneerIntake(host, input, { on })).toThrow(failure)
			expect(
				new VeneerRegistry(document).component(createVeneerIntakePlugin(), host),
			).toBeUndefined()
			const replacement = createVeneerIntake(host, input)
			replacement.destroy()
			dispatchIntakeSelection(input, [new File([''], 'c')])
			expect(input.files?.length).toBe(1)
			expect(accepted.count).toBe(2)
		} finally {
			intake.destroy()
			window.removeEventListener('error', listener, { capture: true })
			host.remove()
		}
	})

	it('clears prior parent hover on a child-owned drop and on document exterior exit', () => {
		const parent = renderIntakeFixture()
		const child = renderIntakeFixture()
		parent.host.append(child.host)
		const outer = createVeneerIntake(parent.host, parent.input)
		const inner = createVeneerIntake(child.host, child.input)
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'nested.txt'))
		try {
			parent.host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			child.host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			expect(outer.over).toBe(true)
			expect(inner.over).toBe(true)
			child.host.dispatchEvent(createDragEvent('drop', { dataTransfer: transfer }))
			expect(outer.over).toBe(false)
			expect(inner.over).toBe(false)
			parent.host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			document.documentElement.dispatchEvent(
				createDragEvent('dragleave', { dataTransfer: transfer, relatedTarget: null, clientX: -1 }),
			)
			expect(outer.over).toBe(false)
			parent.host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			child.host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
			expect(outer.over).toBe(false)
			expect(inner.over).toBe(false)
		} finally {
			inner.destroy()
			outer.destroy()
			parent.host.remove()
		}
	})
})
it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
	'rolls back intake hook getters and preserves the original error: cleanup=%s',
	(throwing) => {
		const fixture = lifecycle.renderIntakeFixture()
		const host = fixture.host
		try {
			const result = lifecycle.exerciseConstructionRollback(
				host,
				engines.createVeneerIntakePlugin(),
				(context, failure) =>
					new engines.VeneerIntake(host, fixture.input, context, {
						on: {
							get intake() {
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
			fixture.host.remove()
		}
	},
)
