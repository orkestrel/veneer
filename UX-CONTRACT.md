# Workbench behavior

## Ownership

Showcase mounts and destroys the production composition used by browser proofs. Veneer owns Bootstrap interaction and presentation; Form owns values, validation, touched state, dirty state, reset, and acknowledged submissions; Table owns row data and its sort, filter, selection, expansion, and paging managers. Workspace owns saved text for the page-session document example. The app owns example policy and persistence.

## Navigation and feedback

Empty hash and #overview show the opening and the shared Board. #board shows that mounted Board without the opening. Settings, Records, Workspace, Files, the Reference index, and every retained reference section occupy separate destinations. Native hash links and browser history select mounted wrappers; hidden wrappers withhold inactive controls. Keep every reference section hash stable. Contents search filters navigation only, folds case and accents, matches every word in any order, offers Clear, reports no results, moves focus to the first match on Enter, and preserves the active task and draft. Go to, from md through its header button and at any width through Control+K or Command+K while no drawer or dialog is open, is an accelerator over the Contents destinations: it finds the same destinations for the same query, lists up to five recent destinations of this page session, and lands like a Contents link with focus on the destination heading. Narrow navigation uses real Offcanvas dismissal, focus return, backdrop, scroll lock, and breakpoint cleanup.

The skip link focuses the active main region without changing destinations. A section-local anchor resolves its owning destination. Malformed or unknown fragments show an explicit missing-destination page with Overview and Reference recovery links. Route projection settles departing overlays before hiding their owners and releases acquired fullscreen or wake resources through their controllers. In-app navigation preserves mounted drafts and session models without an unsaved-loss prompt.

Light and Dark act immediately and persist locally when storage is available. One Half acts immediately beside either mode and persists on its own. A storage refusal preserves the usable current choice and reports that it could not be remembered. English is the interface locale. Native select popups use operating-system presentation.

Use native links for navigation and buttons for actions. Keep visible focus and labels. Each task owns a stable polite output for success or recoverable failure. Invalid fields retain input, expose associated text errors, and receive focus after a rejected submission. No browser alert, confirm, or prompt is used.

## Board

Board is sample data for this page session. Stable card keys survive edits and movements. Labelled native checkboxes select within one stage; selecting a different stage replaces selection, and Clear selection clears it. A selected anchor moves the source-ordered group; an unselected anchor moves alone. Checked identities survive accepted movement. One synchronous commit owns cross-list order and renders the exact accepted keyed order. Drag, Alt arrows, and visible movement buttons share that path. Previous/Next cross the nearest unselected sibling outside the span; First/Last compact members at an edge. Empty columns remain drop targets. Group feedback names the accepted card count, destination, and occupied positions. Interruption asks the person to check positions and retry; it never reports success or promises rollback. Focus follows the anchor independently of the first member. Add/edit uses the Bootstrap modal and validates a nonblank title.

## Settings

Workspace preferences persist only on this device in a versioned IndexedDB store. Save acknowledges the submitted Form receipt after the transaction completes. Edits during a save remain dirty. A concurrent saved revision refuses the write in the same readwrite transaction, retains the draft, and offers Reload saved preferences. Invalid, pending, failed, canceled, repeated, and reloaded operations remain distinguishable. Cancel save aborts the active transaction. Discard changes restores the last acknowledged baseline. The page unload guard applies only while the document is dirty.

Fields remain editable while a save is pending; repeated submission is disabled and Cancel saving stays reachable. A failed save preserves the draft with Retry. If initial device-storage access fails, Settings opens an editable default Form and reports that changes cannot be saved and will be lost when the page closes. Save is disabled; typing and Discard retain the unavailable status. Retry checks real storage while fields remain editable and Save, Retry, and Discard are disabled. A successful Retry adopts saved values when the draft is pristine; otherwise it preserves the latest draft, cleared answers, and touched feedback against the loaded baseline. Retry does not acknowledge a save. Revision conflicts disable Save and explain that Reload replaces the draft. Invalid stored data remains untouched until the explicitly labelled Reset saved preferences action, beside its replacement consequence; recovery preserves an existing fallback draft. Required labels, linked help, inline validation, and a focusable summary identify refused input.

## Records

Records is session sample data with stable IDs. Search by title, status filter, sorting, page selection, details, and paging use Table's managers. Selection persists across pages and the selected count states that scope. Mark selected reviewed updates the session rows and offers Undo. Reset example restores sample rows. Filtered-empty retains search, filter, and clear controls. Search/filter/page state remains transient because this is a resettable page-session demonstration, overriding URL persistence.

## Workspace

Workspace at #workspace holds saved text for this page session through the app-private Documents composition. Form owns the selected draft and acknowledged baseline. New document opens a Bootstrap modal with an editable unused untitled-N.txt name. Create and Rename trim names and refuse blank names, slash, backslash, and case-sensitive collisions before mutation. Names are flat session keys. Remove document confirms the selected name and saved-text loss, selects the nearest surviving document, and returns focus to its selector or New document for empty recovery.

Save changes synchronously writes and verifies the submitted Form receipt before accepting its baseline. Empty text is valid. Later edits remain dirty; failure retains the draft for retry through Save changes. Discard changes restores the acknowledged baseline. While dirty or preparing a submission, choosing another document, creating, renaming, and removing are withheld with Save/Discard recovery. Content editing remains available. Contents navigation preserves the mounted draft and saved text. Closing or reloading the page clears the session; this example provides no persistence, filesystem, directory, or binary import.

Find in saved text searches saved content literally and case-insensitively, excludes names and unsaved edits, and lists each matching document once in insertion order. Composition waits until compositionend; Clear saved-text search restores the list immediately. Filtering out the selected document retains its editor. Successful create, rename, and removal clear the query to expose selection.

Workspace stacks document navigation before editing below lg and uses page scrolling. The list can scroll within its 28rem maximum height; Expand editor and Reduce editor change textarea rows. Pane resizing and collapse belong to Files.

## Files

Contents exposes Files with the visible hint Resizable and collapsible panes, searchable by panes, resizable, or collapsible. The heading, example link, and #files hash retain their name.

Files holds borrowed native file references and stable attachment IDs for one page session. Equal filenames coexist. A visible, labelled native multiple input and its bounded drop area admit PDF, PNG, JPEG, and plain text through Intake. Engine limits are 5 MiB per file and 5 files per batch. The app vetoes batches beyond 10 held files and announces that none were added. Rejected batches report all issues and commit no member. Indexed unreadable drop entries withhold filename attribution for per-file constraints while preserving issue order and Add files recovery. Picker and wholly readable drop batches retain filenames. Empty changes and picker cancellation preserve the list and status. Filenames and declared metadata render as text. Files remain local without upload, storage, content reads, preview processing, or object URLs.

The file selector is a native button with pressed state. Each Remove name identifies the filename and stable ID. Removing the selected entry chooses the nearest surviving neighbor and focuses its selector; removing another preserves selection. Removing the last and Reset files focus Add files. Reset and final destruction release the array; navigation preserves its list and selection while hidden controls become unreachable.

Splitter owns keyboard and pointer resizing, range/value semantics, focus-safe collapse, and capture cancellation. The app starts expanded at 45%, uses 25–70% bounds and a 5% step, and supplies external Smaller list, Larger list, Hide list/Show list, and Reset files buttons. Resize actions use guarded aria-disabled and Bootstrap disabled presentation at bounds, during collapse, and during dragging, retaining button focus. Reset restores the empty list and expanded initial ratio. During capture, Reset tears down and recreates the app-owned splitter on its existing axis before restoring empty state and Add files focus; late pointer movement and release cannot change that ratio. Below md, stacked panes replace the wide physical axis through engine teardown and recreation, preserving the last expanded ratio, collapse, attachments, selection, and input focus. Hidden destinations defer visible-geometry work until shown.

## Proof limits

Journeys drive rendered controls through the real application composition. Storage tests use real IndexedDB blockers and transaction refusal. Captures and resolved styles cover the declared theme/viewport variants. Desktop Chromium does not establish real-device touch, virtual-keyboard, or another browser engine behavior.
