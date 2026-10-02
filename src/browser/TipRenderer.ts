import type { TipRendererInterface, TipRendererOptions } from './types.js'
import { sanitizeMarkup } from './helpers.js'
import { isBrowserElement } from './validators.js'

/**
 * Renders Bootstrap tip templates with sanitized HTML or text and element content slots.
 * @example
 * const renderer = new TipRenderer({ template: '<div><span></span></div>', content: { span: 'Saved' } })
 * renderer.render()
 */
export class TipRenderer implements TipRendererInterface {
	#options: TipRendererOptions

	/**
	 * Captures a template and its selector-addressed content.
	 * @param options - Markup, slots, HTML switch, classes, and sanitizer policy.
	 */
	constructor(options: TipRendererOptions = {}) {
		this.#options = {
			...options,
			content: { ...options.content },
			sanitize: { ...options.sanitize },
		}
	}

	/** Renders a fresh detached root, removing empty slots and preserving element identity under HTML. */
	render(): HTMLElement | undefined {
		const wrapper = document.createElement('div')
		wrapper.innerHTML = sanitizeMarkup(
			this.#options.template ?? '<div></div>',
			this.#options.sanitize,
		)
		for (const [selector, content] of Object.entries(this.#options.content ?? {})) {
			const slot = wrapper.querySelector(selector)
			if (!slot) continue
			if (!content) {
				slot.remove()
				continue
			}
			if (isBrowserElement(content)) {
				if (this.#options.html) {
					slot.replaceChildren(content)
				} else slot.textContent = content.textContent
			} else if (this.#options.html)
				slot.innerHTML = sanitizeMarkup(content, this.#options.sanitize)
			else slot.textContent = content
		}
		const root = wrapper.firstElementChild
		if (!(root instanceof HTMLElement)) return undefined
		const classes = this.#options.class ? this.#options.class.split(' ') : []
		if (classes.length) root.classList.add(...classes)
		return root
	}
}
