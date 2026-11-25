import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	pressKeys,
	readName,
	readPerception,
	readText,
	typeAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	COMPONENT_WAIT,
	applyPack,
	applyTheme,
	buildShowcase,
	collectBareFocus,
	collectBrowserOutlines,
	collectHeavyRings,
	destroyShowcase,
	enterPage,
	plantBrowserOutline,
	plantHeavyRing,
	readFocusRing,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

describe('Launch', () => {
	it('uses native contact constraints and lands Send and Cancel on their first unguarded press', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			const email = dialog.getByLabelText('Work email (required)', { exact: true })
			expect(email.element()).toHaveProperty('type', 'email')
			expect(email.element()).toHaveProperty('required', true)
			expect(dialog.getByLabelText('Name (required)', { exact: true }).element()).toHaveProperty(
				'required',
				true,
			)
			const presses: boolean[] = []
			dialog
				.element()
				.addEventListener('mousedown', (event) => presses.push(event.defaultPrevented))
			await email.fill('not-an-email')
			await dialog.getByRole('button', { name: 'Send', exact: true }).click()
			expect(presses).toEqual([false])
			expect(
				dialog
					.getByRole('region', { name: 'Check your request', exact: true })
					.getByRole('link')
					.elements()
					.map(readText),
			).toEqual(['Name: Enter a value for this field.', 'Work email: Enter a valid email address.'])
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await expect.element(dialog).not.toBeInTheDocument()
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await email.fill('dana@harborline.test')
			await email.fill('not-an-email')
			const count = presses.length
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			expect(presses.slice(count)).toEqual([false])
			await expect.element(dialog).not.toBeInTheDocument()
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('keeps one filled primary in each Launch action row and outlines secondary actions', async () => {
		try {
			await buildShowcase()
			await enterPage('Launch')
			const stage = requireValue(document.getElementById('launch'))
			for (const selector of ['[data-launch-hero]', '[data-launch-plans]', '.modal-footer']) {
				const row = requireValue(stage.querySelector(selector))
				expect(row.querySelectorAll('.btn-primary')).toHaveLength(1)
			}
			expect(stage.querySelectorAll('.btn-secondary')).toHaveLength(0)
			expect(stage.querySelectorAll('[data-launch-plans] .btn-outline-primary')).toHaveLength(2)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('matches the quote border to the pricing card border in dark mode', async () => {
		try {
			await buildShowcase()
			await enterPage('Launch')
			await applyTheme('dark')
			const quote = requireValue(
				document.querySelector('#launch-quotes .carousel-item.active > div'),
			)
			const card = requireValue(document.querySelector('[data-launch-plan="starter"]'))
			expect(getComputedStyle(quote).borderTopColor).toBe(getComputedStyle(card).borderTopColor)
		} finally {
			await applyTheme('light')
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('reprices the paid plans annually and restores monthly prices while Enterprise stays custom', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const pricing = page.getByRole('region', { name: 'Pricing', exact: true })
			const starter = requireValue(
				pricing
					.getByRole('heading', { name: 'Starter', exact: true })
					.element()
					.closest('[data-launch-plan]'),
			)
			const team = requireValue(
				pricing
					.getByRole('heading', { name: 'Team', exact: true })
					.element()
					.closest('[data-launch-plan]'),
			)
			const enterprise = requireValue(
				pricing
					.getByRole('heading', { name: 'Enterprise', exact: true })
					.element()
					.closest('[data-launch-plan]'),
			)
			const control = readText(enterprise)
			await page
				.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
				.click()
			expect(readText(starter)).toContain('$24')
			expect(readText(team)).toContain('$66')
			expect(readText(pricing.element())).toContain(
				'Prices rounded to the nearest dollar per month, billed annually: Starter $290 a year and Team $790 a year.',
			)
			expect(readText(enterprise)).toBe(control)
			expect(
				page
					.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
					.element(),
			).toHaveProperty('checked', true)
			await page
				.getByRole('switch', { name: 'Bill annually (two months free)', exact: true })
				.click()
			expect(readText(starter)).toContain('$29')
			expect(readText(team)).toContain('$79')
			expect(readText(pricing.element())).toContain('Prices shown per month, billed monthly.')
			expect(readText(pricing.element())).not.toContain('billed annually:')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('gives every hero and Pricing control a name of its own that still starts with the words it shows', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const stage = requireValue(document.getElementById('launch'))
			const controls = [
				...stage.querySelectorAll(
					'[data-launch-hero] .btn, #launch-pricing a.btn, #launch-pricing button[data-bs-toggle="popover"], #launch-pricing [data-launch-contact]',
				),
			]
			const names = controls.map((control) => readName(control))
			expect(names).toStrictEqual([
				'See plans',
				'Contact sales',
				'Choose Starter',
				'Terms for Starter',
				'Choose Team',
				'Terms for Team',
				'Contact sales for Enterprise',
				'Terms for Enterprise',
			])
			expect(new Set(names).size).toBe(names.length)
			// The name starts with the words the control shows, so a spoken command and a reader agree.
			const shown = controls.map((control) =>
				[...control.childNodes]
					.filter(
						(node) => !(node instanceof Element && node.classList.contains('visually-hidden')),
					)
					.map((node) => node.textContent)
					.join('')
					.trim(),
			)
			for (const [index, control] of controls.entries()) {
				expect(requireValue(shown[index])).not.toBe('')
				expect([
					readName(control),
					readName(control).startsWith(requireValue(shown[index])),
				]).toStrictEqual([readName(control), true])
			}
			// Control: the shown words alone repeat, so a name made of them would share one reading.
			expect(new Set(shown).size).toBeLessThan(shown.length)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('titles every Terms popover by plan and routes each Choose to Sign in', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const pricing = page.getByRole('region', { name: 'Pricing', exact: true })
			for (const title of ['Starter', 'Team', 'Enterprise']) {
				const card = page.elementLocator(
					requireValue(
						pricing
							.getByRole('heading', { name: title, exact: true })
							.element()
							.closest('[data-launch-plan]'),
					),
				)
				await card.getByRole('button', { name: `Terms for ${title}`, exact: true }).click()
				await expect
					.element(
						page.getByRole('tooltip').getByRole('heading', { name: `${title} terms`, exact: true }),
					)
					.toHaveTextContent(`${title} terms`)
				await waitForAnimations(page.getByRole('tooltip').element())
				expect(page.getByRole('tooltip').elements()).toHaveLength(1)
				await card.getByRole('button', { name: `Terms for ${title}`, exact: true }).click()
				await waitForCondition(
					'the terms close',
					() => page.getByRole('tooltip').elements().length === 0,
				)
			}
			for (const title of ['Starter', 'Team']) {
				const card = page.elementLocator(
					requireValue(
						pricing
							.getByRole('heading', { name: title, exact: true })
							.element()
							.closest('[data-launch-plan]'),
					),
				)
				await card.getByRole('link', { name: `Choose ${title}`, exact: true }).click()
				await waitForCondition(
					'Choose arrives at Sign in',
					() =>
						location.hash === '#sign-in' &&
						page.getByRole('button', { name: 'Fill', exact: true }).elements().length === 1,
				)
				expect(page.getByRole('region', { name: 'Pricing', exact: true }).elements()).toHaveLength(
					0,
				)
				await enterPage('Launch')
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('validates Contact sales, sends the request, and reopens an empty form from Enterprise', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			expect(readPerception('Check your request')).toContain('Enter a value for this field.')
			await expect
				.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
				.toHaveAttribute('aria-invalid', 'true')
			expect(dialog.getByRole('status').elements()).toHaveLength(0)
			await page.getByRole('textbox', { name: 'Name (required)', exact: true }).fill('Dana Ortiz')
			await page
				.getByRole('textbox', { name: 'Work email (required)', exact: true })
				.fill('dana@harborline.test')
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			await expect
				.element(dialog.getByRole('status'))
				.toHaveTextContent(
					'Thanks, Dana Ortiz. This sample keeps your request on this page; nobody will contact you.',
				)
			expect(dialog.getByRole('status').element().querySelector('svg')).not.toBeNull()
			expect(getComputedStyle(dialog.getByRole('status').element()).display).toBe('flex')
			expect(dialog.getByRole('button', { name: 'Send', exact: true }).elements()).toHaveLength(0)
			await dialog.getByRole('button', { name: 'Close', exact: true }).click()
			await waitForCondition(
				'the contact dialog closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
			await page.getByRole('button', { name: 'Contact sales for Enterprise', exact: true }).click()
			await expect
				.element(page.getByRole('textbox', { name: 'Name (required)', exact: true }))
				.toHaveValue('')
			await expect
				.element(page.getByRole('textbox', { name: 'Work email (required)', exact: true }))
				.toHaveValue('')
			await expect
				.element(page.getByRole('combobox', { name: 'Fleet size', exact: true }))
				.toHaveValue('small')
			expect(dialog.getByRole('status').elements()).toHaveLength(0)
			// A pointer press on Cancel while the empty Name field holds focus closes the dialog: the
			// press blurs the field, whose error would grow the dialog and move the footer under the
			// pointer before the click lands.
			await waitForCondition(
				'the reopened dialog focuses its Name field',
				() =>
					document.activeElement ===
					page.getByRole('textbox', { name: 'Name (required)', exact: true }).element(),
			)
			await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition(
				'the fresh contact dialog closes',
				() => page.getByRole('dialog').elements().length === 0,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('draws no ring on the confirmation that takes focus after a keyboard send, beside a planted browser outline and a planted heavy ring', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await typeAccessible('Name (required)', 'Dana Ortiz')
			await typeAccessible('Work email (required)', 'dana@harborline.test')
			await pressKeys('{Enter}')
			await waitForCondition(
				'the confirmation takes focus',
				() => {
					const status = dialog.getByRole('status').elements()[0]
					return status !== undefined && document.activeElement === status
				},
				COMPONENT_WAIT,
			)
			const sent = requireValue(dialog.getByRole('status').elements()[0])
			if (!(sent instanceof HTMLElement)) throw new Error('The confirmation is not an HTML element')
			expect(sent.matches(':focus-visible')).toBe(true)
			// The confirmation is a place that script focuses and a person never tabs to, so the reset
			// layer draws it no ring.
			const ring = readFocusRing(sent)
			expect(ring.style).toBe('none')
			expect(ring.shadow).toBe('none')
			expect(collectBrowserOutlines([ring])).toEqual([])
			expect(collectHeavyRings([ring])).toEqual([])
			// Control: under a planted heavy ring the same alert draws the heavy solid ring.
			const scope = requireValue(document.querySelector('[data-workbench]'))
			const release = plantHeavyRing(scope)
			try {
				expect(collectHeavyRings([readFocusRing(sent)])).toHaveLength(1)
			} finally {
				release()
			}
			// Control: under a planted browser outline it draws the browser's own outline.
			const releaseOutline = plantBrowserOutline(scope)
			try {
				expect(collectBrowserOutlines([readFocusRing(sent)])).toHaveLength(1)
			} finally {
				releaseOutline()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('shows focus on the quote controls without the heavy ring in light, dark, and One Half', async () => {
		try {
			await page.viewport(1280, 900)
			for (const look of CONTRAST_LOOKS) {
				await buildShowcase()
				await applyTheme(look.mode)
				await applyPack(look.pack)
				await enterPage('Launch')
				const controls = Array.from(document.querySelectorAll<HTMLElement>('#launch-quotes button'))
				expect(controls.map((control) => readName(control))).toEqual([
					'Quote 1',
					'Quote 2',
					'Quote 3',
					'Previous quote',
					'Next quote',
				])
				requireValue(controls[0]).focus({ preventScroll: true })
				await pressKeys('{Tab}')
				// The indicators draw the floor's outline and the arrows Bootstrap's button shadow.
				const readings = controls.map((control) => {
					control.focus({ preventScroll: true })
					return readFocusRing(control)
				})
				expect(collectBareFocus(readings), `${look.name}`).toEqual([])
				expect(collectBrowserOutlines(readings), `${look.name}`).toEqual([])
				expect(collectHeavyRings(readings), `${look.name}`).toEqual([])
				destroyShowcase()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
	it('lists one summary sentence per blank Contact sales field, ahead of the fields', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			await page.getByRole('button', { name: 'Contact sales', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Contact sales', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			const summary = dialog.getByRole('region', { name: 'Check your request', exact: true })
			expect(
				summary
					.getByRole('link')
					.elements()
					.map((entry) => readText(entry)),
			).toStrictEqual([
				'Name: Enter a value for this field.',
				'Work email: Enter a value for this field.',
			])
			const name = page.getByRole('textbox', { name: 'Name (required)', exact: true }).element()
			expect(summary.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
				name.getBoundingClientRect().top,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('opens Menu below lg and folds it after a link during its opening transition', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Launch')
			const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
			expect(navbar.getByRole('link', { name: 'Features', exact: true }).elements()).toHaveLength(0)
			await expect
				.element(navbar.getByRole('link', { name: 'Harborline Track', exact: true }))
				.toBeVisible()
			await navbar.getByRole('button', { name: 'Menu', exact: true }).click()
			await expect
				.element(navbar.getByRole('link', { name: 'Features', exact: true }))
				.toBeVisible()
			await expect
				.element(navbar.getByRole('button', { name: 'Menu', exact: true }))
				.toHaveAttribute('aria-expanded', 'true')
			await navbar.getByRole('link', { name: 'Features', exact: true }).click()
			await settleShowcaseScroll()
			expect(location.hash).toBe('#launch-features')
			await expect
				.element(navbar.getByRole('button', { name: 'Menu', exact: true }))
				.toHaveAttribute('aria-expanded', 'false')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('resolves every page link and reaches Pricing and Questions', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Launch')
			const screen = page
				.getByRole('region', { name: 'Launch Harborline Track', exact: true })
				.element()
			const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
			const links = page.elementLocator(screen).getByRole('link').elements()
			expect(links.length).toBeGreaterThan(0)
			for (const link of links) {
				const href = requireValue(link.getAttribute('href'))
				expect(href.startsWith('#')).toBe(true)
				expect(document.getElementById(href.slice(1)) !== null).toBe(true)
			}
			expect(document.getElementById('launch-missing')).toBeNull()
			await navbar.getByRole('link', { name: 'Pricing', exact: true }).click()
			await settleShowcaseScroll()
			expect(location.hash).toBe('#launch-pricing')
			await navbar.getByRole('link', { name: 'Questions', exact: true }).click()
			await settleShowcaseScroll()
			expect(location.hash).toBe('#launch-questions')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 900, role: 'link' as const, name: 'Sign in', text: true },
		{ width: 390, height: 844, role: 'button' as const, name: 'Menu', text: false },
	])(
		'aligns the brand and the $name control with the section content edges at $width × $height',
		async ({ width, height, role, name, text }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Launch')
				const navbar = page.getByRole('navigation', { name: 'Harborline Track', exact: true })
				const section = requireValue(document.getElementById('launch-features'))
				const bounds = section.getBoundingClientRect()
				const style = getComputedStyle(section)
				const brand = navbar.getByRole('link', { name: 'Harborline Track', exact: true }).element()
				const control = navbar.getByRole(role, { name, exact: true }).element()
				// The link is read by its text and the toggler by its box.
				const range = document.createRange()
				range.selectNodeContents(control)
				const right = (text ? range : control).getBoundingClientRect().right
				expect(
					Math.abs(
						brand.getBoundingClientRect().left -
							(bounds.left + Number.parseFloat(style.paddingLeft)),
					),
				).toBeLessThanOrEqual(1)
				expect(
					Math.abs(right - (bounds.right - Number.parseFloat(style.paddingRight))),
				).toBeLessThanOrEqual(1)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)
})
