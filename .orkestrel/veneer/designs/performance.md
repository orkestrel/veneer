# Performance plan (2026-11-16)

The `planner` ruled Veneer's test, journey, and capture performance plan on 2026-11-16, from the performance probe of that day (ledger rows of 2026-11-16) and the user's instruction to make capture, journey, and tests "fully performant". This file is the specification for units P1 to P3; `plan.md` § State orders them.

**One brief fact is false; I proceeded because it does not change the ruling.** The brief says the migration branch rewrites parts of `tests/setup.ts`. At `t3/adopt-scaffold-137-capture` (`4dd38f2`) it does not. `git diff --stat main...t3/adopt-scaffold-137-capture` lists eight files, and the runner-adjacent ones are only `tests/setup.test.ts` (hunks at lines 1, 533, 555, 1856, 2031, 2092, none in the `split runner` block at 59 to about 330) and `package.json` (the `progress` script and the `test:journey` line). This makes the runner work conflict less, not more.

Nothing was run or edited. Every Vitest claim below was read from the installed 5.1.0 source, not executed, so proof e is the first thing the builder runs.

## 1. Ruling per lever

| # | Lever | Ruling | Reason |
|---|---|---|---|
| 1 | Distribute the three heavy `test:app` files by `it` site | **Adopt** | −182 s predicted at 4 processes, the largest saving available. The user allowed it, and the installed Vitest supports it (§ 2). |
| 2 | Stop a failed run poisoning the next partition | **Adopt, same unit as 1** | A recorded +279 s incident; same files as lever 1. |
| 3 | Run `test:src:styles` through `split.ts` | **Adopt** | −44 to −64 s on a command every style unit runs; a one-line script change. |
| 5a | More processes for `test:app` | **Measure first** | Worth −134 s (5) to −223 s (6) more if contention allows, and contention above 4 is unmeasured. Two or three measured runs settle it. |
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

- **Line selection works per site.** A `file:line` filter runs every test whose recorded line is in the set and marks the rest `skip`. An `it.each` site carries one line for all its rows. A line that matches nothing fails the file with `No test found in … in line N` (the installed Vitest 5.1.0 source).
- **The merge loses cases unless each child is labelled.** `collectFiles` replaces an earlier file task with the same path, project, and `__vitest_label__` (the installed Vitest 5.1.0 source). Two children running parts of one file would merge to one child's cases. The label comes from `VITEST_BLOB_LABEL` (`index.Di8au7q4.js:9092`) and enters the file task id (`index.Di8au7q4.js:6423-6427`). Each child must therefore run with its own `VITEST_BLOB_LABEL`, and the merged report then holds one entry per child for a distributed file.
- **Site lines are already in the report.** The probe found a `location.line` on every case of `merged.json` (the performance probe: every case carries a location).
- **Module state is sound by structure.** The three files have no `beforeAll` or `afterAll`, no module-level `let` or `var`, no `vi.mock` or fake timers, and no `skip`, `only`, `todo`, or `concurrent` modifier. They have per-case hooks only: `Showcase.test.ts:128`, `Reference.test.ts:109`, `Mail.test.ts:49`. Each child re-imports the file and pays its setup again, at most 4.6 s per file.
- **A shifted line can silently select another test.** If the file was edited since the durations were recorded, a stale line may match a different site. The runner must not trust stored lines for a changed file, and must count every case itself.

## 3. Process count

Ship lever 1 at 4 processes, the count with a recorded history. A measurement comes first only for going above 4 (P1 runs C and D). The heavy lane is serialized across sessions, so a split run mostly has the host to itself. A count that needs a raised case budget to pass is rejected; no budget rises for speed.

## 4. Build specifications

### Unit P1: site distribution and the manifest fix (levers 1, 2, 5a)

**Files.** `tests/fixtures/split.ts`, `tests/setup.ts`, `tests/setup.test.ts`, and the `test:app` script in `package.json`. No tracked guide names the runner, so no guide changes.

**Behavior.**

1. **Flag.** `parseSplitOptions` accepts a repeatable `--distribute FILE`. The `test:app` script names exactly `tests/app/browser/Showcase.test.ts`, `Reference.test.ts`, and `Mail.test.ts`. A named file outside the selection is a usage refusal. Use no duration threshold: `Records.test.ts` sits at 224.8 s, and a 250 s threshold would let noise distribute a file the user did not name.
2. **Manifest.** Each `durations.json` entry may carry the file's content hash and `sites: [{ line, duration }]`, summed from the merged report's `location.line`. `readSplitDurations` validates the new members.
3. **When a file is distributed.** Only when it is named, the manifest holds sites for it, and the stored hash equals the file's hash now. Otherwise it runs whole and re-records. The first run after landing, and the first after an edit to a named file, therefore behave as today.
4. **Partition.** `partitionSplitUnits` keeps its rule (longest first into the least loaded, ties by name) over whole files and sites together. A child's command lists whole files as now and sites as `FILE:LINE`, and excludes only files of which it runs no part.
5. **Labels.** Each child runs with `VITEST_BLOB_LABEL=<index>`.
6. **Case accounting.** After the merge, every case of a distributed file must be executed in exactly one child's entry, or skipped in the entry of the child its line was assigned to. A lost or doubled case exits 1 and names it. The summary and `--json` line count each case once and add the number of distributed files.
7. **Lever 2.** Replace a file's manifest entry only when at least one of its cases ran and none failed; otherwise keep the prior entry. Write the manifest over the current units, so a failed run cannot erase or zero it.

**Proofs** (`tests/setup.test.ts`, `split runner` block), each with what turns it red:

| Proof | Asserts | Red when |
|---|---|---|
| a | The site partition reproduces the performance probe's site partition at P=4, regenerated from the last `test:app` merged report, from the recorded site sums, and every site lands once | Named files are left whole; a site is dropped or doubled |
| b | Replay of the gate2 incident: a good 49-file manifest plus a failed report keeps the prior durations, and the next partition is not 1/1/46/1 | The write rule is removed (mutation: always write) |
| c | The accounting names a case skipped in every entry and a case executed in two | The audit is removed or made lenient |
| d | A manifest whose hash differs yields a whole-file unit | The hash check is removed |
| e | Real Vitest in a scratch: a fixture file with three sites, one an `it.each` with two rows, each appending its name to a log. Run `split.ts --distribute … --processes 2` twice. The second run logs each case exactly once, exits 0, reports the full passed count with `skipped=0`, and its merged report holds two entries for the file. Then insert a line and run again: it runs whole, each case once | `VITEST_BLOB_LABEL` is removed (cases lost); the hash fallback is removed |
| f | `--distribute` with no value, and a file outside the selection, are refused | The parser accepts either |

Take mutation receipts for b, c, d, and e, each with the `mutate.js` result captured. Proof e runs first. If it cannot be made green on Vitest 5.1.0, stop and report; do not work around the merge.

**Measured runs**, each a queued heavy ticket on the tree after the adoption push:

| Run | Command | Keep rule |
|---|---|---|
| A (seed) | `npm run test:app` | Exit 0, and the passed count equals the adoption gate's `test:app` count. The wall should match that gate's. |
| B | `npm run test:app` | Exit 0, passed count equals A's, `skipped=0`, and wall ≤ 0.90 × A (predicted 0.79). Otherwise remove the three `--distribute` flags, keep the code and lever 2, and record the reading. |
| C | `npm run test:app -- --processes 5` | All pass and wall ≤ 0.87 × B: add `--processes 5` to the script. Otherwise stay at 4 and stop. |
| D, only if C ≤ 0.83 × B | `npm run test:app -- --processes 6` | All pass and wall ≤ 0.90 × C: set 6. Otherwise keep 5. |

Leave the `resolveSplitProcesses` default at 4, so `test:src` does not move.

### Unit P2: `test:src:styles` through the runner (lever 3)

**Files.** The `test:src:styles` script only: `npm run build:src:styles && node --experimental-strip-types tests/fixtures/split.ts --config configs/src/vite.styles.config.ts`.

**Proof.** No new code, so no new test. The runner already fails on a missing file, an empty child, or a child with no blob. Stop and report if `vitest list --filesOnly --json` gives no `projectName` for this single-project config.

**Risk the measurement must catch.** The project runs `isolate: false` (`vite.config.ts:182-209`), so splitting changes which files share a page.

**Measured run.** `npm run test:src:styles` twice (seed, then balanced). Keep if both exit 0 with the unsplit run's passed count and the second wall is ≤ 75 s, against 105.6 s. Revert the script on any failure that appears only under the split, and record the case as an order dependency.

### Unit P3: measure `setup:browser`

**Run.** `npm run test:setup:browser -- --reporter=json --outputFile.json=tmp/units/perf/setup-browser.json`. No file changes.

**Rule.**
- If the cases of `tests/setupBrowser.test.ts` spread so that four-way site distribution predicts at least 60 s saved, route `test:setup:browser` through `split.ts` with `--distribute tests/setupBrowser.test.ts`. Keep on the same terms as run B.
- Otherwise record the reading and close.

The file passes the structural check on the migration branch: 294 sites, per-case `afterEach` only, no modifiers. No ruling forbids distributing it; the 2026-11-08 line named Showcase.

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
2. **P1**, on main after the push: build, proofs, review, runs A to D, merge, push. Medium, with an independent review.
3. **P2**, after P1 merges (both edit `package.json` scripts). Small.
4. **P3**, any free heavy slot after P1. Measurement only.
5. Resume step 3 (registry refresh and group recapture) opens only after P1 and P2 are merged. P3's follow-up edits no capture input and may land later.

No extra full gate: P1 and P2 are proved by their own projects (`test:setup`, the measured `test:app` and `test:src:styles` runs) plus format, lint, and check.

## 8. Rejected options

- **A duration threshold for distribution** (250 s or 100 s): it would distribute files the user did not name, and the 100 s form predicts a slower wall (697.3 against 694.2 s).
- **Trusting stored lines after an edit, relying on Vitest's "No test found" error**: a shifted line can match a different test, and a false red costs a full rerun.
- **A fresh `vitest list` of the named files each run**, to distribute even after an edit: about 20 s per run and more code, for a case bounded by one whole-file run. Recorded as an idea.
- **Selecting by test name pattern**: names of `it.each` rows are long, and the win32 command limit is already idea 244.
- **Case-level splitting of `test:src`**: predicted slower than file-level (123.1 against 117.9 s).
- **Raising the default divisor in `resolveSplitProcesses`**: it would move `test:src` on an unmeasured count.
- **P1 before the adoption gate**: see § 6.
- **`frames all` at resume step 3**: about 3,800 s predicted, where the plan needs only the S10 and S11 groups.
- **One Vitest invocation for the node-only projects**: unmeasured, and `setup` spawns child Vitest runs whose budgets were sized alone (scaffold `.claude/rules/tests.md:201`).

Evidence: the performance probe's readings (ledger, 2026-11-16); `tests/fixtures/split.ts`, `tests/setup.ts`, and `tests/setup.test.ts`; `package.json`'s scripts; `vite.config.ts`; `guides/capture.md`; and the installed Vitest 5.1.0 source.
