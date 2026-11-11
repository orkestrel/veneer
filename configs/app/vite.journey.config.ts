import type { JourneyVariant } from '@orkestrel/test'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
	answerCaptureDiscovery,
	buildCaptureDiscoveryConfig,
	readCaptureRequest,
} from '@orkestrel/capture/server'
import { defineConfig } from 'vitest/config'
import { WORKSPACE_ROOT } from '../helpers.ts'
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
	'reference:helpers:sticky-offset',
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
	'reference:utilities:resize',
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

const CONFIG = relative(WORKSPACE_ROOT, fileURLToPath(import.meta.url)).replaceAll('\\', '/')
const ROOT = 'tmp/captures/states'
const FINAL = 'showcase journeys places every registered state and writes the variant artifact'
const FIRST = 'light-390'
// Mixed framing is a defect only where a screen or an example is the frame's subject.
const UNIFORM = Object.freeze(['pages', 'examples'])
const PORTFOLIOS = Object.freeze([
	{ portfolio: 'states', directory: ROOT, scoped: true },
	{ portfolio: 'files-focused', directory: 'tmp/captures/files-focused', scoped: false },
])
const INPUTS = Object.freeze([
	'src/**',
	'dist/src/bootstrap/index.css',
	'dist/src/styles/index.css',
	'dist/src/styles/themes/index.css',
	'app/**',
	'vite.config.ts',
	'configs/app/vite.journey.config.ts',
	'package-lock.json',
	'tests/app/browser/integration.test.ts',
	'tests/setup.ts',
	'tests/setupBrowser.ts',
])
const TAGS = Object.freeze([
	...new Set(
		OWNERS.flatMap((owner) => {
			const parts = owner.split(':')
			return [
				...parts.map((_part, index) => `owner:${parts.slice(0, index + 1).join(':')}`),
				...parts.slice(0, 2).map((_part, index) => parts.slice(0, index + 1).join(':')),
			]
		}),
	),
])
const ANSWERED = await answerCaptureDiscovery({
	ppid: process.ppid,
	argv: process.argv.slice(1),
	config: CONFIG,
	projects: VARIANTS.map((variant) => ({
		test: {
			name: { label: `journey:${variant.name}`, color: 'green' },
			tags: TAGS.map((name) => ({ name })),
			provide: {
				directory: resolve(WORKSPACE_ROOT, ROOT),
				record: `${ROOT}/runs/discovery/${variant.name}.json`,
				inputs: INPUTS,
				variant: variant.name,
				variants: VARIANTS,
				final: FINAL,
				first: FIRST,
				uniform: UNIFORM,
				portfolios: PORTFOLIOS,
			},
		},
	})),
})
const SELECTION = ANSWERED
	? undefined
	: readCaptureRequest({
			ppid: process.ppid,
			argv: process.argv.slice(1),
			config: CONFIG,
			owners: OWNERS,
			variants: VARIANTS.map(({ name }) => name),
		})
const INVOCATION = ANSWERED
	? undefined
	: SELECTION === undefined
		? `direct-${randomUUID()}`
		: `${SELECTION.id}/${SELECTION.stage}`

export default ANSWERED
	? buildCaptureDiscoveryConfig()
	: defineConfig(({ mode }) => {
			return {
				test: {
					projects: VARIANTS.map((variant, index) => () => {
						// The root configuration reads CAPTURE and provides it to every journey project.
						const capture = appJourney(variant, VARIANTS, mode).test?.provide?.capture === true
						const directory = capture
							? resolve(WORKSPACE_ROOT, ROOT)
							: resolve(WORKSPACE_ROOT, `tmp/captures/no-capture-${variant.name}`)
						const record = `${ROOT}/runs/${INVOCATION}/${variant.name}.json`
						if (!capture) {
							rmSync(directory, { recursive: true, force: true })
							mkdirSync(directory, { recursive: true })
						}
						// The root journey factory merges this override last (gap 39c).
						return appJourney(variant, VARIANTS, mode, {
							test: {
								fileParallelism: true,
								maxWorkers: VARIANTS.length,
								tags: TAGS.map((name) => ({ name })),
								provide: {
									directory,
									record,
									inputs: INPUTS,
									final: FINAL,
									first: FIRST,
									uniform: UNIFORM,
									portfolios: PORTFOLIOS,
									tags: TAGS,
									...(SELECTION === undefined ? {} : { selection: SELECTION }),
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
														if (!['shell', 'reference', 'examples', 'pages'].includes(entry.name))
															throw new Error(`Unknown capture directory: ${entry.name}`)
														return readdirSync(resolve(directory, entry.name), {
															withFileTypes: true,
														}).flatMap((file) => {
															if (file.isDirectory())
																throw new Error(
																	`Unknown capture directory: ${entry.name}/${file.name}`,
																)
															return file.name.endsWith('.png')
																? [`${entry.name}/${file.name}`]
																: []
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
