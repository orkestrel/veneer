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
- Speed rulings of 2026-10-28: `journey` runs every selected variant in one Vitest process with stop-at-first-red, and `capture` keeps its narrow-then-rest stages; a `--changed <ref>` selection lands only in a simple, robust form that maps changed files to owners through the registry's own sources, prints its plan, and refuses an unmappable or shared change with the exact commands to run instead, because the commands are levers for models that must never leave them guessing why something ran or did not; the reachability rows spread across all four variants, each row still at one 390 and one 1280 variant; the journey file split for several pages per variant was designed and returned to the user before any build, and the 2026-11-10 ruling below settles it.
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
- The capture registry was published on 2026-11-10 under `@orkestrel/capture` 0.0.6, at `42f6b4c`: 1,220 entries over the four variants (`designs/captures.md` § Measurements). Frames captured before it stay stale (V3) until a capture stage writes them again.
- Versions live in `package.json`, gate results in the commit that ran them, and sibling states in their repositories.
- The scratch directory was swept on 2026-11-10, and the development toolchain raise (`3681a81`) and the adoption of scaffold 0.0.128 and capture 0.0.5 (`3941865`) landed with their gates green. The adoption of scaffold 0.0.130 and capture 0.0.6 (`42f6b4c`) followed with its gates green.
- The user ruled on 2026-11-10: "You can commit and push stuff for veneer since it is unpublished it won't be an issue." Commit and push each accepted, gated head of `main` without a further go-ahead while the registry serves no `@orkestrel/veneer`, with `showcase/browser.html` rebuilt (R6).
- S6 closed 2026-11-10 at `eeb6ab4`, its units landing in `f871aab` (A1), `33c5a90` (A2), `b14ee59` (C), `438f5ff` (D), `2d81a5a` (B1), `817e6a1` (B2), and `eeb6ab4` (E), each with an independent mutation receipt:
  - the `class` rule's responsive tables, the `partial` rule's inventory, the `attribute` rule's registration and constant use (over `data-vn-copied`, `data-vn-dragging`, `data-vn-insert`, `data-vn-over`, `data-vn-resizing`, and `data-vn-severity`, with `data-vn-splitter-vertical` allowlisted until S10), and the `provenance` rule are enforced;
  - `tests/distribution.test.ts` loads on TypeScript 7 again, so `test:distribution` and the `prepublishOnly` release gate run;
  - the heading boundary, the Tree reference lists, English and native select popups (the Combobox and Tagger hosts hide theirs by design, as Veneer engines for tasks Bootstrap leaves open), no blocking dialog, the pending-button paint, Listbox anatomy on every presenting kind with the short-viewport rule, Mail recipients and receipts, and the shell header's one row from 320 are proved and stated in the guide;
  - the focus-management preview destroys nothing (H10), guide § Capture portfolio names the installed commands and the seven stale classes, the workbench recipes match their guide contracts, and every engine-named guide heading is kept against S2 by ruling;
  - the night-close gates passed on `eeb6ab4`: format, lint, type check, build, `npm test`, `test:app` (1224 passed), and `test:distribution` with and without `--mode release` (45 passed, 4 skipped); the closing commit carries the readings.
- S8 closed 2026-11-10 with records only: each stage B row reconciled against the tree; each Bootstrap engine family's audit, each held or open stage B row's proof, and each listed fidelity item's oracle row assigned to its sitting row in S9 to S13; the four rows the tree contradicts, which the 2026-11-10 rulings below settle. The closing commit carries the completed table.
- The user ruled on idea 41 on 2026-11-10: "For idea 41, I'd say we're good as-is, so long as the method we have is accurate and fast, I don't want to go into too much work on a while thing that is only marginally better." The fixture-based getter and Bootstrap-plugin parity stays, and idea 41 is declined.
- The 2026-10-29 refresh took 8,651,518 ms because the capture 0.0.5 registrar runs one single-browser journey per variant in sequence, against about 1,885 s for `capture journey all` over the same four variants in one child. The user ruled on 2026-11-10: "That is wildly long, it shouldn't take that long, nothing should, why is a refresh estimated to take that long? Make sure it won't." The running refresh was stopped by its recorded pid. The registrar change that runs every selected variant in one stage shipped in `@orkestrel/capture` 0.0.6 (capture `372a864`, W10), and the next refresh took 1,978 s.
- The `planner` ruled the S10 mobile proof on 2026-11-12 under the 2026-11-10 delegation, from the mobile probe of 2026-11-11 (about 25 S10 matrices lost their row labels under sideways scroll at 320 to 414 px, and three sections scrolled the page at 320: Breakpoints by 13 px, Splitter by 18 px, and the Text prose figure by 10 px). The matrix template pins its Value column with `position-sticky start-0 z-1` on unnamed matrices and on the viewport shape's second table, the prose stack takes `overflow-hidden`, and the Breakpoints widths table and both Splitter tables take a `table-responsive` region, the widths and Events tables with a pinned first column. Measured on that shape: no lost or covered row label and no page-level sideways scroll at any width in either mode. `light-320` and `dark-320` do not join the journey variants: under the four-variant execution group they would run after the first four and about double the refresh. A registry-driven case in `tests/app/browser/Reference.test.ts` proves, for every Layout, Helpers, and Utilities section at 320 and 390 in both modes, no page-level sideways scroll, keyboard scroll of each region, and each row header in view at the scrolled end. J3's `borders` case places `borders-scrolled` at the four declared variants, the one frame that shows the pin. No 320 frame is captured. The unit lands after the sitting follow-ups unit and before the `sizing` sitting. Ideas 313 to 318 record the rejected options.
- The user's overnight directive of 2026-11-12, relayed by the scaffold session while the user sleeps until 09:00 EST: every decision that would go to the user goes to the `planner` (design role), briefed with the question, the options, the files and lines to read, and the rulings in force, and each ruling is recorded in its tracked home the same turn; the conventions bind every lane; publishing waits for the user's npm code; light runs go beside the heavy holder and heavy runs are batched. Under it, the remaining S10 sittings are reviewed by the `planner` on current frames, each recorded as an overnight ruling the user may revisit.
- The `planner` ruled gap 82 on 2026-11-12 under the overnight directive, from the gap 82 probe: only One Half light failed, its floating labels reading 3.93, 3.78, and 3.61 on the body, tertiary, and secondary surfaces at Bootstrap's 0.65 opacity. `--vn-form-floating-label-opacity` routes `.form-floating > label` in `components`, defaulting to Bootstrap's `0.65` so every stock color stays exact, and One Half raises light to `0.75`, Bootstrap's own secondary-text opacity, reading 5.17, 4.92, and 4.64; the pack's `require-contrast` gains an `$alpha` and guards the value at 4.5 over its three text surfaces. Ideas 319 to 321 record the rejected options.
- The `planner` ruled the `@orkestrel/form` unit's two provisional designs on 2026-11-12 under the overnight directive. Gap 66 keeps a synchronous `reveal(name)` option, since Prices' reveal clears its search, turns the page through `pagination.locate(key)`, and refreshes its binding with no await; a refused field a person can already reach takes focus first and the hook does not run, and only when none is reachable does the binding call the hook for each refused name in order, rediscovering controls after each call. Gap 62 keeps the hold on a prevented or stopped click, since Veneer's Confirm gate prevents and stops its arming click in the window's capture phase ahead of the binding, and the release set: a reset discards the touch, and a document focus change, the window's blur, a later click, or a new press applies it. A release away from the pressed button applies the blur one task later, as 0.0.17 did. A change round in the form checkout carries both changes before review. Ideas 322 to 325 record the rejected options.
- The `planner` ruled C8's five open questions (gap 75, `VeneerAttach` at `30d2793`) on 2026-11-12 under the overnight directive. Kept: an accepted file replaces the retained files on an input without `multiple`, as the native input does; destroy leaves the input's last committed files, since they are the user's selection; and file identity is the `File` reference, deduplicating nothing. Changed: the retained limit gains `data-vn-limit` under E5, as Toaster maps its `limit`, resolving the plugin's `limit`, then the host's attribute, then the factory's `limit`; and `multiple` and `limit` refuse an accepted batch, never a removal, so a list above either shrinks one file at a time. The guide's destroy sentence separates a constructed intake, destroyed with the selection, from a borrowed one, which clears the input at its next picker admission. One change round in the C8 worktree carries the changes after the independent review. The `file-drop` form-submit specimen the gap's Owner line names is still unbuilt and comes before gap 75 closes. Ideas 326 and 327 record the rejected options.
- The `planner` ruled gap 63 on 2026-11-12 under the overnight directive, from the gap 63 probe against form 0.0.18. A control is changed when its name is in `extractChanges(document.values, document.baseline)`, computed once per render in `VeneerForm`'s `#project`, which matched the change set at every one of 43 probed steps with no document subscription. The carrier is the presence attribute `data-vn-changed` (`ATTRIBUTE_NAMES.veneer.form.changed`), written through `projectEngineProperty` on every control the `is-invalid` loop visits, so each member of a radio or checkbox group and a select carry it. It clears on A to B to A, an equal number parse, Save, `clear()`, and native reset, and stays after `abort`, after a receipt accepted following a later edit, and on a list whose authored reset differs from its accepted baseline, as the form documents. The paint is `&[data-vn-changed]:not(:focus, [readonly], :disabled)` in the flush rest rule, after the hover block: a dashed `--bs-warning-text-emphasis` bottom border, the one shape at 3:1 or more on five surfaces in all four looks (4.68 lowest) and distinct under forced colors. It repairs the probe's selector, which outranked the read-only and disabled blocks. No token and no D-6 admission. Check groups carry the attribute and draw nothing until a consumer asks. A Changed fields specimen and the `flush-controls-changed` capture state land at S11, and Prices carries the mark from S11 and closes the gap at S15 with the ruling on its Unsaved badge. The rule keys on the control rather than under `[data-vn-form]`, which the W1 ruling of 2026-11-12 admits because `form.elements` reaches controls associated by `form=` outside the form's subtree; its build owes a hand-set proof on a `.form-control-flush` control with no engine and no host, with the plain `.form-control[data-vn-changed]` negative row. Ideas 336 to 354 record the rejected and parked options.
- The `planner` ruled gap 64 on 2026-11-12 under the overnight directive, from the gap 64 probe: with Prices' Category sizer removed the stock select collapses to 50 px against 123 px for "Protection"; `field-sizing: content` follows the selected option (108.98 against 130.81 px); `min-content`, `fit-content`, and a `:has()` cell rule move nothing; and `max-content` on every cell control floors the Price and Pack inputs at 215 px. The fix is an opt-in utility, `min-w-max` (`min-width: max-content`, `utilities`, no `!important`), in `src/styles/utilities/_sizing.scss` beside `min-w-0`, authored on the select. A class-free cell rule is inadmissible, since D-6 sends a rule keyed on cell ancestry to an opt-in class and P4 leaves cells to explicit classes, and a one-declaration class is a utility under scaffold's styles rule, so D-6 keeps four admissions and the rule takes no § Additions row. Inputs take no rule. The mechanism and a `data-tables` specimen land at S11, and the Prices adoption closes the gap at S15. Ideas 328 to 335 record the rejected options.
- The user ruled on 2026-11-11, relayed by the Agent session to every session: "make sure that you are not creating stuff from scratch that is already in the packages of the orkestrel ecosystem," and "make sure the other sessions are aware of checking for an orkestrel package logic before writing custom logic." It restates scaffold `AGENTS.md` § Non-negotiable rules and `.claude/rules/patterns.md` § Declared ecosystem capabilities. Every Veneer build brief tells its writer to read the installed `@orkestrel/*` exports and the scaffold guides before writing a helper, and every review checks for a local copy of an ecosystem export. A census over Veneer's helpers and the open S11 branches ran the same day. Files scaffold vendors byte-identical stay on `node:` modules and base dev dependencies until scaffold ROADMAP item 171 rules.
- The user delegated the open decisions on 2026-11-10, relayed by the scaffold session: "send all this with the necessary information to [the `planner`] and let it decide, no need for me to decide on those". The user then asked that every ruling strictly follow the law. The `planner` ruled each decision, and an independent `reviewer` checked each ruling against the law: seven conform as written, and two are repaired, the Journey file split and the dart-sass report. Each ruling takes effect here, and the source changes land at the sitting each ruling names, where that sitting's row of § Sequence carries them:
  - Nested scroll. Deliberate desktop windows are exempt from `lg`, under these rules:
    - Narrower than `lg`, a layout scroll region inside the page scroll is a defect, and windows and panes take their natural height.
    - From `lg`, a deliberate window holds its height with `svh-lg-KEY` and scrolls its panes.
    - At every width, a scroll region inside another scroll region other than the page is a defect: one scroller per pane.
    - A scroll host that an engine's contract requires scrolls at every width, at a bounded height, and holds no scroll region. The Log tail keeps `overflow-auto svh-25`.
    - The Scrollspy regions keep `overflow-y-lg-auto svh-lg-25`, because that engine observes the viewport where the region does not scroll.
  - Selected Board card paint. The selected Board card takes Bootstrap's solid fill, `text-bg-primary`. The Board exception to P6 ends.
  - Prices required marking. A column header that names its cells' controls is label text. Each required header keeps `(required)`.
  - Scrollspy repeated links. `BootstrapScrollspy` keeps one link per hash, with one region per navigation. Gap 51 closes as OBSOLETE.
  - Engine design points at S12. Each ruling confirms the engine design's recommendation. The user adopted candidates C9 and C10 on 2026-10-20 (`.orkestrel/veneer/designs/engines.md` § Ruling). The sitting obligations in `.orkestrel/veneer/gaps.md` (gap 76a, gap 76b, and gap 77) stand.
    - Action-menu keyboard boundary, at `dropdowns`: Opted-in action-menu input routes to the Menu extension, and Dropdown keeps root visibility, placement, and its events. Build no generic router.
    - Context-menu positioning, at `dropdowns`: An authored element anchor under the existing Dropdown contract; long press stays deferred.
    - Folded-node handling, at `navs-tabs`: Park inactive, unfocused originals outside the tablist, only after the reversible-parking proof passes and the consumer shows a need wrapping and scrolling do not meet; when either fails, keep wrapping or scrolling, build no Overflow engine, and record candidate C10 in `ideas.md` with the failed proof.
    - Gap 45 timing, at `offcanvas`: The getter lands at `offcanvas` in S12 and Mail adopts it at S15.
  - Journey file split. The journey stays one file and no split unit opens. The recorded rejections stand; idea 107 stays parked; the bound stays at one page on each Chromium instance; project-wide completeness is not approved; no declaration index is built.
    - Repair: The decision stands: one journey file, with every sub-ruling as stated. The rejection rests on the failed keep criterion alone (the 8-process experiment of 2026-11-09 at `7c87464`: 72.7% of the 120 s budget against 54.9% alone). Two citations are dropped: the 2026-11-08 user ruling, which bars a scaffold change and a release for the runner only, and the idea 41 ruling. The idea row's reopen term "a whole-journey wall blocks a chunk after the capture registrar change lands" is recorded as the `planner`'s own term, beside the speed plan's recorded reopen terms (idea 275).
  - Stage B contradictions. The tree stands on every row, and each row is revised as stated. Each sitting proves its revised row failing first. Verdict lines cite scaffold `d534b8544^:.orkestrel/veneer/browser-stage-b-verdict.md`.
    - D-1, at `reboot` (S11): Tag defaults stay in the `elements` layer, admitted at zero specificity with exact exclusions of Bootstrap's component classes.
    - D-4, at `stylesheets` (S9): `./styles` declares `!important` only in the `utilities` layer, and only on a declaration that must win over a Bootstrap utility's own `!important`. No other layer declares one, and none sits outside a layer.
    - D-6, at `stylesheets` (S9), revised on 2026-11-10 by the `planner` under the same delegation, after the `stylesheets` unit found three sites the first text did not admit: "`./styles` writes a rule on Bootstrap classes alone only under one of three admissions, and records the rule with its admission in guide § Additions. `token`: the rule routes a compiled literal through a token whose default equals Bootstrap's value. `state`: the rule paints an item that carries `aria-current`, `aria-disabled="true"`, or `aria-busy="true"` with declarations that Bootstrap's own rule for the state's class declares (`active` for `aria-current`, `disabled` for the other two), and it never matches an item that carries that class. `motion`: under `prefers-reduced-motion: reduce`, the rule stops an animation Bootstrap leaves running, and declares only `none`. Every other changed look takes an opt-in class: a value Bootstrap does not declare for the state, a contrast repair (P3), and a rule keyed on any other attribute or condition." The ruling keeps all three sites; `_current.scss` and the `_paint.scss` state rule each take a selector repair that excludes the state's class, because the current rules overrode Bootstrap's `.card-header-tabs .nav-link.active` on stock card markup. Revised a second time on 2026-11-10 by the `planner` under the same delegation, for gaps 57 and 60, adding a fourth admission: "`forced`: under `forced-colors: active`, the rule restores a mark that forced colors remove from Bootstrap's own paint, on a selector Bootstrap's own rule declares, and it declares one of two things only: a system-color `background-color` with `forced-color-adjust: none`, where Bootstrap's rule declares `background-color: currentcolor`, together with `opacity: 1` where Bootstrap's rule lowers the mark's opacity (the `vertical-rule` sitting ruling of 2026-11-11); or a system-color `outline`, where Bootstrap's rule declares `outline: 0` and draws the focus as a `box-shadow`." The first sentence of D-6 reads "one of four admissions".
    - D-9, at `details` (S12): `details` ships as an element default with its own sitting. The scroll-marker carousel and target-group navigation stay deferred under idea 257.
  - Record writers. The work is named and bound to its trigger. Before the Bootstrap pin moves, add and prove a writer for each of `oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`, as the opening unit of that pin change. Build no writer before then.
  - The dart-sass report. Approved: the Veneer session files the report on `sass/dart-sass`, at the `stylesheets` sitting in S9, after these hold: the split reproduces on win32 with the newest Sass release; the reproduction is minimal, names no `@orkestrel` package, and passes its directory in on-disk casing; a search of the tracker finds no existing report (when one exists, add the reproduction to it); the text carries only the reproduction, the versions, and the observed and expected results. When the newest release does not reproduce the split, file nothing and remove the limitation cases and the guide sentence.
    - Repair, which replaces the removal in the ruling's last sentence: The filing stands under its conditions. When the newest Sass release does not reproduce the split, raise Sass through one install under the `dependencies` rule. Turn each limitation case in `tests/distribution.test.ts` into a positive case: one canonical load, and the configuration reaches the utilities route. Rewrite the guide sentence to the fixed behavior instead of deleting it (H8; scaffold `.claude/rules/documentation.md` § Parity).
  - Factor properties and eases, at `tokens` (S9). The sitting adds none of them: not the density, radius, elevation, or motion factor, and not the standard, out, or panel ease. Proofs D-2 and I-2 stay as guards.
  - The review named three record gaps, closed in this record: idea 200 is declined, gap 77 closes under D4 if the reversible-parking proof fails, and every citation of gap 51 follows its closure.
- The uiCookies candidate review of 2026-11-11. The user asked: "provide Fable 5.2 all the information we have about uicookies, it's candidates, and even the research we have about the other candidates that might not have made it through, do the research in parallel first and even have them looked up directly with haiku and/or sonnet and bring everything to Fable 5.2 to decide what to add/remove/change." Reader lanes read the premises of candidates C1 to C12, the live October 2026 packs, and a catalog sweep on 2026-11-10 (`.orkestrel/veneer/research/uicookies-premises.md` and `.orkestrel/veneer/research/uicookies-packs.md`), and the `planner` (read-only) ruled:
  - No candidate is removed and none is added. Candidates C3, C6, C9, and C10 change; candidates C5, C7, C8, C11, and C12 gain an explicit fail-closed outcome; candidates C1, C2, and C4 keep their designs; candidates C13 to C18 stay declined. Ideas 282 to 294 record the parts set aside, and ideas 94 to 99 now hold what the reads confirmed and the residue each sitting owes.
  - Each deciding probe runs before its sitting, breadth first, and promoted code follows every convention (`.orkestrel/veneer/ledger.md`, the rulings of 2026-11-11). When a candidate's own consumer condition fails at its probe, close its gap under D4 and record the candidate in `.orkestrel/veneer/ideas.md` with the failed probe, as the 2026-11-10 ruling did for candidate C10. The Probe round of § Review cadence schedules it.
  - Probe order: S11 runs candidate C8, candidate C11, then candidate C4. S12 runs candidate C10's need, candidate C9's gap 76b, candidate C12, candidate C6, candidate C2, candidate C1, then candidate C7. S13 runs candidate C3, then candidate C5. The sitting order of each chunk stays the user's, and the rows of § Sequence carry each probe and its outcome.
  - Candidate C3: the probe decides whether the `exclude` option exists, and a failing test for an author-hidden option under a matching query is a defect fix regardless. Candidate C6: the shell's Contents search is its consumer, and it moves first in the `tree` sitting. Candidate C9 splits into gap 76a (contextual invocation over a flat borrowed root) and gap 76b (submenus under Menu-owned input). Candidate C10: the need probe runs before the parking proof.
  - Disagreements settled: candidate C10's "verified" becomes unverified (idea 282); the pages of candidates C6, C7, and C8 expose readable source and their premises are confirmed; candidate C3's Recent group is refuted, and the user's adoption stands because the design rests the need on Veneer alone; candidate C9's point placement is not a premise of the design; candidate C12's row stepping is confirmed; candidate C10's design text reads "Folded tabs are parked"; the ranked comparison the exits cited exists in no tracked file, so the exits cite this ruling.
  - The user's ruling of 2026-11-11 stands: Bootstrap stays at the latest Bootstrap 5, and Bootstrap 6 serves as inspiration only (idea 283).
- S9 closed 2026-11-11: the user reviewed all twelve sections (`tokens`, `color-modes`, `themes`, `contrast`, `stylesheets`, `javascript`, `options`, `events`, `state-classes`, `commands`, `focus-management`, `environments`), each on current frames, and the closing commit carries each review's words. The sittings landed the D-2, I-2, and I-3 proofs and their gap proofs, gaps 55, 56, 57, and 60, the D-4 to D-7 sheet contracts with D-6 revised twice (four admissions), the hex readouts, the commands token wrap, and `npm run parity`; the dart-sass split reproduces on Sass 1.108.1 and nothing is filed. The group rung passed on 2026-11-11: `journey` and `capture` over `reference:customize` and `reference:getting-started` in one invocation each, with preflight clean.
- The `planner` ruled option precedence on 2026-11-11, under the 2026-11-10 delegation, after the S11 probe found the Splitter (gap 53) letting a scope plugin option beat host markup where candidate C4 needs the reverse: every engine resolves an option leaf as engine default, then the scope plugin option (`createVeneerXPlugin(options)`), then the host markup (`data-vn-*`, or `data-bs-config` then `data-bs-*` for the Bootstrap family), then the per-instance option (`createVeneerX(element, options)`), the last source winning (tenet E5). The narrower source wins, as Bootstrap's own `Default` sits lowest and its constructor config last. Unit 1 lands at the `splitter` sitting before gap 53's review: a shared strict number parser in `src/browser/parsers.ts`, `readSplitterMarkup` and `readToasterMarkup`, the Splitter and Toaster plugins laying markup over their options, the Listbox debounce on the parser (idea 295 superseded by the shared reader), and their proofs and guide sentences. Unit 2 is C4 at `file-drop`.
- The `planner` ruled the Files axis-change case on 2026-11-11, under the 2026-11-10 delegation, after gap 1's build turned it red: the sticky engine's write on the root, from the oldest observer in the document, runs the Splitter's gesture geometry check before Files reconciles its axis, so a viewport change that flips the axis mid-drag cancels the gesture as the Splitter's guide contract states (restore to the starting ratio, change by `restore`, a canceled `end`). No source changes. The `axis change` row of `%s retires native capture without late movement or completion` asserts that cancellation and the banner's changed size, its old moved-ratio and zero-`end` values recorded delivery order, and the guide's Files paragraph states it. The sticky write through CSSOM, a deferred sticky write, a coalesced Splitter check, and an earlier Files signal were rejected; idea 299 records the set-aside Files guard.
- The `planner` ruled the S11 style gaps on 2026-11-11, under the 2026-11-10 delegation, from the throwaway style probe, whose deciding readings, across Bootstrap and One Half in light and dark, were these: a bare `blockquote-footer` 3.29 on Bootstrap dark and 6.78 or more with `text-body-secondary`; disabled solid buttons as low as 2.62 on stock and at least 4.73 with secondary ink and fill; a stock field boundary 1.10 to 1.89 and 4.73 to 7.29 in `--bs-secondary-color`; an invalid blur moving the actions 150.19 px, of which one reserved feedback line removes 25; and a `--bs-border-color` drop-target outline 1.30 to 1.89 against 5.93 to 7.29 in `--bs-secondary-color`. gap 31 closes at the `typography` sitting on the rule "author `text-body-secondary` on `blockquote-footer`", with one case over `CONTRAST_LOOKS` and one guide sentence, and no opt-in class is built (idea 300). Gap 18 builds the `contrast-disabled` scope and gap 41b the `contrast-field` scope, both in the `modifiers` layer of `src/styles/modifiers/_contrast.scss`, bounded by `contrast-none`, with no new token (idea 301) and no D-6 admission, and the shell opts in to both (the `form-controls` sitting reviews them). Gap 5 builds `reserve?: boolean` on `VeneerFormOptions` in `src/browser` with no new style, mechanism proven at S11 and closed at S15 when Sign in and Create pass it. Gap 25 closes the `--bs-border-color` outline under D4 and builds the `drop-zone` class in a new `src/styles/components/_zone.scss`. The probe's floating-label reading, 3.93 for the rest ink under One Half light, opens gap 82. Ideas 300 to 306 record the rejected options. The units run in sequence, in the S11 table's order, because they share `guides/veneer.md`, `src/core/constants.ts`, and `app/browser/constants.ts`.
- The `planner` ruled journey speed on 2026-11-11 under the 2026-11-10 delegation. A unit that changes a journey input carries one scoped journey pass after its last edit to any such input, selected by owner tags: `shell` on a shared change, each owner it edits or adds, each owner whose cases assert the changed contract, and the J3 family by name for a shell-wide behavior. A declaration-changing unit runs that pass through `test:journey` with `--tags-filter`, because `capture journey` refuses until the refresh. The registry refresh is the whole journey: it runs once per sitting, and no full `test:journey` precedes it. After a red refresh, the failed owner reruns alone before the next refresh; a no-bail pass runs only on a second red with a different cause. No journey input is edited during a refresh. Study's goal range and progress reader translate; its seed and extend do not. The journey file split and the 8-process experiment stay declined; the split's whole-journey-wall term is met as of today and its keep-criterion term is not.
  - Readings: the day's failures had two independent causes, the stale rail-height expectation and J3's Buttons landing, found at the refresh at minutes 9 and 44. A J3 case takes 3.1 to 5.4 s, so about 113 sections run in 8 to 9 minutes with four variants in parallel, and an episode drops from about 76 to about 45 lane minutes. One variant alone took about 2,163 s against 1,885 to 2,085 s for four together, so wall time is the serial case count within one variant and dropping variants saves nothing. A gap build changes `src/**` and the journey file, both shared sources, so `journey --changed` refuses it.
  - Ideas 307 to 311 and gap 83 record the follow-ups and the rejected options; idea 275's second reopen term is met.
- The campaign paused on 2026-11-12 at the user's ruling: "I don't think we'll work on veneer for some time, so make sure it reached its proper stopping point, pushing everything and making sure whatever it needs for the same session or even a new session is saved so we don't lose the work and can pick it back up later on." Main is pushed with everything below; no worktree, lane ticket, or uncommitted tracked file remains.
- S10 closed 2026-11-16 at its group rung: every section is reviewed on current frames (`display`, `resize`, `focus-ring`, `sticky-offset`, `splitter`, and the `vertical-rule` checkpoint earlier; `sizing`, `text`, `borders`, `overflow`, and the `background` to `z-index`, `clearfix` to `position-helpers`, and `breakpoints` to `gutters` checkpoints on 2026-11-16). The group journeys passed for `reference:utilities` (124 cases), `reference:helpers` (90), and `reference:layout` (52), and `capture stale` read every frame current (84, 64, and 52), so the group took no recapture. The `PACKED` population is unchanged from the S2 baseline: the four area destinations and the five reference picks (`themes`, `splitter`, `keycaps`, `flush-controls`, `details`). Gaps 6, 12, and 27 are proven and parked for S15; gap 2 stays open without a device reading. The S10 mobile matrix fix and the sitting follow-ups are merged.
- S11 built ahead of its sittings and merged into main through the S11 merge gate: C4 (gap 54), the S11 style batch, the ecosystem reuse replacements (census rows 1 to 17), the `reboot` and `log-tail` proofs, gap 82, and C8 (gap 75). Every test project and `test:app` passed after three merge-gate repairs: the `optimizeDeps` listing for `@orkestrel/indexeddb` and `@orkestrel/markdown` (`876b28f`), the `CONTRAST_FIELDS` rename away from `@orkestrel/form`'s surface name (`3a0a6e5`), and the attach Events row with the Mail compose focus wait (`3b18c54`). The showcase was rebuilt for the push. Not run at the pause: the full journey pass over merged main; each unit ran its own scoped journey gate, and the registry refresh brings the full pass back first at resume.
- `@orkestrel/table` 0.0.17 (gap 67, `pagination.locate`) and `@orkestrel/form` 0.0.18 (gaps 61, 62, 65, and 66) are published, and `@orkestrel/test` 0.0.37 is out. Main has not re-pinned them.
- Gap 64 is built on the pushed branch `t3/s11-gap64-build` at `51e96be`: the `min-w-max` utility, its `data-tables` specimen, and five proofs. Its review settled on 2026-11-16: with both sheets built the three proofs pass unmutated, and removing the rule or weakening it to `min-content` turns each red (the selects fall 64 px short in the fixture and specimen; five Prices category cells cut at 1280, 390, and 320). The earlier review's green readings came from edits that never applied. Gap 64 is accepted and merges at resume step 1; the specimen's "Type" header for the ruling's "Category" stays below the bar.
- Gap 63 is ruled and unbuilt: `designs/changed.md` is its build specification, including the W1 ruling's required proof. The W1 ruling of 2026-11-12 keeps the host scope as the default and admits a state keyed on the marked element only when descent from the host cannot select every marked element, no other module of the package writes the attribute, and the selector compounds it with the class whose paint it changes; `@orkestrel/scaffold` 0.0.134 adds it after the scoping sentence of `.claude/rules/styles.md`. `_copier.scss` conforms, and its sheet proof owes one reading: a button with `data-vn-copied` and no `btn-outline-success` paints as stock.
- Resumed 2026-11-16 on the user's instruction to bring in the new capture and the latest `@orkestrel` packages: scaffold 0.0.138, `@orkestrel/test` 0.0.43, capture 0.0.10, and every other `@orkestrel` package at its registry latest are adopted on main, kept local until the full gate passes. `vite.config.ts` holds the `@orkestrel/indexeddb` and `@orkestrel/markdown` `optimizeDeps` rows as named drift until scaffold plans them. The capture 0.0.10 migration (test's `PortfolioInterface` `observed` and `view`, capture's version 2 run records, the journey progress wiring, and the journey `provide` scaffold 0.0.138's `appJourney` no longer supplies) runs on `t3/adopt-scaffold-137-capture` and is in its re-audit.
- The `planner` ruled the performance plan on 2026-11-16 from the performance probe and the user's instruction to make capture, journey, and tests fully performant (`.orkestrel/veneer/designs/performance.md`). Adopted: distributing the cases of `Showcase.test.ts`, `Reference.test.ts`, and `Mail.test.ts` across the split processes by top-level `describe` group through a name pattern, with each child labelled (the user allowed it on 2026-11-16; the files stay whole; re-keyed the same day after run B showed `file:line` filters match nothing in Vitest 5.1.0's browser mode), with a named file that shares a group title with another selected file running whole (today `Reference.test.ts`), a manifest that a failed run cannot poison, `test:src:styles` through the runner, a measured `setup:browser` reading, and `capture stale` before any frames run. More `test:app` processes, the node-only overlap, more `test:src` processes, and the journey trims are declined (ideas 355 to 370).
- The `planner` ruled the `file-drop` form-submit specimen and idea 291 on 2026-11-16 (`.orkestrel/veneer/designs/attach.md`). The specimen is one Attachments form figure: a `method="dialog"` form whose host carries both markers and `data-vn-limit="5"`, a Submit that reads the form's own `FormData` into the Attachment status, and a Reset behind the two-press Confirm. It shows no image, so the preview lifecycle does not build (idea 371). The insufficiency of batch delivery is a proof control: the same markup under Intake alone submits no file. The states are `file-drop-attached` and `file-drop-submitted`. Idea 291's removal half routes Tagger's and Attach's removal focus through the existing `returnFocus` inside each site's containment guard, with no new export, in the same unit; its load-more half is parked for want of a consumer (idea 372). Gap 75 closes at the `file-drop` sitting. Ideas 371 to 378 record the parked and rejected options.
- Resume order:
  1. Done 2026-11-16: the adoption of scaffold 0.0.138, `@orkestrel/test` 0.0.43, capture 0.0.10, and every `@orkestrel` package at its latest, with the capture migration and gap 64 merged and every gate step green on the merged tree (pushed with the showcase rebuilt). The gate repaired three cases the upgrade reached: the S5 steps case reads its hidden word through `readText`, Settings' gated Discard proves the held blur (gap 62's flip), and gap 64's figure drops a stray badge.
  2. Done 2026-11-16: P1 merged. `test:app` distributes `Showcase.test.ts` and `Mail.test.ts` by top-level `describe` group across 4 processes, and runs `Reference.test.ts` whole for its shared title; run B′ passed 1,278 with none skipped in 751.5 s against A2's 934.2 s (0.804). A failed run no longer poisons the manifest.
  3. Done 2026-11-16: P2 merged. `test:src:styles` runs through the split runner at 4 processes; its balanced run passed 259 in 55.3 s with the sheet build, against 100.7 s unsplit.
  4. Done 2026-11-16: P3 read and P3b merged. `test:setup:browser` runs through the split runner with `setupBrowser.test.ts` distributed by group at 4 processes, in 75.6 s against 216.0 s whole; the runner now sizes its process count from its units after distribution.
  5. Done 2026-11-16: `capture registry` refreshed 1,232 entries over the four variants at version 2; `capture frames` passed for `reference:utilities`, `reference:helpers`, `reference:layout`, `reference:content`, and `reference:forms`; and their `capture sheets` read every one of 352 frames current, with no warning or issue.
  6. Done 2026-11-16: S10 reviewed and closed at its group rung.
  7. Build gap 63 to `designs/changed.md`, with the W1 rule in `@orkestrel/scaffold`'s `.claude/rules/styles.md`, and add the copier sheet reading.
  8. Build the `file-drop` Attachments form to `designs/attach.md`, with idea 291's `returnFocus` routing as its first commit; gap 75 closes at the `file-drop` sitting.
  9. Hold the S11 sittings.
- Next: resume step 9: hold the S11 sittings in table order, starting with `reboot`, on the current `reference:content` and `reference:forms` frames. Gap 63 (step 7) is building, and the `file-drop` Attachments form (step 8, `designs/attach.md`) builds after gap 63 merges; merging either makes the frames `stale-shared`, so run `capture stale` and recapture the S11 groups before the next sitting that follows a merge.

## Open decisions

None open.

## Deferred triggers

- Before the Bootstrap pin moves, add and prove a writer for each of `tests/fixtures/bootstrap/oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`, as the opening unit of that pin change, and build no writer before then (the Record writers ruling, § State). None exists; commit `19fdc5b` names the last writer set. The `pin` rule keeps the regeneration list.
- When a sheet first needs nested selector resolution, add and prove it in that change; `scanSheetRules` in `tests/setupStyles.ts` omits nested rules.
- When you upgrade `vite-plugin-singlefile`, revalidate its `micromatch` override; the root `README.md` holds the fact.
- When scaffold's showcase policy ships a replacement for the `micromatch` override and Veneer adopts it, remove the override.
- When scaffold releases, re-pin, run `scaffold repair`, and adopt.
- When `@orkestrel/capture` publishes scaffold ROADMAP item 169, re-pin it with `@orkestrel/test`, add the progress reporter to `test:journey` (`--reporter=<the item 168 specifier> --outputFile.progress=<file>`), and add a `progress` script that runs `capture progress`; until then, `npm run test:journey -- --bail=1` fails fast (idea 308).
- When a `test:app` gate runs a named distributed file whole after an edit and that file sets the wall, reopen idea 356.
- When a scaffold release plans `@orkestrel/indexeddb` and `@orkestrel/markdown` in the root `optimizeDeps`, drop Veneer's named hold of those rows in `vite.config.ts` and re-run `scaffold audit` to zero drift (reported to the scaffold session on 2026-11-16).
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

At each owning sitting of an adopted candidate, read the candidate in `.orkestrel/veneer/designs/engines.md`, demonstrate its reference consumer, and confirm the external premises that `.orkestrel/veneer/research/uicookies-premises.md` leaves unverified, taking patterns and logic from uiCookies and never code (B1, B4).

**Probe round.** Before each of S11, S12, and S13 opens its first candidate sitting, run every deciding probe that the chunk's rows name, breadth first and in the order of § State's uiCookies review of 2026-11-11, each as a thin throwaway prototype. Promote the code that a probe proves under every convention, as the ledger's rulings of 2026-11-11 state. When a candidate's own consumer condition fails at its probe, close its gap under D4 and record the candidate in `.orkestrel/veneer/ideas.md` with the failed probe.

**Checkpoint.** Show the stock specimens at `light-390`, `dark-390`, `light-1280`, and `dark-1280`, with the result of the fidelity proof: `npm run test:conformance` (the byte links of the `fidelity` rule) plus the comparison of the section's stock specimens with Bootstrap's own specimens for the family. S8 audits engine families only, so a CSS-only section's family audit is this proof. Obtain the user's thumbs up before moving on. When the user flags a refinement, turn the checkpoint into a sitting.

**Ladder.** Write types and core names before the styles or engine that use them. Run these rungs, narrowest first:

1. Instrument and file: run the changed engine's or partial's mirrored test file and the narrow typecheck, with a failing control for each repaired claim. Build the sheet with `npm run build:src:styles` before any browser style proof. Add a 320 or 390 proof wherever the section claims narrow behavior. For a checkpoint, this rung runs the fidelity proof that the Checkpoint paragraph names.
2. Touched project: run `npm run test:<project>` and its `check:` script for each touched project, such as `test:src:styles`, `test:src:browser`, or `test:app:browser`. For a medium change, follow scaffold `.agents/orchestration.md` § Size gate.
3. Section behavior: run the section journey command of the following block, with capture off.
4. Section captures, narrow: run `capture stale` over the section first, and run frames only when it reports a frame that is not current; then run the narrow section capture command over the declared states. The runner adds `--bail=1`; stop on the first red, and inspect the narrow output before desktop.
5. Section captures, the rest: when `capture stale` reports a frame that is not current, run the remaining-variants section capture command, which runs the variants together in one process. Keep Bootstrap and One Half as treatments inside the variants. Add forced colors, reduced motion, short viewport, or breakpoint crossings only where the section claims them.
6. Group: after the group's last section closes, run the group journey a single time, and the group capture command only when `capture stale` over the group reports a frame that is not current. The group's cases place exactly the union of their declared states and prove the cross-section interactions. Run S2's named shell exception whenever a destination is added or moved, and keep the registry census at S14.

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

**Gate before showing a section.** Reach green on its required rungs through the remaining-captures rung, read its resolved styles, prove registry and guide parity with `npm run parity`, read the `SHEETS` line of `capture sheets <selector>` clean (or pass `capture preflight` where no sheet is made), and require every shown frame to be current in the manifest. Show the stock specimen beside the Veneer treatment, the reached states, and the adverse state.

**Reference proofs.** Keep the reference proofs current after each review (the `prose`, `destinations`, and `state` rules).

**Closing a gap.** `.orkestrel/veneer/gaps.md` § Closing a gap holds the closing rules; this chunk restates none.

### S10: Utilities, Helpers, and Layout

**Exit.** Complete each section's review in the order of the following table, by the review cadence. Keep narrow layouts in natural flow. After `sticky-offset` and `resize` register, compare the `PACKED` population with the S2 baseline.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `display` | Sitting | Gap 30, shared with `reboot`. Reviewed 2026-11-11: "display looks good just make sure that it looks good on mobile viewports"; the mobile probe found lost row labels in about 25 matrices and three page scrolls at 320, and the S10 mobile proof ruling of 2026-11-12 (§ State) pins the Value column, landing before the `sizing` sitting |
| `sizing` | Sitting | Gap 12; gap 2 closes only on a device reading attached to this sitting, and S17 takes the dynamic-viewport reading. Reviewed 2026-11-16 on current frames: "Sizing looks good"; gap 12 proven and parked for S15, and gap 2 stays open without a device reading |
| `text` | Sitting | Gap 6; alignment, transform, decoration, wrapping, font style, line height, size, weight, and family stay here. Reviewed 2026-11-16 on current frames: "Text looks good"; gap 6 proven and parked for S15 |
| `resize` | Sitting | Gap 10; built at this sitting. Reviewed 2026-11-11: "Looks good, continue" |
| `borders` | Sitting | Gap 27; reviews the `borders-scrolled` frame, the one frame that shows the pinned Value column (§ State, the S10 mobile proof ruling). Reviewed 2026-11-16 on current frames, with the `borders-scrolled` frame's pinned Value column: "Borders look good"; gap 27 proven and parked for S15 |
| `overflow` | Sitting | Responsive Veneer utilities, with the guide table S6 added (`f871aab`). Reviewed 2026-11-16 on current frames: "Overflow looks good" |
| `background`, `colors`, `flex`, `float`, `interactions`, `link-utilities`, `object-fit`, `opacity`, `position-utilities`, `shadows`, `spacing`, `vertical-align`, `visibility`, `z-index` | Checkpoint | Color coverage in `colors`, split from `text`. Reviewed 2026-11-16 on current frames: "Looks good" |
| `focus-ring` | Sitting | Gap 60, landed at `environments` on 2026-11-10 with `.focus-ring:focus` among its 12 selectors; this sitting reviews that outline on its own specimen and writes no second rule; P5. S8: stage B identity I-4 (native surfaces take Bootstrap's `0.25rem` ring at `0.25`); held by the tree with no proof yet; prove it against `.btn:focus-visible` here. Reviewed 2026-11-11: "Looks good, continue"; the I-4 case in `tests/src/styles/elements/controls.test.ts` reads the native ring beside a focused `btn-primary` |
| `clearfix`, `color-background`, `colored-links`, `icon-link`, `position-helpers` | Checkpoint | Stock specimens. Reviewed 2026-11-16 on current frames: "Looks good" |
| `sticky-offset` | Sitting | Gap 1; built at this sitting, after `position-helpers`. Settle whether J3 asserts the upper third or the upper quarter for a clicked heading: the J3 assertion and gap 1 read the third, and guide § Variant placement says quarter. Align the guide or the assertion before the arrival proof. Probed 2026-11-11 with a throwaway prototype: viable. The upper quarter holds for all 125 section headings in all four variants (worst landing 0.175 of `innerHeight`, against 0.25), so J3 asserts `top < innerHeight / 4` on section headings and the guide's deferred note closes. The build takes three amendments to gap 1: a responsive `sticky-lg-below` (a plain class breaks the 390 drawer), `scroll-padding-top` at the banner height with the gap kept out of it as `scroll-margin-top` on carriers (a gap inside the padding moves the page 19 to 24 px on each focus in a stuck aside), and the body margin read from the token. The module measures once synchronously before it observes, because a module-start observer lost the first-load fragment race 4 of 4. `#arrive` keeps `scrollIntoView` and retires its offset arithmetic. Reviewed 2026-11-11: "Sounds good, do as recommended"; the Offset and breakpoints figure labels its offset band "Banner height" (a `position-absolute` caption in a `position-relative` frame, Bootstrap utilities only), landing with the S11 merge and recaptured at its refresh |
| `ratio`, `stacks`, `stretched-link`, `text-truncation`, `vertical-rule`, `visually-hidden` | Checkpoint | Stock specimens; `vertical-rule` turns into a sitting for gap 81, which landed 2026-11-11; the sitting reviews it and rules on one reading the review found: `.vr` keeps its `opacity: 0.25` under forced colors (about 1.8:1), which D-6's `forced` terms do not let the rule change. Reviewed 2026-11-11: "Do as recommended", option B: D-6's `forced` admission now admits `opacity: 1` beside the restored fill, and `components/_forced.scss` restores `.vr` at full strength, proved at 3:1 or more under forced colors; it lands with the S11 merge |
| `breakpoints`, `containers`, `grid`, `columns`, `gutters` | Checkpoint | Stock specimens. Reviewed 2026-11-16 by the Orchestrator on current frames under the user's delegation ("pretty sure checkpoint 3 will be good too, take care of it"): stock Bootstrap at both widths, with the 390 tables scrolling inside their cards behind a pinned Value column |
| `splitter` | Sitting | Gap 53; rename the option and the written-state attribute to `data-vn-vertical` together across the engine, sheet, registry, specimens, guide, and proofs. S8: the Splitter versus Resizer geometry contract has no oracle home; `readSplitterGeometry` and `readResizerGeometry` are proved alone (`tests/src/browser/VeneerSplitter.test.ts`, `tests/src/browser/VeneerResizer.test.ts`); state here whether a comparison is owed Before its review, unit 1 of the 2026-11-11 precedence ruling lands (§ State): the host's attributes win over the plugin's options, and the factory's options win over both. Reviewed 2026-11-11: "Proceed as recommended": no Splitter-versus-Resizer geometry comparison is owed, because the Splitter reads one pane's share along its split axis and the Resizer reads column widths, with no shared contract; at 390 the Events and State and tokens tables keep each code token whole (the `commands` wrap fix), and the side-by-side panes take copy that fits without truncation ("Details", "Pier 4, 09:30"), both landing with the S11 merge and recaptured at its refresh |

**Evidence.** The user's review of each section, section proofs and current frames, the device reading for gap 2 when available, and group proofs. Leave gap 2 open without that reading.

### S11: Content and Forms

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The uiCookies review of 2026-11-11 (§ State) orders the candidates of this chunk as candidate C4, candidate C8, then candidate C11, and orders their probes as candidate C8, candidate C11, then candidate C4. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `reboot` | Sitting | Gap 30, shared with `display`; element defaults and the display collision. S8: stage B decision D-1 is ruled (§ State); prove a Bootstrap component class left out of the exclusion list reads red, failing first. Reviewed 2026-11-16 on current frames: "Looks good" |
| `typography` | Sitting | Gap 31 closes on the recorded rule "author `text-body-secondary` on `blockquote-footer`", with its one case and guide sentence; keep gap 15 deferred. Reviewed 2026-11-16 on current frames: "Looks good"; gap 31 closed on the rule, and gap 15 stays deferred |
| `keycaps` | Sitting | Element treatment. Reviewed 2026-11-16 on current frames: "Looks good" |
| `images`, `tables` | Checkpoint | Stock specimens. Reviewed 2026-11-16 on current frames: "Looks good" |
| `data-tables` | Sitting | Gap 67 in `@orkestrel/table` first, released and re-pinned; then gap 64: the `min-w-max` utility, mechanism proven here, closes at S15; then gap 78 (candidate C11). Gap 63 stays with `flush-controls`. Probe for gap 78: read the Resizer consumers for a column that must not grow, and count the key presses across a column at the default step. Outcome: `max` and `coarse` each need their own consumer, and the sitting builds no option without one; close gap 78 under D4 when neither has one The S11 probe of 2026-11-11 closed gap 78 (candidate C11) under D4: no consumer, idea 297. At 390 the Resizer moves no column in any of the four tables that render one, which this sitting reviews.. Reviewed 2026-11-16 on current frames: "Looks good" |
| `log-tail` | Sitting | The Log tail keeps `overflow-auto svh-25` under P7 (§ State, Nested scroll). Add an executed assertion that the Follow host holds no nested scroller and keeps its bounded height at 390 |
| `relative-time` | Sitting | Time and cleanup states. S8: Time's text on destroy has no oracle home; `rewrites at the next minute boundary and releases its timeout on destruction` proves it |
| `figures` | Checkpoint | Stock specimens |
| `form-controls` | Sitting | Gap 18 and gap 41b: build `contrast-field` and `contrast-disabled`, and review the shell opt-in and the two `contrast` figures |
| `validation` | Sitting | Gap 5: the `reserve` option, mechanism proven, specimen in `form-state`; closes at S15 |
| `select`, `checks-radios` | Checkpoint | Gap 18 and gap 41b govern their shared opt-in control paint: the `contrast-disabled` and `contrast-field` scopes |
| `range`, `input-group`, `form-layout` | Checkpoint | Stock specimens |
| `floating-labels` | Sitting | Gap 82: build `--vn-form-floating-label-opacity` (§ State, the gap 82 ruling), review the six labels in the four looks, and close the gap |
| `form-state` | Sitting | Gaps 61, 62, 65, and 66 in `@orkestrel/form` first; release and re-pin before adoption. Gap 5: the Validation feedback figure passes `reserve: true`, and the Options and events figure gains a `reserve` row |
| `flush-controls` | Sitting | Gap 63: `data-vn-changed` in `VeneerForm` and the dashed flush paint, the Changed fields specimen and `flush-controls-changed`, after the re-pin to form 0.0.18; closes at S15 |
| `file-drop` | Sitting | Gap 25: the `drop-zone` class, with the specimen swapping `border border-dashed` for it, mechanism proven at S11 and closed at S15; gap 54 (candidate C4), then gap 75 (candidate C8); gap 47 is closed and adopted. Probe for gap 54: a failing test with two hosts of differing limits under one scope, which also settles whether the registry admits `data-vn-size` under both Intake and Splitter. Probe for gap 75: one browser test that assigns a `DataTransfer` file list to an input, then reads `FormData` and a form reset. Outcome: a refused assignment closes gap 75 under D4, and the preview lifecycle builds after retained selection is accepted and only when the specimen shows images The S11 probe of 2026-11-11: C8 builds as a separate selection owner that rewrites the input after every Intake accept, refusal, or cancel and on form reset, enforces `multiple`, and checks that the input reads back what it wrote; the preview lifecycle waits for a specimen that shows images. C4 builds to tenet E5 on unit 1 of the 2026-11-11 precedence ruling: per leaf, the plugin's shared `limit` is the fallback a host's `data-vn-size` and `data-vn-count` override. The registry admits `data-vn-size` under both Intake and Splitter, each reading its own unit. The Attachments form (`designs/attach.md`) lands before the sitting, which reviews `file-drop-attached` and `file-drop-submitted` and closes gap 75. |

**Evidence.** The user's review of each section, section proofs and current frames, the form and table releases and their installed-adoption proofs, and the complete Content and Forms group proofs. Keep the Prices, Mail, and Settings workarounds and every other parked-consumer workaround until S15.

### S12: Components

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The uiCookies review of 2026-11-11 (§ State) orders the candidates of this chunk as candidate C2, candidate C6, candidate C1, candidate C12, candidate C10, candidate C7, then candidate C9, and orders their probes as candidate C10's need, candidate C9's gap 76b, candidate C12, candidate C6, candidate C2, candidate C1, then candidate C7. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings. The engine design points are ruled (§ State, Engine design points at S12) and built at `dropdowns`, `navs-tabs`, and `offcanvas`.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `buttons` | Sitting | Gap 18 and gap 28: review `contrast-disabled` on the disabled specimens; keep the documented pending-button width growth. S8: the Button family audit against Bootstrap 5.3.8 and guide § Engine departures |
| `collapse` | Sitting | Engine fidelity. S8: the Collapse family audit; oracle row to add: the `toggle` coercion as a transcript checkpoint (proved today without a transcript by `coerces collapse markup toggle %s`) |
| `dropdowns` | Sitting | Gap 76a, then gap 76b (candidate C9), after scope borrowing (gap 35, closed) and the action-menu accessibility evidence; opt-in extension beside stock engine fidelity. Build the ruled keyboard boundary for gap 76b, with no generic router, and the ruled context-menu positioning for gap 76a, an authored element anchor with long press deferred (§ State, Engine design points at S12). Probe for gap 76a: one `contextmenu` listener on a named target that calls the borrowed Dropdown's `show()` method on an authored anchor, reading whether the Menu key and Shift+F10 arrive as that event. Probe for gap 76b: the input-route wrapper, one submenu level, and a trusted `Escape`, with the stock Dropdown fidelity file green. Outcome: a failed one-owner probe, or no nested-action consumer, closes gap 76b under D4. State the radio policy and the RTL rule at the sitting, and answer the narrow screen with the source's inline submenus below 600 px. S8: the Dropdown family audit, with Placement; oracle row: the dispose residue, read today by `measures destruction from focus against the Bootstrap oracle` beside the departure row `dropdown:focus-destroy` |
| `accordion` | Sitting | Exclusive and nested disclosure specimens |
| `alerts` | Sitting | Linked summaries. S8: the Alert family audit |
| `list-group` | Sitting | Gap 49 |
| `navs-tabs` | Sitting | Gap 77 (candidate C10), after scope borrowing; unequal, disabled, and hidden-parent panes. Need probe first: render the real tab rows at 320 and 390 with wrapping, then with a scrolling row; the page tablists are small (the Accounts and Sign in pages), and the `planner` expects the probe to close the gap. Read the overflow-tabs card at the sitting (idea 282). Build the ruled folded-node handling (§ State, Engine design points at S12): park only after the need probe shows a need wrapping and scrolling do not meet and the reversible-parking proof passes; when either fails, keep wrapping or scrolling, build no Overflow engine, and record candidate C10 in `.orkestrel/veneer/ideas.md` with the failed proof; when the need probe or the proof fails, close gap 77 under D4. S8: the Tab family audit; oracle row to add: the dispose residue as a transcript checkpoint (compared today by direct equality in `leaves counted tab dropdown coupling equal to Bootstrap after destroy`) |
| `navbar` | Sitting | Gap 32 |
| `modal` | Sitting | Gap 13, opt-in, beside the stock treatment. S8: the Modal family audit, with Backdrop, Lock, and Trap; stage B decision D-11 (ship the dialog reset in `reset` after reading a Bootstrap-path `dialog.modal` with and without it; absent) and identity I-1 (bare-dialog motion is Bootstrap's opacity fade only; held by the tree) are proved here |
| `offcanvas` | Sitting | Gap 13, opt-in; gap 45, whose getter lands here and which Mail adopts at S15 (§ State, Engine design points at S12); gap 46, opt-in; beside the stock treatment. S8: the Offcanvas family audit, with Backdrop, Lock, and Trap; oracle row to add: the show completion after an early hide |
| `carousel` | Sitting | Gap 17. S8: the Carousel family audit, with Swipe; oracle rows: the `interval: false` cycle (to add) and the Swipe `pointerup` finish (held in `matches Bootstrap pointer support with ontouchstart alone: present=%s`) |
| `pagination` | Sitting | Veneer's current-page paint |
| `placeholders` | Sitting | Gap 57, landed at `environments` on 2026-11-10; this sitting reviews the forced-colors fill on its specimen, with the `bg-KEY` limit |
| `spinners` | Sitting | Gap 57, landed at `environments` on 2026-11-10; this sitting reviews the forced-colors fill on the growing spinner |
| `progress` | Sitting | Gap 11 |
| `scrollspy` | Sitting | `BootstrapScrollspy` keeps one link per hash, with one region per navigation (gap 51, closed OBSOLETE; idea 274 holds the opt-in projection). The Scrollspy regions keep `overflow-y-lg-auto svh-lg-25` under P7 (§ State, Nested scroll). S8: the Scrollspy family audit; oracle row: the `event.target` read (held in the checkpoint `scrollspy:smooth`) |
| `tooltips` | Sitting | Help text and disabled-trigger explanation. S8: the Tooltip family audit, with the Tip base and Placement; oracle rows: the `disable` gate on `show` and `toggle` only (to add) and the title restoration (held in the checkpoint `tip-disposal:tooltip:title restoration`) |
| `popovers` | Sitting | Help text and disabled-trigger explanation. S8: the Popover family audit, with the Tip base and Placement |
| `toasts` | Sitting | Engine fidelity. S8: the Toast family audit; oracle row: the dispose residue (held in `matches disposal during scheduled hide through a bounded no-event window`) |
| `badge`, `breadcrumb`, `button-group`, `card`, `close-button` | Checkpoint | Stock specimens |
| `details` | Sitting | Exclusive and nested specimens. S8: stage B decision D-9 is ruled (§ State): `details` ships as an element default with its own sitting, the scroll-marker carousel and target-group navigation stay deferred under idea 257, and the sitting proves the partial's layer case and its reduced-motion behavior |
| `status-dots` | Sitting | Identity and status specimens |
| `avatars` | Sitting | Gap 70; built at this sitting as styles and registered names only, with no engine |
| `button-states` | Sitting | Pending paint and documented width growth: review the pending paint under `contrast-disabled`, since `aria-busy` takes the disabled pair |
| `steps-timeline` | Sitting | Gap 69; solid current-step paint and grouped-history Timeline specimens |
| `sortable-list` | Sitting | Gap 9, settling whether the Drag hint takes its own attribute or `data-vn-empty` carries both meanings on purpose; gap 50 (candidate C2); then gap 79 (candidate C12). Supply the command resolver for Tree's structural composition. Probe for gap 50, first in the sitting: a `refresh()` prototype under a recorder that asserts zero `commit` calls, with `syncCommands` removed from the specimen; build both boundary forms (`disabled` with focus moved to the grip, and `aria-disabled` keeping focus, as Files and the source do), and keep one convention. Probe for gap 79, after gap 50: a real pointer drag across rows on a wrapped specimen in linear mode, then the nearest-center prototype. Outcome: when linear mode serves the wrapped specimen, close gap 79 under D4 |
| `tree` | Sitting | Gap 73 (candidate C6) first, then gap 71 (candidate C1), then gap 74 (candidate C7) last, after their dependencies; long labels and lazy success and failure; platform evidence at S17. Probe for gap 73: port the `#search` method of `app/browser/Showcase.ts` onto a throwaway `tree.filter` with the `computeMatch` function as the default matcher; it passes when the shell's Contents search proofs stay green. Probe for gap 71, after gap 50 and gap 9: (1) pure functions over key-and-level rows against the worked cases and the cycle and depth refusals of § C1 builder brief; (2) that resolver behind the Alt keys and the four native buttons in DOM mode; (3) the pointer path through Drag's seam. The deciding question is whether one resolver over the flat `aria-level` preorder gives subtree membership, placements, and level deltas, and whether Drag's seam takes a structural policy with ordinary Drag unchanged. Outcome: step 1 or step 2 failing stops candidate C1 and returns it to the user, and step 3 failing lands it as commands and keys, with pointer branch drag recorded as a scoped-out idea row. Probe for gap 74: one pure aggregation over keyed values using the source's rules, driven first by plain nested checkboxes, then inside Tree rows; when Tree is not needed, close gap 74 under D4 |
| `meters` | Sitting | Gap 11, shared with `progress` |
| `toast-queue` | Sitting | Queue and refusal states |

**Evidence.** The user's review of each section, section proofs and current frames, opt-in and stock comparisons, the gap 69 solid-paint control, and group proofs.

### S13: Search and selection, and Platform

**Exit.** Complete each section's review in the order of the following table, by the review cadence. The uiCookies review of 2026-11-11 (§ State) orders the candidates and their probes of this chunk as candidate C3, then candidate C5. That order binds only where no row dependency does, so the table order stands, and the user can reorder the sittings.

| Section | Weight | Gaps and work |
| --- | --- | --- |
| `suggestion-lists` | Sitting | Gap 36 (candidate C3), first in the chunk, and gap 52. Probe for gap 36: (1) a failing test for an author-hidden option under a matching query, which expects red because `#filter` rewrites every option's `hidden` state and `#candidates` reads only that state, and which is a defect to fix whatever step 2 finds; (2) Palette hides its Recent group in place of removing the copies. Outcome: when step 2 passes, build the hidden-state rule alone and record `exclude` in `.orkestrel/veneer/ideas.md`; when it fails, build `exclude` as designed |
| `autocomplete` | Sitting | Field and refusal states |
| `remote-suggestions` | Sitting | Remote and refusal states |
| `combobox` | Sitting | Gap 37b, gap 44, and gap 72 (candidate C5), after gap 36; gap 38 waits for the headed reading at S17. Probe for gap 72: build the specimen with Tagger and unlisted text refused, and judge it at 390 and by keyboard; then prototype the Listbox active and chosen split. Outcome: when Tagger serves the task, close gap 72 under D4 |
| `tags-input` | Sitting | Token-entry states under the Tagger names applied in S2 |
| `clear-button` | Sitting | Clear and refusal states |
| `command-palette` | Sitting | Gap 36, shared with `suggestion-lists`; Palette keeps its Recent policy and takes the form that gap 36's probe keeps |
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
- Apply the Selected Board card paint ruling (§ State) in `app/browser/Board.ts`:
  - change the classes to Bootstrap's `text-bg-primary`, stock classes only (H2);
  - hold every inner text and control at its contrast bar on the fill in the light, dark, One Half light, and One Half dark looks; when a stock class cannot hold one, record a gap (H3) and report it, and never return to the tint;
  - replace the case `distinguishes a selected card by its border and surface` in `tests/app/browser/Board.test.ts` with one at least as strong (H8);
  - rewrite the Board sentence of `guides/veneer.md` that names `border-primary bg-primary-subtle`, and the exception sentence of P6 in `.orkestrel/veneer/tenets.md`, with the source.
- Apply the Nested scroll ruling (P7 in `.orkestrel/veneer/tenets.md`) to the examples, the pages, and the Log tail: read each example and page window against the rule through the existing cases `D9 Shipments has no nested scrolling at %s` and `D3 keeps Mail panes out of nested scrollers at %s`.
- Adopt `min-w-max` on Prices' Category select (`PRICE_ROW_TEMPLATE`), remove the `invisible` sizer under the Category header and the gap 64 sentence in `PRICES_TEMPLATE`, flip the whole-values case's control to removing the class, rewrite the guide's Prices sentence, and close gap 64 DONE (the gap 64 ruling of 2026-11-12, § State).
- Keep each local Prices, Mail, and Settings workaround until its installed adoption preserves the behavior. A mechanical route correction in S2 closes no consumer-adoption gap.

**Evidence.** Each consumer's journey and proof, the workaround removals, the closed table in `.orkestrel/veneer/gaps.md` § Closed, the selected Board card's contrast readings on its solid fill, and the Nested scroll readings of the examples, the pages, and the Log tail.

### S16: The whole-matrix capture and the re-verdict

**Exit.**

- One whole-matrix capture of every scope from the S5 manifest, after S15, as capture's recommended pass: `capture registry`, `capture frames all`, `capture stale all`, and `capture sheets all --output <dir>` (V2). Record the `frames all` wall, which no run has measured, and take the manifest-size reading after this capture.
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
- Retarget the guide and skill citations of those files in the same change, including the `guides/veneer.md` citation of P7.
- Delete this folder.
