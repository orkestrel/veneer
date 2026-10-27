# Veneer campaign

This file holds the live plan for `@orkestrel/veneer`: the goal, the state, the open decisions, the deferred triggers, and the chunks S4 to S20. `.orkestrel/veneer/README.md` holds the folder map, the read order, and the id law.

## Goal

The user asked on 2026-10-12 for a showcase on Bootstrap and Veneer classes alone, built as working examples, the Harborline pages, and the complete Bootstrap reference. Every need that stock classes cannot meet lands as a proven, registered, documented Veneer addition.

The visual round closes when S16's whole-matrix capture and re-verdict finish and a `verifier` run of the tree-wide gates passes on the tree they judged. S20's publication closes the campaign.

## State

- The engine foundation round closed on 2026-10-23 at commit `4ce8c38`, after four `orkestrel-falsify` rounds and fix rounds R2 to R5; the user waived its tree-wide sweep.
- S2 closed on 2026-10-23 at commit `39fda8e`: the accepted reference organization, the sixteen section renames, the Tagger runtime names, and the `colors` split. `GROUPS` in `app/browser/constants.ts` now owns the tree and the section ids. The commit message carries the audit and the gate the user chose.
- S3 closed on 2026-10-24 at commit `fce40fa`: the interim `journey` and `capture` commands under `tmp/units/`, registry-derived owner tags, state declarations, the per-runner selection request, the parking refusal, and the scoped closing proof. The commit message carries the audit, the gates, the measurements, and each runner file's sha256. `UNSPLIT_CASES` holds 14 mixed cases, and J3 stays one case per section (`.orkestrel/veneer/designs/captures.md` § Rulings). S4 opens on that tree.
- The accepted S3 runner and its fixture closure are tracked at their existing paths; `.orkestrel/veneer/designs/captures.md` § Interim runner owns retention and recovery through S7.
- The next implementation sequence is S4, S5, S7, S6, then S8 onward. Keep every chunk's exit and evidence. S4 supplies independent selections; S5 supplies capture integrity; S7 releases and adopts the complete machinery before the broader S6 enforcement work.
- S4 closed on 2026-10-25 at commit `ddf9a77`, pushed after the user instructed S5, S7, then S6. `.orkestrel/veneer/s4-closeout-audit-verdict.md` accepts the integrated split and named evidence after independent passing audits. Its assertion map remains in `.orkestrel/veneer/designs/captures.md` § S4. The S3 runner remained unchanged through S4. S5 is active.
- S4.1 and S4.2 are green. Mechanical checks, focused ownership and journey checks, section integration, guides, policy, and full browser setup pass; see `tmp/units/s4-j3-verify-7/report.md`. Navigation, registration, contribution, visited-set, accumulated-group, and default-motion controls produce their intended failures. Restored complete J3 passes 111 section journeys plus closing in 420.731 s; its artifact reports 111 expected, passed, visited, and contributing sections. Restored Contents plus closing passes in 10.310 s. Source is restored to its recorded SHA-256; PNGs and source remain stable during verification. See `tmp/units/s4-j3-mutations/report.md`.
- S4.3 is green. The reference split replaces six mixed sources with 28 single-owner successors. Typecheck, formatting, lint, successor execution and closing pass. Six act omissions and four current-mark attribute mutations fail as intended; each current figure also rejects omitted navigation. The restored selection passes 28 successors plus closing in 117.946 s, with unchanged source/PNG inventories and no recorded process left. See `tmp/units/s4-reference-verify-2/report.md` and `tmp/units/s4-reference-mutations/reference-mutation-index.md`.
- S4.4 is green. Shell and arrival successors pass mechanics and declaration proofs. Omission, layout, framing, closed-modal, desktop-bound, geometry-contributor and registration controls fail as intended after correcting ineffective fixtures. Restored light-390 passes 28 successors plus closing in 62.640 s; restored desktop controls pass in 11.199 s. Sources and PNGs stay unchanged during verification; recorded processes exit. Evidence: `tmp/units/s4-shell-verify-2/report.md` and `tmp/units/s4-shell-mutations/index.md`.
- S4.5 is green. The One Half destinations and independent Board, Settings and Records workflows preserve their assertions and exact local journals. Mechanics, declaration proofs and all 13 successors plus closing pass. Action, heading-population, contrast, journal, contributor, registration and picked-population controls fail as intended. Restored declarations pass in 3.707 s; restored successors pass in 50.917 s, with complete nine-destination PACKED coverage and the original 26-step working-example sequence. See `tmp/units/s4-examples-verify-2/report.md` and corrected `tmp/units/s4-examples-mutations/index.md`.
- S4.6 is green. The exception table, validator, exclusive fixtures and name input are retired; ownership rejection is unconditional. Geometry, PACKED, workflow, parking and placement proofs remain. Guide and skill references describe the independent successors. Mechanics, 211 setup cases, 156 section cases, 24 guide cases and 124 policy cases pass; the existing policy skip remains. Omitting the owner guard fails its direct proof, and restored source passes. Evidence: `tmp/units/s4-ownership-verify/report.md`, `tmp/units/s4-ownership-verify-2/report.md`, `tmp/units/s4-ownership-control/negative-report.md`, and `tmp/units/s4-accept-select/report.md`. Select's complete journey and capture pass at light-390; only its declared frame is re-emitted, with unchanged bytes.
- The `state` rule now names destination-owned arrival cases. Keep J3's `innerHeight / 3` arrival bound; S10 settles the guide's "upper quarter" claim.
- S4.7 is green. Select, Forms, Mail and Contents pass their named journey/capture selections; Reference passes across all four variants. Full capture-free phone processes pass 416/416 at light-390 and 288/288 at dark-390, with complete Reference, PACKED, geometry and working-example populations and unchanged 494-input maps. J3-only light-390 capture passes 111 sections plus closing and changes exactly its 114 declared frames. Independent reconciliation reports no issues; all twelve S3 closure hashes match. Measurements and provenance limits are recorded in `tmp/units/s4-acceptance/measurements.md` and `tmp/units/s4-closeout-evidence/verification.md`.
- S4.8 is green. Clean Astra and Sol reviews each confirm all eight integrated claims, with no substantiated outside finding. The objective lane's timing-cost advisory requires no S4 change. The ruling and handoff are in `.orkestrel/veneer/s4-closeout-audit-verdict.md`; immutable reports and routing exceptions remain under `tmp/units/s4-closeout-review/`.
- This session owns Veneer, test, guide, form, table, html, and workspace, and carries scaffold changes under W8.
- Versions live in `package.json`, gate results in the commit that ran them, and sibling states in their repositories.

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
- When an `@orkestrel` release supplies the mechanism a gap names, re-pin, adopt it, and close the gap (the `upstream` rule).
- When a Sass release serializes `[aria-current='']` and keeps quoted attribute values, lift the `sass` hold at `~1.105.2` after the recreation's bytes and the conformance fixtures prove unchanged under that release. Read `npm view sass version` at each visit; `src/styles/components/_current.scss` and `src/styles/components/_timeline.scss` select the empty value (commit `ba4aeb5`).
- When a consumer needs tighter display-heading tracking, settle gap 15's API on rendered evidence.
- When the user authorizes a scope expansion, define the consumer and the acceptance contract before you build any item of the scope reservation:
  - dual range: a complete interval accessibility and validation contract;
  - date and time picker grids: locale and time-zone, validation, reset, and complete navigation contracts, with native inputs and `showPicker()` as the baseline;
  - ratings: named native values and keyboard semantics;
  - CSV export, the data-grid keyboard model, view transitions, and computed outputs: the consumer and the acceptance contract;
  - virtualization, including JavaScript virtual scrolling: prove rendered membership, set-size announcements, Table binding, Listbox, Drag, and find-in-page first.
- When a task proposes candidate C13, candidate C14, candidate C15, candidate C16, candidate C17, or candidate C18 as a baseline engine, keep it declined unless the reopen trigger in `.orkestrel/veneer/ideas.md` § uiCookies candidate parts holds.
- When `pins.ts` (scaffold `.agents/skills/orkestrel-publish/scripts/pins.ts`) reports the synthetic `0.0.1` at the vendored `tests/setupPolicy.ts` row, leave it; the row is not a self-pin.

## Sequence

Each chunk names its exit and its evidence. Follow the order of the headings, retaining the chunk ids. Reach green on an implementation chunk before the next opens. Prepare S7's promotion boundary with the S4 unit plan; its implementation and release follow S5. When a chunk closes, remove it from this section, because its evidence lives in the closing commit.

### S5: Scoped captures, integrity

**Current check, 2026-10-27.**
- **Digest cache.** It hashes each input once per pass, and Mail stamping fell from 58 s to 3.36 s.
- **Acceptance runs.** Mail capture and stale (28 frames current), the `--state mail-screen` singleton, and the inherited-flag journey isolation pass.
- **Falsify round.** Two blind Opus lanes, run while Codex is dark, found the `examples:files` stale narrowing, the scoped-artifact preflight, `stale all` with Vue, three unproven refusals, and tracked tests importing `tmp/`. Fix units A and B close them.
- **Checkpoint, 2026-10-27.** The S5 checkpoint commit carries fixes A and B, the tracked interim engine, and these gates:
  - `check`, format, lint, `test:config`, `test:policy`, `test:setup`, `test:guides`, and the runner typecheck all pass;
  - the stale probe passes 116 cases with 1 skipped, and the journey probe passes too.

  The re-audit (`tmp/units/s5-reaudit-verdict.md`) confirms every repaired claim by reading.
- **Remaining, the next session's first unit.** Do these in order, then close S5:
  1. Rebind the registry producer. `REGISTRY_WRITERS` in `tmp/units/s5-registry-proof-prepared/constants.ts` pins `tests/app/browser/integration.test.ts` at its pre-fix digest. Before moving the pin, check that the destinations it derives include the per-invocation artifact `tmp/journey/runs/direct-<uuid>/<variant>.txt`. Brief: `tmp/units/s5-producer-rebind-brief.md`.
  2. Run `tmp/units/s5-refresh-accept-brief.md`: the light and dark producers (about 76 min), Vue, both imports, the Mail and Board recaptures with preflight, the live guide parity case, and `test:setup:browser`. Its first attempt stopped harmlessly at the pin, in `tmp/units/s5-refresh-accept/report.md`.
  3. Close the re-audit's two runtime items (4e and 7e).
- **Guide prose.** § Capture portfolio's prose on the manifest, `--state`, and `stale` moves to S6 by the user's ruling of 2026-10-27 ("All i care about are types, tests, and implementation").

Integrated S5 repairs/review and affected proofs are accepted. Complete Edge phones passed light416/416 and dark288/288; the real importer published611 browser registry entries. Raw Vue passed8/8 and its separate registry contains all four complete variants. Mail's first capture passed its selected cases but closing rejected305 obsolete flat light-390 frames. No stage was stamped. Its after receipt also rejected two undeclared journey-summary writes. Root matched the full orphan diagnostic to the saved flat population and is preparing historical archival with exact original-path recovery; orphan rejection stays unchanged. The next bounded unit archives the pinned flat images, then runs Mail capture and freshness with corrected output declarations. State-only/journey isolation, live guide/adoption gates and scoped commits follow. Raw Vue isolation is accepted and will not repeat. One verifier owns execution per unit; Agent/Study stay excluded. S7 then S6 follow S5.

**Status.** Active. `tmp/units/s5-integrity-contract-report.md` fixes the implementation contracts and maps every exit to a unit. Implement contracts/composition, request/run records, integrity/runner, then readers/guide parity; verify the integrated result independently. Required request identity fields land with their producers and consumers. After registry-affecting edits settle, refresh the complete capture-free phone receipts explicitly; never widen a scoped capture to repair evidence. S7 portability prerequisites are checked separately before release scheduling.

S5.1 is checkpointed at `c53e00f`; S5.2 is checkpointed and pushed at `5b58b78`. S5.2's ordinary verification, declaration control, and Vue isolation control pass with exact restoration. S5.3's BigInt correction retains real hard-link rejection, failed-stamp manifest preservation and recovery. An existing-capture pair demonstrates numeric identity collapse without reconstructing the original failed pair. Preserve the earlier duplicate-output failures and wrapper evidence. S5.4's separate contract boundary passes; its implementation, framing and case-data patches are integrated. The scoped reader checkpoint now passes mechanics, every focused reader case, the complete 100-case stale probe and the affected 70-case journey probe. Complete saved before/after populations match except label/time. See `tmp/units/s5-reader-implementation-verify-5/root-return.md` for exact identities, outcomes, process limits and accepted scope. Fixture-backed guide parity, registry preparation/refresh, integrated acceptance and adoption obligations remain.

The user stops propagation except Veneer and restores S5, then S7, then S6 as the active sequence. Scaffold 0.0.107 is published and accepted at `3dd63df95`; preserve its release and completed consumer evidence in `tmp/units/parallel-adoption/protocol.md`. Leave other consumers' prepared changes untouched and withdraw their queued validation proposal. They are not a prerequisite for S5. Veneer's Scaffold 0.0.107 and audit-required Vite 8.3.5 adoption preserves the S5 source; its affected validation and scoped commit remain required here.

The native and former reader-prefix verifiers remain held. Reuse the registry-only T3 Luna session from `s5-registry-verifier-readiness-2-20261026-r1` for bounded execution. Preserve failed receipts, original patches and consultations. Mixed geometry is nonfatal; image/freshness failures remain fatal and geometry proves no framing intent. Importer proofs, fixture-backed parity and the report-location successor passed. Both authentic phone producers now passed on frozen source. No live guide pass is claimed until browser and Vue registries exist. Closed slots stay closed; Veneer holds the standing host lane following R2's explicit return, subject to process-backed handback on request. Keep every Agent/Study hold and S5 exit.

Registry proof/driver source is under `tmp/units/s5-registry-proof-prepared/`. RegistryTerminal separates observed wall endpoints from monotonic duration. Earlier32/1 and24/9 positive-stage failures remain preserved and unexplained by later passes. Saved observer records expose a later report mtime0.5183ms before its start in an intentional refusal, not reconstructed original causality. Fixture sequencing and reporter upper-fence coverage were corrected without clamping timestamps or changing case budgets. Independent review repairs for reporter-variant and earliest-file-start binding passed real counterexamples, restored controls and affected files. Both actual phone producers, raw Vue and separate live registry imports now pass. Historical private-branch limits remain separate. Defer guide/comment refinement; live parity can now consume both authenticated registries.

**Exit.**

- Scope directories, per-variant records, the post-run manifest with canonical owner, state, and variant tuples, accepted registry inputs, source digests, and the stale classification land.
- A partial run validates exactly its selected union and claims no full acceptance. The missing, duplicate, orphaned, unstamped, own-source-stale, and shared-source-stale controls fail.
- Classify an obsolete owner path as stale or orphaned, never as equivalent evidence. A renamed file is not a fresh capture, and a shared product change stales every frame (V3).
- `capture --state <name>` resolves through the manifest, carried in S3's selection request, and the staleness report covers the selection.
- The Vue journey writes beneath `tmp/captures/vue/` under its own integrity check in `tmp/units/stale.ts` and the preflight's state census, and a flat `vue-home` frame under `tmp/captures/states` reads `orphan`.
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts` read the scope directories, and the preflight derives its declared-state and family lists from the registry with a scope selector, so a reference-only run can pass.
- The manifest-size reading after one full capture moves to S16; S5 runs no all-scope capture.
- Close the UNENFORCED parts of these rules: the capture-row proof of the `state` rule, with its guide row in § Capture portfolio; the scope and capture identity of the `destinations` rule; and the `integrity` rule.
- Verify this chunk against S3's amended design.

**Evidence.** The unit's acceptance list with each control red, the manifest, the preflight and contact-sheet proofs over the scope directories, and the amended design.

### S7: Scoped captures in scaffold

The owned files are in `.orkestrel/veneer/designs/captures.md` § S7: scaffold, and the text amendments are in its § Scaffold changes. Complete this chunk after S5 and before S6.

Unapplied factory preparation is recorded in `tmp/units/s7-factory-prepared/preparation.md` with the generator hunk and the unlaunched `tmp/units/s7-factory-preparation-brief.md`. The current generator lacks the override; the same source/test files carry foreign appServer changes. No Scaffold write, proof execution, or builder launch occurred. Preserve those changes, complete the required brief check under a later grant, and retain the S5-before-S7 implementation boundary.

**Exit.**

- In scaffold, under W8, land the `journey` and `capture` runners and the `stale` script in the `orkestrel-journey` skill with their proofs. Keep the mechanics generic and consume Veneer's registry without hard-coded Veneer groups.
- The dedicated capture command runs the same journeys with `CAPTURE` unchanged at `'1'`.
- The `captures.md` amendment admits an assembled portfolio only when every judged frame is current (V4). Until it lands, judge one whole-matrix run, and use scoped frames for iteration and preflight only.
- The root `appJourney` takes an `override`, and the journey wrapper adopts it (gap 39c).
- Scaffold releases and Veneer re-pins (W10). Veneer's `journey` and `capture` package scripts run the installed built twins, and the local runners retire with their `tmp/probes/journey.test.ts` proof.
- Keep no open-decision gate on this chunk.

**Evidence.** The scaffold release, the adopted pin, and Veneer's journey and capture runs on the twins.

### S6: Enforcement and guide drift

Complete this chunk after S7 and before S8. A defect that prevents S4, S5, or S7 from proving its own exit is repaired in that owning chunk; retain the remaining enforcement work here.

**Exit.**

- Write guide § Capture portfolio's prose on the stamp transaction, run records, `capture --state`, and `stale` with all seven classes. Replace its S4-era "S5 owns capture-manifest" sentence with the V4 limit, and correct its class list. This prose moved from S5 by the user's ruling of 2026-10-27. `tmp/units/s5-fix-c-brief.md` holds the prepared unit.
- Add the responsive `svh-BREAKPOINT-KEY` table and the `overflow-BREAKPOINT-VALUE` table to the guide under the `prose` rule, because the guide states both in prose. Then `tests/guides.test.ts` proves both tables (the `class` rule) and the guide § Styles sheet partial inventory both ways (the `partial` rule), each red under a planted omission.
- Add the parity proof of the `attribute` rule. Its scope is every `data-vn-*` name that an engine writes and a sheet selects: `data-vn-resizing` (written by `VeneerResizer` and `VeneerSplitter`, selected in `src/styles/surfaces/_resizer.scss`), and the Drag names `data-vn-dragging`, `data-vn-over`, and `data-vn-insert`. Register each in `ATTRIBUTE_NAMES` in `src/core/constants.ts`, and read it through the constant in the engine. Hold the splitter orientation attribute on a named allowlist until S10 changes it to `data-vn-vertical` (gap 53). Author markers that engines only read are outside the proof.
- Keep the parity proof over the `ATTRIBUTE_NAMES` tree.
- A heading-boundary proof reads the rendered `h1` population of every destination, with the outer task heading, the Dispatch and Accounts page headers, and the Typography display-heading figure as named exceptions, beside a planted extra `h1`.
- The registry provenance proof of the `provenance` rule runs against a clean registry install.
- Each of these sites carries its guide sentence and an executed assertion together (the `prose` rule): pending-button paint and its spinner width growth; Listbox anatomy on every presenting kind, with the short-viewport exception; Mail recipients and receipts; the shell header's one row at the declared narrow widths; and displayed dates beside the native date field.
- Renamed headings, routes, and guide anchors agree with S2. The `focus-management` reference's removal-confirmation preview meets H10: its dialog takes a subject that destroys nothing, and it keeps its `returnFocus` fallback and `autofocus` demonstration.
- Edit the `check:app:browser` script in `package.json` to run `tsc --noEmit -p configs/app/tsconfig.browser.json`, because its scope holds TypeScript only and scaffold emits `tsc` for this script (the `typecheck` rule). Open no scaffold unit.
- The workbench recipes for Settings' alert slot and Launch's quotes carousel in `skills/enterprise-veneer/references/workbench.md` match their guide contracts (the `recipes` rule).
- The TSDoc on the layer-ownership reader in `tests/setup.ts` points at guide § Styles sheet and § Composition in place of the roadmap.
- Each shipped behavior that holds no proof case is proven, then stated in the guide: the Tree reference list takes its card's width and stays in document flow with no nested scroller; the interface uses English and native select popups keep the operating system's presentation; no page calls the browser's `alert`, `confirm`, or `prompt`.
- Close the UNENFORCED parts of these rules: the responsive tables of the `class` rule, the inventory row of the `partial` rule, attribute registration and constant use of the `attribute` rule, the `typecheck` rule, and the `provenance` rule.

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

The rows copy the stage B verdict in scaffold history: the decision and identity tables under the verdict heading "Open decisions for chunk 3", in the verdict section titled "W4: the Veneer styles inventory" (a scaffold heading, not a tenet). Scaffold carries the verdict in history only; read it with this command:

```text
git -C ../scaffold show d534b8544^:.orkestrel/veneer/browser-stage-b-verdict.md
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
- One re-verdict over `.orkestrel/veneer/designs/reverdict.md`, with S2's accepted ids: the Design lane on a `reviewer` (GPT-6 Astra or GPT-6.1 Sol; Claude Opus 5.5 only where Codex cannot judge the frames, with the reason in the ledger, per W4), the State truth lane on an `analyst` (GPT-6 Astra), and the Inventory lane on a separate `analyst` session after the State truth lane. Run each lane on an agent that did not write the unit under review, in a clean context, and route Prices' design verdict the same way. Prices' states take their own design verdict, line density included.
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

### S18: The Vue face

**Exit.**

- Define the composables that the creator and scope ownership contract calls for. The contract is in guide § Compose browser plugins and § Collaborator properties; guide § Vue entry states the entry.
- Declare Vue an optional peer that only `./vue` reads, admit `vue` and its subpaths, and refuse `@vue/*`.
- A packed consumer under npm, pnpm strict, and Yarn Plug'n'Play proves mounting, updates, ownership, and teardown. The `.` and `./browser` entries are proven without Vue.
- Add no composable without a consumer.

**Evidence.** The distribution and Vue proofs.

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
- Rebuild both showcase pages from the accepted inputs, with verified stamps (the `pages` rule).
- Prepare and verify the release before the user's one-time code is requested, through scaffold's release procedure.
- Verify the served package and a clean consumer.
- After the first publish, carry the first-publish catalog obligation as a scaffold unit (W8, W10): add Veneer to scaffold's catalog with `scaffold catalog --all` in the scaffold checkout, and release scaffold, as scaffold `.agents/skills/orkestrel-publish/references/release.md` states.

**Evidence.** The release commit and the served-package reading.

## Before the acceptance commit

- Scaffold's `.agents/orchestration.md` § .orkestrel layout deletes this folder in the acceptance commit.
- Before that commit, move `tenets.md`, `ideas.md`, `gaps.md`, and § Deferred triggers of this file to a root plan of record, because they outlive the campaign.
- Retarget the guide and skill citations of those files in the same change, including the `guides/veneer.md` citation of the Nested scroll ruling.
- Delete this folder.
