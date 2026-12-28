import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readName, readText } from '@orkestrel/test/browser'
import { VENEER_COPIER_EVENTS, createBootstrapModal } from '@src/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { Keychain } from '../../../app/browser/Keychain.js'
import {
	COMPONENT_WAIT,
	mountWorkspaceCard,
	readKeyRowFit,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Keychain', () => {
	afterEach(async () => {
		document.body.replaceChildren()
		await page.viewport(VIEWPORT.width, VIEWPORT.height)
	})

	it('renders two initial keys with time elements, Never used on the second, and named Revoke buttons', async () => {
		const harness = await mountWorkspaceCard()
		const keys = new Keychain(harness.keysHost, harness.keyModal)
		try {
			const rows = [...harness.keysHost.querySelectorAll<HTMLLIElement>('[data-key-row]')]
			expect(rows).toHaveLength(2)
			const [first, second] = rows
			const firstTimes = [...requireValue(first).querySelectorAll('time')]
			const secondTimes = [...requireValue(second).querySelectorAll('time')]
			expect([
				readText(requireValue(first).querySelector('[data-key-name]') ?? requireValue(first)),
				readText(requireValue(first).querySelector('[data-key-mask]') ?? requireValue(first)),
				readText(requireValue(first).querySelector('[data-key-dates]') ?? requireValue(first)),
				firstTimes.map((time) => time.getAttribute('datetime')),
				readName(requireValue(requireValue(first).querySelector('[data-key-revoke]'))),
			]).toStrictEqual([
				'Warehouse scanner',
				'ORK-•••-7F4K',
				'Created 2026-12-02 Last used 2026-12-27',
				['2026-12-02', '2026-12-27'],
				'Revoke Warehouse scanner',
			])
			expect([
				readText(requireValue(second).querySelector('[data-key-name]') ?? requireValue(second)),
				readText(requireValue(second).querySelector('[data-key-mask]') ?? requireValue(second)),
				readText(requireValue(second).querySelector('[data-key-dates]') ?? requireValue(second)),
				secondTimes.map((time) => time.getAttribute('datetime')),
				readName(requireValue(requireValue(second).querySelector('[data-key-revoke]'))),
			]).toStrictEqual([
				'Nightly export',
				'ORK-•••-3M9P',
				'Created 2026-12-15 Never used',
				['2026-12-15'],
				'Revoke Nightly export',
			])
			expect(
				requireValue(harness.keysHost.querySelector<HTMLElement>('[data-keychain-empty]')).hidden,
			).toBe(true)
		} finally {
			keys.destroy()
			harness.destroy()
		}
	})

	it('validates empty, over-40-character, and duplicate names, then reveals a copyable one-time secret, guards Close before Done, and appends the row', async () => {
		const harness = await mountWorkspaceCard()
		const keys = new Keychain(harness.keysHost, harness.keyModal)
		try {
			const createButton = requireValue(
				harness.keysHost.querySelector<HTMLButtonElement>('[data-keychain-create]'),
			)
			const nameInput = requireValue(
				harness.keyModal.querySelector<HTMLInputElement>('#settings-key-name'),
			)
			const submitButton = requireValue(
				harness.keyModal.querySelector<HTMLButtonElement>('[data-key-submit]'),
			)
			const feedback = requireValue(
				harness.keyModal.querySelector<HTMLElement>('[data-vn-feedback="name"]'),
			)
			const secretNode = requireValue(
				harness.keyModal.querySelector<HTMLElement>('[data-key-secret]'),
			)
			const copyButton = requireValue(
				harness.keyModal.querySelector<HTMLButtonElement>('[data-key-copy]'),
			)
			const closeButton = requireValue(
				harness.keyModal.querySelector<HTMLButtonElement>('[data-key-close]'),
			)
			const doneButton = requireValue(
				harness.keyModal.querySelector<HTMLButtonElement>('[data-key-done]'),
			)
			const noticeOutput = requireValue(
				harness.keyModal.querySelector<HTMLOutputElement>('output[for="settings-key-close"]'),
			)
			const statusOutput = requireValue(
				harness.keysHost.querySelector<HTMLOutputElement>('[data-keychain-status]'),
			)

			await userEvent.click(createButton)
			await waitForCondition(
				'Create modal opens',
				() => createBootstrapModal(harness.keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)

			// Empty name refusal.
			await userEvent.click(submitButton)
			expect([readText(feedback), document.activeElement === nameInput]).toStrictEqual([
				'Enter a name for this key.',
				true,
			])

			// Over 40 characters refusal.
			await userEvent.fill(nameInput, 'A'.repeat(41))
			await userEvent.click(submitButton)
			expect([readText(feedback), document.activeElement === nameInput]).toStrictEqual([
				'Use 40 characters or fewer.',
				true,
			])

			// Duplicate name refusal.
			await userEvent.fill(nameInput, 'Warehouse scanner')
			await userEvent.click(submitButton)
			expect([readText(feedback), document.activeElement === nameInput]).toStrictEqual([
				'Another key already uses this name.',
				true,
			])

			// Accepted name transitions to secret pane, appends row, copies, and closes through Done.
			await userEvent.fill(nameInput, 'Billing sync')
			await userEvent.click(submitButton)
			const secret = readText(secretNode)
			expect(secret).toMatch(/^ORK-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/u)
			expect(readText(requireValue(harness.keyModal.querySelector('[data-key-secret-lead]')))).toBe(
				'This key shows one time.',
			)

			const copies = createRecorder<readonly [Event]>()
			secretNode.addEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
			try {
				await userEvent.click(copyButton)
				expect(copies.count).toBe(1)
			} finally {
				secretNode.removeEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
			}

			await userEvent.click(doneButton)
			await waitForCondition(
				'Create modal closes after Done',
				() => createBootstrapModal(harness.keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)
			const rowsAfterDone = [...harness.keysHost.querySelectorAll<HTMLLIElement>('[data-key-row]')]
			expect([
				rowsAfterDone.length,
				readText(requireValue(rowsAfterDone.at(-1)?.querySelector('[data-key-name]'))),
				readText(requireValue(rowsAfterDone.at(-1)?.querySelector('[data-key-mask]'))),
				secretNode.textContent,
				document.activeElement === createButton,
				readText(statusOutput),
			]).toStrictEqual([
				3,
				'Billing sync',
				`ORK-•••-${secret.slice(-4)}`,
				'',
				true,
				'Key Billing sync created.',
			])

			// Second creation tests guarded Close before Done.
			await userEvent.click(createButton)
			await waitForCondition(
				'Create modal reopens on pane 1',
				() => createBootstrapModal(harness.keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)
			await userEvent.fill(nameInput, 'Staging hook')
			await userEvent.click(submitButton)
			await userEvent.click(closeButton)
			expect([
				harness.keyModal.classList.contains('show'),
				closeButton.classList.contains('btn-danger'),
				readText(noticeOutput),
				document.activeElement === closeButton,
			]).toStrictEqual([true, true, 'Press Close again to lose it.', true])

			await userEvent.click(closeButton)
			await waitForCondition(
				'Create modal closes after second Close',
				() => createBootstrapModal(harness.keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)
			expect([
				harness.keysHost.querySelectorAll('[data-key-row]').length,
				document.activeElement === createButton,
				readText(statusOutput),
			]).toStrictEqual([4, true, 'Key Staging hook created. Closed before Done.'])
		} finally {
			keys.destroy()
			harness.destroy()
		}
	})

	it('arms Revoke with kept wording, revokes on second press, steps focus to next then previous then Create, and shows empty state', async () => {
		const harness = await mountWorkspaceCard()
		const keys = new Keychain(harness.keysHost, harness.keyModal)
		try {
			const statusOutput = requireValue(
				harness.keysHost.querySelector<HTMLOutputElement>('[data-keychain-status]'),
			)
			const strip = requireValue(
				harness.keysHost.querySelector<HTMLElement>('[data-keychain-strip]'),
			)
			const list = requireValue(
				harness.keysHost.querySelector<HTMLUListElement>('[data-keychain-list]'),
			)
			const empty = requireValue(
				harness.keysHost.querySelector<HTMLElement>('[data-keychain-empty]'),
			)
			const createButton = requireValue(
				harness.keysHost.querySelector<HTMLButtonElement>('[data-keychain-create]'),
			)

			// Arm first Revoke and disarm with Escape.
			const firstRevoke = requireValue(
				harness.keysHost.querySelector<HTMLButtonElement>(
					'button[aria-label="Revoke Warehouse scanner"]',
				),
			)
			const width = firstRevoke.getBoundingClientRect().width
			await userEvent.click(firstRevoke)
			expect([
				readText(statusOutput),
				strip.getAttribute('data-vn-tone'),
				firstRevoke.classList.contains('btn-danger'),
				firstRevoke.textContent.trim(),
				firstRevoke.getBoundingClientRect().width,
			]).toStrictEqual([
				'Press Revoke again. Warehouse scanner stops at once.',
				'warning',
				true,
				'Revoke',
				width,
			])
			await pressKeys('{Escape}')
			expect([firstRevoke.classList.contains('btn-body'), readText(statusOutput)]).toStrictEqual([
				true,
				'2 active keys.',
			])

			// Revoke first row -> focus moves to next row's Revoke.
			const secondRevoke = requireValue(
				harness.keysHost.querySelector<HTMLButtonElement>(
					'button[aria-label="Revoke Nightly export"]',
				),
			)
			await userEvent.click(firstRevoke)
			await userEvent.click(firstRevoke)
			expect([
				harness.keysHost.querySelectorAll('[data-key-row]').length,
				readText(statusOutput),
				document.activeElement === secondRevoke,
			]).toStrictEqual([1, 'Key Warehouse scanner revoked.', true])

			// Add one key at end, then revoke that last row -> focus moves to previous row's Revoke.
			await userEvent.click(createButton)
			await waitForCondition(
				'modal opens to add second row',
				() => createBootstrapModal(harness.keyModal).phase === 'shown',
				COMPONENT_WAIT,
			)
			await userEvent.fill(
				requireValue(harness.keyModal.querySelector<HTMLInputElement>('#settings-key-name')),
				'Deploy bot',
			)
			await userEvent.click(
				requireValue(harness.keyModal.querySelector<HTMLButtonElement>('[data-key-submit]')),
			)
			await userEvent.click(
				requireValue(harness.keyModal.querySelector<HTMLButtonElement>('[data-key-done]')),
			)
			await waitForCondition(
				'modal closes after adding Deploy bot',
				() => createBootstrapModal(harness.keyModal).phase === 'hidden',
				COMPONENT_WAIT,
			)
			const deployRevoke = requireValue(
				harness.keysHost.querySelector<HTMLButtonElement>('button[aria-label="Revoke Deploy bot"]'),
			)
			await userEvent.click(deployRevoke)
			await userEvent.click(deployRevoke)
			expect([readText(statusOutput), document.activeElement === secondRevoke]).toStrictEqual([
				'Key Deploy bot revoked.',
				true,
			])

			// Revoke final row -> empty state shows and focus moves to Create.
			await userEvent.click(secondRevoke)
			await userEvent.click(secondRevoke)
			expect([
				list.hidden,
				empty.hidden,
				readText(empty),
				readText(statusOutput),
				document.activeElement === createButton,
			]).toStrictEqual([true, false, 'No keys yet.', 'Key Nightly export revoked.', true])
		} finally {
			keys.destroy()
			harness.destroy()
		}
	})

	it('fits every key row and its Revoke button cleanly at 320 px, 390 px, and 1280 px', async () => {
		const harness = await mountWorkspaceCard()
		const keys = new Keychain(harness.keysHost, harness.keyModal)
		try {
			const rows = [...harness.keysHost.querySelectorAll<HTMLLIElement>('[data-key-row]')]
			for (const width of [320, 390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				expect(document.documentElement.scrollWidth, `${width} px`).toBeLessThanOrEqual(width)
				for (const row of rows)
					expect(readKeyRowFit(row), `${width} px`).toStrictEqual({
						buttonInside: true,
						apart: true,
						fits: true,
						horizontal: true,
					})
			}
		} finally {
			keys.destroy()
			harness.destroy()
		}
	})
})
