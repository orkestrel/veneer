import type { VeneerComponentInterface } from '@src/browser'
import {
	BOOTSTRAP_DROPDOWN_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_TAB_EVENTS,
	createBootstrapModal,
} from '@src/browser'
import { EVENT_ROWS } from '../constants.js'
import { buildElement } from '../helpers.js'

/** Logs each event of the section, cancels a show event at the switch, and names a refused close. */
export class Events implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the log, the locked dialog, and the table of events.
	 * @param element - The element that holds the event specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#list()
		this.#log()
		this.#lock()
	}

	/** Returns the element that holds the event specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and component. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#log(): void {
		const entries = this.#element.querySelector('#events-entries')
		const empty = this.#element.querySelector<HTMLElement>('[data-events-empty]')
		const refuse = this.#element.querySelector<HTMLInputElement>('#events-cancel')
		const { signal } = this.#lifetime
		if (!entries || !empty || !refuse) return
		for (const name of [
			BOOTSTRAP_MODAL_EVENTS,
			BOOTSTRAP_DROPDOWN_EVENTS,
			BOOTSTRAP_TAB_EVENTS,
		].flatMap((names) => Object.values(names))) {
			// The capture phase refuses the event before the component reads it, and the bubble phase then
			// logs the outcome that the component acted on.
			this.#element.addEventListener(
				name,
				(event) => {
					if (refuse.checked && name.startsWith('show.')) event.preventDefault()
				},
				{ capture: true, signal },
			)
			this.#element.addEventListener(
				name,
				(event) => {
					entries.append(
						buildElement(
							entries.ownerDocument,
							'li',
							'',
							event.defaultPrevented ? `${name} canceled` : name,
						),
					)
					empty.hidden = true
				},
				{ signal },
			)
		}
		this.#element.querySelector('[data-events-clear]')?.addEventListener(
			'click',
			() => {
				entries.replaceChildren()
				empty.hidden = false
			},
			{ signal },
		)
	}

	#lock(): void {
		const dialog = this.#element.querySelector<HTMLElement>('#events-locked')
		const status = dialog?.parentElement?.querySelector('output')
		if (!dialog || !status) return
		const modal = createBootstrapModal(dialog, {
			on: {
				hidePrevented: () => {
					status.value = 'The dialog stayed open.'
				},
				hidden: () => {
					status.value = 'Released.'
				},
			},
		})
		this.#lifetime.signal.addEventListener('abort', () => modal.dispose(), { once: true })
	}

	#list(): void {
		const body = this.#element.querySelector('#events-table > tbody')
		if (!body) return
		const document = body.ownerDocument
		for (const row of EVENT_ROWS)
			for (const [hook, name] of Object.entries(row.events)) {
				const line = buildElement(document, 'tr')
				const component = buildElement(document, 'th', '', row.component)
				component.setAttribute('scope', 'row')
				const key = buildElement(document, 'td')
				key.append(buildElement(document, 'code', '', hook))
				const wire = buildElement(document, 'td')
				wire.append(buildElement(document, 'code', 'text-nowrap', name))
				line.append(
					component,
					key,
					wire,
					buildElement(document, 'td', '', row.payload[hook] ?? ''),
					buildElement(document, 'td', '', row.cancelable.includes(hook) ? 'Yes' : 'No'),
				)
				body.append(line)
			}
	}
}
