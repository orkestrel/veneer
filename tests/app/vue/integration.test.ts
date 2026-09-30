import { createPortfolio, expandCaptures, isRendered, mount } from '@orkestrel/test/browser'
import { page } from 'vitest/browser'
import { describe, expect, inject, it } from 'vitest'
import { render } from 'vue'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const STATES = ['vue-home']
// The screen withholds every interactive control, which is the one refusal it makes.
const WITHHELD_ROLES = ['button', 'link', 'textbox', 'checkbox', 'combobox', 'menuitem', 'tab']

// Journey and Refusal always; Capture under the capture flag. The screen carries no theme
// control, no state transition, and no persistence, so it declares no other family.
describe('app vue journey', () => {
	it('reads the arrival screen and proves its declared families', async () => {
		const families = new Set(['Journey', 'Refusal', ...(CAPTURE ? ['Capture'] : [])])
		const proven = new Set<string>()
		const portfolio = createPortfolio({
			states: STATES,
			variants: VARIANTS,
			variant: VARIANT,
			directory: '../../../tmp/captures/states',
			enabled: CAPTURE,
		})
		const container = mount(Object.assign(document.createElement('div'), { id: 'app' }))
		try {
			await import('../../../app/vue/main.js')
			expect(VARIANTS.map(({ name }) => name)).toContain(VARIANT)
			// A heading is content, not a control, so the role engine resolves it as rendered rather
			// than as a focus-reachable target.
			const heading = page
				.getByRole('heading', { name: 'Veneer Vue', exact: true, level: 1 })
				.element()
			expect(isRendered(heading)).toBe(true)
			proven.add('Journey')
			const written = await portfolio.place('vue-home')

			for (const role of WITHHELD_ROLES) expect(page.getByRole(role).elements()).toEqual([])
			proven.add('Refusal')

			const files = expandCaptures(STATES, VARIANTS)
			expect(portfolio.files).toEqual(files)
			expect(new Set(files).size).toBe(STATES.length * VARIANTS.length)
			const expectedPaths = CAPTURE
				? Array.from(
						expandCaptures(
							STATES,
							VARIANTS.filter(({ name }) => name === VARIANT),
						),
					)
				: []
			expect(portfolio.paths.map((path) => path.replaceAll('\\', '/').split('/').at(-1))).toEqual(
				expectedPaths,
			)
			expect(written === undefined).toBe(!CAPTURE)
			if (CAPTURE) proven.add('Capture')
			expect(proven).toEqual(families)
		} finally {
			render(null, container)
			container.remove()
		}
	})
})
