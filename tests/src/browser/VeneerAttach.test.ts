import type { VeneerAttachChange, VeneerAttachRefusal, VeneerIntakeEventMap } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { LIST_LIMIT } from '@orkestrel/form'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	bindEventMap,
	createVeneer,
	createVeneerAttach,
	createVeneerAttachPlugin,
	createVeneerForm,
	createVeneerIntake,
	createVeneerIntakePlugin,
	VeneerAttach,
	VeneerRegistry,
} from '@src/browser'
import { readProtocolNode, readProtocolPoint, sendProtocol } from '@orkestrel/test/browser'
import { commands, server, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	dispatchFilePaste,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	readEventListeners,
	renderAttachFixture,
} from '../../setupBrowser.js'

describe('Attach', () => {
	it('keeps the displayed list equal to the submitted files across picker visits, refusals, vetoes, and drops', () => {
		const { form, host, input, list } = renderAttachFixture()
		const intake = createVeneerIntake(host, {
			limit: { size: 16 },
			on: {
				intake: (event) => {
					if (event.detail.files.some(({ name }) => name === 'vetoed.txt')) event.preventDefault()
				},
			},
		})
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt', { type: 'text/plain' })
		const beta = new File(['beta'], 'beta.txt', { type: 'text/plain' })
		const gamma = new File(['gamma'], 'gamma.txt', { type: 'text/plain' })
		try {
			expect(attach.intake).toBe(intake)
			dispatchIntakeSelection(input, [alpha, beta])
			dispatchIntakeSelection(input, [gamma])
			expect(attach.files).toHaveLength(3)
			for (const [index, file] of [alpha, beta, gamma].entries()) {
				expect(attach.files[index]).toBe(file)
				expect(input.files?.[index]).toBe(file)
			}
			expect(input.files).toHaveLength(3)
			expect(new FormData(form).getAll('attachments')).toHaveLength(3)
			expect(Array.from(list.children, (row) => row.textContent)).toEqual([
				'alpha.txt',
				'beta.txt',
				'gamma.txt',
			])
			expect(
				Array.from(list.children, (row) => row.querySelectorAll('button[aria-label]').length),
			).toEqual([1, 1, 1])
			dispatchIntakeSelection(input, [new File(['x'.repeat(32)], 'oversized.txt')])
			expect(Array.from(input.files ?? [], ({ name }) => name)).toEqual([
				'alpha.txt',
				'beta.txt',
				'gamma.txt',
			])
			dispatchIntakeSelection(input, [new File(['vetoed'], 'vetoed.txt')])
			expect(Array.from(input.files ?? [], ({ name }) => name)).toEqual([
				'alpha.txt',
				'beta.txt',
				'gamma.txt',
			])
			dispatchIntakeSelection(input, [])
			expect(Array.from(input.files ?? [], ({ name }) => name)).toEqual([
				'alpha.txt',
				'beta.txt',
				'gamma.txt',
			])
			const dropped = new File(['dropped'], 'dropped.txt', { type: 'text/plain' })
			dispatchFilesDrop(host, [dropped])
			expect(attach.files.at(-1)).toBe(dropped)
			expect(input.files?.[3]).toBe(dropped)
			expect(
				new FormData(form)
					.getAll('attachments')
					.map((entry) => (entry instanceof File ? entry.name : entry)),
			).toEqual(['alpha.txt', 'beta.txt', 'gamma.txt', 'dropped.txt'])
			expect(Array.from(list.children, (row) => row.textContent)).toEqual(
				Array.from(input.files ?? [], ({ name }) => name),
			)
		} finally {
			attach.destroy()
			intake.destroy()
			form.remove()
		}
	})

	it('rewrites the input on remove and clear, and removes by File reference, never by name and size', () => {
		const { form, host, input, list } = renderAttachFixture()
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host, { on: { change: changes.handler } })
		const alpha = new File(['same'], 'same.txt')
		const twin = new File(['same'], 'same.txt')
		const beta = new File(['beta'], 'beta.txt')
		try {
			dispatchIntakeSelection(input, [alpha, twin, beta])
			expect(attach.files).toHaveLength(3)
			expect(attach.remove(new File(['same'], 'same.txt'))).toBe(false)
			expect(attach.remove(twin)).toBe(true)
			expect(attach.files).toEqual([alpha, beta])
			expect(input.files?.[0]).toBe(alpha)
			expect(input.files?.[1]).toBe(beta)
			expect(input.files).toHaveLength(2)
			expect(requireValue(changes.calls.at(-1))[0].detail.files[1]).toBe(beta)
			expect(attach.remove(twin)).toBe(false)
			const button = requireValue(list.querySelectorAll('button')[1])
			expect(button.getAttribute('aria-label')).toBe('Remove beta.txt')
			button.click()
			expect(attach.files).toEqual([alpha])
			expect(input.files?.[0]).toBe(alpha)
			expect(input.files).toHaveLength(1)
			expect(attach.clear()).toBe(true)
			expect(attach.files).toEqual([])
			expect(input.files).toHaveLength(0)
			expect(list.children).toHaveLength(0)
			const count = changes.count
			expect(attach.clear()).toBe(true)
			expect(changes.count).toBe(count)
			expect(changes.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['change.vn.attach', false],
				['change.vn.attach', false],
				['change.vn.attach', false],
				['change.vn.attach', false],
			])
			dispatchIntakeSelection(input, [beta])
			input.disabled = true
			expect(attach.remove(beta)).toBe(false)
			expect(attach.clear()).toBe(false)
			expect(input.files?.[0]).toBe(beta)
			input.disabled = false
			dispatchFilesDrop(host, [alpha, beta])
			expect(attach.remove(beta)).toBe(true)
			expect(attach.files).toHaveLength(2)
			expect(attach.files[0]).toBe(alpha)
			expect(attach.files[1]).toBe(beta)
			// An input of another type holds no file list, so it refuses each write.
			input.type = 'text'
			expect([attach.remove(beta), attach.clear()]).toEqual([false, false])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('clears the retained files and the input on a form reset with one change, and keeps both when the reset is prevented', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host, { on: { change: changes.handler } })
		const alpha = new File(['alpha'], 'alpha.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(0)
			expect(attach.files).toEqual([alpha])
			expect(input.files?.[0]).toBe(alpha)
			const count = changes.count
			form.reset()
			await waitForDelay(0)
			expect(attach.files).toEqual([])
			expect(input.files).toHaveLength(0)
			expect(list.children).toHaveLength(0)
			expect(changes.count).toBe(count + 1)
			expect(requireValue(changes.calls.at(-1))[0].detail.files).toEqual([])
			// A reset of the empty list changes nothing.
			form.reset()
			await waitForDelay(0)
			expect(changes.count).toBe(count + 1)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('replaces the retained file of an input without multiple and never writes two files to it', () => {
		const { form, host, input } = renderAttachFixture(false)
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(host, { on: { refuse: errors.handler } })
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			dispatchIntakeSelection(input, [beta])
			expect(attach.files).toEqual([beta])
			expect(input.files?.[0]).toBe(beta)
			expect(input.files).toHaveLength(1)
			dispatchFilesDrop(host, [gamma])
			expect(attach.files).toEqual([gamma])
			expect(input.files).toHaveLength(1)
			dispatchIntakeSelection(input, [alpha, beta])
			expect(input.files?.[0]).toBe(gamma)
			expect(input.files).toHaveLength(1)
			expect(new FormData(form).getAll('attachments')).toHaveLength(1)
			input.multiple = true
			dispatchIntakeSelection(input, [alpha])
			expect(attach.files).toEqual([gamma, alpha])
			input.multiple = false
			expect(errors.count).toBe(0)
			dispatchFilesDrop(host, [beta])
			expect(attach.files).toEqual([beta])
			expect(input.files).toHaveLength(1)
			expect(errors.count).toBe(0)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('attaches every file of a chosen folder and of a dropped one, writes no multiple on the folder field, and holds the newest folder', async () => {
		const { form, host, input, list } = renderAttachFixture(false)
		input.webkitdirectory = true
		for (const name of ['north.txt', 'south.txt', 'west.txt'])
			await commands.writeFile(`tmp/drag/attach/lane/${name}`, 'four')
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(host, { limit: 3, on: { refuse: errors.handler } })
		const chosen = ['alpha.txt', 'beta.txt'].map((name) => new File([name], name))
		try {
			dispatchIntakeSelection(input, chosen)
			expect(attach.files).toStrictEqual(chosen)
			expect(new FormData(form).getAll('attachments')).toHaveLength(2)
			expect(list.children).toHaveLength(2)
			for (const type of ['dragEnter', 'dragOver', 'drop'])
				await sendProtocol('Input.dispatchDragEvent', {
					type,
					...readProtocolPoint(host),
					data: {
						items: [],
						files: [`${server.config.root}/tmp/drag/attach/lane`],
						dragOperationsMask: 1,
					},
				})
			await waitForCondition('the folder is attached', () => attach.files.length === 3)
			expect(Array.from(input.files ?? [], ({ name }) => name)).toStrictEqual([
				'north.txt',
				'south.txt',
				'west.txt',
			])
			expect(new FormData(form).getAll('attachments')).toHaveLength(3)
			expect([errors.count, input.multiple]).toStrictEqual([0, false])
			dispatchIntakeSelection(input, [...chosen, ...chosen])
			expect(errors.calls.map(([event]) => event.detail.reason)).toStrictEqual(['limit'])
			expect(attach.files).toHaveLength(3)
			attach.remove(requireValue(attach.files[1]))
			expect(Array.from(input.files ?? [], ({ name }) => name)).toStrictEqual([
				'north.txt',
				'west.txt',
			])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('removes one file at a time from an input that has lost multiple', () => {
		const { form, host, input, list } = renderAttachFixture()
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(host, { on: { refuse: errors.handler } })
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		const delta = new File(['delta'], 'delta.txt')
		try {
			dispatchIntakeSelection(input, [alpha, beta, gamma])
			input.multiple = false
			expect(attach.remove(alpha)).toBe(true)
			expect(attach.files).toHaveLength(2)
			expect(attach.files[0]).toBe(beta)
			expect(attach.files[1]).toBe(gamma)
			expect(input.files?.[0]).toBe(beta)
			expect(input.files?.[1]).toBe(gamma)
			expect(input.files).toHaveLength(2)
			requireValue(list.querySelector('button')).click()
			expect(attach.files).toHaveLength(1)
			expect(attach.files[0]).toBe(gamma)
			expect(input.files?.[0]).toBe(gamma)
			expect(input.files).toHaveLength(1)
			dispatchFilesDrop(host, [delta])
			expect(attach.files).toHaveLength(1)
			expect(attach.files[0]).toBe(delta)
			expect(input.files?.[0]).toBe(delta)
			expect(input.files).toHaveLength(1)
			expect(errors.count).toBe(0)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('refuses an accepted batch of two when the input loses multiple during admission', () => {
		const { form, host, input } = renderAttachFixture()
		const intake = createVeneerIntake(host, {
			on: {
				intake: (event) => {
					if (event.detail.files.length > 1) input.multiple = false
				},
			},
		})
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(host, { on: { refuse: errors.handler } })
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			dispatchIntakeSelection(input, [beta, gamma])
			expect(input.multiple).toBe(false)
			expect(errors.count).toBe(1)
			const issue = requireValue(errors.calls[0])[0]
			expect(issue.cancelable).toBe(false)
			expect(issue.detail.reason).toBe('multiple')
			expect(issue.detail.files).toHaveLength(2)
			expect(issue.detail.files[0]).toBe(beta)
			expect(issue.detail.files[1]).toBe(gamma)
			expect(attach.files).toHaveLength(1)
			expect(attach.files[0]).toBe(alpha)
			expect(input.files?.[0]).toBe(alpha)
			expect(input.files).toHaveLength(1)
		} finally {
			attach.destroy()
			intake.destroy()
			form.remove()
		}
	})

	it('adopts files above the retained limit, shrinks them one removal at a time, and refuses the next batch at the limit', () => {
		const { form, host, input } = renderAttachFixture()
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		const delta = new File(['delta'], 'delta.txt')
		const epsilon = new File(['epsilon'], 'epsilon.txt')
		dispatchIntakeSelection(input, [delta, alpha, beta, gamma])
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(host, { limit: 2, on: { refuse: errors.handler } })
		try {
			expect(attach.files).toHaveLength(4)
			expect(attach.remove(delta)).toBe(true)
			expect(attach.files).toHaveLength(3)
			expect(input.files).toHaveLength(3)
			expect(attach.remove(alpha)).toBe(true)
			expect(attach.files).toHaveLength(2)
			expect(input.files?.[0]).toBe(beta)
			expect(input.files?.[1]).toBe(gamma)
			expect(errors.count).toBe(0)
			dispatchFilesDrop(host, [epsilon])
			const issue = requireValue(errors.calls[0])[0].detail
			expect(issue.reason).toBe('limit')
			expect(issue.files).toHaveLength(3)
			expect(attach.files).toHaveLength(2)
			expect(input.files?.[0]).toBe(beta)
			expect(input.files?.[1]).toBe(gamma)
			expect(input.files).toHaveLength(2)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('reports a refused rewrite after a picker change as a write error and displays what the input submits', () => {
		const { form, host, input, list } = renderAttachFixture()
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host, {
			on: { refuse: errors.handler, change: changes.handler },
		})
		const alpha = new File(['alpha'], 'alpha.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			input.type = 'text'
			input.dispatchEvent(new Event('change', { bubbles: true }))
			expect(errors.count).toBe(1)
			const issue = requireValue(errors.calls[0])[0].detail
			expect(issue.reason).toBe('write')
			expect(issue.files).toHaveLength(1)
			expect(issue.files[0]).toBe(alpha)
			expect(issue.error).toBeUndefined()
			expect(attach.files).toEqual([])
			expect(input.files).toBeNull()
			expect(list.children).toHaveLength(0)
			expect(requireValue(changes.calls.at(-1))[0].detail.files).toEqual([])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('dispatches no input event for a form reset or a refused write, which each report a change', async () => {
		const { form, host, input } = renderAttachFixture()
		const names: string[] = []
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		for (const name of ['input', 'change.vn.attach', 'refuse.vn.attach'])
			host.addEventListener(name, () => names.push(name))
		try {
			dispatchFilesDrop(host, [alpha])
			form.reset()
			await waitForDelay(0)
			dispatchFilesDrop(host, [alpha])
			input.type = 'text'
			attach.remove(alpha)
			expect(names).toStrictEqual([
				...['input', 'change.vn.attach'],
				'change.vn.attach',
				...['input', 'change.vn.attach'],
				...['change.vn.attach', 'refuse.vn.attach'],
			])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('starts an intake whose attributes, events, command, codes, and paste rules hold on the host', async () => {
		const { form, host, input } = renderAttachFixture()
		const note = document.createElement('textarea')
		const browse = document.createElement('button')
		const names: string[] = []
		const reasons: string[] = []
		const clicks = createRecorder<readonly [Event]>()
		const seal = new File(['seal'], 'seal.txt')
		const load = new File(['loaded'], 'load.txt')
		const clipboardData = new DataTransfer()
		clipboardData.setData('text/plain', 'Note')
		clipboardData.items.add(seal)
		host.id = 'attach-intake-host'
		host.setAttribute('data-vn-limit-size', '4')
		host.setAttribute('data-vn-limit-count', '1')
		host.append(note)
		browse.type = 'button'
		browse.textContent = 'Browse'
		browse.setAttribute('commandfor', host.id)
		browse.setAttribute('command', '--browse')
		form.append(browse)
		input.addEventListener('click', (event) => {
			event.preventDefault()
			clicks.handler(event)
		})
		for (const name of Object.values(VENEER_INTAKE_EVENTS))
			host.addEventListener(name, () => names.push(name))
		const unbind = bindEventMap<VeneerIntakeEventMap>(host, VENEER_INTAKE_EVENTS, {
			refuse: ({ detail }) => reasons.push(...detail.issues.map(({ reason }) => reason)),
		})
		const attach = createVeneerAttach(host)
		try {
			expect(attach.intake.input).toBe(input)
			dispatchIntakeSelection(input, [load])
			dispatchFilesDrop(host, [seal, seal])
			expect(names).toStrictEqual(['refuse.vn.intake', 'refuse.vn.intake'])
			expect(reasons).toStrictEqual(['size', 'count'])
			note.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
			)
			expect(names).toHaveLength(2)
			dispatchFilePaste(note, [seal])
			expect(names.slice(2)).toStrictEqual(['intake.vn.intake', 'accept.vn.intake'])
			host.setAttribute('aria-disabled', 'true')
			dispatchFilesDrop(host, [seal])
			expect([names.slice(4), reasons.slice(2), attach.files]).toStrictEqual([
				['refuse.vn.intake'],
				['disabled'],
				[seal],
			])
			await userEvent.click(browse)
			expect(clicks.count).toBe(1)
			attach.destroy()
			const inner = document.createElement('div')
			inner.setAttribute('data-vn-intake', input.id)
			inner.append(input)
			host.append(inner)
			const owner = createVeneerIntake(inner)
			expect(() => createVeneerAttach(host)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OWNER' }),
			)
			owner.destroy()
			host.setAttribute('data-vn-limit-size', 'four')
			expect(() => createVeneerAttach(host)).toThrow(
				expect.objectContaining({ code: 'INTAKE_OPTIONS' }),
			)
			host.setAttribute('data-vn-intake', 'nowhere')
			expect(() => createVeneerAttach(host)).toThrow(
				expect.objectContaining({ code: 'INTAKE_INPUT' }),
			)
		} finally {
			unbind()
			attach.destroy()
			form.remove()
		}
	})

	it('changes and reports nothing after destroy: a pending reset, a later reset, and a list click leave a native pick alone', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host, {
			on: { refuse: errors.handler, change: changes.handler },
		})
		const alpha = new File(['alpha'], 'alpha.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			const button = requireValue(list.querySelector('button'))
			const count = changes.count
			form.reset()
			attach.destroy()
			dispatchIntakeSelection(input, [gamma])
			await waitForDelay(0)
			expect(input.files?.[0]).toBe(gamma)
			expect(input.files).toHaveLength(1)
			form.reset()
			dispatchIntakeSelection(input, [gamma])
			list.append(button)
			button.click()
			await waitForDelay(0)
			expect(input.files?.[0]).toBe(gamma)
			expect(input.files).toHaveLength(1)
			expect(changes.count).toBe(count)
			expect(errors.count).toBe(0)
		} finally {
			form.remove()
		}
	})

	it('clears the rows and the input when an unprevented reset precedes a prevented one in the same task', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			form.reset()
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(0)
			expect(input.files).toHaveLength(0)
			expect(attach.files).toEqual([])
			expect(list.children).toHaveLength(0)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('clears the rows a task after a prevented reset whose listener empties the input and stops the event', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		try {
			dispatchIntakeSelection(input, [new File(['alpha'], 'alpha.txt')])
			form.addEventListener('reset', (event) => {
				event.preventDefault()
				event.stopPropagation()
				input.value = ''
			})
			form.reset()
			await waitForDelay(0)
			expect(attach.files).toEqual([])
			expect(list.children).toHaveLength(0)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('applies a reset before a removal in the same task, so the removal finds nothing and writes nothing back', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		try {
			dispatchIntakeSelection(input, [alpha, beta])
			form.reset()
			expect(attach.remove(alpha)).toBe(false)
			expect(input.files).toHaveLength(0)
			expect(attach.files).toEqual([])
			expect(list.children).toHaveLength(0)
			await waitForDelay(0)
			expect(input.files).toHaveLength(0)
			expect(attach.files).toEqual([])
			expect(list.children).toHaveLength(0)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('keeps a pick that lands after a reset in the same task, while the reset still clears the earlier files', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			form.reset()
			dispatchIntakeSelection(input, [beta])
			expect(attach.files).toHaveLength(1)
			expect(attach.files[0]).toBe(beta)
			expect(input.files?.[0]).toBe(beta)
			expect(input.files).toHaveLength(1)
			await waitForDelay(0)
			expect(attach.files).toHaveLength(1)
			expect(attach.files[0]).toBe(beta)
			expect(input.files?.[0]).toBe(beta)
			expect(input.files).toHaveLength(1)
			expect(Array.from(list.children, (row) => row.textContent)).toEqual(['beta.txt'])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('never displays a refused write: an input that reads back no files empties the display, and the retained limit refuses a batch whole', () => {
		const limited = renderAttachFixture()
		const shown: string[][] = []
		const errors = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const attach = createVeneerAttach(limited.host, {
			limit: 2,
			on: {
				refuse: errors.handler,
				change: () => shown.push(Array.from(limited.list.children, (row) => row.textContent)),
			},
		})
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			dispatchIntakeSelection(limited.input, [alpha, beta])
			dispatchFilesDrop(limited.host, [gamma])
			expect(requireValue(errors.calls[0])[0].detail).toEqual({
				reason: 'limit',
				files: [alpha, beta, gamma],
			})
			expect(attach.files).toEqual([alpha, beta])
			expect(Array.from(limited.input.files ?? [], ({ name }) => name)).toEqual([
				'alpha.txt',
				'beta.txt',
			])
			expect(attach.remove(beta)).toBe(true)
			limited.input.type = 'text'
			dispatchFilesDrop(limited.host, [gamma])
			const refusal = requireValue(errors.calls[1])[0].detail
			expect(refusal.reason).toBe('write')
			expect(refusal.files).toEqual([alpha, gamma])
			expect(refusal.error).toBeUndefined()
			expect(attach.files).toEqual([])
			expect(limited.input.files).toBeNull()
			expect(limited.list.children).toHaveLength(0)
			expect(shown.flat()).not.toContain('gamma.txt')
			expect(shown.at(-1)).toEqual([])
		} finally {
			attach.destroy()
			limited.form.remove()
		}
	})

	it('moves focus to the next removal control, then to the chooser after the last row', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		const files = ['alpha.txt', 'beta.txt', 'gamma.txt'].map((name) => new File([name], name))
		try {
			dispatchIntakeSelection(input, files)
			requireValue(list.querySelectorAll('button')[1]).focus()
			await userEvent.keyboard('{Enter}')
			expect(attach.files.map(({ name }) => name)).toEqual(['alpha.txt', 'gamma.txt'])
			expect(document.activeElement).toBe(list.querySelectorAll('button')[1])
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove gamma.txt')
			await userEvent.keyboard(' ')
			expect(attach.files.map(({ name }) => name)).toEqual(['alpha.txt'])
			expect(document.activeElement).toBe(input)
			requireValue(list.querySelector('button')).focus()
			input.focus()
			expect(attach.remove(requireValue(attach.files[0]))).toBe(true)
			expect(document.activeElement).toBe(input)
			// A programmatic removal while no control holds focus leaves focus where it was.
			dispatchIntakeSelection(input, files)
			input.blur()
			expect(document.activeElement).toBe(document.body)
			expect(attach.remove(requireValue(attach.files[0]))).toBe(true)
			expect(document.activeElement).toBe(document.body)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('moves focus to the row that stays when the removed entry repeats a File reference', () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		try {
			dispatchFilesDrop(host, [alpha, alpha])
			const [first, second] = list.querySelectorAll('button')
			requireValue(first).focus()
			requireValue(first).click()
			expect(attach.files).toEqual([alpha])
			expect(input.files).toHaveLength(1)
			expect(list.children).toHaveLength(1)
			expect(list.querySelector('button')).toBe(second)
			expect(document.activeElement).toBe(second)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('reorders its rows in a browser that has no moveBefore method', () => {
		const { form, host, input, list } = renderAttachFixture(false)
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		input.webkitdirectory = true
		Object.defineProperty(list, 'moveBefore', { value: undefined })
		const attach = createVeneerAttach(host)
		try {
			dispatchIntakeSelection(input, [alpha, beta])
			dispatchIntakeSelection(input, [beta, alpha])
			expect(attach.files).toEqual([beta, alpha])
			expect(Array.from(list.children, (row) => row.textContent)).toEqual(['beta.txt', 'alpha.txt'])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('disables the removal controls while a fieldset disables the input and enables them after', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const fieldset = document.createElement('fieldset')
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		dispatchIntakeSelection(input, [alpha, beta])
		input.replaceWith(fieldset)
		fieldset.append(input)
		fieldset.disabled = true
		const attach = createVeneerAttach(host)
		try {
			const button = requireValue(list.querySelector('button'))
			expect(button.disabled).toBe(true)
			fieldset.disabled = false
			await waitForCondition('the released fieldset enables the control', () => !button.disabled)
			fieldset.disabled = true
			await waitForCondition('the fieldset disables the control', () => button.disabled)
			fieldset.disabled = false
			await waitForCondition('the control is enabled again', () => !button.disabled)
			button.click()
			expect(attach.files).toEqual([beta])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('reads no files after an unprevented reset, before the reset reports its change', async () => {
		const { form, host, input } = renderAttachFixture()
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		try {
			dispatchIntakeSelection(input, [alpha])
			host.addEventListener('change.vn.attach', (event) => {
				if (event instanceof CustomEvent) changes.handler(event)
			})
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			expect(attach.files).toEqual([alpha])
			form.reset()
			expect(input.files).toHaveLength(0)
			expect(attach.files).toEqual([])
			expect(changes.count).toBe(0)
			await waitForCondition('the reset reports its change', () => changes.count === 1)
			expect(attach.files).toEqual([])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('keeps the files on destroy and returns the input to native replacement, destroying only an intake it constructed', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const types = ['change', 'accept.vn.intake', 'change.vn.attach']
		const before = [
			...(await readEventListeners(host, types)),
			...(await readEventListeners(list, ['click'])),
			...(await readEventListeners(host, ['reset'], true)),
		]
		const changes = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attach = createVeneerAttach(host, { on: { change: changes.handler } })
		const intake = attach.intake
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			const during = [
				...(await readEventListeners(host, types)),
				...(await readEventListeners(list, ['click'])),
				...(await readEventListeners(host, ['reset'], true)),
			]
			expect(before.slice(0, 4)).toEqual([0, 0, 0, 0])
			expect(during).toEqual(before.map((count) => count + 1))
			dispatchIntakeSelection(input, [alpha])
			dispatchIntakeSelection(input, [beta])
			const count = changes.count
			attach.destroy()
			attach.destroy()
			expect([
				...(await readEventListeners(host, types)),
				...(await readEventListeners(list, ['click'])),
				...(await readEventListeners(host, ['reset'], true)),
			]).toEqual(before)
			expect(attach.destroyed).toBe(true)
			expect(intake.destroyed).toBe(true)
			expect(list.children).toHaveLength(0)
			expect(input.files?.[0]).toBe(alpha)
			expect(input.files?.[1]).toBe(beta)
			expect(attach.files).toEqual([alpha, beta])
			expect(attach.remove(alpha)).toBe(false)
			expect(attach.clear()).toBe(false)
			dispatchIntakeSelection(input, [gamma])
			form.reset()
			dispatchIntakeSelection(input, [gamma])
			expect(input.files?.[0]).toBe(gamma)
			expect(input.files).toHaveLength(1)
			expect(changes.count).toBe(count)
			const borrowed = createVeneerIntake(host)
			const again = createVeneerAttach(host)
			expect(again.intake).toBe(borrowed)
			expect(again.files).toEqual([gamma])
			again.destroy()
			expect(borrowed.destroyed).toBe(false)
			expect(again.files).toEqual([gamma])
			expect(input.files?.[0]).toBe(gamma)
			dispatchIntakeSelection(input, [alpha])
			expect(input.files).toHaveLength(0)
			expect(again.files).toEqual([gamma])
			borrowed.destroy()
		} finally {
			form.remove()
		}
	})

	it('refuses invalid anatomy and limits before reading hooks', () => {
		const { form, host, list } = renderAttachFixture()
		const context = new VeneerRegistry(document).context(createVeneerAttachPlugin())
		const intakes = new VeneerRegistry(document).context(createVeneerIntakePlugin())
		try {
			for (const limit of [0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])
				expect(() => new VeneerAttach(host, context, intakes, { limit })).toThrow(
					expect.objectContaining({ code: 'ATTACH_OPTIONS' }),
				)
			for (const text of ['2x', '0', '-1', '1.5', '0x10'])
				expect(() => {
					host.setAttribute('data-vn-limit', text)
					return new VeneerAttach(host, context, intakes)
				}).toThrow(expect.objectContaining({ code: 'ATTACH_OPTIONS' }))
			host.removeAttribute('data-vn-limit')
			for (const text of [
				'{"size":4}',
				'{"limit":"2"}',
				'{"render":"name"}',
				'{"describe":"Remove"}',
				'{"on":true}',
			])
				expect(() => new VeneerAttach(host, context, intakes, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'ATTACH_OPTIONS' }),
				)
			const twin = document.createElement('ul')
			twin.setAttribute('data-vn-files', '')
			host.append(twin)
			expect(() => new VeneerAttach(host, context, intakes)).toThrow(
				expect.objectContaining({ code: 'ATTACH_ANATOMY' }),
			)
			twin.remove()
			const ordered = document.createElement('ol')
			ordered.setAttribute('data-vn-files', '')
			for (const other of [ordered, document.createElement('ul')]) {
				list.replaceWith(other)
				expect(() => new VeneerAttach(host, context, intakes)).toThrow(
					expect.objectContaining({ code: 'ATTACH_ANATOMY' }),
				)
				other.replaceWith(list)
			}
			const marker = requireValue(host.getAttribute('data-vn-intake'))
			host.removeAttribute('data-vn-intake')
			expect(() => new VeneerAttach(host, context, intakes)).toThrow(
				expect.objectContaining({ code: 'ATTACH_ANATOMY' }),
			)
			host.setAttribute('data-vn-intake', marker)
			list.append(document.createElement('li'))
			expect(() => new VeneerAttach(host, context, intakes)).toThrow(
				expect.objectContaining({ code: 'ATTACH_ANATOMY' }),
			)
			list.replaceChildren()
			host.removeAttribute('data-vn-attach')
			expect(() => new VeneerAttach(host, context, intakes)).toThrow(
				expect.objectContaining({ code: 'ATTACH_ANATOMY' }),
			)
			host.setAttribute('data-vn-attach', '')
			host.setAttribute('data-vn-intake', 'missing-input')
			expect(() => new VeneerAttach(host, context, intakes)).toThrow(
				expect.objectContaining({ code: 'INTAKE_INPUT' }),
			)
			expect(context.component(host)).toBeUndefined()
			expect(intakes.component(host)).toBeUndefined()
		} finally {
			form.remove()
		}
	})

	it('resolves the retained limit per host: the plugin option, then data-vn-limit, then a factory call', () => {
		const one = renderAttachFixture()
		const three = renderAttachFixture()
		const plain = renderAttachFixture()
		one.host.setAttribute('data-vn-limit', '1')
		three.host.setAttribute('data-vn-limit', '3')
		const root = document.createElement('div')
		root.append(one.form, three.form, plain.form)
		document.body.append(root)
		const scope = createVeneer(root, {
			plugins: [createVeneerAttachPlugin({ limit: 2 }), createVeneerIntakePlugin()],
		})
		const registry = new VeneerRegistry(document)
		try {
			for (const fixture of [one, three, plain])
				dispatchIntakeSelection(
					fixture.input,
					['a', 'b', 'c'].map((name) => new File([name], `${name}.txt`)),
				)
			const booted = [one, three, plain].map(
				(fixture) =>
					requireValue(registry.component(createVeneerAttachPlugin(), fixture.host)).files.length,
			)
			expect(booted).toEqual([0, 3, 0])
			for (const fixture of [one, plain])
				dispatchIntakeSelection(
					fixture.input,
					['d', 'e'].map((name) => new File([name], `${name}.txt`)),
				)
			expect(
				[one, plain].map(
					(fixture) =>
						requireValue(registry.component(createVeneerAttachPlugin(), fixture.host)).files.length,
				),
			).toEqual([0, 2])
			const rebuilt = createVeneerAttach(one.host, { limit: 4 })
			dispatchIntakeSelection(
				one.input,
				['f', 'g', 'h', 'i'].map((name) => new File([name], `${name}.txt`)),
			)
			expect(rebuilt.files).toHaveLength(4)
			expect(one.input.files).toHaveLength(4)
			rebuilt.destroy()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots marked hosts and borrows an intake booted before or after it', () => {
		const first = renderAttachFixture()
		const second = renderAttachFixture()
		const root = document.createElement('div')
		root.append(first.form, second.form)
		document.body.append(root)
		const preset = new File(['preset'], 'preset.txt')
		dispatchIntakeSelection(second.input, [preset])
		const scope = createVeneer(root, {
			plugins: [createVeneerAttachPlugin({ limit: 4 }), createVeneerIntakePlugin()],
		})
		const third = renderAttachFixture()
		const other = document.createElement('div')
		other.append(third.form)
		document.body.append(other)
		const reversed = createVeneer(other, {
			plugins: [createVeneerIntakePlugin(), createVeneerAttachPlugin()],
		})
		try {
			const registry = new VeneerRegistry(document)
			for (const fixture of [first, second, third]) {
				const attach = requireValue(registry.component(createVeneerAttachPlugin(), fixture.host))
				expect(attach.intake).toBe(registry.component(createVeneerIntakePlugin(), fixture.host))
				expect(attach.intake.destroyed).toBe(false)
				expect(createVeneerAttach(fixture.host)).toBe(attach)
			}
			const adopted = requireValue(registry.component(createVeneerAttachPlugin(), second.host))
			expect(adopted.files).toEqual(Array.from(second.input.files ?? []))
			expect(second.list.children).toHaveLength(1)
			scope.destroy()
			expect(registry.component(createVeneerIntakePlugin(), first.host)).toBeUndefined()
			expect(first.list.children).toHaveLength(0)
			reversed.destroy()
			expect(registry.component(createVeneerAttachPlugin(), third.host)).toBeUndefined()
		} finally {
			scope.destroy()
			reversed.destroy()
			root.remove()
			other.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back attach hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderAttachFixture()
			const host = fixture.host
			const intakes = new VeneerRegistry(document).context(engines.createVeneerIntakePlugin())
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerAttachPlugin(),
					(context, failure) =>
						new engines.VeneerAttach(host, context, intakes, {
							on: {
								get change() {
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
				expect(intakes.component(host)?.destroyed ?? true).toBe(true)
			} finally {
				intakes.component(host)?.destroy()
				fixture.form.remove()
			}
		},
	)

	it('renders each row once before its removal button and ignores presses on buttons the page rendered', () => {
		const { form, host, input, list } = renderAttachFixture()
		const rendered = createRecorder<readonly [File]>()
		const opened = createRecorder<readonly [File]>()
		const attach = createVeneerAttach(host, {
			describe: (file) => `Drop ${file.name}`,
			render: (file) => {
				rendered.handler(file)
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = file.name
				button.setAttribute('aria-label', `Open ${file.name}`)
				button.addEventListener('click', () => opened.handler(file))
				return button
			},
		})
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			dispatchIntakeSelection(input, [alpha, beta])
			expect(rendered.calls).toStrictEqual([[alpha], [beta]])
			const [firstRow, secondRow] = Array.from(list.children)
			const [firstOpen, firstRemove] = Array.from(requireValue(firstRow).querySelectorAll('button'))
			expect(requireValue(firstRow).firstElementChild).toBe(firstOpen)
			expect(requireValue(firstRow).lastElementChild).toBe(firstRemove)
			expect(requireValue(firstOpen).getAttribute('aria-label')).toBe('Open alpha.txt')
			expect(requireValue(firstRemove).getAttribute('aria-label')).toBe('Drop alpha.txt')
			requireValue(firstOpen).click()
			expect(opened.calls).toStrictEqual([[alpha]])
			expect(attach.files).toStrictEqual([alpha, beta])
			expect(Array.from(input.files ?? [])).toStrictEqual([alpha, beta])
			dispatchIntakeSelection(input, [gamma])
			expect(rendered.calls).toStrictEqual([[alpha], [beta], [gamma]])
			requireValue(firstRemove).click()
			expect(attach.files).toStrictEqual([beta, gamma])
			expect(Array.from(input.files ?? [])).toStrictEqual([beta, gamma])
			expect(list.firstElementChild).toBe(secondRow)
			expect(rendered.calls).toStrictEqual([[alpha], [beta], [gamma]])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('passes render and describe through the plugin and markup boot', () => {
		const fixture = renderAttachFixture()
		fixture.host.setAttribute('data-vn-limit', '2')
		const root = document.createElement('div')
		root.append(fixture.form)
		document.body.append(root)
		const opened = createRecorder<readonly [File]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerAttachPlugin({
					limit: 4,
					describe: (file) => `Clear ${file.name}`,
					render: (file) => {
						const button = document.createElement('button')
						button.type = 'button'
						button.textContent = `Inspect ${file.name}`
						button.addEventListener('click', () => opened.handler(file))
						return button
					},
				}),
				createVeneerIntakePlugin(),
			],
		})
		const registry = new VeneerRegistry(document)
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			const attach = requireValue(registry.component(createVeneerAttachPlugin(), fixture.host))
			dispatchIntakeSelection(fixture.input, [alpha, beta, gamma])
			expect(attach.files).toStrictEqual([])
			dispatchIntakeSelection(fixture.input, [alpha, beta])
			expect(attach.files).toStrictEqual([alpha, beta])
			const row = requireValue(fixture.list.firstElementChild)
			const [pageButton, removeButton] = Array.from(row.querySelectorAll('button'))
			expect(requireValue(pageButton).textContent).toBe('Inspect alpha.txt')
			expect(requireValue(removeButton).getAttribute('aria-label')).toBe('Clear alpha.txt')
			requireValue(pageButton).click()
			expect(opened.calls).toStrictEqual([[alpha]])
			expect(attach.files).toStrictEqual([alpha, beta])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('moves focus to the next removal button and then the input when a row renders its own button', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host, {
			render: (file) => {
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = file.name
				return button
			},
		})
		const files = ['alpha.txt', 'beta.txt', 'gamma.txt'].map((name) => new File([name], name))
		try {
			dispatchIntakeSelection(input, files)
			const removes = Array.from(list.children, (row) =>
				requireValue(row.querySelector<HTMLButtonElement>('button.btn-close')),
			)
			requireValue(removes[0]).focus()
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(removes[1])
			await userEvent.keyboard(' ')
			expect(document.activeElement).toBe(removes[2])
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(input)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('disables the removal button alone when the input is disabled and leaves a page button untouched', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const attach = createVeneerAttach(host, {
			render: (file) => {
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = file.name
				button.disabled = file === beta
				return button
			},
		})
		try {
			dispatchIntakeSelection(input, [alpha, beta])
			const [firstRow, secondRow] = Array.from(list.children)
			const [firstPage, firstRemove] = Array.from(requireValue(firstRow).querySelectorAll('button'))
			const [secondPage, secondRemove] = Array.from(
				requireValue(secondRow).querySelectorAll('button'),
			)
			expect([
				requireValue(firstPage).disabled,
				requireValue(firstRemove).disabled,
				requireValue(secondPage).disabled,
				requireValue(secondRemove).disabled,
			]).toStrictEqual([false, false, true, false])
			input.disabled = true
			await waitForCondition(
				'the disabled input disables only the removal buttons',
				() => requireValue(firstRemove).disabled && requireValue(secondRemove).disabled,
			)
			expect([requireValue(firstPage).disabled, requireValue(secondPage).disabled]).toStrictEqual([
				false,
				true,
			])
			input.disabled = false
			await waitForCondition(
				'the re-enabled input enables only the removal buttons',
				() => !requireValue(firstRemove).disabled && !requireValue(secondRemove).disabled,
			)
			expect([requireValue(firstPage).disabled, requireValue(secondPage).disabled]).toStrictEqual([
				false,
				true,
			])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('returns focus after the last row to a focusable input first, else to the first enabled browse button for the host', async () => {
		const { form, host, input, list } = renderAttachFixture()
		host.id = 'attach-heir-host'
		const disabledBrowse = document.createElement('button')
		disabledBrowse.type = 'button'
		disabledBrowse.textContent = 'Disabled browse'
		disabledBrowse.setAttribute('commandfor', 'attach-heir-host')
		disabledBrowse.setAttribute('command', '--browse')
		disabledBrowse.disabled = true
		const firstBrowse = document.createElement('button')
		firstBrowse.type = 'button'
		firstBrowse.textContent = 'First browse'
		firstBrowse.setAttribute('commandfor', 'attach-heir-host')
		firstBrowse.setAttribute('command', '--browse')
		const secondBrowse = document.createElement('button')
		secondBrowse.type = 'button'
		secondBrowse.textContent = 'Second browse'
		secondBrowse.setAttribute('commandfor', 'attach-heir-host')
		secondBrowse.setAttribute('command', '--browse')
		form.append(disabledBrowse, firstBrowse, secondBrowse)
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt')
		const beta = new File(['beta'], 'beta.txt')
		const gamma = new File(['gamma'], 'gamma.txt')
		try {
			// Focusable input takes focus first even when browse buttons exist (attach-27).
			dispatchIntakeSelection(input, [alpha])
			const firstRemove = requireValue(list.querySelector<HTMLButtonElement>('button.btn-close'))
			firstRemove.focus()
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(input)

			// Hidden input falls back to the first enabled --browse button, skipping a disabled one (attach-28).
			input.hidden = true
			input.tabIndex = -1
			dispatchIntakeSelection(input, [beta])
			const secondRemove = requireValue(list.querySelector<HTMLButtonElement>('button.btn-close'))
			secondRemove.focus()
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(firstBrowse)

			// With every browse button disabled and input hidden, focus falls to the page (attach-29).
			firstBrowse.disabled = true
			secondBrowse.disabled = true
			dispatchIntakeSelection(input, [gamma])
			const thirdRemove = requireValue(list.querySelector<HTMLButtonElement>('button.btn-close'))
			thirdRemove.focus()
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(document.body)
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('keeps the files of the input, the list, and a bound form equal across drops, pastes, picks, removals, and clears', async () => {
		const { form, host, input, list } = renderAttachFixture()
		const adapter = createVeneerForm(form, { guarded: false })
		const attach = createVeneerAttach(host)
		const alpha = new File(['alpha'], 'alpha.txt', { type: 'text/plain' })
		const beta = new File(['beta'], 'beta.txt', { type: 'text/plain' })
		const gamma = new File(['gamma'], 'gamma.txt', { type: 'text/plain' })
		const clipboard = new DataTransfer()
		clipboard.items.add(beta)
		try {
			dispatchFilesDrop(host, [alpha])
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([['alpha.txt'], ['alpha.txt'], ['alpha.txt']])

			host.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
			)
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([
				['alpha.txt', 'beta.txt'],
				['alpha.txt', 'beta.txt'],
				['alpha.txt', 'beta.txt'],
			])

			dispatchIntakeSelection(input, [gamma])
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([
				['alpha.txt', 'beta.txt', 'gamma.txt'],
				['alpha.txt', 'beta.txt', 'gamma.txt'],
				['alpha.txt', 'beta.txt', 'gamma.txt'],
			])

			requireValue(list.querySelectorAll('button')[1]).click()
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([
				['alpha.txt', 'gamma.txt'],
				['alpha.txt', 'gamma.txt'],
				['alpha.txt', 'gamma.txt'],
			])

			expect(attach.remove(alpha)).toBe(true)
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([['gamma.txt'], ['gamma.txt'], ['gamma.txt']])

			expect(attach.clear()).toBe(true)
			await waitForDelay(0)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				attach.files.map(({ name }) => name),
				adapter.document.values.attachments,
			]).toStrictEqual([[], [], []])
		} finally {
			attach.destroy()
			adapter.destroy()
			form.remove()
		}
	})

	it('reports one input event on the native field per file change without starting a second intake batch', () => {
		const { form, host, input, list } = renderAttachFixture()
		const attach = createVeneerAttach(host, { limit: 3 })
		const seen: Array<readonly [readonly string[], readonly string[]]> = []
		const order: string[] = []
		const intakes = createRecorder<readonly [Event]>()
		const accepts = createRecorder<readonly [Event]>()
		const alpha = new File(['alpha'], 'alpha.txt', { type: 'text/plain' })
		const beta = new File(['beta'], 'beta.txt', { type: 'text/plain' })
		const gamma = new File(['gamma'], 'gamma.txt', { type: 'text/plain' })
		const delta = new File(['delta'], 'delta.txt', { type: 'text/plain' })
		const clipboard = new DataTransfer()
		clipboard.items.add(beta)
		try {
			for (const name of ['input', VENEER_ATTACH_EVENTS.change])
				host.addEventListener(name, () => order.push(name))
			input.addEventListener('input', () => {
				seen.push([
					Array.from(input.files ?? [], ({ name }) => name),
					attach.files.map(({ name }) => name),
				])
			})
			host.addEventListener(VENEER_INTAKE_EVENTS.intake, intakes.handler)
			host.addEventListener(VENEER_INTAKE_EVENTS.accept, accepts.handler)

			dispatchFilesDrop(host, [alpha])
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([1, 1, 1])

			host.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
			)
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([2, 2, 2])

			dispatchIntakeSelection(input, [gamma])
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([3, 3, 3])

			dispatchFilesDrop(host, [delta])
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([3, 4, 4])

			requireValue(list.querySelectorAll('button')[1]).click()
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([4, 4, 4])

			expect(attach.remove(alpha)).toBe(true)
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([5, 4, 4])

			expect(attach.clear()).toBe(true)
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([6, 4, 4])

			expect(attach.clear()).toBe(true)
			expect([seen.length, intakes.count, accepts.count]).toStrictEqual([6, 4, 4])

			for (const [native, retained] of seen) expect(native).toStrictEqual(retained)
			expect(order).toStrictEqual(seen.flatMap(() => ['input', 'change.vn.attach']))
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('reports the last list alone where an input listener removes a file while the list changes', () => {
		const { form, host, input } = renderAttachFixture()
		const changes: Array<readonly string[]> = []
		const attach = createVeneerAttach(host, {
			on: { change: ({ detail }) => changes.push(detail.files.map(({ name }) => name)) },
		})
		const alpha = new File(['alpha'], 'alpha.txt', { type: 'text/plain' })
		const beta = new File(['beta'], 'beta.txt', { type: 'text/plain' })
		try {
			input.addEventListener('input', () => attach.remove(alpha), { once: true })
			dispatchFilesDrop(host, [alpha, beta])
			expect(changes).toStrictEqual([['beta.txt']])
			expect(Array.from(input.files ?? [], ({ name }) => name)).toStrictEqual(['beta.txt'])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('reports an emptied list one time where an input listener clears it again', () => {
		const { form, host, input, list } = renderAttachFixture()
		const changes: Array<readonly string[]> = []
		const attach = createVeneerAttach(host, {
			on: { change: ({ detail }) => changes.push(detail.files.map(({ name }) => name)) },
		})
		const clears = createRecorder<readonly [Event]>()
		const alpha = new File(['alpha'], 'alpha.txt', { type: 'text/plain' })
		try {
			input.addEventListener('input', (event) => {
				for (const _ of input.files?.length === 0 ? [event] : []) {
					clears.handler(event)
					attach.clear()
				}
			})
			dispatchFilesDrop(host, [alpha])
			attach.clear()
			dispatchFilesDrop(host, [alpha])
			attach.remove(alpha)
			dispatchFilesDrop(host, [alpha])
			requireValue(list.querySelector('button')).click()
			expect(changes).toStrictEqual([['alpha.txt'], [], ['alpha.txt'], [], ['alpha.txt'], []])
			expect([clears.count, attach.files.length]).toStrictEqual([3, 0])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('keeps the held file in the input and in a bound form where a person picks a file that is refused and the page writes a line', async () => {
		for (const [name, reason] of [
			['refused.pdf', 'format'],
			['late.txt', 'limit'],
		] as const) {
			await commands.writeFile(`tmp/drag/attach/pick/${name}`, 'four')
			const { form, host, input, list } = renderAttachFixture()
			input.accept = '.txt'
			const line = document.createElement('p')
			form.append(line)
			const adapter = createVeneerForm(form, { guarded: false })
			const reasons: string[] = []
			const changes = createRecorder<readonly [Event]>()
			const accepts = createRecorder<readonly [Event]>()
			const inputs: Array<readonly string[]> = []
			const intake = createVeneerIntake(host, {
				on: { refuse: ({ detail }) => reasons.push(...detail.issues.map((issue) => issue.reason)) },
			})
			const attach = createVeneerAttach(host, {
				limit: 1,
				on: { refuse: ({ detail }) => reasons.push(detail.reason) },
			})
			const held = new File(['held'], 'held.txt', { type: 'text/plain' })
			try {
				dispatchFilesDrop(host, [held])
				await waitForDelay(0)
				form.addEventListener('change', () => {
					line.textContent = 'Unsaved changes'
				})
				input.addEventListener('input', () =>
					inputs.push(Array.from(input.files ?? [], (file) => file.name)),
				)
				host.addEventListener(VENEER_INTAKE_EVENTS.accept, accepts.handler)
				host.addEventListener(VENEER_ATTACH_EVENTS.change, changes.handler)
				await sendProtocol('DOM.setFileInputFiles', {
					nodeId: await readProtocolNode(input),
					files: [`${server.config.root}/tmp/drag/attach/pick/${name}`],
				})
				await waitForCondition('the pick is refused', () => reasons.length > 0)
				await waitForDelay(0)
				expect([reasons, line.textContent]).toStrictEqual([[reason], 'Unsaved changes'])
				expect([
					Array.from(input.files ?? [], (file) => file.name),
					attach.files,
					Array.from(list.children, (row) => row.textContent),
					adapter.document.values.attachments,
				]).toStrictEqual([['held.txt'], [held], ['held.txt'], ['held.txt']])
				// The event of the browser and the one of the engine start one admission and report no change.
				expect(inputs).toStrictEqual([[name], ['held.txt']])
				expect([accepts.count, changes.count]).toStrictEqual([name === 'late.txt' ? 1 : 0, 0])
			} finally {
				attach.destroy()
				intake.destroy()
				adapter.destroy()
				form.remove()
			}
		}
	})

	it.each([
		{ name: 'accepts', file: 'fresh.txt', kept: ['held.txt', 'fresh.txt'], told: [] },
		{ name: 'refuses', file: 'refused.pdf', kept: ['held.txt'], told: ['format'] },
	])(
		'keeps a bound form equal to the list after a pick that the intake $name where a page listener of the input event writes a line',
		async ({ file, kept, told }) => {
			await commands.writeFile(`tmp/drag/attach/early/${file}`, 'four')
			const { form, host, input } = renderAttachFixture()
			input.accept = '.txt'
			const line = document.createElement('p')
			form.append(line)
			const faults = createRecorder<readonly [Event]>()
			const changes = createRecorder<readonly [Event]>()
			const reasons: string[] = []
			const adapter = createVeneerForm(form, { guarded: false, on: { error: faults.handler } })
			const intake = createVeneerIntake(host, {
				on: { refuse: ({ detail }) => reasons.push(...detail.issues.map((issue) => issue.reason)) },
			})
			const attach = createVeneerAttach(host)
			try {
				dispatchFilesDrop(host, [new File(['held'], 'held.txt', { type: 'text/plain' })])
				await waitForDelay(0)
				input.addEventListener('input', () => {
					line.textContent = 'Unsaved changes'
				})
				form.addEventListener('change', changes.handler)
				await sendProtocol('DOM.setFileInputFiles', {
					nodeId: await readProtocolNode(input),
					files: [`${server.config.root}/tmp/drag/attach/early/${file}`],
				})
				await waitForCondition('the pick ends', () => changes.count > 0)
				await waitForDelay(0)
				expect([line.textContent, reasons, faults.count]).toStrictEqual([
					'Unsaved changes',
					told,
					0,
				])
				expect([
					Array.from(input.files ?? [], ({ name }) => name),
					attach.files.map(({ name }) => name),
					adapter.document.values.attachments,
				]).toStrictEqual([kept, kept, kept])
			} finally {
				attach.destroy()
				intake.destroy()
				adapter.destroy()
				form.remove()
			}
		},
	)

	it('dispatches one input event for the files it writes back after a refused pick, and none for a refused drop or paste', () => {
		const { form, host, input } = renderAttachFixture()
		const attach = createVeneerAttach(host, { limit: 1 })
		const inputs = createRecorder<readonly [Event]>()
		const late = new File(['late'], 'late.txt', { type: 'text/plain' })
		const clipboard = new DataTransfer()
		clipboard.items.add(late)
		try {
			dispatchFilesDrop(host, [new File(['held'], 'held.txt', { type: 'text/plain' })])
			input.addEventListener('input', inputs.handler)
			dispatchFilesDrop(host, [late])
			host.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
			)
			expect(inputs.count).toBe(0)
			dispatchIntakeSelection(input, [late])
			expect(inputs.count).toBe(1)
			expect(attach.files.map(({ name }) => name)).toStrictEqual(['held.txt'])
		} finally {
			attach.destroy()
			form.remove()
		}
	})

	it('keeps every file of a folder in the input, the list, and a bound form without multiple', async () => {
		const { form, host, input } = renderAttachFixture(false)
		input.webkitdirectory = true
		const faults = createRecorder<readonly [Event]>()
		const adapter = createVeneerForm(form, { guarded: false, on: { error: faults.handler } })
		const attach = createVeneerAttach(host)
		const files = ['alpha.txt', 'beta.txt'].map((name) => new File([name], name))
		try {
			dispatchIntakeSelection(input, files)
			await waitForDelay(0)
			expect(attach.files).toStrictEqual(files)
			expect([
				Array.from(input.files ?? [], ({ name }) => name),
				adapter.document.values.attachments,
				faults.count,
				input.multiple,
			]).toStrictEqual([['alpha.txt', 'beta.txt'], ['alpha.txt', 'beta.txt'], 0, false])
		} finally {
			attach.destroy()
			adapter.destroy()
			form.remove()
		}
	})

	it('holds a folder up to the list limit of a form document in a bound form, and leaves the document an error for one file more', async () => {
		expect(LIST_LIMIT).toBe(1024)
		for (const [size, answered, reported] of [
			[LIST_LIMIT, LIST_LIMIT, false],
			[LIST_LIMIT + 1, 0, true],
		] as const) {
			const { form, host, input } = renderAttachFixture(false)
			input.webkitdirectory = true
			const faults = createRecorder<readonly [Event]>()
			const adapter = createVeneerForm(form, { guarded: false, on: { error: faults.handler } })
			const attach = createVeneerAttach(host)
			try {
				dispatchIntakeSelection(
					input,
					Array.from({ length: size }, (_, index) => new File(['load'], `${index}.txt`)),
				)
				await waitForDelay(0)
				const names = adapter.document.values.attachments
				expect([
					input.files?.length,
					Array.isArray(names) ? names.length : 0,
					faults.count > 0,
				]).toStrictEqual([size, answered, reported])
			} finally {
				attach.destroy()
				adapter.destroy()
				form.remove()
			}
		}
	})

	it('keeps retained files in the selection, input, and list when a chooser returns to a disabled input', () => {
		const { form, host, input, list } = renderAttachFixture()
		const intakeRefused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
		const attachChanged = createRecorder<readonly [CustomEvent<VeneerAttachChange>]>()
		const attachRefused = createRecorder<readonly [CustomEvent<VeneerAttachRefusal>]>()
		const intake = createVeneerIntake(host, { on: { refuse: intakeRefused.handler } })
		const attach = createVeneerAttach(host, {
			on: { change: attachChanged.handler, refuse: attachRefused.handler },
		})
		const held = new File(['held'], 'held.txt', { type: 'text/plain' })
		const late = new File(['late'], 'late.txt', { type: 'text/plain' })
		try {
			dispatchIntakeSelection(input, [held])
			expect(attachChanged.count).toBe(1)
			input.disabled = true
			dispatchIntakeSelection(input, [late])
			expect(intakeRefused.count).toBe(1)
			expect(requireValue(intakeRefused.calls[0]?.[0]).detail).toStrictEqual({
				files: [late],
				by: 'picker',
				issues: [{ reason: 'disabled' }],
			})
			expect([attachChanged.count, attachRefused.count]).toStrictEqual([1, 0])
			expect(attach.files).toStrictEqual([held])
			expect(Array.from(input.files ?? [])).toStrictEqual([held])
			expect(Array.from(list.children, (row) => row.textContent)).toStrictEqual(['held.txt'])
		} finally {
			attach.destroy()
			intake.destroy()
			form.remove()
		}
	})
})
