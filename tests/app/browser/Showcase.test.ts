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
import { recipe, unexcluded } from '../../../app/browser/recipe.json'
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
			expect(document.getElementById('veneer-unexcluded')).toBeNull()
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
				['Tailwind without the layer', 'false', false],
				['Tailwind with the layer', 'false', false],
				['Light', 'true', true],
				['Dark', 'false', false],
			])
		} finally {
			showcase.destroy()
		}
	})

	it('holds the recipe compile alone under the tailwindcss face', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])

			await clickAccessible('button', 'Tailwind with the layer')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss'])
			const tailwindcss = requireValue(document.getElementById('veneer-tailwindcss'))
			expect(document.getElementById('veneer-bootstrap')).toBeNull()
			expect(tailwindcss.textContent).toBe(recipe)
			expect(readPerception('Showcase state')).toBe('Tailwind with the layer, light color mode')
			expect(
				Array.from(
					document.querySelectorAll('header button[aria-pressed="true"]'),
					(button) => button.textContent,
				),
			).toStrictEqual(['Tailwind with the layer', 'Light'])

			await clickAccessible('button', 'Tailwind with the layer')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss'])

			await clickAccessible('button', 'Bootstrap only')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
			expect(readPerception('Showcase state')).toBe('Bootstrap only, light color mode')
			expect(document.getElementById('veneer-bootstrap')?.textContent).toBe(sheet)

			await clickAccessible('button', 'Bootstrap only')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-bootstrap'])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('inserts the unexcluded compile directly before the Bootstrap sheet under the unexcluded face', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			await clickAccessible('button', 'Tailwind without the layer')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-unexcluded', 'veneer-bootstrap'])
			const style = requireValue(document.getElementById('veneer-unexcluded'))
			expect(style.nextElementSibling).toBe(document.getElementById('veneer-bootstrap'))
			expect(style.textContent).toBe(unexcluded)
			expect(readPerception('Showcase state')).toBe('Tailwind without the layer, light color mode')
			const head = Array.from(document.head.childNodes)
			await clickAccessible('button', 'Tailwind without the layer')
			expect(Array.from(document.head.childNodes)).toStrictEqual(head)
			await clickAccessible('button', 'Bootstrap only')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (entry) => entry.id),
			).toStrictEqual(['veneer-bootstrap'])
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('moves between every pair of faces through the Stylesheets buttons', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			const buttons = Array.from(
				document.querySelectorAll<HTMLButtonElement>('[aria-label="Stylesheets"] button'),
			)
			expect(buttons.map((button) => button.value)).toStrictEqual([
				'bootstrap',
				'unexcluded',
				'tailwindcss',
			])
			for (const from of buttons) {
				for (const to of buttons.filter((button) => button !== from)) {
					await clickAccessible('button', from.textContent)
					await clickAccessible('button', to.textContent)
					expect(
						Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
					).toStrictEqual(
						to.value === 'bootstrap'
							? ['veneer-bootstrap']
							: to.value === 'unexcluded'
								? ['veneer-unexcluded', 'veneer-bootstrap']
								: ['veneer-tailwindcss'],
					)
					expect(
						Array.from(
							document.querySelectorAll('header button[aria-pressed="true"]'),
							(button) => button.textContent,
						),
					).toStrictEqual([to.textContent, 'Light'])
					expect(
						buttons.map((button) => [
							button.classList.contains('active'),
							button.classList.contains('text-body-emphasis'),
						]),
					).toStrictEqual(buttons.map((button) => [button === to, button !== to]))
					expect(readPerception('Showcase state')).toBe(`${to.textContent}, light color mode`)
				}
			}
			showcase.destroy()
			const styles = Array.from(document.querySelectorAll('style'))
			for (const button of buttons) button.click()
			expect(Array.from(document.querySelectorAll('style'))).toStrictEqual(styles)
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('leaves a host stylesheet in place under each face', async () => {
		const host = document.createElement('style')
		host.id = 'host-sheet'
		host.textContent = '.harbor-host { color: inherit; }'
		document.head.append(host)
		const head = Array.from(document.head.childNodes)
		const showcase = new Showcase(document)
		const after = document.createElement('meta')
		try {
			showcase.start()
			document.head.append(after)
			for (const label of [
				'Tailwind with the layer',
				'Tailwind without the layer',
				'Bootstrap only',
			]) {
				await clickAccessible('button', label)
				expect(Array.from(document.head.childNodes).slice(0, head.length)).toStrictEqual(head)
				expect(document.head.lastChild).toBe(after)
				expect(host.textContent).toBe('.harbor-host { color: inherit; }')
			}
			showcase.destroy()
			expect(Array.from(document.head.childNodes)).toStrictEqual([...head, after])
			expect(host.textContent).toBe('.harbor-host { color: inherit; }')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
			host.remove()
			after.remove()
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

			await clickAccessible('button', 'Tailwind with the layer')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')
			expect(readPerception('Showcase state')).toBe('Tailwind with the layer, dark color mode')

			await clickAccessible('button', 'Dark')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark')

			await clickAccessible('button', 'Light')
			expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light')
			expect(readPerception('Showcase state')).toBe('Tailwind with the layer, light color mode')
		} finally {
			await parkShowcasePointer()
			showcase.destroy()
		}
	})

	it('reads every header button at 4.5:1 or more, pressed or not, in both color modes', async () => {
		const showcase = new Showcase(document)
		try {
			showcase.start()
			expect(
				Array.from(document.querySelectorAll('header button'), (button) => [
					button.textContent,
					button.getAttribute('aria-pressed'),
					readContrast(button) >= 4.5,
				]),
			).toStrictEqual([
				['Bootstrap only', 'true', true],
				['Tailwind without the layer', 'false', true],
				['Tailwind with the layer', 'false', true],
				['Light', 'true', true],
				['Dark', 'false', true],
			])
			await clickAccessible('button', 'Dark')
			for (const label of [
				'Bootstrap only',
				'Tailwind without the layer',
				'Tailwind with the layer',
			]) {
				await clickAccessible('button', label)
				await parkShowcasePointer()
				await waitForCondition('the header buttons finish their color transitions', () =>
					Array.from(document.querySelectorAll('header button')).every(
						(button) => button.getAnimations().length === 0,
					),
				)
				expect(
					Array.from(document.querySelectorAll('header button'), (button) => [
						button.textContent,
						button.getAttribute('aria-pressed'),
						readContrast(button) >= 4.5,
					]),
				).toStrictEqual([
					['Bootstrap only', String(label === 'Bootstrap only'), true],
					['Tailwind without the layer', String(label === 'Tailwind without the layer'), true],
					['Tailwind with the layer', String(label === 'Tailwind with the layer'), true],
					['Light', 'false', true],
					['Dark', 'true', true],
				])
			}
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
				await clickAccessible('button', 'Tailwind without the layer')
				await clickAccessible('button', 'Tailwind with the layer')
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
					(button) => button.textContent === 'Tailwind with the layer',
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

			await clickAccessible('button', 'Tailwind with the layer')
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
			await clickAccessible('button', 'Tailwind with the layer')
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

			await clickAccessible('button', 'Tailwind with the layer')
			expect(
				Array.from(document.head.querySelectorAll('style[id^="veneer-"]'), (style) => style.id),
			).toStrictEqual(['veneer-tailwindcss'])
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
			await clickAccessible('button', 'Tailwind with the layer')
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
