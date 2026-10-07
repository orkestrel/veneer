import type { CopierEventMap } from '@src/browser'
import { createRecorder, requireValue, waitForEvent } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { COPIER_EVENTS, createCopier, createCopierPlugin, Registry } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

describe('Copier', () => {
	it.each([
		['<pre>  Clipboard α\nsecond line  </pre>', 'Clipboard α\nsecond line'],
		['<input value="  input value  ">', '  input value  '],
		['<textarea>  textarea value\n  </textarea>', '  textarea value\n  '],
		['<div>   </div>', ''],
	])('copies the current text of %s and reads it by real paste', async (markup, expected) => {
		const root = render(`${markup}<textarea aria-label="Paste result"></textarea>`)
		document.body.append(root)
		const host = requireValue(root.firstElementChild)
		expect(host).toBeInstanceOf(HTMLElement)
		if (!(host instanceof HTMLElement)) throw new Error('Missing copy host')
		const paste = requireValue(
			root.querySelector<HTMLTextAreaElement>('[aria-label="Paste result"]'),
		)
		const results = createRecorder<readonly [CopierEventMap['result']]>()
		const copier = createCopier(host, { on: { result: results.handler } })
		try {
			await userEvent.click(paste)
			await copier.copy()
			expect(results.calls[0]?.[0].detail).toEqual({ text: expected })
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe(expected)
		} finally {
			copier.destroy()
			root.remove()
		}
	})

	it('leaves the clipboard unchanged and emits no result when copy is prevented', async () => {
		const root = render('<pre>replacement</pre><textarea aria-label="Paste control"></textarea>')
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const paste = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [CopierEventMap['result']]>()
		const copier = createCopier(host, {
			on: { copy: (event) => event.preventDefault(), result: results.handler },
		})
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('preserved control')
			await copier.copy()
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('preserved control')
			expect(results.count).toBe(0)
		} finally {
			copier.destroy()
			root.remove()
		}
	})

	it('reports a real permission rejection without rejecting copy', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'"
		frame.srcdoc = '<pre>withheld text</pre>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'copy frame loads')
		document.body.append(frame)
		await loaded
		const host = requireValue(frame.contentDocument?.querySelector('pre'))
		const realm = requireValue(frame.contentDocument?.defaultView)
		const results = createRecorder<readonly [CopierEventMap['result']]>()
		const copier = createCopier(host, { on: { result: results.handler } })
		try {
			await expect(copier.copy()).resolves.toBeUndefined()
			const detail = requireValue(results.calls[0]?.[0].detail)
			expect(detail.text).toBe('withheld text')
			expect(detail.error).toBeInstanceOf(realm.DOMException)
			expect(detail.error?.name).toBe('NotAllowedError')
		} finally {
			copier.destroy()
			frame.remove()
		}
	})

	it('releases ownership and hooks and stays inert after destroy', async () => {
		const host = document.createElement('pre')
		const copies = createRecorder<readonly [CopierEventMap['copy']]>()
		const external = createRecorder<readonly [Event]>()
		host.addEventListener(COPIER_EVENTS.copy, external.handler)
		const copier = createCopier(host, { on: { copy: copies.handler } })
		copier.destroy()
		copier.destroy()
		await copier.copy()
		expect(external.count).toBe(0)
		host.dispatchEvent(new CustomEvent(COPIER_EVENTS.copy, { detail: { text: 'control' } }))
		expect(external.count).toBe(1)
		expect(copier.destroyed).toBe(true)
		expect(copies.count).toBe(0)
		expect(new Registry(document).component(createCopierPlugin(), host)).toBeUndefined()
	})

	it('does not write when a copy observer destroys the component', async () => {
		const root = render(
			'<pre>replacement</pre><textarea aria-label="Paste after destroy"></textarea>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('pre'))
		const paste = requireValue(root.querySelector('textarea'))
		const results = createRecorder<readonly [Event]>()
		host.addEventListener(COPIER_EVENTS.result, results.handler)
		const copier = createCopier(host)
		host.addEventListener(COPIER_EVENTS.copy, () => copier.destroy(), { once: true })
		try {
			await userEvent.click(paste)
			await navigator.clipboard.writeText('destroy control')
			await copier.copy()
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('destroy control')
			expect(copier.destroyed).toBe(true)
			expect(results.count).toBe(0)
		} finally {
			copier.destroy()
			root.remove()
		}
	})

	it('suppresses the result of an in-flight write after destroy', async () => {
		const host = document.createElement('pre')
		host.textContent = 'pending copy'
		document.body.append(host)
		const results = createRecorder<readonly [Event]>()
		host.addEventListener(COPIER_EVENTS.result, results.handler)
		const copier = createCopier(host)
		try {
			const pending = copier.copy()
			copier.destroy()
			await pending
			expect(results.count).toBe(0)
			expect(new Registry(document).component(createCopierPlugin(), host)).toBeUndefined()
		} finally {
			copier.destroy()
			host.remove()
		}
	})
})
