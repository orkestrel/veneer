import type { Guard } from '@orkestrel/contract'
import type { FieldRule, FieldRuleName, FormInterface, FormSubmission } from '@orkestrel/form'
import type { FormBindingInterface, FormBindingOptions } from '@orkestrel/form/browser'
import type { GridInterface, GridOrder } from '@orkestrel/table'
import type { TableBindingInterface, TableBindingOptions } from '@orkestrel/table/browser'

/** Describes a flat navigation tree and its owned focus and disclosure state. */
export interface VeneerTreeInterface extends VeneerComponentInterface {
	/** Returns the row holding the tree's tab stop, independently of selection. */
	readonly current: HTMLElement | undefined
	/** Reconciles authored direct rows, hierarchy metadata, and the visible tab stop. */
	refresh(): void
	/** Focuses a visible row without selecting it.
	 * @param node - Direct tree row.
	 * @returns True if focus was admitted; false otherwise.
	 */
	activate(node: HTMLElement): boolean
	/** Expands a parent or requests its lazy children.
	 * @param node - Direct parent row.
	 * @returns True if expansion or a request started; false otherwise.
	 */
	expand(node: HTMLElement): boolean
	/** Collapses a parent and aborts pending requests in its branch.
	 * @param node - Direct parent row.
	 * @returns True if disclosure or pending work changed; false otherwise.
	 */
	collapse(node: HTMLElement): boolean
	/** Shows the rows that match a query with their ancestors; a blank query clears the filter.
	 * @param query - Text each row is matched against.
	 */
	filter(query: string): void
	/** Expands every ancestor of a row, and under a nonblank filter the captured expansion too.
	 * @param node - Direct tree row.
	 * @returns True if the row is shown after the call; false otherwise.
	 */
	reveal(node: HTMLElement): boolean
	/** Reports whether a branch move would be accepted, without moving, emitting, or announcing.
	 * @param node - Root row of the branch.
	 * @param placement - Destination parent and following sibling.
	 * @returns True in reorder mode when the move would be accepted; false otherwise.
	 */
	admits(node: HTMLElement, placement: VeneerTreePlacement): boolean
	/** Moves a branch with its descendants to a placement and announces the verified result.
	 * @param node - Root row of the branch.
	 * @param placement - Destination parent and following sibling.
	 * @returns True only for an accepted and verified structural change; false otherwise.
	 */
	move(node: HTMLElement, placement: VeneerTreePlacement): boolean
}

/** Configures navigation tree event hooks, the filter matcher, structural reorder, and checkboxes. */
export interface VeneerTreeOptions {
	/** Supplies request, load, error, filter, move, change, and check hooks; {@link VeneerTreeEventMap} declares cancelability. */
	readonly on?: ComponentHooks<VeneerTreeEventMap>
	/**
	 * Decides whether a row matches a nonblank filter query.
	 *
	 * @remarks
	 * Default: `computeMatch` over the row's `aria-label`, or its text when it has none.
	 */
	readonly match?: (node: HTMLElement, query: string) => boolean
	/**
	 * Turns on structural reorder: Alt+Arrow keys, the four tree commands, `admits`, and `move`. Default: off.
	 *
	 * @remarks
	 * The host's `data-vn-reorder` attribute turns it on with no options. Tree moves its own rows in
	 * reorder mode: each accepted move is one contiguous block move plus one level shift, and the
	 * committed order and levels are document state that teardown keeps.
	 */
	readonly reorder?: VeneerTreeReorderOptions
	/**
	 * Keeps the checkbox of each row in step with the rows under it. Default: off.
	 *
	 * @remarks
	 * The host's `data-vn-checkable` attribute turns it on. Each row holds one native checkbox. Space or a
	 * press on the checkbox toggles it, a press on a parent sets every row under it that is not
	 * disabled, and each `aria-checked` reads `true`, `false`, or `mixed`. The native checkboxes stay
	 * the state: a form posts them, a reset restores them, and teardown keeps them.
	 */
	readonly checkable?: boolean
}

/** Configures a tree's structural reorder. */
export interface VeneerTreeReorderOptions {
	/** Caps the level any moved row may reach; the whole branch must fit. Default: no cap. */
	readonly depth?: number
	/** Refuses a structurally valid move on a true return, before the `move` event. Default: refuses none. */
	readonly refuse?: (move: VeneerTreeMove) => boolean
	/** Words the live output's name, called with no argument, and each verified move's sentence. Default: `describeTreeMove`. */
	readonly describe?: VeneerTreeDescribeHandler
}

/**
 * Names where a moved branch lands.
 *
 * @remarks
 * In DOM mode a node is the exact row. `parent` is absent for the root level, and `before` is a
 * direct child of that parent, absent to append the branch as the last child.
 */
export interface VeneerTreePlacement<T = HTMLElement> {
	readonly parent?: T | undefined
	readonly before?: T | undefined
}

/** Names a structural step: a sibling exchange or a change of parent. */
export type VeneerTreeCommand = 'previous' | 'next' | 'indent' | 'outdent'

/**
 * Names why the structural resolver refused a move.
 *
 * @remarks
 * `preorder` is a level gap or a nonpositive level, `duplicate` a repeated row, `absent` an
 * absent row or parent, `disabled` a disabled root or descendant, `unloaded` an unloaded or loading
 * branch or parent, `ownership` an authored branch under a Tree-created parent or a Tree-created
 * row leaving its parent, `cycle` a parent inside the branch, `leaf` a parent that takes no
 * children, `depth` a branch past the depth cap, `before` a following row outside the parent,
 * `unchanged` a placement that keeps the order and levels, and `boundary` a step with no sibling
 * or parent to move across.
 */
export type VeneerTreeRefusal =
	| 'preorder'
	| 'duplicate'
	| 'absent'
	| 'disabled'
	| 'unloaded'
	| 'ownership'
	| 'cycle'
	| 'leaf'
	| 'depth'
	| 'before'
	| 'unchanged'
	| 'boundary'

/** Carries one row of the flat preorder the structural resolver reads. */
export interface VeneerTreeRow<T = HTMLElement> {
	readonly node: T
	readonly level: number
	/** Refuses moving the row or a branch that contains it. Default: `false`. */
	readonly disabled?: boolean
	/** Admits children while the row has none. Default: `false`. */
	readonly container?: boolean
	/** Marks an unloaded or loading lazy branch, which no move touches. Default: `false`. */
	readonly unloaded?: boolean
	/** Marks a row Tree created from a lazy response, which keeps its parent. Default: `false`. */
	readonly created?: boolean
}

/** Carries an accepted structural move over a flat preorder. */
export interface VeneerTreeMoveResult<T = HTMLElement> {
	/** Holds the whole preorder after the move. */
	readonly rows: ReadonlyArray<VeneerTreeRow<T>>
	/** Lists the branch root and its descendants in preorder. */
	readonly members: readonly T[]
	/** Names the parent and following sibling before the move. */
	readonly source: VeneerTreePlacement<T>
	/** Names the parent and following sibling after the move. */
	readonly target: VeneerTreePlacement<T>
	/** Shifts every member's level by this amount. */
	readonly delta: number
	/** Indexes the root before the move. */
	readonly from: number
	/** Indexes the root after the move. */
	readonly to: number
	/** Counts the root's one-based position among its direct siblings after the move. */
	readonly position: number
	/** Counts the root's direct siblings after the move, itself included. */
	readonly total: number
}

/** Supplies a flat preorder's geometry, a branch, and a pointer for structural drop resolution. */
export interface VeneerTreeSlotInput {
	/** Supplies every row in preorder: its level, whether it takes children, and its rectangle, absent while the row is not shown. */
	readonly rows: ReadonlyArray<{
		readonly level: number
		readonly branch: boolean
		readonly box: VeneerDragSlotInput['boxes'][number] | undefined
	}>
	/** Indexes the dragged branch's root; the branch is the root and every following row with a greater level. */
	readonly source: number
	/** Supplies viewport coordinates in the rectangles' coordinate space. */
	readonly point: VeneerDragSlotInput['point']
}

/**
 * Describes where a pointer drops a branch.
 *
 * @remarks
 * `parent`, `before`, and `cue` index the input rows. `index` counts among the rows outside the
 * branch, as a sortable list's slot does.
 */
export interface VeneerTreeSlotResult {
	/** Gives the insertion index among the rows outside the branch. */
	readonly index: number
	/** Indexes the destination parent, or is absent at the root level. */
	readonly parent: number | undefined
	/** Indexes the following sibling, or is absent to append the branch as the parent's last child. */
	readonly before: number | undefined
	/** Indexes the shown row whose edge marks the drop. */
	readonly cue: number
	/** Names the cue row's marked edge: its top before it, its bottom after it. */
	readonly edge: 'top' | 'bottom'
}

/** Carries a structural tree move to its `move` and `change` notifications and the `refuse` predicate. */
export interface VeneerTreeMove {
	/** Names the branch root. */
	readonly node: HTMLElement
	/** Lists the root and its descendants in preorder, collapsed rows included. */
	readonly members: readonly HTMLElement[]
	/** Names the parent and following sibling before the move. */
	readonly source: VeneerTreePlacement
	/** Names the parent and following sibling after the move. */
	readonly target: VeneerTreePlacement
	/** Names the root's level after the move. */
	readonly level: number
	/** Counts the root's one-based position among its direct siblings after the move. */
	readonly position: number
	/** Counts the root's direct siblings after the move, itself included. */
	readonly total: number
}

/** Carries a toggled checkbox to its `check` notification. */
export interface VeneerTreeCheck {
	/** Names the row the person toggled. */
	readonly node: HTMLElement
	/** Lists each checked row with no row under it, in preorder, hidden and disabled rows included. */
	readonly leaves: readonly HTMLElement[]
}

/** Words a structural tree output's name, with no argument, or one verified move. */
export type VeneerTreeDescribeHandler = (move?: VeneerTreeNotice) => string

/** Carries the values a verified structural move announces. */
export interface VeneerTreeNotice {
	/** Names the moved branch. */
	readonly label: string
	/** Names the destination parent, or carries empty text at the root level. */
	readonly parent: string
	/** Counts the one-based position among direct siblings. */
	readonly position: number
	/** Counts the direct siblings, the branch included. */
	readonly total: number
	/** Counts the rows inside the branch. */
	readonly descendants: number
}

/** Carries a lazy parent and the lifetime of its child request. */
export interface VeneerTreeRequest {
	readonly node: HTMLElement
	readonly signal: AbortSignal
	/** Supplies detached direct children during request dispatch; later calls are ignored. */
	readonly respond: (children: readonly HTMLElement[] | Promise<readonly HTMLElement[]>) => void
}

/** Maps lazy requests and outcomes, filter projections, branch moves, and toggled checkboxes to DOM notifications. */
export interface VeneerTreeEventMap {
	/** Cancelable. Requests detached children; prevention refuses the request. */
	readonly request: CustomEvent<VeneerTreeRequest>
	/** Not cancelable. Reports children after adoption. */
	readonly load: CustomEvent<{
		readonly node: HTMLElement
		readonly children: readonly HTMLElement[]
	}>
	/** Not cancelable. Reports a hierarchy or lazy child failure. */
	readonly error: CustomEvent<{ readonly node: HTMLElement; readonly error: unknown }>
	/**
	 * Not cancelable. Reports one filter projection.
	 *
	 * @remarks
	 * `count` is the number of matched rows shown. `partial` is true when a lazy branch is unloaded,
	 * pending, or failed. A blank query reports a zero `count` and a false `partial`.
	 */
	readonly filter: CustomEvent<{
		readonly query: string
		readonly count: number
		readonly partial: boolean
	}>
	/** Cancelable. Proposes a structurally valid move before any mutation; prevention refuses it. */
	readonly move: CustomEvent<VeneerTreeMove>
	/** Not cancelable. Reports a move after Tree verified the resulting order and levels. */
	readonly change: CustomEvent<VeneerTreeMove>
	/** Not cancelable. Reports a toggled checkbox after every row reads its state. */
	readonly check: CustomEvent<VeneerTreeCheck>
}

/** Carries a validated flat row and its structural parent. */
export interface VeneerTreeEntry {
	readonly node: HTMLElement
	readonly level: number
	readonly parent: HTMLElement | undefined
}

/**
 * Names the transition phase of a component that shows and hides.
 *
 * @remarks
 * `hidden` and `shown` are settled. `showing` runs from an accepted `show` event to its completion, and `hiding` from an accepted `hide` event to its completion. A component's `visible` member is `true` in `showing` and `shown`: the accepted open state, not a claim about painted pixels. A component derives both from its authoritative DOM state and its pending transition, never from a second stored flag.
 *
 * @example
 * ```ts
 * const phase: VisibilityPhase = 'showing'
 * ```
 */
export type VisibilityPhase = 'hidden' | 'showing' | 'shown' | 'hiding'

/**
 * Names the direction a carousel slide moves its items, as Bootstrap's carousel events report it.
 *
 * @remarks
 * A slide to the next item is `left` in a left-to-right document and `right` in a right-to-left one (`node_modules/bootstrap/js/src/carousel.js:399-404`).
 *
 * @example
 * ```ts
 * const direction: BootstrapCarouselDirection = 'left'
 * ```
 */
export type BootstrapCarouselDirection = 'left' | 'right'

/**
 * Names the physical side of its anchor a floating part sits on, as Popper 2 names it.
 *
 * @example
 * ```ts
 * const side: PopperSide = 'bottom'
 * ```
 */
export type PopperSide = 'top' | 'right' | 'bottom' | 'left'

/**
 * Names a requested or resolved floating placement as Popper 2 spells it.
 *
 * @remarks
 * A side alone centers the part on that side of its anchor. The `-start` and `-end` suffixes align the part with the start or end edge of the anchor. `auto` requests the side with the most room; a resolved placement, which the engine writes to `data-popper-placement`, is never `auto`.
 *
 * @example
 * ```ts
 * const placement: PopperPlacement = 'bottom-start'
 * ```
 */
export type PopperPlacement = 'auto' | PopperSide | `${PopperSide}-start` | `${PopperSide}-end`

/**
 * Selects what a popover's panel is to assistive technology.
 *
 * @remarks
 * `tooltip` is the role Bootstrap's template carries: the panel describes its trigger. `dialog` is for a panel that holds controls.
 *
 * @example
 * ```ts
 * const role: BootstrapPopoverRole = 'dialog'
 * ```
 */
export type BootstrapPopoverRole = 'tooltip' | 'dialog'

/**
 * Selects how a dropdown positions its menu, as Bootstrap's `display` config value names it.
 *
 * @remarks
 * `dynamic` places the menu against its reference. `static` writes `data-bs-popper="static"` and leaves the position to the sheet; a menu inside `.navbar` takes the static path under either value (`node_modules/bootstrap/js/src/dropdown.js:312-318`).
 *
 * @example
 * ```ts
 * const display: BootstrapDropdownDisplay = 'static'
 * ```
 */
export type BootstrapDropdownDisplay = 'dynamic' | 'static'

/**
 * Names the element a dropdown places its menu against, as Bootstrap's `reference` config values name it.
 *
 * @remarks
 * `toggle` is the dropdown toggle and `parent` is the toggle's parent node (`node_modules/bootstrap/js/src/dropdown.js:230-238`).
 *
 * @example
 * ```ts
 * const reference: BootstrapDropdownReference = 'parent'
 * ```
 */
export type BootstrapDropdownReference = 'toggle' | 'parent'

/**
 * Describes what an `offset` function takes for one placement, as Popper's `offset` modifier passes it.
 *
 * @example
 * ```ts
 * const offset = ({ reference }: BootstrapOffsetInput) => [0, reference.height / 2] as const
 * ```
 */
export interface BootstrapOffsetInput {
	/** Names the placement the gap applies to. */
	readonly placement: PopperPlacement
	/** Describes the reference's border box in CSS pixels, measured from the offset parent of the floating part. */
	readonly reference: Readonly<Record<'x' | 'y' | 'width' | 'height', number>>
	/** Describes the floating part's border box in CSS pixels before it is placed; `x` and `y` are `0`. */
	readonly popper: Readonly<Record<'x' | 'y' | 'width' | 'height', number>>
}

/**
 * Computes the `[skidding, distance]` pair of one placement from the two boxes and the component's element.
 *
 * @example
 * ```ts
 * const offset: BootstrapOffsetHandler = ({ reference }) => [0, reference.height / 2]
 * ```
 */
export type BootstrapOffsetHandler = (
	state: BootstrapOffsetInput,
	element: HTMLElement,
) => readonly [number, number]

/**
 * Computes the Popper configuration from the one the component builds; the result lies over that one key by key.
 *
 * @example
 * ```ts
 * const popperConfig: BootstrapPopperHandler = (config) => ({ ...config, strategy: 'fixed' })
 * ```
 */
export type BootstrapPopperHandler = (config: PopperInput) => PopperInput

/**
 * Computes the title or the content of a tooltip or a popover from its trigger.
 *
 * @example
 * ```ts
 * const title: BootstrapTipContentHandler = (element) => element.getAttribute('aria-label')
 * ```
 */
export type BootstrapTipContentHandler = (
	this: HTMLElement,
	element: HTMLElement,
) => string | Element | null

/**
 * Computes the classes a generated tip takes from its trigger.
 *
 * @example
 * ```ts
 * const customClass: BootstrapTipClassHandler = (element) => element.className
 * ```
 */
export type BootstrapTipClassHandler = (this: HTMLElement, element: HTMLElement) => string

/**
 * Computes the requested placement of a tip that stands in its container.
 *
 * @example
 * ```ts
 * const placement: BootstrapTipPlacementHandler = (tip) => (tip.offsetWidth > 200 ? 'bottom' : 'right')
 * ```
 */
export type BootstrapTipPlacementHandler = (
	this: BootstrapTooltipInterface,
	tip: HTMLElement,
	element: HTMLElement,
) => PopperPlacement

/**
 * Replaces the built-in sanitizer of a tip: takes the unsafe HTML and returns the HTML to insert.
 *
 * @example
 * ```ts
 * const sanitizeFn: BootstrapTipSanitizeHandler = (html) => html.replaceAll('<', '&lt;')
 * ```
 */
export type BootstrapTipSanitizeHandler = (html: string) => string

/**
 * Describes a modal, offcanvas, tab, or scrollspy event that names the element it relates to its host.
 *
 * @remarks
 * A modal and an offcanvas panel relate the element passed to `show` or `toggle`, which the data API sets to the clicked toggle. A tab's `show` and `shown` events relate the tab that was active, and its `hide` and `hidden` events relate the tab becoming active. A scrollspy relates the link it activated.
 *
 * @example
 * ```ts
 * createBootstrapModal(element, { on: { show: (event) => event.relatedTarget?.textContent } })
 * ```
 */
export interface BootstrapRelatedEvent extends Event {
	/** Names the related element; undefined where the caller named none, and `null` where no tab was active. */
	readonly relatedTarget?: Element | null
}

/**
 * Describes a dropdown event.
 *
 * @remarks
 * Bootstrap dispatches every dropdown event on the toggle with the toggle as `relatedTarget`, and adds `clickEvent` to a hide that a document click caused (`node_modules/bootstrap/js/src/dropdown.js:129-133`, `node_modules/bootstrap/js/src/dropdown.js:384-390`).
 *
 * @example
 * ```ts
 * createBootstrapDropdown(element, { on: { hide: (event) => event.clickEvent?.target } })
 * ```
 */
export interface BootstrapDropdownEvent extends Event {
	/** Names the dropdown toggle. */
	readonly relatedTarget: HTMLElement
	/** Names the click that closed the menu; present only on a hide that a document click caused. */
	readonly clickEvent?: MouseEvent
}

/**
 * Describes a carousel event.
 *
 * @remarks
 * Bootstrap passes the same four properties on `slide.bs.carousel` and `slid.bs.carousel` (`node_modules/bootstrap/js/src/carousel.js:315-322`); on a carousel with no items it dispatches `slide.bs.carousel` with no related item and `-1` for both indexes before it returns (`node_modules/bootstrap/js/src/carousel.js:324-333`).
 *
 * @example
 * ```ts
 * createBootstrapCarousel(element, { on: { slid: (event) => event.to } })
 * ```
 */
export interface BootstrapCarouselEvent extends Event {
	/** Names the item becoming active; undefined on the slide attempt of a carousel with no items. */
	readonly relatedTarget?: HTMLElement
	/** Names the direction the items move. */
	readonly direction: BootstrapCarouselDirection
	/** Reports the index of the item that was active. */
	readonly from: number
	/** Reports the index of the item becoming active. */
	readonly to: number
}

/**
 * Carries the pressed state a button toggle wrote.
 *
 * @example
 * ```ts
 * const detail: BootstrapButtonDetail = { active: true }
 * ```
 */
export interface BootstrapButtonDetail {
	/** If `true`, the toggle wrote class `active` and `aria-pressed="true"`; if `false`, it removed the class and wrote `aria-pressed="false"`. */
	readonly active: boolean
}

/**
 * Maps each hook name of an event map to an optional listener the factory binds to the matching wire event.
 *
 * @typeParam TMap - The entity's event map, keyed by one-word hook names.
 * @example
 * ```ts
 * const hooks: ComponentHooks<BootstrapModalEventMap> = { hide: (event) => event.preventDefault() }
 * ```
 */
export type ComponentHooks<TMap> = {
	readonly [TKey in keyof TMap]?: (event: TMap[TKey]) => void
}

/**
 * Maps each alert hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Close = BootstrapAlertEventMap['close']
 * ```
 */
export interface BootstrapAlertEventMap {
	/** Carries `close.bs.alert`, dispatched on the alert before any class change; `preventDefault` keeps the alert. */
	readonly close: Event
	/** Carries `closed.bs.alert`, dispatched on the detached alert after its removal. */
	readonly closed: Event
}

/**
 * Maps each button hook to the event its wire name dispatches.
 *
 * @remarks
 * Bootstrap's button dispatches no event; `toggle.vn.button` is the engine's one Veneer-namespaced notification, so an observer sees a data-API toggle.
 *
 * @example
 * ```ts
 * type Toggle = BootstrapButtonEventMap['toggle']
 * ```
 */
export interface BootstrapButtonEventMap {
	/** Carries `toggle.vn.button`, dispatched on the button after its synchronous `active` and `aria-pressed` write; `preventDefault` changes nothing. */
	readonly toggle: CustomEvent<BootstrapButtonDetail>
}

/**
 * Maps each carousel hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Slide = BootstrapCarouselEventMap['slide']
 * ```
 */
export interface BootstrapCarouselEventMap {
	/** Carries `slide.bs.carousel`, dispatched on the carousel before the class writes; `preventDefault` keeps the active item. */
	readonly slide: BootstrapCarouselEvent
	/** Carries `slid.bs.carousel`, dispatched on the carousel after the slide transition completes. */
	readonly slid: BootstrapCarouselEvent
}

/**
 * Maps each collapse hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Show = BootstrapCollapseEventMap['show']
 * ```
 */
export interface BootstrapCollapseEventMap {
	/** Carries `show.bs.collapse`, dispatched on the panel before it expands; `preventDefault` keeps it collapsed. */
	readonly show: Event
	/** Carries `shown.bs.collapse`, dispatched on the panel after it expands. */
	readonly shown: Event
	/** Carries `hide.bs.collapse`, dispatched on the panel before it collapses; `preventDefault` keeps it expanded. */
	readonly hide: Event
	/** Carries `hidden.bs.collapse`, dispatched on the panel after it collapses. */
	readonly hidden: Event
}

/**
 * Maps each dropdown hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Hide = BootstrapDropdownEventMap['hide']
 * ```
 */
export interface BootstrapDropdownEventMap {
	/** Carries `show.bs.dropdown`, dispatched on the toggle before the menu opens; `preventDefault` keeps it closed. */
	readonly show: BootstrapDropdownEvent
	/** Carries `shown.bs.dropdown`, dispatched on the toggle after the menu opens. */
	readonly shown: BootstrapDropdownEvent
	/** Carries `hide.bs.dropdown`, dispatched on the toggle before the menu closes; `preventDefault` keeps it open. */
	readonly hide: BootstrapDropdownEvent
	/** Carries `hidden.bs.dropdown`, dispatched on the toggle after the menu closes. */
	readonly hidden: BootstrapDropdownEvent
}

/**
 * Maps each modal hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Prevented = BootstrapModalEventMap['hidePrevented']
 * ```
 */
export interface BootstrapModalEventMap {
	/** Carries `show.bs.modal`, dispatched on the modal before it opens; `preventDefault` keeps it closed. */
	readonly show: BootstrapRelatedEvent
	/** Carries `shown.bs.modal`, dispatched on the modal after its dialog transition completes. */
	readonly shown: BootstrapRelatedEvent
	/** Carries `hide.bs.modal`, dispatched on the modal before it closes; `preventDefault` keeps it open. */
	readonly hide: Event
	/** Carries `hidden.bs.modal`, dispatched on the modal after its backdrop leaves. */
	readonly hidden: Event
	/** Carries `hidePrevented.bs.modal`, dispatched on the modal when a static backdrop click or a refused Escape keeps it open; `preventDefault` skips the `modal-static` bounce. */
	readonly hidePrevented: Event
}

/**
 * Maps each offcanvas hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Show = BootstrapOffcanvasEventMap['show']
 * ```
 */
export interface BootstrapOffcanvasEventMap {
	/** Carries `show.bs.offcanvas`, dispatched on the panel before it opens; `preventDefault` keeps it closed. */
	readonly show: BootstrapRelatedEvent
	/** Carries `shown.bs.offcanvas`, dispatched on the panel after its transition completes. */
	readonly shown: BootstrapRelatedEvent
	/** Carries `hide.bs.offcanvas`, dispatched on the panel before it closes; `preventDefault` keeps it open. */
	readonly hide: Event
	/** Carries `hidden.bs.offcanvas`, dispatched on the panel after its transition completes. */
	readonly hidden: Event
	/** Carries `hidePrevented.bs.offcanvas`, dispatched on the panel when a static backdrop click or a refused Escape keeps it open. */
	readonly hidePrevented: Event
}

/**
 * Maps each popover hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Inserted = BootstrapPopoverEventMap['inserted']
 * ```
 */
export interface BootstrapPopoverEventMap {
	/** Carries `show.bs.popover`, dispatched on the trigger before the tip renders; `preventDefault` keeps it hidden. */
	readonly show: Event
	/** Carries `inserted.bs.popover`, dispatched on the trigger after the tip enters its container and before placement. */
	readonly inserted: Event
	/** Carries `shown.bs.popover`, dispatched on the trigger after the tip's transition completes. */
	readonly shown: Event
	/** Carries `hide.bs.popover`, dispatched on the trigger before the tip hides; `preventDefault` keeps it shown. */
	readonly hide: Event
	/** Carries `hidden.bs.popover`, dispatched on the trigger after the tip's transition completes. */
	readonly hidden: Event
}

/**
 * Maps each scrollspy hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Activate = BootstrapScrollspyEventMap['activate']
 * ```
 */
export interface BootstrapScrollspyEventMap {
	/** Carries `activate.bs.scrollspy`, dispatched on the spied element after a link gains class `active`; `preventDefault` changes nothing. */
	readonly activate: BootstrapRelatedEvent
}

/**
 * Maps each tab hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Show = BootstrapTabEventMap['show']
 * ```
 */
export interface BootstrapTabEventMap {
	/** Carries `show.bs.tab`, dispatched on the tab becoming active; `preventDefault` keeps the selection. */
	readonly show: BootstrapRelatedEvent
	/** Carries `shown.bs.tab`, dispatched on the tab that became active after its transition completes. */
	readonly shown: BootstrapRelatedEvent
	/** Carries `hide.bs.tab`, dispatched on the active tab before the selection moves; `preventDefault` keeps the selection. */
	readonly hide: BootstrapRelatedEvent
	/** Carries `hidden.bs.tab`, dispatched on the tab that left the selection after its transition completes. */
	readonly hidden: BootstrapRelatedEvent
}

/**
 * Maps each toast hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Hidden = BootstrapToastEventMap['hidden']
 * ```
 */
export interface BootstrapToastEventMap {
	/** Carries `show.bs.toast`, dispatched on the toast before the class writes; `preventDefault` keeps it hidden. */
	readonly show: Event
	/** Carries `shown.bs.toast`, dispatched on the toast after its transition completes. */
	readonly shown: Event
	/** Carries `hide.bs.toast`, dispatched on the toast before it hides; `preventDefault` keeps it shown. */
	readonly hide: Event
	/** Carries `hidden.bs.toast`, dispatched on the toast after its transition completes. */
	readonly hidden: Event
}

/**
 * Maps each tooltip hook to the event its wire name dispatches.
 *
 * @example
 * ```ts
 * type Inserted = BootstrapTooltipEventMap['inserted']
 * ```
 */
export interface BootstrapTooltipEventMap {
	/** Carries `show.bs.tooltip`, dispatched on the trigger before the tip renders; `preventDefault` keeps it hidden. */
	readonly show: Event
	/** Carries `inserted.bs.tooltip`, dispatched on the trigger after the tip enters its container and before placement. */
	readonly inserted: Event
	/** Carries `shown.bs.tooltip`, dispatched on the trigger after the tip's transition completes. */
	readonly shown: Event
	/** Carries `hide.bs.tooltip`, dispatched on the trigger before the tip hides; `preventDefault` keeps it shown. */
	readonly hide: Event
	/** Carries `hidden.bs.tooltip`, dispatched on the trigger after the tip's transition completes. */
	readonly hidden: Event
}

/**
 * Describes the member that every component shares: its host element.
 *
 * @remarks
 * A Veneer engine validates the anatomy it declares itself before reading options. Combobox rechecks live select ownership after `context.own` inside the rollback boundary. An engine that delegates anatomy to a dependency binding whose checks depend on options validates through that binding, after the frozen options snapshot and inside the rollback boundary: Table's `binding.row` selects model rendering, and Form delegates to `@orkestrel/form`. A registered engine owns its registry entry before listeners or writes; `VeneerListbox` is an unregistered collaborator. A later failure tears down partial resources and rethrows the original error even when cleanup throws. Construction dispatches no event except Form and Table's first render, Time's first `change` and its `error` for an unparseable value, Clock's first `tick`, Timer's `end` for a deadline that has passed, Overflow's `change` where its first fit folds an item, and Toaster's `admit` and its child's `show` for toasts present in markup; the child's `shown` also fires synchronously without animation.
 * A Veneer getter reads a field for committed state the engine computes and projects: Splitter's `size`, Listbox's expansion, and Follow's `anchored` state. An external projection write does not change that state. Live population and source facts come from the DOM or platform: Listbox's `count` reads live options, `hidden` state, authored `aria-disabled`, and the host's `aria-busy`; Combobox's `value` and Tagger's `tokens` read native `select` value and `selectedOptions`; Fullscreen's `active` state reads the platform's fullscreen element. Other retained facts have comments naming what neither the DOM nor platform holds. Collaborator getters expose interface-typed fields. A Bootstrap family keeps Bootstrap 5.3.8's construction, fields, markup, events, and dispose behavior; its hook binding has no construction rollback.
 * `destroy` returns when destroyed, aborts pending work, removes owned listeners, timers, and observers, restores owned writes, and releases registry ownership last. A Veneer engine attempts every cleanup step and rethrows its first cleanup error; `Veneer.destroy` aggregates component errors into `VENEER_DESTROY`. Reached state remains, including Time's rendered text. Teardown dispatches no event. After `destroy`, getters stay readable and mutating methods do nothing.
 *
 * @example
 * ```ts
 * function reveal(component: ComponentInterface): void {
 * 	component.element.scrollIntoView()
 * }
 * ```
 */
export interface ComponentInterface {
	/** Names the host the component holds. */
	readonly element: HTMLElement
}

/**
 * Describes the lifetime of a component that replaces a Bootstrap plugin, in Bootstrap's own words.
 * @example
 * function release(component: BootstrapComponentInterface): void {
 * 	if (!component.isDisposed()) component.dispose()
 * }
 */
export interface BootstrapComponentInterface extends ComponentInterface {
	/**
	 * Reports whether the component has ended.
	 * @returns True after `dispose`; false while the component lives.
	 */
	isDisposed(): boolean
	/** Releases listeners and state, and registry ownership last. */
	dispose(): void
}

/**
 * Describes the lifetime of a component that Veneer adds.
 * @example
 * function release(component: VeneerComponentInterface): void {
 * 	if (!component.destroyed) component.destroy()
 * }
 */
export interface VeneerComponentInterface extends ComponentInterface {
	/** Reports whether the component has ended. */
	readonly destroyed: boolean
	/** Releases listeners and state, and registry ownership last. */
	destroy(): void
}

/** Selects the lifetime of a component: Bootstrap's words on a replaced plugin, Veneer's on an engine it adds. */
export type ComponentContract = BootstrapComponentInterface | VeneerComponentInterface

/**
 * Describes the boot scope that serves its listed plugins' data API over a document or a subtree and owns the components it creates.
 *
 * @remarks
 * `createVeneer` returns one. The scope routes delegated clicks and keys in capture phase and clears in bubble phase, in plugin-list order. Only listed plugins supply routes, clearing, and boot initialization. A nested scope's list is the data API for triggers it owns: an absent family is inert for those triggers, including modal toggles, and dropdown clearing remains limited to that list. Listed boot entries initialize their matching hosts after document load. Before callbacks run, the shared document listener assigns each element on the composed path to its nearest live scope and fixes each scope's matches against the target's closest matching triggers. Admitted routes run from the innermost scope outward, each in its trigger's snapshotted owner, rechecking that its scope still serves its root before each callback. An inner target can reach an outer-owned ancestor trigger, while a nearer inner-owned match shadows an outer match for the same selector. Callback changes to selector markers change no admission in that dispatch. Creating or destroying a scope during that dispatch transfers no triggers; destroying a scope stops its remaining callbacks. Redispatching the same event resolves matches and trigger owners afresh. The listener is installed for the first scope needing its event name and removed after the last such scope is destroyed. An element's nearest live scope is the first live scope root on its light-DOM ancestor chain, read from the event's composed path at dispatch for a route, with the document's scope last; a scope whose root sits inside a shadow tree routes, boots, and clears nothing, so a slotted trigger routes to the scope around its shadow host. Each clear callback rechecks that its scope still serves its root. `destroy` destroys only the components this scope created, including a body-level modal opened by its subtree trigger.
 *
 * @example
 * ```ts
 * function release(veneer: VeneerInterface): void {
 * 	if (!veneer.destroyed) veneer.destroy()
 * }
 * ```
 */
export interface VeneerInterface {
	/** Names the document or subtree whose data API the scope serves. */
	readonly root: Document | HTMLElement
	/** If `true`, `destroy` ran and the scope handles no event; if `false`, the scope is live. */
	readonly destroyed: boolean
	/**
	 * Boots the scope's plugins on hosts that entered the root after the scope booted.
	 *
	 * @remarks
	 * The call runs the boot work of each plugin, in dispatch order, on each match on `element` and inside it, as the first boot did over the root. A match that belongs to a nested live scope, or that stands outside the root, stays with its owner. A live component of a host, one made by hand included, stays and keeps its owner. A failure reaches the document's error report, and the other hosts still boot.
	 *
	 * @param element - Element that holds the added hosts, or is one.
	 * @throws Thrown after `destroy`: `VeneerError` with code `VENEER_DESTROYED`.
	 */
	start(element: Element): void
	/**
	 * Destroys the components that this scope owns on an element and inside it, and leaves the scope live.
	 *
	 * @remarks
	 * The call reads where each component's host stands when the call runs, so a host that left `element` earlier keeps its component. A component of another scope, or one made by hand, stays. A later interaction or `start` creates a component on the host again. After `destroy` the scope owns nothing, and the call does nothing.
	 *
	 * @param element - Element that holds the hosts, or is one.
	 * @throws Thrown when a component teardown fails, after every other teardown ran: `VeneerError` with code `VENEER_DESTROY` and the errors in its context.
	 */
	stop(element: Element): void
	/** Removes the scope's delegated listeners and destroys every component the scope created. Thrown when a component teardown fails: `VeneerError` with code `VENEER_DESTROY` and the aggregate errors in its context. */
	destroy(): void
}

/**
 * Describes a dismissible alert, which leaves the document when it closes.
 *
 * @example
 * ```ts
 * function dismiss(alert: BootstrapAlertInterface): void {
 * 	if (alert.isShown()) alert.close()
 * }
 * ```
 */
export interface BootstrapAlertInterface extends BootstrapComponentInterface {
	/** If `true`, the alert is in the document, no close is in flight, and no `fade` class without `show` conceals it; if `false`, it is closing, concealed, or removed. */
	isShown(): boolean
	/** Reports the alert's phase: `shown` while it stays, `hiding` during its fade, and `hidden` after its removal. */
	readonly phase: VisibilityPhase
	/** Dispatches `close.bs.alert` and, unless a listener prevents it, removes class `show`, waits for the fade, removes the alert, and dispatches `closed.bs.alert`. */
	close(): void
}

/**
 * Describes a toggle button that carries its pressed state in class `active` and `aria-pressed`.
 *
 * @example
 * ```ts
 * function press(button: BootstrapButtonInterface): void {
 * 	button.toggle(true)
 * }
 * ```
 */
export interface BootstrapButtonInterface extends BootstrapComponentInterface {
	/** If `true`, the button has class `active`; if `false`, it lacks the class. */
	isActive(): boolean
	/**
	 * Toggles class `active`, writes `aria-pressed` to match, and dispatches `toggle.vn.button`.
	 * @param force - Sets class `active` to this value; when the button already holds it, writes `aria-pressed` only where that attribute differs and dispatches no event.
	 */
	toggle(force?: boolean): void
}

/**
 * Describes a carousel that slides between its `.carousel-item` children and cycles on an interval.
 *
 * @example
 * ```ts
 * function rewind(carousel: BootstrapCarouselInterface): void {
 * 	if (carousel.index !== 0) carousel.to(0)
 * }
 * ```
 */
export interface BootstrapCarouselInterface extends BootstrapComponentInterface {
	/** Returns the gesture controller, absent when touch is disabled or unsupported. The parent owns its lifetime and retains the destroyed controller after teardown. */
	readonly swipe: BootstrapSwipeInterface | undefined
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Reports the index of the active item among the carousel's items; `undefined` when no item is active. */
	readonly index: number | undefined
	/** If `true`, an interval is cycling the items; if `false`, none is running. */
	isCycling(): boolean
	/** If `true`, a slide transition is in flight; if `false`, the items are settled. */
	isSliding(): boolean
	/** Slides to the following item, wrapping to the first when `wrap` allows. */
	next(): void
	/** Slides to the following item when the document is visible and the carousel is in view, as each tick of `cycle` does. */
	nextWhenVisible(): void
	/** Slides to the preceding item, wrapping to the last when `wrap` allows. */
	prev(): void
	/**
	 * Slides to the item at an index, after any slide in flight completes.
	 *
	 * @param index - The zero-based item index; an index outside the items, or the active index, does nothing.
	 */
	to(index: number): void
	/** Begins or restarts cycling at the incoming or active item's interval; a zero interval still starts a timer. */
	cycle(): void
	/** Suspends cycling, lets a slide in flight finish its transition, and voids a `resume` that waits for that slide. */
	pause(): void
	/** Continues cycling after a pause when the ride mode is not `false`, after any slide in flight completes. */
	resume(): void
}

/**
 * Describes a collapsible panel that expands and collapses with Bootstrap's measured transition.
 *
 * @example
 * ```ts
 * function expand(collapse: BootstrapCollapseInterface): void {
 * 	if (!collapse.isShown()) collapse.show()
 * }
 * ```
 */
export interface BootstrapCollapseInterface extends BootstrapComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** If `true`, the panel is expanded or expanding; if `false`, it is collapsed or collapsing. */
	isShown(): boolean
	/** Reports the panel's transition phase. */
	readonly phase: VisibilityPhase
	/** Expands the panel and collapses its open siblings under the configured parent; does nothing while the panel moves. */
	show(): void
	/** Collapses the panel; does nothing while the panel moves. */
	hide(): void
	/** Collapses an expanded panel and expands a collapsed one; does nothing while the panel moves. */
	toggle(): void
}

/**
 * Describes a dropdown toggle and the menu it opens.
 *
 * @example
 * ```ts
 * function reveal(dropdown: BootstrapDropdownInterface): void {
 * 	if (!dropdown.isShown()) dropdown.show()
 * }
 * ```
 */
export interface BootstrapDropdownInterface extends BootstrapComponentInterface {
	/** Returns the dynamic placement controller, absent before creation, while placement is skipped, and after hide or destruction clears it. The parent owns its lifetime; a later dynamic show creates a replacement. */
	readonly position: BootstrapPlacementInterface | undefined
	/** Returns the watch on the platform's close requests, present from construction and active while the menu is open. The parent owns its lifetime and retains the destroyed controller after teardown. */
	readonly closer: BootstrapCloserInterface
	/**
	 * Closes an open menu when the event satisfies its dismissal policy.
	 * @param event - Native click, key release, or context request to evaluate.
	 */
	dismiss(event: Event): void
	/** If `true`, the menu has class `show`; if `false`, it lacks the class. */
	isShown(): boolean
	/** Names the `.dropdown-menu` retained at construction; absent when construction found none. */
	readonly menu: HTMLElement | undefined
	/** Reports the dynamic placement controller's resolved side while the menu is open; `undefined` while closed, on the static path, or before the controller is created after the open event. */
	readonly placement: PopperPlacement | undefined
	/**
	 * Opens a closed menu when the toggle is enabled and the lifetime is live. Thrown when those guards pass and construction found no menu: `VeneerError` with code `DROPDOWN_MENU`.
	 * @param reference - Connected element this opening is placed against, on the dynamic path whatever the `display` option holds; the toggle then takes focus without a scroll. Default: the `reference` option, then the toggle. A submenu ignores it.
	 */
	show(reference?: HTMLElement): void
	/** Closes the menu. */
	hide(): void
	/** Closes an open menu and opens a closed one. */
	toggle(): void
	/** Recomputes the open menu's placement. */
	update(): void
}

/**
 * Describes a modal dialog with its backdrop, focus trap, and scroll lock.
 *
 * @example
 * ```ts
 * function open(modal: BootstrapModalInterface, opener: HTMLElement): void {
 * 	if (modal.phase === 'hidden') modal.show(opener)
 * }
 * ```
 */
export interface BootstrapModalInterface extends BootstrapComponentInterface {
	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the disposed controller after teardown. */
	readonly backdrop: BootstrapBackdropInterface
	/** Returns the focus trap, present from construction. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly trap: BootstrapTrapInterface
	/** Returns the scroll lock, present from construction before acquisition. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly lock: BootstrapLockInterface
	/** Returns the watch on the platform's close requests, present from construction and active while the modal is shown. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly closer: BootstrapCloserInterface
	/** Returns the signal that `dispose` aborts. */
	readonly signal: AbortSignal
	/** Reports whether the component owns conditional focus return. */
	returnsFocus(): boolean
	/** If `true`, the modal is shown or showing; if `false`, it is hidden or hiding. */
	isShown(): boolean
	/** Reports the modal's transition phase. */
	readonly phase: VisibilityPhase
	/**
	 * Opens the modal with an optional Element related target.
	 *
	 * @param relatedTarget - The element the `show` and `shown` events relate, and the element that regains focus after the modal closes when the data API opened it.
	 */
	show(relatedTarget?: Element): void
	/** Closes the modal. */
	hide(): void
	/**
	 * Closes an open modal and opens a closed one with an optional Element related target.
	 *
	 * @param relatedTarget - The element the `show` and `shown` events relate when the call opens the modal.
	 */
	toggle(relatedTarget?: Element): void
	/** Recomputes the dialog's overflow compensation after its content changes height. */
	handleUpdate(): void
}

/**
 * Describes an offcanvas panel with its backdrop, conditional focus trap, and scroll lock.
 *
 * @example
 * ```ts
 * function open(offcanvas: BootstrapOffcanvasInterface, opener: HTMLElement): void {
 * 	if (offcanvas.phase === 'hidden') offcanvas.show(opener)
 * }
 * ```
 */
export interface BootstrapOffcanvasInterface extends BootstrapComponentInterface {
	/** Returns the composed backdrop, present from construction even when disabled. Its element can be absent; the parent owns its lifetime and retains the disposed controller after teardown. */
	readonly backdrop: BootstrapBackdropInterface
	/** Returns the focus trap, present from construction even when trapping is skipped. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly trap: BootstrapTrapInterface
	/** Returns the scroll lock, present from construction even when scrolling is permitted. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly lock: BootstrapLockInterface
	/** Returns the watch on the platform's close requests, present from construction and active while the panel is shown. The parent owns its lifetime and retains the disposed controller after teardown. */
	readonly closer: BootstrapCloserInterface
	/** Returns the signal that `dispose` aborts. */
	readonly signal: AbortSignal
	/** Reports whether the component owns conditional focus return. */
	returnsFocus(): boolean
	/** If `true`, the panel is shown or showing; if `false`, it is hidden or hiding. */
	isShown(): boolean
	/** Reports the panel's transition phase. */
	readonly phase: VisibilityPhase
	/** If `true`, the panel presents as a drawer: its computed `position`, read from the owning window, is `fixed`. It reports neither visibility, `aria-modal`, the backdrop, nor the focus trap, and a detached panel or one in a document without a window reports `false`. */
	isFixed(): boolean
	/**
	 * Opens the panel with an optional Element related target.
	 *
	 * @param relatedTarget - The element the `show` and `shown` events relate.
	 */
	show(relatedTarget?: Element): void
	/** Closes the panel. */
	hide(): void
	/**
	 * Closes an open panel and opens a closed one with an optional Element related target.
	 *
	 * @param relatedTarget - The element the `show` and `shown` events relate when the call opens the panel.
	 */
	toggle(relatedTarget?: Element): void
}

/**
 * Describes a tooltip on its trigger and the tip it generates.
 *
 * @remarks
 * The trigger is the component's `element`. The tip is generated from the template on each show and appended to the container; `tip` names it while it exists.
 * Disposing the last tip on a host restores a nonempty live `data-bs-original-title` value to `title` and retains the saved attribute.
 *
 * @example
 * ```ts
 * function relabel(tooltip: BootstrapTooltipInterface): void {
 * 	tooltip.setContent({ '.tooltip-inner': 'Copied' })
 * }
 * ```
 */
export interface BootstrapTooltipInterface extends BootstrapComponentInterface {
	/** Returns the placement controller, absent before creation and after panel cleanup. The parent owns its lifetime and replaces it when rendering another panel; destruction clears it. */
	readonly position: BootstrapPlacementInterface | undefined
	/** Returns the hold of the host's attributes this component writes: the written `aria-label` and a dialog's `aria-haspopup`, `aria-expanded`, and `aria-controls`. */
	readonly hold: VeneerHoldInterface
	/** If `true`, the tip is shown or showing; if `false`, it is hidden or hiding. */
	isShown(): boolean
	/** Reports the tip's transition phase. */
	readonly phase: VisibilityPhase
	/** If `true`, `show` and `toggle` are enabled; if `false`, their enabled gate refuses them. Before that gate, `show` still throws `TIP_HIDDEN` for inline `display: none` and `TIP_OPTIONS` for a template name with no element. The `hide` method and trigger leave handling remain active. */
	isEnabled(): boolean
	/** Names the generated tip element; `undefined` while no tip exists. */
	readonly tip: HTMLElement | undefined
	/** Reports the side the shown tip resolved to, read from `data-popper-placement`; `undefined` while no tip exists. */
	readonly placement: PopperPlacement | undefined
	/** Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. Thrown when no template of the document gives a popover's `data-vn-popover` name an element: `VeneerError` with code `TIP_OPTIONS`. */
	show(): void
	/** Hides the tip. */
	hide(): void
	/** Toggles with configured trigger delays only when enabled; active triggers prevent hiding, and disabled tips do nothing. */
	toggle(): void
	/** Enables `show` and `toggle` without showing the tip. */
	enable(): void
	/** Disables `show` and `toggle` without hiding the tip; `hide` and trigger leave handling remain active. */
	disable(): void
	/** Disables an enabled tip and enables a disabled one. */
	toggleEnabled(): void
	/** Recomputes the shown tip's placement. */
	update(): void
	/**
	 * Fills the named slots of a shown panel in place, and stores the map used by subsequent renders.
	 *
	 * @remarks
	 * A call on a shown panel fires no event, keeps the focus outside the filled slots, and corrects the placement. An empty value removes its slot, and a later value puts the slot back.
	 * The first render takes that map whole; later renders merge it into the last rendered map.
	 * A slot the map omits keeps the template's content on the first render and its last rendered content afterward.
	 * Showing still requires a configured title or content, regardless of the map.
	 * A function receives the trigger, as `this` and as its argument, each time the panel takes its value.
	 *
	 * @param content - The value of each slot from this call on, keyed by selector: `.tooltip-inner` for a tooltip, `.popover-header` and `.popover-body` for a popover.
	 */
	setContent(
		content: Readonly<Record<string, string | Element | BootstrapTipContentHandler | null>>,
	): void
}

/**
 * Describes a popover on its trigger, with the members of a tooltip.
 *
 * @example
 * ```ts
 * function retitle(popover: BootstrapPopoverInterface): void {
 * 	popover.setContent({ '.popover-header': 'Shipping', '.popover-body': 'Two days.' })
 * }
 * ```
 */
export interface BootstrapPopoverInterface extends BootstrapTooltipInterface {}

/**
 * Describes a scrollspy that marks the navigation link of the section in view.
 *
 * @example
 * ```ts
 * function readHash(scrollspy: BootstrapScrollspyInterface): string | undefined {
 * 	return scrollspy.current?.hash
 * }
 * ```
 */
export interface BootstrapScrollspyInterface extends BootstrapComponentInterface {
	/** Names the link the spy marked active; `undefined` while none is active. */
	readonly current: HTMLAnchorElement | HTMLAreaElement | undefined
	/** Rereads the target's links and sections and observes them again. */
	refresh(): void
}

/**
 * Describes a tab, pill, or list-group toggle and the pane it shows.
 *
 * @example
 * ```ts
 * function select(tab: BootstrapTabInterface): void {
 * 	if (!tab.isActive()) tab.show()
 * }
 * ```
 */
export interface BootstrapTabInterface extends BootstrapComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** If `true`, the tab has class `active`; if `false`, it lacks the class. */
	isActive(): boolean
	/** Names the pane `data-bs-target` or `href` resolves to; `undefined` when neither matches an element. */
	readonly pane: HTMLElement | undefined
	/** Activates the tab and its pane and deactivates the active sibling and its pane. */
	show(): void
}

/**
 * Describes a toast that shows, hides, and hides itself after a delay.
 *
 * @example
 * ```ts
 * function announce(toast: BootstrapToastInterface): void {
 * 	if (!toast.isShown()) toast.show()
 * }
 * ```
 */
export interface BootstrapToastInterface extends BootstrapComponentInterface {
	/** Returns the DOM restoration owner of the `tabindex` a returned focus writes on the main landmark. Present from construction and retained after release or teardown; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Reports whether the host has class `show`, as Bootstrap does: `true` from the start of a show until a hide completes, so `phase` tells a toast that hides from one that stays. */
	isShown(): boolean
	/** Reports the toast's transition phase. */
	readonly phase: VisibilityPhase
	/** Shows the toast after a cancelable event, ends a pending hide without its completion event, and, when `autohide` allows, schedules its hide after it shows. */
	show(): void
	/** Hides a shown toast after a cancelable event and ends a pending show without its completion event. */
	hide(): void
}

/**
 * Configures the waits before a triggered tip shows and hides.
 *
 * @example
 * ```ts
 * const delay: BootstrapTipDelayOptions = { show: 300, hide: 100 }
 * ```
 */
export interface BootstrapTipDelayOptions {
	/**
	 * Sets the milliseconds between a showing trigger and the tip showing.
	 *
	 * Default: `0`.
	 */
	readonly show?: number
	/**
	 * Sets the milliseconds between a hiding trigger and the tip hiding.
	 *
	 * Default: `0`.
	 */
	readonly hide?: number
}

/**
 * Configures how `sanitizeMarkup` sanitizes HTML.
 *
 * @example
 * ```ts
 * const options: BootstrapTipSanitizeOptions = { allowList: { a: ['href', 'title'], strong: [] } }
 * ```
 */
export interface BootstrapTipSanitizeOptions {
	/**
	 * If `true`, the markup passes through the sanitizer; if `false`, it is returned as written.
	 *
	 * Default: `true`.
	 */
	readonly sanitize?: boolean
	/**
	 * Maps each allowed tag, or `'*'` for every tag, to the attribute names and patterns it keeps.
	 *
	 * Default: Bootstrap's `DefaultAllowlist` (`node_modules/bootstrap/js/src/util/sanitizer.js:9-46`).
	 */
	readonly allowList?: Readonly<Record<string, ReadonlyArray<string | RegExp>>>
	/**
	 * Replaces the built-in sanitizer; `null` keeps it.
	 *
	 * Default: `null`.
	 */
	readonly sanitizeFn?: BootstrapTipSanitizeHandler | null
}

/**
 * Configures an alert at creation.
 *
 * @example
 * ```ts
 * const options: BootstrapAlertOptions = { on: { closed: (event) => event.type } }
 * ```
 */
export interface BootstrapAlertOptions {
	/** Returns focus to an ordered fallback after `closed.bs.alert` when the alert held focus before removal; leaves focus alone when focus stood outside or on `body`. Default: off. */
	readonly returnFocus?: Omit<FocusReturnOptions, 'target'>
	/** Lists the hooks the factory binds to the alert's wire events. */
	readonly on?: ComponentHooks<BootstrapAlertEventMap>
}

/**
 * Configures a toggle button at creation.
 *
 * @example
 * ```ts
 * const options: BootstrapButtonOptions = { on: { toggle: (event) => event.detail.active } }
 * ```
 */
export interface BootstrapButtonOptions {
	/** Lists the hooks the factory binds to the button's wire event. */
	readonly on?: ComponentHooks<BootstrapButtonEventMap>
}

/**
 * Configures a carousel at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapCarouselOptions = { ride: 'carousel', wrap: false }
 * ```
 */
export interface BootstrapCarouselOptions {
	/**
	 * Sets the milliseconds between slides while cycling; an item's `data-bs-interval` overrides it while that item is active. `true` keeps the default, and `false` sets zero, which still starts a timer. Reads `data-bs-interval`.
	 *
	 * Default: `5000`.
	 */
	readonly interval?: number | boolean
	/**
	 * If `true`, ArrowLeft and ArrowRight on the carousel slide it; if `false`, keys do nothing. Reads `data-bs-keyboard`.
	 *
	 * Default: `true`.
	 */
	readonly keyboard?: boolean
	/**
	 * If `'hover'`, the pointer over the carousel pauses cycling and a swipe holds it; if `true` or `false`, neither pauses it, as Bootstrap compares the value with `'hover'` alone. Reads `data-bs-pause`.
	 *
	 * Default: `'hover'`.
	 */
	readonly pause?: 'hover' | boolean
	/**
	 * If `'carousel'`, the carousel cycles from creation; if `true`, it cycles after an interaction that resumes it: a pointer leaving the carousel, an indicator click, or a swipe; if `false`, it does not cycle on its own. Reads `data-bs-ride`.
	 *
	 * Default: `false`.
	 */
	readonly ride?: boolean | 'carousel'
	/**
	 * If `true`, a horizontal swipe slides the carousel on a touch-capable device; if `false`, swipes do nothing. Reads `data-bs-touch`.
	 *
	 * Default: `true`.
	 */
	readonly touch?: boolean
	/**
	 * If `true`, `next` from the last item reaches the first and `prev` from the first reaches the last; if `false`, both stop at the ends. Reads `data-bs-wrap`.
	 *
	 * Default: `true`.
	 */
	readonly wrap?: boolean
	/** Lists the hooks the factory binds to the carousel's wire events. */
	readonly on?: ComponentHooks<BootstrapCarouselEventMap>
}

/**
 * Configures a collapsible panel at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapCollapseOptions = { toggle: false }
 * ```
 */
export interface BootstrapCollapseOptions {
	/**
	 * Names the accordion container as an element or a selector; showing the panel hides its open first-level siblings there. `null` sets no container over the markup, and a selector that matches nothing resolves to none. Reads `data-bs-parent`.
	 *
	 * Default: `null`.
	 */
	readonly parent?: string | Element | null
	/**
	 * If `true`, the factory toggles the panel when it creates the component; if `false`, the panel keeps its state. The data API creates with `false`. Reads `data-bs-toggle`.
	 *
	 * Default: `true`.
	 */
	readonly toggle?: boolean
	/**
	 * If `true`, the closed panel carries `hidden="until-found"`, and the panel opens at once when the browser finds text in it; if `false`, the browser finds nothing in a closed panel. Reads `data-bs-searchable`.
	 *
	 * Default: `false`.
	 */
	readonly searchable?: boolean
	/** Lists the hooks the factory binds to the panel's wire events. */
	readonly on?: ComponentHooks<BootstrapCollapseEventMap>
}

/**
 * Configures a dropdown at creation.
 *
 * @remarks
 * Each option merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted option keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapDropdownOptions = { autoClose: 'outside', display: 'static' }
 * ```
 */
export interface BootstrapDropdownOptions {
	/**
	 * Selects the clicks that close the open menu: `true` those inside and outside it, `false` none, and `'inside'` or `'outside'` those on that side alone. A Tab key release outside the menu and the toggle counts as an outside click, and Escape closes the menu under every value. Projects Bootstrap's `autoClose` key.
	 *
	 * Default: `true`.
	 */
	readonly autoClose?: boolean | 'inside' | 'outside'
	/**
	 * Names the box the menu must stay inside: an element, `'clippingParents'`, or `'viewport'`; another string names the document, as Popper reads it. Projects Bootstrap's `boundary` key.
	 *
	 * Default: `'clippingParents'`.
	 */
	readonly boundary?: string | Element
	/**
	 * Selects dynamic placement or the sheet's static position. Projects Bootstrap's `display` key.
	 *
	 * Default: `'dynamic'`.
	 */
	readonly display?: BootstrapDropdownDisplay
	/**
	 * Sets the `[skidding, distance]` pair between the menu and its reference in CSS pixels, as a pair, as a `'skidding,distance'` string, or as a function called for each placement considered. Projects Bootstrap's `offset` key.
	 *
	 * Default: `[0, 2]`.
	 */
	readonly offset?: string | readonly [number, number] | BootstrapOffsetHandler
	/**
	 * Lays Popper configuration over the one the dropdown builds, as a record or as a function of that one; the placement mechanism reads the placement, offset, flip, and overflow options it covers. Projects Bootstrap's `popperConfig` key.
	 *
	 * Default: `null`.
	 */
	readonly popperConfig?: PopperInput | BootstrapPopperHandler | null
	/**
	 * Names the element the menu is placed against. Projects Bootstrap's `reference` key. A virtual object with `getBoundingClientRect` and an element that is no `HTMLElement` fall back to the toggle, because a CSS anchor requires a box.
	 *
	 * Default: `'toggle'`.
	 */
	readonly reference?: BootstrapDropdownReference | Element
	/** Returns focus to the toggle after any press inside the menu closes it when enabled. Default: `false`. */
	readonly returnFocus?: boolean | FocusReturnOptions
	/** Lists the hooks the factory binds to the toggle's wire events. */
	readonly on?: ComponentHooks<BootstrapDropdownEventMap>
}

/**
 * Finds a fallback focus target when an overlay or alert returns focus.
 *
 * @example
 * ```ts
 * const findTarget: FocusReturnHandler = () => document.querySelector('#next-row')
 * ```
 */
export type FocusReturnHandler = () => Element | null | undefined

/**
 * Configures the ordered focus destinations of an overlay or alert that closes.
 * @example
 * const options: FocusReturnOptions = { fallback: [document.body] }
 */
export interface FocusReturnOptions {
	/** Names the target tried before the opener. The function runs at the return; when it returns nothing or an element that takes no focus, the opener is tried, then `fallback`. Markup carries no function. */
	readonly target?: FocusReturnHandler
	/** Lists fallback targets in priority order after the opener. A selector, the form markup gives, names its first match in the host's document, and a function runs at the return. */
	readonly fallback?: ReadonlyArray<string | HTMLElement | FocusReturnHandler>
	/** If `true`, passes `{ preventScroll: true }` to `focus()`; if `false`, lets the browser scroll the target into view. Default: `false`. */
	readonly preventScroll?: boolean
}

/**
 * Configures a modal at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapModalOptions = { backdrop: 'static', keyboard: false }
 * ```
 */
export interface BootstrapModalOptions {
	/**
	 * Selects the backdrop: `true` shows one that hides the modal on a click, `'static'` shows one that dispatches the `hidePrevented` hook instead, and `false` shows none. Mirrors Bootstrap's `backdrop` key (`node_modules/bootstrap/js/src/modal.js:51`, type `(boolean|string)` at `:57`), read from `data-bs-backdrop`, where another nonempty string reads as `true`.
	 *
	 * Default: `true`.
	 */
	readonly backdrop?: boolean | 'static'
	/**
	 * If `true`, the modal traps focus after it shows; if `false`, focus moves freely. Mirrors Bootstrap's `focus` key (`node_modules/bootstrap/js/src/modal.js:52`, type at `:58`), read from `data-bs-focus`.
	 *
	 * Default: `true`.
	 */
	readonly focus?: boolean
	/**
	 * If `true`, Escape hides the modal; if `false`, Escape dispatches the `hidePrevented` hook instead. Mirrors Bootstrap's `keyboard` key (`node_modules/bootstrap/js/src/modal.js:53`, type at `:59`), read from `data-bs-keyboard`.
	 *
	 * Default: `true`.
	 */
	readonly keyboard?: boolean
	/** If `true`, or a record of fallback targets, returns the focus after the modal closes; if `false`, leaves it. A Veneer addition, read from `data-bs-return-focus`. Default: `false`. */
	readonly returnFocus?: boolean | FocusReturnOptions
	/** Lists the hooks the factory binds to the modal's wire events. */
	readonly on?: ComponentHooks<BootstrapModalEventMap>
}

/**
 * Configures an offcanvas panel at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapOffcanvasOptions = { scroll: true, backdrop: false }
 * ```
 */
export interface BootstrapOffcanvasOptions {
	/**
	 * Selects the backdrop: `true` shows one that hides the panel on a click, `'static'` shows one that dispatches the `hidePrevented` hook instead, and `false` shows none. Mirrors Bootstrap's `backdrop` key (`node_modules/bootstrap/js/src/offcanvas.js:50`, type `(boolean|string)` at `:56`), read from `data-bs-backdrop`, where another nonempty string reads as `true`.
	 *
	 * Default: `true`.
	 */
	readonly backdrop?: boolean | 'static'
	/**
	 * If `true`, Escape hides the panel; if `false`, Escape dispatches the `hidePrevented` hook instead. Mirrors Bootstrap's `keyboard` key (`node_modules/bootstrap/js/src/offcanvas.js:51`, type at `:57`), read from `data-bs-keyboard`.
	 *
	 * Default: `true`.
	 */
	readonly keyboard?: boolean
	/**
	 * If `true`, the body keeps scrolling while the panel shows and focus stays free unless a backdrop shows; if `false`, the body's scrolling locks and focus is trapped. Mirrors Bootstrap's `scroll` key (`node_modules/bootstrap/js/src/offcanvas.js:52`, type at `:58`), read from `data-bs-scroll`.
	 *
	 * Default: `false`.
	 */
	readonly scroll?: boolean
	/** If `true`, or a record of fallback targets, returns the focus after the panel closes; if `false`, leaves it. A Veneer addition, read from `data-bs-return-focus`. Default: `false`. */
	readonly returnFocus?: boolean | FocusReturnOptions
	/** Lists the hooks the factory binds to the panel's wire events. */
	readonly on?: ComponentHooks<BootstrapOffcanvasEventMap>
}

/**
 * Configures a popover at creation, with the options of a tooltip.
 *
 * @remarks
 * Each option merges over Bootstrap's popover default and the trigger's `data-bs-*` attributes, then these options; Bootstrap reads no `data-bs-config` for a popover. An omitted option keeps the earlier value. The defaults differ from a tooltip's in `placement`, `'right'`; `offset`, `[0, 8]`; `trigger`, `'click'`; and `template`.
 *
 * @example
 * ```ts
 * const options: BootstrapPopoverOptions = { title: 'Shipping', content: 'Two days.', trigger: 'focus' }
 * ```
 */
export interface BootstrapPopoverOptions extends BootstrapTooltipOptions {
	/**
	 * Supplies what the `.popover-body` slot shows: text, a number as text, an element, or a function of the trigger; an empty value removes the slot. Projects Bootstrap's `content` key.
	 *
	 * Default: `''`.
	 */
	readonly content?: string | number | Element | BootstrapTipContentHandler | null
	/** Returns the focus to the trigger, then to an ordered fallback, when a popover that holds the focus closes. Default: `false`. */
	readonly returnFocus?: boolean | FocusReturnOptions
	/**
	 * Selects the role of the panel. `dialog` labels the panel by its header, writes `aria-haspopup`, `aria-expanded`, and `aria-controls` on the trigger in place of the description, and moves the focus into the panel when it opens.
	 *
	 * Default: `'tooltip'`.
	 */
	readonly role?: BootstrapPopoverRole
	/** Lists the hooks the factory binds to the trigger's wire events. */
	readonly on?: ComponentHooks<BootstrapPopoverEventMap>
}

/**
 * Configures a scrollspy at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapScrollspyOptions = { target: '#chapters', smoothScroll: true, threshold: [0.5] }
 * ```
 */
export interface BootstrapScrollspyOptions {
	/**
	 * Sets a top offset in CSS pixels; when truthy, the root margin becomes `<offset>px 0px -30%` and `rootMargin` is ignored, as Bootstrap applies its deprecated key (`node_modules/bootstrap/js/src/scrollspy.js:118`); zero and `null` leave `rootMargin` unchanged. Reads `data-bs-offset`.
	 *
	 * Default: `null`.
	 */
	readonly offset?: number | null
	/**
	 * Sets the root margin of the observer that reads the sections. Reads `data-bs-root-margin`.
	 *
	 * Default: `'0px 0px -25%'`.
	 */
	readonly rootMargin?: string
	/**
	 * If `true`, a click on a spied link scrolls smoothly to its section; if `false`, the browser follows the link. Reads `data-bs-smooth-scroll`.
	 *
	 * Default: `false`.
	 */
	readonly smoothScroll?: boolean
	/**
	 * Names the navigation whose `[href]` links the spy marks active, as an element or a selector; `null`, or a selector that matches nothing, names `document.body`. Reads `data-bs-target`.
	 *
	 * Default: `null`.
	 */
	readonly target?: string | Element | null
	/**
	 * Lists the observer's intersection ratios as an array or a comma-separated string. Reads `data-bs-threshold`.
	 *
	 * Default: `[0.1, 0.5, 1]`.
	 */
	readonly threshold?: readonly number[] | string
	/**
	 * If `true`, the spy marks the first link while the scroll position is at its start and the last link while it is at its end, each only while its section is in view, and hands the mark back to the observer's link when the position leaves the edge; if `false`, only the observer's band marks a link, as in Bootstrap. A Veneer addition that reads `data-bs-edges`.
	 *
	 * Default: `false`.
	 */
	readonly edges?: boolean
	/** Lists the hooks the factory binds to the spied element's wire event. */
	readonly on?: ComponentHooks<BootstrapScrollspyEventMap>
}

/**
 * Configures a tab at creation.
 *
 * @example
 * ```ts
 * const options: BootstrapTabOptions = { on: { show: (event) => event.preventDefault() } }
 * ```
 */
export interface BootstrapTabOptions {
	/** Lists the hooks the factory binds to the tab's wire events. */
	readonly on?: ComponentHooks<BootstrapTabEventMap>
}

/**
 * Configures a toast at creation.
 *
 * @remarks
 * Each leaf merges over Bootstrap's default and the host's markup input in Bootstrap's order: defaults, `data-bs-config`, `data-bs-*` attributes, then these options. An omitted leaf keeps the earlier value.
 *
 * @example
 * ```ts
 * const options: BootstrapToastOptions = { delay: 8000 }
 * ```
 */
export interface BootstrapToastOptions {
	/**
	 * If `true`, the toast fades with class `fade`; if `false`, it shows and hides without a transition. Mirrors Bootstrap's `animation` key (`node_modules/bootstrap/js/src/toast.js:42`, type at `:36`), read from `data-bs-animation`.
	 *
	 * Default: `true`.
	 */
	readonly animation?: boolean
	/**
	 * If `true`, the toast hides `delay` milliseconds after it shows, held while the pointer or focus is inside it; if `false`, it stays until hidden. Mirrors Bootstrap's `autohide` key (`node_modules/bootstrap/js/src/toast.js:43`, type at `:37`), read from `data-bs-autohide`.
	 *
	 * Default: `true`.
	 */
	readonly autohide?: boolean
	/**
	 * Sets the milliseconds between the toast showing and its automatic hide. Mirrors Bootstrap's `delay` key (`node_modules/bootstrap/js/src/toast.js:44`, type `number` at `:38`), read from `data-bs-delay`.
	 *
	 * Default: `5000`.
	 */
	readonly delay?: number
	/** If `true`, hides when a modal or offcanvas show event reaches the document; if `false`, stays. A Veneer addition, read from `data-bs-overlay`. Default: `false`. */
	readonly overlay?: boolean
	/** Lists the hooks the factory binds to the toast's wire events. */
	readonly on?: ComponentHooks<BootstrapToastEventMap>
}

/**
 * Configures a tooltip at creation.
 *
 * @remarks
 * Each option merges over Bootstrap's tooltip default and the trigger's `data-bs-*` attributes, then these options; Bootstrap reads no `data-bs-config` for a tooltip. An omitted option keeps the earlier value. Bootstrap strips `allowList`, `sanitize`, and `sanitizeFn` from the attributes (`node_modules/bootstrap/js/src/tooltip.js:539-546`), so only these options carry them.
 *
 * @example
 * ```ts
 * const options: BootstrapTooltipOptions = { placement: 'bottom', delay: { show: 300 } }
 * ```
 */
export interface BootstrapTooltipOptions {
	/**
	 * Maps each allowed tag, or `'*'` for every tag, to the attribute names and patterns the sanitizer keeps. Projects Bootstrap's `allowList` key.
	 *
	 * Default: Bootstrap's `DefaultAllowlist` (`node_modules/bootstrap/js/src/util/sanitizer.js:9-46`).
	 */
	readonly allowList?: Readonly<Record<string, ReadonlyArray<string | RegExp>>>
	/**
	 * If `true`, the tip fades with class `fade`; if `false`, it shows and hides without a transition. Projects Bootstrap's `animation` key.
	 *
	 * Default: `true`.
	 */
	readonly animation?: boolean
	/**
	 * Selects what closes the open tip beside its trigger. `'outside'` closes it on a press outside the panel and the trigger, and when another tip of the same kind and scope opens; `false` does neither. A tooltip that opens closes no popover, and a popover no tooltip. A press inside the panel, or inside a tip whose trigger stands in the panel, keeps the tip. A Veneer addition in the key a dropdown holds.
	 *
	 * Default: `false`.
	 */
	readonly autoClose?: false | 'outside'
	/**
	 * Names the box the tip must stay inside: an element, `'clippingParents'`, or `'viewport'`; another string names the document, as Popper reads it. Projects Bootstrap's `boundary` key.
	 *
	 * Default: `'clippingParents'`.
	 */
	readonly boundary?: string | Element
	/**
	 * Names the element the tip is appended to, as an element or a selector; `false` names `document.body`. Projects Bootstrap's `container` key.
	 *
	 * Default: `false`.
	 */
	readonly container?: string | Element | false
	/**
	 * Lists space-separated classes added to the generated tip, as text or as a function of the trigger that runs one time in the component's lifetime. Projects Bootstrap's `customClass` key.
	 *
	 * Default: `''`.
	 */
	readonly customClass?: string | BootstrapTipClassHandler
	/**
	 * Sets the milliseconds before a trigger shows and hides the tip, as one number for both or one for each. Projects Bootstrap's `delay` key.
	 *
	 * Default: `0`.
	 */
	readonly delay?: number | BootstrapTipDelayOptions
	/**
	 * Lists the placements tried, in order, when the requested side has no room. Projects Bootstrap's `fallbackPlacements` key.
	 *
	 * Default: `['top', 'right', 'bottom', 'left']`.
	 */
	readonly fallbackPlacements?: readonly PopperPlacement[]
	/**
	 * If `true`, string content is inserted as sanitized HTML; if `false`, it is inserted as text. Projects Bootstrap's `html` key.
	 *
	 * Default: `false`.
	 */
	readonly html?: boolean
	/**
	 * Sets the `[skidding, distance]` pair between the tip and its trigger in CSS pixels, as a pair, as a `'skidding,distance'` string, or as a function called for each placement considered. Projects Bootstrap's `offset` key.
	 *
	 * Default: `[0, 6]`.
	 */
	readonly offset?: string | readonly [number, number] | BootstrapOffsetHandler
	/**
	 * Sets the least distance in CSS pixels between the panel and the edge of its boundary, for the turn to another side and for the shift along the trigger. A `popperConfig` that lists modifiers replaces it, as it replaces every default of the tip. A Veneer addition, read from `data-bs-padding`; a value that is no finite nonnegative number reads as the default.
	 *
	 * Default: `8`.
	 */
	readonly padding?: number
	/** If `true`, Escape hides the tip, and the pointer or the focus inside the panel keeps it open; if `false`, none of them does. A Veneer addition, read from `data-bs-persistent`. Default: `false`. */
	readonly persistent?: boolean
	/**
	 * Requests the side of the trigger the tip sits on, with an optional alignment such as `bottom-start`, as a value or as a function that runs after the tip enters its container. A right-to-left document mirrors `left` and `right`, and mirrors the alignment of a tip on the `top` or `bottom`. Projects Bootstrap's `placement` key.
	 *
	 * Default: `'top'`.
	 */
	readonly placement?: PopperPlacement | BootstrapTipPlacementHandler
	/**
	 * Lays Popper configuration over the one the tip builds, as a record or as a function of that one; the placement mechanism reads the placement, offset, flip, and overflow options it covers. Projects Bootstrap's `popperConfig` key.
	 *
	 * Default: `null`.
	 */
	readonly popperConfig?: PopperInput | BootstrapPopperHandler | null
	/**
	 * If `true`, the template and HTML content pass through the sanitizer; if `false`, they are inserted as written. Projects Bootstrap's `sanitize` key.
	 *
	 * Default: `true`.
	 */
	readonly sanitize?: boolean
	/**
	 * Replaces the built-in sanitizer; `null` keeps it. Projects Bootstrap's `sanitizeFn` key.
	 *
	 * Default: `null`.
	 */
	readonly sanitizeFn?: BootstrapTipSanitizeHandler | null
	/**
	 * Delegates the tips: a selector makes the component listen on its host and open a tip for each descendant the selector matches; `false` keeps the host as the trigger. Projects Bootstrap's `selector` key.
	 *
	 * Default: `false`.
	 */
	readonly selector?: string | false
	/**
	 * Supplies the markup the tip is generated from, sanitized when sanitizing is enabled. Projects Bootstrap's `template` key.
	 *
	 * Default: Bootstrap's template of the plugin.
	 */
	readonly template?: string
	/**
	 * Supplies the title the tip shows: text, a number as text, an element, or a function of the trigger. An empty title falls back to the trigger's `title` attribute, which the component moves to `data-bs-original-title` while it lives. Projects Bootstrap's `title` key.
	 *
	 * Default: `''`.
	 */
	readonly title?: string | number | Element | BootstrapTipContentHandler
	/**
	 * Lists the interactions with the trigger that open and close the tip, separated by spaces: `click`, `hover`, and `focus`; `manual` leaves the tip to `show`, `hide`, and `toggle`. Projects Bootstrap's `trigger` key.
	 *
	 * Default: `'hover focus'`.
	 */
	readonly trigger?: string
	/** Lists the hooks the factory binds to the trigger's wire events. */
	readonly on?: ComponentHooks<BootstrapTooltipEventMap>
}

/**
 * Transliterates the subset of Popper 2's options object that the placement mechanism reads, as Bootstrap's `popperConfig` key carries it.
 *
 * @remarks
 * Bootstrap spreads this object after its own Popper options (`node_modules/bootstrap/js/src/dropdown.js:321-324`, `node_modules/bootstrap/js/src/tooltip.js:438-441`). Popper's `onFirstUpdate` callback and a modifier's `fn` and `effect` callbacks are refused. The placement mechanism reads the built-in `flip`, `offset`, and `preventOverflow` modifiers it covers.
 *
 * @example
 * ```ts
 * const config: PopperInput = { placement: 'bottom-end', modifiers: [{ name: 'flip', enabled: false }] }
 * ```
 */
export interface PopperInput {
	/** Mirrors Popper's `placement` option, a `PopperPlacement` spelling. */
	readonly placement?: string
	/** Mirrors Popper's `strategy` option, `'absolute'` or `'fixed'`. */
	readonly strategy?: string
	/** Mirrors Popper's `modifiers` list. */
	readonly modifiers?: readonly PopperModifierInput[]
}

/**
 * Transliterates the serializable fields of one Popper 2 modifier entry.
 *
 * @example
 * ```ts
 * const modifier: PopperModifierInput = { name: 'offset', options: { offset: [0, 12] } }
 * ```
 */
export interface PopperModifierInput {
	/** Mirrors the modifier's `name`, which selects a built-in modifier. */
	readonly name: string
	/** Mirrors the modifier's `enabled` flag. */
	readonly enabled?: boolean
	/** Mirrors the modifier's `options` record, which the placement mechanism narrows per modifier. */
	readonly options?: Readonly<Record<string, unknown>>
}

/** Carries an Element trigger, its native event, and the dispatching scope's registry to a plugin handler. */
export interface VeneerInteraction {
	/** Names the originating trigger or boot host. */
	readonly trigger: Element
	/** Carries native input; absent for boot initialization. */
	readonly event?: Event
	/** Supplies document lookup and creator ownership for this interaction. */
	readonly registry: VeneerRegistryInterface
	/** Cancels work belonging to the dispatching scope; absent for dispatch without a scope. */
	readonly signal?: AbortSignal
}

/** Records a resolved component and whether its composite created it. */
export interface VeneerCollaborator<T extends ComponentContract> {
	/** Returns the borrowed or created component; check destroyed before use. */
	readonly component: T
	/** Reports whether the composite created the component and owns its cleanup. */
	readonly owned: boolean
}

/** Carries a component's view of its own kind in the document registry. */
export interface ComponentContext<T extends ComponentContract> {
	/**
	 * Reports whether a peer host belongs to this context: a plain registry context admits a host of its document, and a scope context admits a host whose nearest live scope is the context's scope.
	 * @param element - Proposed peer host.
	 * @returns True if a plain registry context shares the host's document or a scope context is the host's nearest live scope; false otherwise.
	 */
	admits(element: HTMLElement): boolean
	/**
	 * Returns a live sibling on the host, or undefined.
	 * @param element - Component host.
	 * @returns The live sibling, or undefined.
	 */
	component(element: HTMLElement): T | undefined
	/**
	 * Registers a live component on its host.
	 * @param component - Component to register.
	 * @throws Thrown when a different live component holds the entry: VeneerError with code REGISTRY_CONFLICT.
	 * @throws Thrown when the plugin guard rejects the component or its host belongs to another document: VeneerError with code REGISTRY_COMPONENT.
	 * @throws Thrown when the owning scope is destroyed: VeneerError with code VENEER_DESTROYED. Plain registry contexts remain usable.
	 */
	readonly own: (component: T) => void
	/**
	 * Releases a component only while it holds the entry.
	 * @param component - Component to release.
	 */
	readonly release: (component: T) => void
}

/** Carries an Element trigger, its native event, and the plugin's context to a typed handler. */
export interface PluginInteraction<T extends ComponentContract> {
	/** Names the originating trigger or boot host. */
	readonly trigger: Element
	/** Carries native input; absent for boot initialization. */
	readonly event?: Event
	/** Supplies lookup and ownership for components of this kind. */
	readonly context: ComponentContext<T>
}

/** Describes document-wide closing through a plugin's component context. */
export interface PluginDismissInput<T extends ComponentContract> {
	/** Lists native events that request clearing. */
	readonly events: readonly string[]
	/** Clears components through lookup filtered to the nearest live scope; runs with no receiver. */
	readonly execute: (event: Event, context: ComponentContext<T>) => void
}

/** Describes a typed data API route from an Element trigger to HTMLElement hosts. */
export interface PluginRouteInput<T extends ComponentContract> {
	/** Names the native event to route. */
	readonly event: string
	/** Selects the closest matching trigger. */
	readonly selector: string
	/** Selects an accepted host; a route with no matching host leaves the event alone. */
	readonly gate?: string
	/**
	 * If `true`, skips a disabled trigger after prevention; if `false`, serves it. Default: false.
	 * @remarks
	 * A route bound through `buildPlugin` with `restricted: true` refuses a disabled trigger. The Autocomplete plugin's appended clear route applies the same gate through `matchesDisabledElement(trigger, true)`. The Modal and Offcanvas toggles keep Bootstrap's self-exclusion: the Modal toggle hides an open modal even when that modal is its target, and the Offcanvas toggle hides only another open panel.
	 */
	readonly restricted?: boolean
	/**
	 * Decides whether to prevent a click after host resolution and the gate, before disabled filtering.
	 * @remarks
	 * An explicit predicate replaces the fallback. When absent, clicks on A and AREA triggers are prevented.
	 * The predicate runs with no receiver.
	 * Non-click events never invoke the predicate. An empty host list still reaches prevention.
	 * @param trigger - Matched trigger.
	 * @param event - Native click with its original target.
	 * @returns True if the default is prevented; false otherwise.
	 */
	readonly prevent?: (trigger: Element, event: Event) => boolean
	/**
	 * Resolves component hosts from the trigger with no receiver. Default: the trigger itself.
	 * @remarks
	 * A route admits by trigger ownership: the scope that owns the trigger creates each missing host the resolver returns, wherever the host sits, and borrows an existing one.
	 */
	readonly hosts?: (trigger: Element) => readonly HTMLElement[]
	/** Performs work on each resolved component with no receiver. Default: creation only. */
	readonly execute?: (component: T, interaction: PluginInteraction<T>) => void
}

/** Describes the hosts a plugin initializes when its scope boots. */
export interface PluginBootInput<T extends ComponentContract> {
	/** Selects boot triggers under the root, including the root itself. */
	readonly selector: string
	/**
	 * Resolves component hosts from the trigger with no receiver. Default: the trigger itself.
	 * @remarks
	 * Boot admits by trigger ownership, as a route does: the nearest live scope of the trigger creates each missing host the resolver returns, and borrows an existing one.
	 */
	readonly hosts?: (trigger: Element) => readonly HTMLElement[]
	/** Performs work after creating or finding the component with no receiver. Default: creation only. */
	readonly execute?: (component: T, interaction: PluginInteraction<T>) => void
}

/** Describes document-wide closing a plugin runs in every live scope on its events. */
export interface PluginDismissInterface {
	/** Lists the native events that request clearing. */
	readonly events: readonly string[]
	/** Clears components through a registry filtered to the nearest live scope; the engine reports failures and continues. */
	readonly execute: (event: Event, registry: VeneerRegistryInterface) => void
}

/** Describes a plugin's name, guard, construction, routing, boot, and clearing. */
export interface PluginInput<T extends ComponentContract> {
	/** Names the document-wide family key: the registry holds one live component per host under it, whichever plugin record or scope created that component. */
	readonly name: string
	/**
	 * Checks component identity at registration and lookup.
	 * @remarks
	 * The guard must be total and accept initialized identity when the constructor calls own, before listeners or DOM writes.
	 */
	readonly is: Guard<T>
	/** Creates a component through its kind context and originating registry; runs with no receiver. */
	readonly create: (
		element: HTMLElement,
		context: ComponentContext<T>,
		registry: VeneerRegistryInterface,
	) => T
	/**
	 * Decides whether a failure `create` throws in boot or a route waits for the host's next routed interaction; runs with no receiver. Default: every failure reaches the scope's error report.
	 * @remarks
	 * After any failure of `create`, the builder destroys only the component registered for that plugin and host when the failed call returned, before the decision callback; it leaves a pre-existing component and any registration the callback creates or installs untouched. A destroyed component stays unadopted and unreported even if its cleanup throws. If cleanup throws after an accepted failure while the component stays live, that cleanup error reaches the error report and the host stays adopted by that component; later routes execute on it. The next routed interaction on an unadopted host, or boot of a later scope over it, creates it again. The decision covers construction only: a failure in a route or boot `execute` reaches the error report whatever `defer` answers. An error `defer` throws reaches the error report in place of the construction failure.
	 * @param error - The value `create` threw.
	 * @returns True if the failure waits for the next routed interaction; false otherwise.
	 */
	readonly defer?: (error: unknown) => boolean
	/** Lists routes in dispatch order. Default: none. */
	readonly routes?: ReadonlyArray<PluginRouteInput<T>>
	/** Describes initialization after document load. Default: absent. */
	readonly boot?: PluginBootInput<T>
	/** Describes bubble-phase clearing after capture routes. Default: absent. */
	readonly dismiss?: PluginDismissInput<T>
}

/** Describes a bound route the engine dispatches. */
export interface PluginRouteInterface {
	/** Names the native event to route. */
	readonly event: string
	/** Selects the closest matching trigger. */
	readonly selector: string
	/** Resolves hosts, applies route conditions, and performs the handler. */
	readonly execute: (interaction: VeneerInteraction) => void
}

/** Describes bound boot work the engine runs over the root. */
export interface PluginBootInterface {
	/** Selects boot triggers under the root, including the root itself. */
	readonly selector: string
	/** Resolves hosts, creates or finds each component, and performs its boot handler. */
	readonly execute: (interaction: VeneerInteraction) => void
}

/** Identifies one kind of component in a registry. */
export interface ComponentKey<T extends ComponentContract> {
	/** Names the document-wide family key: the registry holds one live component per host under it, whichever plugin record or scope created that component. */
	readonly name: string
	/**
	 * Checks component identity at registration and lookup.
	 * @remarks
	 * The guard must be total and accept initialized identity when the constructor calls own, before listeners or DOM writes.
	 */
	readonly is: Guard<T>
}
/** Describes a built plugin that a scope routes and a registry keys. */
export interface PluginInterface<
	T extends ComponentContract = ComponentContract,
> extends ComponentKey<T> {
	/** Creates a component that registers with the supplied registry. */
	readonly create: (element: HTMLElement, registry: VeneerRegistryInterface) => T
	/** Lists bound routes in dispatch order. */
	readonly routes: readonly PluginRouteInterface[]
	/** Describes initialization after document load. Default: absent. */
	readonly boot?: PluginBootInterface
	/** Describes bubble-phase clearing after capture routes. Default: absent. */
	readonly dismiss?: PluginDismissInterface
}

/** Describes one component that a registry holds on a host. */
export interface VeneerRegistryEntry {
	/** Holds the registered component. */
	readonly component: ComponentContract
	/** Names the document of the registry that took the component in. */
	readonly document: Document
}

/** Describes document-wide lookup, component contexts, and factory settlement by plugin and host. */
export interface VeneerRegistryInterface {
	/**
	 * Returns a live component accepted by the plugin's guard, or undefined.
	 * @param key - Plugin key and implementation guard.
	 * @param element - Component host.
	 * @returns The accepted live component, or undefined.
	 */
	component<T extends ComponentContract>(key: ComponentKey<T>, element: HTMLElement): T | undefined
	/**
	 * Returns a context for components of the plugin's kind.
	 * @param key - Plugin key and implementation guard.
	 * @returns A context for lookup, ownership, and release.
	 */
	context<T extends ComponentContract>(key: ComponentKey<T>): ComponentContext<T>
	/**
	 * Retains a live component or replaces markup configuration when explicit options first arrive.
	 * @remarks
	 * Explicit options arriving first replace a markup-built incumbent whatever its creator: `settle` destroys the incumbent, the settling creator owns the replacement, and the incumbent leaves its creator through its own release.
	 * @param plugin - Plugin key and implementation guard.
	 * @param element - Component host.
	 * @param options - Explicit options; an empty record retains the live component.
	 * @param build - Constructs and registers a component when no configured component is retained.
	 * @returns The retained or constructed component.
	 */
	settle<T extends ComponentContract>(
		plugin: PluginInterface<T>,
		element: HTMLElement,
		options: object,
		build: (context: ComponentContext<T>) => NoInfer<T>,
	): T
}

/** Configures a boot scope at creation. */
export interface VeneerOptions {
	/** Lists exactly the plugins whose routes, boot entries, and clear entries the scope runs, in dispatch order; a later same-named entry replaces the earlier in place. Default: none. A scope with no plugin adds no listener, boots nothing, and reserves its root. */
	readonly plugins?: readonly PluginInterface[]
}

/** Configures optional initialization of tooltips or popovers at scope boot. */
export interface BootstrapTipPluginOptions {
	/** If `true`, the scope that lists the plugin creates a tip on every host its toggle selector matches when the scope boots, as Bootstrap's documented page script does; if `false`, a tip host stays inert until a factory call. Default: false. */
	readonly boot?: boolean
}

/** Configures a backdrop node and its mousedown callback. */
export interface BootstrapBackdropOptions {
	/** Names the append root. Default: document.body. */
	readonly root?: HTMLElement
	/** Names the backdrop class. Default: Bootstrap's modal-backdrop class. */
	readonly class?: string
	/** If true, applies fade and waits for transitions; if false, completes immediately. Default: false. */
	readonly animation?: boolean
	/** If true, creates a backdrop; if false, show and hide perform no DOM work. Default: true. */
	readonly enabled?: boolean
	/** Receives native mousedown on the backdrop. */
	readonly click?: (event: MouseEvent) => void
}

/** Describes a backdrop lifetime with abortable show and hide transitions. */
export interface BootstrapBackdropInterface {
	/** Names the created backdrop node; absent before the first show. */
	readonly element: HTMLElement | undefined
	/** If true, teardown ran and future operations do nothing; if false, the lifetime is live. */
	isDisposed(): boolean
	/** Appends and shows the backdrop, resolving after its transition or an abort. */
	show(): Promise<void>
	/** Hides and removes the backdrop, resolving after its transition or an abort. */
	hide(): Promise<void>
	/** Aborts pending work and removes the backdrop and its listener. */
	dispose(): void
}

/** Configures the initial focus of a Bootstrap focus trap. */
export interface BootstrapTrapOptions {
	/** If `true`, focuses the first visible enabled non-inert `[autofocus]` descendant, or the container when none qualifies; if `false`, leaves initial focus alone. Default: `true`. */
	readonly autofocus?: boolean
}

/** Describes the active document focus trap and its owned listeners. */
export interface BootstrapTrapInterface extends BootstrapComponentInterface {
	/** If true, this trap owns the document's focus wrapping, as the last activated trap whose container is connected; if false, it does not. */
	isActive(): boolean
	/** Activates wrapping and suspends the document's earlier traps until this one releases. */
	activate(): void
	/** Removes this trap's wrapping without destroying its lifetime. */
	deactivate(): void
}

/** Describes a reference-counted body scroll lock for one document. */
export interface BootstrapLockInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** If true, this lifetime holds a document lock; if false, it holds none. */
	isActive(): boolean
	/** Reports the shared measured scrollbar width while locked, or the current width while unlocked. */
	readonly width: number
	/** If true, teardown ran and future acquisitions do nothing; if false, the lifetime is live. */
	isDisposed(): boolean
	/** Acquires the shared lock, measuring and compensating only on the first acquisition. */
	acquire(): void
	/** Releases this acquisition's holds, restoring each slot after its last hold owner releases it; removes the shared lock record after the last lock owner releases. */
	release(): void
	/** Releases this acquisition and ends the lifetime. */
	dispose(): void
}

/** Configures how an open layer answers a close request of the platform. */
export interface BootstrapCloserOptions {
	/** Answers one close request while the layer is the last opened in its document. The layer closes, or refuses and stays open. */
	readonly request: () => void
}

/**
 * Describes the part of the browser's `CloseWatcher` a layer calls.
 * @remarks The DOM library of TypeScript 6 does not declare `CloseWatcher`. Its `cancel` event asks, and its `close` event ends it.
 */
export interface CloseRequestWatcher extends EventTarget {
	/** Sends the watcher a close request, which a `cancel` listener can refuse. */
	readonly requestClose: () => void
	/** Ends the watcher without either event. */
	readonly destroy: () => void
}

/** Describes the watch an open layer keeps on the close requests of the platform. */
export interface BootstrapCloserInterface extends BootstrapComponentInterface {
	/** If `true`, the layer counts among its document's open layers; if `false`, it does not. */
	isActive(): boolean
	/** Returns the browser's `CloseWatcher` while the layer is open; absent while it is closed, and in a browser that has none. Its `requestClose()` sends the request that the Back gesture of a phone sends. */
	readonly watcher: CloseRequestWatcher | undefined
	/** Counts the layer as the last opened of its document and starts its watch. */
	acquire(): void
	/** Ends the watch, so the next close request goes to the layer opened before this one. */
	release(): void
	/**
	 * Answers one Escape for this layer, so the same key closes no second layer.
	 * @param event - Keydown that reached the layer.
	 * @param answer - Function that closes the layer or tells why it stays; it does not run for a key another layer answers.
	 */
	claim(event: Event, answer: () => void): void
}

/**
 * Describes a Trusted Types policy that writes a string of markup.
 * @remarks The type of the returned value follows TypeScript's DOM library, which types every markup sink as a string.
 */
export interface TrustedMarkupPolicy {
	/**
	 * Returns the value a markup sink of the policy's window accepts.
	 * @param html - Markup to write.
	 */
	readonly createHTML: (html: string) => string
}

/** Describes the part of the browser's `trustedTypes` object that creates a markup policy. */
export interface TrustedMarkupFactory {
	/**
	 * Creates a policy, or throws where the page's `trusted-types` directive refuses its name.
	 * @param name - Name the directive reads.
	 * @param rules - Function that turns a string into the markup the policy vouches for.
	 */
	readonly createPolicy: (name: string, rules: TrustedMarkupPolicy) => TrustedMarkupPolicy
}

/** Describes the Trusted Types policy that Veneer's markup writes share in one window. */
export interface VeneerMarkupPolicyInterface {
	/** Names the policy, as the `trusted-types` directive of a page lists it. */
	readonly name: string
	/**
	 * Returns the value a markup sink of the window accepts: trusted markup where the window has `trustedTypes`, and the string itself elsewhere.
	 * @param html - Markup to write.
	 * @throws Thrown when the page's `trusted-types` directive refuses the policy: `VeneerError` with code `TIP_OPTIONS`.
	 */
	trust(html: string): string
}

/** Acquires counted holds on one shape of single-valued DOM slot. */
export interface VeneerHoldShapeInterface {
	/**
	 * Retains a slot without changing its live value.
	 * @param element - Element carrying the slot.
	 * @param name - Attribute, class token, or CSS property selected by this group.
	 * @remarks
	 * Acquire the owner's whole known footprint before its first write, including
	 * absent-only writes. Repeated acquisition by the same owner does nothing. The attributes
	 * group folds ASCII case in a name for an element in the HTML namespace whose document's
	 * `contentType` is `text/html`; every other name keeps its case.
	 */
	acquire(element: HTMLElement, name: string): void
}

/** Retains single-valued DOM slots until their last owner releases them. */
export interface VeneerHoldInterface {
	/** Retains attribute values, distinguishing an absent attribute from an empty one. */
	readonly attributes: VeneerHoldShapeInterface
	/** Retains individual class tokens without retaining the whole class attribute. */
	readonly classes: VeneerHoldShapeInterface
	/** Retains inline properties together with their priorities. */
	readonly styles: VeneerHoldShapeInterface
	/**
	 * Releases this owner's holds in acquisition order, restoring only slots with no remaining owner.
	 * @remarks
	 * A repeated release does nothing. Acquisition after release records again.
	 * List slots such as aria-describedby and anchor-name stay outside this store.
	 */
	release(): void
}

/** Holds `data-vn-tone` values for one owner until it releases them, keeping the authored tone across overlapping owners. */
export interface VeneerToneHoldInterface {
	/**
	 * Holds a tone on an element for this owner and writes `data-vn-tone` where it differs.
	 * @param element - Element that carries `data-vn-tone`.
	 * @param tone - Theme-color key to hold on the element.
	 * @remarks
	 * A second acquisition by the same owner on the same element replaces its held tone and moves its hold to the top.
	 */
	acquire(element: HTMLElement, tone: VeneerTone): void
	/**
	 * Ends every hold of this owner, restoring the top hold that is left or the authored tone where the keeper's last write still stands.
	 * @remarks
	 * A value written by the page ends every hold on that element without writing. A repeated release does nothing.
	 */
	release(): void
}

/** Carries a slot's recorded value and its live owners. */
export interface VeneerHoldEntry<V> {
	/** Carries the value preceding the first acquisition. */
	readonly original: V
	/** Lists the owners retaining the slot. */
	readonly owners: ReadonlySet<VeneerHoldInterface>
}

/** Carries an inline property's recorded value and priority. */
export interface VeneerHoldStyle {
	/** Carries the inline value, empty when absent. */
	readonly value: string
	/** Carries the inline priority. */
	readonly priority: string
}

/** Groups the held slots on one element by their shape. */
export interface VeneerHoldGroup {
	/** Maps attribute names to their held values. */
	readonly attributes: ReadonlyMap<string, VeneerHoldEntry<string | undefined>>
	/** Maps class tokens to their held membership. */
	readonly classes: ReadonlyMap<string, VeneerHoldEntry<boolean>>
	/** Maps inline property names to their held declarations. */
	readonly styles: ReadonlyMap<string, VeneerHoldEntry<VeneerHoldStyle>>
}

/** Names an owner's acquisition for ordered release. */
export interface VeneerHoldRecord {
	/** Names the element carrying the slot. */
	readonly element: HTMLElement
	/** Selects the slot map. */
	readonly shape: keyof VeneerHoldGroup
	/** Names the slot within its map. */
	readonly name: string
}

/** Names a compensated scroll-lock property without retaining its original value. */
export interface BootstrapLockTarget {
	/** Names the compensated node. */
	readonly element: HTMLElement
	/** Names the CSS property. */
	readonly property: string
}

/** Carries the shared document compensation and the lifetimes holding it. */
export interface BootstrapLockEntry {
	/** Reports the scrollbar width measured by the first owner. */
	readonly width: number
	/** Lists the lifetimes holding the lock. */
	readonly owners: ReadonlySet<BootstrapLockInterface>
	/** Lists the first owner's compensation footprint in write order. */
	readonly targets: readonly BootstrapLockTarget[]
}

/** Configures the markup a tip renders. */
export interface BootstrapTipRenderOptions extends BootstrapTipSanitizeOptions {
	/** Supplies the root markup. */
	readonly template: string
	/** Maps selectors to text or elements; a falsy value removes its slot. */
	readonly content: Readonly<Record<string, string | Element | null>>
	/** If true, inserts sanitized HTML and moves elements; if false, inserts text. Default: false. */
	readonly html?: boolean
	/** Lists space-separated classes added to the root. Default: absent. */
	readonly customClass?: string
}

/**
 * Exposes the resolved placement and the lifetime of an anchored floating element.
 * @example
 * placement.update()
 * placement.dispose()
 */
export interface BootstrapPlacementInterface {
	/** Reports the resolved physical placement after layout; absent before resolution and after destruction. */
	readonly placement: PopperPlacement | undefined
	/** Requests one coalesced correction after the next frame resolves anchor scroll snapshots. */
	update(): void
	/** Restores owned styles and attributes and releases pending frames, tasks, listeners, and observers. */
	dispose(): void
}

/**
 * Configures ordinary-layer anchor positioning for a visible floating element.
 * @remarks
 * The caller must connect the reference and visible floating element to the same document;
 * construction does not validate those obligations. A measurement returns without positioning
 * while either element is disconnected. Construction opens the placement lifetime; update
 * requests another measurement. The owner supplies the requested
 * physical placement after projecting Bootstrap's parent classes, responsive alignment, and RTL.
 * @example
 * const options: BootstrapPlacementOptions = { reference: trigger, element: menu, placement: 'bottom-start' }
 */
export interface BootstrapPlacementOptions {
	/** Names the connected reference whose border box anchors the floating element. */
	readonly reference: HTMLElement
	/** Names the connected, visible floating element. */
	readonly element: HTMLElement
	/** Names the floating element's arrow, when present. Default: absent. */
	readonly arrow?: HTMLElement
	/** Requests a physical side and optional alignment. Default: bottom. */
	readonly placement?: PopperPlacement
	/** Lists fallback placements in precedence order. Default: the opposite placement and its alignment alternatives. */
	readonly fallback?: readonly PopperPlacement[]
	/** Names the overflow boundary: an element, `'clippingParents'`, or `'viewport'`; another string names the document. Default: `'clippingParents'`. */
	readonly boundary?: string | Element
	/** Sets the least distance in CSS pixels to each boundary edge, for the flip and the shift; a modifier list in `config` replaces it. Default: `0`. */
	readonly padding?: number
	/** Sets the `[skidding, distance]` pair in CSS pixels, or computes it for each placement considered. Default: `[0, 0]`. */
	readonly offset?: readonly [number, number] | BootstrapOffsetHandler
	/** Supplies the placement, offset, flip, and preventOverflow overrides. Default: absent. */
	readonly config?: PopperInput
}

/** Describes physical inset values in CSS pixels. */
export interface BootstrapPlacementInset {
	/** Sets the top inset in CSS pixels. */
	readonly top: number
	/** Sets the right inset in CSS pixels. */
	readonly right: number
	/** Sets the bottom inset in CSS pixels. */
	readonly bottom: number
	/** Sets the left inset in CSS pixels. */
	readonly left: number
}

/** Describes narrowed overflow checks shared by flip and tether correction. */
export interface BootstrapPlacementOverflowOptions {
	/** If true, applies the overflow check; if false, skips it. */
	readonly enabled: boolean
	/** If true, checks the main axis; if false, skips it. */
	readonly main: boolean
	/** If true, checks the alternate axis; if false, skips it. */
	readonly alternate: boolean
	/** Selects the clipping boundary. */
	readonly boundary: Element | 'clippingParents' | 'viewport' | 'document'
	/** Selects the root clipping rectangle. */
	readonly root: 'viewport' | 'document'
	/** If true, checks reference clipping; if false, checks floating clipping. */
	readonly reference: boolean
	/** Sets the inset from each boundary edge. */
	readonly padding: BootstrapPlacementInset
}

/** Carries the narrowed Popper subset consumed by the anchor mechanism. */
export interface BootstrapPlacementResolvedOptions {
	/** Requests the floating side and alignment. */
	readonly placement: PopperPlacement
	/** Lists fallbacks in preference order. */
	readonly fallback: readonly PopperPlacement[]
	/** Sets the `[skidding, distance]` pair in CSS pixels, or computes it for each placement considered; a modifier's function can return any value. */
	readonly offset:
		| readonly [number, number]
		| ((...input: Parameters<BootstrapOffsetHandler>) => unknown)
	/** Configures the flip boundary checks. */
	readonly flip: BootstrapPlacementOverflowOptions
	/** Configures the position correction checks. */
	readonly overflow: BootstrapPlacementOverflowOptions
	/** If true, permits alignment flips; if false, retains alignment. */
	readonly variations: boolean
	/** Lists placements available to automatic selection. */
	readonly allowed: readonly PopperPlacement[]
	/** If true, tethers the floating box; if false, permits detachment. */
	readonly tether: boolean
	/** Sets main and alternate tether offsets in CSS pixels. */
	readonly shift: { readonly main: number; readonly alternate: number }
	/** If true, positions the arrow; if false, leaves its position alone. */
	readonly arrow: boolean
}

/** Describes a fallback value and the constructed rules it references. */
export interface BootstrapPlacementFallback {
	/** Carries the position-try-fallbacks declaration value. */
	readonly value: string
	/** Lists the constructed CSS rules referenced by the value. */
	readonly rules: readonly string[]
}

/** Carries one inline declaration restored when an anchor lifetime ends. */
export interface BootstrapPlacementSnapshot {
	/** Names the element whose declaration is saved. */
	readonly element: HTMLElement
	/** Names the saved CSS property. */
	readonly property: string
	/** Carries the original inline value. */
	readonly value: string
	/** Carries the original declaration priority. */
	readonly priority: string
}

/**
 * Configures callbacks for Bootstrap's horizontal touch and pen gesture recognizer.
 * @remarks
 * A displacement greater than 40 CSS pixels invokes its physical direction callback before
 * the end callback on `pointerup`, as Bootstrap 5.3.8 `util/swipe.js:82-134` specifies. The
 * displacement runs from the `pointerdown` of the same touch or pen pointer: a second finger starts
 * no gesture while the first is held, a primary press replaces a start whose release never arrived,
 * and `pointercancel` drops the start and finishes no gesture. Every other release, a mouse release
 * included, invokes only the end callback.
 * @example
 * const options: BootstrapSwipeOptions = { left: () => carousel.next() }
 */
export interface BootstrapSwipeOptions {
	/** Receives a swipe toward the physical left. Default: absent. */
	readonly left?: () => void
	/** Receives a swipe toward the physical right. Default: absent. */
	readonly right?: () => void
	/** Receives each pointer release after direction recognition. Default: absent. */
	readonly end?: () => void
}

/**
 * Describes a touch-capable host's horizontal gesture lifetime.
 * @remarks
 * Construction binds `pointerdown`, `pointerup`, and `pointercancel` only when the host document
 * exposes touch support; `pointercancel` invokes no callback.
 * `dispose` removes owned listeners and the
 * pointer-event class when this lifetime added it.
 * @example
 * function releaseSwipe(swipe: BootstrapSwipeInterface): void { swipe.dispose() }
 */
export interface BootstrapSwipeInterface extends BootstrapComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Removes the owned gesture listeners and the pointer-event class this lifetime added. */
	dispose(): void
}

/**
 * Names the clipboard type a copy writes beside the plain text.
 * @example
 * const format: VeneerCopierFormat = 'text/html'
 */
export type VeneerCopierFormat = 'text/html' | 'image/png' | 'image/svg+xml'

/** Describes a host whose text can be copied to the clipboard. */
export interface VeneerCopierInterface extends VeneerComponentInterface {
	/** Returns the format that the newest settled copy wrote beside the plain text, and undefined before a copy, after a failure, and after a copy that wrote the plain text alone. It settles before the result event. */
	readonly format: VeneerCopierFormat | undefined
	/** Returns a fresh snapshot of error feedback outputs and their restoration owners. Empty before error feedback and after cleanup; the parent owns the live values and releases them when feedback clears or the parent is destroyed. */
	readonly alerts: ReadonlyMap<HTMLOutputElement, VeneerHoldInterface>
	/** Returns a fresh snapshot of result feedback buttons, success or failure, and their restoration owners. Empty before result feedback and after restoration; the parent owns the live values and releases them on restoration or destruction. */
	readonly buttons: ReadonlyMap<HTMLButtonElement, VeneerHoldInterface>
	/** Copies the current host text after a cancelable notification and reports the settled write. */
	copy(trigger?: HTMLButtonElement): Promise<void>
}

/** Maps copy notifications to their payloads. */
export interface VeneerCopierEventMap {
	/** Carries the text before the write; cancelable, and preventing the event cancels the operation. */
	readonly copy: CustomEvent<{ readonly text: string }>
	/** Not cancelable. Carries the attempted text, the `format` only where it was written beside that text, and, only on failure, the platform rejection or the controller's `NotAllowedError`, `NotSupportedError`, or `UnknownError` DOMException. */
	readonly result: CustomEvent<{
		readonly text: string
		readonly format?: VeneerCopierFormat
		readonly error?: DOMException
	}>
}

/**
 * Configures the initial copy and result hooks.
 * @remarks
 * After a successful write, each copy button shows the success wording as its label, trades its
 * theme variant class for the success class of the same fill, and carries `data-vn-copier-copied` for
 * `duration` milliseconds before its resting label and paint return. After a failed write, the
 * same buttons show the `failure` word as their label, trade the theme variant class for the danger
 * class of the same fill, and carry `data-vn-copier-failed` for the same `duration`, beside the alert the
 * output writes. A button that wears a role other than `button`, such as a palette option, keeps
 * its label and paint.
 */
export interface VeneerCopierOptions {
	/** Describes success or a platform failure in the output; the success wording also labels the button. Default: `describeCopierResult`. */
	readonly describe?: (error: DOMException | undefined) => string
	/** Keeps the result label, its paint, and its state attribute on the button for this duration in milliseconds. Default: 2000; zero or a value that is not finite turns the success and failure feedback off. */
	readonly duration?: number
	/** Labels the button while it reports a failed write. Default: `'Failed'`. */
	readonly failure?: string
	/** Names the clipboard type written beside the plain text: `text/html` writes the sanitized markup of the host, `image/png` draws its `img`, and `image/svg+xml` writes its inline `svg`. A type the browser refuses, or one the host holds nothing for, leaves the plain text alone. The host's `data-vn-copier-format` sets it, and this option overrides the attribute. Default: none, which writes plain text. */
	readonly format?: VeneerCopierFormat
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerCopierEventMap>
}

/**
 * Maps a button's resting variant class to the classes of the same fill it wears while a write runs, succeeds, or fails.
 * @example
 * const paint: VeneerCopierPaint = { rest: 'btn-outline-primary', wait: 'btn-outline-secondary', copied: 'btn-outline-success', failed: 'btn-outline-danger' }
 */
export interface VeneerCopierPaint {
	/** Names the resting variant class. */
	readonly rest: string
	/** Names the secondary class the button wears while a slow write runs. */
	readonly wait: string
	/** Names the success class the button wears while it reports success. */
	readonly copied: string
	/** Names the danger class the button wears while it reports a failed write. */
	readonly failed: string
}

/**
 * Describes a button whose action waits for a second press.
 * @remarks
 * The first press arms the button: it shows a warning icon and the confirmation label in its own
 * colors, at no less than its resting width, and holds back every listener, route, and native
 * activation of that press. A second press within the window disarms the button and lets that
 * press act. A press that belongs to a multi-click run, such as the second click of a double
 * click, is held back without acting. Escape, focus leaving the button, and the window's end
 * disarm it without acting. Arming moves focus to the button, so Escape and focus leaving reach
 * it after a pointer press that did not focus it. The armed word becomes the accessible name of a
 * host named by its content, `aria-label`, or `aria-labelledby`, and the resting name returns on
 * disarm. Under the `kept` option the button keeps its content, accessible name, and width while
 * armed, trades a known button variant class for `btn-danger` (or adds `btn-danger` on a `.btn`
 * without one), writes any non-empty sentence from `describe` into each `output[for]` naming the
 * button, and sets `data-vn-tone="warning"` on each output's nearest toned ancestor-or-self,
 * restoring each on disarm where it still holds the engine's write, before `disarm` and the
 * confirming press's handlers run. Under the `guarded` option a host that dismisses a modal or
 * offcanvas refuses every other close route on that surface while `when` admits and arms itself,
 * letting its own armed press pass and never holding when disabled or hidden. The `when` option
 * decides per press whether a resting press arms the button; a press it declines acts at once, and
 * one that throws holds the press back and rethrows.
 * @example
 * function readConfirmation(confirm: VeneerConfirmInterface): boolean { return confirm.armed }
 */
export interface VeneerConfirmInterface extends VeneerComponentInterface {
	/** Returns the armed restoration owner, absent while unarmed and after disarm or destruction. The parent owns its lifetime; each arming creates a replacement without reading this property allocating one. */
	readonly hold: VeneerHoldInterface | undefined
	/** Returns the gated button. */
	readonly element: HTMLButtonElement
	/** Reports whether the button waits for its second press. */
	readonly armed: boolean
	/** Gates one click or Escape key press that reaches the button; an event the gate already read passes untouched. */
	receive(event: Event): void
}

/** Maps confirmation transitions to their notifications. */
export interface VeneerConfirmEventMap {
	/** Not cancelable. Reports that the button is armed and waits for the second press. */
	readonly arm: CustomEvent<Record<string, never>>
	/** Not cancelable. Reports that the button rests again, before a confirming press acts or without one. */
	readonly disarm: CustomEvent<Record<string, never>>
}

/** Configures the confirmation label, its window, the initial hooks, and which presses arm. */
export interface VeneerConfirmOptions {
	/** Words the armed label for the button, or under `kept` the sentence of each `output` whose `for` names the button. Default: `Confirm`, and no sentence under `kept`. */
	readonly describe?: (button: HTMLButtonElement) => string
	/** Keeps the button armed for this duration in milliseconds. Default: 5000; zero or a value that is not finite keeps it armed until Escape, focus leaving, or the second press. */
	readonly duration?: number
	/** If `true`, any other route that asks to close the modal or offcanvas the button dismisses is refused and arms the button while `when` admits; if `false`, the surface closes at once. Default: the presence of `data-vn-confirm-guarded`, or `false`. */
	readonly guarded?: boolean
	/** Keeps the button's resting content and accessible name while armed, and shows the armed state in the `btn-danger` variant. Default: the presence of `data-vn-confirm-kept`, or `false`, which shows the warning glyph and the armed word. */
	readonly kept?: boolean
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerConfirmEventMap>
	/** Reports whether a press of the resting button arms it. Default: every press arms. */
	readonly when?: (button: HTMLButtonElement) => boolean
}

/**
 * Carries what one armed confirmation button gives back when it disarms.
 * @example
 * function release(gate: VeneerConfirmGate): void { gate.hold.release() }
 */
export interface VeneerConfirmGate {
	/** Restores the attributes the armed button wears. */
	readonly hold: VeneerHoldInterface
	/** Carries the resting child nodes the armed word replaced; empty under the `kept` option. */
	readonly rest: readonly Node[]
	/** Ends the window of the second press; absent when the window has no end. */
	readonly timer: ReturnType<typeof setTimeout> | undefined
	/** Carries the resting variant class traded for `btn-danger`, or an absent rest when `btn-danger` was added alone; absent when no class changed. */
	readonly paint?: { readonly rest: string | undefined }
	/** Lists the matching `output[for]` elements written under the `kept` option. */
	readonly outputs: readonly HTMLOutputElement[]
}

/** Describes a scroller whose end sentinel anchors appended and streaming content. */
export interface VeneerFollowInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Reports the committed anchored state, settled on the first animation frame, on `scrollend`, when the end sentinel enters or leaves the view of a rendered host, and by `jump()` on a settled scroller. Before the first frame it reads the authored `data-vn-anchored` presence; external marker writes do not change the committed state. */
	readonly anchored: boolean
	/** Scrolls to the end sentinel and focuses the log before hiding its Jump controls. */
	jump(): void
}

/** Maps settled scroll transitions to their notifications. */
export interface VeneerFollowEventMap {
	/** Not cancelable. Reports arrival at the end. */
	readonly follow: CustomEvent<Record<string, never>>
	/** Not cancelable. Reports departure from the end. */
	readonly leave: CustomEvent<Record<string, never>>
}

/** Configures hooks for a following scroller. */
export interface VeneerFollowOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerFollowEventMap>
}

/** Describes a part over the page whose rendered height, plus its computed top when it is fixed or sticky, the root's sticky size carries. */
export interface VeneerStickyInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after destruction; it restores the root's sticky size. */
	readonly hold: VeneerHoldInterface
	/** Reports the size in CSS pixels last written as the root's sticky size, measured at construction and on each size change; destruction keeps the last reading. */
	readonly size: number
}

/** Supplies ordered item geometry and a pointer for slot resolution. */
export interface VeneerDragSlotInput {
	/** Supplies item rectangles in DOM order, including every source member. */
	readonly boxes: ReadonlyArray<{
		readonly top: number
		readonly left: number
		readonly width: number
		readonly height: number
	}>
	/** Supplies viewport coordinates in the rectangles' coordinate space. */
	readonly point: { readonly x: number; readonly y: number }
	/** Describes the physical axis and whether DOM order runs backward along it. */
	readonly axis: { readonly horizontal: boolean; readonly reversed: boolean }
	/** Identifies unique source indexes in the rectangles; an empty collection crosses hosts. */
	readonly sources: readonly number[]
}

/** Describes an insertion among the remaining items and its adjacent physical edge. */
export interface VeneerDragSlotResult {
	/** Gives the insertion index after removing every source member. */
	readonly index: number
	/** Names the next item's leading edge, or the trailing edge of the item before the slot at the end of the list or, in grid geometry, of a rendered row. */
	readonly edge: 'top' | 'right' | 'bottom' | 'left'
}

/** Names a sortable host's slot geometry: one axis, or rendered rows that wrap. */
export type VeneerDragLayout = 'linear' | 'grid'

/** Supplies ordered item geometry, a pointer, and the inline direction for wrapped-grid slot resolution. */
export interface VeneerDragGridSlotInput {
	/** Supplies item rectangles in DOM order, including every source member. */
	readonly boxes: VeneerDragSlotInput['boxes']
	/** Supplies viewport coordinates in the rectangles' coordinate space. */
	readonly point: VeneerDragSlotInput['point']
	/** Reports whether DOM order runs right to left along each rendered row, as on an RTL host. */
	readonly reversed: boolean
	/** Identifies unique source indexes in the rectangles; an empty collection crosses hosts. */
	readonly sources: readonly number[]
}

/** Supplies ordered item geometry, the anchor, and a direction for one row step in a wrapped grid. */
export interface VeneerDragStepInput {
	/** Supplies item rectangles in DOM order, including every source member. */
	readonly boxes: VeneerDragSlotInput['boxes']
	/** Identifies the anchor's index in the rectangles. */
	readonly anchor: number
	/** If `true`, steps to a rendered row after the anchor's; if `false`, to a row before it. */
	readonly forward: boolean
	/** Identifies unique source indexes in the rectangles; a step never lands on one. */
	readonly sources: readonly number[]
}

/** Supplies a scroll container's visible rectangle and a pointer for auto-scroll. */
export interface VeneerDragScrollInput {
	/** Supplies the container's visible rectangle in viewport coordinates. */
	readonly box: VeneerDragSlotInput['boxes'][number]
	/** Supplies the pointer in the rectangle's coordinate space. */
	readonly point: VeneerDragSlotInput['point']
}

/** Describes one auto-scroll step in CSS pixels along each physical axis. */
export interface VeneerDragScrollResult {
	/** Gives the horizontal step; a negative step scrolls toward the left edge. */
	readonly x: number
	/** Gives the vertical step; a negative step scrolls toward the top edge. */
	readonly y: number
}

/** Describes a list controller that receives native pointer and keyboard input. */
export interface VeneerDragInterface extends VeneerComponentInterface {
	/**
	 * Reports the slot geometry the controller resolved at construction.
	 * @remarks
	 * A composer that must refuse a grid host, such as a structural reorder policy, reads it through the registry.
	 */
	readonly layout: VeneerDragLayout
	/** Routes native input for a direct child or drag target input for the host. */
	receive(event: Event, item: HTMLElement): void
	/**
	 * Ends an outstanding drag without requesting another member move.
	 * @param native - If `true`, leaves a touch or pen session active, including the over state and insertion edge that another host's touch or pen session holds on this host; if `false`, ends either session and clears that state. Default: `false`.
	 */
	abort(native?: boolean): void
	/**
	 * Recomputes each served command button's availability from the current population and selection.
	 * @remarks
	 * It does nothing while `limited` is off. It never calls `commit`, emits no event, and constructs no peer. A caller that manages selection calls it after each selection change.
	 */
	refresh(): void
}

/**
 * Maps sortable-list notifications to their payloads.
 * @remarks
 * Each eligible keyboard or command attempt is its own gesture. An attempt with nowhere to go
 * emits nothing. A prevented `start` emits nothing further. An admitted step emits one `move`,
 * unless a `refuse` handler refuses it, and one `end`; destruction during the step suppresses `end`.
 */
export interface VeneerDragEventMap {
	/** Carries the anchor and ordered members before a grab or a keyboard or command step; cancelable, and prevention refuses that grab or step. */
	readonly start: CustomEvent<{
		readonly anchor: HTMLElement
		readonly members: readonly HTMLElement[]
	}>
	/** Carries the source host, original member indexes, and target slot before a move; cancelable, and prevention withholds controller movement and commit. */
	readonly move: CustomEvent<{
		readonly anchor: HTMLElement
		readonly members: readonly HTMLElement[]
		readonly source: HTMLElement
		readonly from: readonly number[]
		readonly to: number
		readonly by: 'pointer' | 'keyboard' | 'command'
	}>
	/** Not cancelable. Carries frozen membership, the verified terminal result, and the refusal sentence when another host refused the last step. */
	readonly end: CustomEvent<{
		readonly anchor: HTMLElement
		readonly members: readonly HTMLElement[]
		readonly outcome: VeneerDragOutcome
		readonly reason: string | undefined
	}>
}

/** Names the verified terminal state of an admitted drag. */
export type VeneerDragOutcome = 'moved' | 'unchanged' | 'interrupted'

/** Resolves the source host's selected direct children at session preparation. */
export type VeneerDragSelectionHandler = (source: HTMLElement) => readonly HTMLElement[]

/** Describes members that a drag, a key, or a command brings to another host of their group. */
export interface VeneerDragTransfer {
	/** Identifies the grabbed child independently of the first selected member. */
	readonly anchor: HTMLElement
	/** Lists members in original source DOM order. */
	readonly members: readonly HTMLElement[]
	/** Identifies the host that holds the members. */
	readonly source: HTMLElement
	/** Identifies the host that is asked to take the members. */
	readonly target: HTMLElement
}

/** Returns the sentence that says why a host refuses the members, or undefined to admit them. */
export type VeneerDragRefuseHandler = (transfer: VeneerDragTransfer) => string | undefined

/** Captures immutable source membership before admission. */
export interface VeneerDragSession {
	/** Identifies the grabbed child independently of the first selected member. */
	readonly anchor: HTMLElement
	/** Lists members in original source DOM order. */
	readonly members: readonly HTMLElement[]
	/** Lists each member's original zero-based source index. */
	readonly from: readonly number[]
	/** Lists every original source child for freshness checks. */
	readonly children: readonly Element[]
	/** Lists every original source key under model ownership; remains undefined under DOM ownership. */
	readonly keys: readonly string[] | undefined
	/** Holds the active element at preparation for focus restoration. */
	readonly focus: Element | undefined
}

/** Describes one proposed move of ordered stable-keyed members between model-owned lists. */
export interface VeneerDragProposal {
	/** Names the grabbed member's nonempty data-vn-key, unique across the participating lists. */
	readonly anchor: string
	/** Names the members in their original source order. */
	readonly keys: readonly string[]
	/** Identifies the host that contains the members before the move. */
	readonly source: HTMLElement
	/** Identifies the host that will contain the members. */
	readonly target: HTMLElement
	/** Names the following item in the target, or undefined when appending. */
	readonly before: string | undefined
	/** Lists the members' original zero-based source positions. */
	readonly from: readonly number[]
	/** Gives the proposed zero-based target position after removing all members. */
	readonly to: number
	/** Names the input that proposed the move. */
	readonly by: VeneerDragEventMap['move']['detail']['by']
}

/** Commits a proposal synchronously and returns true after rendering the accepted keyed order. */
export type VeneerDragCommitHandler = (proposal: VeneerDragProposal) => boolean

/**
 * Configures sortable-list ownership and initial hooks.
 * @remarks
 * Each eligible keyboard or command attempt is its own gesture. An attempt with nowhere to go
 * emits nothing. A prevented `start` emits nothing further. An admitted step emits one `move`,
 * unless a `refuse` handler refuses it, and one `end`; destruction during the step suppresses `end`.
 */
export interface VeneerDragOptions {
	/** Supplies the output name and move sentences. Default: `describeDragMove`. */
	readonly describe?: VeneerDragDescribeHandler
	/** Resolves source selection at session preparation. Default: the anchor alone. */
	readonly selection?: VeneerDragSelectionHandler
	/**
	 * Refuses members that arrive from another host of the group. Default: every host admits them.
	 * @remarks
	 * The host that the members would enter asks its own handler, on each move of a drag over it, before a drop, a crossing key, or a transfer command moves them, and whenever availability under `limited` recomputes; a move inside one host asks nothing. While refused members are over the host, it carries `data-vn-over` with the `drag-danger` class in place of its own `drag-KEY` class and shows no insertion line. A refused step emits no `move`, leaves both orders, ends as `unchanged` with that sentence as `reason`, and shows the returned sentence under the host until the next press, key, or drag on either list. Availability under `limited` asks the handler with the same frozen transfer as often as it needs to, disabling a refused command button while writing no word and no drag paint. The handler reads and writes nothing.
	 */
	readonly refuse?: VeneerDragRefuseHandler
	/**
	 * Owns model mutation and synchronous rendering after an unprevented move. Default: DOM ownership.
	 * @remarks
	 * All model-owned peers share this callback and use unique nonempty data-vn-key values on direct
	 * children. A false return refuses the move. A true return succeeds only when both lists render
	 * the proposed keyed order. The controller never rolls back application-owned changes.
	 */
	readonly commit?: VeneerDragCommitHandler
	/**
	 * If `true`, disables each served command button whose step would move nothing or whose transfer `refuse` declines, and enables the rest; if `false`, writes no button. Default: `false`.
	 * @remarks
	 * The host's `data-vn-limited` attribute turns it on. A served button is a `button[command][commandfor]` with one of the six sortable commands in a row the host holds. Availability recomputes at construction, when the host mounts, after each verified move on every participating host that has it on, and on `refresh()`. A button keeps the `disabled` state it had when a host first served it, once per document, and teardown restores that state, as does a host without availability that receives the row by a verified move.
	 */
	readonly limited?: boolean
	/**
	 * Selects the slot geometry: `'linear'` resolves one axis, and `'grid'` resolves rendered rows that wrap. Default: `'linear'`.
	 * @remarks
	 * The host's `data-vn-layout` attribute, with the value `linear` or `grid`, sets it; another value sets nothing. Under `'grid'`, a pointer slot takes the rendered row whose center is nearest the pointer and inserts before the first item in it whose center lies at or past the pointer along the host's inline direction. Alt+ArrowLeft and Alt+ArrowRight step one item in DOM order, mirrored on an RTL host, and Alt+ArrowUp and Alt+ArrowDown take the place of the unselected item whose center is nearest the anchor's in the nearest rendered row above or below that holds one. No Alt key crosses hosts under `'grid'`. Item rectangles are measured at each slot and step. Command buttons keep DOM order.
	 */
	readonly layout?: VeneerDragLayout
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerDragEventMap>
}

/** Describes the accepted move, or the output's name when absent. */
export type VeneerDragDescribeHandler = (move?: VeneerDragNotice) => string

/** Carries the position and destination of an accepted move. */
export interface VeneerDragNotice {
	/** Counts moved members. */
	readonly count: number
	/** Names the first member's one-based destination position. */
	readonly position: number
	/** Counts all members in the destination. */
	readonly total: number
	/** Names a different destination list, or carries empty text for the same list. */
	readonly label: string
}

/** Names the live channel of a toast. */
export type VeneerToasterSeverity = 'status' | 'alert'

/** Names where a pushed toast stands among the stack's toasts: `ascending` puts the oldest first, `descending` the newest. */
export type VeneerToasterOrder = 'ascending' | 'descending'

/** Names what released a toast: its timer, a dismiss control or a caller's `hide`, the Escape key, a sideways swipe, or `clear`. */
export type VeneerToasterReason = 'delay' | 'dismiss' | 'escape' | 'swipe' | 'clear'

/** Supplies text, a template name, an identity, and an optional dismissal policy for a template clone. */
export interface VeneerToasterInput {
	/** Supplies plain text for the template's `data-vn-toast-text` slot. */
	readonly text: string
	/** Supplies plain text for the template's `data-vn-toast-title` slot; a template without that slot shows no title. Default: the template's own title. */
	readonly title?: string
	/** Names the direct `template[data-vn-toast="NAME"]` to clone. Default: the host's first template. */
	readonly template?: string
	/** Opts into automatic dismissal after this finite nonnegative duration in milliseconds. */
	readonly delay?: number
	/** If true, puts the toast on the timer; if false, keeps it until it is dismissed, whatever `delay` says. Default: the policy of the template, the severity, and the controls. */
	readonly autohide?: boolean
	/** Selects the live channel. Default: status. */
	readonly severity?: VeneerToasterSeverity
	/** If true, suppresses announcement; if false, announces through the severity channel. Default: false. */
	readonly silent?: boolean
	/** Identifies the toast. A push whose key matches a toast that shows or waits rewrites that toast instead of adding one. Default: no identity. */
	readonly key?: string
}

/** Maps stack admission and completed dismissal to host events. */
export interface VeneerToasterEventMap {
	/** Cancelable. Proposes toast admission before showing; prevention refuses admission. */
	readonly admit: CustomEvent<{ readonly toast: HTMLElement }>
	/** Not cancelable. Reports a completed dismissal, or a queued toast that `clear` dropped, and what caused it, after the controller is released. */
	readonly release: CustomEvent<{
		readonly toast: HTMLElement
		readonly reason: VeneerToasterReason
	}>
}

/** Configures stack capacity, order, timers, input, overlay holding, count wording, and hooks. */
export interface VeneerToasterOptions {
	/** Sets a positive integer limit of visible status toasts; an alert takes no place. Booted by a plugin: default 3, the plugin option, then the host's `data-vn-limit`. A factory call that passes options: default 3, the host's `data-vn-limit`, then this option; the plugin's option does not carry over. */
	readonly limit?: number
	/** Sets the ordinary toast duration in milliseconds, laid over by the host's `data-vn-delay` as `limit` is. Default: 5000. */
	readonly delay?: number
	/** Sets where a pushed toast stands, laid over by the host's `data-vn-order` as `limit` is. Default: ascending. */
	readonly order?: VeneerToasterOrder
	/** If true, a sideways swipe by a finger or a pen dismisses a toast; if false, a swipe does nothing. Laid over by the presence of the host's `data-vn-swipeable`, as `overlay` is. Default: false. */
	readonly swipeable?: boolean
	/** Names the one letter or digit that, with Control or Meta, moves focus to the first shown toast and, pressed again, returns it. Laid over by the host's `data-vn-shortcut`, as `limit` is. Default: no shortcut. */
	readonly shortcut?: string
	/** If true, holds admission and timers under a visible `aria-modal` surface or a `:modal` element that does not contain the host; if false, leaves the queue running. Booted by a plugin: default false, the plugin option, then the presence of the host's `data-vn-overlay`. A factory call that passes options: default false, that presence, then this option; the plugin's option does not carry over. */
	readonly overlay?: boolean
	/** Describes the queued count. Default: `describeToasterCount`. */
	readonly describe?: (count: number) => string
	/** Supplies admission and release hooks. */
	readonly on?: ComponentHooks<VeneerToasterEventMap>
}

/** Describes a stack that adopts page toasts and clones its template. */
export interface VeneerToasterInterface extends VeneerComponentInterface {
	/** Returns the stack restoration owner, distinct from each toast entry owner. Present from construction and retained after release; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Returns the restoration owner of the room a stack at the foot of the view reserves on the root element. Present from construction and retained after release; the parent owns its lifetime. */
	readonly room: VeneerHoldInterface
	/** Returns a fresh snapshot of queued and admitted toast controllers, excluding unrelated registry incumbents. Empty when no entries are managed and after destruction; the parent owns each controller lifetime. */
	readonly toasts: ReadonlyMap<HTMLElement, BootstrapToastInterface>
	/** Returns a fresh snapshot of queued and admitted toast restoration owners. Empty when no entries are managed and after destruction; the parent owns their lifetimes and releases them with their entries. */
	readonly holds: ReadonlyMap<HTMLElement, VeneerHoldInterface>
	/** Returns a fresh snapshot of the gesture controllers of the queued and admitted toasts. Empty when `swipeable` is off, when no entries are managed, and after destruction; the parent owns their lifetimes and releases them with their entries. */
	readonly swipes: ReadonlyMap<HTMLElement, BootstrapSwipeInterface>
	/** Clones a template and queues its text, or rewrites the toast that carries the same key.
	 * @param input - Text, template name, identity, and optional dismissal policy.
	 * @returns The clone or the rewritten toast, or undefined after destruction.
	 * @throws Thrown when the host lacks the named or first template, or the template holds no single `.toast` with a text slot: VeneerError with code TOASTER_ANATOMY.
	 * @throws Thrown for a non-finite or negative delay or an unknown severity: VeneerError with code TOASTER_OPTIONS.
	 */
	push(input: VeneerToasterInput): HTMLElement | undefined
	/** Drops every queued toast and hides every shown one, each released with the reason `clear`. */
	clear(): void
}

/** Retains one adopted toast's admission, identity, remaining timer budget, and pending release reason. */
export interface VeneerToasterEntry {
	readonly toast: BootstrapToastInterface
	readonly hold: VeneerHoldInterface
	readonly swipe: BootstrapSwipeInterface | undefined
	readonly key: string | undefined
	readonly arrivals: number
	readonly reason: VeneerToasterReason | undefined
	readonly cloned: boolean
	readonly active: boolean
	readonly left: number | undefined
	readonly started: number | undefined
	readonly timer: number | undefined
}

/**
 * Describes a host's platform fullscreen session.
 * @remarks
 * Projects `aria-pressed` and class `active` onto each `--fullscreen` button bound to the host whose
 * role is absent or `button`, on every change notification. The role guard governs projection; destroy returns every
 * projected button to its authored value whatever its role at teardown.
 */
export interface VeneerFullscreenInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Reports whether this host is the document's fullscreen element. */
	readonly active: boolean
	/** Requests fullscreen after a cancelable notification and reports any rejection. */
	enter(): Promise<void>
	/** Exits this host's fullscreen session after a cancelable notification. */
	exit(): Promise<void>
	/** Enters or exits according to the platform's current fullscreen element. */
	toggle(): Promise<void>
}

/** Maps fullscreen notifications to their payloads. */
export interface VeneerFullscreenEventMap {
	/** Announces an entry request; cancelable, and prevention cancels it. */
	readonly enter: CustomEvent<null>
	/** Announces an exit request; cancelable, and prevention cancels it. */
	readonly exit: CustomEvent<null>
	/** Not cancelable. Carries the host's active state after a platform change. */
	readonly change: CustomEvent<{ readonly active: boolean }>
	/** Not cancelable. Carries the unchanged rejection value, or undefined for an external native error event. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures the initial fullscreen hooks. */
export interface VeneerFullscreenOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerFullscreenEventMap>
}

/** Names one of Bootstrap's two color modes. */
export type BootstrapMode = 'light' | 'dark'

/** Names a color mode choice: one of Bootstrap's two modes, or the system's preference. */
export type VeneerModeChoice = BootstrapMode | 'system'

/** Carries the choice in force and the mode it resolves to. */
export interface VeneerModeChange {
	readonly choice: VeneerModeChoice
	readonly mode: BootstrapMode
}

/**
 * Describes a host whose color mode follows a choice.
 * @remarks
 * Each write of `data-bs-theme` that changes the mode paints the destination mode at once by ending
 * transitions the write starts in the host's tree and suppressing file-button transitions during
 * the write, while transitions that already ran continue. Projects `aria-pressed` and class
 * `active` onto each `--mode` button bound to the host through `commandfor` whose `value` names a
 * `VeneerModeChoice` and whose role is absent or `button`, at construction and on each change.
 * Teardown restores every projected button to its authored state.
 */
export interface VeneerModeInterface extends VeneerComponentInterface {
	/** Returns the choice in force. */
	readonly choice: VeneerModeChoice
	/** Returns the mode the choice resolves to, which the host carries in `data-bs-theme` outside a print. */
	readonly mode: BootstrapMode
	/** Takes a choice and paints the mode it resolves to; returns true if the choice changed. */
	select(choice: VeneerModeChoice): boolean
	/** Projects the choice in force onto each `--mode` button that the page added since, and reports no change. */
	refresh(): void
}

/** Maps color mode notifications to their payloads. */
export interface VeneerModeEventMap {
	/** Not cancelable. Reports the choice and the mode after either changes. */
	readonly change: CustomEvent<VeneerModeChange>
}

/** Configures the first choice, the print mode, and the initial hooks. */
export interface VeneerModeOptions {
	/** Sets the first choice. Default: `system`. */
	readonly choice?: VeneerModeChoice
	/** Names the mode the host carries while the page prints. Default: none, which leaves a printing page as it is. */
	readonly print?: BootstrapMode
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerModeEventMap>
}

/** Presents a form document through its native binding, Bootstrap feedback, and changed-control marks. */
export interface VeneerFormInterface extends VeneerComponentInterface {
	readonly element: HTMLFormElement
	readonly document: FormInterface
	readonly binding: FormBindingInterface
	/** Releases presentation and binding resources, returns each feedback host its authored content, and destroys a document read from markup after the binding; a borrowed one stays. */
	destroy(): void
}

/** Describes one refused submission of a form. */
export interface VeneerFormRefusal {
	/** Lists the name of each refused field one time, in schema order. */
	readonly fields: readonly string[]
}

/** Maps form submissions, refusals, dirtiness transitions, binding renders, and errors to their notifications. */
export interface VeneerFormEventMap {
	/** Not cancelable. Carries the prepared receipt and the submitting control after validation passes, including one that a `binding.on.submit` hook already settled, and accepts nothing. */
	readonly submit: CustomEvent<{
		readonly submission: FormSubmission
		readonly submitter: HTMLElement | undefined
	}>
	/** Not cancelable. Reports the refused field names in schema order after focus moves and `render.vn.form` runs on a refused submission, and after an aborted receipt whose errors carry no rule. */
	readonly refuse: CustomEvent<VeneerFormRefusal>
	/** Not cancelable. Announces that the form document differs from its baseline. */
	readonly dirty: CustomEvent<null>
	/** Not cancelable. Announces that the form document matches its baseline. */
	readonly clean: CustomEvent<null>
	/** Not cancelable. Announces that the native binding wrote the document into the form's controls and the adapter projected its presentation, one time after construction and after each binding render. */
	readonly render: CustomEvent<null>
	/** Not cancelable. Forwards a native binding failure, such as a failed projection or a value it cannot read. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures a form document, markup-read rules and messages, native form binding, departure protection, feedback reservation, and DOM hooks. */
export interface VeneerFormOptions {
	/** Supplies a borrowed form document, or a resolver returning one per form. Default: a document read from the markup, owned and destroyed by the adapter; the read document holds the answers (so a returning control takes the document's answer) and the adapter owns the `disabled` state of a field whose control is absent. A feedback host that holds text beside a borrowed document throws `FORM_OPTIONS`. */
	readonly document?: FormInterface | VeneerFormDocumentHandler
	/** Replaces rule failure words for a document the adapter reads from markup, keyed by rule name. A sentence authored in a field's feedback host outranks it for that field. */
	readonly messages?: Readonly<Partial<Record<FieldRuleName, string>>>
	/** Lays additional rules over fields read from markup, keyed by field name and merged per leaf. */
	readonly rules?: Readonly<Record<string, FieldRule>>
	/** Supplies native form binding options. When `binding.summary` is given, `VeneerForm` holds it `hidden` until a submission is refused, hides it again when its list empties, and restores its authored `hidden` state on `destroy()`. */
	readonly binding?: FormBindingOptions
	/** Enables unsaved departure protection. Default: true. */
	readonly guarded?: boolean
	/** Reserves one line of height for each field's feedback at rest, so the content after a field keeps its place when feedback shows. A message longer than one line grows past the reservation. Needs the `./styles` sheet for its `min-lh-1` class. Default: false. */
	readonly reserved?: boolean
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerFormEventMap>
}

/** Presents a borrowed table document through its native binding, Bootstrap selection, opening detail panels, empty parts, and block-scroller rewind on changed views. */
export interface VeneerTableInterface extends VeneerComponentInterface {
	/** Returns a fresh snapshot of live controllers for tracked detail panels without constructing any. Includes borrowed and created controllers; empty before tracking and after teardown. The parent destroys only controllers it created; borrowed controllers remain caller-owned. */
	readonly collapses: ReadonlyMap<HTMLElement, BootstrapCollapseInterface>
	readonly element: HTMLTableElement
	readonly document: GridInterface
	readonly binding: TableBindingInterface
	/** Releases presentation and binding resources while retaining the borrowed document. */
	destroy(): void
}

/** Maps native sort requests, rendered selection, and failures to DOM notifications. */
export interface VeneerTableEventMap {
	/** Cancelable. Carries the requested sort orders; prevention keeps the document's order. */
	readonly sort: CustomEvent<{ readonly orders: readonly GridOrder[] }>
	/** Not cancelable. Announces that the native binding rendered and the adapter projected its presentation, once after construction and after each binding render. */
	readonly render: CustomEvent<null>
	/** Not cancelable. Carries a failure the native binding reported. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures native table binding and presentation notifications. */
export interface VeneerTableOptions {
	readonly binding?: TableBindingOptions
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerTableEventMap>
}

/** Resolves an optional borrowed document for an admitted native form, or returns undefined to read one from the markup.
 * @param element - The admitted native form.
 * @returns The caller-owned form document, or undefined to read from the markup.
 */
export type VeneerFormDocumentHandler = (element: HTMLFormElement) => FormInterface | undefined

/** Resolves the explicit document borrowed by an admitted native table.
 * @param element - The admitted native table.
 * @returns The caller-owned table document.
 */
export type VeneerTableDocumentHandler = (element: HTMLTableElement) => GridInterface

/** Describes a host whose text follows its datetime attribute. */
export interface VeneerTimeInterface extends VeneerComponentInterface {
	/** Reports whether a timeout is armed. */
	readonly active: boolean
	/** Re-reads the instant, writes the text, and re-arms its timeout. */
	refresh(): void
}

/** Maps relative-time notifications to their payloads. */
export interface VeneerTimeEventMap {
	/** Not cancelable. Carries the signed value and unit written to the host. */
	readonly change: CustomEvent<{
		readonly value: number
		readonly unit: Intl.RelativeTimeFormatUnit
	}>
	/** Not cancelable. Carries a refusal naming the datetime attribute. */
	readonly error: CustomEvent<{ readonly error: RangeError }>
}

/** Configures the initial hooks of a relative time. */
export interface VeneerTimeOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerTimeEventMap>
}

/**
 * Describes a host that shows the time of day.
 * @example
 * function pause(clock: VeneerClockInterface): void { if (clock.active) clock.destroy() }
 */
export interface VeneerClockInterface extends VeneerComponentInterface {
	/** Reports whether a timeout is armed. */
	readonly active: boolean
	/** Re-reads the time, writes the text and the dial, and re-arms the timeout. */
	refresh(): void
}

/** Maps time-of-day notifications to their payloads. */
export interface VeneerClockEventMap {
	/** Not cancelable. Carries the epoch milliseconds the clock wrote, and the minutes its zone is ahead of the reader's zone, negative when it is behind. */
	readonly tick: CustomEvent<{ readonly instant: number; readonly offset: number }>
}

/** Names the smallest unit that a time of day shows. */
export type VeneerClockUnit = 'minute' | 'second'

/**
 * Describes the time of day in one time zone.
 * @example
 * const time: VeneerClockTime = { hour: 14, minute: 32, second: 5, offset: 60 }
 */
export interface VeneerClockTime {
	/** Counts the hours since midnight, 0 to 23. */
	readonly hour: number
	readonly minute: number
	readonly second: number
	/** Counts the minutes the zone is ahead of UTC, negative when it is behind. */
	readonly offset: number
}

/**
 * Configures the time of day a host shows.
 * @remarks
 * A host a plugin boots resolves `unit`, `zone`, and `dial` as default, then the plugin option, then the host's `data-vn-clock-unit`, `data-vn-clock-zone`, and `data-vn-clock-dial`. A factory call that passes options resolves them as default, then that markup, then its own options; the plugin's options do not carry over.
 * @example
 * const options: VeneerClockOptions = { unit: 'second', zone: 'Europe/Amsterdam' }
 */
export interface VeneerClockOptions {
	/** Names the smallest unit of the text and of the time written to `datetime`. Default: `minute`. */
	readonly unit?: VeneerClockUnit
	/** Names the IANA time zone of the clock, such as `Europe/Amsterdam`. Default: the reader's zone. */
	readonly zone?: string
	/** Shows the clock on this dial: each part whose `data-vn-clock-hand` names `hour`, `minute`, or `second` turns about the middle of a 100 by 100 view box, and `aria-label` takes the text. The attribute holds the dial's id. Default: none. */
	readonly dial?: Element
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerClockEventMap>
}

/** Names the phase of a timer: `idle` before a start, `active`, `paused`, or `ended` at zero. */
export type VeneerTimerPhase = 'idle' | 'active' | 'paused' | 'ended'

/**
 * Describes one lap of a stopwatch in milliseconds, to a tenth of a second.
 * @example
 * const lap: VeneerTimerLap = { time: 2100, total: 5300 }
 */
export interface VeneerTimerLap {
	/** Counts the milliseconds since the lap before, or since the start for the first lap. */
	readonly time: number
	/** Counts the milliseconds since the start. */
	readonly total: number
}

/**
 * Describes a host whose parts show a stopwatch, a timer, or a deadline.
 * @remarks
 * Without a length the timer counts up. `duration` makes it count down from that length, and
 * `deadline` makes it count down to that instant from construction on, so no method starts, pauses,
 * or clears a deadline. Every write computes the time from the clock, so a page that slept shows the
 * right time at its first write. A running text changes one time a second at most and stops while the
 * page is hidden; a stopwatch adds the tenth while it does not run.
 * @example
 * function readTimer(timer: VeneerTimerInterface): boolean { return timer.phase === 'active' }
 */
export interface VeneerTimerInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Returns the phase the last transition reached; teardown pauses a running timer. */
	readonly phase: VeneerTimerPhase
	/** Returns the milliseconds the timer shows: the time it ran when it counts up, and the time left when it counts down. */
	readonly time: number
	/** Returns the laps since the start, oldest first. */
	readonly laps: readonly VeneerTimerLap[]
	/** Runs the timer from the top, whatever a pause, an end, or a lap left. A running timer keeps its time. */
	start(): void
	/** Holds the time of a running timer, and writes it. */
	pause(): void
	/** Runs a paused timer on from its time. */
	resume(): void
	/** Records a lap of a running stopwatch. A timer that counts down records none. */
	lap(): void
	/** Returns the timer to idle at the top, drops its laps, and hides what follows. */
	clear(): void
}

/** Maps timer notifications to their payloads. */
export interface VeneerTimerEventMap {
	/** Not cancelable. Announces that the timer runs from the top. */
	readonly start: CustomEvent<null>
	/** Not cancelable. Announces that the timer holds its time. */
	readonly pause: CustomEvent<null>
	/** Not cancelable. Announces that the timer runs on. */
	readonly resume: CustomEvent<null>
	/** Not cancelable. Carries the lap the stopwatch recorded. */
	readonly lap: CustomEvent<VeneerTimerLap>
	/** Not cancelable. Carries the mark, in milliseconds left, that the timer reached. A page that slept past several marks hears the last one alone. */
	readonly mark: CustomEvent<{ readonly mark: number }>
	/** Not cancelable. Announces zero, one time for each run. */
	readonly end: CustomEvent<null>
	/** Not cancelable. Announces that the timer rests at the top. */
	readonly clear: CustomEvent<null>
}

/**
 * Configures the length of a timer, its marks, and what follows it.
 * @remarks
 * The host's `data-vn-timer-duration`, `data-vn-timer-deadline`, `data-vn-timer-marks`, and
 * `data-vn-timer-next` attributes set the first four options, and an option overrides its attribute.
 */
export interface VeneerTimerOptions {
	/** Counts down from this length in milliseconds. Beside a `deadline`, it is the length of the span that the progress bar measures. Default: none, which counts up. */
	readonly duration?: number
	/** Counts down to this instant, which the attribute holds as an ISO date-time. Default: none. */
	readonly deadline?: Date
	/** Lists the milliseconds left at which the timer reports a `mark`. The attribute separates them with spaces. Default: none. */
	readonly marks?: readonly number[]
	/** Shows this element at zero and hides it before. The attribute holds its id. Default: none. */
	readonly next?: HTMLElement
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerTimerEventMap>
}

/** Names a rule that a password field states: a least length, a kind of character, or a comparison with another field. */
export type VeneerPasswordRule =
	| 'length'
	| 'lower'
	| 'upper'
	| 'digit'
	| 'symbol'
	| 'differ'
	| 'match'

/**
 * Describes what a password field shows, and never the value it holds.
 * @example
 * function readShare(state: VeneerPasswordState): string { return `${state.level} of ${state.total}` }
 */
export interface VeneerPasswordState {
	/** If `true`, the field shows its text; if `false`, it hides it. */
	readonly revealed: boolean
	/** If `true`, the last key event in the field reported Caps Lock. */
	readonly caps: boolean
	/** Counts the met rules. */
	readonly level: number
	/** Counts the rules the host holds. */
	readonly total: number
	/** If `true`, each rule that the page marks as required is met. */
	readonly valid: boolean
}

/**
 * Describes a host whose password field shows its text on request, ticks its rules, and warns of Caps Lock.
 * @remarks
 * The engine reads the value to check the rules, and keeps, sends, and reports no copy of it. A `button`
 * whose `commandfor` names the host shows and hides the text with `--reveal` and takes `aria-pressed`
 * and class `active`. While the text is in view, the engine hides it as soon as the field is no longer
 * rendered. The level is a count of met rules and estimates no strength.
 * @example
 * function readLevel(password: VeneerPasswordInterface): number { return password.state.level }
 */
export interface VeneerPasswordInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Returns the password field the host holds. */
	readonly input: HTMLInputElement
	/** Returns what the last event, call, or field change left. */
	readonly state: VeneerPasswordState
	/**
	 * Shows the text and keeps the caret; without the focus in the field, the text hides again after `duration`.
	 * @returns True if the text came into view; false when it was in view or the component is destroyed.
	 */
	reveal(): boolean
	/**
	 * Hides the text and keeps the caret.
	 * @returns True if the text left the view; false when it was hidden or the component is destroyed.
	 */
	conceal(): boolean
}

/** Maps password notifications to their payloads. */
export interface VeneerPasswordEventMap {
	/** Not cancelable. Carries the state after a member of it changed. */
	readonly state: CustomEvent<VeneerPasswordState>
}

/** Carries what a word of a password field states: a met rule, an unmet rule, or the level. */
export interface VeneerPasswordNotice {
	/** Names the word: `met` or `unmet` for the state of one rule, or `level` for the count. */
	readonly reason: 'met' | 'unmet' | 'level'
	/** Counts the met rules. */
	readonly level: number
	/** Counts the rules the host holds. */
	readonly total: number
}

/** Words the state of a rule and the level of a password field. */
export type VeneerPasswordDescribeHandler = (notice: VeneerPasswordNotice) => string

/**
 * Configures how long revealed text outlasts the focus, and the words of the states.
 * @remarks
 * The host's `data-vn-password-duration` attribute sets `duration`, and an option overrides it.
 */
export interface VeneerPasswordOptions {
	/** Hides revealed text this many milliseconds after the field loses the focus. Default: 5000; zero or a value that is not a finite positive number keeps the text in view until a press, a submission, the field leaving view, or teardown. */
	readonly duration?: number
	/** Words each rule's state and the level. Default: `describePasswordNotice`. */
	readonly describe?: VeneerPasswordDescribeHandler
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerPasswordEventMap>
}

/**
 * Describes the days a calendar holds as chosen, each as `YYYY-MM-DD`; one day has equal ends.
 * @example
 * const range: VeneerCalendarRange = { start: '2027-03-08', end: '2027-03-12' }
 */
export interface VeneerCalendarRange {
	/** Names the first chosen day. */
	readonly start: string
	/** Names the last chosen day. */
	readonly end: string
}

/**
 * Describes a host that shows one month as a grid of day buttons.
 * @remarks
 * The engine draws the table and takes the names, the numerals, and the first day of the week from the
 * closest `lang`. A `button` whose `commandfor` names the host moves the view with `--previous`,
 * `--next`, and `--today`. The engine reads the present day at construction and at each `refresh`.
 * @example
 * function readStart(calendar: VeneerCalendarInterface): string { return calendar.value?.start ?? '' }
 */
export interface VeneerCalendarInterface extends VeneerComponentInterface {
	/** Returns the chosen days, absent when none is chosen. The first press of a range is a range of one day. */
	readonly value: VeneerCalendarRange | undefined
	/** Reports whether a ranged calendar holds its first day and waits for its last; false for a calendar of one day, no choice, and a closed range. */
	readonly partial: boolean
	/** Returns the month in view as `YYYY-MM`. */
	readonly month: string
	/**
	 * Chooses a day as a press on it does, through the cancelable select event, and shows its month.
	 * @param day - Day to choose, as `YYYY-MM-DD`.
	 * @returns True if the day was chosen; false when the day or a day of the range is refused, or the select event is prevented.
	 */
	select(day: string): boolean
	/** Drops the choice. */
	clear(): void
	/** Reads the marks, the language, and the present day again, asks `refuse` again, and draws the month again. */
	refresh(): void
}

/** Maps calendar notifications to their payloads. */
export interface VeneerCalendarEventMap {
	/** Cancelable. Proposes a choice before any write; prevention keeps the choice as it is. */
	readonly select: CustomEvent<{ readonly value: VeneerCalendarRange }>
	/** Not cancelable. Carries the changed choice, absent after a clear or a form reset, and whether a ranged choice waits for its last day. */
	readonly change: CustomEvent<{
		readonly value: VeneerCalendarRange | undefined
		readonly partial: boolean
	}>
	/** Not cancelable. Carries a refused choice and its first refused day in chronological order. */
	readonly refuse: CustomEvent<{ readonly value: VeneerCalendarRange; readonly day: string }>
	/** Not cancelable. Carries the month that came into view. */
	readonly view: CustomEvent<{ readonly month: string }>
}

/**
 * Configures the month a calendar opens on, the days it takes, and the days it marks.
 * @remarks
 * The host's `data-vn-calendar-month`, `data-vn-calendar-min`, `data-vn-calendar-max`,
 * `data-vn-calendar-ranged`, `data-vn-calendar-refuse`, and `data-vn-calendar-marks` attributes set the
 * first six options, and an option overrides its attribute.
 */
export interface VeneerCalendarOptions {
	/** Names the month in view at first, as `YYYY-MM`. Default: the present month. */
	readonly month?: string
	/** Names the earliest day the calendar takes. Default: none. */
	readonly min?: string
	/** Names the latest day the calendar takes. Default: none. */
	readonly max?: string
	/** If `true`, two presses choose a range; if `false`, one press chooses a day. Default: `false`. */
	readonly ranged?: boolean
	/** Decides whether the calendar refuses a day. The attribute lists the refused days, separated by spaces. Default: none is refused. */
	readonly refuse?: (day: string) => boolean
	/** Counts the entries of each day that holds any. The attribute holds the id of an element whose `time[datetime]` descendants the engine counts by day. Default: none. */
	readonly marks?: ReadonlyMap<string, number>
	/** Words the count of entries in the spoken name of a marked day. Default: `describeCalendarCount`. */
	readonly describe?: (count: number) => string
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerCalendarEventMap>
}

/**
 * Carries the two steps of one move of a wizard.
 * @example
 * function readName(move: VeneerWizardChange): string { return move.to.name }
 */
export interface VeneerWizardChange {
	/** Carries the step the move leaves. */
	readonly from: HTMLFieldSetElement
	/** Carries the step the move enters. */
	readonly to: HTMLFieldSetElement
}

/**
 * Describes one form whose steps show one at a time.
 * @remarks
 * Each step is a `fieldset` marked with `data-vn-wizard-step`, and its `legend` is its heading. A
 * `button` whose `commandfor` names the form moves with `--previous` and `--next`. Enter in a field, or
 * a press on a submit button without `formnovalidate`, moves forward while a step follows. On the last
 * step it submits the whole form after every step passes its check.
 * @example
 * function readStep(wizard: VeneerWizardInterface): string { return wizard.step.name }
 */
export interface VeneerWizardInterface extends VeneerComponentInterface {
	readonly element: HTMLFormElement
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Returns the step that shows. */
	readonly step: HTMLFieldSetElement
	/**
	 * Moves to a step through the cancelable `show` event. A move back checks nothing; a move forward
	 * checks the step that shows, and stops at the first step on the way that holds a refused field.
	 * @param step - Step of this form to show.
	 * @returns True if that step shows after the call; false when a check refuses, the `show` event is prevented, or the form holds no such step.
	 */
	show(step: HTMLFieldSetElement): boolean
}

/** Maps wizard notifications to their payloads. */
export interface VeneerWizardEventMap {
	/** Cancelable. Proposes a move before any write; prevention keeps the step. A refused check proposes none for the step it refuses; a refused submit can propose the move to the first step that holds a refused element, and a reset of the form proposes the move to the first step where another step shows. */
	readonly show: CustomEvent<VeneerWizardChange>
	/** Not cancelable. Reports a move after the step shows and its heading takes the focus where the move focuses it. */
	readonly change: CustomEvent<VeneerWizardChange>
}

/** Carries what a wizard says for localized wording. */
export interface VeneerWizardNotice {
	/** Names the occasion: a step that shows, a refused move, or the spoken word of a finished marker. */
	readonly reason: 'step' | 'refusal' | 'completed'
	/** Carries the text of the step's legend. */
	readonly label: string
	/** Counts the steps up to this one, from 1. */
	readonly position: number
	/** Counts the steps of the form. */
	readonly total: number
	/** Counts the refused elements of the step, a set of radios or a combobox as one; 0 where no move was refused. */
	readonly refused: number
}

/** Words a wizard's status line and the spoken word of a finished marker. */
export type VeneerWizardDescribeHandler = (notice: VeneerWizardNotice) => string

/** Configures the wording, page refusals, and initial hooks of a wizard. */
export interface VeneerWizardOptions {
	/** Supplies every sentence and word the engine writes. Default: `describeWizardNotice`. */
	readonly describe?: VeneerWizardDescribeHandler
	/** Returns the elements of a step that the page refuses beside the browser's own check. Default: none. */
	readonly refuse?: (step: HTMLFieldSetElement) => readonly HTMLElement[]
	/** Supplies hooks for this component lifetime. Only `show` is cancelable. Default: none. */
	readonly on?: ComponentHooks<VeneerWizardEventMap>
}

/**
 * Describes one sound or video and the controls a page authors around it.
 * @remarks
 * The native element holds every state; the engine reads its events and writes the parts. A `button`
 * whose `commandfor` names the host answers `--play`, `--mute`, `--captions`, `--previous`, and `--next`.
 * @example
 * function readTime(player: VeneerPlayerInterface): number { return player.media.currentTime }
 */
export interface VeneerPlayerInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Returns the one `audio` or `video` element of the host. */
	readonly media: HTMLMediaElement
	/** Reports whether the media plays. */
	readonly active: boolean
	/** Plays the media after a cancelable notification and reports any refusal; never rejects. */
	play(): Promise<void>
	/** Pauses the media and keeps its time. */
	pause(): void
}

/** Maps player notifications to their payloads. */
export interface VeneerPlayerEventMap {
	/** Announces a play the engine is asked for; cancelable, and prevention keeps the media paused. */
	readonly play: CustomEvent<null>
	/** Not cancelable. Reports that the media plays or stands, whatever caused it. */
	readonly change: CustomEvent<{ readonly active: boolean }>
	/** Not cancelable. Reports that the media reached its end. */
	readonly end: CustomEvent<null>
	/** Not cancelable. Reports the link whose media the element loads. */
	readonly track: CustomEvent<{ readonly track: HTMLAnchorElement }>
	/** Not cancelable. Carries the unchanged rejection of a refused play, or the `MediaError` of media that does not load. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures what a player pauses for and its initial hooks. */
export interface VeneerPlayerOptions {
	/** If true, the media pauses when another media element of the document starts; if false, both play. A plugin option is laid over by the presence of the host's `data-vn-player-exclusive`; the option of a factory call that passes options lays over it. Default: false. */
	readonly exclusive?: boolean
	/** Supplies hooks for this component lifetime. Only play is cancelable. Default: none. */
	readonly on?: ComponentHooks<VeneerPlayerEventMap>
}

/**
 * Describes a host that moves to a small window over other windows and back.
 * @remarks
 * A `video` host takes the browser's picture-in-picture window; any other host moves into a document
 * picture-in-picture window. Projects `aria-pressed` and class `active` onto each `--popout` button
 * bound to the host whose role is absent or `button`, on every change notification, and hides each bound
 * button where the page has no such window.
 * @example
 * function readPlace(popout: VeneerPopoutInterface): string { return popout.active ? 'on top' : 'in the page' }
 */
export interface VeneerPopoutInterface extends VeneerComponentInterface {
	/** Reports whether this host stands in the small window. */
	readonly active: boolean
	/** Returns the hold of the attributes and classes this component writes on the host's bound buttons. */
	readonly hold: VeneerHoldInterface
	/** Requests the small window after a cancelable notification and reports any rejection. */
	enter(): Promise<void>
	/** Returns this host to the page after a cancelable notification. */
	exit(): Promise<void>
	/** Enters or exits according to where the host stands. */
	toggle(): Promise<void>
}

/** Maps small window notifications to their payloads. */
export interface VeneerPopoutEventMap {
	/** Announces an entry request; cancelable, and prevention cancels it. */
	readonly enter: CustomEvent<null>
	/** Announces an exit request; cancelable, and prevention cancels it. A window that a person closes announces none. */
	readonly exit: CustomEvent<null>
	/** Not cancelable. Carries the host's active state after a move. */
	readonly change: CustomEvent<{ readonly active: boolean }>
	/** Not cancelable. Carries the unchanged rejection value. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures the initial small window hooks. */
export interface VeneerPopoutOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerPopoutEventMap>
}

/** Describes the part of the browser's `documentPictureInPicture` object that opens a small window. */
export interface VeneerPopoutOpener {
	/**
	 * Opens the one small window of the page, and closes the one before it.
	 * @param options - Inner size in CSS pixels, which the browser can bound.
	 */
	requestWindow(options: { readonly width: number; readonly height: number }): Promise<Window>
}

/** Carries a host's small window, the frame that holds its place, what ends the reflection of the page's root, and the bound buttons left in the page. */
export interface VeneerPopoutStay {
	readonly window: Window
	readonly frame: HTMLElement
	readonly observer: MutationObserver
	readonly buttons: readonly HTMLButtonElement[]
}

/**
 * Describes a host's screen wake lock and retained intent.
 * @remarks
 * Projects `aria-pressed` and class `active` onto each `--wake` button bound to the host whose role
 * is absent or `button`, whenever the intent or the sentinel changes. The role guard governs projection; destroy
 * returns every projected button to its authored value whatever its role at teardown.
 */
export interface VeneerWakeInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
	/** Reports whether a live sentinel is held. */
	readonly active: boolean
	/** Reports whether the screen lock remains requested after a platform release. */
	readonly requested: boolean
	/** Requests a screen wake lock after a cancelable notification. */
	acquire(): Promise<void>
	/** Clears the intent and releases a held sentinel after a cancelable notification. */
	release(): Promise<void>
	/** Acquires or releases according to the retained intent. */
	toggle(): Promise<void>
}

/** Maps screen wake lock notifications to their payloads. */
export interface VeneerWakeEventMap {
	/** Announces an acquisition request; cancelable, and prevention cancels it. */
	readonly acquire: CustomEvent<null>
	/** Announces a held sentinel's release request; cancelable, and prevention keeps it. */
	readonly release: CustomEvent<null>
	/** Not cancelable. Carries the sentinel's active state after a platform change. */
	readonly change: CustomEvent<{ readonly active: boolean }>
	/** Not cancelable. Carries the unchanged platform rejection value, a `NotAllowedError` DOMException in an insecure context, or a `NotSupportedError` DOMException when a secure context has no wake lock API. */
	readonly error: CustomEvent<{ readonly error: unknown }>
}

/** Configures the initial screen wake lock hooks. */
export interface VeneerWakeOptions {
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerWakeEventMap>
}
/**
 * Describes atomic delivery from a contained native file input or file drop.
 * @remarks
 * An input that carries `webkitdirectory` takes folders: the files of a dropped folder are read at
 * every depth, in name order, and delivered in one batch after the last of them is read. A folder
 * dropped on any other input refuses its batch with an indexed `unreadable` issue.
 */
export interface VeneerIntakeInterface extends VeneerComponentInterface {
	/** Returns the borrowed native file input. */
	readonly input: HTMLInputElement
	/** Reports an owned file drag over the host. */
	readonly over: boolean
}

/** Carries an ordered immutable snapshot of native file references. */
export interface VeneerIntakeBatch {
	/** Carries the files without freezing platform objects. */
	readonly files: readonly File[]
	/** Names the native admission path. */
	readonly by: 'picker' | 'drop' | 'paste'
}

/** Describes a batch or indexed file admission failure. */
export interface VeneerIntakeIssue {
	/** Names the failed admission constraint; `disabled` marks a batch refused because the input or host was disabled at delivery or while its files were read. */
	readonly reason: 'format' | 'size' | 'count' | 'unreadable' | 'disabled'
	/** Counts the entry's place among the chosen or dropped entries from 0, absent for a batch issue. */
	readonly index?: number
	/** Carries the refused file, present for an indexed `format` or `size` issue. */
	readonly file?: File
}

/** Configures file metadata limits and admission hooks. */
export interface VeneerIntakeOptions {
	/** Bounds bytes per file with a nonnegative safe integer `size` and files per batch with a positive safe integer `count`; absent leaves impose no extra limit. Booted by a plugin: each leaf resolves the plugin option, then the host's `data-vn-limit-size` or `data-vn-limit-count`. A factory call that passes options: each leaf resolves the host's attribute, then this option; the plugin's option does not carry over. */
	readonly limit?: { readonly size?: number; readonly count?: number }
	/** Supplies lifetime hooks. Only intake is cancelable. */
	readonly on?: ComponentHooks<VeneerIntakeEventMap>
}

/** Maps file admission proposals, deliveries, and atomic refusals. */
export interface VeneerIntakeEventMap {
	/** Cancelable. Proposes a valid batch before delivery; prevention vetoes it. */
	readonly intake: CustomEvent<VeneerIntakeBatch>
	/** Not cancelable. Reports delivery without uploading or retaining files. */
	readonly accept: CustomEvent<VeneerIntakeBatch>
	/** Not cancelable. Reports a refused batch and its ordered issues. */
	readonly refuse: CustomEvent<
		VeneerIntakeBatch & { readonly issues: readonly VeneerIntakeIssue[] }
	>
}

/** Carries the immutable native validation constraints of one batch. */
export interface VeneerIntakeSnapshot {
	readonly accept: readonly string[] | undefined
	readonly multiple: boolean
	readonly disabled: boolean
	readonly size?: number
	readonly count?: number
}

/** Carries the files a drop holds, read during its event, and an issue for each entry that cannot be read. */
export interface VeneerIntakePayload {
	readonly files: readonly File[]
	readonly issues: readonly VeneerIntakeIssue[]
	readonly positions: readonly number[]
}

/**
 * Describes a retained file selection over an intake's native input, kept across picker visits.
 *
 * @remarks
 * The selection appends each accepted intake batch, or replaces the retained file when the input
 * lacks `multiple`, and writes the native input only when the input reads back exactly the list it
 * wrote. It rewrites the input after every intake change, so an accept, a refusal, a veto, or a
 * dialog cancellation leaves the submitted files equal to the displayed list, and a form reset
 * empties both. A File reference is an entry's identity: two files that share a name and a size stay
 * two entries, and nothing is deduplicated.
 *
 * @example
 * ```ts
 * function detach(attach: VeneerAttachInterface): boolean {
 * 	const [first] = attach.files
 * 	return first === undefined ? attach.clear() : attach.remove(first)
 * }
 * ```
 */
export interface VeneerAttachInterface extends VeneerComponentInterface {
	/** Returns the borrowed or owned intake whose accepted batches the selection retains. */
	readonly intake: VeneerIntakeInterface
	/** Returns the retained files in submission order, equal to the native input's files. */
	readonly files: readonly File[]
	/**
	 * Removes the first retained entry that is this File reference and rewrites the native input.
	 * @param file - Retained File reference; a different reference with the same name and size is a different entry.
	 * @returns True if the input reads back the reduced list; false when the file is absent, the input is disabled, or the input refuses the write.
	 * @remarks Neither `multiple` nor the retained limit refuses a removal, so a list above either shrinks one file at a time.
	 */
	remove(file: File): boolean
	/**
	 * Empties the retained files and the native input.
	 * @returns True if the input reads back no files; false when the input is disabled or the write is refused.
	 */
	clear(): boolean
}

/** Carries the retained files after a committed write. */
export interface VeneerAttachChange {
	/** Carries the retained files in submission order. */
	readonly files: readonly File[]
}

/** Describes a refused selection update, which leaves the retained files as the input submits them. */
export interface VeneerAttachRefusal {
	/** Names the refusal: `limit` is an accepted batch that would pass the retained limit, `multiple` is an accepted batch of more than one file for an input with neither `multiple` nor `webkitdirectory`, and `write` is an assignment the input did not read back. Neither `limit` nor `multiple` refuses a removal. */
	readonly reason: 'limit' | 'multiple' | 'write'
	/** Carries the proposed files the selection refused. */
	readonly files: readonly File[]
	/** Carries the value the platform threw while building or assigning the file list; absent when the input only read back a different list. */
	readonly error?: unknown
}

/** Labels the removal control of one retained file. */
export type VeneerAttachDescribeHandler = (file: File) => string

/** Builds the content of one retained file's row, placed before its removal button. */
export type VeneerAttachRenderHandler = (file: File) => Node

/** Configures the retained limit, the row content, the removal label, and the selection hooks. */
export interface VeneerAttachOptions {
	/** Bounds the retained files with a positive safe integer, separate from the intake's per-batch `count`; absent imposes no limit. Booted by a plugin: the leaf resolves the plugin option, then the host's `data-vn-limit`. A factory call that passes options: the leaf resolves the host's `data-vn-limit`, then this option; the plugin's option does not carry over. */
	readonly limit?: number
	/** Supplies the content of each retained file's row, called one time for each row built and placed before its removal button. Default: a `span` holding the file's name. */
	readonly render?: VeneerAttachRenderHandler
	/** Supplies the accessible name of each removal button. Default: `describeAttachFile`. */
	readonly describe?: VeneerAttachDescribeHandler
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerAttachEventMap>
}

/** Maps retained selection writes and refusals to their payloads. */
export interface VeneerAttachEventMap {
	/** Not cancelable. Reports the retained files after the input read back a changed list. */
	readonly change: CustomEvent<VeneerAttachChange>
	/** Not cancelable. Reports a refused update; the displayed and submitted files stay equal. */
	readonly refuse: CustomEvent<VeneerAttachRefusal>
}

/** Describes an explicit paired-pane separator, its dormant standby when boxless, and its lifetime. */
export interface VeneerSplitterInterface extends VeneerComponentInterface {
	/** Returns the committed primary percentage. The host's splitter size property takes it whole, and `aria-valuenow` takes it rounded; external projection writes do not change this state. */
	readonly size: number
	/** Reports whether the primary is collapsed to zero. */
	readonly collapsed: boolean
	/** Reports an active captured pointer gesture. */
	readonly captured: boolean
	/**
	 * Proposes an expanded finite percentage clamped to the configured bounds.
	 * @param size - Requested primary percentage.
	 * @returns Whether a change committed.
	 */
	resize(size: number): boolean
	/**
	 * Proposes primary collapse and preserves its expanded ratio.
	 * @returns Whether a change committed.
	 */
	collapse(): boolean
	/**
	 * Restores the last committed expanded ratio.
	 * @returns Whether a change committed.
	 */
	expand(): boolean
}

/** Configures pane bounds, physical axis, collapse, and hooks. */
export interface VeneerSplitterOptions {
	/** Sets initial percentage. Booted by a plugin: default 50, the plugin option, then the host's `data-vn-size`. A factory call that passes options: default 50, the host's `data-vn-size`, then this option; the plugin's option does not carry over. */
	readonly size?: number
	/** Sets expanded lower percentage. Booted by a plugin: default 10, the plugin option, then the host's `data-vn-min`. A factory call that passes options: default 10, the host's `data-vn-min`, then this option; the plugin's option does not carry over. */
	readonly min?: number
	/** Sets expanded upper percentage. Booted by a plugin: default 90, the plugin option, then the host's `data-vn-max`. A factory call that passes options: default 90, the host's `data-vn-max`, then this option; the plugin's option does not carry over. */
	readonly max?: number
	/** Sets keyboard percentage step. Booted by a plugin: default 5, the plugin option, then the host's `data-vn-step`. A factory call that passes options: default 5, the host's `data-vn-step`, then this option; the plugin's option does not carry over. */
	readonly step?: number
	/** Stacks panes when true. Booted by a plugin: default false, the plugin option, then the presence of the host's `data-vn-vertical`, which the engine also writes. A factory call that passes options: default false, that presence, then this option; the plugin's option does not carry over. */
	readonly vertical?: boolean
	/** Admits primary collapse when true. Booted by a plugin: default false, the plugin option, then the presence of the host's `data-vn-collapsible`. A factory call that passes options: default false, that presence, then this option; the plugin's option does not carry over. */
	readonly collapsible?: boolean
	/** Words the separator's spoken value from the primary percentage, which is 0 while the pane is collapsed. Default: `describeSplitterSize`. */
	readonly describe?: VeneerSplitterDescribeHandler
	/** Supplies lifetime hooks; {@link VeneerSplitterEventMap} declares cancelability. */
	readonly on?: ComponentHooks<VeneerSplitterEventMap>
}

/**
 * Words the primary size of a splitter for its separator.
 * @example
 * const describe: VeneerSplitterDescribeHandler = (size) => (size === 0 ? 'Hidden' : `${Math.round(size)} percent`)
 */
export type VeneerSplitterDescribeHandler = (size: number) => string

/** Carries one proposed or committed pane percentage transition. */
export interface VeneerSplitterChange {
	readonly from: number
	readonly to: number
	readonly by: 'pointer' | 'keyboard' | 'api' | 'restore'
}

/** Maps captured gesture and pane transition notifications. */
export interface VeneerSplitterEventMap {
	/** Cancelable. Proposes a captured pointer gesture before it begins; prevention refuses the gesture. */
	readonly start: CustomEvent<{ readonly size: number }>
	/** Cancelable. Proposes a pane percentage transition before projection; prevention refuses the change. */
	readonly resize: CustomEvent<VeneerSplitterChange>
	/** Not cancelable. Reports a committed pane percentage transition, including rollback. */
	readonly change: CustomEvent<VeneerSplitterChange>
	/** Not cancelable. Reports a captured pointer gesture's completion after cleanup; `aborted` reports whether it was rolled back. */
	readonly end: CustomEvent<{
		readonly from: number
		readonly to: number
		readonly aborted: boolean
	}>
}

/** Carries validated direct paired-pane anatomy. */
export interface VeneerSplitterAnatomy {
	readonly primary: HTMLElement
	readonly separator: HTMLElement
	readonly secondary: HTMLElement
}

/**
 * Describes two native range inputs on one track whose low value never passes its high value.
 *
 * @remarks
 * The engine moves no value by key or pointer and dispatches no event of its own; the native `input`
 * and `change` events on the two range inputs are the events. It hears a press or a first key on
 * either input only to start another gesture, which no key and no second pointer does while a
 * pointer is down on an input. It listens in the capture phase on
 * the host, writes each held value before any target or bubble listener reads it, stops the event
 * of a thumb whose held value equals the value before the event, writes `data-vn-start` and
 * `data-vn-end` percents onto the host, and restores authored attributes at `destroy()`.
 *
 * @example
 * ```ts
 * function readSpan(interval: VeneerIntervalInterface): number {
 * 	return interval.high - interval.low
 * }
 * ```
 */
export interface VeneerIntervalInterface extends VeneerComponentInterface {
	/** Returns the held low value as a number. */
	readonly low: number
	/** Returns the held high value as a number. */
	readonly high: number
	/**
	 * Reads both range inputs after the application wrote one, settles them so high holds and low yields, and repaints the host percents without dispatching an event.
	 */
	refresh(): void
}

/**
 * Configures the least distance between the two values of a range interval.
 *
 * @remarks
 * A host a plugin boots resolves `gap` as default `0`, then the plugin option, then the host's
 * `data-vn-gap`. A factory call that passes options resolves `gap` as default `0`, then that
 * markup, then its own option; the plugin's option does not carry over.
 *
 * @example
 * ```ts
 * const options: VeneerIntervalOptions = { gap: 5 }
 * ```
 */
export interface VeneerIntervalOptions {
	/** Sets the least distance between `low` and `high`, in value units, as a nonnegative multiple of a numeric `step` at most `max - min`. Default: `0`. */
	readonly gap?: number
}

/**
 * Carries the validated direct range inputs and shared numeric scale of an interval host.
 *
 * @example
 * ```ts
 * function readLimits(anatomy: VeneerIntervalAnatomy): readonly [number, number] {
 * 	return [anatomy.min, anatomy.max]
 * }
 * ```
 */
export interface VeneerIntervalAnatomy {
	/** Names the first direct `<input type="range">` child, which holds the low value. */
	readonly low: HTMLInputElement
	/** Names the second direct `<input type="range">` child, which holds the high value. */
	readonly high: HTMLInputElement
	/** Gives the shared numeric minimum of both inputs. */
	readonly min: number
	/** Gives the shared numeric maximum of both inputs. */
	readonly max: number
	/** Gives the shared numeric step of both inputs, or `'any'`. */
	readonly step: number | 'any'
}

/** Carries physical pane geometry used by one captured gesture. */
export interface VeneerSplitterGeometry {
	readonly start: number
	readonly end: number
	readonly span: number
	readonly sign: 1 | -1
}

/** Carries a captured pointer's starting size, physical geometry, and observers. */
export interface VeneerSplitterGesture {
	readonly pointer: number
	readonly coordinate: number
	readonly size: number
	readonly expansion: number
	readonly geometry: VeneerSplitterGeometry
	/** Watches the host's box and the disabled state until the gesture ends. */
	readonly observers: ReadonlyArray<ResizeObserver | MutationObserver>
}

/** Names the nine resting places of a floater on its three-by-three logical grid. */
export type VeneerFloaterPlace =
	| 'top-start'
	| 'top'
	| 'top-end'
	| 'start'
	| 'center'
	| 'end'
	| 'bottom-start'
	| 'bottom'
	| 'bottom-end'

/** Carries a floater rest or live position as inline and block fractions from 0 to 1. */
export interface VeneerFloaterPoint {
	/** Carries the inline fraction, 0 at the start edge and 1 at the end edge. */
	readonly inline: number
	/** Carries the block fraction, 0 at the top edge and 1 at the bottom edge. */
	readonly block: number
}

/** Names a floater rest as either a named place or a free point of two fractions. */
export type VeneerFloaterSpot = VeneerFloaterPlace | VeneerFloaterPoint

/** Describes one movable floater host and its lifetime. */
export interface VeneerFloaterInterface extends VeneerComponentInterface {
	/** Returns the named place at rest, absent when resting at a free point. */
	readonly place: VeneerFloaterPlace | undefined
	/** Returns the fractions at rest; a named place reports its own pair. */
	readonly point: VeneerFloaterPoint
	/** Reports an active captured pointer gesture. */
	readonly captured: boolean
	/**
	 * Proposes a rest and writes its attributes when accepted.
	 * @param to - Requested named place or free point of two fractions from 0 to 1.
	 * @returns Whether a change committed.
	 */
	move(to: VeneerFloaterSpot): boolean
}

/** Configures the initial rest, reachable places, free release, keyboard step, and hooks. */
export interface VeneerFloaterOptions {
	/** Sets the initial named place. Booted by a plugin: default `'bottom-end'`, the plugin option, then the host's `data-vn-place`. A factory call that passes options: default `'bottom-end'`, the host's `data-vn-place`, then this option; the plugin's option does not carry over. */
	readonly place?: VeneerFloaterPlace
	/** Sets the initial free point, requiring `free` and no `place`. Booted by a plugin: the plugin option, then the host's `data-vn-inline` and `data-vn-block`. A factory call that passes options: the host's pair, then this option; the plugin's option does not carry over. */
	readonly point?: VeneerFloaterPoint
	/** Lists the places a release, press, and arrow key can reach, in press order. Booted by a plugin: default the eight edge places clockwise from `'top-start'`, the plugin option, then the host's `data-vn-places`. A factory call that passes options: default, the host's `data-vn-places`, then this option; the plugin's option does not carry over. */
	readonly places?: readonly VeneerFloaterPlace[]
	/** Keeps a released point instead of snapping to the nearest listed place when true. Booted by a plugin: default false, the plugin option, then the presence of the host's `data-vn-free`. A factory call that passes options: default false, that presence, then this option; the plugin's option does not carry over. */
	readonly free?: boolean
	/** Sets the keyboard percentage step of free room in the free form. Booted by a plugin: default 5, the plugin option, then the host's `data-vn-step`. A factory call that passes options: default 5, the host's `data-vn-step`, then this option; the plugin's option does not carry over. */
	readonly step?: number
	/** Supplies lifetime hooks; {@link VeneerFloaterEventMap} declares cancelability. */
	readonly on?: ComponentHooks<VeneerFloaterEventMap>
}

/** Carries one proposed or committed transition of a floater rest. */
export interface VeneerFloaterChange {
	readonly from: VeneerFloaterSpot
	readonly to: VeneerFloaterSpot
	readonly by: 'pointer' | 'keyboard' | 'api'
}

/** Maps captured gesture and rest transition notifications for a floater. */
export interface VeneerFloaterEventMap {
	/** Cancelable. Proposes a captured pointer gesture before it begins; prevention refuses the gesture. */
	readonly start: CustomEvent<{ readonly from: VeneerFloaterSpot }>
	/** Cancelable. Proposes a rest transition before attributes commit; prevention refuses the change. */
	readonly move: CustomEvent<VeneerFloaterChange>
	/** Not cancelable. Reports a committed rest transition after attributes are written. */
	readonly change: CustomEvent<VeneerFloaterChange>
	/** Not cancelable. Reports a captured pointer gesture completion after cleanup; `aborted` reports whether it returned to its origin. */
	readonly end: CustomEvent<{
		readonly from: VeneerFloaterSpot
		readonly to: VeneerFloaterSpot
		readonly aborted: boolean
	}>
}

/** Carries the validated grip and optional direct toolbar of a floater host. */
export interface VeneerFloaterAnatomy {
	readonly grip: HTMLButtonElement
	readonly toolbar: HTMLElement | undefined
}

/** Carries the measured free room of one captured floater gesture along both axes. */
export interface VeneerFloaterGeometry {
	readonly inline: number
	readonly block: number
	readonly sign: 1 | -1
}

/** Carries one pointer position of a floater gesture and the time of its event in milliseconds. */
export interface VeneerFloaterTrace {
	readonly time: number
	readonly x: number
	readonly y: number
}

/** Carries a captured floater pointer gesture's starting rest, coordinates, geometry, and observers. */
export interface VeneerFloaterGesture {
	readonly pointer: number
	readonly x: number
	readonly y: number
	readonly origin: VeneerFloaterSpot
	readonly start: VeneerFloaterPoint
	readonly current: VeneerFloaterPoint
	readonly moved: boolean
	readonly geometry: VeneerFloaterGeometry
	/** Lists the positions of the last moment in order, the latest last; empty before the first move. */
	readonly traces: readonly VeneerFloaterTrace[]
	/** Watches the host's visibility and grip membership until the gesture ends. */
	readonly observers: ReadonlyArray<ResizeObserver | MutationObserver>
}

/** Configures one arrow-key step calculation for a floater. */
export interface VeneerFloaterStepOptions {
	readonly places: readonly VeneerFloaterPlace[]
	readonly free: boolean
	readonly step: number
	readonly rtl: boolean
}

/** Describes the resizable columns of a native table and the widths the user chose for them. */
export interface VeneerResizerInterface extends VeneerComponentInterface {
	/** Returns each header cell's percentage of the header row, absent while the table keeps its authored layout. */
	readonly sizes: readonly number[] | undefined
	/** Reports an active captured pointer gesture. */
	readonly captured: boolean
	/**
	 * Proposes a column percentage and gives the difference to the next column, within both columns' minimums.
	 * @param column - Index of a header cell that holds a separator.
	 * @param size - Requested percentage of the header row.
	 * @returns Whether a change committed.
	 */
	resize(column: number, size: number): boolean
	/**
	 * Proposes the authored layout and drops every width the resizer holds.
	 * @returns Whether a change committed.
	 */
	clear(): boolean
}

/**
 * Configures column minimums, the keyboard step, and hooks.
 * @remarks
 * `min` is the narrowest column in CSS pixels, and a column never narrows past its content either.
 * `step` is the keyboard step as a percentage of the header row.
 */
export interface VeneerResizerOptions {
	/** Sets the narrowest column in CSS pixels. Default: 48. */
	readonly min?: number
	/** Sets the keyboard percentage step. Default: 2. */
	readonly step?: number
	/** Supplies lifetime hooks. Start and resize are cancelable. */
	readonly on?: ComponentHooks<VeneerResizerEventMap>
}

/** Carries one proposed or committed transition of the column widths, absent for the authored layout. */
export interface VeneerResizerChange {
	readonly from: readonly number[] | undefined
	readonly to: readonly number[] | undefined
	readonly by: 'pointer' | 'keyboard' | 'api' | 'restore'
}

/** Maps captured gesture and column-width transition notifications. */
export interface VeneerResizerEventMap {
	/** Cancelable. Announces a captured pointer gesture before it begins; preventing the event refuses the gesture. Keyboard, double click, and API changes emit no start. */
	readonly start: CustomEvent<{ readonly column: number }>
	/** Cancelable. Proposes a transition before any width is written; every change trades width with the next column too. Preventing the event refuses the change. */
	readonly resize: CustomEvent<VeneerResizerChange>
	/** Not cancelable. Reports a committed transition after the widths are written; every change also moves the next column. */
	readonly change: CustomEvent<VeneerResizerChange>
	/** Not cancelable. Closes a captured pointer gesture after its capture is released, and reports whether the widths were rolled back. Keyboard, double click, and API changes emit no end. */
	readonly end: CustomEvent<{ readonly column: number; readonly aborted: boolean }>
}

/** Carries a table's validated header row and the separator of each column that holds one. */
export interface VeneerResizerAnatomy {
	readonly cells: readonly HTMLTableCellElement[]
	readonly separators: ReadonlyMap<number, HTMLElement>
}

/** Carries measured column percentages, content minimums, the header row width, and its physical order. */
export interface VeneerResizerGeometry {
	readonly sizes: readonly number[]
	readonly floors: readonly number[]
	readonly width: number
	readonly sign: 1 | -1
}

/** Carries a captured pointer's column, the widths before it, and its starting geometry. */
export interface VeneerResizerGesture {
	readonly pointer: number
	readonly coordinate: number
	readonly column: number
	readonly sizes: readonly number[] | undefined
	readonly geometry: VeneerResizerGeometry
}

/**
 * Records authored and latest projected values of an owned DOM property.
 * @remarks
 * The `class` category names one class token. The `value` of its `original` and of its `projected` holds the empty string while the token is present and `null` while it is absent, so restoration restores the authored membership only while the live membership still equals the projected one.
 */
export interface VeneerProjectionEntry {
	readonly element: HTMLElement
	readonly name: string
	readonly category: 'attribute' | 'style' | 'class'
	readonly original: { readonly value: string | null; readonly priority: string }
	readonly projected: { readonly value: string | null; readonly priority: string }
}

/**
 * Carries the validated parts of one input-driven listbox.
 *
 * @remarks
 * `readListboxAnatomy` is the shared anatomy contract. The frame is the listbox's closest `[popover]` ancestor-or-self inside the host, which must be `popover="manual"`, compared case-insensitively; without one the frame is the listbox's parent, an in-flow list. Each composing engine adds its presentation requirement on the frame's `popover`. `readAutocompleteAnatomy` alone reads an anatomy whose field is a `textarea`, on a host that carries `data-vn-caret`.
 *
 * @example
 * ```ts
 * function readField(anatomy: VeneerListboxAnatomy): HTMLInputElement {
 * 	return anatomy.input
 * }
 * ```
 */
export interface VeneerListboxAnatomy<
	TField extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement,
> {
	/** Names the marked host that wraps the field's box and the frame. */
	readonly host: HTMLElement
	/** Names the host's one text-like native field, which carries `autocomplete="off"`. */
	readonly input: TField
	/** Names the manual popover or in-flow parent that holds the listbox and the empty row. */
	readonly frame: HTMLElement
	/** Names the host's one `[role="listbox"]` element. */
	readonly listbox: HTMLElement
	/** Names the frame's `data-vn-empty` row beside the listbox; absent when the author supplies none. */
	readonly empty: HTMLElement | undefined
}

/**
 * Carries one option's submitted value and displayed label.
 *
 * @example
 * ```ts
 * const option: VeneerListboxOption = { value: 'gdansk', label: 'Gdańsk' }
 * ```
 */
export interface VeneerListboxOption {
	/** Carries `data-vn-value`, or the label when the option declares none. */
	readonly value: string
	/** Carries `data-vn-label`, or the option's text with whitespace collapsed and trimmed. */
	readonly label: string
}

/**
 * Carries one matched span in source text indices, end exclusive.
 *
 * @example
 * ```ts
 * const range: VeneerListboxRange = { start: 0, end: 3 }
 * ```
 */
export interface VeneerListboxRange {
	/** Names the first matched source index. */
	readonly start: number
	/** Names the source index after the last matched character. */
	readonly end: number
}

/**
 * Carries folded text and the source index of each folded code unit.
 *
 * @remarks
 * `offsets` holds one entry per folded code unit and a final entry equal to the source length.
 *
 * @example
 * ```ts
 * const fold: VeneerListboxFold = { text: 'gdansk', offsets: [0, 1, 2, 3, 4, 5, 6] }
 * ```
 */
export interface VeneerListboxFold {
	/** Carries the case- and mark-folded text. */
	readonly text: string
	/** Maps each folded code unit to the start of its source code point. */
	readonly offsets: readonly number[]
}

/**
 * Carries one option's words, folded one time for every query that reads them.
 *
 * @example
 * ```ts
 * const words: VeneerListboxEntry = computeListboxEntry('Copy the note', 'Copy the note', 'clipboard')
 * ```
 */
export interface VeneerListboxEntry {
	/** Carries the option's text outside its asides, as it stands in the option. */
	readonly text: string
	/** Carries the option's label, by which the best match is chosen. */
	readonly label: string
	/** Carries the option's `data-vn-keywords`, empty when it declares none. */
	readonly keywords: string
	/** Carries the folded text, whose matches the listbox paints. */
	readonly fold: VeneerListboxFold
	/** Carries the folded label with its whitespace collapsed. */
	readonly name: string
	/** Carries the folded keywords, which match and are never painted. */
	readonly aliases: string
}

/**
 * Carries one proposed or committed option choice.
 *
 * @example
 * ```ts
 * function readPick(selection: VeneerListboxSelection): string {
 * 	return selection.value
 * }
 * ```
 */
export interface VeneerListboxSelection {
	/** Names the chosen option element. */
	readonly option: HTMLElement
	/** Carries the option's value. */
	readonly value: string
	/** Carries the option's label. */
	readonly label: string
	/** Names the input path: a key, a pointer click or tap, a method call, or the field losing focus. */
	readonly by: 'keyboard' | 'pointer' | 'api' | 'blur'
}

/**
 * Receives a commit request from Enter, Tab on a popup, a click, or a tap.
 *
 * @example
 * ```ts
 * const select: VeneerListboxSelectHandler = (option) => option.click()
 * ```
 */
export type VeneerListboxSelectHandler = (
	option: HTMLElement,
	by: VeneerListboxSelection['by'],
) => void

/**
 * Returns the polite status sentence for a filter result; an empty string announces nothing.
 *
 * @remarks
 * `count` is the enabled matches that are not pinned, and `disabled` is the disabled options that show beside them, so a handler can say that a match is not available. `more` is `true` while a limit keeps further matches out of the list.
 *
 * @example
 * ```ts
 * const describe: VeneerListboxDescribeHandler = (count) => `${count} contacts`
 * ```
 */
export type VeneerListboxDescribeHandler = (
	count: number,
	query: string,
	disabled: number,
	more: boolean,
) => string

/**
 * Decides whether an option lists before its words are read.
 *
 * @remarks
 * `true` lists the option whatever the query and the limit, `false` hides it, pinned or not, and `undefined` leaves the option to the query. The engine asks the handler about the `data-vn-empty` row too, and `false` hides that row.
 *
 * @example
 * ```ts
 * const admit: VeneerListboxAdmitHandler = (option) => (option.dataset.kind === 'port' ? undefined : false)
 * ```
 */
export type VeneerListboxAdmitHandler = (option: HTMLElement) => boolean | undefined

/**
 * Decides whether typed text shows the list, given the count of enabled matches that are not pinned and the query.
 *
 * @remarks
 * Explicit opening requests ignore this gate.
 *
 * @example
 * ```ts
 * const when: VeneerListboxWhenHandler = (count, query) => query.trim() !== ''
 * ```
 */
export type VeneerListboxWhenHandler = (count: number, query: string) => boolean

/**
 * Carries a listbox's expansion, active option, and match count as one reading.
 *
 * @example
 * ```ts
 * function describe(state: VeneerListboxState): string {
 * 	return state.shown ? `${state.count} matches` : 'closed'
 * }
 * ```
 */
export interface VeneerListboxState {
	/** If `true`, the list shows; if `false`, it is collapsed. */
	readonly shown: boolean
	/** Returns the active option, absent when none is active. */
	readonly current: HTMLElement | undefined
	/** Returns the number of enabled visible options that are not pinned. */
	readonly count: number
}

/**
 * Receives a listbox's state after its expansion, active option, or match count changes.
 *
 * @remarks
 * The engine reports one time for the changes of one task, with the values read when it reports, and never after `destroy`.
 *
 * @example
 * ```ts
 * const state: VeneerListboxStateHandler = (reading) => console.log(reading.count)
 * ```
 */
export type VeneerListboxStateHandler = (state: VeneerListboxState) => void

/**
 * Configures the shared listbox engine.
 *
 * @remarks
 * `automatic` activates the best enabled match, or an enabled pinned option when nothing matches, after a typed filter or an explicit filter or show request; a mutation refresh keeps the active option while it remains a candidate and moves it to a candidate that reads the same value when its node is removed. The best match is the first option whose whole label the query names, then the first whose label the query starts, then the first with every word of the query at the start of one of its words, then the first that holds the query in its text, then the first that its keywords or a remote source match; the rows keep their order. `describe` words the status sentence. `min` holds a shorter query back and lists no option for it but a pinned one. `when` gates typed text and its remote response, while `show()` here and on a composing engine opens on request; a list with no visible option or row never shows, except while a query runs under `delay`. `select` receives every commit request; the engine writes nothing on its own commit.
 *
 * @example
 * ```ts
 * const options: VeneerListboxOptions = { select: (option) => option.click() }
 * ```
 */
export interface VeneerListboxOptions {
	/**
	 * Receives debounced remote queries when the host declares `data-vn-filter="none"`.
	 * @remarks
	 * Clear the host's `aria-busy` for a void call, or return a promise that resolves only after option writes are initiated to clear `aria-busy` after pending option mutations settle and rejects to fail the query as `fail()` does.
	 */
	readonly query?: (query: VeneerListboxQuery) => Promise<void> | void
	/** If `true`, a typed filter or explicit filter or show request activates the best enabled match, or an enabled pinned option when nothing matches, and Home and End keep the active option; if `false`, typing, Home, and End clear it. A mutation refresh preserves an active option that remains a candidate. Default: false. */
	readonly automatic?: boolean
	/** Names the least count of characters, spaces at the ends left out, that sends a query or lists a match. Default: 0. */
	readonly min?: number
	/** If `true`, a press on the closed field opens the matches of its text, or every option over an empty field, and a remote host asks for a text its rows do not answer; if `false`, a press moves the caret alone. Default: false. */
	readonly pressable?: boolean
	/** Admits or hides an option before the query reads it. Default: the query decides for every option. */
	readonly admit?: VeneerListboxAdmitHandler
	/** Names the most matching options that show, the best matches first and in the author's order; a pinned option that carries `data-vn-more` shows only while more match. Default: every match shows, and `data-vn-more` has no effect. */
	readonly limit?: number
	/** Names the milliseconds the host stays busy before the `data-vn-slow` row shows and the host carries `data-vn-slow`. Default: the row shows at once, and the host carries nothing. */
	readonly delay?: number
	/** Supplies the status sentence. Default: `describeListboxCount`. */
	readonly describe?: VeneerListboxDescribeHandler
	/** Gates typed text and its remote response; explicit opening requests ignore this gate. Default: typed text always shows it. */
	readonly when?: VeneerListboxWhenHandler
	/** Receives the state after each change of the expansion, the active option, or the match count. Default: no report. */
	readonly state?: VeneerListboxStateHandler
	/** Receives every commit request. */
	readonly select: VeneerListboxSelectHandler
}

/** Carries remote suggestion text and the signal that invalidates its response.
 * @example
 * ```ts
 * function canceled(query: VeneerListboxQuery): boolean { return query.signal.aborted }
 * ```
 */
export interface VeneerListboxQuery {
	/** Carries the unmodified field text, or the word after the mark on a host that carries `data-vn-caret`. */
	readonly query: string
	/** Aborts when another input or composition supersedes this request, the field is dismissed, or the engine is destroyed. */
	readonly signal: AbortSignal
}

/**
 * Describes the input-driven listbox every listbox kind composes.
 *
 * @remarks
 * DOM focus stays on the input. The engine projects the input's combobox contract, the active option, the filter's `hidden` writes, and the host's `data-vn-shown`, and restores each projection on `destroy` while it still equals the engine's last write.
 *
 * A `textarea` whose host names a mark in `data-vn-caret` is queried by the word at the caret that opens with the mark, without the mark. The list opens at that word, closes while the caret stands in no such word, and a write replaces that word alone. The text area keeps its own role.
 *
 * @example
 * ```ts
 * function open(listbox: VeneerListboxInterface): boolean {
 * 	return listbox.shown || listbox.show()
 * }
 * ```
 */
export interface VeneerListboxInterface extends VeneerComponentInterface {
	/** Returns the borrowed text-like field. */
	readonly input: HTMLInputElement | HTMLTextAreaElement
	/** Returns the manual popover or in-flow parent that holds the listbox. */
	readonly frame: HTMLElement
	/** Returns the `[role="listbox"]` element. */
	readonly listbox: HTMLElement
	/** Reports the engine's admitted expansion, projected onto the input's `aria-expanded` and the host's expanded marker. External projection writes do not change this state. */
	readonly shown: boolean
	/** Returns the active option, absent when none is active. */
	readonly current: HTMLElement | undefined
	/** Returns the number of enabled visible options that are not pinned, from the live options' `hidden`, the `hidden` attribute of their ancestors inside the listbox, and their disabled state, or zero while the host reads `aria-busy="true"`. */
	readonly count: number
	/** Reports whether the last query failed, no later one was sent, and the field still holds its text. */
	readonly failed: boolean
	/**
	 * Filters options by folded tokens, paints the matches, schedules the status sentence, and returns the enabled match count.
	 * @param query - Text whose whitespace-separated tokens every visible option that is not pinned contains outside its asides or in its `data-vn-keywords`. Default: none, which lists every option under any `min` until the next text or close.
	 * @returns The number of visible enabled options that are not pinned.
	 */
	filter(query?: string): number
	/**
	 * Filters by the input's text and shows the list.
	 * @returns True if the list became shown; false when it already shows, the input is unavailable, or nothing would show.
	 * @remarks
	 * Opens on request, independently of the typed-text gate of `when`.
	 */
	show(): boolean
	/**
	 * Hides the list, clears the active option, the painted matches, and a pending status sentence.
	 * @returns True if the list was shown; false otherwise.
	 */
	hide(): boolean
	/**
	 * Makes a visible enabled option active, or clears the active option with undefined.
	 * @param option - Option to activate, or undefined to clear.
	 * @returns True if the active option changed; false otherwise.
	 */
	activate(option: HTMLElement | undefined): boolean
	/**
	 * Reports whether the author, rather than a filter of this engine, keeps an option out of the list.
	 * @param option - Option of this listbox.
	 * @returns True if the option or an ancestor inside the listbox carries a `hidden` attribute the engine did not write; false otherwise.
	 */
	excludes(option: HTMLElement): boolean
	/**
	 * Moves the active option to the next visible enabled option, wrapping.
	 * @returns True if the active option moved; false when the list is collapsed or holds no candidate.
	 */
	next(): boolean
	/**
	 * Moves the active option to the previous visible enabled option, wrapping.
	 * @returns True if the active option moved; false when the list is collapsed or holds no candidate.
	 */
	previous(): boolean
	/**
	 * Writes text into the input as the platform's suggestion insertion does, without refiltering.
	 * @param text - Replacement text.
	 * @returns True if the text was written; false after destruction.
	 * @remarks
	 * The engine sets the value, moves the caret to the end of the written text, and dispatches a bubbling `input` event with `inputType` `insertReplacementText` and then a bubbling `change` event. In a text area the text replaces the word at the caret and leaves the rest, a space follows it where none does, and the caret stands after that space.
	 */
	write(text: string): boolean
	/**
	 * Reports that the running query failed: shows the `data-vn-failed` row in place of the options and announces it.
	 * @returns True if the last sent query failed; false when none stands, the query waits for its debounce, or it failed before.
	 * @remarks
	 * The engine clears the host's `aria-busy`. A rejected promise of the `query` handler does the same. The failure stands while the text it answers stands in the field, so a reopened list shows it again, and the next query clears it.
	 */
	fail(): boolean
	/**
	 * Sends the last query text again, with no debounce.
	 * @returns True if the query was sent; false after destruction, before a first query, after a canceled one, and on a host that sends none.
	 * @remarks
	 * A focused control of the frame, such as a Retry button in the `data-vn-failed` row, hands its focus to the input first.
	 */
	retry(): boolean
}

/**
 * Describes a free-text field whose suggestions show in a popup listbox.
 *
 * @example
 * ```ts
 * function pick(autocomplete: VeneerAutocompleteInterface, option: HTMLElement): boolean {
 * 	return autocomplete.select(option)
 * }
 * ```
 */
export interface VeneerAutocompleteInterface extends VeneerComponentInterface {
	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	readonly choices: VeneerListboxInterface | undefined
	/** Returns the borrowed text-like input, or the text area of a host that carries `data-vn-caret`. */
	readonly input: HTMLInputElement | HTMLTextAreaElement
	/** Returns the `[role="listbox"]` element. */
	readonly listbox: HTMLElement
	/** If `true`, the popup shows; if `false`, it is closed. */
	readonly shown: boolean
	/** Returns the active option, absent when none is active. */
	readonly current: HTMLElement | undefined
	/**
	 * Opens the popup over the matches of the input's text.
	 * @returns True if the popup opened; false when it already shows or nothing would show.
	 * @remarks
	 * Opens on request, including blank text; the nonblank gate applies to typing and its remote response.
	 */
	show(): boolean
	/**
	 * Closes the popup and keeps the text.
	 * @returns True if the popup closed; false when it was closed.
	 */
	hide(): boolean
	/**
	 * Commits an option through the cancelable select event.
	 * @param option - Enabled option of this field's listbox.
	 * @returns True if the value was written; false when the field is disabled or read-only, the option is refused, or the select event is prevented.
	 */
	select(option: HTMLElement): boolean
	/**
	 * Empties the field and dispatches the input and change events a person's edit does.
	 * @remarks
	 * Does nothing after destruction or while a commit runs, and closes an open list alone while the field is disabled or read-only.
	 */
	clear(): void
}

/**
 * Maps autocomplete hooks to the events their wire names dispatch.
 *
 * @example
 * ```ts
 * type Select = VeneerAutocompleteEventMap['select']
 * ```
 */
export interface VeneerAutocompleteEventMap {
	/**
	 * Requests suggestions after the host's debounce.
	 * @remarks
	 * The next input or teardown aborts the signal, and a returned promise that resolves after option writes clears `aria-busy` or fails the query on rejection.
	 */
	readonly query: CustomEvent<VeneerListboxQuery>
	/** Cancelable. Proposes a commit before any write; prevention keeps the text and the popup. */
	readonly select: CustomEvent<VeneerListboxSelection>
	/** Reports the written value after the input and change events and the popup's closing. */
	readonly change: CustomEvent<VeneerListboxSelection>
	/** Reports the listbox's state after its expansion, active option, or match count changes. */
	readonly state: CustomEvent<VeneerListboxState>
}

/**
 * Configures the autocomplete's press, least text, status sentence, and initial hooks.
 *
 * @remarks
 * A host a plugin boots resolves `pressable` and `min` as default, then the plugin option, then the host's `data-vn-pressable` and `data-vn-min`. A factory call that passes options resolves them as default, then that markup, then its own options; the plugin's options do not carry over.
 *
 * @example
 * ```ts
 * const options: VeneerAutocompleteOptions = { describe: (count) => `${count} contacts` }
 * ```
 */
export interface VeneerAutocompleteOptions {
	/** If `true`, a press on the field opens the matches of its text, or every option over an empty field; if `false`, a press moves the caret alone. Default: false, or true while the host carries `data-vn-pressable`. */
	readonly pressable?: boolean
	/** Names the least count of characters, spaces at the ends left out, that sends a query or lists a match. Default: 0, or the host's `data-vn-min` where it holds a valid number. */
	readonly min?: number
	/** Supplies the status sentence. Default: `describeListboxCount`. */
	readonly describe?: VeneerListboxDescribeHandler
	/** Supplies hooks for this component lifetime. Only select is cancelable. Default: none. */
	readonly on?: ComponentHooks<VeneerAutocompleteEventMap>
}

/**
 * Describes a command palette: a filtered list of actions inside the engine's Bootstrap modal.
 *
 * @remarks
 * The palette borrows the host's live modal or constructs and owns one. Opening empties the query, lists the options of the first page with the first active, and focuses the input. An activation hides the modal, returns focus to the element focused before it opened, and then clicks the option, so a link navigates, a `button` with `command` and `commandfor` runs its invoker command, and any other option reaches its own click listener.
 *
 * Three attributes change what a commit does. An option with `data-vn-confirm` runs on its second commit. An option with `data-vn-stay` takes its click while the palette stays open. An option with `data-vn-opens` opens the `data-vn-page` container it names, and Escape, Backspace in the empty field, and the button beside the page's label each go back one page.
 *
 * @example
 * ```ts
 * function open(palette: VeneerPaletteInterface): void {
 * 	if (palette.modal.phase === 'hidden') palette.modal.show()
 * }
 * ```
 */
export interface VeneerPaletteInterface extends VeneerComponentInterface {
	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	readonly choices: VeneerListboxInterface | undefined
	/** Returns the borrowed or owned modal that shows the palette. */
	readonly modal: BootstrapModalInterface
	/** Returns the borrowed text-like input. */
	readonly input: HTMLInputElement
	/** Returns the `[role="listbox"]` element. */
	readonly listbox: HTMLElement
	/** Returns the active option, absent when none is active. */
	readonly current: HTMLElement | undefined
	/**
	 * Activates an option through the cancelable select event: after the modal hides, in place for an option that carries `data-vn-stay`, or by opening the page `data-vn-opens` names.
	 * @param option - Enabled option of this palette's open page, or a recent copy of one.
	 * @returns True if the modal began hiding toward the activation, the option ran in place, or its page opened; false when the palette is not shown, the option is refused or took the first of its two presses, or the select event or the modal's hide is prevented.
	 */
	select(option: HTMLElement): boolean
	/**
	 * Opens a named page, and shows the palette on it when the palette is hidden.
	 * @param target - Page to open and the words its label and its field show.
	 * @returns True if the page opened or the modal began showing toward it; false for a name no container declares, during a transition of the modal, or when the show is prevented.
	 */
	open(target: VeneerPaletteTarget): boolean
}

/**
 * Names a palette page to open and the words of its label and its field.
 *
 * @example
 * ```ts
 * const target: VeneerPaletteTarget = { page: 'status', label: 'DSP-2051' }
 * ```
 */
export interface VeneerPaletteTarget {
	/** Names the container by its `data-vn-page` value. */
	readonly page: string
	/** Supplies the words beside the field. Default: the container's accessible name, or the page's name when it has none. */
	readonly label?: string
	/** Supplies the field's placeholder while the page is open. Default: the container's `data-vn-placeholder`, or the field's own placeholder. */
	readonly placeholder?: string
}

/**
 * Carries the page a palette shows and the words of its label and its field.
 *
 * @example
 * ```ts
 * const view: VeneerPaletteView = { page: 'status', label: 'DSP-2051' }
 * ```
 */
export interface VeneerPaletteView {
	/** Names the open page, absent on the first one. */
	readonly page: string | undefined
	/** Carries the words beside the field, empty on the first page. */
	readonly label: string
	/** Carries the placeholder a script gave the page; absent for the container's own. */
	readonly placeholder?: string | undefined
}

/**
 * Carries a palette page to go to with the text its field takes.
 *
 * @example
 * ```ts
 * const step: VeneerPaletteStep = { page: 'status', label: 'DSP-2051', text: 'late' }
 * ```
 */
export interface VeneerPaletteStep extends VeneerPaletteView {
	/** Carries the text the field takes. */
	readonly text: string
}

/**
 * Carries the option that waits for its second press.
 *
 * @example
 * ```ts
 * function release(gate: VeneerPaletteGate): void {
 * 	clearTimeout(gate.timer)
 * 	gate.note.remove()
 * }
 * ```
 */
export interface VeneerPaletteGate {
	/** Names the armed option, or the armed recent copy of one. */
	readonly option: HTMLElement
	/** Names the element whose words ask for the second press. */
	readonly note: HTMLElement
	/** Ends the wait. */
	readonly timer: ReturnType<typeof setTimeout>
}

/**
 * Carries one proposed palette choice.
 *
 * @example
 * ```ts
 * function readText(selection: VeneerPaletteSelection): string {
 * 	return selection.query ?? selection.label
 * }
 * ```
 */
export interface VeneerPaletteSelection extends VeneerListboxSelection {
	/** If `true`, Control or Meta was held for the choice; if `false`, neither was. */
	readonly secondary: boolean
	/** Carries the typed text without its outer spaces for an option that holds a `data-vn-query` element, absent for any other option. */
	readonly query: string | undefined
}

/**
 * Maps palette hooks to the events their wire names dispatch.
 *
 * @example
 * ```ts
 * type Select = VeneerPaletteEventMap['select']
 * ```
 */
export interface VeneerPaletteEventMap {
	/**
	 * Requests options under `data-vn-filter="none"`, after the debounce for typed text and at once when a page opens.
	 * @remarks
	 * The next input, a page change, a close, or teardown aborts the signal, and a returned promise that resolves after option writes clears `aria-busy` or fails the query on rejection.
	 */
	readonly query: CustomEvent<VeneerListboxQuery>
	/** Cancelable. Proposes an activation before the modal hides, the option runs in place, or its page opens; prevention keeps the palette as it stands. The detail names the source option, never a recent copy. */
	readonly select: CustomEvent<VeneerPaletteSelection>
	/** Reports the listbox's state after its expansion, active option, or match count changes. */
	readonly state: CustomEvent<VeneerListboxState>
}

/**
 * Configures the palette's shortcut, list length, source, recent rows, status sentence, and initial hooks.
 *
 * @remarks
 * A host a plugin boots resolves `shortcut` and `limit` as default, then the plugin option, then the host's `data-vn-shortcut` and `data-vn-limit`. A factory call that passes options resolves them as default, then that markup, then its own options; the plugin's options do not carry over.
 *
 * @example
 * ```ts
 * const options: VeneerPaletteOptions = { shortcut: 'k' }
 * ```
 */
export interface VeneerPaletteOptions {
	/** Names the one letter or digit that, with Control or Meta, opens and closes the palette from anywhere in its document; an explicit `undefined` turns off the one the markup names. Default: no shortcut, or the host's `data-vn-shortcut`. */
	readonly shortcut?: string | undefined
	/** Names the most matching options that show, recent copies left out of the count. Default: every match, or the host's `data-vn-limit` where it holds a valid number. */
	readonly limit?: number
	/** Names the milliseconds a source works before the `data-vn-slow` row shows and the host carries `data-vn-slow`. Default: 150. */
	readonly delay?: number
	/** Groups what the `data-vn-recent` group lists: `limit`, the most rows, 5 by default, and `values`, the `data-vn-value` of each row it starts with, most recent first and none by default. The application stores the choices. */
	readonly recent?: { readonly limit?: number; readonly values?: readonly string[] }
	/** Supplies the status sentence. Default: `describeListboxCount`. */
	readonly describe?: VeneerListboxDescribeHandler
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerPaletteEventMap>
}

/**
 * Describes an action menu on a Dropdown toggle that its named targets also open as their context menu.
 *
 * @remarks
 * The menu borrows the toggle's live Dropdown or constructs and owns one, and the Dropdown keeps its own show, hide, placement, and keys. A secondary click, the Menu key, or Shift+F10 on a target opens the menu anchored on its toggle, or at the request with the `detached` option, while the toggle is enabled, and leaves the browser's own menu to a disabled toggle. A keyboard invocation focuses the first enabled item; a pointer invocation leaves focus on the toggle. The origin is the element inside the target that held focus at invocation, or else the target; a request from inside the menu or the toggle keeps an open menu's origin, or takes the target while the menu is closed. After the menu hides, focus inside the menu moves to the origin, an Escape that closes the menu while the toggle holds focus moves it there too, and the toggle's next focus forwards to the origin until the next key press or pointer press; an origin that is disconnected or cannot take focus leaves focus on the toggle.
 *
 * @example
 * ```ts
 * function close(menu: VeneerMenuInterface): void {
 * 	if (menu.dropdown.isShown()) menu.dropdown.hide()
 * }
 * ```
 */
export interface VeneerMenuInterface extends VeneerComponentInterface {
	/** Returns the borrowed or owned Dropdown that shows the menu. */
	readonly dropdown: BootstrapDropdownInterface
}

/**
 * Configures the targets whose context menu the action menu replaces.
 *
 * @example
 * ```ts
 * const options: VeneerMenuOptions = { targets: [document.body] }
 * ```
 */
export interface VeneerMenuOptions {
	/** Lists the elements whose secondary click, Menu key, and Shift+F10 open the menu. Booted by a plugin: default none, the plugin option, then the host's `data-vn-targets` ids. A constructor call: default none, the host's `data-vn-targets` ids, then this option. */
	readonly targets?: readonly HTMLElement[]
	/** If `true`, a secondary click opens the menu at the pointer and a key request opens it at its origin; if `false`, both open it at the toggle. A press on the toggle opens it at the toggle either way. Booted by a plugin: default `false`, the plugin option, then the host's `data-vn-detached`. A constructor call: default `false`, the host's `data-vn-detached`, then this option. */
	readonly detached?: boolean
}

/**
 * Describes a group of controls that holds one Tab stop and moves the focus with the arrow keys.
 *
 * @remarks
 * An item is each `button`, `a[href]`, `input`, `select`, or `[tabindex]` element inside the host that is visible, enabled, and outside a `dropdown-menu`; an item with `aria-disabled="true"` stays one. The items are read at each key, so an item that arrives is taken in. Left and Right move, reversed in a right-to-left host, or Up and Down where the host carries `aria-orientation="vertical"`; Home and End go to the ends. A field that uses these keys itself, such as a text field or a `select`, keeps them and a Tab stop of its own.
 *
 * On a host with `role="menubar"` each item is the toggle of a Dropdown. While one menu is open, Left and Right close it and open the menu of the next item, and a mouse or a pen that enters another item opens that item's menu. The Dropdown keeps its own show, hide, placement, and keys.
 *
 * @example
 * ```ts
 * function returnToBar(rove: VeneerRoveInterface): void {
 * 	rove.current?.focus()
 * }
 * ```
 */
export interface VeneerRoveInterface extends VeneerComponentInterface {
	/** Returns a fresh snapshot of the items and the holds that restore them. The parent owns each hold and releases it during teardown. */
	readonly holds: ReadonlyMap<HTMLElement, VeneerHoldInterface>
	/** Returns the item that holds the Tab stop: the last focused item; before any focus, the item the page gives `tabindex="0"`, or else the first visible one; absent on a host with no item. */
	readonly current: HTMLElement | undefined
}

/**
 * Configures what an arrow key does at an end of the group.
 *
 * @example
 * ```ts
 * const options: VeneerRoveOptions = { wrap: true }
 * ```
 */
export interface VeneerRoveOptions {
	/** If `true`, an arrow key at one end goes to the other end; if `false`, it stays. Booted by a plugin: default `false`, the plugin option, then the host's `data-vn-rove-wrap`. A constructor call: default `false`, the host's `data-vn-rove-wrap`, then this option. */
	readonly wrap?: boolean
}

/**
 * Describes a row whose items that have no room stand in the menu of a More button.
 *
 * @remarks
 * The items are the children of the host before the part that carries `data-vn-overflow-more`. Moving, inserting, removing, or restyling items keeps their listeners, ids, focus, document order, and authored classes while folded, and `destroy()` restores the row. A folded link or button wears `dropdown-item` in place of its `nav-link` and `btn` classes. Read `closest()` on a folded item to find the menu, because its own `parentNode` still reports the row. The More toggle wears `active` and `aria-current` while a folded item is current, hides while its menu is empty, and closes an emptied open menu while handing focus inside it to the last row item. Nothing folds or unfolds during a pointer press in the row or while the menu is open, and selecting a folded tab opens the menu around itself.
 *
 * @example
 * ```ts
 * function release(overflow: VeneerOverflowInterface): void {
 * 	overflow.destroy() // every item stands in the row again
 * }
 * ```
 */
export interface VeneerOverflowInterface extends VeneerComponentInterface {
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	readonly hold: VeneerHoldInterface
}

/** Maps overflow notifications to their payloads. */
export interface VeneerOverflowEventMap {
	/** Not cancelable. Carries the count of items behind the More button after it changed. */
	readonly change: CustomEvent<{ readonly count: number }>
}

/**
 * Configures a row that folds.
 *
 * @example
 * ```ts
 * const options: VeneerOverflowOptions = { on: { change: (event) => console.log(event.detail.count) } }
 * ```
 */
export interface VeneerOverflowOptions {
	/** If `true`, the current item stays in the row while its siblings fold, and folds after them where it and More have no room together; if `false`, items fold from the end. Default: false, or true while the host carries `data-vn-overflow-pinned`. */
	readonly pinned?: boolean
	/** Supplies hooks for this component lifetime. Default: none. */
	readonly on?: ComponentHooks<VeneerOverflowEventMap>
}

/**
 * Names a command of an editor, as the `command` attribute of its button writes it.
 *
 * @example
 * ```ts
 * const command: VeneerEditorCommand = '--list'
 * ```
 */
export type VeneerEditorCommand =
	| '--bold'
	| '--italic'
	| '--code'
	| '--link'
	| '--unlink'
	| '--heading'
	| '--quote'
	| '--fence'
	| '--list'
	| '--ordered'
	| '--task'
	| '--check'
	| '--undo'
	| '--redo'

/**
 * Describes one paragraph, heading, or list item of an editor, apart from the lists inside it.
 *
 * @example
 * ```ts
 * const line: VeneerEditorLine = { tag: 'ul', depth: 1, html: 'Check the seal', selected: true }
 * ```
 */
export interface VeneerEditorLine {
	/** Names the element of the block at depth 0, or the list that holds the item. */
	readonly tag: string
	/** Counts the lists around the item; 0 for a block that stands in none. */
	readonly depth: number
	/** Holds the markup of the line without the lists inside it. */
	readonly html: string
	/** Reports whether the selection touches the line. */
	readonly selected: boolean
	/** Holds the number of the first item, on the line that opens an ordered list. Absent for a list that starts at 1. */
	readonly start?: number
	/** Reports whether the box that opens the item is checked. Absent for a line without a box. */
	readonly checked?: boolean
}

/**
 * Describes a place in an editor by its line and its character, which holds while the blocks around the line change.
 *
 * @example
 * ```ts
 * const place: VeneerEditorPlace = { line: 2, offset: 4 }
 * ```
 */
export interface VeneerEditorPlace {
	/** Counts the lines of the region before the place. */
	readonly line: number
	/** Counts the characters of the line before the place; a line break is one. */
	readonly offset: number
	/** Reports a caret in front of the first character of a mark or of the text after one. Absent for a caret that stands behind a character, and for each end of a selection. */
	readonly opens?: true
}

/**
 * Describes a selection in an editor by its two places, in the order of the document.
 *
 * @example
 * ```ts
 * const seat: VeneerEditorSeat = { start: { line: 1, offset: 0 }, end: { line: 1, offset: 4 } }
 * ```
 */
export interface VeneerEditorSeat {
	/** Holds the earlier end of the selection. */
	readonly start: VeneerEditorPlace
	/** Holds the later end, equal to the start for a caret. */
	readonly end: VeneerEditorPlace
}

/**
 * Describes one step that an Undo of an editor takes back: a command, a paste, or the words of one go.
 *
 * @example
 * ```ts
 * const step: VeneerEditorStep = { start: '<p>One</p>', end: '<p>Ones</p>', size: 1, limit: 1 }
 * ```
 */
export interface VeneerEditorStep {
	/** Holds the markup of the region before the step. */
	readonly start: string
	/** Holds the markup of the region after the step. */
	readonly end: string
	/** Counts the steps of the browser's history that the step took. */
	readonly size: number
	/** Counts the changes of the step, which the browser's own steps never pass. */
	readonly limit: number
	/** Holds the selection before a command. Absent for typed and pasted words, whose selection the browser returns itself. */
	readonly seat?: VeneerEditorSeat | undefined
}

/**
 * Describes what the commands of an editor ask of a selection.
 *
 * @example
 * ```ts
 * function takesCode({ caret, code, fenced, lines }: VeneerEditorFacts): boolean {
 * 	return lines.length === 1 && !fenced && (code !== undefined || !caret)
 * }
 * ```
 */
export interface VeneerEditorFacts {
	/** Holds the lines that the selection touches. */
	readonly lines: readonly Element[]
	/** Holds the `code` element around the whole selection; absent where none holds it all. */
	readonly code: Element | undefined
	/** Holds the link around the whole selection; absent where none holds it all. */
	readonly link: Element | undefined
	/** Reports whether the selection takes no text, or spaces alone. */
	readonly caret: boolean
	/** Reports whether a fence holds a touched line. */
	readonly fenced: boolean
	/** Reports whether either end stands in code. */
	readonly coded: boolean
}

/**
 * Describes a region that a person edits as a formatted document, and the buttons and the control that belong to it.
 *
 * @remarks
 * The region is a native `contenteditable` element, so typing, composition, spelling, and undo stay the browser's. A `button` whose `commandfor` names the host answers each command, and one Undo returns the markup before it. The engine projects `aria-pressed`, `aria-disabled`, and the classes `active` and `disabled` onto those buttons, `data-vn-editor-empty` onto a region without text, `aria-required`, `aria-invalid`, and `is-invalid` onto a region as its control says, and `aria-invalid` and `is-invalid` onto the field of a prompt whose address it refuses.
 *
 * @example
 * ```ts
 * function readDraft(editor: VeneerEditorInterface): string {
 * 	return editor.value
 * }
 * ```
 */
export interface VeneerEditorInterface extends VeneerComponentInterface {
	/** Returns the editable element that holds the document. */
	readonly region: HTMLElement
	/** Returns the `textarea` that carries the value in a form; absent on a host without one. */
	readonly control: HTMLTextAreaElement | undefined
	/** Returns the markup of the region under the markup law: `p`, `h1` to `h6`, `ul`, `ol` with its `start`, `li` with a disabled checkbox in front of the words of a task, `blockquote`, `pre` with the language class and the `data-meta` of its `code`, `strong`, `em`, `code`, `br`, and `a` with its `href`; an empty string for a region without text. */
	readonly value: string
	/** Returns a fresh snapshot of the commands whose format holds the whole selection; empty while the selection stands outside the region. */
	readonly formats: ReadonlySet<VeneerEditorCommand>
	/**
	 * Runs a command on the selection after a cancelable notification.
	 * @remarks
	 * Without a selection in the region, the command acts at the end of the text. The `--link` command takes its address from the `value` of the trigger, or else from the first `input type="url"` of the trigger's form.
	 * @param command - Command to run.
	 * @param trigger - Button that asks for the command; its popover closes after a link changes.
	 * @returns True if the command ran; false where the region takes no edit, the selection admits no such format, the address is refused, a listener prevents the command, or the editor is destroyed.
	 */
	apply(command: VeneerEditorCommand, trigger?: HTMLButtonElement): boolean
	/** Writes the value of the control into the region under the markup law, which ends the undo history there; during a composition it waits for the end. A host without a control keeps its region, and the buttons follow the selection again. */
	refresh(): void
}

/**
 * Maps editor notifications to their payloads.
 *
 * @example
 * ```ts
 * type Change = VeneerEditorEventMap['change']
 * ```
 */
export interface VeneerEditorEventMap {
	/** Cancelable. Proposes a command before any write; prevention keeps the region. Undo and Redo of a key propose none. */
	readonly command: CustomEvent<{
		readonly command: VeneerEditorCommand
		readonly trigger?: HTMLButtonElement
	}>
	/** Not cancelable. Carries the value after a person, a command, an undo, a redo, a refresh, a reset of the form, a paint of its document, or a restore of the browser changed it. */
	readonly change: CustomEvent<{ readonly value: string }>
}

/**
 * Configures the heading level, the transform of the markup an editor reads, and its initial hooks.
 *
 * @example
 * ```ts
 * const options: VeneerEditorOptions = { level: 3 }
 * ```
 */
export interface VeneerEditorOptions {
	/** Names the level that `--heading` writes. Booted by a plugin: default 2, the plugin option, then the host's `data-vn-editor-level`. A factory call that passes options: default 2, that attribute, then this option. */
	readonly level?: 1 | 2 | 3 | 4 | 5 | 6
	/** Transforms the markup of the control, of the region at the start, and of a paste before the markup law reads it. Default: none. */
	readonly sanitize?: (html: string) => string
	/** Supplies hooks for this component lifetime. Only command is cancelable. Default: none. */
	readonly on?: ComponentHooks<VeneerEditorEventMap>
}

/**
 * Describes a searchable select: a text field over a borrowed native select whose options show in a popup listbox.
 *
 * @remarks
 * The select stays the form control: a commit writes an option's value into it and dispatches its `input` and `change` events. The input never carries `required`; `aria-required` follows the select, any authored `required` on the input is removed while the engine lives and restored at `destroy()`, and while the select reports `validity.valueMissing` without a refusal of typed text, the input holds the select's `validationMessage` as its custom validity. Text that matches no option is kept as typed and refused on Enter with no active option and when the field loses focus: the field and the select take custom validity, and the field takes `aria-invalid="true"` and `is-invalid`. Escape on a closed list writes the chosen option's label back and ends the refusal.
 *
 * An `option` that holds elements renders a copy of them and matches by their text outside every `data-vn-aside` element. The field shows the option's `label` attribute, or that text without one. An option with an empty value renders its content as an aside, so it matches a blank query alone. The rendered option of the select's chosen option carries `data-vn-chosen`.
 *
 * @example
 * ```ts
 * function reset(combobox: VeneerComboboxInterface): string {
 * 	combobox.clear()
 * 	return combobox.value
 * }
 * ```
 */
export interface VeneerComboboxInterface extends VeneerComponentInterface {
	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox remains a separate value. */
	readonly choices: VeneerListboxInterface | undefined
	/** Returns the text-like input the person types into. */
	readonly input: HTMLInputElement
	/** Returns the borrowed native select that holds the value. */
	readonly control: HTMLSelectElement
	/** Returns the `[role="listbox"]` element the engine renders the select's options into. */
	readonly listbox: HTMLElement
	/** If `true`, the popup shows; if `false`, it is closed. */
	readonly shown: boolean
	/** Returns the active option, absent when none is active. */
	readonly current: HTMLElement | undefined
	/** Returns the select's value, an empty string when no option with a value is chosen. */
	readonly value: string
	/** Returns the rendered option of the select's chosen option, absent when the chosen option has an empty value or none is chosen. */
	readonly option: HTMLElement | undefined
	/**
	 * Opens the popup over every option with the chosen option active.
	 * @returns True if the popup opened; false when it already shows or the field is unavailable.
	 */
	show(): boolean
	/**
	 * Closes the popup and keeps the text.
	 * @returns True if the popup closed; false when it was closed.
	 */
	hide(): boolean
	/**
	 * Commits an option through the cancelable select event.
	 * @param option - Enabled rendered option of this field's listbox.
	 * @returns True if the option was committed; false when the field is disabled or read-only, the option is refused, or the select event is prevented.
	 */
	select(option: HTMLElement): boolean
	/** Renders the select's options again and writes its chosen option into the field, clearing a refusal. */
	refresh(): void
	/** Empties the field, chooses the select's empty-value option or none, and clears a refusal; leaves the value unchanged and closes an open list when the field is disabled or read-only. */
	clear(): void
}

/**
 * Carries one committed combobox value transition.
 *
 * @remarks
 * `from` and `to` are absent where no option with a value is chosen.
 *
 * @example
 * ```ts
 * function readTarget(change: VeneerComboboxChange): string {
 * 	return change.to?.value ?? ''
 * }
 * ```
 */
export interface VeneerComboboxChange {
	/** Carries the option chosen before the commit. */
	readonly from?: VeneerListboxOption
	/** Carries the option chosen by the commit. */
	readonly to?: VeneerListboxOption
	/** Names the input path of the commit. */
	readonly by: VeneerListboxSelection['by']
}

/**
 * Carries one text the combobox refused.
 *
 * @example
 * ```ts
 * function describeRefusal(refusal: VeneerComboboxRefusal): string {
 * 	return `No port is named ${refusal.text}`
 * }
 * ```
 */
export interface VeneerComboboxRefusal {
	/** Carries the text as typed, which stays in the field. */
	readonly text: string
	/** Names the input path that settled the text. */
	readonly by: VeneerListboxSelection['by']
}

/**
 * Maps combobox hooks to the events their wire names dispatch.
 *
 * @example
 * ```ts
 * type Change = VeneerComboboxEventMap['change']
 * ```
 */
export interface VeneerComboboxEventMap {
	/**
	 * Requests options for the borrowed select through native `Option` nodes.
	 * @remarks
	 * Clear `aria-busy` for a void response, or return a promise that resolves after option writes to clear `aria-busy` on resolution and fail on rejection.
	 */
	readonly query: CustomEvent<VeneerListboxQuery>
	/** Cancelable. Proposes a commit before any write; prevention keeps the text, the select, and the popup. */
	readonly select: CustomEvent<VeneerListboxSelection>
	/** Reports a changed value after the select's input and change events and the popup's closing. */
	readonly change: CustomEvent<VeneerComboboxChange>
	/** Reports text the field refused, after its custom validity and its invalid mark; the text and the select's value stay. */
	readonly refuse: CustomEvent<VeneerComboboxRefusal>
	/** Reports the listbox's state after its expansion, active option, or match count changes. */
	readonly state: CustomEvent<VeneerListboxState>
}

/**
 * Configures the combobox's refusal message, status sentence, and initial hooks.
 *
 * @example
 * ```ts
 * const options: VeneerComboboxOptions = { message: 'Choose a port from the list.' }
 * ```
 */
export interface VeneerComboboxOptions {
	/** Names the least count of characters, spaces at the ends left out, that typed text needs to send a query or list a match; a press, an arrow key, and `show()` open every option that the select holds, and the `data-vn-short` row where it holds none. Default: 0, or the host's `data-vn-min` where it holds a valid number. */
	readonly min?: number
	/** Words the custom validity that refused text sets on the field and the select; blank text falls back to the default. Default: `Choose an option from the list.` */
	readonly message?: string
	/** Supplies the status sentence. Default: `describeListboxCount`. */
	readonly describe?: VeneerListboxDescribeHandler
	/** Supplies hooks for this component lifetime. Only select is cancelable. Default: none. */
	readonly on?: ComponentHooks<VeneerComboboxEventMap>
}

/**
 * Carries a token operation, a suggestion count, or a remove button's token for localized wording.
 * @remarks
 * `count` is the number of tokens, or of matches under `suggestions`. `limit` is the option, absent without one. The `duplicate`, `limit`, and `unlisted` reasons are refusals, and `strict` adds the last.
 * @example
 * const describe: VeneerTaggerDescribeHandler = (notice) =>
 * 	notice.reason === 'limit' ? `Only ${notice.limit} fit.` : describeTaggerNotice(notice)
 */
export type VeneerTaggerNotice = { readonly count: number; readonly limit?: number } & (
	| {
			readonly reason: 'add' | 'remove' | 'duplicate' | 'limit' | 'unlisted' | 'label'
			readonly label: string
	  }
	| { readonly reason: 'suggestions'; readonly query: string }
	| { readonly reason: 'reset' }
)

/** Returns the wording for a token operation, remove button, or suggestion count. */
export type VeneerTaggerDescribeHandler = (notice: VeneerTaggerNotice) => string

/** Builds the content of one token's chip, placed before its removal button. */
export type VeneerTaggerRenderHandler = (token: VeneerListboxOption) => Node

/** Maps token changes to the committed values the native select holds. */
export interface VeneerTaggerEventMap {
	/**
	 * Requests suggestions after the host's debounce.
	 * @remarks
	 * The next input, a commit, or teardown aborts the signal, and a returned promise that resolves after option writes clears `aria-busy` or fails the query on rejection.
	 */
	readonly query: CustomEvent<VeneerListboxQuery>
	/** Not cancelable. Carries the committed tokens in form order, after the select's own events. */
	readonly change: CustomEvent<{ readonly tokens: readonly VeneerListboxOption[] }>
	/** Reports the listbox's state after its expansion, active option, or match count changes. */
	readonly state: CustomEvent<VeneerListboxState>
}

/** Configures the token limit, the listed-values rule, the least text, the chip content, localized wording, and hooks. */
export interface VeneerTaggerOptions {
	/** Limits committed tokens to a nonnegative safe integer. Booted by a plugin: default no limit, the plugin option, then the host's `data-vn-limit`. A factory call that passes options: default no limit, that attribute, then this option; the plugin's option does not carry over. */
	readonly limit?: number
	/** If true, refuses a token whose value no listed option carries, under the `unlisted` reason; if false, admits free text. A listed option is one the listbox holds that is neither `aria-disabled` nor withheld by an author's `hidden` state. Booted by a plugin: default false, the plugin option, then the presence of the host's `data-vn-strict`. A factory call that passes options: default false, that presence, then this option; the plugin's option does not carry over. */
	readonly strict?: boolean
	/** Names the least count of characters, spaces at the ends left out, that sends a query or lists a match. Default: 0, or the host's `data-vn-min` where it holds a valid number. */
	readonly min?: number
	/** Supplies the content of each token's chip, called one time for each chip built and placed before its removal button, and again when a reread finds another label on the option. Default: a `span` holding the token's label. */
	readonly render?: VeneerTaggerRenderHandler
	/** Supplies every engine-written sentence and remove label. Default: `describeTaggerNotice`. */
	readonly describe?: VeneerTaggerDescribeHandler
	readonly on?: ComponentHooks<VeneerTaggerEventMap>
}

/** Describes a token field backed by a borrowed native multiple select. */
export interface VeneerTaggerInterface extends VeneerComponentInterface {
	/** Returns the composed listbox controller, absent during initialization and after cleanup. The parent owns its lifetime and destroys it during teardown; the DOM listbox is `listbox`. */
	readonly choices: VeneerListboxInterface | undefined
	readonly listbox: HTMLElement
	readonly input: HTMLInputElement
	readonly control: HTMLSelectElement
	readonly tokens: readonly VeneerListboxOption[]
	readonly shown: boolean
	/** Adds a trimmed token, refusing an empty value, duplicate, unlisted value under `strict`, or exceeded limit.
	 * @param token - Free text, or a value and displayed label. Text that equals the label of exactly one listed option, folded as the listbox folds a query, commits as that option's value and label.
	 * @returns True if the token was committed; false otherwise.
	 */
	add(token: string | VeneerListboxOption): boolean
	/** Removes a selected value and returns focus to an adjacent chip or the input.
	 * @param value - Submitted value to remove.
	 * @returns True if the token was removed; false otherwise.
	 */
	remove(value: string): boolean
	/** Rereads native selection and availability after a programmatic change. */
	refresh(): void
	/** Opens the suggestions for the typed text.
	 * @returns True if the popup opened; false otherwise.
	 */
	show(): boolean
	/** Closes the suggestions without changing committed tokens.
	 * @returns True if the popup closed; false otherwise.
	 */
	hide(): boolean
}

/**
 * Names a tone admitted by `data-vn-tone`: one of the eight Bootstrap theme-color keys, or `purple`.
 * @example
 * const tone: VeneerTone = 'success'
 */
export type VeneerTone =
	| 'primary'
	| 'secondary'
	| 'success'
	| 'danger'
	| 'warning'
	| 'info'
	| 'light'
	| 'dark'
	| 'purple'
