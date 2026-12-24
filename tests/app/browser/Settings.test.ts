import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { readStyle, removeDatabase } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { Settings } from '../../../app/browser/Settings.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import { readSettingsSlot } from '../../setupBrowser.js'

describe('Settings', () => {
	it('keeps keyboard validation and native choices reachable in both modes at narrow and wide widths', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const original = {
			width: innerWidth,
			height: innerHeight,
			theme: document.documentElement.getAttribute('data-bs-theme'),
		}
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			expect(settings.document?.dirty).toBe(false)
			for (const width of [390, 1280]) {
				await page.viewport(width, 900)
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
					const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
					const cadence = requireValue(host.querySelector<HTMLSelectElement>('[name=cadence]'))
					const dirty = settings.document?.dirty
					await userEvent.click(name)
					await userEvent.keyboard('{Tab}')
					expect(document.activeElement).toBe(email)
					expect(settings.document?.dirty).toBe(dirty)
					await userEvent.fill(email, 'invalid')
					const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
					const positions = {
						name: name.getBoundingClientRect().top + scrollY,
						email: email.getBoundingClientRect().top + scrollY,
					}
					await userEvent.click(
						requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
					)
					expect(settings.document?.errors, `${theme}/${width}`).not.toEqual([])
					const nameShift = name.getBoundingClientRect().top + scrollY - positions.name
					const emailShift = email.getBoundingClientRect().top + scrollY - positions.email
					expect(Math.abs(nameShift - emailShift)).toBeLessThan(1)
					expect(width < 992 || Math.abs(nameShift) < 1).toBe(true)
					expect(name.value).toBe('My workspace')
					expect(document.activeElement).toBe(email)
					expect(email.classList.contains('is-invalid')).toBe(true)
					const feedback = requireValue(
						host.querySelector<HTMLElement>('[data-settings-feedback=email] [data-form-feedback]'),
					)
					expect(feedback.hidden).toBe(false)
					expect(feedback.scrollHeight).toBeLessThanOrEqual(feedback.clientHeight)
					expect(save.getBoundingClientRect().bottom).toBeLessThan(name.getBoundingClientRect().top)
					expect(getComputedStyle(feedback.parentElement ?? feedback).display).not.toBe('none')
					expect(email.getAttribute('aria-describedby')).toContain(feedback.id)
					await userEvent.click(
						requireValue(host.querySelector<HTMLAnchorElement>('[data-form-summary] a')),
					)
					expect(document.activeElement).toBe(email)
					await userEvent.click(cadence)
					await userEvent.keyboard('{Home}{Enter}')
					expect(cadence.value).toBe('daily')
					expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				}
			}
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			document.documentElement.removeAttribute('data-bs-theme')
			for (const theme of original.theme === null ? [] : [original.theme])
				document.documentElement.setAttribute('data-bs-theme', theme)
			await page.viewport(original.width, original.height)
			await removeDatabase(database)
		}
	})

	it('validates native submission, saves, reloads and resets to the newest acknowledged baseline', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const reader = new Preferences(database)
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			await userEvent.click(save)
			expect(host.querySelector('[name=email]')?.getAttribute('aria-invalid')).toBe('true')
			expect(host.querySelector('[data-form-summary]')).not.toBeNull()
			expect(await reader.read()).toBeUndefined()
			await userEvent.fill(email, 'team@example.com')
			await userEvent.fill(name, 'Delivery workspace')
			await userEvent.click(save)
			await waitForCondition(
				'Settings outcome',
				() =>
					host
						.querySelector('[data-settings-status]')
						?.textContent?.includes('Saved on this device') === true,
			)
			expect((await reader.read())?.values.name).toBe('Delivery workspace')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(name, 'Second workspace')
			await userEvent.click(save)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.baseline.name === 'Second workspace',
			)
			await userEvent.fill(name, 'Unsaved workspace')
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.click(discard)
			await userEvent.click(discard)
			expect(name.value).toBe('Second workspace')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(name, 'Temporary draft')
			const reload = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-reload]'))
			await userEvent.click(reload)
			await userEvent.click(reload)
			await waitForCondition('Settings outcome', () => name.value === 'Second workspace')
			expect((await reader.read())?.revision).toBe(2)
			settings.destroy()
			const reloaded = new Settings(host, { database })
			try {
				await reloaded.ready
				expect(reloaded.document?.values.name).toBe('Second workspace')
			} finally {
				reloaded.destroy()
			}
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('shows the form summary in the slot under the control bar, ahead of the fields, with the alerts out of sight', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		host.classList.add('contrast-outline')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'invalid',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'the summary lists the refusal',
				() => host.querySelector('[data-form-summary] li') !== null,
			)
			const bar = requireValue(host.querySelector('[data-settings-bar]'))
			const slot = requireValue(host.querySelector('[data-settings-slot]'))
			const summary = requireValue(host.querySelector<HTMLElement>('[data-settings-summary]'))
			const name = requireValue(host.querySelector('[name=name]'))
			expect(bar.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			expect(summary.parentElement).toBe(slot)
			expect(summary.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
			expect(summary.classList.contains('active')).toBe(true)
			expect(summary.classList.contains('alert-danger')).toBe(true)
			expect(readStyle(summary, 'visibility')).toBe('visible')
			expect(readSettingsSlot(host)).toContain('Contact email: Enter a valid email address.')
			const others = Array.from(slot.children).filter((pane) => pane !== summary)
			expect(others.length).toBeGreaterThan(1)
			expect(others.map((pane) => readStyle(pane, 'visibility'))).toStrictEqual(
				others.map(() => 'hidden'),
			)
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})
})
