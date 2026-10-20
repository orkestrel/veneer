# uiCookies engine comparison and candidate rulings

Unit `uicookies-engine-compare`; analyst; 2026-10-20. Proposal for the user's S2 ruling, not an implementation authorization.

**18 candidates: 4 ADOPT, 8 CONSIDER, 6 DECLINE.** C1 is the principal new engine capability: structural ordering composed from Tree and Drag. C2, C3, and C4 are refinements of gaps 50, 36, and 54, not three additional gaps.

## Evidence and decision boundaries

Read the brief, `tmp/units/law-common.md`, Veneer's authority pointer, scaffold's coding and orchestration contracts, Codex transport, analyst charter, dispatch skill, and applicable workspace, architecture, names, TypeScript, patterns, browser, application, styles, tests, documentation, writing, quality, and portability rules. Read the four Grok records, their shared frame, `.orkestrel/veneer/uicookies.md`, the relevant guide sections, and ROADMAP Tenets, Consistency rules, S2, S9–S13, gaps, and deferred work. The shared frame's restrictions addressed its original Grok research lanes; this unit's explicit instruction requires the additional repository comparison.

Veneer evidence below is static source and test inspection. No tests, builds, installs, browser sessions, or runtime proofs were run. Direct uiCookies page fetches were read without executing their scripts. The changing scope lane is evaluated as working source, not as committed or accepted work.

Confidence labels apply to the uiCookies side:

- **verified**: this analysis read the relevant markup/script from the linked page.
- **unverified**: a Grok report or catalogue description has not been independently confirmed here. This includes inaccessible pages and unopened cards, even when Grok called its own reading `code`.
- HAS/PARTIAL/LACKS describe the specific capability in Veneer, not an endorsement of the snippet's implementation or an assertion that its demo works.

The catalogue covers 51 collections and 684 cards. It does **not** establish 684 implemented behavior contracts: numerous cards are static, not fetched, or only indexed. Repeated variants are grouped below by behavior. Unopened cards remain unverified; no behavior is inferred from a title alone.

The accepted section IDs in `ROADMAP.md:310` govern this report. Older collection-map aliases such as `column-sort`, `input-tags`, and `toaster` resolve here to `data-tables`, `tags-input`, and `toast-queue`. They create no new section.

Bootstrap 5.3.8 remains the default contract (`ROADMAP.md:79`). Any proposed enhancement around a Bootstrap component is an explicit Veneer composition, with unchanged ordinary Bootstrap behavior. Form and Table state stays in their owner packages; application persistence, permissions, navigation, and domain rules stay in the application (`ROADMAP.md:107`). One ordering owner commits before success, focus, and announcements (`ROADMAP.md:116`). No decorative engine is proposed (`ROADMAP.md:84`).

## Behavior-family comparison

### 1. Drag, sort, and nest

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Nested sorting and ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/) — **verified**: whole section movement preserves its nested pages; pages transfer between existing page lists. Section and page groups are distinct. | **PARTIAL.** Drag freezes selected direct children and preserves their order (`src/browser/VeneerDrag.ts:173`); group peers share scope and commit ownership (`src/browser/VeneerDrag.ts:256`). Tree's descendants are separate direct rows, not nested children (`src/browser/helpers.ts:2413`). No subtree/reparent contract exists in either interface (`src/browser/types.ts:8`, `src/browser/types.ts:2842`). | C1. Arbitrary depth and indent/outdent are proposed Veneer extensions, not demonstrated snippet features. |
| Same source — **verified**: pointer/touch/pen, handles, group transfer, empty-list affordance, cancellation, and keyboard movement. | **HAS** input/transfer/refusal mechanisms, with a different keyboard contract: immediate Alt-arrow and button commands, not Space pickup (`src/browser/VeneerDrag.ts:626`, `src/browser/VeneerDrag.ts:651`). Static tests cover touch transfer and empty targets (`tests/src/browser/VeneerDrag.test.ts:1259`, `tests/src/browser/VeneerDrag.test.ts:1324`). | Keep current contract; empty target paint belongs to gap 9. |
| [Drag collection](https://uicookies.com/bootstrap-drag-and-drop/) — reorder table rows, handles, live counters and a widened enclosing target: **unverified** collection variants. | **HAS** generic direct-child movement and native grip/command paths (`src/browser/VeneerDrag.ts:158`, `src/browser/VeneerDrag.ts:626`); **PARTIAL** table-model integration and wrapper hit targets, which need explicit binding/admission rather than assuming a `tbody` may reorder a model-owned table independently. | C13 for table owner integration; use actual host geometry/gap 9 before adding a wrapper-target API. No separate row-sort engine. |
| Same source — **verified**: rank text updates after movement; end-position buttons are marked unavailable. | **PARTIAL.** Existing verified end outcome and announcement positions support application ranks (`src/browser/VeneerDrag.ts:1038`, `src/browser/types.ts:2788`). Commands exist but do not project boundary `disabled` state (`src/browser/VeneerDrag.ts:626`). | C2/gap 50; C1 supplies sibling rather than flat-row ranks. |
| [Kanban](https://uicookies.com/snippets/drag-and-drop-kanban-board/) and [assignment](https://uicookies.com/snippets/drag-and-drop-assign-to-targets/) — capacity, counters, target assignment, point budgets: **unverified** beyond the shared drag code's count/capacity checks. | **HAS** generic veto and cross-list proposals (`src/browser/types.ts:2780`, `src/browser/VeneerDrag.ts:818`); **LACKS** built-in business capacity and point totals. These are not ordering primitives. | Application admission/status composition, C13; do not add a Kanban engine. |
| [Grid reorder](https://uicookies.com/snippets/drag-and-drop-grid-reorder/) — **verified** pointer logic uses horizontal item midpoint for a grid/wrap mode; documented keyboard row stepping is not yet independently checked. | **PARTIAL.** Drag resolves one axis and computes direct-child slots (`src/browser/VeneerDrag.ts:299`, `src/browser/VeneerDrag.ts:582`); this is not a measured wrapped-grid adjacency model. | C12; row-step claim remains **unverified**. |
| [Native HTML5 drag](https://uicookies.com/snippets/native-html5-drag-and-drop/) — exported payload/external URL intake: **unverified**. | **LACKS** external payload semantics by design; the test explicitly prevents native text export (`tests/src/browser/VeneerDrag.test.ts:2295`). | C13. Separate ingestion policy, not a sortable-list fix. |

### 2. Tree and hierarchy

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [File explorer](https://uicookies.com/snippets/accessible-file-explorer-tree/) — arrows, Home/End, typeahead, sibling expansion: **unverified** externally. | **HAS.** Tree implements these keys, roving focus, and `*` expansion (`src/browser/VeneerTree.ts:264`, `src/browser/VeneerTree.ts:306`, `src/browser/VeneerTree.ts:323`). Metadata and no implicit selection are covered in `tests/src/browser/VeneerTree.test.ts:199`. | No new keyboard-tree candidate. |
| [Nested sortable](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/) — **verified** structural group movement as described in family 1. | **PARTIAL.** Tree supplies hierarchy metadata, collapse, lazy request/cancellation/error; Drag supplies movement. Their combination lacks semantic parent/depth validation (`src/browser/VeneerTree.ts:102`, `src/browser/VeneerTree.ts:357`, `src/browser/types.ts:2819`). | C1. |
| [Checkbox tree](https://uicookies.com/snippets/tri-state-checkbox-tree/) — child cascade and parent mixed state: **unverified**; page fetch inaccessible. | **LACKS** a checkbox aggregation policy. Tree focus intentionally does not mean selection; its options contain lifecycle hooks only (`src/browser/types.ts:31`, `src/browser/VeneerTree.ts:96`). Native checkbox composition is possible. | C7, conditional on a real consumer and confirmed evidence. |
| [Filter tree](https://uicookies.com/snippets/searchable-filter-tree-view/) — matching branches, ancestor opening, clearing/restoring, highlight/status: **unverified**; page fetch inaccessible. | **LACKS** a hierarchy-aware query operation (`src/browser/types.ts:8`). Writing `hidden` externally is unstable because refresh derives visibility from expansion (`src/browser/VeneerTree.ts:134`). | C6. |
| [Details tree](https://uicookies.com/snippets/details-element-tree-view/), org chart and tree-table variants — **unverified** beyond catalogue/static labels. | **HAS** native details styling (`guides/veneer.md:4386`); **LACKS** a treegrid model in Tree or Table (`src/browser/types.ts:8`, `src/browser/VeneerTable.ts:21`). | Native disclosure remains valid. Treegrid is C15/deferred scope, not C1. |
| [File-tree menu](https://uicookies.com/snippets/file-tree-navigation-menu/) — optional Escape closes a folder and returns to its summary: **unverified**. | **PARTIAL.** Native details is supported as a disclosure surface (`guides/veneer.md:4386`); there is no details-specific Escape engine in the browser surface (`guides/veneer.md:64`). | Consumer-local opt-in under C15, not a reason to turn every details list into an ARIA tree or alter Bootstrap Collapse. |

### 3. Search and select

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Autocomplete search](https://uicookies.com/snippets/autocomplete-search-boxes/) — filter, clear, suggestion selection: **unverified**. | **HAS** reusable Listbox plus Autocomplete; local filtering, disabled candidates, loading/empty states, highlighting, and selection hooks (`src/browser/VeneerListbox.ts:283`, `src/browser/VeneerListbox.ts:302`, `src/browser/types.ts:3599`). Remote querying accepts an AbortSignal (`src/browser/types.ts:3460`, `guides/veneer.md:3147`). | Retain one Autocomplete family. |
| [Grouped selects](https://uicookies.com/snippets/grouped-selects-with-avatars/) — grouping/rich labels: **unverified**. | **HAS** group rendering and hidden empty groups (`src/browser/VeneerCombobox.ts:349`, `src/browser/VeneerListbox.ts:318`). **PARTIAL** generated option inset, separately recorded at `ROADMAP.md:706`. | Gap 44 is paint; no new grouping engine. |
| [Checkbox multiselect](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/) — **verified** native select-backed multiple values, persistent chosen state separate from active option, all/partial summary, keyboard toggling. | **PARTIAL.** Tagger already submits multiple values; Combobox explicitly refuses `select.multiple` (`src/browser/VeneerCombobox.ts:81`). Listbox currently writes `aria-selected` for its active option (`src/browser/VeneerListbox.ts:428`). | C5: closed-vocabulary multi-selection, not a duplicate tag editor. |
| [Tags](https://uicookies.com/snippets/tag-multiselect-inputs/) — chip add/remove, max, suggestions, free entry and email creation: **unverified** script details here. | **HAS** native submitted values, add/remove/maximum/duplicate states, paste handling and token keys (`src/browser/types.ts:3791`, `src/browser/types.ts:3807`; `tests/src/browser/VeneerTagger.test.ts:179`, `tests/src/browser/VeneerTagger.test.ts:301`). **LACKS** email-specific domain admission as a default. | Email rules belong to the consumer; C13. Do not re-add maximum, reset, or FormData support. |
| [Command palette](https://uicookies.com/snippets/command-palette-menu/) — grouped search, recent items, shortcut, close then execute: **unverified** externally. | **HAS** shortcut, recent copies and activation after Modal hides (`src/browser/VeneerPalette.ts:33`, `src/browser/VeneerPalette.ts:277`, `src/browser/VeneerPalette.ts:293`). **PARTIAL** non-destructive candidate exclusion: current Recent workaround removes copies, and Listbox filtering owns `hidden` (`src/browser/VeneerPalette.ts:130`, `src/browser/VeneerListbox.ts:313`). | C3/gap 36. Gap 35 is present in working scope composition; it needs its own lane's acceptance. |
| Taller/shorter lists, match marking, and option counts in the same family — external presentation details **unverified**. | **HAS** highlighting and status/empty mechanisms (`src/browser/VeneerListbox.ts:316`, `tests/src/browser/VeneerListbox.test.ts:466`); **PARTIAL** markup height choices (`ROADMAP.md:713`). | Gap 52 is sizing, not querying or virtualization. |
| [Searchable select](https://uicookies.com/snippets/searchable-select-combobox/) — Alt+Down without changing highlight, native datalist alternative, submitted identifier; checkbox variant adds Page keys/typeahead: **unverified** detailed keys. | **HAS** Alt+Down expansion (`src/browser/VeneerListbox.ts:543`) and native value ownership in Combobox (`src/browser/types.ts:3697`). **PARTIAL** select-only paged navigation as a reusable multiselect contract; the current family is an editable suggestion model (`src/browser/types.ts:3460`). | C5 defines its own explicit select-only keys. Keep native datalist as an author choice. |

### 4. File intake

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [File drop](https://uicookies.com/snippets/drag-and-drop-file-upload/) — **verified** chooser/drop, type, size and count checks, per-input limits. | **HAS** atomic batch validation, refusal reasons, native picker and drop (`src/browser/types.ts:3093`, `src/browser/types.ts:3117`; `tests/src/browser/VeneerIntake.test.ts:53`). **PARTIAL** per-host size/count markup: plugin passes shared options (`src/browser/plugins.ts:921`). | C4/gap 54, alongside rest-state paint gap 25 and delivered drop helper gap 47. |
| Same page — **verified** retained removable list mirrors `input.files`; removal repairs focus; duplicates use name+size. | **LACKS** retained file selection in Intake, deliberately a batch delivery interface (`src/browser/types.ts:3085`; `tests/src/browser/VeneerIntake.test.ts:19`). | C8. Do not silently replace atomic batch delivery with snippet-style partial acceptance. |
| [Image preview](https://uicookies.com/snippets/image-upload-preview/) — object URLs, cleanup, gallery/cover replacement: **unverified**. | **LACKS** preview ownership in Intake (`src/browser/types.ts:3085`). | C8 optional follow-up; cover identity is application policy. |
| [Upload progress](https://uicookies.com/snippets/file-upload-progress-bar/) — simulated queue, retry/cancel, summaries: **unverified**. | **HAS** progress paint (`guides/veneer.md:4180`); **LACKS** upload transport in Intake's API (`src/browser/types.ts:3117`). | C13. A simulated transport is not library evidence for a real uploader. |
| [File-upload collection](https://uicookies.com/bootstrap-file-upload/) — aggregate bytes, image dimensions, avatar replacement and attachment chips: **unverified** collection claims. | **PARTIAL.** Intake validates metadata per batch, not image decoding or retained selection (`src/browser/types.ts:3101`, `src/browser/types.ts:3109`). Native accept is a convenience check, not content validation. | C8 for retained attachment composition; C13 for image/domain admission and actual upload validation. |

### 5. Overlays

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Basic modals](https://uicookies.com/snippets/basic-modals/) and [sheets](https://uicookies.com/snippets/bottom-side-sheets/) — native dialog close/backdrop/focus and responsive shape: **unverified**. | **HAS** Bootstrap modal/offcanvas Escape, backdrop and focus machinery (`src/browser/bootstrap/BootstrapModal.ts:76`, `src/browser/bootstrap/BootstrapModal.ts:246`, `src/browser/bootstrap/BootstrapOffcanvas.ts:75`). Native dialog form semantics differ; replacing the engine would violate B1. | C14. Responsive sidebar stays `offcanvas-lg`, not a new aside engine. |
| [Nested dropdowns](https://uicookies.com/snippets/nested-dropdown-submenus/) — **verified** nested menu markup; reported typeahead, directional opening, checked/radio items and delayed hover are **unverified** script claims in this analysis. | **PARTIAL.** Bootstrap Dropdown supplies ordinary show/hide, clearing, placement and focus (`src/browser/bootstrap/BootstrapDropdown.ts:88`, `tests/src/browser/bootstrap/BootstrapDropdown.test.ts:755`); it has no recursive menu policy in its public interface (`guides/veneer.md:863`). | C9, explicit extension only. |
| [Context menu](https://uicookies.com/snippets/right-click-context-menu/) — point placement, Shift+F10/Menu key, long press: **unverified**. | **LACKS** contextual invocation in Dropdown's toggle-based API (`guides/veneer.md:863`). | C9 optional second part; never globally intercept secondary click. |
| [Rich tips](https://uicookies.com/snippets/rich-tooltips-and-popovers/) and [shortcut tips](https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/) — hover retention, focus, Escape: **unverified** externally. | **HAS** opt-in `persistent`, including Escape and panel hover (`src/browser/bootstrap/BootstrapTip.ts:86`, `src/browser/types.ts:1950`; `tests/src/browser/bootstrap/BootstrapTip.test.ts:138`). Clipboard status is already Copier (`src/browser/VeneerCopier.ts:143`). | No new tip-dismissal engine. Default Bootstrap behavior remains unchanged. |
| Coach-mark steps, native top-layer popovers, global dismissal: same sources, **unverified**. | **LACKS** a tour sequencer; Bootstrap Tip already owns tip lifecycle (`src/browser/bootstrap/BootstrapTip.ts:35`). | C14. Application sequencing and native substitution are separate decisions. |
| [Tooltip collection](https://uicookies.com/tooltips-css/) — immediate focus opening with delayed hover, overflow-only labels and focusable disabled-action explanations: **unverified**. | **PARTIAL.** Tip supports triggers/delays and manual show/hide, but its shared enter delay does not distinguish keyboard focus (`src/browser/bootstrap/BootstrapTip.ts:375`). Overflow detection and disabled-action explanation are caller policy. | C14 declines a new automatic baseline; explicit manual composition remains possible if a consumer needs it. Do not call shared delay equivalent to focus-specific timing. |

### 6. Disclosure and navigation

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Exclusive accordion](https://uicookies.com/snippets/exclusive-accordion/) and basic/responsive tabs in collections — **unverified**. | **HAS** Bootstrap Collapse grouping and Tab selection/navigation (`guides/veneer.md:854`, `src/browser/bootstrap/BootstrapTab.ts:217`). Native details is separately supported (`guides/veneer.md:4386`). | No rewritten disclosure animation or default keyboard model. |
| [Overflow tabs](https://uicookies.com/snippets/overflow-tabs-more-menu/) — **verified** measured overflow hides trailing nonselected tabs, adds menu proxies, and keeps active tab visible. | **PARTIAL.** Tab and Dropdown provide activation and menu lifecycle; no fit/overflow controller exists in their interfaces (`guides/veneer.md:863`, `guides/veneer.md:939`). | C10. |
| [Closable tabs](https://uicookies.com/snippets/closable-browser-tabs/) — create/close and successor focus: **unverified**. | **LACKS** document/tab lifetime policy in Bootstrap Tab (`guides/veneer.md:939`). | C15 application composition; not a second tab engine. |
| [Sticky contents](https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/) and [sidebar reading steps](https://uicookies.com/snippets/docs-sidebars-scroll-spy/) — scroll band, bottom edge, current status: **unverified**. | **HAS** Scrollspy and opt-in edge activation (`src/browser/types.ts:1541`; `tests/src/browser/bootstrap/BootstrapScrollspy.test.ts:171`). **PARTIAL** repeated-hash navigation, already gap 51 (`ROADMAP.md:712`). | Keep band/default fidelity; gap 1 handles sticky clearance, gap 51 repeated links. |
| [Form wizard](https://uicookies.com/snippets/horizontal-stepper-form-wizards/) — validation-gated Next/Back and completion: **unverified**. | **PARTIAL.** Form presentation and current-step paint exist (`src/browser/VeneerForm.ts:21`, `guides/veneer.md:4415`), but workflow policy is not a Steps engine. | C15. Gap 69 is current-step paint, not wizard state. |
| [Sliding underline](https://uicookies.com/snippets/sliding-underline-tabs/) and [scroll stories](https://uicookies.com/css-scroll-animations/) — measured ink bar, current story step, collapsing/hiding header that returns on focus: **unverified**. | **HAS** tab/current state primitives (`src/browser/bootstrap/BootstrapTab.ts:217`, `guides/veneer.md:4415`); **LACKS** moving underline/scroll-reveal engines intentionally under S6/S7 (`ROADMAP.md:100`). | C18 for effects; current-step application projection can compose Scrollspy without them. A header must never hide focused navigation. |

### 7. Feedback

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Toast stack](https://uicookies.com/snippets/notification-toast-stack/) — bounded queue, dismissal, timer pause, actions: **unverified**; page inaccessible. | **HAS** bounded queue and live channels (`src/browser/types.ts:2896`, `src/browser/VeneerToaster.ts:69`), persistent interactive/alert notices (`src/browser/VeneerToaster.ts:223`), and remaining-budget hold/resume (`src/browser/VeneerToaster.ts:283`). Tests cover combined hover/focus holds (`tests/src/browser/VeneerToaster.test.ts:248`). | No timer/queue candidate. Overlay hold is already implemented; preserve focus rather than auto-focus notices. |
| Toast focus after removal, undo receipts and status counts — same source and [editable todo](https://uicookies.com/snippets/editable-todo-list-with-undo/), **unverified**. | **PARTIAL.** Toaster intentionally never takes focus (`tests/src/browser/VeneerToaster.test.ts:324`); caller templates/actions can implement undo. No domain undo stack exists in its push API (`src/browser/types.ts:2910`). | C13 application transaction ownership. Any future focus repair must be explicit and only when removed content actually held focus. |
| [Confirmation dialogs](https://uicookies.com/snippets/confirmation-dialogs/) — destructive modal confirmation: **unverified**. | **HAS** a deliberately different baseline: two-press native-button Confirm, Escape disarm (`src/browser/VeneerConfirm.ts:71`). | C14: decline dialog substitution under H10; reversible receipt exception remains (`ROADMAP.md:268`). |
| Progress, loading, spinners and alert variants in collections — **unverified** individual scripts. | **HAS** native/Bootstrap paint (`guides/veneer.md:4180`, `guides/veneer.md:4464`) and dismissible Alert (`guides/veneer.md:828`). **LACKS** a generic task runner, intentionally. | C13; progress reflects accepted application state, not a timer pretending success. |
| [Loading buttons](https://uicookies.com/snippets/loading-spinner-buttons/) — retain focus, ignore repeated presses, busy/success/reset; [error alerts](https://uicookies.com/bootstrap-alerts/) — summary links reveal/focus refused fields: **unverified**. | **PARTIAL.** Busy paint and form-summary projection exist (`guides/veneer.md:4464`, `src/browser/VeneerForm.ts:144`); accepted async transaction state and repeat suppression are application-owned. Off-document invalid-field reveal is already gap 66 (`ROADMAP.md:725`). | C13/C15, not a timed button-state engine. |
| [Toast stack](https://uicookies.com/snippets/notification-toast-stack/) — reportedly discards oldest at four, exposes a countdown ring and Escape dismissal with focus repair: **unverified**. | **PARTIAL, deliberately different.** Toaster limits visible admission and retains a waiting queue (`src/browser/types.ts:2896`, `tests/src/browser/VeneerToaster.test.ts:144`); its interface has no elapsed ring or Escape policy (`src/browser/types.ts:2910`). | Do not exchange queued delivery for lossy eviction. C13/C14 decline automatic focus/dismissal policy changes without a consumer contract. |

### 8. Data tables

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Search/paging](https://uicookies.com/snippets/searchable-paginated-datatable/) and [sort headers](https://uicookies.com/snippets/sortable-table-headers/) — filter, page, sort, comparator and ARIA reporting: **unverified** externally. | **HAS** borrowed Table document/browser binding (`src/browser/VeneerTable.ts:1`, `src/browser/VeneerTable.ts:63`). Static tests cover sort cycling, natural comparison, datetime keys, live edits and focus (`tests/src/browser/VeneerTable.test.ts:639`, `tests/src/browser/VeneerTable.test.ts:726`, `tests/src/browser/VeneerTable.test.ts:775`, `tests/src/browser/VeneerTable.test.ts:951`). | Do not duplicate array/filter/pager state in Veneer. Exact snippet page-reset policy is not presumed equivalent. |
| [Selection](https://uicookies.com/snippets/selectable-rows-table/) and [expansion](https://uicookies.com/snippets/expandable-rows-table/) — **unverified**. | **HAS** selection projection and Collapse-backed details (`src/browser/VeneerTable.ts:123`, `src/browser/VeneerTable.ts:177`; `tests/src/browser/VeneerTable.test.ts:529`). | Working gap 35 composition borrows scope children; no replacement expansion engine. |
| [Column resize](https://uicookies.com/snippets/resizable-table-columns/) — **verified** rendered-width start, separators, bounded pixel widths, pointer and Shift-accelerated arrows. | **HAS** measured start, separators, content floors, pointer cancellation and ordinary keyboard controls (`tests/src/browser/VeneerResizer.test.ts:36`, `tests/src/browser/VeneerResizer.test.ts:86`, `tests/src/browser/VeneerResizer.test.ts:219`). **PARTIAL** explicit upper cap/acceleration: options have min/step, and Shift is ignored (`src/browser/types.ts:3259`, `src/browser/VeneerResizer.ts:328`). | C11. Keep percentage/constant-width semantics; do not copy fixed pixels. |
| [Tree table](https://uicookies.com/snippets/tree-table-nested-rows/), [inline editing](https://uicookies.com/snippets/inline-editable-table-cells/), [toolbar](https://uicookies.com/snippets/data-table-toolbar/) — **unverified**. | **PARTIAL** form-backed editing and table presentation (`src/browser/VeneerForm.ts:39`, `src/browser/VeneerTable.ts:63`); **LACKS** a treegrid keyboard system. Existing gaps 61–67 address concrete baseline editing issues (`ROADMAP.md:720`). | C15. Column visibility/density/export are not implied by the table adapter. |
| [Grouped rows](https://uicookies.com/snippets/grouped-table-rows-subtotals/) — sibling `tbody` disclosure and authored subtotal; [table states](https://uicookies.com/snippets/table-loading-empty-error-states/) — busy/empty/error markup: **unverified**. | **PARTIAL.** Detail-row expansion is present, but is not a group aggregation/`tbody` model (`src/browser/VeneerTable.ts:177`). **HAS** styling primitives for placeholders/alerts (`guides/veneer.md:4464`); remote load/error ownership stays outside the presentation adapter. | C15 for owner-package group/aggregate requirements; C13 for loading state. Do not mislabel a disclosure table as a treegrid. |
| [Pager patterns](https://uicookies.com/snippets/table-pagination-patterns/) — numbered/page-size/cursor/load-more markup; [toolbar](https://uicookies.com/snippets/data-table-toolbar/) — column visibility, density and removable filters: **unverified**. | **PARTIAL.** Table borrows a document/binding (`src/browser/VeneerTable.ts:63`); it does not define a remote cursor protocol. Density can use authored `.table-sm`; filter-chip focus and hidden-column presentation need consumer composition (`guides/veneer.md:1950`). | C13/C15; do not infer a cursor API from a styled footer or duplicate table state in the toolbar. |

### 9. Layout interaction

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Resizable columns](https://uicookies.com/snippets/resizable-table-columns/) — **verified**, family 8. Collections also report split panes — **unverified** individual demos. | **HAS** Splitter size/min/max/step, vertical axis and collapse (`src/browser/types.ts:3171`; `tests/src/browser/VeneerSplitter.test.ts:48`). **PARTIAL** options from markup (`src/browser/plugins.ts:947`). | Gap 53, not a second splitter. C11 only concerns Resizer. |
| [Sticky contents](https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/) — **unverified**. | **PARTIAL** dynamic fixed-banner clearance; already gap 1 (`ROADMAP.md:682`). Native fullscreen is already provided (`src/browser/VeneerFullscreen.ts:58`). | S10 sticky-offset, no decorative scroll behavior. |
| [Desktop windows](https://uicookies.com/snippets/retro-desktop-with-draggable-windows/) — moving/z-order/minimize/maximize windows: **unverified**. | **LACKS** a published workspace/window manager; platform Fullscreen is a different operation (`src/browser/VeneerFullscreen.ts:66`; `guides/veneer.md:64`). | C16. |
| [Image comparison](https://uicookies.com/snippets/classic-before-after-image-sliders/) and [vertical/hover comparison](https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/) — **unverified**. | **LACKS** image reveal logic; Splitter owns pane geometry, not masked image composition (`src/browser/types.ts:3145`). | C16; native range composition if a consumer needs it. CSS resize utilities are existing gap 10. |

### 10. Media and carousel

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Hero carousel](https://uicookies.com/snippets/hero-image-carousels/) — slides, arrows, dots, swipe and autoplay: **unverified**. | **HAS** Bootstrap carousel keyboard, hover pause, swipe and cycle (`src/browser/bootstrap/BootstrapCarousel.ts:78`, `src/browser/bootstrap/BootstrapCarousel.ts:89`, `src/browser/bootstrap/BootstrapCarousel.ts:103`; `guides/veneer.md:842`). | No parallel carousel. Gap 17 concerns control contrast only. |
| [Autoplay progress](https://uicookies.com/snippets/autoplay-carousel-progress/) — elapsed bar, thumbnail/time coupling: **unverified**. | **PARTIAL** public `to`, `pause`, and `cycle`; **LACKS** a public elapsed-progress clock (`guides/veneer.md:842`). | C16; do not fake a progress bar with an independent timer. |
| Same [autoplay](https://uicookies.com/snippets/autoplay-carousel-progress/) and [hero](https://uicookies.com/snippets/hero-image-carousels/) records — native scroll-snap, viewport-sized multi-card steps, animation-end advance and mid-animation pause: **unverified**. | **LACKS** these exact contracts in Bootstrap Carousel; it has its own interval/swipe/slide mechanics (`src/browser/bootstrap/BootstrapCarousel.ts:89`, `guides/veneer.md:842`). | C16. These are materially different semantics, not missing “swipe support”; no silent scroll-snap or animation-clock replacement. |
| [Video chapters/transcript](https://uicookies.com/snippets/video-chapters-and-transcript/) and player/playlist catalogue — **unverified**, not deep-read. | **LACKS** a media transport/playlist API in the published browser surface (`guides/veneer.md:64`). | C16; use native media or a separately authorized player. |
| [Video](https://uicookies.com/html-video-player/) and [music](https://uicookies.com/html-music-player/) — focused-player shortcuts, captions, chapter seeks, track exclusivity, pause on lightbox close and playback-related motion: **unverified**. | **PARTIAL** platform fullscreen and modal primitives (`src/browser/VeneerFullscreen.ts:58`, `src/browser/bootstrap/BootstrapModal.ts:76`); **LACKS** media coordination, intentionally. | C16; preserve native controls/fallback and bind a consumer's media lifetime to its overlay lifetime. |

### 11. Time and live

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Countdown](https://uicookies.com/snippets/countdown-timers/), [stopwatch](https://uicookies.com/snippets/stopwatch-with-laps/), [ticking counters](https://uicookies.com/snippets/live-ticking-counters/) — deadlines, elapsed/laps and periodic numeric changes: **unverified**. | **LACKS** those application clocks in Time, whose job is locale-aware relative timestamps and boundary scheduling (`src/browser/VeneerTime.ts:107`, `src/browser/VeneerTime.ts:125`). | C16. Do not overload Relative time. |
| Live/streaming variants in collections — **unverified**, no established universal delivery contract. | **HAS** Follow's end-sentinel/follow state and return-to-tail control (`src/browser/VeneerFollow.ts:25`, `src/browser/VeneerFollow.ts:103`; `guides/veneer.md:2261`). **LACKS** a stream source, appropriately. | Keep transport application-owned, C13; never force-scroll a reader inspecting history. |
| [Clocks](https://uicookies.com/html-clock/), [calendars](https://uicookies.com/html-calendar/) and [chat](https://uicookies.com/html-chat-ui/) — zoned clocks, timestamp stopwatch, zero-clamped deadline, busy stream, Enter send/Shift+Enter newline: **unverified**. | **PARTIAL** Time handles relative formatting, not clock domains (`src/browser/VeneerTime.ts:111`), and Follow handles scrolling, not sending (`src/browser/VeneerFollow.ts:103`). | C13/C16. Chat composer shortcuts belong to an explicit application field, never global text inputs. |

### 12. Input widgets

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Price range](https://uicookies.com/snippets/price-range-slider/) — dual thumbs, clamp/gap and numeric fields: **unverified**. | **PARTIAL** native single-range/form presentation; **LACKS** a shared dual-thumb value contract in the browser surface (`guides/veneer.md:64`, `src/browser/VeneerForm.ts:21`). | C17; do not conflate a form interval with pane Splitter. |
| [Date picker](https://uicookies.com/snippets/date-picker-input/), rating/date/time/stepper/color collection variants — **unverified** beyond their records. | **HAS** native form controls as baseline; **LACKS** a custom calendar/rating system in the published surface (`guides/veneer.md:64`). Calendar grids, ratings and computed outputs are explicitly deferred (`ROADMAP.md:674`). | C17. Native number/color/date behavior is not a missing Veneer engine. |
| [Basic range](https://uicookies.com/snippets/basic-range-sliders/), [range collection](https://uicookies.com/range-slider-css/) and [CSS range](https://uicookies.com/snippets/css-only-range-slider/) — fill/bubble, formatted output/`aria-valuetext`, datalist ticks, vertical native axis, named stops and CSS-timeline fallback: **unverified**. | **PARTIAL.** Native range/form controls supply input and validation; no generic computed-output engine exists (`src/browser/VeneerForm.ts:21`, `ROADMAP.md:674`). | C17 for output policy; native labels/ticks/writing mode are composition. Do not add a timeline-probing engine to paint a form value. |

### 13. Other

| uiCookies capability and evidence | Veneer comparison | Disposition |
|---|---|---|
| [Todo](https://uicookies.com/snippets/classic-todo-app/) and [undo editing](https://uicookies.com/snippets/editable-todo-list-with-undo/) — application CRUD/persistence: **unverified**. | **PARTIAL** building blocks include Form, Confirm, Drag and Toaster; **LACKS** task-domain state by contract (`src/browser/VeneerForm.ts:21`, `src/browser/VeneerConfirm.ts:19`, `ROADMAP.md:107`). | C13. |
| [Directional hover](https://uicookies.com/snippets/direction-aware-cursor-hover-effects/) — pointer edge, tilt and glow: **unverified**. Other static cards include decorative effects. | **LACKS** such engine behavior, intentionally under B4/S7 (`ROADMAP.md:84`, `ROADMAP.md:101`). | C18. |
| Copy feedback, fullscreen and screen-awake controls sometimes embedded in demos — **unverified** comparators. | **HAS** Copier, Fullscreen and Wake, including platform failure/lifetime handling (`src/browser/VeneerCopier.ts:71`, `src/browser/VeneerFullscreen.ts:58`, `src/browser/VeneerWake.ts:64`). | No replacement utility engine. Avatar geometry is styles-only gap 70. |
| [Comments](https://uicookies.com/html-comment-section/), [badges](https://uicookies.com/css-badges-avatars/) and [cards](https://uicookies.com/bootstrap-cards/) — posting, replies, load-more focus, votes, resolving threads, chip removal and unnamed card script: **unverified**. | **PARTIAL** native toggle/disclosure, Form and status primitives (`src/browser/VeneerForm.ts:21`, `guides/veneer.md:4386`); **LACKS** comment/vote/task domain state by E1 (`ROADMAP.md:107`). | C13/C15. Preserve a specific successor focus target when removing a focused control; an unnamed script supports no candidate. |

## Candidate specifications

Names below describe proposed API shape; they do not assert APIs already exist. All new declarations belong in the established types/constants/guards/helpers files. Effort includes implementation, adversarial review, appropriate real-interaction proof, and guide/reference parity, not just code size.

### C1 — Structural Tree and Drag composition

**Tier: ADOPT; effort L.** The user identified an actual reusable need; source confirms the missing structural contract. Ownership: `components/tree` and `components/sortable-list`, S12. New capability after user ruling; extends the work served by gaps 9 and 50 without duplicating either. Depends on accepted scope composition from gap 35 and C2's command-state mechanism. C6/C7 are not prerequisites.

**Source and current behavior.** [Nested sorting](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/) is verified for the bounded two-level behavior described above. Tree and Drag already provide most interaction machinery, but not subtree membership, parent/depth proposals or structural commit verification (`src/browser/helpers.ts:2413`, `src/browser/types.ts:2819`). The full design below specifies the proposed API, events, keys, touch, states, ownership and proofs.

**Consumer value/risk.** Navigation outlines, ordered sections, folders and nested work lists can move a branch as one unit without copying drag code into every application. Primary risks are hierarchy corruption, lazy-child lifetime ownership, invisible descendants, competing focus restoration and false success after model re-render. The accepted scope should be one branch per operation, within one tree, with explicit reparenting; cross-tree transfer is a separately gated phase, not an implicit promise.

### C2 — Selection-aware command availability and ranks

**Tier: ADOPT; effort S for flat lists, C1 carries hierarchy work.** Owner `components/sortable-list`, S12; **existing gap 50**, related gap 9. No independent new gap. Source: [ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/), verified end-position/rank behavior.

Current commands already move selections (`src/browser/VeneerDrag.ts:626`); end reports verified outcomes (`src/browser/types.ts:2788`). Proposed: a `refresh()` entry on Drag recomputes served command availability from current population/selection, plus automatic recomputation after accepted moves and relevant child changes. Caller-managed selection invokes refresh. Use the same proposal resolver for availability and execution; disabled/no-op must not dispatch move or commit. Preserve authored disabled state and restore owned writes on destroy. Transfer commands consider compatible peers and structural feasibility, without calling a commit callback as a probe.

Native buttons keep Enter/Space/tap; existing Alt keys stay. If the focused command is about to become disabled after a move, focus its row grip first. No unrelated focus movement. States: available, boundary, disabled host/member, incompatible target and stale membership. Keep existing start/move/end events; no rank engine or fake order events. Derive ordinary ordinal labels in the consumer after `end.outcome === 'moved'`; C1 adds structural position data. Value: removes repeated Board/list command code. Risk: selection changes not reflected until refresh, or a speculative availability check invoking domain side effects. Show structural feasibility separately from runtime veto policy.

### C3 — Listbox candidate exclusion

**Tier: ADOPT; effort S.** Owner `search-selection/suggestion-lists`, shared `command-palette`, S13; **existing gap 36**. Related gaps 35, 44, 52 remain separate.

Source: [command palette](https://uicookies.com/snippets/command-palette-menu/), **unverified** externally. Adoption rests independently on `ROADMAP.md:701` and the source defect: `#filter` overwrites hidden state while `#candidates` considers only each option's own hidden/disabled state (`src/browser/VeneerListbox.ts:283`, `src/browser/VeneerListbox.ts:302`). Recent copies are currently removed before filtering (`src/browser/VeneerPalette.ts:130`).

Proposed `exclude(option, query): boolean` option: evaluate before matching, counts, highlighting, active-option choice and keyboard traversal. Excluded options remain in DOM but cannot activate/select by keyboard, pointer, touch, or API. A group disappears when it has no included matches; an author-hidden ancestor also excludes its options without a layout measurement. Retain ownership records so re-inclusion/reset/destroy restores correct authored state rather than treating the last projection as original. Evaluate predicates before projection; if one throws, refuse that filter update and propagate the failure through the synchronous caller/event-handler boundary. Do not silently treat it as “include” or assume Listbox has an error event: its current options have none (`src/browser/types.ts:3460`). Refresh through `filter(currentQuery)`; no new selection event. Palette supplies Recent policy; Listbox supplies mechanism. Existing remote cancellation/loading behavior remains authoritative.

Value: eliminates destructive Recent surgery and makes all adapters agree on eligible options. Risk: counts and active descendant retaining excluded rows; remote response races; confusing query-hidden with author-hidden. Prove all three independently. No new Autocomplete/remote engine.

### C4 — Per-host Intake limits

**Tier: ADOPT; effort S.** Owner `forms/file-drop`, S11; **existing gap 54**, companion paint gap 25; closes with consumer adoption at S15.

Source: [file drop](https://uicookies.com/snippets/drag-and-drop-file-upload/), verified per-input limits. Current typed limits and native `accept`/`multiple` already validate batches (`src/browser/types.ts:3109`); the plugin forwards one options object (`src/browser/plugins.ts:921`).

Proposed: resolve `data-vn-size` and `data-vn-count` from each host before shared plugin `limit` fallbacks, as gap 54 states. Size remains bytes per file; count remains batch count, not an accumulated queue count. Validate size as a nonnegative safe integer and count as a positive safe integer, matching `src/browser/VeneerIntake.ts:64`; do not introduce a silent `Number(value) || default` path. Keep native single-file constraints. No new public event: intake/accept/refuse retain their immutable, atomic payloads. Keyboard/touch still use the native input; drops use the same admission. States remain empty/over/disabled/refused/accepted; invalid configuration follows construction error policy.

Value: distinct file widgets can boot under one scope. Risk: unit confusion, string coercion and accidental partial acceptance. No deduplication or preview ownership in this candidate.

### C5 — Closed-vocabulary multiple selection

**Tier: CONSIDER; effort L.** Owner `search-selection/combobox`, with `suggestion-lists` and `tags-input` compatibility, S13. Source: [checkbox multiselect](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/), verified. Current multiple submission already exists in Tagger; Combobox rejects multiple and Listbox conflates active and selected (`src/browser/VeneerCombobox.ts:81`, `src/browser/VeneerListbox.ts:428`).

Proposed opt-in multiple mode on Veneer's existing select adapter, activated only for an explicitly enhanced native `select multiple`. Add `values` and `toggle(value)` alongside the preserved single-mode interface; do not redefine singular `value`. Factor Listbox active state from chosen state before use. Native options own submitted/default/reset values. Use `aria-multiselectable`, persistent selected state and one active descendant. Arrow/Home/End navigate without selecting; PageUp/Down move by the rendered page of enabled options; typed prefixes jump in select-only mode. Space/Enter toggle; Escape closes without undoing prior toggles; Tab closes and proceeds. A named Select all button outside option semantics toggles enabled options in its declared scope; do not copy a synthetic “All” option into submitted values. Ctrl+A applies only to a select-only trigger, never to editable query text. Touch uses tap; no hover requirement.

Cancelable `select` precedes native value mutation; `change` follows accepted values. States: disabled options, none/some/all, required-invalid, empty results, reset and externally changed selection. Depend on C3; coordinate gap 44 and 52 paint. Value: compact finite-choice filters without free-token entry. Risks: keyboard ambiguity, native validation focus, and accidental duplication of Tagger. Require a concrete reference consumer before adoption; Bootstrap's ordinary `.form-select` remains native.

### C6 — Hierarchy-aware Tree filtering

**Tier: CONSIDER; effort M.** Owner `components/tree`, S12. Source: [filter tree](https://uicookies.com/snippets/searchable-filter-tree-view/), **unverified**, inaccessible here. No filtering API exists, and refresh owns row visibility (`src/browser/types.ts:8`, `src/browser/VeneerTree.ts:134`).

Proposed `filter(query)` with optional `match(node, query)` and `describe` hooks. Include matched loaded rows plus ancestors, mark context ancestors distinctly from matches, and keep a separate temporary expansion projection. Clearing restores user expansion; explicit user changes during filtering update the restoration baseline. Do not fetch every lazy branch on each keystroke. Expose a partial-results description when unloaded branches remain. One `filter` notification after projection carries query/match count/partial status; selection is unchanged.

Arrows traverse the resulting visible tree; input retains focus while typing; disappearing active row falls back to a surviving ancestor on the next tree entry, without stealing input focus. Touch clears/searches through the same field. States: blank, matches, none, partial lazy results, disabled and pending existing loads. Suspend C1 reorder while a nonblank filter hides siblings; do not silently rank an incomplete view. Value: finding items in large loaded hierarchies. Risks: dishonest counts, overwritten expansion and incompatible drag indices. Depends on a confirmed consumer and evidence; no virtualization.

### C7 — Checkbox hierarchy as explicit selection policy

**Tier: CONSIDER; effort L.** Owner `components/tree`, with native `forms/checks-radios`, S12. Source: [tri-state tree](https://uicookies.com/snippets/tri-state-checkbox-tree/), **unverified**. Existing Tree separates focus from current/selected state (`src/browser/VeneerTree.ts:96`); it has no aggregation API (`src/browser/types.ts:31`).

Proposed optional `check` policy adapter over caller-owned keyed values, not automatic domain membership inside Tree. Native checkboxes get checked/indeterminate values from that owner. `check` is cancelable before a proposed value-set change; `change` follows owner acceptance. Space toggles the active checkbox only in this explicit mode; tree arrows continue navigation. Native click/tap uses the same gate. Disabled branches are excluded according to an explicitly documented policy; do not silently select disabled children. Empty/loading/error branches must not be falsely reported fully checked. Initial contract covers loaded, complete subtrees only; lazy “select every future descendant” requires a separate owner policy.

C1 must preserve check values by key rather than recalculating membership from visual rank. Value: bulk resource selection. Risks: mixed-state semantics for unloaded nodes and permissions. No new permissions model; require a real baseline consumer and verified source before adoption.

### C8 — Retained native file selection and preview lifecycle

**Tier: CONSIDER; effort M, previews an additional bounded part.** Owner `forms/file-drop`, S11. Source: [file list](https://uicookies.com/snippets/drag-and-drop-file-upload/), verified; [image preview](https://uicookies.com/snippets/image-upload-preview/), **unverified**. Intake presently resets the picker and delivers an immutable batch (`tests/src/browser/VeneerIntake.test.ts:19`), with no retained list API (`src/browser/types.ts:3085`).

Proposed an explicit retained-selection composition rather than changing Intake's default. A separate selection owner exposes `files`, `remove(file)` and `clear()`, accepts Intake batches atomically, writes a native input only after successful acceptance, and reports `change`/`error`. Its retained count limit is distinct from C4's per-batch count. Define file identity explicitly; name+size is insufficient to prove two files are identical. Avoid deduplication by default. Native-form submission mode must keep displayed files and submitted FileList equal; if synchronization is unsupported/refused, refuse the update rather than display unsent files.

Remove is a native button, so Enter/Space/tap work; when removing the focused row, focus the next removal control or chooser. Preview URLs, if authorized, are created for accepted files only, revoked on replacement/removal/destroy, and never used as persistence IDs. States: empty/filled/refused/disabled, preview pending/error. No upload network or cover-photo policy. Depends on C4 and a form-submit consumer proving why batch delivery is insufficient. Value: attach files over several picker visits. Risks: two owners of input files, URL leaks, submit/reset inconsistency and duplicate-domain policy.

### C9 — Optional action submenu and contextual invocation

**Tier: CONSIDER; effort L.** Owner `components/dropdowns`, S12; no current dedicated gap. Sources: [nested menus](https://uicookies.com/snippets/nested-dropdown-submenus/) has verified nested markup; script behavior and [context invocation](https://uicookies.com/snippets/right-click-context-menu/) remain **unverified**. Current Dropdown API lacks a recursive action-menu policy (`guides/veneer.md:863`).

Proposed explicit Veneer `menu` composition that borrows the scope's Dropdown instance for the root. Ordinary Bootstrap dropdowns remain unchanged. Root show/hide/placement stay Bootstrap-owned; the extension alone owns opted-in submenu visibility, checked/radio state projection and item navigation. API: `open(item)`, `close()`; options `describe` and optional `context`; cancelable `select`, post-acceptance `change`. Domain actions stay caller-owned.

Arrow Up/Down and Home/End traverse enabled items; typeahead searches labels; logical forward/back opens/closes submenus with RTL resolved once; Escape closes one level then root; Tab leaves. Tap/click explicitly opens a submenu; hover is optional, never necessary. Checked/radio items can stay open by explicit policy. Context mode is separately enabled on named targets, supports Menu/Shift+F10 and secondary click, and retains the originating focus target; long press is deferred until movement/cancel/scroll arbitration is proven. States: closed/open/submenu/disabled/checked/mixed. Depends on gap 35 and complete action-menu accessibility evidence. Risk: double key handling, parent auto-close, clipping and inaccessible narrow-screen nesting. Prefer flat menus until the consumer demonstrates need.

### C10 — Tabs overflow composition

**Tier: CONSIDER; effort M.** Owner `components/navs-tabs`, S12. Source: [overflow tabs](https://uicookies.com/snippets/overflow-tabs-more-menu/), verified. Current Tab handles selection and keys; Dropdown handles the menu, with no fitting controller (`src/browser/bootstrap/BootstrapTab.ts:217`, `guides/veneer.md:863`).

Proposed optional `overflow` composition over authored Tab instances, with `refresh()` and an optional minimum-visible count. Measure without destructive node replacement. Hidden tabs retain IDs/panel association; visible proxy buttons reference their keys and activate the existing Tab API. Selected tab remains visible. Focused tab must not disappear during resize: keep it visible until focus leaves, or move focus only after a deliberate proxy selection. Use a normal Bootstrap Dropdown menu, borrowed through gap 35. Reconcile proxies after the accepted shown event, not a vetoed show. No new selection authority or rewritten Bootstrap key handler.

Keyboard uses stock visible-tab navigation plus native menu controls; touch taps proxies. `change` can report folded IDs after layout, with no fabricated `shown.bs.tab`. States: fits/overflow/zero-width/deferred/disabled, long localized labels and dynamically inserted tabs. Depend on scoped borrowing and a demonstrated narrow layout that cannot simply wrap or scroll. Value: compact dense navigation. Risk: resize loops, focus loss and proxy/ARIA disagreement. Do not silently switch tabs into an accordion.

### C11 — Optional Resizer bounds and coarse keyboard step

**Tier: CONSIDER; effort M.** Owner `content/data-tables`, S11. Source: [column resizing](https://uicookies.com/snippets/resizable-table-columns/), verified. Veneer already measures columns and keeps total width; it ignores Shift and offers min/step only (`src/browser/VeneerResizer.ts:328`, `src/browser/types.ts:3259`).

Proposed optional `max` as a percentage upper bound consistent with `sizes`, and `coarse` as a positive percentage-point step. Preserve existing percent `step`, measured content minimum and paired/constant-total behavior. Effective bounds are the intersection of configured cap, content floor and adjacent-column feasibility; invalid combinations refuse configuration rather than squeeze content. Shift+Arrow applies `coarse` only when configured; ordinary arrows, Home/End and Enter reset remain. Pointer/touch use the same bounded proposal. Reuse resize/change/end events, cancellation and accessible value reporting; no new persistence.

States: minimum/maximum/content-limited/disabled/resizing/canceled. Coordinate gap 64's control floor, not Splitter gap 53. Value: quicker wide adjustments and explicit column constraints. Risk: confusing pixel and percent units or making a responsive table infeasible. Require actual consumer need before adding an option surface.

### C12 — Wrapped-grid Drag geometry

**Tier: CONSIDER; effort M.** Owner `components/sortable-list`, S12; no new grid section. Source: [grid reorder](https://uicookies.com/snippets/drag-and-drop-grid-reorder/), verified pointer behavior; keyboard row-step report remains **unverified**. Current Drag resolves a single axis (`src/browser/VeneerDrag.ts:299`) and a linear sequence of rectangles (`src/browser/VeneerDrag.ts:582`).

Proposed opt-in `layout: 'grid'` geometry policy, leaving linear mode unchanged. Determine rendered rows and their nearest insertion positions from measured rectangles; DOM order remains the order owner. RTL/writing mode and variable tile sizes must have explicit tie-breaking. Alt+Left/Right move one visual neighbor; Alt+Up/Down use the nearest center in the adjacent rendered row. Native command buttons remain a sequential fallback. Resize during an active gesture invalidates and remeasures the target, without committing a stale slot.

Reuse selection/commit/start/move/end and touch threshold/cancel paths. States: empty, one tile, wrap, uneven final row, disabled, selected group, resized mid-gesture. Depends on C2; C1's tree policy and grid policy are mutually exclusive on one host. Value: photo/document tile ordering. Risk: promising masonry/spatial order from CSS geometry; first scope excludes masonry and CSS order differing from DOM order.

### C13 — Domain policies, transport and persistence

**Tier: DECLINE as a library engine; effort L if implemented.** Nearest owners: `forms/file-drop` and `content/data-tables` at S11, `components/sortable-list` and `toast-queue` at S12, `search-selection/tags-input` at S13; application adoption belongs to S15.

Sources: [upload progress](https://uicookies.com/snippets/file-upload-progress-bar/), [assignment](https://uicookies.com/snippets/drag-and-drop-assign-to-targets/), [todo undo](https://uicookies.com/snippets/editable-todo-list-with-undo/), all relevant domain details **unverified**. Their reported queues, quotas, email rules, points, persistence and undo are application policies, not missing generic engine behavior.

Current Intake delivers batches, Drag offers a move veto/commit, Tagger exposes changes, and Toaster accepts caller content (`src/browser/types.ts:3117`, `src/browser/types.ts:2854`, `src/browser/types.ts:3816`, `src/browser/types.ts:2910`). Proposed engine delta: none. Use those hooks to submit an application transaction, report accepted progress/errors, and expose real Cancel/Retry/Undo buttons. Keyboard/touch remain native controls; busy/refused/saved/failed states come from the transaction owner, never simulated timers. No new library events or API. Value exists for individual products; risks are false success, duplicate data ownership, unsafe deduplication, and transport-specific dependencies. E1/E3 decide the decline, independently of external confidence.

### C14 — Native overlay substitution and tour orchestration

**Tier: DECLINE as baseline replacement; effort L.** Nearest owners `components/modal`, `offcanvas`, `tooltips`, `popovers` and `buttons`, S12.

Sources: [basic modals](https://uicookies.com/snippets/basic-modals/), [coach marks](https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/), [confirmation dialogs](https://uicookies.com/snippets/confirmation-dialogs/), **unverified**. Native `showModal`/popover and a tour sequencer are different contracts. Modal/Offcanvas already own dismissal/focus, Tip already supplies opt-in persistent hover/Escape, and Confirm handles destructive-button gating (`src/browser/bootstrap/BootstrapModal.ts:76`, `src/browser/bootstrap/BootstrapTip.ts:86`, `src/browser/VeneerConfirm.ts:71`).

Proposed engine delta: none; no default focus, Escape, pointer or touch change. A consumer tour can compose explicit manual tips and its own step state; a separately authorized extension must name and prove its focus/escape/return behavior. B1/B7 prohibit silently replacing Bootstrap; H10 prohibits destructive confirmation dialogs. Risks: double traps, global Escape interception, focus jumps and multiple overlay owners. Existing gaps 21/24 are not reopened by the reported examples.

### C15 — Wizard, document tabs and treegrid application models

**Tier: DECLINE as a new Veneer state owner; effort L.** Nearest owners `forms/form-state` and `content/data-tables`, S11; `components/steps-timeline`, `navs-tabs`, and `tree`, S12.

Sources: [wizard](https://uicookies.com/snippets/horizontal-stepper-form-wizards/), [inline editing](https://uicookies.com/snippets/inline-editable-table-cells/), [tree table](https://uicookies.com/snippets/tree-table-nested-rows/), [closable tabs](https://uicookies.com/snippets/closable-browser-tabs/), **unverified**. Current Form and Table adapt their borrowed owners (`src/browser/VeneerForm.ts:39`, `src/browser/VeneerTable.ts:48`); Tab owns selection, not document lifetime.

Proposed engine delta: none. Compose Next/Back/Save/Close using accepted form/document transactions, preserving native activation and focus to refused fields or the surviving tab. Do not introduce a parallel wizard store, dirty-row store or treegrid keyboard model. States remain application-owned draft/invalid/saving/saved/failed; no success before accepted persistence. Route concrete repairs to gaps 61–67 and solid step paint to gap 69. A new data-grid keyboard contract needs the deferred-work authorization at `ROADMAP.md:674`. Risk: duplicating state and turning ordinary tables into an unproved composite widget.

### C16 — Workspace, media and clock engines

**Tier: DECLINE for this baseline; effort L.** Nearest owners `layout/splitter` at S10; `content/images`, `log-tail`, `relative-time` at S11; `components/carousel` at S12; `platform/fullscreen` at S13.

Sources: [desktop windows](https://uicookies.com/snippets/retro-desktop-with-draggable-windows/), [image comparison](https://uicookies.com/snippets/classic-before-after-image-sliders/), [autoplay progress](https://uicookies.com/snippets/autoplay-carousel-progress/), [countdown](https://uicookies.com/snippets/countdown-timers/) and [stopwatch](https://uicookies.com/snippets/stopwatch-with-laps/), **unverified**. Splitter, Carousel, Time, Follow and Fullscreen already serve distinct baseline tasks (`src/browser/types.ts:3145`, `guides/veneer.md:842`, `src/browser/VeneerTime.ts:107`, `src/browser/VeneerFollow.ts:103`, `src/browser/VeneerFullscreen.ts:58`).

Proposed engine delta: none. Native media controls, range input or application state may serve specific consumers; do not expand these five engines into a window manager/player/clock framework. No new options/events/keys or touch gestures; stopped/running/lapped/ended/minimized states belong to a separately scoped product. Value is domain-dependent; no qualifying baseline consumer is established here. Risks: inaccessible custom controls, competing timers and misleading progress. Gap 17 remains carousel paint; gap 1 remains sticky clearance.

### C17 — Specialized form widgets

**Tier: DECLINE pending separate scope authorization; effort L.** Nearest owners `forms/range`, `form-controls`, `checks-radios`, S11.

Sources: [dual range](https://uicookies.com/snippets/price-range-slider/), [date picker](https://uicookies.com/snippets/date-picker-input/), plus rating/color/stepper collection records, **unverified**. Existing native controls and Form presentation are the baseline (`src/browser/VeneerForm.ts:21`); deferred grids/ratings/computed outputs are explicit at `ROADMAP.md:674`.

Proposed engine delta: none. Keep native min/max/step/value, validity, input/change events, keyboard and touch. An eventual dual interval would need an independently approved shared-value contract, noncrossing thumbs, named values, reset and limits; it cannot borrow Splitter's pane semantics. A calendar needs date/locale/time-zone rules and complete navigation. Value/risk cannot be assessed from visual examples alone; premature implementation creates a large accessibility and validation obligation.

### C18 — Decorative motion engines

**Tier: DECLINE; effort M/L.** Nearest owners `content/images`, `components/card`, and style utilities at S10–S12; no accepted engine owner.

Source: [direction-aware hover](https://uicookies.com/snippets/direction-aware-cursor-hover-effects/), **unverified**, plus static hover cards. The reported edge sensing, spotlight, tilt, cursor tracking and ornamental transitions do not establish a baseline task. B4 and S7 decide the outcome (`ROADMAP.md:84`, `ROADMAP.md:101`).

Proposed API/options/events/keyboard/touch/states: none. Keep understandable static content, ordinary focus feedback and reduced-motion support. No candidate dependency. Consumer value is decorative; risks include distraction, motion sensitivity and needless event loops.

## C1 builder brief: branches, reparenting and ranks

### Existing contracts that the build must preserve

Tree reads a **flat preorder** of direct `role="treeitem"` children. `aria-level` identifies hierarchy; missing levels cannot be skipped (`src/browser/helpers.ts:2413`). Refresh computes sibling position/set size, branch state and hidden descendants (`src/browser/VeneerTree.ts:102`). It owns navigation, roving focus, lazy loading, cancellation and cleanup. Its active row is not selected state.

Drag freezes membership before start; selection receives only a host, so it cannot generally derive the grabbed subtree (`src/browser/types.ts:2800`, `src/browser/VeneerDrag.ts:173`). It measures every direct child, including collapsed descendants (`src/browser/VeneerDrag.ts:582`), and steps to direct-child slots rather than sibling-branch boundaries. Its model proposal contains order but no parent or depth (`src/browser/types.ts:2819`). Commit is synchronous and verified; false or incorrectly rendered results never deserve success (`src/browser/VeneerDrag.ts:842`, `src/browser/VeneerDrag.ts:1019`).

Consequently, an `end` listener that merely calls `tree.refresh()` is insufficient. It can report an invalid reparent after flat movement, split a branch, count hidden descendants as ranks, or focus the wrong row. Wrapping descendants in nested lists would violate Tree's existing anatomy.

### Public contract and composition

Opt in through Tree: proposed `reorder: { depth?, accept?, commit?, describe? }`. Omitted means existing navigation-only Tree. `depth` is a positive maximum level; omitted means no additional cap. `accept(proposal)` is a pure structural/domain admission predicate; `commit(proposal)` is the sole optional application ordering owner and follows Drag's synchronous acceptance contract. `describe` localizes positions/refusals. Do not add a default domain capacity rule.

Proposed methods `tree.can(node, placement)` and `tree.move(node, placement)` share one resolver. Placement is `{ parent, before }`, where `parent` is an existing eligible row or root, and `before` is a direct child of that parent or absent for append. Node identity is stable keys in model mode, exact row identity in DOM mode. Public declarations must make these modes explicit rather than accept ambiguous mixed identity. `can` is side-effect free and never invokes `commit`; `move` returns true only for an accepted, verified structural change.

Tree obtains/reuses Drag through the nearest scope's cross-kind context, following gap 35's ownership pattern (`src/browser/plugins.ts:1077`, `src/browser/VeneerRegistry.ts:59`). It destroys only a Drag it created. An existing ordinary Drag on the same host must have compatible ownership and an explicit structural binding; otherwise fail construction rather than install a competing listener. Gap 35's current implementation is a dependency to verify, not a reason to recreate a document registry.

Refactor Drag's internal resolution seam so a structural policy can supply membership, valid slots, structural commit verification, final focus and announcement data. Keep this an internal typed collaboration between the two engines initially, rather than publish a general plugin framework. Ordinary Drag options and event meanings remain intact. All Tree reorder entry points use this same seam; do not bolt a second pointer implementation onto Tree.

### Group and depth rules

1. One movable root plus every following preorder row with a greater level forms its subtree, stopping at the first row with an equal or smaller level. Include collapsed descendants in membership; only visible rows participate in hit testing.
2. First accepted scope moves one subtree. Existing arbitrary multi-selection is a flat-Drag capability, not automatically a forest selection policy. A later forest extension must remove selected descendants whose ancestors are already selected, validate sibling-root constraints, and preserve root order.
3. Move up/down exchanges the whole subtree with the immediately preceding/following **sibling subtree**. It never becomes a child as a side effect.
4. Indent makes the branch the last child of its preceding eligible sibling. No preceding sibling means unavailable. The target must explicitly accept children; do not silently turn every leaf into a folder. A default branch test uses existing branch/lazy metadata, with an opt-in author marker for an empty container.
5. Outdent makes the branch the next sibling after its old parent subtree. A root cannot outdent. The source branch's remaining descendants stay contiguous and retain their internal relationships.
6. Reparent shifts every moved row's level by one common delta. Require `newRootLevel >= 1` and `newRootLevel + relativeSubtreeHeight <= depth` when capped. Check the entire subtree, not only its root.
7. Reject self/descendant parent targets, `before` keys outside the chosen parent, duplicate keys, disabled roots, forbidden destinations, no-op placements, stale snapshots and invalid preorders before mutation. Initial conservative rule refuses a branch containing a disabled movable descendant rather than silently bypassing its disabled state.
8. Same-tree reparent is the initial deliverable. Cross-tree transfer requires both scoped peers, compatible policies, the same application owner, unique keys and explicit ownership handoff for lazy-loaded rows. Do not mark that optional phase complete merely because flat Drag can cross hosts.
9. Track whether rows are author/model-owned or Tree-created lazy results. Tree currently removes its lazy rows on destroy (`src/browser/VeneerTree.ts:214`). Initial DOM mode permits moving a fully loaded authored branch with its owned descendants, but refuses placing an authored branch beneath a temporary lazy-created parent or extracting lazy-created rows from their loading branch. Such moves need an explicit promotion/ownership contract before they can survive teardown. Model-owned rows rendered by the application use the application's lifetime instead.

Example: preorder `A(1), A1(2), A2(2), B(1), B1(2), C(1)`. Moving A down yields `B, B1, A, A1, A2, C`; indenting C under B yields `A, A1, A2, B, B1, C(2)`. Outdenting B1 places it after B's remaining subtree at level 1. The original child order is preserved in every case.

### Pointer, touch and keyboard

Expose before/inside/after targets on each visible eligible row. Before and after refer to that row's whole subtree; inside appends to an eligible branch. A narrow top/bottom region selects before/after; the central region offers inside only for a branch. Show one plain insertion cue and its intended parent. Horizontal pointer drift alone must not change depth.

Keep Drag's handle gating, pointer threshold, touch/pen cancellation and edge scrolling. Hide no content merely to imitate a tilted ghost. A collapsed branch is a valid inside target when fully known; on accepted reparent it opens so the moved active branch remains visible. An empty tree has a root target with the existing gap 9 target size/hint. Hover does not load or mutate a lazy branch. Refuse operations touching a pending or unresolved subtree/target, announce that loading is needed, and let the user expand/load then retry. This keeps membership finite and verifiable.

Unmodified arrows, Home/End, typeahead, `*`, Enter and navigation links retain Tree's existing behavior. Add explicit Move up/down/Indent/Outdent buttons and structural shortcuts only in reorder mode:

| Input | Structural action |
|---|---|
| Alt+Up / Alt+Down | Move current branch among siblings. |
| Alt+logical-forward / Alt+logical-back | Indent / outdent, direction resolved once for RTL. |
| Native Move up/down buttons | Same sibling resolver. |
| Native Indent/Outdent buttons | Same parent/depth resolver. |
| Escape during a pointer preview | End preview with unchanged structure; no success notification. |

Do not map Space to pickup by copying uiCookies. Tree is a navigation composite, and ordinary Drag already has immediate keyboard moves. Each accepted shortcut is a complete transaction; Escape afterwards is not an undo command.

Tree's current click handler activates/toggles the closest treeitem even for descendant controls (`src/browser/VeneerTree.ts:341`). Reorder-mode routing must exclude grip/command activation from branch toggling and link navigation, and ensure one physical input produces one proposal. Use explicit command recognition rather than relying on bubbling order. A grip is not a second selected treeitem.

### Mutation owner, events and cancellation

For DOM ownership, the structural operation performs the contiguous row move and level update in one guarded synchronous transaction. Tree reconciles branch metadata only against the complete new preorder. Record original order/levels/expansion for recovery if an internal mutation fails; rollback is permissible only while the captured ownership/revision still matches. If reentrant application work took ownership, stop and report interruption rather than overwrite it.

Accepted DOM order and levels are persistent document state, not temporary projection. Rebase the projection journal for committed structural values, so destroy cannot leave the new order with old levels. Ordinary focus/visibility/metadata projections still restore only while owned. The current teardown restores its projection journal (`src/browser/VeneerTree.ts:216`); this distinction must be implemented and proved, not left to a consumer's `end` listener.

For model ownership, emit a frozen proposal with root key, ordered member keys, source and destination parent keys, before key, old/new levels, sibling position and input kind. Invoke the single `commit` callback once. The application updates parent and sibling order and synchronously renders the complete projection. Tree/Drag verify keys, preorder, levels and parent relationships; checking flat order alone is insufficient. A false return or mismatched rendering ends without success. No compensating mutation of application data. Asynchronous persistence is application work after its own accepted local transaction, not an unawaited engine commit.

Event order for a valid move:

1. Existing Drag `start` captures the root and full branch membership.
2. Existing cancelable Drag `move`, followed by proposed cancelable Tree `move` carrying semantic old/new placement. Either veto prevents all mutation.
3. Sole owner commits; verify order and structure; Tree reconciles visibility/metadata and the structural focus target.
4. Proposed Tree `change` reports the accepted placement and ranks; existing Drag `end` reports its verified outcome. Emit one localized move announcement after the same verification.

Tree's lazy `request/load/error` remain their existing events. No `change` for refusal/no-op, and no success sentence for canceled/interrupted work. Reentrant destroy, scope loss, foreign insertions, lazy completion or stale keys invalidate the session before commitment. Pointer preview changes only the cue; it does not repeatedly persist placements.

Tree refresh currently can focus its active row (`src/browser/VeneerTree.ts:145`), while Drag restores its captured focus (`src/browser/VeneerDrag.ts:999`). Structural mode must choose **one final focus decision** after verification. Tree keeps the moved root active; a focused surviving grip/command may remain focused, except that C2 moves focus to the grip before disabling its command. If focus left the component intentionally, do not steal it back.

### Position readouts and accessibility

Tree owns `aria-level`, `aria-posinset`, `aria-setsize`, `aria-expanded`, visibility and its one row tab stop. Structural position counts direct siblings, not every flattened descendant. Ranks can be a consumer-rendered `position of total` or path such as `2.3`; neither becomes a persistent ID. Recompute affected source/destination sibling ranks only after accepted order. Announce the branch name, destination parent, sibling position/count and descendant count when useful. Never announce a misleading “3 of 12” from Drag's flat-row totals (`src/browser/types.ts:2863`).

Use `role="tree"` only for a real hierarchical navigation/selection experience with the corresponding key contract. A ranked flat list stays an ordered/unordered list with native command buttons and Drag; a group card may move its nested content as ordinary DOM without pretending to be a tree. A nested visual list alone does not need the Tree engine.

Do not add deprecated grabbed/dropeffect semantics or confuse drag state with `aria-selected`. Describe available movement keys through a named help region; commands have action-specific names. Hidden descendants are structurally included but absent from the navigation order. Keep branch expansion and selected/current state independent of movement. Native links retain modified-click behavior.

### Required proofs before acceptance

These are future acceptance requirements, not results obtained by this analysis.

| Claim to prove | Required counterexamples and evidence |
|---|---|
| Whole-branch membership is correct | Leaf; collapsed branch; three levels; no following sibling; disabled descendant; malformed level gap; ancestor/descendant selected together refused under initial single-root scope. |
| Reorder and reparent preserve structure | Up/down across sibling subtrees; indent into an empty eligible branch; outdent after parent's remaining descendants; cycle refusal; whole-subtree depth cap; no-op; root boundary. Assert parents/levels as well as order. |
| All input routes agree | Real mouse, touch and pen paths where supported; trusted Alt keys and button Tab/Enter; RTL; empty root target; cross-container attempt refused in initial scope; no accidental branch toggle/link navigation. |
| Commit truth holds | Veto both gates; owner returns false; owner returns true without rendering; missing/duplicate keys; wrong levels with correct flat order; scope change; reentrant destroy; external mutation during preview. No false success/focus/announcement. |
| Lazy ownership is safe | Pending/unresolved branches refused; completion invalidates captured membership; expand/load then retry; authored-under-temporary-parent and lazy extraction refused; teardown releases only owned children/engines. Cross-tree lazy transfer is unaccepted until separate ownership-handoff proofs exist. |
| Accessibility is coherent | One tree tab stop; visible traversal only; unaffected link behavior; correct sibling position/set size/depth; command focus before disable; no unsolicited focus; one announcement; list variant retains list semantics. Include platform announcement readings at S17 when not available at S12. |
| Lifetimes restore cleanly | Destroy/reboot preserves committed order and levels together; restores transient authored attributes and disabled buttons; handles moved branches containing lazy-created rows, observer reentry and DOM/model ownership. No duplicated Drag or child registry registration. |
| The accepted order is useful | Reference specimen plus navigation-outline consumer; long labels, narrow viewport, both color modes and reduced motion. Capture these through the prescribed journey workflow in the implementation lane. |

## Existing-work overlap ledger

| Existing work | Candidate relationship and boundary |
|---|---|
| Gap 9, `sortable-list`, S12 | C1/C2 consume its empty-host geometry/hint. Empty drops already work; do not reopen delivery as a missing mechanism. |
| Gap 35, `javascript`, S9; shared palette | Working source passes registry composition into Palette/Table/Toaster (`src/browser/plugins.ts:96`, `src/browser/plugins.ts:812`, `src/browser/plugins.ts:1077`). Treat as implemented-but-unaccepted lane work. C1/C9/C10 borrow that mechanism; no parallel registry. |
| Gap 36, `suggestion-lists`, S13 | C3 is its design refinement, one gap and one owner. Palette supplies Recent policy. |
| Gap 44, `combobox`, S13 | Generated group inset only; C5 shares the rendered list anatomy. Existing optgroup rendering and empty-group hiding are HAS. |
| Gap 50, `sortable-list`, S12 | C2 is the current flat-list work. C1 extends its shared resolver to structural commands; no separate competing boundary updater. |
| Gap 52, `suggestion-lists`, S13 | Height modifiers/token exposure; unrelated to remote fetching, candidate exclusion or virtualization. C3/C5 use it without extending its scope. |
| Gap 53, `splitter`, S10 | Existing typed behaviors become per-host markup; include `data-vn-vertical` rename at that sitting. C11 is Resizer, not a duplicate Splitter task. |
| Gap 54, `file-drop`, S11 | C4 is its refinement. C8's retained-total limit, if accepted, is separately named; do not reinterpret batch count. |
| Autocomplete family, S13 | Listbox owns matching/traversal/visibility, Autocomplete owns editable suggestion selection, remote mode owns cancellable querying, Combobox owns native single selection, Tagger owns tokens, Palette owns command execution. C3 modifies their shared mechanism; C5 adds explicit multi-value selection only if it earns its place beside Tagger. |
| Gaps 61–67, S11 | C15 adds no parallel form/table state. Respect upstream-first change/release/adoption; keep consumer workarounds until S15 adoption proves parity. |
| Gaps 1, 10, 17, 25, 51, 69, 70 | Respectively sticky clearance, resize utility, carousel contrast, intake rest paint, repeated-hash Scrollspy, step paint, avatar geometry. No speculative engine expansion from adjacent uiCookies examples. |

## Ranked action order by sitting

Ranks compare baseline value against total effort **within each sitting**. Existing obligations keep their recorded schedule even when not a new candidate. CONSIDER does not become implementation work until the user accepts its consumer and contract. Every unverified external premise needs confirmation before promotion.

| Sitting | Rank | Candidate | Tier / effort | Why here; dependency or decision |
|---|---:|---|---|---|
| S9 | — | No new candidate | Existing gap 35 | Accept scope composition before compositions rely on it. |
| S10 | — | No new candidate | Existing gaps 1, 10, 53 | Deliver already authorized layout/markup work; no window manager. |
| S11 | 1 | C4 Intake host limits | ADOPT / S | Concrete existing consumer and gap 54; smallest useful change. |
| S11 | 2 | C8 Retained file selection | CONSIDER / M | Common attachment workflow, but must prove native submission need and ownership first. |
| S11 | 3 | C11 Resizer cap/coarse step | CONSIDER / M | Useful convenience after content-floor gap 64; no established requirement for extra bounds yet. |
| S12 | 1 | C2 Command boundary state | ADOPT / S | Concrete repeated workaround, gap 50; also foundations for C1. |
| S12 | 2 | C1 Tree–Drag structure | ADOPT / L | Highest new capability value and explicit user example; structural safety makes effort substantial. |
| S12 | 3 | C6 Tree filtering | CONSIDER / M | Useful loaded-tree search; verify source/consumer and define partial-lazy semantics. |
| S12 | 4 | C12 Wrapped-grid ordering | CONSIDER / M | Reuses Drag for tiles; requires actual consumer and measured adjacency proofs. |
| S12 | 5 | C10 Tabs overflow | CONSIDER / M | Useful only when ordinary wrapping/scrolling fails the consumer; depends on gap 35. |
| S12 | 6 | C7 Checkbox hierarchy | CONSIDER / L | High semantic cost; complete-loaded-subtree scope and real bulk-select need first. |
| S12 | 7 | C9 Action submenus/context | CONSIDER / L | Largest interaction/focus burden for least demonstrated baseline demand. |
| S13 | 1 | C3 Candidate exclusion | ADOPT / S | Concrete palette need and gap 36, shared family benefit. |
| S13 | 2 | C5 Finite multiple selection | CONSIDER / L | Valuable potential filter control, but must separate active/chosen state and justify coexistence with Tagger. |

ADOPT is a recommendation to the user: new C1 still needs a numbered gap/owner after their ruling; C2/C3/C4 stay under their existing numbers. Accepted mechanisms are proved at their reference sittings and adopted in parked consumers at S15 before consumer gaps close. Physical chooser, operating-system drag, device touch and platform tree announcements that cannot be performed remain unverified for the S17 checkpoint (`ROADMAP.md:647`).
