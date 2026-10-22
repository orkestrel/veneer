# uiCookies snippets: interactive logic

This file records what the scripts behind uiCookies snippet pages do. It holds evidence, never a decision: a snippet supplies a behavior to compare, and Veneer takes patterns from it, never code.

Source: the [uiCookies snippets catalogue](https://uicookies.com/snippets/), fetched 2026-10-20. The catalogue is one unpaginated list; each card prints a category label, a title, a URL, and a short description. The last card is Modern CSS Video Players.

Each snippet page carries its demo code in plain CSS, Bootstrap 5.3.8, and Tailwind 4 versions. The pages publish no separate CodePen or GitHub URL, so the demo URL is the snippet URL. The page labels its JavaScript "A few lines, vanilla"; the library is vanilla unless a row names another.

A card carries one mark:

- interactive: the page script was read, or the index sentence states a script.
- static: the index sentence, the opened page, or the intro of the CSS-only tag page (see [uiCookies CSS-only snippets](https://uicookies.com/snippets/tag/css-only/)) says there is no JavaScript. On an opened page the JavaScript field reads None, or the page states it.
- unreached: every other card.

The Read row of a snippet holds `code` when the script was read on the page, or `described` when the behavior comes from the page's About text or the index sentence.

The Engine row names the Veneer engine or the Bootstrap engine that covers the behavior. The Bootstrap engines recreate Bootstrap 5.3.8's JavaScript. The Beyond the engine row records what the page does that the engine list does not; it proposes nothing. The Ruling row names the candidate that covers the behavior: candidates C1 to C12 are adopted and candidates C13 to C18 are declined (user ruling, 2026-10-20). A snippet with no Ruling row has no candidate. The adopted candidates are in `.orkestrel/veneer/designs/engines.md`; the engine comparison and the declined candidates are in `.orkestrel/veneer/research/uicookies-engines.md`.

## Index

Every card in the table is interactive unless the Read cell says static. The other static cards carry no script and sit in § Static cards, § CSS-Only Image Comparisons, and § Catalogue cards by category. Cards never opened sit in § Not opened.

| Card | Family | Read | What the script does | Veneer comparison |
| --- | --- | --- | --- | --- |
| [Nested Sortable Lists & Ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/) | drag, sort, and nest | code | Drags a parent item with its nested list; Left and Right move a page between section lists; ranks renumber; Move up and Move down reorder without a drag. | `VeneerDrag` plus `VeneerTree`; source of candidates C1 and C2. |
| [Sortable Lists](https://uicookies.com/snippets/sortable-list-drag-and-drop/) | drag, sort, and nest | described | Drag, grip, and keys reorder tasks; an agenda recomputes start and end times after every move. | `VeneerDrag`. |
| [Drag and Drop Kanban Boards](https://uicookies.com/snippets/drag-and-drop-kanban-board/) | drag, sort, and nest | code | Moves cards within and across columns; a column at `data-dd-max` refuses the drop; counts and money totals rewrite on `dd:change`. | `VeneerDrag`; capacity and totals fall under candidate C13 (declined). |
| [Reorderable Grids](https://uicookies.com/snippets/drag-and-drop-grid-reorder/) | drag, sort, and nest | code | Pointer uses the horizontal middle; Up and Down jump one row. | `VeneerDrag`; candidate C12. |
| [Native HTML Drag and Drop](https://uicookies.com/snippets/native-html5-drag-and-drop/) | drag, sort, and nest | code | Native drag puts title and URL on `dataTransfer`; a `data-dd-accept` list takes a dropped URL; the handle uses pointer events for touch and pen. | `VeneerDrag`; candidate C13 (declined). |
| [Reorderable Table Rows](https://uicookies.com/snippets/reorderable-table-rows/) | drag, sort, and nest; data tables | code | HTML Drag and Drop on `tr` rows plus arrow keys on the handle; both renumber a position column. | `VeneerDrag` and `VeneerTable`; candidate C13 (declined). |
| [Drag-to-Assign Targets](https://uicookies.com/snippets/drag-and-drop-assign-to-targets/) | drag, sort, and nest | code | Team lists carry caps; a sprint list warns when points pass capacity. | `VeneerDrag`; candidate C13 (declined). |
| [File Explorer Tree Views](https://uicookies.com/snippets/accessible-file-explorer-tree/) | tree and hierarchy | code | WAI-ARIA tree keys, type-ahead, `*` to open siblings, and a path string in an output. | The `VeneerTree` engine implements the keys; the path string is the only addition. |
| [Checkbox Tree Views](https://uicookies.com/snippets/tri-state-checkbox-tree/) | tree and hierarchy | code | A parent sets every descendant; ancestors turn checked, unchecked, or `indeterminate`; tallies and a product-count sum update. | `VeneerTree`; candidate C7. |
| [Searchable Tree Views](https://uicookies.com/snippets/searchable-filter-tree-view/) | tree and hierarchy | code | A filter hides branches without a match, opens ancestors, marks the match, and restores the earlier open flags on clear. | `VeneerTree`; candidate C6. |
| [Searchable Select Comboboxes](https://uicookies.com/snippets/searchable-select-combobox/) | search and select | code | An editable combobox with a hidden value input, Alt+Down, wraparound, and a status count. | `VeneerAutocomplete` and `VeneerCombobox`; candidate C5 for select-only keys. |
| [Checkbox Multiselect Dropdowns](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/) | search and select | code | A select-only combobox over a hidden `select multiple`, with Ctrl+A, page keys, and a mixed select-all row. | `VeneerListbox` and `VeneerCombobox`; candidate C5. |
| [Command Palette Menu](https://uicookies.com/snippets/command-palette-menu/) | search and select | described | Ctrl+K or Cmd+K opens a modal; the input filters grouped options and hides empty groups. | `VeneerPalette`; candidate C3. |
| [Filter Pill Navigation](https://uicookies.com/snippets/filter-pill-navigation-removable-chips/) | search and select; disclosure and navigation | described | Removing a chip moves focus to the next chip button, the previous one, or the list. | `VeneerTagger` for the chips. |
| [Tag Multiselect Inputs](https://uicookies.com/snippets/tag-multiselect-inputs/) | search and select | code | Chips in the field over a hidden `select multiple`; a maximum, email creation, and Backspace on the last chip. | `VeneerTagger` and `VeneerCombobox`; candidate C13 (declined) for email creation. |
| [Drag and Drop Dropzones](https://uicookies.com/snippets/drag-and-drop-file-upload/) | file intake | code | A file input stretched over the zone; type, size, count, and duplicate checks; the kept list written back onto `input.files`. | `VeneerIntake`; candidates C4 and C8. |
| [Image Upload with Previews](https://uicookies.com/snippets/image-upload-preview/) | file intake | code | Object-URL thumbnails revoked on remove; gallery with a Cover badge, or a single cover. | `VeneerIntake`; candidate C8. |
| [Upload Queue with Progress](https://uicookies.com/snippets/file-upload-progress-bar/) | file intake | code | A per-file queue with a fake upload, progress, Cancel, Retry, Remove, and a summary. | `VeneerIntake`; candidate C13 (declined) for transport. |
| [Basic Modals](https://uicookies.com/snippets/basic-modals/) | overlays | code | `showModal()` from `[data-open]`; the dialog closes on a backdrop click; focus returns to the trigger. | Bootstrap Modal; candidate C14 (declined). |
| [Bottom & Side Sheets](https://uicookies.com/snippets/bottom-side-sheets/) | overlays | code | The same dialog contract; `[data-clear]` empties the form while the sheet stays open; the sheet is a centered dialog from 640 px. | Bootstrap Modal; candidate C14 (declined). |
| [Nested Dropdown Submenus](https://uicookies.com/snippets/nested-dropdown-submenus/) | overlays | code | An APG menu with submenus, type-ahead, checkbox and radio items that stay open, and a 250 ms hover close. | Bootstrap Dropdown; candidate C9. |
| [Right-Click Context Menu](https://uicookies.com/snippets/right-click-context-menu/) | overlays | code | A menu at the pointer from `contextmenu`, a 500 ms long press, Shift+F10, or the ContextMenu key. | No engine; candidate C9. |
| [Rich Tooltips and Popovers](https://uicookies.com/snippets/rich-tooltips-and-popovers/) | overlays | code | Hovercards with a viewport nudge and Escape dismissal; click popovers; a copy-link status. | Bootstrap Tip; `VeneerCopier` owns clipboard status. |
| [Shortcut Tooltips & Coach Marks](https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/) | overlays | code | Manual tooltips that stay open under the pointer; a stepped tour with Next, Back, Skip, and Done. | Bootstrap Tip; candidate C14 (declined). |
| [Glassmorphism Modals and Toasts](https://uicookies.com/snippets/glassmorphism-modals-and-toasts/) | overlays; feedback | code | `showModal()`; one Escape handler for tips and disclosure menus; toast dismiss removes the node. | Bootstrap Modal, Offcanvas, and Tip; `VeneerToaster`. |
| [Wizard Step Tabs](https://uicookies.com/snippets/wizard-step-tabs/) | disclosure and navigation | described | The next step is `disabled` in the control; completed steps stay selectable. | Bootstrap Tab; candidate C15 (declined). |
| [Sticky Table of Contents](https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/) | disclosure and navigation | code | Scrollspy with a 30% line, a 150 ms click lock, and the last section at the bottom. | Bootstrap Scrollspy. |
| [Docs Sidebars with Scroll-Spy](https://uicookies.com/snippets/docs-sidebars-scroll-spy/) | disclosure and navigation | code | Scrollspy inside a nested scroller; passed steps painted from `:has()`. | Bootstrap Scrollspy. |
| [FAQ Accordion Layouts](https://uicookies.com/snippets/faq-accordion-layouts/) | disclosure and navigation | described; static | `details` and `summary` panels that stay independent. | No engine named. |
| [Accordion Navigation Menu](https://uicookies.com/snippets/accordion-navigation-menu/) | disclosure and navigation | described; static | `details` with an optional Escape that closes the section and focuses its summary. | No candidate rules on this card; the sibling File Tree Navigation Menu has the same Escape (candidate C15, declined). |
| [Toast Notifications](https://uicookies.com/snippets/toast-notifications/) | feedback | described | A stack of at most four; the CSS animation is the timer; hover and focus pause it; the error toast never closes alone. | `VeneerToaster`. |
| [Searchable Paginated Datatable](https://uicookies.com/snippets/searchable-paginated-datatable/) | data tables | code | Search resets to the first page; header buttons sort; the pager keeps focus; a live region states the visible range. | `VeneerTable`. |
| [Sortable Table Headers](https://uicookies.com/snippets/sortable-table-headers/) | data tables | code | Header click sorts; datetime, number, and text comparators; `aria-sort` styles the arrows. | `VeneerTable`. |
| [Resizable Table Columns](https://uicookies.com/snippets/resizable-table-columns/) | layout interaction; data tables | code | Grips clamp 90–480 px; arrows step 12 px, or 40 with Shift; the rendered width is pinned first. | `VeneerResizer` and `VeneerTable`; candidate C11. |
| [Retro Desktop & Taskbar](https://uicookies.com/snippets/retro-desktop-with-draggable-windows/) | layout interaction | code | Draggable windows from a title bar, arrow nudge, z-order, taskbar, and focus return, at 761 px and wider. | No engine; candidate C16 (declined). |
| [Before and After Sliders](https://uicookies.com/snippets/classic-before-after-image-sliders/) | layout interaction | code | A native range copied into `--v` drives the clip and the divider. | No engine; candidate C16 (declined). |
| [Vertical and Hover Sliders](https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/) | layout interaction | code | The same sync with an upright range and mouse-only hover. | No engine; candidate C16 (declined). |
| [Hero Image Carousels](https://uicookies.com/snippets/hero-image-carousels/) | media and carousel | code | A scroll-snap track; the script syncs controls, dots, and `aria-current`. | Bootstrap Carousel; candidate C16 (declined). |
| [Autoplay Slides with Progress](https://uicookies.com/snippets/autoplay-carousel-progress/) | media and carousel | code | A CSS animation is the timer; `animationend` advances; hover, focus, and a button pause it. | Bootstrap Carousel; candidate C16 (declined). |
| [Thumbnail Gallery Carousels](https://uicookies.com/snippets/thumbnail-gallery-carousels/) | media and carousel | described | Thumbnails are the dot buttons; `aria-current` draws a ring. | Bootstrap Carousel. |
| [Countdown Timers](https://uicookies.com/snippets/countdown-timers/) | time and live | code | A countdown to a `Date`, aligned to the next second; the text updates at most one time per minute and is not a live region. | No engine; `VeneerTime` is relative time; candidate C16 (declined). |
| [Stopwatch with Laps](https://uicookies.com/snippets/stopwatch-with-laps/) | time and live | code | Banked time plus the running span; laps; polite announcements instead of per-frame speech. | No engine; candidate C16 (declined). |
| [Live Ticking Counters](https://uicookies.com/snippets/live-ticking-counters/) | time and live | code | Rate counters that pause off-screen, in a hidden tab, or on a button; a goal bar. | No engine; `VeneerFollow` is a log tail; candidate C16 (declined). |
| [Analogue Clocks](https://uicookies.com/snippets/analogue-clocks/) | time and live | code | Hand angles from `--s`, `--m`, and `--h`; the accessible name rewrites each minute. | No engine; candidate C16 (declined). |
| [Price Range Sliders](https://uicookies.com/snippets/price-range-slider/) | input widgets | code | Two native ranges with a collision rule, a histogram, and time or money text. | No engine; candidate C17 (declined). |
| [Basic Range Sliders](https://uicookies.com/snippets/basic-range-sliders/) | input widgets | code | `--p` paints the fill and a bubble; `aria-valuetext` matches the output. | No engine; candidate C17 (declined). |
| [Date Picker Input](https://uicookies.com/snippets/date-picker-input/) | input widgets | code | A calendar dialog over a hidden ISO value, with a Monday-first grid, Clear, and Today. | No engine; candidate C17 (declined). |
| [Direction-Aware & Cursor Hovers](https://uicookies.com/snippets/direction-aware-cursor-hover-effects/) | other | code | Records the entry edge, spotlight, and tilt for a mouse pointer only. | No engine; candidate C18 (declined). |

## Family 1: drag, sort, and nest

### Nested Sortable Lists & Ranking

| Field | Value |
| --- | --- |
| Source | [nested-sortable-list-and-priority-ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/) |
| Library | vanilla pointer events; the page field reads "A few lines, vanilla". The Bootstrap copy styles with Bootstrap classes and runs the same vanilla block, not Bootstrap's JavaScript. |
| Logic | The page holds an outline root and a ranking root, both `[data-dd]`. See § Shared drag engine, § Groups and nesting, and § Priority ranking in this snippet. |
| Modes | Pointer, touch, and pen from the handle; mouse from the row; Space or Enter, arrows, Escape. |
| Data and states | An empty page list shows a drop slot. The demo sets no `data-dd-max`. No loading or error state. |
| Accessibility | Handle toggle, `aria-pressed`, `aria-describedby`, assertive live region, `aria-disabled` on rank buttons. |
| Engine | `VeneerDrag` plus `VeneerTree`. Bootstrap: none. |
| Beyond the engine | Dragging a parent moves its nested list with it. Pages move only among lists of the same group. Ranks renumber, and the top three are painted by position. Up and down buttons reorder without a drag. |
| Ruling | Source of candidate C1 (structural Tree and Drag composition): arbitrary depth and indent or outdent are Veneer extensions, not snippet features. Source of candidate C2 (selection-aware command availability and ranks). The idea to replace Alt+Arrow movement with Space pickup and Escape rollback is declined; Veneer keeps its commit and cancel contract (idea 52 in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts). |
| Read | code |

#### Shared drag engine

Markup contract, from the script comment:

- The `[data-dd]` element is the root. `[data-dd-list="group"]` elements are lists. `[data-dd-item]` elements are items, each with `[data-dd-name]` and a `[data-dd-handle]` button.
- Optional `[data-dd-zone]` widens the hit target to a wrapper whose descendant list matches the dragged item's group.
- Optional `data-dd-max` on a list refuses a move in from another list after the `children` with `[data-dd-item]` reach that count.
- Optional `data-dd="grid"` or `data-dd="wrap"` compares the pointer to the horizontal middle of the item under it. In a grid, Up and Down jump a whole row.
- `[data-dd-count="id"]` is rewritten to the child count of the list with that id.
- Empty lists get `data-empty`. Full lists get `data-full`.

Pointer (mouse, touch, pen):

1. `pointerdown` on an item. Button greater than 0 is ignored. A keyboard grab in progress blocks a second pointer drag.
2. Touch and pen start only from the handle. Mouse may start from the row, unless the root has `data-dd-handle-only` (dataset `ddHandleOnly`) or the target is a link, button, input, select, textarea, or label.
3. Movement under 6 pixels does not start a drag.
4. On start, the item's next sibling is remembered. A clone is inserted after the item, marked `data-dd-ghost`, `aria-hidden`, and `inert`, with ids stripped. The original gets `data-dragging`. The root gets `data-dd-active`. `setPointerCapture` is used. The clone follows the pointer with `translate`.
5. If the pointer is within 40 pixels of the top or bottom of the viewport, the page scrolls by 12 pixels.
6. The list under the pointer must share the dragged item's `data-dd-list` value and must sit inside the same root. A list contained by the dragged item is refused (`drag.contains(list)`).
7. The list gets `data-over`. If it is a different list and `data-dd-max` is already met, the item is not inserted.
8. Otherwise the item is inserted before or after the row under the pointer, using the vertical middle, or the horizontal middle when `data-dd` is `grid` or `wrap`. An empty matching list receives the item at the end.
9. `pointerup` removes the ghost, announces "{name} moved to {list label, if more than one list in the group} position N of M.", and dispatches `dd:change`. `pointercancel` puts the item back where it started.

Keyboard, on the handle button:

1. Click (Space or Enter on the button) picks the item up, sets `data-grabbed` and `aria-pressed="true"`, and announces pickup plus the arrow, Space, and Escape instructions.
2. ArrowUp and ArrowDown move one place in the current list. In `data-dd="grid"`, Up and Down step by the number of items that share the first item's `offsetTop`.
3. ArrowLeft and ArrowRight, when more than one list shares the group, move the item to the previous or next such list, inserted at the same index, or at the end if that index does not exist. A missing list announces that the item is already in the first or last list. A full list announces that the target is full.
4. Space or Enter again drops the item. Escape restores the remembered parent and next sibling and announces cancellation. Focus leaving the handle also drops the item.
5. After each move, focus stays on the handle. The handle's accessible name is reset to "Move {name}".

Announcements go to `[data-dd-live]`, with `aria-live="assertive"` and `aria-atomic="true"`. The text is cleared and set again after 60 milliseconds so a repeated sentence is announced. The only callback is a bubbling `Event` named `dd:change`. It carries no `detail`. There is no options object and no SortableJS or jQuery UI hook.

Handles use `touch-action: none`. Reduced motion removes the ghost's 1 degree rotation and the list background transitions.

#### Groups and nesting

The outline names its groups `sections` and `pages`. Section items live in `data-dd-list="sections"`. Page items live in `data-dd-list="pages"`. Each section `li` contains its own page `ul`. A dragged node cannot be dropped into a list it contains, so a section cannot be dropped into its own pages. The groups differ, so a section cannot land in a page list and a page cannot land in the section list.

The demo nests pages under the sections Getting started, Guides, and Reference. The script comment says a page "only lands in a page list, at any depth." The script sets no numeric depth cap. `data-dd-max` caps how many items a list may hold; the outline demo does not set it. Left and Right move a page between existing page lists (the previous or next section). They do not turn a page into a section, and they do not create a page-under-page level. The markup authors the outline shape. Dragging reorders sections as wholes, children included, and moves pages among the page lists that exist.

Each section shows a count in `[data-dd-count]` bound to the page list's id. An empty page list gets `data-empty`, and CSS shows "Drop pages here".

#### Priority ranking

The second root has `data-ranking` and one list, `data-dd-list="ranks"`, of criteria. A listener on `dd:change` ignores roots that are not `[data-ranking]`. It writes `1..n` into `[data-rank]` and sets `aria-disabled` on `[data-step="-1"]` for the first row and on `[data-step="1"]` for the last. CSS paints the first three numbers with `:nth-child(-n+3)`. Rank text is `aria-hidden="true"`.

Separate from the handle, each row has Move up and Move down buttons. A click swaps the row with the previous or next sibling, focuses the button that was used, dispatches `dd:change`, and writes "{name} moved to rank N of M." A button with `aria-disabled="true"` does nothing. These buttons are ordinary clicks, so they work with pointer, touch, and keyboard without entering drag mode.

#### What this page does not do

The page does not lazy-load children, expose a public function, or use SortableJS. The Bootstrap copy runs this script.

### Sortable Lists

| Field | Value |
| --- | --- |
| Source | [sortable-list-drag-and-drop](https://uicookies.com/snippets/sortable-list-drag-and-drop/) |
| Library | vanilla; the same handle contract as the nested sortable page |
| Logic | Task list: grip, checkbox, due day, owner, tag; drag reorders. Agenda: each item has a duration; start and end times are recalculated after every move. |
| Modes | Pointer events for mouse, touch, and pen. Space, arrows, Escape. Touch uses the grip. |
| Data and states | The placeholder is the real row, dashed, while a floating copy follows. |
| Accessibility | Same handle pattern. Example announcement: "Review the pricing page moved to position 2 of 5." |
| Engine | `VeneerDrag` |
| Beyond the engine | A move can recompute derived fields (agenda times), not only order. |
| Read | described |

### Drag and Drop Kanban Boards

| Field | Value |
| --- | --- |
| Source | [drag-and-drop-kanban-board](https://uicookies.com/snippets/drag-and-drop-kanban-board/) |
| Library | vanilla; the same `[data-dd]` script |
| Logic | Cards move within and across columns: To do, In progress, Done. In progress has `data-dd-max` of 3: the count turns red through `:has([data-full])`, and a drop on a full column is refused. A second board sums dollar values per column and a heading total on every move. |
| Modes | Pointer; Up and Down reorder; Left and Right change column. Touch from the handle. |
| Data and states | Empty column: "Drop cards here". A full column refuses the insert and is announced. Columns stack on narrow screens. `[data-dd-zone]` makes the column header part of the drop target. |
| Accessibility | Same handle pattern. Example: "Write the pricing page FAQ moved to Done, position 2 of 3." |
| Engine | `VeneerDrag` |
| Beyond the engine | Per-list capacity, refused drops, live counts, and money totals rewritten on `dd:change`. |
| Ruling | Capacity, counters, and totals are application admission and status composition, not ordering primitives: candidate C13 (declined). No Kanban engine. |
| Read | code |

### Reorderable Grids

| Field | Value |
| --- | --- |
| Source | [drag-and-drop-grid-reorder](https://uicookies.com/snippets/drag-and-drop-grid-reorder/) |
| Library | vanilla, `data-dd="grid"` |
| Logic | Photo grid: the first tile keeps a Cover badge from `:first-child`, and numbers follow the order. Widget grid: drag by the header; wide cards span two columns. |
| Modes | Pointer uses the horizontal middle. Left and Right move one place. Up and Down jump one row, counted from items that share the first row's `offsetTop`. |
| Data and states | Two columns on phones, three or four on wider screens. |
| Accessibility | Same handle pattern. Example: "Aurora over pines moved to position 4 of 6." |
| Engine | `VeneerDrag` |
| Beyond the engine | Grid hit-testing and a row-sized keyboard step. |
| Ruling | Candidate C12 (wrapped-grid Drag geometry). Verified in the engine comparison: pointer midpoint logic. Unverified: keyboard row stepping. |
| Read | code |

### Native HTML Drag and Drop

| Field | Value |
| --- | --- |
| Source | [native-html5-drag-and-drop](https://uicookies.com/snippets/native-html5-drag-and-drop/) |
| Library | vanilla, HTML Drag and Drop plus a pointer fallback |
| Logic | Reading list: `draggable="true"`; the `dragstart` handler puts title and URL on `dataTransfer`, so the item can leave the page. Link shelf: Pinned and Saved. A list with `data-dd-accept` accepts `text/uri-list` from another tab or the address bar and inserts an item. |
| Modes | Mouse uses the native API. Touch and pen use pointer events on the handle, because native drag on mobile is a long press and inconsistent. Keyboard matches the other sets. A drop outside restores the item. |
| Data and states | External items fade in with `@starting-style` where supported. |
| Accessibility | Same handle pattern. External inserts are announced. |
| Engine | `VeneerDrag` |
| Beyond the engine | Drag out to other apps, and accept a foreign URL into a list. |
| Ruling | Data validation and ingestion are separate from ordering, and Veneer refuses native text export of dragged items: candidate C13 (declined). |
| Read | code |

### Reorderable Table Rows

| Field | Value |
| --- | --- |
| Source | [reorderable-table-rows](https://uicookies.com/snippets/reorderable-table-rows/) |
| Library | vanilla, HTML Drag and Drop on `tr` |
| Logic | Task queue. Drag shows an indigo line on the row under the pointer and inserts before or after its vertical middle. ArrowUp and ArrowDown on the handle move one row. Both paths renumber a position column. |
| Modes | Mouse drag. Arrow keys. The page says touch support of this API is uneven and the key path is the one that works everywhere. No pointer-events fallback on this page. |
| Data and states | A status line under the table. |
| Accessibility | The caption states both methods. The handle button name includes the task. `aria-describedby` gives the key instruction. `role="status"` receives "{name} moved to position N of M." Focus stays on the handle. |
| Engine | `VeneerDrag` and `VeneerTable` |
| Beyond the engine | Row reorder inside a table, with a spoken position and a rewritten index column. |
| Ruling | Table owner integration is candidate C13 (declined); a table model needs explicit binding rather than an independent `tbody` reorder. No separate row-sort engine. |
| Read | code |

### Drag-to-Assign Targets

| Field | Value |
| --- | --- |
| Source | [drag-and-drop-assign-to-targets](https://uicookies.com/snippets/drag-and-drop-assign-to-targets/) |
| Library | vanilla; the same `[data-dd]` engine as the nested sortable page, plus a sprint listener |
| Logic | People: `data-dd="wrap"`, lists `data-dd-list="people"`, Design max 3, Engineering 4, Research 2, unassigned pool uncapped. `data-dd-zone` makes the whole team box the hit target. An empty list with `data-empty` shows "Drop people here". A full list refuses the insert, and `data-full` paints red through `:has()`. Counts are `[data-dd-count]`. Sprint: a separate root with backlog and sprint lists, `data-capacity` on the sprint list, and `data-points` on items. A `dd:change` listener sums points, sets the bar to `min(100, pts / cap * 100)`, sets the note to "Over capacity by N points" or "N points free", and toggles `data-over-capacity`. Left and Right move an item to the previous or next list of the same group at the same index. A full target is announced. |
| Modes | Pointer, touch, pen, and keyboard, from the shared engine. Left and Right transfer. |
| Data and states | Per-list max, empty, full, point total, over capacity. Over capacity warns; it does not refuse the drop. |
| Accessibility | Handle "Move {name}", `aria-pressed`, an assertive live region cleared and set after 60 ms. Example: "Felix Wu moved to Design, position 1 of 3." |
| Engine | `VeneerDrag` |
| Beyond the engine | Named-target assignment and a point budget that warns when over. Per-list capacity refusal, Left and Right transfer, `dd:change` without detail, `[data-dd-zone]`, and live counts are described under § Nested Sortable Lists & Ranking and § Drag and Drop Kanban Boards. |
| Ruling | Quotas and points are domain admission that belongs to the application: candidate C13 (declined). |
| Read | code |

## Family 2: tree and hierarchy

### File Explorer Tree Views

| Field | Value |
| --- | --- |
| Source | [accessible-file-explorer-tree](https://uicookies.com/snippets/accessible-file-explorer-tree/) |
| Library | vanilla |
| Logic | WAI-ARIA tree. A click on a folder toggles `aria-expanded`. A click on a file sets `aria-selected` and writes the path (ancestor names joined by `/`) into an output. Visible items are those not inside a closed folder. |
| Modes | Pointer click. Keys: Up, Down, Home, End, Right (open or enter), Left (close or go to parent), Enter and Space, `*` opens every sibling folder, type-ahead within 500 ms. |
| Data and states | Folders have `aria-expanded`. Files have `aria-selected`. One tab stop, roving `tabindex`. |
| Accessibility | `role="tree"`, `treeitem`, `group`. `aria-label` on the tree. Focus outline. Chevron motion stops under reduced motion. |
| Engine | `VeneerTree`. Bootstrap: none. |
| Beyond the engine | The `VeneerTree` engine implements type-ahead, roving focus, and the `*` key; the page adds the path string in a status output and the ancestor-name join. No lazy fetch in this demo. |
| Ruling | No keyboard-tree candidate. |
| Read | code; unverified in the engine comparison. |

### Checkbox Tree Views

| Field | Value |
| --- | --- |
| Source | [tri-state-checkbox-tree](https://uicookies.com/snippets/tri-state-checkbox-tree/) |
| Library | vanilla |
| Logic | A parent checkbox sets every descendant. Then parents are walked deepest first: all children checked means checked, none means unchecked, otherwise `indeterminate`. Tallies are checked leaves over all leaves. A shop tree sums `data-count` on checked leaves into a status template. Clear sets every box unchecked. |
| Modes | Pointer and keyboard on native checkboxes. Disclosure is a separate button, not the label. |
| Data and states | Mixed state is the browser `indeterminate` flag. Groups use the `hidden` attribute. |
| Accessibility | Checkboxes are in labels. Expand buttons have `aria-expanded` and `aria-controls`. The summary is `role="status"`. |
| Engine | `VeneerTree` |
| Beyond the engine | Tri-state cascade both ways, tallies, a product-count sum, and Clear. The disclosure control is separate from the checkbox. |
| Ruling | Candidate C7 (checkbox hierarchy as explicit selection policy), conditional on a real consumer and confirmed evidence. |
| Read | code; unverified in the engine comparison. |

### Searchable Tree Views

| Field | Value |
| --- | --- |
| Source | [searchable-filter-tree-view](https://uicookies.com/snippets/searchable-filter-tree-view/) |
| Library | vanilla; branches are `details` |
| Logic | On `input`, a walk hides `li` elements with no match in themselves or their descendants. A matching group stays open and keeps its children. Matches are wrapped in `mark`. Ancestors of a match are opened. The previous `open` flags are restored when the query is cleared. Escape clears the field. |
| Modes | Typing. Escape. Branches are `summary` (Enter and Space). Leaves are links. |
| Data and states | Without script, the tree is still a collapsible list. The status updates after 250 ms. |
| Accessibility | Labelled search. `role="status"`. |
| Engine | `VeneerTree` |
| Beyond the engine | A filter that opens ancestors, highlights the match, and restores the prior open set. |
| Ruling | Candidate C6 (hierarchy-aware Tree filtering). |
| Read | code; unverified in the engine comparison. |

## Family 3: search and select

### Searchable Select Comboboxes

| Field | Value |
| --- | --- |
| Source | [searchable-select-combobox](https://uicookies.com/snippets/searchable-select-combobox/) |
| Library | vanilla |
| Logic | Editable combobox. Typing filters and highlights the match. The visible name stays in the text field. A hidden input receives the option id (`data-value`). Down and Up wrap. Alt+Down opens without moving. Enter picks. Escape closes, or clears the field if the list is closed. A chevron opens the full list. Clear appears when the field has text. Form reset re-reads the field. |
| Modes | Pointer, including a list `pointermove` handler that moves the active option. Keys as in the Logic row. Tab closes. |
| Data and states | Empty filter, no-match, and a status count. |
| Accessibility | `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-selected`. The toggle is out of tab order. Clear is in tab order. `role="status"`. |
| Engine | `VeneerAutocomplete` and `VeneerCombobox` |
| Beyond the engine | Hidden value distinct from the label, Alt+Down, wraparound, result count, and form-reset follow-up. |
| Ruling | Candidate C5 defines its own explicit select-only keys. Native `datalist` stays an author choice. |
| Read | code |

### Checkbox Multiselect Dropdowns

| Field | Value |
| --- | --- |
| Source | [checkbox-multiselect-dropdowns](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/) |
| Library | vanilla |
| Logic | Select-only combobox. A hidden `select multiple` is the submitted value and is shown if the script does not run. Closed: Down, Up, Enter, or Space open; Home and End open at the ends; typing jumps. Open: arrows, Home, End, Page Up and Page Down by 10; Enter and Space toggle; Ctrl+A or Cmd+A selects or clears all; type-ahead; Escape closes; Tab closes. Summary text is names while the count is at most `data-names` (default 2), then "N selected", then an all-text string. The select-all row is mixed when some children are on. |
| Modes | Pointer and the keys in the Logic row. |
| Data and states | Empty placeholder, count badge, Clear. |
| Accessibility | `role="combobox"` and `role="listbox"` with `aria-multiselectable`. |
| Engine | `VeneerListbox` and `VeneerCombobox` |
| Beyond the engine | Mixed select-all, Ctrl+A, page keys, and a native select that remains the form value. |
| Ruling | Candidate C5 (closed-vocabulary multiple selection). |
| Read | code; verified in the engine comparison. |

### Command Palette Menu

| Field | Value |
| --- | --- |
| Source | [command-palette-menu](https://uicookies.com/snippets/command-palette-menu/) |
| Library | vanilla; the Bootstrap copy uses the Modal plugin |
| Logic | A launcher or Ctrl+K and Cmd+K opens a modal dialog. The input filters options. Empty groups are hidden. "No results" shows when nothing matches. Enter or click runs the option; `data-href` assigns `location`. Escape closes. Focus returns to the launcher. |
| Modes | Ctrl and Cmd+K, arrows through `aria-activedescendant`, Enter, click, Escape. |
| Data and states | An empty query shows all groups. A no-match state. |
| Accessibility | Dialog (native, or Bootstrap modal). The input is `role="combobox"`. The list is a grouped `listbox`. |
| Engine | `VeneerPalette`. Bootstrap Modal on one version. |
| Beyond the engine | Grouped commands, shortcut hints, hide-empty-groups, and a launcher shortcut. |
| Ruling | Candidate C3 (Listbox candidate exclusion). The external behavior is unverified in the engine comparison. |
| Read | described |

### Filter Pill Navigation

| Field | Value |
| --- | --- |
| Source | [filter-pill-navigation-removable-chips](https://uicookies.com/snippets/filter-pill-navigation-removable-chips/) |
| Library | vanilla for the chips; the pills are links |
| Logic | Pills are links with counts and `aria-current="page"`; they carry no script. Chips: the remove button deletes the chip and moves focus to the next chip's button, or the previous, or the list if none remain. |
| Modes | Pointer and keyboard on buttons. Pills are links. |
| Data and states | After the last chip is removed, focus goes to the list. |
| Accessibility | Remove buttons are named "Remove filter: …". |
| Engine | `VeneerTagger` for the chips |
| Beyond the engine | Focus moves to a neighbour when a chip is removed. |
| Read | described |

### Tag Multiselect Inputs

| Field | Value |
| --- | --- |
| Source | [tag-multiselect-inputs](https://uicookies.com/snippets/tag-multiselect-inputs/) |
| Library | vanilla |
| Logic | A hidden `select multiple` is the form value and stays visible if the script does not run. Chips come from `selectedOptions`, each with "Remove {text}". `data-max` (demo 5) shows "N / max", sets `data-full`, sets unselected options `aria-disabled`, and says "You can pick up to N". The filter wraps the match in `mark`. `data-create` email: Enter or comma adds a valid email that is not already an option, as an `Option` element with `data-new`, so form reset drops it. Down and Up wrap. Alt+Down opens without moving. Enter toggles the active option, creates an email, or matches an exact name. Escape closes or clears the text. Backspace on an empty field deselects the last option. Tab closes. Left, Right, Home, and End clear the active option. `pointermove` moves the active option. Click toggles and keeps that option active. Chip remove refocuses the input. `pointerdown` outside closes. `mousedown` on the popup calls `preventDefault` so focus stays in the input. A click on the field that is not a button focuses the input and opens. Form reset re-renders. |
| Modes | Pointer and the keys in the Logic row. |
| Data and states | Chips, max, filter, created email option. |
| Accessibility | `role="status"` says "{name} added" or removed and "N selected", suggestion counts, "No matches", and "Press Enter to add {email}". Combobox. |
| Engine | `VeneerTagger` and `VeneerCombobox` |
| Beyond the engine | Chips inside the field, email create, Backspace removing the last chip, a max that sets `aria-disabled`, match highlight, and suggestion counts. This page's script does not implement Ctrl+A. |
| Ruling | Email rules belong to the consumer: candidate C13 (declined). Candidate C5 covers closed-vocabulary multiple selection. The `VeneerTagger` engine already supports a maximum, reset, and `FormData` submission. |
| Read | code |

## Family 4: file intake

### Drag and Drop Dropzones

| Field | Value |
| --- | --- |
| Source | [drag-and-drop-file-upload](https://uicookies.com/snippets/drag-and-drop-file-upload/) |
| Library | vanilla |
| Logic | `[data-dz]` zone. A real file input is stretched over the zone at opacity 0, so click, Enter, Space, and drop hit the input. The `change` handler skips a file whose name and size match one already kept, then rejects by type (`accept`, message from `data-types`), size (`data-max-size`), and count (`data-max-files`, or 1 when the input is not `multiple`). A `DataTransfer` object writes the kept list back onto `input.files`. Each row is a template: extension badge, name, formatted size, Remove. Remove splices the list, re-syncs the input, and focuses the next Remove or the input. |
| Modes | Pointer and touch through the native input. Keyboard: Enter and Space on the input. The drop belongs to the browser, because the input is under the pointer. `dragenter` sets `data-drag`; `dragleave` and `drop` clear it. |
| Data and states | An empty list is hidden with `:empty`. Errors go in `id="{input.id}-error"`, hidden when empty. The kinds `pdf`, `image`, `sheet`, and `file` paint the badge. |
| Accessibility | `[data-dz-live]` is `aria-live="polite"`. Remove says "Removed {name}. N left." or "No files selected." |
| Engine | `VeneerIntake` |
| Beyond the engine | Type, size, and count checks; skip duplicates; write the shown files back onto the input; move focus after remove; speak the result. |
| Ruling | Candidate C4 (per-host Intake limits) is adopted. Candidate C8 (retained native file selection) is adopted and holds that name and size do not identify a file, so it avoids deduplication by default. Domain admission, including duplicate-file policy, is declined under candidate C13. |
| Read | code; verified in the engine comparison: chooser, drop, checks, and retained list. |

### Image Upload with Previews

| Field | Value |
| --- | --- |
| Source | [image-upload-preview](https://uicookies.com/snippets/image-upload-preview/) |
| Library | vanilla |
| Logic | Same checks as the drop zone, plus image MIME types. `URL.createObjectURL` results are stored in a Map and revoked on remove. The gallery (`data-ip="gallery"`) inserts thumbnails before the add tile; CSS `:first-child` marks the first photo Cover; the count reads "N of max". The cover mode (`data-ip="cover"`) replaces the previous file and revokes its URL. Replace is the input still covering the zone. |
| Modes | Same as the drop zone. |
| Data and states | Gallery count and Cover badge. The cover preview and bar are hidden when empty; `data-filled` marks the zone. |
| Accessibility | Same live region and error id as the drop zone. |
| Engine | `VeneerIntake` |
| Beyond the engine | Object-URL previews, revoke on remove, cover versus gallery, first-item cover, "N of max". |
| Ruling | Candidate C8 covers the preview lifecycle as an optional follow-up. Cover identity is application policy: candidate C13 (declined). |
| Read | code; the object-URL claims are unverified in the engine comparison. |

### Upload Queue with Progress

| Field | Value |
| --- | --- |
| Source | [file-upload-progress-bar](https://uicookies.com/snippets/file-upload-progress-bar/) |
| Library | vanilla |
| Logic | `[data-q]` queue. Each accepted file becomes a row that starts a fake upload immediately. `input.value` is cleared so the same file can be picked again; the queue owns the files and does not write them back. The `simulate` function adds 160000–300000 bytes every 150 ms. Every third file (`added % 3 === 0`) fails one time at 45%. The comment says to replace `simulate` with `XMLHttpRequest` `upload.onprogress`. |
| Modes | A button opens a hidden input. Cancel, Retry, and Remove are buttons. |
| Data and states | `data-status` is `uploading`, `done`, or `error`. The row text is "{loaded} of {size} · pct%", "✓ Uploaded · size", or "Upload failed: connection lost". The `[data-q-summary]` element reads "No uploads yet", "Uploading N files · M done", "N uploaded, M failed", or "All N files uploaded". |
| Accessibility | Progress uses a progress element or `aria-valuenow`, and `--p` paints a ring. If the row had focus, focus moves to the action for the changed status. |
| Engine | `VeneerIntake` |
| Beyond the engine | A per-file queue, progress, retry, cancel, summary counts, and focus that follows the status action. The demo network is fake. |
| Ruling | Upload transport, retry, and cancellation are declined under candidate C13: simulated progress proves no transport, and the application owns accepted progress and errors. |
| Read | code |

## Family 5: overlays

### Basic Modals

| Field | Value |
| --- | --- |
| Source | [basic-modals](https://uicookies.com/snippets/basic-modals/) |
| Library | vanilla on the CSS copy. The Bootstrap copy uses the Bootstrap 5.3.8 JS bundle. |
| Logic | `[data-open="dialog-id"]` calls `showModal()`. One `close` listener returns focus to the trigger. A click whose target is the dialog itself calls `dialog.close()`, because the form fills the box and the backdrop click lands on the dialog. `form method="dialog"` closes with no script. |
| Modes | Pointer click. Escape is native on `dialog`. |
| Data and states | Open or closed. The native dialog makes the page inert. |
| Accessibility | Native focus trap, Escape, and inert page. Focus returns to the trigger. |
| Engine | Bootstrap Modal. No Veneer modal engine. `VeneerConfirm` is two-press confirm. |
| Beyond the engine | Backdrop-click close and `method="dialog"` close with no script. `showModal` also appears under § Glassmorphism Modals and Toasts. |
| Ruling | Candidate C14 (declined): Bootstrap Modal and Offcanvas own dismissal, backdrop, and focus, and tenet B1 forbids replacing a covered family with a native `dialog`. |
| Read | code |

### Bottom & Side Sheets

| Field | Value |
| --- | --- |
| Source | [bottom-side-sheets](https://uicookies.com/snippets/bottom-side-sheets/) |
| Library | vanilla on the CSS copy. The Bootstrap copy uses the Modal plugin (`data-bs-toggle="modal"`, `data-bs-dismiss`). |
| Logic | Same `showModal`, backdrop click, and focus return as basic modals. `[data-clear]` unticks every checkbox and empties text fields in that form; the sheet stays open. CSS provides a bottom sheet, a side sheet, and a sheet that becomes a centered dialog from 640 px, with safe-area padding. |
| Modes | Same as basic modals, plus Clear. |
| Data and states | Open or closed. Filter fields can be cleared while open. |
| Accessibility | Same as basic modals. |
| Engine | Bootstrap Modal |
| Beyond the engine | Same dialog contract, plus clear-all that leaves the sheet open, and a sheet that is a dialog on a wide viewport. |
| Ruling | Candidate C14 (declined). The responsive sidebar stays `offcanvas-lg` (tenet B7), with no aside engine. |
| Read | code |

### Nested Dropdown Submenus

| Field | Value |
| --- | --- |
| Source | [nested-dropdown-submenus](https://uicookies.com/snippets/nested-dropdown-submenus/) |
| Library | vanilla APG menu. The Bootstrap copy uses the Dropdown plugin. |
| Logic | The trigger has `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls`. A click toggles the top menu. A keyboard click (`detail === 0`) moves focus inside. ArrowDown and ArrowUp on a closed trigger open the first or last item. Inside, ArrowUp and ArrowDown wrap, Home and End jump, and type-ahead matches the first letter and wraps. ArrowRight opens a submenu on its first item. ArrowLeft or Escape closes the submenu and focuses the parent. Tab closes all. Space on a link clicks it. A `menuitemcheckbox` toggles `aria-checked` and stays open. A `menuitemradio` sets the group. `pointerenter` on a submenu item opens it. `pointerleave` closes after 250 ms. Disabled items are skipped. |
| Modes | Pointer, including hover with the 250 ms delay (not touch). Keys: arrows, Home, End, letters, Escape, Tab, Space. |
| Data and states | Open, submenu open, checkbox checked, radio selected. |
| Accessibility | Menu roles. Type-ahead. Checkbox and radio items. |
| Engine | Bootstrap Dropdown |
| Beyond the engine | Nested submenus, type-ahead, checkbox and radio items that stay open, and a hover close delay. |
| Ruling | Candidate C9 (optional action submenu and contextual invocation), an explicit extension only; ordinary Bootstrap dropdowns stay unchanged. Verified in the engine comparison: the nested markup. Unverified: the script claims. |
| Read | code |

### Right-Click Context Menu

| Field | Value |
| --- | --- |
| Source | [right-click-context-menu](https://uicookies.com/snippets/right-click-context-menu/) |
| Library | vanilla |
| Logic | The zone is `role="region"` with `tabindex="0"`. The `contextmenu` handler calls `preventDefault` and opens the menu at `clientX` and `clientY`, clamped 8 px from the edges, then focuses the first `menuitem`. Shift+F10 or the ContextMenu key opens at the zone's top-left plus 24 px. Touch `pointerdown` starts a 500 ms timer; `pointerup`, `pointerleave`, and `pointercancel` clear it. Menu keys: ArrowUp and ArrowDown wrap, Home and End jump, Escape or Tab close and focus the zone. A click on a `menuitem` closes and refocuses. `focusout` to outside closes without refocus. `pointerdown` outside closes. `resize` closes. |
| Modes | Secondary click, long press, Shift+F10, ContextMenu key, arrows, Home, End, Escape, Tab. |
| Data and states | Open at a point, or closed. Shortcut text in `kbd` is `aria-hidden` and is not executed. |
| Accessibility | `menuitem` buttons, `tabindex="-1"`, roving focus, focus returns to the zone. |
| Engine | None. Bootstrap Dropdown needs a toggle. |
| Beyond the engine | A menu at the pointer, a 500 ms long press, Shift+F10 and the Menu key, and roving focus. |
| Ruling | Candidate C9 covers contextual invocation as its optional second part and never intercepts secondary click globally. Opening by long press is a scoped-out phase (idea 56 in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts). |
| Read | code; the engine comparison labels the page unverified. |

### Rich Tooltips and Popovers

| Field | Value |
| --- | --- |
| Source | [rich-tooltips-and-popovers](https://uicookies.com/snippets/rich-tooltips-and-popovers/) |
| Library | vanilla on the CSS copy. The Bootstrap copy uses Tooltip and Popover. |
| Logic | Hovercards `.tt`: `pointerenter` and `focusin` open one and close the others. Fit sets `--tt-nudge` so the tip stays 8 px inside the viewport. Touch `pointerdown` toggles `is-open`. Escape on `:hover`, `:focus-within`, or `.is-open` removes `is-open`, adds `is-dismissed`, and if focus was inside the card returns it to the first child. Click popovers use the `popover` attribute, so Escape, outside click, and focus are native. The script places the popover under the button on toggle and on scroll and resize, and sets `--arrow-x`. `[data-copy]` writes `navigator.clipboard` and sets `role="status"` to "Link copied"; the catch leaves it empty. |
| Modes | Pointer hover, keyboard focus, touch tap, Escape. The popover is native. |
| Data and states | One hovercard open. `is-dismissed` after Escape. Copy status. |
| Accessibility | A comment cites WCAG 1.4.13. Escape returns focus. Copy uses `role="status"`. |
| Engine | Bootstrap Tip. The copy action is smaller than `VeneerCopier`. |
| Beyond the engine | A hovercard that dismisses with Escape and returns focus, a viewport nudge, and a copy-link status. The Escape-for-tips idea recurs under § Glassmorphism Modals and Toasts. |
| Ruling | No candidate adds a tip-dismissal engine: Bootstrap Tip has an opt-in persistent mode with Escape and panel hover, and `VeneerCopier` owns clipboard status. Default Bootstrap behavior stays unchanged. |
| Read | code; the engine comparison labels the page unverified. |

### Shortcut Tooltips & Coach Marks

| Field | Value |
| --- | --- |
| Source | [shortcut-tooltips-and-coach-marks](https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/) |
| Library | Bootstrap Tooltip and Popover |
| Logic | Tooltips: `trigger: 'manual'`, `animation: false`, `offset: [0, 10]`, and `allowList` adds `kbd`. They open on `mouseenter` and focus. The tip stays open while the pointer is on it. `mouseleave` hides after 150 ms unless the trigger is focused. Blur hides unless `:hover`. `pointerdown` outside hides all. Coach tour: one Popover per `[data-tour-step]`, manual, with a `role="dialog"` template and a labelled header. Next, Back, Skip, and Done. Next focuses the next tip. `tabIndex = -1` is set in script because the sanitizer strips `tabindex`. Skip, Done, and Escape call `end`; if focus was inside the tip it returns to `[data-tour-start]`. `aria-expanded` on the start button. The `inserted.bs.popover` event removes `aria-describedby` from the target. |
| Modes | Pointer hover, focus, tap, Escape. Tour: Next, Back, Skip, Done, Escape. |
| Data and states | Tooltip open or closed. Tour index `cur`, or `-1` when ended. The parent gets `is-current`. |
| Accessibility | Buttons have `aria-keyshortcuts` and `aria-label`. The visible shortcut is `aria-hidden` with visually hidden key names. The tour popover is `role="dialog"`. |
| Engine | Bootstrap Tip. No coach-mark engine. |
| Beyond the engine | Shortcut tips that stay open under the pointer, and a stepped tour that moves focus to each step and returns it on Escape. |
| Ruling | Candidate C14 (declined): tour steps belong to the consumer, and manual tips supply the primitive. |
| Read | code; the engine comparison labels the page unverified. |

### Glassmorphism Modals and Toasts

Families: overlays and feedback.

| Field | Value |
| --- | --- |
| Source | [glassmorphism-modals-and-toasts](https://uicookies.com/snippets/glassmorphism-modals-and-toasts/) |
| Library | vanilla |
| Logic | Open buttons call `showModal()` on a `dialog`. Toast dismiss removes the toast node. Escape sets `data-dismissed` on `[data-tip]` and closes `details[data-menu]`, then focuses that summary. A click outside a menu `details` closes it. |
| Modes | Pointer and Escape. The dialog provides the focus trap and backdrop. |
| Data and states | Tips stay dismissed until mouseleave or focusout. |
| Accessibility | Native dialog. |
| Engine | Bootstrap Modal, Offcanvas, and Tip, and `VeneerToaster`. |
| Beyond the engine | One Escape handler covering tips and disclosure menus, plus native `showModal`. |
| Read | code |

## Family 6: disclosure and navigation

### Wizard Step Tabs

| Field | Value |
| --- | --- |
| Source | [wizard-step-tabs](https://uicookies.com/snippets/wizard-step-tabs/) |
| Library | Plain CSS with radios. Bootstrap: the Tab plugin. Tailwind: a small tabs script. |
| Logic | Completed steps stay selectable. The next step is `disabled` on the control, so it is not clickable or focusable. A line fills up to the last completed step. Status text is part of the name. |
| Modes | CSS version: Tab into the radio group, arrows move, no Home or End. Bootstrap and Tailwind: tablist, arrows, Home, End, roving tabindex. |
| Data and states | A locked step is disabled, not only grey. |
| Accessibility | The CSS version is a `radiogroup`. The other two use tab, tablist, tabpanel, `aria-selected`, and `aria-controls`. |
| Engine | Bootstrap Tab. Veneer has no wizard engine. |
| Beyond the engine | A step that is disabled in the control, while earlier steps stay reachable. |
| Ruling | Candidate C15 (declined): workflow policy stays with the form owner, and current-step paint is a styles item. |
| Read | described |

### Sticky Table of Contents

| Field | Value |
| --- | --- |
| Source | [sticky-table-of-contents-scroll-spy](https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/) |
| Library | vanilla. The Bootstrap copy uses Scrollspy. |
| Logic | The current section is the last whose top has passed 30% of the viewport height. Within 2 px of the bottom, the last section wins. A click marks the section immediately and locks updates for 150 ms. Scroll is passive and uses `requestAnimationFrame`. Resize updates too. The sticky contents is static under 760 px. Anchors work with no script. Bootstrap: `data-bs-spy="scroll"`, `data-bs-root-margin="0px 0px -70%"`, `data-bs-target`. The `activate.bs.scrollspy` event copies `.active` onto `aria-current`. |
| Modes | Click and scroll. |
| Data and states | Current section, click lock. |
| Accessibility | `aria-current="true"` |
| Engine | Bootstrap Scrollspy. No Veneer scrollspy. |
| Beyond the engine | A 30% line, a 150 ms click lock, the last section at the bottom, and copying Bootstrap's active class onto `aria-current`. |
| Ruling | No scrollspy candidate: Bootstrap Scrollspy stays the default band, sticky clearance is gap 1, and two navigations over one spied region is gap 51. |
| Read | code |

### Docs Sidebars with Scroll-Spy

| Field | Value |
| --- | --- |
| Source | [docs-sidebars-scroll-spy](https://uicookies.com/snippets/docs-sidebars-scroll-spy/) |
| Library | vanilla. The Bootstrap copy uses Scrollspy. |
| Logic | `[data-spy]` points at a scrolling article id. The line is the scroller top plus 72 px. The current link is the last target whose top has reached or passed that line, or the last link if the scroller is at the bottom. Green finished steps are CSS `:has()` from the one current link, not script. The article is `tabindex="0"` and labelled. Step numbers are hidden and "Step N:" is text. Smooth scroll is off under reduced motion. The on-this-page column hides under 900 px. |
| Modes | Scroll inside the article. |
| Data and states | Current link, passed steps from `:has()`. |
| Accessibility | `aria-current="true"` |
| Engine | Bootstrap Scrollspy |
| Beyond the engine | Scrollspy inside a nested scroller, and passed steps painted from `:has()` of one current link. |
| Read | code |

### FAQ Accordion Layouts

| Field | Value |
| --- | --- |
| Source | [faq-accordion-layouts](https://uicookies.com/snippets/faq-accordion-layouts/) |
| Logic | The plain CSS and Tailwind copies are `details` and `summary`, and the panels stay independent. |
| Read | described. The index marks the card static. |

### Accordion Navigation Menu

| Field | Value |
| --- | --- |
| Source | [accordion-navigation-menu](https://uicookies.com/snippets/accordion-navigation-menu/) |
| Logic | The menu is `details`. The plain version is static. An optional script closes the section on Escape and focuses its summary. |
| Ruling | No candidate rules on this card. The sibling card [File Tree Navigation Menu](https://uicookies.com/snippets/file-tree-navigation-menu/) has the same optional Escape; candidate C15 (declined) rules on it as a consumer-local opt-in (idea 70 in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts). The Escape must not turn every `details` list into an ARIA tree or change Bootstrap Collapse. |
| Read | described. The index marks the card static; the Escape script is the optional part. |

## Family 7: feedback

### Toast Notifications

| Field | Value |
| --- | --- |
| Source | [toast-notifications](https://uicookies.com/snippets/toast-notifications/) |
| Library | vanilla. The Bootstrap copy uses the Toast plugin. |
| Logic | Buttons clone templates into a stack of at most four. Success closes after six seconds, archive-with-undo after ten, and error never auto-closes. The timer is the CSS animation on a progress line; `animationend` dismisses. Hover or focus inside the stack pauses the animation. Escape closes the focused toast. Focus moves to the next toast or back to the opener. |
| Modes | Pointer, Tab, Escape. |
| Data and states | Cap of four. The error toast has no timer. |
| Accessibility | The stack is `aria-live="polite"`. Only the error toast is `role="alert"`. Reduced motion drops the slide and hides the line; the timer still runs. |
| Engine | `VeneerToaster`. Bootstrap Toast on one version. |
| Beyond the engine | A timer driven by animation end, pause while hovered or focused, errors that do not auto-dismiss, a cap of four, and Undo and Try again actions. |
| Ruling | No timer or queue candidate. Undo and domain restoration are application transactions: candidate C13 (declined). |
| Read | described |

§ Glassmorphism Modals and Toasts also records toast dismissal.

## Family 8: data tables

§ Reorderable Table Rows (drag, sort, and nest) and § Resizable Table Columns (layout interaction) belong to this family.

### Searchable Paginated Datatable

| Field | Value |
| --- | --- |
| Source | [searchable-paginated-datatable](https://uicookies.com/snippets/searchable-paginated-datatable/) |
| Library | vanilla; a React copy is also on the page |
| Logic | Rows are an array. Search matches client and invoice number and resets to page 1. Header buttons toggle sort. `aria-sort` is ascending or descending on the active `th`. The pager is Previous, numbers, Next. Changing page keeps focus on the pager. |
| Modes | Pointer and keyboard on header buttons and pager buttons. The table region is a focusable horizontal scroller. |
| Data and states | Empty search: "No matches." A live region states the visible range. |
| Accessibility | Caption through the heading. `aria-sort`. Pager `aria-current="page"`. `aria-live="polite"`. |
| Engine | `VeneerTable` |
| Beyond the engine | Client-side search that resets the page, sort and page kept on one array, focus left on the pager. |
| Ruling | Veneer must not duplicate array, filter, or pager state. The snippet's page-reset policy is not presumed equivalent to `VeneerTable` behavior. |
| Read | code |

### Sortable Table Headers

| Field | Value |
| --- | --- |
| Source | [sortable-table-headers](https://uicookies.com/snippets/sortable-table-headers/) |
| Library | vanilla |
| Logic | A header click sorts that column; a second click reverses. Other headers lose `aria-sort`. A `time` sorts by `datetime`. A numeric cell sorts as a number with non-numeric characters stripped. Other cells sort as lowercase text. Arrows are styled from `aria-sort`. |
| Modes | Click, and Tab plus Enter or Space on the header button. |
| Data and states | No empty or loading state on this page. |
| Accessibility | Caption, `scope="col"`, `aria-sort`. Arrows are `aria-hidden`. |
| Engine | `VeneerTable` |
| Beyond the engine | Three comparators: datetime, number, text, with `aria-sort` as the style source. |
| Read | code |

## Family 9: layout interaction

### Resizable Table Columns

Families: layout interaction and data tables.

| Field | Value |
| --- | --- |
| Source | [resizable-table-columns](https://uicookies.com/snippets/resizable-table-columns/) |
| Library | vanilla |
| Logic | `table-layout: fixed`. Widths live on `col`. On load each `col` is pinned to the rendered `th` width so the first move does not snap. `setWidth` clamps 90–480, rounds, and sets `aria-valuenow` and `aria-valuetext` to "{w} pixels". `pointerdown` calls `preventDefault` and `setPointerCapture`. `pointermove` applies the delta from `startX`. `pointerup` and `pointercancel` clear. ArrowLeft and ArrowRight step 12 px, or 40 with Shift. The Amount column has no grip. |
| Modes | Pointer drag, `touch-action: none`. Keys: ArrowLeft, ArrowRight, Shift for the large step. |
| Data and states | Width 90–480. The last column is fixed. The horizontal scroller is `role="region"` with `tabindex="0"`. |
| Accessibility | The grip is `role="separator"` with `tabindex="0"`, `aria-orientation="vertical"`, `aria-valuemin="90"`, `aria-valuemax="480"`, and `aria-label` "Resize the {name} column". |
| Engine | `VeneerResizer` and `VeneerTable` |
| Beyond the engine | Keyboard step with a Shift multiplier, spoken pixel value, min and max, and pinning the rendered width before the first drag. |
| Ruling | Candidate C11 (optional Resizer bounds and coarse keyboard step) is adopted. Veneer keeps percentage and constant-width semantics and copies no fixed pixels. Persisting saved widths is declined: candidate C13. |
| Read | code; verified in the engine comparison. |

### Retro Desktop & Taskbar

| Field | Value |
| --- | --- |
| Source | [retro-desktop-with-draggable-windows](https://uicookies.com/snippets/retro-desktop-with-draggable-windows/) |
| Library | vanilla. A separate media-player script is on the same page. |
| Logic | `[data-retro-desktop]`, windows `[data-win]`. Drag only when `matchMedia` is min-width 761 px. The title bar `[data-drag]` `pointerdown` on button 0 captures the pointer and moves by offset, clamped inside `[data-desk-area]`. `[data-move]` Arrow keys step 16, Shift 64. `pointerdown` or `focusin` raises z-index, sets `data-idle` on other bars, and sets `aria-pressed` on the task button. `[data-open]` shows the window and focuses the mover. `[data-min]` hides the window, clears `aria-pressed`, and focuses the task button. `[data-close]` hides the window and the task item, then focuses the icon. A task button shows a hidden window, hides an already pressed one, or else activates and focuses the mover. `[data-desk-clock]` updates every 15 s and sets `datetime`. |
| Modes | Pointer drag of the title bar. Arrow keys and Shift+Arrow. Taskbar click. |
| Data and states | Window shown, minimized, or closed. Drag is disabled when stacked. Player: seek range, Play and Pause label swap, +1 s until max, Stop resets. |
| Accessibility | Task button `aria-pressed`. Clock `datetime`. The mover takes focus. |
| Engine | None. `VeneerFullscreen` and `VeneerSplitter` are different. |
| Beyond the engine | Draggable windows, z-order, a taskbar, keyboard nudge, and focus return on minimize and close. |
| Ruling | Candidate C16 (declined): no baseline consumer justifies window dragging, stacking, a taskbar, and minimize and close state. |
| Read | code |

The 15 s clock is a readout on this page, not a separate time-and-live snippet.

### Before and After Sliders

| Field | Value |
| --- | --- |
| Source | [classic-before-after-image-sliders](https://uicookies.com/snippets/classic-before-after-image-sliders/) |
| Library | vanilla |
| Logic | `[data-compare]`. A native range, 0–100, is stretched over the photos. The `input` handler copies `range.value` into `--v`, which drives `clip-path` and the divider, and sets `aria-valuetext` to "{100 − value}% after". No pointer-event code. |
| Modes | Native range: pointer, touch, arrows, Home, End. |
| Data and states | Divider 0–100. The Before and After pills fade as the divider reaches them. |
| Accessibility | `aria-label` on the range names the two photos. `aria-valuetext` is the percent after. Tags are `aria-hidden`. |
| Engine | None. The control is a range, not `VeneerSplitter`. |
| Beyond the engine | A comparison driven by a native range and one custom property, with a spoken percent. |
| Ruling | Candidate C16 (declined): a native range and consumer paint serve it, and Splitter's pane semantics do not apply. |
| Read | code |

### Vertical and Hover Sliders

| Field | Value |
| --- | --- |
| Source | [vertical-hover-image-comparison-sliders](https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/) |
| Library | vanilla |
| Logic | Same `--v` sync. `[data-vertical]` turns the range with `writing-mode: vertical-lr` and `direction: rtl`, and the spoken value is "{value}% after", so Up reveals more of the after photo. `[data-hover]` on `pointermove` maps `clientX` to the range only when `pointerType === 'mouse'`. |
| Modes | Same native range, plus mouse hover that does not require a click. Touch and pen are ignored by the hover listener. |
| Data and states | Vertical share of "after", or hover position. |
| Accessibility | Same as the horizontal compare, with the vertical percent. |
| Engine | None |
| Beyond the engine | An upright range and mouse-only hover that leaves touch scrolling alone. |
| Ruling | Candidate C16 (declined). |
| Read | code |

### CSS-Only Image Comparisons

| Field | Value |
| --- | --- |
| Source | [css-only-image-comparison-sliders](https://uicookies.com/snippets/css-only-image-comparison-sliders/) |
| Logic | Radios and `:has()` select Before, Split, and After. A `resize: horizontal` grip has no keyboard path, and touch support depends on the browser. |
| Read | static |

## Family 10: media and carousel

### Hero Image Carousels

| Field | Value |
| --- | --- |
| Source | [hero-image-carousels](https://uicookies.com/snippets/hero-image-carousels/) |
| Library | vanilla scroll-snap. The Bootstrap copy uses the Carousel plugin (`data-bs-slide`, `aria-roledescription="slide"`, `aria-live="polite"`). |
| Logic | The `[data-carousel]` root holds `[data-track]`, `[data-prev]`, `[data-next]`, and `[data-dot]`. The track scrolls and swipes with no script. The step is the difference of the first two slides' `offsetLeft`, or the track width. The script reveals `[data-controls]` (controls start `hidden`; the script shows them and adds `is-ready`), wires previous, next, and dots, and sets `aria-current` from `scrollLeft` divided by the step. `data-loop` wraps at the ends; otherwise previous and next get `aria-disabled`. `perView` comes from the slide width, so a multi-card track moves by a page; the hero `move` jumps by the slides that fit and the autoplay `move` jumps one. `scrollTo` is smooth unless `prefers-reduced-motion`. The scroll listener uses `requestAnimationFrame`. |
| Modes | Pointer, swipe, previous, next, dots. Swipe is native scroll. The script handles no keyboard arrows. |
| Data and states | Index from scroll position. Loop, or disabled ends. Controls hidden until the script runs. |
| Accessibility | `aria-current` on the active dot. `aria-disabled` on ends when not looping. The root is `role="region"` with `aria-roledescription="carousel"`; slides are `role="group"` with `aria-roledescription="slide"` and "1 of 4". |
| Engine | Bootstrap Carousel |
| Beyond the engine | Scroll-snap as the swipe engine, controls hidden until script, instant scroll under reduced motion, and loop versus disabled ends. |
| Ruling | Candidate C16 (declined) covers replacing Carousel with scroll-snap or story progress. Carousel control contrast is a styles matter. |
| Read | code |

### Autoplay Slides with Progress

| Field | Value |
| --- | --- |
| Source | [autoplay-carousel-progress](https://uicookies.com/snippets/autoplay-carousel-progress/) |
| Library | The same scroll-snap script, plus autoplay |
| Logic | There is no timer. The CSS animation `pr-fill` runs on the current segment for `--pr-interval`. `animationend` on the current dot calls `move(1)`. Hover, `focus-within`, or `.is-paused` sets `animation-play-state`, so a pause resumes mid-way instead of restarting. The Play button toggles `is-paused` and the `aria-label` between Play and Pause slideshow. Dots before the current one get `data-done`. `prefers-reduced-motion` removes the animation, so nothing advances alone. A manual essay variant sets `--progress` to `(i + 1) / slides.length` and `[data-count]` zero-padded. The Bootstrap file calls `next()` from the same `animationend` event instead of the plugin's interval. |
| Modes | Same as the hero carousel, plus hover, focus, and the pause button. |
| Data and states | Playing or paused. Segment progress. Slide counter. Reduced motion advances only by hand. |
| Accessibility | The pause button name swaps. The snippet page says slides are announced as "1 of 4". |
| Engine | Bootstrap Carousel |
| Beyond the engine | Autoplay driven by CSS animation end, pause on hover, focus, and a button, plus story segments and a counter. |
| Ruling | Candidate C16 (declined). Bootstrap Carousel exposes `to`, `pause`, and `cycle` but no elapsed-progress clock; a progress bar must not run on an independent timer. |
| Read | code |

### Thumbnail Gallery Carousels

| Field | Value |
| --- | --- |
| Source | [thumbnail-gallery-carousels](https://uicookies.com/snippets/thumbnail-gallery-carousels/) |
| Library | The same `[data-carousel]` script |
| Logic | Thumbnails are `[data-dot]` buttons. `aria-current` draws an inset ring. Side thumbs become a row under 640 px. |
| Modes | Same as the hero carousel, with thumbnail buttons. |
| Data and states | Current thumbnail. |
| Accessibility | `aria-current` on the current thumbnail. |
| Engine | Bootstrap Carousel |
| Beyond the engine | A thumbnail strip as the dot control, a current ring, and a side column that reflows. |
| Read | described. The script is the shared carousel script; the page's own script was not opened. |

## Family 11: time and live

### Countdown Timers

| Field | Value |
| --- | --- |
| Source | [countdown-timers](https://uicookies.com/snippets/countdown-timers/) |
| Library | vanilla |
| Logic | `COUNTDOWN_TARGET` is `Date.now()` plus 32 days and 7 hours. The comment shows a fixed `Date`. The `tick` function sets `left` to `max(0, target − Date.now())`, splits days, hours, minutes, and seconds, and writes `[data-show]` for `d`, `h`, `m`, `s`, and `inline`. `[data-say]` updates at most one time per minute. `setTimeout` aligns to the next second (`1000 − Date.now() % 1000`) and stops when `left` is 0. |
| Modes | None. It runs until zero. |
| Data and states | Remaining time, then stopped at zero. |
| Accessibility | Visible numbers are `aria-hidden`. `[data-say]` is not a live region. It says "N days, N hours and N minutes" at most one time per minute. |
| Engine | None. `VeneerTime` is relative time. |
| Beyond the engine | A countdown to a `Date`, second-aligned, and minute-precision text that is not a live region. |
| Ruling | Candidate C16 (declined): relative time and the log tail serve different tasks, and no baseline consumer justifies more clock or progress models. |
| Read | code |

### Stopwatch with Laps

| Field | Value |
| --- | --- |
| Source | [stopwatch-with-laps](https://uicookies.com/snippets/stopwatch-with-laps/) |
| Library | vanilla |
| Logic | Elapsed is banked time plus, when running, `Date.now() − started`. `requestAnimationFrame` redraws only while running. Start and Stop toggle the button text. Lap prepends "Lap N — mm:ss.t" and sets `tabindex="0"` on the list when it has entries. Reset clears banked time, laps, and tabindex. Lap is ignored when elapsed is 0. The spoken form is minutes plus tenths. |
| Modes | Start, Stop, Lap, Reset. |
| Data and states | Running or stopped, banked elapsed, lap list. |
| Accessibility | `[data-say]` is polite: "Started", "Stopped at …", the lap, "Reset". The display is not spoken every frame. |
| Engine | None |
| Beyond the engine | A stopwatch with a pause bank, laps, frame redraw, and announcements that do not speak every tick. |
| Ruling | Candidate C16 (declined). |
| Read | code |

### Live Ticking Counters

| Field | Value |
| --- | --- |
| Source | [live-ticking-counters](https://uicookies.com/snippets/live-ticking-counters/) |
| Library | vanilla |
| Logic | `[data-live]` with `data-rate` units per second. The value is `(Date.now() − t0) * rate`. The initial number is parsed out of the element so no-JS still shows the load-time value. `data-raised` caps at `data-goal` and sets `[data-bar]` width. `data-to-go` counts down. `[data-countdown]` uses `data-ends` or `data-seconds`. `[data-live-pause]` is hidden until script, toggles `data-paused`, and swaps Pause and Resume. `[data-live-state]` is Live or Paused. `IntersectionObserver` skips off-screen cards. `document.hidden` skips the tab. The interval is 250 ms. `Intl.NumberFormat` uses `documentElement.lang`. |
| Modes | Pause and Resume. |
| Data and states | Rate, goal, paused, hidden tab, off-screen. |
| Accessibility | Numbers are not live regions. Pause label and Live or Paused state. |
| Engine | None. `VeneerFollow` is a log tail. |
| Beyond the engine | Rate-based counters, pause when off-screen or the tab is hidden, an explicit pause, a goal bar, and a countdown in the same card. |
| Ruling | Candidate C16 (declined). |
| Read | code |

### Analogue Clocks

| Field | Value |
| --- | --- |
| Source | [analogue-clocks](https://uicookies.com/snippets/analogue-clocks/) |
| Library | vanilla |
| Logic | Each second sets `--s` to `s * 6deg`, `--m` to `m * 6 + s * 0.1`, and `--h` to `(h % 12) * 30 + m * 0.5`. The timeout aligns to the second. |
| Modes | None. |
| Data and states | Hours, minutes, and seconds as angles. |
| Accessibility | `role="img"` and `aria-label` "Clock showing h:mm AM/PM", rewritten when the minute changes; not a live region. |
| Engine | None |
| Beyond the engine | A decorative clock whose name updates each minute. |
| Ruling | Candidate C16 (declined). |
| Read | code |

## Family 12: input widgets

### Price Range Sliders

| Field | Value |
| --- | --- |
| Source | [price-range-slider](https://uicookies.com/snippets/price-range-slider/) |
| Library | vanilla, two native ranges |
| Logic | The moved thumb is clamped so min never exceeds max. `--lo` and `--hi` are fractions for the painted range. When the thumbs meet and the position is past 0.5, the min thumb gets `z-index: 2`. `output[for=id]` and `aria-valuetext` use `fmt`: `data-format="time"` is HH:MM, otherwise a dollar amount from `toLocaleString`. `.pr-sum` reads "lo – hi". Histogram bars get `[data-in]` when their center is inside the span. Demos: nightly price 0–1000 step 10, home price with a histogram, departure time. |
| Modes | Pointer, touch, and native range keys on each thumb. |
| Data and states | Low, high, histogram membership, time or money format. |
| Accessibility | `aria-valuetext` and `output`. |
| Engine | None |
| Beyond the engine | Dual thumbs with a collision rule, a histogram, time versus money format, and paired outputs. |
| Ruling | Candidate C17 (declined): a dual-thumb interval needs an approved shared-value contract, noncrossing thumbs, reset, and limits, and it cannot borrow Splitter's pane semantics. |
| Read | code |

### Basic Range Sliders

| Field | Value |
| --- | --- |
| Source | [basic-range-sliders](https://uicookies.com/snippets/basic-range-sliders/) |
| Library | vanilla, one native range |
| Logic | `--p` is `(value − min) / (max − min)` and paints the fill and a bubble. Output text is prefix, `toLocaleString`, and suffix. `aria-valuetext` matches. Arrows, Page Up, Page Down, Home, and End are the browser's. |
| Modes | Pointer, touch, and native range keys. |
| Data and states | One value, prefix, suffix. |
| Accessibility | `aria-valuetext` and `output`. |
| Engine | None |
| Beyond the engine | A formatted `aria-valuetext` and a bubble tied to one custom property. |
| Ruling | Candidate C17 (declined) for output policy. Native labels, ticks, and writing mode are composition. |
| Read | code |

### Date Picker Input

| Field | Value |
| --- | --- |
| Source | [date-picker-input](https://uicookies.com/snippets/date-picker-input/) |
| Library | vanilla. The Bootstrap copy says the same small script runs the dialog. |
| Logic | The button is `aria-haspopup="dialog"`. A hidden input stores ISO `yyyy-mm-dd`. The visible value is an en-GB long date, or "Select a date" with `data-empty`. The dialog is `role="dialog"` with `aria-modal`, a grid of day buttons, Monday-first (`(getDay() + 6) % 7`). Keys: arrows move ±1 or ±7, Home and End move within the week, PageUp and PageDown move a month and clamp the day to the month length, Escape closes and focuses the field, Tab cycles the buttons. Enter and Space are native button activation. Clear and Today are buttons. An outside click closes when the target is still connected. |
| Modes | Pointer. Keys as in the Logic row. |
| Data and states | Empty or a selected date. The month shown in the dialog. |
| Accessibility | `aria-pressed` on the selected day, `aria-current="date"` on today, `aria-label` the full date. The month title is `aria-live="polite"`. |
| Engine | None |
| Beyond the engine | A calendar dialog, grid keyboard, a hidden ISO value separate from the label, and Clear and Today. |
| Ruling | Candidate C17 (declined). Calendar grids are reserved scope (idea 191 in `.orkestrel/veneer/ideas.md` § Scope phases); native inputs and `showPicker()` stay the date and time baseline. |
| Read | code |

## Family 13: other

### Direction-Aware & Cursor Hovers

| Field | Value |
| --- | --- |
| Source | [direction-aware-cursor-hover-effects](https://uicookies.com/snippets/direction-aware-cursor-hover-effects/) |
| Library | vanilla |
| Logic | Mouse only, and off when `prefers-reduced-motion` matches. `[data-direction]`: on `pointerenter` and `pointerleave`, the nearer edge sets `--da-x` and `--da-y` to `-100%` or `100%`, `data-da` becomes `in` or `out`, and the overlay animation is restarted by clearing it and reading `offsetWidth`. `[data-spotlight]` and `[data-glow-group]` write `--px` and `--py` from the pointer. `[data-tilt]` sets `--rx` up to 12 deg, `--ry` up to 14 deg, and glare `--gx` and `--gy`; `pointerleave` removes those properties. Touch, keyboard, and reduced motion use the static CSS hover. |
| Modes | Mouse pointer. Keyboard focus uses CSS only. |
| Data and states | Enter edge, spotlight position, tilt angles. |
| Accessibility | Cards are links. Focus shows an outline and the static state. Touch uses a bottom caption instead of the sliding overlay. |
| Engine | None |
| Beyond the engine | Hover that records the entry edge and the pointer, and that leaves a complete static state when there is no mouse. |
| Ruling | Candidate C18 (declined under tenets B4 and P7): edge sensing, spotlight, and tilt supply no baseline task. |
| Read | code; the engine comparison labels the page unverified. |

### Static cards

These cards sit between Split Hero Sections and Tab and Toggle Comparisons in the catalogue. Each is CSS hover or layout and carries no script. The index prints no category label between Hero Sections and Image Compare; this file groups those cards as Hover Effects. § CSS-Only Image Comparisons, in the same span, sits under layout interaction.

| Category | Card | Mark |
| --- | --- | --- |
| Hero Sections | [Email Capture Hero Sections](https://uicookies.com/snippets/email-capture-hero-sections/) | static |
| Hero Sections | [Image Background Hero Sections](https://uicookies.com/snippets/image-background-hero-sections/) | static |
| Hero Sections | [App Download Hero Sections](https://uicookies.com/snippets/app-download-hero-sections/) | static |
| Hero Sections | [Editorial Agency Hero Sections](https://uicookies.com/snippets/editorial-agency-hero-sections/) | static |
| Hero Sections | [Dark Gradient Hero Sections](https://uicookies.com/snippets/dark-gradient-hero-sections/) | static |
| Hero Sections | [Modern CSS Hero Sections](https://uicookies.com/snippets/modern-css-hero-sections/) | static |
| Hover Effects | [Image Zoom & Pan Hover Effects](https://uicookies.com/snippets/image-zoom-pan-hover-effects/) | static |
| Hover Effects | [Caption Reveal Hover Overlays](https://uicookies.com/snippets/caption-reveal-hover-overlays/) | static |
| Hover Effects | [Card Lift, Tilt & Glow Hovers](https://uicookies.com/snippets/card-lift-tilt-glow-hover-effects/) | static |
| Hover Effects | [Image Filter & Mask Hovers](https://uicookies.com/snippets/image-filter-mask-hover-effects/) | static |
| Hover Effects | [Border Draw Hover Effects](https://uicookies.com/snippets/border-draw-hover-effects/) | static |
| Hover Effects | [Dark Media Hover Effects](https://uicookies.com/snippets/dark-media-hover-effects/) | static |
| Hover Effects | [Modern CSS Hover Effects](https://uicookies.com/snippets/modern-css-hover-effects/) | static |

## Not opened

This section lists the cards whose pages were not opened. Each family names the follow-up in `.orkestrel/veneer/ideas.md` § uiCookies research follow-ups that owns its reads. A catalogue title or a described script proves no behavior: inspect the page script before treating any card as a contract.

The family tables name the cards whose titles match each family's behavior. § Catalogue cards by category names every other card of the catalogue that no section reads.

The last column of a family table names the research files that also hold the card: collections is `.orkestrel/veneer/research/uicookies-collections.md` and engines is `.orkestrel/veneer/research/uicookies-engines.md`.

Cards whose index sentence states a script and whose pages were not opened: Digital Clocks (listed under time and live), and Dark Developer Console, SVG Chart Widgets, Invoice Builder Forms, and Leaflet OpenStreetMap Map (listed under other). Analogue Clocks and Right-Click Context Menu carry the same mark and are read: see § Analogue Clocks and § Right-Click Context Menu.

### drag, sort, and nest

Follow-up: the unresolved drag, tree, and search snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Drag Handles & Drop States](https://uicookies.com/snippets/drag-handles-and-drop-zone-states/) | Index: working drop-state reference. | collections |
| [Dark Drag and Drop Lists](https://uicookies.com/snippets/dark-drag-and-drop-lists/) | Same drag category. | none |

### tree and hierarchy

Follow-up: the unresolved drag, tree, and search snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Sidebar Navigation Trees](https://uicookies.com/snippets/docs-sidebar-navigation-tree/) | Tree category. | none |
| [Org Chart Tree Views](https://uicookies.com/snippets/css-org-chart-tree/) | Index: collapsible branches. | engines |
| [Dark IDE Tree Views](https://uicookies.com/snippets/dark-ide-file-tree/) | Tree category. | none |
| [Nested Subtask Checklists](https://uicookies.com/snippets/nested-subtask-checklists/) | Index: the parent box reflects subtasks. | none |

### search and select

Follow-up: the unresolved drag, tree, and search snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Grouped Selects with Avatars](https://uicookies.com/snippets/grouped-selects-with-avatars/) | Rich select. | engines |
| [Autocomplete Search Boxes](https://uicookies.com/snippets/autocomplete-search-boxes/) | Index: datalist plus a second suggestion UI. | engines |
| [Command Palette Search](https://uicookies.com/snippets/command-palette-search/) | A second command palette. | none |

### file intake

Follow-up: the remaining file-intake snippets.

| Card | Note | Also in |
| --- | --- | --- |
| [Styled File Inputs](https://uicookies.com/snippets/styled-file-input-css/) | Styled file input. | none |
| [Avatar Uploaders](https://uicookies.com/snippets/avatar-upload-css/) | Described in the collection reads: type, byte size, and pixel size after the image loads; object-URL preview; Remove returns focus to the upload control. | collections (described) |
| [Inline Attachments](https://uicookies.com/snippets/file-attachment-ui/) | Described in the collection reads: type, per-file size, file count, and a running total; image previews through object URLs. | collections (described) |
| [Dark File Uploads](https://uicookies.com/snippets/dark-file-upload/) | Dark variant. | none |
| [File Upload Status Cards](https://uicookies.com/snippets/file-upload-status-cards/) | Status cards. | none |
| [Upload Progress Bars](https://uicookies.com/snippets/upload-progress-bars/) | Progress bars. | none |

### overlays

Follow-up: the remaining overlay snippets. Reading them does not reopen candidate C14.

| Card | Note | Also in |
| --- | --- | --- |
| [Action Dropdown Menus](https://uicookies.com/snippets/action-dropdown-menus/) | Dropdown menus. | none |
| [Account Dropdown Menus](https://uicookies.com/snippets/account-dropdown-menus/) | Dropdown menus. | none |
| [Split Button Dropdowns](https://uicookies.com/snippets/split-button-dropdowns/) | Dropdown menus. | none |
| [Navbar Dropdown Menus](https://uicookies.com/snippets/navbar-dropdown-menus/) | Dropdown menus. | none |
| [Overflow and Context Menus](https://uicookies.com/snippets/overflow-context-menus/) | Partial script in the collection reads: the menu-button script is read; submenu and context details are described. | collections (partial script) |
| [Dark Dropdown Menus](https://uicookies.com/snippets/dark-dropdown-menus/) | Dropdown menus. | none |
| [Form Modals](https://uicookies.com/snippets/form-modals/) | Modals. | none |
| [Media Modals](https://uicookies.com/snippets/media-modals/) | Modals. | none |
| [Multi-Step & Onboarding Modals](https://uicookies.com/snippets/multi-step-onboarding-modals/) | Modals. | none |
| [Dark Modals](https://uicookies.com/snippets/dark-modals/) | Modals. | none |
| [Basic Tooltips with Arrows](https://uicookies.com/snippets/basic-tooltips-with-arrows/) | Tooltips. | none |
| [Icon Button and Help Tooltips](https://uicookies.com/snippets/icon-button-and-help-tooltips/) | Tooltips. | none |
| [Themed Tooltip Variants](https://uicookies.com/snippets/themed-tooltip-variants/) | Tooltips. | none |
| [Animated Tooltips](https://uicookies.com/snippets/animated-tooltips/) | Tooltips. | none |
| [Dark UI Tooltips](https://uicookies.com/snippets/dark-ui-tooltips/) | Tooltips. | none |
| [Notification Bell Dropdown](https://uicookies.com/snippets/notification-bell-dropdown/) | Dropdown. | none |
| [What's New Changelog Popover](https://uicookies.com/snippets/whats-new-changelog-popover/) | Popover. | none |
| [Session Expired Login Modal](https://uicookies.com/snippets/session-expired-login-modal/) | Modal. | none |
| [Lightbox Image Galleries](https://uicookies.com/snippets/lightbox-image-galleries/) | Described in the collection reads: thumbnails are links; the CSS and Tailwind copies use `dialog` and `showModal()`; the Bootstrap copy uses a fullscreen modal; the script steps with arrow keys, closes on the dark area, and returns focus to the last thumbnail. | collections (described) |
| [Mini Cart Dropdowns & Badges](https://uicookies.com/snippets/mini-cart-dropdowns-and-badges/) | Dropdown. | none |
| [Bottom Sheet Action Menu](https://uicookies.com/snippets/bottom-sheet-action-menu/) | Menu sheet. | none |
| [Floating Dock Menu](https://uicookies.com/snippets/floating-dock-menu/) | Menu. | none |
| [Account Navigation Dropdown](https://uicookies.com/snippets/account-navigation-dropdown/) | Dropdown. | none |
| [Navbar with Hover Dropdowns](https://uicookies.com/snippets/navbar-with-hover-dropdowns/) | Dropdown. | none |
| [Notification Centre Page](https://uicookies.com/snippets/notification-centre-page/) | Notifications. | none |
| [Actionable Notifications](https://uicookies.com/snippets/actionable-notifications/) | Notifications. | none |

### disclosure and navigation

Follow-up: the unresolved disclosure, feedback, and table snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Exclusive Accordion](https://uicookies.com/snippets/exclusive-accordion/) | Index: one open panel closes the others. | engines |
| [Horizontal Stepper Wizards](https://uicookies.com/snippets/horizontal-stepper-form-wizards/) | Wizard. | collections, engines |
| [Closable Browser Tabs](https://uicookies.com/snippets/closable-browser-tabs/) | Closes and adds tabs. | engines |
| [Overflow Tabs with a More Menu](https://uicookies.com/snippets/overflow-tabs-more-menu/) | Index: measures and folds tabs into More. Verified in the engine comparison: measured overflow hides trailing nonselected tabs, adds menu proxies, and keeps the active tab visible (candidate C10). | collections, engines |

### feedback

Follow-up: the unresolved disclosure, feedback, and table snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Confirmation Dialogs](https://uicookies.com/snippets/confirmation-dialogs/) | Confirm. | collections, engines |
| [Toast Positions and Variants](https://uicookies.com/snippets/toast-positions-and-variants/) | Toasts. | none |
| [Notification Toast Stack](https://uicookies.com/snippets/notification-toast-stack/) | Index: a live toast stack. | collections, engines |

### data tables

Follow-up: the unresolved disclosure, feedback, and table snippet reads.

| Card | Note | Also in |
| --- | --- | --- |
| [Selectable Rows Table](https://uicookies.com/snippets/selectable-rows-table/) | Select-all and a bulk bar. | collections, engines |
| [Expandable Rows Table](https://uicookies.com/snippets/expandable-rows-table/) | Row expansion. | engines |
| [Tree Table with Nested Rows](https://uicookies.com/snippets/tree-table-nested-rows/) | Folders in a table, three levels. | collections, engines |
| [Inline Editable Table Cells](https://uicookies.com/snippets/inline-editable-table-cells/) | In-place edit and a changed-row count. | collections, engines |
| [Data Table Toolbar](https://uicookies.com/snippets/data-table-toolbar/) | A toolbar wired to a table. | collections, engines |

### layout interaction

Follow-up: the remaining sticky and layout snippets.

| Card | Note | Also in |
| --- | --- | --- |
| [Shrinking Sticky Header](https://uicookies.com/snippets/shrinking-sticky-header/) | Sticky header. | none |
| [Glass Pill Sticky Header](https://uicookies.com/snippets/glass-pill-sticky-header/) | Sticky header. | none |
| [Sticky Cookie Bar Footer](https://uicookies.com/snippets/sticky-cookie-bar-footer/) | Sticky bar. | none |
| [Sticky Header Table](https://uicookies.com/snippets/sticky-header-table/) | Sticky table header. | none |
| [Sticky Scrollytelling](https://uicookies.com/snippets/sticky-scrollytelling/) | Scrollytelling. | none |
| [Header with Reading Progress](https://uicookies.com/snippets/header-with-reading-progress-bar/) | Reading-progress header. | none |

### media and carousel

Follow-up: the remaining carousel snippets.

| Card | Note | Also in |
| --- | --- | --- |
| [Product and Card Sliders](https://uicookies.com/snippets/product-card-sliders/) | Carousel. | none |
| [Testimonial Sliders](https://uicookies.com/snippets/testimonial-sliders/) | Carousel. | none |
| [Dark Carousels](https://uicookies.com/snippets/dark-carousels/) | Carousel. | none |
| [3D Carousel Rings](https://uicookies.com/snippets/3d-carousel-rings/) | Carousel. | none |
| [Multi-Card Testimonial Slider](https://uicookies.com/snippets/multi-card-testimonial-slider/) | Carousel. | none |
| [Image Slideshows](https://uicookies.com/snippets/image-slideshows/) | Slideshow. | none |

### time and live

Follow-up: the remaining clock and counter snippets.

| Card | Note | Also in |
| --- | --- | --- |
| [Digital Clocks](https://uicookies.com/snippets/digital-clocks/) | Index sentence states a script. | none |
| [Flip Clock](https://uicookies.com/snippets/flip-clock/) | Clock. | none |
| [World Clocks](https://uicookies.com/snippets/world-clocks/) | Clock. | none |
| [Neon Clocks](https://uicookies.com/snippets/neon-clocks/) | Clock. | none |
| [Dashboard Clock Widgets](https://uicookies.com/snippets/dashboard-clock-widgets/) | Clock. | none |
| [Countdown Launch Page](https://uicookies.com/snippets/countdown-launch-page/) | Countdown. | none |
| [Event Countdown Card](https://uicookies.com/snippets/event-countdown-card/) | Countdown. | none |
| [Count-Up Number Counters](https://uicookies.com/snippets/count-up-number-counters/) | Counter. | none |
| [Odometer and Flip Counters](https://uicookies.com/snippets/odometer-and-flip-counters/) | Counter. | none |

### input widgets

Follow-up: the remaining range and calendar snippets.

| Card | Note | Also in |
| --- | --- | --- |
| [Range Sliders with Tick Marks](https://uicookies.com/snippets/range-slider-tick-marks/) | Range. | none |
| [Volume and Brightness Sliders](https://uicookies.com/snippets/volume-brightness-sliders/) | Range. | none |
| [Vertical Range Sliders](https://uicookies.com/snippets/vertical-range-slider/) | Range. | none |
| [Step Range Sliders](https://uicookies.com/snippets/step-range-slider/) | Range. | none |
| [Dark Range Sliders](https://uicookies.com/snippets/dark-range-slider/) | Range. | none |
| [Appointment Time Slot Picker](https://uicookies.com/snippets/appointment-time-slot-picker/) | Calendar. | none |
| [Booking Range Calendar](https://uicookies.com/snippets/booking-range-calendar/) | Calendar. | none |
| [Mini Picker Calendar](https://uicookies.com/snippets/mini-picker-calendar/) | Calendar. | none |
| [Weekly Availability Picker](https://uicookies.com/snippets/weekly-availability-picker/) | Calendar. | none |

### other

Follow-up: the catalogue reconciliation, which owns the remaining catalogue entries before any is treated as a contract. No other follow-up names Dark Developer Console, SVG Chart Widgets, Invoice Builder Forms, or Leaflet OpenStreetMap Map.

| Card | Note | Also in |
| --- | --- | --- |
| [Classic To-Do App](https://uicookies.com/snippets/classic-todo-app/) | Index: a working to-do in HTML, CSS, and JavaScript. | engines |
| [Editable To-Do List with Undo](https://uicookies.com/snippets/editable-todo-list-with-undo/) | Rename and undo. | collections, engines |
| [Dark Developer Console](https://uicookies.com/snippets/dark-developer-console-dashboard/) | Index sentence states a script. | none |
| [SVG Chart Widgets](https://uicookies.com/snippets/svg-dashboard-chart-widgets/) | Index sentence states a script. | none |
| [Invoice Builder Forms](https://uicookies.com/snippets/invoice-builder-forms/) | Index sentence states a script. | none |
| [Leaflet OpenStreetMap Map](https://uicookies.com/snippets/leaflet-openstreetmap-map/) | Index sentence states a script. | none |

### Catalogue cards by category

Follow-up: the catalogue reconciliation, which owns every card in this table before any is treated as a contract.

Each row names the catalogue cards of one category and one mark that no section of this file reads and no family table lists. The mark definitions at the top of this file apply. The CSS-only Range Sliders card carries the index mark static and a script fallback that `.orkestrel/veneer/research/uicookies-collections.md` reads at `code`; this table marks it interactive (scripted fallback).

| Category | Mark | Cards |
| --- | --- | --- |
| 3D Effects | unreached | [3D Tilt Cards](https://uicookies.com/snippets/3d-tilt-cards/); [3D Keycaps and Push Buttons](https://uicookies.com/snippets/3d-keycap-buttons/); [3D Cubes and Boxes](https://uicookies.com/snippets/3d-cubes-and-boxes/); [3D Text Effects](https://uicookies.com/snippets/3d-text-effects/); [Isometric UI Components](https://uicookies.com/snippets/isometric-ui-components/); [Neon 3D Effects](https://uicookies.com/snippets/neon-3d-effects/) |
| 3D Effects | static | [Modern CSS 3D Effects](https://uicookies.com/snippets/modern-css-3d-effects/) |
| Accordions | unreached | [Basic Accordions](https://uicookies.com/snippets/basic-accordions/); [Accordion Open/Close Markers](https://uicookies.com/snippets/accordion-open-close-markers/); [Rich Accordion Panels](https://uicookies.com/snippets/rich-accordion-panels/); [Nested Accordion and Sidebar](https://uicookies.com/snippets/nested-accordion-sidebar/); [Dark Accordions](https://uicookies.com/snippets/dark-accordions/) |
| Accordions | static | [Animated Accordions](https://uicookies.com/snippets/animated-accordions/) |
| Alerts | unreached | [Status Alerts](https://uicookies.com/snippets/status-alerts/); [Alerts with Actions and Lists](https://uicookies.com/snippets/alerts-with-actions/); [Site-wide Banners](https://uicookies.com/snippets/site-wide-banners/); [Docs Callouts](https://uicookies.com/snippets/docs-callouts/); [Dark Alerts and Toasts](https://uicookies.com/snippets/dark-alerts-and-toasts/) |
| Alerts | static | [Modern CSS Alerts and Toasts](https://uicookies.com/snippets/modern-css-alerts-and-toasts/) |
| CSS Arrows | unreached | [Scroll Down Arrow Indicators](https://uicookies.com/snippets/scroll-down-arrow-indicators/); [Arrow Buttons and Links](https://uicookies.com/snippets/arrow-buttons-and-links/); [Rotating Chevron Arrows](https://uicookies.com/snippets/rotating-chevron-arrows/); [Process Flow Arrows](https://uicookies.com/snippets/process-flow-arrows/); [Hand-Drawn SVG Arrows](https://uicookies.com/snippets/hand-drawn-svg-arrows/); [Dark Arrow Designs](https://uicookies.com/snippets/dark-arrow-designs/) |
| CSS Arrows | static | [CSS Arrow Shapes](https://uicookies.com/snippets/css-arrow-shapes/); [Modern CSS Arrows](https://uicookies.com/snippets/modern-css-arrows/) |
| Background Patterns | unreached | [Subtle UI Background Textures](https://uicookies.com/snippets/subtle-ui-background-textures/); [Mesh Gradient Backgrounds](https://uicookies.com/snippets/mesh-gradient-backgrounds/); [SVG Pattern Backgrounds](https://uicookies.com/snippets/svg-pattern-backgrounds/); [Animated Backgrounds](https://uicookies.com/snippets/animated-css-backgrounds/); [Patterned Section Backgrounds](https://uicookies.com/snippets/patterned-section-backgrounds/); [Dark Background Patterns](https://uicookies.com/snippets/dark-background-patterns/) |
| Background Patterns | static | [Geometric Background Patterns](https://uicookies.com/snippets/geometric-css-background-patterns/); [Modern CSS Background Patterns](https://uicookies.com/snippets/modern-css-background-patterns/) |
| Badges & Avatars | unreached | [Status and Count Badges](https://uicookies.com/snippets/status-and-count-badges/); [Tags and Filter Chips](https://uicookies.com/snippets/tags-and-filter-chips/); [Initials and Icon Avatars](https://uicookies.com/snippets/initials-and-icon-avatars/); [Avatar Groups and Stacks](https://uicookies.com/snippets/avatar-groups-and-stacks/); [Verified and Role Badges](https://uicookies.com/snippets/verified-and-role-badges/); [Feature Labels and Step Badges](https://uicookies.com/snippets/feature-labels-and-step-badges/); [Dark Badges and Avatars](https://uicookies.com/snippets/dark-badges-and-avatars/) |
| Badges & Avatars | static | [Modern CSS Badges and Avatars](https://uicookies.com/snippets/modern-css-badges-and-avatars/) |
| Breadcrumbs | unreached | [Classic Breadcrumb Separators](https://uicookies.com/snippets/classic-breadcrumb-separators/); [Arrow Step Breadcrumbs](https://uicookies.com/snippets/arrow-step-breadcrumbs/); [Pill and Tag Breadcrumbs](https://uicookies.com/snippets/pill-tag-breadcrumbs/); [Breadcrumbs with Icons](https://uicookies.com/snippets/breadcrumbs-with-icons/); [Collapsing Breadcrumbs](https://uicookies.com/snippets/collapsing-responsive-breadcrumbs/); [Page Header Breadcrumbs](https://uicookies.com/snippets/page-header-breadcrumbs/); [Dark Breadcrumbs](https://uicookies.com/snippets/dark-breadcrumbs/) |
| Breadcrumbs | static | [Modern CSS Breadcrumbs](https://uicookies.com/snippets/modern-css-breadcrumbs/) |
| Buttons | unreached | [Gradient Buttons](https://uicookies.com/snippets/gradient-buttons/); [3D Pressable Buttons](https://uicookies.com/snippets/3d-pressable-buttons/); [Ghost Outline Buttons](https://uicookies.com/snippets/ghost-outline-buttons/); [Icon Buttons and Like Toggle](https://uicookies.com/snippets/icon-buttons-fab-like-toggle/); [Loading Spinner Buttons](https://uicookies.com/snippets/loading-spinner-buttons/); [Neon Glow Buttons](https://uicookies.com/snippets/neon-glow-buttons/); [Neobrutalist Buttons](https://uicookies.com/snippets/neobrutalist-buttons/); [Social Login Buttons](https://uicookies.com/snippets/social-login-buttons/); [Pill Buttons](https://uicookies.com/snippets/pill-buttons/); [Shine and Sweep Buttons](https://uicookies.com/snippets/shine-sweep-hover-buttons/); [Buttons with Moving Icons](https://uicookies.com/snippets/moving-icon-buttons/); [Segmented Button Controls](https://uicookies.com/snippets/segmented-button-controls/); [Split Action Buttons](https://uicookies.com/snippets/split-action-buttons/); [Button Size Scale](https://uicookies.com/snippets/button-size-scale/); [Button States Reference](https://uicookies.com/snippets/button-states-reference/); [State-Change Buttons](https://uicookies.com/snippets/state-change-buttons/); [Animated Border Buttons](https://uicookies.com/snippets/animated-border-buttons/); [Text and Link Buttons](https://uicookies.com/snippets/text-and-link-buttons/); [Button Groups and Toolbars](https://uicookies.com/snippets/button-groups-and-toolbars/); [Marketing CTA Buttons](https://uicookies.com/snippets/marketing-cta-buttons/); [Frosted Glass Buttons](https://uicookies.com/snippets/frosted-glass-buttons/); [Expanding Icon Buttons](https://uicookies.com/snippets/expanding-icon-buttons/) |
| Calendars | unreached | [Month Grid Calendar with Events](https://uicookies.com/snippets/month-grid-event-calendar/); [Dark Event Calendar](https://uicookies.com/snippets/dark-event-calendar/); [Week Schedule Calendar](https://uicookies.com/snippets/week-schedule-calendar/); [Agenda List Calendar](https://uicookies.com/snippets/agenda-list-calendar/); [Year Overview Calendar](https://uicookies.com/snippets/year-overview-calendar/); [Glass Widget Calendar](https://uicookies.com/snippets/glass-widget-calendar/); [Printable Planner Calendar](https://uicookies.com/snippets/printable-planner-calendar/); [Calendar with Events Sidebar](https://uicookies.com/snippets/calendar-with-events-sidebar/); [Activity Heatmap Calendar](https://uicookies.com/snippets/activity-heatmap-calendar/); [Day View Calendar with Now Line](https://uicookies.com/snippets/day-view-calendar-with-now-line/); [Quarter View Calendar](https://uicookies.com/snippets/quarter-view-calendar/); [Resource Scheduling Calendar](https://uicookies.com/snippets/resource-scheduling-calendar/); [Calendar with Day Detail Panel](https://uicookies.com/snippets/calendar-with-day-detail-panel/); [Compact Dashboard Calendar](https://uicookies.com/snippets/compact-dashboard-calendar/); [Recurring Event Preview](https://uicookies.com/snippets/recurring-event-preview/); [Mobile Agenda List](https://uicookies.com/snippets/mobile-agenda-list/) |
| Cards | unreached | [Profile Cards with Stats](https://uicookies.com/snippets/profile-cards-with-stats/); [Dark Blog Post Cards](https://uicookies.com/snippets/dark-blog-post-cards/); [Product Cards with Wishlist](https://uicookies.com/snippets/product-cards-with-wishlist/); [Three-Tier Pricing Cards](https://uicookies.com/snippets/three-tier-pricing-cards/); [3D Flip Cards](https://uicookies.com/snippets/3d-flip-cards/); [Glassmorphism Usage Cards](https://uicookies.com/snippets/glassmorphism-usage-cards/); [KPI Stat Cards with Sparklines](https://uicookies.com/snippets/kpi-stat-cards-with-sparklines/); [Testimonial Cards with Ratings](https://uicookies.com/snippets/testimonial-cards-with-ratings/); [Hover Reveal Overlay Cards](https://uicookies.com/snippets/hover-reveal-overlay-cards/); [Horizontal Media Cards](https://uicookies.com/snippets/horizontal-media-cards/); [Event Card with Date Block](https://uicookies.com/snippets/event-card-with-date-block/); [Notification Cards](https://uicookies.com/snippets/notification-cards/); [Course Progress Card](https://uicookies.com/snippets/course-progress-card/); [Job Listing Card](https://uicookies.com/snippets/job-listing-card/); [Weather Forecast Card](https://uicookies.com/snippets/weather-forecast-card/); [Music Player Card](https://uicookies.com/snippets/music-player-card/); [Invoice Receipt Card](https://uicookies.com/snippets/invoice-receipt-card/); [Expandable Details Cards](https://uicookies.com/snippets/expandable-details-cards/); [Skeleton Loading Card](https://uicookies.com/snippets/skeleton-loading-card/); [Bento Grid Cards](https://uicookies.com/snippets/bento-grid-cards/) |
| Cards | static | [Kanban Task Cards](https://uicookies.com/snippets/kanban-task-cards/) |
| Carousels | static | [Logo Marquees](https://uicookies.com/snippets/logo-marquees/); [No-JavaScript Carousels](https://uicookies.com/snippets/css-only-carousels/) |
| Shopping Carts | unreached | [Shopping Cart Pages](https://uicookies.com/snippets/shopping-cart-pages/); [Slide-out Cart Drawers](https://uicookies.com/snippets/slide-out-cart-drawers/); [Order Summary Panels](https://uicookies.com/snippets/order-summary-panels/); [Single-page Checkout Forms](https://uicookies.com/snippets/single-page-checkout-forms/); [Multi-step Checkout Forms](https://uicookies.com/snippets/multi-step-checkout-forms/); [Dark Cart & Checkout](https://uicookies.com/snippets/dark-cart-and-checkout/) |
| Shopping Carts | static | [CSS-only Checkout with :has()](https://uicookies.com/snippets/css-only-checkout-has-selector/) |
| Chat UI | unreached | [Messenger Chat Layout](https://uicookies.com/snippets/messenger-chat-layout/); [Support Chat Widget](https://uicookies.com/snippets/support-chat-widget/); [AI Assistant Chat UI](https://uicookies.com/snippets/ai-assistant-chat-ui/); [Chat Composer Inputs](https://uicookies.com/snippets/chat-composer-inputs/); [Group Chat with Reactions](https://uicookies.com/snippets/group-chat-reactions/); [Dark Chat UI](https://uicookies.com/snippets/dark-chat-ui/) |
| Chat UI | static | [Chat Message Bubbles](https://uicookies.com/snippets/chat-message-bubbles/); [Modern CSS Chat UI](https://uicookies.com/snippets/modern-css-chat-ui/) |
| Checkboxes & Radios | unreached | [Basic Checkboxes](https://uicookies.com/snippets/basic-checkboxes/); [Checkbox States](https://uicookies.com/snippets/checkbox-states/); [Checkbox Cards](https://uicookies.com/snippets/checkbox-cards/); [Checkbox Lists](https://uicookies.com/snippets/checkbox-lists/); [Basic Radio Buttons](https://uicookies.com/snippets/basic-radio-buttons/); [Radio Button Cards](https://uicookies.com/snippets/radio-button-cards/); [Dark Checkboxes & Radios](https://uicookies.com/snippets/dark-checkboxes-and-radios/); [Custom Radio & Checkbox Marks](https://uicookies.com/snippets/custom-radio-checkbox-marks/) |
| Claymorphism | unreached | [Claymorphism Buttons & Toggles](https://uicookies.com/snippets/claymorphism-buttons-and-toggles/); [Claymorphism Forms & Login Card](https://uicookies.com/snippets/claymorphism-form-controls-and-login-card/); [Claymorphism Cards](https://uicookies.com/snippets/claymorphism-cards/); [Claymorphism Navigation](https://uicookies.com/snippets/claymorphism-navigation/); [Claymorphism Overlays & Feedback](https://uicookies.com/snippets/claymorphism-overlays-and-feedback/); [Claymorphism Media & Widgets](https://uicookies.com/snippets/claymorphism-media-widgets/); [Dark Claymorphism UI](https://uicookies.com/snippets/dark-claymorphism-ui/); [Claymorphism Kids Learning App](https://uicookies.com/snippets/claymorphism-kids-learning-app/) |
| Coming Soon Pages | unreached | [Minimal Coming Soon Page](https://uicookies.com/snippets/minimal-coming-soon-page/); [Maintenance Page with Status](https://uicookies.com/snippets/maintenance-page-with-status/); [Under Construction Page](https://uicookies.com/snippets/under-construction-page-progress-bar/); [Product Launch Page](https://uicookies.com/snippets/product-launch-coming-soon-page/); [Split Coming Soon Page](https://uicookies.com/snippets/split-coming-soon-page/); [App Pre-Launch Page](https://uicookies.com/snippets/app-pre-launch-page/); [Dark Neon Coming Soon Page](https://uicookies.com/snippets/dark-neon-coming-soon-page/) |
| Comment Sections | unreached | [Comment Box Forms](https://uicookies.com/snippets/comment-box-forms/); [Nested Comment Threads](https://uicookies.com/snippets/nested-comment-threads/); [Blog Comment Section](https://uicookies.com/snippets/blog-comment-section/); [Comment Voting and Reactions](https://uicookies.com/snippets/comment-voting-reactions/); [Product Review Comments](https://uicookies.com/snippets/product-review-comments/); [Inline Code Review Comments](https://uicookies.com/snippets/inline-code-review-comments/); [Dark Forum Comments](https://uicookies.com/snippets/dark-forum-comments/); [Modern CSS Comment Section](https://uicookies.com/snippets/modern-css-comment-section/) |
| Dark UI Kit | unreached | [Dark UI Buttons & Toggles](https://uicookies.com/snippets/dark-ui-buttons-and-toggles/); [Dark UI Forms & Login Card](https://uicookies.com/snippets/dark-ui-forms-and-login-card/); [Dark UI Cards](https://uicookies.com/snippets/dark-ui-cards/); [Dark UI Navigation](https://uicookies.com/snippets/dark-ui-navigation/); [Dark UI Overlays & Feedback](https://uicookies.com/snippets/dark-ui-overlays-and-feedback/); [Dark UI Media & Widgets](https://uicookies.com/snippets/dark-ui-media-and-widgets/); [Dark UI Light Theme Variant](https://uicookies.com/snippets/dark-ui-light-theme-variant/) |
| Dashboard Widgets | unreached | [KPI Stat Widgets](https://uicookies.com/snippets/dashboard-kpi-stat-widgets/); [Goal & Progress Widgets](https://uicookies.com/snippets/goal-progress-dashboard-widgets/); [Activity Feed Widgets](https://uicookies.com/snippets/activity-feed-notification-widgets/); [Leaderboard & Table Widgets](https://uicookies.com/snippets/leaderboard-table-widgets/); [Calendar & To-Do Widgets](https://uicookies.com/snippets/calendar-todo-dashboard-widgets/); [Dark Dashboard Widgets](https://uicookies.com/snippets/dark-dashboard-widgets/) |
| Dashboard Widgets | static | [Modern CSS Dashboard Widgets](https://uicookies.com/snippets/container-query-dashboard-widgets/) |
| Dropdown Menus | static | [Modern CSS Dropdown Menus](https://uicookies.com/snippets/modern-css-dropdown-menus/) |
| Feature Sections | unreached | [Icon Grid Feature Sections](https://uicookies.com/snippets/icon-grid-feature-sections/); [Alternating Feature Rows](https://uicookies.com/snippets/alternating-feature-rows/); [Bento Grid Feature Sections](https://uicookies.com/snippets/bento-grid-feature-sections/); [How It Works Sections](https://uicookies.com/snippets/how-it-works-sections/); [Call to Action Bands](https://uicookies.com/snippets/call-to-action-bands/); [Logo Cloud and Social Proof](https://uicookies.com/snippets/logo-cloud-social-proof-sections/); [Dark Feature Sections](https://uicookies.com/snippets/dark-feature-sections/) |
| Feature Sections | static | [Modern CSS Feature Sections](https://uicookies.com/snippets/modern-css-feature-sections/) |
| File Uploads | static | [CSS-only File Upload States](https://uicookies.com/snippets/css-only-file-upload/) |
| Footers | unreached | [Four-Column Footer](https://uicookies.com/snippets/four-column-website-footer/); [Minimal One-Line Footer](https://uicookies.com/snippets/minimal-one-line-footer/); [Dark SaaS Footer](https://uicookies.com/snippets/dark-saas-footer/); [Call-to-Action Footer](https://uicookies.com/snippets/call-to-action-footer/); [Newsletter Signup Footer](https://uicookies.com/snippets/newsletter-signup-footer/); [Sitemap Mega Footer](https://uicookies.com/snippets/sitemap-mega-footer/); [Gradient Studio Footer](https://uicookies.com/snippets/gradient-studio-footer/); [Centered Logo Footer](https://uicookies.com/snippets/centered-logo-footer/); [Responsive Accordion Footer](https://uicookies.com/snippets/responsive-accordion-footer/); [App Download Footer](https://uicookies.com/snippets/app-download-footer/); [Contact Footer with Hours](https://uicookies.com/snippets/contact-footer-with-opening-hours/); [Shop Footer with Trust Row](https://uicookies.com/snippets/shop-footer-trust-row/); [Locale Switcher Footer](https://uicookies.com/snippets/locale-switcher-footer/); [Wave Divider Footer](https://uicookies.com/snippets/wave-divider-footer/); [Neobrutalist Footer](https://uicookies.com/snippets/neobrutalist-footer/); [Big-Type Portfolio Footer](https://uicookies.com/snippets/big-type-portfolio-footer/); [Status and Changelog Footer](https://uicookies.com/snippets/status-changelog-footer/); [Compliance Footer](https://uicookies.com/snippets/compliance-footer/); [Two-Tone Split Footer](https://uicookies.com/snippets/two-tone-split-footer/); [Scrolling Marquee Footer](https://uicookies.com/snippets/scrolling-marquee-footer/); [Local Directory Footer](https://uicookies.com/snippets/local-directory-footer/) |
| Form Wizards | unreached | [Vertical Stepper Form Wizards](https://uicookies.com/snippets/vertical-stepper-form-wizards/); [Checkout Wizards](https://uicookies.com/snippets/checkout-wizards/); [Onboarding Wizards](https://uicookies.com/snippets/onboarding-progress-bar-wizards/); [Signup Wizards](https://uicookies.com/snippets/signup-wizards/); [Stepper Styles](https://uicookies.com/snippets/stepper-styles/); [Dark Form Wizards](https://uicookies.com/snippets/dark-form-wizards/) |
| Form Wizards | static | [CSS-only Form Wizards](https://uicookies.com/snippets/css-only-form-wizards/) |
| Forms | unreached | [Text Input Styles](https://uicookies.com/snippets/text-input-styles/); [Floating Label Inputs](https://uicookies.com/snippets/floating-label-inputs/); [Form Validation States](https://uicookies.com/snippets/form-validation-states/); [Input Groups](https://uicookies.com/snippets/input-groups/); [Select and Textarea Styles](https://uicookies.com/snippets/select-and-textarea-styles/); [Search, Range and File Inputs](https://uicookies.com/snippets/search-range-file-inputs/); [Dark Form Inputs](https://uicookies.com/snippets/dark-form-inputs/) |
| Forms | static | [Form Layouts](https://uicookies.com/snippets/form-layouts/) |
| Galleries | unreached | [Responsive Image Grid Galleries](https://uicookies.com/snippets/responsive-image-grid-galleries/); [Masonry Image Galleries](https://uicookies.com/snippets/masonry-image-galleries/); [Image Hover Effect Galleries](https://uicookies.com/snippets/image-hover-effect-galleries/); [Dark Photo Portfolio Galleries](https://uicookies.com/snippets/dark-photo-portfolio-galleries/) |
| Galleries | static | [No-JS Thumbnail Image Viewers](https://uicookies.com/snippets/no-js-thumbnail-image-viewers/); [Filterable CSS Image Galleries](https://uicookies.com/snippets/filterable-css-image-galleries/) |
| Glassmorphism | unreached | [Glassmorphism Buttons & Toggles](https://uicookies.com/snippets/glassmorphism-buttons-and-toggles/); [Glassmorphism Form Controls](https://uicookies.com/snippets/glassmorphism-form-controls/); [Glassmorphism Cards](https://uicookies.com/snippets/glassmorphism-cards/); [Glassmorphism Navigation](https://uicookies.com/snippets/glassmorphism-navigation/); [Glassmorphism Widgets](https://uicookies.com/snippets/glassmorphism-widgets/); [Dark Glassmorphism Components](https://uicookies.com/snippets/dark-glassmorphism-components/); [Glassmorphism Dashboard](https://uicookies.com/snippets/glassmorphism-dashboard/) |
| Headers | unreached | [SaaS Header with Dropdown Menu](https://uicookies.com/snippets/saas-header-with-dropdown-menu/); [Transparent Scroll Header](https://uicookies.com/snippets/transparent-scroll-header/); [Mega Menu Header](https://uicookies.com/snippets/mega-menu-header/); [Centered Logo Split Nav Header](https://uicookies.com/snippets/centered-logo-split-nav-header/); [Dark App Header with Search](https://uicookies.com/snippets/dark-app-header-with-search/); [Double-Deck Service Header](https://uicookies.com/snippets/double-deck-service-header/); [Hamburger Drawer Header](https://uicookies.com/snippets/hamburger-drawer-header/); [Ecommerce Store Header](https://uicookies.com/snippets/ecommerce-store-header/); [Neobrutalist Card Header](https://uicookies.com/snippets/neobrutalist-card-header/); [Announcement Bar Header](https://uicookies.com/snippets/announcement-bar-header/); [Search-First Header](https://uicookies.com/snippets/search-first-header/); [Split Navigation Header](https://uicookies.com/snippets/split-navigation-centered-logo-header/); [Minimal Text Header](https://uicookies.com/snippets/minimal-text-header/); [Dual CTA Header](https://uicookies.com/snippets/dual-cta-header/); [Vertical Side Header](https://uicookies.com/snippets/vertical-side-header/); [Header with Breadcrumbs](https://uicookies.com/snippets/header-with-breadcrumbs/); [Header with Language Switcher](https://uicookies.com/snippets/header-with-language-switcher/); [Application Header](https://uicookies.com/snippets/application-header-with-icon-controls/); [Editorial Masthead](https://uicookies.com/snippets/editorial-masthead-header/) |
| Hero Sections | unreached | [Centered SaaS Hero Sections](https://uicookies.com/snippets/centered-saas-hero-sections/); [Split Hero Sections](https://uicookies.com/snippets/split-hero-sections/) |
| Image Compare | unreached | [Tab and Toggle Comparisons](https://uicookies.com/snippets/tabbed-toggle-image-comparisons/); [Renovation Before and After](https://uicookies.com/snippets/renovation-product-before-after-showcases/); [Magnifier Lens Comparisons](https://uicookies.com/snippets/image-magnifier-lens-comparisons/); [Dark Photo Editor Comparison](https://uicookies.com/snippets/dark-photo-editor-image-comparison/) |
| Image Compare | static | [Modern CSS Image Comparisons](https://uicookies.com/snippets/modern-css-image-comparisons/) |
| Invoices | unreached | [Classic Printable Invoices](https://uicookies.com/snippets/classic-printable-invoices/); [Modern Minimal Invoices](https://uicookies.com/snippets/modern-minimal-invoices/); [Invoice Email Templates](https://uicookies.com/snippets/invoice-email-templates/); [Invoice List Dashboards](https://uicookies.com/snippets/invoice-list-dashboards/); [Payment Receipts](https://uicookies.com/snippets/payment-receipt-templates/); [Dark Mode Invoices](https://uicookies.com/snippets/dark-mode-invoices/); [Container Query Invoices](https://uicookies.com/snippets/container-query-invoices/) |
| Login Forms | unreached | [Split-Screen Login Form](https://uicookies.com/snippets/split-screen-login-form/); [Floating Label Login Card](https://uicookies.com/snippets/floating-label-login-card/); [Glassmorphism Login Form](https://uicookies.com/snippets/glassmorphism-login-form/); [Social Login Form](https://uicookies.com/snippets/social-login-form/); [Animated Gradient Border Login](https://uicookies.com/snippets/animated-gradient-border-login/); [Magic Link Login Form](https://uicookies.com/snippets/magic-link-login-form/); [Neobrutalist Login Form](https://uicookies.com/snippets/neobrutalist-login-form/); [SaaS Login Page with SSO](https://uicookies.com/snippets/saas-login-page-with-sso/); [Login and Sign-Up Tabs](https://uicookies.com/snippets/login-and-signup-tabs/); [Terminal-Style Login Form](https://uicookies.com/snippets/terminal-style-login-form/); [One-Time Code Input](https://uicookies.com/snippets/one-time-code-input/); [Two-Factor Code Form](https://uicookies.com/snippets/two-factor-authentication-code-form/); [Passkey Sign-In Form](https://uicookies.com/snippets/passkey-sign-in-form/); [Identifier-First Login Form](https://uicookies.com/snippets/identifier-first-login-form/); [Enterprise SSO Login Form](https://uicookies.com/snippets/enterprise-sso-login-form/); [Phone Number Login Form](https://uicookies.com/snippets/phone-number-login-form/); [Session Lock Screen](https://uicookies.com/snippets/session-lock-screen/); [Password Reset Request Form](https://uicookies.com/snippets/password-reset-request-form/); [Login Form with Error States](https://uicookies.com/snippets/login-form-error-states/); [Background Image Login Form](https://uicookies.com/snippets/background-image-login-form/); [Theme-Aware Login Form](https://uicookies.com/snippets/theme-aware-dark-mode-login-form/) |
| Maps | unreached | [Interactive SVG World Map](https://uicookies.com/snippets/interactive-svg-world-map/); [Choropleth Data Map](https://uicookies.com/snippets/choropleth-data-map/); [Store Locator Map](https://uicookies.com/snippets/store-locator-map/); [Location Map Cards](https://uicookies.com/snippets/location-map-cards/); [Map Pin and Marker Styles](https://uicookies.com/snippets/map-pin-marker-styles/); [Dark Map Styles](https://uicookies.com/snippets/dark-map-styles/) |
| Maps | static | [Illustrated Route Maps](https://uicookies.com/snippets/illustrated-route-maps/) |
| Menus | unreached | [Collapsible Admin Sidebar Menu](https://uicookies.com/snippets/collapsible-admin-sidebar-menu/); [Mobile Bottom Navigation Bar](https://uicookies.com/snippets/mobile-bottom-navigation-bar/); [File Tree Navigation Menu](https://uicookies.com/snippets/file-tree-navigation-menu/); [Morphing Hamburger Drawer Menu](https://uicookies.com/snippets/morphing-hamburger-drawer-menu/); [Full-Width Mega Menu](https://uicookies.com/snippets/full-width-mega-menu/); [Animated Nav Link Indicators](https://uicookies.com/snippets/animated-nav-link-indicators/); [Nested Flyout Navigation Menu](https://uicookies.com/snippets/nested-flyout-navigation-menu/); [Breadcrumb Trail Navigation](https://uicookies.com/snippets/breadcrumb-trail-navigation/); [Footer Sitemap Navigation](https://uicookies.com/snippets/footer-sitemap-navigation/); [Progress Step Navigation](https://uicookies.com/snippets/checkout-progress-step-navigation/); [Fullscreen Overlay Menu](https://uicookies.com/snippets/fullscreen-overlay-navigation-menu/); [Hover-Expanding Icon Rail](https://uicookies.com/snippets/hover-expanding-icon-rail-navigation/); [Radial Quick Action Menu](https://uicookies.com/snippets/radial-fab-quick-action-menu/) |
| Modals | static | [Modern CSS Modals](https://uicookies.com/snippets/modern-css-modals/) |
| Multiselects | unreached | [Styled Native Selects](https://uicookies.com/snippets/styled-native-selects/); [Customizable Select Menus](https://uicookies.com/snippets/customizable-select-base-select/); [Dark Multiselect Dropdowns](https://uicookies.com/snippets/dark-multiselect-dropdowns/) |
| Multiselects | static | [CSS-only Multiselects](https://uicookies.com/snippets/css-only-multiselect/) |
| Music Players | unreached | [Compact Audio Player Bars](https://uicookies.com/snippets/compact-audio-player-bars/); [Album Card Music Players](https://uicookies.com/snippets/album-card-music-players/); [Playlist Music Players](https://uicookies.com/snippets/playlist-music-players/); [Mini and Floating Music Players](https://uicookies.com/snippets/mini-floating-music-players/); [Podcast Audio Players](https://uicookies.com/snippets/podcast-audio-players/); [Animated Music Players](https://uicookies.com/snippets/animated-music-players/); [Dark Now Playing Players](https://uicookies.com/snippets/dark-now-playing-players/); [Modern CSS Music Players](https://uicookies.com/snippets/container-query-music-players/) |
| Neobrutalism | unreached | [Neobrutalism Buttons & Toggles](https://uicookies.com/snippets/neobrutalism-buttons-and-toggles/); [Neobrutalism Forms & Login Card](https://uicookies.com/snippets/neobrutalism-forms-and-login-card/); [Neobrutalism Cards](https://uicookies.com/snippets/neobrutalism-cards/); [Neobrutalism Navigation](https://uicookies.com/snippets/neobrutalism-navigation/); [Neobrutalism Overlays & Alerts](https://uicookies.com/snippets/neobrutalism-overlays-and-alerts/); [Neobrutalism Media & Widgets](https://uicookies.com/snippets/neobrutalism-media-widgets/); [Dark Neobrutalism UI](https://uicookies.com/snippets/dark-neobrutalism-ui/) |
| Neobrutalism | static | [Neobrutalism Creator Dashboard](https://uicookies.com/snippets/neobrutalism-creator-dashboard/) |
| Neumorphism | unreached | [Neumorphic Buttons & Switches](https://uicookies.com/snippets/neumorphic-buttons-and-switches/); [Neumorphic Forms & Login Card](https://uicookies.com/snippets/neumorphic-forms-and-login-card/); [Neumorphic Cards](https://uicookies.com/snippets/neumorphic-cards/); [Neumorphic Navigation](https://uicookies.com/snippets/neumorphic-navigation/); [Neumorphic Overlays & Alerts](https://uicookies.com/snippets/neumorphic-overlays-and-alerts/); [Neumorphic Smart-Home Widgets](https://uicookies.com/snippets/neumorphic-smart-home-widgets/); [Dark Neumorphism UI](https://uicookies.com/snippets/dark-neumorphism-ui/) |
| Neumorphism | static | [Neumorphic Smart-Home Dashboard](https://uicookies.com/snippets/neumorphic-smart-home-dashboard/) |
| Newsletter Forms | unreached | [Inline Subscribe Bars](https://uicookies.com/snippets/inline-newsletter-subscribe-bars/); [Newsletter Cards and Footers](https://uicookies.com/snippets/newsletter-cards-and-footer-signups/); [Newsletter Preference Pickers](https://uicookies.com/snippets/newsletter-preference-pickers/); [Newsletter Popups and Slide-ins](https://uicookies.com/snippets/newsletter-popup-and-slide-in-forms/); [Lead Magnet Signup Forms](https://uicookies.com/snippets/lead-magnet-signup-forms/); [Double Opt-in Signup States](https://uicookies.com/snippets/double-opt-in-signup-states/); [Dark Newsletter Signup Forms](https://uicookies.com/snippets/dark-newsletter-signup-forms/) |
| Newsletter Forms | static | [Modern CSS Newsletter Forms](https://uicookies.com/snippets/modern-css-newsletter-forms/) |
| Notifications | unreached | [Notification Settings Matrix](https://uicookies.com/snippets/notification-settings-matrix/); [Dark Notification Panels](https://uicookies.com/snippets/dark-notification-panels/) |
| Notifications | static | [Modern CSS Notifications](https://uicookies.com/snippets/modern-css-notifications/) |
| Pagination | unreached | [Classic Numbered Pagination](https://uicookies.com/snippets/classic-numbered-pagination/); [Minimal Pagination Counters](https://uicookies.com/snippets/minimal-pagination-counters/); [Pill Pagination](https://uicookies.com/snippets/pill-pagination/); [Segmented Pagination Bar](https://uicookies.com/snippets/segmented-pagination-bar/); [Load More Buttons](https://uicookies.com/snippets/load-more-buttons/); [Mobile Pagination](https://uicookies.com/snippets/mobile-pagination/); [Dark Pagination](https://uicookies.com/snippets/dark-pagination/); [Table Pagination Footer](https://uicookies.com/snippets/table-pagination-footer/) |
| Pricing Tables | unreached | [Highlighted Plan Pricing Cards](https://uicookies.com/snippets/highlighted-plan-pricing-cards/); [Pricing Comparison Tables](https://uicookies.com/snippets/pricing-comparison-tables/); [Single Plan Pricing Cards](https://uicookies.com/snippets/single-plan-pricing-cards/); [Usage-Based Pricing Calculators](https://uicookies.com/snippets/usage-based-pricing-calculators/); [Editorial Service Price Lists](https://uicookies.com/snippets/editorial-service-price-lists/); [Dark Pricing Tables](https://uicookies.com/snippets/dark-pricing-tables/) |
| Pricing Tables | static | [Billing Toggle Pricing Tables](https://uicookies.com/snippets/billing-toggle-pricing-tables/); [Modern CSS Pricing Tables](https://uicookies.com/snippets/modern-css-pricing-tables/) |
| Product Cards | unreached | [Classic Shop Product Cards](https://uicookies.com/snippets/classic-shop-product-cards/); [Colour and Size Swatch Cards](https://uicookies.com/snippets/colour-size-swatch-product-cards/); [List-View Product Cards](https://uicookies.com/snippets/list-view-product-cards/); [Quick View Product Cards](https://uicookies.com/snippets/quick-view-product-cards/); [Grocery Product Cards](https://uicookies.com/snippets/grocery-product-cards/); [Digital Product Cards](https://uicookies.com/snippets/digital-product-cards/); [Dark Product Cards](https://uicookies.com/snippets/dark-product-cards/) |
| Product Cards | static | [Modern CSS Product Cards](https://uicookies.com/snippets/modern-css-product-cards/) |
| Profile Cards | unreached | [Classic Profile Cards](https://uicookies.com/snippets/classic-profile-cards/); [Team Member Cards](https://uicookies.com/snippets/team-member-cards/); [Creator Profile Cards](https://uicookies.com/snippets/creator-profile-cards/); [Business Contact Cards](https://uicookies.com/snippets/business-contact-cards/); [Flip Profile Cards](https://uicookies.com/snippets/flip-profile-cards/); [User Menus and Hover Cards](https://uicookies.com/snippets/user-menu-hover-cards/); [Dark Profile Cards](https://uicookies.com/snippets/dark-profile-cards/); [Modern CSS Profile Cards](https://uicookies.com/snippets/modern-css-profile-cards/) |
| Progress Bars | unreached | [Basic Progress Bars](https://uicookies.com/snippets/basic-progress-bars/); [Animated Progress Bars](https://uicookies.com/snippets/animated-progress-bars/); [Stacked Progress Bars](https://uicookies.com/snippets/stacked-progress-bars/); [Skill & Stat Progress Bars](https://uicookies.com/snippets/skill-progress-bars/); [Circular Progress Bars](https://uicookies.com/snippets/circular-progress-bars/); [Dark Progress Bars](https://uicookies.com/snippets/dark-progress-bars/) |
| Progress Bars | static | [Modern CSS Progress Bars](https://uicookies.com/snippets/modern-css-progress-bars/) |
| Range Sliders | interactive (scripted fallback) | [CSS-only Range Sliders](https://uicookies.com/snippets/css-only-range-slider/) |
| Retro UI | unreached | [Retro Buttons & Toggles](https://uicookies.com/snippets/retro-ui-buttons-and-toggles/); [Retro Forms & Login Dialog](https://uicookies.com/snippets/retro-ui-forms-and-login-dialog/); [Retro Cards & Windows](https://uicookies.com/snippets/retro-ui-cards-and-windows/); [Retro Navigation](https://uicookies.com/snippets/retro-ui-navigation/); [Retro Dialogs, Alerts & Toasts](https://uicookies.com/snippets/retro-ui-dialogs-alerts-and-toasts/); [Retro Media Player & Widgets](https://uicookies.com/snippets/retro-ui-media-player-and-widgets/); [Synthwave 80s UI Theme](https://uicookies.com/snippets/synthwave-80s-retro-ui-theme/) |
| Scroll Animations | unreached | [Reveal on Scroll Animations](https://uicookies.com/snippets/reveal-on-scroll-animations/); [Scroll Progress Indicators](https://uicookies.com/snippets/scroll-progress-indicators/); [Parallax Scrolling Layers](https://uicookies.com/snippets/parallax-scrolling-layers/); [Horizontal Scroll Sections](https://uicookies.com/snippets/horizontal-scroll-sections/); [Scroll-Linked Header Effects](https://uicookies.com/snippets/scroll-linked-header-effects/) |
| Scroll Animations | static | [Dark Scroll Animations](https://uicookies.com/snippets/dark-scroll-animations/); [Modern CSS Scroll Animations](https://uicookies.com/snippets/modern-css-scroll-driven-animations/) |
| Search Bars | unreached | [Classic Search Inputs](https://uicookies.com/snippets/classic-search-inputs/); [Header Search Bars](https://uicookies.com/snippets/header-search-bars/); [Scoped Search Bars](https://uicookies.com/snippets/scoped-search-bars/); [Hero Search Sections](https://uicookies.com/snippets/hero-search-sections/); [Search Filter Bars](https://uicookies.com/snippets/search-filter-bars/); [Dark Search Bars](https://uicookies.com/snippets/dark-search-bars/) |
| Sidebars | unreached | [Classic App Sidebars](https://uicookies.com/snippets/classic-app-sidebars/); [Collapsible Icon Rail Sidebars](https://uicookies.com/snippets/collapsible-icon-rail-sidebars/); [Off-Canvas Sidebars](https://uicookies.com/snippets/off-canvas-sidebars/); [Profile & Search Sidebars](https://uicookies.com/snippets/profile-search-sidebars/); [Dark Sidebars](https://uicookies.com/snippets/dark-sidebars/) |
| Sidebars | static | [Nested Sidebar Menus](https://uicookies.com/snippets/nested-sidebar-menus/); [Modern CSS Sidebars](https://uicookies.com/snippets/modern-css-sidebars/) |
| Registration Forms | unreached | [Simple Sign-up Forms](https://uicookies.com/snippets/simple-sign-up-forms/); [Split-screen Registration Forms](https://uicookies.com/snippets/split-screen-registration-forms/); [Password Strength Sign-up Forms](https://uicookies.com/snippets/password-strength-sign-up-forms/); [Social and Email Sign-up Forms](https://uicookies.com/snippets/social-and-email-sign-up-forms/); [Event Registration Forms](https://uicookies.com/snippets/event-registration-forms/); [Newsletter and Waitlist Forms](https://uicookies.com/snippets/newsletter-and-waitlist-forms/); [Dark Registration Forms](https://uicookies.com/snippets/dark-registration-forms/) |
| Registration Forms | static | [No-JS Validation Sign-up Forms](https://uicookies.com/snippets/no-js-validation-sign-up-forms/) |
| Social Media Icons | unreached | [Classic Social Media Icons](https://uicookies.com/snippets/classic-social-media-icons/); [Mono and Outline Social Icons](https://uicookies.com/snippets/mono-and-outline-social-icons/); [Social Follow Buttons](https://uicookies.com/snippets/social-follow-buttons/); [Social Share Bars](https://uicookies.com/snippets/social-share-bars/); [Footer Social Media Links](https://uicookies.com/snippets/footer-social-media-links/); [Social Icon Hover Effects](https://uicookies.com/snippets/social-icon-hover-effects/); [Dark Social Media Icons](https://uicookies.com/snippets/dark-social-media-icons/) |
| Social Media Icons | static | [Modern CSS Social Share Icons](https://uicookies.com/snippets/modern-css-social-share-icons/) |
| Speech Bubbles | unreached | [Classic Speech Bubbles](https://uicookies.com/snippets/classic-css-speech-bubbles/); [Chat Bubbles with Tails](https://uicookies.com/snippets/chat-bubbles-with-tails/); [Comic & Thought Bubbles](https://uicookies.com/snippets/comic-and-thought-bubbles/); [Callout & Annotation Bubbles](https://uicookies.com/snippets/callout-annotation-bubbles/); [Testimonial Quote Bubbles](https://uicookies.com/snippets/testimonial-quote-bubbles/); [Dark Speech Bubbles](https://uicookies.com/snippets/dark-speech-bubbles/); [Modern CSS Speech Bubbles](https://uicookies.com/snippets/modern-css-speech-bubbles/) |
| Speech Bubbles | static | [Animated Speech Bubbles](https://uicookies.com/snippets/animated-speech-bubbles/) |
| Star Ratings | unreached | [Read-Only Star Rating Displays](https://uicookies.com/snippets/read-only-star-rating-display/); [Heart, Emoji and NPS Ratings](https://uicookies.com/snippets/heart-emoji-nps-rating-scales/); [Rating Distribution Summary](https://uicookies.com/snippets/rating-distribution-summary/); [Star Rating Review Forms](https://uicookies.com/snippets/star-rating-review-form/); [Compact Star Ratings](https://uicookies.com/snippets/compact-star-ratings/); [Dark Star Ratings](https://uicookies.com/snippets/dark-star-ratings/) |
| Star Ratings | static | [Star Rating Inputs](https://uicookies.com/snippets/css-star-rating-input/); [Modern CSS Star Ratings](https://uicookies.com/snippets/modern-css-star-ratings/) |
| Stats Counters | unreached | [Landing Page Stats Strips](https://uicookies.com/snippets/landing-page-stats-strips/); [Stats with Context](https://uicookies.com/snippets/stats-with-context-and-sources/); [Impact Stats Sections](https://uicookies.com/snippets/nonprofit-impact-stats-sections/); [Dark Stats Sections](https://uicookies.com/snippets/dark-stats-sections/) |
| Stats Counters | static | [CSS-Only Animated Counters](https://uicookies.com/snippets/css-only-animated-counters/) |
| Tables | unreached | [Striped Table with Totals](https://uicookies.com/snippets/striped-table-with-totals/); [Dark Service Status Table](https://uicookies.com/snippets/dark-service-status-table/); [Responsive Stacked Table](https://uicookies.com/snippets/responsive-stacked-table/); [Plan Comparison Table](https://uicookies.com/snippets/plan-comparison-table/); [Invoice Line Items Table](https://uicookies.com/snippets/invoice-line-items-table/); [Minimal Hairline Table](https://uicookies.com/snippets/minimal-hairline-table/); [Loading, Empty & Error Tables](https://uicookies.com/snippets/table-loading-empty-error-states/); [Frozen First Column Table](https://uicookies.com/snippets/frozen-first-column-table/); [Grouped Rows with Subtotals](https://uicookies.com/snippets/grouped-table-rows-subtotals/); [Tables with Inline Charts](https://uicookies.com/snippets/table-inline-charts/); [Table Row Actions and Bulk Bar](https://uicookies.com/snippets/table-row-actions-bulk-bar/); [Table Pagination Patterns](https://uicookies.com/snippets/table-pagination-patterns/) |
| Tabs | unreached | [Sliding Underline Tabs](https://uicookies.com/snippets/sliding-underline-tabs/); [Segmented Pill Tabs](https://uicookies.com/snippets/segmented-pill-tabs/); [Vertical Settings Tabs](https://uicookies.com/snippets/vertical-settings-tabs/); [Boxed Browser-Style Tabs](https://uicookies.com/snippets/boxed-browser-style-tabs/); [Icon Tabs with Badges](https://uicookies.com/snippets/icon-tabs-with-badges/); [Dark Dashboard Tabs](https://uicookies.com/snippets/dark-dashboard-tabs/); [Responsive Tabs to Accordion](https://uicookies.com/snippets/responsive-tabs-to-accordion/); [Scrollable Tab Bar](https://uicookies.com/snippets/scrollable-tab-bar/); [Two-Level Nested Tabs](https://uicookies.com/snippets/two-level-nested-tabs/); [Deep-Linkable URL Hash Tabs](https://uicookies.com/snippets/deep-linkable-url-hash-tabs/); [Cross-Fade Animated Tabs](https://uicookies.com/snippets/cross-fade-animated-tabs/); [Thumbnail Media Tabs](https://uicookies.com/snippets/thumbnail-media-tabs/); [Dashboard Metric Tabs](https://uicookies.com/snippets/dashboard-metric-tabs/); [Loading and Empty State Tabs](https://uicookies.com/snippets/loading-empty-state-tabs/); [Swipeable Scroll-Snap Tabs](https://uicookies.com/snippets/swipeable-scroll-snap-tabs/); [Expanding Icon Rail Tabs](https://uicookies.com/snippets/expanding-icon-rail-tabs/); [Filter Tabs with Counts](https://uicookies.com/snippets/filter-tabs-with-counts/); [Monthly and Yearly Pricing Tabs](https://uicookies.com/snippets/monthly-yearly-pricing-tabs/) |
| Tabs | static | [CSS-Only Radio Tabs](https://uicookies.com/snippets/css-only-radio-tabs/) |
| Testimonials | unreached | [Testimonial Cards Grid](https://uicookies.com/snippets/testimonial-cards-grid/); [Featured Testimonial Section](https://uicookies.com/snippets/featured-testimonial-section/); [Wall of Love Testimonials](https://uicookies.com/snippets/wall-of-love-testimonials/); [Customer Review Summary](https://uicookies.com/snippets/customer-review-summary/); [Video Case Study Testimonials](https://uicookies.com/snippets/video-case-study-testimonials/); [Dark Testimonial Section](https://uicookies.com/snippets/dark-testimonial-section/) |
| Testimonials | static | [Modern CSS Testimonials](https://uicookies.com/snippets/modern-css-testimonials/) |
| Timelines | unreached | [Vertical Alternating Timeline](https://uicookies.com/snippets/vertical-alternating-timeline/); [Minimal Release Notes Timeline](https://uicookies.com/snippets/minimal-release-notes-timeline/); [Dark Product Roadmap Timeline](https://uicookies.com/snippets/dark-product-roadmap-timeline/); [Activity Feed Timeline](https://uicookies.com/snippets/activity-feed-timeline/); [Horizontal Steps Timeline](https://uicookies.com/snippets/horizontal-steps-timeline/); [Scrolling History Timeline](https://uicookies.com/snippets/scrolling-history-timeline/); [Quarterly Roadmap Timeline](https://uicookies.com/snippets/quarterly-roadmap-timeline/); [Milestone Cards Timeline](https://uicookies.com/snippets/milestone-cards-timeline/); [Gradient Glow Timeline](https://uicookies.com/snippets/gradient-glow-timeline/); [Resume Experience Timeline](https://uicookies.com/snippets/resume-experience-timeline/); [Horizontal Media Timeline](https://uicookies.com/snippets/horizontal-media-timeline/); [Horizontal-to-Vertical Timeline](https://uicookies.com/snippets/horizontal-to-vertical-timeline/); [Icon Process Timeline](https://uicookies.com/snippets/icon-process-timeline/); [Compact Inline Timelines](https://uicookies.com/snippets/compact-inline-timelines/); [Decade Axis Timeline](https://uicookies.com/snippets/decade-axis-timeline/); [Grouped Changelog Timeline](https://uicookies.com/snippets/grouped-changelog-timeline/); [Delivery Tracking Timeline](https://uicookies.com/snippets/delivery-tracking-timeline/); [Discussion Thread Timeline](https://uicookies.com/snippets/discussion-thread-timeline/); [Alternating Icon Timeline](https://uicookies.com/snippets/alternating-icon-timeline/); [Audit Log Timeline](https://uicookies.com/snippets/audit-log-timeline/) |
| Timelines | static | [Gantt Chart Timeline](https://uicookies.com/snippets/gantt-chart-timeline/); [Scroll-Filled Spine Timeline](https://uicookies.com/snippets/scroll-filled-spine-timeline/) |
| To-Do Lists | unreached | [Progress Checklists](https://uicookies.com/snippets/progress-checklists/); [Due Date Task Lists](https://uicookies.com/snippets/due-date-task-lists/); [Habit Tracker and Daily Planner](https://uicookies.com/snippets/habit-tracker-daily-planner/); [Dark To-Do Lists](https://uicookies.com/snippets/dark-todo-lists/) |
| To-Do Lists | static | [CSS-only To-Do List with :has()](https://uicookies.com/snippets/css-only-todo-list-has/) |
| Toggles | unreached | [Classic Toggle Switches](https://uicookies.com/snippets/classic-toggle-switches/); [Labelled Toggle Switches](https://uicookies.com/snippets/labelled-toggle-switches/); [Day and Night Toggle Switches](https://uicookies.com/snippets/day-night-toggle-switches/); [Checkbox Toggles](https://uicookies.com/snippets/checkbox-toggles/); [Segmented Control Toggles](https://uicookies.com/snippets/segmented-control-toggles/); [Soft Neumorphic Toggles](https://uicookies.com/snippets/soft-neumorphic-toggles/); [Dark Mode Toggle Switches](https://uicookies.com/snippets/dark-mode-toggle-switches/); [Playful Toggle Switches](https://uicookies.com/snippets/playful-toggle-switches/) |
| Tooltips | static | [Modern CSS Tooltips](https://uicookies.com/snippets/modern-css-tooltips/) |
| Tree Views | static | [Details Element Tree Views](https://uicookies.com/snippets/details-element-tree-view/); [Modern CSS Tree Views](https://uicookies.com/snippets/modern-css-tree-view/) |
| Video Players | unreached | [Custom Video Control Bars](https://uicookies.com/snippets/custom-video-control-bars/); [Minimal Overlay Video Players](https://uicookies.com/snippets/minimal-overlay-video-players/); [Video Chapters and Transcript](https://uicookies.com/snippets/video-chapters-and-transcript/); [Video Playlists and Courses](https://uicookies.com/snippets/video-playlists-and-courses/); [Video Cards with Lightbox](https://uicookies.com/snippets/video-cards-with-lightbox/); [Background Video Heroes](https://uicookies.com/snippets/background-video-heroes/); [Dark Streaming Video Players](https://uicookies.com/snippets/dark-streaming-video-players/) |
| Video Players | static | [Modern CSS Video Players](https://uicookies.com/snippets/modern-css-video-players/) |

## Synthesis

Recurring behavior in the pages at `code` and `described`, with the page that shows each. The engine comparison and the candidate rulings sit in `.orkestrel/veneer/research/uicookies-engines.md`.

### Drag, sort, and nest

- A parent row is dragged as one item and its nested list moves with it. Pages and sections are different groups, so a section cannot be dropped into a page list, and a dragged section cannot be dropped into a list inside itself ([nested sortable list and priority ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/)).
- Left and Right move an item to the previous or next list of the same group, at the same index. That is how a page changes section. It does not create a depth (same page).
- After every move, rank numbers are rewritten, the first three are highlighted by `:nth-child(-n+3)`, and the end buttons get `aria-disabled`. Move up and Move down reorder without a drag (same page).
- A list can refuse a drop at `data-dd-max`. The kanban count turns red and the live region says the column is full ([kanban board](https://uicookies.com/snippets/drag-and-drop-kanban-board/)).
- Counts and column money totals are rewritten on `dd:change` (same page).
- In a grid, the pointer uses the horizontal middle, and Up and Down jump a row ([grid reorder](https://uicookies.com/snippets/drag-and-drop-grid-reorder/)).
- An agenda recomputes start and end times when the order changes ([sortable lists](https://uicookies.com/snippets/sortable-list-drag-and-drop/)).
- One variant writes the link to `dataTransfer` so it can leave the browser, and a list with `data-dd-accept` creates an item from a URL dropped in from outside ([native HTML drag and drop](https://uicookies.com/snippets/native-html5-drag-and-drop/)).
- The shared callback is a bubbling `dd:change` event with no detail.

The pages add parent-as-item dragging, same-group list transfer, rank readouts, capacity refusal, derived totals, and a grid row step.

### Tree and hierarchy

- Checking a parent sets every descendant. Ancestors become checked, unchecked, or `indeterminate`. Tallies and a product-count sum update. Clear clears the tree. The expand button is not the checkbox ([checkbox tree](https://uicookies.com/snippets/tri-state-checkbox-tree/)).
- File-explorer keys include type-ahead and `*` to open sibling folders, and the `VeneerTree` engine implements both. The selected path is written as ancestor names joined by slashes ([file explorer tree](https://uicookies.com/snippets/accessible-file-explorer-tree/)).
- A search hides branches with no match, opens ancestors of matches, wraps the hit in `mark`, and on clear restores the open flags from before the query. Status text waits 250 ms ([searchable tree](https://uicookies.com/snippets/searchable-filter-tree-view/)).

The pages add cascade checkboxes and a filter that remembers which branches were open. The tree pages show no drag between levels; the nested sortable page moves pages between existing section lists and builds no depth.

### Search and select

- The combobox shows a label and submits a different id. Alt+Down opens without moving. Down and Up wrap. A status line reports the match count ([searchable select combobox](https://uicookies.com/snippets/searchable-select-combobox/)).
- The multiselect keeps a real `select multiple`, which is what the form submits and what remains if the script does not run. Ctrl+A toggles every option. Page Up and Page Down move by ten. The select-all row is mixed ([checkbox multiselect](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/)).
- The command palette opens with Ctrl+K or Cmd+K, hides empty groups, and returns focus to the launcher ([command palette](https://uicookies.com/snippets/command-palette-menu/)).
- Removing a filter chip moves focus to the next remove button, or the previous, or the list ([filter pill navigation](https://uicookies.com/snippets/filter-pill-navigation-removable-chips/)).

### Disclosure and navigation

- A wizard step ahead is a disabled radio or a disabled tab, so pointer and keyboard skip it, while completed steps stay selectable ([wizard step tabs](https://uicookies.com/snippets/wizard-step-tabs/)).
- FAQ accordions on the plain CSS and Tailwind copies are `details` and `summary`, and panels stay independent ([FAQ accordion layouts](https://uicookies.com/snippets/faq-accordion-layouts/)).
- Accordion navigation is `details`, with an optional Escape that closes the section and focuses its summary ([accordion navigation menu](https://uicookies.com/snippets/accordion-navigation-menu/)).

### Feedback

- Toast lifetime is the CSS animation on a time line. Hover or focus pauses it. An error toast does not auto-dismiss. The stack stops at four. Undo and Try again are buttons on the toast. Escape moves focus to the next toast or the opener. Only the error uses `role="alert"`; the stack is polite ([toast notifications](https://uicookies.com/snippets/toast-notifications/)).

The page adds a pauseable animation timer, a non-dismissing error, a cap, and an undo action.

### Data tables

- Search matches two fields, resets to page 1, and sort and page operate on the filtered array. The visible range is a polite live region. Focus stays on the pager ([searchable paginated datatable](https://uicookies.com/snippets/searchable-paginated-datatable/)).
- Header sort uses `datetime` when a `time` is present, otherwise a number if the cell contains one, otherwise lowercase text. `aria-sort` is what the arrows follow ([sortable table headers](https://uicookies.com/snippets/sortable-table-headers/)).
- Table-row drag renumbers a position column and announces "moved to position N of M." Touch for that HTML5 path is described as uneven ([reorderable table rows](https://uicookies.com/snippets/reorderable-table-rows/)).
- Column resize moves by drag or by arrow keys, clamped to 90–480 px ([resizable table columns](https://uicookies.com/snippets/resizable-table-columns/)).

## Cross-check

### Verification labels

Verified in the engine comparison, from page code: Nested Sortable Lists & Ranking, Checkbox Multiselect Dropdowns, Drag and Drop Dropzones (chooser, drop, checks, per-input limits, retained list), Resizable Table Columns, and overflow tabs (not opened here). Partly verified: the pointer midpoint logic of Reorderable Grids and the nested markup of Nested Dropdown Submenus. Unverified: every other page, including pages at `code` in this file. Re-read an unverified page at its sitting before relying on its behavior.

The following pages stay open as follow-ups in `.orkestrel/veneer/ideas.md` § uiCookies research follow-ups, named by subject:

| Page | Reading here | Engine comparison | Follow-up subject |
| --- | --- | --- | --- |
| Checkbox Tree Views | code | Unverified: the page was unreadable on 2026-10-20. | Verify checkbox-tree cascade and mixed state (candidate C7). |
| Searchable Tree Views | code | Unverified: the page was unreadable on 2026-10-20. | Verify Tree filtering (candidate C6). |
| Reorderable Grids | code | Pointer logic verified; keyboard row stepping not checked. | Verify grid-drag keyboard row stepping (candidate C12). |
| Command Palette Menu | described | Unverified externally. | Verify the command palette premise (candidate C3). |
| Image Upload with Previews | code | Object-URL and cleanup claims unverified. | Verify retained-file and preview details (candidate C8). |
| Nested Dropdown Submenus and Right-Click Context Menu | code | Markup verified; directional keys, type-ahead, checked items, hover delay, and contextual placement unverified. | Verify submenu script and context invocation (candidate C9). |

### Marks and definitions

- The static marks of the Hero Sections cards, the Hover Effects cards other than Direction-Aware & Cursor Hovers, and CSS-Only Image Comparisons rest on one of the three bases in the static definition; this file records no basis per card. The CSS-only tag page supplies no card list, and only its intro marks cards. Re-read a page before relying on its mark.
- Accordion Navigation Menu carries an index mark of static and an optional Escape script. The plain version is static; the Escape script is the optional part.
- These cards carry the interactive mark by their index sentence: Analogue Clocks, Digital Clocks, Dark Developer Console, SVG Chart Widgets, Invoice Builder Forms, Leaflet OpenStreetMap Map, and Right-Click Context Menu. Analogue Clocks and Right-Click Context Menu are read at `code` in this file. Digital Clocks, Dark Developer Console, SVG Chart Widgets, Invoice Builder Forms, and Leaflet OpenStreetMap Map are listed under § Not opened.
- The index mark of CSS-only Range Sliders is corrected from static to interactive (scripted fallback); see § Catalogue cards by category.

### Reconciliation with the collection deep reads

The collection deep reads are in `.orkestrel/veneer/research/uicookies-collections.md`.

- Drop zone, image preview, and upload queue: this file and the collection reads both hold the page-level logic, and the collection reads add the collection-set mapping; the engine comparison holds the Veneer comparison.
- Price Range Sliders: this file reads the script at `code`, and the collection reads point here and carry the same mark.
- Thumbnail Gallery Carousels: the row is `described`. The collection reads record that the scripts of product cards, testimonials, thumbnails, and the dark set were not opened as their own pages.
- Hero Image Carousels and Autoplay Slides with Progress: this file and the collection reads agree, and the rows here carry the union of both. The collection reads add the `role` and `aria-roledescription` attributes and the absence of keyboard arrows; this file adds `perView` and the Bootstrap copy details.
- Basic Range Sliders: this file and the collection reads agree.
- Avatar upload, inline attachments, lightbox image galleries, and overflow context menus are described or partly read in the collection reads, and unread here (§ Not opened).

### Recurring facts

These facts recur across pages. Each has one home:

- Native `showModal`: § Basic Modals.
- One Escape handler for tips and disclosure menus: § Glassmorphism Modals and Toasts.
- Per-list `data-dd-max` refusal, Left and Right transfer, `dd:change` without detail, `[data-dd-zone]`, and live drag counts: § Shared drag engine under § Nested Sortable Lists & Ranking, and § Drag and Drop Kanban Boards.

### Beyond-the-engine cells

See the top of this file for the Beyond the engine and Ruling rows.
