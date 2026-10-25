import type { CapturePlacement } from '../../types.js'
import { createPortfolio, expandCaptures, isRendered, mount } from '@orkestrel/test/browser'
import { commands, page } from 'vitest/browser'
import { describe, expect, inject, it } from 'vitest'
import { render } from 'vue'
import {
	buildCaptureRun,
	collectCaptureCases,
	createRecordedPortfolio,
} from '../../setupBrowser.js'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const STATES = ['vue-home']
const RECORD = inject('record')
const observed: CapturePlacement[] = []
const PORTFOLIO = createRecordedPortfolio(
	createPortfolio({
		states: STATES,
		variants: VARIANTS,
		variant: VARIANT,
		directory: inject('directory'),
		enabled: CAPTURE,
	}),
	observed,
)
// The screen withholds every interactive control, which is the one refusal it makes.
const WITHHELD_ROLES = ['button', 'link', 'textbox', 'checkbox', 'combobox', 'menuitem', 'tab']

// Journey and Refusal always; Capture under the capture flag. The screen carries no theme
// control, no state transition, and no persistence, so it declares no other family.
describe('app vue journey', () => {
	it(
		'reads the arrival screen and proves its declared families',
		{
			meta: { owner: 'vue:home', states: STATES, variant: VARIANT },
		},
		async () => {
			const families = new Set(['Journey', 'Refusal', ...(CAPTURE ? ['Capture'] : [])])
			const proven = new Set<string>()
			const portfolio = PORTFOLIO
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
				const disk = await commands.showcaseFiles()
				expect(disk.filter((name) => name.endsWith(`--${VARIANT}.png`))).toEqual(
					CAPTURE ? [...expectedPaths].sort() : [],
				)
				expect(disk.filter((name) => !files.includes(name))).toEqual([])
				if (CAPTURE) proven.add('Capture')
				expect(proven).toEqual(families)
			} finally {
				render(null, container)
				container.remove()
			}
		},
	)
	it('records its separate declaration, observations, and Vue output population', async ({
		task,
	}) => {
		const cases = collectCaptureCases(task.file)
		const producer = cases.find(({ meta }) => meta.owner === 'vue:home')
		if (producer === undefined) throw new Error('Missing Vue declaration')
		const record = buildCaptureRun({
			cases,
			registry: [
				{
					portfolio: 'vue',
					state: 'vue-home',
					scope: 'vue',
					part: 'home',
					variant: VARIANT,
					project: `journey:${VARIANT}`,
					file: `tmp/captures/vue/vue-home--${VARIANT}.png`,
					case: producer.name,
					sources: {
						own: ['app/vue/**'],
						shared: ['src/**'],
						tests: [
							'tests/app/vue/integration.test.ts',
							'tests/setup.ts',
							'tests/setupBrowser.ts',
							'tests/types.ts',
						],
					},
				},
			],
			observed,
			variant: VARIANT,
			time: new Date().toISOString(),
			enabled: CAPTURE,
			complete: producer.result?.state === 'pass',
			reference: false,
		})
		expect(record.identity).toBeUndefined()
		expect(record.request).toBeUndefined()
		expect(record.declarations.map(({ owner }) => owner)).toEqual(['vue:home'])
		await commands.writeFile(RECORD, `${JSON.stringify(record)}\n`)
		console.info(`Capture run record: ${RECORD}`)
	})
})
