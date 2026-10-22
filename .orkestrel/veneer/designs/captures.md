# Scoped captures

Scoped captures let a journey run, a capture run, and a staleness check each cover one named destination. The `journey` and `capture` commands share one runner. Owner tags derived from the showcase registry select the population, and a manifest of source digests decides which frames are current.

| Chunk | Builds |
| --- | --- |
| S3 | the `journey` and `capture` commands, owner tags, state declarations, and the scoped closing proof, proven on `pages:mail` |
| S4 | the case splits that make each owner selectable alone |
| S5 | scope directories, run records, the manifest, and the staleness script |
| S7 | the scaffold scripts, the scaffold text amendments, and the retirement of the interim runners |

S2 applies the accepted registry before S3 defines any tag. V1, V2, V3, V4, and V8 in `.orkestrel/veneer/tenets.md` govern run order, capture order, staleness, judging, and the boot-cost measurement; the `integrity` rule names the inputs and outputs this design keeps in step. Until S7 lands, scoped frames serve iteration and preflight only, and a verdict round judges one whole-matrix run (V4).

## Ownership

Veneer edits no scaffold-owned file; a change to one is a scaffold commit and a release.

| Element | Owner | Basis |
| --- | --- | --- |
| The `CAPTURE` read, the `capture` provide, `appJourney`, and the `variant` and `variants` provides in `vite.config.ts` | scaffold; `scaffold repair` restores the file | the blueprint in scaffold `src/core/compilers.ts` marks `vite.config.ts` as `ownership: 'content'` |
| `configs/app/vite.journey.config.ts`: the variants, the `directory` provide, the commands, `groupOrder`, and the tag definitions | Veneer; `scaffold repair` never rewrites it | scaffold `.agents/skills/orkestrel-journey/references/captures.md` § Variants names the wrapper birth-owned |
| `tests/app/browser/integration.test.ts` | Veneer | birth-owned in the scaffold blueprint |
| `tests/setupBrowser.ts` and its proof | Veneer | birth-owned in the scaffold blueprint |
| The `test:journey` script | scaffold, in the part of `package.json` that `scaffold repair` writes | scaffold `src/core/compilers.ts` |
| The `journey` and `capture` scripts | Veneer; `scaffold repair` writes only the names its blueprint carries | S7 acceptance proves that repair keeps both |
| Vitest tags, the `--tags-filter`, `-t`, `--project`, and `--bail` flags, task `meta`, and the task tree | installed Vitest | `node_modules/vitest` |
| `createPortfolio` and `expandCaptures` | installed `@orkestrel/test/browser` | its declaration entry |
| The journey runner, the capture runner, and the staleness script | Veneer in `tmp/units/` until S7; scaffold skill scripts from S7 | § Fail first |
| Skill text: `references/captures.md` and `SKILL.md` of `orkestrel-journey`, and `references/capture-harness.md` of `orkestrel-polish` | scaffold | § Scaffold changes |

## Taxonomy

**Scopes.** `GROUPS` in `app/browser/constants.ts` supplies the scopes: the `showcase` area is `shell`, the `examples` area is `examples`, the `pages` area is `pages`, and every other group is `reference` (flattened as `SECTIONS`).

**Parts.**

| Scope | Parts | Drill-down within the part | Derived from |
| --- | --- | --- | --- |
| `reference` | the group ids `getting-started`, `customize`, `layout`, `content`, `forms`, `search-selection`, `components`, `helpers`, `utilities`, and `platform` | the section id, through `owner:reference:<group>:<section>` | `Section.group` in `app/browser/types.ts` |
| `examples` | `board`, `settings`, `records`, `prices`, `files`, `workspace` | the state | the `EXAMPLE_SECTIONS` ids |
| `pages` | `dispatch`, `mail`, `accounts`, `launch`, `sign-in`, `article` | the state | the `PAGE_SECTIONS` ids |
| `shell` | `overview` and `reference` (the sections of the `showcase` area), and the chrome parts `contents`, `go-to`, `footer` | the state | the area section ids, plus a `SHELL_PARTS` constant in `tests/setupBrowser.ts` |

**Registry.** S2 owns the group and section lists. The Parts table names the members of `GROUPS`, `EXAMPLE_SECTIONS`, and `PAGE_SECTIONS` for reading, and the registry wins on any difference. Derive owner tags, selectors, and parts from `GROUPS` and `SECTIONS`, including each section's group. A section that S2 renames, moves, or adds changes its tags and nothing else. A planned section (`avatars`, `sticky-offset`, `resize`, and the `colors` split from `text`) gains its tags when its registry entry lands; no empty destination carries a tag. Assert no count of parts or tags.

**One canonical owner.** Give each case and each state one canonical owner. Record a dependency on another destination apart from ownership. Keep the shell Go to palette (`shell:go-to`) separate from `reference:search-selection:command-palette`.

**Assignment.** `resolveCapturePart(state)` in `tests/setupBrowser.ts` gives every `STATES` entry one part, in this order:

1. An explicit exception wins.
2. A `PACKED` row's state takes the part of the row's `id`. Move `PACKED` from the journey file into `tests/setupBrowser.ts` beside `PACK_SCREENS`, as an explicit table (scaffold `.claude/rules/tests.md` § Shared test infrastructure places data tables in a setup file). The table holds the non-reference `PACK_SCREENS` rows (`overview`, `board`, `dispatch`, `settings`) and the reference picks `themes`, `splitter`, `keycaps`, `flush-controls`, and `details`, with titles and groups resolved from `SECTIONS`. Compare the successor population with the baseline; never derive a pick as the first addition of a group, because regrouping changes that population. Registering `sticky-offset` or `resize` can add a `PACKED` row, and S10 compares the population again.
3. Otherwise the part is the destination id equal to the state, or the longest destination id that the state starts with followed by `-`. The destinations are `SECTIONS`, `EXAMPLE_SECTIONS`, `PAGE_SECTIONS`, and the shell parts. The state `details-open` matches `details`, `file-drop-over` matches `file-drop` and not `files`, and `go-to-empty` matches `shell:go-to`.
4. When nothing matches, the always-on proof fails and names the state.

**Capture-state names.** Every reference capture state is the section id, or the section id followed by a hyphen and a state name: `details-open`, `file-drop-over`, `remote-suggestions-loading`. S2 renames each changed section's states to start with its accepted id. The Remote suggestions states `remote-suggestions-loading`, `remote-suggestions-aborted`, `remote-suggestions-results`, and `remote-suggestions-empty` follow the rule and carry no exception row. The reference states `modal-entry-closed`, `overlay-screen`, and `reference-anchor` are exempt: each names what its frame shows and not its section, so the longest-prefix match misses or misplaces it (`modal-entry-closed` matches the `modal` section, and `reference-anchor` matches the `reference` shell part), and the exceptions table gives each one owner. Every other reference state follows the rule.

**Exceptions.** The table lists the states the longest-prefix match misses or misplaces. Each target comes from what the frame shows.

| State | Part | Frame |
| --- | --- | --- |
| `arrival` | `shell:overview` | the whole Overview page at arrival |
| `page-footer` | `shell:footer` | the `contentinfo` footer |
| `modal-entry-closed` | `reference:getting-started:javascript` | the overlays figure of the JavaScript section |
| `editor-entry-closed`, `card-editor-screen` | `examples:board` | the Board card editor |
| `overlay-screen` | `reference:components:tooltips` | the Tooltips section with a live tooltip (`guides/veneer.md` § Capture portfolio) |
| `reference-anchor` | `reference:components:buttons` | the Buttons figure |

**One Half states.** A One Half state belongs to the destination it frames, taken from its `PACKED` row's `id`.

| State | Part |
| --- | --- |
| `one-half-arrival` | `shell:overview` |
| `one-half-board` | `examples:board` |
| `one-half-settings` | `examples:settings` |
| `one-half-dispatch` | `pages:dispatch` |
| `themes-one-half` | `reference:customize:themes` |
| `splitter-one-half` | `reference:layout:splitter` |
| `keycaps-one-half` | `reference:content:keycaps` |
| `flush-controls-one-half` | `reference:forms:flush-controls` |
| `details-one-half` | `reference:components:details` |

A source change to that destination makes the frame stale. A pack-sheet change falls under the shared population (§ Taxonomy, Sources) until § Change to state narrows it.

**Drawer and narrow states.** `contents-first-focused` belongs to `shell:contents` and keeps its own portfolio, restricted to the 390 variants. `files-reading` stays outside `STATES` as its own 320 px portfolio, written under `tmp/captures/files-focused` in the `<theme>-320` variant, owned by `examples:files`, unchanged. Keep the Files example's `files-*` states separate from the File drop reference's `file-drop-*` states.

**Sources.** `resolveCaptureSources(part)` in `tests/setupBrowser.ts` derives each part's own sources:

- Reference section: `app/browser/sections/<id>.html` where `FRAGMENTS` holds it.
- Page: `app/browser/pages/<id>.html` (`PAGE_FRAGMENTS`), plus its controller from `createPages` in `app/browser/factories.ts` (`sign-in` uses `Access.ts`).
- Example: its controller class, which `Showcase.ts` constructs (`workspace` uses `Documents.ts`), plus `sections/settings.html` and `sections/workspace.html`, which `FRAGMENTS` excludes. The `settings` example also owns `Preferences.ts`, because only `Settings.ts` constructs `Preferences`. No constant maps an example id to its class file, so declare an `EXAMPLE_SOURCES` table with one row per example id.
- Shell part: no own source. The code lives in the shared `factories.ts` (`createContents`, `createGoTo`, `createOverview`, `createReferenceIndex`, `createFooter`) and `Showcase.ts`.
- Shared population: one combined digest over the `CAPTURE_SHARED` globs: `src/**`, `app/core/**`, the `app/browser` kind files (`constants.ts`, `errors.ts`, `factories.ts`, `helpers.ts`, `templates.ts`, `types.ts`, `validators.ts`), the `app/browser` files `Showcase.ts`, `Reference.ts` (`Showcase.ts` constructs its class for the reference area), `main.ts`, and `index.ts`, `app/browser/index.html`, `app/browser/sections/*.ts`, `vite.config.ts`, `configs/app/vite.journey.config.ts`, and `package-lock.json`. V3 sets the minimum: `src/`, `app/browser/constants.ts`, `app/browser/factories.ts`, and `app/browser/Showcase.ts`.

**Declarations.**

- State names stay in the `STATES` list in the journey file, where scaffold `captures.md` § The registry requires them.
- Scope and part are derived, never declared; only the exceptions table is hand-written.
- Each behavioral case names its registry destination or a group-level interaction and derives its owner tags from that identity, even when it places no state.
- Each capture case declares the states it places (§ Suite structure) and derives its capture tags from them.
- Reject a state whose resolved owner falls outside its case's selected ownership.

## Selection

**Behavior ownership.** Vitest tags carry ownership.

- Every case in every scope carries `owner:<scope>` and `owner:<scope>:<part>`; a reference case also carries `owner:reference:<group>:<section>`. Derive the tags from the registry; never type them by hand.
- A capture case also carries `<scope>` and `<scope>:<part>`, derived from its `meta.states`. A behavior-only case carries owner tags and no capture tag.
- Define both namespaces in each project's `test.tags`. Definition is mandatory: `strictTags` defaults to true, and a filter name must be defined. Derive the live set as destinations land; the tag set is no permission to register an absent destination.
- The wrapper cannot import app constants, because `app/browser/constants.ts` uses `import.meta.glob` (`FRAGMENTS`, `PAGE_FRAGMENTS`). Keep a static array in the wrapper, provide it as `tags`, and extend the always-on proof to compare both namespaces with the registry-derived set.
- A tag name contains no space and none of `!`, `*`, `&`, `|`, `(`, or `)`, and no name is the operator `and`, `or`, or `not`.

**Commands over one runner.**

- The `journey <selector>` command runs the owner-selected behavior population with capture off, even when the parent environment holds `CAPTURE=1`.
- The `capture <selector>` command runs the same owner population intersected with the capture tags and places frames with `CAPTURE=1`. From S5 it stamps the manifest and reports staleness for the requested frames.
- The capture flag stays as scaffold defines it: `CAPTURE` equal to `1`. Set or remove it in the child's environment, and merge environment names case-insensitively (scaffold `.claude/rules/portability.md` § Processes and executables).

**Selectors.** No selector is implicit; the reference work names `reference` explicitly.

| Selector | Population |
| --- | --- |
| `reference` | every reference group |
| `reference:<group>` | one group |
| `reference:<group>:<section>` | one section |
| `examples`, `examples:<id>` | every example, or one |
| `pages`, `pages:<id>` | every page, or one |
| `shell`, `shell:<part>` | the shell, or one part |
| `all` | every scope; explicit only where a chunk names it (S14, S16, and the gates; V1) |

Selectors resolve from S2's accepted registry, for example `reference:content:data-tables`, `reference:search-selection:remote-suggestions`, `reference:components:steps-timeline`, `reference:helpers:stacks`, and `reference:utilities:colors`. A selector for a planned section (`avatars`, `sticky-offset`, `resize`) resolves when its registry entry lands. Refuse an owner path that names a section id S2 renamed. `test:journey` stays the whole-suite gate.

**Positive filters** (installed Vitest). The runner composes these `--tags-filter` expressions.

- Journey section: `--tags-filter owner:reference:forms:select`.
- Capture section: `--tags-filter "owner:reference:forms:select && reference:forms"`.
- Journey page: `--tags-filter owner:pages:mail`. Capture page: `--tags-filter "owner:pages:mail && pages:mail"`.
- Journey `all`: `owner:reference || owner:examples || owner:pages || owner:shell`. Capture `all` intersects that expression with `(reference || examples || pages || shell)`.
- A literal tag is a complete expression, and colons stay part of the name. No negative term is needed. The `&&` operator intersects, the `||` operator unions, and parentheses group. Repeated filter expressions intersect. An undefined exact name is refused.

**Variants.** The `--variant <name>` flag repeats. The runner translates each name to `--project journey:<variant>` and passes the projects of one stage to one Vitest process. The wrapper declares the `light-390`, `dark-390`, `light-1280`, and `dark-1280` variants.

**State.** The `capture <selector> --state <name>` command selects one registered state within the owner selection. From S5 it resolves the declaring case through the run record and the manifest, and adds the case's quoted exact full name and the proof title to `-t`. A section selection uses S3's owner tags and needs no earlier manifest. Until S5 supplies state resolution, refuse `--state` and name the unavailable capability; never run a broader population silently.

**Refusals.** Vitest validates tag names; the runner and the suite own the empty-selection and ownership checks. The global proof does not count as selected work, so a run whose only match is that proof fails.

| Refusal | Failing control | Chunk |
| --- | --- | --- |
| A bare invocation, with the selector list printed | run each command with no selector and read the non-zero exit | S3 |
| An unknown scope, group, section, part, state, or variant, and an owner path that names a pre-S2 section id | run each command with an unknown name; `resolveCapturePart` throws for `nothing-here` | S3 |
| A state outside its selector | a capture declaration whose state resolves to another owner reddens | S3 |
| An empty selected workload | select a workload with no case while the global proof stays selected; the run fails | S3 |
| Duplicate ownership | declare one state in two cases; the always-on proof reddens by name | S3 |
| A declaration that disagrees with a placement | a case places an undeclared state, or skips a declared one; its per-case check reddens | S3 |
| A registered state declared by no case (the `placement` rule) | remove one state's sole declaration and keep it in `STATES`; the always-on proof reddens by name, even when the state's owner is outside the selection | S3 |
| A variant that `configs/app/vite.journey.config.ts` does not declare (the `placement` rule) | name an undeclared variant and read the refusal | S3 |
| A tag name the wrapper does not define | before S3 defines the tags, `--tags-filter owner:pages:mail` fails with `The Vitest config does't define any "tags"`; after, removing one owner tag from the wrapper reddens the derivation proof | S3 |
| A selected case whose declared capture states fall outside the selector | before S4 splits the case, select `pages:mail` and read the refusal in place of frames written outside Mail | S3, S4 |
| `--state` before state resolution exists | run `capture <selector> --state <name>` and read the refusal that names the missing capability | S3 |
| A stale or mismatched state request, an unknown state, and a missing or stale case lookup | each fails in the S5 controls | S5 |

**Commands a person types.**

- From S3 until S7: `node tmp/units/journey.ts reference:forms:select --variant light-390` and `node tmp/units/capture.ts pages:mail`.
- From S5: `node tmp/units/capture.ts pages:mail --state mail-screen`.
- From S7: `npm run journey -- reference:forms:select` and `npm run capture -- pages:mail`.
- Bare Vitest capture stays available and supplies no manifest stamp: `$env:CAPTURE='1'; npx vitest run --config configs/app/vite.journey.config.ts --no-cache --project journey:light-390 --tags-filter "owner:pages:mail && pages:mail"`.

**Rejected alternatives.**

| Alternative | Reason |
| --- | --- |
| Encode the scope in `CAPTURE=<scope>` | `vite.config.ts` tests `CAPTURE` for the value `1`, so `CAPTURE=pages` turns capture off silently and the run passes having written nothing; scaffold owns that file, and scaffold `.claude/rules/workspace.md` § Configuration authority gives environment loading to it |
| Filter scope through a provided selection and `it.runIf` | it reimplements the tag filter and needs an environment read in the wrapper; Vitest has no CLI `--provide` flag |
| Put scope tokens in case titles | the skill names cases for intents, and a case that places states of several owners defeats a single title token |
| Split the journey file by scope | `appJourney` includes exactly one journey file per application, and tags make the split unnecessary |
| Widen a slow section run to its group at a 3 s boot threshold | the boot-cost measurement and a user decision come first (V8; § Rulings, 2026-10-18) |
| Capture the complement of the selection, or combine `journey` and `capture` in one command | separate commands and no automatic widening (§ Rulings, 2026-10-19); a stale complement stays stale |

## Suite structure

**The case declares its states and owner.**

- Add `captureOptions` to `tests/setupBrowser.ts`: it takes the registry owner beside the state list and the timeout, and returns one `{ tags, meta: { owner, states }, timeout }` options object. Combine the derived owner tags with the capture tags derived through `resolveCapturePart`.
- For a behavior-only case, pass the owner with the states absent and return the owner tags and `meta.owner` alone. Never manufacture capture tags for an empty declaration.
- Vitest combines parent and own tags, deduplicates them, validates their definitions, and merges tag, parent, and own metadata in that order; own metadata wins. Keep `states` on the leaf case, keep wrapper tag definitions free of state metadata, and put no capture tag on a `describe` that contains a behavior-only case.
- A variant-conditional placement passes a variant-conditional list: `contents-first-focused` is listed only when `OWN.width` equals 390.
- Augment `TaskMeta` with the registry owner and `states?: readonly string[]`, and `ProvidedContext` with `tags`, beside the existing augmentation in `tests/setupBrowser.ts`.

**Per-case check.** A `beforeEach` hook notes the size of the `placed` set. An `afterEach` hook asserts that the states the case added to `placed` equal its `meta.states`. A case that places an undeclared state, or skips a declared one, fails by name. A behavior-only case adds no state.

**Capture-free checks.** Capture-free checks carry owner tags, so `journey` includes the selected section's refusal, statechart, keyboard, cleanup, reachability, and matrix proofs, and `capture` excludes them through its positive capture-tag intersection. Preserve the refusal, statechart, and matrix blocks (the census, caption, One Half comparison, and page matrix cases), the reachability cases, the `J6 speaks no engine vocabulary`, `J7 fills, checks, picks, slides, follows, and submits specimen controls with no engine`, and `J8 drives the engine through the component sections and opens nothing on arrival` cases, the frozen-state case, and the behavior-only cases inside the journey blocks. The always-on proof asserts that no case carries a capture tag without `meta.states`. S4 moves the One Half captures out of the matrix block, so that block becomes entirely capture-free.

**J3 split (S4).**

- The `J3 browses every section through the contents` case becomes one `describe` per reference group with owner scope and group tags. Inside each, a `for` loop registers one case per section, `J3 browses <title> through the contents`, with its section owner and capture tags. A loop is needed because `it.each` takes one options object for every row, and each section needs its own `meta.states`.
- The section extras `focus-ring-focused`, `form-controls-screen`, and `reference-anchor` stay in their section's case.
- `reference-composition` gets its own `shell:reference` case.
- Group accumulation moves to `Contents keeps two visited groups open`, a `shell:contents` case that walks two groups.
- Registry census coverage moves to the closing proof, over a file-level census set, asserted only when every reference census contributor ran. A complete reference run discharges it without examples, pages, or shell; a group or section run cannot.
- The last-section smooth-scroll check stays on the last registered section's case.

**Mixed-case splits (S4).** Give every original assertion a named successor in the same chunk, and keep its setup, reached state, negative control, cleanup, journal reading, and family contribution with it (H8). Record the assertion-to-successor map before removing a source case.

| Source case | Named successors | Kept with the successors |
| --- | --- | --- |
| `arrives through native descendant entry with native body focus and closed component ownership` | `Descendant arrival <id> keeps native body focus and closed ownership` for `overview-title`, `example-modal`, and `board-editor`, owned by the shell Overview, the reference `javascript` section, and the Board example | body focus, heading semantics and visibility, fragment, title, and current location, mode, the Board-ready or closed-overlay and refusal assertions, scroll clearance, the accessibility and focus journal, both framing readings of each state (the frame holds what the entry names, and the frame differs from the whole page), and each state's frame and viewport choice |
| `RF1 frames the Options figures, the focus figures, and the current marks through the interface` | `RF1 <section> reaches its option figures` for `dropdowns`, `offcanvas`, `carousel`, `modal`, `tooltips`, and `popovers`; `RF1 focus-management restores, holds, and traps focus`; `RF1 <section> reads its current mark` for `navs-tabs`, `pagination`, `navbar`, and `list-group` | menu persistence and the `{Escape}` key, static-panel focus and close, the last carousel stage stop, modal focus preservation and close, tooltip uniqueness, popover toggle, focus return, persistent-popover keyboard hold and `{Escape}` handling, trap cycling and `{Escape}` handling, and every figure assertion and placement |
| `keeps the mobile page actions reachable through navigation and editor expansion` | `Mobile actions <id> stays reachable` for every original navigation row; `Article reaches its comparison`; `Workspace expands and reduces its editor`; `Dispatch reaches Shipments`; `Mail composes with one focus ring and cancels`; each takes its destination's owner | the fragment and overflow checks and journal for Settings, Dispatch, Mail, Files, Workspace, Accounts, and Article; Article's Timeline navigation and frame; Workspace's row counts and expanded states; Dispatch's tab and row header; Mail's keyboard focus, absent outline, field ring, frame, Cancel, and Send refusal |
| `shell intro geometry raises each window at 1280` | `<destination> arrival keeps its intro and window geometry` for Mail, Dispatch, Accounts, Sign in, Files, Workspace, Launch, and Article | the original desktop bounds, the all-variant readings, and the arrival frames, with the destination owner; `shell-geometry-<variant>.json` stays the aggregate of the rows visited and claims no skipped row |
| `reads the One Half pack on the remaining destinations under its declared variant and returns to Bootstrap` | `One Half <id> keeps its destination and contrast`, one per declared `PACKED` row; `Themes restores Bootstrap and detects insufficient contrast`, capture-free | each destination's heading, exactly-one-screen assertion, pack and background readings, subject membership, every contrast reading, lowest-reading journal, and frame; pack-on and pack-off mode independence, the both-mode negative color controls, and the accepted and refused contrast fixture with its cleanup, in the Themes successor; the existing sole Dispatch placement, with no second one |
| `styles2 reaches flush fields, exclusive disclosures, meters, sequences, keycaps, and pending paint` | `styles2 <section> reaches its specimen` for `flush-controls`, `details`, `meters`, `steps-timeline`, `keycaps`, and `button-states` | every registry lookup and visible-region assertion; the Route name keyboard focus and frame with `flush-controls`; the collection and delivery replacement, absence, keyboard, and open frame with `details` |
| `clears the destination search and reaches the chronological follow specimen` | `Clear button empties destination suggestions`; `Log tail follows, holds earlier content, and jumps to newest` | the clear, focus, and empty-list claims with the first; stream completion, scroll retention, Jump refusal and focus, and the states with the second |

A case that remains across owners is neither a reference-only nor a section-only proof. Before admitting a selector, refuse a selected case whose declared capture states fall outside it, and split any remaining multi-owner capture population by the same assertion-preservation rule. A group interaction owns its group and no section tag; the shell's navigation interactions stay shell-owned.

**Group rung.** Run one time, when the group's last section closes, as a separately named selection: run the group's owner-selected cases, assert that they place exactly the union of their declared states, and prove the group's cross-section interactions. Run no whole-registry census at this rung; the census belongs to the complete reference milestone (S14).

**Named shell exception: destination projections.** Whenever a destination is added or moved, run these as explicit separate selections beside the destination work, and never append `shell` to a section command:

- the `shell:contents`, `shell:go-to`, and `shell:reference` cases;
- the Contents group string of the `J1 arrives on the showcase and reads its header, state, and contents` case, the `orders the reference rail by the approved information architecture` case in `tests/app/browser/constants.test.ts`, and the reference index cards;
- the registry and navigation proofs in `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts`.

The group-list assertion already lists the groups in the order `GROUPS` holds; S2 changes the section-level assertions (the first and last `SECTIONS` ids and one section title). The exception applies at regrouping and at a group's closing rung when its trigger occurred (the `destinations` rule). Parked examples, pages, and shell frames stay stale until their resumption, with no `.skip`, no deletion, and no removal from `STATES`.

**Closing proof, scoped to what ran.** The closing case is `places every registered state and writes the variant artifact`. Walk `task.file` through `collectCaptureCases` and retain every declaration even when selection set its mode to `skip`; Vitest applies name and tag filters to collected task modes.

- Always on, in every run:
  - the expansion is unique;
  - the union of every case's `meta.states` equals `STATES`, plus the drawer state at 390;
  - the declarations are pairwise disjoint, a static duplicate refusal that a scoped run cannot hide;
  - every state resolves to exactly one part;
  - every behavioral case has one valid registry owner with the derived owner tags, every capture declaration agrees with that owner, and the provided `tags` equal both derived namespaces;
  - a registered state with no declaring case fails by name, even when its owner was not selected; the failing control for the `placement` rule removes the sole declaration and keeps the state registered;
  - the existing refusal controls stay, and in a scoped run they apply to a registry fixture, so absence from the selected union cannot make a control vacuous.
- Complete run: the existing assertions stay unchanged. The `placed` set equals `STATES` plus the drawer state; placements equal `STATES` when capturing and are empty otherwise; the written names and the variant's disk listing equal the expansion when capturing; the `proven` families equal `FAMILIES`. The run writes `tmp/journey/<variant>.txt`. Call a run complete only when every behavioral case, capture-free cases included, ran successfully; selecting all capture cases alone claims no whole-suite acceptance.
- Scoped run:
  - `placed`, `PORTFOLIO.placements` (when capturing), and the written names equal the union of the ran cases' states, except the requested-state projection (§ Integrity);
  - the variant's disk listing is a superset of the written names and a subset of the full expansion, so no orphan file survives;
  - `proven` is a subset of `FAMILIES`;
  - the run writes `tmp/journey/<variant>-scoped.txt`, which names the owner selector, parts, sections, cases, and requested state that ran, so a partial artifact never overwrites the complete one.
- The closing case carries every defined tag, so any positive filter selects it. Give it `meta.states: []`, so it obeys the capture-tag invariant, and exclude it from work counts, behavioral ownership uniqueness, and completion detection. It places no frame. The runner adds its title to every `-t` pattern, and `-t` alone cannot reach a case that a tag filter excludes. A selected workload with no case other than the closing case fails.

**The single-placement guard stays.** `placeShowcaseCapture` in `tests/setupBrowser.ts` keeps its per-portfolio refusal of a second placement. The disjointness proof adds the static form of that refusal.

## Integrity

**Directories (S5).** Frames go to `tmp/captures/states/<scope>/<state>--<variant>.png`, inside the `tmp/captures/` home that scaffold `.agents/orchestration.md` § tmp layout names.

- The wrapper provides `directory`: `tmp/captures/states` when capturing, and `tmp/captures/no-capture-<variant>` otherwise.
- `createScopedPortfolio` in `tests/setupBrowser.ts` composes one installed `createPortfolio` per scope and routes `place` by `resolveCapturePart`. It is a composition and no rename; call sites keep passing `PORTFOLIO`.
- The drawer portfolio writes under `shell/`.
- The wrapper's `showcaseFiles` command lists `<scope>/<name>`.

**Single-state capture (S5).** Keep the declaring case's full `meta.states` and every behavioral assertion; `--state` narrows the emitted frames, never the proof of the flow.

- The suite's `placed` set still equals the ran cases' full declaration union.
- The scoped portfolio calls the installed `PortfolioInterface.place` method only for the requested state, on a portfolio that its `enabled` option from `PortfolioOptions` turns on. Its `placements`, `paths`, written-name check, and run-record entries equal that singleton projection, and no other frame is stamped. Without `--state`, these sets equal the full selected union.
- Pass the validated state request as serializable provided data, never through a second capture environment variable. The runner writes a temporary request under `tmp/units/`, the birth-owned wrapper reads it and provides its state, and the runner removes its request after the child exits. A plain whole-suite invocation has no request. Refuse a stale or mismatched request instead of inheriting it, and serialize runner use on this host. Change no root environment loading and add no `it.runIf` selection (scaffold `.claude/rules/workspace.md` § Configuration authority).

**Run record.** The closing proof writes `tmp/captures/states/runs/<variant>.json` through the installed `commands.writeFile`. One file per variant means no concurrent writers. Record the command, the owner selector, and the optional state beside the entries, and distinguish whole-suite completeness from complete reference coverage. `case` and `duration` come from the task tree, and only reference entries carry `section`. The record has this shape:

```json
{ "variant": "light-390", "time": "...", "complete": false, "entries": [{ "file": "...", "state": "...", "scope": "...", "part": "...", "section": "...", "case": "...", "duration": 0, "own": ["..."], "shared": ["..."] }] }
```

**Manifest.** The capture runner is the single writer, after a successful Vitest process exits. Never stamp a failed or bailed stage, and never let a journey run stamp frames. Validate the run record against the invocation's selector and variant before merging it. Each entry lands in `tmp/captures/states/manifest.json`, keyed `<scope>/<state>--<variant>.png`, so the key carries the canonical owner, state, and variant tuple:

- `time`, `commit` (from `git rev-parse HEAD`), and `dirty` (the paths from `git status --porcelain`);
- `own` (a map from path to sha256) and `shared` (one sha256 over the expanded `CAPTURE_SHARED` globs, sorted);
- `case` and `duration`, plus the registry-derived ownership, so regrouping and selection read the same identity.

**Staleness.** `tmp/units/stale.ts` reports one class for every frame in the judged selection:

| Class | Meaning |
| --- | --- |
| `current` | every recorded digest equals the tree |
| `stale-own` | an own source of the frame's part changed; reported per part |
| `stale-shared` | a shared source changed |
| `unstamped` | the PNG is newer than its manifest entry, or has none, as when captured outside the runner |
| `orphan` | the state is not in the last complete run's registry |
| `missing` | a required frame is absent from the selection |
| `duplicate` | one frame has two owners or two records |

- The script exits non-zero on any frame that is not `current` in the requested selection.
- Resolve scope, group, section, part, variant, and optional state before checking. A one-state request checks that state; a sitting checks every frame it judges.
- A frame under an obsolete owner path reads `orphan` or `stale-own`, never as equivalent evidence for its renamed owner, and a renamed file is not a fresh capture.
- Digests decide currency, never commit diffs, because digests work on a dirty tree; the commit stays as provenance.
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts` read the scope directories, and the verdict preflight runs the staleness script over the frames the round judges.
- A change to the test code (the journey file and the setup modules) reports as a warning that lists the cases whose code changed after the capture commit, never as stale. Counting test code as shared would mark the whole matrix stale on every journey edit.

**Verdict gate.** V4 binds until S7. Until then the scaffold `captures.md` § Hygiene bullet applies: regenerate the whole matrix after any screen change, and never judge a round against a portfolio of mixed age. Scoped captures serve iteration and preflight, and a verdict round judges one whole-matrix run. The replacement text is in § Scaffold changes.

## Fail first

Both commands run the selected population in the same stages.

- The narrow stage runs the `light-390` variant alone with the selector's positive owner expression (and the capture intersection for `capture`) and `--bail=1`. From S5, a requested state adds the declaring case's quoted exact full name and the proof title to `-t`.
- The rest stage runs the `dark-390`, `light-1280`, and `dark-1280` variants in one process after the narrow stage is green, with the same selector and `--bail=1`. No variant runs after it. For a capture review, inspect the narrow result before the rest stage; the explicit `--variant light-390` invocation supplies that stopping point (V2; scaffold `.agents/skills/enterprise-bootstrap/references/responsive-layout.md` § Prove the result).
- No stage widens. Neither command runs a complement of the selection: a section stays that section, a group stays that group, and `all` must be explicit.

Rules for both commands:

- The `--variant <name>` flag restricts the default set. When the `light-390` variant is selected, it runs alone first and the remaining selected variants share the next process; when it is not selected, the selected variants run in one process. Never add a variant the caller did not select.
- Stop at the first non-zero exit. Run one Vitest process at a time on this host (W5). Refuse a bare or empty selection before treating a proof-only run as success.
- Each stage writes `tmp/units/<command>-<stage>.log` and a JSON-reporter file for per-case durations. From S5, only a successful capture stage stamps the manifest. One runner invocation runs its stages as separate Vitest processes in sequence; it is no single-process portfolio.
- A failure or a rerun confers no currency on earlier frames. After S7, the manifest, its digests, and preflight decide what a round can judge; before S7, scoped frames stay iteration evidence (V4).
- The group rung and the destination-projections shell exception are separately named selections, never an automatic tail of a section command.
- The section ladder runs: instrument and mirrored file, with the sheet built before any browser style assertion; touched project and its declared check; section behavior at the `light-390` variant; narrow capture; remaining captures; group closure. A stock checkpoint skips the touched-project rung unless it becomes a sitting (`.orkestrel/veneer/plan.md` § Review cadence for S9 to S13), and scaffold `AGENTS.md` § Work loop and its size gate still govern the work performed.
- Add a 320 or 390 proof wherever a section claims narrow behavior. The one 320 capture, `files-reading`, stays outside `STATES` in its own portfolio (§ Taxonomy).

**Where the runner lives.** Keep the two entry points in `tmp/units/journey.ts` and `tmp/units/capture.ts` until S7, over one shared implementation. Veneer has no permanent home for a Node executable: `scripts/` holds Cloud setup hooks and nothing else (scaffold `.claude/AGENTS.md` § Wiring), `src/bin` is the executable entry that ships (scaffold `.claude/rules/workspace.md` § Environments), and `tests/` holds proofs and setup modules.

From S7, the permanent entry points are the scaffold skill scripts `.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`. Veneer's `journey` and `capture` package scripts run each through its built twin, `node node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-journey/scripts/<command>.js`. The shared implementation lives in the one shared module, `.agents/skills/orkestrel-dispatch/scripts/helpers.ts`, with its mirrored proof; never duplicate the runner across the entry points (scaffold `.claude/rules/documentation.md` § Workflow skills). The runner is generic: variants, tags, and run records are data it reads.

## Concurrency

- In the rest stage, the requested `journey:<variant>` projects run in one Vitest process. The narrow stage has already exited, so no two Vitest processes overlap on this host.
- Projects in one execution group run concurrently, and the wrapper sets `groupOrder` to `Math.floor(index / 4) + 1`. Keep the bound at four Chromium instances; a fifth variant would wait in the second group. Each project has one worker (`fileParallelism: false` in `vite.config.ts`).
- Frames, `tmp/journey/*` files, and run records are named by variant. The runner alone writes the manifest, after the process exits. No port is fixed.
- The `--bail=1` flag cancels the sibling projects at the first red.
- Size every case budget from contended runs, never from an isolated one (scaffold `.claude/rules/tests.md` § Expensive proofs).
- The recorded gain for four variants in one process against four in sequence is in § Measurements; that reading does not measure the narrow-then-rest order, which S3 measures.

## Change to state

This step follows S7. The `capture --changed [base]` command takes `git diff --name-only base...HEAD` together with the working-tree paths and maps each file through the manifest:

| Changed file | Maps to |
| --- | --- |
| a path in an entry's `own` | that part |
| `tests/app/browser/integration.test.ts` | the cases whose line range overlaps a `git diff -U0` hunk; each range runs from the case's recorded start line (the installed `includeTaskLocation` option) to the next case's start line, so no source parser is needed |
| a path that matches a shared glob, or a setup module | the fallback: every part |
| anything else (`guides/`, `skills/`, docs) | no capture |

The selected parts run narrowest first with no complement widening: each part's narrow stage in ascending recorded duration, then the rest stage across them, stopping at the first red. A later refinement narrows sheet changes by recording `readCensus` tokens per frame in the run record. Mapping a partial to its classes stays a fallback until the browser can read that from the built sheet.

## Units

The chunks run in sequence: S2, S3, S4, S5, then S7, which starts after the scoped capture is proven. Keep each green checkpoint, and build narrowest first: one case, then its file, then its project.

### S3: journey and capture commands

**Exit.**

- `node tmp/units/journey.ts <selector>` runs behavior with capture off. `node tmp/units/capture.ts <selector>` filters the same population to cases with `meta.states`, places frames with `CAPTURE=1`, and from S5 stamps the manifest and reports staleness for the selection.
- Both accept the selector forms of § Selection and accept `all` only where a chunk names it.
- Selectors resolve from S2's accepted registry, and obsolete owner paths are refused.
- The `--variant <name>` flag narrows to named variants. `capture --state <name>` refuses with the missing capability named until S5 supplies state resolution, then selects one state.
- Each refusal in § Selection fails with its control, red then green.
- Every case in every scope carries the registry-derived owner tags; a behavior case without a capture keeps its ownership tags, and a capture tag requires `meta.states`. Each case and state has one canonical owner.
- `journey` filters on ownership tags, and an always-on derivation proof catches drift.
- `pages:mail` is the parking control. While a case that also places another page's state remains, `pages:mail` refuses and names those cases, and a Mail-only case selected by its exact title runs alone. S4 gives `pages:mail` exactly its population, with the other scopes untouched.
- One Vitest process runs at a time, the `light-390` variant alone with `--bail=1` first, then the other selected variants in one process after green; no run widens past the selector or the selected section (W5, V2).
- S3 measures one full variant's per-case boot cost and brings it to the user before any split by group (V8).

**Owned files.**

- `tests/setupBrowser.ts`: `SHELL_PARTS`, the exceptions table, `PACKED` (moved, with explicit reference picks), `resolveCapturePart`, `captureOptions`, `collectCaptureCases`, the registry-owner derivation, and the `TaskMeta` and `ProvidedContext` augmentation.
- `tests/setupBrowser.test.ts`: proofs of those helpers.
- `tests/app/browser/integration.test.ts`: owner options on every case in every scope, `meta.states` on every placing case, the per-case check, the scoped closing proof, and the always-on proofs.
- `configs/app/vite.journey.config.ts`: both tag namespaces in the static tag definitions and in `provide.tags`.
- `tmp/units/journey.ts` and `tmp/units/capture.ts`, with their shared runner: positive scope, part, and section selection, `--variant`, the bare, unknown, and empty refusals, and the narrow and rest stages with no widening.

**Failing-first proofs.**

- `--project journey:light-390 --tags-filter owner:pages:mail` is refused before the wrapper defines tags. After the change, only Mail-owned cases and the closing case run. Control: `owner:pages:launch` runs a disjoint set. The capture filter `owner:pages:mail && pages:mail` selects the declaring subset, and a capture-free Mail refusal case stays in `journey` and out of `capture`.
- `-t "reads, archives, undoes, filters, and composes Mail|places every registered state"` is red at the `placed` equality before scoping and green after.
- The meta-coverage proof is red before the annotations and green after. Mutations, each of which must redden by name even when its owner is outside the selection: remove one state's sole declaration while keeping it in `STATES`; declare one state in two cases; remove one owner tag or one wrapper definition.
- `resolveCapturePart` is red for `modal-entry-closed`, `overlay-screen`, and `reference-anchor` before the exceptions table exists, and green for `remote-suggestions-loading` through the longest-prefix match alone. Control: `nothing-here` throws.
- Per-case check: a case that places an undeclared state reddens. A capture tag without `meta.states`, an invalid or duplicate owner, or a capture state outside its owner fails.
- The full `journey:light-390` run without capture stays green. Mutation: drop one `placed.add` call and the equality reddens.
- A bare invocation, an unknown selector, an unknown variant, and an empty work selection each fail; keep the closing case selected in the empty control to prove that it cannot conceal an empty workload. An inherited `CAPTURE=1` still writes no frame through `journey`.
- Until S4 splits a case whose declared states fall outside the selector, refuse the narrow selector instead of writing outside it or calling the run reference-only.

**Acceptance, narrowest first.**

1. `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`, plus oxlint `--deny-warnings` and oxfmt `--check` on the changed files.
2. `npx vitest run --config vite.config.ts --project setup:browser tests/setupBrowser.test.ts`.
3. The journey file at `journey:light-390` with `owner:pages:mail` and capture off, then with `owner:pages:mail && pages:mail` and `CAPTURE=1`. With capture on, only the ran cases' frames change modification time.
4. `node tmp/units/journey.ts pages:mail`, then `node tmp/units/capture.ts pages:mail`. Record the refusal of a pre-split case whose states fall outside Mail rather than claiming exact Mail selection while it remains, and prove the smallest existing Mail case first by its exact title. S4 closes the full selector's split dependency.
5. `npm run test:config`.
6. The full `journey:light-390` without capture, with `--reporter=json --outputFile=tmp/journey/timing-light-390.json`.

Evidence: each acceptance step, each refusal control red then green, the `pages:mail` selection, tag derivation, the selection and order proofs, and the measurements in the closing commit.

**Must report.**

- Every per-case duration of the full run, priced per part and for the capture-free cases.
- The boot cost, read from the shortest case that only calls `buildJourney`.
- The `pages:mail` narrow stage with capture off against on.
- The wall clocks of the narrow and rest stages for `journey` and for `capture`.
- Bring the boot cost to the user before any group fallback (V8), and set no measured threshold as a rule (scaffold `.claude/rules/writing.md` § Instruction files).

### S4: split cases

**Exit.**

- The J3 case runs one case per canonical section, and the One Half sweep splits without weakening the full census or the family proof.
- Preserve S2's explicit `PACKED` population.
- Split the descendant arrival, RF1, mobile actions, shell geometry, and `styles2` cases, and the clear-button and log-tail case, with a named successor for every original assertion (§ Suite structure).
- Keep the Files example's `files-*` states separate from the File drop reference's `file-drop-*` states.
- A single section and a single page run alone, a full run proves the original population, and each case's state declarations agree with its placements.
- Verify S4 against this design.

**Owned files.**

- `tests/app/browser/integration.test.ts`: every split and named successor, the `reference-composition` case, group accumulation, and census coverage in the closing proof.
- `tests/setupBrowser.ts` and its proof, where the owner tables or shared registration inputs change.
- `tmp/units/journey.ts` and `tmp/units/capture.ts`.
- The shell exception for any destination move; its unit tests stay in their existing homes.

**Failing-first proofs.**

- `--tags-filter owner:reference:forms:select -t "J3 browses Select through the contents"` matches no section-owned case before the split and exactly one after.
- `--tags-filter "owner:examples:board && examples:board"` selects only Board-owned capture cases after the split; the old mixed One Half sweep is refused before it can write another owner's frames. Measure the per-destination One Half case against the old sweep's 300 s budget.
- Census mutation: remove one section's case. The closing proof reddens in a complete reference run, and a group run never claims the global census.
- For each source row of the mixed-case table, omit one load-bearing act from a named successor, record the failed assertion, restore the act, and record green. Reconcile the assertion-to-successor map with no lost assertion and no duplicate placement. Prove that section behavior includes its capture-free refusal, statechart, keyboard, and cleanup cases (scaffold `orkestrel-journey` skill § Mutate each assertion class).

**Acceptance.**

1. One reference section, then `reference:forms`, at the `light-390` variant through `journey` and `capture`.
2. `pages:mail` through both commands with no frame outside Mail, then the named shell selection at the `light-390` variant.
3. The full journeys at the `light-390` and `dark-390` variants without capture, one process each, in sequence, preserving the full census and family proof.

Evidence: the acceptance list, the original-to-successor claim map, and this design.

**Must report.**

- Per-section case durations against the old sweep (342.35 s for 81 sections).
- The reference-scope wall clock across the `light-390`, `dark-390`, `light-1280`, and `dark-1280` variants.
- The per-destination One Half durations.
- Per-case boot cost multiplied by the registered section-case population.

Keep J3 per section. Bring the measured boot cost to the user before any split by group, and set no automatic fallback at 3 s (V8).

### S5: integrity

**Exit.**

- Scope directories, per-variant records, the post-run manifest with canonical owner, state, and variant tuples, the accepted registry inputs, source digests, and the stale classification land.
- A partial run validates exactly its selected union and claims no full acceptance.
- The missing, duplicate, orphaned, unstamped, own-source-stale, and shared-source-stale controls fail.
- Obsolete owner paths classify as stale or orphaned, never as equivalent evidence. A renamed file is not a fresh capture, and a shared product change stales every frame (V3).
- The capture-row proof of the `state` rule lands, and the `destinations` and `integrity` rules gain their proofs.
- Verify S5 against this design.

**Owned files.**

- `tests/setupBrowser.ts` and its proof: `createScopedPortfolio`, `EXAMPLE_SOURCES`, `CAPTURE_SHARED`, `resolveCaptureSources`, and the state-output projection.
- `tests/app/browser/integration.test.ts`: the facade, the drawer under `shell/`, and the run record.
- `configs/app/vite.journey.config.ts`: scoped `showcaseFiles` and the validated state-request provide.
- `tmp/units/capture.ts` and the shared runner: stamping, and `--state` resolution through the manifest with selector ownership checks. Section selection stays on owner tags.
- `tmp/units/stale.ts` with `tmp/probes/stale.test.ts`.
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts`: the scope directories.
- `guides/veneer.md` § Capture portfolio: the scopes, the directories, both commands, the manifest, and the capture-row proof of the `state` rule.

**Failing-first proofs.**

- Facade routing in `tests/setupBrowser.test.ts` is red before the facade exists.
- The stale probe on a scratch manifest: current; then one own source edited gives `stale-own`; then the shared population edited gives `stale-shared`. Control: an untouched fixture reads `current`. An extra PNG reads `unstamped`.
- Each of these fails: a missing required frame, duplicate ownership or a duplicate record, an orphan frame, an unknown state, a state outside the selector, and a missing or stale case lookup.
- A single-state capture preserves its case's behavioral and per-case placement assertions while it writes and stamps only that state. A failed stage stamps nothing.
- Omit a capture-table row to redden the guide parity proof of the `state` rule.

**Acceptance.**

1. `node tmp/units/capture.ts pages:mail` writes under `tmp/captures/states/pages/`.
2. The manifest is stamped with registry ownership.
3. `node tmp/units/stale.ts pages:mail` reports Mail `current`; keep `pages` as the broader scope form.
4. `npm run test:probe` on the stale probe.
5. `npm run test:guides`.
6. `capture pages:mail --state mail-screen` writes only the named state, and `journey pages:mail` writes and stamps no frame.

Evidence: the acceptance list with each control red, the manifest, and this design.

**Must report.** The stamping and stale-check wall times. The manifest-size reading after one full capture belongs to S16's whole-matrix capture; S5 runs no all-scope capture, and no scoped command widens to obtain it.

### S7: scaffold

S7 coordinates through scaffold `PARALLEL.md` (W8) and never commits on another session's branch. It keeps no open-decision gate. Land S7 before any sitting or checkpoint rules on scoped frames; until then V4 permits scoped frames for iteration and preflight only.

**Exit.**

- Both `journey` and `capture` runners and the `stale` script land in the `orkestrel-journey` skill with their proofs. The mechanics stay generic and consume Veneer's registry without hard-coded Veneer groups.
- The dedicated capture command runs the same journeys with `CAPTURE=1` unchanged.
- The `captures.md` amendment admits an assembled portfolio only when every judged frame is current (V4).
- The root `appJourney` takes an `override`, and the journey wrapper adopts it (gap 39c).
- Scaffold releases and Veneer re-pins (W10); Veneer's `journey` and `capture` package scripts run the installed built twins, and the local runners retire.

**Owned in scaffold.**

- `../scaffold/.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`, with the proofs `../scaffold/tests/agents/skills/orkestrel-journey/scripts/journey.test.ts`, `capture.test.ts`, and `stale.test.ts`; S7 creates these files, and none exists until then.
- The runner's shared declarations in `../scaffold/.agents/skills/orkestrel-dispatch/scripts/helpers.ts`, with its proof `../scaffold/tests/agents/skills/orkestrel-dispatch/scripts/helpers.test.ts`.
- `.agents/skills/orkestrel-journey/SKILL.md` and `references/captures.md`.
- `.agents/skills/orkestrel-polish/references/capture-harness.md`.

Follow scaffold `.claude/rules/documentation.md` § Workflow skills: read flags as `--flag value` pairs, read the repeating `--variant` flag through `readOptions`, and exit 64 on a usage refusal.

**Then in Veneer.** Add the `journey` and `capture` scripts to `package.json`, and retire the superseded interim journey, capture, and stale implementations and their shared runner. Keep `test:journey` as the whole-suite gate.

**Failing-first proofs.** The policy sweep refuses a script with no mirrored proof (scaffold `.claude/rules/tests.md` § Test contract), and each script proof drives the script as a child process against a scratch fixture. Cover both commands, selection and refusals, environment isolation, stage order, no widening, state projection, and stamping on a successful stage only.

**Acceptance.**

1. Scaffold: the `journey`, `capture`, and `stale` script proofs and the shared helpers proof, then `test:policy` and `test:guides`.
2. Veneer, after the release and the install: `npm run journey -- pages:mail` and `npm run capture -- pages:mail`.
3. `scaffold repair` keeps both package scripts.
4. Queue scaffold's Vitest work behind any live Vitest process on this host (W5).

Evidence: the scaffold release, the adopted pin, and Veneer's journey and capture runs on the twins.

**Must report.** The runner overhead against bare Vitest.

## Scaffold changes

| Target | Change |
| --- | --- |
| `.agents/skills/orkestrel-journey/references/captures.md` § Hygiene | Replace the bullet that regenerates the whole matrix and refuses a portfolio of mixed age with the text that follows this table. |
| the same file, § The registry and § The proofs the suite owes | Each case carries registry-derived owner tags. Each placing case also declares its states in `meta.states`, and its capture scope and part tags derive from them; behavior-only cases carry no capture tag. Placement and disk membership equal the registry when every case ran; otherwise they equal the union of the states the ran cases declare, and an explicit state request projects only the written frames while the full behavioral placement proof stays. Disk holds no orphan. Add an always-on proof that the declarations cover the registry and are disjoint, that the owner and capture tag definitions match the registry, and that a registered state declared nowhere fails (the `placement` rule). Frames live in per-scope directories. Run the group union and the cross-section interactions at group closure, and the whole-registry census only on complete reference coverage. |
| `.agents/skills/orkestrel-journey/SKILL.md` § `Read the variant once` | Add both commands, their selector grammar, `--variant`, `capture --state`, the positive owner and capture filters, the bare, unknown, and empty refusals, and the narrow-then-rest order without widening. Name the interim and installed script homes, and retain `test:journey` as the whole-suite gate. The one-variant-per-run rule stays: each project renders one variant. |
| `.agents/skills/orkestrel-polish/references/capture-harness.md` § Capture the full portfolio | A round records the manifest snapshot it judged beside its verdicts, and judges only current frames. Apply this after the manifest and the amendment land, for sittings and checkpoints alike (V4). |
| the `journey`, `capture`, and `stale` skill scripts with their proofs | Land them in S7 over one shared runner in `.agents/skills/orkestrel-dispatch/scripts/helpers.ts`. |
| `vite.config.ts` | Keep the `CAPTURE` read and the `capture` provide unchanged, with `CAPTURE` equal to `1`. Add the `override` parameter to `appJourney` (gap 39c). Journey files per scope are not needed. |

Replacement text for the § Hygiene bullet:

> Judge only frames the capture manifest records as current: every source digest the frame recorded equals the tree's. Recapture what the staleness report names before the round. A portfolio assembled from several runs may be judged when every judged frame is current.

## Measurements

| Reading | Value | Run |
| --- | --- | --- |
| Four variants in one process | 1828.93 to 1995.47 s wall clock (about 30.5 to 33.3 min) against a test-time sum of 5074.06 to 5813.03 s (about 85 to 97 min in sequence) | four-variant journey runs on this host; no run log is kept |
| One variant without capture | about 1300 s | the comment in `tmp/units/recapture.ts` |
| The old J3 sweep | 342.35 s for 81 sections at 390 px; the case cap is 420 s with capture and 240 s without | the comment that precedes the `J3 browses every section through the contents` case, and its timeout |
| Statechart runs | 262.99 s for alert, popover, carousel, modal, and scrollspy-1280, each with motion on and off | `tmp/journey/light-1280.txt` |
| Census and reachability cases | caps of 300 s (census) and 120 s (each reachability case); no measured duration | the case timeouts in `tests/app/browser/integration.test.ts` |

The four-variant reading does not measure the narrow-then-rest order.

S3 takes these readings:

- the duration of every case in one full variant, which prices each part and the capture-free cases;
- the `buildJourney` boot cost;
- the capture overhead per state, from `pages:mail` with capture on against off;
- the wall clocks of the narrow and rest stages for `journey` and `capture`.

S4, S5, and S7 take the readings their own Must report lists name.

## Risks

- Tag filtering is a capability of Vitest 4.1. Per-project `test.tags` with a global `--tags-filter` in browser mode is unproven in this repository. The tag-filter proof in S3 tests it; if it fails, move the definitions to the wrapper's root `test`.
- The longest-prefix match can misplace a future state that is named for one destination but frames another. Review each added state against the exceptions table.
- The shared digest is coarse: `src/**`, `app/browser/constants.ts`, and `app/browser/factories.ts` mark every product change under those paths as whole-matrix stale until § Change to state refines it.
- A case that spans owners prevents exact selection until S4 splits it. Refuse a population whose states fall outside the selector before writing frames; never call a mixed population reference-only, and never let a section capture write another owner's frames.
- Variant-conditional `meta.states` lists must track every width guard. The per-case `afterEach` check catches drift per variant.
- Before S7, a scoped capture must not reach a verdict round; the whole-matrix rule binds until the amendment lands.
- A plain `CAPTURE=1 npm run test:journey` leaves its frames `unstamped` until the runner stamps them.
- Removing the J3 group-accumulation and census claims depends on their replacement cases landing in the same chunk.
- Four Chromium instances in one process need budgets sized from contended runs; re-size the J3 per-case caps from S4's readings.

## Rulings

- **2026-10-18.** J3 is one case per section, measured first. Bring the boot-cost measurement to the user before any split by group, and set no automatic fallback at 3 s (V8).
- **2026-10-18.** A change to a shared product source (`src/**`, the app's `constants.ts`, `factories.ts`, and `Showcase.ts`) marks every frame stale (V3). § Change to state may narrow the map later.
- **2026-10-18.** After the manifest (S5) and the scaffold amendment (S7) land, a verdict round judges an assembled portfolio only when every judged frame is current (V4). Before S7, scoped frames serve iteration only.
- **2026-10-19.** Use separate `journey` and `capture` commands over one runner, explicit selectors, owner tags on every case, and no widening. S7 keeps no open-decision gate.
- **2026-10-19.** Add `avatars`, and keep Steps and timeline together in one section. Every section receives its own review, as a sitting or a checkpoint, and neither review weight skips V4. S2's accepted registry names that section `steps-timeline`, and the 2026-10-20 reorganization supersedes the 14-group registry the ruling retained.
