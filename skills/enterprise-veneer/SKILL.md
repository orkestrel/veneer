---
name: enterprise-veneer
description: >-
  Compose interfaces on `@orkestrel/veneer`, the Bootstrap contracts on Veneer's
  own sheets and engines. Use for any work that installs, boots, or composes
  Veneer: choosing between a native element, a Bootstrap component, a Veneer
  class, and a Veneer engine; writing an engine's host markup, options,
  commands, events, and teardown; forms, data tables, suggestion fields, command
  palettes, toast stacks, calendars, wizards, trees, splitters, file intake,
  media players, clipboard copy, fullscreen, and color modes; windows of one
  height, fixed banners, theme packs, and contrast. The `enterprise-bootstrap`
  skill owns Bootstrap markup, layout, and design craft; load it beside this
  skill.
---

# Enterprise Veneer

Decide with this skill which layer performs each task of a screen: an element, a Bootstrap component, a Veneer class, or a Veneer engine.

Load the `enterprise-bootstrap` skill beside this one, and take Bootstrap markup, layout, and design craft from it.

| Layer             | File                                                      | Holds                                                                                                                         |
| ----------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Operate           | `SKILL.md`                                                | Load routes, ownership, the selection ladder, styling law, process                                                            |
| Selection         | [selection.md](references/selection.md)                   | One row for each task and layer: element, Bootstrap component, Veneer class, or engine, and the file to open                  |
| Scope             | [scope.md](references/scope.md)                           | Sheets, `createVeneer`, plugins, option order, events, commands, errors, teardown                                             |
| Form engines      | [engines-forms.md](references/engines-forms.md)           | `VeneerForm`, `VeneerWizard`, `VeneerPassword`, `VeneerIntake`, `VeneerAttach`                                                |
| List engines      | [engines-lists.md](references/engines-lists.md)           | `VeneerListbox`, `VeneerAutocomplete`, `VeneerCombobox`, `VeneerTagger`, `VeneerPalette`                                      |
| Content engines   | [engines-content.md](references/engines-content.md)       | `VeneerSplitter`, `VeneerResizer`, `VeneerTable`, `VeneerFollow`, `VeneerTime`, `VeneerTimer`, `VeneerPlayer`, `VeneerPopout` |
| Component engines | [engines-components.md](references/engines-components.md) | `VeneerCalendar`, `VeneerConfirm`, `VeneerDrag`, `VeneerMenu`, `VeneerOverflow`, `VeneerRove`, `VeneerToaster`, `VeneerTree`  |
| Platform engines  | [engines-platform.md](references/engines-platform.md)     | `VeneerCopier`, `VeneerFullscreen`, `VeneerMode`, `VeneerSticky`, `VeneerWake`                                                |
| Classes           | [classes.md](references/classes.md)                       | Veneer class families: anatomy, pairing, tokens                                                                               |
| Layout            | [layout.md](references/layout.md)                         | Windows, scroll regions, fixed parts, insets, equal heights                                                                   |
| Paint             | [paint.md](references/paint.md)                           | Packs, color modes, tokens, contrast, marks, focus, selection                                                                 |
| Patterns          | [patterns.md](references/patterns.md)                     | Copy, results, confirmation, save lifecycle, screens                                                                          |
| Proof             | [proof.md](references/proof.md)                           | The checks a composed task passes before it is reported                                                                       |

## Portability

1. Resolve each path of this skill against the directory of this `SKILL.md`. The installed directory is `node_modules/@orkestrel/veneer/skills/enterprise-veneer/`.
2. Read `enterprise-bootstrap` at `node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/SKILL.md`, or at `.agents/skills/enterprise-bootstrap/SKILL.md` in a scaffold checkout. When neither file stands, name the missing skill in the report.
3. Install `@orkestrel/veneer`. Install `@orkestrel/form` beside it for `VeneerForm`, and `@orkestrel/table` for `VeneerTable`. For a field, a rule, or a column that a card leaves out, search `node_modules/@orkestrel/scaffold/dist/host/guides/form.md` or `node_modules/@orkestrel/scaffold/dist/host/guides/table.md` by its name.
4. Follow the workspace's `AGENTS.md` and lint rules for code law.

## Load

| Task kind                                                        | Read                                                                    |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Any screen                                                       | `references/selection.md`, `references/scope.md`, `references/proof.md` |
| Bootstrap component, utility, or form layout                     | `enterprise-bootstrap`; `references/scope.md` § Bootstrap families      |
| Form, wizard, password, or file field                            | `references/engines-forms.md`; `references/patterns.md` § Save a form   |
| Suggestions, searched choice, chips, or command palette          | `references/engines-lists.md`                                           |
| Table, panes, log, time, sound, or video                         | `references/engines-content.md`                                         |
| Calendar, menu, toasts, tree, reorder, or two-press confirmation | `references/engines-components.md`                                      |
| Copy, fullscreen, color mode, fixed banner, or wake lock         | `references/engines-platform.md`                                        |
| Look that Bootstrap lacks                                        | `references/classes.md`                                                 |
| Window, scroll region, drawer, or bar at an edge                 | `references/layout.md`                                                  |
| Theme pack, token, contrast, or mark                             | `references/paint.md`                                                   |
| Copy, result, confirmation, or whole screen                      | `references/patterns.md`                                                |

## Ownership

- Element: semantics, value, validation, and submission.
- Bootstrap: the look.
- Veneer class: a look or a layout that Bootstrap's sheet lacks.
- Engine: the state, the keys, the focus, and the announcement of its host.
- Document of `@orkestrel/form`: the values, the checks, and the saved baseline of a form that `VeneerForm` binds.
- Grid of `@orkestrel/table`: the rows, the sort, the filter, the selection, and the pages of a table that `VeneerTable` binds.
- Application: data, routes, storage, and copy.
- Give each state one owner. Refuse a copy of it in your script.

## Selection ladder

1. Element. When a native element or attribute performs the task, take it.
2. Bootstrap. When a Bootstrap component or utility performs it, take it and boot its family through `createBootstrapPlugins()`.
3. Class. When the task is a look or a layout that Bootstrap's sheet lacks, take the Veneer class of `references/classes.md`.
4. Engine. When the task needs state, keys, focus, or announcement that no element gives, take the engine of the task's row.
5. Gap. When no row serves, write nothing of your own under a Veneer name and report the gap.

## Styling law

- Paint with the classes of Bootstrap, of `references/classes.md`, and of the project's icon set alone.
- Set a `--bs-*` or `--vn-*` token on a scope that you name, by `references/paint.md` § Set a token. Refuse a color literal where a token serves.
- Refuse a `style` attribute.
- Refuse the authored rung of `enterprise-bootstrap`: report a gap in its place.
- Refuse a class, a token, or an attribute of your own under a `vn` name.
- Hook script and tests to `data-*` attributes of your own, never to a class name.

## Process

1. List the tasks of the screen as verbs.
2. Find each task in `references/selection.md` and take the first row whose `When` holds.
3. Open the file of the row's `Open` cell, copy its markup, and set only the options the task needs.
4. Load the sheets and boot one scope by `references/scope.md`.
5. Lay out by `references/layout.md`, paint by `references/paint.md`, and word by `references/patterns.md`.
6. Prove the task by `references/proof.md` before you report it.

## Report a gap

- Name the task, the row that failed, and the missing name.
- Compose the nearest registry classes in the meantime, and name the place in the report.
