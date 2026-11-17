import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	isReachable,
	matchesColor,
	pressKeys,
	readContrast,
	readPerception,
	readStyle,
	readText,
	readToken,
	traverseAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	collectBareFocus,
	collectHeavyRings,
	destroyShowcase,
	enterPage,
	readFocusRing,
	readPaneNames,
	recordAttribute,
	recordFrameStep,
} from '../../setupBrowser.js'

describe('Access', () => {
	it.each([320, 390])(
		'reads the Sign in tablist as one line inside the page at %i px',
		async (width) => {
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await enterPage('Sign in')
				const tablist = page.getByRole('tablist', { name: 'Account access', exact: true }).element()
				const tabs = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]'))
				expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Sign in', 'Create account'])
				// A line is one distinct top edge among the tabs.
				expect(new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top))).size).toBe(1)
				expect(tablist.scrollWidth).toBeLessThanOrEqual(tablist.clientWidth)
				expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth)
				// Control: stacked tabs read as one line each.
				tablist.classList.add('flex-column')
				expect(new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top))).size).toBe(2)
				tablist.classList.remove('flex-column')
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)

	it.each([320, 360, 390, 440, 991])(
		'uses natural access pane and status heights below lg at %i px',
		async (width) => {
			try {
				await page.viewport(width, 844)
				await buildShowcase()
				await enterPage('Sign in')
				const pane = page.getByRole('tabpanel', { name: 'Sign in', exact: true }).element()
				const content = requireValue(pane.parentElement)
				const status = page.getByRole('status', { name: 'Sign in status', exact: true }).element()
				expect.soft(requireValue(status.parentElement).getBoundingClientRect().height).toBe(0)
				expect(content.getBoundingClientRect().height).toBe(
					requireValue(pane.querySelector('form')).getBoundingClientRect().height,
				)
				const height = content.getBoundingClientRect().height
				await page.getByRole('tab', { name: 'Create account', exact: true }).click()
				await waitForAnimations(content)
				const create = page.getByRole('tabpanel', { name: 'Create account', exact: true }).element()
				expect(content.getBoundingClientRect().height).toBe(create.getBoundingClientRect().height)
				expect(content.getBoundingClientRect().height).not.toBe(height)
				await page.viewport(992, 844)
				await waitForCondition(
					'access panes level from lg',
					() => getComputedStyle(content).display === 'grid',
				)
				await page.viewport(width, 844)
				await waitForCondition(
					'access panes return to natural flow',
					() => getComputedStyle(content).display === 'block',
				)
				await page.getByRole('tab', { name: 'Sign in', exact: true }).click()
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				await waitForCondition(
					'the natural pane accepts sign in',
					() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
				)
				const accepted = requireValue(content.querySelector('[data-sign-in-accepted]'))
				expect(
					requireValue(document.querySelector('[data-sign-in-tabs]')).getBoundingClientRect()
						.height,
				).toBe(0)
				expect(accepted.getBoundingClientRect().left).toBe(content.getBoundingClientRect().left)
				expect(accepted.getBoundingClientRect().top).toBe(content.getBoundingClientRect().top)
				expect(accepted.getBoundingClientRect().right).toBeLessThanOrEqual(
					content.getBoundingClientRect().right,
				)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)

	it('binds native required fields and the revealed password with one message per constraint', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Sign in')
			const form = page.getByRole('form', { name: 'Sign in', exact: true })
			const email = form.getByLabelText('Email (required)', { exact: true })
			const password = form.getByLabelText('Password (required)', { exact: true })
			expect(email.element()).toHaveProperty('type', 'email')
			expect(email.element()).toHaveProperty('required', true)
			expect(password.element()).toHaveProperty('name', 'password')
			expect(password.element()).toHaveProperty('required', true)
			await page.getByRole('button', { name: 'Show password', exact: true }).click()
			await email.fill('not-an-email')
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			const summary = page.getByRole('region', { name: 'Check your sign-in', exact: true })
			expect(summary.getByRole('link').elements().map(readText)).toEqual([
				'Email: Enter an email address, like name@example.com.',
				'Password: Enter a value for this field.',
			])
			await summary
				.getByRole('link', { name: 'Password: Enter a value for this field.', exact: true })
				.click()
			expect(document.activeElement).toBe(password.element())
			expect(password.element()).toHaveAttribute('aria-invalid', 'true')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await expect.element(password).toHaveValue('harbor-sample-2026')
			await password.fill('incorrect-password')
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await expect
				.element(page.getByRole('alert'))
				.toHaveTextContent("That email and password don't match an account on this page.")
			await password.fill('harbor-sample-2026')
			await page.getByRole('button', { name: 'Show password', exact: true }).click()
			expect(password.element()).toHaveProperty('type', 'password')
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await expect
				.element(page.getByRole('button', { name: 'Sign out', exact: true }))
				.toBeVisible()
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps one filled primary in each access action view and outlines secondary actions', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const stage = requireValue(document.getElementById('sign-in'))
			expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
			expect(stage.querySelectorAll('.btn-secondary')).toHaveLength(0)
			await page.getByRole('tab', { name: 'Create account', exact: true }).click()
			await waitForAnimations(stage)
			await waitForCondition('Create is reachable after the tab transition', () =>
				page.getByRole('button', { name: 'Create', exact: true }).elements().some(isReachable),
			)
			expect([...stage.querySelectorAll('.btn-primary')].filter(isReachable)).toHaveLength(1)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([{ width: 1280, height: 800 }])(
		'holds the Sign in frame at one height through its screen, invalid, refused, accepted, signed-out, and created states, and sets the status quieter than the body, at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Sign in')
				const frame = requireValue(
					document
						.querySelector<HTMLElement>('[data-sign-in-bar]')
						?.closest<HTMLElement>('[data-workbench-frame]'),
				)
				const status = requireValue(document.querySelector<HTMLElement>('[data-sign-in-status]'))
				const heights: number[] = []
				const names: string[] = []
				const password = page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password (required)', { exact: true })
				await recordFrameStep(frame, names, heights, 'screen')
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				expect(readPerception('Check your sign-in')).toContain(
					'Email: Enter a value for this field.',
				)
				await recordFrameStep(frame, names, heights, 'invalid')
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await password.fill(crypto.randomUUID())
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				await waitForCondition(
					'the check is refused',
					() => document.querySelector<HTMLElement>('[data-sign-in-refused]')?.hidden === false,
				)
				await recordFrameStep(frame, names, heights, 'refused')
				await password.fill('harbor-sample-2026')
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				await waitForCondition(
					'the sample account is accepted',
					() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
				)
				await recordFrameStep(frame, names, heights, 'accepted')
				await page.getByRole('button', { name: 'Sign out', exact: true }).click()
				expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
				await recordFrameStep(frame, names, heights, 'signed-out')
				expect(readStyle(status, 'color')).toBe(
					readStyle(requireValue(status.parentElement), 'color'),
				)
				expect(readStyle(status, 'color')).not.toBe(readStyle(document.body, 'color'))
				await page.getByRole('tab', { name: 'Create account', exact: true }).click()
				await waitForAnimations(document.body)
				const credential = crypto.randomUUID()
				await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Rui Costa')
				await page
					.getByRole('textbox', { name: 'Work email (required)', exact: true })
					.fill('rui@harborline.test')
				await page
					.getByRole('form', { name: 'Create account', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.fill(credential)
				await page
					.getByRole('form', { name: 'Create account', exact: true })
					.getByLabelText('Confirm password (required)', { exact: true })
					.fill(credential)
				await page.getByRole('button', { name: 'Create', exact: true }).click()
				await waitForCondition(
					'the account is created',
					() =>
						readPerception('Sign in status') ===
						'Account created for this page session. Sign in to continue.',
				)
				await recordFrameStep(frame, names, heights, 'created')
				expect(names).toEqual(['screen', 'invalid', 'refused', 'accepted', 'signed-out', 'created'])
				expect(new Set(heights).size).toBe(1)
				// The created status takes the success alert's foreground; ordinary status inherits its quiet row.
				const plant = document.createElement('span')
				plant.className = 'alert alert-success'
				requireValue(status.parentElement).append(plant)
				try {
					expect(readStyle(status, 'color')).toBe(readStyle(plant, 'color'))
					expect(readStyle(status, 'color')).not.toBe(readStyle(document.body, 'color'))
					expect(readContrast(status)).toBeGreaterThanOrEqual(4.5)
				} finally {
					plant.remove()
				}
				// Control: the sizer is what holds the frame, so the frame shrinks without it.
				requireValue(document.querySelector('[data-sign-in-sizer]')).remove()
				await waitForAnimations(document.body)
				expect(frame.getBoundingClientRect().height).toBeLessThan(requireValue(heights[0]))
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it('fills the sample through the Form, focuses Sign in, accepts the check, and signs out', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			expect(
				page
					.getByRole('tab', { name: 'Create account', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('false')
			expect(
				document.activeElement ===
					page.getByRole('button', { name: 'Sign in', exact: true }).element(),
			).toBe(true)
			await expect
				.element(page.getByRole('textbox', { name: 'Email (required)', exact: true }))
				.toHaveValue('dana@harborline.test')
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.element()
					.getAttribute('type'),
			).toBe('password')
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements().length).toBe(0)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the sample account is accepted',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
			const welcome = requireValue(
				page.getByRole('button', { name: 'Sign out', exact: true }).element()
					.previousElementSibling,
			)
			expect(readText(welcome)).toBe('Signed in as Dana Ortiz for this page session.')
			expect(
				page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
			).toHaveLength(0)
			expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements().length).toBe(0)
			await page.getByRole('button', { name: 'Sign out', exact: true }).click()
			expect(
				page.getByRole('tablist', { name: 'Account access', exact: true }).elements(),
			).toHaveLength(1)
			expect(readPerception('Sign in status')).toBe('Signed out. Sign in again to continue.')
			expect(
				document.activeElement ===
					page.getByRole('textbox', { name: 'Email (required)', exact: true }).element(),
			).toBe(true)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('refuses an incorrect check without exposing the entered value', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
				.fill(crypto.randomUUID())
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition('the check is refused', () =>
				page
					.getByRole('alert')
					.elements()
					.some(
						(alert) =>
							readText(alert) === "That email and password don't match an account on this page.",
					),
			)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements().length).toBe(0)
			expect(
				page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.element()
					.getAttribute('type'),
			).toBe('password')
			expect(
				page.getByRole('status', { name: 'Sign in status', exact: true }).element().textContent,
			).toBe('')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it("draws Bootstrap's focus shadow on the refused password field, with no outline beside it", async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			const field = page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
			await field.fill(crypto.randomUUID())
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the refused check returns focus to the password field',
				() => document.activeElement === field.element(),
			)
			const password = field.element()
			expect(password.matches(':focus-visible')).toBe(true)
			// The shadow eases in, so the reading waits for it to settle.
			await waitForAnimations(password)
			const ring = readFocusRing(password)
			expect(ring.style).toBe('none')
			expect(ring.shadow).toMatch(/ 0px 0px 0px 4px$/)
			// The field takes Bootstrap's translucent focus ring, a quarter of the primary.
			expect(
				matchesColor(
					ring.shadow.slice(0, ring.shadow.indexOf(')') + 1),
					readToken(password, '--bs-focus-ring-color'),
				),
			).toBe(true)
			expect(collectHeavyRings([ring])).toEqual([])
			// Control: the Show button beside it keeps Bootstrap's own button shadow.
			await pressKeys('{Tab}')
			const toggle = page.getByRole('button', { name: 'Show password', exact: true }).element()
			expect(document.activeElement).toBe(toggle)
			const shown = readFocusRing(toggle)
			expect(collectBareFocus([shown])).toEqual([])
			expect(collectHeavyRings([shown])).toEqual([])
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('marks the Sign in form, its button, and its spinner busy during a check and clears all three on refusal and acceptance', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
			const submit = signIn.element()
			const spinner = requireValue(submit.querySelector('[data-sign-in-spinner]'))
			const readings = recordAttribute(
				form,
				'aria-busy',
				() =>
					[
						form.getAttribute('aria-busy'),
						submit.getAttribute('aria-disabled'),
						spinner.hasAttribute('hidden'),
					] as const,
			)
			try {
				expect(form.getAttribute('aria-busy')).toBe('false')
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await page
					.getByRole('form', { name: 'Sign in', exact: true })
					.getByLabelText('Password (required)', { exact: true })
					.fill(crypto.randomUUID())
				await signIn.click()
				await waitForCondition('the refused check clears the busy form', () => readings.count === 2)
				expect(readings.calls).toStrictEqual([
					['true', 'true', false],
					['false', null, true],
				])
				await page.getByRole('button', { name: 'Fill', exact: true }).click()
				await signIn.click()
				await waitForCondition(
					'the accepted check clears the busy form',
					() => readings.count === 4,
				)
				expect(readings.calls.slice(2)).toStrictEqual([
					['true', 'true', false],
					['false', null, true],
				])
				expect(form.getAttribute('aria-busy')).toBe('false')
				expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(
					1,
				)
			} finally {
				readings.disconnect()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('cancels a check the person leaves, says so on return, and keeps the form ready to sign in again', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const leave = requireValue(
				document.querySelector<HTMLAnchorElement>('[data-workbench-pages] a[href="#dispatch"]'),
			)
			// The person chooses Dispatch in the task the check starts in, so the leave always lands
			// before the key derivation finishes.
			const states = recordAttribute(form, 'aria-busy', () => {
				const busy = form.getAttribute('aria-busy')
				if (busy === 'true') leave.click()
				return busy
			})
			try {
				await page.getByRole('button', { name: 'Sign in', exact: true }).click()
				await waitForCondition(
					'the check is canceled on the Dispatch page',
					() => location.hash === '#dispatch' && states.count === 2,
				)
				expect(states.calls).toStrictEqual(['true', 'false'])
			} finally {
				states.disconnect()
			}
			await enterPage('Sign in')
			expect(readPerception('Sign in status')).toBe(
				'You left before the check finished, so it was canceled. Sign in again to continue.',
			)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(0)
			expect(page.getByRole('form', { name: 'Sign in', exact: true }).elements()).toHaveLength(1)
			const submit = page.getByRole('button', { name: 'Sign in', exact: true }).element()
			expect(submit.getAttribute('aria-disabled')).toBeNull()
			expect(submit.classList.contains('disabled')).toBe(false)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the second check is accepted',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('refuses the check without Web Crypto, keeps the form editable, and checks again when Web Crypto returns', async () => {
		const descriptor = requireValue(Object.getOwnPropertyDescriptor(Crypto.prototype, 'subtle'))
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const submit = page.getByRole('button', { name: 'Sign in', exact: true }).element()
			Reflect.deleteProperty(Crypto.prototype, 'subtle')
			expect('subtle' in crypto).toBe(false)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await expect
				.element(page.getByRole('status', { name: 'Sign in status', exact: true }))
				.toHaveTextContent('This browser cannot check the sample password here.')
			expect(form.getAttribute('aria-busy')).toBe('false')
			expect(submit.getAttribute('aria-disabled')).toBeNull()
			expect(submit.classList.contains('disabled')).toBe(false)
			expect(
				requireValue(submit.querySelector('[data-sign-in-spinner]')).hasAttribute('hidden'),
			).toBe(true)
			expect(page.getByRole('alert').elements()).toHaveLength(0)
			expect(page.getByRole('button', { name: 'Sign out', exact: true }).elements()).toHaveLength(0)
			const email = page.getByRole('textbox', { name: 'Email (required)', exact: true })
			await email.fill('rui@harborline.test')
			await expect.element(email).toHaveValue('rui@harborline.test')
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			await expect.element(email).toHaveValue('dana@harborline.test')
			Object.defineProperty(Crypto.prototype, 'subtle', descriptor)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the check runs after Web Crypto returns',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
			expect(form.getAttribute('aria-busy')).toBe('false')
		} finally {
			if (!('subtle' in crypto)) Object.defineProperty(Crypto.prototype, 'subtle', descriptor)
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('toggles Show password under one fixed label while aria-pressed carries the state and Email uses its native type', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const toggle = page.getByRole('button', { name: 'Show password', exact: true })
			const field = page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
			expect(toggle.element().getAttribute('aria-pressed')).toBe('false')
			expect(field.element().getAttribute('type')).toBe('password')
			await toggle.click()
			expect(field.element().getAttribute('type')).toBe('text')
			expect(toggle.element().getAttribute('aria-pressed')).toBe('true')
			expect(readText(toggle.element())).toBe('')
			expect(toggle.element().getAttribute('aria-label')).toBe('Show password')
			expect(toggle.element().querySelector('[data-sign-in-conceal]')).not.toBeNull()
			expect(
				requireValue(
					toggle.element().querySelector('[data-sign-in-conceal]'),
				).getBoundingClientRect().width,
			).toBeGreaterThan(0)
			expect(
				page
					.getByRole('textbox', { name: 'Email (required)', exact: true })
					.element()
					.getAttribute('type'),
			).toBe('email')
			await toggle.click()
			expect(field.element().getAttribute('type')).toBe('password')
			expect(toggle.element().getAttribute('aria-pressed')).toBe('false')
			expect(readText(toggle.element())).toBe('')
			expect(toggle.element().querySelector('[data-sign-in-eye]')).not.toBeNull()
			await page.viewport(320, 700)
			await waitForAnimations(document.body)
			const form = page.getByRole('form', { name: 'Sign in', exact: true }).element()
			const target = toggle.element().getBoundingClientRect()
			expect(target.width).toBeGreaterThanOrEqual(24)
			expect(target.height).toBeGreaterThanOrEqual(24)
			expect(toggle.element().hasAttribute('title')).toBe(false)
			expect(target.top).toBe(field.element().getBoundingClientRect().top)
			expect(toggle.element().getBoundingClientRect().right).toBeLessThanOrEqual(
				form.getBoundingClientRect().right,
			)
			expect(isReachable(toggle.element())).toBe(true)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('links the Password summary entry to the password field and asks for each blank field in app copy', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			expect(
				page.getByRole('region', { name: 'Check your sign-in', exact: true }).elements(),
			).toHaveLength(0)
			const email = page.getByRole('textbox', { name: 'Email (required)', exact: true }).element()
			const password = page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
				.element()
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			expect(readPerception('Check your sign-in')).toBe(
				'Check your sign-in Email: Enter a value for this field. Password: Enter a value for this field.',
			)
			expect(
				page.getByRole('region', { name: 'Check your sign-in', exact: true }).elements(),
			).toHaveLength(1)
			const entries = page
				.getByRole('region', { name: 'Check your sign-in', exact: true })
				.getByRole('link')
			expect(entries.elements().map((entry) => readText(entry))).toStrictEqual([
				'Email: Enter a value for this field.',
				'Password: Enter a value for this field.',
			])
			const link = entries.nth(1)
			const hash = location.hash
			expect(link.element().classList.contains('alert-link')).toBe(true)
			expect(readContrast(link.element())).toBeGreaterThanOrEqual(4.5)
			expect(document.activeElement).toBe(email)
			await link.click()
			expect(document.activeElement).toBe(password)
			expect(location.hash).toBe(hash)
			email.focus()
			link.element().focus()
			await pressKeys('{Enter}')
			expect(document.activeElement).toBe(password)
			expect(location.hash).toBe(hash)
			await entries.nth(0).click()
			expect(document.activeElement).toBe(email)
			expect(location.hash).toBe(hash)
			await page.getByRole('button', { name: 'Fill', exact: true }).click()
			expect(
				page.getByRole('region', { name: 'Check your sign-in', exact: true }).elements(),
			).toHaveLength(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('lands a pointer press on Sign in and Create while a field holds an invalid draft', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const email = page.getByRole('textbox', { name: 'Email (required)', exact: true })
			const presses: boolean[] = []
			requireValue(document.getElementById('sign-in')).addEventListener('mousedown', (event) => {
				if (event.target instanceof Element && event.target.closest('button[type="submit"]'))
					presses.push(event.defaultPrevented)
			})
			await email.fill('not-an-email')
			expect(document.activeElement).toBe(email.element())
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			// Only a submission touches Password, so its entry shows that the press reached the button.
			expect(readPerception('Check your sign-in')).toContain(
				'Email: Enter an email address, like name@example.com. Password: Enter a value for this field.',
			)
			await page.getByRole('tab', { name: 'Create account', exact: true }).click()
			await waitForAnimations(document.body)
			const work = page.getByRole('textbox', { name: 'Work email (required)', exact: true })
			await work.fill('not-an-email')
			expect(document.activeElement).toBe(work.element())
			await page.getByRole('button', { name: 'Create', exact: true }).click()
			expect(presses).toEqual([false, false])
			expect(work.element()).toHaveProperty('type', 'email')
			expect(work.element()).toHaveProperty('required', true)
			expect(readPerception('Check your new account')).toContain(
				'Name: Enter a value for this field. Work email: Enter an email address, like name@example.com.',
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps access panes level, validates Create, and returns a created account to Sign in', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			const level = requireValue(
				page.getByRole('tabpanel', { name: 'Sign in', exact: true }).element().parentElement,
			)
			const height = level.getBoundingClientRect().height
			expect(level.classList.contains('level')).toBe(true)
			expect(getComputedStyle(level).display).toBe('grid')
			expect(height).toBe(
				Math.max(...Array.from(level.children, (pane) => pane.getBoundingClientRect().height)),
			)
			expect(
				page
					.getByRole('tablist', { name: 'Account access', exact: true })
					.element()
					.getBoundingClientRect().height,
			).toBeLessThan(height)
			await page.getByRole('tab', { name: 'Create account', exact: true }).click()
			await waitForAnimations(level)
			await waitForCondition('Create becomes reachable after the tab transition', () =>
				page.getByRole('button', { name: 'Create', exact: true }).elements().some(isReachable),
			)
			expect(level.getBoundingClientRect().height).toBe(height)
			expect(
				page
					.getByRole('tab', { name: 'Sign in', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('false')
			await traverseAccessible('Create')
			await pressKeys('{Enter}')
			expect(readPerception('Check your new account')).toContain(
				'Name: Enter a value for this field.',
			)
			expect(
				page
					.getByRole('region', { name: 'Check your new account', exact: true })
					.getByRole('link')
					.elements()
					.map(readText),
			).toEqual([
				'Name: Enter a value for this field.',
				'Work email: Enter a value for this field.',
				'Password: Enter a value for this field.',
				'Confirm password: Enter a value for this field.',
			])
			expect(
				page
					.getByRole('textbox', { name: 'Name (required)', exact: true })
					.element()
					.getAttribute('aria-invalid'),
			).toBe('true')
			await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Rui Costa')
			await page
				.getByRole('textbox', { name: 'Work email (required)', exact: true })
				.fill('rui@harborline.test')
			const credential = crypto.randomUUID()
			await page
				.getByRole('form', { name: 'Create account', exact: true })
				.getByLabelText('Password (required)', { exact: true })
				.fill(credential)
			await page
				.getByRole('form', { name: 'Create account', exact: true })
				.getByLabelText('Confirm password (required)', { exact: true })
				.fill(credential)
			const enrollment = page.getByRole('form', { name: 'Create account', exact: true }).element()
			const busy = recordAttribute(enrollment, 'aria-busy', () =>
				enrollment.getAttribute('aria-busy'),
			)
			await page.getByRole('button', { name: 'Create', exact: true }).click()
			await waitForCondition(
				'the account is created',
				() =>
					readPerception('Sign in status') ===
					'Account created for this page session. Sign in to continue.',
			)
			busy.disconnect()
			expect(
				page
					.getByRole('status', { name: 'Sign in status', exact: true })
					.element()
					.classList.contains('alert'),
			).toBe(true)
			expect(busy.calls).toStrictEqual(['true', 'false'])
			expect(
				page
					.getByRole('tab', { name: 'Sign in', exact: true })
					.element()
					.getAttribute('aria-selected'),
			).toBe('true')
			await expect
				.element(page.getByRole('textbox', { name: 'Email (required)', exact: true }))
				.toHaveValue('rui@harborline.test')
			await page
				.getByRole('form', { name: 'Sign in', exact: true })
				.getByLabelText('Password (required)', { exact: true })
				.fill(credential)
			await page.getByRole('button', { name: 'Sign in', exact: true }).click()
			await waitForCondition(
				'the created account signs in',
				() => page.getByRole('button', { name: 'Sign out', exact: true }).elements().length === 1,
			)
			expect(
				readText(
					requireValue(
						page.getByRole('button', { name: 'Sign out', exact: true }).element()
							.previousElementSibling,
					),
				),
			).toBe('Signed in as Rui Costa for this page session.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps the Sign in height sizer from taking focus or reaching the accessibility tree, beside a planted visible cascade', async () => {
		// An unlayered rule outranks the layered `level` rule, so it plants the pane visibility that a
		// content with no `level` cascade would have.
		const plant = document.createElement('style')
		plant.textContent = '.tab-content.level > .tab-pane { visibility: visible }'
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Sign in')
			await waitForAnimations(document.body)
			const sizer = requireValue(document.querySelector<HTMLElement>('[data-sign-in-sizer]'))
			const content = requireValue(sizer.parentElement)
			const fill = requireValue(sizer.querySelector<HTMLButtonElement>('button'))
			// The sizer copies the fullest Sign in state to hold the frame's height, and it is no tab.
			const names = ['sign-in', 'create', 'sizer']
			expect(content.children).toHaveLength(names.length)
			expect(sizer.getAttributeNames()).not.toContain('inert')
			expect(sizer.getAttributeNames()).not.toContain('aria-hidden')
			const readings: unknown[] = []
			for (const planted of [false, true]) {
				if (planted) document.head.append(plant)
				try {
					fill.focus()
					readings.push({
						focused: document.activeElement === fill,
						buttons: readPaneNames(
							content,
							page.getByRole('button', { name: 'Fill', exact: true }).elements(),
							names,
						),
						headings: readPaneNames(
							content,
							page.getByRole('heading', { name: 'Check your sign-in', exact: true }).elements(),
							names,
						),
					})
				} finally {
					fill.blur()
					plant.remove()
				}
			}
			expect(readings).toEqual([
				{ focused: false, buttons: ['sign-in'], headings: [] },
				{ focused: true, buttons: ['sign-in', 'sizer'], headings: ['sizer'] },
			])
		} finally {
			plant.remove()
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
})
