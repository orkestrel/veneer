# The enterprise-veneer skill (ratified 2026-12-26)

The report of `design-4`, part A, ratified with these rulings of the Orchestrator:

- Point 4 takes reading B: the card of each engine stands in the skill. The user's direction of 2026-12-26 asks for the markup, the options, the events, and the refusals of each engine in the skill, and it is later than tenet D2, which gains one sentence.
- Part B: points 11, 12, 13, and 15 are ratified as they stand. The debounce sub-ruling of point 10 is refused, because no finding asks for it. Point 14 is refused: the emphasis inks are the dark paint the user refused for a status mark, so a spinner and a ring keep the role color, and the word or the figure beside them carries the state.

## Part A: the skill

### 1. Files

**Ruling.** The skill is `SKILL.md`, `agents/openai.yaml`, and 12 files under `references/`; `references/workbench.md` is deleted. Refused alternative: one `engines.md` for all 31 engine cards, because a reader with one task would load every card and 5 lanes could not write it without sharing a file.

The following table lists each file, what it holds, what it leaves elsewhere, and its ceiling. Every reference also stays under the 64,000-byte target that `/home/user/veneer/tests/setupPolicy.ts:8175-8183` sets for scaffold canon.

| File | Holds | Leaves to `enterprise-bootstrap` | Leaves to `guides/veneer.md` | Max lines |
| --- | --- | --- | --- | --- |
| `SKILL.md` | Layer table, portability, load routes, ownership, selection ladder, styling law, process, gap report | Mandate, styling ladder rungs, contrast bars | Everything else | 120 (12,000 B) |
| `references/selection.md` | One row for each task: the layer to take, what to refuse, the file to open | Bootstrap component markup | Section prose | 260 |
| `references/scope.md` | Sheets, `createVeneer`, plugins, option order, events, commands, errors, teardown, Bootstrap family departures | Bootstrap's own data API | Engine internals, registry and hold contracts | 220 |
| `references/engines-forms.md` | Cards: `VeneerForm`, `VeneerWizard`, `VeneerPassword`, `VeneerIntake`, `VeneerAttach` | Form layout, validation looks | Behavior prose, proof case titles | 300 |
| `references/engines-lists.md` | Cards: `VeneerListbox`, `VeneerAutocomplete`, `VeneerCombobox`, `VeneerTagger`, `VeneerPalette` | Dropdown and modal looks | Matching, folding, remote-query prose | 420 |
| `references/engines-content.md` | Cards: `VeneerSplitter`, `VeneerResizer`, `VeneerTable`, `VeneerFollow`, `VeneerTime`, `VeneerTimer`, `VeneerPlayer`, `VeneerPopout` | Table classes | Schema and document contracts of `@orkestrel/table` | 400 |
| `references/engines-components.md` | Cards: `VeneerCalendar`, `VeneerConfirm`, `VeneerDrag`, `VeneerMenu`, `VeneerOverflow`, `VeneerRove`, `VeneerToaster`, `VeneerTree` | Component markup | Focus hand-off and timer prose | 420 |
| `references/engines-platform.md` | Cards: `VeneerCopier`, `VeneerFullscreen`, `VeneerMode`, `VeneerSticky`, `VeneerWake` | Color-mode design | Permission and refusal prose | 220 |
| `references/classes.md` | Veneer class families: when to take, anatomy, pairing, token, refusal | Every Bootstrap class | Declarations, layers, parity table | 450 |
| `references/layout.md` | Windows of one height, one scroll region, fixed banner, bars at an edge, bars on the grid, equal panes, drawers from a breakpoint | Grid, breakpoints, responsive craft | Sheet partials | 160 |
| `references/paint.md` | Packs, modes, tokens, contrast bars, ink of marks and graphics, focus, selection, floating surfaces | Color craft, elevation | Pack values, measured figures | 180 |
| `references/patterns.md` | Copy, result reports, confirmation, save lifecycle, in-place edit, time wording, screen recipes, theme choice, Go to | Enterprise app patterns | Showcase specimens | 220 |
| `references/proof.md` | The checks a composed task must pass before it is reported | Design review | Capture portfolio, journeys | 140 |
| `agents/openai.yaml` | The manifest of point 6 | | | 4 |

The following table is the layer table of `SKILL.md`, in full.

```markdown
| Layer             | File                               | Holds                                                                                      |
| ----------------- | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Operate           | `SKILL.md`                         | Load routes, ownership, the selection ladder, styling law, process                          |
| Selection         | `references/selection.md`          | One row for each task: element, Bootstrap component, Veneer class, or engine, and the file to open |
| Scope             | `references/scope.md`              | Sheets, `createVeneer`, plugins, option order, events, commands, errors, teardown           |
| Form engines      | `references/engines-forms.md`      | `VeneerForm`, `VeneerWizard`, `VeneerPassword`, `VeneerIntake`, `VeneerAttach`              |
| List engines      | `references/engines-lists.md`      | `VeneerListbox`, `VeneerAutocomplete`, `VeneerCombobox`, `VeneerTagger`, `VeneerPalette`    |
| Content engines   | `references/engines-content.md`    | `VeneerSplitter`, `VeneerResizer`, `VeneerTable`, `VeneerFollow`, `VeneerTime`, `VeneerTimer`, `VeneerPlayer`, `VeneerPopout` |
| Component engines | `references/engines-components.md` | `VeneerCalendar`, `VeneerConfirm`, `VeneerDrag`, `VeneerMenu`, `VeneerOverflow`, `VeneerRove`, `VeneerToaster`, `VeneerTree` |
| Platform engines  | `references/engines-platform.md`   | `VeneerCopier`, `VeneerFullscreen`, `VeneerMode`, `VeneerSticky`, `VeneerWake`              |
| Classes           | `references/classes.md`            | Veneer class families: anatomy, pairing, tokens                                             |
| Layout            | `references/layout.md`             | Windows, scroll regions, fixed parts, insets, equal heights                                 |
| Paint             | `references/paint.md`              | Packs, color modes, tokens, contrast, marks, focus, selection                               |
| Patterns          | `references/patterns.md`           | Copy, results, confirmation, save lifecycle, screens                                        |
| Proof             | `references/proof.md`              | The checks a composed task passes before it is reported                                     |
```

The engine count is 31: the 26 Veneer factories of `/home/user/veneer/src/browser/factories.ts`, the plugin-only `VeneerTree` and `VeneerMenu` of `/home/user/veneer/src/browser/plugins.ts`, `VeneerListbox`, and `VeneerRove` and `VeneerOverflow` of `/home/user/veneer/.orkestrel/veneer/designs/additions.md`. Every engine of `additions.md` has its place in the table.

### 2. Outline of each file

**Ruling.** Each file carries the headings of the following tables in this order, and each heading carries one kind of line. Kinds: **rule** (a directive), **row** (a routing row of a table), **markup** (one fence), **refusal** (a `Refuse` line or cell).

**`SKILL.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| Frontmatter | text of point 6 | point 6 |
| `# Enterprise Veneer` | 2 rules: what the skill decides; load `enterprise-bootstrap` beside it | `/home/user/scaffold/.agents/skills/enterprise-bootstrap/SKILL.md` |
| (layer table) | rows | point 1 |
| `## Portability` | rules: resolve each path against the directory of `SKILL.md`; the installed directory is `node_modules/@orkestrel/veneer/skills/enterprise-veneer/`; where `enterprise-bootstrap` stands | point 8 |
| `## Load` | rows `Task kind \| Read` | layer table |
| `## Ownership` | rules: element owns semantics, value, validation, submission; Bootstrap owns the look; a Veneer class owns what Bootstrap's sheet lacks; an engine owns state, keys, focus, announcement of its host; the application owns data, routes, storage, copy | present `SKILL.md` § Assign each mechanism |
| `## Selection ladder` | 5 numbered rules (following fence) | this report |
| `## Styling law` | rules and refusals: registry classes alone; tokens on a scope, no color literal; no class, token, or attribute of your own under a `vn` name | present `SKILL.md` § Compose the surface; `CLASS_NAMES`, `TOKEN_NAMES` |
| `## Process` | 6 numbered rules (following fence) | this report |
| `## Report a gap` | rule: name the task, the row that failed, and the missing name | present `SKILL.md` § Compose the surface |

The following text is the ladder and the process, ready to copy.

```markdown
## Selection ladder

1. Element. When a native element or attribute performs the task, take it.
2. Bootstrap. When a Bootstrap component or utility performs it, take it and boot its family through `createBootstrapPlugins()`.
3. Class. When the task is a look or a layout that Bootstrap's sheet lacks, take the Veneer class of `references/classes.md`.
4. Engine. When the task needs state, keys, focus, or announcement that no element gives, take the engine of the task's row.
5. Gap. When no row serves, write nothing of your own under a Veneer name and report the gap.

## Process

1. List the tasks of the screen as verbs.
2. Find each task in `references/selection.md` and take the first row whose `When` holds.
3. Open the file of the row's `Open` cell, copy its markup, and set only the options the task needs.
4. Load the sheets and boot one scope by `references/scope.md`.
5. Lay out by `references/layout.md`, paint by `references/paint.md`, and word by `references/patterns.md`.
6. Prove the task by `references/proof.md` before you report it.
```

**`references/selection.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Read a row` | rules: column meanings; rows of one task stand cheapest layer first | point 3 |
| `## Getting started`, `## Customize`, `## Layout`, `## Content`, `## Forms`, `## Search and selection`, `## Components`, `## Page blocks`, `## Helpers`, `## Utilities`, `## Platform` | rows; refusal in the `Refuse` cell | `GROUPS`, `SECTIONS` (id, `kind`, `lead`), `OWNERSHIP`, `ENGINE_ROWS` in `/home/user/veneer/app/browser/constants.ts`; `enterprise-bootstrap` reference Inputs § Where Bootstrap ships no component |
| `## Screens` | rows for the 6 examples and 6 pages | `EXAMPLE_SECTIONS`, `PAGE_SECTIONS` in the same file |

**`references/scope.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Load the sheets` | rule, markup (`@import` from a stylesheet), refusal (a side-effect sheet import from TypeScript, which fails with TS2882) | `package.json` `exports`; ledger trial 1 |
| `## Boot a scope` | rule, `ts` fence | guide § Boot a Bootstrap page, § Build a common page; `factories.ts`, `plugins.ts` |
| `## Construct one engine` | rules: factory for one host, plugin for marked hosts at boot; a host inserted later waits for its factory | `factories.ts`, `plugins.ts` |
| `## Resolve options` | rule: boot path reads default, plugin, host attribute; a factory call that passes options reads default, host attribute, own options | tenet E5; guide § Toast stack |
| `## Listen to events` | rules: `NAME.vn.ENGINE` on the host, bubbling; `on` option; cancelable events marked on the card | `VENEER_*_EVENTS` in `/home/user/veneer/src/browser/constants.ts` |
| `## Invoke commands` | rule, markup (`commandfor` and `command="--NAME"`) | guide § Build a common page; section `commands` |
| `## Catch errors` | rule: `VeneerError` and its `code` | `VENEER_ERROR_CODES` |
| `## Tear down` | rules: `destroy()` on the engine or the scope; what a destroy restores | guide § Sticky offset, § Listbox |
| `## Bootstrap families` | rows `Family \| Factory \| Veneer attribute \| Effect`; refusal (Bootstrap's own script on the page) | `ATTRIBUTE_NAMES.bootstrap`; `ENGINE_ROWS` |

**Each `references/engines-*.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Read a card` | rules: cell meanings of the form of point 4 | point 4 |
| `## Veneer<Name>`, one for each engine, in alphabetical order | the form of point 4: rows, markup, refusal, rules | `ATTRIBUTE_NAMES.veneer.<engine>`, `VENEER_ERROR_CODES` (`/home/user/veneer/src/core/constants.ts`); `VENEER_<ENGINE>_DEFAULTS`, `VENEER_<ENGINE>_EVENTS` (`/home/user/veneer/src/browser/constants.ts`); `Veneer<Name>Options`, `Interface`, `EventMap` (`/home/user/veneer/src/browser/types.ts`); `ENGINE_ROWS`, `EVENT_ROWS`; the specimen `/home/user/veneer/app/browser/sections/<section>.html`; the guide heading |

The following table gives each card's section and guide heading as read on 2026-12-26; a cell that reads `ENGINE_ROWS` was not confirmed and the lane copies it from that registry.

| Engine | Section | Guide heading |
| --- | --- | --- |
| Form | `form-state` | Form presentation |
| Wizard | `form-wizard` | Wizard |
| Password | `password-fields` | read after the build lands |
| Intake | `file-drop` | File intake |
| Attach | `file-drop` | Retained file selection |
| Listbox | `suggestion-lists` | Listbox |
| Autocomplete | `autocomplete` | Autocomplete field |
| Combobox | `combobox` | Combobox field |
| Tagger | `tags-input` | Tags input |
| Palette | `command-palette` | Command palette |
| Splitter | `splitter` | Pane interaction |
| Resizer | `ENGINE_ROWS` | Column widths |
| Table | `data-tables` | Table presentation |
| Follow | `log-tail` | Follow log |
| Time | `relative-time` | Relative time |
| Timer | `clock` | Timer |
| Player, Popout | `media-player` | read after the build lands |
| Calendar | `calendar` | Calendar |
| Confirm | `ENGINE_ROWS` | Two-press confirmation |
| Drag | `sortable-list` | Sortable list |
| Menu | `dropdowns` | Context menu |
| Overflow, Rove | `ENGINE_ROWS` | read after unit `rove` lands |
| Toaster | `toasts`, `toast-queue` | Toast stack |
| Tree | `tree` | Navigation tree |
| Copier | `clipboard-copy` | Copy button |
| Fullscreen | `fullscreen` | Fullscreen toggle |
| Mode | `color-modes` | Color mode |
| Sticky | `sticky-offset` | Sticky offset |
| Wake | `wake-lock` | Keep-screen-on toggle |

**`references/classes.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Read a family` | rule | this report |
| `## Components`, `## Composables`, `## Modifiers`, `## Utilities` | rows `Class \| Take when \| Pair with \| Token \| Refuse`; markup only where a family has more than one part | `CLASS_NAMES.veneer.components`, `.composables`, `.modifiers`, `.utilities`; guide § Additions; the specimen of the family's section |
| `## Tokens a class reads` | rows `Token \| Set on \| Effect` | `TOKEN_NAMES` |

**`references/layout.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Hold a window at one height` | rules, markup | `workbench.md` § Hold a window at one height; `svh-75`, `svh-lg-75`, `max-svh-50` in `CLASS_NAMES.veneer.utilities` |
| `## Own one scroll region` | rules, refusal | tenet P7 |
| `## Clear a fixed banner` | rules, markup | `workbench.md` § Clear the fixed banner; guide § Sticky offset; `sticky-below`, `sticky-offset`, `sticky-target` |
| `## Place a bar at an edge` | rules, refusal | point 12; guide § Tabs at the foot |
| `## Align a bar to the grid` | rule | `workbench.md` § Compose the pages, first rule of its second paragraph |
| `## Hold panes at one height` | rules | `level`, `min-lh-1`; `workbench.md` (Sign in, Accounts) |
| `## Open a drawer under a breakpoint` | rules | `workbench.md` (Mail: `offcanvas-lg`) |

**`references/paint.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Pick a pack and a mode` | rules, markup | guide § Theme packs; `ATTRIBUTE_NAMES.veneer.mode` |
| `## Set a token` | rules, refusal (a color literal) | `TOKEN_NAMES` |
| `## Hold the contrast bars` | rules | `enterprise-bootstrap` § Contrast bars and pattern rules; `contrast-check` |
| `## Ink a mark` | rules | `/home/user/veneer/.orkestrel/veneer/designs/marks.md`; point 14 |
| `## Paint focus and selection` | rules | tenets P5, P6 |
| `## Paint a floating surface` | rule | guide § Toast stack (`bg-body`, `--vn-toast-bg`) |

**`references/patterns.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Write copy` | rules | present `SKILL.md` § Compose the surface |
| `## Report a result` | rows `Result \| Take` | present `SKILL.md`; Toaster card |
| `## Confirm a destructive action` | rules | guide § Two-press confirmation |
| `## Save a form` | rules | present `SKILL.md` § Assign each mechanism (editing lifecycle, `binding: { defer: true }`) |
| `## Edit rows in place` | rules, markup | specimen `prices`; `form-control-flush`, `data-vn-changed` |
| `## Write a time` | rules | point 15 |
| `## Compose a screen` | rows `Screen \| Parts \| Rule` for 12 screens | `EXAMPLE_SECTIONS`, `PAGE_SECTIONS`; `workbench.md` § Compose the examples, § Compose the pages |
| `## Offer a theme choice` | rules | `workbench.md` § Offer the theme choice, without its storage keys |
| `## Offer Go to` | rules | `workbench.md` § Offer Go to, general rules alone |

**`references/proof.md`.**

| Heading | Kind | Supplied by |
| --- | --- | --- |
| `## Prove the task` | rules | present `SKILL.md` § Prove the composed task |
| `## Read the widths`, `## Read both modes and each pack`, `## Drive by keyboard`, `## Read the teardown` | rules | same section; `workbench.md` § Sweep the contrast population, general rules alone |
| `## Report` | rule | same section |

### 3. Selection path

**Ruling.** The table has seven columns, `Task | When | Take | Layer | Refuse | Open | Section`, and one task holds one row for each layer that can serve it, cheapest first. Refused alternative: a table keyed by component name, because a reader who arrives with a task would reach an engine before a cheaper layer is ruled out.

- `Layer` takes one of `element`, `bootstrap`, `class`, `engine`. The column is not named after the registry's `kind`, because `kind: 'native'` there means a Veneer engine on a native surface.
- `Open` names what the reader opens next: a reference file and heading of this skill, or an `enterprise-bootstrap` reference by title for an `element` or `bootstrap` row. After a card the reader opens nothing: the card carries markup, options, events, and refusals.
- `Section` is the showcase id. It serves the coverage check of point 7 and a reader who holds the repository; no row depends on it.

The following rows are one filled row for each of the 11 groups of `SECTIONS`, plus one for each screen area.

| Task | When | Take | Layer | Refuse | Open | Section |
| --- | --- | --- | --- | --- | --- | --- |
| Run Bootstrap's behaviors | The page carries a `data-bs-toggle` family | `createVeneer(document, { plugins: createBootstrapPlugins() })` | engine | Bootstrap's own script on the same page | `scope.md` § Boot a scope | `javascript` |
| Let the reader choose light, dark, or system | The choice must outlive the page load | `createVeneerMode` on the root; `data-vn-mode`; `change.vn.mode` | engine | A media query of your own; a write of `data-bs-theme` outside the engine | `engines-platform.md` § VeneerMode | `color-modes` |
| Let the reader resize two panes | Both panes stay on screen | `createVeneerSplitter` on `data-vn-splitter` with `data-vn-pane` and `data-vn-separator` | engine | The CSS `resize` property; a pointer handler of your own | `engines-content.md` § VeneerSplitter | `splitter` |
| Show when something happened | The age matters more than the date | `createVeneerTime` on `time[data-vn-time]` | engine | A timer of your own; a capital letter on the words | `engines-content.md` § VeneerTime | `relative-time` |
| Take files | A type, size, or count rule, or a drop target | `createVeneerIntake` on `data-vn-intake` with `drop-zone` | engine | A `dragover` handler of your own | `engines-forms.md` § VeneerIntake | `file-drop` |
| Choose one of a list | The list is long and the value must be listed | `createVeneerCombobox` on `data-vn-combobox` over a native `select` | engine | `role="combobox"` of your own; `VeneerAutocomplete` where the value must be listed | `engines-lists.md` § VeneerCombobox | `combobox` |
| Report a result | The result has no place beside its control | `createVeneerToaster` on `data-vn-toaster`; `push({ text })` | engine | A toast for an error that needs action; one timer for each toast | `engines-components.md` § VeneerToaster | `toast-queue` |
| Lay out unequal panels in one block | Panels differ in span | `bento`, `bento-tall`, `bento-wide` | class | Grid areas of your own; fixed heights on a `row` | `classes.md` § Components | `bento-grid` |
| Keep content clear of a fixed banner | A `fixed-top` part covers the page | `createVeneerSticky` on `data-vn-sticky`; `sticky-below`, `sticky-offset`, `sticky-target`; `--vn-sticky-size` | engine | A banner height written in CSS | `layout.md` § Clear a fixed banner | `sticky-offset` |
| Hold a window at one height | Panes scroll inside the window | `svh-75`, `svh-lg-75`, `max-svh-50` | class | A `height` in a `style` attribute | `layout.md` § Hold a window at one height | `sizing` |
| Copy a value | The reader takes a value elsewhere | `createVeneerCopierPlugin()`; a button with `commandfor` and `command="--copy"`; `data-vn-format` | engine | Clipboard calls of your own; a tooltip as the only receipt | `engines-platform.md` § VeneerCopier | `clipboard-copy` |
| Edit rows in place | Several cells change before one save | `createVeneerTable`; `form-control-flush`; `data-vn-changed` | engine | `contenteditable` cells; a save on each keystroke | `patterns.md` § Edit rows in place | `prices` |
| Show a list, a reader, and folders in one window | Three regions from `lg`, one under it | `row g-0 flex-lg-nowrap svh-lg-75` with `offcanvas-lg` panels | class | Three scroll regions under `lg` | `layout.md` § Hold a window at one height | `mail` |

The `showcase` area (`overview`, `reference`) takes no row: it indexes the other areas and holds no task. The coverage check exempts those two ids by name.

Each name of the preceding table stands in one of these files:

- `/home/user/veneer/src/browser/factories.ts`: `createVeneer`, `createVeneerMode`, `createVeneerSplitter`, `createVeneerTime`, `createVeneerIntake`, `createVeneerCombobox`, `createVeneerToaster`, `createVeneerSticky`, `createVeneerTable`.
- `/home/user/veneer/src/browser/plugins.ts`: `createBootstrapPlugins`, `createVeneerCopierPlugin`.
- `/home/user/veneer/src/core/constants.ts`: `ATTRIBUTE_NAMES.veneer` (`data-vn-mode`, `data-vn-splitter`, `data-vn-pane`, `data-vn-separator`, `data-vn-time`, `data-vn-intake`, `data-vn-combobox`, `data-vn-toaster`, `data-vn-sticky`, `data-vn-format`, `data-vn-changed`); `CLASS_NAMES.veneer` (`drop-zone`, `bento`, `bento-tall`, `bento-wide`, `sticky-below`, `sticky-offset`, `sticky-target`, `svh-75`, `svh-lg-75`, `max-svh-50`, `form-control-flush`); `TOKEN_NAMES` (`--vn-sticky-size`).
- `/home/user/veneer/src/browser/constants.ts`: `VENEER_MODE_EVENTS` (`change.vn.mode`).
- `/home/user/veneer/app/browser/constants.ts`: every `Section` id.
- `/home/user/veneer/guides/veneer.md` § Build a common page: `command="--copy"`.

### 4. Working path of one engine

**Stop under the deviation contract.** A tenet reads against the user's direction on where the card stands, so this point reports two readings and awaits the ruling. The form and both filled cards follow, because both readings need them unchanged.

- **The tenet.** D2 at `/home/user/veneer/.orkestrel/veneer/tenets.md:137-139`: "product behavior and anatomy in `guides/veneer.md`, under its parity gate; composition craft in `skills/enterprise-veneer/`". The `recipes` rule at line 188 adds "without copying the product specification into the skill". The planner ruling of 2026-12-25 (`/home/user/veneer/.orkestrel/veneer/ledger.md`, row 811) refuses "a card of call shapes in the skill, written or generated".
- **The direction.** `/home/user/veneer/.orkestrel/veneer/plan.md:686`, dated 2026-12-26: "Cover each engine and component family of the showcase with its selection rule: when to take it, its markup, its options, its events, and what to refuse."
- **Reading A.** The card stands in `guides/veneer.md` under each engine's heading, and the skill's engine files hold `Take when`, `Refuse`, `Rules`, and the guide heading alone. This reading keeps D2 to the letter. It requires `guides/veneer.md` in `files` of `package.json`, because the reader holds the installed package alone, and the reader then loads a file of about 15,100 lines.
- **Reading B.** The card stands in the skill's `references/engines-*.md`, and D2 gains one sentence: "The skill names an engine's host, parts, options, members, events, and codes as an index that the checks of `tests/guides.test.ts` and `tests/distribution.test.ts` hold to the registries; the guide keeps every statement of behavior." This reading follows the direction of 2026-12-26 and both failed trials, whose failure was reading installed declarations for factory signatures and option shapes.
- **Recommendation.** Reading B. Points 1, 2, 7, and 9 are written on it. Under reading A the 5 engine files shrink to about 60 lines each, the card checks of point 7 move to the guide, and point 8 also ships the guide.

**The form.** One card is a `##` heading and eight blocks in fixed order. Refused alternative: a prose recipe for each engine, because the registry check of point 7 reads table cells and cannot read sentences.

````markdown
## Veneer<Name>

| Field     | Value |
| --------- | ----- |
| Take when | TASK_CONDITION |
| Refuse    | REFUSED_USE; REFUSED_USE |
| Create    | `createVeneer<Name>(host, options)`; `createVeneer<Name>Plugin(options)` |
| Host      | `data-vn-<name>` on HOST_ELEMENT |
| Section   | `SECTION_ID` |
| Guide     | § GUIDE_HEADING |

```html
<!-- the least markup that constructs -->
```

| Part | On | Written by | Meaning |
| ---- | -- | ---------- | ------- |

| Option | Attribute | Default | Effect |
| ------ | --------- | ------- | ------ |

| Member | Returns | Effect |
| ------ | ------- | ------ |

| Event | Cancelable | Detail | Fires |
| ----- | ---------- | ------ | ----- |

| Code | Thrown when |
| ---- | ----------- |

Teardown: WHAT_DESTROY_RESTORES.

Rules:

- DIRECTIVE
````

`TASK_CONDITION`, `REFUSED_USE`, `HOST_ELEMENT`, `SECTION_ID`, `GUIDE_HEADING`, `WHAT_DESTROY_RESTORES`, and `DIRECTIVE` are placeholders the lane fills. A command is a row of the Member table whose first cell is `command="--NAME"`. A block with no row is written as its header and one row reading `none`.

**`VeneerToaster`, filled.** Names come from `ATTRIBUTE_NAMES.veneer.toaster` and `TOKEN_NAMES` (`/home/user/veneer/src/core/constants.ts:5254-5272, 1328-1335`), `VENEER_TOASTER_DEFAULTS` and `VENEER_TOASTER_EVENTS` (`/home/user/veneer/src/browser/constants.ts:221-230`), and `/home/user/veneer/src/browser/types.ts:3459-3535`.

````markdown
## VeneerToaster

| Field     | Value |
| --------- | ----- |
| Take when | A result has no place beside its control, or results arrive in a burst |
| Refuse    | An error that needs action: write it in the page or the dialog; a toast that already has a controller; a padding utility on a fixed host |
| Create    | `createVeneerToaster(host, options)`; `createVeneerToasterPlugin(options)` beside `createBootstrapPlugins()` |
| Host      | `data-vn-toaster` on the `toast-container` |
| Section   | `toasts`, `toast-queue` |
| Guide     | § Toast stack |

```html
<div class="toast-container position-fixed bottom-0 end-0 align-items-end"
	role="group" aria-label="Receipts" data-vn-toaster data-vn-overlay>
	<template data-vn-toast="receipt">
		<div class="toast bg-body" aria-atomic="true">
			<div class="d-flex align-items-center">
				<div class="toast-body me-auto" data-vn-toast-text></div>
				<button type="button" class="btn-close me-2" data-bs-dismiss="toast" aria-label="Close receipt"></button>
			</div>
		</div>
	</template>
	<p class="badge text-bg-secondary" data-vn-toaster-more></p>
</div>
```

| Part                   | On                            | Written by | Meaning |
| ---------------------- | ----------------------------- | ---------- | ------- |
| `data-vn-toast`        | A direct `template` of the host | You      | One look; its value is the `template` of a push; holds one `.toast` |
| `data-vn-toast-text`   | An element of the template    | You        | Text slot; required |
| `data-vn-toast-title`  | An element of the template    | You        | Receives `title` |
| `data-vn-toast-count`  | An element of the template    | You        | Receives the arrivals of a `key`, from the second push |
| `data-vn-toast-time`   | An element of the template    | You        | Draws the time left |
| `data-vn-toaster-more` | A direct child of the host    | You        | Receives the words for the waiting toasts |
| `data-vn-severity`     | A toast                       | You or the engine | `alert` speaks assertively and takes the danger tint |
| `data-vn-silent`       | A toast                       | You or the engine | No announcement |
| `data-vn-hidden-count` | The host                      | Engine     | How many toasts wait |
| `data-vn-paused`       | The host                      | Engine     | A hold pauses every timer |

| Option     | Attribute                       | Default                | Effect |
| ---------- | ------------------------------- | ---------------------- | ------ |
| `limit`    | `data-vn-limit`                 | `3`                    | Status toasts shown together; an alert takes no place |
| `delay`    | `data-vn-delay`                 | `5000`                 | Milliseconds for a toast that carries no delay |
| `order`    | `data-vn-order`                 | `'ascending'`          | `'descending'` puts an arrival first |
| `swipe`    | `data-vn-swipe`, by presence    | `false`                | A sideways swipe by touch dismisses |
| `shortcut` | `data-vn-shortcut`              | none                   | One letter or digit; Control or Meta with it moves focus into the stack and back |
| `overlay`  | `data-vn-overlay`, by presence  | `false`                | Holds admission and timers while a modal surface shows |
| `describe` | none                            | `describeToasterCount` | Words for the waiting count |
| `on`       | none                            | none                   | Listeners for `admit` and `release` |

| Member        | Returns                    | Effect |
| ------------- | -------------------------- | ------ |
| `push(input)` | `HTMLElement \| undefined` | Clones a template and queues it, or rewrites the toast of the same `key`; `input` takes `text`, `title`, `template`, `delay`, `autohide`, `severity`, `silent`, `key` |
| `clear()`     | `void`                     | Drops every waiting toast and hides every shown one |
| `toasts`      | `ReadonlyMap`              | The queued and shown toasts with their controllers |
| `holds`       | `ReadonlyMap`              | The restoration owner of each toast |
| `hold`        | `VeneerHoldInterface`      | The restoration owner of the stack |

| Event               | Cancelable | Detail              | Fires |
| ------------------- | ---------- | ------------------- | ----- |
| `admit.vn.toaster`  | Yes        | `{ toast }`         | Before a toast takes a free place; prevented, a clone is removed |
| `release.vn.toaster`| No         | `{ toast, reason }` | After a hide completes; `reason` is `delay`, `dismiss`, `escape`, `swipe`, or `clear` |

| Code              | Thrown when |
| ----------------- | ----------- |
| `TOASTER_ANATOMY` | The host lacks the named or first template, or the template lacks one `.toast` with a text slot |
| `TOASTER_OPTIONS` | A `limit`, `delay`, `order`, or `shortcut` is invalid, or a `severity` is neither `status` nor `alert` |

Teardown: `destroy()` releases every toast, removes each clone, keeps each authored toast, and restores the host's `tabindex`.

Rules:

- Author one stack for a page, fixed at one edge, with one template for each look.
- Give a floating toast `bg-body` under the Default pack.
- Pass `autohide: false` to keep a pushed toast until it is dismissed.
- Pass one `key` to turn waiting work into its result in the same toast.
- Commit an Undo toast's work on every `reason` except the one your Undo handler records.
- Place a host inside a native `dialog` for results that dialog raises.
````

**`VeneerListbox`, filled.** Names come from `ATTRIBUTE_NAMES.veneer.listbox` (`/home/user/veneer/src/core/constants.ts:5238-5253`), `data-vn-more` of `ATTRIBUTE_NAMES.veneer.palette`, `--vn-listbox-height` (line 1313), `listbox-sm` and `listbox-lg` (lines 4799-4802), `LISTBOX_ANATOMY` of `VENEER_ERROR_CODES`, and `/home/user/veneer/src/browser/types.ts:4512-4871`.

````markdown
## VeneerListbox

| Field     | Value |
| --------- | ----- |
| Take when | You read the option list that `VeneerAutocomplete`, `VeneerCombobox`, `VeneerTagger`, or `VeneerPalette` opens; every row and option attribute here applies to those four |
| Refuse    | A direct construction in an application: take one of the four engines; a listbox inside an `input-group`; the input inside the frame |
| Create    | `new VeneerListbox(readListboxAnatomy(host), options)`; no factory, no plugin |
| Host      | The host of the composing engine; it carries no attribute of the listbox's own |
| Section   | `suggestion-lists` |
| Guide     | § Listbox |

```html
<div data-vn-autocomplete data-vn-filter="none" data-vn-debounce="200">
	<input class="form-control" id="carrier" name="carrier" type="text" autocomplete="off"
		autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" />
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Carriers">
			<div role="option" class="dropdown-item" data-vn-value="NORDFREIGHT">Nordfreight<span class="small" data-vn-aside>12 routes</span></div>
		</div>
		<p class="dropdown-item-text mb-0" data-vn-loading hidden>Searching carriers</p>
		<p class="dropdown-item-text mb-0" data-vn-failed hidden>Carriers could not load</p>
		<p class="dropdown-item-text mb-0" data-vn-empty>No matching carriers</p>
	</div>
</div>
```

| Part               | On                                  | Written by | Meaning |
| ------------------ | ----------------------------------- | ---------- | ------- |
| `data-vn-filter`   | The host                            | You        | `none` hands matching and order to your source |
| `data-vn-debounce` | The host                            | You        | Milliseconds between typing and the query |
| `data-vn-caret`    | An Autocomplete host over a `textarea` | You     | The mark that opens a word at the caret |
| `data-vn-value`    | An option                           | You        | The committed value; falls back to the option's text |
| `data-vn-label`    | An option                           | You        | The committed label; falls back to the option's text |
| `data-vn-keywords` | An option                           | You        | Other words the option matches |
| `data-vn-pinned`   | An option                           | You        | Stays through every query |
| `data-vn-more`     | A pinned option                     | You        | Shows only while `limit` holds matches back |
| `data-vn-aside`    | An element inside an option         | You        | Text the match leaves out |
| `data-vn-empty`    | A row in the frame beside the listbox | You      | Shows while nothing matches |
| `data-vn-loading`  | A hidden row beside the listbox; the host | You; the engine on the host | Shows while a query runs |
| `data-vn-failed`   | A hidden row beside the listbox     | You        | Shows after a failed query |
| `data-vn-short`    | A hidden row beside the listbox     | You        | Shows while the text is shorter than `min` |
| `data-vn-expanded` | The host                            | Engine     | The list shows |
| `data-vn-active`   | An option                           | Engine     | The active option, beside `aria-selected="true"` |

| Option      | Attribute | Default                | Effect |
| ----------- | --------- | ---------------------- | ------ |
| `select`    | none      | required               | Receives every commit request |
| `query`     | none      | none                   | Receives each remote query on a host with `data-vn-filter="none"` |
| `automatic` | none      | `false`                | Activates the first enabled match as the text changes |
| `min`       | none      | `0`                    | The least count of characters that lists a match or sends a query |
| `press`     | none      | `false`                | A press on the closed field opens the list |
| `admit`     | none      | every option           | Admits or hides an option before the query reads it |
| `limit`     | none      | every match            | The most matches that show |
| `late`      | none      | at once                | Milliseconds before the `data-vn-loading` row shows |
| `describe`  | none      | `describeListboxCount` | The status sentence |
| `show`      | none      | always                 | Gates typed text; an explicit opening ignores it |
| `state`     | none      | none                   | Receives `{ expanded, active, count }` after each change |

| Member                              | Returns                | Effect |
| ----------------------------------- | ---------------------- | ------ |
| `expand()`                          | `boolean`              | Filters by the field's text and shows the list |
| `collapse()`                        | `boolean`              | Hides the list and clears the active option |
| `filter(query)`                     | `number`               | Filters and returns the enabled match count |
| `activate(option)`                  | `boolean`              | Makes an option active; `undefined` clears it |
| `next()`, `previous()`              | `boolean`              | Moves the active option, wrapping |
| `excluded(option)`                  | `boolean`              | Reports an option you hid yourself |
| `write(text)`                       | `boolean`              | Writes the field and dispatches `input` and `change` |
| `fail()`                            | `boolean`              | Shows the `data-vn-failed` row for the running query |
| `retry()`                           | `boolean`              | Sends the last query again, with no debounce |
| `input`, `frame`, `listbox`         | elements               | The parts read at construction |
| `expanded`, `active`, `count`, `failed` | state              | The state the engine projects |

| Event | Cancelable | Detail | Fires |
| ----- | ---------- | ------ | ----- |
| none  |            |        | The composing engine dispatches `query`, `select`, and `change` under its own name |

| Code              | Thrown when |
| ----------------- | ----------- |
| `LISTBOX_ANATOMY` | The input or the listbox is missing or doubled; the input lacks `autocomplete="off"`; the popover is not `popover="manual"`; the listbox stands inside an `input-group`; the frame holds the input; the empty row stands inside the listbox |

Teardown: `destroy()` restores each projected attribute that still equals the engine's last write and leaves every `hidden` you wrote.

Rules:

- Write `role="listbox"` with a name on the list, `role="option"` on each option, and `role="group"` with `aria-labelledby` on each group.
- Write `autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"` on the input; write `enterkeyhint="search"` where a source answers.
- Pass the query's `signal` to your source, check `signal.aborted` before you change the rows, and set the host's `aria-busy` to `false` after you render.
- Select the active option by `aria-selected="true"` in your own styles.
- Size the list with `listbox-sm` or `listbox-lg`, or set `--vn-listbox-height` on the host.
````

### 5. Fate of `workbench.md` and of each section of the present `SKILL.md`

**Ruling.** `/home/user/veneer/skills/enterprise-veneer/references/workbench.md` is deleted as a file: its general rules move, and its dated readings and showcase-specific compositions are deleted. Each section of the present `SKILL.md` moves; none stays under its present heading.

| Present `SKILL.md` section | Fate | Destination |
| --- | --- | --- |
| Opening paragraph | Deleted | The two opening rules of point 2 replace it |
| `## Read the installed contracts` | Moved | Install and paths to `SKILL.md` § Portability; the five task routes to `references/selection.md`; factory names to the cards |
| `## Assign each mechanism` | Moved | Ownership bullets to `SKILL.md` § Ownership; drag ownership to the `VeneerDrag` card; editing lifecycle and `binding: { defer: true }` to `patterns.md` § Save a form; list control and listbox recipes to `engines-lists.md`; `@import` and TS2882 to `scope.md` § Load the sheets; theme packs to `paint.md` § Pick a pack and a mode |
| `## Compose the surface` | Moved | Registry-classes rule and gap report to `SKILL.md` § Styling law and § Report a gap; copy rules to `patterns.md` § Write copy; `svh` windows and banner arrival to `layout.md` |
| `## Prove the composed task` | Moved | `references/proof.md` |

| `workbench.md` section | Fate | Destination |
| --- | --- | --- |
| The vocabulary | Deleted | The names stand in the registries |
| Mount the shell | Deleted | The shell belongs to the showcase |
| Clear the fixed banner | Moved, without dated readings | `layout.md` § Clear a fixed banner |
| Compose the examples | Moved, general rules alone | `patterns.md` § Compose a screen |
| Hold a window at one height | Moved | `layout.md` § Hold a window at one height |
| Compose the pages | Split | Toaster `overlay` and `bg-body` rules to the `VeneerToaster` card; `binding: { defer: true }` to `patterns.md` § Save a form; the bar rule to `layout.md` § Align a bar to the grid; one row for each page to `patterns.md` § Compose a screen; controller lifecycle, `data-workbench-frame`, `readBarEdges`, proof widths, and gap numbers deleted |
| Offer the theme choice | Moved, without the `veneer.workbench.*` storage keys | `patterns.md` § Offer a theme choice |
| Offer Go to | Split | Markup and option rules to the `VeneerPalette` card and `patterns.md` § Offer Go to; Contents search rules and range readings deleted |
| Run the variants and the portfolio | Leaves the skill | `/home/user/veneer/guides/veneer.md` § Capture portfolio, with design `/home/user/veneer/.orkestrel/veneer/designs/captures.md` as its ruling file |
| Sweep the contrast population | Split | General rule to `proof.md` § Read both modes and each pack; the population and its figures deleted |

Four citations name a heading that moves, and the Orchestrator owns each edit:

- `/home/user/veneer/.orkestrel/veneer/tenets.md:190` (`settling`) cites `workbench.md` § Run the variants and the portfolio; retarget to guide § Capture portfolio.
- Tenet H2 cites `SKILL.md` § Compose the surface; retarget to `SKILL.md` § Styling law.
- `/home/user/veneer/.orkestrel/veneer/README.md:39` names `references/workbench.md`; replace with the layer table.
- `/home/user/veneer/guides/veneer.md:5-6` says "in this repository"; name the installed path of point 8 beside it.

### 6. Frontmatter and manifest

**Ruling.** The frontmatter holds `name` and `description` alone, and the description names no version, by tenet D3. The manifest follows scaffold's form at `/home/user/scaffold/.agents/skills/enterprise-bootstrap/agents/openai.yaml`.

The following text is the frontmatter of `SKILL.md`.

```yaml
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
```

The following text is `skills/enterprise-veneer/agents/openai.yaml`.

```yaml
interface:
  display_name: 'Enterprise Veneer'
  short_description: 'Choose and wire Veneer elements, classes, and engines on Bootstrap contracts'
  default_prompt: 'Use $enterprise-veneer to choose and wire the Veneer parts of this interface.'
```

### 7. Checks

**Ruling.** Six cases stand in `/home/user/veneer/tests/guides.test.ts` and three in `/home/user/veneer/tests/distribution.test.ts`; one trial follows them. The skill carries no rule that forbids reading the package's declarations, because such a rule would hide the reading the trial counts.

| Case title | File | Reads | Planted control |
| --- | --- | --- | --- |
| `lists every file of the enterprise-veneer skill in its layer table, beside a planted file` | `tests/guides.test.ts` | The directory against the `File` column | A file the table lacks |
| `resolves every reference heading, guide heading, and enterprise-bootstrap title the skill routes to, beside a planted heading` | `tests/guides.test.ts`, replacing the case at line 613 | Every `Open` and `Guide` cell and every `§` citation | A heading that no file holds |
| `resolves every attribute, token, class, event, code, and export the skill names in its registry, beside a planted name of each kind` | `tests/guides.test.ts` | `data-vn-*` and `data-bs-*` in `ATTRIBUTE_NAMES`; `--vn-*` in `TOKEN_NAMES`; `class="…"` values and `Class` cells in `CLASS_NAMES`; `NAME.vn.ENGINE` in `VENEER_*_EVENTS`; codes in `VENEER_ERROR_CODES`; `create*` and `Veneer*` in the exports of `src/browser/index.ts` | One name of each of the six kinds |
| `routes every reference section and every screen of the showcase from the selection table, beside a planted section` | `tests/guides.test.ts` | The `Section` column against `SECTIONS`, `EXAMPLE_SECTIONS`, `PAGE_SECTIONS`, less `overview` and `reference` | A section id no row names |
| `holds one card for each Veneer engine, in the file its layer row names, beside a planted engine` | `tests/guides.test.ts` | `## Veneer<Name>` headings against the Veneer classes that `src/browser/index.ts` exports | An engine with no card |
| `imports only real exports in its code fences` | `tests/guides.test.ts:113`, extended | The skill's `ts` fences beside the guide's | The case's own |
| `packs the enterprise-veneer skill with every file of its layer table` | `tests/distribution.test.ts` | The packed file list | A layer row with no packed file |
| `compiles every ts fence of the skill against the packed package and matches each card's options and events to its types` | `tests/distribution.test.ts` | Each fence, and one generated line for each card: `{ OPTION: true, … } satisfies Record<keyof Veneer<Name>Options, true>` and the same over `keyof Veneer<Name>EventMap` | A card with one option removed and one added |
| `mounts each engine card's markup from the packed browser entry, constructs the engine, and destroys it, beside a planted card without its host part [requires a browser]` | `tests/distribution.test.ts`, beside the case at line 1381 | Each card's `html` fence | A card whose fence lacks the host attribute |

The compile case uses the TypeScript compiler as the reader of the option and event types, so the repository gains no second parser. Where `tests/setupPolicy.ts` leaves `skills/**` out of its Markdown sweep, add the directory to that sweep; the substitutions of `/home/user/scaffold/.claude/rules/writing.md` and tenet D3 (no version, total, or date) then hold for the skill.

**The trial.**

- **What the reader gets.** An empty consumer project with the packed tarball installed, so the skill stands at `node_modules/@orkestrel/veneer/skills/enterprise-veneer/`; `@orkestrel/scaffold` installed for `enterprise-bootstrap`; the path of `SKILL.md`; and one goal-only prompt that states an outcome and names no class, attribute, factory, or file. The reader gets no guide, no showcase, and no repository.
- **What it measures.** Calls, failed calls (a type error, a thrown `VeneerError`, a build failure), and out-of-band reads: any read or search under `node_modules/@orkestrel/veneer/dist/` or of a guide. The tier passes with zero failed calls and zero out-of-band reads, by `/home/user/scaffold/.agents/skills/orkestrel-debrief/references/field-testing.md` § The scoreboard.
- **Next-use accounting.** For each read: the file, the heading, and whether the reader used a name from it; then the rows and cards never read, and each name the reader wrote that no card holds.

### 8. Shipping

**Ruling.** The package ships the skill: add `"skills/enterprise-veneer"` to `files` in `/home/user/veneer/package.json`. The guide does not ship under reading B of point 4.

- **Evidence.** `/home/user/scaffold/package.json` lists `dist/host` in `files`, and the installed copy carries `node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap/**`. Scaffold ships its skills inside its package.
- **Why the package is the only carrier.** Tenets R4 and W9 keep the skill at `skills/enterprise-veneer/` and out of scaffold, so scaffold's host bundle cannot carry it. The installed `dist/host/guides/` holds `form.md` and `table.md` and no `veneer.md`.
- **Pointer.** `README.md`, which ships, names `node_modules/@orkestrel/veneer/skills/enterprise-veneer/SKILL.md` in one sentence.
- **Check.** The `packs the enterprise-veneer skill…` case of point 7.

### 9. Lanes

**Ruling.** Fourteen writing units share no file: one frame unit, twelve reference units in four waves of three, and one checks unit; the trial follows the gate. Each lane creates its own file from the outline of point 2, so no lane fills a file another lane made.

| Order | Unit | Role and engine | Owns | Inputs | Acceptance |
| --- | --- | --- | --- | --- | --- |
| 0 | `skill-frame` | writer, `opus` | `SKILL.md`, `references/selection.md`, `agents/openai.yaml` | Points 1, 2, 3, 6; `SECTIONS`, `GROUPS`, `OWNERSHIP`, `ENGINE_ROWS`; present `SKILL.md` | Every `SECTIONS` id has a row; every `Open` cell names a heading of point 2 |
| 1 | `skill-scope` | writer, `builder` | `references/scope.md` | Guide § Install, § Boot a Bootstrap page, § Build a common page; `ATTRIBUTE_NAMES.bootstrap`; tenet E5 | Each fence compiles against the packed package |
| 1 | `skill-lists` | writer, `builder` | `references/engines-lists.md` | Point 4 cards; matrices `listbox.md`, `autocomplete.md`, `combobox.md`, `palette.md` under `/home/user/veneer/tests/fixtures/matrices/`; rulings 10 and 11 | Five cards in the form of point 4 |
| 1 | `skill-forms` | writer, `builder` | `references/engines-forms.md` | Registries of point 2; `additions.md` | Five cards |
| 2 | `skill-content` | writer, `builder` | `references/engines-content.md` | Same; ruling 15 for the `VeneerTime` card | Eight cards |
| 2 | `skill-components` | writer, `builder` | `references/engines-components.md` | Same; point 4 `VeneerToaster` card; ruling 13; `additions.md` for Rove and Overflow | Eight cards |
| 2 | `skill-platform` | writer, `builder` | `references/engines-platform.md` | Same | Five cards |
| 3 | `skill-classes` | writer, `builder` | `references/classes.md` | `CLASS_NAMES.veneer`, `TOKEN_NAMES`, guide § Additions | Every class family of `CLASS_NAMES.veneer` has a row |
| 3 | `skill-layout` | writer, `opus` | `references/layout.md` | `workbench.md`; ruling 12; tenet P7 | No dated reading; no showcase id |
| 3 | `skill-paint` | writer, `opus` | `references/paint.md` | `marks.md`; ruling 14; tenets P3, P5, P6 | Same |
| 4 | `skill-patterns` | writer, `opus` | `references/patterns.md` | `workbench.md`; present `SKILL.md`; the landed cards | Twelve screen rows |
| 4 | `skill-proof` | writer, `builder` | `references/proof.md` | Present `SKILL.md` § Prove the composed task | Every rule names what to read |
| 4 | `skill-checks` | writer, `builder` | `tests/guides.test.ts`, `tests/distribution.test.ts`, `package.json` (`files`), `README.md` (one sentence), deletion of `references/workbench.md` | Points 7 and 8 | Nine cases, each with its planted control |
| 5 | gate, then trial | `verifier`, then a driver | none | Point 7 | Zero failed calls, zero out-of-band reads |

The frame unit lands first as the types-first analog: it fixes every heading that a later lane writes under. Part B rulings 10 to 15 land through `nits-6` before wave 1, so no name moves under the text.

---

## Part B: open rulings

### 10. Listbox rows of a dismissed query

**Ruling.** Rows that answer another text never show. Every opening of a popup list on a host with `data-vn-filter="none"` (a press, `expand()`, `show()`, ArrowDown, ArrowUp, Alt+ArrowDown) asks the source for the field's text when the rows answer another text, a dismissed query included. The reader sees the `data-vn-loading` row alone, after `late` milliseconds where `late` is set; a host with no loading row stays closed until the answer. An in-flow list keeps its rows.

**Sub-ruling.** An opening sends its query with no debounce, as `retry()` and the Palette's opening do (guide lines 5834-5838): the debounce gathers keystrokes, and an opening is one event.

**State of the tree.** The matrix and the guide already hold the main ruling: rows `listbox-128` to `listbox-137`, `combobox-52`, and `autocomplete-29` read `holds`, and guide § Remote queries states it at lines 5548-5557. The finding at `/home/user/veneer/tmp/units/consistency/nits.md:44` predates those rows. `nits-6` runs the named cases first and repairs only what fails.

Files and cases a build lane changes:

- `/home/user/veneer/src/browser/VeneerListbox.ts:1066-1070`: `#ask` sends through `#begin` and `#send` in place of `#schedule`.
- `/home/user/veneer/tests/src/browser/VeneerListbox.test.ts` (cases near lines 2000 and 2116), `VeneerAutocomplete.test.ts:940`, `VeneerCombobox.test.ts:1840, 1895`: each opening case reads the query in the task of the opening on a host with `data-vn-debounce`, beside a typed query that waits.
- `/home/user/veneer/tests/fixtures/matrices/listbox.md` § Remote openings: one row for an opening over a debounced host.
- `/home/user/veneer/guides/veneer.md` § Remote queries: one sentence after line 5550.
- `/home/user/veneer/src/browser/types.ts`: one TSDoc sentence on `VeneerListboxInterface.expand` and on `VeneerComboboxInterface.show` (nits line 46).
- `/home/user/veneer/tests/fixtures/tla/suggestions.tla.ts`: one action for an opening that asks again, and the `states` figure that `/home/user/veneer/tests/setupServer.ts` pins (nits line 47).

### 11. Palette page placeholder

**Ruling.** Yes: a page names its own placeholder, and the tree already builds it. The container of the page carries `data-vn-placeholder` (`ATTRIBUTE_NAMES.veneer.palette.placeholder`), and a target carries `placeholder` in `VeneerPaletteTarget` (`/home/user/veneer/src/browser/types.ts:5004-5011`). The order is the target, then the container, then the field's own placeholder.

Files and cases: none to build. Evidence: matrix rows `palette-74` to `palette-77` read `holds` in `/home/user/veneer/tests/fixtures/matrices/palette.md` § Page placeholder; the specimen at `/home/user/veneer/app/browser/sections/command-palette.html:1371-1372, 1447-1448`; guide line 5799; the case near `/home/user/veneer/tests/src/browser/VeneerPalette.test.ts:1644`. `nits-6` closes the item at `nits.md:21` as built. The `VeneerPalette` card of point 9 carries the attribute and the order.

### 12. `sticky-bottom` and `--vn-inset-bottom` in a nested scroll region

**Ruling.** `sticky-bottom` takes no inset anywhere. Delete the Veneer rule; the class keeps Bootstrap's `bottom: 0`. A bar that belongs to the screen takes `fixed-bottom`, which keeps the taller of the home bar and the keyboard, as guide § Tabs at the foot states.

Evidence: `/home/user/veneer/src/styles/components/_insets.scss:30-32` sets `.sticky-bottom { bottom: var(--vn-inset-bottom); }` for every scroll container, and no selector tells the page's scroller from a nested one. Both specimens are nested (`/home/user/veneer/app/browser/sections/position-helpers.html:60`, `/home/user/veneer/app/browser/sections/navbar.html:532`), and the proof at `/home/user/veneer/tests/src/styles/components/insets.test.ts:112-153` holds nested fixtures alone. No specimen needs the inset, so by the user's rule of less is more the addition leaves.

Files and cases a build lane changes:

- `/home/user/veneer/src/styles/components/_insets.scss`: remove the `.sticky-bottom` rule.
- `/home/user/veneer/src/core/constants.ts`: remove the `bottom` leaf of `CLASS_NAMES.veneer.components.sticky`; `raised` stays. Remove its route in `OWNERSHIP` of `/home/user/veneer/app/browser/constants.ts` where one stands.
- `/home/user/veneer/guides/veneer.md`: the `.sticky-bottom` row of § Additions (near line 6848), its row and sentence in § Phone insets (near lines 9752 and 9765), and the two long lines near 47 and 51 that name it.
- `/home/user/veneer/app/browser/sections/position-helpers.html:264-265, 282-286`: the legend "Sticks over the home bar." reads as Bootstrap's class does.
- `/home/user/veneer/tests/src/styles/components/insets.test.ts:112-153`: the case reads `0` for a `sticky-bottom` bar in a region and in the page under a set inset, with a `fixed-bottom` bar that reads the inset as its control; rename the case to match.
- `/home/user/veneer/tests/src/styles/index.test.ts`: the parity case follows the guide row.

### 13. Calendar `aria-pressed` and `aria-selected`

**Ruling.** One form, the grid's: `aria-selected` on the cell (`td`) of each chosen day and of each day of a chosen range. Remove `aria-pressed` from the day button. `aria-current="date"` and `aria-disabled="true"` stay on the button, where `/home/user/veneer/src/styles/components/_calendar.scss:52-101` reads them. Refused: `role="gridcell"` on the button over a presentational `td`, which is a larger rework on an unchecked claim.

Evidence: the table carries `role="grid"` and, under a range, `aria-multiselectable="true"` (`/home/user/veneer/src/browser/VeneerCalendar.ts:87-89`); a grid's selection state is `aria-selected` on its cells, and a pressed state on the button inside names the same fact a second time.

Files and cases a build lane changes:

- `/home/user/veneer/src/browser/VeneerCalendar.ts:323`: delete the `aria-pressed` write.
- `/home/user/veneer/tests/src/browser/VeneerCalendar.test.ts:228-230, 288`: read `[aria-selected="true"]` on each chosen day's parent, `[aria-selected="false"]` on the other 41, and no `aria-pressed` anywhere in the host.
- `/home/user/veneer/tests/fixtures/matrices/calendar.md`: one row for the state attribute of a chosen day and of a range.
- `/home/user/veneer/guides/veneer.md` § Calendar: one sentence on the state; § Month grid needs no change.
- `/home/user/veneer/app/browser/sections/agenda.html` and `schedule.html`: read their three matches for `aria-pressed` and repair any day that carries it. `calendar.html:717-723` and `/home/user/veneer/tests/app/browser/sections/Calendar.test.ts` carry none and need no change.

### 14. Spinner and progress ring ink in One Half dark

**Ruling.** A spinner or a progress ring is a one-part mark and takes `text-primary` for the primary role and `text-KEY-emphasis` for every other role key. No pack value, class, or token changes.

Evidence: `/home/user/veneer/.orkestrel/veneer/designs/marks.md` reads the role color against the body in four cells (Default light, Default dark, One Half light, One Half dark). `primary` reads 4.50, 3.43, 4.78, 3.06 and holds 3:1 in each. `secondary`, `success`, and `danger` read 2.97, 2.72, and 2.94 in One Half dark; `info` and `warning` read 1.96 and 1.63 in Default light. The emphasis ink reads 6.33, 6.94, and 5.96 for `secondary`, `success`, and `danger` in One Half dark. A fixed list by key lets an author follow the rule with no measurement.

Files and cases a build lane changes:

- `/home/user/veneer/app/browser/sections/progress.html:658, 684, 710, 736, 762, 789, 816`: `text-secondary`, `text-success`, `text-info`, `text-warning`, `text-danger`, `text-light`, `text-dark` each gain `-emphasis`.
- `/home/user/veneer/app/browser/sections/spinners.html:10, 13, 16, 19, 22` and `46, 49, 52, 55, 58`: the same for `secondary`, `success`, `danger`, `warning`, `info`. Lines 7, 43, 290 (`text-primary`) and 25, 61 (`text-body-secondary`) stay.
- `/home/user/veneer/tests/app/browser/sections/Spinners.test.ts` and `Progress.test.ts`: one case each that reads every role spinner and ring at 3:1 or over against its surface in the four cells, beside a planted `text-success` mark that falls under 3:1 in One Half dark. The case at `Progress.test.ts:219` keeps its title and follows the classes.
- `/home/user/veneer/guides/veneer.md` § Component paint: extend the author rule for text to graphics; § Progress rings: the fence takes the ruled class.
- `/home/user/veneer/.orkestrel/veneer/designs/marks.md`: close its tension 6 with this ruling.

### 15. Relative time that opens a line

**Ruling.** One form: the formatter's own words, unchanged and in lower case, wherever the time stands ("yesterday", "4 minutes ago", "last month"). A relative time is metadata and never a sentence; where a sentence needs it, write the sentence around the `time` element ("Updated yesterday"). No engine change, class, or option. Refused: `numeric: 'always'`, which writes "1 day ago" and loses "now" and "yesterday"; and a capital first letter, which needs a class or an option that no specimen needs and reads wrong in mid-sentence.

Evidence: `/home/user/veneer/src/browser/VeneerTime.ts:116-119` formats with `Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'long' })` and writes the text unchanged. `/home/user/veneer/app/browser/sections/relative-time.html` writes "Updated" before the element, and `/home/user/veneer/app/browser/sections/notification-center.html:118-124` sets the time at a row end in `small text-body-secondary`, where lower-case metadata reads as intended.

Files and cases a build lane changes:

- `/home/user/veneer/guides/veneer.md` § Relative time: one sentence with the rule.
- No source, specimen, or test change. The `VeneerTime` card and `patterns.md` § Write a time carry the rule in the skill.

---

## Tensions

- **Point 4, card home.** D2 and the `recipes` rule against the direction of 2026-12-26; two readings reported, reading B recommended. Points 1, 2, 7, 8, and 9 follow the ruling.
- **Reference count.** Twelve references against the model's nine; the split by engine group is what lets a reader load 5 to 8 cards in place of 31.
- **Point 10, debounce.** The sub-ruling goes past the finding and changes one path and the pinned model state count. The Orchestrator can strike it and leave the rest of the ruling whole.
- **Point 12.** The ruling removes a shipped addition; a root-level `sticky-bottom` bar then sits under the home bar, as it does in Bootstrap.
- **Point 14, scope.** `info` and `warning` change because of Default light figures, which the finding did not name, and the spinner Colors specimen then departs from Bootstrap's documented classes. The Orchestrator can narrow the list to `secondary`, `success`, and `danger`; the author rule then needs a per-pack condition.
- **`Section` column.** It serves the check more than the package-alone reader; the alternative is a separate map in the test.
- **Tenet edits.** `settling`, H2, and, under reading B, D2 need Orchestrator edits before the skill lands.

## Risks

- **Line numbers drift.** Lanes were editing the tree on 2026-12-26; each cited line is a pointer, and each change is also named by key, heading, or case title.
- **Point 13 is unverified in assistive technology.** No screen-reader reading exists for either form.
- **Unconfirmed cells.** The `Section` of `VeneerResizer`, `VeneerConfirm`, `VeneerRove`, and `VeneerOverflow`, and the guide headings of `VeneerPassword`, `VeneerPlayer`, `VeneerPopout`, `VeneerRove`, and `VeneerOverflow`, were not confirmed; the lanes copy them from `ENGINE_ROWS` and the guide after the build lands.
- **Toaster card details.** The `TOASTER_OPTIONS` row for invalid `order` and `shortcut` values and the teardown line rest on guide § Toast stack prose; the mount case of point 7 and the lane's reading of `VeneerToaster.ts` settle them.
- **Scaffold pointer.** The trial reader finds `enterprise-bootstrap` only where scaffold is installed; a consumer without scaffold has the Veneer skill alone.

## Measurements

- **Present.** Role color against body in four cells for six keys, and emphasis ink for three keys in One Half dark (`marks.md`); two failed trials with their causes (ledger rows 785-826).
- **Missing.** Emphasis ink readings for `info`, `warning`, `light`, and `dark` in the four cells (the case of point 14 supplies them); line and byte counts of the written skill; any trial of the designed skill.

Files this report rests on: `/tmp/claude-0/s/901013658852/scratchpad/briefs/design-4-brief.md`, `/home/user/veneer/skills/enterprise-veneer/SKILL.md`, `/home/user/veneer/skills/enterprise-veneer/references/workbench.md`, `/home/user/veneer/src/core/constants.ts`, `/home/user/veneer/src/browser/constants.ts`, `/home/user/veneer/src/browser/types.ts`, `/home/user/veneer/src/browser/factories.ts`, `/home/user/veneer/src/browser/plugins.ts`, `/home/user/veneer/app/browser/constants.ts`, `/home/user/veneer/guides/veneer.md`, `/home/user/veneer/.orkestrel/veneer/tenets.md`, `/home/user/veneer/.orkestrel/veneer/plan.md`, `/home/user/veneer/.orkestrel/veneer/ledger.md`, `/home/user/veneer/.orkestrel/veneer/designs/additions.md`, `/home/user/veneer/.orkestrel/veneer/designs/marks.md`, `/home/user/veneer/tmp/units/consistency/nits.md`, `/home/user/scaffold/.agents/skills/enterprise-bootstrap/SKILL.md`, `/home/user/scaffold/.claude/rules/documentation.md`.
