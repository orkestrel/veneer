import sheet from '../../../dist/src/bootstrap/index.css?raw'
import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	readContrast,
	readPerception,
	resolveAccessible,
} from '@orkestrel/test/browser'
import {
	Registry,
	createBootstrapPlugins,
	createVeneer,
	createModal,
	createToast,
	createToastPlugin,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { DIALOG_STATUS, TITLE } from '../../../app/browser/constants.js'
import { recipe } from '../../../app/browser/recipe.json'
import { parkShowcasePointer } from '../../setupBrowser.js'
import { Showcase } from '../../../app/browser/Showcase.js'

describe('Showcase', () => {
	it('destroys only its own toasts and preserves a toast registered by the engine first', async () => {
		const showcase = new Showcase(document)
		const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
		const registry = new Registry(document)
		let main: HTMLElement | undefined
		try {
			showcase.start()
			main = requireValue(document.querySelector('main'))
			const element = requireValue(document.getElementById('example-toast'))
			element.classList.add('show')
			await clickAccessible('button', 'Dismiss notification')
			const existing = requireValue(registry.component(createToastPlugin(), element))
			expect(existing.visible).toBe(false)
			await clickAccessible('button', 'Show notification')
			expect(registry.component(createToastPlugin(), element)).toBe(existing)
			expect(existing.visible).toBe(true)
			await clickAccessible('button', 'Show the upload toast')
			const owned = requireValue(
				registry.component(
					createToastPlugin(),
					requireValue(document.getElementById('toasts-live-toast')),
				),
			)
			await clickAccessible('button', 'Show the upload toast')
			showcase.destroy()
			expect(owned.destroyed).toBe(true)
			expect(existing.destroyed).toBe(false)
			document.body.append(main)
			await clickAccessible('button', 'Dismiss notification')
			expect(existing.visible).toBe(false)
			engine.destroy()
			expect(existing.destroyed).toBe(true)
		} finally {
			await parkShowcasePointer()
			engine.destroy()
			showcase.destroy()
			main?.remove()
		}
	})
	it('mounts the page under the Bootstrap face and the light color mode', () => {
		const showcase = new Showcase(document)
		try {
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			showcase.start()
			expect(document.title).toBe(TITLE)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			const style = requireValue(document.getElementById('veneer-bootstrap'))
			expect(style.parentElement).toBe(document.head)
			expect(style.textContent).toBe(sheet)
			expect(document.getElementById('veneer-tailwindcss')).toBeNull()
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Bootstrap only, light color mode')
			expect(
				Array.from(document.querySelectorAll('header button'), (button) => [
					button.textContent,
					button.getAttribute('aria-pressed'),
					button.classList.contains('active'),
				]),
			).toStrictEqual([
				['Bootstrap only', 'true', true],
				['Bootstrap with Tailwind', 'false', false],
				['Light', 'true', true],
				['Dark', 'false', false],
			])
		} finally {
			showcase.destroy()
		}
	})

	it('inserts the Tailwind compile directly before the Bootstrap sheet under the Tailwind face', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])

			await clickAccessible('button', 'Bootstrap with Tailwind')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss', 'veneer-bootstrap'])
			const tailwindcss = requireValue(document.getElementById('veneer-tailwindcss'))
			expect(tailwindcss.nextElementSibling?.id).toBe('veneer-bootstrap')
			expect(tailwindcss.textContent).toBe(recipe)
			expect(readPerception('Showcase state')).toBe('Bootstrap with Tailwind, light color mode')
			expect(
				Array.from(
					document.querySelectorAll('header button[aria-pressed="true"]'),
					(button) => button.textContent,
				),
			).toStrictEqual(['Bootstrap with Tailwind', 'Light'])

			await clickAccessible('button', 'Bootstrap with Tailwind')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss', 'veneer-bootstrap'])

			await clickAccessible('button', 'Bootstrap only')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
			expect(readPerception('Showcase state')).toBe('Bootstrap only, light color mode')

			await clickAccessible('button', 'Bootstrap only')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('writes the selected color mode to data-bs-theme on the root element', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Bootstrap only, dark color mode')
			expect(
				Array.from(
					document.querySelectorAll('header button[aria-pressed="true"]'),
					(button) => button.textContent,
				),
			).toStrictEqual(['Bootstrap only', 'Dark'])

			await clickAccessible('button', 'Bootstrap with Tailwind')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Bootstrap with Tailwind, dark color mode')

			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')

			await clickAccessible('button', 'Light')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(readPerception('Showcase state')).toBe('Bootstrap with Tailwind, light color mode')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('reads every header button at 4.5:1 or more, pressed or not, in both color modes', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const read = (): ReadonlyArray<readonly [string, string | null, boolean]> =>
				Array.from(document.querySelectorAll('header button'), (button) => [
					button.textContent,
					button.getAttribute('aria-pressed'),
					readContrast(button) >= 4.5,
				])
			expect(read()).toStrictEqual([
				['Bootstrap only', 'true', true],
				['Bootstrap with Tailwind', 'false', true],
				['Light', 'true', true],
				['Dark', 'false', true],
			])
			await clickAccessible('button', 'Dark')
			await clickAccessible('button', 'Bootstrap with Tailwind')
			// A Bootstrap button transitions its colors, so contrast is read after those transitions end.
			await waitForCondition('the header buttons finish their color transitions', () =>
				Array.from(document.querySelectorAll('header button')).every(
					(button) => button.getAnimations().length === 0,
				),
			)
			expect(read()).toStrictEqual([
				['Bootstrap only', 'false', true],
				['Bootstrap with Tailwind', 'true', true],
				['Light', 'false', true],
				['Dark', 'true', true],
			])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it.each([
		['absent', undefined],
		['dark', 'dark'],
	])(
		'restores the title, a %s data-bs-theme, the head, and the body on destroy',
		async (_label, attribute) => {
			const root = document.documentElement
			const title = document.title
			const prior = root.getAttribute('data-bs-theme')
			document.title = 'Fictional host page'
			if (attribute === undefined) root.removeAttribute('data-bs-theme')
			else root.setAttribute('data-bs-theme', attribute)
			const showcase = new Showcase(document)
			try {
				const before = [
					document.title,
					root.getAttribute('data-bs-theme'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]
				showcase.start()
				await clickAccessible('button', 'Bootstrap with Tailwind')
				await clickAccessible('button', attribute === 'dark' ? 'Light' : 'Dark')
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).not.toStrictEqual(before)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
				expect(document.title).toBe('Fictional host page')
				expect(root.getAttribute('data-bs-theme')).toBe(attribute ?? null)
				showcase.destroy()
				expect([
					document.title,
					root.getAttribute('data-bs-theme'),
					Array.from(document.head.children),
					Array.from(document.body.children),
				]).toStrictEqual(before)
			} finally {
				await parkShowcasePointer()
				showcase.destroy()
				document.title = title
				if (prior === null) root.removeAttribute('data-bs-theme')
				else root.setAttribute('data-bs-theme', prior)
			}
		},
	)

	it('ignores a click on the header of a destroyed mount, also after a second start', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const stale = requireValue(
				Array.from(document.querySelectorAll('header button')).find(
					(button) => button.textContent === 'Bootstrap with Tailwind',
				),
			)
			if (!(stale instanceof HTMLButtonElement)) throw new Error('The face button is not a button')
			showcase.destroy()
			stale.click()
			expect(document.getElementById('veneer-tailwindcss')).toBeNull()

			showcase.start()
			stale.click()
			expect(document.getElementById('veneer-tailwindcss')).toBeNull()
			expect(readPerception('Showcase state')).toBe('Bootstrap only, light color mode')

			await clickAccessible('button', 'Bootstrap with Tailwind')
			expect(document.getElementById('veneer-tailwindcss')).not.toBeNull()
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('mounts a fresh page under the defaults on a second start after destroy', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickAccessible('button', 'Bootstrap with Tailwind')
			await clickAccessible('button', 'Dark')
			showcase.destroy()
			expect(document.querySelectorAll('main#content')).toHaveLength(0)

			showcase.start()
			expect(document.title).toBe(TITLE)
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(readPerception('Showcase state')).toBe('Bootstrap only, light color mode')

			await clickAccessible('button', 'Bootstrap with Tailwind')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss', 'veneer-bootstrap'])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('restarts a mounted page instead of mounting a second one', async () => {
		const showcase = new Showcase(document)
		const title = document.title
		try {
			showcase.start()
			await clickAccessible('button', 'Bootstrap with Tailwind')
			showcase.start()
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
			showcase.destroy()
			expect(document.title).toBe(title)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('shows the example toast and follows the example dialog through the engine until destroyed', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const status = requireValue(document.getElementById('dialog-status'))
			expect(status.textContent).toBe(DIALOG_STATUS.close)
			const modal = createModal(requireValue(document.getElementById('example-modal')))
			modal.show()
			await waitForCondition(
				'the status reports the open dialog',
				() => status.textContent === DIALOG_STATUS.open,
			)
			modal.hide()
			await waitForCondition(
				'the status reports the closed dialog',
				() => status.textContent === DIALOG_STATUS.close,
			)

			const trigger = requireValue(document.getElementById('show-notification'))
			const toast = createToast(requireValue(document.getElementById('example-toast')))
			expect(toast.visible).toBe(false)
			await page.getByRole('button', { name: 'Show notification', exact: true }).click()
			expect(toast.visible).toBe(true)
			toast.hide()
			expect(toast.visible).toBe(false)
			const upload = createToast(requireValue(document.getElementById('toasts-live-toast')))
			await clickAccessible('button', 'Show the upload toast')
			expect(upload.visible).toBe(true)
			upload.hide()
			await clickAccessible('button', 'Delivery details')
			expect([toast.visible, upload.visible]).toStrictEqual([false, false])
			showcase.destroy()
			trigger.click()
			expect(toast.visible).toBe(false)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			createVeneer(document, { plugins: createBootstrapPlugins() }).destroy()
		}
	})

	it('keeps the page in place for a placeholder link and a specimen form, and follows an in-page anchor', async () => {
		const showcase = new Showcase(document)
		const href = location.href
		try {
			showcase.start()
			resolveAccessible('link', 'Open the export')
			const linked = { x: scrollX, y: scrollY, href }
			await clickAccessible('link', 'Open the export')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(linked)
			resolveAccessible('button', 'Book shipment')
			const submitted = { x: scrollX, y: scrollY, href }
			await clickAccessible('button', 'Book shipment')
			expect({ x: scrollX, y: scrollY, href: location.href }).toStrictEqual(submitted)
			await clickAccessible('link', 'Feedback')
			expect(location.hash).toBe('#feedback')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			history.replaceState(null, '', href)
		}
	})

	it('releases the main-region guard on destroy', () => {
		const showcase = new Showcase(document)
		const href = location.href
		try {
			showcase.start()
			const main = requireValue(document.querySelector('main'))
			const link = requireValue(main.querySelector('a[href="#"]'))
			const form = requireValue(main.querySelector('form'))
			const events = [
				[link, 'click'],
				[form, 'submit'],
			] as const
			expect(
				events.map(([target, name]) =>
					target.dispatchEvent(new Event(name, { bubbles: true, cancelable: true })),
				),
			).toStrictEqual([false, false])
			showcase.destroy()
			document.body.append(main)
			expect(
				events.map(([target, name]) =>
					target.dispatchEvent(new Event(name, { bubbles: true, cancelable: true })),
				),
			).toStrictEqual([true, true])
			main.remove()
		} finally {
			showcase.destroy()
			history.replaceState(null, '', href)
		}
	})

	it('destroys the mount on pagehide and listens again after the next start', () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			expect(document.querySelectorAll('main#content')).toHaveLength(0)
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			showcase.start()
			expect(document.querySelectorAll('main#content')).toHaveLength(1)
			window.dispatchEvent(new PageTransitionEvent('pagehide'))
			expect(document.querySelectorAll('main#content')).toHaveLength(0)
		} finally {
			showcase.destroy()
		}
	})
})
