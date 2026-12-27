import type { MatrixCase } from '@orkestrel/test'
import {
	VENEER_EDITOR_COMMANDS,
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
		['caret', 'word', 'block', 'triple', 'two'],
	],
] as const
const CONTEXTS: Readonly<Record<string, readonly string[]>> = {
	Lists: ['plain', 'heading', 'same', 'other', 'part', 'quote', 'loaded', 'fence'],
	'Code and links': ['plain', 'heading', 'same', 'quote', 'loaded', 'list', 'fence', 'coded'],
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
						(context !== 'part' || place === 'two') && (context !== 'coded' || name !== 'code'),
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
					] as const)
						document.execCommand(step, false, text)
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

	it('writes the control where the region loses the focus, after a command, and as a form reads it, and never at a letter', async () => {
		const { root, editor, region, press, form, control } = renderEditor('<p>One</p>')
		const inputs = createRecorder<readonly [Event]>()
		control.addEventListener('input', inputs.handler)
		try {
			expect([editor.value, control.value]).toStrictEqual(['<p>One</p>', '<p>One</p>'])
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard(' more words')
			expect([editor.value, control.value, inputs.count]).toStrictEqual([
				'<p>One more words</p>',
				'<p>One</p>',
				0,
			])
			// One Undo takes the whole typing step, which a write into the control would end at each letter.
			await pressKeys('{Control>}z{/Control}')
			expect(region.innerHTML).toBe('<p>One</p>')
			await userEvent.keyboard(' load')
			expect(new FormData(form).get('note')).toBe('<p>One load</p>')
			expect([control.value, inputs.count]).toStrictEqual(['<p>One load</p>', 1])
			await userEvent.keyboard('s')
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
			region.blur()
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
			expect([region.innerHTML, control.value]).toStrictEqual(['<p>Ones</p>', '<p>One</p>'])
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
			await userEvent.click(opener)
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
			expect([bold.ariaPressed, bold.className, [...editor.active]]).toStrictEqual([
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
			expect([editor.apply('--list'), editor.active.size]).toStrictEqual([false, 0])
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
			style: 'style="color: red"',
			class: 'class="btn"',
			id: 'id="berth"',
			handler: 'onclick="stop()"',
			target: 'target="_blank"',
			title: 'title="Berth"',
		}
		const cases = Object.entries(attributes).map(([attribute, text]) => {
			const base = ['address', 'script'].includes(attribute) ? '' : 'href="#berth" '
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
		expect(cases).toHaveLength(129)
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
