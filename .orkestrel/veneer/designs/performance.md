# Performance plan (2026-11-16)

The `planner` ruled Veneer's test, journey, and capture performance plan on 2026-11-16, from the performance probe of that day (ledger rows of 2026-11-16) and the user's instruction to make capture, journey, and tests "fully performant". This file is the specification for units P1 to P3; `53a3d4b`, `557dd8c`, and `a0bc02d` record their landings in order.

**One brief fact is false; I proceeded because it does not change the ruling.** The brief says the migration branch rewrites parts of `tests/setup.ts`. At `t3/adopt-scaffold-137-capture` (`4dd38f2`) it does not. `git diff --stat main...t3/adopt-scaffold-137-capture` lists eight files, and the runner-adjacent ones are only `tests/setup.test.ts` (hunks at lines 1, 533, 555, 1856, 2031, 2092, none in the `split runner` block at 59 to about 330) and `package.json` (the `progress` script and the `test:journey` line). This makes the runner work conflict less, not more.

Nothing was run or edited. Every Vitest claim below was read from the installed 5.1.0 source, not executed, so proof e is the first thing the builder runs.

**Re-keyed on 2026-11-16 after P1's run B.** Distributing by `it` site through `file:line` filters skipped every case of the three named files in Vitest 5.1.0's browser mode (§ 2). The `planner` re-keyed lever 1 to top-level `describe` groups selected by a name pattern, dropped runs C and D, and declined lever 5a. § 1 to § 4 and § 8 below carry that ruling.

**Amended on 2026-11-16 for a shared title.** `reference foundations` is a group of `Reference.test.ts` and a top-level title of `sections/integration.test.ts`. A named file with a shared group title is recorded without groups and runs whole (§ 4 items 3, 4, 8, 9, and proof h). `Reference.test.ts` runs whole, B′ reads `distributed=2`, and the predicted wall is unchanged.

## 1. Ruling per lever

| # | Lever | Ruling | Reason |
|---|---|---|---|
| 1 | Distribute the three heavy `test:app` files by top-level `describe` group, selected by name pattern | **Adopt** | −150 to −175 s predicted at 4 processes, the largest saving available. The user allowed it, and the installed Vitest selects by name in browser mode (§ 2). Distribution by `it` site failed in run B. |
| 2 | Stop a failed run poisoning the next partition | **Adopt, same unit as 1** | A recorded +279 s incident; same files as lever 1. |
| 3 | Run `test:src:styles` through `split.ts` | **Adopt** | −44 to −64 s on a command every style unit runs; a one-line script change. |
| 5a | More processes for `test:app` | **Decline** | Showcase's `describe('Showcase')` group takes 620.4 s, which floors the wall at 4 processes, so a fifth process cannot lower it. |
| 5b | More processes for `test:src` | **Decline** | −23 s predicted at 5, before contention, against a 54.9 s single-file floor. Marginal under the 2026-11-10 ruling. |
| 4 | Overlap the six node-only projects with a browser project | **Decline** | At most 80 s, only on a full gate, needs a background launcher on win32, and `config` spawns the linter and compiler into a contended run. One flaked gate costs more than about 17 gates save. |
| 6 | `capture stale` before `capture frames` | **Adopt as procedure** | A read costing seconds, no files. The realized saving is far below 3,800 s (§ 5). |
| 7 | Motion statecharts only on rows motion changes | **Decline** | Drops proof rows; the 2026-11-08 ruling forbids changing an assertion for speed. −70 s (3.5%). |
| 8 | Move statechart families between variants | **Decline** | −43.6 s (2.2%), and it changes which variant proves a family. Marginal. |
| 9 | Reduced-motion navigation in capture mode | **Decline** | At most 77 s per stage, from readings that mix package versions, with risk to frames that land under default motion. |
| 10 | One mount per Tab-walk group | **Decline** | At most 56.7 s per variant (3%), and it changes case granularity and owner tags the registry keys on. |
| 11 | Shard the journey within a variant | **Stays declined** | Idea 275's keep-criterion term is still unmet and no package supports it. |
| n/a | `setup:browser` (220 s, unranked) | **Measure first** | Third-largest step with no per-case report. One 220 s run with a JSON reporter decides it (§ 4, P3). |

## 2. What the Vitest source settles for lever 1

- **Line selection fails in browser mode.** `collectTests` applies a `file:line` filter in `interpretTaskModes` against a `location.line` parsed from the browser stack, which is a line of the transformed module. The browser tester maps locations back to source only afterwards, in `onCollected` (the installed Vitest 5.1.0 and `@vitest/browser` source). P1's run B distributed the three files by site at 4 processes: all 359 of their cases were skipped in every child, each child failed them with `No test found in … in lines …`, and the run exited 1 with 919 passed. A Node project matches the same filters, which is why proof e's Node fixture passed.
- **Name selection works in browser mode.** `interpretTaskModes` skips a test whose `fullTestName` does not match `testNamePattern`. `fullTestName` joins suite and test titles with `" > "` at collection, carries no file path, and starts at the top-level `describe`, so the transform cannot shift it. The pattern is serialized per project, reaches the browser page, and is applied by the same `collectTests`. Rows of an `it.each` sit under their `describe`, so a pattern on the top-level title selects all of them.
- **Group sizes allow the split.** The three files hold 16 top-level `describe` titles, about 314 characters in all, and no nested top-level structure the pattern must reach. Run A's records put the heaviest group, Showcase's `describe('Showcase')`, at 620.4 s; longest-first into 4 gives loads near 620, 598, 600, and 599 s against a 604 s ideal and 769 s for Showcase whole. With `Reference.test.ts` whole (484.1 s) the loads are 620.4, 598.6, 599.2, and 599.5 s.
- **The merge loses cases unless each child is labelled.** `collectFiles` replaces an earlier file task with the same path, project, and `__vitest_label__` (the installed Vitest 5.1.0 source). Two children running parts of one file would merge to one child's cases. The label comes from `VITEST_BLOB_LABEL` (`index.Di8au7q4.js:9092`) and enters the file task id (`index.Di8au7q4.js:6423-6427`). Each child must therefore run with its own `VITEST_BLOB_LABEL`, and the merged report then holds one entry per child for a distributed file.
- **Module state is sound by structure.** The three files have no `beforeAll` or `afterAll`, no module-level `let` or `var`, no `vi.mock` or fake timers, and no `skip`, `only`, `todo`, or `concurrent` modifier. They have per-case hooks only: `Showcase.test.ts:128`, `Reference.test.ts:109`, `Mail.test.ts:49`. Each child re-imports the file and pays its setup again, at most 4.6 s per file.
- **A stale group can select the wrong cases.** If the file was edited since the durations were recorded, a renamed or moved group no longer matches its record. The runner must not trust stored groups for a changed file, and must count every case itself.
- **A title shared across files defeats the pattern.** The pattern is process-wide and a full name carries no path, so a child that rejects group `T` also skips a top-level `T` in every other file it runs. The audit names those cases lost, lever 2 keeps the manifest, and the same partition repeats the red. The shared-title rule at record time breaks the loop (§ 4 item 9).

## 3. Process count

Ship lever 1 at 4 processes, the count with a recorded history. No count above 4 is measured: the 620.4 s `Showcase` group floors the wall, so a fifth process cannot lower it. The heavy lane is serialized across sessions, so a split run mostly has the host to itself. A count that needs a raised case budget to pass is rejected; no budget rises for speed.

## 4. Build specifications

### Unit P1: group distribution and the manifest fix (levers 1, 2)

**Files.** `tests/fixtures/split.ts`, `tests/setup.ts`, `tests/setup.test.ts`, and the `test:app` script in `package.json`. No tracked guide names the runner, so no guide changes.

**Behavior.**

1. **Flag.** `parseSplitOptions` accepts a repeatable `--distribute FILE`. The `test:app` script names exactly `tests/app/browser/Showcase.test.ts`, `Reference.test.ts`, and `Mail.test.ts`. A named file outside the selection is a usage refusal. Use no duration threshold: `Records.test.ts` sits at 224.8 s, and a 250 s threshold would let noise distribute a file the user did not name.
2. **Group.** A case's group is its first ancestor title, or its own title when it has none. The report reader reads `ancestorTitles`, and a split case carries its group in place of a line.
3. **Manifest.** A named file's `durations.json` entry may carry the file's content hash and `groups: [{ name, duration }]`, summed from the merged report. `readSplitDurations` validates the new members. Delete the line-keyed cache directory before the seed run; write no migration code. A named file's entry carries `hash` and `groups` only when no group title of that entry is shared. A title `T` of file `F` is shared when any case in the audited report, other than `F`'s cases in group `T`, has a full name equal to `T` or opening with `T > `. A shared title records the entry as `{ file, duration }` alone, which `readSplitDurations` already admits.
4. **When a file is distributed.** Only when it is named, the manifest holds groups for it, and the stored hash equals the file's hash now. Otherwise it runs whole and re-records. The first run after landing, and the first after an edit to a named file, therefore behave as today. A file with a shared title runs whole on every run while the title stays shared, and distributes again after the first whole run that finds it unshared.
5. **Partition.** One unit per group. `partitionSplitUnits` keeps its rule (longest first into the least loaded) over whole files and groups together, with ties by file then group name.
6. **Child command.** Every file a child runs, or runs part of, is listed whole: no `FILE:LINE`, and no `--includeTaskLocation`. A child's excluded set is every group of a distributed file it runs part of that is assigned to another child. With an empty set the child gets no pattern. Otherwise it gets one `--testNamePattern` of the form `^(?!(?:T1|T2|…)(?: > |$))`, each title regex-escaped. One pattern per child, because the option is process-wide; the child is launched with an argument array and no shell, so the pattern needs no shell quoting.
7. **Labels.** Each child runs with `VITEST_BLOB_LABEL=<index>`.
8. **Case accounting.** After the merge, key each case by group, full name, and rank. In a distributed file, a case run in two entries is doubled, and a case run in none is lost unless it is skipped in the entry of the child its group was assigned to. A skipped case is also lost when the pattern its assigned child actually carried rejects its full name, which catches a pattern that excludes the child's own group; run B's audit read all 359 lost cases as legitimate skips in their assigned children, so an allowed skip must be one the child's pattern admits. In a whole file run by a child carrying a pattern, a skipped case whose group is in that child's excluded set is lost, which catches a title shared across files. The collision clause catches a title that became shared after the groups were recorded; that run is red once, and item 9 then records the file whole. A lost or doubled case exits 1 and names it. The summary and `--json` line count each case once and add the number of distributed files.
9. **Lever 2.** Replace a file's manifest entry only when at least one of its cases ran, none failed, and the audit named none of its cases; otherwise keep the prior entry. Apply item 3's shared-title test to the entry being written, fresh or kept, over every audited file, faulted ones included. A kept entry with a shared stored title keeps its duration and loses `hash` and `groups`. A file absent from the report keeps its prior entry unchanged. `recordSplitDurations` takes the full audited file set and the faulted file names, and applies both rules itself. Print one stderr line per shared title, `split whole by shared title: F > T (G)`, which does not change the exit. Write the manifest over the current units, so a failed run cannot erase or zero it.
10. **Header comment.** `split.ts` states the name mechanism and why lines are not used.

**Proofs** (`tests/setup.test.ts`, `split runner` block), each with what turns it red:

| Proof | Asserts | Red when |
|---|---|---|
| g (runs first) | Real Vitest in a scratch under `tmp`, with a browser-mode project (`playwright()`, headless chromium, as `vite.config.ts` sets it): a file with two `describe` blocks, one holding an `it.each` with two rows, plus one top-level `it`. A seed run, then a distributed run at 2 processes, exits 0 with the full passed count, `skipped=0`, `distributed=1`, and two merged entries for the file with each case passed in exactly one | The pattern is dropped from the child command (cases doubled); the label is removed (cases lost); the selection is swapped back to `file:line` (run B's failure) |
| a | The group partition at P=4 from run A's recorded group sums: every group lands once and the loads match | Named files are left whole; a group is dropped or doubled |
| b | Replay of the gate2 incident: a good 49-file manifest plus a failed report keeps the prior durations, and the next partition is not 1/1/46/1 | The write rule is removed (mutation: always write) |
| c | The accounting names a case skipped in every entry, a case run in two, a case skipped in its assigned child whose pattern rejects it, and a whole-file case skipped under a colliding exclusion | The audit, its own-pattern clause, or its collision clause is removed |
| d | A manifest whose hash differs yields a whole-file unit | The hash check is removed |
| e | The built Node-project fixture, reshaped to groups, including the edit rerun: after an inserted line the file runs whole, each case once | The label or the hash fallback is removed |
| f | `--distribute` with no value, and a file outside the selection, are refused | The parser accepts either |
| h1 | A whole-run report where `F` has group `T` and file `G` has a top-level `T`: `F`'s entry has no `hash` or `groups`, and `distributeSplitUnits` over that manifest yields `F` whole | The rule is removed (mutation: never strip) |
| h2 | Replay of the red run: the prior manifest holds `F`'s groups under the current hash; `F`'s cases passed; `G`'s `T` cases are skipped and `G` is faulted. `F` is written without groups, `G` keeps its prior entry, and the next `buildSplitPatterns` rejects no `T` | The rule reads only unfaulted files |
| h3 | `F` has a failed case and a shared stored title: the kept entry has the prior duration and no groups | The rule is applied to fresh entries only |
| h4 | Control: no shared title, groups recorded under the hash | The rule always strips |
| h5 | `F` holds groups `A` and `A > b`: recorded without groups | The predicate compares titles for equality only |

Take mutation receipts for b, c, d, e, g, and h, each with the `mutate.js` result captured. Size proof g's budget from a contended run (scaffold `.claude/rules/tests.md:201`); it adds browser launches to `test:setup`. If proof g is not green after two attempts, stop and reduce.

**Measured runs**, each a queued heavy ticket:

| Run | Command | Keep rule |
|---|---|---|
| A2 (seed) | `npm run test:app` | Exit 0, 1,278 passed, `skipped=0`, `distributed=0`. It records groups for `Showcase.test.ts` and `Mail.test.ts`, and prints the shared-title line for `Reference.test.ts > reference foundations`. |
| B′ | `npm run test:app` | Exit 0, 1,278 passed, `skipped=0`, `distributed=2`, the same shared-title line, and wall ≤ 0.90 × A2 (predicted 0.81 to 0.84). Otherwise reduce P1 to lever 2. |

Leave the `resolveSplitProcesses` default at 4, so `test:src` does not move.

**Reduction to lever 2.** On a failed proof g or run B′, delete the whole distribution surface in the same unit: the flag, the distribution helper, the group and hash members, the multi-entry audit, `VITEST_BLOB_LABEL`, the fixture, the shared-title rule, and proofs a, c, d, e, f, g, and h. Keep the duration recording cut down to the write rule, proof b, and the manifest constant. Exported, proved, unreachable runner code costs every later review, so none of it stays for a later mechanism.

**Result.** Landed on 2026-11-16. Run A2, the seed, passed 1,278 with none skipped in 934.2 s and printed the shared-title line for `Reference.test.ts > reference foundations`. Run B′ passed 1,278 with none skipped and `distributed=2` in 751.5 s, 0.804 × A2, with blobs of 657.9, 685.1, 745.1, and 629.9 s. The saving rests on that one pair. The independent review accepted every claim; its fix round proved the audit's entry and owner clauses and restored the exit on a merged-report file no unit selected.

**History.** The site design (`file:line` per `it` site) was built and proved on a Node fixture. Its run A, file-level at 4 processes, passed 1,278 in 906.7 s. Its run B skipped all 359 cases of the named files (§ 2), so the three `--distribute` flags came off under that run's keep rule, and the line-keyed parts are replaced in place by the group mechanism above.

### Unit P2: `test:src:styles` through the runner (lever 3)

**Files.** The `test:src:styles` script only: `npm run build:src:styles && node --experimental-strip-types tests/fixtures/split.ts --config configs/src/vite.styles.config.ts`.

**Proof.** No new code, so no new test. The runner already fails on a missing file, an empty child, or a child with no blob. Stop and report if `vitest list --filesOnly --json` gives no `projectName` for this single-project config.

**Risk the measurement must catch.** The project runs `isolate: false` (`vite.config.ts:182-209`), so splitting changes which files share a page.

**Measured run.** `npm run test:src:styles` twice (seed, then balanced). Keep if both exit 0 with the unsplit run's passed count and the second wall is ≤ 75 s, against 105.6 s. Revert the script on any failure that appears only under the split, and record the case as an order dependency.

**Result.** Landed on 2026-11-16. `vitest list` named every one of the 37 files `src:styles (chromium)`, so the runner needs no `--project`. The unsplit baseline passed 259 in 100.7 s; the split seed passed 259 in 69.8 s and the balanced run 259 in 55.3 s, sheet build included (runner wall 50.4 s), with none skipped and no failure only under the split. The saving rests on one balanced run.

### Unit P3: measure `setup:browser`

**Run.** `npm run test:setup:browser -- --reporter=json --outputFile.json=tmp/units/perf/setup-browser.json`. No file changes.

**Rule.**
- If the top-level `describe` groups of `tests/setupBrowser.test.ts` spread so that four-way group distribution predicts at least 60 s saved, route `test:setup:browser` through `split.ts` with `--distribute tests/setupBrowser.test.ts`. Keep on the same terms as run B′.
- Otherwise record the reading and close.

The file passes the structural check on the migration branch: 294 sites, per-case `afterEach` only, no modifiers. No ruling forbids distributing it; the 2026-11-08 line named Showcase.

**Reading (2026-11-16).** `setup:browser` passed 351 with none failed or skipped in 197.8 s. `tests/setupBrowser.test.ts` holds 311 cases summing 193.2 s across 53 top-level groups; `tests/setupStyles.test.ts` holds 40 cases summing 0.2 s. The heaviest groups are `component statechart setup` (58.6 s), `statechart tables` (41.2 s), `showcase mount` (34.9 s), and `shell instruments` (22.9 s). Longest-first into 4 gives loads of 58.6, 44.9, 44.9, and 44.9 s, so group distribution predicts about 120 s saved before per-process start-up, above the 60 s bar. No group title is shared with `setupStyles.test.ts`'s ten top-level titles. The rule therefore routes the script through the runner (Unit P3b).

### Unit P3b: `test:setup:browser` through the runner

**Files.** The `test:setup:browser` script only: `node --experimental-strip-types tests/fixtures/split.ts --config vite.config.ts --project setup:browser --distribute tests/setupBrowser.test.ts`. No runner code changes, so no new proof; P1's proofs cover the mechanism.

**Measured runs**, one heavy ticket:

| Run | Command | Keep rule |
|---|---|---|
| S (seed) | `npm run test:setup:browser` | Exit 0, 351 passed, `skipped=0`, `distributed=0`. It runs file-level and records the groups. |
| T | `npm run test:setup:browser` | Exit 0, 351 passed, `skipped=0`, `distributed=1`, no shared-title line, and wall ≤ 0.90 × S. Otherwise revert the script line and record the reading. |

A case that fails only under distribution is an order dependency between groups: revert, and record the case.

**Result.** Landed on 2026-11-16. Run S passed 351 in 216.0 s whole; run T passed 351 with `distributed=1` in 139.0 s, but at 2 processes, because the runner sized its process count from the two listed files before distribution. The fix sizes it from the units the runner partitions, so a distributed file counts once per group; proof e asserts the count, and reverting the fix turns it red. Run T′ passed 351 with none skipped, `distributed=1`, and `processes=4` in 75.6 s, 0.350 × S, with blobs of 70.1, 53.6, 47.1, and 57.7 s. No case failed only under distribution. `test:app`, `test:src`, and `test:src:styles` list more files than 4 processes, so the fix does not move them. The saving rests on one S and T′ pair.

## 5. Capture: where `stale` stands in, and where it cannot

`capture stale <selector>` reads freshness without a browser. When a frame needs work, it prints `capture frames <selector>` as its next command (`guides/capture.md:596`).

**Rule adopted.** Before any `frames` run, run `stale` over the same selector. Run `frames` only when it reports a `missing`, `unstamped`, `stale-shared`, or `stale-own` frame.

**Where it is unusable.**
- **At this resume.** Capture 0.0.10 refuses version-1 documents and names `capture registry` then `capture frames all` as the recovery (`guides/capture.md:564`). Step 3 needs a real refresh and real frames.
- **After almost any build unit.** The shared sources include `src/**`, the three built sheets, `app/core/**`, `app/browser/sections/*.ts`, `vite.config.ts`, `package-lock.json`, the journey file, `tests/setup.ts`, and `tests/setupBrowser.ts` (migration-branch `configs/app/vite.journey.config.ts`, `INPUTS` and `SOURCES`). A change to any of them makes every frame `stale-shared`.
- **Where it does stand in.** After a unit that touches only records, guides, non-journey test files, `tests/fixtures/`, or `package.json`; when re-showing frames after a ruling with no source change; and for an owner whose own sources and the shared set are untouched.
- **The 3,800 s figure** applies only to a whole-matrix pass repeated on unchanged inputs. S16's first pass is not one.

**Consequence for order.** P1 edits `tests/setup.ts`, which is a capture input. It must land before the step 3 registry refresh, or every new frame goes stale the moment it merges.

## 6. Order and units

1. Finish the adoption as planned: merge the capture migration and gap 64, run one full gate on the current runner, push. That gate is the baseline at the new pins and attributes any red to the adoption alone. Putting P1 ahead of it would add a second writer to `tests/setup.test.ts` and `package.json` during the migration's re-audit, to save about 180 s once.
2. **P1**, on main after the push: build, proofs, review, measured runs, merge, push. Medium, with an independent review. Re-keyed after run B: proof g first, then runs A2 and B′.
3. **P2**, after P1 merges (both edit `package.json` scripts). Small.
4. **P3**, any free heavy slot after P1. Measurement only.
5. Resume step 3 (registry refresh and group recapture) opens only after P1 and P2 are merged. P3's follow-up edits no capture input and may land later.

No extra full gate: P1 and P2 are proved by their own projects (`test:setup`, the measured `test:app` and `test:src:styles` runs) plus format, lint, and check.

## 8. Rejected options

- **A duration threshold for distribution** (250 s or 100 s): it would distribute files the user did not name, and the 100 s form predicts a slower wall (697.3 against 694.2 s).
- **Trusting stored lines after an edit, relying on Vitest's "No test found" error**: a shifted line can match a different test, and a false red costs a full rerun.
- **A fresh `vitest list` of the named files each run**, to distribute even after an edit: about 20 s per run and more code, for a case bounded by one whole-file run. Recorded as an idea.
- **Distributing by `it` site through `file:line` filters**: Vitest 5.1.0's browser runner filters on transformed lines, so run B skipped all 359 cases of the named files (§ 2).
- **Line filters translated to transformed lines**: the transformed module exists only inside the child's Vite server, and its offsets change with every plugin or dependency update.
- **`testIds` or `testNames` on a specification**: reachable only through Vitest's Node API (the CLI sets `testNames` only for `--lastFailed`), so it would replace the CLI child with a custom runner script.
- **Tags with `--tagsFilter`**: it needs partition tags written into the three test files, and a static split cannot follow durations.
- **`--shard`**: it splits by file only.
- **A pattern listing full case names, to split inside a group or an `it.each`**: it brings row names of unbounded length and arbitrary characters into the command (idea 244), for about 16 s of balance at 4 processes. Recorded as an idea, since it is the only route to a fifth process.
- **A positive pattern per child**: the option is process-wide, so it would have to list every title of the child's whole files too.
- **A static collision check before launch**: it needs group titles for every whole file in the manifest, and those go stale on edit. The audit catches a new collision at the cost of one red run, and the record rule then runs the file whole.
- **Stripping groups only when the audit faults**: a whole run has no fault, so it re-records the groups and the next run is red again. It alternates red and green unless a persistent flag joins the manifest.
- **A partition constraint for a shared title** (fuse the colliding whole file with the group, or keep it off every child that runs part of the named file): it needs the other file's titles before launch, a new manifest member that goes stale on edit, and buys 0 s today (idea 368).
- **Renaming one `reference foundations` title in this unit**: 0 s predicted today, and it edits a test file outside the runner (idea 367).
- **Dropping only the shared group from distribution**: the pattern is per process, so any child that excludes a sibling group still needs the constraint above for the shared one.
- **A real-Vitest collision leg in proof e or g**: with the rule inside `recordSplitDurations` taking the full file set, the wiring is one call, and proof h2 turns red on the one wiring error available.
- **The pattern through an environment variable read in `vite.config.ts`**: that file is a capture input, and the argument array already carries the pattern safely.
- **Reducing P1 to lever 2 after run B**: it gives up about 150 s on every `test:app` run, when the remaining work is a re-key of built, proved code plus one browser proof.
- **Case-level splitting of `test:src`**: predicted slower than file-level (123.1 against 117.9 s).
- **Raising the default divisor in `resolveSplitProcesses`**: it would move `test:src` on an unmeasured count.
- **P1 before the adoption gate**: see § 6.
- **`frames all` at resume step 3**: about 3,800 s predicted, where the plan needs only the S10 and S11 groups.
- **One Vitest invocation for the node-only projects**: unmeasured, and `setup` spawns child Vitest runs whose budgets were sized alone (scaffold `.claude/rules/tests.md:201`).

Evidence: the performance probe's readings (ledger, 2026-11-16); `tests/fixtures/split.ts`, `tests/setup.ts`, and `tests/setup.test.ts`; `package.json`'s scripts; `vite.config.ts`; `guides/capture.md`; and the installed Vitest 5.1.0 source.
