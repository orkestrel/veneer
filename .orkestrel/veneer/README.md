# Veneer campaign folder

The plan of record for `@orkestrel/veneer` lives in this folder, by the user's ruling of 2026-10-21. The root `ROADMAP.md` points here and holds nothing else. Scaffold `.claude/rules/campaign.md` § Hand off and close deletes this folder at acceptance; `plan.md` § Before the acceptance commit names the files that outlive the campaign and the steps that move them.

## Files

| File                               | Holds                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `plan.md`                          | the goal, the state, the open decisions, the deferred triggers, and the open chunks of the sequence with their review cadence |
| `tenets.md`                        | the standing directives: the tenets W, R, B, P, E, H, V, and D; the consistency rules; the naming rules                 |
| `ledger.md`                        | the ledger: one row per dispatched unit and per user ruling on routing or scope                                         |
| `ideas.md`                         | every idea set aside, numbered for life, with its reason and its reopen trigger                                        |
| `gaps.md`                          | the library gaps, open and closed, numbered for life                                                                   |
| `releases.md`                      | what each package still owes a fix, a merge, or a publish; remind the user of every open row                            |
| `designs/captures.md`              | the scoped captures design and the S7 promotion into `@orkestrel/capture`     |
| `designs/engines.md`               | the designs of the adopted uiCookies candidates C1 to C12 and the candidate C1 builder brief                           |
| `designs/bootstrap.md`             | the Bootstrap scope design: boundaries, Menu, Overflow, the gap 45 getter, and the S12 units                            |
| `designs/exports.md`               | the export rules: getters, support classes, Sass routes, private state, and proof obligations                          |
| `designs/reverdict.md`             | the S16 re-verdict items and their lane partition                                                                       |
| `designs/changed.md`               | the gap 63 ruling and build specification: the `data-vn-changed` mark and its flush paint                               |
| `designs/performance.md`           | the performance ruling of 2026-11-16 and the specifications of units P1 to P3                                            |
| `designs/completion.md`            | the plan of 2026-11-25 to serve brokerage, terrain, and lloyds, with its stages and the user's rulings                  |
| `designs/standard.md` | the section standard of S32: the rules of a reference page, a figure, and its words, with the rulings; the `section standard` census of `tests/app/browser/sections/integration.test.ts` enforces it |
| `research/applications.md`         | what brokerage, terrain, and lloyds are built from, Veneer's counterparts, and the gaps                                  |
| `research/recommendation.md`       | the research of 2026-10-14 on what to build next, ranked                                                                |
| `research/editor.md`               | what the editing commands of Chromium do to an editable region, read on 2026-12-27 for `VeneerEditor`                    |
| `research/uicookies.md`            | the uiCookies collection map and the kept sets                                                                          |
| `research/uicookies-engines.md`    | the engine comparison: the ruling, the legend, the thirteen behavior families, and the declined candidates             |
| `research/uicookies-collections.md` | the interactive-logic reads of the uiCookies collections                                                               |
| `research/uicookies-snippets.md`   | the interactive-logic reads of the uiCookies snippets                                                                  |
| `research/uicookies-premises.md`   | the 2026-11-10 reads of the external premises of candidates C1 to C12                                                  |
| `research/uicookies-packs.md`      | the 2026-11-10 reads of the live uiCookies packs and the catalog sweep, with the Bootstrap 6 inspiration notes         |

## Read order

Before an edit, read in this order:

1. Veneer `AGENTS.md` and every scaffold file it names, resolved as it directs.
2. `tenets.md`.
3. The `guides/veneer.md` section for the surface you change.
4. `skills/enterprise-veneer/SKILL.md` before composing an interface, then each reference that its `Load` table routes the task to.
5. `plan.md`, then the open chunk your work belongs to, then the design or research file that chunk names.

## Start a session

Follow scaffold `.claude/rules/campaign.md` § Start a session, with one addition: run its two git commands in each checkout the machine holds of a repository `plan.md` § Goal names. Run its sweep through the installed twin, as Veneer's `AGENTS.md` directs.

## Ids

- A chunk is `S2` to `S26`; `plan.md` § Sequence maps S21 to S26 to the steps of the perfection cycle. A deferral is `deferral Q1`, a row of `plan.md` § Deferrals. The engine foundation round precedes S2; commit `4ce8c38` carries its closing evidence, and `ledger.md` owns its unit ids. A closed chunk leaves `plan.md` § Sequence, and its closing commit carries its evidence: S2 `39fda8e`, S3 `fce40fa`, S4 `ddf9a77`, S5 `0f159cf`, S6 `eeb6ab4`, S7 `6ebf9be`, S8 `16f48c2`, S9 `516ee9f`, S10 `be178dc`, S11 `420f66a`.
- A tenet is its letter and number: W (work), R (repository), B (Bootstrap), P (paint), E (engines), H (showcase), V (verification), D (documentation).
- A consistency rule is its one-word name in backticks: the `upstream` rule.
- A gap is `gap 12`; a split keeps the number with a letter: `gap 37b`.
- An idea is `idea 12`.
- A uiCookies candidate is `candidate C5`; a research item is `research E3`; a re-verdict item is `re-verdict item D-10`; a stage B item is `stage B decision D-1` or `stage B identity I-1`. Write no bare C, E, S, I, N, D, or U code outside the file that owns it.
- A reference section id is the accepted id in `GROUPS` in `app/browser/constants.ts`; commit `39fda8e` applied the accepted tree and the renames.

## Keep the folder clean

Scaffold `.claude/rules/campaign.md` § Content and § Hand off and close govern this folder. Veneer adds:

- Keep only the files in § Files.
- Write each kind of truth in one home (tenet D2), and point at it from elsewhere.
- Delete a scratch file only as tenet W14 allows.
