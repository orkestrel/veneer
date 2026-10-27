# Routing ledger

Record every dispatch, Orchestrator action, and bench reading here, as table rows only (scaffold `.agents/orchestration.md` § .orkestrel layout). Read each result from the commit that carries it; unit briefs and reports live in `tmp/units/`. The S4 and S5 lane narrative recorded before 2026-10-27 is at commit `413a14c`.

## Dispatches

Add one row per dispatch, in date order. Date is the date the dispatch ran or the ruling was made. Carrier names what holds the result: a commit SHA in backticks, no change, superseded by a named ruling, or the file that holds the result. A parenthesis after a SHA names the repository of that SHA and of each bare SHA directly before it; every other SHA belongs to Veneer. A tenet id in Carrier names the ruling that carries the result. A dash in Engine marks an Orchestrator action.

| Date | Unit | Role | Engine | Carrier |
| ---- | ---- | ---- | ------ | ------- |
| 2026-10-14 | Capture review (`wf_763d6824-815` Workflow): the design judge ruled the portfolio short of the Elements and Mailbox prior art and ranked its shortfalls; review lanes left candidate findings | design judge; review lanes | not recorded | `f3c9b37` holds the shortfalls and findings; consumed by the verdict dispatch; no Workflow output retained |
| 2026-10-14 | Scaffold 0.0.101 publication | Orchestrator | — | `1f2eed70e` (scaffold) |
| 2026-10-14 | Portfolio: component run and capture-all run on the accepted tree | Orchestrator | — | runs on `5aef5e2`: 720 images over 182 states, journeys 537 green and 4 declared skips in 1,938 s |
| 2026-10-14 | Preflight of the portfolio before any lane read it | Orchestrator | — | `12753a0` |
| 2026-10-14 | Scaffold 0.0.101 visit and re-pin | Orchestrator | — | `1120ebd`, `c88692a` |
| 2026-10-14 | Verdict over the portfolio: design, state, and inventory lanes, then reconciliation | design, state, and inventory lanes; reconciler | Opus, Sonnet; Opus | the fix-unit rows that follow |
| 2026-10-14 | Capture provision design: journeys place the `files-over` and `workspace-failed` states | designers; judge | Opus | `00d024d`; the unmet override request for the journey project factory is gap 39c in the `.orkestrel/veneer/gaps.md` file |
| 2026-10-14 | Test listeners: window error listeners removed through `removeEventListener` calls | builder | Sonnet 5.5 | `73509c3` |
| 2026-10-14 | Capture harness: journeys place every portfolio capture | builder; reviewer | Sonnet 5.5; Opus 5.5 | `00d024d` |
| 2026-10-14 | Form summaries: required marking in the label and a fixed Show password toggle | builder | Sonnet 5.5 | `bd5406f` |
| 2026-10-14 | Settings: one control bar, failure and conflict as alerts | builder | Sonnet 5.5 | `fd6d03f` |
| 2026-10-14 | Files and Workspace: state that tells the truth | builder | Sonnet 5.5 | `efed52a`, `ac5a1cb` |
| 2026-10-14 | Scroll-edge cue | builder; mover | Sonnet 5.5 | `a2c76b3`; reverted by `b76f620` |
| 2026-10-14 | Records table | builder | Sonnet 5.5 | `9aa9b7c` |
| 2026-10-14 | Scroll-edge removal under P7 | Orchestrator | — | `b76f620`; cross-file theme isolation: a Files theme-color case reads red when an earlier test file in the same `app:browser` run leaves One Half's primary set |
| 2026-10-15 | Accounts and Dispatch tables | builder | Sonnet 5.5 | `77e3b12` |
| 2026-10-15 | Harborline pages | builder | Sonnet 5.5 | `f8a77dd` |
| 2026-10-15 | Autocomplete touch race | debugger | Sonnet 5.5 | `d1ab90c` |
| 2026-10-15 | Focus ring and boundaries: opt-in contrast classes | builder | Sonnet 5.5 | `d7e6925`; the `contrast-focus` class left the library under P5 in `8487696` |
| 2026-10-15 | Inert removal | fixer | Sonnet 5.5 | `42b0054` |
| 2026-10-15 | Splitter: quiet divider, one ring, Files split capped at 55% | builder | Sonnet 5.5 | `492d85e` |
| 2026-10-15 | Accessible names, pages: example placeholders and reader's-words labels | builder | Sonnet 5.5 | `24f09f1` |
| 2026-10-15 | Accessible names, reference | builder | Sonnet 5.5 | `bb55173` |
| 2026-10-15 | Reference specimens | builder | Sonnet 5.5 | `31de896` |
| 2026-10-15 | Astra objective review of the lanes Sonnet and Opus held: pages and shell, examples, reference, inventory | astra | GPT-6 Astra | `1ad5c55` |
| 2026-10-15 | Astra review gaps, including Dispatch's drawer named Views | builder | GPT-6 Astra | `1ad5c55` |
| 2026-10-15 | Review of the Astra review gaps | reviewer; skeptic per finding | Claude Workflow (ultracode) | `f02423f` |
| 2026-10-15 | Review repairs | builder | GPT-6 Astra | `f02423f` |
| 2026-10-15 | Parallel design lanes from `1ad5c55`: lib (shared classes, opt-in contrast outline), shell (status sentences stay visible, Overview plate links and gallery, Go to's Ctrl K hint and key-hint footers, compact pills, no scroll inside a scroll narrower than the `lg` breakpoint), reference, examples (Board's Move dropdown, Settings, Records), access (Sign in's testimonial and trust row), mail (Article's fixed Share address), dispatch (metric info buttons and Switch to stay), files | builder | GPT-6 Astra | lib `ddf3ad3`; shell `affb2af`; reference `aeaae4c`; examples `38bffea`; access `afba1b4`; mail `192395e`; dispatch `92eac59`; files `c146fda` |
| 2026-10-15 | Research lanes from `e081a07`: toast, commands, overlay, listbox, styles2, tags, tree; the user relaxed H4 for the Tagger (research E5) and the Tree (research E4); E4 holds the standing rule | builder | GPT-6 Astra | toast `21640fa`; commands `6953db7`; overlay `0aba624`; listbox `83c2140`; styles2 `6c5fde8`; tags `53857f9`; tree `94ea317` |
| 2026-10-15 | Upstream table: pager bindings, expand-all, sort-priority wording | builder | GPT-6 Astra | `cc853b6`, `38e555d` (table) |
| 2026-10-15 | Upstream form: one sentence per failed constraint, password reveal, read before paint, presented-control signal, blur deferred under a pointer press (gaps 19, 20, 33, 37a, 40) | builder | GPT-6 Astra | `92fd6fd` (form) |
| 2026-10-15 | Release of table 0.0.10 and form 0.0.11, with Veneer re-pin | Orchestrator | — | `79e9332` (table), `0ec6e9f` (form), `140f095` |
| 2026-10-15 | Integration lanes: adopt the Toaster, Tagger, table pager, form fixes, overlay focus, clear command, and keycap on the pages | builder | GPT-6 Astra | mail `f2f3b7a`; dispatch `d75cf12`; access `d8c8bf8`; examples `103e49c`; harness `e0a26b6`; shell `feb522a`; reference `aef02c5` |
| 2026-10-15 | Form open-list field and release of form 0.0.12, with Veneer re-pin | builder; Orchestrator | GPT-6 Astra | `dbf2e6d` (form), `8f0bfd4` |
| 2026-10-15 | Final lanes: final-engine (plain-field clear route, Compose recipients), final-shell (Copier results, palette keycaps), select | builder | GPT-6 Astra | final-engine `4e36b58`; final-shell `8a5449d`; select `5159737` |
| 2026-10-15 | Mobile and reference rulings: mobile lane and reference rewrite (`reference-ia` Workflow) | Orchestrator; builder | GPT-6 Astra; Claude Workflow for the reference design | `4affb0c`, `3eab885`, `9e587d6` |
| 2026-10-15 | Engine switch to Claude roles and the brief procedure | Orchestrator | — | superseded by W3 and W4 |
| 2026-10-15 | Reference units on main: ref-foundations, ref-figures-b, ref-customize, shell-fix, ref-start, table-rows | opus; builder | Opus 5.5 (high); Sonnet 5.5 (low) | ref-foundations `5e14fc3`; ref-figures-b `0de9158`; ref-customize `3b603e6`; shell-fix `9e8b34e`; ref-start `f9dfd58`; table-rows `7aac01b`; autocomplete tokens `452ccb9`, `a2a7857` |
| 2026-10-15 | Fidelity refinement plan under B4 and P6: rf-focus, rf-shell, rf-pages, rf-select, rf-parts, rf-marks, rf-parity | Orchestrator | — | the unit rows that follow |
| 2026-10-15 | Upstream table expand request: cancelable `expand` request beside sort's | builder | Sonnet 5.5 (low) | `d5b771e` (table) |
| 2026-10-15 | Review of the table expand request | reviewer | Opus 5.5 | `05d2b70` (table) |
| 2026-10-15 | Release of table 0.0.11, with Veneer re-pin | Orchestrator | — | `c941ae5`, `639d85a` (table), `7698668` |
| 2026-10-15 | Confirm on main: the Confirm engine and Workspace Remove | opus | Opus 5.5 (high) | `375e1ba` |
| 2026-10-15 | Relaunch after the session handoff: rf-focus, rf-shell, rf-pages, and the rf-spy verification on main | Orchestrator | — | `96171a6` |
| 2026-10-15 | rf-pages: Files window, pane headers, and the Accounts, Dispatch, and Mail empty states | builder | Sonnet 5.5 (medium) | `edf9402` |
| 2026-10-15 | Journey baseline on main at `96171a6` | Orchestrator | — | no change; light-1280 journeys read 115 of 120 green |
| 2026-10-15 | rf-shell: collapsed Contents, autofill guard, Veneer badge audit | opus; verifier | Opus 5.5 (high); Haiku 5.5 | `291e69d`, `b19075c` |
| 2026-10-15 | rf-shell integration: Contents reading through collapsed groups | Orchestrator; verifier | Haiku 5.5 | `fd90fbb` |
| 2026-10-15 | Confirm inventory of button-triggered actions | grok | Cursor Grok 4.7 Extra High | `16f9e1e`, `277421d` |
| 2026-10-15 | Review of the Confirm inventory | reviewer | Opus 5.5 (high) | `16f9e1e`, `277421d` |
| 2026-10-15 | Confirm reconciliation under H10: unguarded page actions and Confirm engine defects | Orchestrator | — | `16f9e1e`, `a1e495d` (pages); `277421d`, `db06140` (engine) |
| 2026-10-15 | rf-focus: one Bootstrap focus ring everywhere | opus; verifier | Opus 5.5 (high); Haiku 5.5 | `8d01f7f`, `20a8724`; `3924600` reverted by `0b5ad4f` |
| 2026-10-15 | Confirm engine: conditional arming, named and focused armed button | builder; reviewer; Orchestrator | Sonnet 5.5 (low); Opus 5.5 (high) | `277421d`, `db06140` |
| 2026-10-15 | rf-marks: status glyphs, sequences, alert toast | builder; verifier | Sonnet 5.5 (low); Haiku 5.5 | `c4b16ec`, `2d8e268` |
| 2026-10-15 | toaster-paint: alert toast paint keyed on the Toaster's own attributes | builder | Sonnet 5.5 (low) | `79079dd` |
| 2026-10-15 | rf-pages: page headers and the empty-state recipe | builder; Orchestrator | Sonnet 5.5 (medium) | `edf9402`, `58f833a`, `91d8d44` |
| 2026-10-15 | table-close: detail rows close through Collapse | builder; reviewer; Orchestrator | Sonnet 5.5 (low); Opus 5.5 (high) | `532f869` |
| 2026-10-15 | rf-parts: chip, keycap, flush, meter, contrast, and busy parts | builder | Sonnet 5.5 (low) | `324036c`, `b45f689` |
| 2026-10-15 | parts-fixups from `b45f689` | builder | Sonnet 5.5 (low) | `5546684`, `7807aaa` |
| 2026-10-15 | User feedback on Go to, the Command palette, and the focus ring | Orchestrator | — | P5; `7a369fb` |
| 2026-10-15 | Focus ring ruled: every pack draws Bootstrap's ring | Orchestrator | — | P5; `2ccd3ad` |
| 2026-10-15 | Main-checkout repair: restored the `responsive: true` setting on the `align-self` entry in the `src/bootstrap/_utilities.scss` file and rebuilt both dist sheets | Orchestrator | — | no change; no diff against the `HEAD` commit |
| 2026-10-15 | onehalf-halo: One Half's focus halo and focus border by Bootstrap's formula | builder; Orchestrator | Sonnet 5.5 (low) | `2ccd3ad`, `4273285`, `5765929` |
| 2026-10-16 | rf-overflow: responsive overflow utilities | builder | Sonnet 5.5 (low) | `5527947`, `2c34372` |
| 2026-10-16 | Review of Copier and Resizer | reviewer | Opus 5.5 (high) | `6fb0bf9`, `8847f67` |
| 2026-10-16 | engines-fix: Copier's shared label, Resizer's drag end | builder; Orchestrator | Sonnet 5.5 (low) | `6fb0bf9`, `8847f67` |
| 2026-10-16 | rf-select: solid selection everywhere under P6 | opus; Orchestrator | Opus 5.5 (high) | `6f96d9c`, `bac985b` |
| 2026-10-16 | Palette layout: design, then build | planner; builder | Opus 5.5 (high); Sonnet 5.5 (low) | `7a369fb`, `85e9d5b` |
| 2026-10-16 | Overflow section: matrices per axis | builder; planner | Sonnet 5.5 (low); Opus 5.5 (high) | `fdd914d`, `ea0f400` |
| 2026-10-16 | Confirm on pages: every button-triggered destructive action, Accounts bulk Undo receipt | opus; Orchestrator | Opus 5.5 (high) | `16f9e1e`, `a1e495d`, `1f0db07` |
| 2026-10-16 | tags-reset: the Tagger draws its restored chip after a form reset | builder; Orchestrator | Sonnet 5.5 (low) | `7125bf8`, `1832a8e` |
| 2026-10-16 | focus-scope-removal: the `contrast-focus` class leaves the library | opus | Opus 5.5 (high) | `8487696` |
| 2026-10-16 | Review of focus-scope-removal | reviewer | Opus 5.5 (high) | `8487696`, `ebb024c` |
| 2026-10-16 | focus-scope-removal fixups | builder; Orchestrator | Sonnet 5.5 (low) | `8487696`, `ebb024c` |
| 2026-10-16 | Main gate on `ebb024c` | verifier | Haiku 5.5 (low) | `94ef70f` repaired its reds, among them the barrel pin from `3d8d465`; journeys read 115 of 119 at light-1280 and dark-390 |
| 2026-10-16 | rf-parity: skill, guide rows, and plan in line with the refinement | builder; Orchestrator | Sonnet 5.5 (low) | `779a29a`, `42dc75f` |
| 2026-10-16 | journey-repair: journeys, barrel pin, and outline hover against the refined design | opus | Opus 5.5 (high) | `94ef70f`; the census reads the specimens added in `0ff1cd1`; journeys 119 of 119 green at light-1280 and dark-390 |
| 2026-10-16 | Review of journey-repair | grok | Cursor Grok 4.7 Extra High | `94ef70f` |
| 2026-10-16 | journey-repair fixups | builder; Orchestrator | Sonnet 5.5 (low) | `94ef70f`, `cfb9973`; evidence in the `tmp/captures/states-before-recapture/` directory |
| 2026-10-16 | Recapture of the portfolio | Orchestrator | — | no change; stopped during light-1280 after the popup-specimen report |
| 2026-10-16 | Popup specimens report: listbox anatomy, with a showcase-wide guard | Orchestrator; builder | Sonnet 5.5 (medium) | `c5220c1`, `7276f1f` |
| 2026-10-16 | Review of listbox anatomy | grok | Cursor Grok 4.7 Extra High | `c5220c1`, `7276f1f` |
| 2026-10-16 | Editable table terrain: form, table, flush control, and the examples that join them | grok | Cursor Grok 4.7 Extra High | `e76ddb3`, `05508e3` |
| 2026-10-16 | Editable table design: Prices | planner | Opus 5.5 (high) | `e76ddb3`, `05508e3` |
| 2026-10-16 | Session exit plan | Orchestrator | — | superseded by the session close of 2026-10-18 |
| 2026-10-16 | Routing ruling: Grok holds the objective and skeptical review lanes while Astra is dark | Orchestrator | — | superseded by W4 |
| 2026-10-16 | Re-verdict items: collection, then reconciliation of both runs | grok | Cursor Grok 4.7 Extra High | the `.orkestrel/veneer/designs/reverdict.md` file |
| 2026-10-16 | Implementation on Claude only | Orchestrator | — | superseded by W3 |
| 2026-10-16 | Law in every brief | Orchestrator | — | W1, W2 |
| 2026-10-16 | Main gate on `1f0db07` | verifier | Haiku 5.5 (low) | no change; ended at the harness's 30-minute limit after 1013 passing `app:browser` cases |
| 2026-10-16 | prices-build, ended by the session limit | opus | Opus 5.5 (high) | no change; no report |
| 2026-10-18 | Session close at the user's request | Orchestrator | — | no change; merged branches and the `elements` and `mailbox` folders deleted |
| 2026-10-18 | prices-build, continued from the worktree's edits: Prices, an editable price table | opus | Opus 5.5 (high) | `e76ddb3` |
| 2026-10-18 | Review of prices-build | grok | Cursor Grok 4.7 Extra High | `e76ddb3` |
| 2026-10-18 | prices-fixups | builder; Orchestrator | Sonnet 5.5 (medium) | `e76ddb3`, `05508e3` |
| 2026-10-18 | Scoped captures design: scopes with drill-down, runner, manifest | Orchestrator; planner | Opus 5.5 (high) | the `.orkestrel/veneer/designs/captures.md` file |
| 2026-10-18 | prices-journey: Prices states, journey, and documents | builder | Sonnet 5.5 (medium) | `4c797fb`, `5265237`, `eddf4b1` |
| 2026-10-18 | Main gate on `eddf4b1` | verifier | Haiku 5.5 (low) | `cb4c9ba` repaired its one red; journeys light-1280 and dark-390 in one process read 242 green in 1,468 s |
| 2026-10-18 | table-scope: table-control queries scoped to their own table | builder | Sonnet 5.5 (low) | `cb4c9ba` |
| 2026-10-18 | Session close: ledger, handoff, scoped-capture design, rebuilt showcase | Orchestrator | — | `8ebf223` |
| 2026-10-18 | Review of the unpushed chooser commits for test 0.0.26 | grok | Cursor Grok 4.7 Extra High | `b10ed1c`, `7130765` (test), held for 0.0.27 |
| 2026-10-18 | Test 0.0.26: visit, gap 68a refusal of a repeated placement, release | Orchestrator; builder | Sonnet 5.5 | `90f46a7`, `5fd4138` (test); `441f9bd`, `b041cca` record the wave |
| 2026-10-18 | Helper inventory of Veneer's setup modules, then the extraction design | grok; planner | Cursor Grok 4.7 Extra High; Opus 5.5 (high) | `45a17dc`, `2c45f81`, `af4e857`, `f398bf5`, `65d9624`, `483f0e7`, `449a37a`, `2899564` (test); the refused and kept helper candidates are evidence in the `tmp/units/helper-design-proposal.md` file |
| 2026-10-18 | `createKeyboardEvent` extraction | builder | Sonnet 5.5 | `2c45f81` (test), `7cc6255` |
| 2026-10-18 | The `chooseFiles` function moved into the server helpers | builder | Sonnet 5.5 | `af4e857` (test) |
| 2026-10-18 | Browser helpers split into journeys, captures, colors, and sheets modules | builder | Sonnet 5.5 | `f398bf5` (test) |
| 2026-10-18 | Color helpers: the `readColorContrast` and `collectSelectorClasses` functions | opus | Opus 5.5 | `f254c0b`, `65d9624` (test), `0b58b1e` |
| 2026-10-18 | Review of the color helpers | grok | Cursor Grok 4.7 Extra High | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Pointer and focus helpers: the `parkPointer`, `walkFocus`, `collectTabStops`, and `waitForStability` functions | builder | Sonnet 5.5 (high) | `a34e2bf`, `483f0e7` (test), `17797af` |
| 2026-10-18 | Pointer and focus helpers close: Article duplicate placement and redundant parks | builder | Sonnet 5.5 | `d49f4b9`, `9bd5bb5`, `e621619` |
| 2026-10-18 | Review of the pointer and focus helpers | grok | Cursor Grok 4.7 Extra High | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Fixups for the color and pointer reviews | builder | Sonnet 5.5 | `9dcff61` (test), `7e13d24` |
| 2026-10-18 | Capture helpers: the `settleCapture` function and the scroll readers, before the placement ruling | opus | Opus 5.5 | no change; stopped for an import-graph placement ruling |
| 2026-10-18 | Capture helpers, after the placement ruling | opus | Opus 5.5 | `449a37a` (test), `1c1f68b` |
| 2026-10-18 | Review of the capture helpers | grok | Cursor Grok 4.7 Extra High | `f62a1c4` (test) |
| 2026-10-18 | Protocol helpers: the `sendProtocol` reply and the `readProtocolPoint`, `readProtocolNode`, and `readAccessibilityNode` functions | builder | Sonnet 5.5 (high) | `2899564` (test), `f715a68` |
| 2026-10-18 | Fixups for the capture helpers review | builder | Sonnet 5.5 | `f62a1c4` (test) |
| 2026-10-18 | Review of the protocol helpers | grok | Cursor Grok 4.7 Extra High | `9802615` (test) |
| 2026-10-18 | Fixups for the protocol helpers review | builder | Sonnet 5.5 (high) | `9802615` (test) |
| 2026-10-18 | Helpers gate: package and Veneer lanes | verifier | Haiku 5.5 | `e3e3462`; both lanes green apart from the native file choice proofs |
| 2026-10-18 | policy-mirror: unmirrored app tests moved to the places their scopes name | builder | Sonnet 5.5 (medium) | `276383d`, `c188c08` |
| 2026-10-18 | Selective recapture terrain: what a filtered `CAPTURE=1` run costs and breaks | grok | Cursor Grok 4.7 Extra High | `25196cf`, `bf77076` |
| 2026-10-18 | Showcase rebuilt on `c188c08` and after the Prices merge | Orchestrator | — | `8ebf223` |
| 2026-10-18 | One placement per state, guarded in every journey run (the `capture-once` lane; duplicates from `3eab885`) | builder | Sonnet 5.5 (medium) | `25196cf`, `bf77076` |
| 2026-10-19 | Chooser scaffold design: a presence-owned commands seed | planner | Opus 5.5 | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Chooser scaffold hook from `4d67f0f32` (scaffold) | opus | Opus 5.5 | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Review of the chooser scaffold hook | grok | Cursor Grok 4.7 Extra High | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Chooser scaffold hook fixups | builder | Sonnet 5.5 | `2cc1ded7a` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102: fast-forward of the Bindings chain and the hook, fresh-clone fix, migration probe | Orchestrator | — | `5ae2e8d8f`, `97eea2ea3` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 audit of the chain and the hook | analyst | GPT-6 Astra (high) | no change; the gate settled its open claim |
| 2026-10-19 | Scaffold 0.0.102 review of the chain and the hook | reviewer | Opus 5.5 (high) | `06f329115` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 fixes: the seed's type proof and the declared-package wording | builder | Sonnet 5.5 (high) | `06f329115` (scaffold) |
| 2026-10-19 | Scaffold 0.0.102 gate: the `prepublishOnly` chain in a standalone clone | verifier | Haiku 5.5 (high) | no change; every step exited 0 in 862 s |
| 2026-10-19 | Scaffold 0.0.102 preparation and publication | Orchestrator | — | `19671436e` (scaffold) |
| 2026-10-19 | Test 0.0.27: chooser through the commands hook, extracted helpers, audit fix rounds, release | Orchestrator; analyst; builder | GPT-6 Astra (high); Sonnet 5.5 | `8ebaae3`, `f307bed`, `afc64ef`, `d99e99f`, `bf7e7a1`, `84af7d0` (test) |
| 2026-10-19 | Veneer adoption of test 0.0.27 and scaffold 0.0.102: helpers lane merge | Orchestrator | — | `621a2c1` |
| 2026-10-19 | Dissolution of the audit, design, and behavior-contract files into their owners | Orchestrator; analyst | GPT-6 Astra (high) | `8a2517d` |
| 2026-10-19 | Engine spread and bounded lanes | Orchestrator | — | W3, W5 |
| 2026-10-19 | uicookies collection fetch, inventory, and catalog | analyst | GPT-6 Astra | the `.orkestrel/veneer/research/uicookies.md` file |
| 2026-10-19 | Reference plan design: blind planner and analyst lanes | planner; analyst | GPT-6 Astra | `2672be8` |
| 2026-10-19 | Reference plan falsify round over the reconciled proposal | falsify lenses | Claude Workflow | `2672be8` |
| 2026-10-19 | Reference plan rulings by the user: plain avatar, Timeline inside steps-timeline, one review per section, dedicated capture command, checkpoints for stock sections, journey and capture selectors at S3 | Orchestrator | — | `2672be8`; gap 70 in the `.orkestrel/veneer/gaps.md` file |
| 2026-10-20 | Scaffold 0.0.104 visit: Veneer | Orchestrator | — | `301213e`, `739ea9c`, `21c2d11` |
| 2026-10-20 | Scaffold 0.0.104 visits: html and workspace, taken with no bump | Orchestrator | — | `238258b` (html), `3e4118d` (workspace) |
| 2026-10-20 | Sass hold at 1.105.2 while 1.106.0 refuses empty attribute values | Orchestrator | — | `ba4aeb5` |
| 2026-10-21 | Test 0.0.29 visit: Scaffold 0.0.104, `vitest` peer moved to the `^4.1.12` range | Orchestrator | — | `7974241`, `17a934b` (test) |
| 2026-10-21 | Tab-traversal step through a segmented native date or time input | astra | GPT-6 Astra (high) | `85edb4a` (test) |
| 2026-10-21 | Review of the Tab-traversal fix | reviewer | Claude Workflow | `a821300` (test) |
| 2026-10-21 | Guide 0.0.25 visit | Orchestrator | — | `89c3fc8`, `3dc458c` (guide) |
| 2026-10-21 | Form 0.0.13 and table 0.0.12 visits | Orchestrator | — | `9a4754a` (form), `1fd3129` (table) |
| 2026-10-21 | Review of the test, guide, form, and table releases | reviewer | Claude Workflow | `17a934b` (test), `3dc458c` (guide), `9a4754a` (form), `1fd3129` (table) |
| 2026-10-21 | Publication of test 0.0.29, guide 0.0.25, form 0.0.13, and table 0.0.12 with one code | Orchestrator | — | no change; the user published the releases |
| 2026-10-21 | Development re-pins of guide 0.0.25 and test 0.0.29 in test, guide, form, table, html, and workspace | Orchestrator | — | `a6b34f0` (test), `0c8cdad` (guide), `fb00f91` (form), `0c034c7` (table), `31ce2ed` (html), `b1a5e09` (workspace) |
| 2026-10-21 | Veneer adoption: statechart reading for reachable controls, re-pin to test 0.0.29, guide 0.0.25, form 0.0.13, and table 0.0.12, contended Prices and Records budgets sized to 30 s | Orchestrator | — | `c3a2c67`, `2e7ab65` |
| 2026-10-21 | Closing sweep of uncited scratch files in Veneer, test, guide, form, table, html, and workspace | Orchestrator | — | `ccdfce7`; the sweep deleted 2,063 uncited files in Veneer and 915 in test, guide, form, table, html, and workspace |
| 2026-10-21 | Sweep checkers and skeptics over the uncited reports and the research corpora | checker; skeptic | Claude Sonnet 5.5 and Opus 5.5 Workflows | no change; no unrecorded idea found |
| 2026-10-21 | Removal of dead scratch-file citations from the ledger, with verification | writer; verifier | Claude Opus 5.5; Sonnet 5.5 | `ccdfce7` |
| 2026-10-21 | Handoff cold readers; the 2026-10-20 handoff text is in `0297636` | readers | Claude Sonnet 5.5; Cursor Grok 4.7 through the `delegate_task` tool | `ccdfce7` |
| 2026-10-22 | Routing ruling for the engine foundation session: Claude models only; Codex and Cursor excluded; W3 and W4 stand for later sessions | Orchestrator | — | `4ce8c38` |
| 2026-10-22 | Engine absorb (`wf_a80360f3-ba1` Workflow): 22 Haiku readers over bounded regions, 4 Sonnet maps, 8 Haiku skeptic lanes, 1 Sonnet critic; the helper distillate and the Bootstrap 5.3.8 source reading by one Haiku Agent each | distiller; synthesizers; skeptics; critic | Claude Haiku 5.5 and Sonnet 5.5 Workflow | `4ce8c38` |
| 2026-10-22 | Engine foundation design: blind planner and analyst lanes on one brief, Opus holding the objective lane under the session routing; reconciled by the Orchestrator | planner; analyst | Claude Opus 5.5 (high) through the `delegate_task` tool | `4ce8c38`; `ideas.md` ideas 202 to 208 |
| 2026-10-22 | Engine foundation unit U1: one nearest-scope rule and the host contract | opus; verifier | Claude Opus 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `01a6f77` |
| 2026-10-22 | Engine foundation unit U2: the error code list, the branded error and guard, the form and table family codes | opus; verifier | Claude Opus 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `c5f074d` |
| 2026-10-22 | Engine foundation unit U3: one `ATTRIBUTE_NAMES` tree and every marker read through it | builder; verifier | Claude Sonnet 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `6a28c31` |
| 2026-10-22 | Engine foundation unit U4: the `defer` member of `PluginInput` and the plain Form and Table plugins | opus; verifier | Claude Opus 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `1452170` |
| 2026-10-22 | Engine foundation unit U5: one plugin factory shape, realm-aware guards, `emitEvent` in the element's realm, the shared factory doc sentence | builder; verifier | Claude Sonnet 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `60f2389` |
| 2026-10-22 | Engine foundation unit U5b: the form, table, and input hosts through realm-aware guards | builder; verifier | Claude Sonnet 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `f9162c5` |
| 2026-10-22 | Engine foundation unit U6: Copier, Time, Wake, and Fullscreen project their own state, declare cancelability, and release last (re-run after a rate-limit stop) | builder; verifier | Claude Sonnet 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `f0bed3c` |
| 2026-10-22 | Engine foundation unit U7: the `class` projection category replaces `VeneerClassState`; Form and Table own first, declare cancelability, and Table renders at construction | builder; verifier | Claude Sonnet 5.5 (high) through the `delegate_task` tool; Haiku 5.5 | `4e07e22` |
| 2026-10-22 | Engine foundation unit U8: Drag claims its key, owns its constructed peers, and emits one gesture per step | opus; analyst; verifier | Claude Opus 5.5 (high); GPT-6 Astra (high) audit, FAIL on four claims; GPT-6 Luna (medium), three runs; all through the `delegate_task` tool | `5d2b3fa` |
| 2026-10-22 | Engine foundation unit U8b: the Drag fix from the Astra audit (release after peer teardown, re-entrant construction refused, transfer `reduce`, options resolved once, qualified step sentence) | astra | GPT-6 Astra (high) through the `delegate_task` tool | `5d2b3fa` |
| 2026-10-22 | Engine foundation unit U9: one listbox anatomy contract, `supportsListboxPopover`, Tagger `MANUAL`, the refresh, show, and refusal docs | builder; analyst; verifier | GPT-6.1 Sol (high); GPT-6 Astra (high) audit, FAIL on three claims; GPT-6 Luna (medium), two runs; all through the `delegate_task` tool | `0fbaf49` |
| 2026-10-22 | Engine foundation unit U9b: the listbox fix from the Astra audit (demand-driven traversal, empty row from the match result, collapsed-refresh revalidation) | astra | GPT-6 Astra (high) through the `delegate_task` tool | `0fbaf49` |
| 2026-10-22 | Engine foundation unit U6b: the U6 and U7 lifecycle fix from the Astra audit (projection refusal after teardown, reconcile after notification, construction rollback, partial-bind cleanup) | analyst; astra; verifier | GPT-6 Astra (high) audit of U6 and U7, FAIL on five claims and O1; GPT-6 Astra (high), two runs; GPT-6 Luna (medium); all through the `delegate_task` tool | `8ea348b` |
| 2026-10-22 | Engine foundation unit U1b: one owning scope per routed dispatch, clear rechecks service (from the Astra audit of U1 to U5b) | analyst; astra; verifier | GPT-6 Astra (high) audit of U1 to U5b, FAIL on eight claims; GPT-6 Astra (high); GPT-6 Luna (medium); all through the `delegate_task` tool | `d4974b3` |
| 2026-10-22 | Engine foundation unit U5c: native brand checks in the realm guards, family codes for component-imposed refusals, marker names through `ATTRIBUTE_NAMES`, `{}` Veneer factory defaults (from the same audit) | astra; verifier | GPT-6 Astra (high); GPT-6 Luna (medium); both through the `delegate_task` tool | `cc3873e` |
| 2026-10-22 | Engine foundation units U10 to U14 in parallel lanes, with fix units U10b, U11b, U13b: seven small engines, `resolveCollaborator`, Bootstrap TSDoc, `let` removal and three walk helpers, guide parity | builder; astra; verifier (runner); analyst; reviewer | GPT-6.1 Sol (high) lanes `w10` and `w1213`; GPT-6 Astra (high) lane `w11`; GPT-6 Luna (medium) runner; GPT-6 Astra (high) audits of the Sol lanes; Claude Opus 5.5 (high) audit of `w11`; all through the `delegate_task` tool, coordinated by `t3_thread_send` | `506d244` |
| 2026-10-22 | Engine foundation unit U15: every DOM and event type test through a native brand-check guard | astra; builder; verifier (runner) | GPT-6 Astra (high) lane `w15g`; GPT-6.1 Sol (high) lanes `w15a`, `w15b`; GPT-6 Luna (medium) runner; all through the `delegate_task` tool, coordinated by `t3_thread_send` | `4bbd407` |
| 2026-10-22 | Engine foundation falsify round 1 at `4bbd407` and fix round R2 (U16 to U19 with U18b): trigger-owner routing, engine rollback and options, the attribute boundary, stack-safe walks | analyst; reviewer; astra; builder; verifier (runner) | GPT-6 Astra (high) objective lane; Claude Opus 5.5 (high) subjective lane; GPT-6 Astra (high) lanes `w16`, `w19`; GPT-6.1 Sol (high) lanes `w17`, `w18`; GPT-6 Luna (medium) runner; all through the `delegate_task` tool | `ceaa93d` |
| 2026-10-22 | Engine foundation falsify round 2 at `ceaa93d` and fix round R3 (U20 to U22): admissions before callbacks, native-rooted stack-safe walks, Tagger order, Toaster teardown isolation, deferral cleanup, lifecycle and surface docs | analyst; reviewer; astra; builder; verifier (runner) | GPT-6 Astra (high) objective lane; Claude Opus 5.5 (high) subjective lane; GPT-6 Astra (high) lanes `w20`, `w21`; GPT-6.1 Sol (high) lane `w22`; GPT-6 Luna (medium) runner; all through the `delegate_task` tool | `b3a33c7` |
| 2026-10-22 | Parallel writer lanes under one message protocol from U10 onward: a protocol file, a roster, and one runner lane owning every process, coordinated with `t3_thread_send` | Orchestrator | — | the `orkestrel-parallel` skill, written uncommitted into scaffold for the scaffold session to review; the adoption file `PARALLEL.md` is untracked in Veneer |
| 2026-10-23 | Engine foundation falsify round 3 at `b3a33c7` and fix round R4 (U23 to U25): live sibling walks, Bootstrap's Scrollspy order, the recursion census, isolated owner teardown with `executeCleanup`, stack-safe Drag peer teardown, the deferral snapshot, Follow's committed state, the routing docs, and the parameter law | analyst; reviewer; astra; builder; verifier (runner) | GPT-6 Astra (high) objective lane; Claude Opus 5.5 (high) subjective lane; GPT-6 Astra (high) lane `w23`; GPT-6.1 Sol (high) lanes `w24`, `w25`; GPT-6 Luna (medium) runner; all through the `delegate_task` tool | `a41ab1d` |
| 2026-10-23 | Engine foundation falsify round 4 at `a41ab1d` and fix round R5 (U26): live-owner and authored-options refusal before options in Combobox and Intake, the constructor census, and the walk, count, Follow, and options docs; closed by a mutation probe under the size gate | analyst; reviewer; builder; verifier | GPT-6 Astra (high) objective lane; Claude Opus 5.5 (high) subjective lane; GPT-6.1 Sol (high); GPT-6 Luna (medium) gate; all through the `delegate_task` tool | `4ce8c38` |
| 2026-10-23 | The user waived the chunk's tree-wide `verifier` sweep; the round closed on the scoped closing gates of fix rounds R2 to R5 and the R4 `light-1280` journey run (121 cases) | Orchestrator | — | no change; the user's ruling |
| 2026-10-23 | Scaffold 0.0.105 at the user's request: the `orkestrel-parallel` skill with its § Parallelism amendment and the `verifier` runner charter, the `@orkestrel/test` and `@orkestrel/guide` re-pins, and the `catalog --all` refresh; the user retired Veneer's and scaffold's `PARALLEL.md` files; published from the clone with the user's one-time code and served as `latest` | analyst; analyst (re-audit); verifier | GPT-6 Astra (high) review and re-audit; GPT-6 Luna (medium) `prepublishOnly` gate in the standalone clone `scaffold-release-0105`; all through the `delegate_task` tool | scaffold `31f992942`, `4a5e0d7ee`, `94ab0939e`, `9fd825216`, `b40ed8a65` |
| 2026-10-23 | S2: the accepted reference organization and names, from the `s2-apply` brief with its eight Tagger answers, Text opacity in Colors, and the three capture exceptions kept | astra | GPT-6 Astra (high), through the `delegate_task` tool | `39fda8e` |
| 2026-10-23 | S2 `orkestrel-falsify` round: ten claims; FAIL 7, 8, 10 with outside findings O1 (`text-reset`) and O2 (the Tagger event pin) | reviewer; checker | Claude Opus 5.5 (high) through the `delegate_task` tool; six Claude Haiku 5.5 checkers with Claude Sonnet 5.5 skeptics in the Orchestrator's Workflow `wf_350e4e06-475` | `39fda8e` |
| 2026-10-23 | S2 fix unit F1 (six findings, three closed by mutation probes) and the reviewer's re-audit of the repaired claims: PASS | astra; reviewer | GPT-6 Astra (high) in the writer's lane; Claude Opus 5.5 (high) in the reviewer's lane | `39fda8e` |
| 2026-10-23 | S2 gate, scoped by the user's choice: `format:check`, `lint:check`, `check`, `build`, every non-journey project, and the whole journey file at `light-1280` (121 cases); GREEN, tree unchanged | verifier | GPT-6 Luna (medium), through the `delegate_task` tool | `39fda8e` |
| 2026-10-23 | S3 absorb: the captures design read against the tree; 47 drift rows, skeptics on each, and a completeness critic | readers; reconciler; skeptics; critic | Claude Haiku 5.5 and Sonnet 5.5 nodes in the Orchestrator's Workflow `wf_06bd6a90-9f1` (before the user's Codex-first ruling) | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 tag probe: eight Vitest facts executed in browser mode | astra | GPT-6 Astra (high), through the `delegate_task` tool | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 design round on the fourteen open shapes | planner; analyst | Claude Opus 5.5 (high) `planner` and GPT-6 Astra (high) `analyst`, blind, through the `delegate_task` tool | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 design amendment and its fix round from an adversarial verifier (21 findings held) | opus; checkers; skeptics | Claude Opus 5.5 (high) writer through the `delegate_task` tool; Claude Sonnet 5.5 checkers and Haiku 5.5 skeptics in Workflow `wf_1bd953ae-0a5` (before the user's Codex-first ruling) | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 U1 probe: the file-level `beforeAll`, singleton `it.each`, and the guide lexer | builder | GPT-6.1 Sol (high), through the `delegate_task` tool | `.orkestrel/veneer/designs/captures.md` |
| 2026-10-23 | S3 U2 helpers in `tests/setupBrowser.ts` and its proof, with fix F1 (variant-conditioned unsplit states) | astra | GPT-6 Astra (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-23 | S3 U3 wrapper `configs/app/vite.journey.config.ts`, with fixes F1 (typed selection) and F2 (ENOENT-only capture listing) | builder | GPT-6.1 Sol (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-23 | S3 U4 runner under `tmp/units/` and its probe, with fix F1 (labeled project names); the files stay untracked until S7 | astra | GPT-6 Astra (high), through the `delegate_task` tool | `fce40fa` records each file's sha256 |
| 2026-10-24 | S3 U5 journey annotations, recorded portfolios, the parking refusal, and the scoped closing proof, with the Orchestrator's scope extension over the `UNSPLIT_CASES` rows; the full `light-390` run passed 250 cases | astra | GPT-6 Astra (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 U6 prose and the boot case's removal | builder | GPT-6.1 Sol (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 U7 acceptance: six runner controls and the gates; GREEN | verifier | GPT-6 Luna (medium), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 `orkestrel-falsify` round: eleven claims; reviewer FAIL 3, 5, 11; checker FAIL 8, ruled by design (the boot case's ordered removal) | reviewer; checker | GPT-6 Astra (high) reviewer lane; GPT-6 Luna (high) checker lane; blind, through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 fix A1, the per-runner selection request: round 1 stopped on a brief that contradicted the design, round 2 built it, round 3 repaired the wrong-pid proof and closed by a mutation probe | astra | GPT-6 Astra (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 fix A1 independent pass: seven mutations; FAIL 4 (the wrong-pid proof), repaired in A1 round 3 | reviewer | GPT-6.1 Sol (high), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | S3 pre-commit gate: `git diff --check`, format, lint, `test:policy`, `test:guides`, and the campaign sweep; GREEN | verifier | GPT-6 Luna (medium), through the `delegate_task` tool | `fce40fa` |
| 2026-10-24 | The user accepted S3 and ruled V8: J3 stays one case per section on the 1,403.0 ms boot cost | Orchestrator | — | `fce40fa`; `.orkestrel/veneer/designs/captures.md` § Rulings |
| 2026-10-24 | Check the shortest responsible path to S7: S4, S5, S7, then S6; preserve the accepted runner; prepare portability and generator ownership before extending it | analyst | GPT-6 Astra (high), through the `delegate_task` tool | `tmp/units/s7-resequence-review-report.md` |
| 2026-10-24 | Preserve the accepted S3 source at its existing paths and align the campaign sequence and S7 promotion preparation | Orchestrator | GPT-6 Astra (xhigh), Codex harness | `.orkestrel/veneer/plan.md` § State; `.orkestrel/veneer/designs/captures.md` § Interim runner |
| 2026-10-24 | Verify S3 staged blobs, working files, and recovered bytes against the accepted digests; check the revised sequence and campaign sweep; recheck the final recovery citation and ledger | verifier | GPT-6 Luna (medium), through the `delegate_task` tool | `409b77d`; `tmp/units/s7-resequence-verify-report.md`; `tmp/units/s7-resequence-final-report.md` |
| 2026-10-24 | Handoff cold read: two blind readers opened S4 from the record alone, answered the state, first actions, routing, constraints, untracked dependencies, and rulings correctly, and found 20 record defects | analyst; analyst | GPT-6 Astra (high) and GPT-6.1 Sol (high), blind, through the `delegate_task` tool | `.orkestrel/veneer/plan.md` § State, the S4 open points |
| 2026-10-24 | Handoff prose fix: two guide sentences S3 left stale, the workbench's One Half state names, and a test's unit-run directory | builder | GPT-6.1 Sol (high), through the `delegate_task` tool | `guides/veneer.md`, `skills/enterprise-veneer/references/workbench.md`, `tests/setupBrowser.test.ts` |
| 2026-10-24 | Cleanup W14 audit of the `tmp/` deletion manifest: FAIL 1 (two memory-resolved citations and the runner's stage outputs) and 3 (the loose files unread) | reviewer | GPT-6.1 Sol (high), through the `delegate_task` tool | no change; the stage outputs stay and the memory sentence is now generic |
| 2026-10-24 | Cleanup reconciliation of 34 loose `tmp/` files: PROMOTE 5, DELETE-OK 29 | analyst | GPT-6 Astra (high), through the `delegate_task` tool | `.orkestrel/veneer/ideas.md` ideas 221 to 232; the `ruling-provenance` memory |
| 2026-10-24 | User accepted the S4, S5, S7, S6 reorganization and instructed implementation; committed and pushed the preservation and sequence checkpoints | Orchestrator | GPT-6 Astra (xhigh), Codex harness | `409b77d`; `7cf6060` |
| 2026-10-24 | Map each actual mixed case to independently selectable successors, preserving its assertions and the complete census | analyst | GPT-6 Astra (high), through the `delegate_task` tool | `tmp/units/s4-split-map-report.md`; `.orkestrel/veneer/designs/captures.md` § S4. |
| 2026-10-24 | Settle the portable runner's host contract, config loading, generated override, and interruption proofs before S4 code | analyst | GPT-6 Astra (high), through the `delegate_task` tool | `tmp/units/s7-contract-report.md`; `.orkestrel/veneer/designs/captures.md` § S7. |
| 2026-10-24 | S4 failing-first selection: Select J3 matched no executable case; after the host test lane cleared, Board parked before a body ran and left every frame unchanged | verifier | GPT-6 Luna (medium), through the `delegate_task` tool | `tmp/units/s4-baseline-report.md`; `tmp/units/s4-baseline-report-2.md` |
| 2026-10-24 | Implement S4.1 and S4.2: per-section J3, independent registration and contribution census, Reference composition and Contents accumulation | astra | GPT-6 Astra (high), through the `delegate_task` tool | `tmp/units/s4-j3-report.md`; verification pending |
| 2026-10-24 | Verify J3: mechanical gates, focused setup, Select journey and capture, Reference composition, and Contents accumulation pass on unchanged implementation bytes. Select capture changes only its requested frame; journeys change none. External host contention interrupts section integration; guide, policy, and full setup proofs remain unrun. Prepare these proofs through a serial driver, bounded boundary process scans, and no automatic retries following the user's terminal-launch constraint. T3 rejects the successor dispatch with parent_not_active; no test starts. Mutation controls and broader S4 acceptance remain pending. | verifier; Orchestrator | GPT-6 Luna (medium); GPT-6 Astra (xhigh), Codex harness | `tmp/units/s4-j3-verify-report.md`; `tmp/units/s4-j3-verify-report-2.md`; `tmp/units/s4-j3-verify-3/report.md`; `tmp/units/s4-j3-verify-report-4.md`; `tmp/units/s4-j3-verify-5/report.md`; `tmp/units/s4-j3-verify-6/report.md`; `tmp/units/s4-j3-verify-brief-7.md`; `tmp/units/s4-j3-verify-7-dispatch.md` |
| 2026-10-24 | S4.1 and S4.2 mutation controls and restored proofs: navigation, registration, contribution, visited-set, accumulated-group, and default-motion controls fail as intended; complete J3 passes 111 sections plus closing | verifier | GPT-6 Luna (medium), native Codex lane | `ddf9a77` |
| 2026-10-24 | S4.3 reference successors: six mixed reference cases become 28 single-owner successors | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium); native Codex lanes | `ddf9a77` |
| 2026-10-25 | S4.4 shell and arrival successors: 28 successors with geometry, framing, and registration controls | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium); native Codex lanes | `ddf9a77` |
| 2026-10-25 | S4.5 One Half destinations and independent Board, Settings, and Records workflows; complete `PACKED` coverage | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium); native Codex lanes | `ddf9a77` |
| 2026-10-25 | S4.6 ownership: exception table retired, unconditional ownership guard, guide and skill citations updated | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium); native Codex lanes | `ddf9a77` |
| 2026-10-25 | S4.7 acceptance: Select, Forms, Mail, Contents, Reference across four variants; full phones light 416/416, dark 288/288 | verifier | GPT-6 Luna (medium), native Codex lane | `ddf9a77` |
| 2026-10-25 | S4.8 closing audit: objective and subjective lanes PASS on eight claims | analyst; reviewer | GPT-6 Astra (xhigh); GPT-6.1 Sol (high); native Codex lanes | `ddf9a77` |
| 2026-10-25 | Scaffold parallel-instruction amendment released as `@orkestrel/scaffold` 0.0.107 | builder; reviewer; verifier | Codex lanes | scaffold `3dd63df95` |
| 2026-10-25 | Scaffold 0.0.107 adoption prepared across 43 consumer repositories; their sessions pushed Budget, Emitter, Abort, Brief, Supervisor, Codec, Contract, CSV, and others; the user then stopped propagation except Veneer | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium) | `tmp/units/parallel-adoption/protocol.md` |
| 2026-10-25 | S5 implementation contract: units S5.1 to S5.6 and the exit map | analyst | GPT-6 Astra (xhigh), native Codex lane | `tmp/units/s5-integrity-contract-report.md` |
| 2026-10-25 | S5.1 contracts and browser composition: scoped portfolios and source attribution | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium) | `c53e00f` |
| 2026-10-26 | S5.2 selection request and suite records | builder; verifier | GPT-6.1 Sol (high); GPT-6 Luna (medium) | `5b58b78` |
| 2026-10-26 | S5.3 integrity engine and runner: stamp, check, lookup, containment | astra; verifier | GPT-6 Astra (xhigh); GPT-6 Luna (medium) | `fc12748` |
| 2026-10-26 | S5.4 readers (preflight, contact sheets) and guide capture-row parity | astra; verifier | GPT-6 Astra (xhigh); GPT-6 Luna (medium) | `fc12748` |
| 2026-10-26 | Registry producer and importer; first complete phones and publication: light 416/416, dark 288/288, 611 browser entries, Vue 8/8 | astra; verifier | GPT-6 Astra (xhigh); GPT-6 Luna (medium) | `fc12748`; tools in `tmp/units/s5-registry-proof-prepared/` and `s5-current-registry-prepared/` |
| 2026-10-27 | S5 source review: two blind lanes; a reader omission and two reporter-admission gaps, fixed with regressions | analyst; reviewer | GPT-6 Astra (xhigh), two lanes | `fc12748` |
| 2026-10-27 | Mail capture 1 failed on 305 obsolete flat frames; capture 2 archived 326 flat PNGs, then its 300 s cap killed rest-stage stamping | verifier | GPT-6 Luna (medium) | `tmp/units/s5-mail-capture-2/` |
| 2026-10-27 | Digest cache: each input hashed once per pass, down from 4 + 74; Mail stamping 58 s to 3.36 s | builder | Claude Opus 5.5 (high), because Codex was dark | `fc12748` |
| 2026-10-27 | Digest cache review: PASS on six claims; proof gaps O1 and O2 closed by mutation probes | reviewer; builder | Claude Opus 5.5 (high), two lanes | `fc12748` |
| 2026-10-27 | Mail capture 3 (28 frames current); `--state mail-screen` singleton; inherited-flag journey isolation | verifier | Claude Sonnet 5.5 (high) | `fc12748` |
| 2026-10-27 | S5 scoped gates: `check` and `test:guides` red | verifier | Claude Sonnet 5.5 (medium) | `fc12748` |
| 2026-10-27 | S5 `orkestrel-falsify` round: objective FAIL 4, 8, 11; subjective FAIL 4, 7, 8, 11 with O1 to O3 | analyst; reviewer | Claude Opus 5.5 (high), two blind lanes | `fc12748` |
| 2026-10-27 | Fix A: `examples:files` variants, sibling controls, artifact-bound records, browser-only `stale all`, forged-claim faults | builder | Claude Opus 5.5 (high) | `fc12748` |
| 2026-10-27 | Fix B: per-invocation artifacts, unattested-variant refusal, tracked tests free of `tmp/` imports, root `check` green | builder | Claude Opus 5.5 (high) | `fc12748` |
| 2026-10-27 | S5 re-audit: every repaired claim confirmed by reading; 4e and 7e wait on the registry refresh | reviewer | Claude Opus 5.5 (high) | `fc12748` |
| 2026-10-27 | Registry refresh attempt 1 stopped at the producer writer pin; the rebind lane rebound the pins and per-invocation artifact derivation, then hit the Claude rate limit before reporting | verifier; builder | Claude Sonnet 5.5; Claude Opus 5.5 | `tmp/units/s5-refresh-accept/report.md` |
| 2026-10-27 | S5 checkpoint gates (`check`, format, lint, config, policy, setup, guides, runner typecheck, stale 116 + 1 skipped, journey 70/70), commit, and push | Orchestrator | — | `fc12748` |
| 2026-10-27 | The remaining 30 prepared scaffold 0.0.107 consumer adoptions, each checked to be adoption-only, committed and pushed; no consumer gate ran | Orchestrator | — | `413a14c` names the repositories |
| 2026-10-27 | Registry refresh edge-2: light 416/416, dark 288/288, Vue 8/8; both imports refused the changed output boundary | Orchestrator | — | superseded by edge-3; `tmp/units/s5-registry/*-edge-2/` |
| 2026-10-27 | Registry refresh edge-3 in the importer's order: light 416/416, dark 288/288, browser import, Vue 8/8, Vue import | Orchestrator | — | `0f159cf` |
| 2026-10-27 | S5 runtime acceptance: Mail and Board recaptures, stale 28/28, preflights, live guide parity, `test:setup:browser` 251/251, PNG census | Orchestrator | — | `0f159cf` |
| 2026-10-27 | S5 closed; campaign folder realigned as agent instructions | Orchestrator | — | `0f159cf` |

## Benches

Record every bench-dark reading and engine substitution here, with the fallback it named. Scaffold `.agents/orchestration.md` § Benches and § Acceptance govern when a substitution is lawful.

| Date | Bench | Reading | Consequence |
| ---- | ----- | ------- | ----------- |
| 2026-10-14 | Codex | Dark through the verdict and the fix units of 2026-10-14 | Opus and Sonnet held the objective lanes |
| 2026-10-15 | Codex | Live; the user reported it back | Astra reviews the objective lanes Sonnet and Opus held, then takes builds |
| 2026-10-15 | Claude session | The session limit stopped rf-focus, rf-spy, the Confirm, Copier, and Resizer review lanes, and the Confirm inventory lane at 18:00 and reset at 18:30 | rf-focus and rf-spy relaunched from their worktrees' partial edits; the Confirm, Copier, and Resizer reviews and the Confirm inventory moved to the `analyst` role on Astra, which spends no Claude window |
| 2026-10-15 | Codex | The `bench.ts --codex` probe answered live at 18:33; the Confirm, Copier, and Resizer reviews and the Confirm inventory then ended with a `turn.failed` event on the account's usage limit, due to lift 2026-10-22 06:12; none wrote to the checkout | reviewer (Opus) holds the objective lane and builder takes mechanics of closed shape; Claude reviews run one or two at a time |
| 2026-10-15 | Cursor Grok 4.7 Extra High | Live at 20:45 in 10 s | Absorption, distillation, and broad mapping route to grok, one lane at a time |
| 2026-10-15 | Codex | Dark at 20:46: the exec ended with a `turn.failed` event on the usage limit lifting 2026-10-22 06:12; Cursor's `agent models` command lists no Astra or GPT-6 model | The Cursor bridge forbids taking another family's model from Cursor's list; reviewer (Opus) holds the objective lane and builder takes mechanics of closed shape; gates route to verifier (Haiku) Workflow nodes |
| 2026-10-16 | Cursor Grok 4.7 Extra High | Image probe live in 10 s; in ask mode it read the heading, captions, open items, and header fill of the `accordion--light-1280.png` image exactly in 36 s | Grok holds the capture-reading state-truth lane |
| 2026-10-16 | Codex | Dark | The user ruled that Grok holds the objective and skeptical review lanes, mechanical sweeps, and context-heavy reads, read-only and one lane at a time, then that implementation stays on Claude models and Grok never writes; W3 and W4 supersede both |
| 2026-10-16 | Claude session | The session limit ended the prices-build run after 3226 s with no report | The following prices-build run continued from the worktree's edits |
| 2026-10-19 | Codex | Live; the user confirmed it up and the probe answered in 17 s | The objective lane runs on Astra through the `analyst` role; Grok holds no review lane and never takes Astra's place (W4) |
| 2026-10-19 | Codex | The analyst lane's launch failed on the `tactica-probe` MCP handshake timeout while the planner lane started with it | The analyst lane relaunched alone |
| 2026-10-19 | Claude session | The 5-hour usage limit nears, as the user reported | Implementation, reviews, and gates go to Codex (Astra, Sol, Luna) and Claude orchestrates (W3); parallel lanes stay bounded (W5) |
| 2026-10-19 | Cursor Grok | A catalog lane leaked orphaned `conhost.exe` processes through the Cursor CLI's `tasklist` poll: 838 processes, 8.8 GB | The lane stopped by its recorded process id and its work moved to Astra; Grok runs read-only absorption lanes only, with `conhost.exe` processes counted while a Cursor lane runs (W5) |
| 2026-10-21 | Codex | Not dark; the user excluded it for the closing sweep alone and asked for Claude and Cursor models only | One-off; W3 and W4 stand for S2 onward |
| 2026-10-22 | Codex and Cursor | Not dark; the user excluded both for the engine foundation session and asked for Claude models only | Opus holds the objective lane; `distiller` on Haiku holds absorption; W3 and W4 stand for later sessions |
| 2026-10-22 | Codex | Live; the user reported the usage reset mid-session | W3 and W4 resume: Sol builds, Astra holds the `astra` and `analyst` lanes, Luna verifies, and Opus reviews Astra-written work, every lane through the `delegate_task` tool |
| 2026-10-23 | Codex and Claude | Both live; the user asked for Codex models as much as possible and Claude models only when needed | Every lane runs on Codex, reviews of Astra-written work by a different Astra or Sol agent in a clean context; a Claude lane needs a recorded reason (W4) |
| 2026-10-24 | T3 | `delegate_task` refused child lanes with `parent_not_active` | The user authorized native Codex lanes (Astra, Sol, Luna) as the fallback; each brief records it |
| 2026-10-25 | Claude | The user restored Claude Opus 5.5 for assistance and independent review | W4 records the ruling |
| 2026-10-27 | Codex | Dark: the root turn after Mail capture 2 ended on the account's usage limit, due to lift 2026-11-02 06:25 | Claude orchestrates again; Opus 5.5 implements and reviews, a Claude verifier runs the gates, one shell-launching lane at a time under the terminal budget, each substitution recorded in its row |
| 2026-10-27 | Claude | The API rate limit stopped the producer-rebind lane after its edits | The Orchestrator ran the S5 checkpoint gates, commit, and registry refresh directly |

W3 and W4 in `.orkestrel/veneer/tenets.md` own the routing that stands.
