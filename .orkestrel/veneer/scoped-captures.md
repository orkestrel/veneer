# Scoped captures: design proposal

The `planner` proposal (Opus 5.5, high; brief `tmp/units/scoped-captures-design-brief.md`; 2026-10-18), kept here for the next session's build. The user accepted its direction and ruled on its three open questions (2026-10-18):

1. J3 is split per section, measured first. It falls back to one case per group only if Unit 1 reads boot costs above 3 s per case.
2. A change to a shared product source marks every frame stale for now. The change-to-state step narrows that later.
3. Once the manifest and the scaffold amendment land, a verdict round may judge an assembled portfolio when every frame is current.

Build Units 1 to 3 narrowest first, as the user's testing rule requires: one case, then its file, then its project. Unit 4, the scaffold work, comes after the scoped capture is proven. Line citations read main at `05508e3`; capture-once (`bf77076`) and prices-journey (`5265237`) have since shifted `tests/app/browser/integration.test.ts`, so re-read each cited line before relying on it.

**Lane:** subjective (shape, naming, ergonomics). The objective constraints are cited inline. This reads main at `05508e3`. The terrain's line numbers for `app/browser/constants.ts` predate the Prices merge (for example, `SECTIONS` is now at `constants.ts:3221`, not 3022). The terrain also leaves out the wrapper's `directory` provide (`configs/app/vite.journey.config.ts:35`, read at `tests/app/browser/integration.test.ts:382`). Neither gap contradicts a fact this design depends on, so I did not stop.

## Design

### Ownership map (applies to every item below)

| Element | Owner | Evidence |
|---|---|---|
| `CAPTURE` read, the `capture` provide, `appJourney`, and the `variant`/`variants` provides | scaffold (`scaffold repair` restores `vite.config.ts`) | `vite.config.ts:35`, `:404-429`; `scaffold/src/core/compilers.ts:1584-1587` (`ownership: 'content'`), `:1540-1542`; `scaffold/src/core/templates.ts:498-512` |
| `configs/app/vite.journey.config.ts`: variants, `directory`, commands, `groupOrder`, and the new tag definitions | Veneer (birth-owned; repair never rewrites it) | `compilers.ts:1793-1803` (`ownership: 'birth'`) |
| `tests/app/browser/integration.test.ts` | Veneer (birth-owned) | `compilers.ts:2136-2151` |
| `tests/setupBrowser.ts` and its proof | Veneer (birth-owned) | `compilers.ts:2073-2085` |
| `test:journey` script | scaffold (writable region) | `compilers.ts:719-726`, `:884-911` |
| a new `capture` script | Veneer (outside the region; repair writes only blueprint names) | `compilers.ts:861-862`, `:884-911` |
| Vitest tags, `--tags-filter`, `-t`, `--project`, `--bail`, `meta`, the task tree | installed (vitest 4.1.11) | `node_modules/vitest/dist/chunks/cac.uFydS1Z4.js:670-674`, `:1201-1206`; `@vitest/runner/dist/chunk-artifact.js:963-972`, `:1713-1717`, `:1863` |
| `createPortfolio`, `expandCaptures` | installed `@orkestrel/test/browser` | `index.d.ts:987`, `:1186` |
| Runner and staleness instrument | Veneer `tmp/units/` until Unit 4, then scaffold skill scripts | see item 5 |
| Skill text (`captures.md`, `SKILL.md`, `capture-harness.md`) | scaffold | AGENTS.md: edit no scaffold-owned file |

### 1. Taxonomy

**Scopes come from `GROUPS`** (`constants.ts:2320-3218`):
- the `showcase` area becomes `shell` (`:2321-2341`);
- the `examples` area becomes `examples` (`:2342-2349`);
- the `pages` area becomes `pages` (`:2350-2357`);
- every non-area group becomes `reference` (`SECTIONS`, `:3221-3223`).

**Parts:**

| Scope | Part (tag `scope:part`) | Drill-down below the part | Derived from |
|---|---|---|---|
| reference | the group id: `getting-started`, `customize`, `layout`, `content`, `forms`, `search-selection`, `components`, `helpers`, `utilities`, `platform` | section id, through the case title (`-t`) or the manifest (Unit 3) | `Section.group` (`app/browser/types.ts:498-508`) |
| examples | `board`, `settings`, `records`, `prices`, `files`, `workspace` | state | `EXAMPLE_SECTIONS` ids (`constants.ts:1654-1809`) |
| pages | `dispatch`, `mail`, `accounts`, `launch`, `sign-in`, `article` | state | `PAGE_SECTIONS` ids (`constants.ts:73-412`) |
| shell | `overview` and `reference` (the area sections, `constants.ts:2328-2339`), plus the chrome parts `contents`, `go-to`, `footer` | state | area section ids, plus a `SHELL_PARTS` constant in `tests/setupBrowser.ts` |

**Assignment rule.** This is how every `STATES` entry gets a part. It is applied by `resolveCapturePart(state)` in `tests/setupBrowser.ts` [Veneer].
1. An explicit exception wins (table below).
2. A `PACKED` row's state takes the part of the row's `id`. Move `PACKED` from the journey file (`integration.test.ts:184-197`) into `tests/setupBrowser.ts` beside `PACK_SCREENS` (`setupBrowser.ts:1954-1964`). `tests.md:194` puts data tables in a setup file.
3. Otherwise, use the destination id equal to the state, or the longest destination id that the state starts with followed by `-`. The destinations are `SECTIONS`, `EXAMPLE_SECTIONS`, `PAGE_SECTIONS`, and the shell parts. For example, `native-disclosures-open` matches `native-disclosures`, `file-drop-over` matches `file-drop` (not `files`), and `go-to-empty` matches `shell:go-to`.
4. If nothing matches, the always-on proof fails and names the state.

The exceptions are the states rule 3 would miss or misplace. Each target comes from what the frame shows, as the code states:

| State | Part | Why |
|---|---|---|
| `arrival` | `shell:overview` | whole Overview page at arrival |
| `page-footer` | `shell:footer` | the `contentinfo` footer |
| `modal-entry-closed` | `reference:getting-started` › `live-components` | frames `#live-components-overlays` (`integration.test.ts:4412-4414`) |
| `editor-entry-closed`, `card-editor-screen` | `examples:board` | the Board editor (`:4360`, `:4439`) |
| `overlay-screen` | `reference:components` › `tooltips` | "The Tooltips section with a live tooltip" (`guides/veneer.md:6819`) |
| `reference-anchor` | `reference:components` › `buttons` | Buttons figure (`integration.test.ts:7366-7380`) |
| `remote-loading`, `remote-aborted`, `remote-results`, `remote-empty` | `reference:search-selection` › `remote-suggestions` | no `remote` destination exists (`constants.ts:2671-2673`) |

**The One Half states** belong to the destination they frame, taken from their `PACKED` row's `id`:
- `one-half-arrival` → `shell:overview`;
- `one-half-board` and `one-half-settings` → their examples;
- `one-half-dispatch` → `pages:dispatch`;
- `themes-one-half`, `splitter-one-half`, `keyboard-hints-one-half`, `flush-controls-one-half`, and `native-disclosures-one-half` → their reference sections.

A source change to that destination is what makes the frame stale. A pack-sheet change falls under the shared fallback (item 7).

**The 390-only drawer state.** `contents-first-focused` belongs to `shell:contents`. It keeps its own portfolio restricted to the 390 variants (`integration.test.ts:385-394`). `files-reading` stays outside `STATES` as its own 320 px portfolio (`:4188-4194`), under `examples:files`, unchanged.

**Sources.** Derived per part by `resolveCaptureSources(part)` in `tests/setupBrowser.ts` [Veneer]:
- **Reference section:** `app/browser/sections/<id>.html` where `FRAGMENTS` holds it (`constants.ts:4343-4359`).
- **Page:** `app/browser/pages/<id>.html` (`PAGE_FRAGMENTS`, `constants.ts:1529-1542`) plus its controller from `createPages` (`factories.ts:2410-2417`; `sign-in` → `Access.ts`).
- **Example:** its controller (`Showcase.ts:246-256`; `workspace` → `Documents.ts`), plus `sections/settings.html` and `sections/workspace.html`, which `FRAGMENTS` excludes (`constants.ts:4347`). There is no constant mapping example id to class file, so declare a six-row `EXAMPLE_SOURCES` table.
- **Shell parts:** no own source. Their code lives in the shared `factories.ts` (`createContents :1107`, `createGoTo :1213`, `createOverview :1413`, `createReferenceIndex :1795`, `createFooter :1939`) and `Showcase.ts`.
- **Shared population** (one combined digest, `CAPTURE_SHARED` globs): `src/**`, `app/core/**`, the `app/browser/*.ts` kind files and `Showcase.ts`, `app/browser/index.html`, `app/browser/sections/*.ts`, `vite.config.ts`, `configs/app/vite.journey.config.ts`, and `package-lock.json`.

**Where each declaration lives:**
- State names stay in `STATES` in the journey file, as `captures.md:52` requires.
- Scope and part are derived, not declared. Only the exceptions table is hand-written.
- Each case declares the states it places (item 3).

### 2. Selection surface

- **Scope and part: Vitest tags** [installed].
  - Each placing case carries the tags `<scope>` and `<scope>:<part>`. They are derived from its declared states, never typed by hand (item 3).
  - The Veneer wrapper defines the 31 tag names in each project's `test.tags`. These are the 4 scopes and 27 parts above. Defining them is mandatory: `strictTags` defaults to true (`cac.uFydS1Z4.js:1206`), and a filter name must be defined (`chunk-artifact.js:1412-1425`).
  - The wrapper cannot import app constants, because `constants.ts` uses `import.meta.glob` (`:1532`, `:4346`). So the list is a static array in the wrapper [Veneer]. The wrapper also provides it as `tags`, and an always-on suite proof asserts it equals the registry-derived tag set, which catches drift.
  - Names avoid spaces and `!*&|()` (`coverage.DM_a_rWm.js:189-190`).
- **Variants:** `--project journey:<variant>`, repeatable in one process [installed].
- **Case, section, or state:** `-t <full-name pattern>` [installed]. From Unit 3, the runner resolves `scope:part:state` and `reference:<group>:<section>` to the recorded case names in the manifest. Node cannot read the registry, but it can read the manifest.
- **Capture switch:** `CAPTURE=1`, unchanged [scaffold]. The runner sets it in the child's environment, as `tmp/units/recapture.ts:35` does.
- **Command a person types:**
  - Unit 1 to 3: `node tmp/units/capture.ts pages:mail`
  - Optional variants: `node tmp/units/capture.ts reference:forms --variants light-390,dark-390`
  - From Unit 4: `npm run capture -- pages:mail`
  - The bare form, with no runner: `$env:CAPTURE='1'; npx vitest run --config configs/app/vite.journey.config.ts --no-cache --project journey:light-1280 --tags-filter pages:mail`
- **Rejected alternatives:**
  - *`CAPTURE=<scope>`.* `vite.config.ts:35` tests `=== '1'`, so `CAPTURE=pages` silently turns capture off and the run passes having written nothing. The file is scaffold-owned, and `workspace.md:95-96` gives environment loading to `vite.config.ts`.
  - *A provided selection plus `it.runIf`.* It reimplements the tag filter and needs an environment read in the wrapper. Vitest has no CLI `--provide` (`cac.uFydS1Z4.js:1291`).
  - *Scope tokens in case titles.* The skill names cases for intents, and cross-part cases defeat a single title token.
  - *Separate journey files per scope.* `appJourney` includes exactly one file per application (`vite.config.ts:416`, scaffold-owned). Tags make the split unnecessary.

### 3. Suite structure

- **The case declares its states.** Each placing case is registered as `it(title, captureOptions(states, timeout), fn)`, where `captureOptions` [Veneer, `setupBrowser.ts`] returns `{ tags, meta: { states }, timeout }` with the tags derived through `resolveCapturePart`.
  - Variant-conditional placements pass a variant-conditional list. For example, `contents-first-focused` is listed only when `OWN.width === 390` (`integration.test.ts:3859-3875`).
  - Cross-part cases take every part they place:
    - descendant arrival (`:4352`) → `shell:overview`, `reference:getting-started`, `examples:board`;
    - RF1 (`:4723`);
    - the mobile actions case (`:463`);
    - shell geometry (`:1569`);
    - J1 (`:6133`);
    - the Files Contents case (`:3839`), which takes `shell:contents`, not `examples:files`.
  - Augment `TaskMeta` with `states?: readonly string[]` and `ProvidedContext` with `tags`, beside the existing augmentation (`setupBrowser.ts:744-757`).
- **Per-case check.** `beforeEach(({ task }))` notes the size of `placed`. `afterEach(({ task }))` asserts that the states the case added to `placed` (`:409`) equal its `meta.states`. A case that places an undeclared state, or skips a declared one, fails by name.
- **Capture-free checks** carry no capture tag, so any `--tags-filter` skips them. This covers:
  - the refusal, statechart, and matrix blocks (`:7760`, `:8517`, `:8148`): census `:8282`, captions `:8149`, the One Half comparison `:8183`, the page matrix `:8203`;
  - reachability (`:7902`), J6, J7, J8, and frozen-state (`:7461-8052`);
  - the untagged cases inside the journey blocks.

  The always-on proof asserts that no case carries a capture tag without `meta.states`. Unit 2 moves the One Half captures out of the matrix block, so that block is entirely capture-free.
- **J3 split (Unit 2).**
  - J3 (`:7255-7412`) becomes one `describe` per reference group with tags `reference` and `reference:<group>`. Inside each, a `for` loop registers one case per section: `J3 browses <title> through the contents`. A loop is needed because `it.each` takes one options object for every row (`chunk-artifact.js:2016-2019`), and each section needs its own `meta.states`.
  - The section extras (`focus-ring-focused`, `form-controls-screen`, `reference-anchor`) stay in their section's case.
  - `reference-composition` gets its own `shell:reference` case.
  - The cross-section claims move:
    - Group accumulation (`:7283`, `:7296`) moves to one `shell:contents` case that walks two groups.
    - Registry census coverage (`:7386-7391`) moves to the closing proof, asserted when every J3 case ran, over a file-level census set.
    - The last-section smooth-scroll check (`:7285-7292`) stays on the last section's case.
  - The One Half sweep (`:8415-8514`) becomes one case per `PACKED` row plus one capture-free case for the pack-on/pack-off readings and the contrast control.
- **Closing proof, scoped to what ran** (`:9085-9142`):
  - It walks `task.file` (helper `collectCaptureCases`) and calls the run **complete** when every case with `meta.states` has mode `run`.
  - **Always-on, in every run:**
    - the expansion is unique (today's `:9088-9091`);
    - the union of every case's `meta.states` equals `STATES`, plus the drawer state at 390;
    - the declarations are pairwise disjoint. This is a static duplicate refusal that a scoped run cannot hide;
    - every state resolves to exactly one part;
    - the provided `tags` equal the derived tags;
    - the controls at `:9095-9100` stay.
  - **Complete run:** today's assertions unchanged. `placed` equals `STATES` (+ drawer), placements equal `STATES`, written names and the variant's disk listing equal the expansion, and `proven` equals `FAMILIES`. It writes `tmp/journey/<variant>.txt`. That is as strong as today.
  - **Scoped run:**
    - `placed`, `PORTFOLIO.placements` (when capturing), and the written names equal the union of the ran cases' states;
    - the variant's disk listing is a superset of the written names and a subset of the full expansion, so no orphan file survives;
    - `proven` is a subset of `FAMILIES`.
    - It writes `tmp/journey/<variant>-scoped.txt`, which names the parts that ran, so the complete artifact is never overwritten by a partial one.
  - The proof case carries every defined tag, so any positive filter selects it. The runner adds its title to every `-t` pattern.
- **The capture-once guard stays.** `placeShowcaseCapture` keeps its per-portfolio refusal (`setupBrowser.ts:10074`, after merge). The disjointness proof adds the static form of that refusal.

### 4. Portfolio integrity

- **Directories (Unit 3).** Frames go to `tmp/captures/states/<scope>/<state>--<variant>.png`, inside the `tmp/captures/` home (`orchestration.md:113`).
  - `createScopedPortfolio` [Veneer, `setupBrowser.ts`] composes one installed `createPortfolio` per scope and routes `place` by `resolveCapturePart`. That is a composition, not a rename. Call sites keep passing `PORTFOLIO`.
  - The drawer portfolio writes under `shell/`.
  - `showcaseFiles` (`vite.journey.config.ts:41-45`) lists `<scope>/<name>`.
- **Run record.** The closing proof writes `tmp/captures/states/runs/<variant>.json` through the installed `commands.writeFile`. One file per variant means no concurrent writers. It holds `{ variant, time, complete, entries: [{ file, state, scope, part, section?, case, duration, own: [paths], shared: [globs] }] }`. `case` and `duration` come from the task tree.
- **Manifest.** The runner is the single writer, after the Vitest process exits. It stamps each entry into `tmp/captures/states/manifest.json`, keyed `<scope>/<state>--<variant>.png`:
  - `time`, `commit` (`git rev-parse HEAD`), and `dirty` (`git status --porcelain` paths);
  - `own` (`{ path: sha256 }`) and `shared` (one sha256 over the expanded globs, sorted);
  - `case` and `duration`.
- **Staleness** (`tmp/units/stale.ts`, Unit 3). For every frame in the judged scopes it reports one of:
  - `current`: all digests equal the tree;
  - `stale-own`: an own source changed, reported per part;
  - `stale-shared`: a shared source changed;
  - `unstamped`: the png is newer than its entry, or has no entry, as when captured outside the runner;
  - `orphan`: the state is not in the last complete run's registry.

  It exits non-zero on any non-current frame in the requested scopes. `tmp/units/preflight.ts` and `contact-sheets.ts` read the scope directories. Digests rather than commit diffs decide currency, because they work on a dirty tree. The commit is kept as provenance.
- **Changes to the test code** (the journey file and the setup modules) are reported as a warning listing the cases whose code changed since the capture commit, not as stale. Counting them as shared would mark the whole matrix stale on every journey edit.
- **Scaffold amendment needed.** `captures.md:120-122` ("Regenerate the whole matrix … Never judge a round against a portfolio that is part old and part new") binds until Unit 4 lands. Until then, scoped captures serve iteration and preflight only, and a verdict round still uses a whole-matrix capture. The replacement text is in § Scaffold changes.

### 5. Fail first and fast

Runner order for selector `<scope>:<part>` (optionally with `:<state>` or `:<section>`), with variants ordered `light-1280, dark-390, dark-1280, light-390` by default. This order flips theme and width by the second variant.
1. **S1:** the first variant only. `--tags-filter <part>`, plus `-t "<case>|<proof title>"` when a state, section, or `--case` is named. `--bail=1`.
2. **S2:** the remaining variants in one process, `--tags-filter <part>`, `--bail=1`.
3. **S3:** all variants in one process, `--tags-filter "<scope> && !<part>"` (the expression syntax is at `chunk-artifact.js:1260-1300`), `--bail=1`.

Details:
- A bare scope selector runs S1 and S2 only. `all` means `reference || examples || pages || shell`.
- The runner stops at the first non-zero exit and never widens past the selector's scope.
- Each stage writes `tmp/units/capture-<stage>.log` and a JSON-reporter file for per-case durations, then stamps the manifest.

**Where the runner lives.** It stays in `tmp/units/capture.ts` until proven. Veneer has no permanent home for a Node executable:
- `scripts/` holds Cloud hooks only (`node_modules/@orkestrel/scaffold/dist/host/claude/AGENTS.md` § Wiring);
- `src/bin` is published;
- `tests/` holds proofs and setup modules;
- `tools/artifacts/` is build inspection (`workspace.md` § Tooling).

So the permanent form is the scaffold skill script `.agents/skills/orkestrel-journey/scripts/capture.ts` and `stale.ts`, run through the Veneer script `"capture": "node node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-journey/scripts/capture.js"`. The runner is generic: variants, tags, and run records are all data it reads.

### 6. Concurrency

- The requested `journey:<variant>` projects run in one Vitest process. Projects in one group run concurrently (`cli-api.CnMVyzaz.js:2464-2473`), and `groupOrder` is `Math.floor(index / 4) + 1` (`vite.journey.config.ts:48`).
- Keep the bound at four Chromium instances. A fifth variant would wait in group 2. Each project already has one worker (`fileParallelism: false`, `vite.config.ts:333`).
- Write separation:
  - frames, `tmp/journey/*` files, and run records are all named by variant;
  - the manifest is written only by the runner after exit;
  - no port is fixed.
- `--bail=1` cancels the sibling projects at the first red.
- Recorded gain: about 31 to 33 min wall clock for four variants in one process, against about 85 to 97 min one after another (terrain § 4). Size the case budgets from contended runs (`tests.md:178`).

### 7. Change to state (after Unit 4)

`capture --changed [base]` takes `git diff --name-only base...HEAD` together with the working-tree paths, and maps each file through the manifest:

| Changed file | Maps to |
|---|---|
| in an entry's `own` | that part |
| in `tests/app/browser/integration.test.ts` | the cases whose line range overlaps a `git diff -U0` hunk. Ranges run from each case's recorded start line (`includeTaskLocation`, installed) to the next case's start line. No source parser is needed. |
| matches a shared glob, or is a setup module | **fallback:** every part |
| anything else (guides, `src/server`, docs) | no capture |

The selected parts run narrowest first: each part's S1 in ascending recorded duration, then S2 across them, stopping at the first red. A later refinement narrows sheet changes by recording `readCensus` tokens per frame in the run record (installed). Mapping a partial to its classes stays a fallback until the browser can read that from the built sheet.

## Units

All units are sequential. Unit 1 starts after capture-once and prices-journey merge into main, because they edit the same files.

### Unit 1: `scoped-select` (`opus`, effort high). Tags, declarations, and the scoped proof, proven on pages.

**Owned files:**
- `tests/setupBrowser.ts`: `SHELL_PARTS`, the exceptions table, `PACKED` (moved), `resolveCapturePart`, `captureOptions`, `collectCaptureCases`, and the `TaskMeta`/`ProvidedContext` augmentation;
- `tests/setupBrowser.test.ts`: proofs of those helpers;
- `tests/app/browser/integration.test.ts`: `captureOptions` on every placing case, the per-case check, the scoped closing proof, and the always-on proofs;
- `configs/app/vite.journey.config.ts`: the 31 tag definitions and `provide.tags`;
- `tmp/units/capture.ts`: S1 to S3 for scope and part selectors, plus a `--case` passthrough.

**Failing-first proofs:**
1. `--project journey:light-1280 --tags-filter pages:mail` is refused before the wrapper defines tags ("does't define any tags", `chunk-artifact.js:1217`). After the change, only Mail-tagged cases and the proof run. Control: `pages:launch` runs a disjoint set.
2. `-t "reads, archives, undoes, filters, and composes Mail|places every registered state"` is red today at the `placed` equality (`:9093`) and green after scoping.
3. The meta-coverage proof is red before the annotations and green after. Mutations: remove one state from one case's `meta`, then declare one state in two cases. Each must redden by name.
4. `resolveCapturePart` is red for `remote-loading` before the exceptions table exists. Control: `nothing-here` throws.
5. Per-case check: a case placing an undeclared state reddens that case.
6. The full `journey:light-1280` run without capture stays green. Mutation: drop one `placed.add` and the equality reddens, as it does today.

**Acceptance, narrowest first:**
1. `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`; oxlint `--deny-warnings` and oxfmt `--check` on the changed files.
2. `npx vitest run --config vite.config.ts --project setup:browser tests/setupBrowser.test.ts`
3. The journey file at `journey:light-1280 --tags-filter pages:mail`, with capture off and then with `CAPTURE=1`. With capture on, only the ran cases' frames change mtime.
4. `node tmp/units/capture.ts pages:mail`
5. `npm run test:config`
6. The full `journey:light-1280` without capture, with `--reporter=json --outputFile=tmp/journey/timing-light-1280.json`.

**Must report:** every per-case duration of that full run, priced per part and for the capture-free cases; boot cost, read from the shortest `buildJourney` case (`:9076`); `pages:mail` S1 with capture off against on; and the S1, S2, and S3 wall clocks.

### Unit 2: `scoped-split` (`builder`, Sonnet). Splits J3 and the One Half sweep.

**Owned files:** `tests/app/browser/integration.test.ts` (the J3 and One Half splits, the `reference-composition` case, the group-accumulation case, census coverage in the closing proof); `tmp/units/capture.ts`.

**Failing-first proofs:**
1. `--tags-filter reference:forms -t "J3 browses Select through the contents"` matches nothing before the split and exactly one case after.
2. `--tags-filter examples:board` runs the 300 s sweep before the split and only Board's pack case after.
3. Census mutation: remove one section's case. The closing proof reddens in a complete run.

**Acceptance:**
1. `reference:forms` at `light-1280`;
2. `shell` at `light-1280`;
3. the full `light-1280` and `dark-390` journeys without capture, one process each, in sequence.

**Must report:**
- per-section case durations against the old sweep (342.35 s for 81 sections, `:7253`);
- the reference-scope wall clock across four variants;
- the per-destination One Half durations;
- per-case boot cost multiplied by 110.

If boot cost exceeds 3 s per case, report a deviation. In that case J3 falls back to one case per group, and sections are reached only through the group (Open question 1).

### Unit 3: `scoped-integrity` (`builder`, Sonnet). Adds directories, run records, the manifest, and staleness.

**Owned files:**
- `tests/setupBrowser.ts` and its proof: `createScopedPortfolio`, `EXAMPLE_SOURCES`, `CAPTURE_SHARED`, `resolveCaptureSources`;
- `tests/app/browser/integration.test.ts`: the facade, the drawer under `shell/`, and the run record;
- `configs/app/vite.journey.config.ts`: scoped `showcaseFiles`;
- `tmp/units/capture.ts`: stamping, plus state and section selectors through the manifest;
- `tmp/units/stale.ts` with `tmp/probes/stale.test.ts`;
- `tmp/units/preflight.ts` and `tmp/units/contact-sheets.ts`: scope directories;
- `guides/veneer.md` § the capture table (`:6804-6839`): scopes, directories, the scoped command, and the manifest.

**Failing-first proofs:**
1. Facade routing in `setupBrowser.test.ts` is red before the facade exists.
2. The stale probe on a scratch manifest: current, then one source edited gives `stale-own`, then the shared population edited gives `stale-shared`. Control: an untouched fixture reads current. An extra png reads `unstamped`.

**Acceptance:**
1. `CAPTURE=1` `pages:mail` writes under `tmp/captures/states/pages/`.
2. The manifest is stamped.
3. `node tmp/units/stale.ts pages` reports Mail current.
4. `npm run test:probe` on the stale probe.
5. `test:guides`.

**Must report:** stamping and stale-check wall times, and the manifest size after one full capture.

### Unit 4: `scoped-scaffold` (`opus`, effort high). Scaffold changes, in the scaffold checkout.

This unit coordinates through scaffold's `PARALLEL.md` and never commits on another session's branch.

**Owned (scaffold):**
- `.agents/skills/orkestrel-journey/scripts/capture.ts` and `stale.ts`, with proofs `tests/agents/skills/orkestrel-journey/scripts/{capture,stale}.test.ts`;
- `.agents/skills/orkestrel-journey/SKILL.md` and `references/captures.md`;
- `.agents/skills/orkestrel-polish/references/capture-harness.md`.

**Then in Veneer:** the `capture` script in `package.json`, and retiring the three `tmp` instruments.

**Failing-first proofs:** the policy sweep refuses a script with no mirrored proof (`tests.md:15`), and each script proof drives the script against a scratch fixture.

**Acceptance:**
1. Scaffold: the two script proofs, then `test:policy` and `test:guides`.
2. Veneer, after release and install: `npm run capture -- pages:mail`.
3. `scaffold repair` keeps the `capture` script.

**Must report:** runner overhead against bare Vitest.

## Scaffold changes

1. **`references/captures.md:120-122`.** Replace the whole-matrix rule with: "Judge only frames the capture manifest records as current: every source digest the frame recorded equals the tree's. Recapture what the staleness report names before the round. A portfolio assembled from several runs may be judged when every judged frame is current."
2. **`references/captures.md` § The registry and § The proofs the suite owes (`:52-103`).**
   - Each placing case declares its states in `meta.states`, and its scope and part tags derive from them.
   - Placement and disk membership equal the registry when every declaring case ran. Otherwise they equal the union of the states the ran cases declare, and disk holds no orphan.
   - Add an always-on proof that the declarations cover the registry and are disjoint.
   - Frames live in per-scope directories.
3. **`SKILL.md:95-105`.** Add the scoped command (`--tags-filter`, and `npm run capture -- <selector>`) beside `CAPTURE=1 npm run test:journey`, and name the scripts. The one-variant-per-run rule is kept: each project still renders one variant.
4. **`orkestrel-polish/references/capture-harness.md:71-72`.** A round records the manifest snapshot it judged beside its verdicts, and judges only current frames.
5. **The `capture` and `stale` skill scripts with their proofs** (Unit 4).

No change is needed to `vite.config.ts` or `appJourney`: `CAPTURE` stays `'1'`. Journey files per scope are not needed.

## Measurements

**Supplied (terrain):**
- Four variants in one process: 1828.93 to 1995.47 s wall clock, against a test-time sum of 5074.06 to 5813.03 s.
- About 1300 s per variant without capture (`recapture.ts:5`).
- The old 81-section J3 sweep: 342.35 s at 390 (`:7253`).
- Ten statechart families: about 220.6 s (`light-1280.txt:8008-8026`).
- The census and reachability cases have only timeouts recorded (300 s at `:8413`; 120 s each at `:7963`), no measured durations.

**Missing, which Unit 1 must take:**
- the duration of every case in one full variant, which prices each part and the capture-free cases;
- the `buildJourney` boot cost;
- the capture overhead per state, from `pages:mail` with capture on against off;
- the S1, S2, and S3 wall clocks.

**Units 2 to 4:** as each unit's § Must report lists.

## Risks

- **Vitest tags are recent (4.1).** Per-project `test.tags` with a global `--tags-filter` in browser mode is unproven here. Unit 1's proof 1 tests it first. If it fails, the definitions move to the wrapper's root `test`.
- **The prefix rule can misplace a future state** named for one destination but framing another. The exceptions table is the only defence; review must catch it.
- **The shared digest is coarse.** `constants.ts`, `factories.ts`, and `src/**` are shared, so most product changes mark the whole matrix stale. That is true but expensive, until item 7 refines it.
- **Cross-part cases write states outside the selection.** For example, shell geometry writes eight arrival frames for any page part. The written frames are recorded and current, but the run costs more.
- **Variant-conditional `meta.states` lists** must track every width guard. The per-case `afterEach` check catches drift per variant.
- **Before Unit 4, a scoped capture must not reach a verdict round.** The whole-matrix rule binds until the amendment lands.
- **A plain `CAPTURE=1 npm run test:journey`** leaves its frames `unstamped` until the runner stamps them.
- **Removing the J3 group-accumulation and census claims from J3** depends on their replacement cases landing in the same unit.
- **Four Chromium instances in one process** need budgets sized from contended runs. The J3 per-case caps must be re-sized from Unit 2's readings.

## Open questions for the user

1. **Reference sections:** should J3 become one case per section, so a single section can be captured alone, at the cost of about 110 page boots in a full run (priced by Unit 1)? Or one case per group, so the narrowest reference capture is a group?
2. **Shared changes:** should a change to shared product sources (`src/**`, the app's `constants.ts`, `factories.ts`, `Showcase.ts`) mark every frame stale? That is the truthful option, but it often means the whole matrix. Or should preflight warn and leave the scope to the change-to-state map?
3. **Verdict rounds:** once the scaffold amendment lands, may a verdict round judge a portfolio assembled from several scoped runs when every frame is current? Or should verdict rounds keep whole-matrix regeneration, with scoped captures for iteration only?