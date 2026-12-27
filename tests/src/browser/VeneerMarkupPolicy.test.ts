import { captureError, requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { VeneerMarkupPolicy, TRUSTED_MARKUP_POLICY, createBootstrapTooltip } from '@src/browser'
import { isVeneerError } from '@src/core'
import { describe, expect, it } from 'vitest'

describe('VeneerMarkupPolicy', () => {
	it('creates one policy for a window and reuses it for every write', async () => {
		const root = render(
			`<iframe title="Tracking" srcdoc="<meta http-equiv='Content-Security-Policy' content=&quot;require-trusted-types-for 'script'; trusted-types ${TRUSTED_MARKUP_POLICY}&quot;><main></main>"></iframe>`,
		)
		const frame = requireValue(root.querySelector('iframe'))
		try {
			await waitForCondition('the strict page loads', () =>
				Boolean(frame.contentDocument?.querySelector('main')),
			)
			const view = requireValue(frame.contentWindow)
			const host = requireValue(frame.contentDocument?.querySelector('main'))
			// The page refuses a string, so each following write proves that the policy made the markup.
			const refused = captureError(() => {
				host.innerHTML = '<b>Track</b>'
			})
			expect(String(refused)).toContain('TrustedHTML')
			const policy = new VeneerMarkupPolicy(view)
			expect(policy.name).toBe('veneer')
			// The directive has no 'allow-duplicates', so a second policy of the name would throw.
			for (const writer of [policy, policy, new VeneerMarkupPolicy(view)])
				host.innerHTML = writer.trust('<b>Track</b>')
			expect(host.innerHTML).toBe('<b>Track</b>')
		} finally {
			root.remove()
		}
	})

	it('names the policy in the coded error where the page refuses it, on a direct write and on a tooltip that opens', async () => {
		const root = render(
			`<iframe title="Tracking" srcdoc="<meta http-equiv='Content-Security-Policy' content='trusted-types northline'><button title='Dock 4'>Dock</button>"></iframe>`,
		)
		const frame = requireValue(root.querySelector('iframe'))
		try {
			await waitForCondition('the strict page loads', () =>
				Boolean(frame.contentDocument?.querySelector('button')),
			)
			const policy = new VeneerMarkupPolicy(requireValue(frame.contentWindow))
			const tooltip = createBootstrapTooltip(
				requireValue(frame.contentDocument?.querySelector('button')),
			)
			for (const error of [
				captureError(() => policy.trust('<b>Track</b>')),
				captureError(() => tooltip.show()),
			]) {
				expect(isVeneerError(error) ? [error.code, error.context] : error).toStrictEqual([
					'TIP_OPTIONS',
					{ policy: 'veneer' },
				])
				expect(String(error)).toContain('refuses the policy veneer')
			}
			tooltip.dispose()
		} finally {
			root.remove()
		}
	})

	it('returns the string itself in a window without trustedTypes', async () => {
		const root = render('<iframe title="Tracking" srcdoc="<main></main>"></iframe>')
		const frame = requireValue(root.querySelector('iframe'))
		try {
			await waitForCondition('the page loads', () =>
				Boolean(frame.contentDocument?.querySelector('main')),
			)
			const view = requireValue(frame.contentWindow)
			Reflect.defineProperty(view, 'trustedTypes', { configurable: true, value: undefined })
			expect(new VeneerMarkupPolicy(view).trust('<b>Track</b>')).toBe('<b>Track</b>')
		} finally {
			root.remove()
		}
	})
})
