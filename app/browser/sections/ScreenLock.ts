import type { VeneerComponentInterface, VeneerWakeInterface } from '@src/browser'
import type { WakeRefusal } from '../types.js'
import { createVeneerWake } from '@src/browser'
import { isFunction, isObject } from '@orkestrel/contract'
import { WAKE_STATUS } from '../constants.js'
import {
	buildElement,
	describeWakeRefusal,
	findExample,
	renderWakeRefusal,
	writeState,
} from '../helpers.js'

/** Keeps the screen on at the switch, and states the answer of the browser. */
export class ScreenLock implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// Whether the page showed when the request in progress started.
	#visibility: DocumentVisibilityState | undefined
	// The refusal that the disclosure explains.
	#refusal: WakeRefusal | undefined

	/** Binds the switch of the screen lock.
	 * @param element - The element that holds the checklist.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#lock()
	}

	/** Returns the element that holds the checklist. */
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

	#lock(): void {
		for (const toggle of this.#element.querySelectorAll<HTMLInputElement>(
			'#dispatch-screen-lock',
		)) {
			const host = findExample(toggle)
			const line = host.querySelector<HTMLElement>('[data-vn-tone]')
			const detail = host.querySelector('details')
			const facts = detail?.querySelector('ul')
			if (!line || !detail || !facts) continue
			const wake = createVeneerWake(host, {
				on: {
					acquire: () => {
						this.#visibility = document.visibilityState
					},
					// A release clears the reading of the request, so an error that follows reads as a
					// failed release rather than a refusal.
					release: () => {
						this.#visibility = undefined
					},
					change: ({ detail: { active } }) => {
						toggle.checked = wake.requested
						this.#refusal = undefined
						if (active) writeState(line, WAKE_STATUS.active, 'success')
						else writeState(line, WAKE_STATUS.idle, 'secondary')
						detail.classList.add('d-none')
						detail.open = false
						facts.replaceChildren()
					},
					error: ({ detail: { error } }) => {
						toggle.checked = wake.requested
						const refusal = this.#read(error)
						if (refusal === undefined) {
							writeState(line, WAKE_STATUS.release, 'danger')
							return
						}
						writeState(line, describeWakeRefusal(refusal), 'danger')
						detail.classList.remove('d-none')
						this.#explain(facts, refusal)
					},
				},
			})
			toggle.addEventListener('change', () => this.#turn(wake, toggle), {
				signal: this.#lifetime.signal,
			})
			this.#lifetime.signal.addEventListener('abort', () => wake.destroy(), { once: true })
		}
	}

	async #turn(wake: VeneerWakeInterface, toggle: HTMLInputElement): Promise<void> {
		await wake.toggle()
		toggle.checked = wake.requested
	}

	// Reads the facts of the page that can explain a refusal.
	#read(error: unknown): WakeRefusal | undefined {
		if (this.#visibility === undefined) return undefined
		const policy: unknown = 'featurePolicy' in document ? document.featurePolicy : undefined
		const answer: unknown =
			isObject(policy) && 'allowsFeature' in policy && isFunction(policy.allowsFeature)
				? policy.allowsFeature('screen-wake-lock')
				: undefined
		return {
			error,
			protocol: location.protocol,
			secure: isSecureContext,
			unsupported: navigator.wakeLock === undefined,
			framed: self !== top,
			allowed: typeof answer === 'boolean' ? answer : undefined,
			visibility: this.#visibility,
			agent: navigator.userAgent,
			permission: undefined,
		}
	}

	// Lists the facts, and adds the permission when the browser answers for the same refusal.
	#explain(facts: HTMLElement, refusal: WakeRefusal): void {
		this.#refusal = refusal
		this.#list(facts, refusal)
		if (navigator.permissions === undefined) return
		void navigator.permissions.query({ name: 'screen-wake-lock' }).then(
			({ state }) => {
				if (this.#refusal === refusal) this.#list(facts, { ...refusal, permission: state })
			},
			() => undefined,
		)
	}

	#list(facts: HTMLElement, refusal: WakeRefusal): void {
		facts.replaceChildren(
			...renderWakeRefusal(refusal).map((line) =>
				buildElement(facts.ownerDocument, 'li', '', line),
			),
		)
	}
}
