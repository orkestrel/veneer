# Ledger

One row per dispatched unit and per user ruling on routing or scope, in date order, under scaffold `.claude/rules/campaign.md` § Layout. Read each result from its carrier. The engine history and the bench readings through 2026-10-27 are at commit `71b545d`.

- Date is the day the unit ran or the ruling was made.
- Role names the lane by its role in scaffold `.agents/orchestration.md` § Roles. Rows dated before 2026-10-28 keep the lane names and Orchestrator rows they were written with.
- Carrier names what holds the result: a commit in backticks, no change, a ruling that superseded it, a tracked file, or no tracked carrier. A parenthesis after a commit names its repository and that of each bare commit directly before it; every other commit belongs to Veneer.

| Date | Unit | Role | Carrier |
| ---- | ---- | ---- | ------- |
| 2026-10-14 | Capture review: the design judge ruled the portfolio short of the Elements and Mailbox prior art and ranked its shortfalls; review lanes left candidate findings | design judge; review lanes | `f3c9b37` holds the shortfalls and findings; consumed by the verdict dispatch |
| 2026-10-14 | Scaffold 0.0.101 publication | Orchestrator | `1f2eed70e` (scaffold) |
| 2026-10-14 | Portfolio: component run and capture-all run on the accepted tree | Orchestrator | runs on `5aef5e2`: 720 images over 182 states, journeys 537 green and 4 declared skips in 1,938 s |
| 2026-10-14 | Preflight of the portfolio before any lane read it | Orchestrator | `12753a0` |
| 2026-10-14 | Scaffold 0.0.101 visit and re-pin | Orchestrator | `1120ebd`, `c88692a` |
| 2026-10-14 | Verdict over the portfolio: design, state, and inventory lanes, then reconciliation | design, state, and inventory lanes; reconciler | the fix-unit rows that follow |
| 2026-10-14 | Capture provision design: journeys place the `files-over` and `workspace-failed` states | designers; judge | `00d024d`; the unmet override request for the journey project factory is gap 39c in the `.orkestrel/veneer/gaps.md` file |
| 2026-10-14 | Test listeners: window error listeners removed through `removeEventListener` calls | builder | `73509c3` |
| 2026-10-14 | Capture harness: journeys place every portfolio capture | builder; reviewer | `00d024d` |
| 2026-10-14 | Form summaries: required marking in the label and a fixed Show password toggle | builder | `bd5406f` |
| 2026-10-14 | Settings: one control bar, failure and conflict as alerts | builder | `fd6d03f` |
| 2026-10-14 | Files and Workspace: state that tells the truth | builder | `efed52a`, `ac5a1cb` |
| 2026-10-14 | Scroll-edge cue | builder; mover | `a2c76b3`; reverted by `b76f620` |
| 2026-10-14 | Records table | builder | `9aa9b7c` |
| 2026-10-14 | Scroll-edge removal under P7 | Orchestrator | `b76f620`; cross-file theme isolation: a Files theme-color case reads red when an earlier test file in the same `app:browser` run leaves One Half's primary set |
| 2026-10-15 | Accounts and Dispatch tables | builder | `77e3b12` |
| 2026-10-15 | Harborline pages | builder | `f8a77dd` |
| 2026-10-15 | Autocomplete touch race | debugger | `d1ab90c` |
| 2026-10-15 | Focus ring and boundaries: opt-in contrast classes | builder | `d7e6925`; the `contrast-focus` class left the library under P5 in `8487696` |
| 2026-10-15 | Inert removal | fixer | `42b0054` |
| 2026-10-15 | Splitter: quiet divider, one ring, Files split capped at 55% | builder | `492d85e` |
| 2026-10-15 | Accessible names, pages: example placeholders and reader's-words labels | builder | `24f09f1` |
| 2026-10-15 | Accessible names, reference | builder | `bb55173` |
| 2026-10-15 | Reference specimens | builder | `31de896` |
| 2026-10-15 | Objective review of the lanes substitute engines held: pages and shell, examples, reference, inventory | astra | `1ad5c55` |
| 2026-10-15 | Objective review gaps, including Dispatch's drawer named Views | builder | `1ad5c55` |
| 2026-10-15 | Review of the objective review gaps | reviewer; skeptic per finding | `f02423f` |
| 2026-10-15 | Review repairs | builder | `f02423f` |
| 2026-10-15 | Parallel design lanes from `1ad5c55`: lib (shared classes, opt-in contrast outline), shell (status sentences stay visible, Overview plate links and gallery, Go to's Ctrl K hint and key-hint footers, compact pills, no scroll inside a scroll narrower than the `lg` breakpoint), reference, examples (Board's Move dropdown, Settings, Records), access (Sign in's testimonial and trust row), mail (Article's fixed Share address), dispatch (metric info buttons and Switch to stay), files | builder | lib `ddf3ad3`; shell `affb2af`; reference `aeaae4c`; examples `38bffea`; access `afba1b4`; mail `192395e`; dispatch `92eac59`; files `c146fda` |
| 2026-10-15 | Research lanes from `e081a07`: toast, commands, overlay, listbox, styles2, tags, tree; the user relaxed H4 for the Tagger (research E5) and the Tree (research E4); E4 holds the standing rule | builder | toast `21640fa`; commands `6953db7`; overlay `0aba624`; listbox `83c2140`; styles2 `6c5fde8`; tags `53857f9`; tree `94ea317` |
| 2026-10-15 | Upstream table: pager bindings, expand-all, sort-priority wording | builder | `cc853b6`, `38e555d` (table) |
| 2026-10-15 | Upstream form: one sentence per failed constraint, password reveal, read before paint, presented-control signal, blur deferred under a pointer press (gaps 19, 20, 33, 37a, 40) | builder | `92fd6fd` (form) |
| 2026-10-15 | Release of table 0.0.10 and form 0.0.11, with Veneer re-pin | Orchestrator | `79e9332` (table), `0ec6e9f` (form), `140f095` |
| 2026-10-15 | Integration lanes: adopt the Toaster, Tagger, table pager, form fixes, overlay focus, clear command, and keycap on the pages | builder | mail `f2f3b7a`; dispatch `d75cf12`; access `d8c8bf8`; examples `103e49c`; harness `e0a26b6`; shell `feb522a`; reference `aef02c5` |
| 2026-10-15 | Form open-list field and release of form 0.0.12, with Veneer re-pin | builder; Orchestrator | `dbf2e6d` (form), `8f0bfd4` |
| 2026-10-15 | Final lanes: final-engine (plain-field clear route, Compose recipients), final-shell (Copier results, palette keycaps), select | builder | final-engine `4e36b58`; final-shell `8a5449d`; select `5159737` |
| 2026-10-15 | Mobile and reference rulings: mobile lane and reference rewrite (`reference-ia` fan-out) | Orchestrator; builder | `4affb0c`, `3eab885`, `9e587d6` |
| 2026-10-15 | Reference units on main: ref-foundations, ref-figures-b, ref-customize, shell-fix, ref-start, table-rows | opus; builder | ref-foundations `5e14fc3`; ref-figures-b `0de9158`; ref-customize `3b603e6`; shell-fix `9e8b34e`; ref-start `f9dfd58`; table-rows `7aac01b`; autocomplete tokens `452ccb9`, `a2a7857` |
| 2026-10-15 | Fidelity refinement plan under B4 and P6: rf-focus, rf-shell, rf-pages, rf-select, rf-parts, rf-marks, rf-parity | Orchestrator | the unit rows that follow |
| 2026-10-15 | Upstream table expand request: cancelable `expand` request beside sort's | builder | `d5b771e` (table) |
| 2026-10-15 | Review of the table expand request | reviewer | `05d2b70` (table) |
| 2026-10-15 | Release of table 0.0.11, with Veneer re-pin | Orchestrator | `c941ae5`, `639d85a` (table), `7698668` |
| 2026-10-15 | Confirm on main: the Confirm engine and Workspace Remove | opus | `375e1ba` |
| 2026-10-15 | Relaunch after the session handoff: rf-focus, rf-shell, rf-pages, and the rf-spy verification on main | Orchestrator | `96171a6` |
| 2026-10-15 | rf-pages: Files window, pane headers, and the Accounts, Dispatch, and Mail empty states | builder | `edf9402` |
| 2026-10-15 | Journey baseline on main at `96171a6` | Orchestrator | no change; light-1280 journeys read 115 of 120 green |
| 2026-10-15 | rf-shell: collapsed Contents, autofill guard, Veneer badge audit | opus; verifier | `291e69d`, `b19075c` |
| 2026-10-15 | rf-shell integration: Contents reading through collapsed groups | Orchestrator; verifier | `fd90fbb` |
| 2026-10-15 | Confirm inventory of button-triggered actions | grok | `16f9e1e`, `277421d` |
| 2026-10-15 | Review of the Confirm inventory | reviewer | `16f9e1e`, `277421d` |
| 2026-10-15 | Confirm reconciliation under H10: unguarded page actions and Confirm engine defects | Orchestrator | `16f9e1e`, `a1e495d` (pages); `277421d`, `db06140` (engine) |
| 2026-10-15 | rf-focus: one Bootstrap focus ring everywhere | opus; verifier | `8d01f7f`, `20a8724`; `3924600` reverted by `0b5ad4f` |
| 2026-10-15 | Confirm engine: conditional arming, named and focused armed button | builder; reviewer; Orchestrator | `277421d`, `db06140` |
| 2026-10-15 | rf-marks: status glyphs, sequences, alert toast | builder; verifier | `c4b16ec`, `2d8e268` |
| 2026-10-15 | toaster-paint: alert toast paint keyed on the Toaster's own attributes | builder | `79079dd` |
| 2026-10-15 | rf-pages: page headers and the empty-state recipe | builder; Orchestrator | `edf9402`, `58f833a`, `91d8d44` |
| 2026-10-15 | table-close: detail rows close through Collapse | builder; reviewer; Orchestrator | `532f869` |
| 2026-10-15 | rf-parts: chip, keycap, flush, meter, contrast, and busy parts | builder | `324036c`, `b45f689` |
| 2026-10-15 | parts-fixups from `b45f689` | builder | `5546684`, `7807aaa` |
| 2026-10-15 | User feedback on Go to, the Command palette, and the focus ring | Orchestrator | P5; `7a369fb` |
| 2026-10-15 | Focus ring ruled: every pack draws Bootstrap's ring | Orchestrator | P5; `2ccd3ad` |
| 2026-10-15 | Main-checkout repair: restored the `responsive: true` setting on the `align-self` entry in the `src/bootstrap/_utilities.scss` file and rebuilt both dist sheets | Orchestrator | no change; no diff against the `HEAD` commit |
| 2026-10-15 | onehalf-halo: One Half's focus halo and focus border by Bootstrap's formula | builder; Orchestrator | `2ccd3ad`, `4273285`, `5765929` |
| 2026-10-16 | rf-overflow: responsive overflow utilities | builder | `5527947`, `2c34372` |
| 2026-10-16 | Review of Copier and Resizer | reviewer | `6fb0bf9`, `8847f67` |
| 2026-10-16 | engines-fix: Copier's shared label, Resizer's drag end | builder; Orchestrator | `6fb0bf9`, `8847f67` |
| 2026-10-16 | rf-select: solid selection everywhere under P6 | opus; Orchestrator | `6f96d9c`, `bac985b` |
| 2026-10-16 | Palette layout: design, then build | planner; builder | `7a369fb`, `85e9d5b` |
| 2026-10-16 | Overflow section: matrices per axis | builder; planner | `fdd914d`, `ea0f400` |
| 2026-10-16 | Confirm on pages: every button-triggered destructive action, Accounts bulk Undo receipt | opus; Orchestrator | `16f9e1e`, `a1e495d`, `1f0db07` |
| 2026-10-16 | tags-reset: the Tagger draws its restored chip after a form reset | builder; Orchestrator | `7125bf8`, `1832a8e` |
| 2026-10-16 | focus-scope-removal: the `contrast-focus` class leaves the library | opus | `8487696` |
| 2026-10-16 | Review of focus-scope-removal | reviewer | `8487696`, `ebb024c` |
| 2026-10-16 | focus-scope-removal fixups | builder; Orchestrator | `8487696`, `ebb024c` |
| 2026-10-16 | Main gate on `ebb024c` | verifier | `94ef70f` repaired its reds, among them the barrel pin from `3d8d465`; journeys read 115 of 119 at light-1280 and dark-390 |
| 2026-10-16 | rf-parity: skill, guide rows, and plan in line with the refinement | builder; Orchestrator | `779a29a`, `42dc75f` |
| 2026-10-16 | journey-repair: journeys, barrel pin, and outline hover against the refined design | opus | `94ef70f`; the census reads the specimens added in `0ff1cd1`; journeys 119 of 119 green at light-1280 and dark-390 |
| 2026-10-16 | Review of journey-repair | grok | `94ef70f` |
| 2026-10-16 | journey-repair fixups | builder; Orchestrator | `94ef70f`, `cfb9973`; evidence in the directory |
| 2026-10-16 | Recapture of the portfolio | Orchestrator | no change; stopped during light-1280 after the popup-specimen report |
| 2026-10-16 | Popup specimens report: listbox anatomy, with a showcase-wide guard | Orchestrator; builder | `c5220c1`, `7276f1f` |
| 2026-10-16 | Review of listbox anatomy | grok | `c5220c1`, `7276f1f` |
| 2026-10-16 | Editable table terrain: form, table, flush control, and the examples that join them | grok | `e76ddb3`, `05508e3` |
| 2026-10-16 | Editable table design: Prices | planner | `e76ddb3`, `05508e3` |
| 2026-10-16 | Session exit plan | Orchestrator | superseded by the session close of 2026-10-18 |
| 2026-10-16 | Re-verdict items: collection, then reconciliation of both runs | grok | the `.orkestrel/veneer/designs/reverdict.md` file |
| 2026-10-16 | Law in every brief | Orchestrator | W1, W2 |
| 2026-10-16 | Main gate on `1f0db07` | verifier | no change; ended at the harness's 30-minute limit after 1013 passing `app:browser` cases |
| 2026-10-16 | prices-build, ended by the session limit | opus | no change; no report |
| 2026-10-18 | Session close at the user's request | Orchestrator | no change; merged branches and the `elements` and `mailbox` folders deleted |
| 2026-10-18 | prices-build, continued from the worktree's edits: Prices, an editable price table | opus | `e76ddb3` |
| 2026-10-18 | Review of prices-build | grok | `e76ddb3` |
| 2026-10-18 | prices-fixups | builder; Orchestrator | `e76ddb3`, `05508e3` |
| 2026-10-18 | Scoped captures design: scopes with drill-down, runner, manifest | Orchestrator; planner | the `.orkestrel/veneer/designs/captures.md` file |
| 2026-10-18 | prices-journey: Prices states, journey, and documents | builder | `4c797fb`, `5265237`, `eddf4b1` |
| 2026-10-18 | Main gate on `eddf4b1` | verifier | `cb4c9ba` repaired its one red; journeys light-1280 and dark-390 in one process read 242 green in 1,468 s |
| 2026-10-18 | table-scope: table-control queries scoped to their own table | builder | `cb4c9ba` |
| 2026-10-18 | Session close: ledger, handoff, scoped-capture design, rebuilt showcase | Orchestrator | `8ebf223` |
| 2026-10-18 | Review of the unpushed chooser commits for test 0.0.26 | grok | `b10ed1c`, `7130765` (test), held for 0.0.27 |
| 2026-10-18 | Test 0.0.26: visit, gap 68a refusal of a repeated placement, release | Orchestrator; builder | `90f46a7`, `5fd4138` (test); `441f9bd`, `b041cca` record the wave |
| 2026-10-18 | Helper inventory of Veneer's setup modules, then the extraction design | grok; planner | `45a17dc`, `2c45f81`, `af4e857`, `f398bf5`, `65d9624`, `483f0e7`, `449a37a`, `2899564` (test); the refused and kept helper candidates are evidence in the file |
| 2026-10-18 | `createKeyboardEvent` extraction | builder | `2c45f81` (test), `7cc6255` |
| 2026-10-18 | The `chooseFiles` function moved into the server helpers | builder | `af4e857` (test) |
| 2026-10-18 | Browser helpers split into journeys, captures, colors, and sheets modules | builder | `f398bf5` (test) |
| 2026-10-18 | Color helpers: the `readColorContrast` and `collectSelectorClasses` functions | opus | `f254c0b`, `65d9624` (test), `0b58b1e` |
| 2026-10-18 | Review of the color helpers | grok | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Pointer and focus helpers: the `parkPointer`, `walkFocus`, `collectTabStops`, and `waitForStability` functions | builder | `a34e2bf`, `483f0e7` (test), `17797af` |
| 2026-10-18 | Pointer and focus helpers close: Article duplicate placement and redundant parks | builder | `d49f4b9`, `9bd5bb5`, `e621619` |
| 2026-10-18 | Review of the pointer and focus helpers | grok | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Fixups for the color and pointer reviews | builder | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Capture helpers: the `settleCapture` function and the scroll readers, before the placement ruling | opus | no change; stopped for an import-graph placement ruling |
| 2026-10-18 | Capture helpers, after the placement ruling | opus | `449a37a` (test), `1c1f68b` |
| 2026-10-18 | Review of the capture helpers | grok | `f62a1c4` (test) |
| 2026-10-18 | Protocol helpers: the `sendProtocol` reply and the `readProtocolPoint`, `readProtocolNode`, and `readAccessibilityNode` functions | builder | `2899564` (test), `f715a68` |
| 2026-10-18 | Fixups for the capture helpers review | builder | `f62a1c4` (test) |
| 2026-10-18 | Review of the protocol helpers | grok | `9802615` (test) |
| 2026-10-18 | Fixups for the protocol helpers review | builder | `9802615` (test) |
| 2026-10-18 | Helpers gate: package and Veneer lanes | verifier | `e3e3462`; both lanes green apart from the native file choice proofs |
| 2026-10-18 | policy-mirror: unmirrored app tests moved to the places their scopes name | builder | `276383d`, `c188c08` |
| 2026-10-18 | Selective recapture terrain: what a filtered `CAPTURE=1` run costs and breaks | grok | `25196cf`, `bf77076` |
| 2026-10-18 | Showcase rebuilt on `c188c08` and after the Prices merge | Orchestrator | `8ebf223` |
| 2026-10-18 | One placement per state, guarded in every journey run (the `capture-once` lane; duplicates from `3eab885`) | builder | `25196cf`, `bf77076` |
| 2026-10-19 | Chooser scaffold design: a presence-owned commands seed | planner | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Chooser scaffold hook from `4d67f0f32` (scaffold) | opus | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Review of the chooser scaffold hook | grok | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Chooser scaffold hook fixups | builder | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102: fast-forward of the Bindings chain and the hook, fresh-clone fix, migration probe | Orchestrator | `5ae2e8d8f`, `97eea2ea3` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 audit of the chain and the hook | analyst | no change; the gate settled its open claim |
| 2026-10-19 | Scaffold 0.0.102 review of the chain and the hook | reviewer | `06f329115` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 fixes: the seed's type proof and the declared-package wording | builder | `06f329115` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 gate: the `prepublishOnly` chain in a standalone clone | verifier | no change; every step exited 0 in 862 s |
| 2026-10-19 | Scaffold 0.0.102 preparation and publication | Orchestrator | `19671436e` (scaffold) |
| 2026-10-19 | Test 0.0.27: chooser through the commands hook, extracted helpers, audit fix rounds, release | Orchestrator; analyst; builder | `8ebaae3`, `f307bed`, `afc64ef`, `d99e99f`, `bf7e7a1`, `84af7d0` (test) |
| 2026-10-19 | Veneer adoption of test 0.0.27 and scaffold 0.0.102: helpers lane merge | Orchestrator | `621a2c1` |
| 2026-10-19 | Dissolution of the audit, design, and behavior-contract files into their owners | Orchestrator; analyst | `8a2517d` |
| 2026-10-19 | Engine spread and bounded lanes | Orchestrator | W3, W5 |
| 2026-10-19 | uicookies collection fetch, inventory, and catalog | analyst | the `.orkestrel/veneer/research/uicookies.md` file |
| 2026-10-19 | Reference plan design: blind planner and analyst lanes | planner; analyst | `2672be8` |
| 2026-10-19 | Reference plan falsify round over the reconciled proposal | falsify lenses | `2672be8` |
| 2026-10-19 | Reference plan rulings by the user: plain avatar, Timeline inside steps-timeline, one review per section, dedicated capture command, checkpoints for stock sections, journey and capture selectors at S3 | Orchestrator | `2672be8`; gap 70 in the `.orkestrel/veneer/gaps.md` file |
| 2026-10-20 | Scaffold 0.0.104 visit: Veneer | Orchestrator | `301213e`, `739ea9c`, `21c2d11` |
| 2026-10-20 | Scaffold 0.0.104 visits: html and workspace, taken with no bump | Orchestrator | `238258b` (html), `3e4118d` (workspace) |
| 2026-10-20 | Sass hold at 1.105.2 while 1.106.0 refuses empty attribute values | Orchestrator | `ba4aeb5` |
| 2026-10-21 | Test 0.0.29 visit: Scaffold 0.0.104, `vitest` peer moved to the `^4.1.12` range | Orchestrator | `7974241`, `17a934b` (test) |
| 2026-10-21 | Tab-traversal step through a segmented native date or time input | astra | `85edb4a` (test) |
| 2026-10-21 | Review of the Tab-traversal fix | reviewer | `a821300` (test) |
| 2026-10-21 | Guide 0.0.25 visit | Orchestrator | `89c3fc8`, `3dc458c` (guide) |
| 2026-10-21 | Form 0.0.13 and table 0.0.12 visits | Orchestrator | `9a4754a` (form), `1fd3129` (table) |
| 2026-10-21 | Review of the test, guide, form, and table releases | reviewer | `17a934b` (test), `3dc458c` (guide), `9a4754a` (form), `1fd3129` (table) |
| 2026-10-21 | Publication of test 0.0.29, guide 0.0.25, form 0.0.13, and table 0.0.12 with one code | Orchestrator | no change; the user published the releases |
| 2026-10-21 | Development re-pins of guide 0.0.25 and test 0.0.29 in test, guide, form, table, html, and workspace | Orchestrator | `a6b34f0` (test), `0c8cdad` (guide), `fb00f91` (form), `0c034c7` (table), `31ce2ed` (html), `b1a5e09` (workspace) |
| 2026-10-21 | Veneer adoption: statechart reading for reachable controls, re-pin to test 0.0.29, guide 0.0.25, form 0.0.13, and table 0.0.12, contended Prices and Records budgets sized to 30 s | Orchestrator | `c3a2c67`, `2e7ab65` |
| 2026-10-21 | Closing sweep of uncited scratch files in Veneer, test, guide, form, table, html, and workspace | Orchestrator | `ccdfce7`; the sweep deleted 2,063 uncited files in Veneer and 915 in test, guide, form, table, html, and workspace |
| 2026-10-21 | Sweep checkers and skeptics over the uncited reports and the research corpora | checker; skeptic | no change; no unrecorded idea found |
| 2026-10-21 | Removal of dead scratch-file citations from the ledger, with verification | writer; verifier | `ccdfce7` |
| 2026-10-21 | Handoff cold readers; the 2026-10-20 handoff text is in `0297636` | readers | `ccdfce7` |
| 2026-10-22 | Engine absorb: 22 readers over bounded regions, 4 maps, 8 skeptic lanes, 1 critic; the helper distillate and the Bootstrap 5.3.8 source reading by one reader each | distiller; synthesizers; skeptics; critic | `4ce8c38` |
| 2026-10-22 | Engine foundation design: blind planner and analyst lanes on one brief; reconciled by the Orchestrator | planner; analyst | `4ce8c38`; `ideas.md` ideas 202 to 208 |
| 2026-10-22 | Engine foundation unit U1: one nearest-scope rule and the host contract | opus; verifier | `01a6f77` |
| 2026-10-22 | Engine foundation unit U2: the error code list, the branded error and guard, the form and table family codes | opus; verifier | `c5f074d` |
| 2026-10-22 | Engine foundation unit U3: one `ATTRIBUTE_NAMES` tree and every marker read through it | builder; verifier | `6a28c31` |
| 2026-10-22 | Engine foundation unit U4: the `defer` member of `PluginInput` and the plain Form and Table plugins | opus; verifier | `1452170` |
| 2026-10-22 | Engine foundation unit U5: one plugin factory shape, realm-aware guards, `emitEvent` in the element's realm, the shared factory doc sentence | builder; verifier | `60f2389` |
| 2026-10-22 | Engine foundation unit U5b: the form, table, and input hosts through realm-aware guards | builder; verifier | `f9162c5` |
| 2026-10-22 | Engine foundation unit U6: Copier, Time, Wake, and Fullscreen project their own state, declare cancelability, and release last (re-run after a rate-limit stop) | builder; verifier | `f0bed3c` |
| 2026-10-22 | Engine foundation unit U7: the `class` projection category replaces `VeneerClassState`; Form and Table own first, declare cancelability, and Table renders at construction | builder; verifier | `4e07e22` |
| 2026-10-22 | Engine foundation unit U8: Drag claims its key, owns its constructed peers, and emits one gesture per step | opus; analyst; verifier | `5d2b3fa` |
| 2026-10-22 | Engine foundation unit U8b: the Drag fix from the objective audit (release after peer teardown, re-entrant construction refused, transfer `reduce`, options resolved once, qualified step sentence) | astra | `5d2b3fa` |
| 2026-10-22 | Engine foundation unit U9: one listbox anatomy contract, `supportsListboxPopover`, Tagger `MANUAL`, the refresh, show, and refusal docs | builder; analyst; verifier | `0fbaf49` |
| 2026-10-22 | Engine foundation unit U9b: the listbox fix from the objective audit (demand-driven traversal, empty row from the match result, collapsed-refresh revalidation) | astra | `0fbaf49` |
| 2026-10-22 | Engine foundation unit U6b: the U6 and U7 lifecycle fix from the objective audit (projection refusal after teardown, reconcile after notification, construction rollback, partial-bind cleanup) | analyst; astra; verifier | `8ea348b` |
| 2026-10-22 | Engine foundation unit U1b: one owning scope per routed dispatch, clear rechecks service (from the objective audit of U1 to U5b) | analyst; astra; verifier | `d4974b3` |
| 2026-10-22 | Engine foundation unit U5c: native brand checks in the realm guards, family codes for component-imposed refusals, marker names through `ATTRIBUTE_NAMES`, `{}` Veneer factory defaults (from the same audit) | astra; verifier | `cc3873e` |
| 2026-10-22 | Engine foundation units U10 to U14 in parallel lanes, with fix units U10b, U11b, U13b: seven small engines, `resolveCollaborator`, Bootstrap TSDoc, `let` removal and three walk helpers, guide parity | builder; astra; verifier (runner); analyst; reviewer | `506d244` |
| 2026-10-22 | Engine foundation unit U15: every DOM and event type test through a native brand-check guard | astra; builder; verifier (runner) | `4bbd407` |
| 2026-10-22 | Engine foundation falsify round 1 at `4bbd407` and fix round R2 (U16 to U19 with U18b): trigger-owner routing, engine rollback and options, the attribute boundary, stack-safe walks | analyst; reviewer; astra; builder; verifier (runner) | `ceaa93d` |
| 2026-10-22 | Engine foundation falsify round 2 at `ceaa93d` and fix round R3 (U20 to U22): admissions before callbacks, native-rooted stack-safe walks, Tagger order, Toaster teardown isolation, deferral cleanup, lifecycle and surface docs | analyst; reviewer; astra; builder; verifier (runner) | `b3a33c7` |
| 2026-10-22 | Parallel writer lanes under one message protocol from U10 onward: a protocol file, a roster, and one runner lane owning every process, coordinated with `t3_thread_send` | Orchestrator | the `orkestrel-parallel` skill, written uncommitted into scaffold for the scaffold session to review; the adoption file `PARALLEL.md` is untracked in Veneer |
| 2026-10-23 | Engine foundation falsify round 3 at `b3a33c7` and fix round R4 (U23 to U25): live sibling walks, Bootstrap's Scrollspy order, the recursion census, isolated owner teardown with `executeCleanup`, stack-safe Drag peer teardown, the deferral snapshot, Follow's committed state, the routing docs, and the parameter law | analyst; reviewer; astra; builder; verifier (runner) | `a41ab1d` |
| 2026-10-23 | Engine foundation falsify round 4 at `a41ab1d` and fix round R5 (U26): live-owner and authored-options refusal before options in Combobox and Intake, the constructor census, and the walk, count, Follow, and options docs; closed by a mutation probe under the size gate | analyst; reviewer; builder; verifier | `4ce8c38` |
| 2026-10-23 | The user waived the chunk's tree-wide `verifier` sweep; the round closed on the scoped closing gates of fix rounds R2 to R5 and the R4 `light-1280` journey run (121 cases) | Orchestrator | no change; the user's ruling |
| 2026-10-23 | Scaffold 0.0.105 at the user's request: the `orkestrel-parallel` skill with its § Parallelism amendment and the `verifier` runner charter, the `@orkestrel/test` and `@orkestrel/guide` re-pins, and the `catalog --all` refresh; the user retired Veneer's and scaffold's `PARALLEL.md` files; published from the clone with the user's one-time code and served as `latest` | analyst; analyst (re-audit); verifier | scaffold `31f992942`, `4a5e0d7ee`, `94ab0939e`, `9fd825216`, `b40ed8a65` |
| 2026-10-23 | S2: the accepted reference organization and names, from the `s2-apply` brief with its eight Tagger answers, Text opacity in Colors, and the three capture exceptions kept | astra | `39fda8e` |
| 2026-10-23 | S2 `orkestrel-falsify` round: ten claims; FAIL 7, 8, 10 with outside findings O1 (`text-reset`) and O2 (the Tagger event pin) | reviewer; checker | `39fda8e` |
| 2026-10-23 | S2 fix unit F1 (six findings, three closed by mutation probes) and the reviewer's re-audit of the repaired claims: PASS | astra; reviewer | `39fda8e` |
| 2026-10-23 | S2 gate, scoped by the user's choice: `format:check`, `lint:check`, `check`, `build`, every non-journey project, and the whole journey file at `light-1280` (121 cases); GREEN, tree unchanged | verifier | `39fda8e` |
| 2026-10-23 | S3 absorb: the captures design read against the tree; 47 drift rows, skeptics on each, and a completeness critic | readers; reconciler; skeptics; critic | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 tag probe: eight Vitest facts executed in browser mode | astra | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 design round on the fourteen open shapes | planner; analyst | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 design amendment and its fix round from an adversarial verifier (21 findings held) | opus; checkers; skeptics | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 U1 probe: the file-level `beforeAll`, singleton `it.each`, and the guide lexer | builder | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 U2 helpers in `tests/setupBrowser.ts` and its proof, with fix F1 (variant-conditioned unsplit states) | astra | `fce40fa` |
| 2026-10-23 | S3 U3 wrapper `configs/app/vite.journey.config.ts`, with fixes F1 (typed selection) and F2 (ENOENT-only capture listing) | builder | `fce40fa` |
| 2026-10-23 | S3 U4 runner under `tmp/units/` and its probe, with fix F1 (labeled project names); the files stay untracked until S7 | astra | `fce40fa` records each file's sha256 |
| 2026-10-24 | S3 U5 journey annotations, recorded portfolios, the parking refusal, and the scoped closing proof, with the Orchestrator's scope extension over the `UNSPLIT_CASES` rows; the full `light-390` run passed 250 cases | astra | `fce40fa` |
| 2026-10-24 | S3 U6 prose and the boot case's removal | builder | `fce40fa` |
| 2026-10-24 | S3 U7 acceptance: six runner controls and the gates; GREEN | verifier | `fce40fa` |
| 2026-10-24 | S3 `orkestrel-falsify` round: eleven claims; reviewer FAIL 3, 5, 11; checker FAIL 8, ruled by design (the boot case's ordered removal) | reviewer; checker | `fce40fa` |
| 2026-10-24 | S3 fix A1, the per-runner selection request: round 1 stopped on a brief that contradicted the design, round 2 built it, round 3 repaired the wrong-pid proof and closed by a mutation probe | astra | `fce40fa` |
| 2026-10-24 | S3 fix A1 independent pass: seven mutations; FAIL 4 (the wrong-pid proof), repaired in A1 round 3 | reviewer | `fce40fa` |
| 2026-10-24 | S3 pre-commit gate: `git diff --check`, format, lint, `test:policy`, `test:guides`, and the campaign sweep; GREEN | verifier | `fce40fa` |
| 2026-10-24 | The user accepted S3 and ruled V8: J3 stays one case per section on the 1,403.0 ms boot cost | Orchestrator | `fce40fa`; `.orkestrel/veneer/designs/captures.md` § Rulings |
| 2026-10-24 | Check the shortest responsible path to S7: S4, S5, S7, then S6; preserve the accepted runner; prepare portability and generator ownership before extending it | analyst | no tracked carrier |
| 2026-10-24 | Preserve the accepted S3 source at its existing paths and align the campaign sequence and S7 promotion preparation | Orchestrator | `.orkestrel/veneer/plan.md` § State; `.orkestrel/veneer/designs/captures.md` § Interim runner |
| 2026-10-24 | Verify S3 staged blobs, working files, and recovered bytes against the accepted digests; check the revised sequence and campaign sweep; recheck the final recovery citation and ledger | verifier | `409b77d` |
| 2026-10-24 | Handoff cold read: two blind readers opened S4 from the record alone, answered the state, first actions, routing, constraints, untracked dependencies, and rulings correctly, and found 20 record defects | analyst; analyst | `.orkestrel/veneer/plan.md` § State, the S4 open points |
| 2026-10-24 | Handoff prose fix: two guide sentences S3 left stale, the workbench's One Half state names, and a test's unit-run directory | builder | `guides/veneer.md`, `skills/enterprise-veneer/references/workbench.md`, `tests/setupBrowser.test.ts` |
| 2026-10-24 | Cleanup W14 audit of the `tmp/` deletion manifest: FAIL 1 (two memory-resolved citations and the runner's stage outputs) and 3 (the loose files unread) | reviewer | no change; the stage outputs stay |
| 2026-10-24 | Cleanup reconciliation of 34 loose `tmp/` files: PROMOTE 5, DELETE-OK 29 | analyst | `.orkestrel/veneer/ideas.md` ideas 221 to 232; `.orkestrel/veneer/tenets.md` § Provenance |
| 2026-10-24 | User accepted the S4, S5, S7, S6 reorganization and instructed implementation; committed and pushed the preservation and sequence checkpoints | Orchestrator | `409b77d`; `7cf6060` |
| 2026-10-24 | Map each actual mixed case to independently selectable successors, preserving its assertions and the complete census | analyst | `.orkestrel/veneer/designs/captures.md` § S4. |
| 2026-10-24 | Settle the portable runner's host contract, config loading, generated override, and interruption proofs before S4 code | analyst | `.orkestrel/veneer/designs/captures.md` § S7. |
| 2026-10-24 | S4 failing-first selection: Select J3 matched no executable case; after the host test lane cleared, Board parked before a body ran and left every frame unchanged | verifier | no tracked carrier |
| 2026-10-24 | Implement S4.1 and S4.2: per-section J3, independent registration and contribution census, Reference composition and Contents accumulation | astra | verification pending |
| 2026-10-24 | Verify J3: mechanical gates, focused setup, Select journey and capture, Reference composition, and Contents accumulation pass on unchanged implementation bytes. Select capture changes only its requested frame; journeys change none. External host contention interrupts section integration; guide, policy, and full setup proofs remain unrun. Prepare these proofs through a serial driver, bounded boundary process scans, and no automatic retries following the user's terminal-launch constraint. The child-task channel rejects the successor dispatch; no test starts. Mutation controls and broader S4 acceptance remain pending. | verifier; Orchestrator | no tracked carrier |
| 2026-10-24 | S4.1 and S4.2 mutation controls and restored proofs: navigation, registration, contribution, visited-set, accumulated-group, and default-motion controls fail as intended; complete J3 passes 111 sections plus closing | verifier | `ddf9a77` |
| 2026-10-24 | S4.3 reference successors: six mixed reference cases become 28 single-owner successors | builder; verifier | `ddf9a77` |
| 2026-10-25 | S4.4 shell and arrival successors: 28 successors with geometry, framing, and registration controls | builder; verifier | `ddf9a77` |
| 2026-10-25 | S4.5 One Half destinations and independent Board, Settings, and Records workflows; complete `PACKED` coverage | builder; verifier | `ddf9a77` |
| 2026-10-25 | S4.6 ownership: exception table retired, unconditional ownership guard, guide and skill citations updated | builder; verifier | `ddf9a77` |
| 2026-10-25 | S4.7 acceptance: Select, Forms, Mail, Contents, Reference across four variants; full phones light 416/416, dark 288/288 | verifier | `ddf9a77` |
| 2026-10-25 | S4.8 closing audit: objective and subjective lanes PASS on eight claims | analyst; reviewer | `ddf9a77` |
| 2026-10-25 | Scaffold parallel-instruction amendment released as `@orkestrel/scaffold` 0.0.107 | builder; reviewer; verifier | scaffold `3dd63df95` |
| 2026-10-25 | Scaffold 0.0.107 adoption prepared across 43 consumer repositories; their sessions pushed Budget, Emitter, Abort, Brief, Supervisor, Codec, Contract, CSV, and others; the user then stopped propagation except Veneer | builder; verifier | no tracked carrier |
| 2026-10-25 | S5 implementation contract: units S5.1 to S5.6 and the exit map | analyst | no tracked carrier |
| 2026-10-25 | S5.1 contracts and browser composition: scoped portfolios and source attribution | builder; verifier | `c53e00f` |
| 2026-10-26 | S5.2 selection request and suite records | builder; verifier | `5b58b78` |
| 2026-10-26 | S5.3 integrity engine and runner: stamp, check, lookup, containment | astra; verifier | `fc12748` |
| 2026-10-26 | S5.4 readers (preflight, contact sheets) and guide capture-row parity | astra; verifier | `fc12748` |
| 2026-10-26 | Registry producer and importer; first complete phones and publication: light 416/416, dark 288/288, 611 browser entries, Vue 8/8 | astra; verifier | `fc12748`; the registry refresh tools are machine-local and uncommitted |
| 2026-10-27 | S5 source review: two blind lanes; a reader omission and two reporter-admission gaps, fixed with regressions | analyst; reviewer | `fc12748` |
| 2026-10-27 | Mail capture 1 failed on 305 obsolete flat frames; capture 2 archived 326 flat PNGs, then its 300 s cap killed rest-stage stamping | verifier | no tracked carrier |
| 2026-10-27 | Digest cache: each input hashed once per pass, down from 4 + 74; Mail stamping 58 s to 3.36 s | builder | `fc12748` |
| 2026-10-27 | Digest cache review: PASS on six claims; proof gaps O1 and O2 closed by mutation probes | reviewer; builder | `fc12748` |
| 2026-10-27 | Mail capture 3 (28 frames current); `--state mail-screen` singleton; inherited-flag journey isolation | verifier | `fc12748` |
| 2026-10-27 | S5 scoped gates: `check` and `test:guides` red | verifier | `fc12748` |
| 2026-10-27 | S5 `orkestrel-falsify` round: objective FAIL 4, 8, 11; subjective FAIL 4, 7, 8, 11 with O1 to O3 | analyst; reviewer | `fc12748` |
| 2026-10-27 | Fix A: `examples:files` variants, sibling controls, artifact-bound records, browser-only `stale all`, forged-claim faults | builder | `fc12748` |
| 2026-10-27 | Fix B: per-invocation artifacts, unattested-variant refusal, tracked tests free of `tmp/` imports, root `check` green | builder | `fc12748` |
| 2026-10-27 | S5 re-audit: every repaired claim confirmed by reading; 4e and 7e wait on the registry refresh | reviewer | `fc12748` |
| 2026-10-27 | Registry refresh attempt 1 stopped at the producer writer pin; the rebind lane rebound the pins and per-invocation artifact derivation, then hit a usage limit before reporting | verifier; builder | no tracked carrier |
| 2026-10-27 | S5 checkpoint gates (`check`, format, lint, config, policy, setup, guides, runner typecheck, stale 116 + 1 skipped, journey 70/70), commit, and push | Orchestrator | `fc12748` |
| 2026-10-27 | The remaining 30 prepared scaffold 0.0.107 consumer adoptions, each checked to be adoption-only, committed and pushed; no consumer gate ran | Orchestrator | `413a14c` names the repositories |
| 2026-10-27 | Registry refresh edge-2: light 416/416, dark 288/288, Vue 8/8; both imports refused the changed output boundary | Orchestrator | superseded by edge-3 |
| 2026-10-27 | Registry refresh edge-3 in the importer's order: light 416/416, dark 288/288, browser import, Vue 8/8, Vue import | Orchestrator | `0f159cf` |
| 2026-10-27 | S5 runtime acceptance: Mail and Board recaptures, stale 28/28, preflights, live guide parity, `test:setup:browser` 251/251, PNG census | Orchestrator | `0f159cf` |
| 2026-10-27 | S5 closed; campaign folder realigned as agent instructions | Orchestrator | `0f159cf` |
| 2026-10-27 | User rulings: the campaign folder names no harness, model, platform, or untracked file; one page per harness; prose after the implementation; showcase pages rebuilt with every push; a published package's main commits and pushes on the user's go-ahead | user | `b4eccacc2` (scaffold); tenets R6, `pages`, `prose`, `export` |
| 2026-10-27 | Agnostic inventories, memory map, sweep guard, design and wording consultation for scaffold 0.0.108 | grok; distiller; builder; consultant | `b4eccacc2`, `5851d1893` (scaffold) |
| 2026-10-27 | Learning round: machinery cost, the Study extraction, Agent R2 and Supervisor ceremony, settled-thread examples, and research, landed as rules for holding the plan, depth and breadth, and machinery | distiller; researcher; consultant | `028aa7d15` (scaffold) |
| 2026-10-27 | User ruling: S7's home gets its own consideration, weighing `@orkestrel/browser` fully, before S7 opens | user | `fbceaed` |
| 2026-10-27 | Once-over of scaffold's skills, roles, rules, and dot folders | reviewer; builder; consultant | `e9c00dd60` (scaffold) |
| 2026-10-28 | User rulings: the bindings law becomes lint, complementing oxlint's own rules; skill scripts are simple, self-contained, and fully exported, and share no code; fixtures carry no code in another language; S7 joins the round | user | `b5432d733`, `2c42a6076` (scaffold) |
| 2026-10-28 | Lint promotion and script audit: `policy/no-let` with the parameter, `catch`, nested-function, script-shape, readonly-property, import, and text checks; every skill script rewritten; five scripts added; a falsify round before 0.0.109 | reviewer; builder; consultant | `b5432d733`, `2c42a6076` (scaffold) |
| 2026-10-28 | S7 home decided: the `@orkestrel/capture` package, after weighing scaffold skill scripts and `@orkestrel/browser` | consultant | `8d3ce12` |
| 2026-10-28 | Veneer meets scaffold 0.0.109's lint: 175 `let` and 170 nested-function sites rewritten, duplicate titles renamed, control characters escaped, the journey wrapper adopts the `appJourney` override (gap 39c); the full test chain passes under the 0.0.109 vendored rules | builder; verifier | `8d3ce12` |
| 2026-10-28 | S7 units 1 to 4 and the unit 5 executable built in the local `@orkestrel/capture` repository; every gate passes, the distribution proof of the installed bin included | builder; verifier | `33f2d43`, `6814480`, `48c0ba6` (capture) |
| 2026-10-28 | Scaffold's distribution consumer declares a package's required peers, after capture's proof met npm resolving vite's optional devtools chain to vitest 5; the release gates pass on the new head | Orchestrator | `aac575790` (scaffold) |
| 2026-10-28 | User question: the capture package versus `@orkestrel/browser`, and a Vitest browser provider built on `@orkestrel/browser` in place of Playwright; answered | user | — |
| 2026-10-28 | User rulings: Vitest stays at 4 and TypeScript at 6; the journeys keep Playwright; `journey` and `capture` must be fast and run small parts; a private `orkestrel/capture` repository and a second host take the POSIX interrupt reading; the win32 reading is driven through the terminal on the win32 host (the toolchain rulings of the same day supersede the Vitest and TypeScript holds) | user | `plan.md` § State |
| 2026-10-28 | S7 interrupt readings: the POSIX process-group SIGINT through the built executable on a POSIX host, and a real console Ctrl+C on the win32 host; both exit 1 with no rest stage, the stage tree ended, no request left, and the manifest bytes unchanged | verifier | `c8109ca` (capture) |
| 2026-10-28 | Scaffold holds TypeScript at 6 and Vitest at 4 (`TOOLCHAIN_HOLDS`); the release gates pass on the new head | Orchestrator | `d68e683c8` (scaffold) |
| 2026-10-28 | User speed rulings: `journey` in one process, `capture` keeps its stages; `--changed` only in a simple, robust, plan-printing form for models; reachability rows spread across the four variants; the journey file split designed next and brought back | user | `plan.md` § State |
| 2026-10-28 | User naming ruling: no -ing word names an option, field, result, record, constant, or action; ordinary nouns, external mirrors, and in-progress lifecycle states stay. The rule shipped in scaffold 0.0.109; capture, the test package, and scaffold renamed; the rest of the fleet renames in a later campaign | user | `09133688c`, `7a1eb15fc` (scaffold) |
| 2026-10-28 | User ruling: `@orkestrel/supervisor` is not an Orkestrel package; the user deleted it from npm, and scaffold drops its hosted guide, catalog row, inventory entry, and collisions | user | `ddd2e18bf` (scaffold) |
| 2026-10-28 | User toolchain rulings: latest stable releases only, with every neighbor compatible; Vitest moves to 5.0.5; a Vue workspace holds TypeScript 6.0.3 (no stable Vue checker runs on 7) and every other workspace moves to 7.0.2; the published packages must accept TypeScript 7; the `orkestrel/capture` repository is public | user | `09133688c`, `d94fe81ab` (scaffold) |
| 2026-10-28 | User ruling: Veneer drops its Vue faces (`src/vue`, `app/vue`, the Vue journey, and the Vue showcase page) so that Vue never holds it at TypeScript 6; nothing concrete needs Vue, and Vue can return later; applications built on the Orkestrel packages are the workspaces that need Vue | user | `6ebf9be` |
| 2026-10-28 | Per-case setup and pointer reads cheapened; the built stylesheets digested | builder; verifier | `53ac02b` |
| 2026-10-28 | Reachability rows spread across the four variants | builder; verifier | `3cc2391` |
| 2026-10-28 | Journey file split design, returned with five open rulings | planner | `plan.md` § State, Journey file split, which records the 2026-11-10 ruling; the design's text: `git show 42f6b4c:.orkestrel/veneer/plan.md` |
| 2026-10-28 | Probe 0.0.25 and test 0.0.30 published with Vitest and TypeScript peers widened to both majors | Orchestrator | `5fe6730` (probe), `8ef2c6c` (test) |
| 2026-10-28 | User ruling: `tests/studies` and the `studies` project hold only proofs the `@orkestrel/study` engine drives; an engine-free end-to-end proof is an integration test | user | scaffold `.claude/rules/tests.md` § Expensive proofs, 0.0.109 |
| 2026-10-28 | User escalation on capture's repair rounds, and the consultant's design: a write-once ownership marker, claims C1 to C12, loops, runs, a release bar, and a deferral list define production-ready for 0.0.1 | user; consultant | `e5c3649` (capture) |
| 2026-10-29 | S7 unit 5: `@orkestrel/capture` 0.0.1 published from `025a8e2` after rounds H1 to H1x, X6, and X7; the fresh-clone and POSIX runs found harness defects every review missed | Orchestrator; astra; reviewer; verifier | `025a8e2`, `69541b9` (capture) |
| 2026-10-29 | S7 unit 7: scaffold 0.0.109 published from `7a1eb15fc` with the toolchain move, the capture seed, the -ing rule, and the catalog's pipe escaping | Orchestrator | `7a1eb15fc`, `f794ed827` (scaffold) |
| 2026-10-29 | S7 unit 6 (A9), and S7 closed: Vue faces dropped; scaffold 0.0.112, capture 0.0.1, Vitest 5.0.5, and TypeScript 7.0.2 adopted; the interim retired; the skip link, the Sign in summary, and the unscaled journey frame repaired; showcase rebuilt. The registry run that passed all four variants (1,407) could not publish over the retired runner's journal; the next capture use refreshes it | astra; Orchestrator | `6ebf9be` |
| 2026-10-29 | S3–S7 debrief folded: findings D1 to D65 each carried; the canon shipped in scaffold 0.0.110 (`864a29b24` to `89e2f74dd`), 0.0.111 (`7540fb0e8`), and 0.0.112 (`f6ce8c433`, `8f4248f7a`); capture's deferrals landed in `186cc97`, `7094039`, and `8ac62fd`; `.vitest/` ignored (scaffold `456b1f382`) | Orchestrator; reviewer; analyst; planner; consultant | scaffold `99b74df21`, `dacb8d583`, `404f16a55` |
| 2026-11-08 | User rulings: the test suite takes far too long, so find the cause and make preparation and runs fast with every test still running and passing; the application and journey suites are helper tests no release requires, and every suite runs as fast as the host allows, inside Veneer alone; the runner lives in Veneer only, with no scaffold change, no release, no aspect-qualifier law, and no Showcase split; the journey file split waits for the 8-process experiment | user | `plan.md` § State; `917a32f` |
| 2026-11-08 | Reconcile with scaffold 0.0.125, parts 1 to 6: renamed exports, module-scope test helpers into the root setup modules, the unknown-event, Collapse oracle, listbox inset, guide Surface header, and fullscreen stops each repaired | astra on GPT-6 Astra | `bc1325d` |
| 2026-11-08 | Review of the reconcile: claim 2 unresolved (the caller suites did not run), claim 3 broken on a literal assertion count where one aggregate comparison replaced five calls | reviewer (engine not stated) | claim 2 closed by the baseline `npm test` on `7c87464` of 2026-11-10; claim 3 ruled by the verdict's own correction, the aggregate comparison keeping the claim; the records commit of 2026-11-10 quotes both |
| 2026-11-08 | Speed terrain: the suite map, the research read, the hash-shard measurement, and the check of both | distiller on Codex Terra; grok on Cursor Grok; verifier on GPT-6 Luna; analyst on GPT-6 Astra | the records commit of 2026-11-10 carries the readings |
| 2026-11-08 | Speed plan and its Veneer-only revision under the rulings of the same day | planner on Claude Fable 5.1 | `917a32f` carries what the revision ordered |
| 2026-11-08 | Split runner, journey concurrency, and the runner's measurement, build parts 1 to 3 | astra on GPT-6 Astra; verifier on GPT-6 Luna | `917a32f` |
| 2026-11-09 | Runner review and re-audit: duplicate execution under substring paths and the missing-blob exit repaired; the `setup:browser` worker count ruled out of scope | reviewer (engine not stated) | `917a32f`; idea 250 |
| 2026-11-09 | Outline census and the popover completion wait | astra on GPT-6 Astra | `7c87464` |
| 2026-11-09 | The 8-process experiment, `test:app` beside `test:journey` in one host-lane slot: full counts, keep criterion failed | verifier on GPT-6 Luna | `plan.md` § State, Journey file split; ideas 249 and 275 |
| 2026-11-09 | User rulings: the Veneer session proceeds alone until 09:00 EST 2026-11-10; a `grok` lane absorbs and maps; a `planner` consultation gives the final plan before any work starts; re-pin scaffold to its latest release and adopt it; record every ruling the record lacked; sweep the scratch directory; follow the scaffold canon strictly | user | `plan.md` § State |
| 2026-11-10 | Absorb lanes: the release visit and its rulings, scaffold 0.0.125 to 0.0.128 and capture 0.0.4 to 0.0.5, the campaign record against the tree with S6's state, and the visit's deviations | grok on Cursor Grok 4.7 | `plan.md` § State; the records commit of 2026-11-10 |
| 2026-11-10 | Consultation on the overnight plan | planner on Claude Fable 5.2 | `plan.md` § State |
| 2026-11-10 | Probe of the objective implementation bench: dark, model access; `opus` takes `astra` units and `reviewer` runs with `model: sonnet` on units `opus` wrote | Orchestrator | `plan.md` § State |
| 2026-11-10 | S6-A1: the responsive `svh-BREAKPOINT-KEY` and `overflow-BREAKPOINT-VALUE` tables and their proofs | builder on Claude Sonnet 5.5 | the S6-A1 commit of 2026-11-10 |
| 2026-11-10 | S6-A1 receipts, run 1: failed at its first turn on the Codex usage limit and ran no command | verifier on GPT-6 Luna | no change; Codex-column roles take the Claude column until the limit resets |
| 2026-11-10 | S6-A1 receipts, run 2: type check and two mutation runs, each red in its case and green restored | verifier on Claude Haiku 5.5 | the S6-A1 commit of 2026-11-10 |
| 2026-11-10 | S6-A2: the partial-inventory proof and the attribute parity proof | opus on Claude Opus 5.5 (objective load; the objective implementation bench dark) | the S6-A2 commit of 2026-11-10 |
| 2026-11-10 | S6-A2 receipts: two mutation runs, each red in its case and green restored | verifier on Claude Haiku 5.5 | the S6-A2 commit of 2026-11-10 |
| 2026-11-10 | S6-D design opinion: a parser-derived capability census and a clean-consumer install in the `distribution` project | planner on Claude Opus 5.5 (objective lane) | the S6-D commit |
| 2026-11-10 | S6-C: the focus-management confirmation preview takes a send-for-review subject, and its journey case refuses a destructive verb | opus on Claude Opus 5.5 | the S6-C commit of 2026-11-10 |
| 2026-11-10 | S6-C receipt: one mutation run, red on the added assertion and green restored | verifier on Claude Haiku 5.5 | the S6-C commit of 2026-11-10 |
| 2026-11-10 | S6-D probes: clean registry installs, Node imports, compile diagnostics, the capture command, and the distribution project's load on TypeScript 7 | Orchestrator | the S6-D commit |
| 2026-11-10 | S6-D: the distribution proof's load on TypeScript 7, the step 0 correction, and the registry provenance proof, with repair rounds for claims 4 and 16 | opus on Claude Opus 5.5 (objective load; the objective implementation bench dark) | the S6-D commit of 2026-11-10 |
| 2026-11-10 | S6-D review: FAIL 4, 15, 16; claims 4 and 16 repaired, claim 15 deferred (idea 252) | reviewer on Claude Sonnet 5.5 (objective lane) | the S6-D commit of 2026-11-10 |
| 2026-11-10 | S6-D re-audit of claims 4 and 16: 4 confirmed, 16 open on two re-export shapes, repaired | reviewer on Claude Sonnet 5.5 (objective lane, fresh context) | the S6-D commit of 2026-11-10 |
| 2026-11-10 | S6-D receipts and the claim 16 closure check | verifier on Claude Haiku 5.5 | the S6-D commit of 2026-11-10 |
| 2026-11-10 | S6-B1: the heading census, the Tree list, English and native selects, no blocking dialogs, and the reachability comment's citation | opus on Claude Opus 5.5 | the S6-B1 commit of 2026-11-10 |
| 2026-11-10 | S6-B1 receipts: five mutation runs, each red in its case and green restored, with case durations | verifier on Claude Haiku 5.5 | the S6-B1 commit of 2026-11-10 |
| 2026-11-10 | S6-B2: the prose-site assertions, with one repair round on the short-viewport proof | opus on Claude Opus 5.5 | the S6-B2 commit of 2026-11-10 |
| 2026-11-10 | S6-B2 receipts: paint, receipt, and banner red then green; the short-viewport mutation passed, so the proof was repaired; the closure check red then green | verifier on Claude Haiku 5.5 | the S6-B2 commit of 2026-11-10 |
| 2026-11-10 | S6-E: the guide and skill prose pass, the TSDoc pointer, and the S2 heading rulings | opus on Claude Opus 5.5 (subjective lane) | the S6-E commit of 2026-11-10 |
| 2026-11-10 | User ruling, about 06:15: "Work in parallel, I'm sure there's work that can be done in the meantime that won't affect the lane." | user | S8 opened as lane-free records work |
| 2026-11-10 | S8 absorb: the stage B rows against the tree, the Bootstrap engine families with their sittings and oracle comparisons, and the fidelity items with their oracle homes | grok on Cursor Grok 4.7 | the S8 commit of 2026-11-10 |
| 2026-11-10 | S8 reconciliation: rows, family audits, and oracle rows assigned to sittings; the four contradicted rows opened for the user | Orchestrator | the S8 commit of 2026-11-10 |
| 2026-11-10 | Research fold: the 2026-10-14 candidate synthesis and its catalogue notes against the tracked record | grok on Cursor Grok 4.7 | ideas 258 to 273, in the S8 commit of 2026-11-10 |
| 2026-11-10 | User ruling: "You can commit and push stuff for veneer since it is unpublished it won't be an issue." | user | `plan.md` § State |
| 2026-11-10 | User ruling: "That is wildly long, it shouldn't take that long, nothing should, why is a refresh estimated to take that long? Make sure it won't." The running refresh (pid 4552) was stopped, and the capture registrar now runs every selected variant in one stage | user; opus writer; sonnet reviewer | `plan.md` § State; the `@orkestrel/capture` registrar commit |
| 2026-11-10 | User ruling on idea 41: "we're good as-is, so long as the method we have is accurate and fast" | user | `ideas.md` idea 41, declined |
| 2026-11-10 | Capture registrar unit: one registry stage over every selected variant (capture `372a864`); independent review ACCEPT on 9 claims; verifier green apart from X6 under load | opus writer; sonnet reviewer; haiku verifier | capture `372a864` |
| 2026-11-10 | Capture X6 repair: the survivor test waits for the supervised child's exit as a bounded condition; mutation receipt red then green; capture `test:src` 1146 passed, 4 skipped | Orchestrator | capture `3b8793f`; handed to the scaffold session for the 0.0.6 release |
| 2026-11-10 | S9 `tokens` proofs ahead of the sitting: D-2, I-2, and I-3 each red under a planted violation and green on the tree; the verdict's factor and ease tokens are absent from `src/styles` | opus on Claude Opus 5.5 (T3 child task) | the S9 tokens proofs commit of 2026-11-10 |
| 2026-11-10 | User delegation of the open decisions, relayed by the scaffold session: "send all this with the necessary information to [the `planner`] and let it decide, no need for me to decide on those"; the `planner` ruled the nested scroll, Board card paint, Prices marking, Scrollspy, S12 engine design points, journey file split, stage B, record writers, dart-sass report, and factor decisions, and the user then asked that every ruling strictly follow the law | user; planner on Claude Fable 5.2 | `plan.md` § State |
| 2026-11-10 | Conformance review of the rulings against the law: seven conform as written, the Journey file split and the dart-sass report are repaired, and three record gaps are named (idea 200, gap 77's conditional close, and the citations of gap 51) | reviewer on Claude Opus | `plan.md` § State |
| 2026-11-10 | Records unit for the rulings: § State, the sitting rows of S9 to S15, § Open decisions emptied, P7 rewritten, gap 51 closed, ideas 107, 200, and 274 to 276, and the guide's Scrollspy citation of P7 | builder on Claude Sonnet 5.5 | the rulings records commit of 2026-11-10 |
| 2026-11-10 | Registry refresh under capture 0.0.6: one stage over four variants, 1,978 s against 8,651 s on 2026-10-29; 1,407 passed, 4 skipped; 1,220 entries | Orchestrator | `designs/captures.md` § Measurements |
| 2026-11-10 | Live guide-to-registry parity, one-use (idea 255 interim): the S6-E stale-class table inside guide § Capture portfolio broke the cell parser; a `#### Capture commands` heading ends the section, and parity then held over 1,220 entries | Orchestrator | the parity heading commit of 2026-11-10 |
| 2026-11-10 | Live guide-to-registry parity restored (idea 255 delivered, row removed): `npm run parity` runs `tests/fixtures/parity.ts` over guide § Capture portfolio and the published registry, exit 0 over 1,220 entries; one spawn case in `tests/setup.test.ts` proves agree, differ, and absent; the guide prose and the `state` rule's UNENFORCED clause are rewritten | builder on Claude Sonnet 5.5 | the parity entry commit of 2026-11-10 |
| 2026-11-10 | S9 `tokens` sitting: user ruling "Looks good, take care of any gaps now." | user | `plan.md` § Sequence, the `tokens` row |
| 2026-11-10 | S9 `color-modes` sitting: user ruling "Let's take care of it now, don't wait, thumbs up on everything."; gap 56 moves forward from `themes` | user | `plan.md` § Sequence, the `color-modes` and `themes` rows |
| 2026-11-10 | S9 `tokens` gap proofs: D-2 component names, I-2 modal and carousel fades, I-3 One Half amounts and base stripe, each red then green; the token-leaf pin catches the dropped Elements names | opus on Claude Opus 5.5 (T3 child task) | the tokens gap proofs commit of 2026-11-10 |
| 2026-11-10 | Gap 56: the Default pack's complete light and dark maps, with the omitted-value control and D-3; three mutation receipts red then green | opus on Claude Opus 5.5 (T3 child task) | the gap 56 commit of 2026-11-10 |
| 2026-11-10 | Gap 56 review: eight claims, seven held and one unproven (the patched `Reference.test.ts` Themes case, which the integration `test:app` runs); one below-bar guide sentence tightened | reviewer on Claude Sonnet 5.5 (T3 child task) | the gap 56 commit of 2026-11-10 |
| 2026-11-10 | Gap 55: `contrast-none` through `@scope ... to (.contrast-none)`, the isolation proof, the stock specimens, and the census reading `@scope` roots and limits | builder on Claude Sonnet 5.5 (T3 child task) | the gap 55 commit of 2026-11-10 |
| 2026-11-10 | Gap 55 review: claim 1 failed (an element wearing a scope class and `contrast-none` still rooted the scope); the other seven held; REPAIR: 1 | reviewer on Claude Opus 5.5 (T3 child task) | the gap 55 commit of 2026-11-10 |
| 2026-11-10 | Gap 55 repair: the reviewer's prescription verbatim, `:not(.contrast-none)` on each scope root, with a `rooted` reading red first; mutation receipt red then green | Orchestrator | the gap 55 commit of 2026-11-10 |
| 2026-11-10 | W13 slips: the gap 55 builder and the gap 56 writer each edited one test file once through a Python script before finishing with the file tools; both results passed format, lint, and tests | Orchestrator | this row |
| 2026-11-10 | Gap 55 `test:app` repair: the Reference contrast readouts scoped to `#contrast` (an unscoped selector read the Color modes section after a dark-mode case), and the Showcase outline case honors `contrast-none`; `test:app` 1,224 passed | builder on Claude Sonnet 5.5 (T3 child task) | the gaps 55 and 56 commit of 2026-11-10 |
| 2026-11-10 | S9 `themes` and `contrast` sittings: user ruling "Looks good, and yes to the hex readouts, and continue." | user | `plan.md` § Sequence, the `themes` and `contrast` rows |
| 2026-11-10 | User ruling on dart-sass: "do the work you need to except for the PR and any notice, we just need to worry about our own ecosystem and not everybody wants us providing PR, that's why I wanted to do this with as few dependencies as possible"; replaces the filing in the 2026-11-10 dart-sass ruling | user | `plan.md` § Sequence, the `stylesheets` row |
| 2026-11-10 | Hex readouts: `describeColor` in `app/browser/helpers.ts`, applied by the workbench readouts and the tokens tables; mutation receipt red then green; `test:app` 1,254 passed | builder on Claude Sonnet 5.5 (T3 child task) | the hex readouts commit of 2026-11-10 |
| 2026-11-10 | Dart-sass: the split reproduces on Sass 1.108.1, the newest release, in a minimal repro with a single-load control; both limitation cases stay and the guide names 1.108.1; nothing filed upstream | opus on Claude Opus 5.5 (T3 child task) | `ideas.md` idea 40, declined |
| 2026-11-10 | S9 `stylesheets` contracts: D-4 and D-5 proved, the D-7 additions record (54 rows) read both ways, each red under a planted violation; D-6 not held by the tree at three sites | opus on Claude Opus 5.5 (T3 child task) | the stylesheets contracts commit of 2026-11-10 |
| 2026-11-10 | D-6 revised under the 2026-11-10 delegation: three admissions (`token`, `state`, `motion`); all three sites kept, with the `state` selectors excluding their class; gap 80 and idea 277 recorded | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State, D-6 |
| 2026-11-10 | D-6 implementation: the `state` selectors exclude their class, the Admission column (45 `token`, 7 `state`, 2 `motion`), the reader's refusals, token equality, and the card witness; red on the old tree for the three expected reasons, each planted control red alone | opus on Claude Opus 5.5 (T3 child task) | the D-6 commit of 2026-11-10 |
| 2026-11-10 | D-6 review: seven claims held, 1,764 classless readings unchanged; three reader limits below the bar recorded as idea 278; ACCEPT | reviewer on Claude Sonnet 5.5 (T3 child task) | the D-6 commit of 2026-11-10 |
| 2026-11-10 | S9 `stylesheets` sitting: user ruling "Looks good, proceed as planned and as you recommend." | user | `plan.md` § Sequence, the `stylesheets` row |
| 2026-11-10 | Standing user ruling for every session (made in taverna's thread, relayed): "Honestly, these continuous questions about how many hours are getting annoying, you need to reassess by yourself in terms of reasonability and if it is within what is needed for quality and performance, it's something I want you and the other sessions to do and stop with the annoying checks about how many hours work is and just do the best to get stuff done well and fast." | user | this row; publishing codes, credentials, scope, and product decisions still go to the user |
| 2026-11-10 | Forced-colors ruling: D-6 gains the `forced` admission; gaps 57 and 60 land as one `components/_forced.scss`; gap 81 and ideas 279 to 281 recorded | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State, D-6 |
| 2026-11-10 | Gaps 57 and 60: `_forced.scss`, the `forced-fill` and `forced-ring` mixins, the reader's `forced` admission, the four `CLASS_NAMES` leaves, the rendered and journey proofs; eight mutation receipts | opus on Claude Opus 5.5 (T3 child task) | the gaps 57 and 60 commit of 2026-11-10 |
| 2026-11-10 | Gaps 57 and 60 review: seven claims held, four mutations re-probed with named failures; ACCEPT | reviewer on Claude Sonnet 5.5 (T3 child task) | the gaps 57 and 60 commit of 2026-11-10 |
| 2026-11-11 | Standing user ruling for every session (relayed by the Agent session): "See what I mean? That is the whole point of probes and early prototyping, that's exactly the way we need to go about everything in our sessions, especially tough stuff we are experimenting with, it's not always about model runs or even waiting around for long tests, it's about being methodical and not wasting time getting stuck in the details of we're not sure if it even is viable." Tough or experimental work runs its deciding probes and a thin throwaway prototype first, breadth before depth | user | this row |
| 2026-11-11 | Standing user rulings for every session, follow-ups to the probes-first ruling (relayed by the Agent session): (1) "the value of the upfront work is that it is evidence that is also front loading with the work for both the implementation and the tests/studies/journeys that would be promoted if they are adopted." (2) "make sure they are not just copy and pasted either, you usually get plenty of leeway to do what you want when you come up with these probes but when you promote them they must strictly follow our conventions and rules and be adopted accordingly making sure they are renamed, organized, placed, and written correctly as expected of any other part of the project." A probe gets leeway; promoted code gets none | user | this row |
| 2026-11-11 | S9 `javascript` and `options` sittings: user ruling "Looks good, proceed." | user | `plan.md` § Sequence, the `javascript` and `options` rows |
| 2026-11-11 | S9 `events` sitting: user ruling "Looks like events is good, keep going." | user | `plan.md` § Sequence, the `events` row |
| 2026-11-11 | User ruling on Bootstrap's version: "I know bootstrap 6 is out but not stable, so let's keep everything at the latest bootstrap version for 5, but we can still look at those bootstrap 6 components for inspiration and information." | user | this row; the uiCookies review brief |
| 2026-11-11 | S9 `state-classes` sitting: user ruling "Looks good, keep going" | user | `plan.md` § Sequence, the `state-classes` row |
| 2026-11-11 | S9 `commands` sitting: user ruling "Thumbs up, plus the wrap fix"; the command tokens keep whole with `text-nowrap`, recaptured | user; Orchestrator | `plan.md` § Sequence, the `commands` row |
| 2026-11-11 | S9 `focus-management` sitting: user ruling "Looks good, continue" | user | `plan.md` § Sequence, the `focus-management` row |
| 2026-11-11 | S9 `environments` sitting: user ruling "Thumbs up on environments"; every S9 section is reviewed | user | `plan.md` § Sequence, the `environments` row |
| 2026-11-11 | uiCookies research lanes, run in parallel on 2026-11-10 at the user's request ("provide Fable 5.2 all the information we have about uicookies, it's candidates, and even the research we have about the other candidates that might not have made it through, do the research in parallel first and even have them looked up directly with haiku and/or sonnet and bring everything to Fable 5.2 to decide what to add/remove/change"): the premises of candidates C1 to C12 (13 page fetches), the live October 2026 packs with the Tabs and Menus pages, the license, and the Bootstrap 6 pages, and a search-level catalog sweep | reader lanes (the web-fetch agent as the WebFetch stand-in; a search-only lane for the sweep) | `research/uicookies-premises.md`; `research/uicookies-packs.md` |
| 2026-11-11 | uiCookies candidate ruling: no candidate removed or added; candidates C3, C6, C9, and C10 change; C5, C7, C8, C11, and C12 gain fail-closed outcomes; gap 76 splits into 76a and 76b; ideas 282 to 294 recorded; the Bootstrap 5 ruling of the row above stands | planner on Claude Fable 5.2 (read-only) | `plan.md` § State; `designs/engines.md` § Ruling |
| 2026-11-11 | Records unit for the uiCookies ruling: the two research files, `designs/engines.md` and `designs/bootstrap.md`, gaps 36, 72 to 79 with gap 76 split, ideas 86, 94 to 99, and 282 to 294, the two corrected rows of `research/uicookies-engines.md`, and the probe round of `plan.md` | builder on Claude Sonnet 5.5 (T3 child task) | the uiCookies records commit of 2026-11-11 |
| 2026-11-11 | S9 closed: the group rung over `reference:customize` and `reference:getting-started` passed, preflight clean | Orchestrator | the S9 closing commit of 2026-11-11 |
| 2026-11-11 | S10 utility gaps 30, 12, 6, 10, 27, and 81, each red then green with a mutation receipt; gap 30 placed in `utilities` under D-4 | builder on Claude Sonnet 5.5 (T3 child task) | the S10 first-batch commit of 2026-11-11 |
| 2026-11-11 | S10 utilities review: five claims held, REPAIR on gap 27's color and width contract and on inert specimens; repaired, re-audited, closed | reviewer on Claude Opus 5.5; re-audit on Claude Haiku 5.5 | the S10 first-batch commit of 2026-11-11 |
| 2026-11-11 | Gap 53: Splitter options in markup and the `data-vn-vertical` rename; review REPAIR on malformed numbers, a changed specimen, and guide rows; repaired, re-audited, closure check closed | builder on Claude Sonnet 5.5; reviewers on Claude Opus 5.5; closure on Claude Haiku 5.5 | the S10 first-batch commit of 2026-11-11 |
| 2026-11-11 | The `resize` reference section registered, its classes routed | builder on Claude Sonnet 5.5 (T3 child task) | the S10 first-batch commit of 2026-11-11 |
| 2026-11-11 | Gap 1 probe: viable with three amendments; the upper quarter holds (worst 0.175 of `innerHeight` across 125 headings and four variants), so J3 moves to `innerHeight / 4` | opus on Claude Opus 5.5 (T3 child task, throwaway probe) | `plan.md` § Sequence, the `sticky-offset` row; gap 1 |
| 2026-11-11 | S11 probe round: C8 builds with changes, C11 closes gap 78 under D4 (idea 297), C4 builds after a precedence ruling | opus on Claude Opus 5.5 (T3 child task, throwaway probes) | `plan.md` § S11 rows; gap 78; idea 297 |
| 2026-11-11 | Option precedence ruling under the 2026-11-10 delegation: default, plugin option, host markup, per-instance option (tenet E5); unit 1 at `splitter`, C4 at `file-drop` | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State; tenet E5 |
| 2026-11-11 | Re-pin `@orkestrel/test` to 0.0.35 (scaffold `b7fdf25`, `readCensus` reads `@scope` preludes); idea 296 superseded; the census case passes in four variants | Orchestrator | the re-pin commit of 2026-11-11 |
| 2026-11-11 | S10 registry refresh published 1,224 entries with the `resize` state (2,085 s, 1,413 passed, 4 skipped) | Orchestrator | the re-pin commit of 2026-11-11 |
| 2026-11-11 | Precedence unit 1: `parseMarkupNumber`, `readSplitterMarkup`, `readToasterMarkup`, the Splitter and Toaster plugins laying host markup over their options, the Listbox debounce on the parser (idea 295 superseded); both mutation receipts red then green; one `sed` edit, a W13 slip | builder on Claude Sonnet 5.5 (T3 child task) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Precedence unit 1 review: REPAIR 1, 6; the factory path drops the scope plugin's record, as the planner ruled, so the order sentences overstate; repaired as prose and a pinning test; tenet E5 states the factory path; idea 298 records the Toaster's `data-bs-delay` read | reviewer on Claude Opus 5.5 (T3 child task) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Precedence unit 1 re-audit of claims 1 and 6: both hold for a factory call that passes options; a bare factory call returns the plugin-built instance, which the order sentences missed; corrected as prose in the guide, `types.ts`, `plugins.ts`, and tenet E5, with no fix round for prose alone | reviewer on Claude Haiku 5.5 (native subagent) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Gap 1 build: `VeneerSticky` writes the banner's rendered height as `--vn-sticky-size`, measured before it observes; the root's `scroll-padding-top`; `sticky-below` and its breakpoint forms; `sticky-offset` and `sticky-target`, accepted departures that carry the probe's two CSS hooks as classes; the shell's banner, body, rail, and arrival; the `sticky-offset` section; J3 at the upper quarter; three mutation receipts | opus on Claude Opus 5.5 (T3 child task) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Gap 1 review: claims 1 to 5, 7, and 8 held; claim 9 unproven without a source edit; claim 6 unproven on three `test:app` cases that pass at `HEAD`; REPAIR 6 | reviewer on Claude Sonnet 5.5 (T3 child task) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Files axis-change ruling: the sticky engine's root write runs the Splitter's gesture check before Files reconciles, so the gesture cancels as the guide's contract states; no source change; the row asserts the cancellation; idea 299 parked | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State; idea 299 |
| 2026-11-11 | Gap 1 fix round: the Files `axis change` row asserts the restore, the canceled end, and the banner's changed size (two receipts, the Splitter's mutation check off and Files skipping a restore); the arrival scrolls the window through `scrollTo` at the platform's start alignment, because in Chromium 158 a smooth `scrollIntoView` arrival left a later fullscreen request refused as "not granted" (one receipt) | Orchestrator on Claude Opus 5.5 | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Gap 1 fix round re-audit: claims 1, 2, and 6 held; claims 3 and 4 unproven until the gate's journals; claim 5 failed on F1, a descendant arrival with no `sticky-target` of its own landing flush under the banner where `HEAD` kept the rest gap; REPAIR 5 | reviewer on Claude Haiku 5.5 (T3 child task) | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | F1 repair: the arrival takes the scroll margin of the nearest `sticky-target` that holds the carrier; the Overview descendant case asserts the rest landing (receipt red at 43 against 67, then green); the guide's arrival paragraph covers descendant headings | Orchestrator on Claude Opus 5.5 | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Gap 1 closure check: F1 closed, the descendant case stronger than before, the re-audit's claims 3 and 4 held on the gate's per-case report; CLOSED; the guide's unpinned 67 and 64 px figures became the asserted relation, the banner's height plus 24 px, as prose alone | verifier on Claude Haiku 5.5 (T3 child task); Orchestrator | the precedence unit 1 and gap 1 commit of 2026-11-11 |
| 2026-11-11 | Gap 1 journey repairs: the first S10 refresh after `0c4550e` stopped on the resolved-values case, which still expected the Contents rail at the viewport's height; from `lg` it now expects the viewport less the root's sticky size under `sticky-lg-below`. A full journey run then found J3's Buttons anchor expecting the builder's flush landing; it now lands one gap under the banner, as F1 rules every shell arrival | Orchestrator on Claude Opus 5.5 | the journey repair commit of 2026-11-11 |
| 2026-11-11 | S11 style probe round: gaps 18, 41b, 5, and 25 build with changes from the probe's shapes, gap 31 closes on a recorded rule, a floating-label reading opens gap 82 | opus on Claude Opus 5.5 (T3 child task, throwaway probe) | `plan.md` § State; gaps 18, 41b, 5, 25, 31, and 82 |
| 2026-11-11 | S11 style ruling: `contrast-disabled` (gap 18), `contrast-field` (gap 41b), the `reserve` option (gap 5), and `drop-zone` (gap 25) build; gap 31 closes on the rule; gap 82 opened; ideas 300 to 306 record the rejected options | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State; gaps 5, 18, 25, 31, 41b, 82; ideas 300 to 306 |
| 2026-11-11 | Journey speed ruling: a scoped journey gate by owner tags after a unit's last journey-input edit, one refresh per sitting, failed owner reruns alone; ideas 307 to 311 record the follow-ups and rejected options, idea 275 notes its second term met, gap 83 opens | planner on Claude Fable 5.2 (T3 child task, read-only) | `plan.md` § State; ideas 275, 307 to 311; gap 83 |
| 2026-11-11 | S10 registry refresh published 1,228 entries with the `sticky-offset` state (1,996 s, 1,419 passed, 4 skipped), at `093f4b9` | Orchestrator | the S10 sitting records |
| 2026-11-11 | Format slip: `0c4550e` carries one unformatted line in `app/browser/Showcase.ts`, the F1 `closest` lookup lengthened by a later constant-path edit whose format check was read through `tail -1`, which hid the warning (the same lesson as the `commands.html` slip: read real exit codes). `npm run format:check` on main exits 1 on that file alone. The repair lands with the S11 branch merge, not mid-capture, because `app/**` is a registry input | Orchestrator on Claude Opus 5.5 | the S11 merge commit |
| 2026-11-11 | S11 placement ruling: the placement law refuses `--bs-*` component properties in `modifiers`, so `contrast-disabled` writes `color`, `background-color`, `border-color`, and `opacity` directly on every disabled selector the properties reached, with no admission. `dropdown-item` registers as a Veneer component leaf, `form-check-label` and `input-group-text` stay where the builder put them, and `contrast-outline`'s disabled rule gains the `aria-disabled` and `aria-busy` states, revising the style ruling's no-change answer for ARIA-disabled outline keys | planner on Claude Fable 5.2 (T3 child task, read-only) | the S11 style merge commit |
| 2026-11-11 | Run progress probe: a Vitest reporter writes one JSON line per run event, and a pure reader in the style of `study progress` reads a live file. The first failure reached the file at 51 s in bail and full mode, against the dot reporter's 51.8 and 78.9 s. Collateral reads AFTER-BAIL; self time is 7 to 9 ms. Four Vitest quirks were found and handled | opus on Claude Opus 5.5 (T3 child task, throwaway probe) | idea 308 |
| 2026-11-11 | The scaffold Orchestrator's progress ruling: the reporter and reader go to `@orkestrel/test` (ROADMAP item 168) and the stage wiring, a boolean `bail` on by default, and `capture progress` to capture (item 169), with gap 83 as item 170. Veneer drafted both briefs, and scaffold runs them in its lanes after `test` 0.0.36 | Orchestrator; the scaffold Orchestrator | ideas 307 and 308; `plan.md` § Deferred triggers |
| 2026-11-11 | S11 style batch built (gaps 31, 41b, 18, 5, and 25) in its worktree: 3,150 root tests, 254 styles, 28 guides, and a 534-case scoped journey pass green, six mutation receipts. Red-first runs were replaced by mutation receipts; the W13 slips were a `sed -i`, a heredoc append, and some direct runs outside the lane | builder on Claude Sonnet 5.5 (T3 child task, worktree) | the S11 style merge commit |
| 2026-11-11 | S11 style review: claims 1, 3, 4, 5, 6, and 9 held; REPAIR 2, 7, 8. The ruling's `:has(:disabled)` also excludes a select holding a disabled option (1.10 to 1.89 in the scope); four proofs stay green under mutation (the fieldset selector, uncovered outline keys, `btn-link`'s fill, and the unchecked outline toggle); and one guide citation names a stale case title, which `test:guides` passed (idea 312) | reviewer on Claude Opus 5.5 (T3 child task) | the S11 style merge commit |
| 2026-11-11 | Orchestrator ruling within the S11 style ruling's intent: `contrast-field`'s disabled exclusion becomes `:has(:is(input, select, textarea, button):disabled)` in the sheet and `FIELD_BOUNDARY`, which keeps the disabled Tagger host excluded and stops a disabled option from excluding its select | Orchestrator on Claude Opus 5.5 | the S11 style merge commit |
| 2026-11-11 | S10 `display` sitting: user ruling "Sounds good, keep going, display looks good just make sure that it looks good on mobile viewports"; frames current (the utilities preflight passed) | user | `plan.md` § Sequence, the `display` row |
| 2026-11-11 | S10 `resize` sitting: user ruling "Looks good, continue" | user | `plan.md` § Sequence, the `resize` row |
| 2026-11-11 | Standing user ruling for every session (relayed by the Agent session): "make sure that you are not creating stuff from scratch that is already in the packages of the orkestrel ecosystem"; Veneer briefs and reviews check installed `@orkestrel/*` exports before any helper, and a reuse census of Veneer's helpers and the open S11 branches is dispatched | user; Orchestrator | `plan.md` § State |
