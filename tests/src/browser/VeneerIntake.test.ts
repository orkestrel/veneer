import type { ComponentHooks, VeneerIntakeEventMap, VeneerIntakeInterface } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	createDragEvent,
	createKeyboardEvent,
	readProtocolPoint,
	sendProtocol,
} from '@orkestrel/test/browser'
import {
	createVeneerCombobox,
	createVeneerIntake,
	createVeneerIntakePlugin,
	createVeneerTagger,
	createVeneer,
	VeneerIntake,
	VeneerRegistry,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import { commands, server, userEvent } from 'vitest/browser'
import {
	createEngineErrorListener,
	createImageFile,
	dispatchFilePaste,
	dispatchFolderDrop,
	dispatchIntakeSelection,
	renderComboboxFixture,
	renderEditor,
	renderIntakeFixture,
	renderStatusFixture,
	selectText,
} from '../../setupBrowser.js'

// Each entry ends the hover state through one source: leave, Escape, blur, then drop.
const HOVER_ENDINGS: ReadonlyArray<(host: HTMLElement, transfer: DataTransfer) => unknown> = [
	(host, transfer) => host.dispatchEvent(createDragEvent('dragleave', { dataTransfer: transfer })),
	() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
	() => window.dispatchEvent(new Event('blur')),
	(host, transfer) => host.dispatchEvent(createDragEvent('drop', { dataTransfer: transfer })),
]

describe('Intake', () => {
	it('refuses a live input owner before reading constructor options', () => {
		const { host } = renderIntakeFixture()
		const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
		const first = new VeneerIntake(host, context)
		const reads = createRecorder<readonly []>()
		const failure = new Error('Intake options read')
		try {
			expect(
				() =>
					new VeneerIntake(host, context, {
						get on(): never {
							reads.handler()
							throw failure
						},
					}),
			).toThrow(expect.objectContaining({ code: 'INTAKE_OWNER' }))
			expect(reads.count).toBe(0)
			expect(context.component(host)).toBe(first)
			// A host around this one names the same input.
			const outer = document.createElement('div')
			outer.setAttribute('data-vn-intake', first.input.id)
			outer.append(host)
			expect(() => createVeneerIntake(outer)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OWNER' }),
			)
			expect(first.destroyed).toBe(false)
		} finally {
			first.destroy()
			host.remove()
		}
	})

	it('rechecks input ownership after an owner constructs inside options', () => {
		const { host } = renderIntakeFixture()
		const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
		try {
			expect(
				() =>
					new VeneerIntake(host, context, {
						get on(): ComponentHooks<VeneerIntakeEventMap> {
							const inner = new VeneerIntake(host, context)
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

	it('delivers every file of a dropped folder past one listing part and at every depth', async () => {
		const names = Array.from({ length: 101 }, (_, index) => `label-${index + 100}.txt`)
		const root = 'tmp/drag/intake-manifests'
		for (const name of names) await commands.writeFile(`${root}/${name}`, name)
		await commands.writeFile(`${root}/archive/older/label-099.txt`, 'older')
		const { host, input } = renderIntakeFixture()
		input.multiple = false
		input.webkitdirectory = true
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, { on: { accept: accepted.handler } })
		try {
			for (const type of ['dragEnter', 'dragOver', 'drop'])
				await sendProtocol('Input.dispatchDragEvent', {
					type,
					...readProtocolPoint(host),
					data: { items: [], files: [`${server.config.root}/${root}`], dragOperationsMask: 1 },
				})
			await waitForCondition('the folder is delivered', () => accepted.count === 1)
			const { files, by } = requireValue(accepted.calls[0]?.[0]).detail
			expect(by).toBe('drop')
			expect(files.map(({ name }) => name)).toEqual(['label-099.txt', ...names])
			expect(files.filter((file) => file.webkitRelativePath !== '')).toEqual([])
			expect(await requireValue(files[0]).text()).toBe('older')
			expect(Object.isFrozen(files)).toBe(true)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('delivers a nested folder that lists more files than a call takes as arguments', async () => {
		const { host, input } = renderIntakeFixture()
		const count = 200_000
		input.webkitdirectory = true
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, { on: { accept: accepted.handler } })
		try {
			// Control: the engine refuses this many arguments in one call.
			expect(() => Math.max(...Array.from({ length: count }, () => 0))).toThrow(RangeError)
			dispatchFolderDrop(host, count)
			await waitForCondition('the folder is delivered', () => accepted.count === 1)
			expect(requireValue(accepted.calls[0]?.[0]).detail.files).toHaveLength(count)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('refuses a folder on a plain field by its place among the dropped entries, and names the file of a format issue beside it', async () => {
		const root = 'tmp/drag/intake-plain'
		await commands.writeFile(`${root}/loose.txt`, 'loose')
		await commands.writeFile(`${root}/lane/north.txt`, 'north')
		const { host, input } = renderIntakeFixture()
		input.multiple = true
		input.accept = '.png'
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, {
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		try {
			for (const type of ['dragEnter', 'dragOver', 'drop'])
				await sendProtocol('Input.dispatchDragEvent', {
					type,
					...readProtocolPoint(host),
					data: {
						items: [],
						files: ['lane', 'loose.txt'].map((path) => `${server.config.root}/${root}/${path}`),
						dragOperationsMask: 1,
					},
				})
			await waitForCondition('the folder is refused', () => refused.count === 1)
			const { files, issues } = requireValue(refused.calls[0]?.[0]).detail
			expect(files.map(({ name }) => name)).toEqual(['loose.txt'])
			// The folder stands first, so the index of the format issue points past the one file read.
			expect(issues).toEqual([
				{ reason: 'unreadable', index: 0 },
				{ reason: 'format', index: 1, file: files[0] },
			])
			expect(accepted.count).toBe(0)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('matches every event cancelability to the admission contract', () => {
		const { host, input } = renderIntakeFixture()
		const events = createRecorder<readonly [Event]>()
		const intake = createVeneerIntake(host, {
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

	it('delivers immutable picker, drop, and paste snapshots and resets same-file selection before hooks', () => {
		const { host, input } = renderIntakeFixture()
		const proposed = createRecorder<readonly [VeneerIntakeEventMap['intake']]>()
		const accept = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, {
			on: {
				intake: (event) => {
					expect(input.value).toBe('')
					proposed.handler(event)
				},
				accept: accept.handler,
			},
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
			dispatchFilePaste(host, [file])
			for (const { calls } of [proposed, accept])
				expect(calls.map(([event]) => event.detail.by)).toEqual([
					'picker',
					'picker',
					'drop',
					'paste',
				])
			expect(input.files).toHaveLength(0)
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
		const intake = createVeneerIntake(host, {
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
				{ reason: 'format', index: 1, file: expect.any(File) },
				{ reason: 'size', index: 1, file: expect.any(File) },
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
		const intake = createVeneerIntake(host, {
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
			expect(refused.calls[1]?.[0].detail.issues).toEqual([{ reason: 'format' }])
			input.accept = ', ,'
			dispatchIntakeSelection(input, [new File([''], 'a.pdf')])
			expect(refused.calls[2]?.[0].detail.issues).toEqual([{ reason: 'format' }])
			dispatchIntakeSelection(input, [])
			input.dispatchEvent(new Event('cancel'))
			expect(refused.count).toBe(3)
			const scan = new File([''], 'scan.png', { type: 'image/png' })
			for (const accept of ['image/*,text/*', 'application/*', '*/*', '*', '*.png', 'scan.*']) {
				input.accept = accept
				dispatchIntakeSelection(input, [scan])
				expect(refused.calls.at(-1)?.[0].detail.issues).toEqual([{ reason: 'format' }])
			}
			expect([refused.count, accepted.count]).toEqual([9, 1])
			for (const family of ['image', 'audio', 'video']) {
				input.accept = `.pdf,${family}/*`
				dispatchIntakeSelection(input, [new File([''], 'a.bin', { type: `${family}/ogg` })])
			}
			expect([refused.count, accepted.count]).toEqual([9, 4])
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
		const intake: VeneerIntakeInterface = createVeneerIntake(host, {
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

	it.each([
		{ cause: 'the input', by: 'input' },
		{ cause: 'its fieldset', by: 'fieldset' },
	])('refuses the files of a chooser that $cause turned off meanwhile', ({ by }) => {
		const { host, input } = renderIntakeFixture()
		const fieldset = document.createElement('fieldset')
		host.append(fieldset)
		fieldset.append(input)
		const file = new File(['x'], 'late.txt')
		const proposed = createRecorder<readonly [VeneerIntakeEventMap['intake']]>()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const intake = createVeneerIntake(host, {
			on: { intake: proposed.handler, accept: accepted.handler, refuse: refused.handler },
		})
		try {
			fieldset.disabled = by === 'fieldset'
			input.disabled = by === 'input'
			dispatchIntakeSelection(input, [file])
			expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual([
				[false, { files: [file], by: 'picker', issues: [{ reason: 'disabled' }] }],
			])
			expect([input.value, proposed.count, accepted.count]).toStrictEqual(['', 0, 0])
			fieldset.disabled = false
			input.disabled = false
			dispatchIntakeSelection(input, [file])
			expect([refused.count, accepted.count]).toStrictEqual([1, 1])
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
		const outer = createVeneerIntake(parent.host, {
			on: { accept: accepted.handler },
		})
		const inner = createVeneerIntake(child.host)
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
		const { host } = renderIntakeFixture()
		host.setAttribute('data-vn-over', 'authored')
		const intake = createVeneerIntake(host)
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'a'))
		try {
			for (const finish of HOVER_ENDINGS) {
				host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
				expect(intake.over).toBe(true)
				expect(host.getAttribute('data-vn-over')).toBe('')
				finish(host, transfer)
				expect(intake.over).toBe(false)
			}
			intake.destroy()
			expect(host.getAttribute('data-vn-over')).toBe('authored')
			const replacement = createVeneerIntake(host)
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			host.setAttribute('data-vn-over', 'later')
			replacement.destroy()
			expect(host.getAttribute('data-vn-over')).toBe('later')
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('keeps the hover on an Escape that a composition or another listener takes, and reports no hover by an event', () => {
		const { host, input } = renderIntakeFixture()
		const events = createRecorder<readonly [Event]>()
		const intake = createVeneerIntake(host, {
			on: { intake: events.handler, accept: events.handler, refuse: events.handler },
		})
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'manifest.txt'))
		const stop = new AbortController()
		try {
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', isComposing: true }))
			expect(intake.over).toBe(true)
			input.addEventListener('keydown', (event) => event.preventDefault(), { signal: stop.signal })
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(intake.over).toBe(true)
			expect(host.getAttribute('data-vn-over')).toBe('')
			stop.abort()
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(intake.over).toBe(false)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
			expect(events.count).toBe(0)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it.each([
		{ cause: 'the host reads aria-disabled', name: 'dragover' },
		{ cause: 'the input is disabled', name: 'dragenter' },
	])('clears the hover on the next $name after $cause under the drag', ({ cause, name }) => {
		const { host, input } = renderIntakeFixture()
		const intake = createVeneerIntake(host)
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'manifest.txt'))
		try {
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			expect(intake.over).toBe(true)
			input.disabled = cause === 'the input is disabled'
			host.setAttribute('aria-disabled', String(!input.disabled))
			host.dispatchEvent(createDragEvent(name, { dataTransfer: transfer }))
			expect(intake.over).toBe(false)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('clears the hover when the drag leaves the host after an entered child left the page', () => {
		const { host } = renderIntakeFixture()
		const child = document.createElement('p')
		host.append(child)
		const intake = createVeneerIntake(host)
		const transfer = new DataTransfer()
		transfer.items.add(new File([''], 'manifest.txt'))
		try {
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			child.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			host.dispatchEvent(
				createDragEvent('dragleave', { dataTransfer: transfer, relatedTarget: child }),
			)
			expect(intake.over).toBe(true)
			child.remove()
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: transfer }))
			host.dispatchEvent(
				createDragEvent('dragleave', { dataTransfer: transfer, relatedTarget: document.body }),
			)
			expect(intake.over).toBe(false)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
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
		const intake = createVeneerIntake(host)
		try {
			expect(input.files?.length).toBe(1)
			expect(createVeneerIntake(host)).toBe(intake)
			const context = new VeneerRegistry(document).context(createVeneerIntakePlugin())
			expect(() => new VeneerIntake(host, context)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OWNER' }),
			)
			host.dispatchEvent(createDragEvent('dragenter', { dataTransfer: selection }))
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			intake.destroy()
			expect(host.hasAttribute('data-vn-over')).toBe(false)
			expect(input.files?.length).toBe(1)
			for (const text of [
				'{"accept":".pdf"}',
				'{"limit":{"width":1}}',
				'{"limit":5}',
				'{"limit":null}',
				'{"limit":[]}',
				'{"limit":{"size":"5"}}',
				'{"on":true}',
			])
				expect(() => createVeneerIntake(host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
				)
			for (const text of ['{"limit":5}', '{"limit":null}', '{"limit":[]}'])
				expect(() =>
					createVeneerIntakePlugin(JSON.parse(text)).create(host, new VeneerRegistry(document)),
				).toThrow(expect.objectContaining({ code: 'INTAKE_OPTIONS' }))
			for (const [name, value] of [
				['data-vn-limit-size', '1.5'],
				['data-vn-limit-count', '0'],
			] as const) {
				host.setAttribute(name, value)
				expect(() => createVeneerIntake(host)).toThrow(
					expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
				)
				host.removeAttribute(name)
			}
			for (const size of [-1, 0.5, Infinity, Number.MAX_SAFE_INTEGER + 1])
				expect(() => createVeneerIntake(host, { limit: { size } })).toThrow(
					expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
				)
			for (const count of [0, -1, 0.5, Infinity])
				expect(() => createVeneerIntake(host, { limit: { count } })).toThrow(
					expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
				)
			const reasons: string[] = []
			const next = createVeneerIntake(host, {
				limit: { size: 0, count: 1 },
				on: {
					accept: ({ detail }) => reasons.push(`took ${detail.files.length}`),
					refuse: ({ detail }) => reasons.push(...detail.issues.map((issue) => issue.reason)),
				},
			})
			expect(next).not.toBe(intake)
			input.multiple = true
			const empty = new File([''], 'seal.txt')
			const byte = new File(['1'], 'seal.txt')
			for (const files of [[empty], [byte], [empty, empty]]) dispatchIntakeSelection(input, files)
			expect(reasons).toEqual(['took 1', 'size', 'count'])
			next.destroy()
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it.each([
		[
			'an input outside the host',
			(host: HTMLElement) => host.before(...host.querySelectorAll('input')),
		],
		[
			'a field that takes no file',
			(host: HTMLElement) => host.querySelector('input')?.setAttribute('type', 'text'),
		],
		['no input', (host: HTMLElement) => host.setAttribute('data-vn-intake', '')],
		[
			'nothing, as the host lacks it,',
			(host: HTMLElement) => host.removeAttribute('data-vn-intake'),
		],
	])('refuses a marker that names %s with INTAKE_INPUT', (_name, prepare) => {
		const { host, input } = renderIntakeFixture()
		try {
			prepare(host)
			expect(() => createVeneerIntake(host)).toThrow(
				expect.objectContaining({ code: 'INTAKE_INPUT' }),
			)
		} finally {
			input.remove()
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
		const intake = createVeneerIntake(host, {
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
			expect(() => createVeneerIntake(host, { on })).toThrow(failure)
			expect(
				new VeneerRegistry(document).component(createVeneerIntakePlugin(), host),
			).toBeUndefined()
			const replacement = createVeneerIntake(host)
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
		const outer = createVeneerIntake(parent.host)
		const inner = createVeneerIntake(child.host)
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

	it('lays each host size and count over the plugin limit, leaf by leaf, under one scope', () => {
		const tight = renderIntakeFixture()
		const loose = renderIntakeFixture()
		const bare = renderIntakeFixture()
		const sized = renderIntakeFixture()
		const fixtures = [tight, loose, bare, sized]
		for (const { input } of fixtures) input.multiple = true
		tight.host.setAttribute('data-vn-limit-size', '4')
		tight.host.setAttribute('data-vn-limit-count', '1')
		loose.host.setAttribute('data-vn-limit-size', '100')
		loose.host.setAttribute('data-vn-limit-count', '3')
		sized.host.setAttribute('data-vn-limit-size', '100')
		const root = document.createElement('div')
		root.append(...fixtures.map(({ host }) => host))
		document.body.append(root)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerIntakePlugin({
					limit: { size: 2, count: 1 },
					on: { accept: accepted.handler, refuse: refused.handler },
				}),
			],
		})
		try {
			for (const { input } of fixtures) {
				dispatchIntakeSelection(input, [new File(['12345'], 'five.txt')])
				dispatchIntakeSelection(input, [new File(['1'], 'one.txt'), new File(['2'], 'two.txt')])
			}
			expect(
				refused.calls.map(([event]) => [
					fixtures.findIndex(({ host }) => host === event.target),
					event.detail.issues.map((issue) => issue.reason),
				]),
			).toEqual([
				[0, ['size']],
				[0, ['count']],
				[2, ['size']],
				[2, ['count']],
				[3, ['count']],
			])
			expect(
				accepted.calls.map(([event]) => fixtures.findIndex(({ host }) => host === event.target)),
			).toEqual([1, 1, 3])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('lets a factory limit beat the host markup and rebuilds from the factory options alone', () => {
		const planned = renderIntakeFixture()
		const barred = renderIntakeFixture()
		for (const { input } of [planned, barred]) input.multiple = true
		planned.host.setAttribute('data-vn-limit-size', '100')
		barred.host.setAttribute('data-vn-limit-size', '4')
		barred.host.setAttribute('data-vn-limit-count', '3')
		const root = document.createElement('div')
		root.append(planned.host)
		document.body.append(root)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const hooks = { on: { accept: accepted.handler, refuse: refused.handler } }
		const plugin = createVeneerIntakePlugin({ limit: { size: 2, count: 1 }, ...hooks })
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			const built = requireValue(new VeneerRegistry(document).component(plugin, planned.host))
			dispatchIntakeSelection(planned.input, [
				new File(['1'], 'one.txt'),
				new File(['2'], 'two.txt'),
			])
			expect(refused.calls.map(([event]) => event.detail.issues)).toEqual([[{ reason: 'count' }]])
			expect(built.destroyed).toBe(false)
			const rebuilt = createVeneerIntake(planned.host, {
				...hooks,
				limit: { count: 3 },
			})
			expect(rebuilt).not.toBe(built)
			expect(built.destroyed).toBe(true)
			dispatchIntakeSelection(planned.input, [new File(['12345'], 'five.txt')])
			dispatchIntakeSelection(planned.input, [
				new File(['1'], 'one.txt'),
				new File(['2'], 'two.txt'),
			])
			expect(accepted.count).toBe(2)
			expect(refused.count).toBe(1)
			const beaten = createVeneerIntake(barred.host, {
				...hooks,
				limit: { size: 10 },
			})
			dispatchIntakeSelection(barred.input, [new File(['12345'], 'five.txt')])
			expect(accepted.count).toBe(3)
			dispatchIntakeSelection(barred.input, [
				new File(['1'], 'a'),
				new File(['2'], 'b'),
				new File(['3'], 'c'),
				new File(['4'], 'd'),
			])
			expect(refused.calls.map(([event]) => event.detail.issues)).toEqual([
				[{ reason: 'count' }],
				[{ reason: 'count' }],
			])
			beaten.destroy()
		} finally {
			scope.destroy()
			root.remove()
			barred.host.remove()
		}
	})

	it('refuses a malformed host size or count with the engine limit error', () => {
		const malformed = [
			{ name: 'data-vn-limit-size', value: 'abc' },
			{ name: 'data-vn-limit-size', value: '' },
			{ name: 'data-vn-limit-size', value: '-1' },
			{ name: 'data-vn-limit-size', value: '1.5' },
			{ name: 'data-vn-limit-size', value: '+4' },
			{ name: 'data-vn-limit-size', value: ' 7' },
			{ name: 'data-vn-limit-size', value: '0x10' },
			{ name: 'data-vn-limit-size', value: '9007199254740993' },
			{ name: 'data-vn-limit-count', value: '0' },
			{ name: 'data-vn-limit-count', value: '2.5' },
			{ name: 'data-vn-limit-count', value: '' },
		]
		const reported: unknown[] = []
		const listener = lifecycle.createErrorListener((event) => reported.push(event.error))
		window.addEventListener('error', listener, true)
		try {
			for (const { name, value } of malformed) {
				const factory = renderIntakeFixture()
				factory.host.setAttribute(name, value)
				expect(() => createVeneerIntake(factory.host)).toThrow(
					expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
				)
				expect(() =>
					createVeneerIntake(factory.host, { limit: { size: 1, count: 1 } }),
				).not.toThrow()
				createVeneerIntake(factory.host).destroy()
				factory.host.remove()
				const booted = renderIntakeFixture()
				booted.host.setAttribute(name, value)
				const plugin = createVeneerIntakePlugin()
				reported.length = 0
				const scope = createVeneer(booted.host, { plugins: [plugin] })
				expect(reported).toEqual([expect.objectContaining({ code: 'INTAKE_OPTIONS' })])
				expect(new VeneerRegistry(document).component(plugin, booted.host)).toBeUndefined()
				scope.destroy()
				booted.host.remove()
			}
		} finally {
			window.removeEventListener('error', listener, true)
		}
	})

	it('boots a host that declares a zero size or an exponent count', () => {
		const zero = renderIntakeFixture()
		zero.host.setAttribute('data-vn-limit-size', '0')
		zero.host.setAttribute('data-vn-limit-count', '2e0')
		zero.input.multiple = true
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const plugin = createVeneerIntakePlugin({
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		const scope = createVeneer(zero.host, { plugins: [plugin] })
		try {
			dispatchIntakeSelection(zero.input, [new File([''], 'empty.txt')])
			dispatchIntakeSelection(zero.input, [new File(['1'], 'one.txt')])
			dispatchIntakeSelection(zero.input, [
				new File([''], 'a'),
				new File([''], 'b'),
				new File([''], 'c'),
			])
			expect(accepted.count).toBe(1)
			expect(refused.calls.map(([event]) => event.detail.issues)).toEqual([
				[{ reason: 'size', index: 0, file: expect.any(File) }],
				[{ reason: 'count' }],
			])
		} finally {
			scope.destroy()
			zero.host.remove()
		}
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
						new engines.VeneerIntake(host, context, {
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

	it('opens the file chooser on a real press of a browse command button and refuses disabled, aria-disabled, other, detached, and destroyed states', async () => {
		const fixture = renderIntakeFixture()
		const fieldset = document.createElement('fieldset')
		fixture.host.id = 'intake-browse-host'
		fixture.input.hidden = true
		fixture.input.tabIndex = -1
		const browse = document.createElement('button')
		browse.type = 'button'
		browse.textContent = 'Browse'
		browse.setAttribute('commandfor', 'intake-browse-host')
		browse.setAttribute('command', '--browse')
		const other = document.createElement('button')
		other.type = 'button'
		other.textContent = 'Other'
		other.setAttribute('commandfor', 'intake-browse-host')
		other.setAttribute('command', '--other')
		fieldset.append(fixture.host)
		document.body.append(fieldset, browse, other)
		const clicks = createRecorder<readonly [boolean]>()
		fixture.input.addEventListener('click', (event) => {
			event.preventDefault()
			clicks.handler(navigator.userActivation.isActive)
		})
		const intake = createVeneerIntake(fixture.host)
		try {
			// Real press on --browse delivers a click to the hidden file input with active user activation.
			await userEvent.click(browse)
			expect(clicks.calls).toStrictEqual([[true]])
			// An aria-disabled host still opens the picker through --browse.
			fixture.host.setAttribute('aria-disabled', 'true')
			await userEvent.click(browse)
			expect(clicks.count).toBe(2)
			fixture.host.removeAttribute('aria-disabled')
			// Another command opens nothing.
			await userEvent.click(other)
			expect(clicks.count).toBe(2)
			// An aria-disabled button opens nothing.
			browse.setAttribute('aria-disabled', 'true')
			await userEvent.click(browse, { force: true })
			expect(clicks.count).toBe(2)
			browse.removeAttribute('aria-disabled')
			// A disabled input opens nothing.
			fixture.input.disabled = true
			await userEvent.click(browse)
			expect(clicks.count).toBe(2)
			fixture.input.disabled = false
			// A disabled fieldset around the input opens nothing.
			fieldset.disabled = true
			await userEvent.click(browse)
			expect(clicks.count).toBe(2)
			fieldset.disabled = false
			// A detached input opens nothing.
			fixture.input.remove()
			await userEvent.click(browse)
			expect(clicks.count).toBe(2)
			fixture.host.append(fixture.input)
			// A destroyed intake removes its command listener and opens nothing.
			intake.destroy()
			await userEvent.click(browse)
			expect(clicks.count).toBe(2)
		} finally {
			intake.destroy()
			fieldset.remove()
			browse.remove()
			other.remove()
		}
	})

	it('admits pasted files through the same proposal, limits, and refusal order as drops, and lets an intake listener veto paste alone', () => {
		const { host, input } = renderIntakeFixture()
		input.multiple = true
		input.accept = '.txt'
		const proposed = createRecorder<readonly [VeneerIntakeEventMap['intake']]>()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const vetoes: string[] = []
		const intake = createVeneerIntake(host, {
			limit: { size: 3, count: 1 },
			on: {
				intake: (event) => {
					proposed.handler(event)
					for (const blocked of vetoes.includes(event.detail.by) ? [event] : [])
						blocked.preventDefault()
				},
				accept: accepted.handler,
				refuse: refused.handler,
			},
		})
		const ok = new File(['abc'], 'manifest.txt', { type: 'text/plain' })
		const bad = new File(['abcd'], 'cargo.png', { type: 'image/png' })
		try {
			const validTransfer = new DataTransfer()
			validTransfer.items.add(ok)
			const validPaste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: validTransfer,
			})
			host.dispatchEvent(validPaste)
			expect(validPaste.defaultPrevented).toBe(true)
			expect(proposed.count).toBe(1)
			expect(accepted.count).toBe(1)
			expect(refused.count).toBe(0)
			const delivered = requireValue(accepted.calls[0]?.[0]).detail
			expect(delivered.by).toBe('paste')
			expect(delivered.files).toEqual([ok])
			expect(Object.isFrozen(delivered)).toBe(true)
			expect(Object.isFrozen(delivered.files)).toBe(true)
			expect(Object.isFrozen(ok)).toBe(false)
			expect(intake.over).toBe(false)

			const badTransfer = new DataTransfer()
			badTransfer.items.add(ok)
			badTransfer.items.add(bad)
			const badPaste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: badTransfer,
			})
			host.dispatchEvent(badPaste)
			expect(badPaste.defaultPrevented).toBe(true)
			expect(refused.count).toBe(1)
			expect(requireValue(refused.calls[0]?.[0]).detail).toEqual({
				files: [ok, bad],
				by: 'paste',
				issues: [
					{ reason: 'count' },
					{ reason: 'format', index: 1, file: bad },
					{ reason: 'size', index: 1, file: bad },
				],
			})

			vetoes.push('paste')
			const vetoedTransfer = new DataTransfer()
			vetoedTransfer.items.add(ok)
			const vetoedPaste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: vetoedTransfer,
			})
			host.dispatchEvent(vetoedPaste)
			expect(vetoedPaste.defaultPrevented).toBe(true)
			expect(accepted.count).toBe(1)
			expect(refused.count).toBe(1)

			const dropTransfer = new DataTransfer()
			dropTransfer.items.add(ok)
			host.dispatchEvent(createDragEvent('drop', { dataTransfer: dropTransfer }))
			expect(accepted.count).toBe(2)
			expect(requireValue(accepted.calls[1]?.[0]).detail.by).toBe('drop')
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('leaves text-bearing pastes to text fields, textareas, and editable regions, and admits files alone or pastes on non-editable targets', () => {
		const { host, input } = renderIntakeFixture()
		const textInput = document.createElement('input')
		textInput.type = 'text'
		const emailInput = document.createElement('input')
		emailInput.type = 'email'
		const area = document.createElement('textarea')
		const editable = document.createElement('div')
		editable.contentEditable = 'true'
		const nestedSpan = document.createElement('span')
		nestedSpan.textContent = 'Note'
		const locked = document.createElement('span')
		locked.contentEditable = 'false'
		editable.append(nestedSpan, locked)
		const checkbox = document.createElement('input')
		checkbox.type = 'checkbox'
		const button = document.createElement('button')
		button.type = 'button'
		host.append(textInput, emailInput, area, editable, checkbox, button)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, { on: { accept: accepted.handler } })
		const file = new File(['img'], 'photo.png', { type: 'image/png' })
		try {
			const editableTargets: readonly EventTarget[] = [
				textInput,
				emailInput,
				area,
				editable,
				nestedSpan,
				requireValue(nestedSpan.firstChild),
			]
			for (const target of editableTargets) {
				for (const markup of ['', '<p>Note</p>']) {
					const transfer = new DataTransfer()
					transfer.setData('text/plain', 'Note')
					transfer.setData('text/html', markup)
					transfer.items.add(file)
					const paste = new ClipboardEvent('paste', {
						bubbles: true,
						cancelable: true,
						clipboardData: transfer,
					})
					target.dispatchEvent(paste)
					expect(paste.defaultPrevented).toBe(false)
				}
			}
			expect(accepted.count).toBe(0)

			for (const [index, target] of editableTargets.entries()) {
				const transfer = new DataTransfer()
				// Every second paste is a picture copied from a page.
				transfer.setData('text/html', index % 2 === 0 ? '' : '<img src="photo.png">')
				transfer.items.add(file)
				const paste = new ClipboardEvent('paste', {
					bubbles: true,
					cancelable: true,
					clipboardData: transfer,
				})
				target.dispatchEvent(paste)
				expect(paste.defaultPrevented).toBe(true)
			}
			expect(accepted.count).toBe(editableTargets.length)

			const nonEditableTargets: readonly EventTarget[] = [input, checkbox, button, locked]
			for (const target of nonEditableTargets) {
				const transfer = new DataTransfer()
				transfer.setData('text/plain', 'Caption')
				transfer.items.add(file)
				const paste = new ClipboardEvent('paste', {
					bubbles: true,
					cancelable: true,
					clipboardData: transfer,
				})
				target.dispatchEvent(paste)
				expect(paste.defaultPrevented).toBe(true)
			}
			expect(accepted.count).toBe(editableTargets.length + nonEditableTargets.length)
			expect(accepted.calls.every(([event]) => event.detail.by === 'paste')).toBe(true)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('takes a picture that a person pastes by the keys while the focus stands inside the host, and none while it stands outside', async () => {
		const { host } = renderIntakeFixture()
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const pastes = createRecorder<readonly [ClipboardEvent]>()
		const listeners = new AbortController()
		const buttons = ['Outside', 'Inside'].map((name) => {
			const button = document.createElement('button')
			button.type = 'button'
			button.textContent = name
			return button
		})
		const [outside, inside] = buttons
		host.before(requireValue(outside))
		host.append(requireValue(inside))
		document.addEventListener('paste', pastes.handler, listeners)
		const intake = createVeneerIntake(host, { on: { accept: accepted.handler } })
		try {
			await userEvent.click(requireValue(outside))
			const picture = await createImageFile('image/png', 'seal.png')
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture })])
			const counts: number[] = []
			for (const button of buttons) {
				requireValue(button).focus()
				await userEvent.keyboard('{Control>}v{/Control}')
				await waitForCondition('the page hears the paste', () => pastes.count > counts.length)
				counts.push(accepted.count)
			}
			expect(counts).toEqual([0, 1])
			expect(pastes.calls.map(([event]) => [event.isTrusted, event.target])).toEqual(
				buttons.map((button) => [true, button]),
			)
			const { files, by } = requireValue(accepted.calls[0]?.[0]).detail
			expect([by, files.map(({ type }) => type)]).toEqual(['paste', ['image/png']])
		} finally {
			listeners.abort()
			intake.destroy()
			outside?.remove()
			host.remove()
		}
	})

	it('routes a paste to the innermost live intake in the composed path and scopes paste listening to focus inside the host', () => {
		const outer = renderIntakeFixture()
		const inner = renderIntakeFixture()
		const sibling = renderIntakeFixture()
		outer.host.append(inner.host)
		const outerAccepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const outerRefused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const innerAccepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const innerRefused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const siblingAccepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const outerIntake = createVeneerIntake(outer.host, {
			on: { accept: outerAccepted.handler, refuse: outerRefused.handler },
		})
		const innerIntake = createVeneerIntake(inner.host, {
			on: { accept: innerAccepted.handler, refuse: innerRefused.handler },
		})
		const siblingIntake = createVeneerIntake(sibling.host, {
			on: { accept: siblingAccepted.handler },
		})
		const file = new File(['img'], 'photo.png', { type: 'image/png' })
		try {
			// A paste outside any host never reaches a host-scoped listener.
			const bodyTransfer = new DataTransfer()
			bodyTransfer.items.add(file)
			const bodyPaste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: bodyTransfer,
			})
			document.body.dispatchEvent(bodyPaste)
			expect(bodyPaste.defaultPrevented).toBe(false)
			expect([outerAccepted.count, innerAccepted.count, siblingAccepted.count]).toEqual([0, 0, 0])

			// A paste inside the sibling host reaches only that host.
			dispatchFilePaste(sibling.host, [file])
			expect([outerAccepted.count, innerAccepted.count, siblingAccepted.count]).toEqual([0, 0, 1])

			// A paste inside the nested live host reaches only the inner host.
			dispatchFilePaste(inner.host, [file])
			expect([
				outerAccepted.calls.filter(([event]) => event.target === outer.host).length,
				innerAccepted.count,
			]).toEqual([0, 1])

			inner.host.setAttribute('aria-disabled', 'true')
			const shutTransfer = new DataTransfer()
			shutTransfer.items.add(file)
			const shutPaste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: shutTransfer,
			})
			inner.host.dispatchEvent(shutPaste)
			expect(shutPaste.defaultPrevented).toBe(true)
			expect([
				outerAccepted.calls.filter(([event]) => event.target === outer.host).length,
				outerRefused.calls.filter(([event]) => event.target === outer.host).length,
				innerAccepted.count,
				innerRefused.calls.map(([event]) => [event.cancelable, event.detail]),
			]).toEqual([
				0,
				0,
				1,
				[[false, { files: [file], by: 'paste', issues: [{ reason: 'disabled' }] }]],
			])

			// Once the inner host is destroyed, the outer host takes the paste.
			innerIntake.destroy()
			dispatchFilePaste(inner.host, [file])
			expect([
				outerAccepted.calls.filter(([event]) => event.target === outer.host).length,
				innerAccepted.count,
			]).toEqual([1, 1])
		} finally {
			innerIntake.destroy()
			outerIntake.destroy()
			siblingIntake.destroy()
			outer.host.remove()
			sibling.host.remove()
		}
	})

	it('keeps loose pasted files from a real clipboard DataTransfer when webkitGetAsEntry answers null', () => {
		const { host, input } = renderIntakeFixture()
		input.multiple = true
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const intake = createVeneerIntake(host, {
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		const first = new File(['one'], 'one.txt', { type: 'text/plain' })
		const second = new File(['two'], 'two.txt', { type: 'text/plain' })
		const entries: Array<FileSystemEntry | null> = []
		host.addEventListener(
			'paste',
			(event) => {
				for (const item of event instanceof ClipboardEvent && event.clipboardData
					? Array.from(event.clipboardData.items)
					: [])
					entries.push(item.webkitGetAsEntry())
			},
			{ capture: true },
		)
		try {
			const transfer = new DataTransfer()
			transfer.items.add(first)
			transfer.items.add(second)
			const paste = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: transfer,
			})
			host.dispatchEvent(paste)
			expect(paste.defaultPrevented).toBe(true)
			expect(entries).toEqual([null, null])
			expect(accepted.count).toBe(1)
			expect(requireValue(accepted.calls[0]?.[0]).detail).toEqual({
				files: [first, second],
				by: 'paste',
			})
			expect(refused.count).toBe(0)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('coordinates pastes with combobox, tagger, and editor hosts nested inside an intake host', () => {
		const { host } = renderIntakeFixture()
		const comboboxFixture = renderComboboxFixture()
		const taggerFixture = renderStatusFixture()
		const editorFixture = renderEditor('<p>Draft</p>')
		host.append(comboboxFixture.root, taggerFixture.root, editorFixture.root)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const intake = createVeneerIntake(host, { on: { accept: accepted.handler } })
		const combobox = createVeneerCombobox(comboboxFixture.host)
		const tagger = createVeneerTagger(taggerFixture.host)
		const file = new File(['img'], 'photo.png', { type: 'image/png' })
		try {
			// Combobox: text+file stays with the input, files alone go to the intake.
			const comboText = new DataTransfer()
			comboText.setData('text/plain', 'Gdynia')
			comboText.items.add(file)
			const comboTextEvent = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: comboText,
			})
			comboboxFixture.input.dispatchEvent(comboTextEvent)
			expect(comboTextEvent.defaultPrevented).toBe(false)
			expect(accepted.count).toBe(0)
			dispatchFilePaste(comboboxFixture.input, [file])
			expect(accepted.count).toBe(1)
			expect(requireValue(accepted.calls[0]?.[0]).detail.by).toBe('paste')

			// Tagger: delimited text goes to the tagger, files alone go to the intake.
			const taggerText = new DataTransfer()
			taggerText.setData('text/plain', 'Kiel, Tallinn')
			taggerText.items.add(file)
			const taggerTextEvent = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: taggerText,
			})
			taggerFixture.input.dispatchEvent(taggerTextEvent)
			expect(taggerTextEvent.defaultPrevented).toBe(true)
			expect(tagger.tokens.length).toBeGreaterThan(0)
			expect(accepted.count).toBe(1)
			dispatchFilePaste(taggerFixture.input, [file])
			expect(accepted.count).toBe(2)
			expect(requireValue(accepted.calls[1]?.[0]).detail.by).toBe('paste')

			editorFixture.region.focus()
			selectText(editorFixture.region, 5, 5)
			const editorText = new DataTransfer()
			editorText.setData('text/plain', ' note')
			editorText.items.add(file)
			const editorTextEvent = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: editorText,
			})
			editorFixture.region.dispatchEvent(editorTextEvent)
			expect(editorTextEvent.defaultPrevented).toBe(true)
			expect(editorFixture.region.innerHTML).toBe('<p>Draft note</p>')
			expect(accepted.count).toBe(2)

			const editorFile = new DataTransfer()
			editorFile.setData('text/html', '<img src="photo.png">')
			editorFile.items.add(file)
			const editorFileEvent = new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: editorFile,
			})
			editorFixture.region.dispatchEvent(editorFileEvent)
			expect(editorFileEvent.defaultPrevented).toBe(true)
			expect(editorFixture.region.innerHTML).toBe('<p>Draft note</p>')
			expect(accepted.count).toBe(3)
			const typed = new InputEvent('beforeinput', {
				bubbles: true,
				cancelable: true,
				inputType: 'insertFromPaste',
			})
			editorFixture.region.dispatchEvent(typed)
			expect(typed.defaultPrevented).toBe(true)
		} finally {
			editorFixture.editor.destroy()
			tagger.destroy()
			combobox.destroy()
			intake.destroy()
			host.remove()
		}
	})

	it('guards a disabled picker refusal under busy so a reentrant change event fires one refusal', () => {
		const { host, input } = renderIntakeFixture()
		input.disabled = true
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const first = new File(['one'], 'one.txt', { type: 'text/plain' })
		const second = new File(['two'], 'two.txt', { type: 'text/plain' })
		host.addEventListener(
			engines.VENEER_INTAKE_EVENTS.refuse,
			() => {
				dispatchIntakeSelection(input, [second])
			},
			{ once: true },
		)
		const intake = createVeneerIntake(host, { on: { refuse: refused.handler } })
		try {
			dispatchIntakeSelection(input, [first])
			expect(refused.count).toBe(1)
			expect(requireValue(refused.calls[0]?.[0]).detail.issues).toStrictEqual([
				{ reason: 'disabled' },
			])
			dispatchIntakeSelection(input, [second])
			expect(refused.count).toBe(2)
		} finally {
			intake.destroy()
			host.remove()
		}
	})

	it('refuses drops and pastes of files or a folder on a disabled input, a disabled fieldset, or an aria-disabled host with disabled and prevents the default', () => {
		const causes = ['input', 'fieldset', 'host'] as const
		const doors = ['drop', 'paste'] as const
		for (const cause of causes) {
			for (const door of doors) {
				const { host, input } = renderIntakeFixture()
				input.multiple = true
				input.webkitdirectory = true
				const fieldset = document.createElement('fieldset')
				host.before(fieldset)
				fieldset.append(host)
				const textField = document.createElement('input')
				textField.type = 'text'
				host.append(textField)
				const proposed = createRecorder<readonly [VeneerIntakeEventMap['intake']]>()
				const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
				const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
				const readers = createRecorder<readonly []>()
				const intake = createVeneerIntake(host, {
					on: {
						intake: proposed.handler,
						accept: accepted.handler,
						refuse: refused.handler,
					},
				})
				const loose = new File(['loose'], 'loose.txt', { type: 'text/plain' })
				const folder = new File([''], 'lane')
				const fileEntry = Object.freeze({
					isFile: true,
					isDirectory: false,
					name: 'loose.txt',
					fullPath: '/loose.txt',
				})
				try {
					input.disabled = cause === 'input'
					fieldset.disabled = cause === 'fieldset'
					host.toggleAttribute('aria-disabled', cause === 'host')
					for (const value of cause === 'host' ? ['true'] : [])
						host.setAttribute('aria-disabled', value)

					const looseTransfer = new DataTransfer()
					looseTransfer.items.add(loose)
					const looseEvent =
						door === 'drop'
							? createDragEvent('drop', { dataTransfer: looseTransfer })
							: new ClipboardEvent('paste', {
									bubbles: true,
									cancelable: true,
									clipboardData: looseTransfer,
								})
					host.dispatchEvent(looseEvent)
					expect(looseEvent.defaultPrevented).toBe(true)

					const mixedEvent =
						door === 'drop'
							? createDragEvent('drop')
							: new ClipboardEvent('paste', { bubbles: true, cancelable: true })
					Object.defineProperty(mixedEvent, door === 'drop' ? 'dataTransfer' : 'clipboardData', {
						value: Object.freeze({
							types: ['Files'],
							files: [folder, loose],
							getData: () => '',
							items: [
								Object.freeze({
									kind: 'file',
									getAsFile: () => folder,
									webkitGetAsEntry: () =>
										Object.freeze({
											isFile: false,
											isDirectory: true,
											name: 'lane',
											fullPath: '/lane',
											createReader: () => {
												readers.handler()
												return Object.freeze({
													readEntries: (ok: (list: readonly unknown[]) => void) => ok([]),
												})
											},
										}),
								}),
								Object.freeze({
									kind: 'file',
									getAsFile: () => loose,
									webkitGetAsEntry: () => fileEntry,
								}),
							],
						}),
					})
					host.dispatchEvent(mixedEvent)
					expect(mixedEvent.defaultPrevented).toBe(true)

					const folderEvent =
						door === 'drop'
							? createDragEvent('drop')
							: new ClipboardEvent('paste', { bubbles: true, cancelable: true })
					Object.defineProperty(folderEvent, door === 'drop' ? 'dataTransfer' : 'clipboardData', {
						value: Object.freeze({
							types: ['Files'],
							files: [folder],
							getData: () => '',
							items: [
								Object.freeze({
									kind: 'file',
									getAsFile: () => folder,
									webkitGetAsEntry: () =>
										Object.freeze({
											isFile: false,
											isDirectory: true,
											name: 'lane',
											fullPath: '/lane',
											createReader: () => {
												readers.handler()
												return Object.freeze({
													readEntries: (ok: (list: readonly unknown[]) => void) => ok([]),
												})
											},
										}),
								}),
							],
						}),
					})
					host.dispatchEvent(folderEvent)
					expect(folderEvent.defaultPrevented).toBe(true)

					expect([proposed.count, accepted.count, readers.count]).toStrictEqual([0, 0, 0])
					expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual([
						[false, { files: [loose], by: door, issues: [{ reason: 'disabled' }] }],
						[false, { files: [loose], by: door, issues: [{ reason: 'disabled' }] }],
						[false, { files: [], by: door, issues: [{ reason: 'disabled' }] }],
					])

					const textTransfer = new DataTransfer()
					textTransfer.setData('text/plain', 'Manifest note')
					textTransfer.items.add(loose)
					const textPaste = new ClipboardEvent('paste', {
						bubbles: true,
						cancelable: true,
						clipboardData: textTransfer,
					})
					textField.dispatchEvent(textPaste)
					expect([textPaste.defaultPrevented, refused.count]).toStrictEqual([false, 3])

					fieldset.remove()
					const detachedTransfer = new DataTransfer()
					detachedTransfer.items.add(loose)
					const detachedEvent =
						door === 'drop'
							? createDragEvent('drop', { dataTransfer: detachedTransfer })
							: new ClipboardEvent('paste', {
									bubbles: true,
									cancelable: true,
									clipboardData: detachedTransfer,
								})
					host.dispatchEvent(detachedEvent)
					expect(refused.count).toBe(3)

					document.body.append(fieldset)
					intake.destroy()
					const deadTransfer = new DataTransfer()
					deadTransfer.items.add(loose)
					const deadEvent =
						door === 'drop'
							? createDragEvent('drop', { dataTransfer: deadTransfer })
							: new ClipboardEvent('paste', {
									bubbles: true,
									cancelable: true,
									clipboardData: deadTransfer,
								})
					host.dispatchEvent(deadEvent)
					expect(refused.count).toBe(3)
				} finally {
					intake.destroy()
					fieldset.remove()
				}
			}
		}
	})

	it('stops reading a folder and refuses with disabled when a field turns off mid-read, even if turned back on, and stays silent when detached or destroyed', async () => {
		const doors = ['drop', 'paste'] as const
		const scenarios = [
			{ mode: 'input', reenable: false, outcome: 'refused' },
			{ mode: 'fieldset', reenable: false, outcome: 'refused' },
			{ mode: 'host', reenable: false, outcome: 'refused' },
			{ mode: 'input', reenable: true, outcome: 'refused' },
			{ mode: 'fieldset', reenable: true, outcome: 'refused' },
			{ mode: 'host', reenable: true, outcome: 'refused' },
			{ mode: 'detached', reenable: false, outcome: 'silent' },
			{ mode: 'destroyed', reenable: false, outcome: 'silent' },
		] as const
		for (const door of doors) {
			for (const { mode, reenable, outcome } of scenarios) {
				const { host, input } = renderIntakeFixture()
				input.webkitdirectory = true
				const fieldset = document.createElement('fieldset')
				host.before(fieldset)
				fieldset.append(host)
				const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
				const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
				const fileReads = createRecorder<readonly []>()
				const pageReads = createRecorder<readonly []>()
				const gate = Promise.withResolvers<void>()
				const intake = createVeneerIntake(host, {
					on: { accept: accepted.handler, refuse: refused.handler },
				})
				const innerFile = new File(['inside'], 'inside.txt', { type: 'text/plain' })
				const folder = new File([''], 'lane')
				const gesture =
					door === 'drop'
						? createDragEvent('drop')
						: new ClipboardEvent('paste', { bubbles: true, cancelable: true })
				Object.defineProperty(gesture, door === 'drop' ? 'dataTransfer' : 'clipboardData', {
					value: Object.freeze({
						types: ['Files'],
						files: [folder],
						getData: () => '',
						items: [
							Object.freeze({
								kind: 'file',
								getAsFile: () => folder,
								webkitGetAsEntry: () =>
									Object.freeze({
										isFile: false,
										isDirectory: true,
										name: 'lane',
										fullPath: '/lane',
										createReader: () =>
											Object.freeze({
												readEntries: (ok: (list: readonly unknown[]) => void) => {
													const turn = pageReads.count
													pageReads.handler()
													void gate.promise.then(() =>
														ok(
															turn === 0
																? [
																		Object.freeze({
																			isFile: true,
																			isDirectory: false,
																			name: 'inside.txt',
																			fullPath: '/lane/inside.txt',
																			file: (done: (file: File) => void) => {
																				fileReads.handler()
																				done(innerFile)
																			},
																		}),
																	]
																: [],
														),
													)
												},
											}),
									}),
							}),
						],
					}),
				})
				try {
					host.dispatchEvent(gesture)
					await waitForCondition('the folder reader starts', () => pageReads.count === 1)
					input.disabled = mode === 'input'
					fieldset.disabled = mode === 'fieldset'
					for (const value of mode === 'host' ? ['true'] : [])
						host.setAttribute('aria-disabled', value)
					for (const gone of mode === 'detached' ? [fieldset] : []) gone.remove()
					for (const dead of mode === 'destroyed' ? [intake] : []) dead.destroy()
					for (const restore of reenable ? [true] : []) {
						expect(restore).toBe(true)
						input.disabled = false
						fieldset.disabled = false
						host.removeAttribute('aria-disabled')
					}
					gate.resolve()
					for (const wait of outcome === 'refused' ? [true] : []) {
						expect(wait).toBe(true)
						await waitForCondition('refusal emits after gate resolves', () => refused.count === 1)
					}
					// Absence window: confirms detached or destroyed hosts emit neither accept nor refuse after the gate resolves.
					for (const silent of outcome === 'silent' ? [true] : []) {
						expect(silent).toBe(true)
						await waitForDelay(20)
					}
					expect([accepted.count, fileReads.count, pageReads.count]).toStrictEqual([0, 0, 1])
					expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual(
						outcome === 'refused'
							? [[false, { files: [], by: door, issues: [{ reason: 'disabled' }] }]]
							: [],
					)
				} finally {
					gate.resolve()
					intake.destroy()
					fieldset.remove()
				}
			}
		}
	})

	it('refuses a fieldset intake host across a mid-read aria-disabled toggle and reports files opened so far', async () => {
		const fieldsetHost = document.createElement('fieldset')
		fieldsetHost.setAttribute('data-vn-intake', 'fieldset-upload')
		const fieldsetInput = document.createElement('input')
		fieldsetInput.id = 'fieldset-upload'
		fieldsetInput.type = 'file'
		fieldsetInput.webkitdirectory = true
		fieldsetHost.append(fieldsetInput)
		document.body.append(fieldsetHost)
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const pageReads = createRecorder<readonly []>()
		const gate = Promise.withResolvers<void>()
		const fieldsetIntake = createVeneerIntake(fieldsetHost, {
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		const loose = new File(['loose'], 'loose.txt', { type: 'text/plain' })
		const inner = new File(['inner'], 'inner.txt', { type: 'text/plain' })
		const folder = new File([''], 'lane')
		const fieldsetDrop = createDragEvent('drop')
		Object.defineProperty(fieldsetDrop, 'dataTransfer', {
			value: Object.freeze({
				types: ['Files'],
				files: [loose, folder],
				getData: () => '',
				items: [
					Object.freeze({
						kind: 'file',
						getAsFile: () => loose,
						webkitGetAsEntry: () =>
							Object.freeze({
								isFile: true,
								isDirectory: false,
								name: 'loose.txt',
								fullPath: '/loose.txt',
							}),
					}),
					Object.freeze({
						kind: 'file',
						getAsFile: () => folder,
						webkitGetAsEntry: () =>
							Object.freeze({
								isFile: false,
								isDirectory: true,
								name: 'lane',
								fullPath: '/lane',
								createReader: () =>
									Object.freeze({
										readEntries: (ok: (list: readonly unknown[]) => void) => {
											const turn = pageReads.count
											pageReads.handler()
											void gate.promise.then(() =>
												ok(
													turn === 0
														? [
																Object.freeze({
																	isFile: true,
																	isDirectory: false,
																	name: 'inner.txt',
																	fullPath: '/lane/inner.txt',
																	file: (done: (file: File) => void) => done(inner),
																}),
															]
														: [],
												),
											)
										},
									}),
							}),
					}),
				],
			}),
		})
		try {
			fieldsetHost.dispatchEvent(fieldsetDrop)
			await waitForCondition('fieldset folder reader starts', () => pageReads.count === 1)
			fieldsetHost.setAttribute('aria-disabled', 'true')
			fieldsetHost.removeAttribute('aria-disabled')
			gate.resolve()
			await waitForCondition('fieldset host refuses after toggle', () => refused.count === 1)
			expect(accepted.count).toBe(0)
			expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual([
				[false, { files: [loose], by: 'drop', issues: [{ reason: 'disabled' }] }],
			])
		} finally {
			gate.resolve()
			fieldsetIntake.destroy()
			fieldsetHost.remove()
		}
	})

	it('stops folder reading on a same-task disabled toggle after a directory page resolves', async () => {
		const fixture = renderIntakeFixture()
		fixture.input.webkitdirectory = true
		const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
		const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const pageReads = createRecorder<readonly []>()
		const fileReads = createRecorder<readonly []>()
		const callbacks = createRecorder<readonly [(list: readonly unknown[]) => void]>()
		const intake = createVeneerIntake(fixture.host, {
			on: { accept: accepted.handler, refuse: refused.handler },
		})
		const inner = new File(['inner'], 'inner.txt', { type: 'text/plain' })
		const folder = new File([''], 'lane')
		const drop = createDragEvent('drop')
		Object.defineProperty(drop, 'dataTransfer', {
			value: Object.freeze({
				types: ['Files'],
				files: [folder],
				getData: () => '',
				items: [
					Object.freeze({
						kind: 'file',
						getAsFile: () => folder,
						webkitGetAsEntry: () =>
							Object.freeze({
								isFile: false,
								isDirectory: true,
								name: 'lane',
								fullPath: '/lane',
								createReader: () =>
									Object.freeze({
										readEntries: (ok: (list: readonly unknown[]) => void) => {
											pageReads.handler()
											callbacks.handler(ok)
										},
									}),
							}),
					}),
				],
			}),
		})
		try {
			fixture.host.dispatchEvent(drop)
			await waitForCondition('folder reader starts', () => pageReads.count === 1)
			requireValue(callbacks.calls[0]?.[0])([
				Object.freeze({
					isFile: true,
					isDirectory: false,
					name: 'inner.txt',
					fullPath: '/lane/inner.txt',
					file: (done: (file: File) => void) => {
						fileReads.handler()
						done(inner)
					},
				}),
			])
			fixture.input.disabled = true
			fixture.input.disabled = false
			await waitForCondition('host refuses after same-task toggle', () => refused.count === 1)
			expect([accepted.count, pageReads.count, fileReads.count]).toStrictEqual([0, 1, 0])
			expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual([
				[false, { files: [], by: 'drop', issues: [{ reason: 'disabled' }] }],
			])
		} finally {
			intake.destroy()
			fixture.host.remove()
		}
	})

	it('reports every loose file before and after a folder when disabled mid-read', async () => {
		for (const shape of ['surrounded', 'trailing'] as const) {
			const fixture = renderIntakeFixture()
			fixture.input.webkitdirectory = true
			const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
			const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
			const pageReads = createRecorder<readonly []>()
			const gate = Promise.withResolvers<void>()
			const intake = createVeneerIntake(fixture.host, {
				on: { accept: accepted.handler, refuse: refused.handler },
			})
			const looseBefore = new File(['before'], 'before.txt', { type: 'text/plain' })
			const looseAfter = new File(['after'], 'after.txt', { type: 'text/plain' })
			const inner = new File(['inner'], 'inner.txt', { type: 'text/plain' })
			const folder = new File([''], 'lane')
			const folderItem = Object.freeze({
				kind: 'file',
				getAsFile: () => folder,
				webkitGetAsEntry: () =>
					Object.freeze({
						isFile: false,
						isDirectory: true,
						name: 'lane',
						fullPath: '/lane',
						createReader: () =>
							Object.freeze({
								readEntries: (ok: (list: readonly unknown[]) => void) => {
									const turn = pageReads.count
									pageReads.handler()
									void gate.promise.then(() =>
										ok(
											turn === 0
												? [
														Object.freeze({
															isFile: true,
															isDirectory: false,
															name: 'inner.txt',
															fullPath: '/lane/inner.txt',
															file: (done: (file: File) => void) => done(inner),
														}),
													]
												: [],
										),
									)
								},
							}),
					}),
			})
			const beforeItem = Object.freeze({
				kind: 'file',
				getAsFile: () => looseBefore,
				webkitGetAsEntry: () =>
					Object.freeze({
						isFile: true,
						isDirectory: false,
						name: 'before.txt',
						fullPath: '/before.txt',
					}),
			})
			const afterItem = Object.freeze({
				kind: 'file',
				getAsFile: () => looseAfter,
				webkitGetAsEntry: () =>
					Object.freeze({
						isFile: true,
						isDirectory: false,
						name: 'after.txt',
						fullPath: '/after.txt',
					}),
			})
			const drop = createDragEvent('drop')
			Object.defineProperty(drop, 'dataTransfer', {
				value: Object.freeze({
					types: ['Files'],
					files: shape === 'surrounded' ? [looseBefore, folder, looseAfter] : [folder, looseAfter],
					getData: () => '',
					items:
						shape === 'surrounded' ? [beforeItem, folderItem, afterItem] : [folderItem, afterItem],
				}),
			})
			try {
				fixture.host.dispatchEvent(drop)
				await waitForCondition(`${shape} folder reader starts`, () => pageReads.count === 1)
				fixture.input.disabled = true
				gate.resolve()
				await waitForCondition(`${shape} refuses mid-read`, () => refused.count === 1)
				expect(accepted.count).toBe(0)
				expect(refused.calls.map(([event]) => [event.cancelable, event.detail])).toStrictEqual([
					[
						false,
						{
							files: shape === 'surrounded' ? [looseBefore, looseAfter] : [looseAfter],
							by: 'drop',
							issues: [{ reason: 'disabled' }],
						},
					],
				])
			} finally {
				gate.resolve()
				intake.destroy()
				fixture.host.remove()
			}
		}
	})
})
