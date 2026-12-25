import type { ComponentInterface } from '@src/browser'
import { createVeneerIntake } from '@src/browser'
import { describeFileRefusal, writeState } from '../helpers.js'

/** Runs the page-wide drop from its own controls; nothing starts on load. */
export class FileDrop implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// How many papers the page took.
	#papers = 0

	/** Binds the page-wide drop inside the host.
	 * @param element - The element that holds the file drop specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#page()
	}

	/** Returns the element that holds the file drop specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimen has released its listeners and its intake. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and the intake of the page. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#page(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-file-drop-page]')
		const input = host?.querySelector('input')
		const line = host?.querySelector<HTMLElement>('[data-tone]')
		const browse = host?.querySelector<HTMLElement>('[data-file-drop-browse]')
		if (!host || !input || !line || !browse) return
		const intake = createVeneerIntake(host, input, {
			on: {
				accept: (event) => {
					const { files } = event.detail
					this.#papers += files.length
					const added = files.length === 1 ? files[0]?.name : `${files.length} files`
					// The count changes with each batch, so an equal batch still changes the line.
					writeState(line, `Added ${added}. ${this.#papers} held on this page.`, 'success')
				},
				refuse: (event) => {
					const { files, issues } = event.detail
					const [issue] = issues
					if (!issue) return
					// The unreadable-entry sentence runs past the two lines the status reserves on a phone.
					const reason =
						issue.reason === 'payload'
							? 'An entry could not be read as a file.'
							: describeFileRefusal(issue, files)
					writeState(line, `Refused. ${reason}`, 'danger')
				},
			},
		})
		this.#lifetime.signal.addEventListener('abort', () => intake.destroy(), { once: true })
		browse.addEventListener('click', () => input.click(), { signal: this.#lifetime.signal })
	}
}
