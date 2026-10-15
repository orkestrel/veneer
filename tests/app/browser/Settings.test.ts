import type { FormSubmission } from '@orkestrel/form'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	removeDatabase,
	buildContrast,
	clickAccessible,
	pressKeys,
	readRefusal,
	readValue,
	readContrast,
	readLayers,
	readStyle,
	traverseAccessible,
	typeAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { Settings } from '../../../app/browser/Settings.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import {
	buildShowcase,
	destroyShowcase,
	holdPreferenceFixture,
	openPreferenceFixture,
	writePreferenceFixture,
} from '../../setupBrowser.js'

describe('Settings', () => {
	it.each([1280, 390, 320])(
		'keeps Save stationary through invalid email blur at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			const listening = new AbortController()
			const submissions = createRecorder<readonly []>()
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Settings', exact: true })
					.click()
				const email = page.getByRole('textbox', { name: 'Contact email (required)', exact: true })
				const save = page.getByRole('button', { name: 'Save', exact: true })
				const form = requireValue(document.querySelector<HTMLFormElement>('#settings form'))
				const name = page
					.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
					.element()
				const fields = requireValue(name.parentElement?.parentElement?.parentElement)
				const section = requireValue(fields.parentElement)
				expect(fields.classList.contains('col-lg-8')).toBe(true)
				expect(
					fields.getBoundingClientRect().width / section.getBoundingClientRect().width,
				).toBeCloseTo(width >= 992 ? 2 / 3 : 1, 2)
				const summary = page
					.getByRole('textbox', { name: 'Summary (optional)', exact: true })
					.element()
				expect(readStyle(summary, 'resize')).toBe('vertical')
				expect(readStyle(email.element(), 'resize')).toBe('none')
				form.addEventListener('submit', () => submissions.handler(), { signal: listening.signal })
				await email.fill('invalid')
				const before = save.element().getBoundingClientRect().top + scrollY
				await save.click()
				const feedback = requireValue(
					document.querySelector<HTMLElement>(
						'[data-settings-feedback=email] [data-form-feedback]',
					),
				)
				const destination = requireValue(feedback.parentElement)
				const wrapper = requireValue(destination.parentElement)
				const after = save.element().getBoundingClientRect().top + scrollY
				console.info(
					'Settings blur geometry',
					JSON.stringify({
						width,
						before,
						after,
						submissions: submissions.count,
						feedback: [wrapper, destination, feedback].map((element) => ({
							tag: element.tagName,
							classes: element.className,
							message: element.textContent,
							font: readStyle(element, 'font-size'),
							line: readStyle(element, 'line-height'),
							margin: readStyle(element, 'margin-top'),
							display: readStyle(element, 'display'),
							whitespace: readStyle(element, 'white-space'),
							box: element.getBoundingClientRect().toJSON(),
						})),
					}),
				)
				expect(Math.abs(after - before)).toBeLessThan(1)
				expect(submissions.count).toBe(1)
				expect(document.activeElement).toBe(email.element())
				expect(email.element().getAttribute('aria-invalid')).toBe('true')
				expect(feedback.hidden).toBe(false)
				expect(destination.clientHeight).toBeGreaterThan(0)
				expect(destination.scrollHeight).toBeLessThanOrEqual(destination.clientHeight)
				await email.fill('a'.repeat(200))
				await page.getByRole('combobox', { name: 'Digest cadence', exact: true }).click()
				expect(readStyle(destination, 'position')).toBe('static')
				expect(destination.scrollHeight).toBeLessThanOrEqual(destination.clientHeight)
				expect(save.element().getBoundingClientRect().bottom).toBeLessThan(
					page
						.getByRole('textbox', { name: 'Workspace display name (required)', exact: true })
						.element()
						.getBoundingClientRect().top,
				)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width)
			} finally {
				listening.abort()
				destroyShowcase()
				await page.viewport(original.width, original.height)
			}
		},
	)

	it('keeps unavailable storage editable and refuses Save, Enter and repeated Retry without losing the draft', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await expect(settings.ready).resolves.toBeUndefined()
			const document = requireValue(settings.document)
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const unavailable =
				'Device storage is unavailable. You can edit, but changes cannot be saved and will be lost when this page closes.'
			expect(status.textContent).toBe(unavailable)
			expect(host.querySelector('[data-settings-fields]')?.hasAttribute('disabled')).toBe(false)
			await typeAccessible('Workspace display name (required)', 'Unsaved draft')
			await typeAccessible('Contact email (required)', 'draft@example.test')
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Unsaved draft')
			expect(document.values.name).toBe('Unsaved draft')
			expect(document.dirty).toBe(true)
			expect(readRefusal('button', 'Save')).toBe(
				'Interactive target "Save" is not visible and focus-reachable',
			)
			await pressKeys('{Enter}')
			expect(document.pending).toBeUndefined()
			const preparations = createRecorder<readonly [FormSubmission]>()
			document.emitter.on('prepare', preparations.handler)
			requireValue(host.querySelector<HTMLFormElement>('form')).requestSubmit()
			expect(preparations.count).toBe(1)
			expect(requireValue(preparations.calls[0]?.[0]).signal.aborted).toBe(true)
			expect(document.pending).toBeUndefined()
			expect(document.baseline.name).toBe('My workspace')
			expect(status.textContent).toBe(unavailable)
			await clickAccessible('Discard')
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('My workspace')
			expect(document.dirty).toBe(false)
			expect(status.textContent).toBe(unavailable)
			await typeAccessible('Workspace display name (required)', 'Retained retry draft')
			for (const attempt of ['first', 'repeated']) {
				await clickAccessible('Retry')
				await waitForCondition(`${attempt} refused read`, () => status.textContent === unavailable)
				expect(settings.document).toBe(document)
				expect(document.values.name).toBe('Retained retry draft')
				expect(readValue('textbox', 'Workspace display name (required)')).toBe(
					'Retained retry draft',
				)
			}
			await removeDatabase(database)
			const reader = new Preferences(database)
			try {
				expect(await reader.read()).toBeUndefined()
			} finally {
				reader.destroy()
			}
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('recovers unavailable storage against the saved baseline while preserving cleared answers and edits during Retry', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const original = requireValue(settings.document)
			await typeAccessible('Workspace display name (required)', 'Draft before Retry')
			await typeAccessible('Contact email (required)', '')
			await clickAccessible('Digest cadence')
			expect(original.values.email).toBeUndefined()
			expect(original.touched.has('email')).toBe(true)
			await removeDatabase(database)
			await writePreferenceFixture(database, {
				id: 'workspace',
				version: 1,
				revision: 1,
				values: {
					name: 'Saved workspace',
					email: 'saved@example.test',
					summary: 'Saved summary',
					cadence: 'daily',
					notifications: ['mentions'],
				},
			})
			const block = await holdPreferenceFixture(database)
			try {
				await clickAccessible('Retry')
				expect(host.querySelector('[data-settings-status]')?.textContent).toBe(
					'Checking device storage… You can keep editing.',
				)
				for (const name of ['Save', 'Retry', 'Discard'])
					expect(readRefusal('button', name)).toBe(
						`Interactive target "${name}" is not visible and focus-reachable`,
					)
				await typeAccessible('Workspace display name (required)', 'Edited during Retry')
				await typeAccessible('Contact email (required)', 'pending@example.test')
				await pressKeys('{Enter}')
				requireValue(host.querySelector<HTMLFormElement>('form')).requestSubmit()
				expect(original.pending).toBeUndefined()
				await typeAccessible('Contact email (required)', '')
				await clickAccessible('Digest cadence')
				block.release()
				await block.done
				await waitForCondition('Retry replaces the baseline', () => settings.document !== original)
				const recovered = requireValue(settings.document)
				expect(original.status).toBe('abandoned')
				expect(recovered.baseline.name).toBe('Saved workspace')
				expect(recovered.baseline.email).toBe('saved@example.test')
				expect(recovered.values.name).toBe('Edited during Retry')
				expect(recovered.values.email).toBeUndefined()
				expect(recovered.values.summary).toBeUndefined()
				expect(recovered.values.cadence).toBe('weekly')
				expect(recovered.values.notifications).toEqual([])
				expect(recovered.dirty).toBe(true)
				expect(recovered.touched.has('email')).toBe(true)
				expect(host.querySelector('[name=email]')?.getAttribute('aria-invalid')).toBe('true')
				expect(readValue('textbox', 'Contact email (required)')).toBe('')
				expect(readValue('textbox', 'Summary (optional)')).toBe('')
				expect(host.querySelector('[data-settings-status]')?.textContent).toBe('Unsaved changes')
				await clickAccessible('Discard')
				expect(readValue('textbox', 'Contact email (required)')).toBe('saved@example.test')
				expect(recovered.dirty).toBe(false)
			} finally {
				block.release()
				await block.done
			}
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('retains an unavailable fallback draft through malformed storage and explicit recovery', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const reader = new Preferences(database)
		try {
			await settings.ready
			const fallback = requireValue(settings.document)
			await typeAccessible('Workspace display name (required)', 'Recovery draft')
			await removeDatabase(database)
			await writePreferenceFixture(database, { id: 'workspace', version: 99 })
			await clickAccessible('Retry')
			await waitForCondition(
				'malformed storage is protected',
				() => host.textContent?.includes('Saved preferences are unreadable') === true,
			)
			expect(settings.document).toBe(fallback)
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Recovery draft')
			await expect(reader.read()).rejects.toMatchObject({ code: 'invalid' })
			await clickAccessible('Reset')
			await waitForCondition('recovery replaces the baseline', () => settings.document !== fallback)
			expect(settings.document?.values.name).toBe('Recovery draft')
			expect(settings.document?.dirty).toBe(true)
			expect(await reader.read()).toBeUndefined()
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('adopts the saved values after pristine unavailable Retry without acknowledging a submission', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const fallback = requireValue(settings.document)
			expect(fallback.dirty).toBe(false)
			await removeDatabase(database)
			await writePreferenceFixture(database, {
				id: 'workspace',
				version: 1,
				revision: 1,
				values: {
					name: 'Saved workspace',
					email: 'saved@example.test',
					cadence: 'daily',
					notifications: ['mentions'],
				},
			})
			await clickAccessible('Retry')
			await waitForCondition(
				'pristine Retry loads the baseline',
				() => settings.document !== fallback,
			)
			expect(settings.document?.values).toEqual(settings.document?.baseline)
			expect(settings.document?.dirty).toBe(false)
			expect(settings.document?.pending).toBeUndefined()
			expect(readValue('textbox', 'Workspace display name (required)')).toBe('Saved workspace')
			expect(host.querySelector('[data-settings-status]')?.textContent).toBe('No unsaved changes')
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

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
			for (const width of [320, 390, 575, 576, 577, 767, 768, 769, 991, 992, 993, 1280]) {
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
					expect(
						Math.abs(name.getBoundingClientRect().top + scrollY - positions.name),
					).toBeLessThan(1)
					expect(
						Math.abs(email.getBoundingClientRect().top + scrollY - positions.email),
					).toBeLessThan(1)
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
			if (original.theme === null) document.documentElement.removeAttribute('data-bs-theme')
			else document.documentElement.setAttribute('data-bs-theme', original.theme)
			await page.viewport(original.width, original.height)
			await removeDatabase(database)
		}
	})

	it('lists one summary entry for an invalid email and one for each blank required field', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			expect(email.type).toBe('text')
			expect(email.getAttribute('inputmode')).toBe('email')
			await userEvent.fill(email, 'invalid')
			await userEvent.fill(name, '')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			expect(
				Array.from(host.querySelectorAll('[data-form-summary] li'), (entry) => entry.textContent),
			).toStrictEqual([
				'Workspace display name: Enter a value for this field.',
				'Contact email: Enter a valid email address.',
			])
			await userEvent.fill(email, '')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			expect(
				Array.from(host.querySelectorAll('[data-form-summary] li'), (entry) => entry.textContent),
			).toStrictEqual([
				'Workspace display name: Enter a value for this field.',
				'Contact email: Enter a value for this field.',
			])
		} finally {
			settings.destroy()
			host.remove()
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
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]')),
			)
			expect(name.value).toBe('Second workspace')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(name, 'Temporary draft')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-reload]')),
			)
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

	it('acknowledges A while keeping newer B editable and dirty, and refuses duplicate submission', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		await settings.ready
		const block = await holdPreferenceFixture(database)
		try {
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			await userEvent.fill(name, 'Snapshot A')
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			await userEvent.click(save)
			const receipt = requireValue(settings.document?.pending)
			expect(save.disabled).toBe(true)
			expect(receipt.values.name).toBe('Snapshot A')
			await userEvent.fill(name, 'Draft B')
			await userEvent.keyboard('{Enter}')
			expect(settings.document?.pending).toBe(receipt)
			expect(name.disabled).toBe(false)
			expect(settings.document?.baseline.name).toBe('My workspace')
			block.release()
			await block.done
			await waitForCondition('Settings outcome', () => settings.document?.pending === undefined)
			expect(settings.document?.baseline.name).toBe('Snapshot A')
			expect(settings.document?.values.name).toBe('Draft B')
			expect(settings.document?.dirty).toBe(true)
			expect(host.textContent).toContain('Newer changes are not saved')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]')),
			)
			expect(name.value).toBe('Snapshot A')
		} finally {
			block.release()
			await block.done
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('cancels a real queued transaction without losing the draft and retries current values', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const reader = new Preferences(database)
		await settings.ready
		const block = await holdPreferenceFixture(database)
		try {
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			const receipt = requireValue(settings.document?.pending)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-cancel]')),
			)
			expect(receipt.signal.aborted).toBe(true)
			block.release()
			await block.done
			await waitForCondition(
				'Settings outcome',
				() => host.textContent?.includes('Saving canceled.') === true,
			)
			expect(await reader.read()).toBeUndefined()
			expect(settings.document?.dirty).toBe(true)
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=name]')),
				'Retry current draft',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.baseline.name === 'Retry current draft',
			)
			expect((await reader.read())?.values.name).toBe('Retry current draft')
		} finally {
			block.release()
			await block.done
			settings.destroy()
			reader.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('shows transaction failure and Retry saves the current draft after storage recovery', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'foreign')
		foreign.close()
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'Settings outcome',
				() => host.textContent?.includes('Changes could not be saved on this device') === true,
			)
			expect(settings.document?.dirty).toBe(true)
			await removeDatabase(database)
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=name]')),
				'Current retry',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-retry]')),
			)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.baseline.name === 'Current retry',
			)
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('preserves a conflicting draft until the user reloads the other connection’s saved revision', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const other = new Preferences(database)
		try {
			await settings.ready
			await other.save({
				id: 'workspace',
				revision: undefined,
				values: {
					name: 'Another tab',
					email: 'other@example.com',
					summary: '',
					cadence: 'daily',
					notifications: ['assignments'],
				},
			})
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'draft@example.com',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'Settings outcome',
				() =>
					host.textContent?.includes('Saved preferences changed while you were editing') === true,
			)
			expect(settings.document?.values.email).toBe('draft@example.com')
			expect(settings.document?.dirty).toBe(true)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-reload]')),
			)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.values.name === 'Another tab',
			)
			expect(settings.document?.dirty).toBe(false)
		} finally {
			settings.destroy()
			other.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('reports malformed storage, recovers only by explicit action and settles ready', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await writePreferenceFixture(database, { id: 'workspace', version: 99 })
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		const prior = document.documentElement.getAttribute('data-bs-theme')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const reader = new Preferences(database)
		try {
			await expect(settings.ready).resolves.toBeUndefined()
			expect(host.textContent).toContain('Saved preferences are unreadable')
			expect(settings.document).toBeUndefined()
			await expect(reader.read()).rejects.toMatchObject({ code: 'invalid' })
			const button = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-recover]'))
			const control = buildContrast(4.5)
			host.append(control.root)
			try {
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					expect(readContrast(control.refused)).toBeLessThan(4.5)
					expect(readContrast(control.accepted)).toBeGreaterThanOrEqual(4.5)
					await userEvent.click(requireValue(host.querySelector('[data-settings-status]')))
					await userEvent.hover(requireValue(host.querySelector('[data-settings-status]')))
					await waitForAnimations(button)
					expect(button.disabled).toBe(false)
					expect(button.checkVisibility()).toBe(true)
					const normal = readContrast(button)
					expect(normal, `${theme}: enabled normal`).toBeGreaterThanOrEqual(4.5)
					await userEvent.hover(button)
					await waitForAnimations(button)
					const hover = readContrast(button)
					expect(hover, `${theme}: hover`).toBeGreaterThanOrEqual(4.5)
					await userEvent.hover(requireValue(host.querySelector('[data-settings-status]')))
					await traverseAccessible('Reset')
					await waitForAnimations(button)
					expect(button.matches(':focus-visible')).toBe(true)
					const focus = readContrast(button)
					expect(focus, `${theme}: keyboard focus`).toBeGreaterThanOrEqual(4.5)
					console.info(
						'Settings recovery contrast',
						JSON.stringify({ theme, normal, hover, focus, layers: readLayers(button) }),
					)
				}
			} finally {
				control.root.remove()
			}
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-recover]')),
			)
			await waitForCondition('Settings outcome', () => settings.document !== undefined)
			expect(await reader.read()).toBeUndefined()
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			style.remove()
			if (prior === null) document.documentElement.removeAttribute('data-bs-theme')
			else document.documentElement.setAttribute('data-bs-theme', prior)
			await removeDatabase(database)
		}
	})

	it('teardown aborts the receipt and prevents stale acknowledgement or persistence', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		await settings.ready
		const block = await holdPreferenceFixture(database)
		const reader = new Preferences(database)
		try {
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			const receipt = requireValue(settings.document?.pending)
			settings.destroy()
			expect(receipt.signal.aborted).toBe(true)
			expect(settings.destroyed).toBe(true)
			block.release()
			await block.done
			expect(await reader.read()).toBeUndefined()
			expect(host.childElementCount).toBe(0)
		} finally {
			block.release()
			await block.done
			settings.destroy()
			reader.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})
})
