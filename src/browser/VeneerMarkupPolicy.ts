import type { VeneerMarkupPolicyInterface, TrustedMarkupPolicy } from './types.js'
import { VeneerError } from '@src/core'
import { TRUSTED_MARKUP_POLICY } from './constants.js'
import { isTrustedMarkupFactory } from './validators.js'

/**
 * Writes the markup of the tips through one Trusted Types policy for each window.
 * @remarks
 * The policy vouches for the string it is given, so the caller sanitizes the string first.
 * @example
 * element.innerHTML = new VeneerMarkupPolicy(window).trust('<b>Saved</b>')
 */
export class VeneerMarkupPolicy implements VeneerMarkupPolicyInterface {
	// The browser refuses a second policy of one name, so every instance of a window shares its first.
	static #policies = new WeakMap<object, TrustedMarkupPolicy>()
	#realm: Window

	/**
	 * Binds the writes to a window without creating its policy.
	 * @param realm - Window whose markup sinks take the written value.
	 */
	constructor(realm: Window) {
		this.#realm = realm
	}

	/** Names the policy, as the `trusted-types` directive of a page lists it. */
	get name(): string {
		return TRUSTED_MARKUP_POLICY
	}

	/**
	 * Returns the value a markup sink of the window accepts.
	 * @param html - Markup to write.
	 * @returns Trusted markup where the window has `trustedTypes`; the string itself elsewhere.
	 * @throws Thrown when the page's `trusted-types` directive refuses the policy: VeneerError with code TIP_OPTIONS.
	 */
	trust(html: string): string {
		const factory: unknown = Reflect.get(this.#realm, 'trustedTypes')
		if (!isTrustedMarkupFactory(factory)) return html
		const known = VeneerMarkupPolicy.#policies.get(factory)
		if (known) return known.createHTML(html)
		try {
			const policy = factory.createPolicy(this.name, { createHTML: (markup) => markup })
			VeneerMarkupPolicy.#policies.set(factory, policy)
			return policy.createHTML(html)
		} catch {
			throw new VeneerError(
				`The trusted-types directive of the page refuses the policy ${this.name}`,
				{ code: 'TIP_OPTIONS', context: { policy: this.name } },
			)
		}
	}
}
