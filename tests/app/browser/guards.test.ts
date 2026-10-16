import styles from '../../../dist/src/styles/index.css?raw'
import * as browser from '@src/browser'
import { CLASS_NAMES, OVERLAY_ATTRIBUTES, TIP_ATTRIBUTES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import {
	ENGINE_ROWS,
	EXAMPLE_SECTIONS,
	GROUPS,
	OWNERSHIP,
	PAGE_SECTIONS,
	SEARCH_ATTRIBUTES,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createExample, createSection } from '../../../app/browser/factories.js'
import { collectFamilies, collectFigures, collectNames } from '../../../app/browser/helpers.js'
import { buildShowcase, destroyShowcase } from '../../setupBrowser.js'

// Each name opens a credential the browser or a password manager would fill.
const CREDENTIAL = /user|login|e-?mail|account|pass|credential|identifier|phone|card/iu
// A field is a search or a filter when it says so by type, by role, or by the words that name it.
const QUERY = /^(find|search|filter)\b/iu
// The input types the browser reads as a possible username.
const TEXTUAL: ReadonlySet<string> = new Set(['text', 'email', 'search', 'tel', 'url'])
const BOOTSTRAP_NAMES: ReadonlySet<string> = new Set(collectNames(CLASS_NAMES.bootstrap))
// Veneer's own classes are the names its registry adds beyond Bootstrap's.
const VENEER_NAMES: ReadonlySet<string> = new Set(
	collectNames(CLASS_NAMES.veneer).filter((name) => !BOOTSTRAP_NAMES.has(name)),
)
const VENEER_TOKENS: readonly string[] = collectNames(TOKEN_NAMES.veneer)
// Veneer's two opt-in attributes keep Bootstrap's prefix; every other one carries its own.
const VENEER_ATTRIBUTES: ReadonlySet<string> = new Set([
	TIP_ATTRIBUTES.persistent,
	OVERLAY_ATTRIBUTES.return,
])
const FAMILIES = collectFamilies(
	[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
	OWNERSHIP,
)
const ENGINE_SECTIONS: ReadonlySet<string> = new Set(ENGINE_ROWS.flatMap((row) => row.sections))
// A Bootstrap-titled section's header names Bootstrap, so a Veneer figure inside it needs its own mark.
const BOOTSTRAP_KINDS: ReadonlySet<string | undefined> = new Set([
	'bootstrap-class',
	'veneer-engine',
])

/** Reads the selectors a rule list declares inside the elements layer, pseudo-elements cut. */
function collectElementSelectors(rules: CSSRuleList, inside: boolean): readonly string[] {
	return [...rules].flatMap((rule) => {
		if (rule instanceof CSSLayerBlockRule)
			return collectElementSelectors(rule.cssRules, inside || rule.name === 'elements')
		if (rule instanceof CSSStyleRule)
			return inside ? [rule.selectorText.replaceAll(/::[-\w]+(\([^)]*\))?/gu, '')] : []
		if (rule instanceof CSSGroupingRule) return collectElementSelectors(rule.cssRules, inside)
		return []
	})
}

/** Reads each style rule a rule list declares, with the layer that holds it. */
function collectLayerRules(
	rules: CSSRuleList,
	layer: string,
): ReadonlyArray<{ readonly layer: string; readonly rule: CSSStyleRule }> {
	return [...rules].flatMap((rule) => {
		if (rule instanceof CSSLayerBlockRule) return collectLayerRules(rule.cssRules, rule.name)
		if (rule instanceof CSSStyleRule) return [{ layer, rule }]
		if (rule instanceof CSSGroupingRule) return collectLayerRules(rule.cssRules, layer)
		return []
	})
}

const STYLES = new CSSStyleSheet()
STYLES.replaceSync(styles)
// The built sheet's elements layer is Veneer's default skin for an unclassed element.
const ELEMENT_SELECTORS: readonly string[] = collectElementSelectors(STYLES.cssRules, false)
const CANCEL = '::-webkit-search-cancel-button'

/** Lists what in one subtree only Veneer provides: classes, attributes, tokens, commands, exports, and element defaults. */
function readVeneer(root: Element): readonly string[] {
	const found = new Set<string>()
	// A caption that names a browser export, such as `returnFocus` or `Trap`, shows Veneer's engine API.
	for (const code of root.querySelectorAll(':scope > figcaption code')) {
		const name = code.textContent.trim()
		if (name in browser) found.add(`${name}()`)
	}
	for (const node of [root, ...root.querySelectorAll('*')]) {
		for (const name of node.classList) if (VENEER_NAMES.has(name)) found.add(`.${name}`)
		for (const attribute of node.attributes) {
			if (attribute.name.startsWith('data-vn-') || VENEER_ATTRIBUTES.has(attribute.name))
				found.add(`[${attribute.name}]`)
			if (attribute.name === 'command' && attribute.value.startsWith('--'))
				found.add(`[command="${attribute.value}"]`)
		}
		for (const selector of ELEMENT_SELECTORS) {
			let matched = false
			try {
				matched = selector.trim() !== '' && node.matches(selector)
			} catch {
				// A state pseudo-class this engine cannot match stands for a state the rest rule covers.
			}
			if (matched) found.add(node.localName)
		}
	}
	for (const token of VENEER_TOKENS) if (root.textContent.includes(token)) found.add(token)
	return [...found]
}

/** Reads whether a figure's caption carries the Veneer badge. */
function readBadge(figure: Element): boolean {
	return [...(figure.querySelector(':scope > figcaption')?.querySelectorAll('.badge') ?? [])].some(
		(badge) => badge.textContent.trim() === 'Veneer',
	)
}

/** Reads the words a field is known by: its labels, its own name, and its placeholder. */
function readWords(field: HTMLInputElement): string {
	return [
		...[...(field.labels ?? [])].map((label) => label.textContent),
		field.getAttribute('aria-label') ?? '',
		field.placeholder,
	]
		.map((words) => words.replaceAll(/\s+/gu, ' ').trim())
		.filter((words) => words !== '')
		.join(' | ')
}

/** Collects the mounted showcase's search and filter fields. */
function collectQueries(root: Element): readonly HTMLInputElement[] {
	return [...root.querySelectorAll('input')].filter(
		(field) =>
			field.type === 'search' ||
			field.getAttribute('role') === 'searchbox' ||
			readWords(field)
				.split(' | ')
				.some((words) => QUERY.test(words)),
	)
}

describe('search and filter fields', () => {
	afterEach(() => destroyShowcase())

	it('keeps every credential field inside a form whose username field is no search or filter field', async () => {
		await buildShowcase()
		const root = document.querySelector('[data-workbench]') ?? document.body
		const passwords = [...root.querySelectorAll('input')].filter(
			(field) => field.type === 'password',
		)
		// The population holds the specimen and page credential fields, so an empty one fails here.
		expect(passwords.map((field) => field.id)).toEqual(
			expect.arrayContaining(['floating-labels-password', 'reboot-password', 'sign-in-password']),
		)
		// The browser groups every formless field into one form and fills the field before a
		// formless password as its username, so a formless password reaches the shell's search.
		expect(passwords.filter((field) => field.form === null).map((field) => field.id)).toEqual([])
		const queries = collectQueries(root)
		const usernames = [...new Set(passwords.flatMap((field) => field.form ?? []))].flatMap(
			(form) => {
				const fields = [...form.elements].filter(
					(element): element is HTMLInputElement => element instanceof HTMLInputElement,
				)
				const first = fields.findIndex((field) => field.type === 'password')
				const username = fields
					.slice(0, first)
					.filter((field) => TEXTUAL.has(field.type))
					.at(-1)
				return username === undefined ? [] : [username]
			},
		)
		expect(usernames.length).toBeGreaterThan(0)
		// Inside a form, the browser takes the last text field before the first password as the
		// username, so no search or filter field may stand there.
		expect(
			usernames
				.filter((field) => queries.includes(field))
				.map((field) => field.id || readWords(field)),
		).toEqual([])
	})

	it('gives every search and filter field the attributes that keep autofill out', async () => {
		await buildShowcase()
		const root = document.querySelector('[data-workbench]') ?? document.body
		const fields = collectQueries(root)
		expect(fields.map((field) => field.id)).toEqual(
			expect.arrayContaining(['contents-search', 'go-to-input', 'accounts-search', 'mail-search']),
		)
		// Control: the reading names a missing hint on a field that lacks it.
		const control = document.createElement('input')
		control.type = 'search'
		expect(
			Object.keys(SEARCH_ATTRIBUTES).filter(
				(name) => control.getAttribute(name) !== SEARCH_ATTRIBUTES[name],
			),
		).toHaveLength(Object.keys(SEARCH_ATTRIBUTES).length)
		expect(Object.keys(SEARCH_ATTRIBUTES)).toEqual(
			expect.arrayContaining([
				'autocomplete',
				'data-1p-ignore',
				'data-lpignore',
				'data-bwignore',
				'data-form-type',
			]),
		)
		const failures = fields.flatMap((field) => {
			const label = field.id || readWords(field)
			const missing = Object.keys(SEARCH_ATTRIBUTES).filter(
				(name) => field.getAttribute(name) !== SEARCH_ATTRIBUTES[name],
			)
			const problems = [
				...missing.map((name) => `${label}: ${name}`),
				...(field.name !== '' && CREDENTIAL.test(field.name)
					? [`${label}: name ${field.name}`]
					: []),
				// A text field keeps its search role in markup only where a component owns its keys.
				...(field.type === 'search' ||
				['searchbox', 'combobox'].includes(field.getAttribute('role') ?? '')
					? []
					: [`${label}: type ${field.type}`]),
			]
			return problems
		})
		expect(failures).toEqual([])
	})
})

describe('native search cancel control', () => {
	afterEach(() => destroyShowcase())

	it('hides the native cancel control only on a search field that a Clear button follows', async () => {
		// The engine resolves no computed style for this pseudo-element, so the proof reads the rule.
		const hidden = collectLayerRules(STYLES.cssRules, '').filter(
			({ rule }) =>
				rule.selectorText.includes(CANCEL) && rule.style.getPropertyValue('display') === 'none',
		)
		expect(hidden.map(({ layer }) => layer)).toStrictEqual(['composables'])
		const selector = hidden.map(({ rule }) => rule.selectorText.replaceAll(CANCEL, '')).join(', ')
		await buildShowcase()
		const fields = [...document.querySelectorAll<HTMLInputElement>('input[type="search"]')]
		const cleared = fields.filter((field) =>
			[...(field.parentElement?.children ?? [])].some(
				(sibling) =>
					sibling.matches('button[command="--clear"]') &&
					Boolean(field.compareDocumentPosition(sibling) & Node.DOCUMENT_POSITION_FOLLOWING),
			),
		)
		expect(cleared.map((field) => field.id)).toEqual(
			expect.arrayContaining(['contents-search', 'mail-search', 'clear-destination']),
		)
		// Every search field a Clear button serves has that button after it in its group.
		const served = [...document.querySelectorAll('button[command="--clear"][commandfor]')].flatMap(
			(button) => {
				const target = document.getElementById(button.getAttribute('commandfor') ?? '')
				return target instanceof HTMLInputElement && target.type === 'search' ? [target] : []
			},
		)
		expect(served.length).toBeGreaterThan(0)
		expect(served.filter((field) => !cleared.includes(field)).map((field) => field.id)).toEqual([])
		// A search field without a Clear button keeps the browser's own cancel control.
		expect(fields.length).toBeGreaterThan(cleared.length)
		expect(
			fields
				.filter((field) => field.matches(selector) !== cleared.includes(field))
				.map((field) => field.id || readWords(field)),
		).toEqual([])
	})
})

describe('Veneer provenance badges', () => {
	it('marks each figure that shows a Veneer class, attribute, token, command, or element default inside a Bootstrap section, and no other', () => {
		const failures = SECTIONS.flatMap((section) => {
			const element = createSection(document, section, FAMILIES)
			return collectFigures(element).flatMap((figure) => {
				const veneer = readVeneer(figure)
				const expected = BOOTSTRAP_KINDS.has(section.kind) && veneer.length > 0
				const badge = readBadge(figure)
				return badge === expected
					? []
					: [
							`${section.id} ${figure.id}: badge ${String(badge)}, shows ${veneer.join(' ') || 'Bootstrap only'}`,
						]
			})
		})
		expect(failures).toEqual([])
	})

	it('reads a planted Veneer class and a planted badge as failures', () => {
		const section = SECTIONS.find((entry) => entry.id === 'badge')
		if (section === undefined) throw new Error('The Badge section is missing')
		const element = createSection(document, section, FAMILIES)
		const [figure] = collectFigures(element)
		if (figure === undefined) throw new Error('The Badge section holds no figure')
		expect(readVeneer(figure)).toEqual([])
		figure.querySelector('.card-body')?.firstElementChild?.classList.add('keycap')
		expect(readVeneer(figure)).toEqual(['.keycap'])
		expect(readBadge(figure)).toBe(false)
		const badge = document.createElement('span')
		badge.className = 'badge text-bg-secondary'
		badge.textContent = 'Veneer'
		figure.querySelector('figcaption')?.append(badge)
		expect(readBadge(figure)).toBe(true)
	})

	it('names the engine in the header of each section the engine table lists', () => {
		expect(ENGINE_SECTIONS.size).toBeGreaterThan(0)
		expect(
			SECTIONS.filter(
				(section) => ENGINE_SECTIONS.has(section.id) && section.kind !== 'veneer-engine',
			).map((section) => `${section.id}: ${String(section.kind)}`),
		).toEqual([])
	})

	it('titles each section that owns only Veneer classes as Veneer', () => {
		const owners = new Map<string, boolean>()
		for (const owner of OWNERSHIP)
			owners.set(
				owner.section,
				(owners.get(owner.section) ?? true) &&
					[...VENEER_NAMES].some(
						(name) => name === owner.prefix || name.startsWith(`${owner.prefix}-`),
					) &&
					![...BOOTSTRAP_NAMES].some(
						(name) => name === owner.prefix || name.startsWith(`${owner.prefix}-`),
					),
			)
		const veneer = [...owners].filter(([, only]) => only).map(([id]) => id)
		expect(veneer.length).toBeGreaterThan(0)
		expect(
			SECTIONS.filter(
				(section) =>
					veneer.includes(section.id) &&
					section.kind !== 'veneer-class' &&
					section.kind !== 'native',
			).map((section) => `${section.id}: ${String(section.kind)}`),
		).toEqual([])
	})

	it('marks the Contents and Go to rows of Veneer sections only in the groups that hold Bootstrap sections', async () => {
		await buildShowcase()
		try {
			const mixed = new Set(
				GROUPS.filter((group) =>
					group.sections.some((section) => section.kind === 'bootstrap-class'),
				).map((group) => group.id),
			)
			const failures = SECTIONS.flatMap((section) => {
				const expected =
					mixed.has(section.group) && (section.kind === 'veneer-class' || section.kind === 'native')
				return [
					document.querySelector(`#contents-panel a[href="#${CSS.escape(section.id)}"]`),
					document.querySelector(`#go-to a[role="option"][href="#${CSS.escape(section.id)}"]`),
				].flatMap((link) => {
					const badge = [...(link?.querySelectorAll('.badge') ?? [])].some(
						(entry) => entry.textContent.trim() === 'Veneer',
					)
					return link !== null && badge === expected
						? []
						: [`${section.id} ${link?.closest('#go-to') ? 'Go to' : 'Contents'}: ${String(badge)}`]
				})
			})
			expect(failures).toEqual([])
		} finally {
			destroyShowcase()
		}
	})

	it('marks each example and page run that Veneer exports, and no run from another package', () => {
		const failures = [...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].flatMap((example) => {
			const stage = createExample(document, example)
			return [...stage.querySelectorAll('dl dt')].flatMap((term) => {
				const name = term.querySelector('code')?.textContent ?? ''
				const expected = name in browser
				const badge = [...term.querySelectorAll('.badge')].some(
					(entry) => entry.textContent.trim() === 'Veneer',
				)
				return badge === expected ? [] : [`${example.id} ${name}: ${String(badge)}`]
			})
		})
		expect(failures).toEqual([])
	})
})
