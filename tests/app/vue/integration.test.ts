import type { CaptureRules } from '@orkestrel/capture'
import {
	buildCaptureDestinations,
	buildCaptureRun,
	buildCaptureTags,
	buildCaptureTest,
	collectCaptureCases,
	renderCaptureArtifact,
} from '@orkestrel/capture'
import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	createPortfolio,
	expandCaptures,
	isRendered,
	pressKeys,
	readPerception,
	readRefusal,
	readRows,
	traverseAccessible,
} from '@orkestrel/test/browser'
import { createApp } from 'vue'
import App from '../../../app/vue/App.vue'
import { page, server, userEvent } from 'vitest/browser'
import { assert, beforeEach, describe, expect, inject, it } from 'vitest'
import '../../../app/vue/index.css'

const VARIANT = inject('variant')
const VARIANTS = inject('variants')
const CAPTURE = inject('capture')
const REQUEST = inject('request')
const RECORD = inject('record')
const MODE = VARIANT.startsWith('dark') ? 'dark' : 'light'
const WAIT = Object.freeze({ budget: 5000 })
const NAMES = 'tbody tr:not([hidden]) [data-table-column="name"]'
const MEMBERS = Object.freeze(['members', 'members-menu', 'members-dialog', 'members-receipt'])
const COMPOSE = Object.freeze(['compose-list', 'compose-note', 'compose-more'])
const BOARD = Object.freeze(['board', 'board-order', 'board-rules'])
const STATES = [...MEMBERS, ...COMPOSE, ...BOARD]
const RULES: CaptureRules = {
	owners: ['pages:members', 'pages:compose', 'pages:board'],
	part: (state) => {
		if (!STATES.includes(state)) throw new Error(`Undeclared capture state: ${state}`)
		return `pages:${state.split('-', 1).join('')}`
	},
	sources: () => ({ own: ['app/vue/**'], ...inject('sources') }),
}
const FINAL = { tags: [...buildCaptureTags(RULES.owners)] }
const PORTFOLIO = createPortfolio({
	states: STATES,
	variants: VARIANTS,
	variant: VARIANT,
	directory: '../../../tmp/captures/vue',
	scope: () => 'pages',
	enabled: CAPTURE,
	...(REQUEST?.state === undefined ? {} : { state: REQUEST.state }),
})
// Each placed state is a page that a person can read without a scroll to the side, in the mode
// that the variant names.
const VIEW = Object.freeze({
	place: async (state: string) => {
		const root = document.documentElement
		assert.isAtMost(root.scrollWidth, root.clientWidth, `${state} scrolls to the side`)
		assert.equal(root.dataset.bsTheme, MODE, `${state} shows the other mode`)
		await PORTFOLIO.place(state)
	},
})
const container = document.createElement('div')

describe('desk journeys', () => {
	beforeEach(async () => {
		const { width, height } = requireValue(VARIANTS.find(({ name }) => name === VARIANT))
		await page.viewport(width, height)
		document.body.append(container)
		const app = createApp(App)
		app.mount(container)
		const { dataset } = document.documentElement
		await waitForCondition('the desk picks a mode', () => dataset.bsTheme !== undefined, WAIT)
		if (dataset.bsTheme !== MODE)
			await page.getByRole('button', { name: 'Dark', exact: true }).click()
		return () => {
			app.unmount()
			container.remove()
		}
	})

	it(
		'finds a member, renames them, invites another, and takes one off the list and back',
		buildCaptureTest({ owner: 'pages:members', states: MEMBERS, variant: VARIANT }, RULES),
		async () => {
			await expect.poll(() => readRows(container, NAMES)).toHaveLength(7)
			await VIEW.place('members')

			await traverseAccessible('Find a member')
			await pressKeys('silva')
			await expect.poll(() => readRows(container, NAMES)).toStrictEqual(['Bruno Silva'])
			await page.getByRole('button', { name: 'Clear', exact: true }).click()
			await expect.poll(() => readRows(container, NAMES)).toHaveLength(7)

			const bruno = page.getByRole('button', { name: 'Actions for Bruno Silva' })
			await bruno.click()
			await expect.element(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
			await VIEW.place('members-menu')
			await pressKeys('{Escape}')
			await expect.element(bruno).toHaveFocus()
			await pressKeys('{ArrowDown}')
			await expect.element(page.getByRole('button', { name: 'Edit', exact: true })).toHaveFocus()
			await pressKeys('{Enter}')

			const edit = page.getByRole('dialog', { name: 'Edit a member' })
			await expect.element(edit).toHaveFocus()
			await edit.getByLabelText('Name (required)').click()
			await pressKeys('{Control>}a{/Control}Bruno Costa{Escape}')
			await expect.element(edit.getByText('Save or discard.')).toBeVisible()
			await VIEW.place('members-dialog')
			await pressKeys('{Enter}')
			await waitForCondition('the edit dialog leaves', () => edit.query() === null, WAIT)
			await expect.element(page.getByText('Bruno Costa is up to date.')).toBeVisible()
			await expect
				.element(page.getByRole('button', { name: 'Actions for Bruno Costa' }))
				.toHaveFocus()

			await page.getByRole('button', { name: 'Invite', exact: true }).click()
			const invite = page.getByRole('dialog', { name: 'Invite a member' })
			await expect.element(invite).toHaveFocus()
			await expect.element(invite.getByLabelText('Name (required)')).toHaveValue('')
			await invite.getByLabelText('Name (required)').click()
			await pressKeys('Hana Mori{Tab}hana@fernhall.example{Enter}')
			await waitForCondition('the invite leaves', () => invite.query() === null, WAIT)
			await expect.poll(() => readPerception('Members in view')).toBe('8 members')

			await page.getByRole('button', { name: 'Actions for Dev Sharma' }).click()
			await page.getByRole('button', { name: 'Remove', exact: true }).click()
			await expect.element(page.getByText('Dev Sharma is off the list.')).toBeVisible()
			await expect.poll(() => readRows(container, NAMES)).not.toContain('Dev Sharma')
			await VIEW.place('members-receipt')
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			await expect
				.poll(() => readRows(container, NAMES))
				.toStrictEqual([
					'Amara Okafor',
					'Bruno Costa',
					'Chiara Conti',
					'Dev Sharma',
					'Elin Berg',
					'Farid Haddad',
					'Grace Moyo',
					'Hana Mori',
				])
		},
	)

	it(
		'chooses a member, writes a note with a format from More, and sends it',
		buildCaptureTest({ owner: 'pages:compose', states: COMPOSE, variant: VARIANT }, RULES),
		async () => {
			await page.getByRole('button', { name: 'Compose', exact: true }).click()
			expect(page.getByRole('button', { name: 'Copy', exact: true }).query()).toBeNull()
			await page.getByRole('combobox', { name: 'To' }).click()
			await expect.element(page.getByRole('option', { name: 'Grace Moyo' })).toBeInTheDocument()
			await VIEW.place('compose-list')
			await pressKeys('gra{ArrowDown}{Enter}')
			await expect.element(page.getByText('To Grace Moyo')).toBeVisible()

			await page.getByRole('textbox', { name: 'Note' }).click()
			await pressKeys('Your ladder is {Control>}b{/Control}ready{Control>}b{/Control}.')
			const preview = requireValue(document.getElementById('preview-text'))
			await expect.poll(() => preview.textContent).toBe('Your ladder is ready.')
			expect(preview.querySelector('strong')?.textContent).toBe('ready')
			await VIEW.place('compose-note')

			await page.getByRole('button', { name: 'More', exact: true }).click()
			await expect.element(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()
			await VIEW.place('compose-more')
			await page.getByRole('button', { name: 'Undo', exact: true }).click()
			await expect.poll(() => preview.textContent).not.toBe('Your ladder is ready.')

			await page.getByRole('button', { name: 'Sample', exact: true }).click()
			await expect.poll(() => readRows(preview, 'li')).toHaveLength(2)
			await page.getByRole('button', { name: 'Send', exact: true }).click()
			await expect.element(page.getByText('Your note is on its way to Grace Moyo.')).toBeVisible()
			await expect.element(page.getByText('To a member')).toBeVisible()
			expect(preview.textContent).toBe('')
		},
	)

	it(
		'puts the day in another order by pointer and by key, and reads the rules',
		buildCaptureTest({ owner: 'pages:board', states: BOARD, variant: VARIANT }, RULES),
		async () => {
			await page.getByRole('button', { name: 'Board', exact: true }).click()
			await expect
				.element(page.getByRole('button', { name: 'Move Open the desk up' }))
				.toBeDisabled()
			await VIEW.place('board')

			await userEvent.dragAndDrop(
				page.getByRole('button', { name: 'Drag Open the desk' }),
				page.getByRole('listitem', { name: 'Check the long ladder' }),
			)
			await expect.poll(() => readRows(container, '#tasks > li')[0]).toBe('Shelve the drills')
			await traverseAccessible('Move Count the till up')
			await pressKeys('{Enter}')
			await expect.poll(() => readRows(container, '#tasks > li').indexOf('Count the till')).toBe(3)
			await pressKeys('{Enter}')
			await expect.poll(() => readRows(container, '#tasks > li').indexOf('Count the till')).toBe(2)
			expect(readPerception('Task status')).toBe('Count the till is 3 of 5.')
			await VIEW.place('board-order')

			await page.getByRole('button', { name: 'Help', exact: true }).click()
			await expect.element(page.getByText(/On the grip, press/u)).toBeVisible()
			await page.getByRole('tab', { name: 'Hours' }).click()
			await pressKeys('{ArrowRight}')
			await expect.element(page.getByRole('tab', { name: 'Rules' })).toHaveFocus()
			await expect.element(page.getByText('A tool goes out for seven days.')).toBeVisible()
			await VIEW.place('board-rules')

			await page.getByRole('button', { name: 'Members', exact: true }).click()
			await page.getByRole('button', { name: 'Board', exact: true }).click()
			expect(readRows(container, '#tasks > li').indexOf('Count the till')).toBe(2)
			await page.getByRole('button', { name: 'Reset', exact: true }).click()
			await expect.poll(() => readRows(container, '#tasks > li')[0]).toBe('Open the desk')
		},
	)

	it('names no control that the desk lacks and draws one heading for each screen', FINAL, () => {
		expect(readRefusal('Continue')).toBe(
			'No interactive element has the accessible name "Continue"',
		)
		expect(readRefusal('button', 'Invite')).toBeUndefined()
		const titles = page.getByRole('heading', { level: 1 }).elements()
		expect(titles.map((title) => [title.textContent, isRendered(title)])).toStrictEqual([
			['Members', true],
		])
		expect(PORTFOLIO.files).toEqual(expandCaptures(STATES, VARIANTS, () => 'pages'))
	})
})

describe('journey', () => {
	it('closes the run', FINAL, async (context) => {
		const frames = (await server.commands.readCaptureFrames()).filter((file) =>
			file.endsWith(`--${VARIANT}.png`),
		)
		expect(frames.toSorted()).toStrictEqual(
			expandCaptures(
				[...PORTFOLIO.placements],
				VARIANTS.filter(({ name }) => name === VARIANT),
				() => 'pages',
			).toSorted(),
		)
		const cases = collectCaptureCases(context.task.file)
		const run = buildCaptureRun({
			cases,
			registry: buildCaptureDestinations(cases, RULES, {
				project: `journey:${VARIANT}`,
				portfolios: inject('portfolios').map((root) => ({
					...root,
					variant: VARIANT,
					states: STATES,
				})),
			}),
			observed: PORTFOLIO.observed,
			emitted: [...PORTFOLIO.placements.entries()].flatMap(([index, state]) => {
				const path = PORTFOLIO.paths[index]
				return path === undefined ? [] : [[state, path] as const]
			}),
			variant: VARIANT,
			time: new Date().toISOString(),
			...(REQUEST === undefined ? {} : { request: REQUEST }),
		})
		const stem = RECORD.slice('tmp/captures/vue/'.length).replace(/\.json$/u, '')
		const artifact = `tmp/journey/${stem}.txt`
		const text = [...renderCaptureArtifact(RECORD, run), ''].join('\n')
		const digest = Array.from(
			new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
			(byte) => byte.toString(16).padStart(2, '0'),
		).join('')
		await server.commands.writeFile(artifact, text)
		await server.commands.writeFile(
			RECORD,
			JSON.stringify({ ...run, artifact: { file: artifact, digest } }),
		)
		expect(run.passed).not.toEqual([])
	})
})
