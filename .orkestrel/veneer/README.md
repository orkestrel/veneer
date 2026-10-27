# Veneer campaign folder

The plan of record for `@orkestrel/veneer` lives in this folder, by the user's ruling of 2026-10-21. The root `ROADMAP.md` points here and holds nothing else. Scaffold's `.agents/orchestration.md` § .orkestrel layout deletes a package folder in its acceptance commit; before that prune, move `tenets.md`, `ideas.md`, `gaps.md`, and `plan.md` § Deferred triggers to a root plan of record, because they outlive the campaign. `plan.md` § Before the acceptance commit holds the steps.

## Files

| File                               | Holds                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `plan.md`                          | the goal, the state, the open decisions, the deferred triggers, and the open chunks of the sequence with their review cadence |
| `tenets.md`                        | the standing directives: the tenets W, R, B, P, E, H, V, and D; the consistency rules; the naming rules                 |
| `ledger.md`                        | the routing ledger, tables only: one row per dispatch, and one per bench reading                                        |
| `ideas.md`                         | every idea set aside, numbered for life, with its reason and its reopen trigger                                        |
| `gaps.md`                          | the library gaps, open and closed, numbered for life                                                                   |
| `designs/captures.md`              | the scoped captures design: the interim runner and integrity engine, and the S7 promotion into scaffold                 |
| `designs/engines.md`               | the designs of the adopted uiCookies candidates C1 to C12 and the candidate C1 builder brief                           |
| `designs/bootstrap.md`             | the Bootstrap scope design: boundaries, Menu, Overflow, the gap 45 getter, and the S12 units                            |
| `designs/exports.md`               | the export rules: getters, support classes, Sass routes, private state, and proof obligations                          |
| `designs/reverdict.md`             | the S16 re-verdict items and their lane partition                                                                       |
| `research/recommendation.md`       | the research of 2026-10-14 on what to build next, ranked                                                                |
| `research/uicookies.md`            | the uiCookies collection map and the kept sets                                                                          |
| `research/uicookies-engines.md`    | the engine comparison: the ruling, the legend, the thirteen behavior families, and the declined candidates             |
| `research/uicookies-collections.md` | the interactive-logic reads of the uiCookies collections                                                               |
| `research/uicookies-snippets.md`   | the interactive-logic reads of the uiCookies snippets                                                                  |

## Read order

Before an edit, read in this order:

1. Veneer `AGENTS.md` and every scaffold file it names, resolved against `../scaffold/`.
2. `tenets.md`.
3. The `guides/veneer.md` section for the surface you change.
4. `skills/enterprise-veneer/SKILL.md` before composing an interface, and its `references/workbench.md` for the shell, the windows, and the pages.
5. `plan.md`, then the open chunk your work belongs to, then the design or research file that chunk names.

## Start a session

1. Read the memory index at `C:\Users\mikes\.claude\projects\C--Users-mikes-WebstormProjects-veneer\memory\MEMORY.md` and the files it lists. Claude Code loads it; another harness reads the files.
2. Confirm the state: run `git status` and `git log origin/main..` in Veneer and in each sibling repository this session owns (test, guide, form, table, html, workspace), and run `node node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-dispatch/scripts/sweep.js --report` in Veneer.
3. Read `plan.md` § State, then open the first chunk in `plan.md` § Sequence.

## Ids

- A chunk is `S2` to `S20`. The engine foundation round precedes S2; commit `4ce8c38` carries its closing evidence, and `ledger.md` § Dispatches owns its unit ids and records their routing. A closed chunk leaves `plan.md` § Sequence, and its closing commit carries its evidence: S2 `39fda8e`, S3 `fce40fa`, S4 `ddf9a77`, S5 `0f159cf`.
- A tenet is its letter and number: W (work), R (repository), B (Bootstrap), P (paint), E (engines), H (showcase), V (verification), D (documentation).
- A consistency rule is its one-word name in backticks: the `upstream` rule.
- A gap is `gap 12`; a split keeps the number with a letter: `gap 37b`.
- An idea is `idea 12`.
- A uiCookies candidate is `candidate C5`; a research item is `research E3`; a re-verdict item is `re-verdict item D-10`; a stage B item is `stage B decision D-1` or `stage B identity I-1`. Write no bare C, E, S, I, N, D, or U code outside the file that owns it.
- A reference section id is the accepted id in `GROUPS` in `app/browser/constants.ts`; commit `39fda8e` applied the accepted tree and the renames.

## Keep the folder clean

- When a chunk closes, remove it from `plan.md` § Sequence; its evidence lives in the closing commit.
- Keep only the files in § Files. A unit's brief, report, and audit verdict live in `tmp/units/` and in its carrying commit, never in this folder.
- Write the ledger as table rows only; narrate nothing there.
- Write each kind of truth in one home (tenet D2) and point at it from elsewhere.
- Write every line as a directive, a fact, or a table cell, under scaffold `AGENTS.md` § Writing and `.claude/rules/writing.md` § Instruction files. Record no history of how a fact was found; a decision and a measurement go to the commit message.
- Cite a tree location by symbol and file, never by line number.
- After editing the folder, run `node tmp/units/orkestrel-clean/sweep.ts .orkestrel/veneer`; it reports banned terms, stale ids, old section ids, dead citations, unresolved section references, and malformed tables, and exits 1 on a blocking hit.
- Delete a `tmp/` file only as tenet W14 allows.
