import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/modifiers/_listbox.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readToken, render, waitForFrame } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { LISTBOX_PORTS, renderListboxOptions } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('listbox modifiers', () => {
	afterEach(() => teardown.destroy())

	it('writes the listbox modifier partial in one modifiers block that sets only the height token, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					declarations: readPlacement(adopted.sheet).map(({ selector, property, layer }) => [
						selector,
						property,
						layer,
					]),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'modifiers', layer: undefined }],
				declarations: [
					['.listbox-sm', '--vn-listbox-height', 'modifiers'],
					['.listbox-lg', '--vn-listbox-height', 'modifiers'],
				],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				declarations: [
					['.listbox-sm', '--vn-listbox-height', 'bootstrap'],
					['.listbox-lg', '--vn-listbox-height', 'bootstrap'],
				],
			},
		])
		expect(CLASS_NAMES.veneer.modifiers.listbox).toStrictEqual({
			sm: 'listbox-sm',
			lg: 'listbox-lg',
		})
	})

	it('sets the open popup to 10rem with listbox-sm and 24rem with listbox-lg on each suggestion host, over the 16rem default', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		await page.viewport(1280, 800)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const { sm, lg } = CLASS_NAMES.veneer.modifiers.listbox
		const markup = `<input class="form-control" autocomplete="off" aria-label="Port"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports">${renderListboxOptions(LISTBOX_PORTS)}</div></div>`
		const hosts = ['data-vn-autocomplete', 'data-vn-combobox', 'data-vn-tagger'].flatMap(
			(marker, row) =>
				['', sm, lg].map(
					(name, column) =>
						`<div ${marker} class="${name}" style="position:absolute;top:${40 + row * 40}px;left:${20 + column * 420}px;width:400px">${markup}</div>`,
				),
		)
		// The control: the class on an ancestor of an autocomplete host loses to the host's own default.
		const fixture = render(
			`${hosts.join('')}<div class="${lg}"><div data-vn-autocomplete style="position:absolute;top:200px;left:20px;width:400px">${markup}</div></div>`,
		)
		teardown.add(() => fixture.remove())
		const frames = Array.from(fixture.querySelectorAll<HTMLElement>('[popover]'))
		for (const frame of frames) frame.showPopover()
		await waitForFrame()
		const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
		expect(frames.map((frame) => frame.getBoundingClientRect().height / rem)).toEqual([
			16, 10, 24, 16, 10, 24, 16, 10, 24, 16,
		])
		for (const frame of frames) expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
		expect(
			Array.from(fixture.querySelectorAll('[data-vn-autocomplete]'), (host) =>
				readToken(host, '--vn-listbox-height'),
			),
		).toEqual(['16rem', '10rem', '24rem', '16rem'])
		expect(readToken(requireValue(fixture.lastElementChild), '--vn-listbox-height')).toBe('24rem')
	})
})
