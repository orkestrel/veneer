import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { readText } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { Portrait } from '../../../app/browser/Portrait.js'
import {
	COMPONENT_WAIT,
	createImageFile,
	dispatchFileDrop,
	dispatchFilePaste,
	dispatchIntakeSelection,
	isObjectURLRevoked,
	mountWorkspaceCard,
} from '../../setupBrowser.js'

describe('Portrait', () => {
	afterEach(() => {
		document.body.replaceChildren()
	})

	it('renders saved initials at rest, keeps Remove disabled, and updates initials and alt on rename', async () => {
		const harness = await mountWorkspaceCard()
		const portrait = new Portrait(harness.portraitHost)
		try {
			const initials = requireValue(
				harness.portraitHost.querySelector<HTMLElement>('[data-portrait-initials]'),
			)
			const image = requireValue(
				harness.portraitHost.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const remove = requireValue(
				harness.portraitHost.querySelector<HTMLButtonElement>('[data-portrait-remove]'),
			)
			const status = requireValue(
				harness.portraitHost.querySelector<HTMLOutputElement>('[data-portrait-status]'),
			)
			expect([
				initials.classList.contains('d-none'),
				image.classList.contains('d-none'),
				initials.textContent.trim(),
				initials.getAttribute('aria-label'),
				image.alt,
				remove.disabled,
				readText(status),
			]).toStrictEqual([
				false,
				true,
				'MW',
				'My workspace',
				'My workspace',
				true,
				'No picture added.',
			])

			portrait.rename('Northline Freight')
			expect([
				initials.textContent.trim(),
				initials.getAttribute('aria-label'),
				image.alt,
			]).toStrictEqual(['NF', 'Northline Freight', 'Northline Freight'])
		} finally {
			portrait.destroy()
			harness.destroy()
		}
	})

	it('opens the hidden file input from Browse, accepts PNG pick, JPEG drop, and WebP paste, and revokes replaced and removed object URLs', async () => {
		const harness = await mountWorkspaceCard()
		const portrait = new Portrait(harness.portraitHost)
		try {
			const input = requireValue(
				harness.portraitHost.querySelector<HTMLInputElement>('[data-portrait-input]'),
			)
			const browse = requireValue(
				harness.portraitHost.querySelector<HTMLButtonElement>('[data-portrait-browse]'),
			)
			const remove = requireValue(
				harness.portraitHost.querySelector<HTMLButtonElement>('[data-portrait-remove]'),
			)
			const initials = requireValue(
				harness.portraitHost.querySelector<HTMLElement>('[data-portrait-initials]'),
			)
			const image = requireValue(
				harness.portraitHost.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const status = requireValue(
				harness.portraitHost.querySelector<HTMLOutputElement>('[data-portrait-status]'),
			)

			const clicks = createRecorder<readonly [boolean]>()
			input.addEventListener('click', (event) => {
				event.preventDefault()
				clicks.handler(navigator.userActivation.isActive)
			})
			await userEvent.click(browse)
			expect(clicks.calls).toStrictEqual([[true]])

			const png = await createImageFile('image/png', 'logo.png')
			dispatchIntakeSelection(input, [png])
			await waitForCondition(
				'PNG picture decodes and shows',
				() => !image.classList.contains('d-none') && portrait.url !== undefined,
				COMPONENT_WAIT,
			)
			const firstUrl = requireValue(portrait.url)
			expect([
				firstUrl.startsWith('blob:'),
				image.src,
				initials.classList.contains('d-none'),
				remove.disabled,
				readText(status),
			]).toStrictEqual([true, firstUrl, true, false, 'Picture added.'])
			expect(await isObjectURLRevoked(firstUrl)).toBe(false)

			const jpeg = await createImageFile('image/jpeg', 'badge.jpg')
			dispatchFileDrop(harness.portraitHost, [jpeg])
			await waitForCondition(
				'dropped JPEG replaces picture',
				() => portrait.url !== undefined && portrait.url !== firstUrl,
				COMPONENT_WAIT,
			)
			const secondUrl = requireValue(portrait.url)
			expect(await isObjectURLRevoked(firstUrl)).toBe(true)
			expect(await isObjectURLRevoked(secondUrl)).toBe(false)
			expect(readText(status)).toBe('Picture added.')

			const webp = await createImageFile('image/webp', 'mark.webp')
			dispatchFilePaste(harness.portraitHost, [webp])
			await waitForCondition(
				'pasted WebP replaces picture',
				() => portrait.url !== undefined && portrait.url !== secondUrl,
				COMPONENT_WAIT,
			)
			const thirdUrl = requireValue(portrait.url)
			expect(await isObjectURLRevoked(secondUrl)).toBe(true)
			expect(await isObjectURLRevoked(thirdUrl)).toBe(false)
			expect(readText(status)).toBe('Picture added.')

			await userEvent.click(remove)
			expect([
				portrait.url,
				image.classList.contains('d-none'),
				image.hasAttribute('src'),
				initials.classList.contains('d-none'),
				remove.disabled,
				document.activeElement === browse,
				readText(status),
			]).toStrictEqual([undefined, true, false, false, true, true, 'Picture removed.'])
			expect(await isObjectURLRevoked(thirdUrl)).toBe(true)
		} finally {
			portrait.destroy()
			harness.destroy()
		}
	})

	it('keeps the initials when Remove comes while another picture opens', async () => {
		const harness = await mountWorkspaceCard()
		const portrait = new Portrait(harness.portraitHost)
		try {
			const remove = requireValue(
				harness.portraitHost.querySelector<HTMLButtonElement>('[data-portrait-remove]'),
			)
			const image = requireValue(
				harness.portraitHost.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const small = await createImageFile('image/png', 'small.png')
			const wide = await createImageFile('image/png', 'wide.png', 4000)
			dispatchFileDrop(harness.portraitHost, [small])
			await waitForCondition('the small picture shows', () => portrait.url !== undefined)
			dispatchFileDrop(harness.portraitHost, [wide])
			remove.click()
			await waitForDelay(600)
			expect([portrait.url, image.classList.contains('d-none'), remove.disabled]).toStrictEqual([
				undefined,
				true,
				true,
			])
		} finally {
			portrait.destroy()
			harness.destroy()
		}
	})

	it('refuses files over 1 MB, unsupported formats, and undecodable bytes without replacing the current picture', async () => {
		const harness = await mountWorkspaceCard()
		const portrait = new Portrait(harness.portraitHost)
		try {
			const input = requireValue(
				harness.portraitHost.querySelector<HTMLInputElement>('[data-portrait-input]'),
			)
			const image = requireValue(
				harness.portraitHost.querySelector<HTMLImageElement>('[data-portrait-image]'),
			)
			const status = requireValue(
				harness.portraitHost.querySelector<HTMLOutputElement>('[data-portrait-status]'),
			)

			const valid = await createImageFile('image/png', 'valid.png')
			dispatchIntakeSelection(input, [valid])
			await waitForCondition(
				'initial valid picture shows',
				() => portrait.url !== undefined,
				COMPONENT_WAIT,
			)
			const keptUrl = requireValue(portrait.url)

			const oversized = new File([new Uint8Array(1024 * 1024 + 1)], 'huge.png', {
				type: 'image/png',
			})
			dispatchIntakeSelection(input, [oversized])
			expect([readText(status), portrait.url, image.src]).toStrictEqual([
				'huge.png is over 1 MB.',
				keptUrl,
				keptUrl,
			])

			const wrongType = new File(['hello'], 'notes.txt', { type: 'text/plain' })
			dispatchIntakeSelection(input, [wrongType])
			expect([readText(status), portrait.url, image.src]).toStrictEqual([
				'notes.txt is not a PNG, JPEG, or WebP image.',
				keptUrl,
				keptUrl,
			])

			const corrupt = new File([new Uint8Array([1, 2, 3, 4])], 'broken.png', {
				type: 'image/png',
			})
			dispatchIntakeSelection(input, [corrupt])
			await waitForCondition(
				'corrupt image refusal appears',
				() => readText(status) === 'broken.png did not open as an image.',
				COMPONENT_WAIT,
			)
			expect([portrait.url, image.src, await isObjectURLRevoked(keptUrl)]).toStrictEqual([
				keptUrl,
				keptUrl,
				false,
			])
		} finally {
			portrait.destroy()
			harness.destroy()
		}
	})

	it('revokes an active object URL on destroy and non-persisted pagehide', async () => {
		const harness = await mountWorkspaceCard()
		const portrait = new Portrait(harness.portraitHost)
		try {
			const input = requireValue(
				harness.portraitHost.querySelector<HTMLInputElement>('[data-portrait-input]'),
			)
			const first = await createImageFile('image/png', 'first.png')
			dispatchIntakeSelection(input, [first])
			await waitForCondition(
				'first picture decodes before pagehide',
				() => portrait.url !== undefined,
				COMPONENT_WAIT,
			)
			const firstUrl = requireValue(portrait.url)
			window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
			expect(await isObjectURLRevoked(firstUrl)).toBe(true)

			const second = await createImageFile('image/png', 'second.png')
			dispatchIntakeSelection(input, [second])
			await waitForCondition(
				'second picture decodes before destroy',
				() => portrait.url !== undefined && portrait.url !== firstUrl,
				COMPONENT_WAIT,
			)
			const secondUrl = requireValue(portrait.url)
			portrait.destroy()
			expect([portrait.destroyed, await isObjectURLRevoked(secondUrl)]).toStrictEqual([true, true])
		} finally {
			portrait.destroy()
			harness.destroy()
		}
	})
})
