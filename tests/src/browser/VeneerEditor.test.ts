import type { MatrixCase } from '@orkestrel/test'
import type { VeneerEditorInterface } from '@src/browser'
import {
	VENEER_EDITOR_COMMANDS,
	VENEER_EDITOR_EVENTS,
	buildEditorRange,
	createBootstrapPopoverPlugin,
	createVeneer,
	createVeneerEditor,
	createVeneerEditorPlugin,
	readEditorSeat,
	renderEditorMarkup,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import {
	buildMatrixSubjects,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
} from '@orkestrel/test'
import { pressKeys, render, waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import matrixSource from '../../fixtures/matrices/editor.md?raw'
import {
	EDITOR_MARKUP,
	EDITOR_PROMPT,
	EDIT_ADDRESSES,
	EDIT_MODES,
	LAW_NODES,
	LAW_PARENTS,
	buildLaw,
	driveDraft,
	driveEdit,
	driveFormat,
	pasteText,
	readLaw,
	renderEditor,
	selectText,
} from '../../setupBrowser.js'

const matrix = parseMatrix('editor', matrixSource)
const MARKS = ['mark', 'code', 'link']
const CELLS = buildMatrixSubjects({
	node: Object.keys(LAW_NODES),
	parent: Object.keys(LAW_PARENTS),
}).filter(({ node, parent }) =>
	node === 'same'
		? MARKS.includes(String(parent))
		: node !== parent || !['code', 'link'].includes(String(node)),
)

const EDITS = [
	['Lists', 'editor-19', ['list', 'ordered'], ['caret', 'word', 'block', 'triple', 'two', 'empty']],
	[
		'Code and links',
		'editor-30',
		['code', 'link', 'unlink'],
		['caret', 'word', 'block', 'triple', 'two', 'empty'],
	],
] as const
const CONTEXTS: Readonly<Record<string, readonly string[]>> = {
	Lists: [
		'plain',
		'heading',
		'same',
		'other',
		'part',
		'mixed',
		'blocked',
		'quote',
		'loaded',
		'fence',
		'coded',
	],
	'Code and links': [
		'plain',
		'heading',
		'same',
		'quote',
		'loaded',
		'list',
		'fence',
		'coded',
		'split',
	],
}
// The commands and the selections that a context can take; a context without an entry takes each one.
const TAKES: Readonly<Record<string, readonly string[]>> = {
	part: ['two'],
	mixed: ['two'],
	blocked: ['two'],
	split: ['word', 'two'],
	coded: ['caret', 'word', 'block', 'triple', 'two'],
}
// What the keyboard types for each step of the Runs table, and the text before its last part.
const RUNS: Readonly<Record<string, readonly [string, string]>> = {
	words: ['ab cd', '<p>One</p>'],
	lines: ['a{Enter}b', '<p>One</p>'],
	moved: ['ab{ArrowLeft}{ArrowRight}cd', '<p>Oneab</p>'],
	corrected: ['ab{Backspace}cd', '<p>Oneab</p>'],
}
// What brings the control of an editor to each path of the Control table.
const PATHS: Readonly<
	Record<string, (editor: VeneerEditorInterface, control: HTMLTextAreaElement) => unknown>
> = {
	letter: () => userEvent.keyboard('s'),
	composing: ({ region }) => {
		region.dispatchEvent(new CompositionEvent('compositionstart'))
		return userEvent.keyboard('s')
	},
	paste: ({ region }) => pasteText(region, 'load'),
	cut: ({ region }) => {
		selectText(region, 0, 2)
		return pressKeys('{Control>}x{/Control}')
	},
	undo: async () => {
		await userEvent.keyboard('s')
		await pressKeys('{Control>}z{/Control}')
	},
	redo: async () => {
		await userEvent.keyboard('s')
		await pressKeys('{Control>}z{/Control}')
		await pressKeys('{Control>}y{/Control}')
	},
	command: (editor) => editor.apply('--list'),
	reset: (_editor, control) => control.form?.reset(),
	write: (editor, control) => {
		control.value = '<div>One</div>'
		editor.refresh()
	},
}

describe('VeneerEditor', () => {
	it.each(EDITS)(
		'runs, refuses, and undoes each command of the %s table as editor.md rules',
		{ timeout: 90_000 },
		async (section, planted, command, selection) => {
			const table = filterMatrixRows(matrix, (row) => row.section === section)
			const root = render(EDITOR_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-editor]'))
			const editor = createVeneerEditor(host)
			const cases: MatrixCase[] = []
			try {
				for (const subject of buildMatrixSubjects({
					command,
					selection,
					context: requireValue(CONTEXTS[section]),
				}).filter(
					({ command: name, context, selection: place }) =>
						(TAKES[String(context)] ?? selection.map(String)).includes(String(place)) &&
						(!['coded', 'split'].includes(String(context)) || name !== 'code') &&
						(place !== 'empty' || context !== 'same' || section === 'Lists'),
				))
					cases.push(await driveEdit(host, subject))
			} finally {
				editor.destroy()
				root.remove()
			}
			expect(
				scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`),
			).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, planted, 'does', 'refuse'), cases),
			).not.toHaveLength(0)
		},
	)

	it(
		'keeps the text, the selection, and the markup law of 244 generated documents, and takes one Undo and one Redo for each command',
		{ timeout: 90_000 },
		() => {
			const { root, editor } = renderEditor()
			// The last seeds hold a space beside a mark, a mark across code, and a mark that leaves a part of its text.
			const seeds = [...Array(240).keys(), 1002, 1580, 1731, 1907]
			try {
				const drafts = seeds.map((seed) => driveDraft(editor, seed))
				expect(drafts.flatMap(({ faults }) => faults)).toStrictEqual([])
				expect(drafts.filter(({ ran }) => ran).length).toBeGreaterThan(90)
			} finally {
				editor.destroy()
				root.remove()
			}
		},
	)

	it('refuses bold on a heading that reads as bold by its own weight and on code, and slants and formats them as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Formats')
		const { root, editor } = renderEditor('', { level: 4 })
		const cases: MatrixCase[] = []
		try {
			for (const subject of buildMatrixSubjects({
				command: ['bold', 'italic', 'heading', 'quote', 'fence'],
				selection: ['caret', 'word', 'block', 'triple', 'two'],
				context: ['coded', 'loud'],
				lines: ['one'],
			}).filter(({ command, context }) => context === 'coded' || String(command).length < 7))
				cases.push(
					await driveFormat(editor.element, subject, (button) => {
						button.click()
					}),
				)
		} finally {
			editor.destroy()
			root.remove()
		}
		const slants = cases.filter(
			({ subject }) =>
				subject.context !== 'loud' || ['bold', 'italic'].includes(`${subject.command}`),
		)
		expect(scanMatrixCases(table, slants).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-67', 'does', 'apply'), slants),
		).toHaveLength(5)
	})

	it('pastes the text of the clipboard into an open region alone as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Paste places')
		const modes = ['open', 'locked', 'readonly', 'disabled', 'fieldset', 'composing', 'crossing']
		const cases: MatrixCase[] = []
		for (const [place, markup, after] of [
			['fence', '<pre>Seal</pre>', '<pre>Late\nload</pre>'],
			...modes.map((mode) => [mode, '<p>Seal</p>', '<p>Late</p><p>load</p>'] as const),
		] as const) {
			const { root, editor, region } = renderEditor(markup)
			try {
				region.focus()
				selectText(region, 0, 4)
				await waitForFrame()
				EDIT_MODES[place]?.(editor)
				await waitForFrame()
				pasteText(region, 'Late\nload')
				const pastes = new Map<string, string>([
					[after, 'yes'],
					[markup, 'no'],
				]).get(region.innerHTML.replace('<br>', '\n'))
				cases.push({ subject: { place }, observed: { pastes: pastes ?? region.innerHTML } })
			} finally {
				editor.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-73', 'pastes', 'yes'), cases),
		).toHaveLength(4)
	})

	it('locks the region with its control and with a disabled fieldset around it, and opens it again, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Locks')
		const { root, editor, region, control } = renderEditor('<p>Seal</p>')
		const fieldset = requireValue(control.closest('fieldset'))
		const locks = {
			open: [region, 'data-lock'],
			readonly: [control, 'readonly'],
			disabled: [control, 'disabled'],
			fieldset: [fieldset, 'disabled'],
		} as const
		const cases: MatrixCase[] = []
		try {
			for (const [lock, [owner, name]] of Object.entries(locks)) {
				owner.toggleAttribute(name, true)
				await waitForFrame()
				const before = region.innerHTML
				region.focus()
				selectText(region, 4, 4)
				await userEvent.keyboard('s')
				cases.push({
					subject: { lock },
					observed: {
						types: region.innerHTML === before ? 'no' : 'yes',
						tab: region.isContentEditable || region.tabIndex === 0 ? 'yes' : 'no',
						says:
							[
								...(region.ariaReadOnly === 'true' ? ['readonly'] : []),
								...(region.ariaDisabled === 'true' ? ['disabled'] : []),
							].join() || 'nothing',
					},
				})
				expect(control.value).toBe(region.innerHTML)
				owner.toggleAttribute(name, false)
				await waitForFrame()
				expect(region.isContentEditable).toBe(true)
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-84', 'types', 'yes'), cases),
			).toHaveLength(2)
			control.toggleAttribute('readonly', true)
			await waitForFrame()
			editor.destroy()
			expect(
				['contenteditable', 'tabindex', 'aria-readonly', 'aria-disabled'].map((name) =>
					region.getAttribute(name),
				),
			).toStrictEqual(['true', null, null, null])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('holds the value in the control after each step of a person, a form, and a page as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Control')
		const cases: MatrixCase[] = []
		for (const [path, step] of Object.entries(PATHS)) {
			const { root, editor, region, control } = renderEditor('<div>One</div>')
			const heard: string[] = []
			editor.element.addEventListener(VENEER_EDITOR_EVENTS.change, () => heard.push(control.value))
			try {
				region.focus()
				selectText(region, 3, 3)
				await waitForFrame()
				await step(editor, control)
				await Promise.resolve()
				const kind = ['reset', 'write'].includes(path) ? 'lawful' : 'region'
				cases.push({
					subject: { path },
					observed: { control: control.value === editor.value ? kind : control.value },
				})
				// A listener of the change reads the same value in the control.
				expect(heard.at(-1) ?? editor.value).toBe(editor.value)
			} finally {
				editor.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-86', 'control', 'region'), cases),
		).toHaveLength(2)
	})

	it('returns the words that a person types in one go with one Undo of the keyboard as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Runs')
		const cases: MatrixCase[] = []
		for (const [step, [keys, start]] of Object.entries(RUNS)) {
			const { root, editor, region, press } = renderEditor('<p>One</p>')
			try {
				region.focus()
				selectText(region, 3, 3)
				await waitForFrame()
				await userEvent.keyboard(keys)
				const after = region.innerHTML
				await pressKeys('{Control>}z{/Control}')
				const kind = start === '<p>One</p>' ? 'whole' : 'last'
				cases.push({
					subject: { step },
					observed: { takes: region.innerHTML === start ? kind : region.innerHTML },
				})
				await pressKeys('{Control>}y{/Control}')
				expect(region.innerHTML).toBe(after)
				await waitForFrame()
				expect([press('--undo').ariaDisabled, press('--redo').ariaDisabled]).toStrictEqual([
					'false',
					'true',
				])
			} finally {
				editor.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-70', 'takes', 'last'), cases),
		).toHaveLength(2)
	})

	it('rests Undo and Redo while the last step of the page stands in another editor or field, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'History')
		const first = renderEditor('<p>One</p>')
		const host = document.createElement('div')
		host.id = 'edit-other'
		host.innerHTML =
			'<button type="button" command="--undo" commandfor="edit-other">Undo</button><div contenteditable="true" data-vn-editor-region><p>Two</p></div><input aria-label="Title">'
		first.root.append(host)
		const second = createVeneerEditor(host)
		const field = requireValue(host.querySelector('input'))
		const undo = requireValue(host.querySelector('button'))
		const cases: MatrixCase[] = []
		try {
			for (const target of [first.region, field]) {
				second.region.focus()
				selectText(second.region, 3, 3)
				await userEvent.keyboard('!')
				await waitForFrame()
				expect(undo.ariaDisabled).toBe('false')
				await userEvent.click(target)
				await userEvent.keyboard('x')
				await waitForFrame()
				const before = [first.region.innerHTML, second.region.innerHTML, field.value]
				cases.push({
					subject: { history: 'other' },
					observed: {
						back: undo.ariaDisabled === 'true' ? 'rests' : 'ready',
						forth: second.apply('--redo') ? 'ready' : 'rests',
					},
				})
				expect(second.apply('--undo')).toBe(false)
				expect([first.region.innerHTML, second.region.innerHTML, field.value]).toStrictEqual(before)
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// The step of a field that leaves the page leaves the history with it.
			field.remove()
			second.region.focus()
			await waitForFrame()
			expect(second.apply('--undo')).toBe(true)
			expect(second.region.innerHTML).toBe('<p>Two!</p>')
		} finally {
			second.destroy()
			first.editor.destroy()
			first.root.remove()
		}
	})

	it('takes a step back in a region that lost its last block, and brings the block back', async () => {
		const { root, editor, region, press } = renderEditor('<ul><li>One</li></ul>')
		try {
			region.focus()
			selectText(region, 1, 1)
			await waitForFrame()
			// The browser leaves bare words where the page takes the one item out of its list.
			document.execCommand('outdent')
			await waitForFrame()
			expect(region.children).toHaveLength(0)
			press('--undo').click()
			expect(region.innerHTML).toBe('<ul><li>One</li></ul>')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('keeps the lists of an item without words, and the caret of an item before two lists', async () => {
		const { root, editor, region } = renderEditor()
		try {
			for (const [before, place, command, after] of [
				[
					'<ul><li><br><ul><li>Two</li></ul></li></ul>',
					1,
					'--ordered',
					'<ul><li><br><ol><li>Two</li></ol></li></ul>',
				],
				[
					'<ul><li><br><ul><li>Two</li></ul></li></ul>',
					1,
					'--list',
					'<ul><li><br></li></ul><p>Two</p>',
				],
			] as const) {
				region.innerHTML = before
				region.focus()
				selectText(region, place, place)
				await waitForFrame()
				expect(editor.apply(command)).toBe(true)
				expect(region.innerHTML).toBe(after)
				expect(editor.apply('--undo')).toBe(true)
				expect(region.innerHTML).toBe(before)
			}
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('keeps a caret behind the words of an item in front of each of its two lists', () => {
		const { root, editor, region } = renderEditor()
		try {
			region.innerHTML =
				'<ul><li>One<br><ol><li>Two</li></ol><ul><li>Three</li></ul></li><li>Four</li></ul>'
			const caret = { line: 0, offset: 4 }
			const range = buildEditorRange(region, { start: caret, end: caret })
			expect(readEditorSeat(region, range)).toStrictEqual({ start: caret, end: caret })
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('submits the words that a person typed in a required control, and blocks a cleared one', async () => {
		const { root, editor, region, form, control } = renderEditor()
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		control.required = true
		try {
			region.focus()
			expect(form.checkValidity()).toBe(false)
			await userEvent.keyboard('Late')
			form.requestSubmit()
			expect(submits.count).toBe(1)
			await pressKeys('{Control>}a{/Control}')
			await pressKeys('{Backspace}')
			form.requestSubmit()
			expect([submits.count, control.value]).toStrictEqual([1, ''])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('links an address that passes the pattern and refuses each other one as editor.md rules', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Address')
		const { root, editor, region, press } = renderEditor()
		const link = press('--link')
		const cases: MatrixCase[] = []
		try {
			for (const [address, value] of Object.entries(EDIT_ADDRESSES)) {
				region.innerHTML = '<p>Read the plan</p>'
				region.focus()
				selectText(region, 5, 13)
				link.value = value
				const ran = editor.apply('--link', address === 'absent' ? undefined : link)
				expect(region.innerHTML).toBe(
					ran ? `<p>Read <a href="${value}">the plan</a></p>` : '<p>Read the plan</p>',
				)
				cases.push({ subject: { address }, observed: { links: ran ? 'yes' : 'no' } })
			}
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-35', 'links', 'yes'), cases),
		).toHaveLength(3)
		// The markup law refuses what the prompt refuses, and an address with a space in front of its scheme.
		expect(
			[...Object.entries(EDIT_ADDRESSES), ['script', ' VbScript:stop()']]
				.filter(([, value]) => value !== '')
				.map(([address, value = '']) => {
					const holder = document.createElement('div')
					holder.innerHTML = '<p><a>Seal</a></p>'
					holder.querySelector('a')?.setAttribute('href', value)
					return `${address} ${renderEditorMarkup(holder).includes('<a')}`
				}),
		).toStrictEqual([
			'web true',
			'mail true',
			'phone true',
			'place true',
			'script false',
			'document false',
			'split false',
			'other false',
			'blank false',
			'script false',
		])
	})

	it.each([...VENEER_EDITOR_COMMANDS])(
		'runs %s in an open region alone as editor.md rules',
		async (command) => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Modes')
			const cases: MatrixCase[] = []
			for (const [mode, enter] of Object.entries(EDIT_MODES)) {
				const { root, editor, region, press } = renderEditor()
				const button = press(command)
				try {
					const linked = command === '--unlink' || command === '--link'
					region.innerHTML = linked
						? '<p><a href="https://example.org/">Seal</a></p>'
						: '<p>Seal</p>'
					region.focus()
					selectText(region, 0, 4)
					// The history holds a step in each direction.
					for (const [step, text] of [
						['insertText', 'Load'],
						['selectAll', ''],
						['insertText', 'Tide'],
						['undo', ''],
					] as const) {
						document.execCommand(step, false, text)
						await waitForFrame()
					}
					selectText(region, 0, 4)
					enter(editor)
					await waitForFrame()
					const shows = button.ariaDisabled === 'true' ? 'rests' : 'ready'
					const before = region.innerHTML
					const ran = editor.apply(command, button)
					cases.push({
						subject: { mode },
						observed: { runs: ran ? 'yes' : 'no', shows },
					})
					expect(region.innerHTML === before).toBe(!ran)
				} finally {
					editor.destroy()
					root.remove()
				}
			}
			expect(scanMatrixCases(table, cases).map(({ detail }) => detail)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-38', 'runs', 'yes'), cases),
			).toHaveLength(1)
		},
	)

	it('lists the second and the third of four paragraphs from a selection and from a caret in each, and one Undo of the keyboard returns the markup before', async () => {
		const { root, editor, region, press } = renderEditor()
		const [before, after] = [
			'<p>One</p><p>Two</p><p>Three</p><p>After</p>',
			'<p>One</p><ul><li>Two</li><li>Three</li></ul><p>After</p>',
		]
		try {
			region.innerHTML = before
			region.focus()
			selectText(region, 4, 8)
			press('--list').click()
			expect(region.innerHTML).toBe(after)
			expect(String(document.getSelection()).replaceAll(/\s+/gu, ' ')).toBe('wo Th')
			await pressKeys('{Control>}z{/Control}')
			expect(region.innerHTML).toBe(before)
			await pressKeys('{Control>}y{/Control}')
			expect(region.innerHTML).toBe(after)
			await pressKeys('{Control>}z{/Control}')
			for (const place of [4, 7]) {
				selectText(region, place, place)
				press('--list').click()
			}
			expect(region.innerHTML).toBe(after)
			await userEvent.keyboard('x')
			expect(region.innerHTML).toBe('<p>One</p><ul><li>Two</li><li>Txhree</li></ul><p>After</p>')
			for (const markup of [
				after,
				'<p>One</p><ul><li>Two</li></ul><p>Three</p><p>After</p>',
				before,
			]) {
				await pressKeys('{Control>}z{/Control}')
				expect(region.innerHTML).toBe(markup)
			}
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('takes the first item and an item with a list out of a list, and one Undo of the keyboard takes every step of the browser', async () => {
		const { root, editor, region } = renderEditor()
		const before = '<ul><li>One<ol><li>Two</li></ol></li><li>Three</li></ul>'
		try {
			region.innerHTML = before
			region.focus()
			selectText(region, 1, 1)
			expect(editor.apply('--list')).toBe(true)
			const after = '<p>One</p><ol><li>Two</li></ol><ul><li>Three</li></ul>'
			expect(region.innerHTML).toBe(after)
			for (const [keys, markup] of [
				['{Control>}z{/Control}', before],
				['{Control>}y{/Control}', after],
				['{Control>}z{/Control}', before],
			] as const) {
				await pressKeys(keys)
				expect(region.innerHTML).toBe(markup)
				expect(
					readEditorSeat(region, requireValue(document.getSelection()).getRangeAt(0)),
				).toStrictEqual({ start: { line: 0, offset: 1 }, end: { line: 0, offset: 1 } })
			}
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('runs the shortcuts of the page and the two of the browser, and refuses an underline', async () => {
		const seen: string[] = []
		const { root, editor, region } = renderEditor('', {
			on: { command: ({ detail }) => seen.push(detail.command) },
		})
		try {
			for (const [keys, markup] of [
				['{Control>}b{/Control}', '<p><b>Seal</b></p>'],
				['{Control>}i{/Control}', '<p><i>Seal</i></p>'],
				['{Control>}u{/Control}', '<p>Seal</p>'],
				['{Control>}e{/Control}', '<p><code>Seal</code></p>'],
				['{Control>}{Shift>}8{/Shift}{/Control}', '<ul><li>Seal</li></ul>'],
				['{Control>}{Shift>}7{/Shift}{/Control}', '<ol><li>Seal</li></ol>'],
				['{Control>}{Shift>}.{/Shift}{/Control}', '<blockquote>Seal</blockquote>'],
			] as const) {
				region.innerHTML = '<p>Seal</p>'
				region.focus()
				selectText(region, 0, 4)
				await pressKeys(keys)
				expect(region.innerHTML).toBe(markup)
			}
			expect(seen).toStrictEqual(['--bold', '--italic', '--code', '--list', '--ordered', '--quote'])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('writes the control at each letter and command with one input event, and takes a run of letters back with one Undo', async () => {
		const { root, editor, region, press, form, control } = renderEditor('<p>One</p>')
		const inputs = createRecorder<readonly [Event]>()
		control.addEventListener('input', inputs.handler)
		try {
			expect([editor.value, control.value]).toStrictEqual(['<p>One</p>', '<p>One</p>'])
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard(' more words')
			expect([editor.value, control.value]).toStrictEqual([
				'<p>One more words</p>',
				'<p>One more words</p>',
			])
			const letters = inputs.count
			expect(letters).toBeGreaterThan(8)
			// The write into the control ends the typing step of the browser at each letter, and the engine takes the steps together.
			await pressKeys('{Control>}z{/Control}')
			expect([region.innerHTML, control.value, inputs.count]).toStrictEqual([
				'<p>One</p>',
				'<p>One</p>',
				letters + 1,
			])
			await userEvent.keyboard(' loads')
			expect(new FormData(form).get('note')).toBe('<p>One loads</p>')
			const seen: string[] = []
			form.addEventListener('submit', (event) => {
				event.preventDefault()
				seen.push(control.value)
			})
			form.requestSubmit()
			expect(seen).toStrictEqual(['<p>One loads</p>'])
			press('--quote').click()
			expect(control.value).toBe('<blockquote><p>One loads</p></blockquote>')
			await userEvent.keyboard('!')
			expect(control.value).toBe('<blockquote><p>One loads!</p></blockquote>')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('takes a reset of its form, keeps the text where a listener prevents it, and waits for the end of a composition', async () => {
		const changes: string[] = []
		const { root, editor, region, form, control } = renderEditor('<p>One</p>', {
			on: { change: ({ detail }) => changes.push(detail.value) },
		})
		try {
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await Promise.resolve()
			expect([region.innerHTML, control.value]).toStrictEqual(['<p>Ones</p>', '<p>Ones</p>'])
			form.reset()
			// The reset stands in the control, and a read before the region follows keeps it.
			expect(new FormData(form).get('note')).toBe('<p>One</p>')
			await Promise.resolve()
			expect(region.innerHTML).toBe('<p>One</p>')
			region.dispatchEvent(new CompositionEvent('compositionstart'))
			control.value = '<h2>Two</h2>'
			editor.refresh()
			expect(region.innerHTML).toBe('<p>One</p>')
			region.dispatchEvent(new CompositionEvent('compositionend'))
			expect([region.innerHTML, editor.value]).toStrictEqual(['<h2>Two</h2>', '<h2>Two</h2>'])
			expect(changes).toStrictEqual(['<p>Ones</p>', '<p>One</p>', '<h2>Two</h2>'])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('writes a loaded value under the markup law through the transform of the page', () => {
		const { root, editor, region, control } = renderEditor(
			'<div>Load <u>the</u> <b onclick="stop()">reefers</b><script>stop()</script></div><p><a href="javascript:stop()">first</a></p>',
			{ sanitize: (html) => html.replaceAll('reefers', 'crates') },
		)
		try {
			const lawful = '<p>Load the <strong>crates</strong></p><p>first</p>'
			expect([region.innerHTML, control.value, editor.value]).toStrictEqual([
				lawful,
				lawful,
				lawful,
			])
			control.value = ''
			editor.refresh()
			expect([region.innerHTML, editor.value]).toStrictEqual(['<p><br></p>', ''])
			expect(region.hasAttribute('data-vn-editor-empty')).toBe(true)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('opens the prompt of its Link button with the address of the link, links the selection the field took away, and closes it', async () => {
		const root = render(EDITOR_MARKUP + EDITOR_PROMPT)
		const scope = createVeneer(root, {
			plugins: [createBootstrapPopoverPlugin({ boot: true }), createVeneerEditorPlugin()],
		})
		const region = requireValue(root.querySelector<HTMLElement>('[data-vn-editor-region]'))
		const opener = requireValue(root.querySelector<HTMLElement>('#edit-prompt'))
		// The button of the fixture that carries an address stands in front of the opener.
		root.querySelector('[value]')?.remove()
		try {
			region.innerHTML = '<p>Read the <a href="https://example.org/">plan</a> now</p>'
			region.focus()
			selectText(region, 10, 10)
			await pressKeys('{Control>}k{/Control}')
			await waitForCondition(
				'the prompt opens',
				() => document.activeElement?.matches('.popover input') === true,
			)
			const field = requireValue(document.querySelector<HTMLInputElement>('.popover input'))
			expect([document.activeElement, field.value]).toStrictEqual([field, 'https://example.org/'])
			await userEvent.fill(field, 'https://example.test/')
			await userEvent.keyboard('{Enter}')
			expect(region.innerHTML).toBe('<p>Read the <a href="https://example.test/">plan</a> now</p>')
			expect(document.activeElement).toBe(region)
			await expect.poll(() => document.querySelector('.popover')).toBeNull()
			await userEvent.keyboard('n')
			expect(region.textContent).toBe('Read the pnlan now')
			await pressKeys('{Control>}z{/Control}')
			await pressKeys('{Control>}z{/Control}')
			expect(region.innerHTML).toBe('<p>Read the <a href="https://example.org/">plan</a> now</p>')
			// A caret in front of the first letter of the link stands in it, and after the last one too.
			region.focus()
			document.getSelection()?.collapse(requireValue(region.querySelector('a')?.firstChild), 0)
			await waitForFrame()
			await userEvent.click(opener)
			const filled = requireValue(document.querySelector<HTMLInputElement>('.popover input'))
			expect(filled.value).toBe('https://example.org/')
			await userEvent.click(requireValue(document.querySelector('.popover [command="--unlink"]')))
			expect(region.innerHTML).toBe('<p>Read the plan now</p>')
			expect(opener.ariaDisabled).toBe('true')
		} finally {
			scope.destroy()
			root.remove()
			document.querySelector('.popover')?.remove()
		}
	})

	it('holds the paragraph separator of the page while the focus stands in the region, and returns every projection at teardown', async () => {
		const { root, editor, region, press, control } = renderEditor('<p>One</p>')
		const bold = press('--bold')
		try {
			expect(document.queryCommandValue('defaultParagraphSeparator')).toBe('div')
			region.focus()
			selectText(region, 0, 3)
			expect(document.queryCommandValue('defaultParagraphSeparator')).toBe('p')
			bold.click()
			expect([bold.ariaPressed, bold.className, [...editor.formats]]).toStrictEqual([
				'true',
				'active',
				['--bold'],
			])
			region.blur()
			expect(document.queryCommandValue('defaultParagraphSeparator')).toBe('div')
			region.focus()
			await userEvent.keyboard('!')
			const markup = region.innerHTML
			editor.destroy()
			editor.destroy()
			expect(editor.destroyed).toBe(true)
			expect([
				document.queryCommandValue('defaultParagraphSeparator'),
				region.innerHTML,
				control.value,
			]).toStrictEqual(['div', markup, editor.value])
			expect([bold.ariaPressed, bold.ariaDisabled, bold.hasAttribute('class')]).toStrictEqual([
				null,
				null,
				false,
			])
			expect([editor.apply('--list'), editor.formats.size]).toStrictEqual([false, 0])
			bold.click()
			expect(region.innerHTML).toBe(markup)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('keeps the address of a link and no other attribute as editor.md rules', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Attributes')
		const attributes: Readonly<Record<string, string>> = {
			address: 'href="https://example.test/"',
			script: 'href="javascript:stop()"',
			document: 'href="DATA:text/html,Seal"',
			split: 'href="java\tscript:stop()"',
			locked: 'contenteditable="false"',
			style: 'style="color: red"',
			class: 'class="btn"',
			id: 'id="berth"',
			handler: 'onclick="stop()"',
			target: 'target="_blank"',
			title: 'title="Berth"',
		}
		const cases = Object.entries(attributes).map(([attribute, text]) => {
			const base = text.startsWith('href') ? '' : 'href="#berth" '
			const page = new DOMParser().parseFromString(`<p><a ${base}${text}>Seal</a></p>`, 'text/html')
			return {
				subject: { attribute },
				observed: { stays: renderEditorMarkup(page.body).includes(text) ? 'yes' : 'no' },
			}
		})
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-60', 'stays', 'no'), cases),
		).toHaveLength(1)
	})

	it('refuses a host without a region and a control that is no textarea', () => {
		const host = document.createElement('div')
		const codes = ['', '<div data-vn-editor-region></div><input data-vn-editor-control>'].map(
			(markup) => {
				host.innerHTML = markup
				const result = attempt(() => createVeneerEditor(host))
				return result.success ? 'created' : isVeneerError(result.error) && result.error.code
			},
		)
		expect(codes).toStrictEqual(['EDITOR_ANATOMY', 'EDITOR_ANATOMY'])
	})
})

describe('renderEditorMarkup', () => {
	it('keeps, renames, unwraps, wraps, lifts, and drops each element as editor.md rules, and changes nothing at a second pass', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Law')
		const cases: MatrixCase[] = []
		const seconds: string[] = []
		for (const subject of CELLS) {
			const [node, parent] = [String(subject.node), String(subject.parent)]
			const source = buildLaw(node, parent)
			const before = source.innerHTML
			const root = document.createElement('div')
			root.innerHTML = renderEditorMarkup(source)
			expect(source.innerHTML).toBe(before)
			cases.push({ subject, observed: { becomes: readLaw(root, node, parent) } })
			seconds.push(...(renderEditorMarkup(root) === root.innerHTML ? [] : [before]))
		}
		for (const [node, tag] of [
			['code', 'code'],
			['mark', 'em'],
			['link', 'a'],
		] as const) {
			const source = document.createElement('div')
			source.innerHTML = `<pre>${LAW_NODES[node]}</pre>`
			const kept = renderEditorMarkup(source).startsWith(`<pre><${tag}`)
			cases.push({
				subject: { node, parent: 'bare' },
				observed: { becomes: kept ? 'keep' : 'unwrap' },
			})
		}
		expect(cases).toHaveLength(132)
		expect(scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		expect(seconds).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-55', 'becomes', 'keep'), cases),
		).toHaveLength(3)
	})
})
