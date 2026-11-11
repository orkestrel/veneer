# uiCookies premise reads for candidates C1 to C12

This file holds the 2026-11-10 reads of the external premises of candidates C1 to C12. The `planner` ruling of 2026-11-11 rests on it (`.orkestrel/veneer/plan.md` § State). `.orkestrel/veneer/designs/engines.md` owns the designs, `.orkestrel/veneer/research/uicookies-engines.md` owns the comparison and the legend, and `.orkestrel/veneer/research/uicookies-packs.md` owns the pack and catalog reads.

The premise ids (C1-a, C2-a, and so on) belong to this file. Each premise quotes the design as it read before the ruling, and cites its place by section, never by line.

## Method and limits

- The reads covered public pages only. Nothing was signed in, downloaded, or run, and no code was copied. The web-fetch agent read the pages as the WebFetch stand-in (13 calls), and no site refused.
- Each fetch returned about the first 39,000 characters verbatim and the remainder as a model-written summary. A ruling rests on verbatim page text unless it says "summary".
- The uiCookies pages carry a date ("All three versions", Sep 25, Oct 16, or Oct 19, 2026). No page labels it "last updated", and some dates come from the summary portion only. Read each date as a version date.
- Read date for every source below: 2026-11-10.
- The reads refute the design's claim that candidate C6 and candidate C7 have "no readable code or observed interaction". Each page exposes readable HTML, CSS, and JavaScript, and this file describes the behavior read from that source in words.

## Candidate C1: Structural Tree and Drag composition

The opening line of § C1 names no unverified premise. Two embedded external claims about uiCookies and the platform were checked.

**C1-a** — "Arbitrary depth, indent, and outdent are Veneer extensions that no uiCookies page demonstrates." (§ C1, Scope)

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/. The markup has exactly two levels: a sections list whose items each hold a pages list. A script comment says it works "at any depth", but the demo shows none deeper. No indent or outdent control exists. The ranking is one flat list.
- If refuted: nothing changes; the extension would have prior art.

**C1-b** — "Map Space to no pickup; uiCookies maps it, and this design does not copy that." (§ C1 builder brief, Pointer, touch, and keyboard)

- Ruling: **confirmed**.
- Evidence: the same page. The handle is a button, and a script comment says Space or Enter picks up, arrows move, Space or Enter drops, and Escape restores. Left and Right in the pages lists move a page to the previous or next section.
- If refuted: nothing changes; the decision not to copy stands.

**C1-c** — "Add no deprecated grabbed or dropeffect semantics" (§ C1 builder brief, Position readouts and accessibility)

- Ruling: **confirmed**.
- Evidence: https://www.w3.org/TR/wai-aria-1.2/ (W3C Recommendation, 06 June 2023). The `aria-grabbed` and `aria-dropeffect` attributes are each marked "[Deprecated in ARIA 1.1]". The marker names 1.1, not 1.2.
- If refuted: the rule would need another reason to hold.

**Unread.** Filegrove, a linked download whose folder-move rule blocks moving a folder into its own descendant, was not followed. The rule matches rule 7 of § C1 builder brief, Group and depth rules.

## Candidate C2: Selection-aware command availability and ranks

The opening line of § C2 reads: "the source page is verified for end-position and rank behavior."

**C2-a** — end-position and rank behavior of the nested-sortable page

- Ruling: **confirmed**, consistent with the design's claim.
- Evidence: https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/. Ranks renumber after every move from a change handler. Each row has Move up and Move down buttons. At the ends the script sets `aria-disabled="true"` on the blocked button and the click handler returns early, so there is no wrap and no announcement from the button. The "already first" and "already last" message belongs to the keyboard path.
- If refuted: nothing; the design depends on page wording only for end-position disabling.

## Candidate C3: Listbox candidate exclusion

**C3-a** — "the command-palette page's grouped-search ... behavior" (§ C3, opening line)

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/command-palette-menu/. The page has three groups ("Navigation", "Actions", "Help") with visible headings. The script hides any group with no visible option after filtering. Matching is a case-insensitive substring test on label text. A "No results" line appears when nothing matches. Arrow keys move an active descendant while focus stays in the input, and both wrap.
- If refuted: the `exclude` contract's "hide a group that has no included match" would lose its prior art and stay valid as a Veneer rule.

**C3-b** — "the command-palette page's ... recent-item behavior" (§ C3, opening line)

- Ruling: **refuted**. The page has no Recent group.
- Evidence: the same page. The word "Recent" appears in none of the markup, script, or description. The three groups are Navigation, Actions, and Help.
- Consequence: § C3, Scope cited this page as the source for the Palette's Recent group while the query is nonblank, and that citation is unsupported. The design already said the Recent need stands without the page, so gap 36 rests on `VeneerPalette`'s own `#arrange` method, not on uiCookies. The ruling of 2026-11-11 rewords the source note to cite the page for grouped search alone.

## Candidate C4: Per-host Intake limits

The opening line of § C4 reads: "the source page is verified for per-input limits."

**C4-a** — per-input limits on the drag-and-drop file-upload page

- Ruling: **not re-read in this unit**, because the brief assigned only unverified premises. The design recorded it as verified at an earlier sitting, and the ruling treats it as attribution only. https://uicookies.com/snippets/drag-and-drop-file-upload/ is the page to re-read for a fresh reading.
- If refuted: only the Source attribution changes; `data-vn-size` and `data-vn-count` are Veneer's own host attributes.

## Candidate C5: Closed-vocabulary multiple selection

The opening line of § C5 names no unverified premise. The reads checked the platform facts that the contract leans on.

**C5-a** — "Use `aria-multiselectable`, persistent selected state, and one active descendant." (§ C5, Contract)

- Ruling: **confirmed**; listbox support for `aria-multiselectable` is **unconfirmed verbatim**.
- Evidence: https://www.w3.org/WAI/ARIA/apg/patterns/listbox/. A multi-select listbox should set `aria-multiselectable` to true. The page says DOM focus "is functionally distinct from the selected state", and that `aria-activedescendant` is an alternative to moving DOM focus. Selection may use `aria-selected` or `aria-checked`, not both, and the APG recommends `aria-checked` for multi-select as a convention only. https://www.w3.org/TR/wai-aria-1.2/ lists `aria-multiselectable` verbatim for `tree` and `tablist`. The listbox support rests on a summary.
- If refuted: the Listbox active and chosen factoring would need another ARIA attribute. Not expected.

**C5-b** — keyboard facts: "Space and Enter toggle", "Ctrl+A applies only to a select-only trigger", "PageUp and PageDown" (§ C5, Behavior)

- Ruling: **partly confirmed; the rest is the design's own**.
- Evidence: the same APG page. Space toggles the focused option. Ctrl+A is optional and may also deselect all when all are selected. Shift+Down, Shift+Up, and Shift+Space are optional. The page lists no Enter toggle and no PageUp or PageDown guidance. Home and End are strongly recommended past five options, and type-ahead is recommended.
- Consequence: Enter-as-toggle, PageUp, and PageDown are Veneer choices, and their proofs belong to the sitting.

## Candidate C6: Hierarchy-aware Tree filtering

**C6-a** — "match ... behavior" (§ C6, opening line)

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/searchable-filter-tree-view/. The query is lowercased and trimmed, then matched as a case-insensitive substring against each item's name label only. Secondary text is not searched. Only the first occurrence in a label is highlighted. Non-matching items are hidden.

**C6-b** — "ancestor ... behavior" (§ C6, opening line)

- Ruling: **confirmed with divergence**.
- Evidence: the same page. Ancestors are opened, not marked. A group opens only when a descendant matches. When a group's own label matches and nothing beneath it does, the group stays closed and its contents stay hidden. A summary on the page claims they "remain available beneath it", and the verbatim script contradicts it.
- Consequence: § C6, Contract requires "Mark context ancestors distinctly from matches". The page does not, so that mark is a Veneer extension. The page also hides a matched group's contents, while the design's "matched loaded rows plus their ancestors" leaves the choice open. The ruling defaults to the source: a branch opens only for a matching descendant.

**C6-c** — "expansion-restore behavior" (§ C6, opening line)

- Ruling: **confirmed**.
- Evidence: the same page. When the query first becomes non-empty, the open or closed state of every group is recorded. Clearing the field restores that state and discards the record. Escape in the field clears it and triggers the restore.
- **Not demonstrated:** the design's "An explicit user change during filtering updates the restoration baseline" (§ C6, Contract). The page shows no such rule, so that sentence is **unverified**, and a browser test of the Veneer build settles it.
- Other page facts: no arrow-key logic of its own; result counts go to a polite status line after 250 ms; the chevron animation honors reduced motion.

## Candidate C7: Checkbox hierarchy as explicit selection policy

**C7-a** — "the tri-state page's cascade ... behavior" (§ C7, opening line)

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/tri-state-checkbox-tree/. A change on any checkbox copies its checked state to every checkbox inside that item and clears their indeterminate flags. Changes propagate upward: a parent is checked only when all its direct children are checked.

**C7-b** — "the tri-state page's ... mixed-state behavior" (§ C7, opening line)

- Ruling: **confirmed**.
- Evidence: the same page. A parent gets the native indeterminate flag when it is unchecked but at least one child is checked or itself indeterminate. CSS draws a dash for the `:indeterminate` state. A checked-over-total leaf tally is hidden from assistive technology, and a status line summarizes the count.
- Platform: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox says the indeterminate state is script-only ("it cannot be set using an HTML attribute") and "purely a visual change" with no effect on form submission. MDN does not say how it is exposed to assistive technology. That exposure is **unverified** and waits for a screen-reader reading at S17.

**C7-c** — behavior the page does not cover

- Ruling: **unverified by any page**.
- Evidence: the same page has no lazy or unloaded nodes, no disabled nodes, and no custom key handlers (native checkbox and button elements only). https://www.w3.org/WAI/ARIA/apg/patterns/treeview/ does not discuss checkbox trees, tri-state, or `aria-checked="mixed"` on a tree.
- Consequence: the disabled-branch policy and the rule that an empty, loading, or failed branch is never fully checked (§ C7, Contract) are Veneer policy with no external precedent, and the sitting proves them with its own consumer.

## Candidate C8: Retained native file selection and preview lifecycle

**C8-a** — "the image-preview page's object-URL creation and cleanup behavior" (§ C8, opening line)

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/image-upload-preview/. Previews come from `URL.createObjectURL`, one URL per file, kept in a map. Removal revokes that file's URL and deletes the entry. In the single-image cover, accepting a new file revokes each previously held URL. No unload or pagehide handler exists, so nothing is revoked on unload. The page never mentions FileReader.
- Consequence: § C8, Contract says "Revoke them on replacement, removal, and destroy". The page covers the first two, and revoking on destroy is Veneer's addition.

**C8-b** — other page behavior that bears on the design (not named as premises)

- Evidence: the same page. The grid holds up to 8 photos and syncs `input.files` through a `DataTransfer` object on removal. Removal announces in a polite live region and moves focus to the next remove button, or to the input when none remain. Duplicates are detected by name and size. The design (§ C8, Contract) rejects name-and-size identity, so Veneer diverges deliberately. Focus after removal matches § C8, Behavior.
- Platform: https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static says `revokeObjectURL` releases the object URL, does nothing on an already revoked one, and is Baseline widely available since July 2015. The MDN page for `HTMLInputElement.files` (https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/files) describes `files` as readable and says nothing on assignment.
- Ruling for "the displayed files and the submitted `FileList` stay equal ... When synchronization is unsupported or refused" (§ C8, Contract): **unverified**. The page assigns through `DataTransfer`, which shows the technique exists in practice, but no cited specification text was read. A browser test that assigns a `DataTransfer` file list to a file input on the supported browsers, then reads `FormData` and a form reset, settles it.

## Candidate C9: Optional action submenu and contextual invocation

The opening line of § C9 names two groups of unverified premises and says "The nested markup is verified."

**C9-a** — nested-menu script: directional keys

- Ruling: **confirmed** (plain-CSS script, verbatim).
- Evidence: https://uicookies.com/snippets/nested-dropdown-submenus/. On a top-level trigger, ArrowDown opens and focuses the first item, and ArrowUp opens on the last. In a menu, Up and Down wrap, and Home and End jump to the ends. ArrowRight on a submenu item opens it and focuses its first item. ArrowLeft closes the current submenu, and at top level it does nothing. The fetch cut off the Bootstrap 5 script, so that script was **not read**.
- Platform: https://www.w3.org/WAI/ARIA/apg/patterns/menu/ agrees on Right to open and Left to close. The APG page has **no RTL note**, so "RTL direction resolved a single time" (§ C9, Behavior) is a Veneer rule with no cited source. A browser test with `dir="rtl"` settles it.

**C9-b** — typeahead

- Ruling: **confirmed** (plain-CSS script, verbatim).
- Evidence: the same page. A single printable character with no Ctrl, Meta, or Alt moves focus to the next item whose text starts with it, starting after the current item and wrapping. The APG menu pattern lists type-ahead as optional.

**C9-c** — checked items

- Ruling: **confirmed, with divergence**.
- Evidence: the same page. A checkbox item toggles and the menu stays open. A radio item sets itself, clears its group, and then **closes** the menu. The demo markup has no checkbox or radio items, so this lives in the script only. The APG says Space on a `menuitemcheckbox` or `menuitemradio` keeps the menu open and Enter activates and closes the menu.
- Consequence: "Checked and radio items stay open by explicit policy" (§ C9, Behavior) matches neither source exactly. The words "explicit policy" make it a Veneer choice, and the sitting states it.

**C9-d** — hover delay

- Ruling: **confirmed**.
- Evidence: the same page. Hover applies only to submenu triggers inside a menu. Resting the pointer opens the submenu, and leaving schedules the close after 250 ms, so a diagonal path into the submenu does not snap it shut. Touch is excluded. Below 600 px the CSS turns submenus into inline lists.

**C9-e** — Escape and Tab

- Ruling: **confirmed**.
- Evidence: the same page. Escape closes the innermost submenu and returns focus to its trigger, and at top level it closes the menu and returns focus to the button. Tab inside a menu closes all open menus. Tab on the top-level trigger itself is not handled (a reading of the code, untested). The APG says Tab closes all menus and submenus, and Escape closes the menu containing focus.

**C9-f** — context menu: point placement

- Ruling: **confirmed**.
- Evidence: https://uicookies.com/snippets/right-click-context-menu/. A `contextmenu` listener on a focusable area cancels the default menu and opens a fixed-position menu (230 px wide) at the pointer, clamped to the viewport with an 8 px margin. Focus moves to the first item.
- Consequence: the source places at the pointer. The design anchors the borrowed Dropdown to an authored element and promises no pointer-coordinate placement (`.orkestrel/veneer/designs/bootstrap.md` § Menu), so point placement is not a premise of the design.

**C9-g** — Menu key and Shift+F10

- Ruling: **confirmed on the page; the platform part is unverified**.
- Evidence: the same page. The area handles the ContextMenu key and Shift+F10, prevents the default, and opens the menu 24 px right and 24 px below the area's top-left. https://developer.mozilla.org/en-US/docs/Web/API/Element/contextmenu_event says the event fires on right-click "or by pressing the context menu key" and does not mention Shift+F10. The keyboard menu appears at the bottom left of the focused element, and Firefox shows its own menu without firing the event when Shift is held with a right-click.
- Settled by: a keyboard reading in Chrome, Firefox, and Safari on Windows and macOS (S17), and by the sitting's probe of whether the Menu key and Shift+F10 arrive as a `contextmenu` event.

**C9-h** — long press

- Ruling: **confirmed on the page; the platform is unverified**.
- Evidence: the same page. A touch `pointerdown` starts a 500 ms timer that opens the menu at the touch point, and `pointerup`, `pointerleave`, and `pointercancel` cancel it. The page sets `-webkit-touch-callout` and `user-select` to none. The page's own cancel list has no movement threshold or scroll arbitration, which matches "Defer long press until movement, cancellation, and scroll arbitration are proved" (§ C9, Behavior). MDN's `contextmenu` page is silent on touch long press and on iOS Safari. A device reading settles it (S17).

**C9-i** — context-menu focus return

- Ruling: **confirmed**.
- Evidence: the same page. Escape, Tab, or choosing an item returns focus to the area. A pointer-down outside or focus leaving the menu closes it without moving focus, and a window resize closes it.

## Candidate C10: Tabs overflow composition

The opening line of § C10 reads: "the source page is verified."

**C10-a** — overflow-tabs page

- Ruling: **unverified**. The reads of 2026-11-10 did not re-fetch https://uicookies.com/snippets/overflow-tabs-more-menu/, and no earlier read opened the card: `.orkestrel/veneer/research/uicookies-snippets.md` records it as "not opened here", and the row of `.orkestrel/veneer/research/uicookies-collections.md` reads `described`. The Tabs pack page says one design folds overflowing tabs into a "More" menu by measured widths (`.orkestrel/veneer/research/uicookies-packs.md` § Tabs), which is a description and no read of the card. The legend of `.orkestrel/veneer/research/uicookies-engines.md` keeps an unopened card unverified, and idea 282 holds the read.
- If refuted: only the Source attribution changes; the overflow composition is Veneer's own design.

## Candidate C11: Optional Resizer bounds and coarse keyboard step

The opening line of § C11 reads: "the source page is verified."

**C11-a** — resizable-table-columns page

- Ruling: **not re-read in this unit**, for the same reason as C4-a. https://uicookies.com/snippets/resizable-table-columns/ is the page to re-read.
- If refuted: only the Source attribution changes; `max` and `coarse` are Veneer percentage options.

## Candidate C12: Wrapped-grid Drag geometry

**C12-a** — "the grid-reorder page's keyboard row stepping" (§ C12, opening line)

- Ruling: **confirmed**; the nearest-center rule is **unverified**.
- Evidence: https://uicookies.com/snippets/drag-and-drop-grid-reorder/. Handles are native buttons. Space or Enter picks up and drops, arrows move, and Escape cancels and announces the cancel. In grid roots (`data-dd="grid"`), Up and Down jump a whole visual row, with the row length counted from the items that share the first item's top offset. In plain lists and in wrap roots, Up and Down move one item. Left and Right move one item in sequence, and across lists only when a root has several. Losing focus during a keyboard move drops the item.
- Divergences the design owns, which are not refuted premises: the page picks up with Space or Enter and moves with plain arrows, while § C12, Behavior uses Alt+arrows with immediate moves. The page's row length rests on one shared top offset, which suits uniform tiles, and the design's "nearest center in the adjacent rendered row" and its handling of variable tile sizes have no page precedent. A proof against measured rectangles in a browser test settles the nearest-center rule, as § C12, Scope already requires.

**C12-b** — "the pointer midpoint logic is verified" (§ C12, opening line)

- Ruling: **confirmed**.
- Evidence: the same page. Grid and wrap roots compare the pointer's horizontal position with the hovered item's horizontal midpoint, and lists compare vertically. A drag starts after 6 px of movement, hovering empty list space appends, and a `data-dd-max` limit blocks full lists.
- ARIA on the page: `aria-pressed` on handles during pickup, an `aria-label` "Move" plus the item name, an `aria-describedby` to an instruction, and an assertive live region. No explicit roles.

## Summary

| Id    | Candidate | Premise                                                      | Ruling                                              |
| ----- | --------- | ------------------------------------------------------------ | --------------------------------------------------- |
| C1-a  | C1        | No uiCookies page shows arbitrary depth or indent            | confirmed                                           |
| C1-b  | C1        | uiCookies maps Space to pickup                               | confirmed                                           |
| C1-c  | C1        | `aria-grabbed` and `aria-dropeffect` are deprecated          | confirmed                                           |
| C2-a  | C2        | End-position and rank behavior                               | confirmed                                           |
| C3-a  | C3        | Grouped-search behavior                                      | confirmed                                           |
| C3-b  | C3        | Recent-item behavior                                         | **refuted** (no Recent group on the page)           |
| C4-a  | C4        | Per-input limits                                             | not re-read                                         |
| C5-a  | C5        | `aria-multiselectable`, selected against active descendant   | confirmed (listbox support unconfirmed verbatim)    |
| C5-b  | C5        | Space, Enter, Ctrl+A, PageUp, and PageDown keys              | partly confirmed; PageUp, PageDown, and Enter are Veneer's own |
| C6-a  | C6        | Match behavior                                               | confirmed                                           |
| C6-b  | C6        | Ancestor behavior                                            | confirmed with divergence (ancestors opened, not marked) |
| C6-c  | C6        | Expansion-restore behavior                                   | confirmed; the baseline-update rule is unverified   |
| C7-a  | C7        | Cascade behavior                                             | confirmed                                           |
| C7-b  | C7        | Mixed-state behavior                                         | confirmed; assistive-technology exposure unverified |
| C7-c  | C7        | Lazy, disabled, and keyboard coverage                        | unverified by any page (Veneer policy)              |
| C8-a  | C8        | Object-URL creation and cleanup                              | confirmed (no unload revoke)                        |
| C8-b  | C8        | Input `FileList` synchronization                             | unverified; a browser test settles it               |
| C9-a  | C9        | Directional keys                                             | confirmed (RTL has no source; Bootstrap 5 script unread) |
| C9-b  | C9        | Typeahead                                                    | confirmed                                           |
| C9-c  | C9        | Checked items                                                | confirmed with divergence (a radio item closes)     |
| C9-d  | C9        | Hover delay                                                  | confirmed (250 ms close)                            |
| C9-e  | C9        | Escape and Tab                                               | confirmed                                           |
| C9-f  | C9        | Context-menu point placement                                 | confirmed (not a premise of the design)             |
| C9-g  | C9        | Menu key and Shift+F10                                       | confirmed on the page; platform unverified          |
| C9-h  | C9        | Long press                                                   | confirmed on the page; platform unverified          |
| C9-i  | C9        | Context-menu focus return                                    | confirmed                                           |
| C10-a | C10       | Overflow-tabs page                                           | unverified (the card was never opened)              |
| C11-a | C11       | Resizable-columns page                                       | not re-read                                         |
| C12-a | C12       | Keyboard row stepping                                        | confirmed; the nearest-center rule is unverified    |
| C12-b | C12       | Pointer midpoint logic                                       | confirmed                                           |
