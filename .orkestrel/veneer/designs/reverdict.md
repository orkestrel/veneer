# Re-verdict items

S16 judges these items in one pass on the whole-matrix capture.

## Scope

- The items are the visual round's repaired findings. Each lane judges only its own items, plus any regression of an item already listed.
- Prices' states take their own design verdict, line density included: `prices-screen`, `prices-editing`, `prices-unsaved`, `prices-invalid`, `prices-duplicate`, `prices-discard`, `prices-saved`, and `prices-empty`.
- Capture states carry S2's accepted ids: the renamed section ids and the `remote-suggestions-loading`, `remote-suggestions-aborted`, `remote-suggestions-results`, and `remote-suggestions-empty` states. `GROUPS` in `app/browser/constants.ts` holds the ids; commit `39fda8e` applied the renames.
- A state cell that adds `at 390` narrows the judgment to the 390 variant.
- A state cell that reads `none` names the artifact the item reads in place of a PNG.
- A commit in an item cell is the repair the item judges. The capture decides the verdict.
- Judge each item as rendered. Carry each rejection as follow-up work; fix nothing inside the re-verdict.

## Design items (D)

Judge subjective fit: hierarchy, spacing, alignment, and Bootstrap-native treatment.

| Id   | Capture state | Item |
| ---- | ------------- | ---- |
| D-1  | `contents-current`, `contents-panel`, `go-to-open`, `go-to-filtered`, `go-to-recent`, `command-palette-open`, `command-palette-recent`, `autocomplete-open`, `autocomplete-folded`, `combobox-open`, `mail-screen`, `mail-reader`, `dispatch-screen`, `dispatch-shipments`, `accounts-screen`, `article-screen`, `files-selected`, `workspace-clean`, `navs-tabs-current`, `pagination-current`, `navbar-current`, `list-group-current`, `tree-expanded`, `scrollspy-rest`, `board-selection` | Every active list, option, sidebar row, and Contents link uses Bootstrap's solid active fill; a Contents current link is a `nav-pills` pill in the rail gutter. A selected Board card keeps the `border-primary` and `bg-primary-subtle` classes until S15, where the ruling of 2026-11-10 replaces them with `text-bg-primary` (see § Corrections). Commit `bac985b`. |
| D-2  | `go-to-filtered`, `combobox-open`, `autocomplete-folded`, `suggestion-lists-matched` | On a solid active option the match mark has no fill and the same weight as the row beside it. Commit `bac985b`. |
| D-3  | `tree-expanded`, `details-open`, `records-details`, `board-runs-open` | Tree rows, disclosure summaries, and table detail toggles share one chevron that points with the reading direction and turns down when open. Commit `bac985b`. |
| D-4  | `go-to-open`, `go-to-filtered`, `go-to-recent`, `command-palette-open`, `command-palette-recent` | Go to options sit in a 16px glyph slot under the group label's text, with the title indented 32px. Flat Command palette Actions sit at the frame edge. Reference rows use a `hash` glyph. Commit `7a369fb`. |
| D-5  | `go-to-open`, `command-palette-recent`, `remote-suggestions-loading` | Go to and Command palette group labels are `dropdown-header` text in the secondary color. The remote loading row is a spinner beside "Loading ports…". Commit `291e69d`. |
| D-6  | `go-to-open`, `go-to-filtered`, `go-to-recent`, `command-palette-open`, `command-palette-recent` | Go to and the Command palette show a one-row key-hint footer, with Esc shown only from the `sm` breakpoint up. The palette hints are keycaps. Commit `9e8b34e`. |
| D-7  | `focus-ring-focused`, `flush-controls-focused`, `sign-in-refused`, `splitter-disabled`, `reboot-invalid`, `contrast` | Focus is Bootstrap's soft halo and focus border in every pack, with no solid or black ring. One Half's halo is its primary at opacity 0.25, and its focus border is that primary tinted halfway toward white. Commits `2ccd3ad`, `8487696`. |
| D-8  | `contrast`, `checks-radios`, `board-selection`, `buttons` | Unchecked checks and radios inside the `contrast-check` scope draw their boundary in the secondary color. Outline buttons inside the `contrast-outline` scope draw their ink toward the emphasis color, so their contrast exceeds Bootstrap's outline ink. Commit `d7e6925`. |
| D-9  | `clipboard-copy-copied`, `commands-copied`, `article-copied` | A successful Copy shows its affirmative word on the button in the success treatment, and the sentence beside the button is visually hidden. Commits `291e69d`, `375e1ba`. |
| D-10 | `workspace-remove-confirmation` | Workspace Remove is armed in place: the same danger outline, a warning triangle, and the word Confirm, with the consequence in the status and no dialog. Commit `375e1ba`. |
| D-11 | `settings-screen`, `settings-invalid`, `settings-pending`, `settings-canceled`, `settings-conflict`, `settings-reloaded`, `settings-error`, `settings-retried`, `settings-recovery`, `settings-recovered`, `one-half-settings` | Settings keeps one control bar. A failed save is a danger alert with Retry inside. A conflict or an unreadable draft is a warning alert with a warning triangle. Digest cadence shows Weekly selected. Save shows a small spinner while a save is in flight. Commit `fd6d03f`. |
| D-12 | `sign-in-invalid`, `mail-compose-invalid`, `accounts-editor-invalid`, `settings-invalid` | Each error summary is an alert with an icon and a heading, and it leads the fields. Commit `bd5406f`. |
| D-13 | `files-rejected`, `files-over`, `files-full`, `workspace-failed`, `workspace-dirty`, `workspace-search-empty` | A Files refusal and a failed Workspace save are danger alerts. A drag over Files tints the whole window. A withheld document row is dimmed. Commit `efed52a`. |
| D-14 | `records-screen`, `records-selected`, `records-reviewed`, `records-undo`, `records-empty`, `records-details` | Record status badges keep their own fill on a selected row. The empty filter result is one footer row inside the table. An open detail row is a tertiary panel that striped and hover paints skip, and its note stays sticky on the owning row. Record columns do not drift at the width that fits the table. Clear and Reset share a trailing edge, and the range sentence shares the pager row. Commits `9aa9b7c`, `8d01f7f`. |
| D-15 | `records-details`, `dispatch-screen`, `dispatch-shipments`, `dispatch-undo`, `dispatch-menu`, `one-half-dispatch`, `accounts-screen`, `accounts-saved`, `accounts-detail`, `accounts-editor-invalid` | Dispatch and Accounts tables take the resizer's edge dividers and one-line dates. An open record detail shows the sheet chevron over a Collapse panel. Commit `7aac01b`. |
| D-16 | `files-selected`, `files-empty`, `files-full`, `files-collapsed`, `files-restored`, `splitter-rest`, `splitter-resizing`, `splitter-collapsed`, `splitter-disabled` | The splitter is a full-length hairline with a short pill grip. The focused grip draws the soft halo. A hidden list leaves no inline gap. The Files split caps at 55 percent. Commit `492d85e`. |
| D-17 | `files-full`, `workspace-expanded`, `workspace-search-match`, `records-screen`, `accounts-screen`, `article-copied` | Scroll regions stay plain: no edge shadow on Files, Workspace, Records, Accounts, or the Article. Commit `b76f620`. |
| D-18 | `accounts-screen`, `dispatch-screen`, `dispatch-shipments`, `one-half-dispatch`, `mail-empty`, `mail-screen`, `records-empty`, `files-empty`, `files-rejected`, `workspace-empty`, `go-to-empty`, `contents-empty` | Accounts and Dispatch panes use one header with an `h3` heading, a hairline, and no shadow. Empty Mail, Records, Files, and Workspace states use one glyph, an `h6` heading, a short sentence, and one small button. Commit `edf9402`. |
| D-19 | `contents-panel`, `contents-current` | The Contents count reserves no band at rest, so the first group sits within 1rem of the field. Commit `9e8b34e`. |
| D-20 | `sign-in-screen`, `sign-in-invalid`, `sign-in-refused`, `sign-in-accepted`, `sign-in-created`, `records-screen`, `records-details`, `records-empty` | Narrower than the `lg` breakpoint, Sign in drops its empty status band and levels the panes only from the `lg` breakpoint. The accepted card sits inside the frame. The Records region follows the table instead of the fixed `svh-50` class. |
| D-21 | `settings-screen`, `dispatch-screen`, `dispatch-shipments`, `mail-screen`, `files-empty`, `workspace-clean`, `workspace-expanded`, `accounts-screen`, `article-screen` | On a phone, Settings, Dispatch, Mail, Files, Workspace, Accounts, and Article keep one toolbar row and natural status height, and Workspace stacks its title over Rename and Remove. |
| D-22 | `sizing`, `columns`, `spacing`, `navbar`, `shadows`, `tables`, `placeholders`, `close-button`, `color-background`, `object-fit`, `text`, `state-classes`, `images`, `figures`, `input-group`, `breadcrumb`, `overflow` | Sizing bars clip to the track and read apart from it in dark. Dark-surface specimens sit on a surface their fills clear. The `object-fit` specimen shows fill against contain. The Overflow section draws axis matrices of `ratio-4x3` frames for both axes and each axis alone, under 2500px. Commits `31de896`, `fdd914d`. |
| D-23 | `validation`, `themes-one-half` | One Half draws valid and invalid icons in that pack's feedback colors. Commit `31de896`. |
| D-24 | `status-dots-rest`, `steps-timeline`, `toast-queue-alert`, `toast-queue-ready` | Status marks are 1em Bootstrap Icon masks in the emphasis color. The current sequence step is the primary subtle triad at weight 600 over the solid current paint (gap 69 repaired it at S12, `e2b73ef`; see § Corrections). An alert toast uses the danger triad with the sentence "Dock 4 closes in ten minutes." Commits `c4b16ec`, `79079dd`. |
| D-25 | `tags-input-open`, `tags-input-committed`, `tags-input-duplicate`, `tags-input-maximum`, `keycaps`, `flush-controls`, `flush-controls-focused`, `meters`, `button-states`, `environments-reduced-motion` | A chip removes with a `btn-close` hit target. A keycap is a flat tertiary key. Flush controls are square until hover or focus. Meters fill with the `bg-*` class that clears 3:1. A busy button grows to fit Bootstrap's small spinner before its label. |
| D-26 | `reboot-rest`, `reboot-invalid`, `go-to-filtered` | A classless control's rest border is the `--bs-border-color` token, and One Half's highlight is the warning subtle pair. Commit `8d01f7f`. |
| D-27 | `scrollspy-rest`, `scrollspy-end`, `scrollspy` | Both Scrollspy regions scroll inside themselves from the `lg` breakpoint and take their natural height when narrower than the `lg` breakpoint. Commit `5527947`. |
| D-28 | `reference-composition` | The Reference index is cards of list-group links drawn from the rail registry, not a flat text directory. |
| D-29 | `javascript`, `javascript-disclosure`, `javascript-overlays`, `javascript-motion` | JavaScript draws its disclosure, overlay, and motion cards as top-level figures, not clipped in a nested ratio pane. |
| D-30 | `relative-time`, `form-state`, `form-state-dirty`, `form-state-invalid` | Relative time and Form state are framed figures, not a bare table and a bare form. |
| D-31 | `breakpoints-rest`, `splitter-rest`, `splitter-resizing`, `splitter-vertical`, `reboot-rest`, `reboot-invalid`, `file-drop-rest`, `file-drop-over`, `file-drop-accepted`, `file-drop-refused` | Breakpoints, Splitter, Reboot, and File drop each lead with their wide figure: the breakpoint strip, the side-by-side panes, the bare controls, and the drop area. Commit `5e14fc3`. |
| D-32 | `suggestion-lists-rest`, `suggestion-lists-matched`, `suggestion-lists-tall`, `suggestion-lists-flipped`, `suggestion-lists-source`, `scrollspy-rest`, `scrollspy-end` | Suggestion lists show the folded match, the height token, and the flipped list. Scrollspy shows the voyage log with Booked marked at rest and the last stage marked at the end. |
| D-33 | `themes`, `themes-one-half`, `color-modes`, `tokens` | Themes shows the Default pack beside One Half in both modes. Color modes shows a dark subtree, adaptive `text-bg-*` pairs, and the close button on a dark frame. Commit `3b603e6`. |
| D-34 | `stylesheets-rest`, `environments-rest`, `environments-reduced-motion`, `environments-forced`, `environments-coarse`, `options-rest`, `events-rest`, `events-logged`, `commands-rest`, `commands-copied` | Getting started shows the layer-order pair, the environments wall, the options table, the event log, and the command buttons. Commit `f9dfd58`. |
| D-35 | `dropdowns-options`, `offcanvas-options`, `carousel-options`, `modal-options`, `tooltips-options`, `popovers-options`, `navs-tabs-current`, `pagination-current`, `navbar-current`, `list-group-current`, `focus-management-menus`, `focus-management-trap` | The options of Dropdowns, Offcanvas, Carousel, and Modal, and the current-item figures of Navs, Pagination, Navbar, and List group, are open figures that draw the option or current item, not closed trigger rows. |
| D-36 | `arrival`, `one-half-arrival`, `go-to-open` | The header's theme controls show icons, and Go to shows a visible shortcut hint. Commit `affb2af`. |
| D-37 | `arrival`, `overview-stack`, `board-screen` | Overview is top-aligned. Its plates lead with figures and two-word links. A page gallery follows the hero. The inline Board stays. The Examples strip marks Board current. Commit `affb2af`. |
| D-38 | `page-footer` | Footer facts are separated by vertical rules. Commit `affb2af`. |
| D-39 | `arrival`, `board-screen`, `board-runs-open`, `mail-screen`, `dispatch-screen`, `accounts-screen`, `sign-in-screen`, `files-selected`, `workspace-clean` | The page intro, including the arrival and editor intros, is a compact heading and one wrapping row, so the product window starts at 230px at 1280. The Examples and Pages pills stay. Commit `affb2af`. |
| D-40 | `mail-screen`, `mail-reader`, `mail-empty` | Each Mail row has an initials avatar, an unread dot, and a label badge. The count says unread. The empty reader is centered. Reply is first. Compose matches the search height. Commit `192395e`. |
| D-41 | `article-screen`, `article-copied`, `article-handover` | Article's Share field shows a fixed sample address with Copy beside it. The code Copy sits in the block's corner. The author is initials with topic badges. Commit `192395e`. |
| D-42 | `mail-screen`, `mail-reader`, `dispatch-screen`, `dispatch-shipments`, `files-selected`, `workspace-clean` | Mail, Dispatch, Files, and Workspace windows take the `svh-lg-75` class from the `lg` breakpoint, and their panes take their natural height when narrower than the `lg` breakpoint, with one scroller. Commits `192395e`, `92eac59`, `c146fda`, `ddf3ad3`. |
| D-43 | `sign-in-screen`, `sign-in-accepted` | Sign in's brand panel holds a testimonial, initials, and a trust row. The form and the accepted card are centered. The accepted tabs are hidden. The panel does not repeat the brand. Commit `afba1b4`. |
| D-44 | `launch-screen`, `launch-annual` | Launch's hero splits into copy and a shipment visual. The testimonial is attributed. The featured badge is inset. Pricing actions align. Commit `afba1b4`. |
| D-45 | `launch-screen`, `sign-in-created`, `launch-contact-sent` | The dark carousel has no theme pin. A created account is a success alert. The sent confirmation keeps its icon and even spacing. Commit `afba1b4`. |
| D-46 | `launch-screen` | Terms sit in the pricing-card footers. Commit `afba1b4`. |
| D-47 | `board-screen`, `board-selection`, `board-group-moved`, `one-half-board`, `arrival` | Each Board card shows a tag, a stable id, and a stage mark. One Move menu replaces the per-card arrow buttons. Keyboard moves remain. Commit `38bffea`. |
| D-48 | `board-screen`, `arrival` | The empty Complete column is a dashed drop target. Commits `38bffea`, `ddf3ad3`. |
| D-49 | `board-selection` | The Board selection count is a badge in the toolbar. Commit `38bffea`. |
| D-50 | `dispatch-screen`, `dispatch-shipments`, `dispatch-undo`, `one-half-dispatch` | Each route row has a named progress bar. The figures note sits beside Period. Row actions are one outline menu that contains Copy. Narrow KPIs are two columns. The search hint sits under the field. Commit `92eac59`. |
| D-51 | `accounts-screen` | Narrower than the `md` breakpoint, Accounts is a card list, and Owner and Clear sit behind Filters. The desktop table stays. Commit `92eac59`. |
| D-52 | `dispatch-screen`, `dispatch-shipments`, `dispatch-menu` | Saved views stay visible as their own labeled group in the Dispatch sidebar. Commit `92eac59`. |
| D-53 | `board-screen`, `settings-screen`, `settings-error`, `settings-recovery`, `records-screen`, `sign-in-screen`, `launch-screen`, `mail-screen`, `mail-reader`, `article-screen`, `dispatch-screen`, `accounts-screen`, `files-selected`, `workspace-clean`, `workspace-dirty` | Board, Settings, Records, Sign in, Launch, Mail, Article, Dispatch, Accounts, Files, and Workspace use one filled primary and the `btn-outline-secondary` class for every other action. A destructive action uses a danger outline. Workspace's Clear and Files' Reset stay links. Commits `38bffea`, `afba1b4`, `192395e`, `92eac59`, `c146fda`. |
| D-54 | `workspace-search-match`, `workspace-expanded`, `workspace-clean`, `workspace-dirty` | A Workspace search match shows a snippet in the text. The editor fills the pane. Rename sits with a danger-outline Remove. Commit `c146fda`. |
| D-55 | `data-tables-ascending`, `data-tables-descending`, `data-tables-restored` | A sortable header shows a resting sort cue and keeps its width when another column sorts. Commit `ddf3ad3`. |
| D-56 | `sizing` | The Sizing specimen keeps its base bars on one baseline and presents responsive heights as breakpoint columns. Commit `343f27b`. |
| D-57 | `background` | The light Background gradient swatch sits on a colored base. Commit `1ad5c55`. |
| D-58 | `environments-reduced-motion` | Placeholder animation is removed under reduced motion, including the wave mask. Commit `6c5fde8`. |

## State items (S)

Judge objective truth: the state each capture claims is the state rendered.

| Id   | Capture state | Item |
| ---- | ------------- | ---- |
| S-1  | `article-copied`, `settings-pending`, `autocomplete-open`, `placeholders`, `spinners` | Every capture is taken with the pointer parked and transitions settled, and a spinner is held on its first frame. Commit `00d024d`. |
| S-2  | `editor-entry-closed`, `modal-entry-closed`, `overview-entry`, `card-editor-screen`, `launch-screen`, `launch-contact-sent`, `workspace-rename-collision`, `workspace-remove-confirmation`, `accounts-screen`, `accounts-editor-invalid` | Each page family uses one framing at a width. Overlay states frame the viewport. The closed editor entry is the viewport the reader lands in. Commits `00d024d`, `1ad5c55`. |
| S-3  | `files-over`, `workspace-failed` | The `files-over` state is a protocol drag with the pointer parked. The `workspace-failed` state is the kept draft after another writer replaced the saved text. Commit `00d024d`. |
| S-4  | `focus-ring-focused`, `clipboard-copy-copied`, `clipboard-copy-unavailable`, `data-tables-ascending`, `data-tables-descending`, `data-tables-restored`, `sortable-list-dragging`, `visually-hidden-skip-focused`, `visually-hidden-specimen-focused`, `form-state-dirty`, `javascript-disclosure`, `javascript-overlays`, `javascript-motion`, `article-end`, `workspace-empty` | Each state shows the condition it names: a focused ring, a finished copy, a missing clipboard, each sort step, a held drag, a focused skip link, a dirty form, each JavaScript card, the Article at the page end, and Workspace empty before focus moves to the `New` button. Commits `00d024d`, `1ad5c55`. |
| S-5  | `contents-panel`, `dispatch-menu`, `mail-reader`, `workspace-long-name`, `workspace-expanded` | Contents is the open panel. Dispatch Views and the Mail reader are drawers when narrower than the `lg` breakpoint and inline panes from the `lg` breakpoint. The long name is its own Workspace state. Commit `c78f03c`. |
| S-6  | none: the portfolio takes no xxl-width capture | The portfolio's evidence widths are 1280 and 390, so no capture is taken at 1440. Commit `00d024d`. |
| S-7  | none: the per-variant journey text, not a PNG | Journey artifacts record a tree for each Harborline page and each scroll region's offsets, because the capture browser hides scrollbars. Commit `00d024d`. |
| S-8  | `settings-screen`, `settings-invalid`, `settings-pending`, `settings-error`, `settings-conflict`, `settings-recovery`, `settings-recovered` | Across Settings states the first field stays at one offset, and Save is disabled when the draft is clean. Commit `fd6d03f`. |
| S-9  | `workspace-clean`, `workspace-saved`, `workspace-dirty` | Workspace Save and Discard are disabled while the document is clean or a save is in flight, and focus stays in the editor. Commit `efed52a`. |
| S-10 | `files-collapsed`, `files-restored`, `files-full` | Hide list, Show list, and a resize clear a Files refusal back to the neutral count. Commit `efed52a`. |
| S-11 | `workspace-search-empty`, `workspace-search-match` | The Workspace no-match Clear lines up with the first line of the message. Commit `efed52a`. |
| S-12 | `records-reviewed`, `form-state`, `sortable-list` | Mark reviewed is disabled when every selected record is already Reviewed. Form state leaves Save and Reset disabled under a clean form. The Sortable list disables an edge move that cannot run. Commits `9aa9b7c`, `31de896`. |
| S-13 | `accounts-screen`, `accounts-saved`, `dispatch-shipments`, `dispatch-undo` | After a rename the Account columns stay put, the 390 saved table is scrolled to the start, the sideways hint sits with the table, and Tracking number stays on one line. |
| S-14 | `mail-empty`, `mail-archived`, `mail-compose-suggestions`, `dispatch-undo`, `dispatch-shipments`, `sign-in-screen`, `sign-in-invalid`, `sign-in-accepted`, `article-screen`, `article-handover`, `article-end` | A no-match search empties the reader. Archive does not mark a hidden neighbor read. Suggestions open under the field. The Dispatch status stays one line at 390. Sign in holds one height from the `lg` breakpoint. The Article marks Intake at rest and Lessons at the end, with no viewport-tall spacer. Commit `f8a77dd`. |
| S-15 | `contents-panel`, `contents-current`, `arrival`, `focus-management-popover` | Contents arrives with every group collapsed and only the current group open. The focus-management popover capture is held open by keyboard focus. Commit `291e69d`. |
| S-16 | `sortable-list-dragging` | The sortable-list drag capture shows the insertion edge, because the hold targets the row rather than the handle's empty slot. Commit `9e8b34e`. |
| S-17 | `records-details`, `accounts-detail` | A detail row opens and closes through Collapse, and a filter or page change during the close does not leave the key open over a hidden panel. Commit `532f869`. |
| S-18 | `mail-compose-suggestions`, `mail-compose-invalid`, `clear-button-filled`, `clear-button-empty`, `clear-button-combobox`, `clear-button-guard`, `workspace-search-match` | Compose's To is Tags input over an open list. Clear empties a plain search or the combobox and leaves a read-only or disabled field unchanged. |
| S-19 | `mail-archived`, `dispatch-undo`, `accounts-saved` | Mail, Dispatch, and Accounts show the Toaster's receipt rather than a hand-rolled toast, including Undo on a delivery. |
| S-20 | `records-screen`, `records-selected`, `dispatch-shipments`, `accounts-screen`, `data-tables-selected` | Records, Dispatch, and Accounts use the table pager: Previous and Next go quiet at the ends, and the range sentence is the binding's output. |
| S-21 | none: test harness only | Window `error` listeners detach with the `removeEventListener` method, so a later uncaught error is counted. Commit `73509c3`. |
| S-22 | none: the 390 touch tap is a journey assertion, not its own state | A touch tap on Autocomplete waits until the list has stopped moving, so the first tap selects. Commit `d1ab90c`. |
| S-23 | none: a capture after Reset recipients restores the chip | After a native reset, Tags input draws the authored Harbor desk chip again. Commit `7125bf8`. |
| S-24 | none: a mid-drag removal or a retargeted Copy button | A copy button moved between two copiers returns to its resting label. A resizer drag ends when the separator is removed, the pointer capture is released, or the separator takes the `aria-disabled` attribute. Commit `6fb0bf9`. |
| S-25 | `page-footer` | The footer crop does not include a row of the following element. Commit `00d024d`. |
| S-26 | `toast-queue-ready`, `toast-queue-queued`, `toast-queue-alert`, `toast-queue-dialog` | The Toast queue section shows a resting stack, a waiting count past the limit, an alert kept after the ordinary receipt expires, and a dialog holding a receipt out of the stack. Commits `aef02c5`, `21640fa`. |
| S-27 | `log-tail-reading`, `log-tail-streamed` | The log tail keeps the reader's place while a line streams and offers Jump. Jump returns to the last entry and withdraws. Commits `aef02c5`, `6953db7`. |
| S-28 | `remote-suggestions-loading`, `remote-suggestions-aborted`, `remote-suggestions-results`, `remote-suggestions-empty` | A remote directory shows a loading row, a canceled query, replacement suggestions, and an empty response. Commit `83c2140`. |
| S-29 | `tree-expanded`, `tree-lazy-loaded`, `tree-lazy-failed` | The Tree section opens its folders, and a failed lazy load stays closed. Commit `94ea317`. |
| S-30 | `tags-input-open`, `tags-input-committed`, `tags-input-duplicate`, `tags-input-maximum` | Tags input shows an open suggestion list, a committed chip, a refused duplicate, and a refused reviewer past the maximum. Commit `53857f9`. |
| S-31 | `focus-management-confirmation`, `focus-management-hint`, `focus-management-trap`, `focus-management-menus` | Focus management shows an authored dialog with the `alertdialog` role and its initial focus, a hint that stays while hovered and closes on Escape, and a trap that keeps focus inside. Commit `0aba624`. |
| S-32 | `mail-compose-focus`, `mail-compose-invalid`, `mail-compose-suggestions` | Compose opens with authored focus in the field and returns focus to the folder heading when it closes. Commit `f2f3b7a`. |
| S-33 | `accounts-editor-invalid`, `accounts-detail` | The Accounts editor opens with authored focus and returns focus when it closes. Commit `d75cf12`. |
| S-34 | `visually-hidden-specimen-focused` | The reference specimen "Skip to the shipment list" is the focused control. Commit `1ad5c55`. |

## Inventory items (I)

Judge mechanical truth: copy, classes, icons, accessible names, and attributes.

| Id   | Capture state | Item |
| ---- | ------------- | ---- |
| I-1  | `sign-in-screen`, `sign-in-invalid`, `sign-in-refused`, `mail-compose-invalid`, `accounts-editor-invalid`, `settings-invalid` | Required labels say "(required)". The password control's name stays "Show password". The Sign in password summary entry focuses its field. Each blank field produces one summary entry in the reader's words. Commit `bd5406f`. |
| I-2  | `sign-in-screen`, `sign-in-refused` | The password control is Bootstrap's eye and eye-slash, with one accessible name and the `aria-pressed` attribute. |
| I-3  | `board-screen`, `records-screen`, `workspace-clean`, `arrival`, `contents-panel`, `go-to-open`, `launch-screen`, `article-copied`, `accounts-detail`, `mail-archived`, `dispatch-undo` | The Board count says "card" or "cards". Rows per page is labelled. The document list is a pressed group. Each destination has one `h1` heading. Contents is named Sections. Go to is named "Find a section". Launch and Article controls name their subject. A toast close names the notification. Dates share one helper. The Accounts drawer has one footer action. Commit `24f09f1`. |
| I-4  | `combobox-open`, `autocomplete-open`, `arrival`, `contents-panel` | Combobox and Autocomplete use example placeholders, and run labels and the One Half control use the reader's words. Commit `24f09f1`. |
| I-5  | `popovers`, `tooltips`, `navs-tabs`, `list-group`, `navbar`, `toasts`, `alerts`, `typography`, `overflow`, `collapse` | Static previews are out of the tab order. Every tablist is named by its figure. The toast status is named by its heading. A dismiss control names its object. Danger uses the octagon. Sideways-scroll hints appear only on rows that scroll. The preview label reads "Static", not "Frozen". The typography specimen uses `p.display-*` selectors. Commit `bb55173`. |
| I-6  | `dispatch-menu`, `dispatch-screen`, `mail-compose-invalid`, `mail-compose-suggestions`, `launch-annual`, `command-palette-open` | Dispatch's drawer is named Views. Compose's Send and Cancel sit in the modal footer. The annual price says it is rounded. The reference palette field is named by its prompt. Commit `1ad5c55`. |
| I-7  | `files-selected`, `files-restored`, `files-empty` | File details omit the Name row because the header already names the file. Commit `492d85e`. |
| I-8  | `files-empty`, `accounts-screen` | The empty details line is "Add a file to see its details." The Accounts status states the filter scope instead of "All 12 accounts shown." Commit `efed52a`. |
| I-9  | `records-empty` | The filtered-empty Records row offers Clear filters inside the table, and the scroll hint is hidden when there are no rows. Commit `9aa9b7c`. |
| I-10 | `settings-screen`, `settings-invalid`, `sign-in-screen`, `sign-in-invalid`, `sign-in-created` | Settings panes and the Sign in sizer are hidden with the `level` cell, and they carry neither the `inert` attribute nor the `aria-hidden` attribute. Commit `42b0054`. |
| I-11 | `workspace-remove-confirmation`, `workspace-dirty`; none for the armed first press of Compose, the Accounts editor, the card editor, Resolve, Reset, Discard, and Reload, and for the bulk Undo toast | A dirty Compose, Accounts editor, or card editor arms Cancel from Close, Escape, or the backdrop. Resolve, Files Reset, Records Reset, Settings Discard and Reload, Workspace Discard, and the Tags input and Form state Reset buttons arm on the first press and act on Confirm. Accounts bulk Assign and Move offer Undo. Commit `a1e495d`. |
| I-12 | `workspace-remove-confirmation` | While Confirm is armed, the accessible name of a host with an `aria-label` or `aria-labelledby` attribute is the armed word, and it returns to the resting name on disarm. Commit `277421d`. |
| I-13 | `article-copied`, `clipboard-copy-copied`, `clipboard-copy`, `commands-copied` | While a button shows Copied, its accessible name is that word, and the Clipboard copy figure states the 2000 ms default. Commit `6fb0bf9`. |
| I-14 | `mail-reader` | Mail's tracking Copy button has the id `mail-copy-tracking`, and the adjacent `output` element names it with the `for` attribute. Closed; see § Corrections. Commit `5159737`. |
| I-15 | `dispatch-shipments`, `article-copied`, `clipboard-copy-copied`, `command-palette-open` | Dispatch row Copy buttons and the Article and palette Copy controls each have their own output association. |
| I-16 | `contents-panel`, `mail-screen`, `go-to-open`, `clear-button-filled`, `floating-labels`, `reboot-rest` | Search and filter fields carry the autofill-ignore attributes. Specimen passwords sit in their own `method="dialog"` form. A search followed by Clear hides the native cancel button. Commit `291e69d`. |
| I-17 | `focus-management-confirmation`, `focus-management-hint`, `focus-management-menus`, `progress`, `scrollspy`, `borders`, `sizing`, `state-classes`, `buttons`, `navbar` | Figures that show a Veneer class, attribute, token, or export carry the Veneer badge, and an empty "What it toggles" cell is a dash named None. Commit `291e69d`. |
| I-18 | `files-selected` | On a selected Files row, Remove takes the `btn-outline-light` class so the glyph clears the solid fill. Commit `bac985b`. |
| I-19 | `files-rejected` | A Files refusal of more than one file is a list of "name: reason" rows inside the danger alert. Commit `edf9402`. |
| I-20 | `contrast` | The Contrast lead says the opt-in scopes raise check and radio boundaries and outline buttons. |
| I-21 | none: the guide and the skill, not a PNG | The capture table in `guides/veneer.md` § Capture portfolio has a row for every capture state. `skills/enterprise-veneer/SKILL.md` § Compose the surface teaches solid active paint and Bootstrap's own ring, and names tenets H9 and H10 for the hidden Copy sentence and the two-press Confirm. Commit `779a29a`. |
| I-22 | `reference-composition`, `contents-panel`, `go-to-open`, `mail-screen` | The rail is the area groups and the reference groups of the `GROUPS` registry in `app/browser/constants.ts`. Section titles and leads match that registry. The What runs here disclosure of the Mail example lists `createVeneerTagger` as Tags and `createVeneerToaster` as Toaster. |
| I-23 | `contents-panel`, `contents-current`, `contents-filtered`, `contents-empty` | Contents is a flat tree of groups and links, and its field clears through the clear command. Commit `feb522a`. |
| I-24 | `contents-panel` | `contents-index` is not a capture state; the open Contents capture is `contents-panel`. Commit `c78f03c`. |
| I-25 | `combobox-open` | A listbox's active option carries the `aria-selected="true"` attribute. Commit `343f27b`. |
| I-26 | `settings-pending` | A button with the `aria-disabled` or `aria-busy` attribute uses Bootstrap's disabled paint and keeps its width and focus. Commit `6c5fde8`. |

## Settle items (U)

Judge each item as found; no repair is claimed. An item reads `RENDERED-PROVEN` when the whole-matrix capture shows the finding resolved. An item reads `OPEN(CAPTURE, OBSERVATION)` when it does not, where CAPTURE names the capture state and OBSERVATION states what still shows.

| Id  | Capture state | Item |
| --- | ------------- | ---- |
| U-1 | `dropdowns`, `modal`, `offcanvas`, `popovers`, `tooltips`, `collapse` | The reference overlay triggers are solid grey secondary buttons. Unsettled against the `aeaae4c` commit. |
| U-2 | `reference-composition`, `buttons`, `sizing`, `overflow`, `tables`, `images` | Reference layout findings, unsettled against the `aeaae4c` commit: stretched reference cards, the "On this page" strip, mixed matrix headers, sparse static previews, and odd last cards. |
| U-3 | `buttons`, `javascript`, `sortable-list`, `meters` | Reference specimen findings, unsettled against the `aeaae4c` commit: icon-less native buttons, the empty fullscreen preview, the sortable-list arrow cluster, and a range readout. |
| U-4 | `dispatch-screen` at 390 | Switch to sits on its own row under the Dispatch title. The user's ruling keeps the control and the metric info buttons. |
| U-5 | `workspace-long-name` | A long Workspace file name is truncated beside Rename and Remove. |
| U-6 | `settings-screen`, `settings-error` at 390 | Settings shows a large blank band, and the status sits apart from Save and Discard. |
| U-7 | `files-empty`, `files-selected` at 390 | Files shows a reserved status band in the window. Unsettled against the Files window repair in the `edf9402` commit. |
| U-8 | `article-screen`, `article-comparison` at 390 | Related reading and the comparison caption wrap. |
| U-9 | `accounts-screen`, `accounts-saved` at 390 | Selection, status, and the pager read as separate bands after the native pager of S-20. |

## Corrections

- I-14 is closed. Mail's tracking Copy button has the id `mail-copy-tracking`, and its adjacent `output` element carries the `for="mail-copy-tracking"` attribute (commit `5159737`; `app/browser/pages/mail.html`; asserted in `tests/app/browser/Mail.test.ts`).
- D-10 judges the in-place armed Confirm on Workspace Remove, not an authored dialog with the `alertdialog` role. Workspace Remove opens no dialog. The authored dialog of S-31 is the reference specimen in Focus management.
- D-1's Board clause is ruled: the selected Board card takes Bootstrap's solid fill, `text-bg-primary`, at S15 (`.orkestrel/veneer/plan.md` § State, Selected Board card paint). At S16, judge the rendered card against the solid fill and report a tint that still shows.
- D-24 judges the current sequence step as built: `src/styles/components/_steps.scss` paints the primary subtle triad on the `aria-current="step"` item at weight 600. Gap 69 repairs it to Bootstrap's solid active paint at S12. Repaired 2026-11-17 by U1b (`e2b73ef`): the current-step block is deleted, and `_current.scss` paints the step solid with Bootstrap's `.active` sibling seam. At S16, judge the solid paint and report a primary subtle triad that still shows.
- The journey-repair work is closed by commits `94ef70f` and `cfb9973`. No item judges it.
- Held rulings are decisions, not defects. Report none of these as a rejection:
  - A refusal that names one file is not promised to fit one line at 390. I-19 covers the multi-file refusal list.
  - Column drift in the Records table below the width that fits it is accepted. D-14 covers the fitting width.
  - Bootstrap's navbar text example stays unnamed and keeps its Bootstrap example markup (tenet B1).

## Lanes

Each lane judges its own items only. Tenets W3 and W4 and chunk S16 in `.orkestrel/veneer/plan.md` § Sequence route each lane to a model; this file assigns none.

| Lane | Items | Order |
| ---- | ----- | ----- |
| Design | D-1 to D-58, U-1 to U-3, and U-6 to U-9 | Runs on the whole-matrix capture. |
| State truth | S-1 to S-34, U-4, and U-5 | Runs on the whole-matrix capture. |
| Inventory | I-1 to I-26 except I-21, with I-14 read from the accessibility snapshot | Runs after the State truth lane. |

I-21 sits outside the Inventory lane: the guide and the skill cover it, and `npm run test:guides` reads it.
