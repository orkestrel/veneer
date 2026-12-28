import { requireValue } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { Fullscreen } from '@app/browser'
import { VENEER_FULLSCREEN_EVENTS, createVeneerFullscreen } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/fullscreen.html?raw'

describe('Fullscreen', () => {
	it('says in the line whether the preview fills the screen, and releases the preview at its end', () => {
		const host = render(markup)
		const preview = requireValue(host.querySelector<HTMLElement>('#fullscreen-preview'))
		const line = requireValue(preview.querySelector<HTMLElement>('[data-vn-tone]'))
		const fullscreen = new Fullscreen(host)
		const component = createVeneerFullscreen(preview)
		for (const [active, tone] of [
			[true, 'success'],
			[false, 'secondary'],
		] as const) {
			preview.dispatchEvent(
				new CustomEvent(VENEER_FULLSCREEN_EVENTS.change, { bubbles: true, detail: { active } }),
			)
			expect(line.dataset.vnTone).toBe(tone)
		}
		fullscreen.destroy()
		expect([component.destroyed, fullscreen.destroyed, fullscreen.element]).toStrictEqual([
			true,
			true,
			host,
		])
	})
})
