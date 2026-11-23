import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	collectTabStops,
	matchesColor,
	pressKeys,
	readPerception,
	readStyle,
	readText,
	readToken,
	releaseTouch,
	tapTouch,
	traverseAccessible,
	typeAccessible,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import { VeneerRegistry, createVeneerTaggerPlugin, createBootstrapModalPlugin } from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	buildShowcase,
	clickContents,
	collectAncestors,
	destroyShowcase,
	enterPage,
	readBackgroundAlpha,
	readBarEdges,
	readHighlightText,
	readListboxOptions,
	readPanelReach,
	recordBlockSizes,
	resetShowcase,
} from '../../setupBrowser.js'

// The correspondents in `MAIL_MESSAGES` order, written out rather than derived, without the
// account's own `dana@harborline.test`.
const CONTACTS = Object.freeze([
	['Marta Nowak', 'marta@balticbroker.test'],
	['Elias Berg', 'desk@northsea.test'],
	['Gdańsk terminal', 'terminal@gdansk.test'],
	['Leah Chen', 'leah@northwind.test'],
	['Ravi Patel', 'ravi@harborline.test'],
	['Sofia Lind', 'sofia@balticreefer.test'],
	['Harbor Express desk', 'desk@harborexpress.test'],
] as const)
const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(() => resetShowcase(VIEWPORT))

describe('Mail', () => {
	it.each([320, 360, 390, 440])(
		'keeps phone mail actions aligned and recipient focus singular at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Mail')
			const folders = page
				.getByRole('button', { name: 'Folders', exact: true })
				.element()
				.getBoundingClientRect()
			const compose = page
				.getByRole('button', { name: 'Compose', exact: true })
				.element()
				.getBoundingClientRect()
			console.info('Phone Mail geometry', {
				width,
				folders: folders.toJSON(),
				compose: compose.toJSON(),
			})
			expect.soft(Math.abs(folders.top - compose.top)).toBeLessThanOrEqual(1)
			expect.soft(folders.height).toBe(compose.height)
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			await waitForAnimations(document.body)
			const input = requireValue(document.querySelector<HTMLInputElement>('#mail-compose-to'))
			await page.elementLocator(input).click()
			await pressKeys('{ArrowLeft}')
			await waitForFrame()
			await waitForAnimations(document.body)
			const field = requireValue(input.parentElement)
			expect(document.activeElement).toBe(input)
			expect(input.matches(':focus-visible')).toBe(true)
			console.info('Recipient focus', {
				outline: readStyle(input, 'outline-style'),
				shadow: readStyle(field, 'box-shadow'),
			})
			// One ring: the field draws Bootstrap's ring and focus border around the recipients, and the
			// input inside it draws no outline or shadow of its own.
			expect
				.soft([readStyle(input, 'outline-style'), readStyle(input, 'box-shadow')])
				.toStrictEqual(['none', 'none'])
			for (const theme of ['light', 'dark']) {
				document.documentElement.setAttribute('data-bs-theme', theme)
				// The field eases its shadow toward the mode's ring color, so it is read once it settles.
				await waitForAnimations(document.body)
				expect
					.soft(readStyle(field, 'box-shadow'), `${theme}`)
					.toBe(`${readToken(field, '--bs-focus-ring-color')} 0px 0px 0px 4px`)
				expect
					.soft(
						matchesColor(
							readStyle(field, 'border-top-color'),
							readToken(field, '--vn-form-focus-border'),
						),
						`${theme}`,
					)
					.toBe(true)
			}
		},
	)

	it('holds the Undo receipt through Compose and reader overlays with one persistent announcer', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Mail')
		const stack = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
		const announcer = requireValue(stack.querySelector('output'))
		expect(announcer.textContent).toBe('')
		await page
			.getByRole('region', { name: 'Inbox', exact: true })
			.getByRole('button')
			.nth(0)
			.click()
		await waitForAnimations(document.body)
		await page.getByRole('button', { name: 'Archive', exact: true }).click()
		await waitForAnimations(document.body)
		await waitForCondition(
			'the stack announces the archive',
			() => announcer.textContent === 'Message archived.',
		)
		const receipt = requireValue(stack.querySelector<HTMLElement>('[data-mail-toast]'))
		expect(receipt.matches('[aria-live], [role="status"], [role="alert"]')).toBe(false)
		expect(receipt.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForAnimations(document.body)
		expect(receipt.classList.contains('show')).toBe(true)
		// The container's z-1 keeps the receipt below Compose, so Compose answers a press over it.
		const point = receipt.getBoundingClientRect()
		const [x, y] = [point.left + point.width / 2, point.top + point.height / 2]
		expect(receipt.contains(document.elementFromPoint(x, y))).toBe(false)
		// Control: Bootstrap's own toast container layer lifts the receipt over the dialog.
		stack.classList.remove('z-1')
		expect(receipt.contains(document.elementFromPoint(x, y))).toBe(true)
		stack.classList.add('z-1')
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForAnimations(document.body)
		await page
			.getByRole('region', { name: 'Inbox', exact: true })
			.getByRole('button')
			.nth(0)
			.click()
		await waitForAnimations(document.body)
		expect(receipt.classList.contains('show')).toBe(true)
		await page.getByRole('button', { name: 'Close message', exact: true }).click()
		await waitForAnimations(document.body)
		await page.getByRole('button', { name: 'Undo', exact: true }).click()
		await waitForCondition(
			'the stack announces Undo',
			() => announcer.textContent === 'Message returned to Inbox.',
		)
		expect(stack.querySelectorAll('[data-mail-toast]')).toHaveLength(1)
		expect(receipt.isConnected).toBe(false)
		await page.getByRole('button', { name: 'Close notification', exact: true }).click()
		await waitForCondition(
			'dismissal removes the receipt',
			() => stack.querySelector('[data-mail-toast]') === null,
		)
		expect(announcer.isConnected).toBe(true)
	})

	it('uses authored autofocus and returns Compose to its opener or the folder heading', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterPage('Mail')
		const opener = page.getByRole('button', { name: 'Compose', exact: true })
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await opener.click()
		await waitForCondition(
			'Compose focuses its first field after opening',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		const to = page.getByRole('combobox', { name: 'To (required)', exact: true }).element()
		expect(to.hasAttribute('autofocus')).toBe(true)
		expect(document.activeElement).toBe(to)
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'Compose returns to its opener after closing',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(document.activeElement).toBe(opener.element())
		await opener.click()
		await waitForCondition(
			'Compose opens before its opener becomes unavailable',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		opener.element().setAttribute('disabled', '')
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'Compose returns to the fallback after closing',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(document.activeElement).toBe(document.querySelector('[data-mail-foldername]'))
	})

	it.each([390, 1280])(
		'uses named native validation and accepts the first footer press at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Mail')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			await waitForAnimations(document.body)
			const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
			const modal = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
			)
			await waitForCondition(
				'Compose finishes opening',
				() => modal.phase === 'shown',
				COMPONENT_WAIT,
			)
			const presses = createRecorder<readonly [MouseEvent]>()
			dialog.addEventListener('mousedown', presses.handler)
			const releases = createRecorder<readonly [boolean]>()
			dialog.addEventListener('pointerup', () =>
				releases.handler(
					dialog.querySelector('[name="to"]')?.classList.contains('is-invalid') ?? false,
				),
			)
			const to = requireValue(dialog.querySelector<HTMLSelectElement>('[name="to"]'))
			const input = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
			expect(to.type).toBe('select-multiple')
			expect(input.type).toBe('text')
			expect(to.required).toBe(true)
			expect(document.activeElement).toBe(input)
			expect(to.classList.contains('is-invalid')).toBe(false)
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			expect(releases.calls[0]).toEqual([false])
			expect(presses.calls.at(-1)?.[0].defaultPrevented).toBe(false)
			for (const name of ['to', 'subject', 'message']) {
				const feedback = requireValue(dialog.querySelector(`[data-mail-feedback="${name}"]`))
				expect(feedback.textContent).toBe('Complete this field.')
			}
			await typeAccessible('To (required)', 'invalid-address')
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			expect(dialog.querySelector('[data-mail-feedback="to"]')?.textContent).toBe(
				'"invalid-address": Enter an email address such as name@example.com.',
			)
			expect(document.activeElement).toBe(input)
			await typeAccessible('Subject (required)', ' ')
			// The changed draft arms Cancel on its first press, so the second press closes Compose.
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			expect(modal.phase).toBe('shown')
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
			await waitForCondition(
				'Cancel completes on its second press',
				() => modal.phase === 'hidden',
				COMPONENT_WAIT,
			)
			expect(presses.calls.at(-1)?.[0].defaultPrevented).toBe(false)
			expect(dialog.classList.contains('show')).toBe(false)
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			await waitForCondition('Compose opens again', () => modal.phase === 'shown', COMPONENT_WAIT)
			await typeAccessible('To (required)', 'harbor@client.test')
			await typeAccessible('Subject (required)', 'First press')
			await typeAccessible('Message (required)', 'The message is ready.')
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			await waitForAnimations(document.body)
			expect(dialog.classList.contains('show')).toBe(false)
			expect(document.querySelector('[data-mail-receipt]')?.textContent).toBe(
				'Saved to Sent. Nothing left this page.',
			)
		},
	)

	it('D7 centres the empty reader block', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterPage('Mail')
		const content = requireValue(document.querySelector('[data-mail-content]'))
		const empty = requireValue(content.firstElementChild)
		const reader = requireValue(
			document.querySelector('[data-mail-reader]'),
		).getBoundingClientRect()
		const block = empty.getBoundingClientRect()
		expect(
			Math.abs(block.top + block.height / 2 - reader.top - reader.height / 2),
		).toBeLessThanOrEqual(8)
		expect(getComputedStyle(empty).alignItems).toBe('center')
		expect(getComputedStyle(empty).justifyContent).toBe('center')
		expect(getComputedStyle(empty).textAlign).toBe('center')
		expect(empty.querySelector('h3')?.textContent).toBe('Select a message')
		expect(
			Math.abs(empty.getBoundingClientRect().height - content.getBoundingClientRect().height),
		).toBeLessThanOrEqual(1)
	})

	it('D7 matches Compose to the search field height with one grouped Clear', async () => {
		await buildShowcase()
		await enterPage('Mail')
		const search = page.getByRole('searchbox', { name: 'Search mail', exact: true }).element()
		const compose = page.getByRole('button', { name: 'Compose', exact: true }).element()
		expect(compose.getBoundingClientRect().height).toBe(search.getBoundingClientRect().height)
		expect(search.getAttribute('type')).toBe('search')
		expect(search.parentElement?.classList.contains('input-group')).toBe(true)
		expect(search.parentElement?.querySelectorAll('[data-mail-clear]')).toHaveLength(1)
	})

	it.each([390, 1280])('D3 keeps Mail panes out of nested scrollers at %s', async (width) => {
		await page.viewport(width, 800)
		await buildShowcase()
		await enterPage('Mail')
		const scroller = requireValue(document.querySelector<HTMLElement>('[data-mail-scroller]'))
		const window = requireValue(scroller.closest<HTMLElement>('.row'))
		const navigation = page.getByRole('navigation', { name: 'Folders', exact: true })
		for (const folder of ['Inbox', 'Flagged', 'Sent', 'Archive']) {
			if (width < 992) {
				await page.getByRole('button', { name: 'Folders', exact: true }).click()
				await waitForAnimations(document.body)
			}
			await navigation.getByRole('button', { name: new RegExp(`^${folder}`, 'u') }).click()
			await waitForAnimations(document.body)
			expect(
				width < 992
					? scroller.scrollHeight - scroller.clientHeight
					: Math.abs(window.getBoundingClientRect().height - 600),
			).toBeLessThanOrEqual(1)
			for (const pane of window.querySelectorAll<HTMLElement>('*')) {
				if (!pane.checkVisibility({ visibilityProperty: true })) continue
				if (
					!/auto|scroll/u.test(getComputedStyle(pane).overflowY) ||
					pane.scrollHeight <= pane.clientHeight
				)
					continue
				for (const ancestor of collectAncestors(pane, document.body)) {
					expect(
						/auto|scroll/u.test(getComputedStyle(ancestor).overflowY) &&
							ancestor.scrollHeight > ancestor.clientHeight,
					).toBe(false)
				}
			}
			const before = window.getBoundingClientRect().height
			const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
			await search.fill('absent-mail')
			expect(window.getBoundingClientRect().height === before).toBe(width >= 992)
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
		}
	})

	it('AF keeps Compose actions after the fields in a footer associated with the form', async () => {
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
		await expect.element(dialog).toBeVisible()
		await waitForAnimations(dialog.element())
		const form = dialog.getByRole('form', { name: 'Compose message', exact: true }).element()
		const send = dialog.getByRole('button', { name: 'Send', exact: true }).element()
		const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true }).element()
		const footer = requireValue(dialog.element().querySelector('.modal-footer'))
		expect([...footer.querySelectorAll('button')]).toEqual([cancel, send])
		expect(send).toHaveProperty('form', form)
		expect(send.getAttribute('form')).toBe(form.id)
		expect(form.contains(footer)).toBe(false)
		expect(footer.previousElementSibling?.classList.contains('modal-body')).toBe(true)
		expect(dialog.element().querySelector('.modal-dialog-scrollable')).not.toBeNull()
		expect(readText(dialog.element())).toContain(
			'Send saves this sample message to Sent on this page. Nothing leaves this page.',
		)
		await dialog.getByRole('textbox', { name: 'Message (required)', exact: true }).click()
		await dialog.getByRole('button', { name: 'Send', exact: true }).click()
		await expect.element(dialog.getByRole('region', { name: 'Check your message' })).toBeVisible()
		await dialog.getByRole('textbox', { name: 'Subject (required)', exact: true }).click()
		await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'Cancel closes Compose',
			() => dialog.elements().length === 0,
			COMPONENT_WAIT,
		)
	})

	it('hides reader actions until selection and filters the named query within each folder', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			const screen = page
				.getByRole('region', { name: 'Work through the dispatch inbox', exact: true })
				.element()
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
			expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
			expect(page.getByRole('button', { name: 'Copy', exact: true }).elements()).toHaveLength(0)
			expect(
				page.getByRole('button', { name: 'More actions', exact: true }).elements(),
			).toHaveLength(0)
			await expect
				.element(page.getByText('Sample attachment. There is no file to open.', { exact: true }))
				.not.toBeVisible()
			await expect.element(page.getByRole('button', { name: 'Compose', exact: true })).toBeVisible()
			const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
			expect(search.element().getAttribute('name')).toBe('query')
			await search.fill('customs')
			expect(readPerception('Search results')).toBe('1 of 6 messages in Inbox match “customs”.')
			await page.getByRole('region', { name: 'Inbox', exact: true }).getByRole('button').click()
			await expect.element(page.getByRole('button', { name: 'Reply', exact: true })).toBeVisible()
			expect(readPerception('Search results')).toBe('1 of 6 messages in Inbox match “customs”.')
			await search.fill('absent-mail')
			expect(readPerception('Search results')).toBe('No messages in Inbox match “absent-mail”.')
			expect(readText(screen)).toContain('Clear the search to see the folder.')
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 3 unread.')
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Sent', exact: true })
				.click()
			expect(readPerception('Search results')).toBe('1 message in Sent, 0 unread.')
			expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Flagged 1 unread', exact: true })
				.click()
			expect(readPerception('Search results')).toBe('2 messages in Flagged, 1 unread.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 800, overflows: true },
		{ width: 1280, height: 600, overflows: true },
		{ width: 992, height: 700, overflows: true },
		{ width: 390, height: 844, overflows: false },
	])(
		'holds Mail at one height from lg and lets its list flow below lg at $width × $height',
		async ({ width, height, overflows }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Mail')
				const drawn = width < 992
				const scroller = requireValue(document.querySelector<HTMLElement>('[data-mail-scroller]'))
				const empty = requireValue(document.querySelector<HTMLElement>('[data-mail-empty]'))
				const mailWindow = requireValue(scroller.closest<HTMLElement>('.row'))
				const section = requireValue(scroller.closest<HTMLElement>('section'))
				const frame = requireValue(mailWindow.closest<HTMLElement>('[data-workbench-frame]'))
				const folders = requireValue(document.getElementById('mail-folders'))
				const reader = requireValue(document.getElementById('mail-reader'))
				const readerScroller = reader
				const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
				const navigation = page.getByRole('navigation', { name: 'Folders', exact: true })
				// Sub-pixel layout rounds a fixed fraction of the viewport within half a pixel.
				const box = mailWindow.getBoundingClientRect()
				expect(
					drawn
						? scroller.scrollHeight - scroller.clientHeight
						: Math.abs(box.height - innerHeight * 0.75),
				).toBeLessThanOrEqual(1)
				// Below 992 the folders and the reader are fixed drawers whose columns lay out zero tall, and
				// the list fills the window; from 992 the three columns share the window's height.
				expect(
					[folders, reader].map((panel) => getComputedStyle(panel).position === 'fixed'),
				).toEqual([drawn, drawn])
				const columns = [
					requireValue(folders.parentElement),
					section,
					requireValue(reader.parentElement),
				]
				const heights = drawn ? [0, box.height, 0] : [box.height, box.height, box.height]
				for (const [index, column] of columns.entries()) {
					expect(column.getBoundingClientRect().height).toBeCloseTo(requireValue(heights[index]), 0)
				}
				expect(section.getBoundingClientRect().top).toBeCloseTo(box.top, 0)
				expect(scroller.scrollHeight > scroller.clientHeight).toBe(overflows)
				// The recording reports every size the frame and the list section take, so a change between
				// two awaited steps cannot pass unseen.
				const recording = recordBlockSizes([frame, section])
				await waitForFrame()
				await waitForFrame()
				const arrival = [...recording.sizes]
				expect(arrival).toHaveLength(2)
				expect(arrival[1]).toBe(Math.round(box.height))
				for (const title of ['Long routing note A', 'Long routing note B']) {
					await page.getByRole('button', { name: 'Compose', exact: true }).click()
					const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
					await expect.element(dialog).toBeVisible()
					await waitForAnimations(dialog.element())
					await page
						.getByRole('combobox', { name: 'To (required)', exact: true })
						.fill('harbor@client.test')
					await page.getByRole('textbox', { name: 'Subject (required)', exact: true }).fill(title)
					await page
						.getByRole('textbox', { name: 'Message (required)', exact: true })
						.fill(
							Array.from({ length: 30 }, (_, line) => `Routing line ${line + 1} of the note.`).join(
								'\n',
							),
						)
					await page.getByRole('button', { name: 'Send', exact: true }).click()
					await waitForCondition(
						'the sent compose closes',
						() => dialog.elements().length === 0,
						COMPONENT_WAIT,
					)
					await page.getByRole('button', { name: 'Close notification', exact: true }).click()
				}
				// A folder opens the list at its first message, and the active folder opens it there again.
				const offsets: number[] = []
				const visits = ['Flagged', 'Sent', 'Inbox', 'Inbox']
				for (const [visit, folder] of visits.entries()) {
					if ((visits[visit - 1] ?? 'Inbox') === 'Inbox' && overflows) {
						scroller.scrollTop = scroller.scrollHeight
						offsets.push(scroller.scrollTop)
					}
					if (drawn) {
						await page.getByRole('button', { name: 'Folders', exact: true }).click()
						await waitForAnimations(folders)
					}
					await navigation.getByRole('button', { name: new RegExp(`^${folder}`, 'u') }).click()
					if (drawn) await waitForAnimations(folders)
					expect(readPerception('Search results')).toContain(`in ${folder}`)
					expect(scroller.scrollTop).toBe(0)
				}
				if (overflows) {
					scroller.scrollTop = scroller.scrollHeight
					offsets.push(scroller.scrollTop)
				}
				await search.fill('e')
				expect(readPerception('Search results')).toContain('match “e”.')
				expect(scroller.scrollTop).toBe(0)
				await search.fill('absent-mail')
				expect(readPerception('Search results')).toBe('No messages in Inbox match “absent-mail”.')
				expect(empty.hidden).toBe(false)
				expect(scroller.contains(empty)).toBe(true)
				// The empty block is shorter than the list, so a planted block gives Clear an offset to
				// rewind. The block goes before the Clear button, which then sits at the end of the scrolled
				// list in view, because the click would scroll a button it must reveal back to the top.
				const plant = document.createElement('div')
				plant.className = 'svh-100'
				if (overflows) {
					empty.prepend(plant)
					scroller.scrollTop = scroller.scrollHeight
					offsets.push(scroller.scrollTop)
				}
				// Each scroll on an overflowing row left an offset, so each reset before it rewound a real one.
				expect(offsets.map((offset) => offset > 0)).toEqual(
					overflows ? [true, true, true, true] : [],
				)
				await page.getByRole('button', { name: 'Clear', exact: true }).click()
				expect(empty.hidden).toBe(true)
				expect(scroller.scrollTop).toBe(0)
				plant.remove()
				const inbox = page.getByRole('region', { name: 'Inbox', exact: true })
				await inbox.getByRole('button', { name: /Customs documents for Hamburg/u }).click()
				if (drawn) await waitForAnimations(reader)
				await page
					.elementLocator(requireValue(document.querySelector('button[data-mail-archive]')))
					.click()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message archived.' }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				await page.getByRole('button', { name: 'Undo', exact: true }).click()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message returned to Inbox.' }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				await page.getByRole('button', { name: 'Close notification', exact: true }).click()
				if (drawn) await waitForAnimations(reader)
				if (drawn) {
					await page.getByRole('button', { name: 'Folders', exact: true }).click()
					await waitForAnimations(folders)
				}
				await navigation.getByRole('button', { name: /^Archive/u }).click()
				if (drawn) await waitForAnimations(folders)
				expect(readPerception('Search results')).toBe('1 message in Archive, 0 unread.')
				await page.getByRole('region', { name: 'Archive', exact: true }).getByRole('button').click()
				if (drawn) await waitForAnimations(reader)
				await page.getByRole('button', { name: 'More actions', exact: true }).click()
				await page.getByRole('button', { name: 'Move to Inbox', exact: true }).click()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message moved to Inbox.' }),
					)
					.toBeVisible()
				if (drawn) await waitForAnimations(reader)
				expect(readPerception('Search results')).toBe('No messages in Archive.')
				await page.getByRole('button', { name: 'Close notification', exact: true }).click()
				if (drawn) {
					await page.getByRole('button', { name: 'Folders', exact: true }).click()
					await waitForAnimations(folders)
				}
				await navigation.getByRole('button', { name: /^Sent/u }).click()
				if (drawn) await waitForAnimations(folders)
				// Each reader scrolls inside its window, and another message opens it at its top.
				const sent = page.getByRole('region', { name: 'Sent', exact: true })
				await sent.getByRole('button', { name: /Long routing note A/u }).click()
				if (drawn) await waitForAnimations(reader)
				expect(readerScroller.scrollHeight).toBeGreaterThan(readerScroller.clientHeight)
				readerScroller.scrollTop = readerScroller.scrollHeight
				expect(readerScroller.scrollTop).toBeGreaterThan(0)
				if (drawn) {
					await page.getByRole('button', { name: 'Close message', exact: true }).click()
					await waitForAnimations(reader)
				}
				await sent.getByRole('button', { name: /Long routing note B/u }).click()
				if (drawn) await waitForAnimations(reader)
				expect(readerScroller.scrollHeight).toBeGreaterThan(readerScroller.clientHeight)
				expect(readerScroller.scrollTop).toBe(0)
				readerScroller.scrollTop = readerScroller.scrollHeight
				expect(readerScroller.scrollTop).toBeGreaterThan(0)
				await page.getByRole('button', { name: 'More actions', exact: true }).click()
				await page.getByRole('button', { name: 'Flag', exact: true }).click()
				expect(readPerception('Mail status')).toBe('Flagged.')
				expect(readerScroller.scrollTop).toBeGreaterThan(0)
				await page.getByRole('button', { name: 'More actions', exact: true }).click()
				await page.getByRole('button', { name: 'Mark as unread', exact: true }).click()
				expect(readPerception('Mail status')).toBe('Marked as unread.')
				expect(readerScroller.scrollTop).toBeGreaterThan(0)
				// The window held its arrival height through every step, and no step moved the list section.
				await waitForFrame()
				recording.disconnect()
				expect(recording.sizes.length > arrival.length).toBe(drawn)
				expect(recording.sizes.slice(0, arrival.length)).toEqual(arrival)
				// Control: without svh-lg-75 the frame follows the folder's message count.
				if (drawn) {
					await page.getByRole('button', { name: 'Close message', exact: true }).click()
					await waitForAnimations(reader)
				}
				mailWindow.classList.remove('svh-lg-75')
				const free: number[] = []
				for (const folder of ['Inbox', 'Sent']) {
					if (drawn) {
						await page.getByRole('button', { name: 'Folders', exact: true }).click()
						await waitForAnimations(folders)
					}
					await navigation.getByRole('button', { name: new RegExp(`^${folder}`, 'u') }).click()
					if (drawn) await waitForAnimations(folders)
					await waitForFrame()
					free.push(frame.getBoundingClientRect().height)
				}
				mailWindow.classList.add('svh-lg-75')
				expect(requireValue(free[1])).toBeLessThan(requireValue(free[0]))
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 },
	])(
		'aligns the Mail bar controls with the window columns within one pixel at $width × $height',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Mail')
			const wide = width >= 992
			const bar = requireValue(document.querySelector<HTMLElement>('[data-mail-bar]'))
			const heading = requireValue(document.querySelector<HTMLElement>('[data-mail-foldername]'))
			const results = requireValue(document.querySelector<HTMLElement>('[data-mail-results]'))
			const pill = requireValue(
				document.querySelector<HTMLElement>('[data-mail-folderlist] .nav-link'),
			)
			const body = requireValue(document.querySelector<HTMLElement>('[data-mail-body]'))
			const search = requireValue(bar.querySelector<HTMLElement>('[data-mail-search]'))
			// The window's content edges: the folders from lg and the list below it lead, and the reader
			// body's inset from lg and the list's below it trail.
			const lead = (wide ? pill : heading).getBoundingClientRect().left
			const trail = wide
				? body.getBoundingClientRect().right -
					Number.parseFloat(getComputedStyle(body).paddingRight)
				: results.getBoundingClientRect().right
			expect(
				Math.abs(search.getBoundingClientRect().left - heading.getBoundingClientRect().left),
			).toBeLessThanOrEqual(1)
			const [aligned, padded] = readBarEdges(bar, lead, trail)
			expect(Math.abs(aligned.lead)).toBeLessThanOrEqual(1)
			expect(Math.abs(aligned.trail)).toBeLessThanOrEqual(1)
			// Control: extra bar padding on both sides moves the controls inside the window's edges.
			expect(padded.lead).toBeGreaterThan(1)
			expect(padded.trail).toBeLessThan(-1)
		},
		120_000,
	)

	it('keeps the More actions menu whole and under the pointer while the reader is scrolled at 1280 × 600', async () => {
		await page.viewport(1280, 600)
		await buildShowcase()
		await enterPage('Mail')
		const reader = requireValue(document.getElementById('mail-reader'))
		await page
			.getByRole('region', { name: 'Inbox', exact: true })
			.getByRole('button', { name: /Customs documents for Hamburg/u })
			.click()
		// A planted block makes the reader overflow, so the trigger sits in a scrolled pane.
		requireValue(document.querySelector('[data-mail-content]'))
			.appendChild(document.createElement('div'))
			.classList.add('svh-100')
		reader.scrollTop = reader.scrollHeight
		expect(reader.scrollTop).toBeGreaterThan(0)
		await page.getByRole('button', { name: 'More actions', exact: true }).click()
		const menu = requireValue(document.querySelector<HTMLElement>('[data-mail-menu]'))
		await waitForCondition('the menu shows', () => menu.classList.contains('show'), COMPONENT_WAIT)
		expect(reader.scrollTop).toBeGreaterThan(0)
		// The engine places the panel fixed; the control sets it absolute inside the scroller, where it
		// reads clipped or out of reach.
		expect(readStyle(menu, 'position')).toBe('fixed')
		const reach: boolean[] = []
		for (const control of [false, true]) {
			if (control) menu.style.position = 'absolute'
			reach.push(readPanelReach(menu))
		}
		expect(reach).toEqual([true, false])
	})

	it('keeps the Mail list and reader out of the Tab order beside a planted scroller that takes focus', async () => {
		await page.viewport(1280, 600)
		await buildShowcase()
		const heading = await enterPage('Mail')
		const screen = requireValue(heading.closest<HTMLElement>('[data-workbench-screen]'))
		const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
		const planted = document.createElement('div')
		planted.className = 'overflow-y-auto svh-25'
		planted.appendChild(document.createElement('div')).className = 'svh-100'
		const scroller = requireValue(screen.querySelector<HTMLElement>('[data-mail-scroller]'))
		for (const query of ['', 'absent-mail']) {
			await search.fill(query)
			// Inbox's six messages overflow the list at this height, and the empty block does not.
			expect(scroller.scrollHeight > scroller.clientHeight).toBe(query === '')
			const stops = await collectTabStops(screen, heading)
			expect(stops.length).toBeGreaterThan(3)
			// A scroller with focusable children and no tabindex is no stop of its own.
			expect(
				stops.filter(
					(stop) =>
						getComputedStyle(stop).overflowY !== 'visible' &&
						stop.scrollHeight > stop.clientHeight &&
						!stop.hasAttribute('tabindex'),
				),
			).toEqual([])
		}
		// Control: a planted overflowing box with no focusable child takes focus.
		screen.append(planted)
		const reached = await collectTabStops(screen, heading)
		planted.remove()
		expect(reached).toContain(planted)
	})

	it('copies beside the tracking row and files a message with Archive and Undo', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			await page
				.getByRole('region', { name: 'Inbox', exact: true })
				.getByRole('button')
				.nth(0)
				.click()
			const copy = page.getByRole('button', { name: 'Copy', exact: true })
			const output = requireValue(copy.element().nextElementSibling)
			expect(output).toBeInstanceOf(HTMLOutputElement)
			expect(copy.element().id).toBe('mail-copy-tracking')
			expect(output.getAttribute('for')).toBe(copy.element().id)
			expect(output.getAttribute('aria-live')).toBe('polite')
			expect(readText(output)).toBe('')
			const button = copy.element()
			await copy.click()
			await waitForCondition(
				'Mail copy reports beside its button',
				() => readText(output) === 'Copied',
			)
			// The button names the copy itself in the success paint of its outline.
			expect(button.textContent).toBe('Copied')
			expect(button.classList.contains('btn-outline-success')).toBe(true)
			expect(button.hasAttribute('data-vn-copied')).toBe(true)
			expect(
				page.getByRole('status', { name: 'Mail status', exact: true }).element().textContent,
			).toBe('')
			await page.getByRole('button', { name: 'Archive', exact: true }).nth(1).click()
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Message archived.' }),
				)
				.toBeVisible()
			const toast = requireValue(document.querySelector<HTMLElement>('[data-mail-toast]'))
			expect(toast.classList.contains('show')).toBe(true)
			// The fixed toast lies over the footer, so its surface paints opaque.
			expect(readBackgroundAlpha(toast)).toBe(1)
			// Control: without the page's `bg-body`, Bootstrap's toast surface lets the page show through.
			toast.classList.remove('bg-body')
			expect(readBackgroundAlpha(toast)).toBeLessThan(1)
			toast.classList.add('bg-body')
			expect(readPerception('Search results')).toBe('5 messages in Inbox, 2 unread.')
			await expect
				.element(page.getByRole('heading', { name: 'Revised Rotterdam arrival', exact: true }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Message returned to Inbox.' }),
				)
				.toBeVisible()
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 2 unread.')
			expect(page.getByRole('button', { name: 'Undo', exact: true }).elements()).toHaveLength(0)
			await expect
				.element(page.getByRole('heading', { name: 'Customs documents for Hamburg', exact: true }))
				.toBeVisible()
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('replaces the Undo receipt with the next receipt, so one toast holds the latest', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			const stack = requireValue(document.querySelector<HTMLElement>('[data-mail-notifications]'))
			const archived = page
				.getByRole('group', { name: 'Mail notification' })
				.filter({ hasText: 'Message archived.' })
			await page
				.getByRole('region', { name: 'Inbox', exact: true })
				.getByRole('button')
				.nth(0)
				.click()
			await page.getByRole('button', { name: 'Archive', exact: true }).nth(1).click()
			await expect.element(archived).toBeVisible()
			const first = requireValue(stack.querySelector<HTMLElement>('[data-mail-toast]'))
			// Control: the first receipt is live and offers Undo until the next receipt arrives.
			expect(first.isConnected).toBe(true)
			expect(page.getByRole('button', { name: 'Undo', exact: true }).elements()).toHaveLength(1)
			await expect
				.element(page.getByRole('heading', { name: 'Revised Rotterdam arrival', exact: true }))
				.toBeVisible()
			await page.getByRole('button', { name: 'Archive', exact: true }).nth(1).click()
			await waitForCondition(
				'the next receipt replaces the first',
				() => !first.isConnected && stack.querySelector('[data-mail-toast]') !== null,
			)
			await expect.element(archived).toBeVisible()
			expect(stack.querySelectorAll('[data-mail-toast]')).toHaveLength(1)
			expect(page.getByRole('button', { name: 'Undo', exact: true }).elements()).toHaveLength(1)
			expect(readPerception('Search results')).toMatch(/^4 messages in Inbox, /u)
			// Undo belongs to the latest receipt, so it returns only the second message.
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Message returned to Inbox.' }),
				)
				.toBeVisible()
			expect(readPerception('Search results')).toMatch(/^5 messages in Inbox, /u)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		['{Enter}', 'Close notification'],
		['{Escape}', 'Undo'],
	])(
		'returns focus to where it entered the stack when %s on %s closes the Undo receipt, never to the body',
		async (key, control) => {
			try {
				await page.viewport(1280, 900)
				await buildShowcase()
				await enterPage('Mail')
				const stack = page.getByRole('region', { name: 'Notifications', exact: true }).element()
				await page
					.getByRole('region', { name: 'Inbox', exact: true })
					.getByRole('button')
					.nth(0)
					.click()
				await page.getByRole('button', { name: 'Archive', exact: true }).nth(1).click()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message archived.' }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				const lifetime = new AbortController()
				const entries = createRecorder<readonly [EventTarget | null]>()
				const readings = createRecorder<readonly [string, Element | null]>()
				stack.addEventListener(
					'focusin',
					(event) => {
						if (!(event instanceof FocusEvent)) return
						if (!(event.relatedTarget instanceof Node && stack.contains(event.relatedTarget)))
							entries.handler(event.relatedTarget)
					},
					{ signal: lifetime.signal },
				)
				stack.addEventListener(
					'release.vn.toaster',
					() => {
						readings.handler('release', document.activeElement)
						requestAnimationFrame(() => readings.handler('frame', document.activeElement))
					},
					{ signal: lifetime.signal },
				)
				try {
					await traverseAccessible(control)
					await pressKeys(key)
					await waitForCondition(
						'the receipt releases and a frame passes',
						() => readings.count === 2,
						COMPONENT_WAIT,
					)
					const origin = requireValue(entries.calls[0])[0]
					console.info('Undo receipt hand-off', {
						key,
						origin: origin instanceof HTMLElement ? origin.outerHTML.slice(0, 160) : origin,
					})
					expect(entries.count).toBe(1)
					expect(origin).toBeInstanceOf(HTMLElement)
					expect(origin).not.toBe(document.body)
					expect(
						readings.calls.map(([moment, element]) => [moment, element === origin]),
					).toStrictEqual([
						['release', true],
						['frame', true],
					])
					expect(stack.querySelector('[data-mail-toast]')).toBeNull()
				} finally {
					lifetime.abort()
				}
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)

	it('replaces the Undo receipt that Enter presses through renderer removal, with no release, and Mail returns focus to the restored message', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			const stack = page.getByRole('region', { name: 'Notifications', exact: true }).element()
			await page
				.getByRole('region', { name: 'Inbox', exact: true })
				.getByRole('button')
				.nth(0)
				.click()
			await page.getByRole('button', { name: 'Archive', exact: true }).nth(1).click()
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Message archived.' }),
				)
				.toBeVisible()
			await waitForAnimations(document.body)
			const receipt = requireValue(stack.querySelector<HTMLElement>('[data-mail-toast]'))
			const lifetime = new AbortController()
			const releases = createRecorder<readonly [Event]>()
			stack.addEventListener('release.vn.toaster', releases.handler, { signal: lifetime.signal })
			try {
				await traverseAccessible('Undo')
				await pressKeys('{Enter}')
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message returned to Inbox.' }),
					)
					.toBeVisible()
				await waitForFrame()
				// Mail removes the replaced receipt itself, so the stack sees a renderer removal and
				// hands nothing off; Mail's own return places focus.
				expect(receipt.isConnected).toBe(false)
				expect(releases.count).toBe(0)
				const focused = document.activeElement
				expect(focused).not.toBe(document.body)
				expect(
					page.getByRole('region', { name: 'Inbox', exact: true }).element().contains(focused),
				).toBe(true)
				expect(focused?.textContent).toContain('Customs documents for Hamburg')
			} finally {
				lifetime.abort()
			}
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('flags, unflags, marks unread, and moves an archived message through More actions', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			await page
				.getByRole('region', { name: 'Inbox', exact: true })
				.getByRole('button')
				.nth(0)
				.click()
			await page.getByRole('button', { name: 'More actions', exact: true }).click()
			await page.getByRole('button', { name: 'Flag', exact: true }).click()
			expect(readPerception('Mail status')).toBe('Flagged.')
			await page.getByRole('button', { name: 'More actions', exact: true }).click()
			await page.getByRole('button', { name: 'Unflag', exact: true }).click()
			expect(readPerception('Mail status')).toBe('Flag removed.')
			await page.getByRole('button', { name: 'More actions', exact: true }).click()
			await page.getByRole('button', { name: 'Mark as unread', exact: true }).click()
			expect(readPerception('Mail status')).toBe('Marked as unread.')
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 4 unread.')
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Archive', exact: true })
				.click()
			expect(readPerception('Search results')).toBe('1 message in Archive, 0 unread.')
			await page.getByRole('region', { name: 'Archive', exact: true }).getByRole('button').click()
			await page.getByRole('button', { name: 'More actions', exact: true }).click()
			await page.getByRole('button', { name: 'Move to Inbox', exact: true }).click()
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Message moved to Inbox.' }),
				)
				.toBeVisible()
			expect(readPerception('Search results')).toBe('No messages in Archive.')
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Sent', exact: true })
				.click()
			expect(readPerception('Search results')).toBe('1 message in Sent, 0 unread.')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('prefills Reply, clears Cancel, validates all required fields, and sends a fresh message', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			await page
				.getByRole('searchbox', { name: 'Search mail', exact: true })
				.fill('Tracking for our delivery')
			await page.getByRole('region', { name: 'Inbox', exact: true }).getByRole('button').click()
			await page.getByRole('button', { name: 'Reply', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			const recipients = requireValue(
				dialog.element().querySelector<HTMLSelectElement>('[name="to"]'),
			)
			expect([...recipients.selectedOptions].map((option) => option.value)).toEqual([
				'leah@northwind.test',
			])
			await expect
				.element(page.getByRole('combobox', { name: 'To (required)', exact: true }))
				.toHaveValue('')
			await expect
				.element(page.getByRole('button', { name: 'Remove leah@northwind.test', exact: true }))
				.toBeVisible()
			await expect
				.element(page.getByRole('textbox', { name: 'Subject (required)', exact: true }))
				.toHaveValue('Re: Tracking for our delivery')
			// The dialog's trap moves focus after its shown transition, a task the animation wait can precede under load.
			await expect
				.element(page.getByRole('combobox', { name: 'To (required)', exact: true }))
				.toHaveFocus()
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForCondition('the reply closes', () => dialog.elements().length === 0)
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			expect(recipients.selectedOptions).toHaveLength(0)
			await expect
				.element(page.getByRole('combobox', { name: 'To (required)', exact: true }))
				.toHaveValue('')
			await expect
				.element(page.getByRole('textbox', { name: 'Subject (required)', exact: true }))
				.toHaveValue('')
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			expect(readPerception('Check your message')).toContain('To: Complete this field.')
			expect(readPerception('Check your message')).toContain('Subject: Complete this field.')
			expect(readPerception('Check your message')).toContain('Message: Complete this field.')
			// The binding maps the native select to the presenting input, so the summary reaches it.
			const summary = page.getByRole('link', { name: 'To: Complete this field.', exact: true })
			expect(summary.element().getAttribute('href')).toBe('#mail-compose-to')
			// Control: the Subject entry moves focus away from the To field.
			await page.getByRole('link', { name: 'Subject: Complete this field.', exact: true }).click()
			expect(document.activeElement).toBe(
				page.getByRole('textbox', { name: 'Subject (required)', exact: true }).element(),
			)
			await summary.click()
			expect(document.activeElement).toBe(
				page.getByRole('combobox', { name: 'To (required)', exact: true }).element(),
			)
			await page
				.getByRole('combobox', { name: 'To (required)', exact: true })
				.fill('harbor@client.test')
			await page
				.getByRole('textbox', { name: 'Subject (required)', exact: true })
				.fill('Departure confirmed')
			await page
				.getByRole('textbox', { name: 'Message (required)', exact: true })
				.fill('The shipment leaves this afternoon.')
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			await waitForCondition('the sent compose closes', () => dialog.elements().length === 0)
			await expect
				.element(
					page
						.getByRole('group', { name: 'Mail notification' })
						.filter({ hasText: 'Saved to Sent. Nothing left this page.' }),
				)
				.toBeVisible()
			await page.getByRole('searchbox', { name: 'Search mail', exact: true }).fill('')
			await page
				.getByRole('navigation', { name: 'Folders', exact: true })
				.getByRole('button', { name: 'Sent', exact: true })
				.click()
			expect(readPerception('Search results')).toBe('2 messages in Sent, 0 unread.')
			await expect
				.element(
					page
						.getByRole('region', { name: 'Sent', exact: true })
						.getByRole('button', { name: /Antwerp delivery confirmed/u }),
				)
				.toBeVisible()
			await expect
				.element(
					page
						.getByRole('region', { name: 'Sent', exact: true })
						.getByRole('button', { name: /Departure confirmed/u }),
				)
				.toBeVisible()
			expect(
				page.getByRole('region', { name: 'Sent', exact: true }).getByRole('button').elements(),
			).toHaveLength(2)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('returns the reader to its empty state when a search leaves out the opened message, and keeps the message while it still matches', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Mail')
			const search = page.getByRole('searchbox', { name: 'Search mail', exact: true })
			await page
				.getByRole('region', { name: 'Inbox', exact: true })
				.getByRole('button', { name: /Customs documents for Hamburg/u })
				.click()
			const heading = page.getByRole('heading', {
				name: 'Customs documents for Hamburg',
				exact: true,
			})
			await expect.element(heading).toBeVisible()
			await page.getByRole('button', { name: 'More actions', exact: true }).click()
			await page.getByRole('button', { name: 'Flag', exact: true }).click()
			expect(readPerception('Mail status')).toBe('Flagged.')
			// A search that still matches the opened message keeps it open and keeps what the reader said.
			await search.fill('hamburg')
			expect(readPerception('Search results')).toBe('1 of 6 messages in Inbox match “hamburg”.')
			await expect.element(heading).toBeVisible()
			await expect.element(page.getByRole('button', { name: 'Reply', exact: true })).toBeVisible()
			expect(readPerception('Mail status')).toBe('Flagged.')
			// A search that leaves it out leaves the reader with no message the list does not hold.
			await search.fill('absent-mail')
			expect(readPerception('Search results')).toBe('No messages in Inbox match “absent-mail”.')
			await expect
				.element(page.getByText('Choose a message to read it here.', { exact: true }))
				.toBeVisible()
			expect(
				page.getByRole('heading', { name: 'Customs documents for Hamburg' }).elements(),
			).toHaveLength(0)
			expect(page.getByRole('button', { name: 'Reply', exact: true }).elements()).toHaveLength(0)
			expect(
				page.getByRole('button', { name: 'More actions', exact: true }).elements(),
			).toHaveLength(0)
			expect(
				requireValue(document.querySelector<HTMLOutputElement>('[data-mail-status]')).value,
			).toBe('')
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			expect(readPerception('Search results')).toBe('6 messages in Inbox, 3 unread.')
			await expect
				.element(page.getByText('Choose a message to read it here.', { exact: true }))
				.toBeVisible()
			expect(document.querySelectorAll('[data-mail-message][aria-current]')).toHaveLength(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 900, unread: 2, shown: true },
		{ width: 390, height: 844, unread: 3, shown: false },
	])(
		'marks the neighbour that Archive selects read only where the reader shows it at $width × $height',
		async ({ width, height, unread, shown }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Mail')
				const reader = requireValue(document.getElementById('mail-reader'))
				await page
					.getByRole('region', { name: 'Inbox', exact: true })
					.getByRole('button', { name: /Customs documents for Hamburg/u })
					.click()
				if (!shown) await waitForAnimations(reader)
				expect(readPerception('Search results')).toBe('6 messages in Inbox, 3 unread.')
				await page
					.elementLocator(requireValue(document.querySelector('button[data-mail-archive]')))
					.click()
				await expect
					.element(
						page
							.getByRole('group', { name: 'Mail notification' })
							.filter({ hasText: 'Message archived.' }),
					)
					.toBeVisible()
				await waitForAnimations(document.body)
				// The neighbour is selected either way, and its row stays unread until a reader shows it.
				const neighbour = requireValue(document.querySelector('[data-mail-message][aria-current]'))
				expect(neighbour.textContent).toContain('Revised Rotterdam arrival')
				expect(neighbour.textContent.includes('Unread.')).toBe(!shown)
				expect(readPerception('Search results')).toBe(`5 messages in Inbox, ${unread} unread.`)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)
})

describe('Mail compose recipient', () => {
	it('validates every free-text recipient and sends the complete open list', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForAnimations(document.body)
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition(
			'Compose is shown for recipients',
			() => modal.phase === 'shown',
			COMPONENT_WAIT,
		)
		const control = requireValue(dialog.querySelector<HTMLSelectElement>('select[name="to"]'))
		expect(control.multiple).toBe(true)
		await typeAccessible('To (required)', 'bad-first')
		await pressKeys('{Enter}')
		await pressKeys('bad-second{Enter}')
		await typeAccessible('Subject (required)', 'Open recipient list')
		await typeAccessible('Message (required)', 'Every recipient receives this sample.')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		const feedback = requireValue(dialog.querySelector('[data-mail-feedback="to"]'))
		expect(feedback.textContent).toContain('bad-first')
		expect(feedback.textContent).toContain('bad-second')
		expect(
			feedback.textContent.match(/Enter an email address such as name@example\.com\./gu),
		).toHaveLength(2)
		// Each failed value is named once; the sentence count above shows the reading counts repeats.
		expect(feedback.textContent.match(/bad-first/gu)).toHaveLength(1)
		expect(feedback.textContent.match(/bad-second/gu)).toHaveLength(1)
		await page.getByRole('button', { name: 'Remove bad-first', exact: true }).click()
		await page.getByRole('button', { name: 'Remove bad-second', exact: true }).click()
		await typeAccessible('To (required)', 'harbor@newclient.test')
		await pressKeys('{Enter}')
		await pressKeys('second@newclient.test{Enter}')
		expect(Array.from(control.selectedOptions, (option) => option.value)).toEqual([
			'harbor@newclient.test',
			'second@newclient.test',
		])
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await waitForCondition(
			'the multi-recipient message closes',
			() => !dialog.classList.contains('show'),
		)
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		await page.getByRole('button', { name: /Open recipient list/u }).click()
		expect(document.querySelector('[data-mail-content]')?.textContent).toContain(
			'To harbor@newclient.test, second@newclient.test',
		)
		await page.getByRole('button', { name: 'Reply', exact: true }).click()
		await waitForAnimations(document.body)
		expect(Array.from(control.selectedOptions, (option) => option.value)).toEqual([
			'harbor@newclient.test',
			'second@newclient.test',
		])
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForAnimations(document.body)
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForAnimations(document.body)
		expect(control.selectedOptions).toHaveLength(0)
		expect(dialog.querySelectorAll('[data-vn-tokens] li')).toHaveLength(0)
	})

	it('renders one option per distinct correspondent in message order and leaves out the account', async () => {
		await buildShowcase()
		const listbox = requireValue(document.querySelector<HTMLElement>('[data-mail-contacts]'))
		const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]
		expect(options.map((option) => option.dataset.vnValue)).toStrictEqual(
			CONTACTS.map(([, email]) => email),
		)
		expect(options.map((option) => option.dataset.vnLabel)).toStrictEqual(
			CONTACTS.map(([name]) => name),
		)
		expect(options.map((option) => option.querySelector('span')?.textContent)).toStrictEqual(
			CONTACTS.map(([, email]) => email),
		)
		expect(options.map((option) => option.className)).toStrictEqual(
			CONTACTS.map(() => 'dropdown-item'),
		)
		expect(options.map((option) => option.querySelector('span')?.className)).toStrictEqual(
			CONTACTS.map(() => 'd-block small'),
		)
		expect(listbox.textContent).not.toContain('dana@harborline.test')
		expect(listbox.querySelector('[data-vn-empty]')).toBeNull()
		const host = requireValue(listbox.closest<HTMLElement>('[data-vn-tagger]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		expect(
			['autocomplete', 'autocapitalize', 'spellcheck', 'enterkeyhint', 'inputmode'].map((name) =>
				input.getAttribute(name),
			),
		).toStrictEqual(['off', 'none', 'false', 'enter', 'email'])
		expect(input.getAttribute('role')).toBe('combobox')
		expect(host.parentElement?.querySelector('[data-mail-feedback="to"]')).not.toBeNull()
		expect(
			host.contains(host.parentElement?.querySelector('[data-mail-feedback="to"]') ?? null),
		).toBe(false)
	})

	it('suggests contacts as you type, folds Gdańsk, and counts what matches', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const status = requireValue(
			dialog.querySelector<HTMLOutputElement>('[data-mail-recipient] + output[data-vn-status]'),
		)
		expect(frame.matches(':popover-open')).toBe(false)
		expect(status.value).toBe('')
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Marta Nowak marta@balticbroker.test'])
		await waitForCondition(
			'one contact is counted',
			() => status.value === '1 contact',
			COMPONENT_WAIT,
		)
		await typeAccessible('To (required)', 'gdansk')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk terminal terminal@gdansk.test'])
		// The painted range is the accented spelling, so the plain query reached it through folding.
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Gdańsk'])
		await typeAccessible('To (required)', 'desk')
		expect(readListboxOptions(listbox)).toStrictEqual([
			'Elias Berg desk@northsea.test',
			'Harbor Express desk desk@harborexpress.test',
		])
		await waitForCondition(
			'two contacts are counted',
			() => status.value === '2 contacts',
			COMPONENT_WAIT,
		)
		// Case folds, and every word matches in any order.
		await typeAccessible('To (required)', 'NOWAK marta')
		expect(readListboxOptions(listbox)).toStrictEqual(['Marta Nowak marta@balticbroker.test'])
		// Control: each word matches a contact alone, and no contact holds both.
		await typeAccessible('To (required)', 'nowak elias')
		expect(readListboxOptions(listbox)).toStrictEqual([])
		// Both Ravi's and the account's address hold the domain, and only Ravi's is a contact.
		await typeAccessible('To (required)', 'harborline')
		expect(readListboxOptions(listbox)).toStrictEqual(['Ravi Patel ravi@harborline.test'])
		await typeAccessible('To (required)', 'zzz')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(readListboxOptions(listbox)).toStrictEqual([])
		await waitForCondition(
			'no contact is counted',
			() => status.value === 'No matching contacts',
			COMPONENT_WAIT,
		)
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual([])
	})

	it('commits the picked address into the draft the form validates and sends it', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		const feedback = requireValue(dialog.querySelector<HTMLElement>('[data-mail-feedback="to"]'))
		// Control: text no contact completes is not an address, and the draft refuses it.
		await typeAccessible('To (required)', 'marta')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(feedback.textContent).toContain('Enter an email address such as name@example.com.')
		expect(modal.phase).toBe('shown')
		await page.getByRole('button', { name: 'Remove marta', exact: true }).click()
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		await pressKeys('{ArrowDown}{Enter}')
		const recipients = requireValue(dialog.querySelector<HTMLSelectElement>('[name="to"]'))
		expect([...recipients.selectedOptions].map((option) => option.value)).toEqual([
			'marta@balticbroker.test',
		])
		expect(to.value).toBe('')
		await expect
			.element(page.getByRole('button', { name: 'Remove Marta Nowak', exact: true }))
			.toBeVisible()
		expect(frame.matches(':popover-open')).toBe(true)
		expect(to.getAttribute('aria-expanded')).toBe('true')
		expect(document.activeElement).toBe(to)
		expect(modal.phase).toBe('shown')
		await pressKeys('{Tab}')
		await typeAccessible('Subject (required)', 'Packing list for Hamburg')
		await typeAccessible('Message (required)', 'The signed list is attached.')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await waitForCondition(
			'compose closes after the send',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(feedback.textContent).toBe('')
		expect(requireValue(document.querySelector('[data-mail-receipt]')).textContent).toBe(
			'Saved to Sent. Nothing left this page.',
		)
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		await page.getByRole('button', { name: /Packing list for Hamburg/u }).click()
		expect(requireValue(document.querySelector('[data-mail-content]')).textContent).toContain(
			'To marta@balticbroker.test',
		)
	})

	it('sends a free-text address that matches no contact', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		// Control: the start of the address completes a contact, so the popup is able to open here.
		await typeAccessible('To (required)', 'harbor')
		expect(frame.matches(':popover-open')).toBe(true)
		await typeAccessible('To (required)', 'harbor@newclient.test')
		expect(to.value).toBe('harbor@newclient.test')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(readListboxOptions(requireValue(frame.querySelector('[role="listbox"]')))).toStrictEqual(
			[],
		)
		await typeAccessible('Subject (required)', 'Welcome to Harborline')
		await typeAccessible('Message (required)', 'Your first pickup is booked.')
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		await waitForCondition(
			'compose closes after the send',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		await page.getByRole('button', { name: 'Sent', exact: true }).click()
		await page.getByRole('button', { name: /Welcome to Harborline/u }).click()
		expect(requireValue(document.querySelector('[data-mail-content]')).textContent).toContain(
			'To harbor@newclient.test',
		)
	})

	it("commits a typed contact name as the contact's address on Enter and when focus leaves the To field", async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const recipients = requireValue(dialog.querySelector<HTMLSelectElement>('[name="to"]'))
		await typeAccessible('To (required)', 'marta nowak')
		await pressKeys('{Enter}')
		await expect
			.element(page.getByRole('button', { name: 'Remove Marta Nowak', exact: true }))
			.toBeVisible()
		expect(Array.from(recipients.selectedOptions, (option) => option.value)).toStrictEqual([
			'marta@balticbroker.test',
		])
		// The field keeps focus and is empty, so the next text is typed in place: a select-all and
		// deletion would take Backspace to the last chip.
		// Control: part of a name names no contact's label, so it commits as typed.
		await pressKeys('Ravi{Enter}')
		await pressKeys('Ravi Patel{Tab}')
		await expect
			.element(page.getByRole('button', { name: 'Remove Ravi Patel', exact: true }))
			.toBeVisible()
		expect(Array.from(recipients.selectedOptions, (option) => option.value)).toStrictEqual([
			'marta@balticbroker.test',
			'Ravi',
			'ravi@harborline.test',
		])
	})

	it('adds pasted recipients and commits the text left in the To field when focus leaves it', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const recipients = requireValue(dialog.querySelector<HTMLSelectElement>('[name="to"]'))
		expect(document.activeElement).toBe(to)
		expect(recipients.selectedOptions).toHaveLength(0)
		const clipboard = new DataTransfer()
		clipboard.setData('text/plain', 'harbor@newclient.test, second@newclient.test')
		to.dispatchEvent(
			new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
		)
		expect(Array.from(recipients.selectedOptions, (option) => option.value)).toStrictEqual([
			'harbor@newclient.test',
			'second@newclient.test',
		])
		expect(to.value).toBe('')
		await pressKeys('third@newclient.test')
		// Control: the typed address waits in the field while it keeps focus.
		expect(to.value).toBe('third@newclient.test')
		expect(recipients.selectedOptions).toHaveLength(2)
		await pressKeys('{Tab}')
		expect(document.activeElement).not.toBe(to)
		expect(Array.from(recipients.selectedOptions, (option) => option.value)).toStrictEqual([
			'harbor@newclient.test',
			'second@newclient.test',
			'third@newclient.test',
		])
		expect(to.value).toBe('')
	})

	it('keeps compose open on Escape from the suggestions and closes it on the next Escape', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		await pressKeys('{Escape}')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(modal.phase).toBe('shown')
		expect(document.activeElement).toBe(to)
		expect(to.value).toBe('ma')
		await pressKeys('{Escape}')
		await waitForCondition(
			'the second Escape closes compose',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
	})

	it('closes the suggestions on the form reset and on Cancel', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const form = requireValue(dialog.querySelector<HTMLFormElement>('form'))
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const frame = requireValue(
			dialog.querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
		)
		await typeAccessible('To (required)', 'ma')
		expect(frame.matches(':popover-open')).toBe(true)
		const status = requireValue(
			dialog.querySelector<HTMLOutputElement>('[data-mail-recipient] + output[data-vn-status]'),
		)
		await waitForCondition(
			'the recipient count is announced before reset',
			() => status.value === '1 contact',
		)
		// A reset with focus still in the field is the engine's own listener, not a focus change.
		form.reset()
		await waitForCondition('the native reset clears the token input', () => to.value === '')
		await waitForCondition('reset clears the recipient announcement', () => status.value === '')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(modal.phase).toBe('shown')
		expect(to.value).toBe('')
		expect(document.activeElement).toBe(to)
		await typeAccessible('To (required)', 'ravi')
		expect(frame.matches(':popover-open')).toBe(true)
		// Leaving the field commits the typed address, which changes the draft, so the first press of
		// Cancel arms it and the second closes Compose.
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await page.getByRole('button', { name: 'Confirm', exact: true }).click()
		await waitForCondition(
			'compose closes on Cancel',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(frame.matches(':popover-open')).toBe(false)
		expect(to.getAttribute('aria-expanded')).toBe('false')
		expect(to.value).toBe('')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		await waitForCondition('compose shows again', () => modal.phase === 'shown', COMPONENT_WAIT)
		expect(to.value).toBe('')
		expect(frame.matches(':popover-open')).toBe(false)
	})

	it('picks with one touch tap at 390 while the field keeps focus', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const to = requireValue(dialog.querySelector<HTMLInputElement>('#mail-compose-to'))
		const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const recipients = requireValue(host.querySelector<HTMLSelectElement>('[name="to"]'))
		const blurs = createRecorder<readonly [FocusEvent]>()
		to.addEventListener('blur', blurs.handler)
		try {
			await typeAccessible('To (required)', 'desk')
			expect(readListboxOptions(listbox)).toHaveLength(2)
			// The second option, so a tap that fell back to the first visible option fails.
			const visible = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
			const target = requireValue(visible[1])
			await tapTouch(target, COMPONENT_WAIT)
			await waitForCondition(
				'the first tap writes the address',
				() => recipients.selectedOptions[0]?.value === 'desk@harborexpress.test',
				COMPONENT_WAIT,
			)
			expect(to.value).toBe('')
			expect(frame.matches(':popover-open')).toBe(true)
			expect(document.activeElement).toBe(to)
			expect(blurs.count).toBe(0)
			expect(modal.phase).toBe('shown')
		} finally {
			await releaseTouch()
		}
	})

	it.each([1280, 390])(
		'opens the suggestions under the To field at its width at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await clickContents('Mail')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
			const modal = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
			)
			await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
			const host = requireValue(dialog.querySelector<HTMLElement>('[data-mail-recipient]'))
			const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
			await typeAccessible('To (required)', 'a')
			await waitForCondition(
				'the suggestions open',
				() => frame.matches(':popover-open'),
				COMPONENT_WAIT,
			)
			const field = host.getBoundingClientRect()
			const box = frame.getBoundingClientRect()
			expect(dialog.matches(':popover-open')).toBe(false)
			expect(dialog.getBoundingClientRect().width).toBeGreaterThan(box.width)
			const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
			const first = requireValue(options[0]).getBoundingClientRect()
			console.info(
				'Mail suggestions geometry',
				JSON.stringify({
					width,
					field: field.toJSON(),
					frame: box.toJSON(),
					count: options.length,
					first: first.toJSON(),
					scrolls: frame.scrollHeight > frame.clientHeight,
				}),
			)
			expect(box.width).toBe(field.width)
			expect(box.left).toBe(field.left)
			expect(box.top).toBeGreaterThan(field.bottom)
			expect(box.top - field.bottom).toBeLessThanOrEqual(4)
			expect(box.height).toBeLessThanOrEqual(256)
			expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
			expect(first.height).toBeGreaterThanOrEqual(width === 390 ? 44 : 32)
			expect(box.bottom).toBeLessThanOrEqual(innerHeight)
			// The popup rides the top layer above the dialog's scrolling body instead of clipping in it.
			expect(document.elementFromPoint(first.x + first.width / 2, first.y + first.height / 2)).toBe(
				options[0],
			)
		},
	)

	it.each([
		{ width: 1280, height: 800 },
		{ width: 1280, height: 720 },
		{ width: 390, height: 844 },
	])(
		'opens the suggestions under the To field after a refused Send, leaving the error summary and the label uncovered, at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Mail')
				await page.getByRole('button', { name: 'Compose', exact: true }).click()
				const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
				await expect.element(dialog).toBeVisible()
				await waitForAnimations(dialog.element())
				await page.getByRole('button', { name: 'Send', exact: true }).click()
				expect(readPerception('Check your message')).toContain('To: Complete this field.')
				await typeAccessible('To (required)', 'desk')
				const host = requireValue(
					dialog.element().querySelector<HTMLElement>('[data-mail-recipient]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				await waitForCondition(
					'the suggestions open',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				await waitForFrame()
				await waitForFrame()
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const summary = requireValue(
					dialog.element().querySelector<HTMLElement>('[data-mail-summary]'),
				).getBoundingClientRect()
				const label = requireValue(
					dialog.element().querySelector<HTMLElement>('label[for="mail-compose-recipients"]'),
				).getBoundingClientRect()
				// The list lies under the field and below the label and the summary, which stay readable.
				expect(box.top).toBeGreaterThanOrEqual(field.bottom)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.top).toBeGreaterThanOrEqual(label.bottom)
				expect(box.top).toBeGreaterThanOrEqual(summary.bottom)
				expect(box.bottom).toBeLessThanOrEqual(innerHeight)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
	)

	it('paints the suggestions border over its own surface where the open list lies over the invalid Subject field at 390 × 844', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Mail')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			const dialog = page.getByRole('dialog', { name: 'Compose message', exact: true })
			await expect.element(dialog).toBeVisible()
			await waitForAnimations(dialog.element())
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			await typeAccessible('To (required)', 'a')
			const frame = requireValue(
				dialog.element().querySelector<HTMLElement>('[data-mail-recipient] .dropdown-menu'),
			)
			await waitForCondition(
				'the suggestions open',
				() => frame.matches(':popover-open'),
				COMPONENT_WAIT,
			)
			await waitForFrame()
			await waitForFrame()
			const subject = page
				.getByRole('textbox', { name: 'Subject (required)', exact: true })
				.element()
			const box = frame.getBoundingClientRect()
			const field = subject.getBoundingClientRect()
			// The invalid Subject field lies under the list, so its red border meets the list's edge.
			expect(subject.classList.contains('is-invalid')).toBe(true)
			expect(field.top).toBeGreaterThanOrEqual(box.top)
			expect(field.bottom).toBeLessThanOrEqual(box.bottom)
			expect(Math.abs(field.right - box.right)).toBeLessThanOrEqual(1)
			expect(readStyle(frame, 'background-clip')).toBe('border-box')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([390, 1280])(
		'arms Cancel on a changed draft, names the discard in the footer, and discards on the second press at %s',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Mail')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
			const modal = requireValue(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
			)
			await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
			await typeAccessible('Subject (required)', 'Berth change')
			const cancel = page.getByRole('button', { name: 'Cancel', exact: true }).element()
			const resting = cancel.getBoundingClientRect()
			const send = page.getByRole('button', { name: 'Send', exact: true }).element()
			const beside = send.getBoundingClientRect()
			await page.getByRole('button', { name: 'Cancel', exact: true }).click()
			await waitForFrame()
			expect(modal.phase).toBe('shown')
			expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
			expect(document.activeElement).toBe(cancel)
			expect(readPerception('Compose status')).toBe(
				'Discard this message? Choose Confirm to discard it.',
			)
			// The warning takes the note's cell, so neither footer button moves under the pointer.
			expect(cancel.getBoundingClientRect().top).toBe(resting.top)
			expect(cancel.getBoundingClientRect().right).toBe(resting.right)
			expect(send.getBoundingClientRect().top).toBe(beside.top)
			await page.getByRole('button', { name: 'Confirm', exact: true }).click()
			await waitForCondition(
				'the second press discards and closes',
				() => modal.phase === 'hidden',
				COMPONENT_WAIT,
			)
			expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
			expect(dialog.querySelector('output[data-mail-warning]')?.textContent).toBe('')
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			await waitForCondition('compose opens again', () => modal.phase === 'shown', COMPONENT_WAIT)
			expect(
				page.getByRole('textbox', { name: 'Subject (required)', exact: true }).element(),
			).toHaveProperty('value', '')
		},
	)

	it('closes Compose on the first press of Cancel while the draft is unchanged', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		const cancel = page.getByRole('button', { name: 'Cancel', exact: true }).element()
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		await waitForCondition(
			'an unchanged draft closes at once',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
	})

	it('closes Compose on the first press of Cancel after a refused Send of an empty draft', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		await page.getByRole('button', { name: 'Send', exact: true }).click()
		expect(readPerception('Check your message')).toContain('Subject: Complete this field.')
		const cancel = page.getByRole('button', { name: 'Cancel', exact: true }).element()
		// The refused Send wrote empty answers, which lose nothing, so Cancel closes at once.
		await page.getByRole('button', { name: 'Cancel', exact: true }).click()
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
		await waitForCondition(
			'an empty draft closes at once',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
	})

	it('turns Close, Escape, and the backdrop into an arming press of Cancel while the draft is changed', async () => {
		await page.viewport(1280, 844)
		await buildShowcase()
		await enterPage('Mail')
		await page.getByRole('button', { name: 'Compose', exact: true }).click()
		const dialog = requireValue(document.querySelector<HTMLElement>('[data-mail-modal]'))
		const modal = requireValue(
			new VeneerRegistry(document).component(createBootstrapModalPlugin(), dialog),
		)
		await waitForCondition('compose shows', () => modal.phase === 'shown', COMPONENT_WAIT)
		await typeAccessible('Message (required)', 'The berth moved to 4B.')
		const cancel = page.getByRole('button', { name: 'Cancel', exact: true }).element()
		const message = page.getByRole('textbox', { name: 'Message (required)', exact: true })
		await page.getByRole('button', { name: 'Close compose', exact: true }).click()
		await waitForAnimations(document.body)
		expect(modal.phase).toBe('shown')
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(cancel)
		expect(readPerception('Compose status')).toBe(
			'Discard this message? Choose Confirm to discard it.',
		)
		// Escape on the armed Cancel disarms it and leaves the dialog open.
		await pressKeys('{Escape}')
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
		expect(modal.phase).toBe('shown')
		await message.click()
		await pressKeys('{Escape}')
		await waitForAnimations(document.body)
		expect(modal.phase).toBe('shown')
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(cancel)
		await message.click()
		expect(cancel.hasAttribute('data-vn-armed')).toBe(false)
		// The modal host outside its dialog box is the backdrop a pointer reaches.
		await page.elementLocator(dialog).click({ position: { x: 8, y: 8 } })
		await waitForAnimations(document.body)
		expect(modal.phase).toBe('shown')
		expect(cancel.hasAttribute('data-vn-armed')).toBe(true)
		expect(message.element()).toHaveProperty('value', 'The berth moved to 4B.')
		await page.getByRole('button', { name: 'Confirm', exact: true }).click()
		await waitForCondition(
			'the armed Cancel discards and closes',
			() => modal.phase === 'hidden',
			COMPONENT_WAIT,
		)
	})

	it('releases the field with the page', async () => {
		await buildShowcase()
		const host = requireValue(document.querySelector<HTMLElement>('[data-mail-recipient]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const field = requireValue(
			new VeneerRegistry(document).component(createVeneerTaggerPlugin(), host),
		)
		expect(field.destroyed).toBe(false)
		expect(input.getAttribute('role')).toBe('combobox')
		destroyShowcase()
		expect(field.destroyed).toBe(true)
		expect(input.hasAttribute('role')).toBe(false)
		expect(input.getAttribute('type')).toBe('text')
	})
})
