import { cloneFormSchema } from '@orkestrel/form'
import type { TableRow, TableSchema } from '@orkestrel/table'
import type { FormSchema } from '@orkestrel/form'
import type {
	BoardColumn,
	BoardMovement,
	Breakpoint,
	Choice,
	EngineRow,
	ExampleSection,
	Group,
	Owner,
	Section,
	Template,
	Theme,
} from './types.js'
import { createBootstrapPlugins } from '@src/browser'

/** Declares values and choices for the retained dispatch form specimen. */
export const DISPATCH_SCHEMA = Object.freeze<FormSchema>({
	fields: [
		{
			control: 'text',
			name: 'reference',
			label: 'Dispatch reference',
			default: 'Northbound parcels',
		},
		{
			control: 'select',
			name: 'service',
			label: 'Dispatch service',
			default: 'standard',
			choices: [
				{ value: 'standard', label: 'Standard' },
				{ value: 'express', label: 'Express' },
			],
		},
		{ control: 'confirm', name: 'notify', label: 'Send dispatch updates', default: true },
	],
})

/** Declares authored workbench classes outside the preserved Bootstrap inventory. */
export const WORKBENCH_CLASS_NAMES: readonly string[] = Object.freeze([
	'workbench',
	'workbench-main',
	'workbench-navigation',
	'workbench-column',
	'workbench-sidebar',
	'workbench-examples',
	'workbench-reading',
	'workbench-stage',
	'workbench-menu',
	'workbench-primary',
	'workbench-form',
	'workbench-overview',
	'workbench-display',
	'workbench-plates',
	'workbench-runs',
	'workbench-footer',
	'records-bulk',
	'board-card',
	'board-target',
	'settings-feedback',
	'files-panes',
	'files-content',
	'documents-navigation',
])

/**
 * Holds the document title the showcase sets.
 *
 * @example
 * ```ts
 * document.title = TITLE // 'Veneer showcase'
 * ```
 */
export const TITLE = 'Veneer showcase'

/** Holds the locally remembered color-mode key. */
export const THEME_STORAGE = 'veneer.workbench.theme'

/**
 * Declares the working examples before the reference navigation, each with the task heading, scope,
 * and exports its chrome names.
 *
 * @remarks
 * Every `runs` entry names an export of the package entry its `source` names, and every `links`
 * entry is a `SECTIONS` id.
 *
 * @example
 * ```ts
 * EXAMPLE_SECTIONS.find((example) => example.id === 'settings')?.scope // 'device'
 * ```
 */
export const EXAMPLE_SECTIONS: readonly ExampleSection[] = Object.freeze([
	Object.freeze({
		id: 'board',
		title: 'Board',
		group: 'examples',
		lead: 'Plan a small release. Move cards between stages, or add your own.',
		heading: 'Plan a release',
		icon: 'kanban',
		scope: 'session',
		note: 'Changes last until you leave this page.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createDrag',
				label: 'Drag',
				source: 'veneer',
				role: 'Grouped movement by pointer, Alt + arrow keys, and move buttons.',
			}),
			Object.freeze({
				name: 'createModal',
				label: 'Modal',
				source: 'veneer',
				role: 'The card editor dialog.',
			}),
		]),
		links: Object.freeze(['sortable-list', 'modal']),
	}),
	Object.freeze({
		id: 'settings',
		title: 'Settings',
		group: 'examples',
		lead: 'Edit workspace preferences and save them on this device.',
		heading: 'Workspace preferences',
		icon: 'sliders',
		scope: 'device',
		note: 'Preferences you save stay in this browser and are not synced.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form binding',
				source: 'veneer',
				role: 'Binds the fields and shows validation.',
			}),
			Object.freeze({
				name: 'Form',
				label: 'Form',
				source: 'form',
				role: 'Values, validation, unsaved changes, and acknowledged saves.',
			}),
		]),
		links: Object.freeze(['unsaved-changes', 'form-controls', 'validation']),
	}),
	Object.freeze({
		id: 'records',
		title: 'Records',
		group: 'examples',
		lead: 'Find, compare, and review a session of sample work.',
		heading: 'Review the work',
		icon: 'table',
		scope: 'session',
		note: 'Changes last until you leave this page. Reset example restores the sample.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createVeneerTable',
				label: 'Table binding',
				source: 'veneer',
				role: 'Binds the table, its sort buttons, and its selection.',
			}),
			Object.freeze({
				name: 'createTable',
				label: 'Table',
				source: 'table',
				role: 'Search, filter, sort, selection across pages, details, and paging.',
			}),
		]),
		links: Object.freeze(['column-sort', 'tables']),
	}),
	Object.freeze({
		id: 'files',
		title: 'Files',
		group: 'examples',
		lead: 'Choose files, review their details, and resize your workspace.',
		hint: 'Resizable and collapsible panes',
		heading: 'Files',
		icon: 'layout-split',
		scope: 'session',
		note: 'Files stay on this page. Nothing is uploaded.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createIntake',
				label: 'Intake',
				source: 'veneer',
				role: 'Checks chosen and dropped files before any are added.',
			}),
			Object.freeze({
				name: 'createSplitter',
				label: 'Splitter',
				source: 'veneer',
				role: 'Resizes and collapses the panes by pointer and keyboard.',
			}),
		]),
		links: Object.freeze(['form-controls']),
	}),
	Object.freeze({
		id: 'workspace',
		title: 'Workspace',
		group: 'examples',
		lead: 'Write session documents, save your changes, and find text in saved documents.',
		heading: 'Write session documents',
		icon: 'journal-text',
		scope: 'session',
		note: 'Documents live in this page session. Closing the page clears them.',
		runs: Object.freeze([
			Object.freeze({
				name: 'createWorkspace',
				label: 'Workspace',
				source: 'workspace',
				role: 'Saved text for this page session.',
			}),
			Object.freeze({
				name: 'createVeneerForm',
				label: 'Form binding',
				source: 'veneer',
				role: 'The draft and its last saved text.',
			}),
			Object.freeze({
				name: 'createModal',
				label: 'Modal',
				source: 'veneer',
				role: 'New, rename, and remove dialogs.',
			}),
		]),
		links: Object.freeze(['modal', 'unsaved-changes']),
	}),
])

/**
 * Lists the registry name of every Bootstrap behavior Veneer's engine runs, in plugin order.
 *
 * @remarks
 * Read from `createBootstrapPlugins`, so the Overview's behavior count follows the plugin list.
 *
 * @example
 * ```ts
 * BEHAVIORS.length === createBootstrapPlugins().length // true
 * ```
 */
export const BEHAVIORS: readonly string[] = Object.freeze(
	createBootstrapPlugins().map((plugin) => plugin.name),
)

/**
 * Pins the installed Bootstrap and Bootstrap Icons versions the showcase names.
 *
 * @remarks
 * `bootstrap` mirrors the `version` field of the installed `bootstrap` manifest and `icons` that of
 * the installed `bootstrap-icons` manifest.
 *
 * @example
 * ```ts
 * VERSIONS.bootstrap // '5.3.8'
 * ```
 */
export const VERSIONS = Object.freeze({ bootstrap: '5.3.8', icons: '1.13.2' })

/** Declares the active document's text draft without imposing a content requirement. */
export const DOCUMENT_SCHEMA = Object.freeze<FormSchema>({
	fields: [{ name: 'text', control: 'editor', label: 'Document text' }],
})

/** Supplies useful saved text for the page-session documents. */
export const DOCUMENT_SEEDS: Readonly<Record<string, string>> = Object.freeze({
	'release-notes.txt':
		'Release notes\nReview navigation labels and keyboard focus before the release.\nSave the release notes after the review.',
	'accessibility-checklist.txt':
		'Accessibility checklist\nCheck keyboard focus in both color modes.\nCheck keyboard focus after each dialog closes.\nMeasure contrast and test the narrow layout.',
	'handoff.txt':
		'Handoff\nShare the release notes with the next reviewer.\nConfirm that saved documents are ready for the handoff.',
})

/** Bounds admitted file bytes, batch count, and the page-session attachment count. */
export const FILE_LIMITS = Object.freeze({ size: 5 * 1024 * 1024, count: 5, held: 10 })

/** Fixes the file list's expanded percentage bounds and keyboard step. */
export const FILE_PANES = Object.freeze({ size: 45, min: 25, max: 70, step: 5 })

/** Declares grouped movement commands with their visible glyphs and complete labels. */
export const BOARD_MOVEMENTS: readonly BoardMovement[] = Object.freeze([
	{
		label: 'Order',
		commands: [
			['--first', 'First', '⇈'],
			['--previous', 'Up', '↑'],
			['--next', 'Down', '↓'],
			['--last', 'Last', '⇊'],
		],
	},
	{
		label: 'Stage',
		commands: [
			['--backward', 'Previous stage', '←'],
			['--forward', 'Next stage', '→'],
		],
	},
])

/** Supplies the session board's initial order and stable card identities. */
export const BOARD_COLUMNS: readonly BoardColumn[] = Object.freeze([
	{
		id: 'planned',
		title: 'Planned',
		cards: [
			{
				id: 'navigation',
				title: 'Review navigation labels',
				notes: 'Check that each destination names the task clearly.',
			},
			{
				id: 'keyboard',
				title: 'Walk the keyboard flow',
				notes: 'Reach every action with Tab and Enter.',
			},
		],
	},
	{
		id: 'progress',
		title: 'In progress',
		cards: [
			{
				id: 'preferences',
				title: 'Test preference recovery',
				notes: 'Keep the draft when a save is refused.',
			},
		],
	},
	{ id: 'complete', title: 'Complete', cards: [] },
])

/** Declares the records example's typed columns and stable identity. */
export const RECORD_SCHEMA: TableSchema = Object.freeze<TableSchema>({
	key: 'id',
	columns: [
		{ key: 'id', cell: 'text', hidden: true },
		{ key: 'title', cell: 'text', label: 'Title' },
		{ key: 'owner', cell: 'text', label: 'Owner' },
		{
			key: 'status',
			cell: 'choice',
			label: 'Status',
			choices: [
				{ value: 'Open', label: 'Open' },
				{ value: 'In progress', label: 'In progress' },
				{ value: 'Reviewed', label: 'Reviewed' },
			],
		},
		{ key: 'updated', cell: 'text', label: 'Updated' },
		{ key: 'effort', cell: 'number', label: 'Effort' },
		{ key: 'notes', cell: 'text', hidden: true },
	],
})

/** Supplies resettable page-session work records. */
export const RECORD_ROWS: readonly TableRow[] = Object.freeze([
	{
		id: 'WK-101',
		title: 'Navigation labels',
		owner: 'Avery',
		status: 'Open',
		updated: '2026-10-09',
		effort: 2,
		notes: 'Review destination names with the task vocabulary.',
	},
	{
		id: 'WK-102',
		title: 'Keyboard walkthrough',
		owner: 'Morgan',
		status: 'In progress',
		updated: '2026-10-10',
		effort: 3,
		notes: 'Check focus order, dialogs, and every visible action.',
	},
	{
		id: 'WK-103',
		title: 'Preference recovery',
		owner: 'Casey',
		status: 'Open',
		updated: '2026-10-08',
		effort: 5,
		notes: 'Keep edits after a refused save and recover the saved revision.',
	},
	{
		id: 'WK-104',
		title: 'Narrow layout review',
		owner: 'Avery',
		status: 'Reviewed',
		updated: '2026-10-07',
		effort: 2,
		notes: 'Inspect the board, form, and comparison table at narrow widths.',
	},
	{
		id: 'WK-105',
		title: 'Empty state copy',
		owner: 'Riley',
		status: 'Open',
		updated: '2026-10-06',
		effort: 1,
		notes: 'Retain a clear recovery action when filters match nothing.',
	},
	{
		id: 'WK-106',
		title: 'Theme contrast',
		owner: 'Morgan',
		status: 'In progress',
		updated: '2026-10-11',
		effort: 3,
		notes: 'Measure selected and unselected controls in both modes.',
	},
	{
		id: 'WK-107',
		title: 'Release notes',
		owner: 'Casey',
		status: 'Open',
		updated: '2026-10-05',
		effort: 2,
		notes: 'Describe the observable behavior and its verification limits.',
	},
	{
		id: 'WK-108',
		title: 'Reference inventory',
		owner: 'Riley',
		status: 'Reviewed',
		updated: '2026-10-04',
		effort: 4,
		notes: 'Preserve every Bootstrap specimen and section destination.',
	},
])

/**
 * Lists the color modes in button order, each with the label of the button that selects it.
 *
 * @example
 * ```ts
 * THEMES.map((theme) => theme.label) // ['Light', 'Dark']
 * ```
 */
export const THEMES: ReadonlyArray<Choice<Theme>> = Object.freeze([
	Object.freeze({ value: 'light', label: 'Light' }),
	Object.freeze({ value: 'dark', label: 'Dark' }),
])

/**
 * Lists the class infixes in matrix column order, after the base column.
 *
 * @example
 * ```ts
 * BREAKPOINTS.includes('print') // true
 * ```
 */
export const BREAKPOINTS: readonly Breakpoint[] = Object.freeze([
	'sm',
	'md',
	'lg',
	'xl',
	'xxl',
	'print',
])

/** Names the group whose surfaces have no Bootstrap registry ownership. */
export const NATIVE_GROUP = 'native'

/**
 * Lists the page groups in Bootstrap's documentation order, then the engine-state, interaction, and
 * native groups.
 *
 * @example
 * ```ts
 * GROUPS[0]?.title // 'Layout'
 * ```
 */
export const GROUPS: readonly Group[] = Object.freeze([
	Object.freeze({
		id: 'layout',
		title: 'Layout',
		lead: 'Containers, the grid, columns, and gutters.',
		icon: 'grid-1x2',
	}),
	Object.freeze({
		id: 'content',
		title: 'Content',
		lead: 'Type, images, tables, and figures.',
		icon: 'file-earmark-text',
	}),
	Object.freeze({
		id: 'forms',
		title: 'Forms',
		lead: 'Controls, layout, and validation.',
		icon: 'ui-checks',
	}),
	Object.freeze({
		id: 'components',
		title: 'Components',
		lead: "Bootstrap's components on their own markup.",
		icon: 'boxes',
	}),
	Object.freeze({
		id: 'helpers',
		title: 'Helpers',
		lead: 'Small classes for common patterns.',
		icon: 'puzzle',
	}),
	Object.freeze({
		id: 'utilities',
		title: 'Utilities',
		lead: 'Single-purpose classes at every breakpoint.',
		icon: 'braces',
	}),
	Object.freeze({
		id: 'engine',
		title: 'Engine states',
		lead: 'Classes the engine writes, held still.',
		icon: 'diagram-3',
	}),
	Object.freeze({
		id: 'interactions',
		title: 'Interactions',
		lead: 'Every behavior on one live page.',
		icon: 'lightning-charge',
	}),
	Object.freeze({
		id: NATIVE_GROUP,
		title: 'Native',
		lead: 'Additions for tasks Bootstrap leaves open.',
		icon: 'cpu',
	}),
])

/**
 * Lists every page section in page order, each with a unique id and a unique title.
 *
 * @remarks
 * A section is a matrix section when every `OWNERSHIP` row routed to it carries a template, and a
 * fragment section otherwise; a fragment section reads its markup from
 * `app/browser/sections/ID.html`. A section of the `interactions` group owns no `OWNERSHIP` row,
 * because every registry class already belongs to its static specimen; its fragment carries the
 * `data-bs-*` wiring the engine drives.
 *
 * @example
 * ```ts
 * SECTIONS.find((section) => section.id === 'position-helpers')?.title // 'Position helpers'
 * ```
 */
export const SECTIONS: readonly Section[] = Object.freeze([
	Object.freeze({
		id: 'containers',
		title: 'Containers',
		group: 'layout',
		lead: 'Fixed, fluid, and responsive containers that bound the content width.',
	}),
	Object.freeze({
		id: 'grid',
		title: 'Grid',
		group: 'layout',
		lead: 'Rows and row columns that lay out equal-width children at each breakpoint.',
	}),
	Object.freeze({
		id: 'columns',
		title: 'Columns',
		group: 'layout',
		lead: 'Column widths and offsets at the base and at each breakpoint.',
	}),
	Object.freeze({
		id: 'gutters',
		title: 'Gutters',
		group: 'layout',
		lead: 'Horizontal and vertical gutters between the columns of a row.',
	}),
	Object.freeze({
		id: 'typography',
		title: 'Typography',
		group: 'content',
		lead: 'Headings, display headings, lead text, inline text elements, blockquotes, and inline lists.',
	}),
	Object.freeze({
		id: 'images',
		title: 'Images',
		group: 'content',
		lead: 'Responsive images and image thumbnails.',
	}),
	Object.freeze({
		id: 'tables',
		title: 'Tables',
		group: 'content',
		lead: 'Table variants, borders, hover and striped rows, captions, and responsive tables.',
	}),
	Object.freeze({
		id: 'figures',
		title: 'Figures',
		group: 'content',
		lead: 'Figures that pair an image with its caption.',
	}),
	Object.freeze({
		id: 'form-controls',
		title: 'Form controls',
		group: 'forms',
		lead: 'Text inputs, color inputs, and plain-text controls with their labels and help text.',
	}),
	Object.freeze({
		id: 'select',
		title: 'Select',
		group: 'forms',
		lead: 'Native select menus at each size.',
	}),
	Object.freeze({
		id: 'checks-radios',
		title: 'Checks and radios',
		group: 'forms',
		lead: 'Checkboxes, radios, switches, and toggle buttons.',
	}),
	Object.freeze({
		id: 'range',
		title: 'Range',
		group: 'forms',
		lead: 'A native range input with its label.',
	}),
	Object.freeze({
		id: 'input-group',
		title: 'Input group',
		group: 'forms',
		lead: 'Inputs extended with text, icons, and buttons on either side.',
	}),
	Object.freeze({
		id: 'floating-labels',
		title: 'Floating labels',
		group: 'forms',
		lead: 'Labels that float above the value of a filled control.',
	}),
	Object.freeze({
		id: 'form-layout',
		title: 'Form layout',
		group: 'forms',
		lead: 'Horizontal form rows with column labels at each size.',
	}),
	Object.freeze({
		id: 'validation',
		title: 'Validation',
		group: 'forms',
		lead: 'Valid and invalid states with feedback text and tooltips.',
	}),
	Object.freeze({
		id: 'accordion',
		title: 'Accordion',
		group: 'components',
		lead: 'Stacked collapsible panels, shown open and closed.',
	}),
	Object.freeze({
		id: 'alerts',
		title: 'Alerts',
		group: 'components',
		lead: 'Contextual feedback with live and disabled dismissals, beside a frozen dismissible alert.',
	}),
	Object.freeze({
		id: 'badge',
		title: 'Badge',
		group: 'components',
		lead: 'Small count and label badges.',
	}),
	Object.freeze({
		id: 'breadcrumb',
		title: 'Breadcrumb',
		group: 'components',
		lead: 'The location of the current page within a hierarchy.',
	}),
	Object.freeze({
		id: 'buttons',
		title: 'Buttons',
		group: 'components',
		lead: 'Solid, outline, and link buttons at each size, with disabled and active states.',
	}),
	Object.freeze({
		id: 'button-group',
		title: 'Button group',
		group: 'components',
		lead: 'Joined buttons in horizontal, vertical, and toolbar groups.',
	}),
	Object.freeze({
		id: 'card',
		title: 'Card',
		group: 'components',
		lead: 'Bordered content containers with headers, footers, images, and links.',
	}),
	Object.freeze({
		id: 'carousel',
		title: 'Carousel',
		group: 'components',
		lead: 'Live slides with controls, indicators, and captions, beside frozen transition frames.',
	}),
	Object.freeze({
		id: 'close-button',
		title: 'Close button',
		group: 'components',
		lead: 'The dismiss control of alerts, toasts, and dialogs.',
	}),
	Object.freeze({
		id: 'collapse',
		title: 'Collapse',
		group: 'components',
		lead: 'Live vertical and horizontal disclosures; the Engine states section holds the frozen transition frame.',
	}),
	Object.freeze({
		id: 'dropdowns',
		title: 'Dropdowns',
		group: 'components',
		lead: 'Live menus at each placement, beside frozen open-menu previews.',
	}),
	Object.freeze({
		id: 'list-group',
		title: 'List group',
		group: 'components',
		lead: 'Lists of items, links, and actions with contextual variants.',
	}),
	Object.freeze({
		id: 'modal',
		title: 'Modal',
		group: 'components',
		lead: 'Live dialogs with dismissal controls, beside frozen frames at each size.',
	}),
	Object.freeze({
		id: 'navbar',
		title: 'Navbar',
		group: 'components',
		lead: 'Responsive headers with a brand, links, and a toggler.',
	}),
	Object.freeze({
		id: 'navs-tabs',
		title: 'Navs and tabs',
		group: 'components',
		lead: 'Live tab and pill panes with disabled selections, beside frozen navigation states.',
	}),
	Object.freeze({
		id: 'offcanvas',
		title: 'Offcanvas',
		group: 'components',
		lead: 'Live panels from each edge, beside frozen placement and transition frames.',
	}),
	Object.freeze({
		id: 'pagination',
		title: 'Pagination',
		group: 'components',
		lead: 'Page links at each size with active and disabled states.',
	}),
	Object.freeze({
		id: 'placeholders',
		title: 'Placeholders',
		group: 'components',
		lead: 'Loading placeholders at each size with glow and wave animations.',
	}),
	Object.freeze({
		id: 'popovers',
		title: 'Popovers',
		group: 'components',
		lead: 'Live popover triggers, beside frozen panels at each placement.',
	}),
	Object.freeze({
		id: 'progress',
		title: 'Progress',
		group: 'components',
		lead: 'Progress bars with labels, stripes, animation, and stacks.',
	}),
	Object.freeze({
		id: 'spinners',
		title: 'Spinners',
		group: 'components',
		lead: 'Border and grow spinners at each size.',
	}),
	Object.freeze({
		id: 'toasts',
		title: 'Toasts',
		group: 'components',
		lead: 'Lightweight notifications with a header and body.',
	}),
	Object.freeze({
		id: 'tooltips',
		title: 'Tooltips',
		group: 'components',
		lead: 'Live tooltip triggers, beside frozen labels at each placement.',
	}),
	Object.freeze({
		id: 'clearfix',
		title: 'Clearfix',
		group: 'helpers',
		lead: 'A container that clears the floats inside it.',
	}),
	Object.freeze({
		id: 'color-background',
		title: 'Color and background',
		group: 'helpers',
		lead: 'Background colors paired with a contrasting text color.',
	}),
	Object.freeze({
		id: 'colored-links',
		title: 'Colored links',
		group: 'helpers',
		lead: 'Links in each theme color.',
	}),
	Object.freeze({
		id: 'focus-ring',
		title: 'Focus ring',
		group: 'helpers',
		lead: 'A visible focus ring in each theme color.',
	}),
	Object.freeze({
		id: 'icon-link',
		title: 'Icon link',
		group: 'helpers',
		lead: 'Links with a leading or trailing icon.',
	}),
	Object.freeze({
		id: 'position-helpers',
		title: 'Position helpers',
		group: 'helpers',
		lead: 'Fixed and sticky positioning helpers.',
	}),
	Object.freeze({
		id: 'ratio',
		title: 'Ratio',
		group: 'helpers',
		lead: 'Frames that keep an aspect ratio.',
	}),
	Object.freeze({
		id: 'stacks',
		title: 'Stacks',
		group: 'helpers',
		lead: 'Horizontal and vertical stacks with gaps.',
	}),
	Object.freeze({
		id: 'stretched-link',
		title: 'Stretched link',
		group: 'helpers',
		lead: 'A link whose hit area covers its containing block.',
	}),
	Object.freeze({
		id: 'text-truncation',
		title: 'Text truncation',
		group: 'helpers',
		lead: 'Single-line text truncated with an ellipsis.',
	}),
	Object.freeze({
		id: 'vertical-rule',
		title: 'Vertical rule',
		group: 'helpers',
		lead: 'A vertical divider between inline items.',
	}),
	Object.freeze({
		id: 'visually-hidden',
		title: 'Visually hidden',
		group: 'helpers',
		lead: 'Content hidden from view and kept for assistive technology.',
	}),
	Object.freeze({
		id: 'background',
		title: 'Background',
		group: 'utilities',
		lead: 'Background colors, subtle fills, gradients, and background opacity.',
	}),
	Object.freeze({
		id: 'borders',
		title: 'Borders',
		group: 'utilities',
		lead: 'Border opacity, widths, sides, and colors, then corner sizes on every corner and on each side.',
	}),
	Object.freeze({
		id: 'display',
		title: 'Display',
		group: 'utilities',
		lead: 'Display values at the base, at each breakpoint, and for print.',
	}),
	Object.freeze({
		id: 'flex',
		title: 'Flex',
		group: 'utilities',
		lead: 'Flex direction, wrapping, alignment, growth, and order.',
	}),
	Object.freeze({
		id: 'float',
		title: 'Float',
		group: 'utilities',
		lead: 'Floats at the base and at each breakpoint.',
	}),
	Object.freeze({
		id: 'interactions',
		title: 'Interaction utilities',
		group: 'utilities',
		lead: 'Text selection and pointer events.',
	}),
	Object.freeze({
		id: 'link-utilities',
		title: 'Link utilities',
		group: 'utilities',
		lead: 'Link opacity, underline color, underline opacity, and underline offset.',
	}),
	Object.freeze({
		id: 'object-fit',
		title: 'Object fit',
		group: 'utilities',
		lead: 'How an image fills its box at the base and at each breakpoint.',
	}),
	Object.freeze({
		id: 'opacity',
		title: 'Opacity',
		group: 'utilities',
		lead: 'Element opacity from transparent to opaque.',
	}),
	Object.freeze({
		id: 'overflow',
		title: 'Overflow',
		group: 'utilities',
		lead: 'Overflow behavior on both axes and on each axis alone.',
	}),
	Object.freeze({
		id: 'position-utilities',
		title: 'Position utilities',
		group: 'utilities',
		lead: 'Position values, edge offsets, and centering translations.',
	}),
	Object.freeze({
		id: 'shadows',
		title: 'Shadows',
		group: 'utilities',
		lead: 'Box shadows from none to large.',
	}),
	Object.freeze({
		id: 'sizing',
		title: 'Sizing',
		group: 'utilities',
		lead: 'Widths and heights relative to the parent and to the viewport.',
	}),
	Object.freeze({
		id: 'spacing',
		title: 'Spacing',
		group: 'utilities',
		lead: 'Margin, padding, and gap at the base and at each breakpoint.',
	}),
	Object.freeze({
		id: 'text',
		title: 'Text',
		group: 'utilities',
		lead: 'Text alignment, transform, decoration, wrapping, style, opacity, line height, size, weight, color, and family.',
	}),
	Object.freeze({
		id: 'vertical-align',
		title: 'Vertical align',
		group: 'utilities',
		lead: 'Vertical alignment of inline content within its line.',
	}),
	Object.freeze({
		id: 'visibility',
		title: 'Visibility',
		group: 'utilities',
		lead: 'Visible and invisible elements that keep their layout space.',
	}),
	Object.freeze({
		id: 'z-index',
		title: 'Z-index',
		group: 'utilities',
		lead: 'Stacking order of overlapping positioned elements.',
	}),
	Object.freeze({
		id: 'engine-states',
		title: 'Engine-set states',
		group: 'engine',
		lead: 'Frozen previews of engine-written classes; each caption names a live example. The engine also writes modal-open and hide, which no Bootstrap rule styles.',
	}),
	Object.freeze({
		id: 'live-components',
		title: 'Live components',
		group: 'interactions',
		lead: 'Feedback, disclosure, overlays, and motion on Bootstrap markup, driven by the Veneer engine.',
	}),
	Object.freeze({
		id: 'sortable-list',
		title: 'Sortable list',
		group: NATIVE_GROUP,
		lead: 'Reorder dispatch priorities with a grip, or focus a grip and press Alt + Arrow Up or Down.',
	}),
	Object.freeze({
		id: 'fullscreen-toggle',
		title: 'Fullscreen toggle',
		group: NATIVE_GROUP,
		lead: 'Expand a preview to fill the screen, then return to the page with the same button.',
	}),
	Object.freeze({
		id: 'relative-time',
		title: 'Relative time',
		group: NATIVE_GROUP,
		lead: 'Read when a dispatch changed in the language of the page.',
	}),
	Object.freeze({
		id: 'unsaved-changes',
		title: 'Form changes',
		group: NATIVE_GROUP,
		lead: 'Page-session sample. Edit dispatch preferences, then save or reset them; saving acknowledges this session without storing preferences on your device.',
	}),
	Object.freeze({
		id: 'column-sort',
		title: 'Table column sort',
		group: NATIVE_GROUP,
		lead: 'Sort the dispatch table by a column, reverse its order, then restore the original order.',
	}),
	Object.freeze({
		id: 'keep-screen-on',
		title: 'Keep-screen-on toggle',
		group: NATIVE_GROUP,
		lead: 'Keep the dispatch checklist on screen while you prepare a delivery.',
	}),
	Object.freeze({
		id: 'clipboard-copy',
		title: 'Clipboard copy',
		group: NATIVE_GROUP,
		lead: 'Copy a text block, a field value, or a note with a command button; the status beside each button reports the result.',
	}),
])

/**
 * Routes every Bootstrap registry class to one section, in match order.
 *
 * @remarks
 * A row matches a name equal to its prefix or followed by a hyphen, and a row with `values` only
 * the names whose value it lists. The first matching row owns the name, so a narrower row precedes
 * the broader one it would otherwise lose to (`btn-check` before `btn`, `row-gap` before `row`,
 * `link-underline-opacity` before `link-underline`, the border widths before the subtle border
 * colors). A row with a template generates one matrix titled for its concept; a row without one
 * leaves the name to its section's fragment.
 *
 * @example
 * ```ts
 * OWNERSHIP.find((owner) => owner.prefix === 'btn-check')?.section // 'checks-radios'
 * ```
 */
export const OWNERSHIP: readonly Owner[] = Object.freeze([
	Object.freeze({ prefix: 'container', section: 'containers' }),
	Object.freeze({
		prefix: 'row-gap',
		section: 'spacing',
		template: 'stack',
		title: 'Row gap',
	}),
	Object.freeze({
		prefix: 'row-cols',
		section: 'grid',
		template: 'row',
		title: 'Row columns',
	}),
	Object.freeze({
		prefix: 'row',
		section: 'grid',
		template: 'row',
		title: 'Row',
	}),
	Object.freeze({ prefix: 'col-form-label', section: 'form-layout' }),
	Object.freeze({
		prefix: 'col',
		section: 'columns',
		template: 'column',
		title: 'Column widths',
	}),
	Object.freeze({
		prefix: 'offset',
		section: 'columns',
		template: 'offset',
		title: 'Column offsets',
	}),
	Object.freeze({
		prefix: 'g',
		section: 'gutters',
		template: 'gutter',
		title: 'Gutters on both axes',
	}),
	Object.freeze({
		prefix: 'gx',
		section: 'gutters',
		template: 'gutter',
		title: 'Horizontal gutters',
	}),
	Object.freeze({
		prefix: 'gy',
		section: 'gutters',
		template: 'gutter',
		title: 'Vertical gutters',
	}),
	Object.freeze({ prefix: 'h1', section: 'typography' }),
	Object.freeze({ prefix: 'h2', section: 'typography' }),
	Object.freeze({ prefix: 'h3', section: 'typography' }),
	Object.freeze({ prefix: 'h4', section: 'typography' }),
	Object.freeze({ prefix: 'h5', section: 'typography' }),
	Object.freeze({ prefix: 'h6', section: 'typography' }),
	Object.freeze({ prefix: 'display', section: 'typography' }),
	Object.freeze({ prefix: 'lead', section: 'typography' }),
	Object.freeze({ prefix: 'small', section: 'typography' }),
	Object.freeze({ prefix: 'mark', section: 'typography' }),
	Object.freeze({ prefix: 'initialism', section: 'typography' }),
	Object.freeze({ prefix: 'blockquote', section: 'typography' }),
	Object.freeze({ prefix: 'list-unstyled', section: 'typography' }),
	Object.freeze({ prefix: 'list-inline', section: 'typography' }),
	Object.freeze({ prefix: 'img', section: 'images' }),
	Object.freeze({ prefix: 'table', section: 'tables' }),
	Object.freeze({ prefix: 'caption', section: 'tables' }),
	Object.freeze({ prefix: 'figure', section: 'figures' }),
	Object.freeze({ prefix: 'form-control', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-label', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-text', section: 'form-controls' }),
	Object.freeze({ prefix: 'form-select', section: 'select' }),
	Object.freeze({ prefix: 'form-check', section: 'checks-radios' }),
	Object.freeze({ prefix: 'form-switch', section: 'checks-radios' }),
	Object.freeze({ prefix: 'btn-check', section: 'checks-radios' }),
	Object.freeze({ prefix: 'form-range', section: 'range' }),
	Object.freeze({ prefix: 'input-group', section: 'input-group' }),
	Object.freeze({ prefix: 'form-floating', section: 'floating-labels' }),
	Object.freeze({ prefix: 'valid', section: 'validation' }),
	Object.freeze({ prefix: 'invalid', section: 'validation' }),
	Object.freeze({ prefix: 'is', section: 'validation' }),
	Object.freeze({ prefix: 'was-validated', section: 'validation' }),
	Object.freeze({ prefix: 'has-validation', section: 'validation' }),
	Object.freeze({ prefix: 'accordion', section: 'accordion' }),
	Object.freeze({ prefix: 'alert', section: 'alerts' }),
	Object.freeze({ prefix: 'badge', section: 'badge' }),
	Object.freeze({ prefix: 'breadcrumb', section: 'breadcrumb' }),
	Object.freeze({ prefix: 'btn-close', section: 'close-button' }),
	Object.freeze({ prefix: 'btn-group', section: 'button-group' }),
	Object.freeze({ prefix: 'btn-toolbar', section: 'button-group' }),
	Object.freeze({ prefix: 'btn', section: 'buttons' }),
	Object.freeze({ prefix: 'disabled', section: 'buttons' }),
	Object.freeze({ prefix: 'card', section: 'card' }),
	Object.freeze({ prefix: 'carousel', section: 'carousel' }),
	Object.freeze({ prefix: 'collapse', section: 'collapse' }),
	Object.freeze({ prefix: 'dropdown', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropup', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropend', section: 'dropdowns' }),
	Object.freeze({ prefix: 'dropstart', section: 'dropdowns' }),
	Object.freeze({ prefix: 'list-group', section: 'list-group' }),
	Object.freeze({ prefix: 'modal', section: 'modal' }),
	Object.freeze({ prefix: 'navbar', section: 'navbar' }),
	Object.freeze({ prefix: 'nav', section: 'navs-tabs' }),
	Object.freeze({ prefix: 'tab', section: 'navs-tabs' }),
	Object.freeze({ prefix: 'offcanvas', section: 'offcanvas' }),
	Object.freeze({ prefix: 'pagination', section: 'pagination' }),
	Object.freeze({ prefix: 'page', section: 'pagination' }),
	Object.freeze({ prefix: 'placeholder', section: 'placeholders' }),
	Object.freeze({ prefix: 'popover', section: 'popovers' }),
	Object.freeze({ prefix: 'bs-popover', section: 'popovers' }),
	Object.freeze({ prefix: 'progress', section: 'progress' }),
	Object.freeze({ prefix: 'spinner', section: 'spinners' }),
	Object.freeze({ prefix: 'toast', section: 'toasts' }),
	Object.freeze({ prefix: 'tooltip', section: 'tooltips' }),
	Object.freeze({ prefix: 'bs-tooltip', section: 'tooltips' }),
	Object.freeze({ prefix: 'clearfix', section: 'clearfix' }),
	Object.freeze({ prefix: 'text-bg', section: 'color-background' }),
	Object.freeze({
		prefix: 'link-opacity',
		section: 'link-utilities',
		template: 'link',
		title: 'Link opacity',
	}),
	Object.freeze({
		prefix: 'link-underline-opacity',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline opacity',
	}),
	Object.freeze({
		prefix: 'link-offset',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline offset',
	}),
	Object.freeze({
		prefix: 'link-underline',
		section: 'link-utilities',
		template: 'link',
		title: 'Underline colors',
	}),
	Object.freeze({ prefix: 'link', section: 'colored-links' }),
	Object.freeze({ prefix: 'focus-ring', section: 'focus-ring' }),
	Object.freeze({ prefix: 'icon-link', section: 'icon-link' }),
	Object.freeze({ prefix: 'bi', section: 'icon-link' }),
	Object.freeze({ prefix: 'fixed', section: 'position-helpers' }),
	Object.freeze({ prefix: 'sticky', section: 'position-helpers' }),
	Object.freeze({ prefix: 'ratio', section: 'ratio' }),
	Object.freeze({ prefix: 'hstack', section: 'stacks' }),
	Object.freeze({ prefix: 'vstack', section: 'stacks' }),
	Object.freeze({ prefix: 'stretched-link', section: 'stretched-link' }),
	Object.freeze({ prefix: 'text-truncate', section: 'text-truncation' }),
	Object.freeze({ prefix: 'vr', section: 'vertical-rule' }),
	Object.freeze({ prefix: 'visually-hidden', section: 'visually-hidden' }),
	Object.freeze({
		prefix: 'bg-opacity',
		section: 'background',
		template: 'tint',
		title: 'Background opacity',
	}),
	Object.freeze({
		prefix: 'bg',
		section: 'background',
		template: 'swatch',
		title: 'Background colors',
	}),
	Object.freeze({
		prefix: 'border-opacity',
		section: 'borders',
		template: 'stroke',
		title: 'Border opacity',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze(['1', '2', '3', '4', '5']),
		section: 'borders',
		template: 'edge',
		title: 'Border widths',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze([
			'',
			'0',
			'top',
			'top-0',
			'end',
			'end-0',
			'bottom',
			'bottom-0',
			'start',
			'start-0',
		]),
		section: 'borders',
		template: 'edge',
		title: 'Border sides',
	}),
	Object.freeze({
		prefix: 'border',
		values: Object.freeze([
			'primary',
			'secondary',
			'success',
			'danger',
			'warning',
			'info',
			'light',
			'dark',
			'black',
			'white',
		]),
		section: 'borders',
		template: 'edge',
		title: 'Fixed border colors',
	}),
	Object.freeze({
		prefix: 'border',
		section: 'borders',
		template: 'edge',
		title: 'Subtle border colors',
	}),
	Object.freeze({
		prefix: 'rounded',
		values: Object.freeze(['', '0', '1', '2', '3', '4', '5', 'circle', 'pill']),
		section: 'borders',
		template: 'corner',
		title: 'Corner sizes',
	}),
	Object.freeze({
		prefix: 'rounded-top',
		section: 'borders',
		template: 'corner',
		title: 'Top corners',
	}),
	Object.freeze({
		prefix: 'rounded-end',
		section: 'borders',
		template: 'corner',
		title: 'End corners',
	}),
	Object.freeze({
		prefix: 'rounded-bottom',
		section: 'borders',
		template: 'corner',
		title: 'Bottom corners',
	}),
	Object.freeze({
		prefix: 'rounded-start',
		section: 'borders',
		template: 'corner',
		title: 'Start corners',
	}),
	Object.freeze({
		prefix: 'd',
		section: 'display',
		template: 'display',
		title: 'Display values',
	}),
	Object.freeze({
		prefix: 'flex',
		values: Object.freeze(['row', 'row-reverse', 'column', 'column-reverse']),
		section: 'flex',
		template: 'container',
		title: 'Flex direction',
	}),
	Object.freeze({
		prefix: 'flex',
		values: Object.freeze(['wrap', 'nowrap', 'wrap-reverse']),
		section: 'flex',
		template: 'wrap',
		title: 'Flex wrap',
	}),
	Object.freeze({
		prefix: 'flex',
		section: 'flex',
		template: 'item',
		title: 'Grow, shrink, and fill',
	}),
	Object.freeze({
		prefix: 'justify-content',
		section: 'flex',
		template: 'container',
		title: 'Justify content',
	}),
	Object.freeze({
		prefix: 'align-items',
		section: 'flex',
		template: 'container',
		title: 'Align items',
	}),
	Object.freeze({
		prefix: 'align-content',
		section: 'flex',
		template: 'wrap',
		title: 'Align content',
	}),
	Object.freeze({
		prefix: 'align-self',
		section: 'flex',
		template: 'item',
		title: 'Align self',
	}),
	Object.freeze({
		prefix: 'order',
		section: 'flex',
		template: 'item',
		title: 'Order',
	}),
	Object.freeze({
		prefix: 'float',
		section: 'float',
		template: 'float',
		title: 'Float values',
	}),
	Object.freeze({ prefix: 'user-select', section: 'interactions' }),
	Object.freeze({ prefix: 'pe-none', section: 'interactions' }),
	Object.freeze({ prefix: 'pe-auto', section: 'interactions' }),
	Object.freeze({
		prefix: 'object-fit',
		section: 'object-fit',
		template: 'image',
		title: 'Object fit values',
	}),
	Object.freeze({
		prefix: 'opacity',
		section: 'opacity',
		template: 'tint',
		title: 'Opacity values',
	}),
	Object.freeze({
		prefix: 'overflow',
		section: 'overflow',
		template: 'scroll',
		title: 'Overflow values',
	}),
	Object.freeze({ prefix: 'position', section: 'position-utilities' }),
	Object.freeze({ prefix: 'top', section: 'position-utilities' }),
	Object.freeze({ prefix: 'bottom', section: 'position-utilities' }),
	Object.freeze({ prefix: 'start', section: 'position-utilities' }),
	Object.freeze({ prefix: 'end', section: 'position-utilities' }),
	Object.freeze({ prefix: 'translate', section: 'position-utilities' }),
	Object.freeze({
		prefix: 'shadow',
		section: 'shadows',
		template: 'raise',
		title: 'Shadow sizes',
	}),
	Object.freeze({
		prefix: 'w',
		section: 'sizing',
		template: 'size',
		title: 'Width',
	}),
	Object.freeze({
		prefix: 'h',
		section: 'sizing',
		template: 'size',
		title: 'Height',
	}),
	Object.freeze({
		prefix: 'mw',
		section: 'sizing',
		template: 'size',
		title: 'Maximum width',
	}),
	Object.freeze({
		prefix: 'mh',
		section: 'sizing',
		template: 'size',
		title: 'Maximum height',
	}),
	Object.freeze({
		prefix: 'vw',
		section: 'sizing',
		template: 'size',
		title: 'Viewport width',
	}),
	Object.freeze({
		prefix: 'vh',
		section: 'sizing',
		template: 'size',
		title: 'Viewport height',
	}),
	Object.freeze({
		prefix: 'min',
		section: 'sizing',
		template: 'size',
		title: 'Minimum viewport size',
	}),
	Object.freeze({
		prefix: 'm',
		section: 'spacing',
		template: 'margin',
		title: 'Margin on every side',
	}),
	Object.freeze({
		prefix: 'mt',
		section: 'spacing',
		template: 'margin',
		title: 'Top margin',
	}),
	Object.freeze({
		prefix: 'mb',
		section: 'spacing',
		template: 'margin',
		title: 'Bottom margin',
	}),
	Object.freeze({
		prefix: 'ms',
		section: 'spacing',
		template: 'margin',
		title: 'Start margin',
	}),
	Object.freeze({
		prefix: 'me',
		section: 'spacing',
		template: 'margin',
		title: 'End margin',
	}),
	Object.freeze({
		prefix: 'mx',
		section: 'spacing',
		template: 'margin',
		title: 'Horizontal margin',
	}),
	Object.freeze({
		prefix: 'my',
		section: 'spacing',
		template: 'margin',
		title: 'Vertical margin',
	}),
	Object.freeze({
		prefix: 'p',
		section: 'spacing',
		template: 'padding',
		title: 'Padding on every side',
	}),
	Object.freeze({
		prefix: 'pt',
		section: 'spacing',
		template: 'padding',
		title: 'Top padding',
	}),
	Object.freeze({
		prefix: 'pb',
		section: 'spacing',
		template: 'padding',
		title: 'Bottom padding',
	}),
	Object.freeze({
		prefix: 'ps',
		section: 'spacing',
		template: 'padding',
		title: 'Start padding',
	}),
	Object.freeze({
		prefix: 'pe',
		section: 'spacing',
		template: 'padding',
		title: 'End padding',
	}),
	Object.freeze({
		prefix: 'px',
		section: 'spacing',
		template: 'padding',
		title: 'Horizontal padding',
	}),
	Object.freeze({
		prefix: 'py',
		section: 'spacing',
		template: 'padding',
		title: 'Vertical padding',
	}),
	Object.freeze({
		prefix: 'gap',
		section: 'spacing',
		template: 'container',
		title: 'Gap',
	}),
	Object.freeze({
		prefix: 'column-gap',
		section: 'spacing',
		template: 'container',
		title: 'Column gap',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['start', 'center', 'end']),
		section: 'text',
		template: 'align',
		title: 'Text alignment',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['lowercase', 'uppercase', 'capitalize']),
		section: 'text',
		template: 'text',
		title: 'Text transform',
	}),
	Object.freeze({
		prefix: 'text-decoration',
		section: 'text',
		template: 'text',
		title: 'Text decoration',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze(['wrap', 'nowrap', 'break']),
		section: 'text',
		template: 'text',
		title: 'Wrapping and breaking',
	}),
	Object.freeze({
		prefix: 'fst',
		section: 'text',
		template: 'text',
		title: 'Font styles',
	}),
	Object.freeze({
		prefix: 'text-opacity',
		section: 'text',
		template: 'tone',
		title: 'Text opacity',
	}),
	Object.freeze({
		prefix: 'lh',
		section: 'text',
		template: 'text',
		title: 'Line heights',
	}),
	Object.freeze({
		prefix: 'fs',
		section: 'text',
		template: 'text',
		title: 'Font sizes',
	}),
	Object.freeze({
		prefix: 'fw',
		section: 'text',
		template: 'text',
		title: 'Font weights',
	}),
	Object.freeze({
		prefix: 'text',
		values: Object.freeze([
			'primary',
			'secondary',
			'success',
			'danger',
			'warning',
			'info',
			'light',
			'dark',
			'black',
			'black-50',
			'white',
			'white-50',
		]),
		section: 'text',
		template: 'text',
		title: 'Fixed text colors',
	}),
	Object.freeze({
		prefix: 'text',
		section: 'text',
		template: 'text',
		title: 'Adaptive text colors',
	}),
	Object.freeze({
		prefix: 'font',
		section: 'text',
		template: 'text',
		title: 'Font family',
	}),
	Object.freeze({
		prefix: 'align',
		section: 'vertical-align',
		template: 'inline',
		title: 'Vertical alignment',
	}),
	Object.freeze({ prefix: 'visible', section: 'visibility' }),
	Object.freeze({ prefix: 'invisible', section: 'visibility' }),
	Object.freeze({ prefix: 'z', section: 'z-index' }),
	Object.freeze({ prefix: 'active', section: 'engine-states' }),
	Object.freeze({ prefix: 'collapsed', section: 'engine-states' }),
	Object.freeze({ prefix: 'collapsing', section: 'engine-states' }),
	Object.freeze({ prefix: 'fade', section: 'engine-states' }),
	Object.freeze({ prefix: 'hiding', section: 'engine-states' }),
	Object.freeze({ prefix: 'pointer-event', section: 'engine-states' }),
	Object.freeze({ prefix: 'show', section: 'engine-states' }),
	Object.freeze({ prefix: 'showing', section: 'engine-states' }),
])

/**
 * Lists the specimen shapes that show the class they carry as their text.
 *
 * @remarks
 * A matrix of one of these shapes with no infix column hides its Value column below the `sm`
 * breakpoint, because each specimen already reads its whole class name.
 *
 * @example
 * ```ts
 * NAMED_TEMPLATES.has('edge') // true
 * ```
 */
export const NAMED_TEMPLATES: ReadonlySet<Template> = new Set<Template>([
	'edge',
	'stroke',
	'corner',
	'raise',
	'link',
	'scroll',
	'size',
	'text',
	'tone',
	'inline',
	'column',
	'offset',
])

/**
 * Lists the specimen shapes whose fluid grid columns need a minimum matrix cell width.
 *
 * @remarks
 * Padded matrix headings keep these shapes wide enough for their bordered number chips.
 *
 * @example
 * ```ts
 * FLUID_TEMPLATES.has('gutter') // true
 * ```
 */
export const FLUID_TEMPLATES: ReadonlySet<Template> = new Set<Template>(['row', 'gutter'])

/**
 * Names the section whose body opens with the engine table.
 *
 * @example
 * ```ts
 * SECTIONS.some((section) => section.id === ENGINE_SECTION) // true
 * ```
 */
export const ENGINE_SECTION = 'engine-states'

/**
 * Lists each Bootstrap JavaScript module with the registry classes it writes, the sections that
 * show those states, and what Veneer's engine adds for it.
 *
 * @remarks
 * The union of every row's `classes` equals the registry classes `tests/fixtures/bootstrap/engine.json`
 * records as written. That fixture cites one witness site per class, so a row's attribution reads
 * Bootstrap's module sources rather than that fixture: `tooltip.js` writes the placement class for
 * popovers too, and the backdrop and swipe utilities write for the modal, offcanvas, and carousel.
 *
 * @example
 * ```ts
 * ENGINE_ROWS.find((row) => row.module === 'Button')?.classes // ['active']
 * ```
 */
export const ENGINE_ROWS: readonly EngineRow[] = Object.freeze([
	Object.freeze({
		module: 'Alert',
		classes: Object.freeze(['fade', 'show']),
		sections: Object.freeze(['alerts']),
		adds: 'Removes show to fade a dismissed alert out, then removes the alert.',
	}),
	Object.freeze({
		module: 'Button',
		classes: Object.freeze(['active']),
		sections: Object.freeze(['buttons']),
		adds: 'Toggles active and aria-pressed on a toggle button.',
	}),
	Object.freeze({
		module: 'Carousel',
		classes: Object.freeze([
			'active',
			'carousel-item-next',
			'carousel-item-prev',
			'carousel-item-start',
			'carousel-item-end',
		]),
		sections: Object.freeze(['carousel']),
		adds: 'Moves active between slides and adds the direction classes for the slide transition.',
	}),
	Object.freeze({
		module: 'Collapse',
		classes: Object.freeze(['collapse', 'collapsing', 'collapsed', 'show']),
		sections: Object.freeze(['collapse', 'accordion']),
		adds: 'Swaps collapse for collapsing while the size animates, sets show when open, and marks a closed trigger collapsed.',
	}),
	Object.freeze({
		module: 'Dropdown',
		classes: Object.freeze(['show']),
		sections: Object.freeze(['dropdowns', 'navbar']),
		adds: 'Adds show to the open menu and its toggle, and places the menu beside the toggle.',
	}),
	Object.freeze({
		module: 'Modal',
		classes: Object.freeze(['fade', 'show', 'modal-static']),
		sections: Object.freeze(['modal']),
		adds: 'Shows the dialog, adds modal-static while a static backdrop refuses a click, and adds modal-open to the body.',
	}),
	Object.freeze({
		module: 'Offcanvas',
		classes: Object.freeze(['show', 'showing', 'hiding']),
		sections: Object.freeze(['offcanvas']),
		adds: 'Adds showing and hiding while the panel slides, and show while it is open.',
	}),
	Object.freeze({
		module: 'Popover',
		classes: Object.freeze(['fade', 'show', 'bs-popover-auto']),
		sections: Object.freeze(['popovers']),
		adds: 'Inserts the popover, adds its placement class and show, and places it beside its trigger.',
	}),
	Object.freeze({
		module: 'Scrollspy',
		classes: Object.freeze(['active']),
		sections: Object.freeze(['navs-tabs', 'list-group']),
		adds: 'Sets active on the link whose target section is in view.',
	}),
	Object.freeze({
		module: 'Tab',
		classes: Object.freeze(['active', 'fade', 'show']),
		sections: Object.freeze(['navs-tabs']),
		adds: 'Moves active between tabs and panes, and adds show to a fading pane.',
	}),
	Object.freeze({
		module: 'Toast',
		classes: Object.freeze(['fade', 'show', 'showing']),
		sections: Object.freeze(['toasts']),
		adds: 'Adds showing then show to open a toast, and hide while it closes.',
	}),
	Object.freeze({
		module: 'Tooltip',
		classes: Object.freeze(['fade', 'show', 'bs-tooltip-auto']),
		sections: Object.freeze(['tooltips']),
		adds: 'Inserts the tooltip, adds its placement class and show, and places it beside its trigger.',
	}),
	Object.freeze({
		module: 'Backdrop',
		classes: Object.freeze(['modal-backdrop', 'offcanvas-backdrop', 'fade', 'show']),
		sections: Object.freeze(['modal', 'offcanvas']),
		adds: 'Inserts the backdrop element behind a modal or offcanvas and fades it in with show.',
	}),
	Object.freeze({
		module: 'Swipe',
		classes: Object.freeze(['pointer-event']),
		sections: Object.freeze(['carousel']),
		adds: 'Adds pointer-event to a carousel that reads pointer swipes.',
	}),
])

/**
 * Maps each fragment section id to the markup of its `app/browser/sections/ID.html` file.
 *
 * @remarks
 * Vite reads every matching file at build time, so a section whose file is absent has no entry.
 *
 * @example
 * ```ts
 * Object.hasOwn(FRAGMENTS, 'buttons') // true after app/browser/sections/buttons.html lands
 * ```
 */
export const FRAGMENTS: Readonly<Record<string, string>> = Object.freeze(
	Object.fromEntries(
		Object.entries(
			import.meta.glob<string>(['./sections/*.html', '!./sections/settings.html'], {
				eager: true,
				query: '?raw',
				import: 'default',
			}),
		).map(([path, markup]): readonly [string, string] => [
			path.slice('./sections/'.length, -'.html'.length),
			markup,
		]),
	),
)

/**
 * Holds the data-URI SVG the object-fit specimens fit, drawn at a 2:1 aspect ratio.
 *
 * @example
 * ```ts
 * SPECIMEN_IMAGE.startsWith('data:image/svg+xml,') // true
 * ```
 */
export const SPECIMEN_IMAGE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80' viewBox='0 0 160 80'%3E%3Crect width='160' height='80' fill='%236c757d'/%3E%3Ccircle cx='80' cy='40' r='28' fill='%23dee2e6'/%3E%3C/svg%3E"

/**
 * Holds the dialog status sentence of the Live components section for each state of its dialog.
 *
 * @example
 * ```ts
 * DIALOG_STATUS.open // 'Dialog is open.'
 * ```
 */
export const DIALOG_STATUS = Object.freeze({ open: 'Dialog is open.', close: 'Dialog is closed.' })

/**
 * Holds the Keep-screen-on toggle's status sentences: the lock's two states, one sentence per
 * refusal reason, the plain refusal, and the failed release.
 *
 * @example
 * ```ts
 * WAKE_STATUS.active // 'Screen stays on'
 * ```
 */
export const WAKE_STATUS = Object.freeze({
	active: 'Screen stays on',
	idle: 'Screen can sleep',
	insecure: "Screen lock refused: this page isn't in a secure context",
	unsupported: 'Screen lock unavailable: this browser has no screen lock',
	framed: 'Screen lock refused: the app showing this page withholds it',
	policy: "Screen lock refused: this page's own policy blocks it",
	hidden: 'Screen lock refused: the page was hidden',
	refused: 'Screen lock refused',
	release: 'Screen lock release failed',
})

/**
 * Holds the Clipboard copy specimens' status sentences: the success and one sentence per failure
 * reason.
 *
 * @example
 * ```ts
 * COPY_STATUS.copied // 'Copied'
 * ```
 */
export const COPY_STATUS = Object.freeze({
	copied: 'Copied',
	insecure: "Copy refused: this page isn't in a secure context",
	unsupported: 'Copy unavailable: this browser has no clipboard API',
	refused: 'Copy refused by the browser',
})

/** Names the device-local database, object store, and singleton record. */
export const PREFERENCES_DATABASE = 'veneer-workspace-preferences'
export const PREFERENCES_STORE = 'preferences'
export const PREFERENCES_ID = 'workspace'

/** Owns the workspace preference controls and their validation. */
export const PREFERENCES_SCHEMA: FormSchema = cloneFormSchema({
	label: 'Workspace preferences',
	fields: [
		{
			name: 'name',
			label: 'Workspace display name',
			control: 'text',
			default: 'My workspace',
			rule: { required: true, minimum: 1, maximum: 80 },
		},
		{
			name: 'email',
			label: 'Contact email',
			control: 'text',
			rule: { required: true, email: true, maximum: 254 },
		},
		{ name: 'summary', label: 'Summary', control: 'editor', rule: { maximum: 500 } },
		{
			name: 'cadence',
			label: 'Digest cadence',
			control: 'select',
			default: 'weekly',
			choices: [
				{ value: 'daily', label: 'Daily' },
				{ value: 'weekly', label: 'Weekly' },
				{ value: 'never', label: 'No digest' },
			],
		},
		{
			name: 'notifications',
			label: 'Notifications',
			control: 'checkbox',
			default: [],
			choices: [
				{ value: 'assignments', label: 'Assignments' },
				{ value: 'mentions', label: 'Mentions' },
			],
		},
	],
})
