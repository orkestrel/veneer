# Scoped captures

Scoped captures let a journey run, a capture run, and a staleness check each cover one named destination. The `journey` and `capture` commands share one runner. Owner tags derived from the showcase registry select the population, and a manifest of source digests decides which frames are current.

| Chunk | Builds |
| --- | --- |
| S3 | the `journey` and `capture` commands, owner tags, state declarations, the selection request and parking refusal, and the scoped closing proof, with `pages:mail` as the parking control |
| S4 | the case splits that make each owner selectable alone and empty `UNSPLIT_CASES` |
| S5 | scope directories, run records, the manifest, and the staleness script |
| S7 | the scaffold scripts, the scaffold text amendments, and the retirement of the interim runners |

S2 applies the accepted registry before S3 defines any tag. V1, V2, V3, V4, and V8 in `.orkestrel/veneer/tenets.md` govern run order, capture order, staleness, judging, and the boot-cost measurement; the `integrity` rule names the inputs and outputs this design keeps in step. Until S7 lands, scoped frames serve iteration and preflight only, and a verdict round judges one whole-matrix run (V4).

## Ownership

Veneer edits no scaffold-owned file; a change to one is a scaffold commit and a release.

| Element | Owner | Basis |
| --- | --- | --- |
| The `CAPTURE` read, the `capture` provide, `appJourney`, and the `variant` and `variants` provides in `vite.config.ts` | scaffold; `scaffold repair` restores the file | the blueprint in scaffold `src/core/compilers.ts` marks `vite.config.ts` as `ownership: 'content'` |
| `configs/app/vite.journey.config.ts`: the variants, `OWNERS`, the tag definitions, the `directory`, `tags`, and `selection` provides, the commands, and `groupOrder` | Veneer; `scaffold repair` never rewrites it | scaffold `.agents/skills/orkestrel-journey/references/captures.md` § Variants names the wrapper birth-owned |
| `tests/app/browser/integration.test.ts` | Veneer | birth-owned in the scaffold blueprint |
| `tests/setupBrowser.ts` and its proof | Veneer | birth-owned in the scaffold blueprint |
| The `test:journey` script | scaffold, in the part of `package.json` that `scaffold repair` writes | scaffold `src/core/compilers.ts` |
| The `journey` and `capture` scripts | Veneer; `scaffold repair` writes only the names its blueprint carries | S7 acceptance proves that repair keeps both |
| Vitest tags, the `--tags-filter`, `-t`, `--project`, and `--bail` flags, task `meta`, and the task tree | installed Vitest | `node_modules/vitest` |
| `createPortfolio` and `expandCaptures` | installed `@orkestrel/test/browser` | its declaration entry |
| The journey runner, the capture runner, their shared `tmp/units/runner.ts`, `tmp/units/tsconfig.runner.json`, the proof `tmp/probes/journey.test.ts`, and the staleness script from S5 | Veneer in `tmp/` until S7; scaffold skill scripts from S7 | § Fail first |
| Skill text: `references/captures.md` and `SKILL.md` of `orkestrel-journey`, and `references/capture-harness.md` of `orkestrel-polish` | scaffold | § Scaffold changes |

## Taxonomy

**Scopes.** `GROUPS` in `app/browser/constants.ts` supplies the scopes: the `showcase` area is `shell`, the `examples` area is `examples`, the `pages` area is `pages`, and every other group is `reference` (flattened as `SECTIONS`).

**Parts.**

| Scope | Parts | Drill-down within the part | Derived from |
| --- | --- | --- | --- |
| `reference` | the group ids `getting-started`, `customize`, `layout`, `content`, `forms`, `search-selection`, `components`, `helpers`, `utilities`, and `platform` | the section id, through `owner:reference:<group>:<section>` | `Section.group` in `app/browser/types.ts` |
| `examples` | `board`, `settings`, `records`, `prices`, `files`, `workspace` | the state | the `EXAMPLE_SECTIONS` ids |
| `pages` | `dispatch`, `mail`, `accounts`, `launch`, `sign-in`, `article` | the state | the `PAGE_SECTIONS` ids |
| `shell` | `overview` and `reference` (the sections of the `showcase` area), and the chrome parts `contents`, `go-to`, `footer`, and `header` | the state | the area section ids, plus a `SHELL_PARTS` constant in `tests/setupBrowser.ts` |

**Registry.** S2 owns the group and section lists. The Parts table names the members of `GROUPS`, `EXAMPLE_SECTIONS`, and `PAGE_SECTIONS` for reading, and the registry wins on any difference. Derive owner tags, selectors, and parts from `GROUPS` and `SECTIONS`, including each section's group, and from `SHELL_PARTS` for the shell chrome parts; the owner namespaces derive from `GROUPS` and `SHELL_PARTS`. A section that S2 renames, moves, or adds changes its tags and nothing else. A planned section (`avatars`, `sticky-offset`, `resize`) gains its tags when its registry entry lands; no empty destination carries a tag. Assert no count of parts or tags. The `shell:header` part owns the header theme and pack statechart tables; it holds behavior only and no capture state.

**One canonical owner.** Give each case and each state one canonical owner. Record a dependency on another destination apart from ownership. Keep the shell Go to palette (`shell:go-to`) separate from `reference:search-selection:command-palette`.

- A case's owner is `meta.owner`, one registry path, and the case carries the `owner:` tags of that path and its ancestors only.
- A state keeps the part `resolveCapturePart` gives it, even when its declaring case has another owner. A case's capture tags derive from every state it declares.
- A behavior-only case that crosses destinations keeps one owner and records the others as dependencies.

**Unsplit cases (until S4).** `UNSPLIT_CASES` in `tests/setupBrowser.ts` is a temporary table keyed by unique full case name. Each row names the case's canonical owner and its exact foreign states, each with its owner.

- The always-on proof requires equality: a row's foreign states equal the case's declared states whose part lies outside its owner, with the owners `resolveCapturePart` gives them.
- A mixed case with no row fails, and a row whose case is absent or holds no foreign state fails as unused.
- Resolve section groups from the registry; a row spells no group path by hand. A row names a reference owner and each foreign state's owner by section id or part id, the proof resolves the group from `groups`, and the following table shows the resolved paths.
- S4 splits every row and empties the table.

| Case | Canonical owner |
| --- | --- |
| `J1 arrives on the showcase and reads its header, state, and contents` | `shell:overview` |
| `J3 browses every section through the contents` | `shell:reference` |
| `RF1 frames the Options figures, the focus figures, and the current marks through the interface` | `shell:reference` |
| `arrives through native descendant entry with native body focus and closed component ownership` | `shell:overview` |
| `shell intro geometry raises each window at 1280` | `shell:overview` |
| `keeps the mobile page actions reachable through navigation and editor expansion` | `shell:contents` |
| `reads the One Half pack on the remaining destinations under its declared variant and returns to Bootstrap` | `reference:customize:themes` |
| `styles2 reaches flush fields, exclusive disclosures, meters, sequences, keycaps, and pending paint` | `shell:reference` |
| `clears the destination search and reaches the chronological follow specimen` | `reference:search-selection:clear-button` |
| `works through the session Board, device Settings, and session Records` | `examples:board` |

The derivation adds a row for every further mixed case it finds. While a row's foreign states lie inside a selector, the parking refusal (§ Selection) holds that selector: every reference selector refuses while J3 holds its row, and `pages:mail` refuses while the mobile actions and shell geometry rows hold Mail states. S3 proves Mail through `--case`.

**Assignment.** `resolveCapturePart(groups, state)` in `tests/setupBrowser.ts` gives every declared state one part, the `STATES` entries, the drawer state, and the auxiliary Files state alike, in this order:

1. An explicit exception wins.
2. A `PACKED` row's state takes the part of the row's `id`. `buildPackedScreens(groups)` in `tests/setupBrowser.ts`, beside `PACK_SCREENS`, returns the `PACKED` rows (scaffold `.claude/rules/tests.md` § Shared test infrastructure places data tables in a setup file): the non-reference `PACK_SCREENS` rows (`overview`, `board`, `dispatch`, `settings`) and the explicit reference picks `themes`, `splitter`, `keycaps`, `flush-controls`, and `details`, with titles and groups resolved from its `groups` argument. The journey file calls it one time at module evaluation, and `STATES` and the One Half case keep reading `PACKED`. Compare the successor population with the baseline; never derive a pick as the first addition of a group, because regrouping changes that population. Registering `sticky-offset` or `resize` can add a `PACKED` row, and S10 compares the population again.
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

**Drawer and narrow states.** `contents-first-focused` belongs to `shell:contents` and keeps its own portfolio, restricted to the 390 variants. `files-reading` stays outside `STATES`, in the auxiliary `files-focused` portfolio owned by `examples:files`: output variant `<theme>-320`, width 320, written under `tmp/captures/files-focused`. The `light-390` project writes `light-320` and the `dark-1280` project writes `dark-320`; no other project collects the case. The `Files keeps long names and native controls readable at 320` case, as its collected full name reads, has `meta.owner` `examples:files`, declares `meta.states: ['files-reading']`, and carries the `examples` and `examples:files` capture tags, and § Suite structure checks the auxiliary portfolio apart from the primary `STATES`. Keep the Files example's `files-*` states separate from the File drop reference's `file-drop-*` states.

**Sources.** `resolveCaptureSources(groups, part, sources)` in `tests/setupBrowser.ts` derives each part's own sources, where `sources` carries the `FRAGMENTS` and `PAGE_FRAGMENTS` keys and the `EXAMPLE_SOURCES` and `CAPTURE_SHARED` tables:

- Reference section: `app/browser/sections/<id>.html` where `FRAGMENTS` holds it.
- Page: `app/browser/pages/<id>.html` (`PAGE_FRAGMENTS`), plus its controller from `createPages` in `app/browser/factories.ts` (`sign-in` uses `Access.ts`).
- Example: its controller class, which `Showcase.ts` constructs (`workspace` uses `Documents.ts`), plus `sections/settings.html` and `sections/workspace.html`, which `FRAGMENTS` excludes. The `settings` example also owns `Preferences.ts`, because only `Settings.ts` constructs `Preferences`. No constant maps an example id to its class file, so declare an `EXAMPLE_SOURCES` table with one row per example id.
- Shell part: no own source. The code lives in the shared `factories.ts` (`createContents`, `createGoTo`, `createOverview`, `createReferenceIndex`, `createFooter`) and `Showcase.ts`.
- Shared population: one combined digest over the `CAPTURE_SHARED` globs: `src/**`, `app/core/**`, the `app/browser` kind files (`constants.ts`, `errors.ts`, `factories.ts`, `helpers.ts`, `templates.ts`, `types.ts`, `validators.ts`), the `app/browser` files `Showcase.ts`, `Reference.ts` (`Showcase.ts` constructs its class for the reference area), `main.ts`, and `index.ts`, `app/browser/index.html`, `app/browser/sections/*.ts`, `vite.config.ts`, `configs/app/vite.journey.config.ts`, and `package-lock.json`. V3 sets the minimum: `src/`, `app/browser/constants.ts`, `app/browser/factories.ts`, and `app/browser/Showcase.ts`.

**Declarations.**

- State names stay in the `STATES` list in the journey file, where scaffold `captures.md` § The registry requires them.
- Scope and part are derived, never declared. The hand-written inputs are the exceptions table, `SHELL_PARTS`, the `UNSPLIT_CASES` rows, the `section` field of `COMPONENT_TABLES`, and the wrapper's `OWNERS` mirror, and the always-on proof checks each against the registry.
- Each behavioral case names its registry destination or a group-level interaction and derives its owner tags from that identity through `buildCaseOptions`, even when it places no state.
- Each capture case declares the states it places (§ Suite structure) and derives its capture tags from them.
- Reject a state whose resolved part falls outside its case's owner unless the case's `UNSPLIT_CASES` row names it.
- Every helper takes the registry by argument: `groups` is `GROUPS`, which embeds `EXAMPLE_SECTIONS` and `PAGE_SECTIONS`, and the journey file passes its static import. `tests/setupBrowser.ts` adds no static import of app constants, because the sheet, `src:browser`, `setup:browser`, and `app:browser` projects load it. No helper calls `inject` at module evaluation, because `setup:browser` provides nothing; `tests/setupBrowser.test.ts` proves each helper over a fixture registry.

## Selection

**Behavior ownership.** Vitest tags carry ownership.

- Every owner-bearing case carries `owner:` plus its owner path and each ancestor of that path: a section case carries `owner:reference`, `owner:reference:<group>`, and `owner:reference:<group>:<section>`, and a group-level case stops at its group. Cases derive their tags in the browser through `buildCaseOptions(GROUPS, …)`; no tag literal appears at a case.
- A capture case also carries `<scope>` and `<scope>:<part>` for every state in its `meta.states`. A behavior-only case carries owner tags and no capture tag.
- Define both namespaces in each browser project's `test.tags`. Definition is mandatory: `strictTags` defaults to true, and a filter name must be defined. Derive the live set as destinations land; the tag set is no permission to register an absent destination.
- The wrapper holds `OWNERS`, one owner path per registered destination, written as a selector names it (`reference:forms:select`, `examples:board`, `pages:mail`, `shell:go-to`). It expands each path inline into both namespaces, defines them in each browser project's `test.tags`, and provides them as `tags`. `OWNERS` is the one hand-kept mirror of the registry: a `configs/app` wrapper imports only the root config and the permitted leaves (scaffold `.claude/rules/workspace.md`), and Node cannot load `app/browser/constants.ts`, which calls `import.meta.glob` (`FRAGMENTS`, `PAGE_FRAGMENTS`). The always-on derivation proof compares `OWNERS` with the destinations of `GROUPS` and `SHELL_PARTS` both ways and names each missing or stray path.
- The runner loads the wrapper with Vite's `loadConfigFromFile` and reads each project's `test.tags` and `provide.variants`; it keeps no list. The bare-invocation selector list prints from those tags.
- Harness cases carry no `meta.owner`: the closing case `places every registered state and writes the variant artifact`, the control `writes no capture when the isolated output is disabled`, and the boot case `boots the showcase journey` while it exists (§ Units, S3). The closing case carries every defined tag; the other two carry no tag, so only an unfiltered run reaches them. Harness cases are exempt from ownership, work counts, and completion, and the always-on proof asserts that the ownerless cases are exactly these (§ Rulings, 2026-10-23).
- Apply the tag definitions and the `selection` provide in browser mode only. `tests/app/vue/integration.test.ts` carries no tag, and the wrapper refuses a runner request in `--mode vue`.
- A tag name contains no space and none of `!`, `*`, `&`, `|`, `(`, or `)`, and no name is the operator `and`, `or`, or `not`.

**Commands over one runner.**

- The `journey <selector>` command runs the owner-selected behavior population with capture off, even when the parent environment holds `CAPTURE=1`.
- The `capture <selector>` command runs the same owner population intersected with the capture tags and places frames with `CAPTURE=1`. From S5 it stamps the manifest and reports staleness for the requested frames.
- The capture flag stays as scaffold defines it: `CAPTURE` equal to `1`. Set or remove it in the child's environment, and merge environment names case-insensitively (scaffold `.claude/rules/portability.md` § Processes and executables).
- The `--case <full name>` flag narrows either command to one case (Exact case, later in this section). The runner passes no `--mode`.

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

**Selection request.** Before each stage, the runner writes its request file `tmp/units/journey-selection-<pid>.json`, named by its own `pid`, holding that `pid`, the command, the selector, the `case`, the stage's variants, and the exact child arguments. It writes the whole JSON to a sibling temporary file and renames it into place, so no reader sees a partial request.

- The wrapper reads only the file named by `process.ppid`. Any other file, whole or truncated, provides nothing, and so does a missing one: a file a stopped runner left never reaches a plain `test:journey` run, `test:config`, or a bare Vitest run.
- A file under the parent's name that does not parse, or whose `pid` differs from its name, makes the wrapper throw and name the file.
- A request whose recorded arguments differ from the process's own makes the wrapper throw, so the stage refuses.
- Otherwise the wrapper provides the request as `selection`.
- The wrapper reads no environment variable for selection.
- Before it writes, the runner deletes every request file whose `pid` names no running process. It removes its own request in a `finally` block and never removes another runner's.
- S5 adds the requested state to the same request.

**Parking refusal.** The journey file's top-level `beforeAll(({}, file) => …)` hook traverses every collected declaration through `collectCaptureCases`, filtered tasks included, with `meta` intact, and a throw there stops every selected body (U1, Vitest 4.1.12). Before the first behavioral body, it refuses when a contributor of a state inside the selector has an owner outside it, and names the case, its owner, and its foreign states.

- An exact-case request checks that case alone and labels the run case-scoped.
- Each requested project runs the check over its own collected declarations.
- A run without a selection request runs no parking check.

**Exact case.** `--case <full name>` selects by the space-separated full name, describe titles included, and takes the collected full name exactly, quotes included: a `$title` string row formats with single quotes (`retains 'mail' through navigation`). The runner passes `-t` the anchored pattern `^(?:CASE|CLOSING)$`, where `CASE` is the requested full name and `CLOSING` is the closing case's full name, each with every regular-expression metacharacter backslash-quoted, as one argument with no shell quoting. The tag intersection still applies. Merge the two top-level `showcase journeys` blocks into one, preserving child order, and the always-on proof asserts that full names are unique within each project.

**State.** The `capture <selector> --state <name>` command selects one registered state within the owner selection. From S5 it resolves the declaring case through the run record and the manifest, and selects that case's full name through the exact-case pattern. A section selection uses S3's owner tags and needs no earlier manifest. Until S5 supplies state resolution, refuse `--state` and name the unavailable capability; never run a broader population silently.

**Refusals.** Vitest validates tag names; the runner and the suite own the empty-selection and ownership checks. Harness cases do not count as selected work, so an invocation whose only matches are harness cases fails.

| Refusal | Failing control | Chunk |
| --- | --- | --- |
| A bare invocation, with the selector list printed | run each command with no selector and read exit 64 | S3 |
| An unknown scope, group, section, part, state, or variant, and an owner path that names a pre-S2 section id | run each command with an unknown name; `resolveCapturePart` throws for `nothing-here` | S3 |
| A state outside its selector | a capture declaration whose state resolves to another owner, with no `UNSPLIT_CASES` row naming it, reddens | S3 |
| An empty selected workload | `--case` with a full name no case holds runs only the closing case in each stage; the invocation exits 1, because no requested project held applicable work | S3 |
| A project with applicable selected work that runs none | as a mutation, remove one applicable table registration while its distribution-table row stays; that project's closing case reddens by name, and another project's passed work does not conceal it | S3 |
| Duplicate ownership | declare one state in two cases; the always-on proof reddens by name | S3 |
| A declaration that disagrees with a placement | a case places an undeclared state, or skips a declared one; its per-case check reddens | S3 |
| A registered state declared by no case (the `placement` rule) | remove one state's sole declaration and keep it in `STATES`; the always-on proof reddens by name, even when the state's owner is outside the selection | S3 |
| A variant that `configs/app/vite.journey.config.ts` does not declare (the `placement` rule) | name an undeclared variant and read the refusal; plant an undeclared variant in a `JOURNEY_PLACEMENTS` or `COMPONENT_TABLES` row and read the collection failure before row filtering | S3 |
| A tag name the wrapper does not define | before S3 defines the tags, `--tags-filter owner:pages:mail` fails with `The Vitest config does't define any "tags"`; after, removing one `OWNERS` line fails collection under `strictTags` and the derivation proof names the path, and a stray line reddens it by name | S3 |
| A mixed case outside `UNSPLIT_CASES`, or a row that disagrees with its case | add one foreign state to a case, change a row's canonical owner, or keep a row whose case is gone; the always-on proof reddens by name | S3 |
| A selected selector with a contributor whose owner lies outside it (the parking refusal) | before S4 splits the case, `journey pages:mail` and `capture pages:mail` fail in `beforeAll` before the first behavioral body, name the mobile actions and shell geometry cases with their owners and foreign states, and change no frame's modification time; the refusal still names a contributor that the tag filter excluded | S3, S4 |
| Two cases with one full name in a project | plant a duplicate full name; the always-on proof reddens by name | S3 |
| A runner request whose arguments differ from the process's | `tmp/probes/journey.test.ts` writes a request with the parent `pid` and other arguments, loads the real wrapper, and reads the throw | S3 |
| A runner request in Vue mode | `tmp/probes/journey.test.ts` loads the real wrapper in `--mode vue` with a matching request and reads the refusal | S3 |
| `--state` before state resolution exists | run `capture <selector> --state <name>` and read the refusal that names the missing capability | S3 |
| A mismatched state request, a run record whose state differs from the requested one, an unknown state, and a missing or stale case lookup | a parent-`pid` request with other arguments makes the wrapper throw; the runner refuses to stamp a record whose state differs; each fails in the S5 controls | S5 |

**Commands a person types.**

- From S3 until S7: `node tmp/units/journey.ts <selector>` and `node tmp/units/capture.ts <selector>`, with `--variant <name>` and `--case <full name>`. Until S4, every reference selector and `pages:mail` refuse (§ Taxonomy, Unsplit cases), so S3 proves Mail through `node tmp/units/journey.ts pages:mail --case "showcase journeys reads, archives, undoes, filters, and composes Mail through its visible controls"` and the matching `capture` command.
- From S4: `node tmp/units/journey.ts reference:forms:select --variant light-390` and `node tmp/units/capture.ts pages:mail`.
- From S5: `node tmp/units/capture.ts pages:mail --state mail-screen`.
- From S7: `npm run journey -- reference:forms:select` and `npm run capture -- pages:mail`.
- Bare Vitest capture stays available, supplies no manifest stamp, and provides no selection request, so no parking check runs: `$env:CAPTURE='1'; npx vitest run --config configs/app/vite.journey.config.ts --no-cache --project journey:light-390 --tags-filter "owner:pages:mail && pages:mail"`.

**Rejected alternatives.**

| Alternative | Reason |
| --- | --- |
| Encode the scope in `CAPTURE=<scope>` | `vite.config.ts` tests `CAPTURE` for the value `1`, so `CAPTURE=pages` turns capture off silently and the run passes having written nothing; scaffold owns that file, and scaffold `.claude/rules/workspace.md` § Configuration authority gives environment loading to it |
| Filter scope through a provided selection and `it.runIf` | it reimplements the tag filter; the provided `selection` only refuses and labels, and the tag filter alone selects; Vitest has no CLI `--provide` flag |
| A transitional `mixed` owner, several canonical owners, or every owner tag on an unsplit case | a `mixed` owner is no registry path, several owners make behavior selection ambiguous, and owner tags for every part disguise dependencies as ownership |
| Template-literal titles in a registration loop | the guide lexer (`readCaseRegistrations` in `tests/setup.ts`) reads literal titles only, so cited spans orphan; a singleton `it.each([row])` keeps the title literal |
| One group owner for a row-parameterized case | `pages:mail` would never run Mail's transport, matrix, or reachability rows, and the reachability rows cross scopes |
| A per-project empty refusal | a variant-placed case runs in one project only, so the projects that hold none of a selector's cases would redden |
| A separate family-to-section map | it keys a second table by the name `COMPONENT_TABLES` already holds |
| Own the header tables by `shell:overview` or `reference:customize:themes` | the header theme and pack buttons are shell chrome, so `shell:header` owns them |
| A flat tag array, a JSON registry snapshot, a lists module in `configs/`, or lists inside the runner | a flat array scatters several ancestor lines per destination; a snapshot adds a third artifact and its writer; `configs/` admits only the permitted leaves; runner lists duplicate the wrapper and stop S7's runner from reading tags and variants as data |
| Infer the selector from the cases that ran, or read the worker's internal `config.tagsFilter` | the contributor to refuse may be among the excluded cases; the internal field is observable in Vitest 4.1.12 and no public contract |
| Refuse a parked case in the closing case | frames are already written by then |
| Classify completeness by task mode or by the provided selector | a filtered, a conditionally skipped, and a bail-canceled case share `mode: 'skip'` or keep `mode: 'run'` with no result, and a bare `-t` scoped run carries no selector |
| Put scope tokens in case titles | the skill names cases for intents, and a case that places states of several owners defeats a single title token |
| Split the journey file by scope | `appJourney` includes exactly one journey file per application, and tags make the split unnecessary |
| Widen a slow section run to its group at a 3 s boot threshold | the boot-cost measurement and a user decision come first (V8; § Rulings, 2026-10-18) |
| Capture the complement of the selection, or combine `journey` and `capture` in one command | separate commands and no automatic widening (§ Rulings, 2026-10-19); a stale complement stays stale |

## Interim runner

Keep the accepted S3 runner at its existing paths until S7's installed commands replace it. Track the source and probe files explicitly; keep generated requests, reports, logs, captures, and the rest of `tmp/` ignored.

| Source set | Paths |
| --- | --- |
| Commands and shared runner | `tmp/units/journey.ts`, `tmp/units/capture.ts`, `tmp/units/runner.ts`, `tmp/units/tsconfig.runner.json` |
| Probe | `tmp/probes/journey.test.ts` |
| Probe fixtures | `tmp/probes/journey/fixture.config.ts`, `tmp/probes/journey/Interrupt.ts`, `tmp/probes/journey/Loader.ts`, `tmp/probes/journey/Recorder.ts`, `tmp/probes/journey/setup.ts`, `tmp/probes/journey/Sleeper.ts`, `tmp/probes/journey/types.ts` |

- Recover the S3 source from commit `409b77d` and compare it with the sha256 list in commit `fce40fa`. Later accepted runner changes carry their own source and evidence; recover those from their accepted checkpoint. The S3 digests authenticate only the S3 baseline.
- Change this implementation in place through S4 and S5. Include every added runner or probe dependency in the accepted checkpoint, including S5's stale command and its fixtures. Keep no second maintained runner in scaffold before promotion.
- Keep the probe's scoped command in each runner-changing unit. Tracking its files changes no default test gate; S7 promotes its assertions into scaffold's mirrored script proofs.
- Protect the tracked interim files and their cited outputs under W14. The dispatch sweep does not check Git tracking before deletion; run only its report mode over this set.
- Retire the interim source only after S7 releases, Veneer adopts the installed twins, their consumer proofs pass, and every live citation names its replacement or the accepted source commit.

## Suite structure

**The case declares its states and owner.**

- Add `buildCaseOptions(groups, { owner, states, variant, eligible, timeout })` to `tests/setupBrowser.ts`. It returns one `{ tags, meta: { owner, states, variant, eligible }, timeout }` options object, combining the derived owner tags with the capture tags derived through `resolveCapturePart` from every declared state, and it throws for an unknown or obsolete owner path. The journey file passes the current variant, so the runner can attribute each JSON row.
- For a behavior-only case, pass the owner with the states absent and return the owner tags, `meta.owner`, and `meta.variant` alone. Never manufacture capture tags for an empty declaration.
- Vitest combines parent and own tags, deduplicates them, validates their definitions, and merges tag, parent, and own metadata in that order; own metadata wins. Keep `states` on the leaf case, keep wrapper tag definitions free of state metadata, and put no capture tag on a `describe` that contains a behavior-only case.
- `meta.states` is a readonly list evaluated at registration for the current project, derived from the same rows the body iterates. A variant-conditional placement passes a variant-conditional list: `contents-first-focused` is listed only when `OWN.width` equals 390. A case that loops through Bootstrap and One Half declares the deduplicated states the whole case places.
- An owner-bearing conditional case declares `meta.eligible` from the same predicate as its `skipIf`.
- Augment `TaskMeta` with `owner`, `states?: readonly string[]`, `variant`, and `eligible?`, and `ProvidedContext` with `tags` and `selection?`, beside the existing augmentation in `tests/setupBrowser.ts`.

**Row-parameterized cases.** `it.each` applies one options object to every row. Register a case whose rows have different owners one row at a time through a singleton `it.each([row])(title, options, fn)`, keeping the literal title template with its `$title`, `$family`, `$motion`, or `%s` placeholder. One comment at the first such loop gives that reason.

- Page transport and page matrix: `pages:<id>` per `PAGE_SECTIONS` row.
- Reachability: each row's owner from its destination identity in the registry.
- Header statechart tables (`theme` and `pack`): `shell:header`.
- Component statechart tables: the `section` field of each `COMPONENT_TABLES` row, resolved through the registry.
- A registration whose rows are filtered to one row per project, as the `JOURNEY_PLACEMENTS` registrations are, keeps one options object, and so does `it.each(BOARD_INPUTS)`, whose rows share `examples:board`.

| Families | Section |
| --- | --- |
| `button`, `alert` | `buttons`, `alerts` |
| `tooltip`, `popover` | `tooltips`, `popovers` |
| `tab`, `dropdown` | `navs-tabs`, `dropdowns` |
| `collapse`, `accordion`, `toast` | `collapse`, `accordion`, `toasts` |
| `carousel`, `offcanvas`, `modal` | `carousel`, `offcanvas`, `modal` |
| `scrollspy-<width>` | `scrollspy` |
| `navbar-<width>` | `navbar` |
| `responsive-offcanvas-<width>` | `offcanvas` |

Validate every `JOURNEY_PLACEMENTS` and `COMPONENT_TABLES` variant against the declared variants before filtering rows for registration. The closing proof's table-row check (Closing proof, later in this section) reads a removed registration as missing work, never as inapplicability.

**Per-case check.** `createRecordedPortfolio(portfolio, log)` in `tests/setupBrowser.ts` wraps the real portfolio and logs every successful `place` call, with its state, portfolio, and output variant, even with capture off. The installed refusal of an unregistered state and a second placement stays.

- `PORTFOLIO`, `DRAWER_PORTFOLIO`, and the Files reading portfolio are recorded portfolios and keep their identifiers.
- `STATES` and the manual `placed.add` calls stay; idea 220 holds their retirement after S4.
- An `afterEach` hook compares the case's observed log segment with its `meta.states`, and the observed primary and drawer states with the case's `placed` delta. With capture on, it also compares the written paths.
- A case that places an undeclared state, skips a declared one, keeps a `placed.add` without its placement, or places a state without its `placed.add` fails by name. A behavior-only case adds no state.
- The Files 320 case's observations check against its auxiliary portfolio (`files-focused`, output variant `<theme>-320`, width 320), apart from the primary `STATES`.

**Capture-free checks.** Capture-free checks carry owner tags, so `journey` includes the selected section's refusal, statechart, keyboard, cleanup, reachability, and matrix proofs, and `capture` excludes them through its positive capture-tag intersection. Preserve the refusal, statechart, and matrix blocks (the census, caption, One Half comparison, and page matrix cases), the reachability cases, the `J6 speaks no engine vocabulary`, `J7 fills, checks, picks, slides, follows, and submits specimen controls with no engine`, and `J8 drives the engine through the component sections and opens nothing on arrival` cases, the frozen-state case, and the behavior-only cases inside the journey blocks. The always-on proof asserts that no case carries a capture tag without `meta.states`. S4 moves the One Half captures out of the matrix block, so that block becomes entirely capture-free.

**J3 split (S4).**

- The `J3 browses every section through the contents` case becomes one `describe` per reference group with owner scope and group tags. Inside each, a `for` loop registers one case per section through `it.each([section])('J3 browses $title through the contents', options, fn)`, with its section owner and capture tags (Row-parameterized cases, earlier in this section). Rewrite the guide's J3 citation in the same chunk.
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

A case that remains across owners is neither a reference-only nor a section-only proof. S4 splits every `UNSPLIT_CASES` row by the same assertion-preservation rule, the J1 case and the Board, Settings, and Records workflow among the rows beyond this table, and empties the table; until then the parking refusal (§ Selection) holds every selector a row's foreign states reach. A group interaction owns its group and no section tag; the shell's navigation interactions stay shell-owned.

**Group rung.** Run one time, when the group's last section closes, as a separately named selection: run the group's owner-selected cases, assert that they place exactly the union of their declared states, and prove the group's cross-section interactions. Run no whole-registry census at this rung; the census belongs to the complete reference milestone (S14).

**Named shell exception: destination projections.** Whenever a destination is added or moved, run these as explicit separate selections beside the destination work, and never append `shell` to a section command:

- the `shell:contents`, `shell:go-to`, and `shell:reference` cases;
- the Contents group string of the `J1 arrives on the showcase and reads its header, state, and contents` case, the `orders the reference rail by the approved information architecture` case in `tests/app/browser/constants.test.ts`, and the reference index cards;
- the registry and navigation proofs in `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts`.

The group-list assertion already lists the groups in the order `GROUPS` holds; S2 changes the section-level assertions (the first and last `SECTIONS` ids and one section title). The exception applies at regrouping and at a group's closing rung when its trigger occurred (the `destinations` rule). Parked examples, pages, and shell frames stay stale until their resumption, with no `.skip`, no deletion, and no removal from `STATES`.

**Closing proof, scoped to what ran.** The closing case is `places every registered state and writes the variant artifact`. Walk `task.file` through `collectCaptureCases` and retain every declaration even when selection set its mode to `skip`; Vitest applies name and tag filters to collected task modes.

- Always on, in every run:
  - the expansion is unique;
  - the union of every case's primary `meta.states` equals `STATES`, plus the drawer state at 390, and the auxiliary declarations equal the auxiliary portfolio's registry (`files-reading` where its row is collected), each portfolio checked separately;
  - the declarations are pairwise disjoint, a static duplicate refusal that a scoped run cannot hide;
  - every state resolves to exactly one part;
  - every owner-bearing case has one valid registry owner with the derived owner tags, and every capture declaration agrees with that owner or with the case's `UNSPLIT_CASES` row;
  - `UNSPLIT_CASES` equals the mixed cases, with no unused row;
  - the provided `tags` equal the namespaces derived from `GROUPS` and `SHELL_PARTS`, both ways, naming each missing or stray `OWNERS` path;
  - every `COMPONENT_TABLES` row's `section` resolves in the registry;
  - the collected table cases equal the rows the complete `JOURNEY_PLACEMENTS` and `COMPONENT_TABLES` place in this project, and a missing row fails by name;
  - the ownerless cases equal the harness cases;
  - full case names are unique within the project;
  - a registered state with no declaring case fails by name, even when its owner was not selected; the failing control for the `placement` rule removes the sole declaration and keeps the state registered;
  - the existing refusal controls stay, and in a scoped run they apply to a registry fixture, so absence from the selected union cannot make a control vacuous.
- Complete run: the existing assertions stay unchanged. The `placed` set equals `STATES` plus the drawer state; placements equal `STATES` when capturing and are empty otherwise; the written names and the variant's disk listing equal the expansion when capturing; the `proven` families equal `FAMILIES`. The run writes `tmp/journey/<variant>.txt`. A project's run is complete when every owner-bearing case collected in it has `result.state === 'pass'`. Read results, never modes. Harness cases carry no owner and are exempt; an owner-bearing case whose `meta.eligible` is false and a row the tables place in another project are absent from the requirement. A complete `CAPTURE=1` run stays complete with its disabled-output control skipped, and selecting all capture cases alone claims no whole-suite acceptance.
- Scoped run:
  - every eligible owner-bearing case collected in the project inside the provided selection has passed; otherwise the closing case fails and names it;
  - `placed`, `PORTFOLIO.placements` (when capturing), and the written names equal the union of the ran cases' states, except the requested-state projection (§ Integrity);
  - the variant's disk listing is a superset of the written names and a subset of the full expansion, so no orphan file survives;
  - `proven` is a subset of `FAMILIES`;
  - the run writes `tmp/journey/<variant>-scoped.txt`, which names the provided selection (or `unrecorded` for a run without one), its case-scoped label for an exact-case request, and the parts, sections, cases, and requested state that ran, so a partial artifact never overwrites the complete one.
- The closing case carries every defined tag, so any positive filter selects it. Give it `meta.states: []`, so it obeys the capture-tag invariant. It places no frame. The runner adds its full name to every `-t` pattern, and `-t` alone cannot reach a case that a tag filter excludes. The runner, not the closing case, judges an empty workload over the invocation (§ Fail first).

**The single-placement guard stays.** The installed `createPortfolio().place` from `@orkestrel/test/browser` refuses an unregistered state and a second placement per portfolio, enabled or not; `placeShowcaseCapture` and the recorded portfolio call it. The disjointness proof adds the static form of that refusal, and observed placement equality stays a separate proof.

## Integrity

**Directories (S5).** Frames go to `tmp/captures/states/<scope>/<state>--<variant>.png`, inside the `tmp/captures/` home that scaffold `.agents/orchestration.md` § tmp layout names.

- The wrapper provides `directory`: `tmp/captures/states` when capturing, and `tmp/captures/no-capture-<variant>` otherwise.
- `createScopedPortfolio` in `tests/setupBrowser.ts` composes one installed `createPortfolio` per scope and routes `place` by `resolveCapturePart`. It is a composition and no rename; call sites keep passing `PORTFOLIO`.
- The drawer portfolio writes under `shell/`.
- The wrapper's `showcaseFiles` command lists `<scope>/<name>`.
- The Vue journey (`--mode vue`) writes beneath `tmp/captures/vue/` with its own registry and integrity check; it is no fifth browser scope. `tmp/units/stale.ts` and the preflight's state census in `tmp/units/preflight.ts` hold the Vue check against the Vue registry. A flat `vue-home` file under `tmp/captures/states` reads `orphan` and needs recapture beneath `tmp/captures/vue/`.

**Single-state capture (S5).** Keep the declaring case's full `meta.states` and every behavioral assertion; `--state` narrows the emitted frames, never the proof of the flow.

- The suite's `placed` set still equals the ran cases' full declaration union.
- The scoped portfolio calls the installed `PortfolioInterface.place` method only for the requested state, on a portfolio that its `enabled` option from `PortfolioOptions` turns on. Its `placements`, `paths`, written-name check, and run-record entries equal that singleton projection, and no other frame is stamped. Without `--state`, these sets equal the full selected union.
- Carry the validated state in the S3 selection request (§ Selection), never through a second capture environment variable. A plain whole-suite invocation has no request. A stale request provides nothing and a mismatched one makes the wrapper throw (§ Selection, Selection request); the runner also refuses to stamp when the run record's state differs from the requested one. Serialize runner use on this host. Change no root environment loading and add no `it.runIf` selection (scaffold `.claude/rules/workspace.md` § Configuration authority).

**Run record.** The closing proof writes one record per variant through the installed `commands.writeFile`: `tmp/captures/states/runs/<id>/<stage>/<variant>.json` for a runner stage, keyed by the selection request's id and stage, and `runs/direct-<uuid>/<variant>.json` for a direct run.
- The record holds:
  - the request (command, owner selector, optional case and state);
  - `complete`, for whole-suite completeness, and `reference`, for complete reference coverage, each recomputed by the engine from the reporter;
  - the observed and passed cases;
  - `artifact`, the file and sha256 of this invocation's journey artifact;
  - the entries.
- Each entry is a registry destination with `case`, `duration`, and `sources` (`own`, `shared`, and `tests` patterns). Only reference entries carry `section`.
- The journey artifact for an invocation is `tmp/journey/runs/<id>/<stage>/<variant>.txt`, with a byte-identical copy at `tmp/journey/<variant>.txt` or `<variant>-scoped.txt`. The engine refuses a stamp whose artifact digest differs from its record. The preflight reads the artifact each judged stamp's record names.
- The type of record is `CaptureRun` in `tests/types.ts`.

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

- The narrow stage runs the `light-390` variant alone with the selector's positive owner expression (and the capture intersection for `capture`) and `--bail=1`. A `--case` request, and from S5 a requested state, adds the exact-case pattern to `-t` (§ Selection).
- The rest stage runs the `dark-390`, `light-1280`, and `dark-1280` variants in one process after a passed or inapplicable narrow stage, with the same selector and `--bail=1`. No variant runs after it. For a capture review, inspect the narrow result before the rest stage; the explicit `--variant light-390` invocation supplies that stopping point (V2; scaffold `.agents/skills/enterprise-bootstrap/references/responsive-layout.md` § Prove the result).
- No stage widens. Neither command runs a complement of the selection: a section stays that section, a group stays that group, and `all` must be explicit.

Applicability, judged over the requested selector and project set:

- A project with no applicable selected work is inapplicable, and an inapplicable stage claims no behavioral or capture proof.
- A project with applicable selected work that runs none fails; another project's work cannot conceal it.
- An invocation with no applicable work in any requested project refuses, a request for one project that holds none included.
- The narrow stage is passed, inapplicable, or failed, and only the first two permit the rest stage. When `light-390` is inapplicable, the runner prints that the rest stage carries the selector and continues; it invents no `light-390` case and substitutes no variant.

Rules for both commands:

- The `--variant <name>` flag restricts the default set. When the `light-390` variant is selected, it runs alone first and the remaining selected variants share the next process; when it is not selected, the selected variants run in one process. Never add a variant the caller did not select.
- Stop at the first non-zero exit. Run one Vitest process at a time on this host (W5). Refuse a bare or empty selection before treating a proof-only run as success.
- Before each stage, the runner writes the selection request (§ Selection) and removes it in a `finally` block.
- Each stage writes `tmp/units/<command>-<stage>.log` and its JSON report `tmp/units/<command>-<stage>.json`. After the last stage, the runner sums the owner-bearing passed cases across every stage's report, attributed by `meta.owner` and `meta.variant`, and prints each project's work count. From S5, only a successful capture stage stamps the manifest. One runner invocation runs its stages as separate Vitest processes in sequence; it is no single-process portfolio.
- A failure or a rerun confers no currency on earlier frames. After S7, the manifest, its digests, and preflight decide what a round can judge; before S7, scoped frames stay iteration evidence (V4).
- The group rung and the destination-projections shell exception are separately named selections, never an automatic tail of a section command.
- The section ladder runs: instrument and mirrored file, with the sheet built before any browser style assertion; touched project and its declared check; section behavior at the `light-390` variant; narrow capture; remaining captures; group closure. A stock checkpoint skips the touched-project rung unless it becomes a sitting (`.orkestrel/veneer/plan.md` § Review cadence for S9 to S13), and scaffold `AGENTS.md` § Work loop and its size gate still govern the work performed.
- Add a 320 or 390 proof wherever a section claims narrow behavior. The one 320 capture, `files-reading`, stays outside `STATES` in its own portfolio (§ Taxonomy).

**Where the runner lives.** Keep the two entry points in `tmp/units/journey.ts` and `tmp/units/capture.ts` until S7, over the shared `tmp/units/runner.ts`. Veneer has no permanent home for a Node executable: `scripts/` holds Cloud setup hooks and nothing else (scaffold `.claude/AGENTS.md` § Wiring), `src/bin` is the executable entry that ships (scaffold `.claude/rules/workspace.md` § Environments), and `tests/` holds proofs and setup modules.

- `tmp/units/tsconfig.runner.json` type-checks the three runner files and their proof.
- `tmp/probes/journey.test.ts`, collected by the `probe` project, drives both entries as child processes against a scratch fixture wrapper passed through `--config`. It proves every refusal the runner makes before a spawn (bare, unknown and obsolete names, an unknown variant, `--state` before S5) and the environment fold.
- Beside those cases, the same probe loads the real `configs/app/vite.journey.config.ts` through `loadConfigFromFile` with a written request and proves the parent-`pid` gate, the argument match, the throw on a mismatch, the `--mode vue` refusal, a truncated or whole file under another `pid` providing nothing, and a truncated file under the parent's name throwing, each with a red-then-green control. The runner cases prove that a request file under another live `pid` survives a stage and that one under a dead `pid` is pruned.
- The controls that need a browser (empty workload, a `--case` naming a case that runs only in a rest variant exiting 0 with the narrow stage printed inapplicable, `--variant` naming one project that holds none of the selection exiting 1, parking refusal, stage order, stop at the first non-zero exit, and an inherited `CAPTURE=1` writing nothing) are recorded acceptance commands (§ Units, S3).
- The S3 closing commit records each runner file's sha256 and the probe's result line, and W14 keeps the files until S7.
- Spawn `process.execPath` with `node_modules/vitest/vitest.mjs` through asynchronous `spawn`, with an argument array and no shell.
- Copy the environment, remove every key whose case-folded name is `capture`, and set `CAPTURE=1` for `capture` alone.
- On an interrupt, end the child's process tree: `taskkill.exe /T /F` on win32, and a process group on POSIX.
- Exit 0 when every stage is green and work ran, 1 for a failed stage or an empty workload, and 64 for a usage refusal.
- Refuse `spawnSync`, which cannot forward an interrupt or end the tree; `@orkestrel/process`, which is no declared dependency; and a scaffold landing in S3, which pulls S7 forward under W8.

From S7, the permanent entry points are the scaffold skill scripts `.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`. Veneer's `journey` and `capture` package scripts run each through its built twin, `node node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-journey/scripts/<command>.js`. The shared implementation lives in the one shared module, `.agents/skills/orkestrel-dispatch/scripts/helpers.ts`, with its mirrored proof; never duplicate the runner across the entry points (scaffold `.claude/rules/documentation.md` § Workflow skills). The runner is generic: variants, tags, and run records are data it reads.

## Concurrency

- In the rest stage, the requested `journey:<variant>` projects run in one Vitest process. The narrow stage has already exited, so no two Vitest processes overlap on this host.
- Projects in one execution group run concurrently, and the wrapper sets `groupOrder` to `Math.floor(index / 4) + 1`. Keep the bound at four Chromium instances; a fifth variant would wait in the second group. Each project has one worker (`fileParallelism: false` in `vite.config.ts`).
- Frames, `tmp/journey/*` files, and run records are named by variant. The runner alone writes the manifest, after the process exits. No port is fixed.
- The `--bail=1` flag cancels the sibling projects of one execution group at the first red; a later execution group continues after a failure, so the rest stage stays in one group.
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

The implementation chunks run in sequence: S2, S3, S4, S5, then S7, which starts after the scoped capture is proven. S6 follows S7 in the campaign plan. Prepare S7's promotion boundary with the S4 unit plan. Keep each green checkpoint, and build narrowest first: one case, then its file, then its project.

### S3: journey and capture commands

**Exit.**

- `node tmp/units/journey.ts <selector>` runs behavior with capture off. `node tmp/units/capture.ts <selector>` filters the same population to cases with `meta.states`, places frames with `CAPTURE=1`, and from S5 stamps the manifest and reports staleness for the selection.
- Both accept the selector forms of § Selection and accept `all` only where a chunk names it.
- Selectors resolve from S2's accepted registry, and obsolete owner paths are refused.
- The `--variant <name>` flag narrows to named variants. `capture --state <name>` refuses with the missing capability named until S5 supplies state resolution, then selects one state.
- Each refusal in § Selection fails with its control, red then green.
- Every owner-bearing case carries the registry-derived owner tags, and harness cases carry no owner; a behavior case without a capture keeps its ownership tags, and a capture tag requires `meta.states`. Each case and state has one canonical owner, and `UNSPLIT_CASES` names every mixed case exactly.
- `journey` filters on ownership tags, and an always-on derivation proof catches drift between `OWNERS` and `GROUPS`.
- `pages:mail` is the parking control. While `UNSPLIT_CASES` holds a case that places a Mail state, `journey pages:mail` and `capture pages:mail` refuse before the first behavioral body and name each such case with its owner and foreign states; every reference selector refuses the same way while J3 holds its row. `--case` with a Mail-only full name runs that case alone, labeled case-scoped. S4 gives `pages:mail` exactly its population, with the other scopes untouched.
- `--case <full name>` narrows either command to one case.
- One Vitest process runs at a time, the `light-390` variant alone with `--bail=1` first, then the other selected variants in one process after a passed or inapplicable narrow stage; no run widens past the selector or the selected section (W5, V2).
- The runner proof `tmp/probes/journey.test.ts` passes with every pre-spawn refusal red, then green.
- S3 measures one full variant's per-case boot cost and brings it to the user before any split by group (V8).

**Owned files.**

- `tests/setupBrowser.ts`: `SHELL_PARTS` with `header`, the exceptions table, `UNSPLIT_CASES`, `buildPackedScreens`, the `section` field of `COMPONENT_TABLES`, `resolveCapturePart`, `buildCaseOptions`, `collectCaptureCases`, the registry-owner derivation, the parking check, `createRecordedPortfolio`, and the `TaskMeta` and `ProvidedContext` augmentation.
- `tests/setupBrowser.test.ts`: proofs of those helpers over a fixture registry.
- `tests/app/browser/integration.test.ts`: owner options on every owner-bearing case, `meta.states` on every placing case, the singleton row registrations, the recorded portfolios, the per-case check, the `beforeAll` parking refusal, the boot case, the merged `showcase journeys` block, the scoped closing proof, and the always-on proofs.
- `tests/app/browser/sections/integration.test.ts`: it reads the journey file as raw text and pins placement call shapes and quoted `STATES` lines; keep those pins, or replace each with an equally specific proof in the same unit.
- `configs/app/vite.journey.config.ts`: `OWNERS`, both tag namespaces in each browser project's `test.tags` and in `provide.tags`, the gated `selection` provide, and the refusal of a runner request in Vue mode.
- `tmp/units/journey.ts`, `tmp/units/capture.ts`, `tmp/units/runner.ts`, `tmp/units/tsconfig.runner.json`, and `tmp/probes/journey.test.ts` with its fixture wrapper: positive scope, part, and section selection, `--variant`, `--case`, the bare, unknown, and empty refusals, the selection request, the narrow and rest stages with no widening, and the probe's real-wrapper cases for the request gate and the `--mode vue` refusal.
- `guides/veneer.md` § Capture portfolio and § Journey families, and `skills/enterprise-veneer/references/workbench.md` § Run the variants and the portfolio: complete against scoped runs, the selected-family subset, the parking refusal, exact-case selection, the auxiliary Files outputs, the scoped artifact name, the narrow-then-rest order, and the pre-S7 verdict limit. Name the commands by their selector forms and no `tmp/units/` path; keep S5 directories, records, and manifest and S7 installed commands and verdict language out. The settling, held-pointer, and framing prescriptions stay unchanged.

**Failing-first proofs.**

- `--project journey:light-390 --tags-filter owner:pages:mail` is refused before the wrapper defines tags. After the change, only Mail-owned cases and the closing case run. Control: `owner:pages:launch` runs a disjoint set. The capture filter `owner:pages:mail && pages:mail` selects the declaring subset, and a capture-free Mail refusal case stays in `journey` and out of `capture`.
- `-t "reads, archives, undoes, filters, and composes Mail|places every registered state"` is red at the `placed` equality before scoping and green after.
- The meta-coverage proof is red before the annotations and green after. Each of these mutations must redden by name, even when its owner is outside the selection:
  - remove one state's sole declaration while keeping it in `STATES`;
  - declare one state in two cases;
  - remove one `OWNERS` line, or add a stray one;
  - add one foreign state to an unsplit case, change a row's canonical owner, or keep a row whose case is gone;
  - give a harness case an owner;
  - plant a duplicate full name.
- `resolveCapturePart` is red for `modal-entry-closed`, `overlay-screen`, and `reference-anchor` before the exceptions table exists, and green for `remote-suggestions-loading` through the longest-prefix match alone. Control: `nothing-here` throws.
- Per-case check: each of these reddens by case and state: an undeclared placement; a deleted placement with its `placed.add` kept; a deleted `placed.add` with its placement kept. A capture tag without `meta.states`, an invalid or duplicate owner, or a capture state outside its owner and its `UNSPLIT_CASES` row fails. The Files 320 case routes to its auxiliary portfolio and stays disjoint from File drop.
- The full `journey:light-390` run without capture stays green with every `UNSPLIT_CASES` row present. Mutation: drop one `placed.add` call and the per-case check and the equality redden.
- Applicability controls: work only in a rest variant passes with an inapplicable narrow stage; an explicit request for one empty project refuses; an undeclared table variant fails collection; a removed applicable registration reddens its project.
- Completion: a complete `CAPTURE=1` run with the disabled-output control skipped stays complete; an omitted capture-free case, a failed selected case, a canceled case, and an orphan file each deny completeness.
- A bare invocation, an unknown selector, an unknown variant, and an empty work selection each fail; keep the closing case selected in the empty control to prove that it cannot conceal an empty workload. An inherited `CAPTURE=1` still writes no frame through `journey`.
- Parking: `journey pages:mail` names the mobile actions and shell geometry cases, which the owner filter excludes, and changes no frame. `--case` with a name another full name extends selects one case.
- A runner request in Vue mode refuses.

**Acceptance, narrowest first.**

1. `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` and `-p tmp/units/tsconfig.runner.json`, plus oxlint `--deny-warnings` and oxfmt `--check` on the changed files.
2. `npx vitest run --config vite.config.ts --project setup:browser tests/setupBrowser.test.ts`.
3. `npx vitest run --config vite.config.ts --project probe tmp/probes/journey.test.ts`.
4. The journey file at `journey:light-390` with `-t "reads, archives, undoes, filters, and composes Mail|places every registered state"` and `--tags-filter owner:pages:mail`, capture off, then with `owner:pages:mail && pages:mail` and `CAPTURE=1`. With capture on, only the ran cases' frames change modification time.
5. `node tmp/units/journey.ts pages:mail` and `node tmp/units/capture.ts pages:mail` each exit 1 in `beforeAll`, name the unsplit cases that place a Mail state, and change no frame's modification time. Then `node tmp/units/journey.ts pages:mail --case "showcase journeys reads, archives, undoes, filters, and composes Mail through its visible controls"` and the matching `capture` command exit 0 through both stages.
6. The recorded runner controls: an empty workload exits 1; a `--case` naming a case that runs only in a rest variant exits 0 with the narrow stage printed inapplicable; `--variant` naming one project that holds none of the selection exits 1; stage order and the stop at the first non-zero exit; `--variant dark-390` alone runs one stage; an inherited `CAPTURE=1` writes no frame through `journey`.
7. `npx vitest run --config vite.config.ts --project app:browser tests/app/browser/sections/integration.test.ts`, after `npm run build:src:bootstrap` and `npm run build:src:styles` build its sheets.
8. `npm run test:config`, `npm run test:guides`, and `npm run test:policy`.
9. `npm run test:journey:vue -- --project journey:light-390` with capture off.
10. The full `journey:light-390` without capture, with `--reporter=json --outputFile=tmp/journey/timing-light-390.json`.

Evidence: each acceptance step, each refusal control red then green, the `pages:mail` selection, tag derivation, the selection and order proofs, and the measurements in the closing commit.

**Must report.**

- Every per-case duration of the full run, priced per part and for the capture-free cases.
- The boot cost: the JSON duration, mount plus hooks with teardown included, of the boot case `boots the showcase journey`, one untagged harness case whose body is only `await buildJourney(OWN, false)`, read in the full `light-390` capture-off run. Remove the boot case after the reading is recorded.
- The closing case's duration, read after the process exits, as separate infrastructure cost that no part carries.
- Each `UNSPLIT_CASES` member on its own row against its canonical owner and dependencies, with no cost multiplied by its states.
- The Mail narrow stage with capture off against on, read from the one-case stage `pages:mail --case "showcase journeys reads, archives, undoes, filters, and composes Mail through its visible controls"`, because the selector form refuses until S4.
- The wall clocks of the narrow and rest stages for `journey` and for `capture`, read from that same one-case form.
- Bring the boot cost to the user before any group fallback (V8), and set no measured threshold as a rule (scaffold `.claude/rules/writing.md` § Instruction files).

**Implementation order.** Serialize units that share a file, and run one Vitest process at a time (W5).

| Unit | Role and engine | Owned files | Proves |
| --- | --- | --- | --- |
| U1 probe | `builder`, GPT-6.1 Sol | `tmp/probes/` additions | `beforeAll` sees filtered tasks' modes and `meta`; the singleton `it.each` applies its own options and keeps its formatted title; the guide lexer reads the singleton form and `it(title, options, fn)` |
| U2 helpers | `astra`, GPT-6 Astra | `tests/setupBrowser.ts`, `tests/setupBrowser.test.ts` | the helper proofs over a fixture registry |
| U3 wrapper | `builder`, GPT-6.1 Sol | `configs/app/vite.journey.config.ts` | `npm run test:config` and the Vue journey |
| U4 runner | `astra`, GPT-6 Astra | the `tmp/units/` runner files, `tmp/units/tsconfig.runner.json`, `tmp/probes/journey.test.ts` and its fixture | the runner probe, each pre-spawn refusal red then green; the real wrapper, loaded through `loadConfigFromFile` with a written request: the parent-`pid` gate, the argument match, the throw on a mismatch, and the `--mode vue` refusal, each red then green |
| U5 journey annotations | `astra`, GPT-6 Astra | `tests/app/browser/integration.test.ts`, `tests/app/browser/sections/integration.test.ts` | the `-t` Mail and closing pair red then green, the raw-text reader, then the full `light-390` run |
| U6 prose | `builder`, GPT-6.1 Sol from exact sentences, or folded into U5 | the guide and workbench sections in Owned files | `npm run test:guides` and `npm run test:policy` |
| U7 acceptance and measurements | runner lane, GPT-6 Luna | none; reports under `tmp/units/` | the acceptance steps in order and the Must report readings |

After U7, run one `orkestrel-falsify` round with a GPT-6 Astra `reviewer` in a clean context, never a lane that wrote the work (tenet W4).

### S4: split cases

**Implementation order.** Use the actual exception rows, whose assertion map is below, rather than the shorter taxonomy table. Run the writing units serially because they share the journey file. Keep unsplit rows only for source cases that remain; remove a row in the same unit that replaces its case. The accepted runner needs no S4 API change.

| Unit | Role and engine | Owned files and regions | Depends on | Proof and exit |
| --- | --- | --- | --- | --- |
| S4.1 census foundation | astra, GPT-6 Astra | browser setup and its proof if a reusable declaration is needed; journey-level contribution sets and closing proof | assertion map and S7 promotion contract | Derive expected reference contributors from the registry independently of collected tasks. Reject missing or duplicate contributors and foreign ownership. A partial reading cannot claim the complete census. |
| S4.2 J3 | astra, GPT-6 Astra | J3 registration and body; Reference composition and Contents accumulation; their setup inputs; J3 guide citation | S4.1 | One case per section, original arrival bound and framing, complete registry census. Select absent-before/present-after control; missing registration and missing contribution controls. |
| S4.3 reference successors | builder, GPT-6.1 Sol | Autocomplete, reference isolation, J2, RF1, styles2, Clear button and Log tail blocks | S4.2 | Map rows for those sources discharged, including capture-free successors and their exact refusal voices. |
| S4.4 shell and arrivals | builder, GPT-6.1 Sol | J1, descendant entries, geometry, mobile actions, Files discovery; corresponding setup inputs | S4.3 | Destination-owned page frames; Contents-owned drawer frames; geometry output equals visited arrival rows. Mail and shell:contents run independently. |
| S4.5 examples and PACKED | astra, GPT-6 Astra | Board/Settings/Records workflow, One Half sweep, existing Dispatch case, PACKED population proof | S4.4 | Original PACKED membership and one Dispatch placement; independent workflows, local exact journal sequences and aggregate membership. |
| S4.6 ownership and citations | builder, GPT-6.1 Sol | setup and proof exception removal; journey closing proof/imports; section integration proof; guide and enterprise-veneer workbench | S4.2 through S4.5 | Remove the exception table, its exclusive types/fixtures and validator. Keep unconditional foreign-state refusal, defensive parking, placement and table census controls. Update every superseded case/parking citation. |
| S4.7 acceptance and readings | verifier, GPT-6 Luna | evidence under tmp/units only | S4.6 | Run the acceptance below serially; preserve every stage report before another invocation overwrites it. Record selected names/states, families/census, durations and host load. |
| S4.8 independent audit | reviewer, GPT-6 Astra in a clean context | read-only | integrated source and S4.7 evidence | Falsify assertion preservation, ownership, complete collection and measurement attribution; repair only findings, and reprove repaired claims. |

The S4.1 and S4.2 writer may share one dispatch, applying the foundation before the split. The verifier owns every cited gate and mutation run. Before extending configuration or capture records, use the S7 promotion contract in its section below; no scaffold implementation or release belongs to S4.

**Assertion-to-successor map.** Resolve destination owners from the registry. Keep every source's motion preparation, convergence waits, cleanup, journals, and frame choices with its successors. The detailed source citations and mutation choices are in `tmp/units/s4-split-map-report.md`; this table records the implementation decisions.

| Source case | Named successors and owners | Retained assertions and states |
| --- | --- | --- |
| Autocomplete and filtered palette action | `Autocomplete accepts an accented port and preserves unmatched input` → autocomplete; `Combobox opens borrowed options and dismisses them` → combobox; `Command palette filters and completes a local action` → command-palette | Exact filtered option populations, accented keyboard acceptance, unmatched text preservation, required field and borrowed options, Escape closure, palette filtering/Enter/status/dialog removal/focus return. Keep autocomplete-open/folded, combobox-open and command-palette-open with their destination, and Journey/Refusal contributions. |
| Reference controls, cells, and live overlay styling isolation | `Reference form-controls isolates its field from app styling`; `Reference buttons isolates its outline button from app styling`; `Reference tables isolates its cell from app styling`; `Reference tooltips isolates and preserves its live overlay` | Each owner is its section. Keep every property comparison and row, planted letter-spacing leak and restored clean reading, tooltip activation/description/settling/keyboard hold and visibility before and after overlay-screen. Matrix remains proved; only Tooltips places a state. |
| J2 keyboard chain | `J2 visually-hidden exposes the focused shell skip link` → visually-hidden; `J2 crosses the shell to Form controls by keyboard` → shell:overview | First: skip traversal, Home, zero scroll, focused-link assertion and visually-hidden-skip-focused viewport frame. Second: intact skip → main → theme/pack → responsive Contents/Reference → search → level-1 Forms → level-2 Form controls → Email focus chain, with title, levels and journals. Cross-owner navigation is a dependency, not another owner. |
| J1 arrival/header/contents | `J1 Overview reads its arrival and construction facts` → shell:overview; `J1 Header reads its choices and narrow geometry` → shell:header; `J1 Footer names the Bootstrap version` → shell:footer; `J1 Contents opens its collapsed group index` → shell:contents | Overview keeps remount/attachment/disabled-tab/body-focus, construction facts, no animation, heading/title, overview-stack and arrival. Header keeps exact status/pressed choices and every narrow bound/membership/height reading after Contents open/close. Footer keeps version and page-footer. Contents keeps opener/refusal, collapsed groups and exact order, absent Containers, journal, contents-panel viewport, and one rendered navigation. |
| J3 section sweep | `<group> J3 browses $title through the contents`, one singleton parameterized case per section; `Reference reaches its composition` → shell:reference; `Contents keeps two visited groups open` → shell:contents | Each section keeps reattachment/disabled-tab, initial collapsed group and native-link state, navigation/title/vocabulary/focus/one-screen, narrow drawer closure, heading clearance below innerHeight / 3, journals, section and Contents census, scroller hints and overflow control, pointer park, section frame, strip navigation and matching extra frame. Last section keeps default smooth motion. Contents case covers same-group revisit and second-group accumulation. Closing proves registry-derived expected registration, visited IDs and nonmodifier token union only on complete reference coverage. |
| RF1 option/focus/current figures | `RF1 <id> reaches its option figures` for dropdowns/offcanvas/carousel/modal/tooltips/popovers; `RF1 focus-management restores, holds, and traps focus`; `RF1 <id> reads its current mark` for navs-tabs/pagination/navbar/list-group | Keep the existing detailed mixed-case map's actions, waits, refusals, focus, frames and cleanup. Add visible-figure and current-state assertions to the current-mark successors so capture-off navigation and aria-current mutations fail; frame placement alone was not their behavioral proof. |
| Native descendant entry | `Descendant arrival <id> keeps native body focus and closed ownership` for overview-title → shell:overview, example-modal → javascript, board-editor → examples:board | Keep pre-mount hash, native body focus, heading semantics/visibility, hash/title/current link/mode, Board-ready or closed-overlay/refusal/empty-overlay checks, scroll clearance, tree/focus journal and both framing predicates. States: overview-entry, modal-entry-closed, editor-entry-closed. |
| Shell intro geometry | `<destination> arrival keeps its intro and window geometry` for Mail/Dispatch/Accounts/Sign in/Files/Workspace/Launch/Article | Each destination owns its existing arrival state. Keep navigation, explicit arrival, settled intro/window relationship and all-variant readings; at1280 window top<250 and intro height<120. Closing writes shell-geometry once, with membership equal to the arrival rows that ran. |
| Mobile actions | `Mobile actions <id> stays reachable` for settings/dispatch/mail/files/workspace/accounts/article; `Article reaches its comparison`; `Workspace expands and reduces its editor`; `Dispatch reaches Shipments`; `Mail composes with one focus ring and cancels` | Destination ownership throughout. Keep hashes, overflow and journals; Article Timeline and reached fragment before article-comparison; Workspace announcements and rows28 from992 otherwise16; Dispatch Views/tab/rowheader; Mail focus/outline/parent ring, mail-compose-focus with pointer preservation, Cancel and exact Send refusal. |
| Remaining One Half sweep | `One Half $id keeps its destination and contrast` for overview/board/settings/themes/splitter/keycaps/flush-controls/details; rename the existing Dispatch workflow to `One Half 'dispatch' keeps its destination and contrast`; `Themes restores Bootstrap and detects insufficient contrast` remains capture-free in matrix | Preserve exact PACKED membership, every original state and framing, headings/one screen/pack/background, heading membership in text subjects, every4.5 contrast row and lowest-subject journal. Dispatch keeps its entire workflow and sole one-half-dispatch placement, gaining the common arrival/subject readings. Themes keeps pack/mode independence, positive and opposite/default negative colors, removal/restoration, accepted/refused contrast fixture and cleanup. |
| styles2 specimens | `styles2 <id> reaches its specimen` for flush-controls/details/meters/steps-timeline/keycaps/button-states | Own each section; keep registry and visible-region assertions and pointer park. Flush keeps Route name keyboard focus and flush-controls-focused; Details keeps Collection/Delivery replacement, absence, keyboard acts and details-open. Others remain capture-free. |
| Clear button and Log tail | `Clear button empties destination suggestions` → clear-button; `Log tail follows, holds earlier content, and jumps to newest` → log-tail | Search keeps Rotterdam/clear/value/focus/no-list and filled/empty frames. Log keeps both streams, busy completion, exact text, following threshold, exact Jump refusal, earlier-content scroll retention, update count, keyboard Jump and log focus, and reading/streamed frames. |
| Board, Settings, Records | `Board moves its session card through both stages` → examples:board; `Settings rejects invalid preferences and restores its saved device values` → examples:settings in transport; `Records preserves selection, reviews, undoes, and clears an empty filter` → examples:records | Board keeps ready, both moves/statuses/journals/trees/frames. Settings keeps load, invalid field/save/focus, invalid frame, valid transaction/save/frame/remount/restored value and Transport. Records keeps cross-page selection, Board-return continuity, every keyed row/status before review/undo, empty filter/Clear/restoration and all frames. Assert each original exact journal subsequence locally; combine only visited subsequences in canonical order and assert the complete sequence when all contributors ran. |
| Files Contents discovery | `Contents filters Form controls and focuses its first result` → shell:contents; `Files discovers and operates its adjustable panes through Contents` → examples:files | Contents owns filtered and narrow first-focused frames, exact sole result/status, Enter focus without navigation, tree/focus journal. Files keeps the complete PANE_TERMS loop's actual Form controls filter → Files path, title/hash/href, Larger list50, Hide/Show, Reset and cleanup/journal. Correct the guide's claim that this case types panes; synonym improvement is outside this split. Keep auxiliary files-reading and file-drop states distinct. |

For every source row, omit a load-bearing act in a successor, read the named failure, restore, and read green. Retain the existing assertion-class controls; add current-mark and arrival assertions where the source only framed a reached state. Mutation of a registration must keep collection valid. Compare final collected names per variant against the baseline minus replaced source names plus the enumerated successors as acceptance evidence; do not encode a historical case total as a permanent test.

**Exit.**

- The J3 case runs one case per canonical section, and the One Half sweep splits without weakening the full census or the family proof.
- Preserve S2's explicit `PACKED` population.
- Split the descendant arrival, RF1, mobile actions, shell geometry, and `styles2` cases, the clear-button and log-tail case, and every further `UNSPLIT_CASES` row, J1 and the Board, Settings, and Records workflow included, with a named successor for every original assertion (§ Suite structure). Empty and remove `UNSPLIT_CASES`.
- Keep the Files example's `files-*` states separate from the File drop reference's `file-drop-*` states.
- A single section and a single page run alone, a full run proves the original population, and each case's state declarations agree with its placements.
- Verify S4 against this design.

**Owned files.**

- `tests/app/browser/integration.test.ts`: every split and named successor, the `reference-composition` case, group accumulation, and census coverage in the closing proof.
- `tests/setupBrowser.ts` and its proof, where the owner tables or shared registration inputs change.
- `tests/app/browser/sections/integration.test.ts`, where a split changes a placement call shape it pins; `guides/veneer.md` and `skills/enterprise-veneer/references/workbench.md` for J3, placer, workflow, and parking citations made false by the split.
- `tmp/units/journey.ts` and `tmp/units/capture.ts`.
- The shell exception for any destination move; its unit tests stay in their existing homes.

**Failing-first proofs.**

- `--tags-filter owner:reference:forms:select -t "J3 browses 'Select' through the contents"` matches no section-owned case before the split and exactly one after; the `$title` row formats with single quotes (§ Exact case).
- `--tags-filter "owner:examples:board && examples:board"` selects only Board-owned capture cases after the split; the old mixed One Half sweep is refused before it can write another owner's frames. Measure the per-destination One Half case against the old sweep's 300 s budget.
- Census mutation: remove one section's case. The closing proof reddens in a complete reference run, and a group run never claims the global census.
- For each source row of the mixed-case table, omit one load-bearing act from a named successor, record the failed assertion, restore the act, and record green. Reconcile the assertion-to-successor map with no lost assertion and no duplicate placement. Prove that section behavior includes its capture-free refusal, statechart, keyboard, and cleanup cases (scaffold `orkestrel-journey` skill § Mutate each assertion class).

**Acceptance.**

1. One reference section, then `reference:forms`, at the `light-390` variant through `journey` and `capture`.
2. `pages:mail` through both commands with no frame outside Mail, then `shell:contents` through both commands at the `light-390` variant.
3. The full journeys at the `light-390` and `dark-390` variants without capture, one process each, in sequence, preserving the full census and family proof.

Evidence: the acceptance list, the original-to-successor claim map, and this design.

**Must report.**

- Per-section case durations against the old sweep (342.35 s for 81 sections).
- The reference-scope wall clock across the `light-390`, `dark-390`, `light-1280`, and `dark-1280` variants.
- The per-destination One Half durations.
- Per-case boot cost multiplied by the registered section-case population.

Keep J3 per section, by the user's ruling of 2026-10-24 on the measured boot cost (§ Rulings), and set no automatic fallback at 3 s (V8).

**Measurement commands.** Run the reference scope with capture off through `node tmp/units/journey.ts reference --variant light-390 --variant dark-390 --variant light-1280 --variant dark-1280`. Record invocation and stage wall times and per-variant case durations; the remaining variants share one process, so these are not isolated per-variant wall clocks.

Run full acceptance with CAPTURE absent or equal to 0, using the installed Vitest entry, the journey wrapper, configLoader runner, no cache, and one project per process: journey:light-390, then journey:dark-390. Preserve JSON reports under tmp/units/s4-full-light-390.json and tmp/units/s4-full-dark-390.json. Extract J3 and PACKED case timings, labeling Dispatch as its whole workflow. After exit 0, preserve registry receipts and input hashes for S5 as the promotion contract requires.

For the historical capture comparison, run light-390 with CAPTURE=1, owner:reference tags and the pattern `J3 browses|places every registered state and writes the variant artifact`, preserving tmp/units/s4-j3-capture-light-390.json. This explicit J3-only reading claims no whole-suite acceptance. Compare its summed section durations with the historical 342.35 s capture sweep on the shared host; compare capture-off J3 sums from the full light-390 run with S3's 153.34 s. Report population and host load beside each comparison. The old One Half 300 s value is a timeout budget, not an observed duration. Report boot cost as the projection 1.403 s times the actual registered J3 population, and compare whole light-390 wall time with S3's 2472.11 s only on that full-run path.

### S5: integrity

**Exit.**

- Scope directories, per-variant records, the post-run manifest with canonical owner, state, and variant tuples, the accepted registry inputs, source digests, and the stale classification land.
- A partial run validates exactly its selected union and claims no full acceptance.
- The missing, duplicate, orphaned, unstamped, own-source-stale, and shared-source-stale controls fail.
- Obsolete owner paths classify as stale or orphaned, never as equivalent evidence. A renamed file is not a fresh capture, and a shared product change stales every frame (V3).
- The capture-row proof of the `state` rule lands, and the `destinations` and `integrity` rules gain their proofs.
- The Vue journey writes beneath `tmp/captures/vue/` under its own integrity check, and a flat `vue-home` frame under `tmp/captures/states` reads `orphan` (§ Integrity, Directories).
- Verify S5 against this design.

**Owned files.**

- `tests/setupBrowser.ts` and its proof: `createScopedPortfolio`, `EXAMPLE_SOURCES`, `CAPTURE_SHARED`, `resolveCaptureSources`, and the state-output projection.
- `tests/app/browser/integration.test.ts`: the facade, the drawer under `shell/`, and the run record.
- `configs/app/vite.journey.config.ts`: scoped `showcaseFiles` and the state field of the selection request.
- `tests/app/vue/integration.test.ts`: its capture directory beneath `tmp/captures/vue/`.
- `tmp/units/capture.ts` and the shared runner: stamping, and `--state` resolution through the manifest with selector ownership checks. Section selection stays on owner tags.
- `tmp/units/stale.ts` with `tmp/probes/stale.test.ts`, including the Vue check against the Vue registry.
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts`: the scope directories, and the Vue state census in the preflight.
- `guides/veneer.md` § Capture portfolio: the scopes, the directories, both commands, the manifest, and the capture-row proof of the `state` rule.

**Failing-first proofs.**

- Facade routing in `tests/setupBrowser.test.ts` is red before the facade exists.
- The stale probe on a scratch manifest: current; then one own source edited gives `stale-own`; then the shared population edited gives `stale-shared`. Control: an untouched fixture reads `current`. An extra PNG reads `unstamped`.
- A flat `vue-home--<variant>.png` under `tmp/captures/states` reads `orphan`, and a `tmp/captures/vue/` frame checks against the Vue registry.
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
7. `$env:CAPTURE='1'; npm run test:journey:vue` writes only beneath `tmp/captures/vue/`.

Evidence: the acceptance list with each control red, the manifest, and this design.

**Must report.** The stamping and stale-check wall times. The manifest-size reading after one full capture belongs to S16's whole-matrix capture; S5 runs no all-scope capture, and no scoped command widens to obtain it.

### S7: scaffold

**Promotion contract.** The Orchestrator adopts the ownership boundary from `tmp/units/s7-contract-report.md`, with the following implementation order and evidence limits.

- S4 keeps the existing runner unchanged. S5 extends that one implementation for integrity. S7 replaces its config-loading path and promotes the completed engine; keep no maintained scaffold copy before promotion. The generated override and script work stay with S7. Probe discovery and external-interruption feasibility before scheduling that work's release.
- Portable scripts and the shared dispatch helper import only Node modules and the shared helper. They resolve the consumer's installed Vitest JavaScript entry through Node and spawn it directly. They neither import Vite/Vitest nor import the wrapper dynamically.
- Configuration discovery uses an atomic request with phase discover and a direct Vitest child running `list --filesOnly --config <wrapper> --configLoader runner`, with IPC. The wrapper validates its actual parent and the request, sends a host description, and returns an empty Node configuration before browser setup, output initialization or test collection. Accept the description only after the exchange and child exit succeed. Prove this real loader path; a recorder fixture cannot establish its absence of browser and filesystem effects.
- Reconcile the existing “before a spawn” wording explicitly: S3 still refuses registry-dependent usage before an execution child. The portable version may start only the bounded discovery child to read config. Syntax errors refuse before any child; unknown selectors, variants and missing configuration refuse before any test executes. Discovery must collect no tests, start no browser and change no capture directory. This changes the config-reading instrument, not the selected workload or its refusal.
- Host data carries version, ordered variants with exact project names and dimensions, first-stage variant, full closing-case name, selectors with owner and capture tags, defined tags, portfolio namespaces and primary portfolio. Derive this data from the wrapper's OWNERS and variant declarations. Validate uniqueness, tag syntax, references and containment. The runner contains no showcase title, reference-specific depth, light-390 name or product source path. An explicit all selection is the union of declared roots; requested variants never widen.
- Retain parent PID and exact argument checks. Add invocation identity, phase, stage and normalized config identity, with a bounded IPC challenge tied to the recorded child. Execution binds the discovered description's digest. Refuse malformed, disconnected, replayed or mismatched exchanges. Prune only requests whose PID is proven absent, and remove only the caller's identity. Use invocation-specific logs/reports and a workspace lease that refuses a competing live runner; W5 continues to serialize host tests.
- The wrapper owns variants, tags, selection and portfolio paths. The suite owns canonical state/case/owner declarations, source attribution, full behavioral placement assertions, observed output and completeness. The portable engine owns schema/path validation, Node hashing, provenance, complete-stage validation, atomic manifest merging, state lookup and freshness. Retain shared patterns beside expanded paths so additions and removals change their digest. Preserve every S5 classification and Vue's separate registry.
- Every execution record echoes invocation/stage/request identity. Validate every project in a stage before stamping any entry; failures, interruptions, missing/malformed records and state mismatches stamp nothing from that stage. Journey may write evidence records but stamps no frame. State selection projects emitted frames only. Test-source changes warn about pixels but invalidate affected case lookup; partial coverage claims no complete acceptance.
- S4's required complete capture-free JSON reports supply the registry bootstrap evidence: their assertion metadata already carries owner, state and variant declarations. After successful full-process exit, the verifier preserves each report with input-file SHA-256 readings and an explicit completeness/variant receipt. S5 validates those receipts against current registry inputs before treating them as a last-complete registry. An invalidated receipt needs a separately named capture-free refresh; never widen a scoped capture to obtain it. S16 retains the full-capture manifest-size reading.
- Generate `appJourney(variant, variants, mode?, override?)` from CONFIG_TEMPLATES and apply mergeOverride after constructing the ordinary journey project, preserving its include/exclude replacement, viewport, commands and plugin rules. Config-side protocol handling belongs in scaffold's canonical configs/helpers.ts and tests/config.test.ts; the portable runner never imports it. Existing wrappers remain birth-owned and adopt the contract explicitly.
- Generate journey/capture commands only for a browser application with the journey axis. Include them in blueprintToWritableScripts as well as blueprintToScripts, preserve customized commands through replaceManifestScripts, and keep test:journey as the complete gate. Prove actual repair and installed twins; source completion alone cannot close S7.
- Windows evidence delivers Ctrl+C from outside the runner through a console-capable terminal; process.emit or process.kill is insufficient. POSIX evidence delivers an external process-group SIGINT. Use readiness signals, descendants that survive the incoming signal, and mutations for no termination, immediate-child-only termination, missing Windows /T and single-PID POSIX targeting. Prove all recorded descendants gone, no later stage, request/lease cleanup and no failed-stage stamps. Confirm the Windows PTY mechanism and an available POSIX host before release; both remain unproved.

S7's units are: prove the discovery/interrupt instruments; implement config helpers and generated override with their proofs; move the single completed runner into the shared dispatch helper and the journey/capture/stale entries with mirrored proofs; add generation/repair and installed-distribution proofs; amend skills/guides and build twins; independently review and gate; release/re-pin; prove installed consumption and repair; retarget citations and retire the interim closure. Integrate shared files serially under W8.

Include a non-Veneer consumer with arbitrary variant names/order and regex punctuation in case names. Control missing/replayed discovery, repeated PID identity, config drift between discovery and execution, stale records, failed sibling projects, source additions/removals and competing runners. The real discovery and external-host readings remain required evidence, not assumptions that S4 acceptance closes.

S7 works in scaffold under W8 and never commits on another session's branch. It keeps no open-decision gate. Land S7 after S5 and before S6, and before any sitting or checkpoint rules on scoped frames; until then V4 permits scoped frames for iteration and preflight only.

**Promotion preparation.** Include these decisions and their owned files in the S4 unit plan before code. Carry their agreed contract into S5; implement and release the scaffold promotion after S5 acceptance.

- Identify the boundary between the host's Vite configuration and the portable runner. The interim `tmp/units/runner.ts` imports `vite` and `vitest/config`; scaffold skill scripts admit only `node:` imports and the shared dispatch helpers. Name the config-discovery mechanism and its proof before extending that loading path.
- Derive the closing-case identity, variant order, owner and capture tags, and source ownership from the host contract. The interim runner contains a showcase closing title and the `light-390` stage choice; the reusable runner must consume those decisions as host data.
- Assign the selection request, run record, manifest, freshness checks, and state lookup to their final owners. Preserve direct-child process identity and the refusal of mismatched arguments; an adapter must preserve that request boundary.
- Name the S7 units for the root `appJourney` override, package-script generation and repair, built script twins, mirrored proofs, and release adoption. Keep the external Windows interrupt and POSIX process-group proofs in S7 acceptance. Confirm the host or CI route for each before scheduling the release.
- Keep S4's assertion mapping and full census, S5's integrity controls, and S7's installed-consumer proof. Schedule no intermediate scaffold release solely to preserve S3 source.

**Exit.**

- Both `journey` and `capture` runners and the `stale` script land in the `orkestrel-journey` skill with their proofs. The mechanics stay generic and consume Veneer's registry without hard-coded Veneer groups.
- The dedicated capture command runs the same journeys with `CAPTURE=1` unchanged.
- The `captures.md` amendment admits an assembled portfolio only when every judged frame is current (V4).
- The root `appJourney` takes an `override`, and the journey wrapper adopts it (gap 39c).
- Scaffold releases and Veneer re-pins (W10); Veneer's `journey` and `capture` package scripts run the installed built twins, and the local runners retire.

**Owned in scaffold.**

- `../scaffold/.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`, with the proofs `../scaffold/tests/agents/skills/orkestrel-journey/scripts/journey.test.ts`, `capture.test.ts`, and `stale.test.ts`; S7 creates these files, and none exists until then.
- The runner's shared declarations in `../scaffold/.agents/skills/orkestrel-dispatch/scripts/helpers.ts`, with its proof `../scaffold/tests/agents/skills/orkestrel-dispatch/scripts/helpers.test.ts`.
- The `CONFIG_TEMPLATES` declaration in `../scaffold/src/core/templates.ts`, with `../scaffold/tests/src/core/templates.test.ts`: generate the root `appJourney` override and prove the generated configuration. Repair the materialized configuration through scaffold's ownership procedure.
- The `blueprintToScripts`, `blueprintToWritableScripts`, and `replaceManifestScripts` declarations in `../scaffold/src/core/compilers.ts`, with `../scaffold/tests/src/core/compilers.test.ts`: generate and preserve the installed `journey` and `capture` commands through repair, under the application selection that the promotion contract defines.
- The canonical `../scaffold/configs/helpers.ts` config-side protocol and `../scaffold/tests/config.test.ts`; shared fixture support in `../scaffold/tests/setupServer.ts` and its proof; installed-consumer proof in `../scaffold/tests/distribution.test.ts`.
- The factory signature in `../scaffold/.claude/rules/workspace.md`, the matching scaffold guide, and its guide proof. Change build configuration only if the built-twin proof finds a gap.
- `.agents/skills/orkestrel-journey/SKILL.md` and `references/captures.md`.
- `.agents/skills/orkestrel-polish/references/capture-harness.md`.

Follow scaffold `.claude/rules/documentation.md` § Workflow skills: read flags as `--flag value` pairs, read the repeating `--variant` flag through `readOptions`, and exit 64 on a usage refusal.

**Then in Veneer.** Add the `journey` and `capture` scripts to `package.json`, and retire the superseded interim journey, capture, and stale implementations, their shared runner, `tmp/units/tsconfig.runner.json`, and `tmp/probes/journey.test.ts`. Keep `test:journey` as the whole-suite gate.

**Failing-first proofs.** The policy sweep refuses a script with no mirrored proof (scaffold `.claude/rules/tests.md` § Test contract), and each script proof drives the script as a child process against a scratch fixture. Cover both commands, selection and refusals, environment isolation, stage order, no widening, state projection, and stamping on a successful stage only. Prove the end of the child's tree on a console interrupt delivered from outside the runner on win32 and on a process-group signal on POSIX.

**Acceptance.**

1. Scaffold: the `journey`, `capture`, and `stale` script proofs and the shared helpers proof, the generated configuration and script proofs, then `test:policy` and `test:guides`.
2. Veneer, after the release and the install: `npm run journey -- pages:mail` and `npm run capture -- pages:mail`.
3. `scaffold repair` keeps both package scripts.
4. Queue scaffold's Vitest work behind any live Vitest process on this host (W5).

Evidence: the scaffold release, the adopted pin, and Veneer's journey and capture runs on the twins.

**Must report.** The runner overhead against bare Vitest.

## Scaffold changes

| Target | Change |
| --- | --- |
| `.agents/skills/orkestrel-journey/references/captures.md` § Hygiene | Replace the bullet that regenerates the whole matrix and refuses a portfolio of mixed age with the text that follows this table. |
| the same file, § The registry and § The proofs the suite owes | Each owner-bearing case carries registry-derived owner tags. Each placing case also declares its states in `meta.states`, and its capture scope and part tags derive from them; behavior-only cases carry no capture tag. Placement and disk membership equal the registry when every case ran; otherwise they equal the union of the states the ran cases declare, and an explicit state request projects only the written frames while the full behavioral placement proof stays. Disk holds no orphan. Add an always-on proof that the declarations cover the registry and are disjoint, that the owner and capture tag definitions match the registry, and that a registered state declared nowhere fails (the `placement` rule). Frames live in per-scope directories. Run the group union and the cross-section interactions at group closure, and the whole-registry census only on complete reference coverage. |
| `.agents/skills/orkestrel-journey/SKILL.md` § `Read the variant once` | Add both commands, their selector grammar, `--variant`, `--case`, `capture --state`, the selection request and parking refusal, the positive owner and capture filters, the bare, unknown, and empty refusals, and the narrow-then-rest order without widening. Name the interim and installed script homes, and retain `test:journey` as the whole-suite gate. The one-variant-per-run rule stays: each project renders one variant. |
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
| Census and reachability cases | caps of 300 s (census) and 120 s (each reachability case); no measured duration | the case timeouts in `tests/app/browser/integration.test.ts` |
| One variant without capture, S3 | 2,472.11 s wall for 250 cases, uncontended; 247 owner-bearing cases take 2,464.59 s: Reference 162 cases in 1,401.95 s, Examples 32 in 385.71 s, Pages 30 in 259.22 s, Shell 23 in 417.72 s; the 176 capture-free cases take 1,637.56 s and the 6 statechart cases 79.91 s | the full `journey:light-390` capture-off run of 2026-10-24 (S3 U5) |
| Boot cost per case (V8) | 1,403.0 ms for mount plus hooks with teardown, about 14% of the 9,978 ms mean owner-bearing case | the same run |
| Closing case | 2,567.7 ms, infrastructure that no part carries | the same run |
| The 14 `UNSPLIT_CASES` rows | 286.03 s together; J3 alone 153.34 s | the same run |
| Capture overhead per state | the Mail case takes 25,203.7 ms off and 32,074.2 ms on: 1,374.1 ms per placed state over five states | the one-case `pages:mail --case` stages of 2026-10-24 (S3 U5) |
| Stage wall clocks, one Mail case | `journey`: narrow 30.61 s, rest 39.53 s, 73.58 s overall; `capture`: narrow 37.46 s, rest 44.58 s, 85.45 s overall | the same stages |

The four-variant reading does not measure the narrow-then-rest order.

S3 takes these readings:

- the duration of every case in one full variant, which prices each part, the capture-free cases, and the statechart runs;
- the boot case's hook-inclusive duration and the closing case's duration, each on its own row (§ Units, S3, Must report);
- the capture overhead per state, from the one-case stage `pages:mail --case "showcase journeys reads, archives, undoes, filters, and composes Mail through its visible controls"` with capture on against off, because the selector form refuses until S4;
- the wall clocks of the narrow and rest stages for `journey` and `capture`, from that same one-case form.

S4, S5, and S7 take the readings their own Must report lists name.

## Risks

- The probe under `tmp/probes/s3-tags/` proved, on Vitest 4.1.12, project-local tags under `strictTags`, `&&` intersections, metadata across the browser boundary, one options object per `it.each`, and loop registration. U1 proved the file-level `beforeAll` traversal and throw that the parking refusal uses (§ Selection), the singleton `it.each` form, and the guide lexer's reading of it. When the production wrapper's project-local definitions fail, move them to the wrapper's root `test`.
- The selection request relies on the Vitest main process being the runner's direct child (`process.ppid`). A runner that spawns Vitest through a shim loses its request and runs no parking check; the runner proof asserts the direct spawn.
- A runner killed before its `finally` block leaves its request file. When a live process reuses that `pid` and starts a journey Vitest run as its direct child before the next runner prunes the file, the wrapper throws on the argument mismatch and names the file to delete; it never applies a foreign selection.
- S3's probe ends the child's tree through the runner's own interrupt handler, emitted in process. A console interrupt delivered from outside on win32 and the process-group kill on POSIX stay unmeasured until S7's script proofs cover them (S3 audit, claim 5).
- `OWNERS` is a hand-kept mirror. A registry change without its `OWNERS` line fails collection under `strictTags`, and the derivation proof names the path; a section chunk adds both together.
- `UNSPLIT_CASES` can become a blanket permission. Exact state and owner equality and the unused-row refusal bound it, and S4 empties it.
- An `eligible` predicate that drifts from its `skipIf` erases required work. Read both from one predicate.
- Every reference selector refuses until S4 splits J3, so S3 proves selection through `pages:mail` and `--case` alone.
- The interim runner occupies paths beneath ignored `tmp/`; § Interim runner names the explicitly tracked source and its recovery rule. Git tracking does not protect a working file from the dispatch sweep, and a source checkpoint proves no installed-scaffold behavior. W14 and S7's adoption proofs still bind.
- The longest-prefix match can misplace a future state that is named for one destination but frames another. Review each added state against the exceptions table.
- The shared digest is coarse: `src/**`, `app/browser/constants.ts`, and `app/browser/factories.ts` mark every product change under those paths as whole-matrix stale until § Change to state refines it.
- A case that spans owners prevents exact selection until S4 splits it. The parking refusal stops the selector before the first behavioral body writes a frame; never call a mixed population reference-only, and never let a section capture write another owner's frames.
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
- **2026-10-23.** The 2026-10-19 "owner tags on every case" covers every owner-bearing case. The harness cases (the closing case, the disabled-output control, and the boot case while it exists) are infrastructure, exempt from ownership, work counts, and completion, and the always-on proof keeps the ownerless set equal to exactly those cases.
- **2026-10-24.** The boot cost is 1,403.0 ms per case, about 14% of the mean owner-bearing case (§ Measurements). J3 stays one case per section, and no section run falls back to its group (V8).
