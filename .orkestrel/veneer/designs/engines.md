# Engine candidate designs

This file owns the designs of candidates C1 to C12 and the C1 builder brief. `.orkestrel/veneer/research/uicookies-engines.md` owns the comparison evidence and the declined candidates C13 to C18.

## Ruling

- The user ruled on 2026-10-20: adopt candidates C1 to C12, each carried by one gap, and decline candidates C13 to C18 as baseline engines.
- `.orkestrel/veneer/ideas.md` § uiCookies candidate parts holds the reasons and reopen triggers of the declined candidates.
- The `planner` reviewed every candidate on 2026-11-11, on the user's request to bring all uiCookies information to it, and ruled (`.orkestrel/veneer/plan.md` § State):
  - no candidate is removed and none is added, and the declined candidates C13 to C18 stay declined;
  - candidates C3, C6, C9, and C10 change, and candidates C5, C7, C8, C11, and C12 gain an explicit fail-closed outcome;
  - candidates C1, C2, and C4 keep their designs;
  - `.orkestrel/veneer/research/uicookies-premises.md` holds the premise reads, and `.orkestrel/veneer/research/uicookies-packs.md` holds the pack reads.

| Candidate | Gap                 |
| --------- | ------------------- |
| C1        | gap 71              |
| C2        | gap 50              |
| C3        | gap 36              |
| C4        | gap 54              |
| C5        | gap 72              |
| C6        | gap 73              |
| C7        | gap 74              |
| C8        | gap 75              |
| C9        | gap 76a and gap 76b |
| C10       | gap 77              |
| C11       | gap 78              |
| C12       | gap 79              |

- C1 adds the structural ordering that composes Tree and Drag.
- Candidates C2, C3, and C4 refine gaps 50, 36, and 54 and add no gap of their own.
- Run each candidate's deciding probe before its sitting, breadth first (the ledger's probes-first ruling of 2026-11-11), and promote the probe's code under every convention (the ledger's promotion ruling). When a candidate's own consumer condition fails at its probe, close its gap under D4 and record the candidate in `.orkestrel/veneer/ideas.md` with the failed probe, as the 2026-11-10 ruling did for candidate C10. `.orkestrel/veneer/plan.md` § Sequence holds each candidate's probe and outcome.
- At each owning sitting, read the candidate, demonstrate its reference consumer, and confirm every external premise that `.orkestrel/veneer/research/uicookies-premises.md` leaves unverified before relying on it.
- Take patterns and logic from uiCookies, never code (B1, B4).
- Tenets B1, B4, E1, and E3 govern every candidate. Each section states only its delta.
- Treat every enhancement around a Bootstrap component as an explicit Veneer composition that leaves ordinary Bootstrap behavior unchanged. Leave permissions with the application, beside the persistence, navigation, and domain policy that E1 assigns to it.
- Each section opens with its gap, its owner section id and chunk, its dependencies, and the unverified premise its sitting confirms. A candidate whose source page is verified names no premise. The reads of 2026-11-10 settle the rest, and a section names what they confirmed, refuted, or left Veneer's own.
- `.orkestrel/veneer/plan.md` § Sequence orders the candidates by chunk and within each chunk.
- API names in this file are proposed shapes. `src/browser` holds no `exclude` option, `reorder` option, `coarse` option, grid layout, or Drag `refresh()` method.
- Declare each addition in the kind file under `src/browser` that R3 names for it.
- A proof that needs a physical chooser, an operating-system drag, a device touch, or a platform tree announcement waits for S17. S15 adopts each accepted mechanism in its parked consumer before that consumer's gap closes.

## C1: Structural Tree and Drag composition

Gap 71. Owner: `tree` at S12, composed with `sortable-list`. Depends on: gap 50 (candidate C2's command resolver), gap 9's empty-target treatment, and the scope borrowing that gap 35 supplies. Unverified premise: none; the source page is verified for two levels of nesting, and the reads of 2026-11-10 confirm all three embedded external claims. Filegrove's descendant-move rule is unread and matches rule 7 of § C1 builder brief.

**Scope**

- Move one branch per operation, within one tree, with explicit reparenting.
- Gate cross-tree transfer as a separate phase; the scope promises none implicitly.
- Serve navigation outlines, ordered sections, folders, and nested work lists, which move a branch as one unit without drag code copied into each application.
- Extend the work of gaps 9 and 50 without duplicating either.
- Treat candidates C6 and C7 as non-prerequisites.
- Source: see [Nested sorting and ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/). Arbitrary depth, indent, and outdent are Veneer extensions that no uiCookies page demonstrates.
- The complete design is § C1 builder brief.

**Contract**

- Tree provides roving focus, lazy loading, and navigation keys. Drag provides handle gating, pointer and touch input, and Alt-key moves. They lack subtree membership, parent and depth proposals, and structural commit verification.
- The `readTreeEntries` helper in `src/browser/helpers.ts` reads flat rows. The `VeneerDragProposal` type in `src/browser/types.ts` carries order without parent or depth.
- Opt in through a Tree `reorder` option; § C1 builder brief states its shape.

**Behavior**

- § C1 builder brief owns the keys, events, focus, and announcements.

**Risks**

- Hierarchy corruption.
- Lazy-child lifetime ownership.
- Invisible descendants.
- Competing focus restoration.
- False success after a model re-render.

## C2: Selection-aware command availability and ranks

Gap 50. Owner: `sortable-list` at S12; related gap 9. Depends on: none; candidates C1 and C12 depend on it. Unverified premise: none; the source page is verified for end-position and rank behavior, and the reads of 2026-11-10 confirm it. The need stands on the `syncCommands` function in `app/browser/helpers.ts`, whatever the source shows.

**Scope**

- Serve flat lists; candidate C1 carries the hierarchy work.
- Remove the repeated command code in Board and the lists; the `syncCommands` function in `app/browser/helpers.ts` is the code it replaces.
- Source: see [Nested sorting and ranking](https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/).
- Existing: the `#command` method in `src/browser/VeneerDrag.ts` already moves selections, and the `end` event in the `VeneerDragEventMap` type reports a verified `outcome` field.

**Contract**

- Add a `refresh()` method to Drag. It recomputes the served command availability from the current population and selection.
- Recompute automatically after accepted moves and relevant child changes. A caller that manages selection calls the `refresh()` method.
- Share one proposal resolver between availability and execution. A disabled or no-op command dispatches neither `move` nor `commit`.
- Preserve authored `disabled` state, and restore owned writes on destroy.
- Let transfer commands consider compatible peers and structural feasibility, and never call a `commit` callback as a probe.
- Keep the `start`, `move`, and `end` events. Add no rank engine and no fabricated order events.

**Behavior**

- Native buttons keep Enter, Space, and tap; the existing Alt keys stay.
- When a move is about to disable the focused command, focus its row grip first. Move no other focus.
- The sitting's probe builds both boundary forms: `disabled` with focus moved to the grip, and `aria-disabled` keeping focus, as Files and the source do. The sitting keeps one convention.
- Command states: available, boundary, disabled host or member, incompatible target, stale membership.
- Derive ordinary ordinal labels in the consumer after the `end` event reports the `moved` outcome. Candidate C1 adds structural position data.
- Show structural feasibility separately from runtime veto policy.

**Risks**

- A selection change stays unreflected until the `refresh()` method runs.
- A speculative availability check invokes domain side effects.

## C3: Listbox candidate exclusion

Gap 36. Owner: `suggestion-lists` at S13, shared with `command-palette`; gaps 35, 44, and 52 stay separate. Depends on: none. Unverified premise: none; the reads of 2026-11-10 confirm the command-palette page's grouped search and refute its Recent group, because the page has three groups and no Recent. The existing Recent need rests on Veneer alone.

**Scope**

- Serve the Palette's Recent group while the query is nonblank.
- Source for grouped search only: see [Command palette](https://uicookies.com/snippets/command-palette-menu/). The page has no Recent group, so the Palette's Recent policy is Veneer's own.
- The contract below already excludes options under an author-hidden ancestor, and the Recent copies sit in one group (the `#group` field of `src/browser/VeneerPalette.ts`) that its `#arrange` method moves. An option with one consumer that a smaller rule serves fails scaffold `AGENTS.md` § Design laws: Minimal public API.
- Existing: the `#filter` method in `src/browser/VeneerListbox.ts` overwrites each option's `hidden` attribute, and the `#candidates` method reads only each option's own `hidden` and `aria-disabled` state. The `#arrange` method in `src/browser/VeneerPalette.ts` removes the Recent copies before filtering.
- Keep one Autocomplete family with the split of responsibilities that `.orkestrel/veneer/gaps.md` § Responsibilities states.
- Candidate C3 modifies the shared Listbox mechanism. Candidate C5 must show why it coexists with Tagger.
- Add no Autocomplete or remote engine.

**Contract**

- The sitting's probe decides whether the `exclude` option exists at all:
  1. Write a failing test for an author-hidden option under a matching query. The `#filter` method rewrites every option's `hidden` state and the `#candidates` method reads only that state, so expect it red. Fix that defect whatever the second step finds.
  2. Make Palette hide its Recent group in place of removing the copies.
- When step 2 passes, build the hidden-state rule alone and record `exclude` in `.orkestrel/veneer/ideas.md`. When it fails, build `exclude` as the following lines design it.
- Add an `exclude(option, query): boolean` option to the `VeneerListboxOptions` type.
- Evaluate it before matching, counts, highlighting, active-option choice, and keyboard traversal.
- Keep excluded options in the DOM. They cannot activate or select through keyboard, pointer, touch, or API.
- Hide a group that has no included match. Exclude the options under an author-hidden ancestor without a layout measurement.
- Keep ownership records so re-inclusion, reset, and destroy restore the authored state, never the last projection.
- Evaluate predicates before projection. When one throws, refuse that filter update and propagate the failure through the synchronous caller or event-handler boundary. Never treat a throw as include. The `VeneerListboxOptions` type has no error event; add none.
- Refresh through the `filter(currentQuery)` method. Add no selection event.
- Palette supplies the Recent policy; Listbox supplies the mechanism.
- Existing remote cancellation and loading behavior stays authoritative.

**Behavior**

- Eliminate the destructive Recent removal, and make every adapter agree on the eligible options.

**Risks**

- Counts and the active descendant retain excluded rows.
- Remote responses race.
- Query-hidden state and author-hidden state get confused.
- Prove counts and active-descendant exclusion, remote races, and author-hidden versus query-hidden state independently of one another.

## C4: Per-host Intake limits

Gap 54. Owner: `file-drop` at S11; closes at S15 after its consumer adopts it; companion paint gap 25. Depends on: none. Unverified premise: none; the source page is verified for per-input limits, and the reads of 2026-11-10 did not re-read it, so it serves as attribution only.

**Scope**

- Let distinct file widgets boot under one scope.
- Source: see [File drop](https://uicookies.com/snippets/drag-and-drop-file-upload/).
- Existing: the `limit` option of the `VeneerIntakeOptions` type and the native `accept` and `multiple` attributes already validate batches. The `createVeneerIntakePlugin` function in `src/browser/plugins.ts` forwards one options object to every host.
- Own no deduplication and no preview here; candidate C8 owns retained selection and preview.

**Contract**

- Resolve the `data-vn-limit-size` and `data-vn-limit-count` attributes on each host before the plugin's shared `limit` fallbacks. Gap 53 reads `data-vn-limit-size` on a Splitter host, so the sitting settles whether the attribute registry admits that name under both Intake and Splitter.
- Size is bytes per file. Count is the batch count, never an accumulated queue count.
- Validate size as a nonnegative safe integer and count as a positive safe integer, as the `VeneerIntake` constructor in `src/browser/VeneerIntake.ts` validates the `limit` option. Never use a `Number(value) || default` path.
- Keep the native single-file constraints.
- Add no public event. The `intake`, `accept`, and `refuse` events keep their immutable, atomic batch details.
- Invalid configuration follows the construction error policy.

**Behavior**

- Keyboard and touch keep the native input; drops use the same admission.
- States stay: empty, over, disabled, refused, accepted.

**Risks**

- Unit confusion.
- String coercion.
- Accidental partial acceptance.


Precedence is ruled (tenet E5, 2026-11-11): default, then the plugin's shared `limit`, then the host's `data-vn-limit-size` and `data-vn-limit-count`, then the factory's options, per leaf. The registry admits `data-vn-limit-size` under both Intake and Splitter, each in its own unit.
## C5: Closed-vocabulary multiple selection

Gap 72. Owner: `combobox` at S13, with `suggestion-lists` and `tags-input` compatibility; coordinate gap 44's inset and gap 52's height. Depends on: candidate C3 (gap 36). Unverified premise: none; the source page is verified, and the reads of 2026-11-10 settle its keys: Enter as a toggle, PageUp, and PageDown are Veneer's own, and Listbox support for `aria-multiselectable` is unconfirmed verbatim. Demonstrate a concrete finite-choice reference consumer before adoption. The mode is fail-closed: when Tagger with unlisted text refused serves the task, gap 72 closes under D4.

**Scope**

- Serve compact finite-choice filters without free-token entry.
- Source: see [Checkbox multiselect dropdowns](https://uicookies.com/snippets/checkbox-multiselect-dropdowns/).
- Existing: Tagger submits multiple values. The `VeneerCombobox` constructor refuses a `select` that has `multiple`. The `#activate` method in `src/browser/VeneerListbox.ts` writes `aria-selected` for the active option, so Listbox conflates active and chosen state.
- Show why the mode coexists with Tagger; add no duplicate tag editor.
- Bootstrap's ordinary `.form-select` stays native.

**Contract**

- Add an opt-in multiple mode to the `VeneerCombobox` class, active only for an explicitly enhanced native `select multiple`.
- Add a `values` property and a `toggle(value)` method beside the preserved single-mode interface. Never redefine the singular `value` property.
- Factor Listbox active state from chosen state before use.
- Let native options own submitted, default, and reset values.
- Use `aria-multiselectable`, persistent selected state, and one active descendant.
- Fire a cancelable `select` event before native value mutation, then a `change` event after accepted values.

**Behavior**

- Arrow, Home, and End keys navigate without selecting. PageUp and PageDown move by the rendered page of enabled options. Typed prefixes jump in select-only mode.
- Space and Enter toggle. The `Escape` key closes without undoing earlier toggles. Tab closes and proceeds.
- A named Select all button outside option semantics toggles the enabled options in its declared scope. Never copy a synthetic All option into the submitted values.
- Ctrl+A applies only to a select-only trigger, never to editable query text.
- Touch uses tap; hover is never required.
- States: disabled options, none, some, all, required-invalid, empty results, reset, externally changed selection.

**Risks**

- Keyboard ambiguity.
- Native validation focus.
- Accidental duplication of Tagger.

## C6: Hierarchy-aware Tree filtering

Gap 73. Owner: `tree` at S12. Depends on: none; coordinate gap 71 and add no virtualization. Unverified premise: none; the page exposes readable source, and the reads of 2026-11-10 confirm its match, ancestor opening, and expansion restore. The distinct ancestor mark is a Veneer extension, and the rule that an explicit user change during filtering updates the restoration baseline is the shell's behavior, not the page's.

**Scope**

- Serve search over large loaded hierarchies.
- Source: see [Searchable filter tree view](https://uicookies.com/snippets/searchable-filter-tree-view/).
- Consumer: the shell's Contents search hand-rolls this candidate. The `#search` method of `app/browser/Showcase.ts` filters by replacing the tree's children, keeps an expansion baseline, and updates that baseline when a reveal happens during a search. The candidate has no dependency, and it moves first in the `tree` sitting.
- Existing: the `VeneerTreeInterface` type has no filtering API, and the `refresh()` method in `src/browser/VeneerTree.ts` derives each row's `hidden` state from expansion.
- Demonstrate the search consumer, and define the partial-lazy semantics at the sitting.

**Contract**

- Add a `filter(query)` method with optional `match(node, query)` and `describe` hooks.
- Include matched loaded rows plus their ancestors. Mark context ancestors distinctly from matches; the source marks none. Default to the source for a matching branch: it opens only for a matching descendant. Use the `computeMatch` function in `src/browser/helpers.ts` as the default matcher.
- Keep a separate temporary expansion projection. Clearing restores the user's expansion. An explicit user change during filtering updates the restoration baseline.
- Never fetch every lazy branch on each keystroke. Expose a partial-results description when unloaded branches remain.
- Emit one `filter` notification after projection, carrying the query, the match count, and the partial status. Selection stays unchanged.
- Suspend candidate C1 reorder while a nonblank filter hides siblings; never rank an incomplete view.

**Behavior**

- Arrow keys traverse the resulting visible tree. The input keeps focus while typing.
- When the active row disappears, fall back to a surviving ancestor on the next tree entry, and never steal input focus.
- Touch clears and searches through the same field.
- States: blank, matches, none, partial lazy results, disabled, pending existing loads.

**Risks**

- Counts that disagree with the visible rows.
- Overwritten expansion.
- Incompatible drag indices.

## C7: Checkbox hierarchy as explicit selection policy

Gap 74. Owner: `tree` at S12, with native `checks-radios` controls. Depends on: none; coordinate gap 71, because candidate C1 preserves check values by key. Unverified premise: none; the page exposes readable source, and the reads of 2026-11-10 confirm its cascade and mixed state. Assistive-technology exposure of the indeterminate state waits for S17, and the disabled-branch and lazy-branch rules of § Contract are Veneer policy with no page precedent. Demonstrate a real bulk-selection consumer before adoption. The policy is fail-closed: when Tree is not needed for the bulk-selection consumer, gap 74 closes under D4.

**Scope**

- Serve bulk resource selection over complete loaded subtrees.
- Source: see [Tri-state checkbox tree](https://uicookies.com/snippets/tri-state-checkbox-tree/).
- Existing: Tree separates its tab stop (the `active` getter of the `VeneerTreeInterface` type) from current and selected state, the `VeneerTreeOptions` type holds lifecycle hooks only, and no aggregation API exists.
- Cover loaded, complete subtrees. Selecting every future descendant of a lazy branch needs a separate owner policy.
- Add no permission model.

**Contract**

- Add an optional `check` policy adapter over caller-owned keyed values. Tree owns no domain membership.
- Take checked and indeterminate values for native checkboxes from that owner.
- Fire a cancelable `check` event before a proposed value-set change, then `change` after owner acceptance.
- State the disabled-branch policy explicitly. Never select disabled children silently.
- Never report an empty, loading, or failed branch as fully checked.
- Candidate C1 preserves check values by key and never recalculates membership from visual rank.

**Behavior**

- Space toggles the active checkbox only in this explicit mode. Tree arrows keep navigating.
- Native click and tap use the same gate.

**Risks**

- Mixed-state semantics for unloaded nodes.
- Permission semantics.

## C8: Retained native file selection and preview lifecycle

Gap 75. Owner: `file-drop` at S11, after gap 54. Depends on: candidate C4 and a form-submit consumer that proves batch delivery insufficient. Unverified premise: the synchronization of the native `FileList` with the displayed files; the reads of 2026-11-10 confirm the image-preview page's object-URL creation and revocation, and the page never revokes on unload, so revoking on destroy is Veneer's addition. The candidate is fail-closed: when a browser refuses the `DataTransfer` assignment, gap 75 closes under D4.

**Scope**

- Serve attaching files across several picker visits.
- Source: see [Drag and drop file upload](https://uicookies.com/snippets/drag-and-drop-file-upload/) for the file list and [Image upload preview](https://uicookies.com/snippets/image-upload-preview/) for the preview.
- Existing: Intake resets the picker and delivers an immutable batch, as the test titled `delivers immutable picker and fixture-drop snapshots and resets same-file selection before hooks` in `tests/src/browser/VeneerIntake.test.ts` shows, and the `VeneerIntakeInterface` type exposes no retained list.
- Add a retained-selection composition and leave Intake's default unchanged.
- Gap 75 adopts the preview lifecycle as part of this candidate. The preview lifecycle builds after retained selection is accepted, and only when the specimen shows images.
- Own no upload network and no cover-photo policy.

**Contract**

- A separate selection owner exposes the `files` list and the `remove(file)` and `clear()` methods, and reports the `change` and `error` events.
- The owner accepts Intake batches atomically and writes the native input only after successful acceptance.
- Keep its retained count limit separate from candidate C4's batch count: it resolves under E5 as the plugin's `limit`, the host's `data-vn-limit`, then the factory's `limit`.
- File identity is the `File` reference; name and size alone cannot prove two files identical. Deduplicate nothing.
- `multiple` and the retained limit refuse an accepted batch, never a removal.
- Destroy leaves the input's files in place.
- In native-form submission mode, the displayed files and the submitted `FileList` stay equal. When synchronization is unsupported or refused, refuse the update and never display unsent files.
- Create preview URLs only for accepted files. Revoke them on replacement, removal, and destroy. Never use them as persistence ids.

**Behavior**

- Remove is a native button, so Enter, Space, and tap work.
- When the removed row held focus, focus the next removal control or the chooser.
- States: empty, filled, refused, disabled, preview pending, preview error.

**Risks**

- Two owners of the input files.
- Preview URL leaks.
- Submit and reset inconsistency.
- Duplicate-domain policy.

## C9: Optional action submenu and contextual invocation

Gap 76a (contextual invocation over a flat borrowed root) and gap 76b (submenus under Menu-owned input). Owner: `dropdowns` at S12, gap 76a first and gap 76b after it. Depends on: complete action-menu accessibility evidence; the build borrows the root Dropdown through the scope that gap 35 supplies. Only gap 76b needs the input-route wrapper that `.orkestrel/veneer/designs/bootstrap.md` § Menu describes, and gap 76b closes under D4 when its one-input-owner probe fails or no nested-action consumer exists. Unverified premise: the Bootstrap 5 script of the nested-menu page, which the reads of 2026-11-10 did not read; Shift+F10 and long press on the platform (S17); and the RTL rule, which has no source. The nested markup is verified, and the reads confirm the plain-CSS script's keys, typeahead, hover delay, Escape, Tab, and focus return. The page's radio policy (a radio item closes the menu) matches neither the source nor the APG, so the sitting states Veneer's own.

- Ruling of 2026-12-25, unit `menus`: the Dropdown engine owns submenu levels, their keys, their pointer intent (`BOOTSTRAP_DROPDOWN_HOVER_DELAY`), and their inline form on a narrow screen, because it already owns every key of the root and one owner handles each key. The Menu extension owns the contextual target, the pointer origin, and the originating focus alone. Read each line of this file that gives Menu a submenu duty as superseded by this ruling; `tests/fixtures/matrices/dropdown.md` and `menu.md` hold the contract.

Bootstrap-side design: `.orkestrel/veneer/designs/bootstrap.md` § Menu: distinct input ownership over a borrowed root. Level-by-level closing with the `Escape` key and the typeahead hold only under the input ownership that section settles.

**Scope**

- Serve nested actions and a contextual action menu with focus and dismissal that follow one owner.
- Source: see [Nested dropdown submenus](https://uicookies.com/snippets/nested-dropdown-submenus/) and [Right-click context menu](https://uicookies.com/snippets/right-click-context-menu/).
- Existing: the `BootstrapDropdownInterface` type in `src/browser/types.ts` has no recursive action-menu policy.
- Prefer flat menus until the consumer demonstrates the need.

**Contract**

- Add an explicit Veneer `menu` composition that borrows the scope's Dropdown instance for the root. Ordinary Bootstrap dropdowns stay unchanged.
- Bootstrap owns root show, hide, and placement. The extension alone owns opted-in submenu visibility, checked and radio state projection, and item navigation.
- API: `open(item)` and `close()` methods; `describe` and optional `context` options; a cancelable `select` event and a `change` event after acceptance. Gap 76a builds the `context` option over a flat root, and a capability arrives with its first consumer, so gap 76b adds the submenu levels, the `open(item)` and `close()` methods, and the input-owner wrapper.
- Leave domain actions with the caller.

**Behavior**

- Arrow Up, Arrow Down, Home, and End traverse enabled items. Typeahead searches labels.
- Logical forward and back keys open and close submenus, with RTL direction resolved a single time.
- The `Escape` key closes one level, then the root. Tab leaves.
- Tap or click opens a submenu explicitly. Hover is optional and never necessary.
- Checked and radio items stay open by explicit policy. The source closes the menu on a radio item and the APG closes it on Enter, so the sitting states the policy.
- Below 600 px the source turns submenus into inline lists; use that as the narrow-screen answer.
- Enable context mode separately on named targets. It supports the Menu key, Shift+F10, and secondary click, and returns focus to the originating target. Never intercept secondary click globally. Open the borrowed root Dropdown on an authored element anchor; the source places its menu at the pointer, and this design does not.
- Defer long press until movement, cancellation, and scroll arbitration are proved.
- States: closed, open, submenu, disabled, checked, mixed.

**Risks**

- Double key handling.
- Parent auto-close.
- Clipping.
- Inaccessible narrow-screen nesting.

## C10: Tabs overflow composition

Gap 77. Owner: `navs-tabs` at S12. Depends on: a demonstrated narrow layout that cannot wrap or scroll, which the sitting's need probe proves before the parking proof runs; the build borrows the Dropdown through the scope that gap 35 supplies. Unverified premise: the overflow-tabs page. No read opened its card, so the legend keeps it unverified, and the Tabs pack page describes only one design that folds overflowing tabs into a More menu by measured widths (idea 282; `.orkestrel/veneer/research/uicookies-premises.md` § Candidate C10).

Bootstrap-side design: `.orkestrel/veneer/designs/bootstrap.md` § Overflow: preserve Tab selection and keyboard candidates.

**Scope**

- Serve compact, dense navigation.
- Source: see [Overflow tabs with more menu](https://uicookies.com/snippets/overflow-tabs-more-menu/).
- Existing: the `BootstrapTab` class owns selection and keys (the `#keydown` method in `src/browser/bootstrap/BootstrapTab.ts`), and Dropdown owns the menu. No fitting controller exists.
- Never switch tabs into an accordion.

**Contract**

- Add an optional `overflow` composition over authored Tab instances, with a `refresh()` method and an optional minimum-visible count.
- Measure without destructive node replacement.
- Folded tabs are parked (`.orkestrel/veneer/designs/bootstrap.md` § Overflow: preserve Tab selection and keyboard candidates), never hidden in place (idea 200). They keep their ids and panel association. Visible proxy buttons reference their keys and activate the existing Tab API.
- Keep the selected tab visible. Keep a focused tab visible until focus leaves, or move focus only after a deliberate proxy selection.
- Use a normal Bootstrap Dropdown menu.
- Reconcile proxies after the accepted `shown` event, never after a vetoed show.
- Add no selection authority and no rewritten Bootstrap key handler.

**Behavior**

- Keyboard input uses stock visible-tab navigation plus the native menu controls. Touch taps the proxies.
- A `change` event can report folded ids after layout. Fabricate no `shown.bs.tab` event.
- States: fits, overflow, zero-width, deferred, disabled; long localized labels; dynamically inserted tabs.

**Risks**

- Resize loops.
- Focus loss.
- Proxy and ARIA disagreement.

## C11: Optional Resizer bounds and coarse keyboard step

Gap 78. Owner: `data-tables` at S11, after gap 64's control floor. Depends on: gap 64. Unverified premise: none; the source page is verified, and the reads of 2026-11-10 did not re-read it, so it serves as attribution only. Demonstrate the bounds consumer before adding the option surface, and keep Splitter gap 53 separate. The candidate is fail-closed per option: `max` and `coarse` each need their own consumer, and an option without one is not built.

**Scope**

- Serve wide keyboard adjustments and explicit column constraints.
- Source: see [Resizable table columns](https://uicookies.com/snippets/resizable-table-columns/).
- Existing: Resizer measures columns and keeps the total width. The `VeneerResizerOptions` type in `src/browser/types.ts` offers `min` in CSS pixels and `step` as a percentage. The `#keyboard` method in `src/browser/VeneerResizer.ts` returns on `shiftKey`.
- Keep percentage and constant-width semantics; copy no fixed pixels.
- Concern Resizer only.

**Contract**

- Add an optional `max` option: a percentage upper bound consistent with the percentage `sizes` getter of the `VeneerResizerInterface` type.
- Add an optional `coarse` option: a positive percentage-point step.
- Preserve the percentage `step`, the measured content minimum, and the paired, constant-total behavior.
- The effective bounds are the intersection of the configured cap, the content floor, and adjacent-column feasibility. Refuse an invalid combination at configuration rather than squeeze content.
- Pointer and touch use the same bounded proposal.
- Reuse the `resize`, `change`, and `end` events, cancellation, and accessible value reporting. Add no persistence.

**Behavior**

- Shift+Arrow applies the `coarse` step only when configured. Ordinary arrows, Home, End, and the Enter reset stay.
- States: minimum, maximum, content-limited, disabled, resizing, canceled.

**Risks**

- Confusing pixel and percent units.
- Making a responsive table infeasible.

## C12: Wrapped-grid Drag geometry

Gap 79. Owner: `sortable-list` at S12, after gap 50. Depends on: candidate C2. Unverified premise: none; the reads of 2026-11-10 confirm the grid-reorder page's keyboard row stepping and its pointer midpoint logic. The Alt-key moves and the nearest-center rule are Veneer's own, since the page counts a row from items that share one top offset. The candidate is fail-closed: when linear mode serves the wrapped specimen under a real pointer drag, gap 79 closes under D4.

**Scope**

- Serve photo and document tile ordering.
- Source: see [Grid reorder](https://uicookies.com/snippets/drag-and-drop-grid-reorder/).
- Existing: the `#axis` method in `src/browser/VeneerDrag.ts` resolves a single axis, and the `#slot` method compares a linear sequence of rectangles.
- Add no grid section.
- Exclude masonry and a CSS order that differs from DOM order.
- Candidate C1's tree policy and this grid policy are mutually exclusive on one host.
- Demonstrate the tile consumer, and prove adjacency against measured rectangles.

**Contract**

- Add an opt-in `layout: 'grid'` geometry policy and leave linear mode unchanged.
- Determine the rendered rows and the nearest insertion positions from measured rectangles. DOM order stays the order owner.
- Give RTL, writing mode, and variable tile sizes explicit tie-breaking.
- Resize during an active gesture invalidates and remeasures the target, and never commits a stale slot.
- Reuse selection, commit, the `start`, `move`, and `end` events, and the touch threshold and cancel paths.

**Behavior**

- Alt+Left and Alt+Right move one visual neighbor. Alt+Up and Alt+Down use the nearest center in the adjacent rendered row.
- Native command buttons stay a sequential fallback.
- States: empty, one tile, wrap, uneven final row, disabled, selected group, resized mid-gesture.

**Risks**

- Promising masonry or spatial order from CSS geometry.

## C1 builder brief

Gap 71 points here for the complete design.

### Existing contracts the build must preserve

- Tree reads a flat preorder of direct `role="treeitem"` children. The `aria-level` attribute identifies the hierarchy, and no level can be skipped: the `readTreeEntries` helper in `src/browser/helpers.ts` throws on a level gap or a nested row.
- The `refresh()` method in `src/browser/VeneerTree.ts` computes sibling position and set size, branch state, and hidden descendants. Tree owns navigation, roving focus, lazy loading, cancellation, and cleanup. Its `active` row is not selected state.
- Drag freezes membership before start. The `#resolve` method in `src/browser/VeneerDrag.ts` calls the `selection` handler, which receives only the host (the `VeneerDragSelectionHandler` type in `src/browser/types.ts`), so it cannot derive the grabbed subtree in general.
- The `#slot` method measures every direct child, collapsed descendants included, and steps to direct-child slots rather than sibling-branch boundaries.
- The `VeneerDragProposal` type carries order but no parent or depth.
- Commit is synchronous and verified. The `#relocate` method calls `commit` and compares the rendered keys, and the `#finish` method reports the `moved` outcome only for a verified result. A false or mis-rendered result never earns success.
- An `end` listener that only calls the `tree.refresh()` method is insufficient. It can accept an invalid reparent after a flat movement, split a branch, count hidden descendants as ranks, or focus the wrong row.
- Wrapping descendants in nested lists violates Tree's anatomy.

### Public contract and composition

- Opt in through the Tree `reorder` option on the `VeneerTreeOptions` type: `reorder: { depth?, accept?, commit?, describe? }`. Omitting it keeps the existing navigation-only Tree.
- The `depth` field is a positive maximum level. Omitting it sets no extra cap.
- The `accept(proposal)` predicate is a pure structural and domain admission predicate.
- The `commit(proposal)` callback is the sole optional application ordering owner and follows Drag's synchronous acceptance contract (the `VeneerDragCommitHandler` type).
- The `describe` hook localizes positions and refusals.
- Add no default domain capacity rule.
- The `tree.can(node, placement)` and `tree.move(node, placement)` methods share one resolver.
- A placement is the object `{ parent, before }`. The `parent` field is an existing eligible row or the root. The `before` field is a direct child of that parent, or absent to append.
- Node identity is a stable key in model mode and the exact row in DOM mode. Make the modes explicit in the public declarations, and accept no ambiguous mixed identity.
- The `can` method is side-effect free and never invokes the `commit` callback. The `move` method returns true only for an accepted, verified structural change.
- Tree obtains or reuses Drag through the nearest scope's cross-kind context. Read the scope borrowing that gap 35 supplies: the `create` callback of `PluginInput` in `src/browser/types.ts` receives the originating registry, and the `createVeneerPalettePlugin` function in `src/browser/plugins.ts` borrows its Modal through the `context` method of that registry. Recreate no document registry.
- Tree destroys only a Drag it created.
- An existing ordinary Drag on the same host must carry compatible ownership and an explicit structural binding. Otherwise fail construction rather than install a competing listener.
- Refactor Drag's internal resolution seam so a structural policy supplies membership, valid slots, structural commit verification, final focus, and announcement data.
- Keep that seam an internal typed collaboration between the two engines; publish no general plugin framework.
- Keep ordinary Drag options and event meanings intact.
- Route every Tree reorder entry point through the same seam. Add no second pointer implementation to Tree.

### Group and depth rules

1. One movable root plus every following preorder row with a greater level forms its subtree. The subtree stops at the first row with an equal or smaller level. Membership includes collapsed descendants; only visible rows take part in hit testing.
2. The first accepted scope moves one subtree. Arbitrary multi-selection is a flat-Drag capability, not a forest selection policy. A later forest extension removes selected descendants whose ancestors are already selected, validates sibling-root constraints, and preserves root order.
3. Move up and move down exchange the whole subtree with the immediately preceding or following sibling subtree. A move never makes the branch a child as a side effect.
4. Indent makes the branch the last child of its preceding eligible sibling; no preceding sibling makes it unavailable. The target must explicitly accept children, and no leaf silently becomes a folder. The default branch test uses existing branch and lazy metadata, with an opt-in author marker for an empty container.
5. Outdent makes the branch the next sibling after its old parent subtree. A root cannot outdent. The old parent's remaining descendants and the moved subtree each stay contiguous and keep their internal relationships.
6. Reparent shifts every moved row's level by one common delta. Require `newRootLevel >= 1`, and, when `depth` caps the tree, `newRootLevel + relativeSubtreeHeight <= depth`. Check the entire subtree, not only its root.
7. Reject before mutation: a self or descendant parent target, a `before` key outside the chosen parent, a duplicate key, a disabled root, a forbidden destination, a no-op placement, a stale snapshot, and an invalid preorder. As the initial conservative rule, refuse a branch that contains a disabled movable descendant rather than skip its disabled state silently.
8. Same-tree reparent is the initial deliverable. Cross-tree transfer requires both scoped peers, compatible policies, the same application owner, unique keys, and an explicit ownership handoff for lazy-loaded rows. Never mark that optional phase complete because flat Drag can cross hosts.
9. Track whether rows are author-owned, model-owned, or Tree-created lazy results. The `destroy()` method in `src/browser/VeneerTree.ts` removes Tree's lazy rows. Initial DOM mode permits moving a fully loaded authored branch with its owned descendants. It refuses placing an authored branch beneath a temporary lazy-created parent, and it refuses extracting lazy-created rows from their loading branch. Such moves need an explicit promotion and ownership contract before they survive teardown. Model-owned rows that the application renders follow the application's lifetime.

Example preorder of section titles, each number a level: `Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)`.

- Move the section `Guides` down: `Reference, Events, Guides, Setup, Install, Archive`.
- Indent the section `Archive` under `Reference`: `Guides, Setup, Install, Reference, Events, Archive(2)`.
- Outdent the section `Events`: `Guides, Setup, Install, Reference, Events(1), Archive`; `Events` follows the remaining subtree of `Reference` at level 1.
- Each case preserves the original child order.

### Pointer, touch, and keyboard

- Expose before, inside, and after targets on each visible eligible row. Before and after refer to that row's whole subtree. Inside appends to an eligible branch.
- A narrow top or bottom region selects before or after. The central region offers inside only for a branch.
- Show one plain insertion cue and its intended parent. Horizontal pointer drift alone never changes depth.
- Keep Drag's handle gating, pointer threshold, touch and pen cancellation, and edge scrolling. Hide no content to imitate a tilted ghost.
- A collapsed branch is a valid inside target when fully known. After an accepted reparent it opens, so the moved active branch stays visible.
- An empty tree has a root target with gap 9's target size and hint.
- Hover never loads or mutates a lazy branch. Refuse an operation that touches a pending or unresolved subtree or target, announce that loading is needed, and let the user expand or load and retry. Refusing keeps membership finite and verifiable.
- Unmodified arrows, Home, End, typeahead, `*`, Enter, and navigation links keep Tree's behavior. The `#keyboard` method in `src/browser/VeneerTree.ts` returns on every Alt-modified key, so the structural shortcuts collide with no stock key.
- Add explicit Move up, Move down, Indent, and Outdent buttons and the structural shortcuts only in reorder mode.

Reorder mode adds these inputs:

| Input                                  | Structural action                                                          |
| -------------------------------------- | -------------------------------------------------------------------------- |
| Alt+Up / Alt+Down                      | Move the current branch among siblings.                                    |
| Alt+logical-forward / Alt+logical-back | Indent / outdent, with RTL direction resolved a single time.               |
| Native Move up/down buttons            | Same sibling resolver.                                                     |
| Native Indent/Outdent buttons          | Same parent and depth resolver.                                            |
| `Escape` key during a pointer preview  | End the preview with unchanged structure; emit no success notification.    |

- Map Space to no pickup; uiCookies maps it, and this design does not copy that. Tree is a navigation composite, and Drag already offers immediate keyboard moves.
- Treat each accepted shortcut as a complete transaction. The `Escape` key afterward is not an undo command.
- Exclude grip and command activation from branch toggling and link navigation in reorder mode. The `#click` method in `src/browser/VeneerTree.ts` activates or toggles the closest treeitem even for a descendant control.
- Make one physical input produce one proposal. Recognize commands explicitly and never rely on bubbling order.
- A grip is not a second selected treeitem.

### Mutation owner, events, and cancellation

**DOM ownership**

- The structural operation performs the contiguous row move and the level update in one guarded synchronous transaction. Tree reconciles branch metadata only against the complete resulting preorder.
- Record the original order, levels, and expansion for recovery if an internal mutation fails. Roll back only while the captured ownership and revision still match. If reentrant application work took ownership, stop and report interruption; never overwrite it.
- Accepted DOM order and levels are persistent document state, not temporary projection. Rebase the projection journal for the committed structural values so destroy never pairs the committed order with stale levels.
- Ordinary focus, visibility, and metadata projections restore only while owned. The `destroy()` method in `src/browser/VeneerTree.ts` restores its projection journal through the `restoreVeneerProperties` helper; implement and prove the committed-value distinction in the engine, never in a consumer's `end` listener.

**Model ownership**

- Emit a frozen proposal with the root key, the ordered member keys, the source and destination parent keys, the `before` key, the levels before and after the move, the sibling position, and the input kind.
- Invoke the single `commit` callback one time. The application updates parent and sibling order and synchronously renders the complete projection.
- Tree and Drag verify keys, preorder, levels, and parent relationships. A flat-order check alone is insufficient.
- A false return or a mismatched rendering ends without success. Mutate no application data to compensate.
- Asynchronous persistence is application work after the application's own accepted local transaction, never an unawaited engine commit.

**Event order for a valid move**

1. The existing Drag `start` event captures the root and the full branch membership.
2. The existing cancelable Drag `move` event, followed by the proposed cancelable Tree `move` event that carries the semantic placement before and after the move. Either veto prevents all mutation.
3. The sole owner commits; verify order and structure; Tree reconciles visibility, metadata, and the structural focus target.
4. The proposed Tree `change` event reports the accepted placement and ranks; the existing Drag `end` event reports its verified outcome. Emit one localized move announcement after the same verification.

**Cancellation**

- Tree's lazy `request`, `load`, and `error` events keep their existing meaning.
- Emit no `change` for a refusal or a no-op, and no success sentence for canceled or interrupted work.
- Reentrant destroy, scope loss, foreign insertions, lazy completion, or stale keys invalidate the session before commitment.
- A pointer preview changes only the cue; it never persists placements repeatedly.

**Focus**

- The `refresh()` method in `src/browser/VeneerTree.ts` can focus the active row, and the `#restore` method in `src/browser/VeneerDrag.ts` restores Drag's captured focus. Structural mode makes one final focus decision after verification.
- Tree keeps the moved root active. A focused surviving grip or command can stay focused, except that candidate C2 moves focus to the grip before disabling its command.
- If focus left the component intentionally, never steal it back.

### Position readouts and accessibility

- Tree owns the `aria-level`, `aria-posinset`, `aria-setsize`, and `aria-expanded` attributes, visibility, and its one row tab stop.
- Structural position counts direct siblings, never every flattened descendant.
- A rank can be a consumer-rendered `position of total` or a path such as `2.3`. Neither becomes a persistent id.
- Recompute the affected source and destination sibling ranks only after the accepted order.
- Announce the branch name, the destination parent, the sibling position and count, and the descendant count when useful. Never announce a flat-row total such as `3 of 12` from the `VeneerDragAnnouncement` type in `src/browser/types.ts`.
- Use `role="tree"` only for a real hierarchical navigation or selection experience with the matching key contract.
- A ranked flat list stays an ordered or unordered list with native command buttons and Drag. A group card can move its nested content as ordinary DOM without claiming tree semantics. A nested visual list alone does not need Tree.
- Add no deprecated grabbed or dropeffect semantics, and never confuse drag state with the `aria-selected` attribute.
- Describe the available movement keys through a named help region, and give commands action-specific names.
- Hidden descendants are structurally included and absent from the navigation order.
- Keep branch expansion and selected or current state independent of movement.
- Native links keep modified-click behavior.

### Required proofs before acceptance

Each claim needs the following counterexamples and evidence:

| Claim to prove                       | Required counterexamples and evidence                                                                                                                                                                                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whole-branch membership is correct   | Leaf; collapsed branch; a branch of three levels; no following sibling; disabled descendant; malformed level gap; ancestor and descendant selected together, refused under the initial single-root scope.                                                                                                   |
| Reorder and reparent keep structure  | Up and down across sibling subtrees; indent into an empty eligible branch; outdent after the parent's remaining descendants; cycle refusal; whole-subtree depth cap; no-op; root boundary. Assert parents and levels as well as order.                                                                      |
| All input routes agree               | Real mouse, touch, and pen paths where supported; trusted Alt keys and button Tab and Enter; RTL; empty root target; cross-container attempt refused in the initial scope; no accidental branch toggle or link navigation.                                                                                   |
| Commit truth holds                   | Veto at both gates; owner returns false; owner returns true without rendering; missing and duplicate keys; wrong levels with correct flat order; scope change; reentrant destroy; external mutation during preview. No false success, focus, or announcement.                                                 |
| Lazy ownership is safe               | Pending and unresolved branches refused; completion invalidates captured membership; expand or load, then retry; authored-under-temporary-parent and lazy extraction refused; teardown releases only owned children and engines. Cross-tree lazy transfer stays unaccepted until separate ownership-handoff proofs exist. |
| Accessibility matches the structure  | One tree tab stop; visible traversal only; unaffected link behavior; correct sibling position, set size, and depth; command focus before disable; no unsolicited focus; one announcement; the list variant retains list semantics. Include platform announcement readings at S17 when unavailable at S12.   |
| Teardown restores committed state    | Destroy and reboot preserve committed order and levels together; restore transient authored attributes and disabled buttons; handle moved branches that contain lazy-created rows, observer reentry, and DOM and model ownership. No duplicated Drag or child registry registration.                        |
| The accepted order serves a consumer | Reference specimen plus a navigation-outline consumer; long labels, narrow viewport, both color modes, and reduced motion. Capture these through the journey workflow in the implementation lane.                                                                                                            |
