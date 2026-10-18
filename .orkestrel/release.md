# Release wave: @orkestrel/test 0.0.26 (opened 2026-10-18)

## Round

- **Packages.** `@orkestrel/test` is the only package, so the round is one layer.
- **Runtime dependencies.** `@orkestrel/contract` ^0.0.19, which the registry serves.
- **Consumers.** The fleet takes `@orkestrel/test` as a development dependency. A consumer only re-pins and proves its gates; nothing downstream bumps or publishes (`release.md` § What a bump obliges).
- **Registry reading (2026-10-18).**
  - `@orkestrel/test` 0.0.25 is the latest, released as `99efe1b`.
  - `@orkestrel/contract` is 0.0.19, and `@orkestrel/scaffold` is 0.0.101.

## User rulings

- 2026-10-18: "Work in the `@orkestrel/test` release now."
- On the two unpushed checkpoint commits, `b10ed1c` (native file chooser proof) and `7130765` (Scaffold browser wrapper defaults), both "pending integrated review" and generated through an unreleased scaffold candidate: review them and include them.
- Library gap 68 (Veneer `ROADMAP.md`) is folded in: `createPortfolio` runs its registry and duplicate checks while capture is disabled.

- 2026-10-18, during the wave: "Let's do a focused review of the test package and especially general use helpers that we can extract from our veneer tests, especially for journey stuff, while also checking for duplicate test helpers between them even similar helpers that should be consolidated into more comprehensive helpers that could be for general use in tests."
  - The work runs as a read-only `grok` inventory, queued behind the checkpoint review (brief `tmp/cursor/helper-inventory-brief.md` in Veneer).
  - An Opus `planner` then designs the extraction and consolidation units. Whether they ride 0.0.26 or a follow-up is put to the user with the design.

## Package row

| Package | Prior | Target | Visit | Review | Bump ruling | Gates | Published |
| ------- | ----- | ------ | ----- | ------ | ----------- | ----- | --------- |
| `@orkestrel/test` | 0.0.25 | 0.0.26 | `test-visit` (builder, Sonnet) in the release worktree `test/tmp/worktrees/release`, branch `release-0.0.26` from `7130765` | `test-review` (grok, read-only) | pending | pending | pending |

## Visit log

1. **Run 1** (`test-visit`, 281 s).
   - The dry run listed all nine steps with no refusal.
   - The real visit stopped at step 1, `pin`, on `npm install` `ERESOLVE`. The re-pin had moved vitest and `@vitest/browser-playwright` to ^4.1.12 (alongside scaffold ^0.0.101, oxfmt ^0.73.0, oxlint ^1.88.0, and playwright ^1.64.1). The installed 4.1.11 pair holds itself by exact peers, so npm cannot move either alone from the lockfile.
   - Orchestrator ruling: install the pair together at ^4.1.12 with `npm_config_prefer_online=true`, never `--force` or `--legacy-peer-deps`, and keep the lockfile.
   - Candidate scaffold gap: the visit's re-pin moves a peer-locked pair without installing it as one unit.
2. **Run 2** (`test-visit`, brief `tmp/units/test-visit-brief-2.md`, 41 s).
   - The pair install was refused `ERESOLVE`, both alone and with `@vitest/browser` added. The 4.1.11 cluster's exact peers hold, and the lockfile's root peer still reads ^4.1.11. The unit stopped correctly; no flag was forced.
   - Orchestrator reading: published scaffold 0.0.101 declares the toolchain at the prior values (`dist/src/core/index.js:104-119`: vitest ^4.1.11, `@vitest/browser-playwright` ^4.1.11, oxfmt ^0.72.0, oxlint ^1.87.0, playwright ^1.63.0), and Veneer runs it at vitest 4.1.11. The visit's `pin` step also moved six toolchain ranges from the audit's release readings, past what the scaffold declares. `wave.md` step 1 re-pins `@orkestrel` ranges only.
   - Ruling: restore the six toolchain ranges, keep `@orkestrel/scaffold` ^0.0.101, install, and resume `--from commit`.
   - **Scaffold gap**, for the scaffold repository through `PARALLEL.md`: `wave.ts --visit` step 1 re-pins toolchain ranges beyond the scaffold's declared defaults and does not move an exact-peer cluster as one unit, so a target whose lockfile holds vitest 4.1.11 cannot install.
3. **Run 3** (`test-visit`, brief `tmp/units/test-visit-brief-3.md`, 142 s).
   - With the ranges restored, the install exited 0: scaffold 0.0.101, vitest 4.1.11.
   - The preparation commit is `ca7d02c`.
   - `scaffold overwrite` exited 0, and both audits exited 0.
   - The overwrite re-declared the toolchain at the registry's latest in-range patch: vitest ^4.1.12, `@vitest/browser-playwright` ^4.1.12, oxfmt ^0.73.0, oxlint ^1.88.0, playwright ^1.64.1. The peer vitest stays ^4.1.11. So the scaffold intends the move, and my reading of the static defaults table as the declaration was wrong.
   - The overwrite rewrote seven configuration files. Among them, `configs/src/vite.browser.config.ts` lost the `chooseFiles` browser command and the `root` that `b10ed1c` registered, because published 0.0.101 has no candidate wrapper migration.
   - The `install` step then refused `ERESOLVE` on the same peer lock.
   - Orchestrator ruling for run 4: uninstall and reinstall the two root entries of the cluster at ^4.1.12, return `package.json` to the overwrite's exact text, then resume from `install` through the gates. The gates show what the chooser's lost registration breaks.
4. **Run 4** (`test-visit`, brief `tmp/units/test-visit-brief-4.md`, 31 s).
   - `npm uninstall vitest @vitest/browser-playwright` was itself refused `ERESOLVE`. The whole-tree re-resolution trips on the overwrite's `oxfmt` ^0.73.0, whose optional `vite-plus` peer wants `@vitest/browser-playwright@5.0.5`. Nothing changed.
   - Orchestrator probe (`tmp/probes/lock-probe` in Veneer): the overwrite's manifest alone, resolved with `--package-lock-only`, exited 0 in 12 s. It gave the vitest cluster at 4.1.12, oxfmt 0.73.0, oxlint 1.88.0, no `vite-plus`, scaffold 0.0.101, and contract 0.0.19.
   - Ruling, superseding run 2's bar on deleting the lockfile: regenerate the worktree's lockfile and `node_modules`, then resume from `install` through the gates. G1 is updated in scaffold's `PARALLEL.md`.
5. **Run 5** (`test-visit`, brief `tmp/units/test-visit-brief-5.md`, 219 s).
   - The fresh lockfile matched the probe exactly.
   - Install, the self-pin sweep (0 hits), format, `format:check`, `lint:check`, `check`, and `build` all exited 0.
   - `npm run test` failed exactly 5 cases, all `native file choice` proofs in `tests/src/browser/helpers.test.ts`, with "Register the chooseFiles browser command before choosing files". The 0.0.101 overwrite removed that registration from `configs/src/vite.browser.config.ts`.
   - Every other case passed: 723 passed, 2 expected failures, 10 skipped.

## Review: `test-review`

- `grok`, session `32deb0ce-50a8-4302-8084-4b3086be3523`, 1433 s.
- Answer: `test/tmp/cursor/test-review-answer.md`. It has 32 citations, 4 unresolved: a line number past the end of its file, and two shortened absolute paths.
- Verdict: `VERDICT: FAIL 4 5 6 7 8`.
  - Claims 1 to 3 PASS: a sound chooser lifecycle, an additive surface, and real-activation proofs.
  - Claims 4 and 5: the chooser cannot survive the 0.0.101 overwrite. No scaffold commit, branch, or uncommitted diff carries the candidate.
  - Claim 6: the serve-only import must name source, not the export map.
  - Claim 7: `chooseFiles` uses `let` and sits in a handlers file; move it to `src/server/helpers.ts`.
  - Claim 8: gap 68 lives at `src/browser/factories.ts:139`.
  - F1: `ChooserContext` publishes Playwright types, so add `playwright` to `peerDependencies`.
- Claims 6 and 7 and F1 ride with the chooser in 0.0.27.
- The Orchestrator's own reading agreed: the package owns no Vite configuration, so it cannot register a browser command lawfully.
- The coordination reply, from the Agent session in scaffold's `PARALLEL.md`: the candidate is not in flight and no scaffold release is planned. "Find the lawful home in a file test owns, or take it up with the user as a separate scaffold unit."

## User ruling (2026-10-18, on the chooser)

- Release 0.0.26 now, without the chooser.
- The chooser ships in 0.0.27, after a scaffold unit that lets the browser wrapper register package browser commands, and a scaffold release.
- The chooser commits stay on `chooser-checkpoint`.

## 0.0.26 run

- The old worktree is retired: its branch, at prep commit `ca7d02c` on the chooser, was deleted. The chooser commits stay on `chooser-checkpoint`.
- `release-0.0.26` is recreated from `90f46a7` (the remote main).
- `test-release` (builder, Sonnet; brief `tmp/units/test-release-brief.md`), in order:
  1. a hand pin of `@orkestrel/scaffold` ^0.0.101;
  2. the visit legs from `commit` to `verify`;
  3. a fresh lockfile;
  4. the visit from `install`;
  5. gap 68;
  6. the visit from `pins`, with the bump ruling.
- Gap 68 ruling, against the review's suggestion: a disabled portfolio runs the registry and duplicate refusals against a private record, while `placements` and `paths` stay empty. Recording disabled placements would break consumers, such as Veneer's journey, that assert empty placements without capture.
- **Publish path.**
  - `window.ts` refuses a linked worktree.
  - The primary clone's `main` holds the chooser commits, and the floor bars `reset`.
  - So, after the release commit is pushed as the remote main, the upload runs from a fresh standalone clone of it under `test/tmp/`, gated there by `prepublishOnly`.
  - Afterward, the primary `main` is rebased onto the remote main, which keeps the chooser commits on top for 0.0.27.

### `test-release` result (514 s; report `tmp/units/test-release-report.md`)

- **Pin and visit.** The hand pin moved scaffold to ^0.0.101, and every other `@orkestrel` range already equalled the registry caret. Preparation commit `ac2609b`; the overwrite and both audits exited 0. The fresh lockfile resolved the probed versions.
- **Gap 68.** Red 2 of 3 with the control passing, then green 3, and the file 57 of 57. Commits `c6cd849` and `8f9219b`.
- **Gates.** Every one green: format, lint, check, build, src 715 passed (2 expected failures, 10 skipped), policy 119, config 229, setup 21 and 6, and guides.
- **Bump ruling.** Compare exited 3: `src/browser/index.js` and `index.d.ts` moved materially. The runtime dependency set equals 0.0.25, and the sweep found 0 self-pin hits. A bump to 0.0.26 is due.
- **Orchestrator checks.**
  - Read the `place` diff.
  - Mutation probe: restoring the early disabled return reddens both refusals (2 failed, control passing); with the code restored, 57 of 57. Logs: `gap68-probe-{mutated,restored}.log` in the worktree's `tmp/units/`.
  - Fixed one doc sentence ("records nothing" to "records no placement"); format, lint, and guides pass.
- **Release commit.** `5fd4138`, "Release 0.0.26 on Scaffold 0.0.101", pushed as the remote `main` (`90f46a7..5fd4138`, a fast-forward).
- **Final proof.** A standalone clone at `test/tmp/release-clone` is at `5fd4138`. `npm ci` and `prepublishOnly` (every gate, the build, and `test:distribution --mode release`) run there through `tmp/units/test-prepublish.ts` under `launch.js`.

## Coordination

- 2026-10-18. The user: the other session (scaffold work with the agent package) will check and reply through `PARALLEL.md` if anything needs care.
- Note written at `C:\Users\mikes\WebstormProjects\scaffold\PARALLEL.md` (untracked; the only write to that checkout). It asks:
  - whether the browser-wrapper candidate is in flight, and when;
  - whether anything else touches `@orkestrel/test`, `wave.ts`, or the journey templates.
- It lists gap G1 (the visit cannot move an exact-peer toolchain cluster) and gap G2 (duplicate placements hidden while capture is off).
- Check its Reply section at each step.

## Open question for the user

`b10ed1c`'s chooser proofs register `chooseFiles` through the browser wrapper. Published scaffold 0.0.101 treats that wrapper as its own content, and its overwrite removes the registration. Under the law, the target cannot hand-edit a scaffold-owned file. Including the commit therefore needs one of three things:

- the scaffold candidate released first;
- the registration moved to a file the target owns;
- or the commit held after all.

The decision waits on the `test-review` lane's ownership table and on run 4's gate readings.

## Custody

- The two commits are preserved on the local branch `chooser-checkpoint` in the test repository.
- The release worktree merges into the test repository's `main` before upload. `window.md` refuses a linked worktree and requires the primary clone.
- The scaffold checkout belongs to another live session: read it only.
