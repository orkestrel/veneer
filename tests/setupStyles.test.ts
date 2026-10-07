import { Placement } from '../src/browser/Placement.js'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp } from 'vitest/browser'
import { isCDPSender, readCDPField } from './setupBrowser.js'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import plain from './fixtures/styles/plain.css?inline'
import layered from './fixtures/styles/layered.css?inline'
import adjacent from './fixtures/styles/adjacent.css?inline'
import lossy from './fixtures/styles/lossy.css?inline'
import reduced from './fixtures/styles/reduced.css?inline'
import placement from './fixtures/styles/placement.css?inline'
import {
	collectSheetClasses,
	adoptSheet,
	flattenRules,
	readLayerNames,
	readPlacement,
	readLayerExceptions,
	scanSheetRules,
	readSequences,
	readSpecificities,
	readKeyframes,
	collectSheetNames,
	collectSheetRootNames,
	restrictSelector,
	scopeSelector,
	attributeDeparture,
	matchesConditions,
	matchesLayoutDeparture,
	matchesTypographyDeparture,
	matchesInvisibleDeparture,
	matchesExcludedDeparture,
	readChromiumMajor,
	partitionPreflightRows,
	collectDeclaredLonghands,
	flattenDeclarations,
	removeLayerBlocks,
	PHYSICAL_LONGHANDS,
	INHERITED_LONGHANDS,
	resolveDepartureAnchor,
	resolveDepartureExclusion,
} from './setupStyles.js'
import { CLASS_SHEET_SAMPLE, CLASS_SHEET_NAMES } from './setup.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('CSSOM instruments', () => {
	it('attributes important preflight over an engine inline placement to preflight', () => {
		const root = document.createElement('div')
		root.innerHTML = '<button>Anchor</button><div class="popover show">Open popover</div>'
		document.body.append(root)
		teardown.add(() => root.remove())
		const panel = requireValue(root.querySelector<HTMLElement>('.popover'))
		const engine = new Placement({
			reference: requireValue(root.querySelector('button')),
			element: panel,
			placement: 'bottom',
			offset: { skid: 0, distance: 9 },
		})
		teardown.add(() => engine.destroy())
		const recipe = adoptSheet('@layer base { .popover { margin-top: 0 !important } }')
		teardown.add(() => recipe.release())
		expect(panel.style.marginTop).not.toBe('0px')
		expect(getComputedStyle(panel).marginTop).toBe('0px')
		expect(
			attributeDeparture(panel, 'margin-top', {
				sheets: [recipe.sheet],
				lifted: new CSSStyleSheet(),
				shared: new Set<string>(),
				tailwind: [],
				ancestors: new Map(),
			}),
		).toBe('preflight')
	})
	it('attributes a recipe-only planted copy on a non-witness element to curated', () => {
		const root = document.createElement('div')
		root.className = 'cargo-probe'
		root.innerHTML = '<p>Departing cargo</p>'
		document.body.append(root)
		teardown.add(() => root.remove())
		const element = requireValue(root.querySelector('p'))
		const lifted = new CSSStyleSheet()
		const recipe = adoptSheet(
			'@layer bootstrap { .cargo-probe p { opacity: .37 } :where(.cargo-probe) p { opacity: .37 } }',
		)
		teardown.add(() => recipe.release())
		const options = {
			sheets: [recipe.sheet],
			lifted,
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		expect(scanSheetRules(lifted)).toEqual([])
		expect(attributeDeparture(element, 'opacity', options)).toBe('curated')
		recipe.sheet.replaceSync(
			'@layer bootstrap { @media (min-width: 99999px) { :where(.cargo-probe) p { opacity: .37 } } }',
		)
		expect(attributeDeparture(element, 'opacity', options)).toBe('unattributed')
		recipe.sheet.replaceSync(':where(.cargo-probe) p { opacity: .37 }')
		expect(attributeDeparture(element, 'opacity', options)).toBe('resolved')
		recipe.sheet.replaceSync('@layer base { :where(.cargo-probe) p { opacity: .37 } }')
		expect(attributeDeparture(element, 'opacity', options)).toBe('preflight')
	})
	it('confines inline placement departures to marked open panels and their arrows', () => {
		const root = document.createElement('div')
		root.innerHTML =
			'<div class="cargo-probe"></div><div class="popover show" data-popper-placement="top"><div class="popover-arrow"></div><div class="popover-body"></div></div><div class="tooltip show" data-popper-placement="bottom"><div class="tooltip-arrow"></div></div><div class="dropdown-menu show" data-popper-placement="bottom-start"></div>'
		document.body.append(root)
		teardown.add(() => root.remove())
		const options = {
			sheets: [],
			lifted: new CSSStyleSheet(),
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		for (const panel of root.querySelectorAll<HTMLElement>('[data-popper-placement]'))
			panel.style.setProperty('position-anchor', '--vn-placement-1')
		for (const element of root.querySelectorAll<HTMLElement>('*')) {
			const before = readLonghands(element).get('translate')
			element.style.translate = '37px'
			expect(readLonghands(element).get('translate')).not.toBe(before)
			const expected = element.matches('.cargo-probe, .popover-body') ? 'unattributed' : 'placement'
			expect({
				element: element.outerHTML,
				cause: attributeDeparture(element, 'translate', options),
			}).toEqual({ element: element.outerHTML, cause: expected })
			expect(attributeDeparture(element, 'opacity', options)).toBe('unattributed')
		}
		for (const panel of root.querySelectorAll('[data-popper-placement]')) {
			if (!(panel instanceof HTMLElement)) throw new Error('Panel has no inline style')
			panel.style.removeProperty('position-anchor')
			for (const element of [panel, ...panel.children])
				expect(attributeDeparture(element, 'translate', options)).toBe('unattributed')
			panel.style.setProperty('position-anchor', '--vn-placement-1')
			panel.removeAttribute('data-popper-placement')
			for (const element of [panel, ...panel.children])
				expect(attributeDeparture(element, 'translate', options)).toBe('unattributed')
			panel.setAttribute('data-popper-placement', 'top')
			panel.classList.remove('show')
			for (const element of [panel, ...panel.children])
				expect(attributeDeparture(element, 'translate', options)).toBe('unattributed')
		}
	})
	it('keeps cached longhand keys order and values for each window element kind and pseudo', () => {
		const frame = createPreflightFrame('')
		try {
			for (const target of [document, frame.document]) {
				for (const tag of ['div', 'input', 'li', 'dialog', 'svg']) {
					for (const index of [0, 1]) {
						const element =
							tag === 'svg'
								? target.createElementNS('http://www.w3.org/2000/svg', 'svg')
								: target.createElement(tag)
						element.setAttribute(
							'style',
							`--lane-${index}: ${index}; color: rgb(${index + 10}, 20, 30)`,
						)
						target.body.append(element)
						try {
							for (const pseudo of [
								undefined,
								'::before',
								'::after',
								'::placeholder',
								'::file-selector-button',
								'::backdrop',
								'::marker',
								'::first-letter',
								'::first-line',
							]) {
								const style = requireValue(target.defaultView).getComputedStyle(element, pseudo)
								const expected = Array.from(style)
									.filter((name) => !name.startsWith('--'))
									.map((name) => [name, style.getPropertyValue(name)])
								expect([...readLonghands(element, pseudo)], `${tag} ${pseudo}`).toEqual(expected)
							}
						} finally {
							element.remove()
						}
					}
				}
			}
		} finally {
			frame.release()
		}
	})
	it('attributes enumerated inherited longhands and confines table alignment to the inheriting parent', () => {
		const root = document.createElement('div')
		root.innerHTML = '<table><tbody><tr><td><span>Harbor</span></td></tr></tbody></table>'
		document.body.append(root)
		teardown.add(() => root.remove())
		const table = requireValue(root.querySelector('table'))
		const cell = requireValue(root.querySelector('td'))
		const row = requireValue(root.querySelector('tr'))
		const text = requireValue(root.querySelector('span'))
		const options = {
			sheets: [],
			lifted: new CSSStyleSheet(),
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map([[table, new Set([...INHERITED_LONGHANDS, 'vertical-align', 'opacity'])]]),
		}
		const enumerated = readLonghands(text)
		for (const name of INHERITED_LONGHANDS) {
			expect({ name, enumerated: enumerated.has(name) }).toEqual({ name, enumerated: true })
			expect({ name, cause: attributeDeparture(text, name, options) }).toEqual({
				name,
				cause: 'inherited',
			})
		}
		expect(INHERITED_LONGHANDS.has('white-space')).toBe(false)
		for (const name of [
			'text-wrap-mode',
			'text-wrap-style',
			'white-space-collapse',
			'font-family',
			'list-style-type',
			'user-select',
		])
			expect({ name, inherited: INHERITED_LONGHANDS.has(name) }).toEqual({ name, inherited: true })
		expect(attributeDeparture(text, 'opacity', options)).toBe('unattributed')
		expect(attributeDeparture(cell, 'vertical-align', options)).toBe('unattributed')
		expect(
			attributeDeparture(cell, 'vertical-align', {
				...options,
				ancestors: new Map([[row, new Set(['vertical-align'])]]),
			}),
		).toBe('inherited')
		expect(
			attributeDeparture(requireValue(root.querySelector('tbody')), 'vertical-align', options),
		).toBe('unattributed')
		expect(attributeDeparture(text, 'vertical-align', options)).toBe('unattributed')
		expect(
			attributeDeparture(cell, 'vertical-align', {
				...options,
				ancestors: new Map([[root, new Set(['vertical-align'])]]),
			}),
		).toBe('unattributed')
		const changed = adoptSheet('table { white-space: nowrap; vertical-align: top }')
		teardown.add(() => changed.release())
		expect(readLonghands(text).get('text-wrap-mode')).toBe('nowrap')
		expect(readLonghands(cell).get('vertical-align')).toBe('middle')
		const inherited = adoptSheet('tbody { vertical-align: inherit }')
		teardown.add(() => inherited.release())
		expect(readLonghands(cell).get('vertical-align')).toBe('top')
	})
	it('follows overflow coupling and refuses unchanged twins and uncoupled values', () => {
		const element = document.createElement('div')
		document.body.append(element)
		teardown.add(() => element.remove())
		for (const property of ['overflow-x', 'overflow-y']) {
			const twin = property === 'overflow-x' ? 'overflow-y' : 'overflow-x'
			element.style.cssText = ''
			const before = readLonghands(element)
			element.style.setProperty(twin, 'hidden')
			const after = readLonghands(element)
			expect(before.get(property)).toBe('visible')
			expect(after.get(property)).toBe('auto')
			expect(resolveDepartureAnchor(property, before, after)).toBe(twin)
			expect(resolveDepartureAnchor(property, before, after, false)).toBe(property)
			expect(resolveDepartureAnchor(property, after, after)).toBe(property)
			for (const value of ['visible', 'clip', 'hidden', undefined]) {
				const original = new Map([
					[property, 'visible'],
					[twin, 'hidden'],
				])
				const changed = new Map([[property, 'auto']])
				if (value !== undefined) changed.set(twin, value)
				expect(resolveDepartureAnchor(property, original, changed)).toBe(property)
			}
			element.style.setProperty(twin, 'clip')
			expect(resolveDepartureAnchor(property, before, readLonghands(element))).toBe(property)
		}
	})
	it('excludes dependent colors with a textless color anchor and attributes them when text renders', () => {
		const element = document.createElement('button')
		document.body.append(element)
		teardown.add(() => element.remove())
		const baseline = adoptSheet('button { color: rgb(1, 2, 3) }')
		teardown.add(() => baseline.release())
		const before = readLonghands(element)
		baseline.release()
		const recipe = adoptSheet('@layer base { button { color: rgb(7, 8, 9) } }')
		teardown.add(() => recipe.release())
		const after = readLonghands(element)
		const options = {
			sheets: [recipe.sheet],
			lifted: baseline.sheet,
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		for (const property of [
			'color',
			'caret-color',
			'column-rule-color',
			'outline-color',
			'text-decoration-color',
			'text-emphasis-color',
			'-webkit-text-fill-color',
			'-webkit-text-stroke-color',
		]) {
			expect(before.get(property)).toBe('rgb(1, 2, 3)')
			expect(after.get(property)).toBe('rgb(7, 8, 9)')
			expect(resolveDepartureAnchor(property, before, after)).toBe('color')
			expect(resolveDepartureExclusion(property, before, after, element.innerText !== '')).toBe(
				'invisible',
			)
			element.textContent = 'Route'
			expect(
				resolveDepartureExclusion(property, before, after, element.innerText !== ''),
			).toBeUndefined()
			expect(
				attributeDeparture(element, resolveDepartureAnchor(property, before, after), options),
			).toBe('preflight')
			element.textContent = ''
		}
		const independent = new Map([...after, ['text-decoration-color', 'rgb(4, 5, 6)']])
		expect(resolveDepartureAnchor('text-decoration-color', before, independent)).toBe(
			'text-decoration-color',
		)
		expect(
			resolveDepartureExclusion('text-decoration-color', before, independent, false),
		).toBeUndefined()
		expect(resolveDepartureAnchor('caret-color', before, before)).toBe('caret-color')
	})
	it('maps logical longhands to the physical values Chromium resolves', () => {
		const element = document.createElement('div')
		document.body.append(element)
		teardown.add(() => element.remove())
		for (const [logical, physical] of Object.entries(PHYSICAL_LONGHANDS)) {
			element.style.cssText =
				'writing-mode: horizontal-tb; direction: ltr; position: absolute; border-style: solid'
			const value = logical.startsWith('overflow-')
				? 'hidden'
				: logical.endsWith('color')
					? 'rgb(1, 2, 3)'
					: logical.endsWith('style')
						? 'dashed'
						: '17px'
			element.style.setProperty(logical, value)
			expect({ logical, value: getComputedStyle(element).getPropertyValue(physical) }).toEqual({
				logical,
				value,
			})
			element.style.removeProperty(logical)
			expect({ logical, value: getComputedStyle(element).getPropertyValue(physical) }).not.toEqual({
				logical,
				value,
			})
		}
	})
	it('reads native specificity for selector lists, zero-weight scopes, and functional selectors', async () => {
		const readings = await readSpecificities([
			'tr, :where(.table) tr, .table tr',
			'button:focus:not(:focus-visible), button:focus:not(:focus-visible):where(.focus-ring)',
			':is(#archive, .card)::before, :where(#archive, .card)::before',
		])
		expect(readings.map((list) => list.map((entry) => entry.specificity))).toEqual([
			[
				[0, 0, 1],
				[0, 0, 1],
				[0, 1, 1],
			],
			[
				[0, 2, 1],
				[0, 2, 1],
			],
			[
				[1, 0, 1],
				[0, 0, 1],
			],
		])
		expect(readings[0]?.map((entry) => entry.selector)).toEqual([
			'tr',
			':where(.table) tr',
			'.table tr',
		])
		expect(await readSpecificities([])).toEqual([])
		await expect(readSpecificities(['['])).rejects.toThrow('SyntaxError Rule text is not valid.')
		expect((await readSpecificities(['th']))[0]?.[0]?.specificity).toEqual([0, 0, 1])
	})
	it('disables specificity domains after readings and selector refusals without changing the document', async () => {
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Specificity proof requires Chromium')
		const head = document.head.innerHTML
		const sheets = [...document.styleSheets]
		const first = await readSpecificities(['.harbor', '#harbor > p'])
		expect(await readSpecificities(['.harbor', '#harbor > p'])).toEqual(first)
		expect(document.head.innerHTML).toBe(head)
		expect([...document.styleSheets]).toEqual(sheets)
		const readings: unknown[] = []
		const refusals: unknown[] = []
		for (const phase of ['enabled', 'disabled', 'cleaned', 'refused']) {
			if (phase === 'enabled') {
				await session.send('DOM.enable')
				await session.send('CSS.enable')
			} else if (phase === 'disabled') {
				await session.send('CSS.disable')
				await session.send('DOM.disable')
			} else if (phase === 'cleaned') {
				await readSpecificities(['.harbor', '#harbor > p'])
			} else {
				try {
					await readSpecificities(['['])
				} catch (error) {
					refusals.push(error)
				}
			}
			const css = await session.send('CSS.getComputedStyleForNode', { nodeId: 2147483647 }).then(
				() => 'success',
				(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
			)
			const dom = await session.send('DOM.disable').then(
				() => 'success',
				(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
			)
			readings.push({ phase, css, dom })
			if (phase === 'enabled') await session.send('DOM.enable')
		}
		expect(refusals).toHaveLength(1)
		expect(refusals[0]).toMatchObject({
			message: expect.stringContaining('SyntaxError Rule text is not valid.'),
		})
		expect(readings, `${JSON.stringify(readings)}`).toEqual(
			['enabled', 'disabled', 'cleaned', 'refused'].map((phase) => ({
				phase,
				css:
					phase === 'enabled'
						? 'cdpSession.send: Protocol error (CSS.getComputedStyleForNode): Could not find node with given id'
						: 'cdpSession.send: Protocol error (CSS.getComputedStyleForNode): CSS agent was not enabled',
				dom:
					phase === 'enabled'
						? 'success'
						: "cdpSession.send: Protocol error (DOM.disable): DOM agent hasn't been enabled",
			})),
		)
		expect(document.head.innerHTML).toBe(head)
		expect([...document.styleSheets]).toEqual(sheets)
	})
	it('disables specificity domains after partial setup and cleanup failures with error precedence', async () => {
		const session: unknown = cdp()
		if (!isCDPSender(session)) throw new Error('Specificity proof requires Chromium')
		for (const failure of ['partial', 'reset', 'body', 'cleanup']) {
			await session.send('DOM.enable')
			await session.send('CSS.enable')
			const enabledCSS = await session
				.send('CSS.getComputedStyleForNode', { nodeId: 2147483647 })
				.then(
					() => 'success',
					(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
				)
			const enabledDOM = await session.send('DOM.disable').then(
				() => 'success',
				(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
			)
			await session.send('DOM.enable')
			await session.send('CSS.disable')
			await session.send('DOM.disable')
			const commands = createRecorder<readonly [string]>()
			const errors: unknown[] = []
			try {
				await readSpecificities(
					failure === 'body' ? ['['] : ['.harbor'],
					async (method, params) => {
						commands.handler(method)
						if (failure === 'partial' && method === 'CSS.enable')
							throw new Error('Partial setup refusal')
						const reply = await session.send(method, params)
						if (method === 'CSS.setStyleSheetText') throw new Error('Reset refusal')
						if (failure === 'cleanup' && method === 'CSS.disable')
							throw new Error('Disable refusal')
						return reply
					},
				)
			} catch (error) {
				errors.push(error)
			}
			const disabledCSS = await session
				.send('CSS.getComputedStyleForNode', { nodeId: 2147483647 })
				.then(
					() => 'success',
					(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
				)
			const disabledDOM = await session.send('DOM.disable').then(
				() => 'success',
				(error: unknown) => readCDPField(error, ['message']) ?? JSON.stringify(error),
			)
			const contrast = JSON.stringify({ failure, enabledCSS, enabledDOM, disabledCSS, disabledDOM })
			expect(errors, `${failure}`).toHaveLength(1)
			expect(readCDPField(errors[0], ['message']), `${failure}`).toEqual(
				expect.stringContaining(
					failure === 'partial'
						? 'Partial setup refusal'
						: failure === 'body'
							? 'SyntaxError Rule text is not valid.'
							: 'Reset refusal',
				),
			)
			expect(commands.calls.slice(0, 2), `${failure}`).toEqual([['DOM.enable'], ['CSS.enable']])
			expect(commands.calls.slice(-2), `${failure}`).toEqual([['CSS.disable'], ['DOM.disable']])
			expect(enabledCSS, `${contrast}`).toBe(
				'cdpSession.send: Protocol error (CSS.getComputedStyleForNode): Could not find node with given id',
			)
			expect(enabledDOM, `${contrast}`).toBe('success')
			expect(disabledCSS, `${contrast}`).toBe(
				'cdpSession.send: Protocol error (CSS.getComputedStyleForNode): CSS agent was not enabled',
			)
			expect(disabledDOM, `${contrast}`).toBe(
				"cdpSession.send: Protocol error (DOM.disable): DOM agent hasn't been enabled",
			)
		}
	})
	it('preserves declaration multiplicity, context, layer, and priority without merging rules', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer bootstrap { @media (min-width: 0px) { .sample { display: inline-block } .sample { display: none !important } } }',
		)
		const expected = [
			{
				context: '@media (min-width: 0px)',
				layer: 'bootstrap',
				selector: '.sample',
				property: 'display',
				value: 'inline-block',
				priority: '',
			},
			{
				context: '@media (min-width: 0px)',
				layer: 'bootstrap',
				selector: '.sample',
				property: 'display',
				value: 'none',
				priority: 'important',
			},
		]
		expect(flattenDeclarations(sheet)).toEqual(expected)
		const index = sheet.insertRule('.planted { opacity: .5 }', sheet.cssRules.length)
		expect(flattenDeclarations(sheet)).not.toEqual(expected)
		sheet.deleteRule(index)
		expect(flattenDeclarations(sheet)).toEqual(expected)
	})
	it('collects matching declared longhands and excludes inactive and unmatched rules', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'div { margin: 1px 2px; --control: 1 } p { opacity: .5 } @media (min-width: 99999px) { div { color: red } } div::before { display: block }',
		)
		const element = document.createElement('div')
		document.body.append(element)
		teardown.add(() => element.remove())
		expect(collectDeclaredLonghands(sheet, element)).toEqual(
			new Map([
				['margin-top', '1px'],
				['margin-right', '2px'],
				['margin-bottom', '1px'],
				['margin-left', '2px'],
			]),
		)
		sheet.insertRule('div { opacity: .25 }', sheet.cssRules.length)
		expect(collectDeclaredLonghands(sheet, element).get('opacity')).toBe('0.25')
		expect(collectDeclaredLonghands(new CSSStyleSheet(), element).size).toBe(0)
	})
	it('removes named layer blocks while preserving statements and other layers', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer reset, base; @layer base { div { opacity: .5 } } @media (min-width: 0px) { @layer base { p { opacity: .5 } } } @layer reset { div { color: red } }',
		)
		expect(removeLayerBlocks(sheet, 'absent')).toBe(0)
		expect(removeLayerBlocks(sheet, 'base')).toBe(2)
		expect(flattenDeclarations(sheet).map((row) => row.layer)).toEqual(['reset'])
		expect(sheet.cssRules[0]?.cssText).toBe('@layer reset, base;')
		expect(removeLayerBlocks(sheet, 'base')).toBe(0)
		expect(removeLayerBlocks(sheet, 'reset')).toBe(1)
		expect(flattenDeclarations(sheet)).toEqual([])
	})
	it('restricts reboot compounds without raising specificity or copying impossible selectors', () => {
		const classes = ['card-text', 'modal-title']
		expect(restrictSelector('h1, .h1', classes)).toBe('h1:where(.card-text, .modal-title), .h1')
		expect(restrictSelector('*::before', classes)).toBe('*:where(.card-text, .modal-title)::before')
		expect(restrictSelector('ol ul, a > code, legend + *', classes)).toBe(
			'ol ul:where(.card-text, .modal-title), a > code:where(.card-text, .modal-title), legend + *:where(.card-text, .modal-title)',
		)
		expect(
			restrictSelector('a:not([href]):not([class]), a:not([href]):not([class]):hover', classes),
		).toBeUndefined()
		expect(restrictSelector('p', [])).toBeUndefined()
		expect(restrictSelector('p, .h1', [])).toBe('.h1')
		expect(restrictSelector('[title="a, b"]::before', classes)).toBe(
			'[title="a, b"]:where(.card-text, .modal-title)::before',
		)
		expect(restrictSelector('.escaped\\:name', [])).toBe('.escaped\\:name')
		expect(restrictSelector('', classes)).toBeUndefined()
	})
	it('scopes only exact final tag compounds from reboot rules', () => {
		expect(scopeSelector('thead, tbody, tfoot, tr, td, th', 'table', 'td')).toBe(
			':where(.table) td',
		)
		expect(scopeSelector('th', 'table', 'th')).toBe(':where(.table) th')
		expect(scopeSelector('section > th', 'table', 'th')).toBe(':where(.table) th')
		expect(scopeSelector('th:hover, .th, th[scope], th::before', 'table', 'th')).toBeUndefined()
		expect(scopeSelector('th > span', 'table', 'th')).toBeUndefined()
		expect(scopeSelector('', 'table', 'th')).toBeUndefined()
		expect(() => scopeSelector('th', '.table', 'th')).toThrow('Invalid scoped root or tag')
		expect(() => scopeSelector('th', 'table', '*')).toThrow('Invalid scoped root or tag')
	})
	it('attributes shared shorthand departures to withheld rules and refuses unrelated utility names', () => {
		const carrier = document.createElement('span')
		const parent = document.createElement('div')
		parent.append(carrier)
		document.body.append(parent)
		teardown.add(() => parent.remove())
		carrier.className = 'border collapse px-8'
		const lifted = new CSSStyleSheet()
		lifted.replaceSync(
			'.border { border: var(--bs-border-width) solid var(--bs-border-color) !important }',
		)
		const recipe = new CSSStyleSheet()
		recipe.replaceSync(
			'@layer base { * { border: 0 solid; color: inherit } } @layer utilities { .collapse { visibility: collapse } .px-8 { padding-inline: 2rem } @media (min-width: 99999px) { .border { opacity: .5 } } @supports (display: nonexistent) { .border { cursor: help } } .border:hover { letter-spacing: 1px } .border, .other { word-spacing: 1px } }',
		)
		const options = {
			sheets: [recipe],
			lifted,
			shared: new Set(['border']),
			tailwind: ['px-8'],
			ancestors: new Map([[parent, new Set(['font-weight', 'opacity'])]]),
		}
		expect(attributeDeparture(carrier, 'border-top-color', options)).toBe('utility')
		expect(attributeDeparture(carrier, 'border-block-start-color', options)).toBe('utility')
		expect(attributeDeparture(carrier, 'padding-inline-start', options)).toBe('utility')
		expect(attributeDeparture(carrier, 'padding-left', options)).toBe('utility')
		expect(attributeDeparture(carrier, 'color', options)).toBe('preflight')
		expect(attributeDeparture(carrier, 'font-weight', options)).toBe('inherited')
		for (const property of ['visibility', 'opacity', 'cursor', 'letter-spacing', 'word-spacing'])
			expect(attributeDeparture(carrier, property, options)).toBe('unattributed')
		carrier.classList.remove('border')
		expect(attributeDeparture(carrier, 'border-top-color', options)).toBe('preflight')
		expect(attributeDeparture(carrier, 'border-block-start-color', options)).toBe('preflight')
		carrier.classList.remove('px-8')
		expect(attributeDeparture(carrier, 'padding-inline-start', options)).toBe('unattributed')
		recipe.replaceSync(
			'@layer utilities { @media (min-width: 0px) { @supports (display: block) { .px-8 { opacity: .5 } } } }',
		)
		carrier.classList.add('px-8')
		expect(attributeDeparture(carrier, 'opacity', options)).toBe('utility')
		expect(matchesConditions(undefined, carrier)).toBe(true)
		const absent = new CSSStyleSheet()
		absent.replaceSync('@media (min-width: 99999px) { .px-8 { opacity: .5 } }')
		expect(matchesConditions(scanSheetRules(absent).at(-1)?.rule, carrier)).toBe(false)
	})
	it('attributes a retained Bootstrap declaration to resolved and its removal to preflight', () => {
		const carrier = document.createElement('h5')
		carrier.className = 'card-title'
		document.body.append(carrier)
		teardown.add(() => carrier.remove())
		const recipe = new CSSStyleSheet()
		const options = {
			sheets: [recipe],
			lifted: new CSSStyleSheet(),
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		for (const declaration of [
			'@layer bootstrap { .card-title { font-weight: 500 } }',
			'.card-title { font-weight: 500 }',
		]) {
			recipe.replaceSync('@layer base { h5 { font-weight: inherit } } ' + declaration)
			expect(attributeDeparture(carrier, 'font-weight', options)).toBe('resolved')
			expect(
				attributeDeparture(carrier, 'font-weight', {
					...options,
					rules: new Map([[recipe, scanSheetRules(recipe)]]),
				}),
			).toBe('resolved')
		}
		recipe.replaceSync('@layer base { h5 { font-weight: inherit } }')
		expect(attributeDeparture(carrier, 'font-weight', options)).toBe('preflight')
		recipe.replaceSync(
			'@layer base { h5 { font-weight: inherit } } @layer bootstrap { @media (min-width: 99999px) { .card-title { font-weight: 500 } } .absent { font-weight: 500 } }',
		)
		expect(attributeDeparture(carrier, 'font-weight', options)).toBe('preflight')
	})
	it('bounds layout, typography, invisible, and shorthand exclusions independently', () => {
		for (const property of [
			'width',
			'min-height',
			'inline-size',
			'inset-inline-start',
			'perspective-origin',
			'transform-origin',
		])
			expect(matchesLayoutDeparture(property)).toBe(true)
		for (const property of ['display', 'margin-top', 'opacity', 'font-size'])
			expect(matchesLayoutDeparture(property)).toBe(false)
		const before = new Map([
			['font-size', '20px'],
			['border-top-style', 'none'],
			['border-top-width', '0px'],
			['display', 'block'],
		])
		const after = new Map([
			['font-size', '16px'],
			['border-top-style', 'solid'],
			['border-top-width', '0px'],
			['display', 'block'],
		])
		expect(matchesTypographyDeparture('line-height', before, after)).toBe(true)
		expect(matchesTypographyDeparture('line-height', before, before)).toBe(false)
		expect(matchesTypographyDeparture('color', before, after)).toBe(false)
		expect(matchesInvisibleDeparture('border-top-style', before, after)).toBe(true)
		expect(
			matchesInvisibleDeparture(
				'border-top-style',
				before,
				new Map([...after, ['border-top-width', '1px']]),
			),
		).toBe(false)
		expect(matchesInvisibleDeparture('list-style-type', before, after)).toBe(true)
		expect(
			matchesInvisibleDeparture(
				'list-style-type',
				before,
				new Map([...after, ['display', 'list-item']]),
			),
		).toBe(false)
		expect(matchesInvisibleDeparture('color', before, after)).toBe(false)
		expect(matchesExcludedDeparture('tab-size')).toBe(true)
		expect(matchesExcludedDeparture('text-decoration')).toBe(true)
		expect(matchesExcludedDeparture('text-decoration-line')).toBe(false)
	})
	it('reads classes at every layer and nesting depth and round-trips escaped identifiers', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(CLASS_SHEET_SAMPLE)
		expect(collectSheetClasses(sheet)).toEqual(CLASS_SHEET_NAMES)
		expect(collectSheetClasses(sheet)).not.toContain('frame-control')
		for (const name of ['10', '-offset', 'a:b', 'a.b', 'café', 'space name', 'bracket[name]']) {
			sheet.replaceSync(`.${CSS.escape(name)} { color: red }`)
			expect(collectSheetClasses(sheet)).toEqual([name])
		}
		expect(collectSheetClasses(new CSSStyleSheet())).toEqual([])
	})
	it('reads layer exception candidates with grouping kinds and container names', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer bootstrap { .sample { color: red !important; width: 1px } @media print { .sample { color: blue !important } } @supports (display: grid) { @container panel (min-width: 5px) { .sample { display: grid !important } } } } @layer other { .other { opacity: .5 !important } } .outside { color: red !important }',
		)
		expect(readLayerExceptions(sheet)).toEqual([
			{ selector: '.sample', property: 'color', condition: 'all', layer: 'bootstrap' },
			{ selector: '.sample', property: 'color', condition: '@media print', layer: 'bootstrap' },
			{
				selector: '.sample',
				property: 'display',
				condition: '@supports (display: grid) and @container panel (min-width: 5px)',
				layer: 'bootstrap',
			},
			{ selector: '.other', property: 'opacity', condition: 'all', layer: 'other' },
		])
		sheet.replaceSync('@container (min-width: 5px) { .sample { color: red } }')
		expect(readSequences(sheet).normal).toEqual([
			{
				selector: '.sample',
				property: 'color',
				value: 'red',
				context: '@container (min-width: 5px)',
			},
		])
		expect(readLayerExceptions(sheet)).toEqual([])
	})
	it('keeps whole-sheet priority order across intervening selectors and hoisted media rules', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@media (min-width: 10px) { .sample { color: red; opacity: .5 !important; width: 1px; height: 2px !important } .other { color: blue } } .sample { color: green }',
		)
		expect(readSequences(sheet)).toEqual({
			normal: [
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'color',
					value: 'red',
				},
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'width',
					value: '1px',
				},
				{
					selector: '.other',
					context: '@media (min-width: 10px)',
					property: 'color',
					value: 'blue',
				},
				{ selector: '.sample', context: '', property: 'color', value: 'green' },
			],
			important: [
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'opacity',
					value: '0.5',
				},
				{
					selector: '.sample',
					context: '@media (min-width: 10px)',
					property: 'height',
					value: '2px',
				},
			],
		})
		const regrouped = new CSSStyleSheet()
		regrouped.replaceSync(
			'@layer bootstrap { @media (min-width: 10px) { .sample { color: red; width: 1px } .other { color: blue } } } @media (min-width: 10px) { .sample { opacity: .5 !important; height: 2px !important } } @layer bootstrap { .sample { color: green } }',
		)
		expect(readSequences(regrouped)).toEqual(readSequences(sheet))
		const changed = new CSSStyleSheet()
		for (const text of [
			'@media (min-width: 10px) { .sample { color: red !important; opacity: .5 !important; width: 1px; height: 2px !important } .other { color: blue } } .sample { color: green }',
			'@media (min-width: 10px) { .sample { width: 1px; opacity: .5 !important; color: red; height: 2px !important } .other { color: blue } } .sample { color: green }',
			'@media (min-width: 10px) { .sample { color: red; height: 2px !important; width: 1px; opacity: .5 !important } .other { color: blue } } .sample { color: green }',
		]) {
			changed.replaceSync(text)
			expect(readSequences(changed)).not.toEqual(readSequences(sheet))
		}
	})

	it('reads animation steps, declarations, conditions, and layer and detects deletion or relocation', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'@layer bootstrap { @media (min-width: 10px) { @keyframes pulse { from { opacity: 0; color: red } 50%, to { opacity: 1 } } } }',
		)
		const baseline = readKeyframes(sheet)
		expect(baseline).toEqual([
			{
				name: 'pulse',
				layer: 'bootstrap',
				context: '@media (min-width: 10px)',
				frames: [
					{
						keyText: '0%',
						declarations: [
							{ property: 'opacity', value: '0', important: false },
							{ property: 'color', value: 'red', important: false },
						],
					},
					{
						keyText: '50%, 100%',
						declarations: [{ property: 'opacity', value: '1', important: false }],
					},
				],
			},
		])
		const animation = requireValue(
			scanSheetRules(sheet).find(({ rule }) => rule instanceof CSSKeyframesRule),
		).rule
		if (!(animation instanceof CSSKeyframesRule)) throw new Error('Expected an animation')
		animation.deleteRule('50%, 100%')
		expect(requireValue(readKeyframes(sheet)[0]).frames).toHaveLength(1)
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		animation.appendRule('50%, to { opacity: .5 }')
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		sheet.replaceSync(
			'@media (min-width: 10px) { @keyframes pulse { from { opacity: 0; color: red } 50%, to { opacity: 1 } } }',
		)
		expect(readKeyframes(sheet)).not.toEqual(baseline)
		expect(requireValue(readKeyframes(sheet)[0]).layer).toBeUndefined()
	})

	it('collects sorted custom names and ordered sites including frame declarations', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			':root { --bs-zeta: 1; --bs-alpha: 2; } @layer bootstrap { .sample { --bs-alpha: 3 } @media print { .sample { --bs-alpha: 4; --other: 1 } } @keyframes pulse { to { --bs-alpha: 5 } } }',
		)
		expect(collectSheetNames(sheet)).toEqual([
			{
				name: '--bs-alpha',
				sites: [
					{ selector: ':root', context: '', layer: undefined },
					{ selector: '.sample', context: '', layer: 'bootstrap' },
					{ selector: '.sample', context: '@media print', layer: 'bootstrap' },
					{ selector: '100%', context: '@keyframes pulse', layer: 'bootstrap' },
				],
			},
			{ name: '--bs-zeta', sites: [{ selector: ':root', context: '', layer: undefined }] },
			{
				name: '--other',
				sites: [{ selector: '.sample', context: '@media print', layer: 'bootstrap' }],
			},
		])
	})

	it('classifies only unconditional roots through the Bootstrap wrapper and distinguishes absent from empty roots', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			':root, [data-bs-theme="light"] { --bs-alpha: 1 } @layer bootstrap { :root { --bs-zeta: ; } [data-bs-theme=dark] { --bs-dark: 2 } [data-bs-theme=dark] .child { --bs-descendant: 3 } :root, .child { --bs-mixed: 4 } @media print { :root { --bs-conditional: 5 } } @layer nested { :root { --bs-nested: 6 } } } @layer other { :root { --bs-other: 7 } }',
		)
		expect(collectSheetRootNames(sheet)).toEqual(['--bs-alpha', '--bs-dark', '--bs-zeta'])
		sheet.replaceSync(':root { color: red }')
		expect(collectSheetRootNames(sheet)).toEqual([])
		sheet.replaceSync('@media print { :root { --bs-conditional: 1 } }')
		expect(() => collectSheetRootNames(sheet)).toThrow('no top-level')
	})

	it('records Chromium retaining the empty custom property and discarding the WebKit sticky fallback', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.sample { --bs-btn-font-family: ; position: -webkit-sticky !important; position: sticky !important; }',
		)
		expect(readSequences(sheet)).toEqual({
			normal: [{ selector: '.sample', context: '', property: '--bs-btn-font-family', value: '' }],
			important: [{ selector: '.sample', context: '', property: 'position', value: 'sticky' }],
		})
		expect(collectSheetNames(sheet)).toEqual([
			{
				name: '--bs-btn-font-family',
				sites: [{ selector: '.sample', context: '', layer: undefined }],
			},
		])
		const fallback = new CSSStyleSheet()
		fallback.replaceSync('.sample { position: -webkit-sticky !important }')
		expect(readSequences(fallback)).toEqual({ normal: [], important: [] })
	})
	it('adopts and releases only its own sheet, including repeated release', () => {
		const previous = [...document.adoptedStyleSheets]
		const first = adoptSheet(plain)
		teardown.add(() => first.release())
		const second = adoptSheet(reduced)
		teardown.add(() => second.release())
		expect(document.adoptedStyleSheets).toEqual([...previous, first.sheet, second.sheet])
		expect(first.sheet.cssRules.length).toBeGreaterThan(0)
		first.release()
		first.release()
		expect(document.adoptedStyleSheets).toEqual([...previous, second.sheet])
		second.release()
		expect(document.adoptedStyleSheets).toEqual(previous)
	})

	it('reads nested container declarations with their media context and layer beside a flat control', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync('@layer x { .container { @media (min-width: 40rem) { max-width: 40rem } } }')
		const flat = new CSSStyleSheet()
		flat.replaceSync('.container { max-width: 40rem }')
		const block = requireValue(sheet.cssRules[0])
		if (!(block instanceof CSSLayerBlockRule)) throw new Error('Expected a layer block')
		const container = requireValue(block.cssRules[0])
		if (!(container instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		const media = requireValue(container.cssRules[0])
		if (!(media instanceof CSSMediaRule)) throw new Error('Expected a media rule')
		const declaration = requireValue(media.cssRules[0])
		if (!(declaration instanceof CSSNestedDeclarations))
			throw new Error('Expected nested declarations')
		const entries = scanSheetRules(sheet).map(({ rule, context, layer, selector }) => ({
			rule: rule.constructor.name,
			context,
			layer: layer ?? '<undefined>',
			selector: selector ?? '<undefined>',
		}))
		const control = scanSheetRules(flat).map(({ rule, context, layer, selector }) => ({
			rule: rule.constructor.name,
			context,
			layer: layer ?? '<undefined>',
			selector: selector ?? '<undefined>',
		}))
		console.info(
			'Nested container reading',
			JSON.stringify({ entries, control, grouping: container instanceof CSSGroupingRule }),
		)
		expect(declaration.style.getPropertyValue('max-width')).toBe('40rem')
		expect(control).toEqual([
			{ rule: 'CSSStyleRule', context: '', layer: '<undefined>', selector: '.container' },
		])
		expect(requireValue(flat.cssRules[0]) instanceof CSSStyleRule).toBe(true)
		expect(entries).toEqual([
			{ rule: 'CSSLayerBlockRule', context: '', layer: '<undefined>', selector: '<undefined>' },
			{ rule: 'CSSStyleRule', context: '', layer: 'x', selector: '.container' },
			{ rule: 'CSSMediaRule', context: '', layer: 'x', selector: '<undefined>' },
			{
				rule: 'CSSNestedDeclarations',
				context: '@media (min-width: 40rem)',
				layer: 'x',
				selector: '.container',
			},
		])
	})
	it('reads nested preflight placeholder declarations from the recipe sheet', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(recipeRecord.recipe)
		const entries = scanSheetRules(sheet)
		const placeholder = requireValue(
			entries.find(
				({ rule, layer }) =>
					layer === 'base' &&
					rule instanceof CSSStyleRule &&
					rule.selectorText === '::placeholder' &&
					Array.from(rule.cssRules).some((child) => child instanceof CSSSupportsRule),
			),
		)
		if (!(placeholder.rule instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		const supports = requireValue(
			Array.from(placeholder.rule.cssRules).find((rule) => rule instanceof CSSSupportsRule),
		)
		const declaration = requireValue(
			Array.from(supports.cssRules).find((rule) => rule instanceof CSSNestedDeclarations),
		)
		const reading = entries
			.filter(({ rule }) => rule === placeholder.rule || rule === supports || rule === declaration)
			.map(({ rule, context, layer, selector }) => ({
				rule: rule.constructor.name,
				context,
				layer,
				selector: selector ?? '<undefined>',
			}))
		console.info(
			'Nested placeholder reading',
			JSON.stringify({ sheet: placeholder.rule.cssText, reading }),
		)
		expect(declaration.style.getPropertyValue('color')).not.toBe('')
		const outer =
			'@supports (not (-webkit-appearance: -apple-pay-button)) or (contain-intrinsic-size: 1px)'
		expect(reading).toEqual([
			{ rule: 'CSSStyleRule', context: outer, layer: 'base', selector: '::placeholder' },
			{ rule: 'CSSSupportsRule', context: outer, layer: 'base', selector: '<undefined>' },
			{
				rule: 'CSSNestedDeclarations',
				context: `${outer} and @supports (color: color-mix(in lab, red, red))`,
				layer: 'base',
				selector: '::placeholder',
			},
		])
	})
	it('reads nested departure attribution as resolved beside a resolved flat declaration control', () => {
		const carrier = document.createElement('div')
		carrier.className = 'a'
		document.body.append(carrier)
		teardown.add(() => carrier.remove())
		const nested = adoptSheet('.a { @media (min-width: 1px) { color: red } }')
		teardown.add(() => nested.release())
		const flat = new CSSStyleSheet()
		flat.replaceSync('.a { color: red }')
		const options = {
			lifted: new CSSStyleSheet(),
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		const reading = {
			nested: attributeDeparture(carrier, 'color', { ...options, sheets: [nested.sheet] }),
			flat: attributeDeparture(carrier, 'color', { ...options, sheets: [flat] }),
			computed: getComputedStyle(carrier).color,
		}
		console.info('Nested attribution reading', JSON.stringify(reading))
		expect(reading).toEqual({
			nested: 'resolved',
			flat: 'resolved',
			computed: 'rgb(255, 0, 0)',
		})
	})
	it('refuses nested style rules and their descendants with unattributed readings beside a resolved flat control', () => {
		const nested = new CSSStyleSheet()
		nested.replaceSync('.a { &.b { color: red } }')
		const grouped = new CSSStyleSheet()
		grouped.replaceSync(
			'.a { @media (min-width: 1px) { &.b { color: red; @supports (display: block) { background-color: red } } } }',
		)
		const flat = new CSSStyleSheet()
		flat.replaceSync('.a.b { color: red }')
		const carrier = document.createElement('div')
		carrier.className = 'b'
		const matching = document.createElement('div')
		matching.className = 'a b'
		const options = {
			lifted: new CSSStyleSheet(),
			shared: new Set<string>(),
			tailwind: [],
			ancestors: new Map<Element, ReadonlySet<string>>(),
		}
		expect(scanSheetRules(nested)).toEqual([
			{ rule: nested.cssRules[0], selector: '.a', context: '', layer: undefined },
		])
		const parent = requireValue(grouped.cssRules[0])
		if (!(parent instanceof CSSStyleRule)) throw new Error('Expected a style rule')
		expect(scanSheetRules(grouped)).toEqual([
			{ rule: parent, selector: '.a', context: '', layer: undefined },
			{ rule: parent.cssRules[0], selector: undefined, context: '', layer: undefined },
		])
		const reading = {
			nested: attributeDeparture(carrier, 'color', { ...options, sheets: [nested] }),
			matching: attributeDeparture(matching, 'color', { ...options, sheets: [nested] }),
			grouped: attributeDeparture(matching, 'color', { ...options, sheets: [grouped] }),
			descendant: attributeDeparture(matching, 'background-color', {
				...options,
				sheets: [grouped],
			}),
			flat: attributeDeparture(matching, 'color', { ...options, sheets: [flat] }),
		}
		console.info('Nested style refusal reading', JSON.stringify(reading))
		expect(reading).toEqual({
			nested: 'unattributed',
			matching: 'unattributed',
			grouped: 'unattributed',
			descendant: 'unattributed',
			flat: 'resolved',
		})
	})
	it('compares layered and unlayered fixture sequences with nested grouping context', () => {
		const original = adoptSheet(plain)
		teardown.add(() => original.release())
		const wrapped = adoptSheet(layered)
		teardown.add(() => wrapped.release())
		expect(flattenRules(original.sheet)).toEqual(flattenRules(wrapped.sheet))
		expect(flattenRules(original.sheet).map((entry) => entry.selector)).toEqual([
			'.sample',
			'.contained',
			'.last',
		])
		expect(requireValue(flattenRules(original.sheet)[1]).context).toBe(
			'@media (min-width: 10px) and @supports (display: grid) and @container panel (min-width: 5px)',
		)
		expect(scanSheetRules(wrapped.sheet).map((entry) => entry.rule.cssText)).toContainEqual(
			expect.stringContaining('.contained'),
		)
		expect(
			scanSheetRules(wrapped.sheet)
				.filter((entry) => entry.rule instanceof CSSStyleRule)
				.map((entry) => entry.layer),
		).toEqual(['foundation', 'foundation', 'foundation'])
	})

	it('merges adjacent selectors across layer blocks without losing declaration order', () => {
		const adopted = adoptSheet(adjacent)
		teardown.add(() => adopted.release())
		expect(flattenRules(adopted.sheet)).toEqual([
			{
				selector: '.sample',
				context: '',
				declarations: [
					{ property: 'color', value: 'red', important: false },
					{ property: 'margin-top', value: '1px', important: true },
				],
			},
		])
	})

	it('distinguishes changed values, importance, rule order, and media conditions', () => {
		const original = adoptSheet(plain)
		teardown.add(() => original.release())
		for (const text of [
			plain.replace('red', 'blue'),
			plain.replace('!important', ''),
			requireValue(/\.last\s*\{[^}]*\}/u.exec(plain)?.[0]) +
				plain.replace(/\.last\s*\{[^}]*\}/u, ''),
			plain.replace('min-width: 10px', 'min-width: 11px'),
		]) {
			const control = adoptSheet(text)
			teardown.add(() => control.release())
			expect(flattenRules(control.sheet)).not.toEqual(flattenRules(original.sheet))
		}
	})

	it('records the duplicate and unsupported declaration loss that requires Node text equality', () => {
		const original = adoptSheet(lossy)
		teardown.add(() => original.release())
		const control = adoptSheet(reduced)
		teardown.add(() => control.release())
		expect(lossy).not.toBe(reduced)
		expect(flattenRules(original.sheet)).toEqual(flattenRules(control.sheet))
	})

	it('reads statement and block names and reports planted layered importance', () => {
		const adopted = adoptSheet(placement)
		teardown.add(() => adopted.release())
		expect(readLayerNames(adopted.sheet)).toEqual(['first', 'second', 'first', 'first.nested', ''])
		expect(readPlacement(adopted.sheet)).toEqual([
			{ selector: '.sample', property: 'color', important: false, layered: true, layer: 'first' },
			{
				selector: '.sample',
				property: 'margin-top',
				important: true,
				layered: true,
				layer: 'first',
			},
			{
				selector: '.nested',
				property: 'display',
				important: false,
				layered: true,
				layer: 'first.nested',
			},
			{
				selector: '.outside',
				property: 'color',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.outside',
				property: 'opacity',
				important: false,
				layered: false,
				layer: undefined,
			},
			{ selector: '.anonymous', property: 'color', important: true, layered: true, layer: '' },
		])
		expect(
			readPlacement(adopted.sheet).filter((entry) => entry.important && entry.layered),
		).toHaveLength(2)
	})

	it('returns empty readings for an empty sheet', () => {
		const adopted = adoptSheet('')
		teardown.add(() => adopted.release())
		expect(scanSheetRules(adopted.sheet)).toEqual([])
		expect(flattenRules(adopted.sheet)).toEqual([])
		expect(readLayerNames(adopted.sheet)).toEqual([])
		expect(readPlacement(adopted.sheet)).toEqual([])
		expect(readSequences(adopted.sheet)).toEqual({ normal: [], important: [] })
		expect(readKeyframes(adopted.sheet)).toEqual([])
		expect(collectSheetNames(adopted.sheet)).toEqual([])
		expect(() => collectSheetRootNames(adopted.sheet)).toThrow('no top-level')
	})
})

import {
	collectElementNames,
	collectPreflightPseudos,
	collectPreflightRows,
	createPreflightFrame,
	isExposed,
	readLonghands,
	readPreflightValues,
	mountPreflightElement,
} from './setupStyles.js'
import lifted from '../dist/src/bootstrap/index.css?raw'
import recipeRecord from './fixtures/tailwindcss/recipe.json'
import tokenRecord from './fixtures/tailwindcss/tokens.json'
import { readTokenRecord } from './setup.js'
import { mapTokenSheet, substituteTokens, readTokenContrasts } from './setupStyles.js'

describe('token instruments', () => {
	it('maps spacer utilities by step and property while preserving gutters and component padding', () => {
		const record = readTokenRecord(tokenRecord)
		for (const [step, literal] of [
			[3, '1rem'],
			[4, '1.5rem'],
			[5, '3rem'],
		] as const) {
			const value = `calc(var(--spacing, 0.25rem) * ${step})`
			for (const [name, property] of [
				['m', 'margin'],
				['m', 'margin-top'],
				['m', 'margin-right'],
				['m', 'margin-bottom'],
				['m', 'margin-left'],
				['mx', 'margin-left'],
				['my', 'margin-bottom'],
				['mt', 'margin-top'],
				['mb', 'margin-bottom'],
				['ms', 'margin-left'],
				['me', 'margin-right'],
				['p', 'padding'],
				['p', 'padding-top'],
				['p', 'padding-right'],
				['p', 'padding-bottom'],
				['p', 'padding-left'],
				['px', 'padding-right'],
				['py', 'padding-top'],
				['pt', 'padding-top'],
				['pb', 'padding-bottom'],
				['ps', 'padding-left'],
				['pe', 'padding-right'],
				['gap', 'gap'],
				['gap', 'row-gap'],
				['gap', 'column-gap'],
				['row-gap', 'row-gap'],
				['column-gap', 'column-gap'],
			] as const) {
				for (const band of ['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-']) {
					const row = { selector: `.${name}-${band}${step}`, property, value: literal, context: '' }
					const actual = substituteTokens([row], record)[0]
					const style = document.createElement('span').style
					style.setProperty(property, value)
					expect(actual?.value).toBe(style.getPropertyValue(property))
				}
			}
			for (const [selector, property] of [
				[`.g-${step}`, '--bs-gutter-x'],
				[`.gx-lg-${step}`, '--bs-gutter-x'],
				[`.gy-md-${step}`, '--bs-gutter-y'],
				['.row', '--bs-gutter-x'],
				['.card-body', 'padding'],
				['.btn', 'padding'],
				[`.p-${step} .child`, 'padding'],
				[`.p-${step}:hover`, 'padding'],
				[`.p-${step}, .card-body`, 'padding'],
				[`.m-${step}`, 'padding'],
				[`.p-${step}`, 'margin'],
				[`.p-2`, 'padding'],
			] as const) {
				const row = { selector, property, value: literal, context: '' }
				expect(substituteTokens([row], record)).toEqual([row])
			}
			const row = { selector: `.p-md-${step}`, property: 'padding', value: '7rem', context: '' }
			expect(substituteTokens([row], record)).toEqual([row])
		}
	})
	it('substitutes each spelling once and preserves shorthand variables in the independent sheet', () => {
		const record = readTokenRecord(tokenRecord)
		const css =
			':root { --border: #dee2e6 } .table { border-color: var(--border) } .chain { --colors: #f8f9fa #f9fafb; color: rgb(13, 110, 253) }'
		const mapped = mapTokenSheet(css, record, 'color')
		const adopted = adoptSheet(mapped)
		try {
			const rows = readSequences(adopted.sheet).normal
			expect(rows).toContainEqual({
				selector: ':root',
				context: '',
				property: '--border',
				value: '#d1d5dc',
			})
			expect(rows).toContainEqual({
				selector: '.chain',
				context: '',
				property: '--colors',
				value: '#f9fafb #fafbfc',
			})
			expect(mapped).toContain('border-color: var(--border)')
			expect(mapped).toContain('rgb(21, 93, 252)')
		} finally {
			adopted.release()
		}
		expect(() => mapTokenSheet('.unknown { color: #0d6efe }', record, 'color')).toThrow(
			'Unrecorded token',
		)
		expect(substituteTokens([], record)).toEqual([])
	})
	it('maps only exact container selector lists through the container scale', () => {
		const record = readTokenRecord(tokenRecord)
		const adopted = adoptSheet(lifted)
		try {
			const container = requireValue(
				readSequences(adopted.sheet).normal.find(
					(row) =>
						row.context === '@media (min-width: 1200px)' &&
						row.property === 'max-width' &&
						row.value === '1140px',
				),
			)
			const scale = requireValue(record.scale.find((row) => row.role === 'container-xl'))
			expect(container.selector.split(',').map((selector) => selector.trim())).toEqual([
				'.container-xl',
				'.container-lg',
				'.container-md',
				'.container-sm',
				'.container',
			])
			expect(substituteTokens([container], record)[0]?.value).toBe(scale.value)
			for (const selector of [
				'.container .child',
				'.container-card',
				'.sidebar',
				'.container, .sidebar',
			]) {
				expect({
					selector,
					value: substituteTokens([{ ...container, selector }], record)[0]?.value,
				}).toEqual({ selector, value: container.value })
			}
		} finally {
			adopted.release()
		}
	})
	it('separates scale and grid substitution and retains the RFS media condition', () => {
		const record = readTokenRecord(tokenRecord)
		const css =
			':root { --bs-border-radius: .375rem } @media (min-width: 1200px) { .h1 { font-size: 2.5rem } } @media (min-width: 1200px) { .col-xl-6 { width: 50% } }'
		const color = mapTokenSheet(css, record, 'color')
		const scale = mapTokenSheet(css, record, 'scale')
		const band = mapTokenSheet(css, record, 'band')
		expect(color).not.toContain('var(--radius-md')
		expect(scale).toContain('var(--radius-md, 0.375rem)')
		expect(scale).not.toContain('80rem')
		expect(band).toContain('@media (min-width: 1200px) {\n  .h1')
		expect(band).toContain('@media (min-width: 80rem) {\n  .col-xl-6')
	})
	it('reads shorthand color addresses, resolves variables, and refuses a missing pairing', () => {
		const css = ':root { --ink: #000 } .focus { border-color: var(--ink); background: #fff }'
		const row = {
			id: 'focus',
			mode: 'light',
			group: 'prior',
			fg: ['.focus', 'border-color'],
			bg: ['.focus', 'background-color'],
		}
		expect(readTokenContrasts(css, [row])).toEqual([
			{ id: 'focus', foreground: 'rgb(0, 0, 0)', background: 'rgb(255, 255, 255)', ratio: 21 },
		])
		expect(() => readTokenContrasts(css, [{ ...row, fg: ['.missing', 'color'] }])).toThrow(
			'Missing token pairing',
		)
		expect(readTokenContrasts(css, [])).toEqual([])
	})
})

describe('preflight instruments', () => {
	it('reads the live Chromium major and refuses a planted user agent', () => {
		expect(Number.isSafeInteger(readChromiumMajor())).toBe(true)
		expect(readChromiumMajor()).toBeGreaterThanOrEqual(100)
		expect(readChromiumMajor('Chrome/141.0.0.0')).toBe(141)
		expect(readChromiumMajor('HeadlessChrome/153.0.0.0')).toBe(153)
		for (const agent of ['Firefox/141.0', 'Chrome/0.0', 'Chrome/99999999999999999999.0'])
			expect(() => readChromiumMajor(agent)).toThrow('Chromium major')
	})
	it('confines portable preflight differences and rejects planted and removed rows', () => {
		const row = { element: 'div', longhand: 'opacity', alone: '1', preflight: '0.5' }
		const control = { ...row, element: 'input', pseudo: '::before' }
		const absent = { ...row, longhand: 'row-rule-color' }
		const added = { ...row, element: 'html' }
		const pseudo = { ...row, element: 'img', pseudo: '::backdrop' }
		expect(
			partitionPreflightRows([pseudo], [{ ...pseudo, preflight: '0.25' }], ['opacity']),
		).toEqual({ reproduced: [], skipped: [pseudo], added: [] })
		expect(
			partitionPreflightRows([], [pseudo, { ...row, element: 'div::future' }], ['opacity']),
		).toEqual({ reproduced: [], skipped: [], added: [] })
		expect(partitionPreflightRows([row, control, absent], [row, added], ['opacity'])).toEqual({
			reproduced: [row],
			skipped: [control, absent],
			added: [added],
		})
		expect(() => partitionPreflightRows([row], [], ['opacity'])).toThrow('portable preflight row')
		expect(() =>
			partitionPreflightRows([{ ...row, preflight: '.25' }], [row], ['opacity']),
		).toThrow('portable preflight row')
		expect(() => partitionPreflightRows([], [row], ['opacity'])).toThrow(
			'unrecorded preflight mover',
		)
		expect(partitionPreflightRows([], [], [])).toEqual({ reproduced: [], skipped: [], added: [] })
	})
	it('mounts SVG in its namespace and distinguishes an HTML unknown-element control', () => {
		const frame = createPreflightFrame('')
		try {
			const svg = mountPreflightElement(frame.document, 'svg')
			expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
			expect(svg.isConnected).toBe(true)
			expect(frame.document.createElement('svg').namespaceURI).not.toBe(svg.namespaceURI)
			expect(mountPreflightElement(frame.document, 'div').namespaceURI).toBe(
				'http://www.w3.org/1999/xhtml',
			)
		} finally {
			frame.release()
		}
	})
	it('reads addressed values in row order under the supplied cascade', () => {
		const rows = [
			{ element: 'div', longhand: 'opacity', alone: '1', preflight: '0.5' },
			{ element: 'div', pseudo: '::before', longhand: 'opacity', alone: '1', preflight: '0.25' },
		]
		expect(readPreflightValues(rows, 'div { opacity: .5 } div::before { opacity: .25 }')).toEqual([
			'0.5',
			'0.25',
		])
		expect(readPreflightValues(rows, '')).toEqual(['1', '1'])
		expect(readPreflightValues([], '')).toEqual([])
	})
	it('isolates backdrop readings from a preceding host and refuses a planted overflow', () => {
		const image = {
			element: 'img',
			pseudo: '::backdrop',
			longhand: 'overflow-x',
			alone: '',
			preflight: '',
		}
		const rows = [{ ...image, element: 'div' }, image]
		const css = lifted + '\n' + recipeRecord.unexcluded
		const expected = readPreflightValues([image], css)
		expect(readPreflightValues(rows, css).slice(1)).toEqual(expected)
		expect(readPreflightValues([...rows].reverse(), css).slice(0, 1)).toEqual(expected)
		expect(
			readPreflightValues(rows, css + ' img::backdrop { overflow: hidden }').slice(1),
		).not.toEqual(expected)
	})
	it('collects selector element names without declaration, attribute, or pseudo names', () => {
		expect(
			collectElementNames(
				'/* article {} */ *, input[type="button"]:disabled, :where(select:is([multiple], [size])) optgroup > option, h2 + p::before { font-family: fantasy }',
			),
		).toEqual(['div', 'h2', 'input', 'optgroup', 'option', 'p', 'select', 'span'])
		expect(collectElementNames('.control, #control, [control] { color: red }')).toEqual([])
		expect(collectElementNames('section { opacity: .5 }')).toEqual(['section'])
		expect(collectElementNames('@media print { article { color: red } }')).toEqual(['article'])
	})
	it('collects pseudo names while refusing comment and pseudo-class controls', () => {
		expect(
			collectPreflightPseudos('/* ::absent */ input:focus::placeholder, ::before, ::before {}'),
		).toEqual(['::before', '::placeholder'])
		expect(collectPreflightPseudos(':hover {}')).toEqual([])
		expect(
			collectPreflightPseudos(
				'div { content: "::absent" } @supports (display: grid) { ::after { content: none } }',
			),
		).toEqual(['::after'])
	})
	it('isolates styles and releases the frame idempotently', () => {
		const frame = createPreflightFrame('body { opacity: .25 }')
		const body = frame.document.body
		expect(readLonghands(body).get('opacity')).toBe('0.25')
		expect(readLonghands(document.body).get('opacity')).not.toBe('0.25')
		frame.release()
		frame.release()
		expect(frame.document.defaultView).toBeNull()
	})
	it('snapshots longhands, excludes custom properties, and detects a planted change', () => {
		const frame = createPreflightFrame('div { margin: 1px 2px; --control: 1; opacity: .25 }')
		try {
			const element = frame.document.createElement('div')
			expect(() => readLonghands(element)).toThrow('detached')
			frame.document.body.append(element)
			const before = readLonghands(element)
			expect(before.get('margin-top')).toBe('1px')
			expect(before.get('margin-right')).toBe('2px')
			expect(before.has('margin')).toBe(false)
			expect(before.has('--control')).toBe(false)
			element.style.opacity = '.5'
			expect(before.get('opacity')).toBe('0.25')
			expect(readLonghands(element).get('opacity')).toBe('0.5')
		} finally {
			frame.release()
		}
	})
	it('requires an independent pseudo reading and restores the probe state', () => {
		const frame = createPreflightFrame('div { color: rgb(1, 2, 3) }')
		try {
			const element = frame.document.createElement('div')
			frame.document.body.append(element)
			const before = readLonghands(element)
			expect(isExposed(element, '::before')).toBe(true)
			expect(isExposed(element, '::after')).toBe(true)
			expect(isExposed(element, '::backdrop')).toBe(true)
			expect(isExposed(element, '::placeholder')).toBe(false)
			expect(isExposed(element, '::-webkit-datetime-edit')).toBe(false)
			expect(isExposed(element, ':hover')).toBe(false)
			expect(readLonghands(element)).toEqual(before)
			expect(element.hasAttribute('data-preflight-exposure')).toBe(false)
		} finally {
			frame.release()
		}
	})
	it('derives one planted longhand and refuses non-moving and unexposed controls', () => {
		expect(collectPreflightRows('', 'div { opacity: .5 }')).toEqual([
			{ element: 'div', longhand: 'opacity', alone: '1', preflight: '0.5' },
		])
		expect(collectPreflightRows('', 'div { opacity: 1 }')).toEqual([])
		expect(collectPreflightRows('', 'div::placeholder { opacity: .5 }')).toEqual([])
		expect(collectPreflightRows('', 'div::before { opacity: .5 }')).toEqual([
			{ element: 'div', pseudo: '::before', longhand: 'opacity', alone: '1', preflight: '0.5' },
		])
	})
})
import {
	deriveClassDelta,
	collectLayerClasses,
	deriveClassRelationship,
	deriveIncompatibleRows,
	readClassLonghands,
} from './setupStyles.js'

describe('class relationship instruments', () => {
	it('collects classes within qualified layers through nested selectors and conditions', () => {
		const sheet = new CSSStyleSheet()
		sheet.replaceSync(
			'.bare { opacity: .5 } @layer base { .sample { &.nested { opacity: .5 } } @media (min-width: 1px) { .sample { opacity: .5 } } @layer inner { .child { opacity: .5 } } } @layer utilities { .sample { opacity: .5 } } @keyframes sample { to { opacity: .5 } }',
		)
		expect(collectLayerClasses(sheet)).toEqual(
			new Map([
				[undefined, ['bare']],
				['base', ['nested', 'sample']],
				['base.inner', ['child']],
				['utilities', ['sample']],
			]),
		)
		sheet.insertRule('@layer base { .planted { opacity: .5 } }')
		expect(collectLayerClasses(sheet).get('base')).toEqual(['nested', 'planted', 'sample'])
		expect(collectLayerClasses(new CSSStyleSheet())).toEqual(new Map())
	})
	it('isolates class deltas from sheet-wide changes and neighboring floats', () => {
		const sheets = [
			'body { color: red } .sample { text-align: center } .floating { float: left; width: 40px; height: 50px }',
		]
		const batch = readClassLonghands(['floating', 'sample'], [640], sheets)
		const single = readClassLonghands(['sample'], [640], sheets)
		expect(batch.filter((row) => row.name === 'sample')).toEqual(single)
		expect(deriveClassDelta(requireValue(single[0]))).toEqual(new Map([['text-align', 'center']]))
		const changed = readClassLonghands(
			['sample'],
			[640],
			['body { color: blue } .sample { text-align: center }'],
		)
		expect(deriveClassRelationship(single, changed)).toEqual({
			relationship: 'repeated',
			overlap: ['text-align'],
		})
		const disjoint = readClassLonghands(['sample'], [640], ['.sample { opacity: .5 }'])
		expect(deriveClassRelationship(single, disjoint)).toEqual({
			relationship: 'drift',
			overlap: [],
		})
		expect(() =>
			expect(deriveClassRelationship(single, disjoint).relationship).toBe('repeated'),
		).toThrow('to be')
		expect(deriveIncompatibleRows(single, disjoint)).toEqual([
			{ name: 'sample', longhand: 'opacity', width: 640, alone: '1', unexcluded: '0.5' },
			{ name: 'sample', longhand: 'text-align', width: 640, alone: 'center', unexcluded: 'start' },
		])
		expect(() => deriveClassRelationship([...single, ...single], [...changed, ...changed])).toThrow(
			'Class reading populations differ',
		)
		expect(deriveClassRelationship([], [])).toEqual({ relationship: 'repeated', overlap: [] })
	})
	it('reads adopted sheets at exact widths and derives repeated, drift, and overlap', () => {
		const before = document.querySelectorAll('iframe').length
		const alone = readClassLonghands(
			['sample'],
			[0, 639, 640],
			['.sample { opacity: .5 } @media (min-width: 640px) { .sample { opacity: .75 } }'],
		)
		expect(alone.map((row) => row.values.get('opacity'))).toEqual(['0.5', '0.5', '0.75'])
		expect(document.querySelectorAll('iframe')).toHaveLength(before)
		expect(deriveClassRelationship(alone, alone)).toEqual({
			relationship: 'repeated',
			overlap: ['opacity'],
		})
		const changed = readClassLonghands(
			['sample'],
			[0, 639, 640],
			['.sample { opacity: .5 }', '.sample { opacity: .25 }'],
		)
		expect(deriveClassRelationship(alone, changed)).toEqual({
			relationship: 'drift',
			overlap: ['opacity'],
		})
		expect(() =>
			expect(deriveClassRelationship(alone, changed).relationship).toBe('repeated'),
		).toThrow('to be')
		expect(deriveIncompatibleRows(alone, changed)).toEqual([
			{ name: 'sample', longhand: 'opacity', width: 0, alone: '0.5', unexcluded: '0.25' },
			{ name: 'sample', longhand: 'opacity', width: 639, alone: '0.5', unexcluded: '0.25' },
			{ name: 'sample', longhand: 'opacity', width: 640, alone: '0.75', unexcluded: '0.25' },
		])
		expect(deriveIncompatibleRows(alone, alone)).toEqual([])
		expect(() => readClassLonghands(['sample'], [-1], [])).toThrow('Invalid class reading width')
		expect(() => deriveClassRelationship(alone, changed.slice(1))).toThrow(
			'Class reading populations differ',
		)
		const missing = changed.map((row) => ({ ...row, values: new Map([['opacity', '0.25']]) }))
		expect(() => deriveClassRelationship(alone, missing)).toThrow(
			'Computed longhand populations differ',
		)
		expect(() => deriveIncompatibleRows(alone, missing)).toThrow(
			'Computed longhand populations differ',
		)
	})
})
