# Tenets

Standing directives for the Veneer campaign. `.orkestrel/veneer/README.md` holds the id law: cite a tenet by its bare id and a consistency rule by its backticked word.

## Product

- Recreate Bootstrap 5.3.8's CSS byte for byte and run Bootstrap's interaction contracts on Veneer's own engine; add styles, theme packs, and engines only for tasks Bootstrap leaves open.
- Publish the faces that the export map in `package.json` declares.
- Demonstrate every addition in the browser showcase: its working examples, its Harborline pages, and the complete Bootstrap reference.

## Work (W)

- **W1.** Before acting, read the scaffold contract, `.agents/orchestration.md`, the bridge of your harness (`.claude/AGENTS.md`, `.codex/config.toml`, or `.cursor/rules/orchestration.mdc`), every rule whose paths match your files, and the skill your task names, resolved as Veneer's `AGENTS.md` directs, and follow them strictly. When one of them conflicts with this file, follow the scaffold file and report the conflict.
- **W2.** Carry the law block `tmp/units/law-common.md` in every brief, Grok's included, and name by path in each brief the scaffold files W1 lists and `.orkestrel/veneer/tenets.md`.
- **W3.** Implement on Codex: GPT-6 Astra (`astra`), or GPT-6.1 Sol (`builder`) for a unit of closed shape. Run gates and lookups on GPT-6 Luna. Keep Claude for the Orchestrator. Give Cursor's Grok 4.7 read-only absorption lanes only, and run no other model through Cursor. Give each Cursor lane a tightly scoped read-only brief that names its exact inputs, one file in and one file out under `tmp/`, with no shell command and no spawning. The user ruled this routing on 2026-10-19 and confirmed it for S2 onward on 2026-10-21.
- **W4.** Route every lane by scaffold `.agents/orchestration.md` § Engines, § Roles, and § Routing, with these Veneer rulings:
  - hold the objective-analysis and correctness-audit lanes on GPT-6 Astra through `analyst`, and never put Grok in Astra's place or in a design or review lane;
  - default to Codex for implementation and verification; the user's ruling of 2026-10-25 permits Claude Opus 5.5 for assistance and review now that Claude access is restored, superseding the 2026-10-23 restriction on Claude lanes; review with an independent agent in a clean context, never the writer's own lane (§ Engines: no self-review);
  - launch every lane through T3 Code's `delegate_task` tool, never as a direct `codex exec` command;
  - the user's 2026-10-25 approval permits the direct capped Codex CLI calibration and instruction consumer trials in `tmp/units/parallel-cli-field-proposal.md`; keep every other lane under the preceding T3 rule;
  - pass provider `codex` with the `gpt-6-astra`, `gpt-6.1-sol`, or `gpt-6-luna` model and the `reasoningEffort` option; provider `claudeAgent` with the `claude-opus-5-5` model for an Opus role; provider `cursor` with the `grok-4.7` model and no model options, because the T3 registry refuses model options on a Cursor lane;
  - pass the `shared` isolation, the `async` mode, and a stable `clientRequestId` field per round;
  - a T3 Code task takes no `subagent_type`: name the role in its brief, whose law block points at the role charter;
  - the Orchestrator's own Claude Workflow is the one launch outside `delegate_task`, run only where a Codex lane cannot do the check, and its nodes run inside the Orchestrator's session;
  - apply W3 as the user's routing: scaffold `AGENTS.md` § Authority and loading ranks the user's instruction first, so W1's conflict rule does not override W3 or W4.
- **W5.** Run independent units in parallel, give each unit the cheapest role its judgment load admits, and trade no quality for speed or usage. Limit concurrency to three lanes running together and one lane running Vitest, Playwright, or capture. While a Cursor lane runs, count `conhost.exe` processes and their orphans; kill a process only by its recorded process id, and clear orphaned console hosts only when none of your lanes is live.
- **W6.** Work on `main` in this checkout, so `npm run dev` there shows the work. Leave each step uncommitted for the user's review, then commit and push on acceptance, and commit the accepted state before a writing dispatch (scaffold `.agents/orchestration.md` § Parallelism). Hold every write to `main` while an evidence run (a journey, capture, or gate run whose result you cite) reads it. Use no worktree or Veneer copy for a sequential step; for parallel writers, follow scaffold's worktree placement and ownership rules, and after the work lands on `main`, remove the worktree and delete its branch.
- **W7.** Commit and publish only work this session verified and owns. Leave another session's files, branches, and checkpoints as they are.
- **W8.** In the scaffold checkout:
  - commit only the change the user authorized, on `main`, by explicit paths, and never on another session's branch;
  - before a write, read its branch and `git status`, and stop and ask the user when another session's uncommitted work is present;
  - reconcile intervening `main` commits when you commit;
  - keep no `PARALLEL.md` there; the user retired it on 2026-10-23.
- **W9.** Keep Veneer material out of the scaffold repository.
- **W10.** When the work needs a change in scaffold or another `@orkestrel` package, carry it as a unit in that repository, release it, and re-pin here. Never stall the Veneer work for it, and never work around it in Veneer. Release through scaffold's `orkestrel-publish` skill, which owns the login and approval steps. Never reuse a spent one-time code, and run every post-publish install with `npm_config_prefer_online=true`.
- **W11.** Put foundation work first, within each sitting and across chunks: engine contracts, lifecycle and ownership, types, accessibility, Bootstrap fidelity, test and harness reliability, and documentation parity. Complete the foundation list before a feature addition. Record every idea set aside in `.orkestrel/veneer/ideas.md` with its reason and its reopen trigger, retaining existing deferred items and their triggers; never leave an idea only in chat or `tmp/`.
- **W12.** Run only the tests your change touches, and leave the tree-wide gates to the Orchestrator, who runs them one time through `verifier`.
- **W13.** On Windows PowerShell 5.1, edit text with the Write and Edit tools and never with `Get-Content`, `-replace`, or `Set-Content`; commit a long message with `git commit -F`; and never pipe a command whose exit code gates the next step, a `node` probe included, into `Select-Object -First`.
- **W14.** Delete a `tmp/` file only when no tracked file or memory cites it by path, and only after its unit's findings live in a tracked home. Before you delete a cited file, rewrite every citation of it to name the commit that carries the evidence. An output directory returns when the tool that writes it runs: the journey cases write `tmp/journey` and `tmp/captures/states`. Run scaffold's `.agents/skills/orkestrel-dispatch/scripts/sweep.ts` here with `--report`, never run its `--tmp` or `--unit … --delete` mode over a file that a tracked file or memory cites, and delete by hand under this rule.

## Repository (R)

- **R1.** Keep the published faces and their sources:
  - `.` from `src/core`;
  - `./browser` from `src/browser`;
  - `./bootstrap` and `./bootstrap/scss` from `src/bootstrap`;
  - `./styles`, `./styles/scss`, `./styles/themes`, and `./styles/themes/scss` from `src/styles`;
  - `./vue` from `src/vue`.

  Read the export map in `package.json`; it also declares the Sass module routes that § Naming requires.

- **R2.** Keep `src/core` to names and errors: the token, class, highlight, and attribute registries in `constants.ts`, never values; their types in `types.ts`; the `VeneerError` class and its `isVeneerError` guard in `errors.ts`.
- **R3.** Put each Bootstrap component class and its Bootstrap-specific support class in `src/browser/bootstrap/`, and every other engine as one class file at the `src/browser` root.
  - Keep every centralized declaration, a Bootstrap class's included, in its root kind file: `types.ts`, `constants.ts`, `helpers.ts`, `validators.ts`, `parsers.ts`, `factories.ts`, and `plugins.ts` at the `src/browser` root; `types.ts`, `constants.ts`, and `errors.ts` at the `src/core` root. Scaffold `.claude/rules/architecture.md` owns the kind-file list.
  - Add no kind file and no barrel under `src/browser/bootstrap/`.
  - Keep `src/browser/index.ts` the one browser barrel.
  - Mirror these paths under `tests/src/browser/`.
- **R4.** Keep the `enterprise-veneer` skill at `skills/enterprise-veneer/` in this repository. It is not a scaffold canon skill.
- **R5.** Keep `@orkestrel/workspace` an application development dependency, composed in `app/browser/Documents.ts`. Publish no Workspace engine.
- **R6.** Rebuild `showcase/browser.html` and `showcase/vue.html` with `build:showcase` and `build:showcase:vue`. Never edit them by hand.
- **R7.** Keep the tracked documentation to `README.md`, `ROADMAP.md` (a pointer to `.orkestrel/veneer/`), `guides/`, the skill, and the files of `.orkestrel/veneer/`. Add no other root narrative file, and dissolve one into its owners by scaffold `.agents/skills/orkestrel-debrief/references/retention.md` § The orientation check.

## Bootstrap (B)

- **B1.** Where Bootstrap covers a task, keep its markup, classes, `data-bs-*` attributes, events, and mechanics.
  - Never replace a covered family with another element, API, or native mechanism: no native `dialog`; no top-layer tooltip, popover, or toast; no alternate `select`; no intrinsic collapse; no rewritten carousel.
  - Build Veneer behavior only where Bootstrap has none.
- **B2.** Run Bootstrap's interaction contracts on the `./browser` engine. Never load Bootstrap's JavaScript at runtime, and import the `bootstrap` package only from tests and setup.
- **B3.** Declare runtime dependencies from `@orkestrel/*` alone. Keep `bootstrap` a pinned development dependency, and let no published face but `./vue` read Vue.
- **B4.** Paint every addition in Bootstrap's own conventions, with no decorative effect. Refine any treatment that reads flashy, and review components Bootstrap does not ship first.
- **B5.** Keep Tailwind and every utility framework other than Bootstrap out of the package and the showcase.
- **B6.** Build Veneer's own engines for interactions Bootstrap lacks, drag and drop first. Take ideas from prior art, never its inferred page shell, its alternate Bootstrap mechanics, or its markup.
- **B7.** Use Bootstrap's responsive `offcanvas-lg` panel for a sidebar, and add no aside engine.
- **B8.** Ship no right-to-left sheet.

## Paint (P)

- **P1.** Keep `src/bootstrap` a byte-for-byte recreation of Bootstrap. Write no value, selector, or context departure there, and put every addition in `src/styles`.
- **P2.** Keep `src/styles` Veneer's own layer. Record additions against the Bootstrap pin, never copy the Bootstrap cascade, and load nothing from `src/bootstrap` but `_maps.scss`.
- **P3.** Keep the default pack on Bootstrap's values. Land a contrast repair as an opt-in Veneer class or in the One Half pack.
- **P4.** Give an element a default only where the element alone decides the treatment.
  - Keep the default on that element, and never compound it onto nested elements.
  - Leave table cells and rows, input groups, floating labels, and validation layouts to explicit Bootstrap classes.
  - A coinciding element behaves the same with or without its component class.
- **P5.** Draw focus in every pack by Bootstrap's formula: the translucent ring over the pack's own primary, and a field's focus border. Ship no class and no pack value that draws a solid, dark, or contrast-stepped ring. Prove forced-color focus with system colors.
- **P6.** Ship Bootstrap's solid active treatment as the only selection paint, as `nav-pills`, tabs, `list-group-item.active`, and `dropdown-item.active` draw it. Ship no tinted selection and no edge mark. The selected Board card keeps `border-primary bg-primary-subtle` in `app/browser/Board.ts` as an open exception until the user rules; `.orkestrel/veneer/plan.md` § Open decisions holds that decision.
- **P7.** Ship no decorative scroll effect, and keep a scroll region plain. Treat a scroll region nested inside another as a defect where the viewport is narrower than `lg`; `.orkestrel/veneer/plan.md` § Open decisions, Nested scroll holds the open ruling for wider viewports.
- **P8.** Expose customization through CSS custom properties, and judge every treatment by the rendered browser result.
- **P9.** Keep color mode and theme pack independent choices, and declare complete light and dark maps in every pack. The One Half pack declares both; the default pack's `retune` call in `src/styles/themes/_default.scss` passes empty maps until gap 56 closes.

## Engines (E)

- **E1.** Keep:
  - form state in `@orkestrel/form` core and table state in `@orkestrel/table` core;
  - their DOM binding in each package's browser face;
  - Bootstrap presentation and scope integration in `VeneerForm` and `VeneerTable`;
  - persistence, domain policy, and navigation in the application.

  A submit event never acknowledges a saved record.

- **E2.** When a needed change is environment-agnostic, make it in the owning package's core first, then bind it in that package's browser face, then adopt it in Veneer.
- **E3.** Give each drag population one ordering owner, either the DOM engine or an application model. Commit the accepted order before reporting success, restoring focus, or announcing. Prove the refusal, cancellation, keyboard, and single-pointer paths.
- **E4.** Choose an addition by the complete user task it serves. Build a research-ranked component without a page consumer only when the user schedules it.

## Showcase (H)

- **H1.** Build the showcase as a Bootstrap workbench, judged by independent verdict lanes on captured evidence; `.orkestrel/veneer/plan.md` § Goal states the closing condition.
- **H2.** Author the showcase from these alone: Bootstrap registry classes, Veneer registry classes, the markers in `UNDECLARED_CLASS_NAMES`, and Bootstrap Icons tokens. Load no application stylesheet, write no `style` attribute, and hook script and tests to `data-*` attributes.
- **H3.** When those classes cannot express a need, compose the nearest stock answer and record the need in `.orkestrel/veneer/gaps.md`. Never patch it with application CSS.
- **H4.** Add a library class, token, or engine only through a concrete showcase use. Prove it, register it in `src/core/constants.ts`, and document it in `guides/veneer.md`, as the consistency rules list.
- **H5.** Give every library addition a reference section in its group of `GROUPS` in `app/browser/constants.ts`, so Contents and Go to find it and the journeys and captures reach it.
- **H6.** Make every control on an example or page do what its name says through a Veneer engine, Form, Table, or application policy, or state on the page that it is sample content. Leave out any control that would be inert.
- **H7.** Judge every example and page at the 390 phone width and the 1280 desktop width, the `light-390`, `dark-390`, `light-1280`, and `dark-1280` variants that `configs/app/vite.journey.config.ts` declares, and at every width its page test iterates, such as 320, 360, 390, and 440 in `tests/app/browser/Mail.test.ts`. Keep toolbars and action bars coherent at each width.
- **H8.** Fit tests and journeys to the design, never the design to the tests, and keep each replaced claim at least as strong as the one it replaces.
- **H9.** Keep every status sentence visible: quiet secondary text, a badge, or an alert where a failure needs one. Show Copy's result on its button alone, and keep the visually hidden output as its accessible announcement.
- **H10.** Gate every button-triggered destructive action with the two-press Confirm, and state the consequence in its feedback region. Admit a receipt with Undo where the action reverses, and a dialog only where the confirmation must say more than a button can; admit no other confirmation dialog.
- **H11.** Place each destination by the first matching rule, in this order:
  1. keep each recreated Bootstrap page in its Bootstrap group, under its Bootstrap title;
  2. group additions that share a task no Bootstrap page owns and one Veneer mechanism; place that family after the Bootstrap group it most resembles, as `search-selection` follows `forms`;
  3. keep an added utility class in the stock utility section it extends; place a separate class, state, treatment, or engine section directly after its Bootstrap parent;
  4. give a missing one-property utility family its own section in `utilities`, and a browser capability that extends no Bootstrap page a section in `platform`;
  5. put compositions with persistence, navigation, or domain policy in Examples or Pages; give a visual effect with no baseline task no destination.

  When parents compete, follow the page whose class the markup requires; prefer a Veneer family when the specimens compose with its members. Treat a family of one as an extension. Resolve remaining doubt by the Bootstrap reader's task and record the reason in guide § Reference destinations. Keep Bootstrap's relative sidebar order; put extensions directly after their parent in build-on order. Place an independent section after the Bootstrap pages in a task-ordered group, or in its alphabetical slot in an alphabetical group. Order a Veneer group by dependencies, then alphabetically among peers.

## Verification (V)

- **V1.** Run tests by the ladder in scaffold `AGENTS.md` § Work loop, narrowest first and failing fast, and run a whole project or suite only where the brief names it; W5 bounds the processes. Run journeys through `journey <selector>` and captures through `capture <selector>`, naming the narrowest selector the change touches, and run `test:journey` or a selector of `all` only where a chunk names it. The `journey` and `capture` commands arrive with S3 and their package scripts with S7. After S3, `journey <selector> --case <exact full name>` is the one-case form; until then, run one journey case through its Vitest project with `-t`.
- **V2.** Capture by scope (`reference`, `examples`, `pages`, `shell`) and by part, and recapture only the states a change touches, with their variants. Capture `light-390` first and inspect it before running `dark-390`, `light-1280`, and `dark-1280` together in one process, under scaffold `.agents/skills/enterprise-bootstrap/references/responsive-layout.md` § Prove the result. Regenerate the whole matrix only where a chunk of `.orkestrel/veneer/plan.md` § Sequence names it.
- **V3.** Count every captured frame stale when a shared product source changes: anything under `src/`, `app/browser/constants.ts`, `app/browser/factories.ts`, or `app/browser/Showcase.ts`.
- **V4.** Judge a portfolio assembled from several runs only when the capture manifest and the amendment to scaffold `.agents/skills/orkestrel-journey/references/captures.md` admit it, and only when every judged frame is current.
- **V5.** Keep the hidden-Tab-stop refusal of `traverseFocus` in `tests/setupBrowser.ts`, and do not move it into `@orkestrel/test`.
- **V6.** Move a general test helper into `@orkestrel/test` and delete its Veneer copy. Keep a Veneer-shaped reader in `tests/setup*.ts`.
- **V7.** Claim only the evidence you hold: name implementation, local proof, rendered acceptance, physical-device evidence, and registry reproduction as different claims.
- **V8.** Run the reference capture as one case per section. Fall back from a section run to a group run only after the user rules on the measured boot cost of one full variant.

## Documentation (D)

- **D1.** Write this file, the other files of `.orkestrel/veneer/`, the skill, and every brief as instructions for an agent, under scaffold `.claude/rules/writing.md` § Instruction files and § Substitutions.
- **D2.** Put each statement in its one home:
  - product behavior and anatomy in `guides/veneer.md`, under its parity gate;
  - composition craft in `skills/enterprise-veneer/`;
  - code and process law in scaffold;
  - standing directives and consistency rules in `.orkestrel/veneer/tenets.md`;
  - the plan, the open decisions, and the deferred triggers in `.orkestrel/veneer/plan.md`;
  - the routing ledger in `.orkestrel/veneer/ledger.md`;
  - designs in `.orkestrel/veneer/designs/`;
  - research in `.orkestrel/veneer/research/`;
  - library gaps in `.orkestrel/veneer/gaps.md`;
  - set-aside ideas in `.orkestrel/veneer/ideas.md`;
  - the folder map, the read order, and the id law in `.orkestrel/veneer/README.md`;
  - a decision or a measurement in its commit message;
  - versions in `package.json`.
- **D3.** Write no installed version, gate total, capture count, or dated history in this file or in the skill. Read versions from `package.json` and history from git. This rule does not govern `.orkestrel/veneer/plan.md`, `.orkestrel/veneer/ledger.md`, `.orkestrel/veneer/ideas.md`, or `.orkestrel/veneer/gaps.md`. The Bootstrap version in § Product and the date of a user ruling are the exceptions.
- **D4.** Keep a library gap's number for life. Move a closed gap to `.orkestrel/veneer/gaps.md` § Closed under its number, and give a gap you record the next unused number.

## Consistency rules

- **`token`.** When you add, rename, or remove a `--vn-*` property, also add or adjust its leaf in the `TOKEN_NAMES.veneer` registry in `src/core/constants.ts` under the key law (the group prefix, then the hyphen segments, with a terminal `base` adding nothing); declare it in its place (a global token in `src/styles/_tokens.scss`; a paint token through `src/styles/_variants.scss` and `src/styles/_defaults.scss` on `:where(:root)` in the `theme` layer; a host token on its host selector; a `-color` token only from a `modifiers` variant class); and write its row in the guide section that owns its partial. Enforced: `tests/src/styles/index.test.ts` and `tests/src/core/index.test.ts`; the guide row is UNENFORCED.
- **`paint`.** When you add a `btn`, `form`, or `table` paint token, also update the paint-token total in `tests/src/styles/index.test.ts`; retune it in `src/styles/themes/_one-half.scss` under its contrast bar; update the derived fixture `tests/fixtures/styles/one-half.json` and add its bar row; list it in guide § Component paint; and, after gap 56 closes, give it Bootstrap's value in the default pack's maps. Enforced: `tests/src/styles/themes/index.test.ts`; the default maps are UNENFORCED until gap 56 closes.
- **`pin`.** When the Bootstrap pin moves, first repair and prove the record writers, which are the writers of `tests/fixtures/bootstrap/oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`; no script in the tree writes any of them, and commit `19fdc5b` names the last writer set. Then also regenerate `TOKEN_NAMES.bootstrap`, `CLASS_NAMES.bootstrap`, and the fixtures under `tests/fixtures/bootstrap/`, the engine fixture `engine.json` included, and update the Bootstrap version that § Product names. Enforced: `tests/src/bootstrap/index.test.ts`, `tests/conformance.test.ts`, and `tests/app/browser/constants.test.ts`.
- **`class`.** When the `./styles` sheet reacts to a class you add or rename, also add its leaf to `CLASS_NAMES.veneer` in `src/core/constants.ts` under the category law; route it in the `OWNERSHIP` table in `app/browser/constants.ts` to a live reference specimen; show it in that section's markup; and list it in the guide's class table for its family. Enforced: `tests/src/styles/index.test.ts`, `tests/app/browser/constants.test.ts`, `tests/app/browser/sections/integration.test.ts`, and the `drag-KEY` and base `svh-KEY` tables in `tests/guides.test.ts`; the responsive `svh-BREAKPOINT-KEY` and `overflow-BREAKPOINT-VALUE` tables and the other family tables are UNENFORCED until S6.
- **`partial`.** When you add, rename, or remove a partial under `src/styles/elements/`, `components/`, `surfaces/`, `composables/`, `modifiers/`, or `utilities/`, also load it from its folder's `_index.scss`; add its row to the partial inventory in guide § Styles sheet; and add its one-block layer case under `tests/src/styles/`. Enforced: the per-partial layer cases; the inventory row is UNENFORCED until S6.
- **`marker`.** When an engine reads or writes a class no sheet declares, also add it to `UNDECLARED_CLASS_NAMES` in `src/browser/constants.ts`, never to `CLASS_NAMES`; admit it in the census cases; and name it in the census sentences of guide § Showcase and § Class coverage. Enforced: `tests/app/browser/integration.test.ts`, `tests/app/browser/factories.test.ts`, and `tests/app/browser/sections/integration.test.ts`; the guide sentences are UNENFORCED.
- **`attribute`.** When an engine writes a highlight name or a `data-vn-*` attribute that a sheet selects, also keep highlight paint in `composables`; place attribute-selected rules in the layer that owns their geometry or paint, keeping the surface and composable boundary; and add each name to `HIGHLIGHT_NAMES` or `ATTRIBUTE_NAMES` in `src/core/constants.ts` and read it through the constant in the engine. Enforced: highlight parity by `tests/src/styles/index.test.ts` and `tests/src/core/index.test.ts`; attribute registration and engine constant use are UNENFORCED until S6.
- **`layers`.** When you add a sheet or a layer, also open every published sheet with the same order statement; write only the layers the face owns; and keep class names disjoint across faces that share a layer. Enforced: `tests/integration.test.ts`, `tests/src/styles/index.test.ts`, and `tests/src/bootstrap/index.test.ts`.
- **`fidelity`.** When you change `src/bootstrap`, also keep the links that guide § Bootstrap sheet names (the drop-in link, where the drop-in compile is byte-equal to `bootstrap.css` after one Sass round trip; the authored-compile link, between the authored Sass compile and the built sheet; and the priority-sequence link, for whole-sheet priority sequences after one Sass pass); record any `!important` declaration kept inside the layer as a row of guide § Departures, with its proof; and move any value, selector, or context change to `src/styles`. Enforced: `tests/conformance.test.ts`, `tests/src/bootstrap/index.test.ts`, and `tests/integration.test.ts`.
- **`boundary`.** When a styles partial needs Bootstrap data, also load `src/bootstrap/_maps.scss` by relative load, add missing data there as CSS-free data, and name the partial and the maps it reads in guide § Styles sheet. Enforced: `tests/conformance.test.ts`; the guide sentence is UNENFORCED.
- **`pack`.** When you add a pack or a pack value, also emit it through the `retune` mixin and load it from `src/styles/themes/index.scss`, or document it as an optional import; declare complete light and dark maps; hold every bar; register the showcase choice in the `PACKS` list in `app/browser/constants.ts`; and document it in guide § Theme packs. Enforced: `tests/src/styles/themes/index.test.ts`; the complete default maps are UNENFORCED until gap 56 closes.
- **`focus`.** When you change focus paint in any sheet or pack, also apply P5. Enforced: `tests/src/styles/themes/index.test.ts`, `tests/src/styles/modifiers/contrast.test.ts`, and the heavy-ring case of `tests/app/browser/Showcase.test.ts`.
- **`prose`.** When you change a behavior, class, or layout the guide describes, also rewrite the guide sentence in the same change; where a behavior claim has no proof, add the executed assertion that scaffold `.claude/rules/documentation.md` § Parity describes. Enforced: case-title resolution by `tests/guides.test.ts`; semantic agreement needs the corresponding executed behavior assertion and review, and otherwise is UNENFORCED.
- **`export`.** When you add, rename, or remove an export of `src/core/index.ts`, `src/browser/index.ts`, or `src/vue/index.ts`, also write its TSDoc and its guide § Surface row, plus § Methods for an interface; keep the Summary equal to the doc block; and update every consumer in the same change. Enforced: `tests/guides.test.ts` and `tests/distribution.test.ts`.
- **`engine`.** When you add a Veneer engine, deliver it whole: the class file per R3, with its declarations in the root kind files; a `create…Plugin` factory in `src/browser/plugins.ts`; the barrel export and a mirrored test; a guide § Native surfaces subsection; a `guides/README.md` concept row; its partials and registry leaves (the `class`, `partial`, and `attribute` rules); a reference section in the `SECTIONS` and `GROUPS` registries in `app/browser/constants.ts` (H5); keyboard, pointer, touch, and refusal journeys; and its capture states (the `state` rule). Add a Vue twin only in S18. Enforced: the `export` rule for exports; `tests/app/browser/main.test.ts` for the Bootstrap plugins; `tests/distribution.test.ts`, `tests/conformance.test.ts`, and `tests/config.test.ts` for face isolation; native-engine showcase presence is UNENFORCED.
- **`departure`.** When you change a browser option, command, event, or Bootstrap-family behavior, also update its public type map, its markup precedence, its plugin route, its reference table, its oracle transcript, and its row of guide § Engine departures where the family departs from the oracle of the pinned Bootstrap. Enforced: the family proofs through `readDepartures` in `tests/setup.ts`, read in both directions.
- **`ownership`.** When a form or table behavior changes, also place it by E1, and acknowledge only accepted persistence. Enforced: `tests/src/browser/VeneerForm.test.ts`, `tests/src/browser/VeneerTable.test.ts`, `tests/src/browser/VeneerResizer.test.ts`, and the Settings, Documents, Prices, and Records tests in `tests/app/browser/`.
- **`upstream`.** When an installed `@orkestrel` package supplies a mechanism that a Veneer bridge or a local helper emulates, also adopt the package mechanism; delete the bridge, as gap 37b names; and close or rewrite its gap. Enforced: `tests/src/browser/VeneerCombobox.test.ts` and `tests/app/browser/Mail.test.ts`; helper duplicates are UNENFORCED, and scaffold `AGENTS.md` and V6 govern them.
- **`destructive`.** When you add a button-triggered destructive action, also gate it as H10 states. Enforced: `tests/src/browser/VeneerConfirm.test.ts` and the Board, Settings, Files, Records, Mail, Accounts, and Prices tests in `tests/app/browser/`.
- **`drag`.** When Drag, Intake, Splitter, or Resizer anatomy or projections change, also update the attribute registries, the public options, the styles, the restoration behavior, the examples, and the guide together. Enforced: `tests/src/browser/VeneerDrag.test.ts`, `tests/src/browser/VeneerIntake.test.ts`, `tests/src/browser/VeneerSplitter.test.ts`, `tests/src/browser/VeneerResizer.test.ts`, `tests/app/browser/Board.test.ts`, and `tests/app/browser/Files.test.ts`.
- **`stock`.** When you author showcase markup, also apply H2. Enforced: `tests/app/browser/factories.test.ts`, `tests/app/browser/integration.test.ts`, and `tests/app/browser/Prices.test.ts`.
- **`state`.** When you add, move, or remove a capture state, also register it in the `STATES` list in `tests/app/browser/integration.test.ts`; place it one time, through one helper, in the case its name describes (page arrivals in their destination-owned arrival cases, section ids in the reference cases); declare it in that case's `meta.states`; and add its row to guide § Capture portfolio. Enforced: `tests/app/browser/integration.test.ts` and the installed `createPortfolio().place` from `@orkestrel/test/browser`, which refuses an unregistered state and a second placement and which `placeShowcaseCapture` in `tests/setupBrowser.ts` calls; the `meta.states` declaration through `buildCaseOptions` in `tests/setupBrowser.ts`, the per-case check of observed placements against declarations, and the closing proof's one declaring case per state. The guide row: `requireCaptureParity` in `tests/setup.ts`, proved over literal destinations in `tests/setup.test.ts` and against the live guide and both registries in `tmp/probes/stale.test.ts` until S7 installs the engine.
- **`placement`.** When a case places a state, also run it in a journey variant that `configs/app/vite.journey.config.ts` declares; an auxiliary portfolio declares its output variants separately and proves its mapping from the journey variant. Enforced: `tests/app/browser/integration.test.ts`, whose registration refuses an undeclared table variant, whose closing proof refuses a registered state that no case declares, and whose per-case check holds the Files `files-reading` frame to its `<theme>-320` output variant.
- **`dependencies`.** When you change a dependency, also change `package.json` and the lockfile through one install; never consume a locally copied artifact; and, where the guide must name a range, write it as the manifest declares it. Enforced: `npm ci` integrity; the prose is UNENFORCED.
- **`pages`.** When a commit changes `src/` or `app/` for a release, also rebuild both showcase pages as R6 states. Enforced: `prepublishOnly` in `package.json`, at publish only; otherwise UNENFORCED.
- **`typecheck`.** When you add or change a check script, also run `tsc` for a TypeScript-only scope and `vue-tsc` only where `.vue` files sit. Enforced: UNENFORCED until S6, which repairs `check:app:browser`, the `package.json` script that runs `vue-tsc` on a TypeScript-only scope.
- **`tagline`.** When you change the guide tagline, also change the `README.md` pitch to match. Enforced: `tests/guides.test.ts`.
- **`gap`.** When you record, close, or renumber a gap, also apply D4, then update every citation that a case-insensitive search for `gaps? \d+`, and for each later number in a list, finds across `.orkestrel/veneer/`, `guides/`, `skills/`, `src/`, `app/`, and `tests/`. Enforced: UNENFORCED.
- **`relocation`.** When you rename or move an engine class, also update its R3 home, the mirrored test path, and the guide links. Enforced: `tests/guides.test.ts` for links and `test:policy` for mirrors.
- **`provenance`.** When you change a consumed test capability or a dependency pin, also prove that a clean registry install supplies the imported capability and the registered command. Enforced: UNENFORCED until S6.
- **`destinations`.** When you add or move a destination, also update its owning group, its fragment, the Contents and Go to projections, Previous and Next, its provenance, its journey scope, and its capture identity, each derived from the registry. Enforced in part: `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts` for the registry and navigation; the scope and capture identity are enforced by `tests/setupBrowser.test.ts` (capture namespaces and source attribution) and the registry and manifest proofs in `tmp/probes/stale.test.ts`.
- **`recipes`.** When you change a guide contract that an `enterprise-veneer` recipe uses, also correct the recipe, without copying the product specification into the skill. Enforced: UNENFORCED.
- **`integrity`.** When you change a scoped-capture input or output, also update the source digest, the selected population, the per-variant records, the manifest, the stale classification, and the verdict preflight. Enforced: `tmp/probes/stale.test.ts` and `tmp/probes/journey.test.ts` through the `probe` project, until S7 moves the engine and its proofs into scaffold; `.orkestrel/veneer/designs/captures.md` holds the mechanism.
- **`settling`.** When you change capture settling or framing, also update the helper contract, the held-pointer exceptions, the journey placements, and the skill's settling statement in `skills/enterprise-veneer/references/workbench.md` § Run the variants and the portfolio. Enforced: `tests/setupBrowser.test.ts` for the helper; the skill statement is UNENFORCED.

## Naming

- Name a group for its subject and a section for the documented thing.
- Derive each section id from its title in kebab case, drop articles and "and", and qualify an id only to avoid a collision; keep the accepted Bootstrap names and ids in the tree.
- Keep the CSS classes `tags`, `tags-input`, and `chip`, the source folders, `VeneerForm`, `VeneerTable`, the verb engines, `level`, the `.vn.` event convention, and every Bootstrap name.
- Export everything, by the user's ruling of 2026-10-20: reach every composed collaborator through a readonly getter typed as its interface; give every reusable Sass module an explicit package route; declare no top-level TypeScript declaration module-local; and leave parent-owned cleanup unchanged. `.orkestrel/veneer/designs/exports.md` holds the getter semantics, the Sass route form, and the proof obligations.
