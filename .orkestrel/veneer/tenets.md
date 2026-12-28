# Tenets

Standing directives for the Veneer campaign. `.orkestrel/veneer/README.md` holds the id law: cite a tenet by its bare id and a consistency rule by its backticked word.

## Product

- Recreate Bootstrap 5.3.8's CSS byte for byte and run Bootstrap's interaction contracts on Veneer's own engine; add styles, theme packs, and engines only for tasks Bootstrap leaves open.
- Publish the faces that the export map in `package.json` declares.
- Demonstrate every addition in the browser showcase: its working examples, its Harborline pages, and the complete Bootstrap reference.

## Work (W)

- **W1.** Before acting, read the scaffold contract, `.agents/orchestration.md`, your harness's bridge where one exists, every rule whose paths match your files, and the skill your task names, resolved as Veneer's `AGENTS.md` directs. When one of them conflicts with this file, follow the scaffold file and report the conflict.
- **W2.** Shape every brief by scaffold `.agents/templates/brief.md`, and name in it the scaffold files W1 lists, `.orkestrel/veneer/README.md` § Read order, and the open chunk the unit serves. Name as law in every `planner` brief scaffold `AGENTS.md`, `.agents/orchestration.md`, the rules its rule map names, and the `enterprise-bootstrap` and `enterprise-veneer` skills, and have the `planner` check each ruling against them (the user's standing ruling of 2026-11-17).
- **W3.** Route every lane by scaffold `.agents/orchestration.md` § Engines, § Roles, and § Routing, and name it in this folder by its role.
- **W4.** Launch every lane as scaffold `.agents/skills/orkestrel-parallel/SKILL.md` § Keep lanes visible directs, by the user's ruling of 2026-10-19.
- **W5.** Run independent units in parallel within scaffold `.agents/skills/orkestrel-parallel/SKILL.md` § Bound the host, with a lane bound of three, by the user's ruling of 2026-10-19. Give each unit the cheapest role its judgment load admits, and trade no quality for speed or usage.
- **W6.** Work on `main` in this checkout, so `npm run dev` there shows the work. Leave each step uncommitted for the user's review, then commit and push on acceptance, and commit the accepted state before a writing dispatch (scaffold `.agents/orchestration.md` § Parallelism). Hold every write to `main` while an evidence run (a journey, capture, or gate run whose result you cite) reads it. Use no worktree or Veneer copy for a sequential step; for parallel writers, follow scaffold's worktree rules.
- **W7.** Commit and publish only work this session verified and owns. Leave another session's files, branches, and checkpoints as they are.
- **W8.** Carry a scaffold change in the scaffold repository under its own law: commit only the change the user authorized, on `main`, and never on another session's branch.
- **W9.** Keep Veneer material out of the scaffold repository.
- **W10.** When the work needs a change in scaffold or another `@orkestrel` package, carry it as a unit in that repository, release it, and re-pin here. Never stall the Veneer work for it, and never work around it in Veneer. Release through scaffold's `orkestrel-publish` skill, which owns the login and approval steps. Never reuse a spent one-time code, and run every post-publish install with `npm_config_prefer_online=true`.
- **W11.** Put foundation work first, within each sitting and across chunks: engine contracts, lifecycle and ownership, types, accessibility, Bootstrap fidelity, test and harness reliability, and documentation parity. Complete the foundation list before a feature addition. Record every idea set aside in `.orkestrel/veneer/ideas.md` with its reason and its reopen trigger, retaining existing deferred items and their triggers; never leave an idea only in a session or an untracked file.
- **W12.** Run only the tests your change touches, and leave the tree-wide gates to the Orchestrator, who runs them one time through `verifier`.
- **W13.** Edit text only with the harness's file-editing tools, never through a shell text substitution; scaffold `.agents/platforms/` owns each host shell's quirks.
- **W14.** Delete a unit's scratch files as scaffold `.agents/orchestration.md` § Cleanup directs, only after its findings live in a tracked home. An output directory returns when the tool that writes it runs: the journey cases write the journey's output directory, and `@orkestrel/capture` writes its states directory.

## Repository (R)

- **R1.** Keep the published faces and their sources:
  - `.` from `src/core`;
  - `./browser` from `src/browser`;
  - `./bootstrap` and `./bootstrap/scss` from `src/bootstrap`;
  - `./styles`, `./styles/scss`, `./styles/themes`, and `./styles/themes/scss` from `src/styles`;
  - `./NAME` and `./NAME/scss` from `src/NAME` for each optional theme: `./onehalf` and `./highcontrast`.

  Read the export map in `package.json`; it also declares the Sass module routes that § Naming requires.

- **R2.** Keep `src/core` to names and errors: the token, class, highlight, and attribute registries in `constants.ts`, never values; their types in `types.ts`; the `VeneerError` class and its `isVeneerError` guard in `errors.ts`.
- **R3.** Put each Bootstrap component class and its Bootstrap-specific support class in `src/browser/bootstrap/`, and every other engine as one class file at the `src/browser` root.
  - Keep every centralized declaration, a Bootstrap class's included, in its root kind file: `types.ts`, `constants.ts`, `helpers.ts`, `validators.ts`, `parsers.ts`, `factories.ts`, and `plugins.ts` at the `src/browser` root; `types.ts`, `constants.ts`, and `errors.ts` at the `src/core` root. Scaffold `.claude/rules/architecture.md` owns the kind-file list.
  - Add no kind file and no barrel under `src/browser/bootstrap/`.
  - Keep `src/browser/index.ts` the one browser barrel.
  - Mirror these paths under `tests/src/browser/`.
- **R4.** Keep the `enterprise-veneer` skill at `skills/enterprise-veneer/` in this repository. It is not a scaffold canon skill.
- **R5.** Keep `@orkestrel/workspace` an application development dependency, composed in `app/browser/Documents.ts`. Publish no Workspace engine.
- **R6.** Rebuild `showcase/browser.html` with `build:showcase`, and commit it with every push, by the user's ruling of 2026-10-27, so the user can open the current pages from the hosted repository. Never edit them by hand.
- **R7.** Keep the tracked documentation to `README.md`, `ROADMAP.md` (a pointer to `.orkestrel/veneer/`), `guides/`, the skill, and the files of `.orkestrel/veneer/`. Add no other root narrative file, and dissolve one into its owners by scaffold `.agents/skills/orkestrel-debrief/references/retention.md` § The orientation check.

## Bootstrap (B)

- **B1.** Where Bootstrap covers a task, keep its markup, classes, `data-bs-*` attributes, events, and mechanics.
  - Never replace a covered family with another element, API, or native mechanism: no native `dialog`; no top-layer tooltip, popover, or toast; no alternate `select`; no intrinsic collapse; no rewritten carousel.
  - Build Veneer behavior only where Bootstrap has none.
  - Give an engine that replaces a Bootstrap plugin Bootstrap's own word, spelling, shape, default, and value for every option, method, getter, event, and `data-bs-*` attribute that Bootstrap 5.3.8 documents. Bootstrap's word outranks scaffold `.claude/rules/names.md` there.
  - Shape an addition to such an engine after its nearest Bootstrap sibling.
  - Name a `Veneer*` engine by scaffold's rules alone, and take Bootstrap's word where it does what a Bootstrap engine does.
- **B2.** Run Bootstrap's interaction contracts on the `./browser` engine. Never load Bootstrap's JavaScript at runtime, and import the `bootstrap` package only from tests and setup.
- **B3.** Declare runtime dependencies from `@orkestrel/*` alone. Keep `bootstrap` a pinned development dependency.
- **B4.** Paint every addition in Bootstrap's own conventions, with no decorative effect. Refine any treatment that reads flashy, and review components Bootstrap does not ship first.
- **B5.** Keep Tailwind and every utility framework other than Bootstrap out of the package and the showcase.
- **B6.** Build Veneer's own engines for interactions Bootstrap lacks, drag and drop first. Take ideas from prior art, never its inferred page shell, its alternate Bootstrap mechanics, or its markup.
- **B7.** Use Bootstrap's responsive `offcanvas-lg` panel for a sidebar, and add no aside engine.
- **B8.** Ship no right-to-left sheet.

## Paint (P)

- **P1.** Keep `src/bootstrap` a byte-for-byte recreation of Bootstrap. Write no value, selector, or context departure there, and put every addition in `src/styles`.
- **P2.** Keep `src/styles` Veneer's own layer. Record additions against the Bootstrap pin, never copy the Bootstrap cascade, and load nothing from `src/bootstrap` but `_maps.scss`.
- **P3.** Keep the default pack on Bootstrap's values. Land a contrast repair as an opt-in Veneer class, in the One Half pack, or in the `highcontrast` pack. Publish each pack as a face of its own, and bundle none into `./styles`, by the user's ruling of 2026-12-27.
- **P4.** Give an element a default only where the element alone decides the treatment.
  - Keep the default on that element, and never compound it onto nested elements.
  - Leave table cells and rows, input groups, floating labels, and validation layouts to explicit Bootstrap classes.
  - A coinciding element behaves the same with or without its component class.
- **P5.** Draw every focus mark from the pack's ring tokens, a focused field under validation in its state color at the pack's ring width, and let the browser's own outline show on no element but a picker's popup and the parts of a media element's own controls. (The user's rulings of 2026-10-15 and 2026-11-25; the Orchestrator's ruling of 2026-12-25 on the validated field.)
  - `./styles` draws the floor in the `reset` layer. An element that matches `:focus-visible` and that no later layer rings takes an outline of `--bs-focus-ring-width` in `--bs-focus-ring-color`, half inside its edge and half outside. A menu, list, or tree item and a Bootstrap row draw the whole ring inside, and an active row draws it in white, where a contextual active row keeps the floor's. A date, time, month, or week field's picker button takes the ring's width and color, and an option of a list-box `select` its color.
  - An element that script focuses and Tab never reaches, and that is no control, no widget, and no item a person drags, draws no ring.
  - The default pack keeps Bootstrap's values: the 0.25rem halo at 0.25 of the primary, each button's own halo, the toggler's own ring, and the field's focus border.
  - One Half draws one 0.125rem opaque ring in its own blue on every control but a validated field, the primary fill in light and the scheme's blue in dark, with the field's focus border in that blue, and holds it at 3:1 on the body, tertiary, and secondary surfaces.
  - The `highcontrast` pack draws one 0.125rem opaque ring in its own blue on every control but a validated field, `#2266dd` in light and `#88aaff` in dark, with the field's focus border in that blue, and holds it at 3:1 on the body, tertiary, secondary, and page surfaces and against black.
  - Outside those Bootstrap values of the default pack, ship no class and no pack value that draws a black, near-black, or emphasis-colored ring. Prove forced-color focus with system colors.
- **P6.** Ship Bootstrap's solid active treatment as the only selection paint, as `nav-pills`, tabs, `list-group-item.active`, and `dropdown-item.active` draw it. Ship no tinted selection and no edge mark. A checked item among many is no current item: it keeps its control's check and can take `border-primary bg-primary-subtle`, as the selected Board card in `app/browser/Board.ts` does, ruled on 2026-12-24 from garage's choice tiles (`.orkestrel/veneer/plan.md` § State).
- **P7.** Ship no decorative scroll effect, and keep a scroll region plain. One animation that the scroll drives is admitted, because it states a quantity: the line that fills as an article passes (the user's ruling of 2026-12-27). Deliberate desktop windows are exempt from `lg`, under these rules:
  - Narrower than `lg`, a layout scroll region inside the page scroll is a defect, and windows and panes take their natural height.
  - From `lg`, a deliberate window holds its height with `svh-lg-KEY` and scrolls its panes.
  - At every width, a scroll region inside another scroll region other than the page is a defect: one scroller per pane.
  - A scroll host that an engine's contract requires scrolls at every width, at a bounded height, and holds no scroll region. The Log tail keeps `overflow-auto svh-25`.
  - A specimen whose subject is the scroll region keeps it at every width: a week strip over its days, a feed that loads more, a list that draws its rows as they come into view, a results panel, and a cap. A page that takes the pattern writes the `lg` form.
  - The Scrollspy regions keep `overflow-y-lg-auto svh-lg-25`, because that engine observes the viewport where the region does not scroll.
- **P8.** Expose customization through CSS custom properties, and judge every treatment by the rendered browser result.
- **P9.** Keep color mode and theme pack independent choices, and declare complete light and dark maps in every pack. The One Half and `highcontrast` packs declare both under the same names, and the default pack declares Bootstrap's value for every one of those names.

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
- **E5.** Resolve every option leaf in one order: engine default, then the scope plugin option (`createVeneerXPlugin(options)`), then the host markup (`data-vn-*`, or `data-bs-config` then `data-bs-*` for the Bootstrap family), then the per-instance option (`createVeneerX(element, options)`), the last source winning. A plugin's `create` lays the host's markup leaves over its own record before it constructs, and the constructor keeps default, then markup, then options. A factory call that passes options on a host a plugin already built rebuilds it from the defaults, the host markup, and the factory's own options, and the scope plugin's options do not carry over; a bare factory call returns that instance unchanged (the planner's ruling of 2026-11-11). A nested record merges per leaf. Read markup numbers through the shared strict parser in HTML's valid floating-point grammar. A presence attribute only turns a leaf on.

## Showcase (H)

- **H1.** Build the showcase as a Bootstrap workbench, judged on its rendered pages: the Orchestrator's look at each changed page, the release sweep of every destination, and the subjective lane of the release `orkestrel-falsify` round. `.orkestrel/veneer/plan.md` § Goal states the closing condition.
- **H2.** Author the showcase from these alone: Bootstrap registry classes, Veneer registry classes, the markers in `UNDECLARED_CLASS_NAMES`, and Bootstrap Icons tokens. Load no application stylesheet, write no `style` attribute and no script-written style, and hook script and tests to `data-*` attributes. Engine writes, such as Splitter's size and the palette's `display`, are the only inline styles. The user's standing ruling of 2026-11-17 governs: the app writes no inline style and no custom style, and `skills/enterprise-veneer/SKILL.md` § Styling law applies it.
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

- **H12.** Before you build an idea from a draft or from another library, write the one sentence of the job that it does for the reader of the page that would hold it, and name the part that does that job at present. Build only when no part does, or when the idea replaces that part. Compose it from a recipe of a reference section with Harborline data, and take nothing of the source's name, order, sentences, or markup.
- **H13.** Write no line in an example or a page that repeats a job of Veneer, by the user's ruling of 2026-12-27. Keep a line only when it holds the data, the words, or the rule of that page. When Veneer lacks the job, add it to Veneer and use it there.

## Verification (V)

- **V1.** Run tests by the ladder in scaffold `AGENTS.md` § Work loop, narrowest first and failing fast, and run a whole project or suite only where the brief names it; W5 bounds the processes. Run journeys through `journey <selector>` and captures through `capture <selector>`, naming the narrowest selector the change touches, and run `test:journey` or a selector of `all` only where a chunk names it. `journey <selector> --case <exact full name>` is the one-case form.
- **V2.** Capture by scope (`reference`, `examples`, `pages`, `shell`) and by part, and recapture only the states a change touches, with their variants. Capture `light-390` first and inspect it before running `dark-390`, `light-1280`, and `dark-1280` together in one process, under scaffold `.agents/skills/enterprise-bootstrap/references/responsive-layout.md` § Prove the result. Regenerate the whole matrix only where a chunk of `.orkestrel/veneer/plan.md` § Sequence names it.
- **V3.** Count every captured frame stale when a shared product source changes: anything under `src/`, `app/browser/constants.ts`, `app/browser/factories.ts`, or `app/browser/Showcase.ts`.
- **V4.** Judge a portfolio assembled from several runs only when every judged frame is current in the capture manifest (scaffold `.agents/skills/orkestrel-journey/references/captures.md` § Hygiene).
- **V5.** Keep the hidden-Tab-stop refusal of `traverseFocus` in `tests/setupBrowser.ts`, and do not move it into `@orkestrel/test`.
- **V6.** Move a general test helper into `@orkestrel/test` and delete its Veneer copy. Keep a Veneer-shaped reader in `tests/setup*.ts`.
- **V7.** Claim only the evidence you hold: name implementation, local proof, rendered acceptance, physical-device evidence, and registry reproduction as different claims.
- **V8.** Run the reference capture as one case per section. Fall back from a section run to a group run only after the user rules on the measured boot cost of one full variant.

## Documentation (D)

- **D1.** Write this file, the other files of `.orkestrel/veneer/`, the skill, and every brief as instructions for an agent, under scaffold `.claude/rules/writing.md` § Instruction files and § Substitutions.
- **D2.** Put each statement in its one home:
  - product behavior and anatomy in `guides/veneer.md`, under its parity gate;
  - composition craft in `skills/enterprise-veneer/`, with one card for each engine: its host, parts, options, members, events, and codes as an index that `tests/guides.test.ts` and `tests/distribution.test.ts` hold to the registries, while the guide keeps every statement of behavior;
  - code and process law in scaffold;
  - standing directives and consistency rules in `.orkestrel/veneer/tenets.md`;
  - the plan, the open decisions, and the deferred triggers in `.orkestrel/veneer/plan.md`;
  - the ledger in `.orkestrel/veneer/ledger.md`;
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
- **`paint`.** When you add a `btn`, `form`, or `table` paint token, also update the paint-token total in `tests/src/styles/index.test.ts`; retune it in the two maps of `src/onehalf/_tokens.scss` and of `src/highcontrast/_tokens.scss`; update the derived fixtures `tests/fixtures/styles/onehalf.json` and `tests/fixtures/styles/highcontrast.json`, and add its bar row to `buildPackBars` in `tests/setupStyles.ts`; list it in guide § Component paint; and give it Bootstrap's value in the default pack's maps. Enforced: `tests/src/styles/themes/index.test.ts`, the default maps by its `declares Bootstrap's compiled mode values and the styles sheet's root defaults in the Default pack's light and dark maps, for every name One Half's maps declare` case, which reads each default paint value against the styles sheet's root default in light and dark.
- **`pin`.** When the Bootstrap pin moves, first repair and prove the record writers, which are the writers of `tests/fixtures/bootstrap/oracle.json`, `engine.json`, `pass.json`, `samples.json`, and `maps.json`; no script in the tree writes any of them, and commit `19fdc5b` names the last writer set. Then also regenerate `TOKEN_NAMES.bootstrap`, `CLASS_NAMES.bootstrap`, and the fixtures under `tests/fixtures/bootstrap/`, the engine fixture `engine.json` included, and update the Bootstrap version that § Product names. Enforced: `tests/src/bootstrap/index.test.ts`, `tests/conformance.test.ts`, and `tests/app/browser/constants.test.ts`.
- **`class`.** When the `./styles` sheet reacts to a class you add or rename, also add its leaf to `CLASS_NAMES.veneer` in `src/core/constants.ts` under the category law; route it in the `OWNERSHIP` table in `app/browser/constants.ts` to a live reference specimen; show it in that section's markup; and list it in the guide's class table for its family. Enforced: `tests/src/styles/index.test.ts`, `tests/app/browser/constants.test.ts`, `tests/app/browser/sections/integration.test.ts`, and the `drag-KEY`, base `svh-KEY`, responsive `svh-BREAKPOINT-KEY`, and `overflow-BREAKPOINT-VALUE` tables in `tests/guides.test.ts`; the other family tables are UNENFORCED.
- **`addition`.** When you add, change, or remove a `./styles` rule that names Bootstrap classes alone, also record it in guide § Additions with its admission, `token`, `state`, `motion`, `forced`, or `focus`, under the revised D-6 (`.orkestrel/veneer/plan.md` § State); every other changed look takes an opt-in class. Enforced: `tests/src/styles/index.test.ts`, the D-6 and D-7 cases, both ways over the built sheet. A rule keyed on an attribute other than the three ARIA states, an exclusion written on an ancestor, and a declaration after a nested rule are UNENFORCED (idea 278).
- **`partial`.** When you add, rename, or remove a partial under `src/styles/elements/`, `components/`, `surfaces/`, `composables/`, `modifiers/`, or `utilities/`, also load it from its folder's `_index.scss`; add its row to the partial inventory in guide § Styles sheet; and add its one-block layer case under `tests/src/styles/`. Enforced: the per-partial layer cases, and the inventory both ways by `tests/guides.test.ts`.
- **`marker`.** When an engine reads or writes a class no sheet declares, also add it to `UNDECLARED_CLASS_NAMES` in `src/browser/constants.ts`, never to `CLASS_NAMES`; admit it in the census cases; and name it in the census sentences of guide § Showcase and § Class coverage. Enforced: `tests/app/browser/integration.test.ts`, `tests/app/browser/factories.test.ts`, and `tests/app/browser/sections/integration.test.ts`; the guide sentences are UNENFORCED.
- **`attribute`.** When an engine writes a highlight name or a `data-vn-*` attribute that a sheet selects, also keep highlight paint in `composables`; place attribute-selected rules in the layer that owns their geometry or paint, keeping the surface and composable boundary; and add each name to `HIGHLIGHT_NAMES` or `ATTRIBUTE_NAMES` in `src/core/constants.ts` and read it through the constant in the engine. Enforced: highlight parity by `tests/src/styles/index.test.ts` and `tests/src/core/index.test.ts`; registration and constant use of every name an engine writes and the sheet selects by `tests/src/styles/index.test.ts`.
- **`layers`.** When you add a sheet or a layer, also open every published sheet with the same order statement; write only the layers the face owns; and keep class names disjoint across faces that share a layer. Enforced: `tests/integration.test.ts`, `tests/src/styles/index.test.ts`, and `tests/src/bootstrap/index.test.ts`.
- **`fidelity`.** When you change `src/bootstrap`, also keep the links that guide § Bootstrap sheet names (the drop-in link, where the drop-in compile is byte-equal to `bootstrap.css` after one Sass round trip; the authored-compile link, between the authored Sass compile and the built sheet; and the priority-sequence link, for whole-sheet priority sequences after one Sass pass); record any `!important` declaration kept inside the layer as a row of guide § Departures, with its proof; and move any value, selector, or context change to `src/styles`. Enforced: `tests/conformance.test.ts`, `tests/src/bootstrap/index.test.ts`, and `tests/integration.test.ts`.
- **`boundary`.** When a styles partial needs Bootstrap data, also load `src/bootstrap/_maps.scss` by relative load, add missing data there as CSS-free data, and name the partial and the maps it reads in guide § Styles sheet. Enforced: `tests/conformance.test.ts`; the guide sentence is UNENFORCED.
- **`pack`.** When you add a pack or a pack value, also build it as a face of its own with its own export, and load it from no other sheet; declare complete light and dark maps of literal values; hold every bar; register the showcase choice in the `PACKS` list in `app/browser/constants.ts`; and document it in guide § Theme packs. Enforced: `tests/src/onehalf/index.test.ts` for the bars of One Half, `tests/src/highcontrast/index.test.ts` for the bars and the key set of the `highcontrast` pack, and `tests/src/styles/themes/index.test.ts`, the complete default maps by its `ships the shared order with only pack scopes, token declarations, and no fabricated defaults` case, which holds each pack's light and dark names equal and the default pack's names equal to One Half's, its `declares Bootstrap's compiled mode values and the styles sheet's root defaults in the Default pack's light and dark maps, for every name One Half's maps declare` case, and its `resolves every name One Half's maps declare to Bootstrap's value in Default light and dark frames inside a One Half %s page` case.
- **`focus`.** When you change focus paint in any sheet or pack, also apply P5: read every ring from `--bs-focus-ring-width`, `--bs-focus-ring-color`, `--bs-focus-ring-opacity`, or a paint token; hold the ring bars of each pack; and plant any new kind of focus target in the floor case. Enforced: `tests/src/styles/reset.test.ts`, `tests/src/styles/themes/index.test.ts`, `tests/src/styles/modifiers/contrast.test.ts`, and the two focus sweeps of `tests/app/browser/Showcase.test.ts`, which fail on a browser outline, on the heavy ring, and in One Half on a near-black ring.
- **`prose`.** When you change a behavior, class, or layout the guide describes, also rewrite the guide sentence in the chunk's final pass, after the implementation settles; where a behavior claim has no proof, add the executed assertion that scaffold `.claude/rules/documentation.md` § Parity describes. Enforced: case-title resolution by `tests/guides.test.ts`; semantic agreement needs the corresponding executed behavior assertion and review, and otherwise is UNENFORCED.
- **`export`.** When you add, rename, or remove an export of `src/core/index.ts` or `src/browser/index.ts`, also write its TSDoc, with its `@example`, and its guide § Surface row, plus § Methods for an interface, in the chunk's final pass, keeping the Summary equal to the doc block; update every consumer in the same change. Enforced: `tests/guides.test.ts` and `tests/distribution.test.ts`.
- **`engine`.** When you add a Veneer engine, deliver it whole: the class file per R3, with its declarations in the root kind files; a `create…Plugin` factory in `src/browser/plugins.ts`; the barrel export and a mirrored test; a guide § Native surfaces subsection; a `guides/README.md` concept row; its partials and registry leaves (the `class`, `partial`, and `attribute` rules); a reference section in the `SECTIONS` and `GROUPS` registries in `app/browser/constants.ts` (H5); keyboard, pointer, touch, and refusal journeys; and its capture states (the `state` rule). Enforced: the `export` rule for exports; `tests/app/browser/main.test.ts` for the Bootstrap plugins; `tests/distribution.test.ts`, `tests/conformance.test.ts`, and `tests/config.test.ts` for face isolation; native-engine showcase presence is UNENFORCED.
- **`departure`.** When you change a browser option, command, event, or Bootstrap-family behavior, also update its public type map, its markup precedence, its plugin route, its reference table, its oracle transcript, and its row of guide § Engine departures where the family departs from the oracle of the pinned Bootstrap. Enforced: the family proofs through `readDepartures` in `tests/setup.ts`, read in both directions.
- **`ownership`.** When a form or table behavior changes, also place it by E1, and acknowledge only accepted persistence. Enforced: `tests/src/browser/VeneerForm.test.ts`, `tests/src/browser/VeneerTable.test.ts`, `tests/src/browser/VeneerResizer.test.ts`, and the Settings, Documents, Prices, and Records tests in `tests/app/browser/`.
- **`upstream`.** When an installed `@orkestrel` package supplies a mechanism that a Veneer bridge or a local helper emulates, also adopt the package mechanism; delete the bridge, as gap 37b names; and close or rewrite its gap. Enforced: `tests/src/browser/VeneerCombobox.test.ts` and `tests/app/browser/Mail.test.ts`; helper duplicates are UNENFORCED, and scaffold `AGENTS.md` and V6 govern them.
- **`destructive`.** When you add a button-triggered destructive action, also gate it as H10 states. Enforced: `tests/src/browser/VeneerConfirm.test.ts` and the Board, Settings, Files, Records, Mail, Accounts, and Prices tests in `tests/app/browser/`.
- **`drag`.** When Drag, Intake, Splitter, or Resizer anatomy or projections change, also update the attribute registries, the public options, the styles, the restoration behavior, the examples, and the guide together. Enforced: `tests/src/browser/VeneerDrag.test.ts`, `tests/src/browser/VeneerIntake.test.ts`, `tests/src/browser/VeneerSplitter.test.ts`, `tests/src/browser/VeneerResizer.test.ts`, `tests/app/browser/Board.test.ts`, and `tests/app/browser/Files.test.ts`.
- **`stock`.** When you author showcase markup, also apply H2. Enforced: `tests/app/browser/factories.test.ts`, `tests/app/browser/integration.test.ts`, and `tests/app/browser/Prices.test.ts`.
- **`state`.** When you add, move, or remove a capture state, also register it in the `STATES` list in `tests/app/browser/integration.test.ts`; place it one time, through one helper, in the case its name describes (page arrivals in their destination-owned arrival cases, section ids in the reference cases); declare it in that case's `meta.states`; and add its row to guide § Capture portfolio. Enforced: `tests/app/browser/integration.test.ts` and the installed `createPortfolio().place` from `@orkestrel/test/browser`, which refuses an unregistered state and a second placement and which `placeShowcaseCapture` in `tests/setupBrowser.ts` calls; the `meta.states` declaration through `@orkestrel/capture`'s `buildCaptureTest` under the rules `buildCaptureRules` in `tests/setupBrowser.ts` builds from Veneer's registry, the per-case check of observed placements against declarations, and the closing proof's one declaring case per state. The guide row: `requireCaptureParity` in `tests/setup.ts`, proved over literal destinations in `tests/setup.test.ts`; `npm run parity` (`tests/fixtures/parity.ts`) compares the live guide with the published registry, its spawn case in `tests/setup.test.ts`; the run is by hand, and `npm test` does not run it, so a skipped run is UNENFORCED.
- **`placement`.** When a case places a state, also run it in a journey variant that `configs/app/vite.journey.config.ts` declares; an auxiliary portfolio declares its output variants separately and proves its mapping from the journey variant. Enforced: `tests/app/browser/integration.test.ts`, whose registration refuses an undeclared table variant, whose closing proof refuses a registered state that no case declares, and whose per-case check holds the Files `files-reading` frame to its `<theme>-320` output variant.
- **`dependencies`.** When you change a dependency, also change `package.json` and the lockfile through one install; never consume a locally copied artifact; and, where the guide must name a range, write it as the manifest declares it. Enforced: `npm ci` integrity; the prose is UNENFORCED.
- **`pages`.** Before every push, also rebuild the browser showcase page and commit it, as R6 states. Enforced: `prepublishOnly` in `package.json`, at publish only; the push rebuild is UNENFORCED.
- **`typecheck`.** When you add or change a check script, run `tsc` for each selected TypeScript-only scope. Enforced: `tests/config.test.ts` and `npm run check`.
- **`tagline`.** When you change the guide tagline, also change the `README.md` pitch to match. Enforced: `tests/guides.test.ts`.
- **`gap`.** When you record, close, or renumber a gap, also apply D4, then update every citation that a case-insensitive search for `gaps? \d+`, and for each later number in a list, finds across `.orkestrel/veneer/`, `guides/`, `skills/`, `src/`, `app/`, and `tests/`. Enforced: UNENFORCED.
- **`relocation`.** When you rename or move an engine class, also update its R3 home, the mirrored test path, and the guide links. Enforced: `tests/guides.test.ts` for links and `test:policy` for mirrors.
- **`provenance`.** When you change a consumed test capability or a dependency pin, also prove that a clean registry install supplies the imported capability and the registered command. Enforced: the `registry provenance` cases in `tests/distribution.test.ts`, which run in `test:distribution` and in `prepublishOnly`'s release gate under `--mode release`, with their readers proved in `tests/setupServer.test.ts`.
- **`destinations`.** When you add or move a destination, also update its owning group, its fragment, the Contents and Go to projections, Previous and Next, its provenance, its journey scope, and its capture identity, each derived from the registry. Enforced in part: `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts` for the registry and navigation; the scope and capture identity are enforced by `tests/setupBrowser.test.ts` (capture namespaces and source attribution) and the installed `stale` and `preflight` commands and `tests/setup.test.ts`.
- **`recipes`.** When you change a name, an option, a member, an event, a code, or a rule that a card or a section of `skills/enterprise-veneer/` states, also correct the skill, without copying the product specification into it. Enforced: the `skill` cases of `tests/guides.test.ts` and `tests/distribution.test.ts` for names, shapes, and fences; the rules are UNENFORCED.
- **`integrity`.** When you change a scoped-capture input or output, also update the source digest, the selected population, the per-variant records, the manifest, the stale classification, and the verdict preflight. Enforced: the installed `@orkestrel/capture` commands and `tests/setup.test.ts`. The mechanism is described in `@orkestrel/capture`'s guide, and `.orkestrel/veneer/designs/captures.md` holds the Veneer taxonomy.
- **`settling`.** When you change capture settling or framing, also update the helper contract, the held-pointer exceptions, the journey placements, and the settling statement in `guides/veneer.md` § Capture portfolio. Enforced: `tests/setupBrowser.test.ts` for the helper; the guide statement is UNENFORCED.

## Naming

- Name a group for its subject and a section for the documented thing.
- Derive each section id from its title in kebab case, drop articles and "and", and qualify an id only to avoid a collision; keep the accepted Bootstrap names and ids in the tree.
- Keep the CSS classes `tags`, `tags-input`, and `chip`, the source folders, `VeneerForm`, `VeneerTable`, the verb engines, `level`, the `.vn.` event convention, and every Bootstrap name.
- Export everything, by the user's ruling of 2026-10-20: reach every composed collaborator through a readonly getter typed as its interface; give every reusable Sass module an explicit package route; declare no top-level TypeScript declaration module-local; and leave parent-owned cleanup unchanged. `.orkestrel/veneer/designs/exports.md` holds the getter semantics, the Sass route form, and the proof obligations.

## Provenance

No commit or tracked file records the user's words for these standing items. Keep them standing, and confirm each with the user before resting a decision on it as the user's words:

- H10's dialog exception.
- The password toggle's accessible name, "Show password", which was the agent's choice after the user ruled against spelling the toggle out.
- Three showcase wants: bars aligned to the grid, `autocomplete` on every input, and `text-decoration-none` on glyph-only link buttons.
- The quoted "black ring" and "horrible" reactions behind P5.
