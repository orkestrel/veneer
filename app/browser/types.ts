import type { FormValues } from '@orkestrel/form'

/** Carries a stable page-session identity and a borrowed native file. */
export interface Attachment {
	readonly id: string
	readonly file: File
}

/** Names the database used by one Settings section. */
export interface SettingsOptions {
	readonly database?: string
}

/** Carries one saved, validated device preference snapshot. */
export interface PreferenceRecord {
	readonly id: 'workspace'
	readonly version: 1
	readonly revision: number
	readonly values: FormValues
}

/** Carries the expected revision and immutable values for an atomic save. */
export interface PreferenceWrite {
	readonly id: 'workspace'
	readonly revision: number | undefined
	readonly values: FormValues
}

/** Names the observable storage refusals. */
export type PreferenceFailure = 'invalid' | 'conflict' | 'storage' | 'canceled' | 'destroyed'

/** Names the Settings feedback states outside the form document. */
export type SettingsState =
	| 'loading'
	| 'unavailable'
	| 'ready'
	| 'saving'
	| 'saved'
	| 'failed'
	| 'conflict'
	| 'invalid'
	| 'canceled'

/**
 * Names the Bootstrap color mode the document root carries in `data-bs-theme`.
 *
 * @example
 * ```ts
 * const theme: Theme = 'dark'
 * ```
 */
export type Theme = 'light' | 'dark'

/** Describes a session board card with stable identity. */
export interface BoardCard {
	readonly id: string
	readonly title: string
	readonly notes: string
}

/** Describes an ordered board column. */
export interface BoardColumn {
	readonly id: string
	readonly title: string
	readonly cards: readonly BoardCard[]
}

/**
 * Names one Bootstrap class infix a matrix column shows.
 *
 * @remarks
 * `sm` through `xxl` mirror Bootstrap's `$grid-breakpoints` map, and `print` mirrors the infix of
 * the display utilities that apply to print media.
 *
 * @example
 * ```ts
 * const breakpoint: Breakpoint = 'md'
 * ```
 */
export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'print'

/**
 * Names the closed set of specimen shapes a matrix cell renders one class on.
 *
 * @remarks
 * Each member fixes the element, the classes beside the shown one, and where the shown class sits:
 * `swatch` paints a fill, `tint` adds opacity to a primary fill, `edge` and `stroke` draw a border,
 * `corner` rounds a box, `raise` casts a shadow, `display` sets a box's display, `container` and
 * `item` place the class on a flex container or its middle child, `float` floats a label beside
 * text, `link` styles an anchor, `image` fits a data-URI image, `scroll` clips a long frame, `size`
 * sizes a box inside a ratio frame, `margin` and `padding` show spacing against a subtle band,
 * `text` and `tone` style a label, `inline` aligns a label within a larger line, `row`,
 * `column`, `offset`, and `gutter` lay out grid columns, `stack` spaces three items in a vertical
 * flex container, `wrap` places wide items on separate lines with free cross-axis space, and
 * `align` aligns a short label within a full-width box.
 *
 * @example
 * ```ts
 * const template: Template = 'padding'
 * ```
 */
export type Template =
	| 'swatch'
	| 'tint'
	| 'edge'
	| 'stroke'
	| 'corner'
	| 'raise'
	| 'display'
	| 'container'
	| 'wrap'
	| 'item'
	| 'float'
	| 'link'
	| 'image'
	| 'scroll'
	| 'size'
	| 'margin'
	| 'padding'
	| 'text'
	| 'tone'
	| 'inline'
	| 'row'
	| 'column'
	| 'offset'
	| 'gutter'
	| 'stack'
	| 'align'

/**
 * Pairs a selectable value with the visible label of the button that selects it.
 *
 * @typeParam TValue - The value the button selects.
 * @example
 * ```ts
 * const choice: Choice<Theme> = { value: 'dark', label: 'Dark' }
 * ```
 */
export interface Choice<TValue extends string> {
	readonly value: TValue
	readonly label: string
}

/**
 * Describes one group of sections, rendered as a row of the reference index and a label in the
 * contents.
 *
 * @remarks
 * `lead` is the one sentence the reference index prints under the group title, and `icon` names
 * the `ICONS` glyph beside that title and beside the contents label.
 *
 * @example
 * ```ts
 * const group: Group = {
 * 	id: 'utilities',
 * 	title: 'Utilities',
 * 	lead: 'Single-purpose classes at every breakpoint.',
 * 	icon: 'braces',
 * }
 * ```
 */
export interface Group {
	readonly id: string
	readonly title: string
	readonly lead: string
	readonly icon: string
}

/**
 * Names the storage boundary an example's state lives within.
 *
 * @remarks
 * `session` state lasts until the page closes; `device` state stays in this browser. The label
 * describes where state lives, never whether an operation stored it.
 *
 * @example
 * ```ts
 * const scope: Scope = 'device'
 * ```
 */
export type Scope = 'session' | 'device'

/**
 * Names one export an example runs on and the role it plays there.
 *
 * @remarks
 * `name` is the export's identifier, `label` the short name the disclosure summary lists, `source`
 * the package entry that exports it (`veneer` for this package's browser entry, `form`, `table`,
 * and `workspace` for `@orkestrel/form`, `@orkestrel/table`, and `@orkestrel/workspace`), and
 * `role` one sentence on what it does for the example.
 *
 * @example
 * ```ts
 * const run: ExampleRun = {
 * 	name: 'createModal',
 * 	label: 'Modal',
 * 	source: 'veneer',
 * 	role: 'The card editor dialog.',
 * }
 * ```
 */
export interface ExampleRun {
	readonly name: string
	readonly label: string
	readonly source: 'veneer' | 'form' | 'table' | 'workspace'
	readonly role: string
}

/**
 * Describes one working example: its destination fields, its task heading, and the facts its
 * chrome prints.
 *
 * @remarks
 * `heading` is the task title the example's `h1` reads, `icon` names its `ICONS` glyph, `scope` is
 * the storage boundary its scope badge names, `note` is the sentence beside that badge, `runs`
 * lists the exports "What runs here" names in order, and `links` lists the ids of the reference
 * sections that disclosure links to.
 *
 * @example
 * ```ts
 * const example: ExampleSection = {
 * 	id: 'board',
 * 	title: 'Board',
 * 	group: 'examples',
 * 	lead: 'Plan a small release. Move cards between stages, or add your own.',
 * 	heading: 'Plan a release',
 * 	icon: 'kanban',
 * 	scope: 'session',
 * 	note: 'Changes last until you leave this page.',
 * 	runs: [{ name: 'createModal', label: 'Modal', source: 'veneer', role: 'The card editor dialog.' }],
 * 	links: ['modal'],
 * }
 * ```
 */
export interface ExampleSection extends Section {
	readonly heading: string
	readonly icon: string
	readonly scope: Scope
	readonly note: string
	readonly runs: readonly ExampleRun[]
	readonly links: readonly string[]
}

/**
 * Describes one page section: its anchor, its unique title, its group, and its one-sentence lead.
 *
 * @example
 * ```ts
 * const section: Section = {
 * 	id: 'display',
 * 	title: 'Display',
 * 	group: 'utilities',
 * 	lead: 'Display values for every breakpoint and for print.',
 * }
 * ```
 */
export interface Section {
	readonly id: string
	readonly title: string
	readonly group: string
	readonly lead: string
	readonly hint?: string
}

/**
 * Routes registry class names to the section that shows them.
 *
 * @remarks
 * `prefix` matches a name equal to it or followed by a hyphen. `values`, when present, narrows the
 * match to the names whose value, read after the prefix and any infix, it lists; the empty string
 * stands for the prefix alone. `section` names the owning section's id. `template` and `title` are
 * present together when the section generates the family as a matrix, `title` naming the one
 * concept that matrix shows, and both are absent when a hand-written fragment shows the family.
 *
 * @example
 * ```ts
 * const owner: Owner = {
 * 	prefix: 'border',
 * 	values: ['1', '2', '3', '4', '5'],
 * 	section: 'borders',
 * 	template: 'edge',
 * 	title: 'Border widths',
 * }
 * ```
 */
export interface Owner {
	readonly prefix: string
	readonly values?: readonly string[]
	readonly section: string
	readonly template?: Template
	readonly title?: string
}

/**
 * Locates one class name inside its family's matrix.
 *
 * @remarks
 * `breakpoint` is the infix column, or `undefined` for the base column. `value` is the row, and the
 * empty string when the name is the family prefix itself or the prefix with an infix alone.
 *
 * @example
 * ```ts
 * const variant: Variant = { breakpoint: 'md', value: 'none' }
 * ```
 */
export interface Variant {
	readonly breakpoint: Breakpoint | undefined
	readonly value: string
}

/**
 * Records what one Bootstrap JavaScript module writes and what Veneer's engine will add for it.
 *
 * @remarks
 * `module` names the module, `classes` lists the registry classes it writes, `sections` lists the
 * ids of the sections that show those states, and `adds` describes the behavior the engine adds.
 *
 * @example
 * ```ts
 * const row: EngineRow = {
 * 	module: 'Button',
 * 	classes: ['active'],
 * 	sections: ['buttons'],
 * 	adds: 'Toggles active and aria-pressed on a toggle button.',
 * }
 * ```
 */
export interface EngineRow {
	readonly module: string
	readonly classes: readonly string[]
	readonly sections: readonly string[]
	readonly adds: string
}

/**
 * Lays out one class family as rows of values against columns of infixes.
 *
 * @remarks
 * `columns` lists the base column as `undefined` and then each infix the family ships, in
 * `BREAKPOINTS` order. `rows` lists each value in the order the family first names it.
 *
 * @example
 * ```ts
 * const matrix: Matrix = {
 * 	columns: [undefined, 'md'],
 * 	rows: [{ value: 'none', names: ['d-none', 'd-md-none'] }],
 * }
 * ```
 */
export interface Matrix {
	readonly columns: ReadonlyArray<Breakpoint | undefined>
	readonly rows: readonly MatrixRow[]
}

/**
 * Holds one matrix row: its value and, per column, the class at that infix or `undefined`.
 *
 * @example
 * ```ts
 * const row: MatrixRow = { value: 'block', names: ['d-block', undefined] }
 * ```
 */
export interface MatrixRow {
	readonly value: string
	readonly names: ReadonlyArray<string | undefined>
}

/**
 * Supplies the parts of one specimen figure.
 *
 * @remarks
 * `id` names the figure, and its title span takes `ID-title`. `title` is the visible caption title,
 * `code` lists the classes shown, and `body` is the node the card body holds.
 *
 * @example
 * ```ts
 * const input: FigureInput = {
 * 	id: 'display-d',
 * 	title: 'd-*',
 * 	code: 'd-{breakpoint}-{value}',
 * 	body: document.createElement('div'),
 * }
 * ```
 */
export interface FigureInput {
	readonly id: string
	readonly title: string
	readonly code: string
	readonly body: Node
}

/**
 * Holds the page facts that explain a refused screen lock request.
 *
 * @remarks
 * `error` is the value the wake controller's error event carries. `protocol`, `secure`, and `agent`
 * mirror `location.protocol`, `isSecureContext`, and `navigator.userAgent`. `missing` is true when
 * `navigator.wakeLock` is undefined, and `framed` is true when the page is not the top-level
 * browsing context. `allowed` is the `screen-wake-lock` answer of `document.featurePolicy`, or
 * `undefined` when the browser gives none. `visibility` is the document's visibility when the
 * request started. `permission` is the `screen-wake-lock` permission state after the permission
 * query answers, or `undefined` before it answers.
 *
 * @example
 * ```ts
 * const reading: WakeReading = {
 * 	error: new DOMException('Wake Lock permission request denied', 'NotAllowedError'),
 * 	protocol: 'https:',
 * 	secure: true,
 * 	missing: false,
 * 	framed: false,
 * 	allowed: true,
 * 	visibility: 'visible',
 * 	agent: 'Mozilla/5.0 (Linux; Android 14; Dispatch Tablet) Chrome/141.0.0.0 Safari/537.36',
 * 	permission: undefined,
 * }
 * ```
 */
export interface WakeReading {
	readonly error: unknown
	readonly protocol: string
	readonly secure: boolean
	readonly missing: boolean
	readonly framed: boolean
	readonly allowed: boolean | undefined
	readonly visibility: DocumentVisibilityState
	readonly agent: string
	readonly permission: PermissionState | undefined
}

/**
 * Holds the page facts that explain a failed copy.
 *
 * @remarks
 * `error` is the exception the copier's result event carries. `secure` mirrors the host window's
 * `isSecureContext` property, and `missing` is true when its `navigator.clipboard` property is
 * undefined.
 *
 * @example
 * ```ts
 * const reading: CopyReading = {
 * 	error: new DOMException('This browser does not support the clipboard API', 'NotSupportedError'),
 * 	secure: true,
 * 	missing: true,
 * }
 * ```
 */
export interface CopyReading {
	readonly error: unknown
	readonly secure: boolean
	readonly missing: boolean
}

/** Names one visible board command group and its movement controls. */
export interface BoardMovement {
	readonly label: string
	readonly commands: ReadonlyArray<readonly [command: string, label: string, glyph: string]>
}
