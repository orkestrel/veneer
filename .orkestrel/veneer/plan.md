# Veneer campaign

This file holds the live plan for `@orkestrel/veneer`: the goal, the state, the open decisions, the deferred triggers, and the open chunks of the sequence. `.orkestrel/veneer/README.md` holds the folder map, the read order, and the id law.

## Goal

The user asked on 2026-10-12 for a showcase on Bootstrap and Veneer classes alone, built as working examples, the Harborline pages, and the complete Bootstrap reference. Every need that stock classes cannot meet lands as a proven, registered, documented Veneer addition.

The campaign changes these repositories:

| Repository | URL |
| --- | --- |
| `@orkestrel/veneer` | https://github.com/orkestrel/veneer |
| `@orkestrel/scaffold` | https://github.com/orkestrel/scaffold |
| `@orkestrel/test` | https://github.com/orkestrel/test |
| `@orkestrel/guide` | https://github.com/orkestrel/guide |
| `@orkestrel/form` | https://github.com/orkestrel/form |
| `@orkestrel/table` | https://github.com/orkestrel/table |
| `@orkestrel/html` | https://github.com/orkestrel/html |
| `@orkestrel/workspace` | https://github.com/orkestrel/workspace |
| `@orkestrel/capture` | https://github.com/orkestrel/capture |

The visual round closes when S16's whole-matrix capture and re-verdict finish and a `verifier` run of the tree-wide gates passes on the tree they judged. S20's publication closes the campaign.

These scaffold skills govern each kind of unit the campaign dispatches:

| Unit kind | Skill |
| --- | --- |
| Adopting a scaffold release; the S20 publication | `orkestrel-publish` |
| Journeys, captures, and browser proofs | `orkestrel-journey` |
| The S16 whole-matrix verdict | `orkestrel-polish` |
| An independent review round | `orkestrel-falsify` |
| Every lane and every long command | `orkestrel-dispatch` and `orkestrel-parallel` |
| A map before a reading lane | `orkestrel-scout` |
| Engine and styles work at the S9 to S13 sittings | `orkestrel-harden` |
| Composition in the showcase | `enterprise-bootstrap`, with Veneer's `skills/enterprise-veneer/` |
| The campaign's close | `orkestrel-debrief` |

## State

- The engine foundation round closed 2026-10-23 at `4ce8c38`.
- S2 closed 2026-10-23 at `39fda8e`: the accepted reference organization. `GROUPS` in `app/browser/constants.ts` owns the tree and the section ids.
- S3 closed 2026-10-24 at `fce40fa`: the interim `journey` and `capture` commands, owner tags, state declarations, the per-runner selection request, the parking refusal, and the scoped closing proof.
- S4 closed 2026-10-25 at `ddf9a77`: one journey case per canonical owner, and `UNSPLIT_CASES` retired. J3 runs one case per section and keeps its `innerHeight / 3` arrival bound; S10 settles the guide's "upper quarter".
- S5 closed 2026-10-27 at `0f159cf`: scope directories, per-variant run records with per-invocation journey artifacts, the manifest, the integrity engine, the seven staleness classes, the preflight, and the refreshed browser registry.
- S7 closed 2026-10-29 at `6ebf9be`:
  - `@orkestrel/capture` 0.0.1 (`025a8e2`) runs the journeys and captures through Veneer's package scripts.
  - At the close, scaffold 0.0.112 (`0fa3cb06e`), Vitest 5.0.5, and TypeScript 7.0.2 were adopted; later visits moved them, and `package.json` holds the versions.
  - The S3 interim runner and its probes are retired (`6ebf9be`, `d5662bf`).
  - Both interrupt readings are recorded (`c8109ca`, capture).
- The S3–S7 debrief folded 2026-10-29; its canon shipped in scaffold 0.0.110 to 0.0.112.
- Rulings of 2026-10-28: the journeys keep the Playwright provider; `journey` and `capture` must be fast and must run a small part, one case or a small group of changes, the way the test ladder runs one file before its project.
- Speed rulings of 2026-10-28: `journey` runs every selected variant in one Vitest process with stop-at-first-red, and `capture` keeps its narrow-then-rest stages; a `--changed <ref>` selection lands only in a simple, robust form that maps changed files to owners through the registry's own sources, prints its plan, and refuses an unmappable or shared change with the exact commands to run instead, because the commands are levers for models that must never leave them guessing why something ran or did not; the reachability rows spread across all four variants, each row still at one 390 and one 1280 variant; the journey file split for several pages per variant is designed next and returns to the user before it is built.
- The workspace publishes its core, browser, Bootstrap, and styles faces. It selects no framework extension; consuming applications own their frameworks. The user removed S18 from the sequence on 2026-10-28.
- The release visit of 2026-11-08 and 2026-11-09 brought Veneer to scaffold 0.0.125:
  - `212f649` re-pinned the `@orkestrel` ranges, and `adc3b69` overwrote with scaffold 0.0.125.
  - `bc1325d` adopted the renamed exports (`@orkestrel/table`'s Grid family, `@orkestrel/contract`'s limits, `@orkestrel/test`'s `readControlValue`), moved every module-scope test helper into the root setup modules, and repaired five behaviors, each bisected against `d5662bf`.
  - `917a32f` took `test:app` and `test:journey` out of `test`, so both run on demand; it ran the journey's four variants as four Chromium instances in one process, and routed `test:src` and `test:app` through the duration-balanced runner `tests/fixtures/split.ts`.
  - `7c87464` waits for the popovers' shown events in place of a fixed delay.
- User rulings of 2026-11-08:
  - "veneer's test suite takes far too long. Find what makes it slow, and find the best way to prepare and run it so work does not wait on it, with every test still running and passing and no assertion changed."
  - "the application and journey suites are helper tests no release requires, and every suite must run as fast as the host allows, inside veneer alone."
  - "the runner lives in veneer only (no scaffold change, no release, no aspect-qualifier law, no Showcase split), and the journey file split waits for the 8-process experiment."
- User rulings of 2026-11-09: the Veneer session proceeds alone until 09:00 EST 2026-11-10; a `grok` lane absorbs, distills, and maps; a `planner` consultation reviews the plan and gives the final plan before any work starts; Veneer re-pins scaffold to its latest release and adopts it; the record carries every ruling it lacked; the scratch directory is swept of what no work needs; the work follows the scaffold canon strictly.
- The consultation of 2026-11-10 (`planner`, read-only):
  - Question: is the overnight plan sound, and what plan runs?
  - Recommendation: a baseline gate run before any change; the toolchain raise as its own commit, with Vite at `^8.3.7`; `test:app` and one journey case as adoption criteria, with no whole journey; every S6 unit small except the provenance proof, which is medium and lives in the `distribution` project; no falsify round at S6's close; the visit's deviations carried before the sweep; a push only from a head whose gates passed, after the user's go-ahead.
  - Evidence: the scaffold canon and the absorb distillates.
  - Next checks: the baseline, the probe of the objective implementation bench, `scaffold audit`'s dependency questions, and the adoption's journey smoke.
- The objective implementation bench read dark on 2026-11-10 (model access), so `opus` takes `astra` units, and `reviewer` runs with `model: sonnet` on a unit `opus` wrote.
- The baseline chain on `7c87464` passed on 2026-11-10: format, lint, type check, build, and `npm test`. The records commit of that date carries its walls.
- No capture registry has been published under `@orkestrel/capture`: count every frame stale (V3), and run `npm run registry` before the next capture use.
- Versions live in `package.json`, gate results in the commit that ran them, and sibling states in their repositories.
- The scratch directory was swept on 2026-11-10, and the development toolchain raise (`3681a81`) and the adoption of scaffold 0.0.128 and capture 0.0.5 (`3941865`) landed with their gates green. The capture `journey` command refuses until `npm run registry` rebuilds the browser registry, which predates the adoption; until then, run a journey check through bare Vitest with `--project` and `-t`.
- A push of `main` waits for the user's go-ahead.
- S6-A1 landed on 2026-11-10: the responsive `svh-BREAKPOINT-KEY` and `overflow-BREAKPOINT-VALUE` tables in guide § Viewport heights, proved in `tests/guides.test.ts`; the `class` rule's responsive tables are enforced.
- S6-A2 landed on 2026-11-10: the partial inventory is proved both ways in `tests/guides.test.ts`, and the `attribute` rule's parity over every name an engine writes and the sheet selects is proved in `tests/src/styles/index.test.ts`; that population is `data-vn-copied`, `data-vn-dragging`, `data-vn-insert`, `data-vn-over`, `data-vn-resizing`, and `data-vn-severity`, with `data-vn-splitter-vertical` held on the named allowlist until S10. The guide cites neither case yet; S6-E carries it.
- S6-C landed on 2026-11-10: the `focus-management` confirmation preview sends the sample draft for review, so its dialog destroys nothing (H10), with the `returnFocus` fallback and the `autofocus` safe action kept; its journey case refuses a destructive verb in the dialog. The guide sentence moves in S6-E.
- S6-D landed on 2026-11-10: `tests/distribution.test.ts` loads on TypeScript 7 again through the harness's `DISTRIBUTION_COMPILER`, so `test:distribution` and the `prepublishOnly` release gate run (45 passed, 4 skipped in both modes); the `registry provenance` cases prove that a clean registry install of `@orkestrel/test` and `@orkestrel/capture` supplies every capability the test toolchain imports and every `capture` subcommand the package scripts run; idea 232 is taken.
- S6-B1 landed on 2026-11-10: the heading census over every registered destination at 390 and 1280 with its named exceptions, the Tree reference lists' width, flow, and no nested scroller, English and native select popups, and no `alert`, `confirm`, or `prompt` call are proved. The Combobox and Tagger hosts hide their native selects by design (guide § Combobox field and § Tags input), so the select proof pins those five by id; they are Veneer engines for tasks Bootstrap leaves open, not an alternate Bootstrap select under B1. The guide states these behaviors in S6-E.
- S6-B2 landed on 2026-11-10: the pending-button paint and the busy spinner, Listbox anatomy on every presenting kind (Autocomplete, Combobox, the palette, and the Tagger) with the short-viewport rule shown at 574 against 580, Mail recipients and receipts, and the shell header's one row at 320, 360, 390, and 440 carry executed assertions. No page prints a date beside a native date field, so that site holds no assertion; S6-E aligns the guide sentences.
- S6-E landed on 2026-11-10: guide § Capture portfolio names the installed commands, the stamp transaction, run records, `--state`, and the seven stale classes, with the V4 limit; the focus-management sentence, the behaviors S6-B1 and S6-B2 proved, and the S6-A2 and S6-D proof citations are stated; the Settings and Launch workbench recipes match their guide contracts; the layer-ownership TSDoc names guide § Styles sheet and § Composition; every engine-named guide heading is kept against S2 by ruling (each names the engine it documents).
- Next: the night-close gates on the final head, then close S6 (§ S6).

## Open decisions

Act on none of these until the user rules. Keep each interim behavior until then.

The dart-sass report in `.orkestrel/veneer/ideas.md` § Engines and scope waits for the user's approval.

### Nested scroll

- Question: are deliberate desktop windows exempt from the rule that no scroll region sits inside another?
- Options: exempt, so a nested scroll region is a defect only where the viewport is narrower than `lg` and the desktop windows scroll their panes from `lg`; or not exempt, so a nested scroll region is a defect at every width.
- Interim: apply the narrower-than-`lg` rule.
- Scope: the reference Scrollspy regions and the Log tail, the examples, and the pages. The Log tail (`log-tail`, S11) keeps the interim rule and takes the ruling at the S12 `scrollspy` sitting; S15 applies the ruling to the examples, the pages, and the Log tail.
- Code state: the example and page windows scroll their panes from `lg`, and the Log tail scrolls at every width. `guides/veneer.md` § Working examples, § Harborline pages, and § Viewport heights hold the window classes.
- Decided at: the S12 `scrollspy` sitting.
- Provenance: the user's ruling of 2026-10-14 is "no scroll inside a scroll", which the interim reads as narrower than `lg`; no user ruling covers deliberate desktop windows.

### Selected Board card paint

- Question: does the selected Board card take the solid active paint that P6 requires?
- Options: Bootstrap's solid active fill; or `border-primary bg-primary-subtle` kept as an explicit Board exception to P6.
- Interim: keep `border-primary bg-primary-subtle`, as built in `app/browser/Board.ts`. The S16 re-verdict reports the rendered card and rules nothing.
- Decided at: S15.
- Provenance: the user's ruling of 2026-10-15 is "Solid by default and throughout" as the selection paint.

### Prices required marking

- Question: does a table header count as label text for the required-field convention?
- Options: `(required)` in each required header, as built; or one sentence that states the requirement one time beside the table.
- Interim: keep the header marks and the control names that read them.
- Decided at: S15.
- Provenance: the user's ruling of 2026-10-14 sets one required-field convention, `(required)` in the label text.

### Scrollspy repeated links

- Question: does one spied region mark every link whose hash names the section in view, so that a list group and nav pills share one region (gap 51)?
- Options: reaffirm the engine departure, where the Scrollspy engine marks every link in its target whose hash names the section and the `edges` option follows it, and record the departure in guide § Engine departures; build a separate opt-in projection with its own class, plugin, and proof; or keep one-link stock behavior.
- Interim: keep one-link stock behavior, with one region per navigation.
- Decided at: the S12 `scrollspy` sitting, before code.
- Provenance: no user ruling. `.orkestrel/veneer/designs/bootstrap.md` § Units states the definitions to settle before a multi-link build.

### Engine design points at S12

The engine design recommends each of these, and no user ruling is recorded for any of them (commit `0297636`; `.orkestrel/veneer/designs/bootstrap.md` § Units). The user confirms each at its sitting.

| Decision | Options | Interim (the engine design's recommendation) | Decided at |
| --- | --- | --- | --- |
| Keyboard boundary of the action menu (candidate C9, gap 76) | Route opted-in action-menu input to the Menu extension and keep the stock root mechanics; or require stock Dropdown to process every such key, which cannot give level-by-level `Escape` | Propose the explicit boundary; build no speculative generic router API in the foundation | `dropdowns` |
| Context-menu positioning (candidate C9, gap 76) | An authored element anchor under the existing Dropdown contract; or pointer-coordinate placement through a separately proven extension | Propose the element anchor first; long press stays deferred and no virtual-reference support is promised | `dropdowns` |
| Folded-node handling for tab overflow (candidate C10, gap 77) | Park inactive, unfocused originals outside the tablist after a reversible-parking proof; hide originals in place; or change Tab's candidate and key behavior | Prove reversible parking before accepting it; keep wrapping or scrolling if that proof fails | `navs-tabs` |
| Gap 45 timing | Keep the getter at the `offcanvas` sitting and Mail's adoption at S15; or move both earlier by an explicit scheduling decision | Keep the recorded sittings; move both only through an explicit scheduling decision | `offcanvas` |

### Journey file split

- **Question:** does the single journey file split into owner-based files, so a variant runs on two worker pages? If so, on what terms?
- **Options**, each its own ruling:
  1. Replace the recorded rejections "Split the journey file by scope" (`.orkestrel/veneer/designs/captures.md` § Selection, Rejected alternatives) and "Journey files per scope are not needed" (the former § Scaffold changes: `git show d9105fd:.orkestrel/veneer/designs/captures.md`). Speed is the reason; owner tags stay authoritative.
  2. Dispose of idea 107.
  3. Keep the four-Chromium bound, and replace its one-worker assumption with an eight-page bound.
  4. Approve project-wide completeness over a verified catalogue, with per-file fragments and one final aggregate per variant.
  5. On a cold or invalidated declaration index, either run an automatic collection-only preparation phase or refuse with an explicit refresh.
- **Interim:** one journey file; no split.
- **Scope:** large, and it spans three packages:
  - scaffold: `appJourney` collects a `journeys/**` subtree;
  - `@orkestrel/capture`: file identity, fragments, aggregation, and the declaration index;
  - Veneer: the split itself, per-file state, and the global proofs in aggregation.
- **Decided at:** the user, before any split unit opens. The smallest first step is a two-file timing comparison on one variant, with capture off and no record published.
- **Provenance:** the speed ruling of 2026-10-28, which asked for the design and its return before any build.
- **Ruling of 2026-11-08:** the split waits for the 8-process experiment, and the Showcase file stays whole (§ State). Since `917a32f`, each variant project runs its one file on its own Chromium instance, four at once in one process, so option 3's premise is four instances with one page each.
- **The 8-process experiment ran on 2026-11-09 at `7c87464`.** `test:app` beside `test:journey` in one host-lane slot, four runner processes beside four Chromium instances, passed full counts in 2033.75 s against a 2582 s sequence. It failed its keep criterion: the frozen-state specimen case at `light-390` took 72.7% of its 120 s budget, against 54.9% alone. The records commit of 2026-11-10 carries the readings. By the speed plan's terms, a passing run reopens the split as a design brief with `@orkestrel/capture`'s partition-record question, so the split stays deferred.
- **Waits on:** an 8-process run that meets the keep criterion, then the user's five rulings.

### Getter and plugin parity populations

- Question: does S6 take idea 41, deriving the getter and Bootstrap-plugin parity populations from source, now that its reopen trigger "S6 takes up guide drift" holds?
- Options: add it to S6's exit, which moves the chunk's exit criterion and needs the user (scaffold `.agents/orchestration.md` § Campaign: a re-baseline never moves the exit criterion); or keep it deferred under a later trigger.
- Interim: keep the fixture-based parity (`tests/fixtures/browser/consumer.json`, the type assertions, and the packed consumer), and leave S6's exit unchanged.
- Decided at: the user, before S6 closes.
- Provenance: idea 41's reopen trigger, and the consultation of 2026-11-10 (§ State).

### Record writers

- Question: does the `pin` rule's requirement to repair the record writers become scheduled work, or does the item close?
- Options: close the item, with the `pin` rule changed to match the ruling; or name the work, as follows. Before the next Bootstrap pin change, add and prove a writer for each of `tests/fixtures/bootstrap/oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`. None exists; commit `19fdc5b` names the last writer set.
- Interim: treat the missing writers as blocking the next Bootstrap pin change. The `pin` rule keeps the regeneration list.
- Decided at: the user rules before the next Bootstrap pin change.
- Provenance: no user ruling. The `pin` rule and the Bootstrap pin trigger name the writers and define none.

## Deferred triggers

- When the Bootstrap pin is about to change, settle the Record writers decision (§ Open decisions) first; the `pin` rule keeps the regeneration list.
- When a sheet first needs nested selector resolution, add and prove it in that change; `scanSheetRules` in `tests/setupStyles.ts` omits nested rules.
- When you upgrade `vite-plugin-singlefile`, revalidate its `micromatch` override; the root `README.md` holds the fact.
- When scaffold's showcase policy ships a replacement for the `micromatch` override and Veneer adopts it, remove the override.
- When scaffold releases, re-pin, run `scaffold repair`, and adopt.
- When `scaffold repair` raises a development tool range, take it as its own change, with the tree-wide format, lint, and conformance gates: the toolchain follows the latest stable releases, with every neighbor compatible (user ruling of 2026-10-28).
- When an `@orkestrel` release supplies the mechanism a gap names, re-pin, adopt it, and close the gap (the `upstream` rule).
- When a consumer needs tighter display-heading tracking, settle gap 15's API on rendered evidence.
- When the user authorizes a scope expansion, define the consumer and the acceptance contract before you build any item of the scope reservation:
  - dual range: a complete interval accessibility and validation contract;
  - date and time picker grids: locale and time-zone, validation, reset, and complete navigation contracts, with native inputs and `showPicker()` as the baseline;
  - ratings: named native values and keyboard semantics;
  - CSV export, the data-grid keyboard model, view transitions, and computed outputs: the consumer and the acceptance contract;
  - virtualization, including JavaScript virtual scrolling: prove rendered membership, set-size announcements, Table binding, Listbox, Drag, and find-in-page first.
- When a task proposes candidate C13, candidate C14, candidate C15, candidate C16, candidate C17, or candidate C18 as a baseline engine, keep it declined unless the reopen trigger in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts holds.
- When `pins.ts` (scaffold `.agents/skills/orkestrel-publish/scripts/pins.ts`) reports the synthetic `0.0.1` at the vendored `tests/setupPolicy.ts` row (unrelated to `@orkestrel/capture` 0.0.1), leave it; the row is not a self-pin.

## Sequence

Each chunk names its exit and its evidence. Run the chunks in heading order, and reach green on each before the next opens. When a chunk closes, remove it from this section; its evidence lives in the closing commit.

### S6: Enforcement and guide drift

Complete this chunk before S8.

**Exit.**

- Every guide sentence that names an interim `journey`, `capture`, `stale`, `preflight`, or `registry` command names the installed `@orkestrel/capture` command instead.

- Write guide § Capture portfolio's prose on the stamp transaction, run records, `capture --state`, and `stale` with all seven classes. Replace its S4-era "S5 owns capture-manifest" sentence with the V4 limit, and correct its class list. This prose moved from S5 by the user's ruling of 2026-10-27.
- Add the responsive `svh-BREAKPOINT-KEY` table and the `overflow-BREAKPOINT-VALUE` table to the guide under the `prose` rule, because the guide states both in prose. Then `tests/guides.test.ts` proves both tables (the `class` rule) and the guide § Styles sheet partial inventory both ways (the `partial` rule), each red under a planted omission.
- Add the parity proof of the `attribute` rule. Its scope is every `data-vn-*` name that an engine writes and a sheet selects: `data-vn-resizing` (written by `VeneerResizer` and `VeneerSplitter`, selected in `src/styles/surfaces/_resizer.scss`), and the Drag names `data-vn-dragging`, `data-vn-over`, and `data-vn-insert`. Register each in `ATTRIBUTE_NAMES` in `src/core/constants.ts`, and read it through the constant in the engine. Hold the splitter orientation attribute on a named allowlist until S10 changes it to `data-vn-vertical` (gap 53). Author markers that engines only read are outside the proof.
- Keep the parity proof over the `ATTRIBUTE_NAMES` tree.
- A heading-boundary proof reads the rendered `h1` population of every destination, with the outer task heading, the Dispatch and Accounts page headers, and the Typography display-heading figure as named exceptions, beside a planted extra `h1`.
- The registry provenance proof of the `provenance` rule runs against a clean registry install.
- Each of these sites carries its guide sentence and an executed assertion together (the `prose` rule): pending-button paint and its spinner width growth; Listbox anatomy on every presenting kind, with the short-viewport exception; Mail recipients and receipts; the shell header's one row at the declared narrow widths; and displayed dates beside the native date field.
- Renamed headings, routes, and guide anchors agree with S2. The `focus-management` reference's removal-confirmation preview meets H10: its dialog takes a subject that destroys nothing, and it keeps its `returnFocus` fallback and `autofocus` demonstration.
- The workbench recipes for Settings' alert slot and Launch's quotes carousel in `skills/enterprise-veneer/references/workbench.md` match their guide contracts (the `recipes` rule).
- The TSDoc on the layer-ownership reader in `tests/setup.ts` points at guide § Styles sheet and § Composition in place of the roadmap.
- Each shipped behavior that holds no proof case is proven, then stated in the guide: the Tree reference list takes its card's width and stays in document flow with no nested scroller; the interface uses English and native select popups keep the operating system's presentation; no page calls the browser's `alert`, `confirm`, or `prompt`.
- Close the UNENFORCED parts of these rules: the responsive tables of the `class` rule, the inventory row of the `partial` rule, attribute registration and constant use of the `attribute` rule, and the `provenance` rule.

**Units.** The consultation of 2026-11-10 cut S6 into these units, run in this order; each is small by scaffold `AGENTS.md` § Work loop unless it says otherwise:

1. S6-A1 (`builder`): the responsive `svh-BREAKPOINT-KEY` and `overflow-BREAKPOINT-VALUE` tables and their `tests/guides.test.ts` proofs.
2. S6-A2 (`opus`): the partial-inventory proof and the `attribute` rule's parity proof, with the splitter orientation on its named allowlist.
3. S6-C (`opus`): the `focus-management` removal-confirmation preview.
4. S6-D (medium): the provenance proof in the `distribution` project, after one design opinion; it takes idea 232 and one independent review.
5. S6-B1 (`opus`): the census proofs, which are the heading boundary, the Tree reference list, English text and native select popups, and no `alert`, `confirm`, or `prompt` call.
6. S6-B2 (`opus`): the prose-site assertions, with the pending-button site confirmed.
7. S6-E (`opus`): the guide and skill prose pass, with the S2 agreement check, last.

Each small unit's independent receipt is a `verifier` mutation run, and S6 runs no falsify round. The Orchestrator rewrites each UNENFORCED tenet clause a unit closes in that unit's acceptance commit.

**Evidence.** Each proof's red count under its planted omission, then green; `npm run test:guides`; and the touched projects.

### S8: Reconcile the stage-B decisions and identity ids

**Exit.**

- Reconcile each row of the following table against the tree, and record its owner as an S2 id, its status, and its proof requirement.
- Assign each Bootstrap engine family's audit, against Bootstrap 5.3.8's specification and guide § Engine departures, to the family's sitting row in S9 to S13. S8 audits engine families only; a CSS-only section has no family audit.
- Add oracle rows for the following items, and audit each at its family's sitting:
  - the Bootstrap fidelity items documented in commit `4ce8c38`: the Collapse `toggle` coercion, the Carousel `interval: false` cycle, the Offcanvas show completion after an early hide, the Swipe `pointerup` finish, the Tip `disable` gate on `show` and `toggle` only, the Tip title restoration, the Scrollspy `event.target` read, and the Dropdown, Toast, and Tab dispose residue;
  - Time's text on destroy;
  - the Splitter versus Resizer geometry contract.
- Reconstruct no decision from its id.

The rows copy the stage B verdict in scaffold history: the decision and identity tables under the verdict heading "Open decisions for chunk 3", in the verdict section titled "W4: the Veneer styles inventory" (a scaffold heading, not a tenet). Scaffold carries the verdict in history only; read it in a scaffold checkout with this command:

```text
git show d534b8544^:.orkestrel/veneer/browser-stage-b-verdict.md
```

The Claim cells copy the verdict's recommended option. The Owner and Proof requirement cells propose; S8 confirms or reassigns each. Status reads recommended until S8 records a ruling in the tree or from the user. Guide § Browser entry rules stage B decision D-10, and the verdict has no row for stage B decision D-8, so neither is in the table.

| Id | Claim | Owner (S2 id) | Status | Proof requirement |
| --- | --- | --- | --- | --- |
| stage B decision D-1 | Place tag defaults in the `reset` layer in place of `elements/`, with an explicit override of scaffold `.claude/rules/styles.md` § Folders, which places a rule that styles one element in `elements/`. | `reboot` | recommended | A tag default yields to Bootstrap's classes from the chosen layer. |
| stage B decision D-2 | Route no root `--bs-*` radius or shadow name through the factors in `./styles`. | `tokens` | recommended | Bootstrap paint stays byte-equal on a page that loads `./styles`. |
| stage B decision D-3 | The default pack equals the `:root` defaults. | `themes` | recommended | The default pack's maps equal the `:root` defaults in both modes (gap 56). |
| stage B decision D-4 | `./styles` declares no `!important`. | `stylesheets` | recommended | A scan of the published sheet finds no `!important` declaration. |
| stage B decision D-5 | `./styles` declares no root `scrollbar-gutter`. | `stylesheets` | recommended | A scan of the published sheet finds no root `scrollbar-gutter`. |
| stage B decision D-6 | `./styles` takes over no Bootstrap class. | `stylesheets` | recommended | Each Bootstrap class keeps its recreated declarations with `./styles` loaded. |
| stage B decision D-7 | Record additions in one guide table read in both directions, as the departure table is. | `stylesheets` | recommended | A planted omission reddens the table in both directions. |
| stage B decision D-9 | Defer CSS-only native components (scroll-marker carousel, target-group navigation, details) past the first styles landing, because no engine contract carries them. | none | recommended | Record the deferral in `.orkestrel/veneer/ideas.md` if it stands. |
| stage B decision D-11 | Ship the dialog reset in `reset` by default, after a reading of a Bootstrap-path `dialog.modal` with and without it. | `modal` | recommended | The reading with and without the reset. |
| stage B identity I-1 | Bare-dialog motion is Bootstrap's opacity fade only. | `modal` | recommended | The dialog's motion matches Bootstrap's fade. |
| stage B identity I-2 | Only Veneer-owned surfaces read the Veneer eases. | `tokens` | recommended | `.fade` keeps Bootstrap's `linear` easing. |
| stage B identity I-3 | State hover and active amounts derive from Bootstrap. | `tokens` | recommended | Hover and active amounts equal Bootstrap's. |
| stage B identity I-4 | Native surfaces take Bootstrap's focus ring values, `0.25rem` at `0.25`, in place of `0.1875rem` at `0.45`. | `focus-ring` | recommended | A native surface's focus ring matches `.btn:focus-visible`. |

**Evidence.** The completed table and the family audit assignments in the closing commit; retain a failing-first proof for each departure at its owning sitting.

### Review cadence for S9 to S13

**Weights.**

- Give every section its own review: a sitting for a section with Veneer work, and a checkpoint for a stock-only section. Veneer work is an owned gap, a refinement, an addition, a defect, Veneer paint, or a Veneer engine.
- A section owns a gap when the gap's Owner line in `.orkestrel/veneer/gaps.md` names it, alone or as shared. A section that a gap's Wanted by line names only as a consumer owns nothing.
- Use the row order of each table. The user can reorder the sittings.
- Review each section with the user, one at a time. Keep the live review state in this file, on the rows of the open chunk.

**Sitting.** Review these parts with the user, in order:

1. Bootstrap fidelity of the stock specimens, including the family's S8 audit.
2. Veneer's styles.
3. Engine changes, or "no engine change".
4. The reference demonstration and the guide.
5. The proofs, up the ladder.

At each owning sitting of an adopted candidate, read the candidate in `.orkestrel/veneer/designs/engines.md`, demonstrate its reference consumer, and confirm its unverified external premises, taking patterns and logic from uiCookies and never code (B1, B4).

**Checkpoint.** Show the stock specimens at `light-390`, `dark-390`, `light-1280`, and `dark-1280`, with the result of the fidelity proof: `npm run test:conformance` (the byte links of the `fidelity` rule) plus the comparison of the section's stock specimens with Bootstrap's own specimens for the family. S8 audits engine families only, so a CSS-only section's family audit is this proof. Obtain the user's thumbs up before moving on. When the user flags a refinement, turn the checkpoint into a sitting.

**Ladder.** Write types and core names before the styles or engine that use them. Run these rungs, narrowest first:

1. Instrument and file: run the changed engine's or partial's mirrored test file and the narrow typecheck, with a failing control for each repaired claim. Build the sheet with `npm run build:src:styles` before any browser style proof. Add a 320 or 390 proof wherever the section claims narrow behavior. For a checkpoint, this rung runs the fidelity proof that the Checkpoint paragraph names.
2. Touched project: run `npm run test:<project>` and its `check:` script for each touched project, such as `test:src:styles`, `test:src:browser`, or `test:app:browser`. For a medium change, follow scaffold `.agents/orchestration.md` § Size gate.
3. Section behavior: run the section journey command of the following block, with capture off.
4. Section captures, narrow: run the narrow section capture command over the declared states. The runner adds `--bail=1`; stop on the first red, and inspect the narrow output before desktop.
5. Section captures, the rest: run the remaining-variants section capture command, which runs the variants together in one process. Keep Bootstrap and One Half as treatments inside the variants. Add forced colors, reduced motion, short viewport, or breakpoint crossings only where the section claims them.
6. Group: after the group's last section closes, run the group journey and group capture commands a single time. The group's cases place exactly the union of their declared states and prove the cross-section interactions. Run S2's named shell exception whenever a destination is added or moved, and keep the registry census at S14.

The ladder's commands, with `<group>` and `<section>` taken from the registry:

```text
# section behavior
journey reference:<group>:<section> --variant light-390
# section captures, narrow
capture reference:<group>:<section> --variant light-390
# section captures, the rest
capture reference:<group>:<section> --variant dark-390 --variant light-1280 --variant dark-1280
# group
journey reference:<group>
capture reference:<group>
```

A checkpoint runs the instrument-and-file, section-behavior, narrow-captures, and remaining-captures rungs. It runs the touched-project rung only after it becomes a sitting. Close each group's rung after its last section's review.

**Gate before showing a section.** Reach green on its required rungs through the remaining-captures rung, read its resolved styles, prove registry and guide parity, pass capture preflight, and require every shown frame to be current in the manifest. Show the stock specimen beside the Veneer treatment, the reached states, and the adverse state.

**Reference proofs.** Keep the reference proofs current after each review (the `prose`, `destinations`, and `state` rules).

**Closing a gap.** `.orkestrel/veneer/gaps.md` § Closing a gap holds the closing rules; this chunk restates none.

### S9: Customize and Getting started

**Exit.** Complete each section's review in the order of the following table, by the review cadence.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `tokens` | Sitting | Token contracts |
| `color-modes` | Sitting | Mode and pack independence |
| `themes` | Sitting | Gap 56: declare complete Default maps in both modes, with omitted-value controls; the default-map parts of the `paint` and `pack` rules become enforced |
| `contrast` | Sitting | Gap 55: opt-out class, isolation proof, guide, and specimen; shared opt-in contracts for gap 18 and gap 41b |
| `stylesheets` | Sitting | Sheet contracts |
| `javascript` | Sitting | Review the scope-borrowing contract and this section's demonstration of it (gap 35, closed; guide § Compose browser plugins) |
| `options` | Sitting | Markup precedence |
| `events` | Sitting | Event contracts |
| `state-classes` | Sitting | Reached and refused states |
| `commands` | Sitting | Command contracts |
| `focus-management` | Sitting | The removal-confirmation preview that S6 repairs |
| `environments` | Sitting | Gap 57 and gap 60; gap 58 is closed and adopted |

**Evidence.** The user's review of each section, section proofs and current frames, the Default omitted-value controls, contrast isolation, forced-color and pointer readings, and group proofs.

### S10: Utilities, Helpers, and Layout

**Exit.** Complete each section's review in the order of the following table, by the review cadence. Keep narrow layouts in natural flow. After `sticky-offset` and `resize` register, compare the `PACKED` population with the S2 baseline.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `display` | Sitting | Gap 30, shared with `reboot` |
| `sizing` | Sitting | Gap 12; gap 2 closes only on a device reading attached to this sitting, and S17 takes the dynamic-viewport reading |
| `text` | Sitting | Gap 6; alignment, transform, decoration, wrapping, font style, line height, size, weight, and family stay here |
| `resize` | Sitting | Gap 10; built at this sitting |
| `borders` | Sitting | Gap 27 |
| `overflow` | Sitting | Responsive Veneer utilities, with the guide table that S6 adds |
| `background`, `colors`, `flex`, `float`, `interactions`, `link-utilities`, `object-fit`, `opacity`, `position-utilities`, `shadows`, `spacing`, `vertical-align`, `visibility`, `z-index` | Checkpoint | Color coverage in `colors`, split from `text` |
| `focus-ring` | Sitting | Gap 60, shared with `environments`; P5 |
| `clearfix`, `color-background`, `colored-links`, `icon-link`, `position-helpers` | Checkpoint | Stock specimens |
| `sticky-offset` | Sitting | Gap 1; built at this sitting, after `position-helpers`. Settle whether J3 asserts the upper third or the upper quarter for a clicked heading: the J3 assertion and gap 1 read the third, and guide § Variant placement says quarter. Align the guide or the assertion before the arrival proof |
| `ratio`, `stacks`, `stretched-link`, `text-truncation`, `vertical-rule`, `visually-hidden` | Checkpoint | Stock specimens |
| `breakpoints`, `containers`, `grid`, `columns`, `gutters` | Checkpoint | Stock specimens |
| `splitter` | Sitting | Gap 53; rename the option and the written-state attribute to `data-vn-vertical` together across the engine, sheet, registry, specimens, guide, and proofs |

**Evidence.** The user's review of each section, section proofs and current frames, the device reading for gap 2 when available, and group proofs. Leave gap 2 open without that reading.

### S11: Content and Forms

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C4, candidate C8, then candidate C11. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `reboot` | Sitting | Gap 30, shared with `display`; element defaults and the display collision |
| `typography` | Sitting | Gap 31; keep gap 15 deferred |
| `keycaps` | Sitting | Element treatment |
| `images`, `tables` | Checkpoint | Stock specimens |
| `data-tables` | Sitting | Gap 67 in `@orkestrel/table` first, released and re-pinned; then gap 64 in Veneer `components`; then gap 78 (candidate C11). Gap 63 stays with `flush-controls` |
| `log-tail` | Sitting | The Log tail keeps the interim rule of § Open decisions, Nested scroll, until the S12 `scrollspy` ruling, and takes that ruling at that sitting |
| `relative-time` | Sitting | Time and cleanup states |
| `figures` | Checkpoint | Stock specimens |
| `form-controls` | Sitting | Gap 18 and gap 41b |
| `validation` | Sitting | Gap 5 |
| `select`, `checks-radios` | Checkpoint | Gap 18 and gap 41b govern their shared opt-in control paint |
| `range`, `input-group`, `floating-labels`, `form-layout` | Checkpoint | Stock specimens |
| `form-state` | Sitting | Gaps 61, 62, 65, and 66 in `@orkestrel/form` first; release and re-pin before adoption |
| `flush-controls` | Sitting | Gap 63 in `VeneerForm` and its flush paint, after those form releases |
| `file-drop` | Sitting | Gap 25; gap 54 (candidate C4), then gap 75 (candidate C8); gap 47 is closed and adopted |

**Evidence.** The user's review of each section, section proofs and current frames, the form and table releases and their installed-adoption proofs, and the complete Content and Forms group proofs. Keep the Prices, Mail, and Settings workarounds and every other parked-consumer workaround until S15.

### S12: Components

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C2, candidate C1, candidate C6, candidate C12, candidate C10, candidate C7, then candidate C9. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings. The engine design points are decided at `dropdowns`, `navs-tabs`, and `offcanvas` (§ Open decisions, Engine design points at S12).

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `buttons` | Sitting | Gap 18 and gap 28; keep the documented pending-button width growth |
| `collapse` | Sitting | Engine fidelity |
| `dropdowns` | Sitting | Gap 76 (candidate C9), after scope borrowing (gap 35, closed) and the action-menu accessibility evidence; opt-in extension beside stock engine fidelity. The user confirms the keyboard boundary and the context-menu positioning here |
| `accordion` | Sitting | Exclusive and nested disclosure specimens |
| `alerts` | Sitting | Linked summaries |
| `list-group` | Sitting | Gap 49 |
| `navs-tabs` | Sitting | Gap 77 (candidate C10), after scope borrowing; unequal, disabled, and hidden-parent panes. The user confirms the folded-node handling here |
| `navbar` | Sitting | Gap 32 |
| `modal` | Sitting | Gap 13, opt-in, beside the stock treatment |
| `offcanvas` | Sitting | Gap 13, opt-in; gap 45 and its timing, which the user confirms here; gap 46, opt-in; beside the stock treatment |
| `carousel` | Sitting | Gap 17 |
| `pagination` | Sitting | Veneer's current-page paint |
| `placeholders` | Sitting | Gap 57, shared with `environments` |
| `spinners` | Sitting | Gap 57, shared with `environments` |
| `progress` | Sitting | Gap 11 |
| `scrollspy` | Sitting | Gap 51, ruled here (§ Open decisions, Scrollspy repeated links). The Nested scroll ruling applies to the Scrollspy regions and to the Log tail (`log-tail`, S11); keep the interim rule until the user rules at this sitting |
| `tooltips` | Sitting | Help text and disabled-trigger explanation |
| `popovers` | Sitting | Help text and disabled-trigger explanation |
| `toasts` | Sitting | Engine fidelity |
| `badge`, `breadcrumb`, `button-group`, `card`, `close-button` | Checkpoint | Stock specimens |
| `details` | Sitting | Exclusive and nested specimens |
| `status-dots` | Sitting | Identity and status specimens |
| `avatars` | Sitting | Gap 70; built at this sitting as styles and registered names only, with no engine |
| `button-states` | Sitting | Pending paint and documented width growth |
| `steps-timeline` | Sitting | Gap 69; solid current-step paint and grouped-history Timeline specimens |
| `sortable-list` | Sitting | Gap 9, settling whether the Drag hint takes its own attribute or `data-vn-empty` carries both meanings on purpose; gap 50 (candidate C2); then gap 79 (candidate C12). Supply the command resolver for Tree's structural composition |
| `tree` | Sitting | Gap 71 (candidate C1), gap 73 (candidate C6), and gap 74 (candidate C7), after their dependencies; long labels and lazy success and failure; platform evidence at S17 |
| `meters` | Sitting | Gap 11, shared with `progress` |
| `toast-queue` | Sitting | Queue and refusal states |

**Evidence.** The user's review of each section, section proofs and current frames, opt-in and stock comparisons, the gap 69 solid-paint control, the Nested scroll and Scrollspy repeated links rulings, and group proofs.

### S13: Search and selection, and Platform

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The ranked comparison orders the candidates of this chunk as candidate C3, then candidate C5. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `suggestion-lists` | Sitting | Gap 36 (candidate C3) and gap 52 |
| `autocomplete` | Sitting | Field and refusal states |
| `remote-suggestions` | Sitting | Remote and refusal states |
| `combobox` | Sitting | Gap 37b, gap 44, and gap 72 (candidate C5); gap 38 waits for the headed reading at S17 |
| `tags-input` | Sitting | Token-entry states under the Tagger names applied in S2 |
| `clear-button` | Sitting | Clear and refusal states |
| `command-palette` | Sitting | Gap 36, shared with `suggestion-lists` |
| `clipboard-copy` | Sitting | Result and refusal states |
| `fullscreen` | Sitting | Gap 48: release the helper in `@orkestrel/test`, re-pin, then adopt (W10, E2) |
| `wake-lock` | Sitting | Wake-lock and refusal states |

**Evidence.** The user's review of each section, section proofs and current frames, the test-package releases and their installed-adoption proofs, and the Search and selection and Platform group proofs.

### S14: The reference milestone

**Exit.**

- Capture `reference` across every declared variant from the final S13 tree: `light-390` first, inspected, then `dark-390`, `light-1280`, and `dark-1280` in one process (V2).
- Reference-wide integrity validates the full declared union against S2's accepted tree, with `sticky-offset`, `resize`, and `avatars` implemented at their sittings.
- The registry census and the accessibility proofs pass, and the reference portfolio passes preflight.
- `verifier` runs the tree-wide gates one time, including `test:journey` or a selector of `all` where the gate requires it.
- Claim reference completion only. Keep the shell frames stale until S16, unless their named exception has recaptured them.

**Evidence.** The reference manifest, the census and accessibility results, the current reference portfolio, and the `verifier` gate output.

### S15: Resume examples, pages, and shell

**Exit.**

- Resume the parked scopes through their narrow selectors, and verify their reference links against S2's accepted ids.
- Adopt the proven library mechanisms in their original consumers, prove the consumer behaviors, retire the workarounds, and close the deferred gaps under D4 and the `gap` rule; `.orkestrel/veneer/gaps.md` § Closing a gap holds the closing rule.
- Obtain the user's rulings on Selected Board card paint and Prices required marking. Apply the Nested scroll ruling to the examples, the pages, and the Log tail.
- Keep each local Prices, Mail, and Settings workaround until its installed adoption preserves the behavior. A mechanical route correction in S2 closes no consumer-adoption gap.

**Evidence.** Each consumer's journey and proof, the workaround removals, the closed table in `.orkestrel/veneer/gaps.md` § Closed, and the user's rulings.

### S16: The whole-matrix capture and the re-verdict

**Exit.**

- One whole-matrix capture of every scope from the S5 manifest, after S15, in the runner's narrow-first stages in one runner invocation (V2), preflighted, with contact sheets. Take the manifest-size reading after this capture.
- One re-verdict over `.orkestrel/veneer/designs/reverdict.md`, with S2's accepted ids: the Design lane on a `reviewer`, the State truth lane on an `analyst`, and the Inventory lane on a separate `analyst` session after the State truth lane. Run each lane on an agent that did not write the unit under review, in a clean context, and route Prices' design verdict the same way. Prices' states take their own design verdict, line density included.
- Reconcile the verdicts, carry each rejection as follow-up work, and run no fix round inside the re-verdict. Take a rejection that conflicts with a prior ruling to the user before any follow-up fix reverses that ruling.
- One `verifier` run of the tree-wide gates after S15's edits.
- This closes the visual round.

**Evidence.** The stamped manifest, the preflight output, the contact sheets, the `verifier` gate output, and the reconciliation entry in the closing commit. Read only the current manifest after migration and consumer adoption.

### S17: Platform evidence

**Exit.**

- Take headed or device readings at their owning sittings where possible, and consolidate them here: gap 38's native validation-bubble anchor, the Tree's platform position and set-size announcements, operating-system drag, native chooser navigation and Cancel, real-device touch, a physical virtual keyboard, and gap 2's dynamic-viewport device reading.
- Each interaction not performed stays unverified in its guide home (V7):

| Reading | Guide home |
| --- | --- |
| Operating-system drag, native chooser navigation and Cancel, real-device touch | § Journey families |
| The virtual keyboard, and the validation-bubble anchor of gap 38 | § Native departures |
| The Tree's set-size and position announcements | § Navigation tree |

**Evidence.** The dated readings in the closing commit.


### S19: The skill trials

**Exit.**

- The skill under trial is `skills/enterprise-veneer/`.
- Pass criterion: a tier passes with zero failed calls and no out-of-band reading, by scaffold `.agents/skills/orkestrel-debrief/references/field-testing.md` § The scoreboard; commit `8310720` records the tier trials that fail it.
- A substantiated teaching change precedes the trial.
- Run one unaided trial with next-use accounting, by scaffold `.agents/skills/orkestrel-debrief/references/field-testing.md` § The pass discipline and § The scoreboard.
- No tier has a retrospective pass.

**Evidence.** The trial transcript and its accounting.

### S20: Veneer publication

**Exit.**

- Registry-served dependencies only.
- The release gates pass, with distribution in `--mode release` included.
- Re-read `npm audit` and update the audit paragraph of the root `README.md`.
- Rebuild the browser showcase page from the accepted inputs, with its verified stamp (the `pages` rule).
- Prepare and verify the release before the user's one-time code is requested, through scaffold's release procedure.
- Verify the served package and a clean consumer.
- After the first publish, carry the first-publish catalog obligation as a scaffold unit (W8, W10): add Veneer to scaffold's catalog with `scaffold catalog --all` in the scaffold checkout, and release scaffold, as scaffold `.agents/skills/orkestrel-publish/references/release.md` states.

**Evidence.** The release commit and the served-package reading.

## Before the acceptance commit

- Scaffold `.claude/rules/campaign.md` § Hand off and close deletes this folder at acceptance.
- Before that commit, move `tenets.md`, `ideas.md`, `gaps.md`, and § Deferred triggers of this file to a root plan of record, because they outlive the campaign.
- Retarget the guide and skill citations of those files in the same change, including the `guides/veneer.md` citation of the Nested scroll ruling.
- Delete this folder.
