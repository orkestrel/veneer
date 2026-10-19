# Scoped captures: design proposal

The `planner` proposal (Opus 5.5, high; brief `tmp/units/scoped-captures-design-brief.md`; 2026-10-18), kept here for the next session's build. The user accepted its direction and ruled on its three open questions (2026-10-18):

1. J3 is split per section, measured first. Bring the boot-cost measurement to the user before any split by group; ROADMAP T8 and § Sequence S3 supersede the earlier automatic 3 s fallback [Veneer, `ROADMAP.md:148`, § Sequence S3].
2. A change to a shared product source marks every frame stale for now. The change-to-state step narrows that later.
3. Once the manifest and the scaffold amendment land, a verdict round may judge an assembled portfolio when every frame is current.

Build Units 1 to 3 narrowest first, as the user's testing rule requires: one case, then its file, then its project. Unit 4, the scaffold work, comes after the scoped capture is proven. Line citations read main at `05508e3`; capture-once (`bf77076`) and prices-journey (`5265237`) have since shifted `tests/app/browser/integration.test.ts`, so re-read each cited line before relying on it.

**Amendment (2026-10-19).** Apply the accepted reference plan's § 7 rulings and § 8 additions: owner tags on every case, separate journey and capture commands, narrow-first execution, and no widening beyond the selector. Unit 1 maps to ROADMAP S3, Unit 2 to S4, Unit 3 to S5, and Unit 4 to S7; the regroup is S2. Open decision 2 is settled by U4. Before Unit 4 lands, scoped frames serve iteration and preflight only [Veneer, `tmp/units/reference-plan-proposal.md` §§ 7–8; `ROADMAP.md` T4]. New design requirements are marked [Veneer], installed capabilities [installed], and scaffold requirements [scaffold]. Unchanged historical citations remain intact; line citations added by this amendment were read on 2026-10-19.

**Lane:** subjective (shape, naming, ergonomics). The objective constraints are cited inline. This reads main at `05508e3`. The terrain's line numbers for `app/browser/constants.ts` predate the Prices merge (for example, `SECTIONS` is now at `constants.ts:3221`, not 3022). The terrain also leaves out the wrapper's `directory` provide (`configs/app/vite.journey.config.ts:35`, read at `tests/app/browser/integration.test.ts:382`). Neither gap contradicts a fact this design depends on, so I did not stop.

## Design

### Ownership map (applies to every item below)

| Element | Owner | Evidence |
|---|---|---|
| `CAPTURE` read, the `capture` provide, `appJourney`, and the `variant`/`variants` provides | scaffold (`scaffold repair` restores `vite.config.ts`) | `vite.config.ts:35`, `:404-429`; `scaffold/src/core/compilers.ts:1584-1587` (`ownership: 'content'`), `:1540-1542`; `scaffold/src/core/templates.ts:498-512` |
| `configs/app/vite.journey.config.ts`: variants, `directory`, commands, `groupOrder`, and the new tag definitions | Veneer (birth-owned; repair never rewrites it) | `compilers.ts:1793-1803` (`ownership: 'birth'`) |
| `tests/app/browser/integration.test.ts` | Veneer (birth-owned) | `compilers.ts:2136-2151` |
| `tests/setupBrowser.ts` and its proof | Veneer (birth-owned) | `compilers.ts:2073-2085` |
| `test:journey` script | scaffold (writable region) | `compilers.ts:719-726`, `:884-911` |
| `journey` and `capture` scripts [Veneer, proposal § 8] | Veneer (outside the region; repair writes only blueprint names) | `compilers.ts:861-862`, `:884-911` |
| Vitest tags, `--tags-filter`, `-t`, `--project`, `--bail`, `meta`, the task tree | installed (vitest 4.1.11) | `node_modules/vitest/dist/chunks/cac.uFydS1Z4.js:670-674`, `:1201-1206`; `@vitest/runner/dist/chunk-artifact.js:963-972`, `:1713-1717`, `:1863` |
| `createPortfolio`, `expandCaptures` | installed `@orkestrel/test/browser` | `index.d.ts:987`, `:1186` |
| Journey runner, capture runner, and staleness instrument [Veneer, proposal § 8] | Veneer `tmp/units/` until Unit 4, then scaffold skill scripts | see item 5 |
| Skill text (`captures.md`, `SKILL.md`, `capture-harness.md`) | scaffold | AGENTS.md: edit no scaffold-owned file |

### 1. Taxonomy

**Scopes come from `GROUPS`** (`constants.ts:2320-3218`):
- the `showcase` area becomes `shell` (`:2321-2341`);
- the `examples` area becomes `examples` (`:2342-2349`);
- the `pages` area becomes `pages` (`:2350-2357`);
- every non-area group becomes `reference` (`SECTIONS`, `:3221-3223`).

**Parts:**

| Scope | Part (tag `scope:part`) | Drill-down below the part | Derived from |
|---|---|---|---|
| reference | the group id: `getting-started`, `customize`, `layout`, `layout-additions`, `content`, `content-additions`, `forms`, `form-additions`, `search-selection`, `components`, `component-additions`, `helpers`, `utilities`, `platform` | section id, through `owner:reference:<group>:<section>` [Veneer, proposal §§ 2, 7–8] | `Section.group` (`app/browser/types.ts:498-508`) |
| examples | `board`, `settings`, `records`, `prices`, `files`, `workspace` | state | `EXAMPLE_SECTIONS` ids (`constants.ts:1654-1809`) |
| pages | `dispatch`, `mail`, `accounts`, `launch`, `sign-in`, `article` | state | `PAGE_SECTIONS` ids (`constants.ts:73-412`) |
| shell | `overview` and `reference` (the area sections, `constants.ts:2328-2339`), plus the chrome parts `contents`, `go-to`, `footer` | state | area section ids, plus a `SHELL_PARTS` constant in `tests/setupBrowser.ts` |

**The regroup.** Use the 14 groups in proposal § 2, with `avatars` in `component-additions` under U1 and no `timeline` section under U2; its specimens remain in `sequence-marks`. Move `splitter` to `layout-additions`, `keyboard-hints` and `column-sort` to `content-additions`, `flush-controls`, `file-drop`, and `unsaved-changes` to `form-additions`, and the Veneer component additions to `component-additions`. Add `sticky-offset` to `layout-additions` and `resize` to `utilities` as their registry entries land. Keep all existing section ids. Derive ownership from the resulting registry, including the moved `Section.group` values [Veneer, proposal §§ 2, 7–8; `app/browser/types.ts:498-508`].

**Assignment rule.** This is how every `STATES` entry gets a part. It is applied by `resolveCapturePart(state)` in `tests/setupBrowser.ts` [Veneer].
1. An explicit exception wins (table below).
2. A `PACKED` row's state takes the part of the row's `id`. Name the reference picks `themes`, `splitter`, `keyboard-hints`, `flush-controls`, and `native-disclosures` explicitly, resolving their titles and groups from `SECTIONS`; retain the area rows. Do not pick the first addition in a Bootstrap group, because the regroup empties that pick [Veneer, proposal § 2; `integration.test.ts:183-202`]. Move `PACKED` from the journey file (`integration.test.ts:184-197`) into `tests/setupBrowser.ts` beside `PACK_SCREENS` (`setupBrowser.ts:1954-1964`). `tests.md:194` puts data tables in a setup file.
3. Otherwise, use the destination id equal to the state, or the longest destination id that the state starts with followed by `-`. The destinations are `SECTIONS`, `EXAMPLE_SECTIONS`, `PAGE_SECTIONS`, and the shell parts. For example, `native-disclosures-open` matches `native-disclosures`, `file-drop-over` matches `file-drop` (not `files`), and `go-to-empty` matches `shell:go-to`.
4. If nothing matches, the always-on proof fails and names the state.

The exceptions are the states rule 3 would miss or misplace. Each target comes from what the frame shows, as the code states:

| State | Part | Why |
|---|---|---|
| `arrival` | `shell:overview` | whole Overview page at arrival |
| `page-footer` | `shell:footer` | the `contentinfo` footer |
| `modal-entry-closed` | `reference:getting-started` › `live-components` | frames `#live-components-overlays` (`integration.test.ts:4412-4414`) |
| `editor-entry-closed`, `card-editor-screen` | `examples:board` | the Board editor (`:4360`, `:4439`) |
| `overlay-screen` | `reference:components` › `tooltips` | "The Tooltips section with a live tooltip" (`guides/veneer.md:6819`) |
| `reference-anchor` | `reference:components` › `buttons` | Buttons figure (`integration.test.ts:7366-7380`) |
| `remote-loading`, `remote-aborted`, `remote-results`, `remote-empty` | `reference:search-selection` › `remote-suggestions` | no `remote` destination exists (`constants.ts:2671-2673`) |

**The One Half states** belong to the destination they frame, taken from their `PACKED` row's `id`:
- `one-half-arrival` → `shell:overview`;
- `one-half-board` and `one-half-settings` → their examples;
- `one-half-dispatch` → `pages:dispatch`;
- `themes-one-half`, `splitter-one-half`, `keyboard-hints-one-half`, `flush-controls-one-half`, and `native-disclosures-one-half` → their reference sections.

A source change to that destination is what makes the frame stale. A pack-sheet change falls under the shared fallback (item 7).

**The 390-only drawer state.** `contents-first-focused` belongs to `shell:contents`. It keeps its own portfolio restricted to the 390 variants (`integration.test.ts:385-394`). `files-reading` stays outside `STATES` as its own 320 px portfolio (`:4188-4194`), under `examples:files`, unchanged.

**Sources.** Derived per part by `resolveCaptureSources(part)` in `tests/setupBrowser.ts` [Veneer]:
- **Reference section:** `app/browser/sections/<id>.html` where `FRAGMENTS` holds it (`constants.ts:4343-4359`).
- **Page:** `app/browser/pages/<id>.html` (`PAGE_FRAGMENTS`, `constants.ts:1529-1542`) plus its controller from `createPages` (`factories.ts:2410-2417`; `sign-in` → `Access.ts`).
- **Example:** its controller (`Showcase.ts:246-256`; `workspace` → `Documents.ts`), plus `sections/settings.html` and `sections/workspace.html`, which `FRAGMENTS` excludes (`constants.ts:4347`). There is no constant mapping example id to class file, so declare a six-row `EXAMPLE_SOURCES` table.
- **Shell parts:** no own source. Their code lives in the shared `factories.ts` (`createContents :1107`, `createGoTo :1213`, `createOverview :1413`, `createReferenceIndex :1795`, `createFooter :1939`) and `Showcase.ts`.
- **Shared population** (one combined digest, `CAPTURE_SHARED` globs): `src/**`, `app/core/**`, the `app/browser/*.ts` kind files and `Showcase.ts`, `app/browser/index.html`, `app/browser/sections/*.ts`, `vite.config.ts`, `configs/app/vite.journey.config.ts`, and `package-lock.json`.

**Where each declaration lives:**
- State names stay in `STATES` in the journey file, as `captures.md:52` requires.
- Scope and part are derived, not declared. Only the exceptions table is hand-written.
- Each behavioral case names its registry destination or a group-level interaction; derive its owner tags from that identity, even when it places no state. Capture cases derive their capture tags from their declared states as before. Reject a state whose resolved owner falls outside its case's selected ownership [Veneer, proposal §§ 4, 8; installed task options: `node_modules/@vitest/runner/dist/chunk-artifact.js:1713-1765`].
- Each case declares the states it places (item 3).

### 2. Selection surface

- **Behavior ownership: Vitest tags** [installed, `node_modules/@vitest/runner/dist/chunk-artifact.js:1713-1765`].
  - Every case in every scope carries `owner:<scope>` and `owner:<scope>:<part>`; a reference section also carries `owner:reference:<group>:<section>`. Derive them from the registry, never type the tags by hand [Veneer, proposal § 8].
  - Capture cases keep `<scope>` and `<scope>:<part>`, derived from `meta.states`. A behavior-only case has owner tags and no capture tag [Veneer, proposal §§ 4, 8].
  - Define both namespaces in each project's `test.tags`. The regroup gives 31 parts: 14 reference groups, 6 examples, 6 pages, and 5 shell parts. That gives 35 capture names (4 scopes + 31 parts), and 148 owner names (4 scopes + 31 parts + 113 reference sections), 183 names in total. These are the accepted target registry's counts, not a count assertion or permission to register absent destinations; derive the live set as destinations land [Veneer, proposal §§ 2, 7–8]. Definition is mandatory: `strictTags` defaults to true (`cac.uFydS1Z4.js:1206`), and a filter name must be defined (`chunk-artifact.js:1412-1425`) [installed].
  - The wrapper cannot import app constants, because `constants.ts` uses `import.meta.glob` (`:1532`, `:4346`). Keep its static array, provide it as `tags`, and extend the always-on proof to compare both namespaces with the registry-derived set [Veneer, original item 2; proposal § 8].
  - Names avoid spaces and `!*&|()`; the configured name cannot itself be the logical operator `and`, `or`, or `not` [installed, `node_modules/vitest/dist/chunks/coverage.DM_a_rWm.js:185-191`].
- **Two commands over one runner** [Veneer, proposal § 8].
  - `journey <selector>` runs the owner-selected behavior population with capture off, even when the parent environment has `CAPTURE=1`.
  - `capture <selector>` runs the same owner population intersected with the capture tags, places frames with `CAPTURE=1`, and, from Unit 3, stamps the manifest and reports staleness for the requested frames.
  - The capture flag stays unchanged [scaffold, `vite.config.ts:35`, `:418`]. Set or remove it in the child's environment; merge environment names case-insensitively [scaffold, `.claude/rules/portability.md` § Processes and executables].
- **Selectors** [Veneer, proposal § 8]: `reference[:<group>[:<section>]]`, `examples[:<id>]`, `pages[:<id>]`, `shell[:<part>]`, and explicit `all`. There is no implicit selector. Reference work names `reference` explicitly; `all` is used only where a chunk names it (S14, S16, and the gates). `test:journey` stays the whole-suite gate.
- **Positive filters** [installed, `chunk-artifact.js:1221-1235`, `:1266-1275`, `:1352-1436`].
  - Journey section: `--tags-filter owner:reference:forms:select`.
  - Capture section: `--tags-filter "owner:reference:forms:select && reference:forms"`.
  - Journey page: `--tags-filter owner:pages:mail`; capture page: `--tags-filter "owner:pages:mail && pages:mail"`.
  - Journey `all`: `owner:reference || owner:examples || owner:pages || owner:shell`. Capture `all` intersects that expression with `(reference || examples || pages || shell)`.
  - A literal tag is a complete expression; colons remain part of the name. No negative term is needed. `&&` intersects, `||` unions, and parentheses group expressions. Repeated filter expressions are intersected. An undefined exact name is refused.
- **Variants:** `--variant <name>`, repeatable to select named variants. Translate each to `--project journey:<variant>`, repeatable in one process [Veneer, proposal § 8; installed, `cac.uFydS1Z4.js:670-674`]. Follow item 5's order within that subset.
- **State:** `capture <selector> --state <name>` selects one registered state within the owner selection. Unit 3 resolves its declaring case through the run record/manifest and uses an escaped exact full-name pattern plus the proof title. Sections use owner tags from Unit 1 and require no prior capture manifest. Until Unit 3 supplies state resolution, refuse `--state` with its unavailable capability named; never silently run a broader population [Veneer, original Unit 3; proposal § 8; installed name/tag intersection: `chunk-artifact.js:963-972`].
- **Refusals** [Veneer, proposal §§ 4, 8; ROADMAP rule 23]. Refuse a bare invocation with the selector list, an unknown scope/group/section/part/state/variant, a state outside its selector, an empty selected workload, duplicate ownership, declarations that disagree with placements, and a registered state declared by no case. Give each a failing control. The global proof does not count as selected work; a proof-only match must fail. Vitest validates tag names, while the runner and suite own empty-selection and ownership checks [installed, `chunk-artifact.js:1204-1220`, `:1412-1425`].
- **Commands a person types** [Veneer, proposal § 8]:
  - Units 1 to 3: `node tmp/units/journey.ts reference:forms:select --variant light-390` and `node tmp/units/capture.ts pages:mail`.
  - From Unit 3: `node tmp/units/capture.ts pages:mail --state mail-screen`.
  - From Unit 4: `npm run journey -- reference:forms:select` and `npm run capture -- pages:mail`.
  - Bare Vitest capture remains available: `$env:CAPTURE='1'; npx vitest run --config configs/app/vite.journey.config.ts --no-cache --project journey:light-390 --tags-filter "owner:pages:mail && pages:mail"`. It supplies no manifest stamp.
- **Rejected alternatives:**
  - *`CAPTURE=<scope>`.* `vite.config.ts:35` tests `=== '1'`, so `CAPTURE=pages` silently turns capture off and the run passes having written nothing. The file is scaffold-owned, and `workspace.md:95-96` gives environment loading to `vite.config.ts`.
  - *A provided selection plus `it.runIf`.* It reimplements the tag filter and needs an environment read in the wrapper. Vitest has no CLI `--provide` (`cac.uFydS1Z4.js:1291`).
  - *Scope tokens in case titles.* The skill names cases for intents, and cross-part cases defeat a single title token.
  - *Separate journey files per scope.* `appJourney` includes exactly one file per application (`vite.config.ts:416`, scaffold-owned). Tags make the split unnecessary.

### 3. Suite structure

- **The case declares its states and owner.** Extend `captureOptions` [Veneer, `setupBrowser.ts`] to take the registry owner alongside the state list and timeout; return one `{ tags, meta: { owner, states }, timeout }` options object. Combine the derived owner tags with the capture tags derived through `resolveCapturePart`. For a behavior-only case, pass the owner with states absent; return owner tags and `meta.owner` alone. Never manufacture capture tags for an empty declaration [Veneer, proposal § 8].
  - Vitest combines parent and own tags, deduplicates them, validates definitions, and merges tag, parent, and own metadata in that order. Own metadata wins. Keep `states` on the leaf case and keep wrapper tag definitions free of state metadata; do not put capture tags on a `describe` that contains behavior-only cases [installed, `node_modules/@vitest/runner/dist/chunk-artifact.js:1713-1765`, `:1861-1863`].
  - Variant-conditional placements pass a variant-conditional list. For example, `contents-first-focused` is listed only when `OWN.width === 390` (`integration.test.ts:3859-3875`).
  - Augment `TaskMeta` with the registry owner and `states?: readonly string[]`, and `ProvidedContext` with `tags`, beside the existing augmentation (`setupBrowser.ts:744-757`) [Veneer; installed metadata: `chunk-artifact.js:1737-1765`].
- **Per-case check.** `beforeEach(({ task }))` notes the size of `placed`. `afterEach(({ task }))` asserts that the states the case added to `placed` (`:409`) equal its `meta.states`. A case that places an undeclared state, or skips a declared one, fails by name. A behavior-only case must add no state [Veneer, proposal § 4].
- **Capture-free checks** carry owner tags, so `journey` includes the selected section's refusals, statechart, keyboard, cleanup, reachability, and matrix proofs; `capture` excludes them through its positive capture-tag intersection [Veneer, proposal §§ 4, 8; installed filter: `chunk-artifact.js:963-972`]. Preserve:
  - the refusal, statechart, and matrix blocks (`:7760`, `:8517`, `:8148`): census `:8282`, captions `:8149`, the One Half comparison `:8183`, the page matrix `:8203`;
  - reachability (`:7902`), J6, J7, J8, and frozen-state (`:7461-8052`);
  - the behavior-only cases inside the journey blocks.

  The always-on proof asserts that no case carries a capture tag without `meta.states`. Unit 2 moves the One Half captures out of the matrix block, so that block is entirely capture-free.
- **J3 split (Unit 2).**
  - J3 (`:7255-7412`; read at `:7471` on 2026-10-19) becomes one `describe` per reference group with owner scope/group tags. Inside each, a `for` loop registers one case per section: `J3 browses <title> through the contents`, with its section owner and capture tags. A loop is needed because `it.each` takes one options object for every row (`chunk-artifact.js:2016-2019`), and each section needs its own `meta.states`.
  - The section extras (`focus-ring-focused`, `form-controls-screen`, `reference-anchor`) stay in their section's case.
  - `reference-composition` gets its own `shell:reference` case.
  - The cross-section claims move:
    - Group accumulation (`:7283`, `:7296`) moves to `Contents keeps two visited groups open`, a `shell:contents` case that walks two groups.
    - Registry census coverage (`:7386-7391`) moves to the closing proof, over a file-level census set, asserted only when every reference census contributor ran. A complete reference run can discharge it without examples/pages/shell; a group or section run cannot [Veneer, proposal § 4; digest `tests-group-rung-census`].
    - The last-section smooth-scroll check (`:7285-7292`) stays on the last section's case.
- **Mixed-case splits (Unit 2).** Give every original assertion a named successor in the same unit. Preserve setup, reached state, negative control, cleanup, journal reading, and family contribution with that assertion. The following names identify the required successors; Unit 2 records the assertion-to-successor map before removing a source case [Veneer, proposal § 4; ROADMAP H8].

| Source case | Named successors and preserved assertions | Evidence [Veneer] |
|---|---|---|
| Descendant arrival | `Descendant arrival <id> keeps native body focus and closed ownership`, for `overview-title`, `example-modal`, and `board-editor`. Keep body focus, heading semantics/visibility, fragment/title/current location, mode, Board-ready or closed-overlay/refusal assertions, scroll clearance, accessibility/focus journal, and the two framing assertions. Assign shell Overview, reference Live components, and example Board respectively; keep each state's frame and viewport choice. | `integration.test.ts:4354-4445` |
| RF1 | `RF1 <section> reaches its option figures` for `dropdowns`, `offcanvas`, `carousel`, `modal`, `tooltips`, and `popovers`; `RF1 overlay-focus restores, holds, and traps focus`; `RF1 <section> reads its current mark` for `navs-tabs`, `pagination`, `navbar`, and `list-group`. Keep menu persistence and Escape, static-panel focus/close, last-carousel-stage stop, modal focus preservation/close, tooltip uniqueness, popover toggle, focus return, persistent-popover keyboard hold/Escape, trap cycling/Escape, and every figure assertion/placement. | `integration.test.ts:4725-4910` |
| Mobile actions | `Mobile actions <id> stays reachable` for every original navigation row; `Article reaches its comparison`; `Workspace expands and reduces its editor`; `Dispatch reaches Shipments`; `Mail composes with one focus ring and cancels`. Keep fragment and overflow checks/journal for Settings, Dispatch, Mail, Files, Workspace, Accounts, and Article; Article's Timeline navigation/frame; Workspace's row counts and expanded states; Dispatch's tab and row header; Mail's keyboard focus, absent outline, field ring, frame, Cancel, and Send refusal. Use each destination's owner. | `integration.test.ts:487-563` |
| Shell geometry | `<destination> arrival keeps its intro and window geometry`, for Mail, Dispatch, Accounts, Sign in, Files, Workspace, Launch, and Article. Keep the original desktop bounds and all-variant readings/arrival frames with the destination owner. Keep `shell-geometry-<variant>.json` as the aggregate of the rows actually visited, without claiming skipped rows. | `integration.test.ts:1587-1625` |
| One Half sweep | `One Half <id> keeps its destination and contrast`, per declared `PACKED` row; `Themes restores Bootstrap and detects insufficient contrast`, capture-free. Keep each destination's heading, exactly-one-screen assertion, pack and background readings, subject membership, every contrast reading, lowest-reading journal, and frame. Keep pack-on/off mode independence, both-mode negative color controls, the accepted/refused contrast fixture and cleanup in the Themes successor. Preserve the existing sole Dispatch placement rather than adding a second one. | `integration.test.ts:8707-8812`; original `:8415-8514` |
| `styles2` | `styles2 <section> reaches its specimen` for `flush-controls`, `native-disclosures`, `native-meters`, `sequence-marks`, `keyboard-hints`, and `pending-paint`. Keep every registry lookup and visible-region assertion; keep Route name keyboard focus/frame with Flush controls, and the collection/delivery replacement, absence, keyboard, and open frame with Details. | `integration.test.ts:649-700` |

  A case remaining across owners is not a reference-only or section-only proof. Before admitting a selector, refuse a selected case whose declared capture states escape it; split any remaining multi-owner capture population by the same assertion-preservation rule. A group interaction owns its group and no section tag; the shell's navigation interactions remain shell-owned [Veneer, proposal §§ 4, 8]. In particular, preserve `clears the destination search and reaches the chronological follow specimen` as `Clear button empties destination suggestions` and `Log tail follows, holds earlier content, and jumps to newest`; preserve its clear/focus/empty-list claims and its stream completion, scroll retention, Jump refusal/focus, and states respectively (`integration.test.ts:565-647`) [Veneer].
- **Group rung.** Run once when the group's last section closes. Run the group's owner-selected cases, assert that they place exactly the union of their declared states, and prove the group's cross-section interactions. Do not run a whole-registry census at this rung. The registry census belongs to the complete reference milestone [Veneer, proposal § 4; digest `tests-group-rung-census`].
- **Named shell exception: destination projections.** Whenever a destination is added or moved, update and run J1's Contents group string, the group-list assertion at `tests/app/browser/constants.test.ts:81`, and the reference index cards. Include the relevant `shell:contents`, `shell:go-to`, and `shell:reference` cases and the registry/navigation proofs in `constants.test.ts` and `factories.test.ts`. Schedule these as explicit separate selections beside the destination work; never append shell to a section command. This exception applies at regrouping and the closing group rung when its trigger occurred; parked shell frames otherwise remain stale until their resumption [Veneer, proposal § 2; digest `tests-shell-parked-projections`; `integration.test.ts:6192`; `app/browser/factories.ts:1795`].
- **Closing proof, scoped to what ran** (`:9085-9142`; read at `:9378` on 2026-10-19):
  - Walk `task.file` through `collectCaptureCases`, retaining every declaration even when selection changed its mode to `skip`. Vitest applies name/tag filters to collected task modes [installed, `chunk-artifact.js:924-972`, `:2494-2497`].
  - **Always-on, in every run:**
    - the expansion is unique (today's `:9088-9091`);
    - the union of every case's `meta.states` equals `STATES`, plus the drawer state at 390;
    - the declarations are pairwise disjoint. This is a static duplicate refusal that a scoped run cannot hide;
    - every state resolves to exactly one part;
    - every behavioral case has one valid registry owner, with the derived owner tags; every capture declaration agrees with that owner; the provided `tags` equal both derived namespaces [Veneer, proposal §§ 4, 8];
    - a registered state with no declaring case fails by name, even if its owner was not selected. The rule 23 failing control removes its sole declaration while keeping it registered [Veneer, ROADMAP rule 23; digest `tests-rule23-refusal-omitted`];
    - the controls at `:9095-9100` stay; in a scoped run apply them to a registry fixture so absence from the selected union cannot make the control vacuous [Veneer, original control intent; `integration.test.ts:9388-9394`].
  - **Complete run:** today's assertions unchanged. `placed` equals `STATES` (+ drawer), placements equal `STATES` when capturing and are empty otherwise, written names and the variant's disk listing equal the expansion when capturing, and `proven` equals `FAMILIES`. It writes `tmp/journey/<variant>.txt`. Call a run complete only when every behavioral case, including capture-free cases, ran successfully; selecting all capture cases alone must not claim whole-suite acceptance [Veneer, proposal § 8; `integration.test.ts:9378-9447`].
  - **Scoped run:**
    - `placed`, `PORTFOLIO.placements` (when capturing), and the written names equal the union of the ran cases' states, except the explicitly requested state projection described in item 4;
    - the variant's disk listing is a superset of the written names and a subset of the full expansion, so no orphan file survives;
    - `proven` is a subset of `FAMILIES`.
    - It writes `tmp/journey/<variant>-scoped.txt`, which names the owner selector, parts, sections, cases, and requested state that ran, so the complete artifact is never overwritten by a partial one [Veneer, proposal § 8].
  - The proof case carries every defined tag, so any positive filter selects it. Give this infrastructure case `meta.states: []` so it obeys the capture-tag invariant; exclude it from work counts, behavioral ownership uniqueness, and completion detection. It places no frame. The runner adds its title to every `-t` pattern; `-t` alone cannot bypass a mismatching tag filter [Veneer; installed, `chunk-artifact.js:963-972`]. A selected workload with no non-proof case fails.
- **The capture-once guard stays.** `placeShowcaseCapture` keeps its per-portfolio refusal (`setupBrowser.ts:10074`, after merge). The disjointness proof adds the static form of that refusal.

### 4. Portfolio integrity

- **Directories (Unit 3).** Frames go to `tmp/captures/states/<scope>/<state>--<variant>.png`, inside the `tmp/captures/` home (`orchestration.md:113`).
  - `createScopedPortfolio` [Veneer, `setupBrowser.ts`] composes one installed `createPortfolio` per scope and routes `place` by `resolveCapturePart`. That is a composition, not a rename. Call sites keep passing `PORTFOLIO`.
  - The drawer portfolio writes under `shell/`.
  - `showcaseFiles` (`vite.journey.config.ts:41-45`) lists `<scope>/<name>`.
- **Single-state capture (Unit 3).** Keep the declaring case's full `meta.states` and every behavioral assertion; `--state` narrows the emitted frames, not the proof of the flow. The suite's `placed` set still equals the ran cases' full declaration union. The scoped portfolio routes only the requested state to an enabled installed portfolio; its `placements`, `paths`, written-name check, and run-record entries equal that singleton projection. Do not stamp any other frame. Without `--state`, these sets equal the full selected union as before [Veneer, proposal § 8; installed `PortfolioInterface.place` and `PortfolioOptions.enabled`, `node_modules/@orkestrel/test/dist/src/browser/index.d.ts:1927-1969`; implementation `index.js:3629-3658`].
  - Pass the validated state request as serializable provided data, not through a second capture environment variable. The runner writes a temporary request under `tmp/units/`; the birth-owned wrapper reads it, provides its state, and the runner removes its own request after the child exits. A plain whole-suite invocation has no request. Refuse a stale or mismatched request rather than inheriting it, and serialize runner use on this host. Do not modify root environment loading or add `it.runIf` selection [Veneer; installed file I/O: `node_modules/@types/node/fs.d.ts:3267-3275`, `:3395`; existing provide seam: `configs/app/vite.journey.config.ts:35`; scaffold `workspace.md` § Configuration authority].
- **Run record.** The closing proof writes `tmp/captures/states/runs/<variant>.json` through the installed `commands.writeFile`. One file per variant means no concurrent writers. Record the command, owner selector, and optional state beside the entries, and distinguish whole-suite completeness from complete reference coverage [Veneer, proposal § 8]. It holds `{ variant, time, complete, entries: [{ file, state, scope, part, section?, case, duration, own: [paths], shared: [globs] }] }`. `case` and `duration` come from the task tree.
- **Manifest.** The capture runner is the single writer, after a successful Vitest process exits. Never stamp a failed or bailed stage, or let a journey run stamp frames. Validate the record against this invocation's selector and variant before merging it [Veneer, proposal § 8; original single-writer boundary]. It stamps each entry into `tmp/captures/states/manifest.json`, keyed `<scope>/<state>--<variant>.png`:
  - `time`, `commit` (`git rev-parse HEAD`), and `dirty` (`git status --porcelain` paths);
  - `own` (`{ path: sha256 }`) and `shared` (one sha256 over the expanded globs, sorted);
  - `case` and `duration`, plus registry-derived ownership, so regrouping and selection read the same identity [Veneer, proposal §§ 2, 8].
- **Staleness** (`tmp/units/stale.ts`, Unit 3). For every frame in the judged scopes it reports one of:
  - `current`: all digests equal the tree;
  - `stale-own`: an own source changed, reported per part;
  - `stale-shared`: a shared source changed;
  - `unstamped`: the png is newer than its entry, or has no entry, as when captured outside the runner;
  - `orphan`: the state is not in the last complete run's registry.

  It exits non-zero on any non-current frame in the requested selection, and on any required frame missing from that selection. Resolve scope, group, section, part, variant, and optional state before checking; a one-state request checks that state, while a sitting checks all frames it judges. Add missing, duplicate, and orphan controls beside the existing stale/unstamped controls [Veneer, proposal § 8; ROADMAP S5]. `tmp/units/preflight.ts` and `contact-sheets.ts` read the scope directories. Digests rather than commit diffs decide currency, because they work on a dirty tree. The commit is kept as provenance.
- **Changes to the test code** (the journey file and the setup modules) are reported as a warning listing the cases whose code changed since the capture commit, not as stale. Counting them as shared would mark the whole matrix stale on every journey edit.
- **Scaffold amendment needed.** `captures.md:120-122` ("Regenerate the whole matrix … Never judge a round against a portfolio that is part old and part new") binds until Unit 4 lands. Until then, scoped captures serve iteration and preflight only, and a verdict round still uses a whole-matrix capture. The replacement text is in § Scaffold changes.

### 5. Fail first and fast

Both commands run the selected population in the same stages. The default starts with `light-390` alone, then runs `dark-390`, `light-1280`, and `dark-1280` together in one process. The concurrent stage has no second variant in time [Veneer, proposal §§ 4, 8; digest `tests-variant-order-settlement`; installed concurrency: `cli-api.CnMVyzaz.js:2464-2473`]. Capture narrow output first and inspect it before desktop [scaffold, `.agents/skills/enterprise-bootstrap/references/responsive-layout.md:227`].

1. **S1:** `light-390` alone, with the selector's positive owner expression (and capture intersection for `capture`), and `--bail=1`. A requested state adds the declaring case's escaped exact name and proof title to `-t` from Unit 3.
2. **S2:** after S1 is green, the other selected variants in one process, with exactly the same selector and `--bail=1`. For a capture review, inspect the narrow result before advancing to desktop; the explicit `--variant light-390` invocation supplies that stopping point.
3. **No widening stage.** Remove the former S3 complement-of-part run. Neither command widens beyond its selector: a section stays that section, a group stays that group, and `all` must be explicit [Veneer, proposal § 8].

Details [Veneer, proposal § 8]:
- `--variant <name>` restricts the default set. If `light-390` is selected it runs alone first; the remaining selected variants share the next process. If it is not selected, run only the explicitly selected variants, in one process. Never add a variant the caller did not select.
- Stop at the first non-zero exit. Run one Vitest process at a time on this host. Refuse a bare or empty selection before treating a proof-only run as success.
- Each stage writes `tmp/units/<command>-<stage>.log` and a JSON-reporter file for per-case durations; only successful capture stages stamp the manifest from Unit 3. One runner invocation may contain two Vitest processes in sequence. It is not a single-process portfolio [Veneer, digest `tests-one-run-contradiction`].
- A failure or rerun does not confer currency on earlier frames. The manifest/digests and preflight decide what can be judged after Unit 4; before then scoped frames remain iteration evidence under T4 [Veneer, ROADMAP T4; scaffold `captures.md:120-122`].
- The group rung is a separately named selection at group closure, not an automatic tail of each section command. The named destination-projections shell exception is separate as well [Veneer, proposal §§ 2, 4, 8].
- Keep the section ladder: instrument and mirrored file, sheet build before browser style assertions, touched project and its declared check, section behavior at `light-390`, narrow capture, remaining captures, and group closure. Add a 320 or 390 proof wherever a section claims narrow behavior. A stock checkpoint uses rungs 1, 3, 4, and 5 of proposal § 4 and adds the touched-project rung if promoted to a sitting; the scaffold size gate still governs the work performed [Veneer, proposal §§ 4, 8; digest `tests-work-loop-rungs-dropped`; scaffold `AGENTS.md` § Work loop].

**Where the runner lives.** Keep the two entry points in `tmp/units/journey.ts` and `tmp/units/capture.ts` until Unit 4, over one shared implementation [Veneer, proposal § 8]. Veneer has no permanent home for a Node executable:
- `scripts/` holds Cloud hooks only (`node_modules/@orkestrel/scaffold/dist/host/claude/AGENTS.md` § Wiring);
- `src/bin` is published;
- `tests/` holds proofs and setup modules;
- `tools/artifacts/` is build inspection (`workspace.md` § Tooling).

From S7, the permanent entry points are scaffold skill scripts `.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`. Run them through Veneer's `journey` and `capture` package scripts, each invoking `node node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-journey/scripts/<command>.js`. Put shared script implementation in scaffold's prescribed shared helpers module, with its mirrored proof; do not duplicate the runner in the two entry points [scaffold, `.claude/rules/documentation.md` § Workflow skills]. The runner is generic: variants, tags, and run records are all data it reads.

### 6. Concurrency

- Within S2, the requested `journey:<variant>` projects run in one Vitest process. S1 has already exited; no two Vitest processes overlap on this host [Veneer, proposal § 8]. Projects in one group run concurrently (`cli-api.CnMVyzaz.js:2464-2473`), and `groupOrder` is `Math.floor(index / 4) + 1` (`vite.journey.config.ts:48`).
- Keep the bound at four Chromium instances. A fifth variant would wait in group 2. Each project already has one worker (`fileParallelism: false`, `vite.config.ts:333`).
- Write separation:
  - frames, `tmp/journey/*` files, and run records are all named by variant;
  - the manifest is written only by the runner after exit;
  - no port is fixed.
- `--bail=1` cancels the sibling projects at the first red.
- Recorded gain: about 31 to 33 min wall clock for four variants in one process, against about 85 to 97 min one after another (terrain § 4). This historical reading does not measure the amended one-plus-three order; Unit 1 measures that order [Veneer, proposal § 8]. Size the case budgets from contended runs (`tests.md:178`).

### 7. Change to state (after Unit 4)

`capture --changed [base]` takes `git diff --name-only base...HEAD` together with the working-tree paths, and maps each file through the manifest:

| Changed file | Maps to |
|---|---|
| in an entry's `own` | that part |
| in `tests/app/browser/integration.test.ts` | the cases whose line range overlaps a `git diff -U0` hunk. Ranges run from each case's recorded start line (`includeTaskLocation`, installed) to the next case's start line. No source parser is needed. |
| matches a shared glob, or is a setup module | **fallback:** every part |
| anything else (guides, `src/server`, docs) | no capture |

The selected parts run narrowest first, without any complement-of-part widening: each part's S1 in ascending recorded duration, then S2 across them, stopping at the first red. A later refinement narrows sheet changes by recording `readCensus` tokens per frame in the run record (installed). Mapping a partial to its classes stays a fallback until the browser can read that from the built sheet.

## Units

All units are sequential. Unit 1 starts after capture-once and prices-journey merge into main, because they edit the same files. The accepted regroup lands at ROADMAP S2 before the tags are defined. Unit 1 is S3, Unit 2 is S4, Unit 3 is S5, and Unit 4 is S7. Keep each green checkpoint; proposal § 8 overrides its earlier § 6 numbering. Open decision 2 supplies no remaining gate [Veneer, proposal §§ 7–8; digest `law-s3-s4-merge-breaks-user-ruling`].

### Unit 1: `scoped-select` (`opus`, effort high). Both commands, owner tags, declarations, and the scoped proof, proven on pages. ROADMAP S3.

**Owned files:**
- `tests/setupBrowser.ts`: `SHELL_PARTS`, the exceptions table, `PACKED` (moved, with explicit reference picks), `resolveCapturePart`, `captureOptions`, `collectCaptureCases`, registry-owner derivation, and the `TaskMeta`/`ProvidedContext` augmentation;
- `tests/setupBrowser.test.ts`: proofs of those helpers;
- `tests/app/browser/integration.test.ts`: owner options on every case in every scope, `meta.states` on every placing case, the per-case check, the scoped closing proof, and the always-on proofs;
- `configs/app/vite.journey.config.ts`: both namespaces in the static tag definitions and `provide.tags`;
- `tmp/units/journey.ts` and `tmp/units/capture.ts`, with their shared runner: positive scope/part/section selection, `--variant`, the bare/unknown/empty refusals, and S1/S2 with no widening.

These additions implement proposal § 8 [Veneer]; installed seams are item 2's tag/filter citations.

**Failing-first proofs:**
1. `--project journey:light-390 --tags-filter owner:pages:mail` is refused before the wrapper defines tags ("does't define any tags", `chunk-artifact.js:1217`). After the change, only Mail-owned cases and the proof run. Control: `owner:pages:launch` runs a disjoint set. Capture's `owner:pages:mail && pages:mail` selects the declaring subset; a capture-free Mail refusal remains in journey and out of capture [Veneer, proposal § 8].
2. `-t "reads, archives, undoes, filters, and composes Mail|places every registered state"` is red today at the `placed` equality (`:9093`) and green after scoping.
3. The meta-coverage proof is red before the annotations and green after. Mutations: remove one state's sole declaration while keeping it in `STATES` (rule 23), then declare one state in two cases. Each must redden by name, even when its owner is outside the selection. Remove one owner tag or one wrapper definition to redden the owner derivation proof [Veneer, proposal §§ 4, 8; digest `tests-rule23-refusal-omitted`].
4. `resolveCapturePart` is red for `remote-loading` before the exceptions table exists. Control: `nothing-here` throws.
5. Per-case check: a case placing an undeclared state reddens that case. A capture tag without `meta.states`, invalid or duplicate owner, or capture state outside its owner must fail [Veneer, proposal § 4].
6. The full `journey:light-390` run without capture stays green. Mutation: drop one `placed.add` and the equality reddens, as it does today.
7. Bare invocation, unknown selector, unknown variant, and empty work selection each fail. Keep the global proof selected in the empty control to prove that it cannot conceal the empty workload. An inherited `CAPTURE=1` still writes no frames through `journey` [Veneer, proposal § 8].
8. Until Unit 2 splits an escaping case, refuse the narrow selector instead of writing outside it or calling the run reference-only. This transition never weakens the no-widening boundary [Veneer, proposal §§ 4, 8].

**Acceptance, narrowest first:**
1. `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`; oxlint `--deny-warnings` and oxfmt `--check` on the changed files.
2. `npx vitest run --config vite.config.ts --project setup:browser tests/setupBrowser.test.ts`
3. The journey file at `journey:light-390` with `owner:pages:mail`, capture off, then with `owner:pages:mail && pages:mail` and `CAPTURE=1`. With capture on, only the ran cases' frames change mtime.
4. `node tmp/units/journey.ts pages:mail`, then `node tmp/units/capture.ts pages:mail`; record the refusal of a pre-split escaping case rather than claiming exact Mail selection while it remains. Prove the smallest existing Mail case first with its exact title; Unit 2 closes the full selector's split dependency [Veneer, proposal § 4; source mixed cases in item 3].
5. `npm run test:config`
6. The full `journey:light-390` without capture, with `--reporter=json --outputFile=tmp/journey/timing-light-390.json`.

**Must report:** every per-case duration of that full run, priced per part and for the capture-free cases; boot cost, read from the shortest `buildJourney` case (`:9076`); `pages:mail` S1 with capture off against on; and the journey/capture S1 and S2 wall clocks. Bring boot cost to the user before any group fallback (T8); do not turn a measured threshold into a rule [Veneer, `ROADMAP.md:148`, S3; scaffold `writing.md` § Instruction files].

### Unit 2: `scoped-split` (`builder`, Codex mapping at dispatch). Splits J3, One Half, and the mixed cases. ROADMAP S4.

**Owned files:** `tests/app/browser/integration.test.ts` (every split and named successor in item 3, the `reference-composition` case, group accumulation, and census coverage in the closing proof); `tests/setupBrowser.ts` and its proof where the owner tables or shared registration inputs change; `tmp/units/journey.ts` and `tmp/units/capture.ts`. Use the shell-projection exception for any destination move; its unit tests remain in their existing homes [Veneer, proposal §§ 2, 4, 8].

**Failing-first proofs:**
1. `--tags-filter owner:reference:forms:select -t "J3 browses Select through the contents"` matches no section-owned case before the split and exactly one afterward.
2. `--tags-filter "owner:examples:board && examples:board"` selects only Board-owned capture cases after the split; the old mixed One Half sweep is refused before it can write other owners. Measure the per-destination pack case against the old 300 s sweep budget.
3. Census mutation: remove one section's case. The closing proof reddens in a complete reference run; a group run never claims the global census.
4. For each source row in item 3, omit a load-bearing act in a named successor and record its failed assertion, restore it, and record green. Reconcile the assertion-to-successor map with no lost assertion or duplicate placement. Prove section behavior includes its capture-free refusals, statechart, keyboard, and cleanup cases [Veneer, proposal § 4; scaffold journey skill § Mutate each assertion class].

**Acceptance:**
1. A single reference section, then `reference:forms`, at `light-390`, through journey and capture;
2. `pages:mail` through both commands with no escaping frame, then the named shell selection at `light-390`;
3. the full `light-390` and `dark-390` journeys without capture, one process each, in sequence. Preserve the full census and family proof.

**Must report:**
- per-section case durations against the old sweep (342.35 s for 81 sections, `:7253`);
- the reference-scope wall clock across four variants;
- the per-destination One Half durations;
- per-case boot cost multiplied by the actual registered section-case population, with the original 110-case estimate retained as historical context [Veneer, proposal §§ 2, 7].

Keep J3 per section. Bring measured boot cost to the user before any split by group; do not automatically fall back at 3 s [Veneer, ROADMAP T8 and S3].

### Unit 3: `scoped-integrity` (`builder`, Codex mapping at dispatch). Adds directories, run records, the manifest, and staleness. ROADMAP S5.

**Owned files:**
- `tests/setupBrowser.ts` and its proof: `createScopedPortfolio`, `EXAMPLE_SOURCES`, `CAPTURE_SHARED`, `resolveCaptureSources`, and the state-output projection;
- `tests/app/browser/integration.test.ts`: the facade, the drawer under `shell/`, and the run record;
- `configs/app/vite.journey.config.ts`: scoped `showcaseFiles` and the validated state-request provide;
- `tmp/units/capture.ts` and the shared runner: stamping and `--state` resolution through the manifest, with selector ownership checks; section selection stays on owner tags;
- `tmp/units/stale.ts` with `tmp/probes/stale.test.ts`;
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts`: scope directories;
- `guides/veneer.md` § the capture table (`:6804-6839`): scopes, directories, both commands, the manifest, and the capture-row proof ROADMAP rule 22 assigns here [Veneer, ROADMAP S5].

**Failing-first proofs:**
1. Facade routing in `setupBrowser.test.ts` is red before the facade exists.
2. The stale probe on a scratch manifest: current, then one source edited gives `stale-own`, then the shared population edited gives `stale-shared`. Control: an untouched fixture reads current. An extra png reads `unstamped`.
3. Missing required frame, duplicate ownership/record, orphan frame, unknown state, state outside the selector, and missing/stale case lookup each fail. A single-state capture preserves its case's behavioral and per-case placement assertions while writing and stamping only that state. A failed stage stamps nothing [Veneer, proposal §§ 4, 8; ROADMAP S5].
4. Omit a capture-table row to redden rule 22's guide parity proof [Veneer, ROADMAP S5].

**Acceptance:**
1. `node tmp/units/capture.ts pages:mail` writes under `tmp/captures/states/pages/`.
2. The manifest is stamped with registry ownership.
3. `node tmp/units/stale.ts pages:mail` reports Mail current; preserve `pages` as the broader scope form.
4. `npm run test:probe` on the stale probe.
5. `test:guides`.
6. `capture pages:mail --state mail-screen` writes only the named state; `journey pages:mail` writes and stamps no frame [Veneer, proposal § 8].

**Must report:** stamping and stale-check wall times, and the manifest size after one full capture. A full capture for this measurement needs an explicitly named all-scope run under T1; do not make a scoped command widen to obtain it [Veneer, proposal § 8].

### Unit 4: `scoped-scaffold` (`opus`, effort high). Scaffold changes, in the scaffold checkout. ROADMAP S7.

This unit coordinates through scaffold's `PARALLEL.md` and never commits on another session's branch. U4 settles open decision 2; remove its gate. Land this unit before any sitting or checkpoint rules on scoped frames. Until then T4 permits scoped frames for iteration/preflight only [Veneer, proposal §§ 7–8; digest `tests-t4-sitting-ruling`].

**Owned (scaffold):**
- `.agents/skills/orkestrel-journey/scripts/journey.ts`, `capture.ts`, and `stale.ts`, with proofs `tests/agents/skills/orkestrel-journey/scripts/{journey,capture,stale}.test.ts`;
- the runner's shared declarations in `.agents/skills/orkestrel-dispatch/scripts/helpers.ts`, with its mirrored proof [scaffold, `documentation.md` § Workflow skills];
- `.agents/skills/orkestrel-journey/SKILL.md` and `references/captures.md`;
- `.agents/skills/orkestrel-polish/references/capture-harness.md`.

**Then in Veneer:** the `journey` and `capture` scripts in `package.json`, and retirement of the superseded temporary journey/capture/stale implementations and their shared runner. Keep `test:journey` as the whole-suite gate [Veneer, proposal § 8].

**Failing-first proofs:** the policy sweep refuses a script with no mirrored proof (`tests.md:15`), and each script proof drives the script against a scratch fixture. Cover both commands, selection/refusals, environment isolation, stage order, no widening, state projection, and successful-stage-only stamping [Veneer, proposal § 8; scaffold `documentation.md` § Workflow skills].

**Acceptance:**
1. Scaffold: the three script proofs and shared proof, then `test:policy` and `test:guides`.
2. Veneer, after release and install: `npm run journey -- pages:mail` and `npm run capture -- pages:mail`.
3. `scaffold repair` keeps both package scripts.
4. Queue scaffold's Vitest work behind any live Vitest process on this host [Veneer, ROADMAP T1; digest `tests-c7-concurrent-vitest`].

**Must report:** runner overhead against bare Vitest.

## Scaffold changes

1. **`references/captures.md:120-122`.** Replace the whole-matrix rule with: "Judge only frames the capture manifest records as current: every source digest the frame recorded equals the tree's. Recapture what the staleness report names before the round. A portfolio assembled from several runs may be judged when every judged frame is current."
2. **`references/captures.md` § The registry and § The proofs the suite owes (`:52-103`).**
   - Each case carries registry-derived owner tags. Each placing case also declares its states in `meta.states`, and its capture scope and part tags derive from them. Keep capture tags off behavior-only cases [Veneer, proposal § 8].
   - Placement and disk membership equal the registry when every case ran. Otherwise they equal the union of the states the ran cases declare; an explicit state request projects only the written frames, retaining the full behavioral placement proof. Disk holds no orphan [Veneer, item 4].
   - Add an always-on proof that the declarations cover the registry and are disjoint, that the owner/capture tag definitions match the registry, and that a registered state declared nowhere fails (rule 23).
   - Frames live in per-scope directories.
   - Run the group union and cross-section interactions at group closure, and the whole-registry census only on complete reference coverage [Veneer, proposal § 4; digest `tests-group-rung-census`].
3. **`SKILL.md:95-105`.** Add both commands, their explicit selector grammar, `--variant`, `capture --state`, positive owner/capture filters, bare/unknown/empty refusals, and narrow-first S1/S2 order without widening. Name the interim and installed script homes; retain `test:journey` as the whole-suite gate. The one-variant-per-run rule is kept: each project still renders one variant [Veneer, proposal § 8; scaffold `SKILL.md` § Read the variant once].
4. **`orkestrel-polish/references/capture-harness.md:71-72`.** A round records the manifest snapshot it judged beside its verdicts, and judges only current frames. Apply this after both the manifest and amendment land, including sittings and checkpoints [Veneer, T4; digest `tests-t4-sitting-ruling`].
5. **The `journey`, `capture`, and `stale` skill scripts with their proofs** (Unit 4). Keep one shared runner [Veneer, proposal § 8; scaffold `documentation.md` § Workflow skills].

No change is needed to `vite.config.ts` or `appJourney`: `CAPTURE` stays `'1'`. Journey files per scope are not needed.

## Measurements

**Supplied (terrain):**
- Four variants in one process: 1828.93 to 1995.47 s wall clock, against a test-time sum of 5074.06 to 5813.03 s.
- About 1300 s per variant without capture (`recapture.ts:5`).
- The old 81-section J3 sweep: 342.35 s at 390 (`:7253`).
- Ten statechart families: about 220.6 s (`light-1280.txt:8008-8026`).
- The census and reachability cases have only timeouts recorded (300 s at `:8413`; 120 s each at `:7963`), no measured durations.

**Missing, which Unit 1 must take:**
- the duration of every case in one full variant, which prices each part and the capture-free cases;
- the `buildJourney` boot cost;
- the capture overhead per state, from `pages:mail` with capture on against off;
- the journey and capture S1/S2 wall clocks for the narrow-first order; the removed widening stage has no measurement [Veneer, proposal § 8].

**Units 2 to 4:** as each unit's § Must report lists.

## Risks

- **Vitest tags are recent (4.1).** Per-project `test.tags` with a global `--tags-filter` in browser mode is unproven here. Unit 1's proof 1 tests it first. If it fails, the definitions move to the wrapper's root `test`.
- **The prefix rule can misplace a future state** named for one destination but framing another. The exceptions table is the only defence; review must catch it.
- **The shared digest is coarse.** `constants.ts`, `factories.ts`, and `src/**` are shared, so most product changes mark the whole matrix stale. That is true but expensive, until item 7 refines it.
- **Cross-part cases prevent exact selection until split.** Refuse an escaping population before writing frames; Unit 2 closes each named successor and its assertions. Do not call a mixed population reference-only or let a section capture write another owner's frames [Veneer, proposal §§ 4, 8].
- **Variant-conditional `meta.states` lists** must track every width guard. The per-case `afterEach` check catches drift per variant.
- **Before Unit 4, a scoped capture must not reach a verdict round.** The whole-matrix rule binds until the amendment lands.
- **A plain `CAPTURE=1 npm run test:journey`** leaves its frames `unstamped` until the runner stamps them.
- **Removing the J3 group-accumulation and census claims from J3** depends on their replacement cases landing in the same unit.
- **Four Chromium instances in one process** need budgets sized from contended runs. The J3 per-case caps must be re-sized from Unit 2's readings.

## User rulings

1. **Reference sections:** J3 is one case per section. Measure boot cost and bring it to the user before any split by group; no automatic timing fallback [Veneer, ROADMAP T8 and S3].
2. **Shared changes:** a change to shared product sources (`src/**`, the app's `constants.ts`, `factories.ts`, `Showcase.ts`) marks every frame stale. Item 7 may narrow the change-to-state map later [Veneer, accepted ruling 2; ROADMAP T3].
3. **Verdict rounds:** after the manifest and scaffold amendment land, an assembled portfolio may be judged when every judged frame is current. Before Unit 4, scoped frames serve iteration only [Veneer, accepted ruling 3; ROADMAP T4].
4. **Entry points and scope:** U4 settles open decision 2. Use separate `journey` and `capture` commands over one runner, explicit selectors, owner tags on every case, and no widening. The later § 8 additions govern over the earlier plan text [Veneer, proposal §§ 7–8].
5. **Reference destinations and reviews:** add `avatars`, keep Timeline in `sequence-marks`, and retain the 14-group registry. Every section receives its own review; § 8's 70 sittings and 43 checkpoints replace § 7's all-full-sittings reading. Neither review weight bypasses T4 [Veneer, proposal §§ 2, 7–8].
