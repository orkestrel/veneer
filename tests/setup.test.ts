import { describe, expect, it } from 'vitest'
import {
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	collectRootNames,
	scanBootstrapSources,
} from './setup.js'

describe('pure CSS text helpers', () => {
	it('pins the frozen layer tuple and its order statement', () => {
		expect(Object.isFrozen(LAYER_ORDER)).toBe(true)
		expect(LAYER_ORDER).toEqual([
			'reset',
			'base',
			'bootstrap',
			'theme',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		])
		expect(LAYER_STATEMENT).toBe(
			'@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;',
		)
	})

	it('exempts only mixins and the conditional shared token order from the source guard', () => {
		expect(scanBootstrapSources({})).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `@if $layered { ${LAYER_STATEMENT} }` })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ '_mixins.scss': '@layer bootstrap { color: red !important; }' }),
		).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `${LAYER_STATEMENT}` })).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} } @layer foreign {}`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} color: red !important; }`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({ 'components/_button.scss': `@if $layered { ${LAYER_STATEMENT} }` }),
		).toEqual(['components/_button.scss'])
	})

	it('collects complete leaf paths without deduplicating values and refuses invalid nodes', () => {
		expect(
			collectLeaves({
				primary: { base: '--bs-primary', bg: { subtle: '--bs-primary-bg-subtle' } },
				repeated: '--bs-primary',
				gray: { 100: '--bs-gray-100' },
				border: { radius: { '2xl': '--bs-border-radius-2xl' } },
			}),
		).toEqual([
			[['primary', 'base'], '--bs-primary'],
			[['primary', 'bg', 'subtle'], '--bs-primary-bg-subtle'],
			[['repeated'], '--bs-primary'],
			[['gray', '100'], '--bs-gray-100'],
			[['border', 'radius', '2xl'], '--bs-border-radius-2xl'],
		])
		expect(collectLeaves({})).toEqual([])
		expect(collectLeaves('--bs-primary')).toEqual([[[], '--bs-primary']])
		expect(() => collectLeaves({ primary: 1 })).toThrow('not a token or group')
		expect(() => collectLeaves(['--bs-primary'])).toThrow('not a token or group')
	})

	it('collects only the unique root declarations and detects an added name', () => {
		const css = `:root, [data-bs-theme=light] {
			--bs-zeta: 1; --bs-alpha: 2; --bs-zeta: 3; --vn-control: 4;
		}
		[data-bs-theme=dark] { --bs-dark-only: 1; }
		.button { --bs-later: 1; }`
		expect(collectRootNames(css)).toEqual(['--bs-alpha', '--bs-zeta'])
		const changed = css.replace('--bs-alpha: 2;', '--bs-alpha: 2; --bs-added: 1;')
		expect(collectRootNames(changed)).toEqual(['--bs-added', '--bs-alpha', '--bs-zeta'])
		expect(collectRootNames(changed)).not.toEqual(collectRootNames(css))
		expect(() => collectRootNames('.button { --bs-only: 1; }')).toThrow(
			'The Bootstrap root and light-theme block is missing',
		)
	})
	it('rejects absent root text and returns no names for an ordinary declaration', () => {
		expect(() => collectRootNames('')).toThrow('block is missing')
		expect(collectRootNames(':root, [data-bs-theme=light] { color: red; }')).toEqual([])
	})
})
