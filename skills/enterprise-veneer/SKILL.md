---
name: enterprise-veneer
description: >-
  Compose Veneer interfaces that preserve Bootstrap behavior and use Form and Table
  for their domain mechanisms. Use when building or extending an interface with
  @orkestrel/veneer, integrating its forms, tables, list controls, theme packs, or
  model-owned drag flows, composing an application shell or a fixed-height window on
  its stock classes, or deciding the boundary between semantic defaults and Bootstrap
  components.
---

# Build with Veneer

This skill lives in the Veneer repository at `skills/enterprise-veneer/`, beside the package it
teaches, and is read from there. Its `references/workbench.md` describes this repository's
browser showcase.

## Read the installed contracts

Read the project's `AGENTS.md`, applicable rules, design context, and governing guides.
Resolve Scaffold authority through the path that the project's authority names. Load
the canonical `enterprise-bootstrap` skill from that authority's
`.agents/skills/enterprise-bootstrap/SKILL.md` in a checkout, or from
`node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/SKILL.md`
in an installed package. Follow its craft workflow and the references relevant to the
surface; keep Bootstrap craft there.

Read the Veneer, Form, and Table guides supplied with the project or its installed
Scaffold authority. First read the Veneer guide's § Build a common page, then each heading
the following list names for the task. On a Bootstrap page, call `createVeneerForm` and
`createVeneerTable`, never the peer packages' bare bindings. Search an installed
`index.d.ts` by name, never by reading it whole, and only for an option type the guide does
not state. In a package checkout, also read its authoritative source types. Select direct
public entrypoints from those readings. When a required entry or behavior is absent, report
the owning package gap before building a substitute in the application.

- Bind a form with `createVeneerForm`: read the Veneer guide's § Form presentation, and the
  Form guide's § Native binding, for the events the binding hears.
- Bind a table with `createVeneerTable`: read the Veneer guide's § Table presentation, and the
  Table guide's § Identity, for the rule that a schema key names a declared column, declared
  even when the page does not show it.
- Add a copy button with `createVeneerCopierPlugin`: read the Veneer guide's § Copy button.
- Gate a press with `createVeneerConfirm`: read the Veneer guide's § Two-press confirmation.
- Set the color mode with `createVeneerMode`: read the Veneer guide's § Color mode.

When the task composes an application shell, a surface with several destinations, a window
of panes that scroll inside it, or a showcase, read
[references/workbench.md](references/workbench.md). It walks the Veneer showcase as the
worked example of this procedure, with the readings its proofs took.

## Assign each mechanism

Identify the Bootstrap components covering the task before adding an interaction.
Preserve their anatomy, attributes, events, cancellation, focus, and cleanup contracts
through Veneer's Bootstrap implementation. Use the existing responsive offcanvas for
a sidebar; prove cleanup when an open panel crosses its breakpoint. Add a mechanism
only for a task those contracts leave uncovered.

Assign ownership before binding elements:

- Keep form values, validation, touched state, and saved baselines in Form core.
- Keep table rows, sorting, filtering, selection, expansion, and pagination in Table core.
- Put native element binding and projection in the respective browser entries.
- Give Veneer Bootstrap presentation, feedback classes, and scope integration.
- Leave persistence, navigation, and domain policy with the application.

Choose one ordering owner for each drag population and one rendering owner for each
table. For model-owned movement, require explicit stable keys, define proposal,
acceptance, refusal, and rerender reconciliation, and report success only after the
accepted model order is reflected. The polite `Sort status` output that the engine
places after a drag host clears when the host's children differ, in membership or order,
from the children its last sentence counted: after an accepted move of its items into
another host, and after an addition, removal, or reorder the engine did not make; a
re-append of the same nodes in the same order keeps it. Read the source host's output
empty after a move into another host, and a host's output empty after an addition and
after a reorder the engine did not make, beside a same-order re-append that keeps its
output. For table rows, require explicit stable identity
across sorting, filtering, paging, and projection. Preserve focus by identity. Use
the installed ownership contract without keeping a parallel state store.

For repeated editing, capture the submitted snapshot and acknowledge that snapshot
only after persistence succeeds. Keep edits made during the save dirty. Define the
invalid, pending, failed, repeated, and canceled paths before binding submission;
prevent stale completions or errors from overwriting later edits. On failure or
cancellation, preserve the last acknowledged baseline and recoverable input. Use
the installed Form contract for this lifecycle; keep terminal submission distinct
from repeated editing.

Where validation feedback can move a footer action during a pointer press, set
`binding: { defer: true }` on the Veneer form.
Associate each footer button with that form, using its `form` attribute when it sits outside
the form. Keep native button focus and keyboard blur feedback; add no `mousedown` guard.

Choose the honest list control before adding one:

- Keep a search that narrows a visible table or list as a filter of that list, owned by
  Table core or the list's owner, and never open a popup over the results it narrows.
- Keep a native `select` for a short fixed set.
- Take Veneer's autocomplete field where free text is admitted and suggestions help, in
  place of a `datalist`.
- Take its combobox field where the value must come from a long or searched fixed set.
- Take its command palette only as an accelerator over destinations or actions that
  visible navigation also reaches.

Read each field's anatomy from the Veneer guide's Listbox, Autocomplete field, Combobox
field, and Command palette sections. Write the listbox, option, and group roles in the
markup, declare `autocomplete="off"` and `spellcheck="false"` on the field, so no spelling underline marks
a typed query, and move no focus out of the field during a pick. Declare `interactive-widget=resizes-content` in the page's viewport meta,
so a popup stays above a virtual keyboard wherever the browser honors that key.

Write an autocomplete pick as the data the field holds. Give an option `data-vn-value` only
where the field holds a value other than the option's text, as an address field holds an
address while its option names a correspondent. A free-text field takes the visible text,
accents kept, and never a code. In the combobox the select holds the value and the field shows
the label.

Where a listbox groups its options, write each group label, the Recent group's included, as
`small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1` with `role="presentation"`
and no glyph, and each grouped option as `dropdown-item text-wrap ps-4` with no glyph, so its
text starts 0.5rem in from its label's text, as the combobox sets an `optgroup`. Write the
label in `text-body-secondary`, because Bootstrap's dropdown header
ink falls under the 4.5:1 bar on a menu in the dark color mode. Write a flat option that leads
with a glyph as `dropdown-item text-wrap hstack gap-2`, using `hstack`, never `d-flex`, so a
filtered option's `[hidden]` still wins. Where the engine writes the group label and the
options itself, as the combobox does from an `optgroup`, compose no label or inset in the
markup: the engine writes both.

Load each sheet face with `@import` from a stylesheet that the entry module imports.
Never write a side-effect import of a sheet face in a TypeScript module: a sheet face
declares no types, and TypeScript refuses the import with TS2882.

When the installed package ships theme packs, load its themes sheet after its styles
sheet, which follows the Bootstrap sheet. Keep the color mode on `data-bs-theme`, set
the pack through the root attribute the Veneer guide's Theme packs section names, and
let either choice change without the other. Remember the pack apart from the mode,
under its own storage key, and remove that key when the stock look applies. Measure
every authored text and state mark under each pack in each color mode against the bars
the `enterprise-bootstrap` skill's Surfaces, color, contrast section owns, and capture
each declared variant under each pack.

## Compose the surface

Choose semantic defaults only for unambiguous individual elements. Keep each default
element-local, exclude conflicting component classes on that same element, and keep
utilities composable with it. Keep compound tables and forms class-driven. Do not
infer a component or a page layout from ancestors or nested semantics.

Select the installed sheets, tokens, and classes from their guides and registries.
Prove default treatment alone, with component classes and variants, with utility-only
classes, and in disabled and invalid states. Include nested examples so an element's
treatment cannot silently style another component. Apply `enterprise-bootstrap` for
responsive composition, action hierarchy, themes, contrast, and interaction states.

Compose authored markup from registry classes alone: Bootstrap's class names, the
classes Veneer registers, and the icon tokens the project ships. Write no application
stylesheet, and hook script and tests to `data-*` attributes rather than to authored
class names. When no registry class expresses a need, compose the nearest stock answer
and report the need to the owning package as a gap in place of taking the
`enterprise-bootstrap` authored rung. State the need, the proof that wants it, the
nearest stock answer, and the addition with its layer.

Fit copy and layout to the task around each control:

- Label each control with the shortest phrase that names its action in its context: one
  word where an adjacent heading, field, card, or region names the object, and a second
  word only where two same-word controls share a region, two controls that render at one
  viewport width would share a name, or the object is out of view. Keep the full nouns in status
  sentences, and write a count with its singular for one. Where a label names an engine term,
  write the reader's words even when the label grows.
- End a required field's label text with `(required)`.
- Write a control's result into a polite `output` that immediately follows the control.
  Keep a region's status line for changes the whole region reports. Write a failure as its
  own sentence when it already names the unchanged state and the next step, and append no
  recovery sentence that repeats it. Apply tenet H9 in `.orkestrel/veneer/tenets.md` to status and Copy feedback.
- Give a glyph-only handle or icon link `text-decoration-none`, so it draws no underline.
- When painting a component Bootstrap does not ship, compare Bootstrap-native admin templates
  such as ModernAdmin and NiceAdmin and draw ideas from Vuetify, then paint the result in
  Bootstrap's own treatment.
- Lay out a bar that heads a grid on the grid's own column classes, so the bar's leading
  and trailing content edges align with the first and last columns' content edges.
- Where tab panes in flow must share the tallest pane's height, add Veneer's `level` class
  to the `tab-content` container and measure no pane in script. The active `level` pane
  inherits its wrapper's visibility, so a closed drawer or dialog hides it. Where one pane
  can outgrow a fixed window, hold the window at an `svh-KEY` height, where `KEY` is 25, 50,
  75, or 100, and scroll the tab content in place of leveling.
- Set a sortable column heading in the weight and size of a plain heading: a
  `btn btn-link p-0 fw-bold link-body-emphasis text-decoration-none` button with no
  `btn-sm`. Give a heading button that can wrap the alignment of its column's cells,
  `text-start` over cells that start at the leading edge and `text-end` over cells that
  end at the trailing edge, because Bootstrap's `btn` centers its lines. Where a table's
  hint promises sideways scrolling, keep its cells to one line with `text-nowrap`, so a
  narrow container scrolls the table in place of crushing a column.
- Seat a check control on `bg-body`, and keep a bulk strip's edge with `border rounded-3`.
  Measure a checked or indeterminate box on any tinted surface before using it, because
  Bootstrap's primary fill falls under 3:1 on `bg-body-tertiary` in the dark mode.
- Apply tenet H10 in `.orkestrel/veneer/tenets.md` to button-triggered destructive actions.
- Draw every active or selected item with Bootstrap's native solid active paint, as
  `nav-pills`, tabs, `list-group-item.active`, and `dropdown-item.active` draw it. Add no
  tinted fill and no edge mark to show a selection.
- Leave focus to the pack's own ring and focus border, which the `./styles` reset layer and the
  pack's tokens draw: Bootstrap's own ring in the default pack and one opaque blue ring in One
  Half. Show no browser outline, and add no solid, dark, or contrast-stepped outline. Give a place
  that script focuses a negative `tabindex` and no widget role, so it draws no ring, and give a
  roving item its widget role so it keeps one.
- Put a field's feedback after its control and before its help text, and put a dialog's
  validation summary ahead of its fields.
- Declare `autocomplete` on every `textarea`, every `select`, and every `input` of a type
  the HTML standard applies it to, and on no checkbox, radio, file, submit, image, reset,
  or button input. Write `off` on search, filter, and sample-data fields and the real
  token on a credential or personal-data field. Give a search field a `name` that never
  reads like a credential.

When the installed Veneer lists the `svh-KEY` heights and their responsive `svh-BREAKPOINT-KEY`
forms, where `KEY` is 25, 50, 75, or 100, in its guide's Viewport heights section, hold a region
at one height where its content changes with a count, a folder, a tab, a view, a page, a filter,
or a sort. Give the region one of those heights, which read the small viewport, and put
Bootstrap's `overflow-y-auto` on the part that scrolls. Below `lg`, nest no scroll region inside
another: hold a window with an `svh-lg-KEY` class and let its panes take their natural height
below `lg`. Otherwise report the need to the owning package as a gap. Read the Viewport heights
section for the classes and the window markup, and the workbench reference's Hold a window at one
height section for each use:

- Pair no `svh-KEY` class with an `h-*` class on one element, because Bootstrap writes each
  `h-*` utility `!important` outside every layer, so it wins over the layered `svh-KEY`
  height.
- Build a side-by-side window as a `row g-0 flex-lg-nowrap svh-lg-75` row. Give a column that
  is one pane `overflow-y-auto`. Make a column that holds a fixed block beside a scroller
  `d-flex flex-column` and the scroller a `flex-grow-1 overflow-y-auto` item, because a
  scroll container's automatic minimum size is zero and a wrapping row sizes its line to
  the tallest pane and overflows.
- Keep an `offcanvas-lg` panel inside its wrapper column and scroll the panel. Under `lg`
  the fixed panel lays its wrapper column out zero tall, and draw each divider on a drawer's
  wrapper column: its `border-end` before an in-flow column and its `border-start` after one,
  which draw from `lg` only.
- Scroll the part that varies to its top after a folder, tab, view, page, filter, or sort
  change, because a scroller keeps the outgoing offset. Act on the Tab engine's `show`
  event, which runs before the panes swap, and again after a programmatic change that keeps
  the pane active. Leave the offset alone after a change to the same content, such as
  flagging the open message.
- Take `svh-KEY` for an in-flow region and keep `vh-100` on a sticky rail or drawer panel;
  record the dynamic viewport need as a library gap.
- Cap a region whose content can be short with `max-svh-KEY overflow-auto`; under `lg`, only
  where the page itself does not scroll.

Where a page holds sticky content under its banner, pin the banner with `fixed-top`
rather than `sticky-top`, so a sticky rail or a sticky part of the page passes under the
banner's opaque surface. Clear the banner with the body container's top margin, and
give each sticky column a top padding band of that depth. When script scrolls to a
destination, subtract the larger of the banner's rendered height and the body
container's rest offset, its top margin plus its top padding, from the destination's
document position, so an arrival lands where the content starts at rest. Move no focus
on a fresh load, and focus the destination heading on every later in-app arrival. Run the
arrival a second time two animation frames after the window's `load` event, because the browser's
own fragment scroll runs after the entry script and leaves the section flush under the
banner. Keep the banner on one row from the narrowest declared width: show a glyph for a
control that has no room, and a brand's mark alone, with each name kept in the accessible
tree, because a second row makes the banner taller than the rest offset.

## Prove the composed task

Use the canonical `orkestrel-journey` skill for real pointer and keyboard journeys,
refusals, resolved styles, and captures. Drive the application's persistence boundary
when claiming a save. Exercise repeated saves, edits during a pending save, failure,
cancellation, stable row identity, and movement refusal where those flows apply.
Prove listener, observer, overlay, and pending-operation cleanup through teardown.

Prove the class census and the style escapes on the mounted page through the
`orkestrel-journey` styles reference, and census every field's `autocomplete` token
beside a planted bare field. Prove each list control's pick by keyboard, by pointer,
and by the first touch tap at a phone width with focus still in the field, and prove
its popup over an open modal and an open offcanvas panel. Read each in-app arrival's
top offset against the rest offset at every declared width, and read that a fresh load
leaves focus on the body. Land a fresh hash behind an emulated fragment scroll and a
dispatched `load` at the narrowest width and at each width where the banner's row count
can change.

Read each window's height through a resize observer across an empty, a single, and a
many-item state and across every folder, tab, view, filter, sort, and page, at a desktop
and a phone width. Plant a control that drops the `svh-KEY` class and shows the frame
following its content. Scroll each scroller away from its top before a change that must
open it at the top, then read its offset at 0. Open a dropdown, tooltip, or popover in a
scrolled pane and read it whole and under the pointer. Where the proofs run in desktop
Chromium, where `svh` equals `vh`, report that no device reading of a toolbar change exists.

Read each bar's brand and right-most control against the window's content edges, within the
layout's sub-pixel rounding, at a desktop and a phone width. Read the leading edge from the first column's content
and the trailing edge from the last column's box less its padding, because a classic
scrollbar narrows a scrolling pane's content, and plant a control that pads every bar
column and moves both edges off.

Press each footer button by pointer while a validated field holds focus and read that its
action lands. Read a `level` pane hidden under a closed drawer beside a planted visible
control. Where the surface draws a frozen `.modal.show` specimen in flow, read the body's
`modal-open` cleared after a departure destroys a hiding modal, and report a remaining lock
to the owning package as a gap.

Include a field's typed value, a select's chosen label, a shown placeholder read through
its `::placeholder` color, a pressed or active button read by its fill, and the rest
boundary of an unchecked check box, radio, or switch and of a text control, select, or input
group addon in the contrast population, name each exclusion, and read disabled subjects
separately. Opt in to the `contrast-check`, `contrast-field`, and `contrast-disabled`
classes on the page root and leave focus to
the pack's own treatment, which no Veneer class replaces with a heavy ring; read
every control Tab reaches for a visible focus treatment in every look, and read a control
that overlays a surface only a sibling paints against that surface.

Capture the reached states in the declared themes, viewports, and theme packs, including
narrow layouts and offcanvas breakpoint transitions. Place each section and whole-page
capture through one helper that holds every viewport-height frame, `vh-100`, each `svh-KEY`,
and each `max-svh-KEY`, at its measured height for the shot alone, opens a clipping scroller around a
framed element and paints the element with the surface behind it, and frames a whole page
from its top. Frame a state that a scroll position drives as the viewport a person has, at
the scroll the page keeps, because a whole-page frame restages the viewport at the page's
height and top, where a scroll-driven mark rereads. Park the pointer before each
placement. Restore every borrowed style, including when a placement rejects, and read the
helper beside an uncaptured control. Frame an open drawer or dialog as itself, and judge a
section capture's framing, not its width, because only a whole-page or viewport capture
reads the variant's width. Read the resolved cascade alongside the captures. Report each proved
outcome with its evidence and each unverified boundary as open. For a requested rendered
verdict or polish round, use the canonical `orkestrel-polish` skill and apply this
composition procedure inside its fix units.
