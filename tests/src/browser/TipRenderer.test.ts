import { createRecorder, requireValue } from '@orkestrel/test'
import { build } from '@orkestrel/test/browser'
import { TipRenderer } from '../../../src/browser/TipRenderer.js'
import { sanitizeMarkup } from '../../../src/browser/helpers.js'
import { createOracle } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'

describe('tip template rendering', () => {
	it('matches Bootstrap sanitized popover content and removes forbidden tags and URI attributes', async () => {
		const oracle = await createOracle({
			markup:
				'<button id="tip" data-bs-html="true" data-bs-animation="false" data-bs-title="Heading" data-bs-content="&lt;b onclick=&quot;bad()&quot;&gt;Safe&lt;/b&gt;&lt;script&gt;bad()&lt;/script&gt;">Open</button>',
			plugin: 'Popover',
		})
		try {
			oracle.call(requireValue(oracle.root.querySelector('#tip')), 'show')
			const renderer = new TipRenderer({
				template: '<div><h3></h3><p></p></div>',
				html: true,
				content: { h3: 'Heading', p: '<b onclick="bad()">Safe</b><script>bad()</script>' },
				class: 'extra compact',
			})
			const rendered = requireValue(renderer.render())
			expect(rendered.querySelector('p')?.innerHTML).toBe(
				oracle.root.querySelector('.popover-body')?.innerHTML,
			)
			expect(rendered.className).toBe('extra compact')
			expect(
				sanitizeMarkup('<a href="javascript:bad()" aria-label="Link" onclick="bad()">Text</a>'),
			).toBe('<a aria-label="Link">Text</a>')
			expect(sanitizeMarkup('<a href="https://example.test/path">Safe</a>')).toContain('href=')
			expect(sanitizeMarkup('<section><b>Removed with parent</b></section>')).toBe('')
		} finally {
			oracle.destroy()
		}
	})
	it('moves element content only in HTML mode and removes empty slots', () => {
		const content = build('b', { text: 'Element' })
		const host = build('div')
		host.append(content)
		const text = requireValue(
			new TipRenderer({
				template: '<div><span></span><p></p></div>',
				content: { span: content, p: '' },
			}).render(),
		)
		expect(text.innerHTML).toBe('<span>Element</span>')
		expect(content.parentElement).toBe(host)
		const html = requireValue(
			new TipRenderer({
				template: '<div><span></span></div>',
				html: true,
				content: { span: content },
			}).render(),
		)
		expect(html.querySelector('b')).toBe(content)
		expect(host.children).toHaveLength(0)
		expect(new TipRenderer({ template: '<script>removed()</script>' }).render()).toBeUndefined()
	})
	it('honors an explicit replacement sanitizer and never runs it when disabled', () => {
		const calls = createRecorder<readonly [string]>()
		const renderer = new TipRenderer({
			template: '<div><span></span></div>',
			html: true,
			content: { span: '<b>Content</b>' },
			sanitize: {
				transform(html) {
					calls.handler(html)
					return html.replace('<b>', '<i>').replace('</b>', '</i>')
				},
			},
		})
		expect(renderer.render()?.innerHTML).toBe('<span><i>Content</i></span>')
		expect(calls.count).toBe(2)
		expect(sanitizeMarkup('<unknown>Kept</unknown>', { enabled: false, transform: () => '' })).toBe(
			'<unknown>Kept</unknown>',
		)
		expect(
			sanitizeMarkup('<div title="removed"><b>Gone</b></div>', { allowlist: { div: [] } }),
		).toBe('<div></div>')
	})
})
