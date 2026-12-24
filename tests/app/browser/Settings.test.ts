import type { FormSubmission } from '@orkestrel/form'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { createRecorder, createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	removeDatabase,
	buildContrast,
	clickAccessible,
	pressKeys,
	readRefusal,
	readControlValue,
	readContrast,
	readLayers,
	readStyle,
	resolveAccessible,
	traverseAccessible,
	typeAccessible,
	waitForAnimations,
	waitForFrame,
	walkFocus,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { SETTINGS_PANES } from '../../../app/browser/constants.js'
import { Settings } from '../../../app/browser/Settings.js'
import { Preferences } from '../../../app/browser/Preferences.js'
import {
	SETTINGS_SCENARIOS,
	buildShowcase,
	destroyShowcase,
	holdPreferenceFixture,
	openPreferenceFixture,
	readPaneNames,
	readSettingsSlot,
	writePreferenceFixture,
} from '../../setupBrowser.js'

describe('Settings', () => {
	it.each([320, 360, 390, 440])(
		'keeps the phone settings bar and active hint compact at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await page
					.getByRole('navigation', { name: 'Examples', exact: true })
					.getByRole('link', { name: 'Settings', exact: true })
					.click()
				const status = requireValue(document.querySelector<HTMLElement>('[data-settings-status]'))
				const save = page.getByRole('button', { name: 'Save', exact: true }).element()
				const slot = requireValue(document.querySelector<HTMLElement>('[data-settings-slot]'))
				const active = requireValue(slot.querySelector<HTMLElement>('.active > p'))
				console.info('Phone Settings geometry', {
					width,
					slot: slot.clientHeight,
					active: active.clientHeight,
					gap: save.getBoundingClientRect().top - status.getBoundingClientRect().bottom,
				})
				expect.soft(slot.clientHeight - active.clientHeight).toBeLessThanOrEqual(21)
				expect
					.soft(save.getBoundingClientRect().top - status.getBoundingClientRect().bottom)
					.toBeLessThanOrEqual(9)
			} finally {
				destroyShowcase()
				await page.viewport(original.width, original.height)
			}
		},
	)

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
		host.classList.add('contrast-outline')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await expect(settings.ready).resolves.toBeUndefined()
			const document = requireValue(settings.document)
			const status = requireValue(host.querySelector('[data-settings-status]'))
			const unavailable =
				'Device storage is unavailable. You can edit, but changes cannot be saved and will be lost when this page closes.'
			expect(readSettingsSlot(host)).toContain(unavailable)
			expect(status.textContent).toBe('No saved preferences on this device yet.')
			expect(host.querySelector('[data-settings-fields]')?.hasAttribute('disabled')).toBe(false)
			await typeAccessible('Workspace display name (required)', 'Unsaved draft')
			await typeAccessible('Contact email (required)', 'draft@example.test')
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe('Unsaved draft')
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
			expect(readSettingsSlot(host)).toContain(unavailable)
			expect(status.textContent).toBe('Unsaved changes')
			await clickAccessible('Discard')
			await clickAccessible('Confirm')
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe('My workspace')
			expect(document.dirty).toBe(false)
			expect(readSettingsSlot(host)).toContain(unavailable)
			await typeAccessible('Workspace display name (required)', 'Retained retry draft')
			for (const attempt of ['first', 'repeated']) {
				await clickAccessible('Retry')
				await waitForCondition(
					`${attempt} refused read`,
					() => status.textContent !== 'Checking device storage… You can keep editing.',
				)
				expect(readSettingsSlot(host)).toContain(unavailable)
				expect(settings.document).toBe(document)
				expect(document.values.name).toBe('Retained retry draft')
				expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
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
			style.remove()
			await removeDatabase(database)
		}
	})

	it('recovers unavailable storage against the saved baseline while preserving cleared answers and edits during Retry', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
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
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('')
				expect(readControlValue('textbox', 'Summary (optional)')).toBe('')
				expect(host.querySelector('[data-settings-status]')?.textContent).toBe('Unsaved changes')
				await clickAccessible('Discard')
				await clickAccessible('Confirm')
				expect(readControlValue('textbox', 'Contact email (required)')).toBe('saved@example.test')
				expect(recovered.dirty).toBe(false)
			} finally {
				block.release()
				await block.done
			}
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('retains an unavailable fallback draft through malformed storage and explicit recovery', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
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
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
				'Recovery draft',
			)
			await expect(reader.read()).rejects.toMatchObject({ code: 'invalid' })
			await clickAccessible('Reset')
			await clickAccessible('Confirm')
			await waitForCondition('recovery replaces the baseline', () => settings.document !== fallback)
			expect(settings.document?.values.name).toBe('Recovery draft')
			expect(settings.document?.dirty).toBe(true)
			expect(await reader.read()).toBeUndefined()
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('adopts the saved values after pristine unavailable Retry without acknowledging a submission', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'id', 2)
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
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
			expect(readControlValue('textbox', 'Workspace display name (required)')).toBe(
				'Saved workspace',
			)
			expect(host.querySelector('[data-settings-status]')?.textContent).toBe('No unsaved changes')
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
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

	it('holds the deferred blur while the gated Discard press arms, discards it on the confirming reset, and keeps keyboard blur immediate', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		const touches = createRecorder<readonly [boolean]>()
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			discard.addEventListener('click', () =>
				touches.handler(settings.document?.touched.has('email') === true),
			)
			await userEvent.fill(email, 'invalid')
			// The first press arms Discard, whose gate prevents and stops the click, so the binding holds the
			// blur it deferred: the field stays untouched and its feedback hidden while the gate is armed.
			await userEvent.click(discard)
			expect(touches.calls).toEqual([])
			expect(discard.hasAttribute('data-vn-armed')).toBe(true)
			// The press settles a task after its release; two frames pass that task.
			await waitForFrame()
			await waitForFrame()
			expect(settings.document?.touched.has('email')).toBe(false)
			expect(email.getAttribute('aria-invalid')).not.toBe('true')
			// The second press reaches the page and resets, which discards the held touch.
			await userEvent.click(discard)
			expect(touches.calls).toEqual([[false]])
			expect(email.value).toBe('')
			expect(email.getAttribute('aria-invalid')).not.toBe('true')
			expect(settings.document?.dirty).toBe(false)
			await userEvent.fill(email, 'invalid')
			await pressKeys('{Tab}')
			expect(settings.document?.touched.has('email')).toBe(true)
			expect(email.getAttribute('aria-invalid')).toBe('true')
		} finally {
			settings.destroy()
			host.remove()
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
			expect(email.type).toBe('email')
			expect(email.required).toBe(true)
			expect(name.required).toBe(true)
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

	it('arms Discard and a dirty Reload on the first press, names the loss in the status, and acts on the second', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const original = { width: innerWidth, height: innerHeight }
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		document.body.append(host)
		await page.viewport(1280, 844)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const status = requireValue(host.querySelector<HTMLElement>('[data-settings-status]'))
			const bar = requireValue(host.querySelector<HTMLElement>('[data-settings-bar]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			const reload = requireValue(
				host.querySelector<HTMLButtonElement>('[data-settings-bar] [data-settings-reload]'),
			)
			await userEvent.fill(email, 'team@example.com')
			await userEvent.fill(name, 'Saved workspace')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition(
				'Settings outcome',
				() => settings.document?.baseline.name === 'Saved workspace',
			)
			await userEvent.fill(name, 'Unsaved workspace')
			const height = bar.getBoundingClientRect().height
			await userEvent.click(discard)
			expect(name.value).toBe('Unsaved workspace')
			expect(discard.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(discard)
			expect(status.textContent).toBe('Discard your changes? Choose Confirm to discard them.')
			// The warning fits the line the bar's sizer holds from lg, so the bar keeps its height.
			expect(bar.getBoundingClientRect().height).toBe(height)
			await userEvent.keyboard('{Escape}')
			expect(discard.hasAttribute('data-vn-armed')).toBe(false)
			expect(status.textContent).toBe('Saved on this device. Newer changes are not saved.')
			await userEvent.click(discard)
			await userEvent.click(discard)
			expect(name.value).toBe('Saved workspace')
			expect(settings.document?.dirty).toBe(false)
			// A clean Reload has nothing to lose, so its first press reloads.
			await userEvent.click(reload)
			expect(reload.hasAttribute('data-vn-armed')).toBe(false)
			await waitForCondition('Settings outcome', () => status.textContent === 'No unsaved changes')
			await userEvent.fill(name, 'Temporary draft')
			await userEvent.click(reload)
			expect(reload.hasAttribute('data-vn-armed')).toBe(true)
			expect(status.textContent).toBe('Reload replaces your draft. Choose Confirm to reload.')
			expect(bar.getBoundingClientRect().height).toBe(height)
			expect(name.value).toBe('Temporary draft')
			await userEvent.click(reload)
			await waitForCondition('Settings outcome', () => name.value === 'Saved workspace')
			expect(settings.document?.dirty).toBe(false)
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await page.viewport(original.width, original.height)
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
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			await userEvent.click(discard)
			await userEvent.click(discard)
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
			await waitForCondition('Settings outcome', () =>
				readSettingsSlot(host).includes('Changes could not be saved on this device'),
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
			await waitForCondition('Settings outcome', () =>
				readSettingsSlot(host).includes('Saved preferences changed while you were editing'),
			)
			expect(settings.document?.values.email).toBe('draft@example.com')
			expect(settings.document?.dirty).toBe(true)
			const reload = requireValue(
				host.querySelector<HTMLButtonElement>(
					'[data-settings-pane=conflict] [data-settings-reload]',
				),
			)
			// The draft differs from the saved revision, so the alert's Reload arms on its first press.
			await userEvent.click(reload)
			expect(reload.hasAttribute('data-vn-armed')).toBe(true)
			expect(settings.document?.values.email).toBe('draft@example.com')
			await userEvent.click(reload)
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
		host.className = 'contrast-check contrast-outline contrast-field'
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
			// The first press arms Reset and removes nothing; the alert beside it already names the loss.
			await userEvent.click(button)
			expect(button.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(button)
			await expect(reader.read()).rejects.toMatchObject({ code: 'invalid' })
			expect(settings.document).toBeUndefined()
			await userEvent.click(button)
			await waitForCondition('Settings outcome', () => settings.document !== undefined)
			expect(await reader.read()).toBeUndefined()
		} finally {
			settings.destroy()
			reader.destroy()
			host.remove()
			style.remove()
			document.documentElement.removeAttribute('data-bs-theme')
			for (const theme of prior === null ? [] : [prior])
				document.documentElement.setAttribute('data-bs-theme', theme)
			await removeDatabase(database)
		}
	})

	it.each([1280])(
		'holds the first field, the control bar, and the alert slot in place through every state at %i',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			const style = document.createElement('style')
			style.textContent = bootstrapSheet + stylesSheet
			document.head.append(style)
			const readings: Array<{
				readonly scenario: string
				readonly field: number
				readonly bar: number
				readonly slot: number
			}> = []
			try {
				await page.viewport(width, 900)
				for (const scenario of SETTINGS_SCENARIOS) {
					const database = `settings-${crypto.randomUUID()}`
					const host = document.createElement('section')
					host.className = 'container p-3 contrast-outline'
					document.body.append(host)
					const teardown = createTeardown()
					try {
						const refused = scenario === 'failed' || scenario === 'unavailable'
						for (const kind of refused ? [scenario] : []) {
							const foreign =
								kind === 'failed'
									? await openPreferenceFixture(database, 'foreign')
									: await openPreferenceFixture(database, 'id', 2)
							foreign.close()
						}
						for (const version of scenario === 'recovery' ? [99] : [])
							await writePreferenceFixture(database, { id: 'workspace', version })
						const settings = new Settings(host, { database })
						teardown.add(() => settings.destroy())
						await settings.ready
						const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
						const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
						const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
						const invalid = scenario === 'invalid' || scenario === 'invalid-both'
						for (const address of invalid ? ['invalid'] : []) {
							await userEvent.fill(email, address)
							for (const blank of scenario === 'invalid-both' ? [''] : [])
								await userEvent.fill(name, blank)
							await userEvent.click(save)
							await waitForCondition(
								`${scenario} lists its refusals`,
								() =>
									host.querySelectorAll('[data-form-summary] li').length ===
									(scenario === 'invalid' ? 1 : 2),
							)
						}
						for (const draft of scenario === 'pending' ? ['draft@example.test'] : []) {
							const block = await holdPreferenceFixture(database)
							teardown.add(async () => {
								block.release()
								await block.done
							})
							await userEvent.fill(email, draft)
							await userEvent.click(save)
							await waitForCondition(
								'the save is pending',
								() => readRefusal('button', 'Cancel') === undefined,
							)
						}
						for (const retry of scenario === 'failed' ? ['retry@example.test'] : []) {
							await userEvent.fill(email, retry)
							await userEvent.click(save)
							await waitForCondition(
								'the save fails',
								() => readRefusal('button', 'Retry') === undefined,
							)
						}
						for (const draft of scenario === 'conflict' ? ['draft@example.com'] : []) {
							const other = new Preferences(database)
							teardown.add(() => other.destroy())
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
							await userEvent.fill(email, draft)
							await userEvent.click(save)
							await waitForCondition(
								'the save conflicts',
								() => readRefusal('button', 'Reload') === undefined,
							)
						}
						readings.push({
							scenario,
							field: name.getBoundingClientRect().top - host.getBoundingClientRect().top,
							bar: host.querySelector('[data-settings-bar]')?.getBoundingClientRect().height ?? 0,
							slot: host.querySelector('[data-settings-slot]')?.getBoundingClientRect().height ?? 0,
						})
					} finally {
						await teardown.destroy()
						host.remove()
						await removeDatabase(database)
					}
				}
				for (const axis of ['field', 'bar', 'slot'] as const) {
					const values = readings.map((reading) => reading[axis])
					expect(
						Math.max(...values) - Math.min(...values),
						`${axis}: ${JSON.stringify(readings)}`,
					).toBeLessThan(1)
				}
				expect(readings.length).toBe(SETTINGS_SCENARIOS.length)
				expect(readings.every(({ bar, slot }) => bar > 0 && slot > 0)).toBe(true)
			} finally {
				style.remove()
				await page.viewport(original.width, original.height)
			}
		},
	)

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

	it('shows a failed save as a danger alert that holds its icon, the error, and Retry', async () => {
		const prior = document.documentElement.getAttribute('data-bs-theme')
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'foreign')
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3 contrast-check contrast-outline contrast-field'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'retry@example.test',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition('the save fails', () => readRefusal('button', 'Retry') === undefined)
			const retry = resolveAccessible('button', 'Retry')
			const alert = requireValue(retry.closest('.alert'))
			expect(alert.classList.contains('alert-danger')).toBe(true)
			expect(alert.classList.contains('d-flex')).toBe(true)
			expect(alert.querySelector('svg.bi-exclamation-octagon-fill')).not.toBeNull()
			expect(alert.textContent.replaceAll(/\s+/gu, ' ')).toContain(
				'Changes could not be saved on this device. Your draft is unchanged.',
			)
			expect(retry.classList.contains('btn-sm')).toBe(true)
			expect(retry.classList.contains('btn-outline-secondary')).toBe(true)
			expect(readStyle(alert, 'visibility')).toBe('visible')
			expect(readSettingsSlot(host)).toContain('Changes could not be saved on this device.')
			expect(settings.document?.dirty).toBe(true)
			// Bootstrap's outline danger label reads under 4.5:1 on the alert in both modes.
			const control = buildContrast(4.5)
			host.append(control.root)
			try {
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					await waitForAnimations(retry)
					expect(readContrast(control.refused), `${theme} control`).toBeLessThan(4.5)
					expect(readContrast(retry), `${theme} Retry`).toBeGreaterThanOrEqual(4.5)
				}
			} finally {
				control.root.remove()
			}
		} finally {
			document.documentElement.removeAttribute('data-bs-theme')
			for (const theme of prior === null ? [] : [prior])
				document.documentElement.setAttribute('data-bs-theme', theme)
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('shows a revision conflict as a warning alert that holds its icon, the sentence, and the one visible Reload', async () => {
		const prior = document.documentElement.getAttribute('data-bs-theme')
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3 contrast-check contrast-outline contrast-field'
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
				'the save conflicts',
				() => readRefusal('button', 'Reload') === undefined,
			)
			const reload = resolveAccessible('button', 'Reload')
			const alert = requireValue(reload.closest('.alert'))
			expect(alert.classList.contains('alert-warning')).toBe(true)
			expect(alert.querySelector('svg.bi-exclamation-triangle-fill')).not.toBeNull()
			expect(alert.textContent.replaceAll(/\s+/gu, ' ')).toContain(
				'Saved preferences changed while you were editing. Your draft is unchanged. Reload to use the saved preferences.',
			)
			expect(readStyle(alert, 'visibility')).toBe('visible')
			expect(settings.document?.dirty).toBe(true)
			expect(readRefusal('button', 'Save')).toBe(
				'Interactive target "Save" is not visible and focus-reachable',
			)
			expect(reload.classList.contains('btn-outline-secondary')).toBe(true)
			const control = buildContrast(4.5)
			host.append(control.root)
			try {
				for (const theme of ['light', 'dark']) {
					document.documentElement.setAttribute('data-bs-theme', theme)
					await waitForAnimations(reload)
					expect(readContrast(control.refused), `${theme} control`).toBeLessThan(4.5)
					expect(readContrast(reload), `${theme} Reload`).toBeGreaterThanOrEqual(4.5)
				}
			} finally {
				control.root.remove()
			}
		} finally {
			document.documentElement.removeAttribute('data-bs-theme')
			for (const theme of prior === null ? [] : [prior])
				document.documentElement.setAttribute('data-bs-theme', theme)
			settings.destroy()
			other.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('shows unreadable preferences as a warning alert with its icon, an outline Reset, and the default digest cadence', async () => {
		const database = `settings-${crypto.randomUUID()}`
		await writePreferenceFixture(database, { id: 'workspace', version: 99 })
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
			const reset = resolveAccessible('button', 'Reset')
			const alert = requireValue(reset.closest('.alert'))
			expect(alert.classList.contains('alert-warning')).toBe(true)
			expect(alert.querySelector('svg.bi-exclamation-triangle-fill')).not.toBeNull()
			expect(reset.classList.contains('btn-sm')).toBe(true)
			expect(reset.classList.contains('btn-outline-secondary')).toBe(true)
			const cadence = requireValue(host.querySelector<HTMLSelectElement>('[name=cadence]'))
			expect(cadence.matches(':disabled')).toBe(true)
			expect(cadence.selectedOptions[0]?.textContent).toBe('Weekly')
			expect(host.querySelector('[data-settings-status]')?.textContent).toBe(
				'Saved preferences are unreadable. They have not been changed.',
			)
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('keeps the inactive slot panes out of the tab order and the accessibility tree while the failure pane stays reachable, beside a planted visible cascade', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'foreign')
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		// The plant exposes inactive panes by defeating both the desktop visibility rule and the
		// phone display suppression.
		const plant = document.createElement('style')
		plant.textContent = '.tab-content.level > .tab-pane { visibility: visible }'
		host.className = 'container p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'retry@example.test',
			)
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition('the save fails', () => readRefusal('button', 'Retry') === undefined)
			const slot = requireValue(host.querySelector<HTMLElement>('[data-settings-slot]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			// The sizer carries no `data-settings-pane` name; it holds the slot at its tallest alternative.
			const names = [...SETTINGS_PANES, 'sizer']
			expect(slot.children).toHaveLength(names.length)
			expect(slot.querySelectorAll(':scope > [inert], :scope > [aria-hidden]')).toHaveLength(0)
			const readings: unknown[] = []
			for (const planted of [false, true]) {
				for (const node of planted ? [plant] : []) {
					for (const pane of slot.children) pane.classList.remove('d-none')
					document.head.append(node)
				}
				try {
					discard.focus()
					expect(document.activeElement).toBe(discard)
					const stops = await walkFocus((element) => element.matches('[name=name]'))
					readings.push({
						stops: readPaneNames(slot, stops, names),
						buttons: readPaneNames(slot, page.getByRole('button').elements(), names),
						alerts: readPaneNames(slot, page.getByRole('alert').elements(), names),
						regions: readPaneNames(
							slot,
							page.getByRole('region', { name: 'Check your preferences', exact: true }).elements(),
							names,
						),
						headings: readPaneNames(
							slot,
							page.getByRole('heading', { name: 'Check your preferences', exact: true }).elements(),
							names,
						),
					})
				} finally {
					plant.remove()
				}
			}
			expect(readings).toEqual([
				{
					stops: ['failure'],
					buttons: ['failure'],
					alerts: ['failure'],
					regions: [],
					headings: [],
				},
				{
					stops: ['failure', 'unavailable', 'conflict', 'recovery'],
					buttons: ['failure', 'unavailable', 'conflict', 'recovery'],
					alerts: ['failure', 'unavailable', 'conflict', 'recovery'],
					regions: ['summary'],
					headings: ['sizer'],
				},
			])
		} finally {
			plant.remove()
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('moves focus to the field being edited when the slot pane that holds the focused control hides', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const foreign = await openPreferenceFixture(database, 'foreign')
		foreign.close()
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			await userEvent.fill(email, 'retry@example.test')
			await userEvent.click(
				requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]')),
			)
			await waitForCondition('the save fails', () => readRefusal('button', 'Retry') === undefined)
			const failure = requireValue(host.querySelector<HTMLElement>('[data-settings-pane=failure]'))
			const retry = requireValue(failure.querySelector<HTMLButtonElement>('[data-settings-retry]'))
			retry.focus()
			expect(document.activeElement).toBe(retry)
			// Discarding returns the form to its baseline, which clears the failure and shows the rest text.
			settings.document?.clear()
			expect(failure.classList.contains('active')).toBe(false)
			expect(readStyle(failure, 'visibility')).toBe('hidden')
			// Retry stays enabled, so only the pane's visibility takes it off the page.
			expect(retry.matches(':disabled')).toBe(false)
			expect(document.activeElement).toBe(email)
		} finally {
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('disables Save while the saved draft is clean and returns focus to the field being edited', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		document.body.append(host)
		const settings = new Settings(host, { database })
		try {
			await settings.ready
			const name = requireValue(host.querySelector<HTMLInputElement>('[name=name]'))
			const email = requireValue(host.querySelector<HTMLInputElement>('[name=email]'))
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			const discard = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-discard]'))
			expect(save.disabled).toBe(false)
			await userEvent.fill(name, 'Delivery workspace')
			await userEvent.fill(email, 'team@example.com')
			await userEvent.click(save)
			await waitForCondition(
				'the save is acknowledged',
				() => host.querySelector('[data-settings-status]')?.textContent === 'Saved on this device',
			)
			expect(save.disabled).toBe(true)
			expect(document.activeElement).toBe(email)
			await userEvent.fill(name, 'Second workspace')
			expect(save.disabled).toBe(false)
			expect(discard.disabled).toBe(false)
			await userEvent.click(discard)
			await userEvent.click(discard)
			expect(name.value).toBe('Delivery workspace')
			expect(discard.disabled).toBe(true)
			expect(save.disabled).toBe(true)
			expect(document.activeElement).toBe(name)
		} finally {
			settings.destroy()
			host.remove()
			await removeDatabase(database)
		}
	})

	it('shows a spinner inside Save while the save runs and removes it when the save settles', async () => {
		const database = `settings-${crypto.randomUUID()}`
		const host = document.createElement('section')
		const style = document.createElement('style')
		style.textContent = bootstrapSheet + stylesSheet
		document.head.append(style)
		host.className = 'container p-3'
		document.body.append(host)
		const settings = new Settings(host, { database })
		await settings.ready
		const block = await holdPreferenceFixture(database)
		try {
			await userEvent.fill(
				requireValue(host.querySelector<HTMLInputElement>('[name=email]')),
				'team@example.com',
			)
			const save = requireValue(host.querySelector<HTMLButtonElement>('[data-settings-save]'))
			await userEvent.click(save)
			await waitForCondition('the save is pending', () => settings.document?.pending !== undefined)
			const spinner = requireValue(save.querySelector<HTMLElement>('.spinner-border'))
			expect(spinner.classList.contains('spinner-border-sm')).toBe(true)
			expect(spinner.checkVisibility()).toBe(true)
			expect(save.getAttribute('aria-busy')).toBe('true')
			block.release()
			await block.done
			await waitForCondition('the save settles', () => settings.document?.pending === undefined)
			expect(spinner.checkVisibility()).toBe(false)
			expect(save.getAttribute('aria-busy')).toBe('false')
		} finally {
			block.release()
			await block.done
			settings.destroy()
			host.remove()
			style.remove()
			await removeDatabase(database)
		}
	})

	it('aborts the receipt and prevents stale acknowledgement or persistence on teardown', async () => {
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
