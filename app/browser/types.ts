import type { FormValues } from '@orkestrel/form'
import type { GridRow } from '@orkestrel/table'
import type { WorkspaceInterface } from '@orkestrel/workspace'
import type { PluginInterface, VeneerInterface } from '@src/browser'

/** Describes a full-page session destination inside the showcase. */
export interface PageSection extends ExampleSection {
	readonly group: 'pages'
	readonly scope: 'session'
}

/** Defines the lifecycle the shell owns for each mounted page. */
export interface PageInterface {
	reveal(): void
	destroy(): void
}

/** Defines the full-view lifecycle the showcase owns for Harborline pages. */
export interface PageViewInterface {
	readonly active: boolean
	show(): void
	hide(): void
	route(id: string): void
	destroy(): void
}

/** Names the shipment states displayed by the dispatch table. */
export type ShipmentStatus = 'In transit' | 'Delayed' | 'At customs' | 'Delivered'

/** Carries a sample shipment with a stable tracking number. */
export interface DispatchShipment {
	readonly id: string
	readonly destination: string
	readonly carrier: string
	readonly status: ShipmentStatus
	readonly ship: string
	readonly eta: string
	readonly parcels: number
}

/** Names the reporting periods of the dispatch overview. */
export type DispatchPeriod = 'today' | 'week' | 'month'

/** Carries the sample totals and changes for a reporting period. */
export interface DispatchMetrics {
	readonly shipments: number
	readonly punctuality: number
	readonly exceptions: number
	readonly parcels: number
	readonly changes: Readonly<Record<'shipments' | 'punctuality' | 'exceptions' | 'parcels', number>>
}

/** Describes a route and its on-time percentage. */
export interface DispatchRoute {
	readonly id: string
	readonly title: string
	readonly punctuality: number
}

/** Names the event kind an activity entry marks with its dot and word. */
export type DispatchEvent =
	| 'arrived'
	| 'received'
	| 'departed'
	| 'delayed'
	| 'resolved'
	| 'delivered'

/** Describes an activity timestamp as minutes before page mounting. */
export interface PageActivity {
	readonly id: string
	readonly minutes: number
	readonly text: string
	readonly event?: DispatchEvent
}

/** Describes a resolvable sample shipment exception. */
export interface DispatchException {
	readonly id: string
	readonly shipment: string
	readonly title: string
	readonly description: string
}

/** Carries one truck assigned to a dock or queued at the gate of the Helsinki depot. */
export interface YardTruck {
	readonly plate: string
	readonly carrier: string
	/** Slot deadline as whole minutes from the visit minute. */
	readonly minutes: number
}

/** Describes one dock of the Helsinki depot and the sample truck in it, if any. */
export interface YardDock {
	readonly number: number
	readonly truck?: YardTruck
}

/** Holds the active truck, its deadline instant, and its late state for one taken dock. */
export interface YardAssignment {
	readonly truck: YardTruck
	readonly deadline: number
	readonly late: boolean
}

/** Holds one departed truck assignment so Undo can restore it to its dock or return it to the queue. */
export interface YardDeparture {
	readonly dock: number
	readonly assignment: YardAssignment
}

/** Configures the Yard page controller with optional initial board data. */
export interface YardOptions {
	/** Supplies the initial docks in order. Default: `YARD_DOCKS`. */
	readonly docks?: readonly YardDock[]
	/** Supplies the initial queued trucks in order. Default: `YARD_TRUCKS`. */
	readonly queue?: readonly YardTruck[]
}

/** Carries a sample shipper account for the Shipment page. */
export interface ShipmentAccount {
	readonly code: string
	readonly name: string
}

/** Carries a closed collection window bounded by ISO calendar days. */
export interface ShipmentWindow {
	readonly start: string
	readonly end: string
}

/** Names stored mail folders; flagged messages and labels are derived views. */
export type MailFolder = 'inbox' | 'sent' | 'archive'

/** Names the matter labels a mail message can carry. */
export type MailLabel = 'customs' | 'billing' | 'carrier'

/** Describes a folder or the flagged view in the mail navigation. */
export interface MailFolderEntry {
	readonly id: MailFolder | 'flagged'
	readonly title: string
	readonly icon: string
}

/** Describes a matter label in the mail navigation. */
export interface MailLabelEntry {
	readonly id: MailLabel
	readonly title: string
}

/** Names a folder, the flagged view, or a matter label shown in the mail list. */
export type MailView = MailFolderEntry['id'] | MailLabel

/** Carries one sample message and its session-owned filing state. */
export interface MailMessage {
	readonly id: string
	readonly sender: string
	readonly email: string
	readonly recipient: readonly string[]
	readonly folder: MailFolder
	readonly unread: boolean
	readonly flagged: boolean
	readonly minutes: number
	readonly subject: string
	readonly body: readonly string[]
	readonly label?: MailLabel
	readonly shipment?: string
	readonly attachment?: string
}

/** Holds what the latest mail action changed so Undo reverses it. */
export type MailUndo =
	| {
			readonly action: 'move'
			readonly prior: ReadonlyArray<Pick<MailMessage, 'id' | 'folder'>>
	  }
	| {
			readonly action: 'reply'
			readonly id: string
	  }

/** Names customer pipeline stages. */
export type AccountStage = 'Lead' | 'Proposal' | 'Contract' | 'Customer'

/** Describes a sample customer contact. */
export interface AccountContact {
	readonly name: string
	readonly role: string
	readonly email: string
	readonly phone: string
}

/** Carries a customer record and its detail-drawer content. */
export interface AccountRow {
	readonly id: string
	readonly name: string
	readonly region: string
	readonly stage: AccountStage
	readonly owner: string
	readonly value: number
	readonly contacted: string
	readonly notes: string
	readonly contacts: readonly AccountContact[]
	readonly activity: readonly PageActivity[]
}

/** Carries the live figure totals of the accounts page. */
export interface AccountMetrics {
	readonly open: number
	readonly contact: number
}

/**
 * Locates one editable cell of the price list: the product row it belongs to and the column it edits.
 *
 * @remarks
 * `row` is the product's SKU, the price table's row key, and `column` is the price table's column
 * key. Each price form field carries both in its `meta`.
 *
 * @example
 * ```ts
 * const cell: PriceCell = { row: 'PL-104', column: 'price' }
 * ```
 */
export interface PriceCell {
	readonly row: string
	readonly column: string
}

/** Names the subtle tint and the glyph a price list status takes. */
export type PriceTone = 'success' | 'warning' | 'danger'

/** Carries what the price list status reads: its sentence, and its tone unless nothing is pending. */
export interface PriceNotice {
	readonly text: string
	readonly tone?: PriceTone
}

/** Holds what one bulk Assign or Move wrote, so Undo restores the rows that still hold it. */
export interface AccountChange {
	/** Names the column the bulk action wrote. */
	readonly column: 'owner' | 'stage'
	/** Holds the value the bulk action wrote into every selected row. */
	readonly value: string
	/** Holds each changed row's key and its value before the change. */
	readonly prior: readonly GridRow[]
}

/** Describes a sample plan; an omitted monthly price requires a sales conversation. */
export interface LaunchPlan {
	readonly id: string
	readonly title: string
	readonly monthly?: number
	readonly featured: boolean
	readonly features: readonly string[]
	readonly terms: string
}

/** Carries a sample session identity, its phone number where it has one, and its hexadecimal password digest. */
export interface AccessAccount {
	readonly name: string
	readonly email: string
	readonly phone?: string
	readonly digest: string
}

/** Names a field that a form of the Sign in page asks for. */
export type AccessField = 'email' | 'phone' | 'password'

/** Names a form that signs a person in or asks for a link; the dialog holds `expired`. */
export type AccessForm = 'sign-in' | 'steps' | 'phone' | 'link' | 'reset' | 'locked' | 'expired'

/** Names a view of the Sign in tab, which shows one at a time. */
export type AccessView = Exclude<AccessForm, 'expired'> | 'sent' | 'accepted'

/** Describes the fields of a sign-in form and what the status and the refused password field say. */
export interface AccessEntry {
	readonly fields: readonly AccessField[]
	/** States what the form asks for when it opens. */
	readonly lead: string
	/** States, at the password field, why a check refused. */
	readonly refusal?: string
	/** States in the status that a refused check changed nothing. Default: `Not signed in.` */
	readonly refused?: string
	/** States in the status what an accepted check did. Default: `Signed in.` */
	readonly accepted?: string
}

/** Pins PBKDF2 inputs; salt is UTF-8 text and length is measured in bits. */
export interface AccessParameters {
	readonly salt: string
	readonly iterations: number
	readonly hash: 'SHA-256'
	readonly length: number
}

/** Names the subtle tint and the glyph the Files status takes. */
export type FileTone = 'secondary' | 'success' | 'warning' | 'danger'

/** Names a declared file type's kind label and its `ICONS` glyph name. */
export interface FileKind {
	readonly label: string
	readonly icon: string
}

/** Names the database used by one Settings section. */
export interface SettingsOptions {
	readonly database?: string
}

/** Carries one workspace API key shown in the Settings keys list. */
export interface WorkspaceKey {
	readonly id: string
	readonly name: string
	readonly last4: string
	readonly created: string
	readonly used?: string
}

/** Owns the workspace picture avatar, file intake, object URL lifetime, and status line. */
export interface PortraitInterface {
	readonly element: HTMLElement
	readonly url: string | undefined
	readonly destroyed: boolean
	rename(name: string): void
	destroy(): void
}

/** Owns the workspace API keys list, creation dialog, copyable secret, and revoke confirmations. */
export interface WorkspaceKeysInterface {
	readonly element: HTMLElement
	readonly entries: readonly WorkspaceKey[]
	readonly destroyed: boolean
	destroy(): void
}

/** Names the session store one Documents screen edits. */
export interface DocumentsOptions {
	/**
	 * The store the screen edits as found: the screen never seeds or clears it, and its caller
	 * releases it. Without one, the screen creates, seeds, and releases its own store.
	 */
	readonly workspace?: WorkspaceInterface
}

/** Names the stores a showcase hands the screens it mounts. */
export interface ShowcaseOptions {
	readonly documents?: DocumentsOptions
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

/** Carries the storage refusal and the platform cause a `PreferenceError` reports. */
export interface PreferenceErrorOptions {
	readonly code: PreferenceFailure
	readonly cause?: unknown
}

/** Names the Settings feedback states outside the form document. */
export type SettingsState =
	| 'initial'
	| 'unavailable'
	| 'ready'
	| 'submitted'
	| 'saved'
	| 'failed'
	| 'conflict'
	| 'invalid'
	| 'canceled'

/** Names the subtle tint and the glyph the Sign in status and the Settings status take. */
export type StatusTone = 'secondary' | 'success' | 'warning' | 'danger'

/** Carries what the Settings status reads: its sentence and its tone. */
export interface SettingsNotice {
	readonly text: string
	readonly tone: StatusTone
}

/** Names the panes that share the one slot over the Settings fields, one active at a time. */
export type SettingsPane = 'rest' | 'summary' | 'failure' | 'unavailable' | 'conflict' | 'recovery'

/**
 * Names the Bootstrap color mode the document root carries in `data-bs-theme`.
 *
 * @example
 * ```ts
 * const theme: Theme = 'dark'
 * ```
 */
export type Theme = 'light' | 'dark'

/**
 * Names a theme pack the document root carries in `data-vn-theme`.
 *
 * @remarks
 * The name is the pack's attribute value. A pack is a theme beside the color mode: the root keeps
 * its mode in `data-bs-theme`, and the pack retunes that mode's tokens.
 *
 * @example
 * ```ts
 * const pack: Pack = 'onehalf'
 * ```
 */
export type Pack = 'onehalf' | 'highcontrast'

/** Describes a session board card with stable identity. */
export interface BoardCard {
	readonly id: string
	readonly title: string
	readonly notes: string
	readonly tag: string
	/** Lists the ids of the cards that reach the last column before this one can. */
	readonly needs?: readonly string[]
	/** Holds the card's due date as an ISO `YYYY-MM-DD` day. */
	readonly due?: string
	/** States a fixture card's due date as whole days from today, resolved into `due` at load. */
	readonly days?: number
	/** Lists the full names of the people who hold the card. */
	readonly owners?: readonly string[]
}

/** Describes an ordered board column. */
export interface BoardColumn {
	readonly id: string
	readonly title: string
	readonly mark: string
	/** Sets the soft work-in-progress limit whose count badge warns and refuses no move. */
	readonly limit?: number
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
 * sizes a box inside a ratio frame, `floor` holds a short label at a minimum width, `margin` and `padding` show spacing against a subtle band,
 * `text` and `tone` style a label, `inline` aligns a label within a larger line, `row`,
 * `column`, `offset`, and `gutter` lay out grid columns, `stack` spaces three items in a vertical
 * flex container, `wrap` places wide items on separate lines with free cross-axis space, `align`
 * aligns a short label within a full-width box, `viewport` stands one bar for each fraction of
 * the viewport height on a shared baseline, because the fractions only differ where the bars sit
 * side by side in a track as tall as the viewport, and `prose` sets one sentence with a long token
 * in a narrow frame, because a wrapping class only shows where a line has to break.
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
	| 'floor'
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
	| 'viewport'
	| 'prose'

/**
 * Pairs a selectable value with the visible label of the button that selects it and, where the
 * label alone does not say what the choice does, a sentence that explains it.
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
	/** The explanation a screen reader announces after the label and a pointer shows as a title. */
	readonly description?: string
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
 * 	sections: [],
 * }
 * ```
 */
export interface Group {
	readonly id: string
	readonly title: string
	readonly lead: string
	readonly icon: string
	readonly sections: readonly Section[]
	/** Keeps showcase areas outside the reference rail. */
	readonly area?: boolean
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
 * 	name: 'createBootstrapModal',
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
 * lists the exports the About disclosure names in order, and `links` lists the ids of the reference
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
 * 	runs: [{ name: 'createBootstrapModal', label: 'Modal', source: 'veneer', role: 'The card editor dialog.' }],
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
 * @remarks
 * `tabs`, when present, names the tabs that hold the section's generated matrices, one pane each,
 * in tab order; an `Owner` row names its tab through `tab`.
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
	/** Names the provenance of a reference section; area destinations omit it. */
	readonly kind?: 'bootstrap-class' | 'veneer-engine' | 'veneer-class' | 'native'
	readonly tabs?: readonly string[]
	/** The Bootstrap Icons name Go to shows beside the destination; area destinations declare it, reference sections omit it. */
	readonly icon?: string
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
 * `tab` names the entry of the section's `tabs` that holds the matrix.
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
	readonly tab?: string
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
 * Describes one component's wire events for the Events reference table.
 *
 * @remarks
 * `component` names the component, `events` is its published map from hook name to wire name,
 * `payload` describes each hook's event detail, and `cancelable` lists the hooks whose
 * `preventDefault` call stops the change the event announces.
 *
 * @example
 * ```ts
 * const row: EventRow = {
 * 	component: 'Alert',
 * 	events: { close: 'close.bs.alert', closed: 'closed.bs.alert' },
 * 	payload: { close: 'None', closed: 'None' },
 * 	cancelable: ['close'],
 * }
 * ```
 */
export interface EventRow {
	readonly component: string
	readonly events: Readonly<Record<string, string>>
	readonly payload: Readonly<Record<string, string>>
	readonly cancelable: readonly string[]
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
 * Supplies one tab of a tabbed section: its visible title and the node its pane holds.
 *
 * @example
 * ```ts
 * const input: TabInput = { title: 'Top', body: document.createElement('div') }
 * ```
 */
export interface TabInput {
	readonly title: string
	readonly body: Node
}

/**
 * Holds the page facts that explain a refused screen lock request.
 *
 * @remarks
 * `error` is the value the wake controller's error event carries. `protocol`, `secure`, and `agent`
 * mirror `location.protocol`, `isSecureContext`, and `navigator.userAgent`. `unsupported` is true when
 * `navigator.wakeLock` is undefined, and `framed` is true when the page is not the top-level
 * browsing context. `allowed` is the `screen-wake-lock` answer of `document.featurePolicy`, or
 * `undefined` when the browser gives none. `visibility` is the document's visibility when the
 * request started. `permission` is the `screen-wake-lock` permission state after the permission
 * query answers, or `undefined` before it answers.
 *
 * @example
 * ```ts
 * const refusal: WakeRefusal = {
 * 	error: new DOMException('Wake Lock permission request denied', 'NotAllowedError'),
 * 	protocol: 'https:',
 * 	secure: true,
 * 	unsupported: false,
 * 	framed: false,
 * 	allowed: true,
 * 	visibility: 'visible',
 * 	agent: 'Mozilla/5.0 (Linux; Android 14; Dispatch Tablet) Chrome/141.0.0.0 Safari/537.36',
 * 	permission: undefined,
 * }
 * ```
 */
export interface WakeRefusal {
	readonly error: unknown
	readonly protocol: string
	readonly secure: boolean
	readonly unsupported: boolean
	readonly framed: boolean
	readonly allowed: boolean | undefined
	readonly visibility: DocumentVisibilityState
	readonly agent: string
	readonly permission: PermissionState | undefined
}

/** Names a theme color whose tint and glyph a specimen's state line wears. */
export type SpecimenTone = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'light'

/** Names the state of an upload. */
export type SpecimenUploadWord = 'active' | 'Uploaded' | 'Failed' | 'Stopped'

/** Holds one moment of a file in the upload queue: the parts of its row, its state, and the run that
 * carries it. The queue replaces the whole record at each change. */
export interface SpecimenUpload {
	readonly file: File
	readonly state: HTMLElement
	readonly note: HTMLElement
	readonly track: HTMLElement
	readonly button: HTMLButtonElement
	/** The filled share of the bar in twelfths. */
	readonly step: number
	/** The state, absent until the first run starts. */
	readonly word?: SpecimenUploadWord
	readonly run?: AbortController
}

/** Names the theme color whose tint and glyph a field's state wears. */
export type FieldTone = 'secondary' | 'success' | 'warning' | 'danger'

/** Names the state of an answer, in the words its chip or tag shows. */
export type AnswerState = 'Unanswered' | 'Answered' | 'To check'

/** Names one visible board command group and its movement controls. */
export interface BoardMovement {
	readonly label: string
	readonly commands: ReadonlyArray<readonly [command: string, label: string]>
}

/** Holds the markup of an example as a person reads and edits it. */
export interface PlaygroundSource {
	/** The markup, where a numbered fold stands for each long value. */
	readonly text: string
	/** The long values, in the order of their folds. */
	readonly folds: readonly string[]
}

/** Names the `syntax` class that inks a token of a source. */
export type PlaygroundFamily =
	| 'attribute'
	| 'comment'
	| 'escape'
	| 'function'
	| 'keyword'
	| 'punctuation'
	| 'string'
	| 'tag'

/** Holds one stretch of a source, in the order of the text. */
export interface PlaygroundToken {
	readonly text: string
	/** The family that inks the text, or `undefined` for the ink of the page. */
	readonly family: PlaygroundFamily | undefined
}

/** Holds how one pass reads a text: a pattern and the family of each of its groups. */
export interface PlaygroundGrammar {
	/** A global pattern that matches every text whole, so its matches join to the text. */
	readonly pattern: RegExp
	/** The families, in the order of the groups of the pattern. */
	readonly families: readonly PlaygroundFamily[]
}

/** Configures the playground of the reference examples. */
export interface PlaygroundOptions {
	/** The plugins that start the components of an edited example. */
	readonly plugins: readonly PluginInterface[]
}

/** Holds one stretch of a module of the page, without its types. */
export interface SpecimenPart {
	/** The lines, set in with tabs from the first one. A blank line leads a part that has one before it. */
	readonly text: string
	/** The names of the page that the text reads: a top-level name, a `#field`, or a `.member`. */
	readonly uses: readonly string[]
}

/** Holds one statement of a constructor or of a `destroy`. */
export interface SpecimenStatement extends SpecimenPart {
	/** The selectors that the statement looks for. Absent where it looks for none. */
	readonly selectors?: readonly string[]
	/** Every selector of a `data-` hook of the page that the code behind the statement looks for. Absent
	 * where it looks for none. */
	readonly hooks?: readonly string[]
	/** The fields that the code behind the statement writes or adds to. Absent beside no `hooks`. */
	readonly fills?: readonly string[]
	/** The names that the statement only fills, so it stays where a kept part reads one of them. */
	readonly binds?: readonly string[]
}

/** Holds the parts of one class of `app/browser/sections`. */
export interface SpecimenClass {
	readonly fields: Readonly<Record<string, SpecimenPart>>
	/** The line that opens the constructor. */
	readonly head: SpecimenPart
	readonly statements: readonly SpecimenStatement[]
	/** The accessors and the methods other than `destroy`, in the order of the class. */
	readonly members: Readonly<Record<string, SpecimenPart>>
	readonly destroy: readonly SpecimenStatement[]
}

/** Holds what the build cuts from one module, which the plugin of `vite.config.ts` yields. */
export interface SpecimenModule {
	/** Pairs each imported name with its package. */
	readonly imports: Readonly<Record<string, string>>
	/** The helpers and the constants that a class reaches. */
	readonly parts: Readonly<Record<string, SpecimenPart>>
	readonly classes: Readonly<Record<string, SpecimenClass>>
}

/** Holds what an example needs a script for. */
export interface PlaygroundScript {
	/** The plugins that start a component on the example. */
	readonly plugins: readonly PluginInterface[]
	/** The names of the classes that run a part of the example. */
	readonly classes: readonly string[]
	/** The text of each kept class, helper, and constant, each after the ones it reads. */
	readonly parts: ReadonlyMap<string, SpecimenPart>
}

/** Holds one resolved import binding or one import refusal produced while scanning a script. */
export type PlaygroundImportEntry =
	| {
			readonly name: string
			readonly value: unknown
	  }
	| {
			readonly fault: string
	  }

/** Holds the stripped body and resolved import bindings of an edited script, or a refusal. */
export type PlaygroundScriptImports =
	| {
			readonly body: string
			readonly names: readonly string[]
			readonly values: readonly unknown[]
	  }
	| {
			readonly fault: string
	  }

/** Holds the controls that one example shows, and what its edit replaces. */
export interface PlaygroundExample {
	readonly source: PlaygroundSource
	/** The element whose markup the source holds. */
	readonly specimen: HTMLElement
	/** If `true`, the source holds the specimen itself; if `false`, what stands inside it. */
	readonly whole: boolean
	/** The classes of the page that can run the example. */
	readonly classes: readonly string[]
	readonly editor: HTMLTextAreaElement
	/** The `code` that shows the text of the editor in color, behind it. */
	readonly layer: HTMLElement
	readonly copy: HTMLElement
	/** The code button of the title row, active while the panel is open. */
	readonly toggle: HTMLButtonElement
	/** The copy button of the title row, which hides while the copy button of the `HTML` label shows. */
	readonly copier: HTMLElement
	/** The copy button of the `HTML` label. */
	readonly twin: HTMLElement
	/** The `textarea` that edits the script of the example. */
	readonly program: HTMLTextAreaElement
	/** The `code` that shows the script of the example in color, behind `program`. */
	readonly script: HTMLElement
	/** What shows only beside a script: the label of each block and the editor of the script. */
	readonly parts: readonly HTMLElement[]
	readonly reset: HTMLButtonElement
	readonly state: HTMLElement
}

/** Holds an edited example: the fresh stage, its active scopes, and its authored baselines. */
export interface PlaygroundEdit {
	readonly stage: HTMLElement
	readonly scopes: readonly VeneerInterface[]
	/** The sentence about an id that the authored example leaves unresolved. */
	readonly absent: string | undefined
	/** The classes that the authored example wears. */
	readonly known: ReadonlySet<string>
}
