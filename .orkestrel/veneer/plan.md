# Showcase redesign campaign

Opened 2026-10-12 at `4a4ce42` on `main`. The user's instruction: redesign the browser showcase with the `enterprise-veneer` skill, update the showcase and the skill with whatever is missing, adapt the journeys and tests to the design while keeping every claim they prove and adding better ones, and make the page beautiful and clearly better than the Elements and Mailbox showcases. The styles layer opens after this campaign closes.

## Goal

A redesigned `showcase/browser.html`, built from `app/browser`, that a developer reads as beautiful and distinctive, whose every control keeps working for real, with the journeys, entity proofs, factory proofs, section census, guide, design context, behavior contract, and the canonical `enterprise-veneer` skill updated to match.

## Exit criterion

The campaign ends when all of the following hold, in this order:

1. The design round (planner on Opus, analyst on Astra, one brief, blind) is reconciled into the unit plan below.
2. Every unit in the plan is implemented, integrated serially on the main checkout, and committed.
3. One `orkestrel-falsify` round on the integrated result returns `VERDICT: PASS`, or its `BROKEN` findings are repaired and the repaired claims re-audited.
4. One `orkestrel-polish` verdict round over the regenerated capture portfolio (`CAPTURE=1 npm run test:journey`, all four variants) returns `CONVERGED`, or its confirmed findings are fixed and re-verdicted once.
5. `verifier` runs the tree-wide gates once, bare: `npm run format:check`, `npm run lint:check`, `npm run check`, `npm run build`, `npm test`; every gate exits 0.
6. Both standalone pages are rebuilt (`npm run build:showcase`, `npm run build:showcase:vue`) and committed.
7. The `enterprise-veneer` skill change is committed in the scaffold checkout, and this file is deleted in the acceptance commit.

## Routing ledger

| Dispatch | Role | Engine | Transport | Result |
| --- | --- | --- | --- | --- |
| Contract inventory | scout | Haiku 5.5 | Explore agent | `tmp/units/showcase-contract.md` |
| Design, subjective | planner | Opus 5.5 | Workflow `wf_961ff818-645` | pending |
| Design, objective, round 1 | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/showcase-design.jsonl`, 358,926 ms | stopped under the deviation contract: the unqualified contrast bar conflicted with unchanged stock specimens; ruled in `tmp/units/showcase-design-brief-2.md` |
| Design, objective, round 2 | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/showcase-design-2.jsonl` | `tmp/units/showcase-design-analyst-2.md`; reconciled with the planner into `tmp/units/showcase-design.md` |
| Phase I writers A2, A3, A4 | opus, builder, builder | Opus 5.5, Sonnet 5.5, Sonnet 5.5 | Workflow `wf_c9adfd26-eb1` | A3 and A4 returned (A3: R0–R18 landed, formatter clean; A4: task markup landed, one accepted deviation: the Workspace status stays after the editor because the editor hides when nothing is selected); A2 pending |
| Bench probe | — | GPT-6 Astra | `tmp/codex/bench.jsonl` | live, 11,672 ms |
| Baseline `app:browser` at HEAD | verifier (Orchestrator-run) | — | `tmp/units/baseline-app-browser.log` | 353 of 354 passed in 262.5 s; the layer case at `Showcase.test.ts:643` failed under load and passed alone in 8.98 s |

## Rulings

1. The contrast bars govern authored chrome, examples, figure chrome, index, headings, leads, and tables; reference specimen interiors are Bootstrap's stock exhibits, excluded from the bars and proven by `readReferenceIsolation`. The guide records the limit.
2. An example markup view is in scope only as the composed template plus its plugin list, copyable through a proven paste.

## Units

The reconciled design is `tmp/units/showcase-design.md`; the lanes' proposals are `tmp/units/showcase-design-planner.md` and `tmp/units/showcase-design-analyst-2.md`. Briefs live at `tmp/units/<unit>-brief.md`.

| Unit | Role, engine | Owned files | Depends on | Status |
| --- | --- | --- | --- | --- |
| A2 shell, Overview, examples chrome, reference pages, navigation state | opus, Opus 5.5 | `app/browser/{types,constants,templates,factories,helpers,Showcase,index}.ts` | design | integrated |
| A3 stylesheet | builder, Sonnet 5.5 | `app/browser/styles.css` | design | integrated |
| A4 task controllers and task fragments | builder, Sonnet 5.5 | `app/browser/{Board,Records,Files,Documents}.ts`, `sections/{settings,workspace}.html` | design | integrated |
| T1 unit and census proofs | astra, GPT-6 Astra | `tests/app/browser/{factories,templates,constants,index}.test.ts`, `tests/app/browser/sections/integration.test.ts` | A2–A4 integrated | planned |
| T2 shell proofs and instruments | astra, GPT-6 Astra | `tests/app/browser/{Showcase,styles,main}.test.ts`, `tests/setupBrowser.ts`, `tests/setupBrowser.test.ts` | A2–A4 integrated | planned |
| T3 task proofs | builder, Sonnet 5.5 | `tests/app/browser/{Board,Records,Files,Documents,Settings,Preferences,helpers}.test.ts` | A2–A4 integrated | planned |
| T4 journeys and portfolio | astra, GPT-6 Astra | `tests/app/browser/integration.test.ts` | T2 | planned |
| D1 contract documents | opus, Opus 5.5 | `DESIGN.md`, `UX-CONTRACT.md`, `guides/veneer.md` § Showcase, `guides/README.md`, `ROADMAP.md` § Next | T4 green | planned |
| S1 canonical skill | opus, Opus 5.5 | scaffold checkout: `.agents/skills/enterprise-veneer/SKILL.md`, `references/workbench.md`, `.claude/skills/enterprise-veneer/SKILL.md` | D1 | planned |
| R falsify round | reviewer (Opus) and analyst (Astra) | none | A–T integrated | planned |
| P polish verdict round | design-fit (Opus), state-truth (Astra), inventory (Haiku) | none | captures regenerated | planned |
| V gates | verifier, Haiku 5.5 | none | all | planned |

## Integration rulings (phase I)

Read from the rebuilt page in the preview and from the `app:browser` observation run (23 red of 392 before repairs, every red predicted by planner § 12 or by A2's report except the Records trio below):

3. The Settings 44rem cap moves from the form to each fields column, so the two group sections use the container at lg and the fields keep a reading measure.
4. The breadcrumb is the first child of each reference section, so a native fragment scroll to the section's hash shows it below the sticky header.
5. Records keeps its three geometry claims unchanged: the Status select rejoins Clear filters on one row at every width (`col col-md-auto`); the bulk status reserves two lines below md (an R13 rule) and the strip takes `p-2 p-md-3` so its two buttons share a row at 390; the first record stays inside the first 390 × 844 viewport on arrival because the example eyebrow hides below md, the scope note flows inline beside its badge, and the lead, switcher, and strip take one spacing step less below md.
6. Accepted A4 deviation: the Workspace status output stays after the editor rather than inside its footer, because the editor hides when nothing is selected.

## Open seams

None after phase I.
