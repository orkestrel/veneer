import type { JourneyVariant } from '@orkestrel/test'
import type { ProvidedContext } from 'vitest'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { isStringList, WORKSPACE_ROOT } from '../helpers.ts'
import { appJourney } from '../../vite.config.ts'

// Each variant names the color mode the journeys select through the showcase's Color mode buttons
// and the viewport width it renders at.
const VARIANTS: readonly JourneyVariant[] = Object.freeze([
	{ name: 'light-1280', width: 1280, height: 800 },
	{ name: 'dark-1280', width: 1280, height: 800 },
	{ name: 'light-390', width: 390, height: 844 },
	{ name: 'dark-390', width: 390, height: 844 },
])

// The wrapper cannot load the application's import.meta.glob registry; the journey proves this mirror.
const OWNERS: readonly string[] = Object.freeze([
	'shell:overview',
	'shell:reference',
	'shell:contents',
	'shell:go-to',
	'shell:footer',
	'shell:header',
	'examples:board',
	'examples:settings',
	'examples:records',
	'examples:prices',
	'examples:files',
	'examples:workspace',
	'pages:dispatch',
	'pages:mail',
	'pages:accounts',
	'pages:launch',
	'pages:sign-in',
	'pages:article',
	'reference:getting-started:stylesheets',
	'reference:getting-started:environments',
	'reference:getting-started:javascript',
	'reference:getting-started:options',
	'reference:getting-started:events',
	'reference:getting-started:commands',
	'reference:getting-started:state-classes',
	'reference:getting-started:focus-management',
	'reference:customize:tokens',
	'reference:customize:color-modes',
	'reference:customize:themes',
	'reference:customize:contrast',
	'reference:layout:breakpoints',
	'reference:layout:containers',
	'reference:layout:grid',
	'reference:layout:columns',
	'reference:layout:gutters',
	'reference:layout:splitter',
	'reference:content:reboot',
	'reference:content:typography',
	'reference:content:keycaps',
	'reference:content:images',
	'reference:content:tables',
	'reference:content:data-tables',
	'reference:content:log-tail',
	'reference:content:relative-time',
	'reference:content:figures',
	'reference:forms:form-controls',
	'reference:forms:flush-controls',
	'reference:forms:file-drop',
	'reference:forms:select',
	'reference:forms:checks-radios',
	'reference:forms:range',
	'reference:forms:input-group',
	'reference:forms:floating-labels',
	'reference:forms:form-layout',
	'reference:forms:validation',
	'reference:forms:form-state',
	'reference:search-selection:suggestion-lists',
	'reference:search-selection:autocomplete',
	'reference:search-selection:remote-suggestions',
	'reference:search-selection:combobox',
	'reference:search-selection:tags-input',
	'reference:search-selection:clear-button',
	'reference:search-selection:command-palette',
	'reference:components:accordion',
	'reference:components:details',
	'reference:components:alerts',
	'reference:components:badge',
	'reference:components:status-dots',
	'reference:components:breadcrumb',
	'reference:components:buttons',
	'reference:components:button-states',
	'reference:components:button-group',
	'reference:components:card',
	'reference:components:carousel',
	'reference:components:close-button',
	'reference:components:collapse',
	'reference:components:dropdowns',
	'reference:components:list-group',
	'reference:components:steps-timeline',
	'reference:components:sortable-list',
	'reference:components:tree',
	'reference:components:modal',
	'reference:components:navbar',
	'reference:components:navs-tabs',
	'reference:components:offcanvas',
	'reference:components:pagination',
	'reference:components:placeholders',
	'reference:components:popovers',
	'reference:components:progress',
	'reference:components:meters',
	'reference:components:scrollspy',
	'reference:components:spinners',
	'reference:components:toasts',
	'reference:components:toast-queue',
	'reference:components:tooltips',
	'reference:helpers:clearfix',
	'reference:helpers:color-background',
	'reference:helpers:colored-links',
	'reference:helpers:focus-ring',
	'reference:helpers:icon-link',
	'reference:helpers:position-helpers',
	'reference:helpers:ratio',
	'reference:helpers:stacks',
	'reference:helpers:stretched-link',
	'reference:helpers:text-truncation',
	'reference:helpers:vertical-rule',
	'reference:helpers:visually-hidden',
	'reference:utilities:background',
	'reference:utilities:borders',
	'reference:utilities:colors',
	'reference:utilities:display',
	'reference:utilities:flex',
	'reference:utilities:float',
	'reference:utilities:interactions',
	'reference:utilities:link-utilities',
	'reference:utilities:object-fit',
	'reference:utilities:opacity',
	'reference:utilities:overflow',
	'reference:utilities:position-utilities',
	'reference:utilities:shadows',
	'reference:utilities:sizing',
	'reference:utilities:spacing',
	'reference:utilities:text',
	'reference:utilities:vertical-align',
	'reference:utilities:visibility',
	'reference:utilities:z-index',
	'reference:platform:clipboard-copy',
	'reference:platform:fullscreen',
	'reference:platform:wake-lock',
])

export default defineConfig(({ mode }) => {
	const path = resolve(WORKSPACE_ROOT, `tmp/units/journey-selection-${process.ppid}.json`)
	const [selection] = (existsSync(path) ? [path] : []).map((file) => {
		try {
			const request: unknown = JSON.parse(readFileSync(file, 'utf8'))
			if (
				typeof request !== 'object' ||
				request === null ||
				!('pid' in request) ||
				typeof request.pid !== 'number' ||
				request.pid !== process.ppid
			)
				throw new Error('Journey selection request does not belong to the parent process')
			return { ...request, pid: request.pid }
		} catch (cause) {
			throw new Error(`Invalid journey selection request: ${file}`, { cause })
		}
	})
	if (selection !== undefined && mode === 'vue')
		throw new Error('Journey selection requests are unavailable in Vue mode')
	const args =
		selection !== undefined && 'args' in selection && isStringList(selection.args)
			? selection.args
			: undefined
	if (
		selection !== undefined &&
		(args === undefined ||
			args.length !== process.argv.slice(1).length ||
			!args.every((argument, index) => argument === process.argv[index + 1]))
	)
		throw new Error(
			`Journey selection request arguments differ from the process arguments: ${path}`,
		)
	const command =
		selection !== undefined &&
		'command' in selection &&
		(selection.command === 'journey' || selection.command === 'capture')
			? selection.command
			: undefined
	const selector =
		selection !== undefined && 'selector' in selection && typeof selection.selector === 'string'
			? selection.selector
			: undefined
	const variants =
		selection !== undefined && 'variants' in selection && isStringList(selection.variants)
			? selection.variants
			: undefined
	const config = relative(WORKSPACE_ROOT, fileURLToPath(import.meta.url)).replaceAll('\\', '/')
	if (selection !== undefined && (!('version' in selection) || selection.version !== 1))
		throw new Error('Journey selection request has invalid version')
	if (
		selection !== undefined &&
		(!('id' in selection) ||
			typeof selection.id !== 'string' ||
			!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/u.test(selection.id) ||
			/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu.test(selection.id) ||
			!('stage' in selection) ||
			typeof selection.stage !== 'string' ||
			!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/u.test(selection.stage) ||
			/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu.test(selection.stage))
	)
		throw new Error('Journey selection request has invalid identity')
	if (selection !== undefined && (!('config' in selection) || selection.config !== config))
		throw new Error('Journey selection request has invalid config')
	if (
		selection !== undefined &&
		'state' in selection &&
		selection.state !== undefined &&
		(typeof selection.state !== 'string' || selection.state.trim() === '' || command !== 'capture')
	)
		throw new Error('Journey selection request has invalid state')
	if (
		selection !== undefined &&
		(command === undefined ||
			selector === undefined ||
			selector.trim() === '' ||
			(selector !== 'all' &&
				!OWNERS.some((owner) => owner === selector || owner.startsWith(`${selector}:`))) ||
			variants === undefined ||
			variants.length === 0 ||
			new Set(variants).size !== variants.length ||
			variants.some((variant) => !VARIANTS.some(({ name }) => name === variant)) ||
			('case' in selection &&
				selection.case !== undefined &&
				(typeof selection.case !== 'string' || selection.case.trim() === '')))
	)
		throw new Error('Journey selection request has invalid command, selector, variants, or case')
	const provided: Pick<Partial<ProvidedContext>, 'selection'> = selection === undefined ||
	args === undefined ||
	command === undefined ||
	selector === undefined ||
	variants === undefined ||
	!('id' in selection) ||
	typeof selection.id !== 'string' ||
	!('stage' in selection) ||
	typeof selection.stage !== 'string'
		? {}
		: {
				selection: {
					version: 1,
					id: selection.id,
					stage: selection.stage,
					config,
					pid: selection.pid,
					command,
					selector,
					...('case' in selection && typeof selection.case === 'string'
						? { case: selection.case }
						: {}),
					variants,
					args,
					...('state' in selection && typeof selection.state === 'string'
						? { state: selection.state }
						: {}),
				},
			}
	const invocation =
		provided.selection === undefined
			? `direct-${randomUUID()}`
			: `${provided.selection.id}/${provided.selection.stage}`
	const inputs = [
		'src/**',
		'dist/src/bootstrap/index.css',
		'dist/src/styles/index.css',
		'dist/src/styles/themes/index.css',
		'app/**',
		'vite.config.ts',
		'configs/app/vite.journey.config.ts',
		'package-lock.json',
		'tests/app/browser/integration.test.ts',
		'tests/app/vue/integration.test.ts',
		'tests/setup.ts',
		'tests/setupBrowser.ts',
		'tests/types.ts',
	]
	const tags = [
		...new Set(
			OWNERS.flatMap((owner) => {
				const parts = owner.split(':')
				return [
					...parts.map((_part, index) => `owner:${parts.slice(0, index + 1).join(':')}`),
					...parts.slice(0, 2).map((_part, index) => parts.slice(0, index + 1).join(':')),
				]
			}),
		),
	]
	return {
		test: {
			projects: VARIANTS.map((variant, index) => () => {
				// The root configuration reads CAPTURE and provides it to every journey project.
				const capture = appJourney(variant, VARIANTS, mode).test?.provide?.capture === true
				const directory = capture
					? resolve(WORKSPACE_ROOT, mode === 'vue' ? 'tmp/captures/vue' : 'tmp/captures/states')
					: resolve(
							WORKSPACE_ROOT,
							`tmp/captures/no-capture-${mode === 'vue' ? 'vue-' : ''}${variant.name}`,
						)
				const record = `tmp/captures/${mode === 'vue' ? 'vue' : 'states'}/runs/${invocation}/${variant.name}.json`
				if (!capture) {
					rmSync(directory, { recursive: true, force: true })
					mkdirSync(directory, { recursive: true })
				}
				// The root journey factory merges this override last (gap 39c).
				return appJourney(variant, VARIANTS, mode, {
					test: {
						...(mode === 'vue' ? {} : { tags: tags.map((name) => ({ name })) }),
						provide: {
							directory,
							record,
							inputs,
							...(mode === 'vue' ? {} : { tags }),
							...provided,
						},
						browser: {
							commands: {
								showcaseFiles: () => {
									try {
										return readdirSync(directory, { withFileTypes: true })
											.flatMap((entry) => {
												if (!entry.isDirectory())
													return entry.name.endsWith('.png') ? [entry.name] : []
												if (entry.name === 'runs') {
													if (
														readdirSync(resolve(directory, entry.name), {
															recursive: true,
															encoding: 'utf8',
														}).some((name) => name.endsWith('.png'))
													)
														throw new Error('Unexpected capture frame under run records')
													return []
												}
												if (
													mode === 'vue' ||
													!['shell', 'reference', 'examples', 'pages'].includes(entry.name)
												)
													throw new Error(`Unknown capture directory: ${entry.name}`)
												return readdirSync(resolve(directory, entry.name), {
													withFileTypes: true,
												}).flatMap((file) => {
													if (file.isDirectory())
														throw new Error(`Unknown capture directory: ${entry.name}/${file.name}`)
													return file.name.endsWith('.png') ? [`${entry.name}/${file.name}`] : []
												})
											})
											.sort()
									} catch (error) {
										if (
											typeof error === 'object' &&
											error !== null &&
											'code' in error &&
											error.code === 'ENOENT' &&
											'path' in error &&
											error.path === directory
										)
											return []
										throw error
									}
								},
							},
						},
						// Browser projects need their own execution groups to bound simultaneous renderers.
						sequence: { groupOrder: Math.floor(index / 4) + 1 },
					},
				})
			}),
		},
	}
})
