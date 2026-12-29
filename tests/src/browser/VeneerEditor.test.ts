import type { FormInterface } from '@orkestrel/form'
import type { MatrixCase } from '@orkestrel/test'
import type { VeneerEditorInterface, VeneerFormInterface } from '@src/browser'
import {
	VENEER_EDITOR_COMMANDS,
	VENEER_EDITOR_EVENTS,
	buildEditorFence,
	buildEditorRange,
	createBootstrapPopoverPlugin,
	createVeneer,
	createVeneerEditor,
	createVeneerEditorPlugin,
	createVeneerForm,
	readEditorSeat,
	renderEditorMarkup,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import { createFormBinding } from '@orkestrel/form/browser'
import { parseDocument } from '@orkestrel/html'
import {
	htmlToMarkdown,
	parseMarkdown,
	renderMarkdown,
	renderMarkdownHTML,
} from '@orkestrel/markdown'
import {
	buildMatrixSubjects,
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { adoptSheet, pressKeys, readStyle, render, waitForFrame } from '@orkestrel/test/browser'
import styles from '../../../dist/src/styles/index.css?raw'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import matrixSource from '../../fixtures/matrices/editor.md?raw'
import {
	EDITOR_MARKUP,
	EDITOR_PROMPT,
	EDIT_ADDRESSES,
	recordWindowErrors,
	EDIT_FORMS,
	EDIT_MODES,
	EDIT_PROMPTS,
	LAW_NODES,
	LAW_PARENTS,
	buildLaw,
	driveCommand,
	driveDraft,
	driveEdit,
	driveFormat,
	driveKeys,
	driveWalk,
	openPrompt,
	parseDraft,
	pasteMarkup,
	pasteText,
	readLaw,
	readHighlightText,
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
// The box of a task as the browser serializes it, open and checked, with the space behind it.
const OPEN = '<input type="checkbox" disabled=""> '
const DONE = '<input type="checkbox" checked="" disabled=""> '
// The command, the boxes of the selected lines, the list that the command names, the markup, the selection, the markup after it, and its outcome.
const TASKS: ReadonlyArray<
	readonly [string, string, string, string, readonly [number, number], string, string]
> = [
	['task', 'absent', '', '<p>Load</p>', [2, 2], `<ul><li>${OPEN}Load</li></ul>`, 'boxed'],
	[
		'task',
		'absent',
		'',
		'<h2>Load</h2><p>End</p>',
		[0, 4],
		`<ul><li>${OPEN}Load</li></ul><p>End</p>`,
		'boxed',
	],
	[
		'task',
		'absent',
		'',
		'<ol start="3"><li>Load</li><li>Seal</li></ol>',
		[1, 1],
		`<ol start="3"><li>${OPEN}Load</li><li>Seal</li></ol>`,
		'boxed',
	],
	[
		'task',
		'absent',
		'',
		'<ul><li>Load<ul><li>Seal</li></ul></li></ul>',
		[5, 5],
		`<ul><li>Load<ul><li>${OPEN}Seal</li></ul></li></ul>`,
		'boxed',
	],
	[
		'task',
		'absent',
		'',
		'<ul><li><br></li></ul>',
		[0, 0],
		`<ul><li>${OPEN}<br></li></ul>`,
		'boxed',
	],
	[
		'task',
		'absent',
		'',
		`<ul><li>${DONE}Load</li></ul><p>Seal</p>`,
		[7, 7],
		`<ul><li>${DONE}Load</li><li>${OPEN}Seal</li></ul>`,
		'boxed',
	],
	[
		'task',
		'part',
		'',
		`<p>Top</p><ul><li>${DONE}Load</li><li>Seal</li></ul>`,
		[1, 11],
		`<ul><li>${OPEN}Top</li><li>${DONE}Load</li><li>${OPEN}Seal</li></ul>`,
		'boxed',
	],
	[
		'task',
		'open',
		'',
		`<ul><li>${OPEN}Load</li><li>${DONE}Seal</li></ul>`,
		[3, 3],
		`<ul><li>Load</li><li>${DONE}Seal</li></ul>`,
		'free',
	],
	[
		'task',
		'checked',
		'',
		`<ol><li>${DONE}<b>Load</b> it</li></ol>`,
		[3, 3],
		'<ol><li><b>Load</b> it</li></ol>',
		'free',
	],
	[
		'task',
		'open',
		'',
		`<p>Top</p><ul><li>${OPEN}<br></li></ul>`,
		[4, 4],
		'<p>Top</p><ul><li><br></li></ul>',
		'free',
	],
	[
		'task',
		'both',
		'',
		`<ul><li>${OPEN}Load</li><li>${DONE}Seal</li></ul>`,
		[3, 8],
		'<ul><li>Load</li><li>Seal</li></ul>',
		'free',
	],
	[
		'check',
		'open',
		'',
		`<ul><li>${OPEN}Load</li><li>${OPEN}Seal</li></ul>`,
		[3, 3],
		`<ul><li>${DONE}Load</li><li>${OPEN}Seal</li></ul>`,
		'done',
	],
	[
		'check',
		'both',
		'',
		`<ul><li>${OPEN}Load</li><li>${DONE}Seal</li></ul>`,
		[3, 8],
		`<ul><li>${DONE}Load</li><li>${DONE}Seal</li></ul>`,
		'done',
	],
	[
		'check',
		'part',
		'',
		`<p>Top</p><ol start="3"><li>${OPEN}Load</li><li>Seal</li></ol><blockquote><p>End</p></blockquote>`,
		[1, 13],
		`<p>Top</p><ol start="3"><li>${DONE}Load</li><li>Seal</li></ol><blockquote><p>End</p></blockquote>`,
		'done',
	],
	[
		'check',
		'checked',
		'',
		`<ul><li>${DONE}Load<ul><li>${DONE}Seal</li></ul></li></ul>`,
		[3, 8],
		`<ul><li>${OPEN}Load<ul><li>${OPEN}Seal</li></ul></li></ul>`,
		'open',
	],
	['check', 'absent', '', '<ul><li>Load</li></ul>', [1, 1], '<ul><li>Load</li></ul>', 'rests'],
	['check', 'closed', '', '<pre>Load</pre>', [1, 1], '<pre>Load</pre>', 'rests'],
	['task', 'closed', '', '<pre>Load</pre>', [1, 1], '<pre>Load</pre>', 'rests'],
	[
		'task',
		'closed',
		'',
		'<blockquote>Load</blockquote>',
		[1, 1],
		'<blockquote>Load</blockquote>',
		'rests',
	],
	[
		'task',
		'closed',
		'',
		'<blockquote><p>Load</p></blockquote>',
		[1, 1],
		'<blockquote><p>Load</p></blockquote>',
		'rests',
	],
	[
		'list',
		'open',
		'same',
		`<ul><li>${OPEN}Load</li><li>${DONE}Seal</li></ul>`,
		[3, 3],
		`<p>Load</p><ul><li>${DONE}Seal</li></ul>`,
		'paragraph',
	],
	[
		'ordered',
		'checked',
		'same',
		`<ol><li>${DONE}Load</li></ol>`,
		[3, 3],
		'<p>Load</p>',
		'paragraph',
	],
	[
		'ordered',
		'checked',
		'other',
		`<ul><li>${DONE}Load</li></ul>`,
		[3, 3],
		`<ol><li>${DONE}Load</li></ol>`,
		'kept',
	],
	[
		'list',
		'open',
		'other',
		`<ol><li>${OPEN}Load</li></ol>`,
		[3, 3],
		`<ul><li>${OPEN}Load</li></ul>`,
		'kept',
	],
]
// The places in front of the first word: at the start of the item, between the box and the space, and on both sides of the space.
const FRONTS = [
	[0, undefined, 0],
	[0, undefined, 1],
	[0, 1, 0],
	[0, 1, 1],
] as const
const LONE = `<ul><li>${DONE}Load it</li></ul><p>End</p>`
const BLANK = `<ul><li>${OPEN}Load</li><li>${OPEN}<br></li></ul>`
// The key, the caret, the markup, the place of the caret, the markup after the key, and its outcome.
const TASK_KEYS: ReadonlyArray<
	readonly [string, string, string, readonly [number, number | undefined, number], string, string]
> = [
	[
		'enter',
		'middle',
		LONE,
		[0, 1, 5],
		`<ul><li>${DONE}Load</li><li>${OPEN}it</li></ul><p>End</p>`,
		'pair',
	],
	[
		'enter',
		'middle',
		LONE,
		[0, 1, 3],
		`<ul><li>${DONE}Lo</li><li>${OPEN}ad it</li></ul><p>End</p>`,
		'pair',
	],
	[
		'enter',
		'middle',
		`<ol><li>${OPEN}<b>Load it</b><ul><li>Deep</li></ul></li></ol>`,
		[0, 2, 1],
		`<ol><li>${OPEN}<b>Load it</b></li><li>${OPEN}<b><br></b><ul><li>Deep</li></ul></li></ol>`,
		'pair',
	],
	[
		'enter',
		'end',
		LONE,
		[0, 1, 8],
		`<ul><li>${DONE}Load it</li><li>${OPEN}<br></li></ul><p>End</p>`,
		'pair',
	],
	...FRONTS.map(
		(place) =>
			[
				'enter',
				'front',
				LONE,
				place,
				`<ul><li>${OPEN}<br></li><li>${DONE}Load it</li></ul><p>End</p>`,
				'lead',
			] as const,
	),
	['enter', 'blank', BLANK, [1, 1, 1], `<ul><li>${OPEN}Load</li></ul><p><br></p>`, 'paragraph'],
	[
		'enter',
		'blank',
		`<ol><li>${OPEN}<br></li></ol>`,
		[0, undefined, 1],
		'<p><br></p>',
		'paragraph',
	],
	...FRONTS.map(
		(place) =>
			['backspace', 'front', LONE, place, '<ul><li>Load it</li></ul><p>End</p>', 'plain'] as const,
	),
	['backspace', 'blank', BLANK, [1, 1, 1], `<ul><li>${OPEN}Load</li><li><br></li></ul>`, 'plain'],
	['backspace', 'middle', LONE, [0, 1, 3], `<ul><li>${DONE}Lad it</li></ul><p>End</p>`, 'letter'],
	['backspace', 'end', LONE, [0, 1, 8], `<ul><li>${DONE}Load i</li></ul><p>End</p>`, 'letter'],
]
const PAIR = `<ul><li>${OPEN}Load</li><li>${DONE}Seal</li></ul>`
// What a change leaves of a box, the markup, the place of the caret, the keys, the markup after them, and its outcome.
const REPAIRS: ReadonlyArray<
	readonly [string, string, readonly [number, number | undefined, number], string, string, string]
> = [
	['behind', PAIR, [0, 1, 5], '{Delete}', `<ul><li>${OPEN}LoadSeal</li></ul>`, 'front'],
	[
		'behind',
		`<ul><li>Load</li><li>${DONE}Seal</li></ul>`,
		[0, 0, 4],
		'{Delete}',
		`<ul><li>${DONE}LoadSeal</li></ul>`,
		'front',
	],
	[
		'across',
		PAIR,
		[0, 1, 3],
		'{Shift>}{ArrowDown}{Home}{/Shift}{Backspace}',
		`<ul><li>${OPEN}LoSeal</li></ul>`,
		'front',
	],
	[
		'letter',
		PAIR,
		[1, undefined, 0],
		'x',
		`<ul><li>${OPEN}Load</li><li>${DONE}xSeal</li></ul>`,
		'front',
	],
	[
		'stray',
		`<p>Top</p>${PAIR}`,
		[0, 0, 3],
		'{Delete}',
		`<p>TopLoad</p><ul><li>${DONE}Seal</li></ul>`,
		'gone',
	],
	[
		'stray',
		`<pre>Top</pre>${PAIR}`,
		[0, 0, 3],
		'{Delete}',
		`<pre>TopLoad</pre><ul><li>${DONE}Seal</li></ul>`,
		'gone',
	],
	[
		'stray',
		`<pre><code class="language-ts">Top</code></pre>${PAIR}`,
		[0, 0, 1],
		'{Delete}',
		`<pre><code class="language-ts">Top</code>Load</pre><ul><li>${DONE}Seal</li></ul>`,
		'gone',
	],
]
// What a region holds under an open prompt.
const PLAN = '<p>Read the plan now</p>'
const PHRASE = '<p>Late <b>load</b><br>from <a href="/plan" class="btn">plan</a></p>'
const WORDS = 'Late <strong>load</strong><br>from <a href="/plan">plan</a>'
const PAGE = '<h3>Late</h3><ul><li><input type="checkbox" checked> Load</li><li>Seal</li></ul>'
const LATE = `<h3>Late</h3><ul><li>${DONE}Load</li><li>Seal</li></ul>`
const SEALED = '<blockquote><p>Seal</p></blockquote>'
// The page, the spot, the markup, the selection, the markup after a paste whose text is `One` and `Two` on two lines, and its outcome.
const PASTES: ReadonlyArray<
	readonly [string, string, string, readonly [number, number], string, string]
> = [
	['phrase', 'line', '<p>Load it</p>', [5, 5], `<p>Load ${WORDS}it</p>`, 'words'],
	['phrase', 'line', '<p>Load</p>', [4, 4], `<p>Load${WORDS}</p>`, 'words'],
	['phrase', 'line', '<h2>Load</h2><p>it</p>', [0, 0], `<h2>${WORDS}Load</h2><p>it</p>`, 'words'],
	['phrase', 'line', '<p>Load</p><p>Mid</p><p>Seal</p>', [2, 9], `<p>Lo${WORDS}al</p>`, 'words'],
	[
		'phrase',
		'line',
		'<p><strong>Load</strong></p>',
		[2, 2],
		'<p><strong>LoLate load<br>from <a href="/plan">plan</a>ad</strong></p>',
		'words',
	],
	['phrase', 'whole', '<p>Load</p>', [0, 4], `<p>${WORDS}</p>`, 'words'],
	['phrase', 'whole', '<pre>Load</pre><p>it</p>', [0, 6], `<p>${WORDS}</p>`, 'words'],
	['phrase', 'empty', '<p><br></p>', [0, 0], `<p>${WORDS}</p>`, 'words'],
	[
		'phrase',
		'item',
		`<ul><li>${DONE}Load<ul><li>Seal</li></ul></li></ul>`,
		[3, 3],
		`<ul><li>${DONE}Lo${WORDS}ad<ul><li>Seal</li></ul></li></ul>`,
		'words',
	],
	['phrase', 'quote', SEALED, [2, 2], `<blockquote><p>Se${WORDS}al</p></blockquote>`, 'words'],
	['phrase', 'mixed', '<p>Load</p><ul><li>Seal</li></ul>', [2, 6], `<p>Lo${WORDS}al</p>`, 'words'],
	['phrase', 'fence', '<pre>Seal</pre>', [2, 2], '<pre>SeOne\nTwoal</pre>', 'text'],
	[
		'phrase',
		'code',
		'<p><code>Seal</code></p>',
		[1, 3],
		'<p><code>SOne</code></p><p><code>Twol</code></p>',
		'text',
	],
	['blocks', 'line', '<p>Load it</p>', [4, 5], `<p>Load</p>${LATE}<p>it</p>`, 'between'],
	['blocks', 'line', '<h2>Load</h2><p>it</p>', [0, 0], `${LATE}<h2>Load</h2><p>it</p>`, 'between'],
	[
		'blocks',
		'line',
		`<p><strong>Load</strong></p>${SEALED}`,
		[4, 4],
		`<p><strong>Load</strong></p>${LATE}${SEALED}`,
		'between',
	],
	[
		'blocks',
		'line',
		'<h2><em>Load</em></h2><p>Mid</p><p>Seal</p><p>End</p>',
		[2, 9],
		`<h2><em>Lo</em></h2>${LATE}<p>al</p><p>End</p>`,
		'between',
	],
	[
		'blocks',
		'line',
		'<p>Load</p><p><br></p><p>End</p>',
		[4, 4],
		`<p>Load</p>${LATE}<p><br></p><p>End</p>`,
		'between',
	],
	['blocks', 'whole', `<ul><li>Load</li></ul>${SEALED}`, [0, 8], LATE, 'over'],
	[
		'blocks',
		'whole',
		'<pre><code class="language-ts">Load</code></pre><p>it</p>',
		[0, 6],
		LATE,
		'over',
	],
	['blocks', 'empty', '<h2><br></h2>', [0, 0], LATE, 'over'],
	[
		'blocks',
		'item',
		`<ul><li>${DONE}Load it</li></ul>`,
		[5, 5],
		`<ul><li>${DONE}LoadOne</li><li>${OPEN}Two it</li></ul>`,
		'text',
	],
	[
		'blocks',
		'item',
		'<ol start="3"><li>Load</li></ol>',
		[4, 4],
		'<ol start="3"><li>LoadOne</li><li>Two</li></ol>',
		'text',
	],
	['blocks', 'quote', SEALED, [4, 4], '<blockquote><p>SealOne</p><p>Two</p></blockquote>', 'text'],
	[
		'blocks',
		'mixed',
		'<p>Load</p><ul><li>Seal</li></ul>',
		[2, 6],
		'<p>LoOne</p><p>Twoal</p>',
		'text',
	],
	['blocks', 'fence', '<pre>Seal</pre>', [4, 4], '<pre>SealOne\nTwo</pre>', 'text'],
	[
		'blocks',
		'code',
		'<p><code>Seal</code></p>',
		[1, 3],
		'<p><code>SOne</code></p><p><code>Twol</code></p>',
		'text',
	],
]
// The markup that a page writes for a shape, the value after it takes the place of the document, and its outcome.
const SHAPES: Readonly<Record<string, readonly [string, string, string]>> = {
	weight: [
		'<p>A <span style="font-weight:700">load</span></p><p>B</p>',
		'<p>A <strong>load</strong></p><p>B</p>',
		'format',
	],
	slant: [
		'<p>A <span style="font-style:italic">load</span></p><p>B</p>',
		'<p>A <em>load</em></p><p>B</p>',
		'format',
	],
	task: [
		'<ul class="contains-task-list"><li class="task-list-item"><input type="checkbox" class="task-list-item-checkbox" disabled checked> Load</li></ul>',
		'<ul><li><input type="checkbox" checked disabled> Load</li></ul>',
		'format',
	],
	// Built from what a word processor writes for a check list.
	checklist: [
		'<ul><li role="checkbox" aria-checked="true"><img src="data:image/png;base64,AAAA" alt="checked"><p><span>Load</span></p></li><li role="checkbox" aria-checked="false"><p>Seal</p></li></ul>',
		'<ul><li><input type="checkbox" checked disabled> Load</li><li><input type="checkbox" disabled> Seal</li></ul>',
		'format',
	],
	language: [
		'<pre class="shiki"><code class="language-ts" data-meta="dock.ts"><span style="color:red">const</span> berth</code></pre>',
		'<pre><code class="language-ts" data-meta="dock.ts">const berth</code></pre>',
		'format',
	],
	start: ['<ol start="3"><li>Load</li></ol>', '<ol start="3"><li>Load</li></ol>', 'format'],
	wrapper: [
		'<b style="font-weight:normal" id="page"><p>Load</p><p>Seal</p></b>',
		'<p>Load</p><p>Seal</p>',
		'words',
	],
	thin: [
		'<p><span style="font-weight:400;font-style:normal">Load</span></p><h2 style="font-weight:700">Seal</h2>',
		'<p>Load</p><h2>Seal</h2>',
		'words',
	],
	table: ['<table><tr><td>Load</td><td>Seal</td></tr></table>', '<p>Load</p><p>Seal</p>', 'words'],
	handler: ['<p onclick="window.ran=1">Load</p><p>Seal</p>', '<p>Load</p><p>Seal</p>', 'words'],
	address: [
		'<p><a href="javascript:window.ran=1">Load</a></p><p><a href=" java&#10;script:window.ran=1">Seal</a></p>',
		'<p>Load</p><p>Seal</p>',
		'words',
	],
	script: ['<p>Load</p><script>window.ran=1</script><p>Seal</p>', '<p>Load</p><p>Seal</p>', 'gone'],
	picture: [
		'<p>Load<img src="missing.png" onerror="window.ran=1"></p><p>Seal</p>',
		'<p>Load</p><p>Seal</p>',
		'gone',
	],
	sheet: [
		'<style>p { color: red }</style><p>Load</p><p>Seal</p>',
		'<p>Load</p><p>Seal</p>',
		'gone',
	],
	blank: [
		'<p>Load</p><br><p>&nbsp;</p><p>Seal</p><br class="Apple-interchange-newline">',
		'<p>Load</p><p>Seal</p>',
		'gone',
	],
}
const BOXES: Readonly<Record<string, string>> = {
	item: '<ul><li><input type="checkbox" checked disabled class="btn"> Load</li></ul>',
	paragraph: '<ul><li><p><input type="checkbox" checked> Load</p></li></ul>',
	label: '<ul><li><label><input checked type="checkbox">Load</label></li></ul>',
	behind: '<ul><li>Load<input type="checkbox" checked></li></ul>',
	twice: '<ul><li><input type="checkbox" checked> <input type="checkbox"> Load</li></ul>',
	spaced: '<ul><li><input type="checkbox" checked>&nbsp; Load</li></ul>',
	bare: '<ul><li><input type="checkbox" checked> <br></li><li>Load</li></ul>',
	aside: '<p><input type="checkbox" checked> Load</p>',
	radio: '<ul><li><input type="radio" checked> Load</li></ul>',
}
// What a region holds for each `content` of the Hint table.
const HINTS: Readonly<Record<string, string>> = {
	break: '<p><br></p>',
	word: '<p>Late</p>',
	heading: '<h4><br></h4>',
	item: '<ul><li><br></li></ul>',
	quote: '<blockquote><br></blockquote>',
	fence: '<pre><br></pre>',
	several: '<p><br></p><p><br></p>',
}
// What takes the region of a host through its history, which starts empty.
const STEPS: ReadonlyArray<readonly [string, (host: HTMLElement) => unknown]> = [
	['fresh', (host) => host.querySelector<HTMLElement>('[contenteditable]')?.focus()],
	['changed', () => document.execCommand('insertText', false, 'x')],
	['undone', (host) => host.querySelector<HTMLElement>('[command="--undo"]')?.click()],
]
// What stands around a quote, and the documents whose lines no one quote holds.
const QUOTES: ReadonlyArray<readonly [string, string]> = [
	['', ''],
	['', '<p>After</p>'],
	['<p>Before</p>', '<ul><li>After</li></ul>'],
	['<ol start="3"><li>Before</li></ol>', ''],
	['<blockquote><p>Before</p></blockquote>', '<blockquote>After</blockquote>'],
	['<pre>Before</pre>', '<pre>After</pre>'],
]
const SPANS: Readonly<Record<string, readonly [string, number, number]>> = {
	pair: ['<blockquote><p>Load</p></blockquote><blockquote><p>Seal</p></blockquote>', 2, 6],
	edge: ['<blockquote><p>Load</p></blockquote><p>Seal</p>', 2, 6],
}
// The characters of each selection in and beside a list that starts at 3.
const COUNTS: Readonly<Record<string, readonly [number, number]>> = {
	before: [1, 1],
	first: [5, 5],
	later: [9, 9],
	all: [5, 14],
	behind: [17, 17],
}
const STARTS: Readonly<Record<string, string>> = {
	three: '<ol start="3">',
	zero: '<ol start="0">',
	one: '<ol start="1">',
	negative: '<ol start="-2">',
	fraction: '<ol start="1.5">',
	word: '<ol start="two">',
	long: '<ol start="1234567890">',
	unordered: '<ul start="3">',
}
const TOKENS: Readonly<Record<string, string>> = {
	language: ' class="language-ts"',
	several: ' class="wide language-ts  language-js"',
	foreign: ' class="language-"',
	absent: '',
}
const METAS: Readonly<Record<string, string>> = {
	word: ' data-meta=" title=&quot;a&quot; "',
	blank: ' data-meta=" "',
	absent: '',
}
const CARRIERS: Readonly<Record<string, (attributes: string) => string>> = {
	fence: (attributes) => `<pre><code${attributes}>Load\nSeal</code></pre>`,
	tail: (attributes) => `<pre><code${attributes}>Load</code>\nSeal</pre>`,
	block: (attributes) => `<pre${attributes}><code>Load\nSeal</code></pre>`,
	phrase: (attributes) => `<p><code${attributes}>Load</code></p>`,
}
// What asks an editor for a command, by its source.
const SOURCES = Object.freeze({
	button: ({ element }: VeneerEditorInterface) =>
		requireValue(element.querySelector<HTMLElement>('[command="--bold"]')).click(),
	shortcut: () => pressKeys('{Control>}e{/Control}'),
	box: ({ region }: VeneerEditorInterface) => {
		const list = requireValue(region.querySelector('ul'))
		const box = requireValue(region.querySelector('input')).getBoundingClientRect()
		const { left, top } = list.getBoundingClientRect()
		return userEvent.click(list, {
			position: { x: box.left + box.width / 2 - left, y: box.top + box.height / 2 - top },
		})
	},
	Enter: () => userEvent.keyboard('{Enter}'),
	Backspace: () => userEvent.keyboard('{Backspace}'),
	call: (editor: VeneerEditorInterface) => editor.apply('--quote'),
})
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
	reset: async (_editor, control) => {
		await userEvent.keyboard('s')
		control.form?.reset()
	},
	bound: async (_editor, control) => {
		const form = requireValue(control.form)
		const adapter = createVeneerForm(form, { guarded: false })
		try {
			await userEvent.keyboard('s')
			form.reset()
			await waitForDelay(0)
			return adapter.document.dirty ? 'dirty' : 'clean'
		} finally {
			adapter.destroy()
		}
	},
	discarded: async (_editor, control) => {
		const form = requireValue(control.form)
		const model = createForm({
			fields: [{ name: 'note', control: 'editor', default: '<p>One</p>' }],
		})
		const binding = createFormBinding(form, model)
		try {
			await userEvent.keyboard('s')
			model.clear()
			form.reset()
			await waitForDelay(0)
			return model.dirty ? 'dirty' : 'clean'
		} finally {
			binding.destroy()
			model.destroy()
		}
	},
	painted: async (_editor, control) => {
		const form = requireValue(control.form)
		const model = createForm({
			fields: [{ name: 'note', control: 'editor', default: '<div>One</div>' }],
		})
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			await userEvent.keyboard('s')
			model.clear()
			return model.dirty ? 'dirty' : 'clean'
		} finally {
			adapter.destroy()
			model.destroy()
		}
	},
	untouched: async (_editor, control) => {
		const form = requireValue(control.form)
		const title = document.createElement('input')
		title.name = 'title'
		form.append(title)
		const model = createForm({
			fields: [
				{ name: 'note', control: 'editor', default: '<div>One</div>' },
				{ name: 'title', control: 'text' },
			],
		})
		const binding = createFormBinding(form, model)
		try {
			form.reset()
			await waitForDelay(0)
			// A binding reads every field at the event of one.
			title.dispatchEvent(new InputEvent('input', { bubbles: true }))
			return model.dirty ? 'dirty' : 'clean'
		} finally {
			binding.destroy()
			model.destroy()
		}
	},
	prevented: async (_editor, control) => {
		const form = requireValue(control.form)
		await userEvent.keyboard('s')
		form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
		form.reset()
	},
	restored: (_editor, control) => {
		control.value = '<div>Two</div>'
		window.dispatchEvent(new PageTransitionEvent('pageshow'))
	},
	refresh: (editor, control) => {
		control.value = '<div>Two</div>'
		editor.refresh()
	},
}
// The value that a path of the Control table leaves where the value of the editor alone does not prove it.
const LEFT: Readonly<Record<string, string>> = {
	bound: '<p>One</p>',
	discarded: '<p>One</p>',
	painted: '<p>One</p>',
	untouched: '<p>One</p>',
	restored: '<p>Two</p>',
	refresh: '<p>Two</p>',
	prevented: '<p>Ones</p>',
}
// What paints the note of a form document into the control of an editor, with the forms that it builds.
const PAINTS: Readonly<
	Record<string, (form: HTMLFormElement, model: FormInterface) => readonly VeneerFormInterface[]>
> = {
	build: (form, model) => [createVeneerForm(form, { document: model, guarded: false })],
	clear: (_form, model) => {
		model.clear()
		return []
	},
	fill: (_form, model) => {
		model.fill('note', '<p><b>Filed</b></p>')
		return []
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
		'keeps the text, the selection, and the markup law of 964 generated documents, and takes one Undo and one Redo for each command',
		{ timeout: 90_000 },
		() => {
			const { root, editor } = renderEditor()
			// The last seeds hold a space beside a mark, a mark across code, and a mark that leaves a part of its text.
			const seeds = [...Array(240).keys(), 1002, 1580, 1731, 1907]
			try {
				const drafts = [
					...seeds.map((seed) => driveDraft(editor, seed)),
					// The kinds past the eighth are a list with a start, a fence with a language, and a quote of two paragraphs.
					...seeds.slice(0, 240).map((seed) => driveDraft(editor, seed, 11)),
					// The last two kinds are lists of tasks, and the commands draw on the two of a box.
					...[...Array(480).keys()].map((seed) =>
						driveDraft(editor, seed + 300, 13, VENEER_EDITOR_COMMANDS.slice(0, 12)),
					),
				]
				expect(drafts).toHaveLength(964)
				expect(drafts.flatMap(({ faults }) => faults)).toStrictEqual([])
				expect(drafts.filter(({ ran }) => ran).length).toBeGreaterThan(400)
			} finally {
				editor.destroy()
				root.remove()
			}
		},
	)

	it('takes a quote that holds paragraphs off whole, and one Undo returns it, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Quotes')
		const { root, editor, region } = renderEditor()
		const cases: MatrixCase[] = []
		try {
			for (const [before, after] of QUOTES)
				for (const quote of [
					'<p>Load</p>',
					'<p>Load</p><p>Seal</p>',
					'<p>Load <strong>it</strong></p><p>Seal<br>Tide</p><p><br></p>',
				]) {
					const markup = `${before}<blockquote>${quote}</blockquote>${after}`
					const at = parseDraft(before).textContent?.length ?? 0
					const size = parseDraft(quote).textContent?.length ?? 0
					// A caret in the first paragraph, and a selection that reaches the second one.
					for (const end of new Set([at + 1, at + Math.min(9, size)])) {
						const taken = await driveCommand(editor, '--quote', markup, at + 1, end)
						const free =
							JSON.stringify(taken) ===
							JSON.stringify({ button: 'on', after: `${before}${quote}${after}`, undo: 'exact' })
						cases.push({
							subject: { command: 'quote', spans: 'inside' },
							observed: { quoted: free ? 'free' : JSON.stringify(taken) },
						})
					}
				}
			for (const [spans, [markup, start, end]] of Object.entries(SPANS)) {
				const { button, after } = await driveCommand(editor, '--quote', markup, start, end)
				cases.push({
					subject: { command: 'quote', spans },
					observed: { quoted: after === markup && button === 'rests' ? 'held' : after },
				})
			}
			for (const command of ['heading', 'fence', 'list', 'ordered'] as const) {
				const markup = '<blockquote><p>Load</p><p>Seal</p></blockquote>'
				const { button, after } = await driveCommand(editor, `--${command}`, markup, 1)
				cases.push({
					subject: { command, spans: 'inside' },
					observed: { quoted: after === markup && button === 'rests' ? 'held' : after },
				})
			}
			expect(region.innerHTML).toBe('<blockquote><p>Load</p><p>Seal</p></blockquote>')
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-92', 'quoted', 'free'), cases),
		).toHaveLength(2)
	})

	it('keeps the start of an ordered list through a list command while its first line stays in it', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Numbers')
		const { root, editor } = renderEditor()
		const cases: MatrixCase[] = []
		try {
			for (const subject of buildMatrixSubjects({
				command: ['list', 'ordered'],
				line: Object.keys(COUNTS),
			})) {
				const { after, undo } = await driveCommand(
					editor,
					subject.command === 'list' ? '--list' : '--ordered',
					'<p>Top</p><ol start="3"><li>Load</li><li>Seal</li><li>Tide</li></ol><p>End</p>',
					...requireValue(COUNTS[String(subject.line)]),
				)
				expect(undo).toBe('exact')
				cases.push({
					subject,
					observed: { counts: after.includes('<ol start="3"><li>Load') ? 'kept' : 'gone' },
				})
			}
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-97', 'counts', 'kept'), cases),
		).toHaveLength(1)
	})

	it('writes a list whose last item, and a quote whose last paragraph, ends in a line break, and one Undo returns the markup before', async () => {
		const { root, editor } = renderEditor()
		try {
			for (const [command, markup, end, result] of [
				[
					'--ordered',
					'<p>Top</p><ul><li>Load</li><li>Seal<br><br></li></ul>',
					11,
					'<ol><li>Top</li><li>Load</li><li>Seal<br><br></li></ol>',
				],
				[
					'--ordered',
					'<h2>Top<br><br></h2><ul><li>Load</li></ul>',
					7,
					'<ol><li>Top<br><br></li><li>Load</li></ol>',
				],
				[
					'--quote',
					'<blockquote><p>Top</p><p>Seal<br><br></p></blockquote><p>End</p>',
					7,
					'<p>Top</p><p>Seal<br><br></p><p>End</p>',
				],
			] as const)
				expect(await driveCommand(editor, command, markup, 0, end)).toMatchObject({
					after: result,
					undo: 'exact',
				})
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it.each([
		['task', 'editor-105'],
		['check', 'editor-107'],
		['list', 'editor-112'],
	] as const)(
		'moves the boxes of the selected lines with the %s command as editor.md rules, with one Undo each',
		async (name, planted) => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Tasks')
			const { root, editor } = renderEditor()
			const cases: MatrixCase[] = []
			try {
				for (const [command, boxes, turn, markup, [start, end], result, tasks] of TASKS.filter(
					([entry]) => entry === name || (name === 'list' && entry === 'ordered'),
				)) {
					const { after, button, undo } = await driveCommand(
						editor,
						requireValue(VENEER_EDITOR_COMMANDS.find((entry) => entry === `--${command}`)),
						markup,
						start,
						end,
					)
					const state = tasks === 'rests' ? ['rests', 'nothing'] : ['on off', 'exact']
					expect([state[0]?.includes(button), undo]).toStrictEqual([true, state[1]])
					cases.push({
						subject: { command, boxes, turn },
						observed: { tasks: after === result ? tasks : after },
					})
				}
			} finally {
				editor.destroy()
				root.remove()
			}
			expect(
				scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`),
			).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, planted, 'tasks', 'rests'), cases),
			).not.toHaveLength(0)
		},
	)

	it('gives the item after a split task item an open box, returns a task item without words to a paragraph at Enter, and takes the box off at Backspace before the first word, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Task keys')
		const { root, editor, control } = renderEditor()
		const cases: MatrixCase[] = []
		try {
			for (const [key, caret, markup, place, result, makes] of TASK_KEYS) {
				const { after, undo } = await driveKeys(
					editor,
					markup,
					place,
					key === 'enter' ? '{Enter}' : '{Backspace}',
				)
				expect([markup, place, undo]).toStrictEqual([markup, place, 'exact'])
				expect(control.value).toBe(editor.value)
				cases.push({
					subject: { key, caret },
					observed: { makes: after === result ? makes : after },
				})
			}
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-114', 'makes', 'pair'), cases),
		).toHaveLength(4)
	})

	it('keeps one box in front of each task item after a deletion joins two items and after a letter in front of a box, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Repairs')
		const { root, editor, region } = renderEditor()
		const cases: MatrixCase[] = []
		try {
			for (const [joint, markup, place, keys, result, mends] of REPAIRS) {
				const { after, undo } = await driveKeys(editor, markup, place, keys)
				expect([joint, undo]).toStrictEqual([joint, 'exact'])
				cases.push({ subject: { joint }, observed: { mends: after === result ? mends : after } })
			}
			// The engine changes nothing during a composition, and repairs the box after it.
			region.dispatchEvent(new CompositionEvent('compositionstart'))
			const composed = await driveKeys(editor, PAIR, [0, undefined, 0], 'x')
			expect(composed.after).toContain('<li>x<input')
			region.innerHTML = PAIR
			document.getSelection()?.collapse(region.querySelector('li'), 0)
			await userEvent.keyboard('x')
			region.dispatchEvent(new CompositionEvent('compositionend'))
			const mended = `<ul><li>${OPEN}xLoad</li><li>${DONE}Seal</li></ul>`
			cases.push({
				subject: { joint: 'composed' },
				observed: { mends: region.innerHTML === mended ? 'front' : region.innerHTML },
			})
			expect(editor.apply('--undo')).toBe(true)
			expect(region.innerHTML).toBe(PAIR)
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(scanMatrixCases(table, cases).map(({ id, detail }) => `${id} ${detail}`)).toStrictEqual(
			[],
		)
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-119', 'mends', 'front'), cases),
		).toHaveLength(3)
	})

	it('keeps one box in front of each task, the value in the control, and the way back through walks of keys and commands', async () => {
		const { root, editor } = renderEditor()
		const faults: string[] = []
		try {
			// The named seeds hold a doubled box, a box inside a mark, and an Undo right after a write of the document.
			for (const seed of [...Array(24).keys(), 27, 104, 147, 171, 183, 315])
				faults.push(...(await driveWalk(editor, seed, 12)))
		} finally {
			editor.destroy()
			root.remove()
		}
		expect(faults).toStrictEqual([])
	})

	it('keeps the document that a refresh wrote at an Undo of the keyboard', async () => {
		const { root, editor, region, control } = renderEditor()
		try {
			region.focus()
			// The step of a command removes whole blocks, which the browser puts back beside any others.
			expect(editor.apply('--ordered')).toBe(true)
			const start = region.innerHTML
			requireValue(control).value = '<p>Seal</p>'
			editor.refresh()
			expect(region.innerHTML).not.toBe(start)
			await pressKeys('{Control>}z{/Control}')
			expect(region.innerHTML).toBe('<p>Seal</p>')
			expect(editor.value).toBe('<p>Seal</p>')
			await pressKeys('{Control>}{Shift>}z{/Shift}{/Control}')
			expect(region.innerHTML).toBe('<p>Seal</p>')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('checks the item of a pressed box in one step, and leaves a locked region as it stands, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Presses')
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			target: ['box', 'words'],
			mode: ['open', 'locked', 'readonly', 'disabled'],
		})) {
			const { root, editor, region } = renderEditor()
			try {
				// The rule of the editor sheet, which lets a press through a disabled box.
				const rule = document.createElement('style')
				rule.textContent = 'li > input { pointer-events: none }'
				root.append(rule)
				region.innerHTML = PAIR
				EDIT_MODES[String(subject.mode)]?.(editor)
				await waitForFrame()
				const box = requireValue(region.querySelector('input')).getBoundingClientRect()
				const list = requireValue(region.querySelector('ul')).getBoundingClientRect()
				await userEvent.click(requireValue(region.querySelector('ul')), {
					position: {
						x: (subject.target === 'box' ? box.left + box.width / 2 : box.right + 12) - list.left,
						y: box.top + box.height / 2 - list.top,
					},
				})
				const pressed = region.innerHTML === `<ul><li>${DONE}Load</li><li>${DONE}Seal</li></ul>`
				cases.push({
					subject,
					observed: { presses: pressed ? 'yes' : region.innerHTML === PAIR ? 'no' : 'other' },
				})
				const seat = readEditorSeat(region, requireValue(document.getSelection()).getRangeAt(0))
				expect(pressed ? seat?.start : { line: 0, offset: 4 }).toStrictEqual({ line: 0, offset: 4 })
				expect(editor.apply('--undo')).toBe(pressed)
				expect(region.innerHTML).toBe(PAIR)
			} finally {
				editor.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-121', 'presses', 'yes'), cases),
		).toHaveLength(3)
	})

	it('marks the words of two task items, takes the mark off again, and leaves each box outside of it', async () => {
		const { root, editor } = renderEditor()
		try {
			const plain = `<ul><li>${OPEN}Load</li><li>${DONE}Seal it</li></ul>`
			const marked = `<ul><li>${OPEN}<b>Load</b></li><li>${DONE}<b>Seal it</b></li></ul>`
			for (const [markup, button, after] of [
				[plain, 'off', marked],
				[marked, 'on', plain],
			] as const)
				expect(await driveCommand(editor, '--bold', markup, 0, 13)).toStrictEqual({
					button,
					after,
					undo: 'exact',
				})
			expect(await driveCommand(editor, '--code', plain, 0, 5)).toStrictEqual({
				button: 'off',
				after: `<ul><li>${OPEN}<code>Load</code></li><li>${DONE}Seal it</li></ul>`,
				undo: 'exact',
			})
		} finally {
			editor.destroy()
			root.remove()
		}
	})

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
		const modes = ['open', 'locked', 'readonly', 'disabled', 'fieldset', 'composed', 'crossed']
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
				pasteMarkup(region, '<p>Late</p><p>load</p>', 'Late\nload')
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

	it.each([
		['the words of a phrase and the blocks of a page', false, 'editor-126'],
		['text alone in a fence, in code, in an item, and in a quote', true, 'editor-128'],
	] as const)(
		'writes %s in one step at a paste, and one Undo returns the markup before, as editor.md rules',
		async (_title, plain, planted) => {
			const table = filterMatrixRows(matrix, (row) => row.section === 'Pages')
			const { root, editor, region, control } = renderEditor()
			const cases: MatrixCase[] = []
			try {
				for (const [page, spot, markup, [start, end], result, lands] of PASTES.filter(
					([, , , , , outcome]) => (outcome === 'text') === plain,
				)) {
					region.innerHTML = markup
					region.focus()
					selectText(region, start, end)
					await waitForFrame()
					pasteMarkup(region, page === 'phrase' ? PHRASE : PAGE, 'One\r\nTwo')
					const after = region.innerHTML.replaceAll(/(?<=<pre>.*)<br>/gu, '\n')
					const kept = region.innerHTML
					expect(control.value).toBe(editor.value)
					expect([editor.apply('--undo'), region.innerHTML]).toStrictEqual([true, markup])
					expect([editor.apply('--redo'), region.innerHTML]).toStrictEqual([true, kept])
					cases.push({
						subject: { page, spot },
						observed: { lands: after === result ? lands : after },
					})
				}
				// The next letter stands behind the last pasted word.
				region.innerHTML = '<p>Load it</p>'
				selectText(region, 5, 5)
				await waitForFrame()
				pasteMarkup(region, plain ? '' : PAGE, 'One')
				await userEvent.keyboard('x')
				expect(region.innerHTML).toBe(
					plain ? '<p>Load Onexit</p>' : `<p>Load </p>${LATE.replace('Seal', 'Sealx')}<p>it</p>`,
				)
			} finally {
				editor.destroy()
				root.remove()
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, planted, 'lands', 'words'), cases),
			).not.toHaveLength(0)
		},
	)

	it.each([
		['no script, handler, or unsafe address', ['handler', 'address', 'script', 'picture', 'sheet']],
		[
			'the weight and the slant in the styles, and no wrapper of normal weight',
			['weight', 'slant', 'wrapper', 'thin'],
		],
		[
			'the tasks, the numbers, and the language, and no table and no blank line',
			['task', 'checklist', 'language', 'start', 'table', 'blank'],
		],
	] as const)('keeps %s of a pasted page, as editor.md rules', async (_title, shapes) => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Shapes')
		const { root, editor, region } = renderEditor()
		try {
			const cases = shapes.map((shape): MatrixCase => {
				const [page, result, keeps] = requireValue(SHAPES[shape])
				region.innerHTML = '<p><br></p>'
				region.focus()
				document.getSelection()?.collapse(region.firstChild, 0)
				pasteMarkup(region, page)
				return {
					subject: { shape },
					observed: { keeps: editor.value === result ? keeps : editor.value },
				}
			})
			await waitForFrame()
			expect('ran' in window).toBe(false)
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			const planted = shapes.some((shape) => shape === 'script') ? 'editor-132' : 'editor-131'
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, planted, 'keeps', 'format'), cases),
			).not.toHaveLength(0)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('passes a pasted page through the transform of the page before the markup law', () => {
		const heard: string[] = []
		const { root, editor, region } = renderEditor('<p>Seal</p>', {
			sanitize: (html) => {
				heard.push(html)
				return html.replace('reefers', '<b>crates</b><script>stop()</script>')
			},
		})
		try {
			region.focus()
			selectText(region, 4, 4)
			pasteMarkup(region, '<p style="font-weight:700"> the reefers</p>')
			expect(heard).toStrictEqual([
				'<p>Seal</p>',
				'<p style="font-weight:700"><b> the reefers</b></p>',
			])
			expect(editor.value).toBe('<p>Seal<strong> the crates</strong></p>')
		} finally {
			editor.destroy()
			root.remove()
		}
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

	it('holds the value in the control after each step of a person, a form, and a page, and reports each change of the value, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Control')
		const cases: MatrixCase[] = []
		for (const [path, step] of Object.entries(PATHS)) {
			const { root, editor, region, control } = renderEditor('<div>One</div>')
			const heard: string[] = []
			const reported = ['<p>One</p>']
			editor.element.addEventListener(VENEER_EDITOR_EVENTS.change, () => {
				heard.push(control.value)
				reported.push(editor.value)
			})
			try {
				region.focus()
				selectText(region, 3, 3)
				await waitForFrame()
				const state = await step(editor, control)
				await waitForDelay(0)
				const saved = ['painted', 'untouched', 'restored'].includes(path)
				const lawful = ['reset', 'bound', 'discarded', 'refresh'].includes(path)
				const kind = saved ? 'saved' : lawful ? 'lawful' : 'region'
				const held = saved ? editor.value.replaceAll('p>', 'div>') : editor.value
				cases.push({
					subject: { path },
					observed: {
						control:
							control.value === held && editor.value === (LEFT[path] ?? editor.value)
								? kind
								: control.value,
						document: state === 'clean' || state === 'dirty' ? state : 'absent',
					},
				})
				// A listener of the change reads the text that the control keeps.
				expect(heard.at(-1) ?? held).toBe(held)
				// An untouched form alone holds the value that the editor took at the start.
				expect([path, reported.at(-1), heard.length > 0]).toStrictEqual([
					path,
					editor.value,
					path !== 'untouched',
				])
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

	it('turns Undo and Redo on and off with the history, and rests both while the last step of the page stands in another editor or field, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'History')
		const first = renderEditor('<p>One</p>')
		const host = document.createElement('div')
		host.id = 'edit-other'
		host.innerHTML =
			'<button type="button" command="--undo" commandfor="edit-other">Undo</button><button type="button" command="--redo" commandfor="edit-other">Redo</button><div contenteditable="true" data-vn-editor-region><p>Two</p></div><input aria-label="Title">'
		first.root.append(host)
		const second = createVeneerEditor(host)
		const field = requireValue(host.querySelector('input'))
		const [undo, redo] = Array.from(host.querySelectorAll('button'), (button) => button)
		const cases: MatrixCase[] = []
		try {
			second.region.focus()
			selectText(second.region, 3, 3)
			for (const [history, step] of STEPS) {
				step(host)
				await waitForFrame()
				cases.push({
					subject: { history },
					observed: {
						back: undo?.ariaDisabled === 'true' ? 'rests' : 'ready',
						forth: redo?.ariaDisabled === 'true' ? 'rests' : 'ready',
					},
				})
			}
			for (const target of [first.region, field]) {
				second.region.focus()
				selectText(second.region, 3, 3)
				await userEvent.keyboard('!')
				await waitForFrame()
				expect(undo?.ariaDisabled).toBe('false')
				await userEvent.click(target)
				await userEvent.keyboard('x')
				await waitForFrame()
				const before = [first.region.innerHTML, second.region.innerHTML, field.value]
				cases.push({
					subject: { history: 'other' },
					observed: {
						back: undo?.ariaDisabled === 'true' ? 'rests' : 'ready',
						forth: redo?.ariaDisabled === 'true' ? 'rests' : 'ready',
					},
				})
				expect([second.apply('--undo'), second.apply('--redo')]).toStrictEqual([false, false])
				expect([first.region.innerHTML, second.region.innerHTML, field.value]).toStrictEqual(before)
			}
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-9', 'back', 'ready'), cases),
			).not.toHaveLength(0)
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
			'path true',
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
						: command === '--check'
							? `<ul><li>${OPEN}Seal</li></ul>`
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
				['{Control>}{Shift>}9{/Shift}{/Control}', `<ul><li>${OPEN}Seal</li></ul>`],
			] as const) {
				region.innerHTML = '<p>Seal</p>'
				region.focus()
				selectText(region, 0, 4)
				await pressKeys(keys)
				expect(region.innerHTML).toBe(markup)
			}
			expect(seen).toStrictEqual([
				'--bold',
				'--italic',
				'--code',
				'--list',
				'--ordered',
				'--quote',
				'--task',
			])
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
			await waitForDelay(0)
			expect([region.innerHTML, control.value]).toStrictEqual(['<p>Ones</p>', '<p>Ones</p>'])
			form.reset()
			// The reset stands in the control, and a read before the region follows keeps it.
			expect(new FormData(form).get('note')).toBe('<p>One</p>')
			expect([region.innerHTML, editor.value, changes]).toStrictEqual([
				'<p>Ones</p>',
				'<p>Ones</p>',
				['<p>Ones</p>'],
			])
			await waitForDelay(0)
			expect([region.innerHTML, editor.value]).toStrictEqual(['<p>One</p>', '<p>One</p>'])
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

	it('keeps the invalid mark of a failed check where a listener prevents the reset, and drops it after a reset', async () => {
		const { root, editor, region, form, control } = renderEditor('')
		control.required = true
		try {
			expect(form.checkValidity()).toBe(false)
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(0)
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				'true',
				true,
			])
			form.reset()
			await waitForDelay(0)
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				null,
				false,
			])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('returns the saved words at a press of the Reset button of its form, whose reset follows the event', async () => {
		const { root, editor, region, form, control } = renderEditor('<p>One</p>')
		const reset = document.createElement('button')
		reset.type = 'reset'
		reset.textContent = 'Reset'
		form.append(reset)
		try {
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			expect(region.innerHTML).toBe('<p>Ones</p>')
			await userEvent.click(reset)
			await waitForDelay(0)
			expect([region.innerHTML, control.value]).toStrictEqual(['<p>One</p>', '<p>One</p>'])
			expect(editor.value).toBe('<p>One</p>')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('returns the saved words and clears invalid state under a live VeneerForm reset and Reset button press', async () => {
		const { root, editor, region, form, control } = renderEditor('<p>One</p>')
		const reset = document.createElement('button')
		reset.type = 'reset'
		reset.textContent = 'Reset'
		form.append(reset)
		const model = createForm({
			fields: [{ name: 'note', control: 'editor', default: '<p>One</p>' }],
		})
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			expect([region.innerHTML, control.value, model.dirty]).toStrictEqual([
				'<p>Ones</p>',
				'<p>Ones</p>',
				true,
			])
			form.reset()
			await waitForDelay(0)
			expect([
				region.innerHTML,
				editor.value,
				control.value,
				model.values.note,
				model.dirty,
			]).toStrictEqual(['<p>One</p>', '<p>One</p>', '<p>One</p>', '<p>One</p>', false])

			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			expect(model.dirty).toBe(true)
			await userEvent.click(reset)
			await waitForDelay(0)
			expect([
				region.innerHTML,
				editor.value,
				control.value,
				model.values.note,
				model.dirty,
			]).toStrictEqual(['<p>One</p>', '<p>One</p>', '<p>One</p>', '<p>One</p>', false])

			control.required = true
			region.focus()
			await pressKeys('{Control>}a{/Control}')
			await pressKeys('{Backspace}')
			expect(form.checkValidity()).toBe(false)
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				'true',
				true,
			])
			form.reset()
			await waitForDelay(0)
			expect([
				region.innerHTML,
				region.ariaInvalid,
				region.classList.contains('is-invalid'),
			]).toStrictEqual(['<p>One</p>', null, false])
		} finally {
			adapter.destroy()
			model.destroy()
			editor.destroy()
			root.remove()
		}

		// Even where the control already holds its empty default, render.vn.form clears a failed check.
		const empty = renderEditor('')
		const emptyModel = createForm({
			fields: [{ name: 'note', control: 'editor', default: '' }],
		})
		const emptyAdapter = createVeneerForm(empty.form, { document: emptyModel, guarded: false })
		try {
			empty.control.required = true
			expect(empty.form.checkValidity()).toBe(false)
			expect([
				empty.region.ariaInvalid,
				empty.region.classList.contains('is-invalid'),
			]).toStrictEqual(['true', true])
			empty.form.reset()
			await waitForDelay(0)
			expect([
				empty.region.ariaInvalid,
				empty.region.classList.contains('is-invalid'),
			]).toStrictEqual([null, false])
		} finally {
			emptyAdapter.destroy()
			emptyModel.destroy()
			empty.editor.destroy()
			empty.root.remove()
		}
	})

	it('returns the saved words under a bare form binding reset', async () => {
		const { root, editor, region, form, control } = renderEditor('<p>One</p>')
		const model = createForm({
			fields: [{ name: 'note', control: 'editor', default: '<p>One</p>' }],
		})
		const binding = createFormBinding(form, model)
		try {
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			expect([region.innerHTML, control.value, model.dirty]).toStrictEqual([
				'<p>Ones</p>',
				'<p>Ones</p>',
				true,
			])
			form.reset()
			await waitForDelay(0)
			expect([
				region.innerHTML,
				editor.value,
				control.value,
				model.values.note,
				model.dirty,
			]).toStrictEqual(['<p>One</p>', '<p>One</p>', '<p>One</p>', '<p>One</p>', false])
		} finally {
			binding.destroy()
			model.destroy()
			editor.destroy()
			root.remove()
		}
	})

	it('returns to the value of the control where the document of a bare form binding discarded the text before a reset, whether the page cancels it or not', async () => {
		for (const canceled of [false, true]) {
			const { root, editor, region, form, control } = renderEditor('<p>One</p>')
			const model = createForm({
				fields: [{ name: 'note', control: 'editor', default: '<p>One</p>' }],
			})
			const stop = new AbortController()
			for (const signal of canceled ? [stop.signal] : [])
				form.addEventListener('reset', (event) => event.preventDefault(), { signal })
			const binding = createFormBinding(form, model)
			try {
				region.focus()
				selectText(region, 3, 3)
				await userEvent.keyboard('s')
				model.clear()
				expect([region.innerHTML, control.value]).toStrictEqual(['<p>Ones</p>', '<p>One</p>'])
				form.reset()
				await waitForDelay(0)
				expect([
					region.innerHTML,
					editor.value,
					control.value,
					model.values.note,
					model.dirty,
				]).toStrictEqual(['<p>One</p>', '<p>One</p>', '<p>One</p>', '<p>One</p>', false])
			} finally {
				stop.abort()
				binding.destroy()
				model.destroy()
				editor.destroy()
				root.remove()
			}
		}
	})

	it('writes the lawful form of the default into the control after a reset of a form with no binding', async () => {
		const { root, editor, region, form, control } = renderEditor('<p><b>One</b></p>')
		try {
			region.focus()
			selectText(region, 3, 3)
			await userEvent.keyboard('s')
			expect(control.value).toBe('<p><strong>Ones</strong></p>')
			form.reset()
			expect(control.value).toBe('<p><b>One</b></p>')
			await waitForDelay(0)
			expect([region.innerHTML, editor.value, control.value]).toStrictEqual(
				Array(3).fill('<p><strong>One</strong></p>'),
			)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('leaves the form document clean after a reset and a letter in another field where the saved value stands outside the markup law', async () => {
		for (const [presented, canceled, keys] of [
			[true, true, ''],
			[true, false, ''],
			[false, true, ''],
			[false, false, ''],
			[true, false, 's'],
			[false, false, 's'],
		] as const) {
			const { root, editor, region, form, control } = renderEditor('<p><b>One</b></p>')
			const title = document.createElement('input')
			title.name = 'title'
			form.append(title)
			const inputs = createRecorder<readonly [Event]>()
			const model = createForm({
				fields: [
					{ name: 'note', control: 'editor', default: '<p><b>One</b></p>' },
					{ name: 'title', control: 'text' },
				],
			})
			const stop = new AbortController()
			for (const signal of canceled ? [stop.signal] : [])
				form.addEventListener('reset', (event) => event.preventDefault(), { signal })
			const adapter = presented
				? createVeneerForm(form, { document: model, guarded: false })
				: createFormBinding(form, model)
			try {
				region.focus()
				selectText(region, 3, 3)
				for (const key of keys) await userEvent.keyboard(key)
				expect(editor.value).toBe(`<p><strong>One${keys}</strong></p>`)
				control.addEventListener('input', inputs.handler)
				// The focus moves first, because a repaint of the binding for the move hides a late write of the editor.
				title.focus()
				await waitForDelay(0)
				form.reset()
				await waitForDelay(0)
				await userEvent.keyboard('x{Backspace}')
				expect([
					region.innerHTML,
					editor.value,
					control.value,
					model.values.note,
					model.dirty,
					inputs.count,
				]).toStrictEqual([
					'<p><strong>One</strong></p>',
					'<p><strong>One</strong></p>',
					'<p><b>One</b></p>',
					'<p><b>One</b></p>',
					false,
					0,
				])
			} finally {
				stop.abort()
				adapter.destroy()
				model.destroy()
				editor.destroy()
				root.remove()
			}
		}
	})

	it('leaves the saved text in the control after a bound reset during a composition, and after a transform that throws', async () => {
		for (const [composes, broken] of [
			[true, false],
			[false, true],
			[true, true],
		] as const) {
			const failure = new Error('No transform')
			const reads: string[] = []
			const faults: unknown[] = []
			const { root, editor, region, form, control } = renderEditor('<p><b>One</b></p>', {
				sanitize: (html) => {
					// The start and the first paint of the form document pass, and the reset fails.
					if (broken && reads.length > 1) throw failure
					reads.push(html)
					return html
				},
			})
			const title = document.createElement('input')
			title.name = 'title'
			form.append(title)
			const inputs = createRecorder<readonly [Event]>()
			const release = recordWindowErrors(window, (event) => faults.push(event.error))
			const model = createForm({
				fields: [
					{ name: 'note', control: 'editor', default: '<p><b>One</b></p>' },
					{ name: 'title', control: 'text' },
				],
			})
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			try {
				control.addEventListener('input', inputs.handler)
				region.focus()
				selectText(region, 3, 3)
				for (const name of composes ? ['compositionstart'] : [])
					region.dispatchEvent(new CompositionEvent(name))
				form.reset()
				await waitForDelay(0)
				for (const name of composes ? ['compositionend'] : [])
					region.dispatchEvent(new CompositionEvent(name))
				title.dispatchEvent(new InputEvent('input', { bubbles: true }))
				expect([control.value, model.values.note, model.dirty, inputs.count]).toStrictEqual([
					'<p><b>One</b></p>',
					'<p><b>One</b></p>',
					false,
					0,
				])
				expect(faults).toStrictEqual(broken ? [failure] : [])
				// The next letter of the person reaches the control again.
				await userEvent.keyboard('s')
				expect([control.value, inputs.count]).toStrictEqual(['<p><strong>Ones</strong></p>', 1])
			} finally {
				release()
				adapter.destroy()
				model.destroy()
				editor.destroy()
				root.remove()
			}
		}
	})

	it('shows the text that a form document paints as its form is built, cleared, or filled, writes nothing over it, and adds the next letters to it', async () => {
		const readings: unknown[] = []
		for (const [step, composes] of [
			['build', false],
			['clear', false],
			['fill', false],
			['build', true],
			['clear', true],
			['fill', true],
		] as const) {
			const reads: string[] = []
			const { root, editor, region, form, control } = renderEditor('', {
				sanitize: (html) => {
					reads.push(html)
					return html
				},
			})
			const inputs = createRecorder<readonly [Event]>()
			const model = createForm({
				fields: [
					{ name: 'note', control: 'editor', default: '<p><b>Saved</b></p>' },
					{ name: 'title', control: 'text' },
				],
			})
			const adapters =
				step === 'build' ? [] : [createVeneerForm(form, { document: model, guarded: false })]
			try {
				region.focus()
				for (const _ of adapters) {
					selectText(region, 5, 5)
					await userEvent.keyboard('s')
				}
				const before = region.innerHTML
				control.addEventListener('input', inputs.handler)
				for (const name of composes ? ['compositionstart'] : [])
					region.dispatchEvent(new CompositionEvent(name))
				const renders: string[] = []
				const stop = new AbortController()
				window.addEventListener('render.vn.form', () => renders.push(region.innerHTML), {
					signal: stop.signal,
				})
				adapters.push(...requireValue(PAINTS[step])(form, model))
				stop.abort()
				expect(region.innerHTML === before).toBe(composes)
				expect(renders.at(-1)).toBe(region.innerHTML)
				// The painted text takes the place of a word that the keyboard composes, as it does at a refresh.
				for (const name of composes ? ['compositionend'] : []) {
					await userEvent.keyboard('x')
					region.dispatchEvent(new CompositionEvent(name))
				}
				const shown = [region.innerHTML, control.value, model.values.note, inputs.count]
				// A paint that leaves the note as it stands reads no markup and moves no caret.
				const count = reads.length
				selectText(region, 3, 3)
				model.fill('title', 'Dock')
				expect(reads).toHaveLength(count)
				await userEvent.keyboard('ab')
				readings.push([
					step,
					shown,
					[editor.value, control.value, model.values.note, inputs.count],
					document.activeElement === region,
				])
			} finally {
				for (const adapter of adapters) adapter.destroy()
				model.destroy()
				editor.destroy()
				root.remove()
			}
		}
		const expected = [
			['build', 'Saved', 'Savabed'],
			['clear', 'Saved', 'Savabed'],
			['fill', 'Filed', 'Filabed'],
		].map(([step, saved, typed]) => [
			step,
			[`<p><strong>${saved}</strong></p>`, `<p><b>${saved}</b></p>`, `<p><b>${saved}</b></p>`, 0],
			[...Array(3).fill(`<p><strong>${typed}</strong></p>`), 2],
			true,
		])
		expect(readings).toStrictEqual([...expected, ...expected])
	})

	it('shows the text that the browser restores as a person returns to the page, writes nothing over it, and adds the next letter to it', async () => {
		const engine = new URL('../../../src/browser/index.ts', import.meta.url).href
		const markup = EDITOR_MARKUP.replace(
			/<\/div>\s*$/u,
			'<textarea name="note" hidden data-vn-editor-control></textarea></div>',
		)
		const [url, next] = [
			`<!doctype html><form>${markup}</form><script type="module">
				import { createVeneerEditor } from '${engine}'
				const { control } = createVeneerEditor(document.querySelector('[data-vn-editor]'))
				control.addEventListener('input', () => { document.body.dataset.heard = '' })
				addEventListener('pageshow', () => { document.body.dataset.shown = '' })
			</script>`,
			'<!doctype html><body data-shown="">',
		].map((page) => URL.createObjectURL(new Blob([page], { type: 'text/html' })))
		const frame = document.createElement('iframe')
		const readings: unknown[] = []
		try {
			frame.src = requireValue(url)
			document.body.append(frame)
			for (const keys of ['Dock 4', 's', '']) {
				await waitForCondition(
					'the page with the editor shows',
					() => frame.contentDocument?.querySelectorAll('[data-shown] textarea').length === 1,
					{ budget: 30_000 },
				)
				const page = requireValue(frame.contentDocument)
				const region = requireValue(page.querySelector<HTMLElement>('[data-vn-editor-region]'))
				const control = requireValue(page.querySelector('textarea'))
				const heard = 'heard' in page.body.dataset
				readings.push([region.innerHTML, control.value, heard])
				region.focus()
				page.getSelection()?.selectAllChildren(region.querySelector('strong') ?? region)
				page.getSelection()?.collapseToEnd()
				for (const key of keys) await userEvent.keyboard(key)
				readings.push([region.innerHTML, control.value])
				// A text that the page wrote outside the markup law comes back as it stood.
				control.value = control.value.replace('Dock 4', '<b>Dock 4</b>')
				// A script that reloads a page restores nothing, and a return to it does.
				page.location.href = requireValue(next)
				await waitForCondition(
					'the next page shows',
					() => frame.contentDocument?.querySelectorAll('body[data-shown]:empty').length === 1,
				)
				frame.contentWindow?.history.back()
			}
			expect(readings).toStrictEqual([
				['<p><br></p>', '', false],
				['<p>Dock 4</p>', '<p>Dock 4</p>'],
				['<p><strong>Dock 4</strong></p>', '<p><b>Dock 4</b></p>', false],
				['<p><strong>Dock 4s</strong></p>', '<p><strong>Dock 4s</strong></p>'],
				['<p><strong>Dock 4s</strong></p>', '<p><strong><b>Dock 4</b>s</strong></p>', false],
				['<p><strong>Dock 4s</strong></p>', '<p><strong><b>Dock 4</b>s</strong></p>'],
			])
		} finally {
			frame.remove()
			for (const address of [url, next]) URL.revokeObjectURL(requireValue(address))
		}
	})

	it.each([
		{
			way: 'enters the region and types',
			act: async (region: HTMLElement) => {
				region.focus()
				const selection = region.ownerDocument.getSelection()
				selection?.selectAllChildren(region)
				selection?.collapseToEnd()
				await userEvent.keyboard('s')
			},
			held: false,
			text: '<p><strong>Dock 4s</strong></p>',
		},
		{
			way: 'types in a region that already holds the focus',
			act: async () => {
				await userEvent.keyboard('s')
			},
			held: true,
			text: '<p><strong>sDock 4</strong></p>',
		},
		{
			way: 'pastes in a region that already holds the focus',
			act: async (region: HTMLElement) => {
				pasteText(region, 'At ')
			},
			held: true,
			text: '<p><strong>At Dock 4</strong></p>',
		},
		{
			way: 'presses a button of the toolbar',
			act: async (region: HTMLElement) => {
				requireValue(
					region.ownerDocument.querySelector<HTMLButtonElement>('[command="--list"]'),
				).click()
			},
			held: false,
			text: '<ul><li><strong>Dock 4</strong></li></ul>',
		},
	])(
		'keeps a text that the browser restores while the page loads when a person $way',
		async ({ act, held, text }) => {
			const frame = document.createElement('iframe')
			document.body.append(frame)
			const page = requireValue(frame.contentDocument)
			// A document that a script opens and does not close stays a page that loads.
			page.open()
			page.write(
				EDITOR_MARKUP.replace(
					/<\/div>\s*$/u,
					'<textarea hidden data-vn-editor-control></textarea></div>',
				),
			)
			const editor = createVeneerEditor(requireValue(page.querySelector('[data-vn-editor]')))
			const control = requireValue(page.querySelector('textarea'))
			try {
				expect(page.readyState).toBe('loading')
				for (const region of held ? [editor.region] : []) region.focus()
				control.value = '<p><b>Dock 4</b></p>'
				await act(editor.region)
				expect([editor.region.innerHTML, control.value]).toStrictEqual([text, text])
			} finally {
				editor.destroy()
				page.close()
				frame.remove()
			}
		},
	)

	it('leaves the words of the region at a focus after a script of a loaded page writes the control', () => {
		const { root, editor, region, control } = renderEditor('<p>Dock 4</p>')
		try {
			control.value = '# Dock 4'
			region.focus()
			expect([region.innerHTML, control.value]).toStrictEqual(['<p>Dock 4</p>', '# Dock 4'])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('keeps the invalid mark after a bare binding reset and a refresh while the control fails, and drops it at a refresh that loads words', async () => {
		const { root, editor, region, form, control } = renderEditor('')
		control.required = true
		const model = createForm({ fields: [{ name: 'note', control: 'editor', default: '' }] })
		const binding = createFormBinding(form, model)
		try {
			expect(form.checkValidity()).toBe(false)
			form.reset()
			await waitForDelay(0)
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				'true',
				true,
			])
			editor.refresh()
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				'true',
				true,
			])
			model.fill('note', '<p>One</p>')
			editor.refresh()
			expect([region.ariaInvalid, region.classList.contains('is-invalid')]).toStrictEqual([
				null,
				false,
			])
		} finally {
			binding.destroy()
			model.destroy()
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
			expect([control.hidden, region.innerHTML, control.value, editor.value]).toStrictEqual([
				true,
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

	it('returns the tasks, the start of a list, and the language of a fence to the Markdown that filled its control, beside a Markdown whose script, event attributes, and script address reach no element', () => {
		const text =
			'- [x] Charge the scanner\n- [ ] Clear the ramp\n\n3. Load the reefers\n4. Seal the doors\n\n```ts\nconst dock = 4\n```'
		const markup =
			'Hold <b onclick="stop()">dock 4</b> <a href="javascript:stop()">Plan</a> [Crew](javascript:stop()) <script>stop()</script>'
		const host = render('<div class="prose"></div>')
		const { root, editor, region, control } = renderEditor(renderMarkdownHTML(parseMarkdown(text)))
		try {
			host.innerHTML = renderMarkdownHTML(parseMarkdown(markup))
			expect(host.innerHTML).toBe(
				'<p>Hold <b>dock 4</b> <a>Plan</a> <a>Crew</a> &lt;script&gt;stop()&lt;/script&gt;</p>',
			)
			expect(region.querySelectorAll('li input, ol[start="3"], code.language-ts')).toHaveLength(4)
			expect(renderMarkdown(htmlToMarkdown(parseDocument(editor.value)))).toBe(text)
			// Control: the value of another list start leaves as another text.
			control.value = control.value.replace('start="3"', 'start="5"')
			editor.refresh()
			expect(renderMarkdown(htmlToMarkdown(parseDocument(editor.value)))).toBe(
				text.replace('3. ', '5. ').replace('4. ', '6. '),
			)
		} finally {
			editor.destroy()
			root.remove()
			host.remove()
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

	it('says required and invalid on the region as its control does, and takes the focus as the first invalid control of its form, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'States')
		const cases: MatrixCase[] = []
		for (const [form, step] of Object.entries(EDIT_FORMS)) {
			const parts = renderEditor()
			const { root, editor, region, control } = parts
			try {
				parts.form.addEventListener('submit', (event) => event.preventDefault())
				control.required = true
				await waitForFrame()
				await step(parts)
				await waitForFrame()
				const says = [region.ariaRequired, region.ariaInvalid, region.className].join()
				cases.push({
					subject: { form },
					observed: {
						tells:
							new Map([
								['true,,', 'required'],
								['true,true,is-invalid', 'invalid'],
								[',true,is-invalid', 'wrong'],
								[',,', 'nothing'],
							]).get(says) ?? says,
					},
				})
			} finally {
				editor.destroy()
				expect([region.ariaRequired, region.ariaInvalid, region.className]).toStrictEqual([
					null,
					null,
					'',
				])
				root.remove()
			}
		}
		const root = render(EDITOR_MARKUP)
		const bare = createVeneerEditor(requireValue(root.querySelector<HTMLElement>('#edit-host')))
		cases.push({
			subject: { form: 'bare' },
			observed: {
				tells: bare.region.matches('[aria-required], [aria-invalid]') ? 'other' : 'nothing',
			},
		})
		bare.destroy()
		root.remove()
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-134', 'tells', 'required'), cases),
		).toHaveLength(1)
	})

	it.each([
		['takes the focus from', 'later', 'beforeend'],
		['leaves the focus to', 'earlier', 'afterbegin'],
	] as const)(
		'is invalid after a check of its form, and %s a control that fails %s',
		async (_title, _place, place) => {
			const { root, editor, region, control, form } = renderEditor()
			try {
				const fields = `<input required form="edit-form" aria-label="Berth">`
				root.insertAdjacentHTML(place, `${fields}<button form="edit-form">Send</button>`)
				control.required = true
				await userEvent.click(requireValue(root.querySelector('button[form]')))
				await expect
					.poll(() => document.activeElement)
					.toBe(place === 'beforeend' ? region : root.querySelector('input'))
				await waitForFrame()
				expect(document.activeElement).toBe(
					place === 'beforeend' ? region : root.querySelector('input'),
				)
				expect([region.ariaInvalid, form.matches(':invalid')]).toStrictEqual(['true', true])
			} finally {
				editor.destroy()
				root.remove()
			}
		},
	)

	it('marks the field of a prompt whose address it refuses, and clears the mark at the next letter, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Fields')
		const { root, scope, region, opener, field, read } = await openPrompt()
		const cases: MatrixCase[] = []
		try {
			await userEvent.fill(field(), 'javascript:stop()')
			await userEvent.keyboard('{Enter}')
			cases.push({ subject: { entry: 'refused' }, observed: { field: read() } })
			expect([region.innerHTML, document.activeElement]).toStrictEqual([PLAN, field()])
			await userEvent.keyboard('x')
			cases.push({ subject: { entry: 'letter' }, observed: { field: read() } })
			await userEvent.keyboard('{Enter}')
			expect(read()).toBe('marked')
			await userEvent.click(opener)
			await expect.poll(() => document.querySelector('.popover')).toBeNull()
			await userEvent.click(opener)
			cases.push({ subject: { entry: 'closed' }, observed: { field: read() } })
			const button = requireValue(
				document.querySelector<HTMLButtonElement>('.popover [command="--link"]'),
			)
			button.value = 'blob:x'
			button.click()
			cases.push({ subject: { entry: 'value' }, observed: { field: read() } })
			button.value = ''
			const held = field()
			await userEvent.fill(held, '')
			await userEvent.keyboard('{Enter}')
			expect(read()).toBe('marked')
			held.value = '/plan'
			await userEvent.keyboard('{Enter}')
			cases.push({
				subject: { entry: 'linked' },
				observed: { field: held.matches('[aria-invalid], .is-invalid') ? 'marked' : 'clean' },
			})
			expect(region.querySelector('a')?.getAttribute('href')).toBe('/plan')
		} finally {
			scope.destroy()
			root.remove()
			document.querySelector('.popover')?.remove()
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-138', 'field', 'marked'), cases),
		).toHaveLength(4)
	})

	it('links the selection to an address without a scheme from the prompt', async () => {
		const { root, scope, region, field } = await openPrompt()
		try {
			await userEvent.fill(field(), '/plan?berth=4')
			await userEvent.keyboard('{Enter}')
			expect(region.innerHTML).toBe('<p>Read the <a href="/plan?berth=4">plan</a> now</p>')
		} finally {
			scope.destroy()
			root.remove()
			document.querySelector('.popover')?.remove()
		}
	})

	it('paints the text that the address takes while the prompt is open, and removes the paint as it closes, as editor.md rules', async () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Paints')
		const cases: MatrixCase[] = []
		for (const [prompt, step] of Object.entries(EDIT_PROMPTS)) {
			const linked = prompt === 'caret'
			const parts = await openPrompt(linked)
			try {
				await step(parts)
				await expect
					.poll(() => readHighlightText('vn-selection').join())
					.toBe(prompt === 'selection' || prompt === 'caret' ? 'plan' : '')
				const text = readHighlightText('vn-selection').join()
				cases.push({
					subject: { prompt },
					observed: { paints: text === '' ? 'nothing' : linked ? 'whole' : 'words' },
				})
				expect(CSS.highlights.has('vn-selection')).toBe(text !== '')
			} finally {
				parts.scope.destroy()
				parts.root.remove()
				document.querySelector('.popover')?.remove()
			}
		}
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-139', 'paints', 'whole'), cases),
		).toHaveLength(1)
	})

	it('leaves the paint of another editor as its own prompt closes', async () => {
		const parts = await openPrompt()
		const range = document.createRange()
		range.selectNodeContents(parts.opener)
		try {
			CSS.highlights.get('vn-selection')?.add(range)
			parts.scope.destroy()
			expect(readHighlightText('vn-selection')).toStrictEqual(['Link to'])
		} finally {
			CSS.highlights.delete('vn-selection')
			parts.root.remove()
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
			const [link, list] = [press('--link'), press('--list')]
			link.className = 'btn btn-body'
			list.className = 'btn active'
			const next = createVeneerEditor(editor.element)
			region.focus()
			selectText(region, 1, 1)
			await waitForFrame()
			expect([link.className, list.className]).toStrictEqual(['btn btn-body disabled', 'btn'])
			next.destroy()
			expect([link.className, list.className]).toStrictEqual(['btn btn-body', 'btn active'])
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

	it('keeps the focus in the region through a press on its own button of a toolbar, and gives it to a pressed button of another host', async () => {
		const { root, editor, region, press } = renderEditor('<p>One</p>')
		const other = document.createElement('button')
		other.type = 'button'
		other.textContent = 'Show the plan'
		other.setAttribute('command', '--show')
		other.setAttribute('commandfor', 'edit-plan')
		const plan = document.createElement('div')
		plan.id = 'edit-plan'
		root.append(plan)
		press('--bold').after(other)
		try {
			region.focus()
			selectText(region, 0, 3)
			await userEvent.click(press('--bold'))
			expect(document.activeElement).toBe(region)
			expect(region.innerHTML).toBe('<p><b>One</b></p>')
			await userEvent.click(other)
			expect(document.activeElement).toBe(other)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('reads no button again for a selection and a key outside of the region, after the selection left it', async () => {
		const { root, editor, region, press } = renderEditor('<p>One</p>')
		const words = document.createElement('p')
		words.textContent = 'Seal the trailer'
		root.append(words)
		const text = requireValue(words.firstChild)
		const writes = createRecorder<readonly [MutationRecord[], MutationObserver]>()
		const observer = new MutationObserver(writes.handler)
		observer.observe(press('--bold'), { attributes: true })
		try {
			region.focus()
			selectText(region, 0, 3)
			await waitForFrame()
			document.getSelection()?.setBaseAndExtent(text, 0, text, 4)
			// Control: the move out of the region writes the state of the buttons.
			await waitForCondition('the move writes the buttons', () => writes.count > 0)
			await waitForFrame()
			const left = writes.count
			document.getSelection()?.setBaseAndExtent(text, 5, text, 8)
			await waitForFrame()
			expect(writes.count).toBe(left)
			region.setAttribute('contenteditable', 'false')
			region.tabIndex = 0
			await waitForFrame()
			const locked = writes.count
			region.focus()
			await userEvent.keyboard('{Shift}')
			await waitForFrame()
			expect(document.activeElement).toBe(region)
			expect(writes.count).toBe(locked)
			region.setAttribute('contenteditable', 'true')
			await waitForFrame()
			const open = writes.count
			region.focus()
			selectText(region, 0, 3)
			await waitForFrame()
			expect(writes.count).toBeGreaterThan(open)
		} finally {
			observer.disconnect()
			editor.destroy()
			root.remove()
		}
	})

	it('passes the markup of a control, of a region at the start with no control or an empty one, and of a paste outside a fence and code through the transform of the page before the markup law', () => {
		const root = document.body.appendChild(document.createElement('main'))
		const heard: string[] = []
		const starts = [
			'',
			'<textarea data-vn-editor-control></textarea>',
			'<textarea data-vn-editor-control>&lt;div&gt;Dock&lt;/div&gt;</textarea>',
		].map((control) => {
			const host = root.appendChild(document.createElement('div'))
			host.innerHTML = `<div contenteditable="true" data-vn-editor-region><div>Seal</div></div>${control}`
			const editor = createVeneerEditor(host, {
				sanitize: (html) => {
					heard.push(html)
					return html.replace(/Seal|Dock/u, 'Moor')
				},
			})
			const read = [editor.value, editor.region.innerHTML, editor.control?.value]
			editor.region.focus()
			selectText(editor.region, 4, 4)
			pasteMarkup(editor.region, '<u> Seal</u>')
			read.push(editor.value)
			for (const markup of ['<pre>Dock</pre>', '<p><code>Dock</code></p>']) {
				editor.region.innerHTML = markup
				selectText(editor.region, 4, 4)
				pasteMarkup(editor.region, '<u> Seal</u>', ' Seal')
				read.push(editor.region.innerHTML)
			}
			editor.destroy()
			return read
		})
		root.remove()
		const plain = ['<pre>Dock Seal</pre>', '<p><code>Dock Seal</code></p>']
		expect(starts).toStrictEqual([
			['<p>Moor</p>', '<p>Moor</p>', undefined, '<p>Moor Moor</p>', ...plain],
			['<p>Moor</p>', '<p>Moor</p>', '<p>Moor</p>', '<p>Moor Moor</p>', ...plain],
			['<p>Moor</p>', '<p>Moor</p>', '<p>Moor</p>', '<p>Moor Moor</p>', ...plain],
		])
		expect(heard).toStrictEqual([
			'<div>Seal</div>',
			'<u> Seal</u>',
			'<div>Seal</div>',
			'<u> Seal</u>',
			'<div>Dock</div>',
			'<u> Seal</u>',
		])
	})

	it('changes the selected text at a press of each button, and changes it back at a second press', async () => {
		const { root, editor, region, press } = renderEditor()
		try {
			for (const [name, before, [start, end], after, second] of [
				['--bold', '<p>Seal it</p>', [0, 4], '<p><b>Seal</b> it</p>', '<p>Seal it</p>'],
				['--italic', '<p>Seal it</p>', [0, 4], '<p><i>Seal</i> it</p>', '<p>Seal it</p>'],
				['--code', '<p>Seal it</p>', [0, 4], '<p><code>Seal</code> it</p>', '<p>Seal it</p>'],
				[
					'--link',
					'<p>Seal it</p>',
					[0, 4],
					'<p><a href="https://example.test/">Seal</a> it</p>',
					'<p><a href="https://example.test/">Seal</a> it</p>',
				],
				[
					'--unlink',
					'<p><a href="#berth">Seal</a> it</p>',
					[0, 4],
					'<p>Seal it</p>',
					'<p>Seal it</p>',
				],
				['--heading', '<p>Seal</p><p>Load</p>', [2, 2], '<h2>Seal</h2><p>Load</p>', undefined],
				[
					'--quote',
					'<p>Seal</p><p>Load</p>',
					[2, 2],
					'<blockquote>Seal</blockquote><p>Load</p>',
					undefined,
				],
				['--fence', '<p>Seal</p><p>Load</p>', [2, 2], '<pre>Seal</pre><p>Load</p>', undefined],
				[
					'--list',
					'<p>Seal</p><p>Load</p>',
					[0, 8],
					'<ul><li>Seal</li><li>Load</li></ul>',
					undefined,
				],
				[
					'--ordered',
					'<p>Seal</p><p>Load</p>',
					[0, 8],
					'<ol><li>Seal</li><li>Load</li></ol>',
					undefined,
				],
				[
					'--task',
					'<p>Seal</p><p>Load</p>',
					[0, 8],
					`<ul><li>${OPEN}Seal</li><li>${OPEN}Load</li></ul>`,
					'<ul><li>Seal</li><li>Load</li></ul>',
				],
				[
					'--check',
					`<ul><li>${OPEN}Seal</li><li>${DONE}Load</li></ul>`,
					[1, 8],
					`<ul><li>${DONE}Seal</li><li>${DONE}Load</li></ul>`,
					`<ul><li>${OPEN}Seal</li><li>${OPEN}Load</li></ul>`,
				],
			] as const) {
				region.innerHTML = before
				region.focus()
				selectText(region, start, end)
				await waitForFrame()
				press(name).click()
				const first = region.innerHTML
				press(name).click()
				expect([name, first, region.innerHTML]).toStrictEqual([name, after, second ?? before])
			}
			// The last step of the walk opened the boxes.
			const [open, done] = [region.innerHTML, region.innerHTML.replaceAll(OPEN, DONE)]
			press('--undo').click()
			expect(region.innerHTML).toBe(done)
			press('--redo').click()
			expect(region.innerHTML).toBe(open)
			// A submit button takes the address of the field in its own form.
			region.innerHTML = '<p>Seal it</p>'
			selectText(region, 0, 4)
			root.insertAdjacentHTML(
				'beforeend',
				'<form novalidate><input type="url" value="/plan"><button type="submit" command="--link" commandfor="edit-host">Set</button></form>',
			)
			requireValue(root.querySelector<HTMLElement>('form[novalidate] button')).click()
			expect(region.innerHTML).toBe('<p><a href="/plan">Seal</a> it</p>')
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('reports each command before it writes, from a button, a shortcut, a pressed box, Enter and Backspace in a task, and a call, and none for an Undo and a Redo of the keyboard', async () => {
		const seen: Array<readonly [string, string | undefined, string]> = []
		const changes = createRecorder<readonly [Event]>()
		const { root, editor, region } = renderEditor('', {
			on: {
				command: ({ detail }) =>
					seen.push([detail.command, detail.trigger?.textContent ?? undefined, region.innerHTML]),
				change: changes.handler,
			},
		})
		// The rule of the editor sheet, which lets a press through a disabled box.
		const rule = document.createElement('style')
		rule.textContent = 'li > input { pointer-events: none }'
		root.append(rule)
		const task = `<ul><li>${OPEN}Load</li></ul>`
		try {
			for (const [source, command, trigger, before, place, after] of [
				['button', '--bold', 'bold', '<p>Load</p>', [0, 0, 0, 4], '<p><b>Load</b></p>'],
				['shortcut', '--code', undefined, '<p>Load</p>', [0, 0, 0, 4], '<p><code>Load</code></p>'],
				['box', '--check', undefined, task, [0, 1, 2, 2], `<ul><li>${DONE}Load</li></ul>`],
				['Enter', '--list', undefined, BLANK, [1, 1, 1, 1], `${task}<p><br></p>`],
				['Backspace', '--task', undefined, task, [0, 1, 1, 1], '<ul><li>Load</li></ul>'],
				[
					'call',
					'--quote',
					undefined,
					'<p>Load</p>',
					[0, 0, 0, 4],
					'<blockquote>Load</blockquote>',
				],
			] as const) {
				region.innerHTML = before
				region.focus()
				const [index, child, start, end] = place
				const text = requireValue(
					[...region.querySelectorAll('li, p')][index]?.childNodes[child] ?? null,
				)
				document.getSelection()?.setBaseAndExtent(text, start, text, end)
				await waitForFrame()
				const count = changes.count
				await SOURCES[source](editor)
				expect([region.innerHTML, seen.splice(0)]).toStrictEqual([
					after,
					[[command, trigger, before]],
				])
				expect([command, changes.count]).toStrictEqual([command, count + 1])
			}
			for (const [keys, markup] of [
				['{Control>}z{/Control}', '<p>Load</p>'],
				['{Control>}y{/Control}', '<blockquote>Load</blockquote>'],
			] as const) {
				await pressKeys(keys)
				expect([region.innerHTML, seen]).toStrictEqual([markup, []])
			}
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it.each(['div', 'form'])(
		'shows each format that holds the selection on the toolbar of an editor inside a %s, and the kind of list beside the boxes',
		async (tag) => {
			const { root, editor, region, press } = renderEditor()
			const outer = root.appendChild(document.createElement(tag))
			outer.innerHTML = '<input type="url" aria-label="Site" value="/site">'
			outer.append(editor.element)
			try {
				for (const [markup, [start, end], pressed, formats] of [
					[
						`<ul><li>${OPEN}Load</li></ul>`,
						[3, 3],
						['true', 'false', 'true'],
						['--list', '--task'],
					],
					[
						`<ol><li>${OPEN}Load</li></ol>`,
						[3, 3],
						['false', 'true', 'true'],
						['--ordered', '--task'],
					],
					['<ul><li>Load</li><li>Seal</li></ul>', [1, 7], ['true', 'false', 'false'], ['--list']],
					// A part of the selection outside the list and without a box holds neither format.
					[`<ul><li>${OPEN}Load</li></ul><p>Seal</p>`, [2, 7], ['false', 'false', 'false'], []],
				] as const) {
					region.innerHTML = markup
					region.focus()
					selectText(region, start, end)
					const buttons = ['--list', '--ordered', '--task'].map(press)
					await expect
						.poll(() => buttons.map(({ ariaPressed }) => ariaPressed))
						.toStrictEqual(pressed)
					expect(buttons.map((button) => String(button.matches('.active')))).toStrictEqual(pressed)
					expect([...editor.formats]).toStrictEqual(formats)
				}
				// The fields of a form around the host hold no address for a link of the toolbar.
				region.innerHTML = '<p>Load it</p>'
				selectText(region, 0, 4)
				await waitForFrame()
				press('--link').value = ''
				press('--link').click()
				expect(region.innerHTML).toBe('<p>Load it</p>')
				expect(outer.querySelector('.is-invalid')).toBeNull()
			} finally {
				editor.destroy()
				root.remove()
			}
		},
	)

	it('opens no prompt without the popover engine, and closes the prompt with a button that hides', async () => {
		const root = render(EDITOR_MARKUP + EDITOR_PROMPT)
		const region = requireValue(root.querySelector<HTMLElement>('[data-vn-editor-region]'))
		const opener = requireValue(root.querySelector<HTMLElement>('#edit-prompt'))
		region.innerHTML = PLAN
		try {
			for (const [plugins, count] of [
				[[createVeneerEditorPlugin()], 0],
				[[createBootstrapPopoverPlugin({ boot: true }), createVeneerEditorPlugin()], 1],
			] as const) {
				const scope = createVeneer(root, { plugins })
				region.focus()
				selectText(region, 9, 13)
				await waitForFrame()
				opener.click()
				await waitForFrame()
				expect(document.querySelectorAll('.popover')).toHaveLength(count)
				opener.hidden = count === 1
				await expect.poll(() => document.querySelector('.popover')).toBeNull()
				scope.destroy()
			}
		} finally {
			root.remove()
			document.querySelector('.popover')?.remove()
		}
	})

	it('hears no submit of a prompt without novalidate for an address without a scheme', async () => {
		const { root, scope, region, field } = await openPrompt()
		const form = requireValue(field().form)
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', submits.handler)
		try {
			form.noValidate = false
			await userEvent.fill(field(), '/plan')
			await userEvent.keyboard('{Enter}')
			expect([submits.count, region.innerHTML]).toStrictEqual([0, PLAN])
			// Control: the same press links with the attribute.
			form.noValidate = true
			await userEvent.keyboard('{Enter}')
			expect([submits.count, region.innerHTML]).toStrictEqual([
				1,
				'<p>Read the <a href="/plan">plan</a> now</p>',
			])
		} finally {
			scope.destroy()
			root.remove()
			document.querySelector('.popover')?.remove()
		}
	})

	it.each([
		['a submit', (form: HTMLFormElement) => form.requestSubmit()],
		['a reportValidity call', (form: HTMLFormElement) => form.reportValidity()],
		['a checkValidity call', (form: HTMLFormElement) => form.checkValidity()],
	])('focuses the region one task after %s that its control fails first', async (_, check) => {
		const { root, editor, region, control, form } = renderEditor()
		control.required = true
		const field = document.createElement('input')
		field.setAttribute('form', 'edit-form')
		try {
			check(form)
			expect(document.activeElement).not.toBe(region)
			await waitForDelay(0)
			expect(document.activeElement).toBe(region)
			field.required = true
			root.prepend(field)
			region.blur()
			check(form)
			await waitForDelay(0)
			expect([document.activeElement === region, region.ariaInvalid]).toStrictEqual([false, 'true'])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('writes nothing at a paste of files without words, and leaves the event to the page', async () => {
		const { root, editor, region } = renderEditor('<p>Load</p>')
		const changes = createRecorder<readonly [Event]>()
		editor.element.addEventListener(VENEER_EDITOR_EVENTS.change, changes.handler)
		try {
			region.focus()
			selectText(region, 0, 4)
			await waitForFrame()
			const readings = ['', 'Dock'].map((text) => {
				const clipboardData = new DataTransfer()
				clipboardData.items.add(new File(['plan'], 'plan.png', { type: 'image/png' }))
				for (const data of text === '' ? [] : [text]) clipboardData.setData('text/plain', data)
				const kept = region.dispatchEvent(
					new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
				)
				return [kept, region.innerHTML, changes.count]
			})
			// The second reading is the control: the same files beside words write the words.
			expect(readings).toStrictEqual([
				[true, '<p>Load</p>', 0],
				[false, '<p>Dock</p>', 1],
			])
			// The browser writes the files of a person's paste at this event, which a scripted paste never fires.
			const write = new InputEvent('beforeinput', {
				bubbles: true,
				cancelable: true,
				inputType: 'insertFromPaste',
			})
			expect([region.dispatchEvent(write), write.defaultPrevented]).toStrictEqual([false, true])
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it('shows the placeholder of a region that holds one empty paragraph or heading, as editor.md rules, and returns an empty value for a region without text', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Hint')
		const sheet = adoptSheet(styles)
		const { root, editor, region } = renderEditor()
		region.classList.add('prose')
		region.ariaPlaceholder = 'Write the note'
		try {
			const readings = Object.entries(HINTS).map(([content, markup]) => {
				region.innerHTML = markup
				region.dispatchEvent(new InputEvent('input', { bubbles: true }))
				return {
					content,
					empty: region.hasAttribute('data-vn-editor-empty'),
					paint: readStyle(region, 'content', '::before'),
					value: editor.value,
				}
			})
			const cases = readings.map(({ content, empty, paint }): MatrixCase => {
				expect(paint).toBe(empty ? '"Write the note" / ""' : 'none')
				return { subject: { content }, observed: { hint: empty ? 'shown' : 'gone' } }
			})
			expect(scanMatrixCases(table, cases)).toStrictEqual([])
			// Control: the same cases contradict a table with one planted outcome.
			expect(
				scanMatrixCases(replaceMatrixOutcome(table, 'editor-15', 'hint', 'gone'), cases),
			).toHaveLength(2)
			expect(readings.map(({ content, value }) => [content, value])).toStrictEqual(
				Object.keys(HINTS).map((content) => [content, content === 'word' ? '<p>Late</p>' : '']),
			)
		} finally {
			editor.destroy()
			root.remove()
			sheet.release()
		}
	})

	it('writes the heading of each level from 1 to 6', () => {
		const levels = [1, 2, 3, 4, 5, 6] as const
		const values = levels.map((level) => {
			const { root, editor, press } = renderEditor('<p>Seal</p>', { level })
			editor.region.focus()
			press('--heading').click()
			const { value } = editor
			editor.destroy()
			root.remove()
			return value
		})
		expect(values).toStrictEqual(levels.map((level) => `<h${level}>Seal</h${level}>`))
	})

	it.each([
		[
			'the letters of one go at its own Undo',
			(editor: VeneerEditorInterface) => editor.apply('--undo'),
			'<p>One</p>',
		],
		['one letter at an execCommand call', () => document.execCommand('undo'), '<p>Oneab</p>'],
	])('takes back %s', async (_, undo, after) => {
		const { root, editor, region } = renderEditor('<p>One</p>')
		try {
			region.focus()
			selectText(region, 3, 3)
			await waitForFrame()
			await userEvent.keyboard('abc')
			expect(region.innerHTML).toBe('<p>Oneabc</p>')
			undo(editor)
			expect(region.innerHTML).toBe(after)
		} finally {
			editor.destroy()
			root.remove()
		}
	})

	it.each([
		['a level outside of 1 to 6', { level: 7 }],
		['a transform that is no function', { sanitize: 'strip' }],
		['hooks that are no record', { on: 'change' }],
		['a key that no option has', { depth: 2 }],
	])('refuses %s before it takes the host', (_, options) => {
		const host = document.createElement('div')
		host.innerHTML = '<div contenteditable="true" data-vn-editor-region><p>One</p></div>'
		const markup = host.outerHTML
		const refused = attempt(() => Reflect.apply(createVeneerEditor, undefined, [host, options]))
		expect(!refused.success && isVeneerError(refused.error) && refused.error.code).toBe(
			'EDITOR_OPTIONS',
		)
		expect(host.outerHTML).toBe(markup)
		// Control: the same host takes a call without the fault.
		const editor = createVeneerEditor(host, { level: 6 })
		expect(editor.value).toBe('<p>One</p>')
		editor.destroy()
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

	it('refuses an aria-disabled bound submit button and prevents the form submit', async () => {
		const root = render(
			'<div id="editor-submit" data-vn-editor><div contenteditable="true" data-vn-editor-region><p>Load</p></div></div><form><button type="submit" command="--bold" commandfor="editor-submit">Bold</button></form>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('#editor-submit'))
		const region = requireValue(root.querySelector<HTMLElement>('[data-vn-editor-region]'))
		const form = requireValue(root.querySelector('form'))
		const button = requireValue(form.querySelector('button'))
		const editor = createVeneerEditor(host)
		const submits = createRecorder<readonly [boolean]>()
		const commands = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			submits.handler(event.defaultPrevented)
			event.preventDefault()
		})
		host.addEventListener(VENEER_EDITOR_EVENTS.command, commands.handler)
		try {
			region.focus()
			selectText(region, 0, 4)
			await waitForFrame()
			button.setAttribute('aria-disabled', 'true')
			form.requestSubmit(button)
			expect([submits.calls, commands.count, editor.value]).toStrictEqual([
				[[true]],
				0,
				'<p>Load</p>',
			])
			// Control: the same submit runs the command without aria-disabled.
			button.setAttribute('aria-disabled', 'false')
			form.requestSubmit(button)
			expect([submits.calls, commands.count, editor.value]).toStrictEqual([
				[[true], [true]],
				1,
				'<p><strong>Load</strong></p>',
			])
		} finally {
			editor.destroy()
			root.remove()
		}
	})
})

describe('renderEditorMarkup', () => {
	it('writes a task item as a disabled checkbox, checked before disabled, under the markup law, as editor.md rules', () => {
		const table = filterMatrixRows(matrix, (row) => row.section === 'Boxes')
		const cases = Object.entries(BOXES).map(([source, markup]) => {
			const value = renderEditorMarkup(parseDraft(markup))
			// A second pass of the law changes nothing.
			expect(renderEditorMarkup(parseDraft(value))).toBe(value)
			const front = '<ul><li><input type="checkbox" checked disabled> Load</li></ul>'
			return {
				subject: { source },
				observed: { box: value === front ? 'front' : value.includes('<input') ? value : 'gone' },
			}
		})
		expect(scanMatrixCases(table, cases)).toStrictEqual([])
		// Control: the same cases contradict a table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(table, 'editor-124', 'box', 'front'), cases),
		).toHaveLength(3)
		expect(
			renderEditorMarkup(parseDraft(`<ul><li>${OPEN}Load<ol><li>${DONE}Seal</li></ol></li></ul>`)),
		).toBe(
			'<ul><li><input type="checkbox" disabled> Load<ol><li><input type="checkbox" checked disabled> Seal</li></ol></li></ul>',
		)
	})

	it('keeps the start of an ordered list and the language and meta of a fence under the markup law, as editor.md rules', () => {
		const starts = filterMatrixRows(matrix, (row) => row.section === 'List starts')
		const languages = filterMatrixRows(matrix, (row) => row.section === 'Languages')
		const lists = Object.entries(STARTS).map(([start, tag]) => {
			const value = renderEditorMarkup(parseDraft(`${tag}<li>Load</li></ol>`))
			// A second pass of the law changes nothing.
			expect(renderEditorMarkup(parseDraft(value))).toBe(value)
			return { subject: { start }, observed: { numbers: value.startsWith(tag) ? 'yes' : 'no' } }
		})
		const fences = buildMatrixSubjects({
			carrier: Object.keys(CARRIERS),
			token: Object.keys(TOKENS),
			meta: Object.keys(METAS),
		}).map((subject) => {
			const [carrier, token, meta] = [subject.carrier, subject.token, subject.meta].map(String)
			const attributes = `${TOKENS[token ?? '']}${METAS[meta ?? '']}`
			const value = renderEditorMarkup(
				parseDraft(requireValue(CARRIERS[carrier ?? ''])(attributes)),
			)
			expect(renderEditorMarkup(parseDraft(value))).toBe(value)
			const writes = new Map([
				[
					'<pre><code class="language-ts" data-meta="title=&quot;a&quot;">Load\nSeal</code></pre>',
					'both',
				],
				['<pre><code class="language-ts">Load\nSeal</code></pre>', 'language'],
				['<pre><code>Load\nSeal</code></pre>', 'nothing'],
				['<pre>Load\nSeal</pre>', 'nothing'],
				['<p><code>Load</code></p>', 'nothing'],
			]).get(value)
			return { subject, observed: { writes: writes ?? value } }
		})
		expect(scanMatrixCases(starts, lists)).toStrictEqual([])
		expect(scanMatrixCases(languages, fences)).toStrictEqual([])
		// Control: the same cases contradict each table with one planted outcome.
		expect(
			scanMatrixCases(replaceMatrixOutcome(starts, 'editor-99', 'numbers', 'yes'), lists),
		).toHaveLength(1)
		expect(
			scanMatrixCases(replaceMatrixOutcome(languages, 'editor-101', 'writes', 'language'), fences),
		).toHaveLength(4)
	})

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

	it('reads an empty code block back empty beside other blocks and alone while keeping lines in populated code blocks', () => {
		const beside = renderEditor('<p>Hi</p><pre><code class="language-ts"></code></pre>')
		const alone = renderEditor('<pre><code class="language-ts"></code></pre>')
		const multi = renderEditor(
			'<p>Hi</p><pre><code class="language-ts">const a = 1\n\nconst b = 2</code></pre>',
		)
		const holder = document.createElement('div')
		holder.innerHTML =
			'<pre><code class="language-ts"><br></code></pre><pre><br></pre><pre><code class="language-ts">a<br>b</code></pre><pre><code class="language-ts"><br><br></code></pre>'
		const [emptyCode, emptyBare, withBreak, twoBreaks] = [...holder.children]
		try {
			expect([beside.editor.value, beside.control.value]).toStrictEqual([
				'<p>Hi</p><pre><code class="language-ts"></code></pre>',
				'<p>Hi</p><pre><code class="language-ts"></code></pre>',
			])
			expect([alone.editor.value, alone.control.value]).toStrictEqual(['', ''])
			expect([multi.editor.value, multi.control.value]).toStrictEqual([
				'<p>Hi</p><pre><code class="language-ts">const a = 1\n\nconst b = 2</code></pre>',
				'<p>Hi</p><pre><code class="language-ts">const a = 1\n\nconst b = 2</code></pre>',
			])
			expect([
				buildEditorFence(requireValue(emptyCode), document).outerHTML,
				buildEditorFence(requireValue(emptyBare), document).outerHTML,
				buildEditorFence(requireValue(withBreak), document).outerHTML,
				buildEditorFence(requireValue(twoBreaks), document).outerHTML,
			]).toStrictEqual([
				'<pre><code class="language-ts"></code></pre>',
				'<pre></pre>',
				'<pre><code class="language-ts">a\nb</code></pre>',
				'<pre><code class="language-ts">\n\n</code></pre>',
			])
		} finally {
			multi.editor.destroy()
			multi.root.remove()
			alone.editor.destroy()
			alone.root.remove()
			beside.editor.destroy()
			beside.root.remove()
		}
	})
})
