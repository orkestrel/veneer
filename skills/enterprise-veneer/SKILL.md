---
name: enterprise-veneer
description: >-
  Compose interfaces on `@orkestrel/veneer`, the Bootstrap contracts on Veneer's
  own sheets and engines. Use for any work that installs, boots, or composes
  Veneer: choosing between a native element, a Bootstrap component, a Veneer
  class, and a Veneer engine; writing an engine's host markup, options,
  commands, events, and teardown; forms, data tables, suggestion fields, command
  palettes, toast stacks, calendars, wizards, trees, splitters, floaters, two-thumb
  ranges, file intake, rich text editors, media players, clipboard copy, fullscreen, and color modes;
  windows of one height, fixed banners, theme packs, and contrast. The
  `enterprise-bootstrap` skill owns Bootstrap markup, layout, and design craft;
  load it beside this skill.
---

# Enterprise Veneer

## Load

| Task                                                                    | Read                                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Any screen                                                              | `references/screen.md`, whole                                         |
| Vue component or template that holds an engine                          | `references/vue.md`, whole                                            |
| Find the element, class, or engine of a task                            | `references/selection.md`, by a search for the task                   |
| Bootstrap markup, layout, and design craft                              | `enterprise-bootstrap`                                                |
| Plugins, options, events, commands, errors, or teardown                 | `references/scope.md`                                                 |
| Form, wizard, password, file field, two-thumb range, or document editor | `references/engines-forms.md`; `references/patterns.md` § Save a form |
| Suggestions, searched choice, chips, or command palette                 | `references/engines-lists.md`                                         |
| Table, panes, movable tools, log, time, clock, timer, sound, or video   | `references/engines-content.md`                                       |
| Calendar, menu, toasts, tree, reorder, or two-press confirmation        | `references/engines-components.md`                                    |
| Copy, fullscreen, color mode, fixed banner, or wake lock                | `references/engines-platform.md`                                      |
| Look that Bootstrap lacks                                               | `references/classes.md`                                               |
| Window, scroll region, drawer, or bar at an edge                        | `references/layout.md`                                                |
| Theme pack, token, contrast, or mark                                    | `references/paint.md`                                                 |
| Words, results, loss, times, or a whole screen                          | `references/patterns.md`                                              |
| Report, where a browser runs                                            | `references/proof.md`                                                 |

- Resolve each path against the directory of this file.
- In every file but `screen.md` and `vue.md`, open one section at a time: the heading that the route or the `Open` cell names.
- Read `enterprise-bootstrap` at `node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/SKILL.md`, or at `.agents/skills/enterprise-bootstrap/SKILL.md`. Where neither file stands, name the missing skill in the report.

## Install

- Install `@orkestrel/veneer`, with `@orkestrel/form` for `VeneerForm` and `@orkestrel/table` for `VeneerTable`.
- Where the application must run in a browser other than Chromium 153 or later, name it in the report: the browser entry requires that floor.
- For a field, a rule, or a column that a card leaves out, search `node_modules/@orkestrel/scaffold/dist/host/guides/form.md` or `node_modules/@orkestrel/scaffold/dist/host/guides/table.md` by its name.
- For code law, follow the workspace's `AGENTS.md` and lint rules.

## Selection ladder

Take the first rung that performs the task:

1. Element: a native element or attribute.
2. Bootstrap: a component or a utility.
3. Class: a look or a layout that Bootstrap's sheet lacks.
4. Engine: state, keys, focus, or announcement that no element gives.
5. Gap: § Report a gap.

## Ownership

Give each state one owner:

- Element: the value, the validation, and the submission.
- Engine: the state, the keys, the focus, and the announcement of its host.
- Document of `@orkestrel/form`: the values, the checks, and the saved baseline of a `VeneerForm`.
- Grid of `@orkestrel/table`: the rows, the sort, the filter, the selection, and the pages of a `VeneerTable`.
- Application: data, routes, storage, and words.

Refuse a copy of a state in your script.

## Styling law

- Paint with the classes of Bootstrap, of Veneer, and of the project's icon set alone.
- Set a `--bs-*` or `--vn-*` token on a scope that you name, by `references/paint.md` § Set a token. Refuse a color literal where a token serves.
- Refuse a `style` attribute, and the authored rung of `enterprise-bootstrap`: report a gap in its place.
- Refuse a class, a token, or an attribute of your own under a `vn` name.
- Hook script and tests to `data-*` attributes of your own, never to a class name.

## Process

1. List the tasks of the screen as verbs.
2. Copy the frame of `references/screen.md`, and give every screen of the application the same one.
3. Find each task in `references/selection.md`, and open the section that its row names.
4. Copy the markup of the section, set only the options that the task needs, and hold the markup to `references/screen.md`.
5. Add the plugin of each engine to the one scope of the page.
6. Before the report, read `references/proof.md` where a browser runs. Where none runs, name the checks that you left out.

## Report a gap

- Name the task, the row that failed, and the missing name.
- Compose the nearest registry classes in the meantime, and name the place in the report.
