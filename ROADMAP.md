# Roadmap

Plan of record for `@orkestrel/veneer`. Read it after `AGENTS.md` and before any edit. Each chunk of § Sequence reaches green before the next opens.

## Read first

Load in this order:

1. Veneer `AGENTS.md` and the scaffold files it names.
2. This file's § Tenets and § Consistency rules.
3. The `guides/veneer.md` section for the surface you change.
4. `skills/enterprise-veneer/SKILL.md` before you compose any interface, and its `references/workbench.md` for the shell, windows, and pages.
5. `.orkestrel/veneer/plan.md` for the live campaign.
6. The open chunk of § Sequence that your work belongs to.

Put each kind of truth in its home:

| Kind of truth                    | Home                        |
| -------------------------------- | --------------------------- |
| Product behavior and anatomy     | `guides/veneer.md`          |
| Composition craft                | `skills/enterprise-veneer/` |
| Directives, pairings, plan, gaps | `ROADMAP.md`                |
| Code and process law             | scaffold                    |
| Live campaign state              | `.orkestrel/veneer/`        |
| Decisions and measurements       | commit messages             |
| Versions                         | `package.json`              |

- When a chunk closes, remove it from § Sequence. Its evidence lives in the commit that closed it.
- Never recreate a root narrative file that this plan dissolved. Route each statement by the preceding table.

## Product

- Recreate Bootstrap 5.3.8's CSS byte for byte, run Bootstrap's interaction contracts on Veneer's own engine, and add styles, theme packs, and engines only for tasks Bootstrap leaves open.
- Publish the `.`, `./browser`, `./bootstrap`, `./styles`, `./styles/themes`, and `./vue` faces.
- Demonstrate every addition in the browser showcase: its working examples, its Harborline pages, and the complete Bootstrap reference.

## Tenets

### Work and orchestration

- **W1.** Before acting, read the scaffold contract, `.agents/orchestration.md`, the Claude bridge, every rule whose paths match your files, and the skill your task names, resolved as Veneer's `AGENTS.md` directs, and follow them strictly. When one of them conflicts with this file, follow the scaffold file and report the conflict.
- **W2.** Name in every brief, Grok's included, the scaffold files W1 lists and this file's § Tenets and § Consistency rules, by path.
- **W3.** Implement only on Claude roles: `builder` on Sonnet for a closed shape, and `opus` where API shape, naming, or voice decides. Give Grok read-only lanes only.
- **W4.** Route every lane by `.agents/orchestration.md` § Engines, § Roles, and § Routing. Hold the objective and adversarial lanes on GPT-6 Astra through `analyst`, and never put Grok in Astra's place.
- **W5.** Run independent units in parallel, give each unit the cheapest role its judgment load admits, and trade no quality for speed or usage.
- **W6.** Land finished work on `main` in the main checkout, so `npm run dev` there shows it. Follow scaffold’s worktree placement and ownership rules for parallel writers. After its work is on `main`, remove the worktree and delete its branch.
- **W7.** Commit and publish only work this session verified and owns. Leave another session's files, branches, and checkpoints as they are.
- **W8.** In the scaffold checkout:
  - coordinate through its `PARALLEL.md`;
  - keep the checkout on `main` unless `PARALLEL.md` says otherwise;
  - never commit on another session's branch;
  - reconcile intervening `main` commits when you commit.
- **W9.** Keep Veneer material out of the scaffold repository.
- **W10.** When the work needs a change in scaffold or another `@orkestrel` package, carry it as a unit in that repository, release it, and re-pin here. Never stall the Veneer work for it, and never work around it in Veneer.

### Repository structure

- **R1.** Keep the published faces and their sources:
  - `.` from `src/core`;
  - `./browser` from `src/browser`;
  - `./bootstrap` and `./bootstrap/scss` from `src/bootstrap`;
  - `./styles`, `./styles/scss`, `./styles/themes`, and `./styles/themes/scss` from `src/styles`;
  - `./vue` from `src/vue`.

  Read the export map in `package.json`.

- **R2.** Keep `src/core` to names: the token, class, highlight, and attribute registries, never values.
- **R3.** Put each Bootstrap component class and its Bootstrap-specific support class in `src/browser/bootstrap/`, and every other engine as one class file at the `src/browser` root.
  - Keep every centralized declaration, a Bootstrap class's included, in the root `types.ts`, `constants.ts`, `helpers.ts`, `factories.ts`, or `plugins.ts`.
  - Keep `src/browser/index.ts` the one browser barrel.
  - Mirror these paths under `tests/src/browser/`.
- **R4.** Keep the `enterprise-veneer` skill at `skills/enterprise-veneer/` in this repository. It is not a scaffold canon skill while Veneer is unpublished.
- **R5.** Keep `@orkestrel/workspace` an application development dependency, composed in `app/browser/Documents.ts`. Publish no Workspace engine.
- **R6.** Rebuild `showcase/browser.html` and `showcase/vue.html` with `build:showcase` and `build:showcase:vue`. Never edit them by hand.
- **R7.** Keep the tracked documentation to `README.md`, `ROADMAP.md`, `guides/`, and the skill. Add no other root narrative file, and dissolve one into its owners by scaffold `orkestrel-debrief/references/retention.md` § The orientation check.

### Bootstrap fidelity and scope

- **B1.** Where Bootstrap 5.3.8 covers a task, keep its markup, classes, `data-bs-*` attributes, events, and mechanics.
  - Never replace a covered family with another element, API, or native mechanism: no native `dialog`; no top-layer tooltip, popover, or toast; no alternate `select`; no intrinsic collapse; no rewritten carousel.
  - Build Veneer behavior only where Bootstrap has none.
- **B2.** Run Bootstrap's interaction contracts on the `./browser` engine. Never load Bootstrap's JavaScript at runtime, and import the `bootstrap` package only from tests and setup.
- **B3.** Declare runtime dependencies from `@orkestrel/*` alone. Keep `bootstrap` a pinned development dependency, and keep Vue a development dependency until the Vue chunk declares it an optional peer that only `./vue` reads.
- **B4.** Paint every addition in Bootstrap's own conventions, at a professional enterprise standard, with no decorative effect. Refine any treatment that reads flashy, above all on components Bootstrap does not ship.
- **B5.** Keep Tailwind and every utility framework other than Bootstrap out of the package and the showcase.
- **B6.** Build Veneer's own engines for interactions Bootstrap lacks, in the manner of the Elements and Mailbox engines, drag and drop first. Take ideas from those projects, never their inferred page shell, their alternate Bootstrap mechanics, or their markup.
- **B7.** Use Bootstrap's responsive `offcanvas-lg` panel for a sidebar, and add no aside engine.
- **B8.** Ship no right-to-left sheet.

### Styles, tokens, and themes

- **S1.** Keep `src/bootstrap` a byte-for-byte recreation of Bootstrap 5.3.8. Write no value, selector, or context departure there, and put every addition in `src/styles`.
- **S2.** Keep `src/styles` Veneer's own layer. Record additions against the Bootstrap pin, never copy the Bootstrap cascade, and load nothing from `src/bootstrap` but `_maps.scss`.
- **S3.** Keep the default pack on Bootstrap's values. Land a contrast repair as an opt-in Veneer class or in the One Half pack.
- **S4.** Give an element a default only where the element alone decides the treatment.
  - Keep the default on that element, and never compound it onto nested elements.
  - Leave table cells and rows, input groups, floating labels, and validation layouts to explicit Bootstrap classes.
  - A coinciding element behaves the same with or without its component class.
- **S5.** Draw focus in every pack by Bootstrap's formula: the translucent ring over the pack's own primary, and a field's focus border. Ship no class and no pack value that draws a solid, dark, or contrast-stepped ring. Prove forced-color focus with system colors.
- **S6.** Ship Bootstrap's solid active treatment as the only selection paint, as `nav-pills`, tabs, `list-group-item.active`, and `dropdown-item.active` draw it. Ship no tinted selection and no edge mark.
- **S7.** Ship no decorative scroll effect, and keep a scroll region plain.
- **S8.** Expose customization through CSS custom properties, and judge every treatment by the rendered browser result.
- **S9.** Keep color mode and theme pack independent choices, and keep Bootstrap and One Half each complete in light and dark.

### Engines and packages

- **E1.** Keep:
  - form state in `@orkestrel/form` core and table state in `@orkestrel/table` core;
  - their DOM binding in each package's browser face;
  - Bootstrap presentation and scope integration in `VeneerForm` and `VeneerTable`;
  - persistence, domain policy, and navigation in the application.

  A submit event never acknowledges a saved record.

- **E2.** When a needed change is environment-agnostic, make it in the owning package's core first, then bind it in that package's browser face, then adopt it in Veneer.
- **E3.** Give each drag population one ordering owner, either the DOM engine or an application model. Commit the accepted order before reporting success, restoring focus, or announcing. Prove the refusal, cancellation, keyboard, and single-pointer paths.
- **E4.** Choose an addition by the complete user task it serves. Build a research-ranked component without a page consumer only when the user schedules it.

### Showcase

- **H1.** Make the showcase a professional Bootstrap workbench that clearly exceeds the Elements and Mailbox showcases.
- **H2.** Author the showcase from these alone: Bootstrap registry classes, Veneer registry classes, the markers in `UNDECLARED_CLASS_NAMES`, and Bootstrap Icons tokens. Load no application stylesheet, write no `style` attribute, and hook script and tests to `data-*` attributes.
- **H3.** When those classes cannot express a need, compose the nearest stock answer and record the need in § Library gaps. Never patch it with application CSS.
- **H4.** Add a library class, token, or engine only through a concrete showcase use. Prove it, register it in `src/core/constants.ts`, and document it in `guides/veneer.md`, as § Consistency rules lists.
- **H5.** Give every library addition a reference section in its `GROUPS` group, so Contents and Go to find it and the journeys and captures reach it.
- **H6.** Make every control on an example or page do what its name says through a Veneer engine, Form, Table, or application policy, or state on the page that it is sample content. Leave out any control that would be inert.
- **H7.** Judge every example and page at the declared phone widths as well as at desktop, and keep toolbars and action bars coherent at each width.
- **H8.** Fit tests and journeys to the design, never the design to the tests, and keep each replaced claim at least as strong as the one it replaces.
- **H9.** Keep every status sentence visible: quiet secondary text, a badge, or an alert where a failure needs one. Show Copy's result on its button alone, and keep the visually hidden output as its accessible announcement.
- **H10.** Gate every button-triggered destructive action with the two-press Confirm, state the consequence in its feedback region, and use no confirmation dialog for it.

### Tests and captures

- **T1.** Run tests by the ladder in scaffold `AGENTS.md` § Work loop, narrowest first and failing fast. Run one Vitest process at a time on this host, and run a whole project or suite only where the brief names it.
- **T2.** Capture by scope (`reference`, `examples`, `pages`, `shell`) and by part, and recapture only the states a change touches, with their variants. Regenerate the whole matrix only where § Sequence names it.
- **T3.** Count every captured frame stale when a shared product source changes: anything under `src/`, `app/browser/constants.ts`, `app/browser/factories.ts`, or `app/browser/Showcase.ts`.
- **T4.** Judge a portfolio assembled from several runs only after the capture manifest and the scaffold `captures.md` amendment land, and only when every judged frame is current. Until then, judge one whole-matrix run.
- **T5.** Keep the hidden-Tab-stop refusal of `traverseFocus` in `tests/setupBrowser.ts`, and do not move it into `@orkestrel/test`.
- **T6.** Move a general test helper into `@orkestrel/test` and delete its Veneer copy. Keep a Veneer-shaped reader in `tests/setup*.ts`.
- **T7.** Claim only the evidence you hold: name implementation, local proof, rendered acceptance, physical-device evidence, and registry reproduction as different claims.
- **T8.** Split the reference capture into one case per section, and measure each case's boot cost first. Bring the measurement to the user before any split by group.

### Documentation

- **D1.** Write `ROADMAP.md`, the skill, and every brief as instructions for an agent, under scaffold `writing.md` § Instruction files and § Substitutions.
- **D2.** Put each statement in its one home:
  - product behavior and anatomy in `guides/veneer.md`, under its parity gate;
  - composition craft in the `enterprise-veneer` skill;
  - standing directives, pairings, the plan, and library gaps here;
  - live campaign state in `.orkestrel/veneer/`;
  - a decision or a measurement in its commit message.
- **D3.** Write no installed version, gate total, capture count, or dated history in this file or in the skill. Read versions from `package.json` and history from git.
- **D4.** Keep a library gap's number for life. A closed gap moves to the closed index under its number, and a gap you record takes the next unused number.

## Consistency rules

Each rule names the test that enforces it, or `UNENFORCED`. "Chunk S2" names a § Sequence entry, and a bare label such as R3 or H2 names a tenet.

1. **Veneer token.** When you add, rename, or remove a `--vn-*` property, also:
   - add or adjust its leaf in `TOKEN_NAMES.veneer` in `src/core/constants.ts` under the key law: the group prefix, then the hyphen segments, with a terminal `base` adding nothing;
   - declare it in its place: a global token in `_tokens.scss`; a paint token through `_variants.scss` and `_defaults.scss` on `:where(:root)` in `theme`; a host token on its host selector; a `-color` token only from a `modifiers` variant class;
   - write its row in the guide section that owns its partial.

   Enforced: `tests/src/styles/index.test.ts` and `tests/src/core/index.test.ts`. The guide row is `UNENFORCED`.

2. **Paint token.** When you add a `btn`, `form`, or `table` paint token, also:
   - update the paint-token count in `tests/src/styles/index.test.ts`;
   - retune it in `src/styles/themes/_one-half.scss` under its contrast bar;
   - regenerate `tests/fixtures/styles/one-half.json` and add its bar row;
   - list it in guide § Component paint;
   - after gap 56 closes, give it Bootstrap's value in the Default maps.

   Enforced: `tests/src/styles/themes/index.test.ts`. The Default maps are `UNENFORCED` until gap 56 closes.

3. **Bootstrap pin.** When the Bootstrap pin moves, first repair and prove the record writers (§ Deferred work and triggers). Then also regenerate `TOKEN_NAMES.bootstrap`, `CLASS_NAMES.bootstrap`, and the fixtures under `tests/fixtures/bootstrap/`, the engine fixture `engine.json` included. Enforced: `tests/src/bootstrap/index.test.ts`, `tests/conformance.test.ts`, and `tests/app/browser/constants.test.ts`.
4. **Veneer class.** When the `./styles` sheet reacts to a class you add or rename, also:
   - add its leaf to `CLASS_NAMES.veneer` in `src/core/constants.ts` under the category law;
   - route it in `OWNERSHIP` in `app/browser/constants.ts` to a live reference specimen;
   - show it in that section's markup;
   - list it in the guide's class table for its family.

   Enforced: `tests/src/styles/index.test.ts`, `tests/app/browser/constants.test.ts`, `tests/app/browser/sections/integration.test.ts`, and the `drag-KEY` and base `svh-KEY` tables in `tests/guides.test.ts`. The responsive `svh-BREAKPOINT-KEY`, `overflow-BREAKPOINT-VALUE`, and other family tables are `UNENFORCED`; chunk S2 adds their proofs.

5. **Styles partial.** When you add, rename, or remove a partial under `src/styles/elements/`, `components/`, `surfaces/`, `composables/`, `modifiers/`, or `utilities/`, also:
   - load it from its folder's `_index.scss`;
   - add its row to the partial inventory in guide § Styles sheet;
   - add its one-block layer case under `tests/src/styles/`.

   Enforced: the per-partial layer cases. The inventory row is `UNENFORCED`; chunk S2 adds the proof.

6. **Engine marker.** When an engine reads or writes a class no sheet declares, also:
   - add it to `UNDECLARED_CLASS_NAMES` in `src/browser/constants.ts`, never to `CLASS_NAMES`;
   - admit it in the census cases;
   - name it in the census sentences of guide § Showcase and § Class coverage.

   Enforced: `tests/app/browser/integration.test.ts`, `tests/app/browser/factories.test.ts`, and `tests/app/browser/sections/integration.test.ts`. The guide sentences are `UNENFORCED`.

7. **Highlight or attribute.** When an engine writes a highlight name or a `data-vn-*` attribute that a sheet selects, also:
   - Keep highlight paint in `composables`; place attribute-selected rules in the layer owning their geometry or paint, preserving the surface/composable boundary.
   - Add each name to `HIGHLIGHT_NAMES` or `ATTRIBUTE_NAMES` in `src/core/constants.ts`, and read it through the constant in the engine.

   Highlight parity is enforced by `tests/src/styles/index.test.ts` and `tests/src/core/index.test.ts`. General attribute registration and engine constant use are `UNENFORCED`; chunk S2 adds their parity proof.

8. **Layers.** When you add a sheet or a layer, also:
   - open every published sheet with the same order statement;
   - write only the layers the face owns;
   - keep class names disjoint across faces that share a layer.

   Enforced: `tests/integration.test.ts`, `tests/src/styles/index.test.ts`, and `tests/src/bootstrap/index.test.ts`.

9. **Bootstrap byte fidelity.** When you change `src/bootstrap`, also:
   - keep link 1 (the drop-in compile byte-equal to `bootstrap.css` after one Sass round trip), link 2, and link 3;
   - record any `!important` declaration kept inside the layer as a row of guide § Departures, with its proof;
   - move any value, selector, or context change to `src/styles`.

   Enforced: `tests/conformance.test.ts`, `tests/src/bootstrap/index.test.ts`, and `tests/integration.test.ts`.

10. **Bootstrap boundary.** When a styles partial needs Bootstrap data, also load `src/bootstrap/_maps.scss` by relative load, add missing data there as CSS-free data, and name the partial and the maps it reads in guide § Styles sheet. Enforced: `tests/conformance.test.ts`. The guide sentence is `UNENFORCED`.
11. **Theme pack.** When you add a pack or a pack value, also:
    - emit it through `retune` and load it from `themes/index.scss`, or document it as an optional import;
    - declare complete light and dark maps;
    - hold every bar;
    - register the showcase choice in `PACKS` in `app/browser/constants.ts`;
    - document it in guide § Theme packs.

    Enforced: `tests/src/styles/themes/index.test.ts`. The complete Default maps are `UNENFORCED` until gap 56 closes.

12. **Focus.** When you change focus paint in any sheet or pack, also keep Bootstrap's ring formula over the pack's primary and the focus border, and prove forced-color focus with system colors. Enforced: `tests/src/styles/themes/index.test.ts`, `tests/src/styles/modifiers/contrast.test.ts`, and the heavy-ring case of `tests/app/browser/Showcase.test.ts`.
13. **Behavior prose.** When you change a behavior, class, or layout the guide describes, also rewrite the guide sentence in the same change. Where a behavior claim has no proof, add the executed assertion scaffold `documentation.md` § Parity names. Case-title resolution is enforced by `tests/guides.test.ts`; semantic agreement requires the corresponding executed behavior assertion and review. Otherwise `UNENFORCED`.
14. **Public export.** When you add, rename, or remove an export of `src/core/index.ts`, `src/browser/index.ts`, or `src/vue/index.ts`, also:
    - write its TSDoc and its guide § Surface row, plus § Methods for an interface;
    - keep the Summary equal to the doc block;
    - update every consumer in the same change.

    Enforced: `tests/guides.test.ts` and `tests/distribution.test.ts`.

15. **Engine.** When you add a Veneer engine, deliver it whole:
    - the class file per R3, with its declarations in the root kind files;
    - a `create…Plugin` factory in `src/browser/plugins.ts`;
    - the barrel export and a mirrored test;
    - a guide § Native surfaces subsection;
    - a `guides/README.md` concept row;
    - its partials and registry leaves (rules 4, 5, and 7);
    - a reference section in `SECTIONS` and `GROUPS` in `app/browser/constants.ts`;
    - keyboard, pointer, touch, and refusal journeys;
    - its capture states (rule 22).

    Add a Vue twin only in the Vue chunk. Enforced: rule 14 for exports; `tests/app/browser/main.test.ts` for the Bootstrap plugins; `tests/distribution.test.ts`, `tests/conformance.test.ts`, and `tests/config.test.ts` for face isolation. Native-engine showcase presence is `UNENFORCED`.

16. **Browser behavior and engine departure.** When you change a browser option, command, event, or Bootstrap-family behavior, also update its public type map, its markup precedence, its plugin route, its reference table, its oracle transcript, and its row of guide § Engine departures where the family departs from Bootstrap 5.3.8's oracle. Enforced: the family proofs through `readDepartures` in `tests/setup.ts`, read in both directions.
17. **Form and Table ownership.** When a form or table behavior changes, also place it by E1, and acknowledge only accepted persistence. Enforced: `tests/src/browser/VeneerForm.test.ts`, `tests/src/browser/VeneerTable.test.ts`, `tests/src/browser/Resizer.test.ts`, and the Settings, Documents, Prices, and Records application tests.
18. **Upstream adoption.** When an installed `@orkestrel` package supplies a mechanism that a Veneer bridge or a local helper emulates, also:
    - adopt the package mechanism;
    - delete the bridge, such as the Combobox render and focusout bridge in `src/browser/Combobox.ts`;
    - close or rewrite its gap.

    Enforced: `tests/src/browser/Combobox.test.ts` and `tests/app/browser/Mail.test.ts`. Helper duplicates are `UNENFORCED`; scaffold `AGENTS.md` and T6 govern them.

19. **Destructive action.** When you add a button-triggered destructive action, also gate it with Confirm, or offer Undo in a receipt where the action reverses, state the consequence in the status, and open no confirmation dialog for it (H10). Enforced: `tests/src/browser/Confirm.test.ts` and the Board, Settings, Files, Records, Mail, Accounts, and Prices tests.
20. **Drag and panes.** When Drag, Intake, Splitter, or Resizer anatomy or projections change, also update the attribute registries, the public options, the styles, the restoration behavior, the examples, and the guide together. Enforced: `tests/src/browser/Drag.test.ts`, `tests/src/browser/Intake.test.ts`, `tests/src/browser/Splitter.test.ts`, `tests/src/browser/Resizer.test.ts`, `tests/app/browser/Board.test.ts`, and `tests/app/browser/Files.test.ts`.
21. **Stock showcase.** When you author showcase markup, also apply H2. Enforced: `tests/app/browser/factories.test.ts`, `tests/app/browser/integration.test.ts`, and `tests/app/browser/Prices.test.ts`.
22. **Capture state.** When you add, move, or remove a capture state, also:
    - register it in `STATES` in `tests/app/browser/integration.test.ts`;
    - place it once, through one helper, in the case its name describes: page arrivals in shell geometry, section ids in the reference cases;
    - declare it in that case's `meta.states` after chunk S3;
    - add its row to guide § Capture portfolio.

    Enforced: `tests/app/browser/integration.test.ts` and the `placeShowcaseCapture` guard. The guide row is `UNENFORCED` until chunk S5 adds its proof.

23. **Journey placement.** When a case places a state, also name only a variant `configs/app/vite.journey.config.ts` declares. `UNENFORCED`; chunk S3 or S4 adds the refusal of an undeclared variant and of a required population placed nowhere.
24. **Dependencies.** When you change a dependency, also:
    - change `package.json` and the lockfile through one install;
    - never consume a locally copied artifact;
    - where the guide must name a range, write it as the manifest declares it.

    Enforced: `npm ci` integrity. The prose is `UNENFORCED`.

25. **Standalone pages.** When a commit changes `src/` or `app/` for a release, also rebuild both showcase pages. Enforced: `prepublishOnly` in `package.json`, at publish only. Otherwise `UNENFORCED`.
26. **Typecheck tools.** When you add or change a check script, also run `tsc` for a TypeScript-only scope and `vue-tsc` only where `.vue` files sit. `UNENFORCED`; `check:app:browser` in `package.json` runs `vue-tsc` on a TypeScript-only scope, and chunk S2 repairs it.
27. **Tagline.** When you change the guide tagline, also change the `README.md` pitch to match. Enforced: `tests/guides.test.ts`.
28. **Library gap.** When you record, close, or renumber a gap, also apply D4, then update every citation found by a case-insensitive search for `gaps? \d+` across `guides/`, `skills/`, `src/`, `app/`, and `tests/`. `UNENFORCED`.
29. **Engine relocation.** When you rename or move an engine class, also update its R3 home, the mirrored test path, and the guide links. Enforced: `tests/guides.test.ts` for links and `test:policy` for mirrors.
30. **Registry provenance.** When you change a consumed test capability or a dependency pin, also prove that a clean registry install supplies the imported capability and the registered command. `UNENFORCED`; chunk S2 adds the proof.
31. **Destinations.** When you add or move a destination, also update its owning group, its fragment, the Contents and Go to projections, Previous and Next, its provenance, its journey scope, and its capture identity, each derived from the registry. Enforced in part: `tests/app/browser/constants.test.ts` and `tests/app/browser/factories.test.ts` for the registry and navigation. The scope and capture identity are `UNENFORCED` until chunk S5.
32. **Recipes.** When you change a guide contract that an `enterprise-veneer` recipe uses, also correct the recipe, without copying the product specification into the skill. `UNENFORCED`.
33. **Scoped-capture integrity.** When you change a scoped-capture input or output, also update the source digest, the selected population, the per-variant records, the manifest, the stale classification, and the verdict preflight. `UNENFORCED` until chunk S5.
34. **Capture settling.** When you change capture settling or framing, also update the helper contract, the held-pointer exceptions, the journey placements, and the skill's settling statement. Enforced: `tests/setupBrowser.test.ts` for the helper. The skill statement is `UNENFORCED`.

## Open decisions

Act on none of these until the user rules. Keep each interim behavior until then.

1. **Nested scroll.** Options: a scroll region nested inside another is a defect below `lg` only, with deliberate desktop windows; or it is a defect at every width. Interim: apply the below-`lg` rule. Code state: Mail, Dispatch, Workspace, and Files hold `svh-lg-75`, Records and Prices `svh-lg-50`, Accounts `svh-md-50`, and the Scrollspy regions `overflow-y-lg-auto svh-lg-25`; the Log tail keeps `overflow-auto svh-25` at every width; desktop windows scroll their panes.
2. **The capture entry point.** Options: a dedicated capture command over the same journeys and portfolio contracts; or journey commands with capture on and no separate capture command. Interim: keep journey-based capture under `CAPTURE=1`. Chunk S7 waits on this ruling.
3. **The selected Board card's paint under tenet S6.** Options: Bootstrap's solid active fill; or `border-primary bg-primary-subtle` kept as an explicit Board exception. Interim: keep `border-primary bg-primary-subtle`, as built.
4. **Prices' required marking.** Options: `(required)` in each required header, as built; or one sentence that states the requirement once beside the table. Interim: keep the header marks and the control names that read them.

## Sequence

Each chunk names its exit and the evidence that closes it. Reach green on a chunk before the next opens.

### S1. Veneer adoption and the helpers merge

Until the helpers adoption lands, run no install on `main`: the installed `@orkestrel/test` is a local chooser build that a registry install of the old pin replaces, and the journey configuration needs the chooser.

- Exit:
  - `package.json` pins scaffold `^0.0.102` and `@orkestrel/test` `^0.0.27`, installed from the registry in one install, with `node_modules/.vite` cleared;
  - `chooseFiles` is registered once in `configs/commands.ts`, and `scaffold audit` reports that file aligned;
  - the helpers lane is merged into `main`, and its worktree and branch are removed;
  - gaps 34, 39c, 47, 58, and 68b are re-read against the installed release and closed only as far as it supplies them; for 68b the local guard in `placeShowcaseCapture` retires and the journey's disabled-output proof is rewritten;
  - the provenance paragraph of guide § Journey families states the registry install;
  - the hidden-Tab refusal stays local (T5);
  - the test repository's local `main` is realigned to `origin/main` on the user's word.
- Evidence: `npm ls @orkestrel/test` shows registry integrity; a clean registry install in a disposable checkout boots the journey configuration and passes the chooser, helper, and capture-off duplicate-placement proofs; `test:config`; the `chooseFiles` journey case; `test:journey` light-1280 and dark-390 in one process; the tree-wide gates by `verifier` on `main`.
- Obtain the fleet re-pin evidence from the campaign ledger; do not repeat that work.

### S2. Enforcement and guide drift

- Exit:
  - `tests/guides.test.ts` proves the guide § Styles sheet partial inventory both ways (rule 5) and the responsive `svh-BREAKPOINT-KEY` and `overflow-BREAKPOINT-VALUE` tables (rule 4), each red under a planted omission;
  - add the parity proof for attribute registration and engine constant use (rule 7), and repair Resizer's literal `data-vn-resizing` in `src/browser/Resizer.ts:394`, selected at `src/styles/surfaces/_resizer.scss:22`, which has no `ATTRIBUTE_NAMES` leaf;
  - a heading-boundary proof reads the rendered `h1` population of every destination, with the outer task heading, the Dispatch and Accounts page headers, and the Typography display-heading figure as named exceptions, beside a planted extra `h1`;
  - the registry provenance proof of rule 30 runs against a clean registry install;
  - each of these sites carries its guide sentence and an executed assertion together (rule 13): pending-button paint and its spinner width growth; Listbox anatomy on every presenting kind with the short-viewport exception; Mail recipients and receipts; the shell header's one row at the declared narrow widths; displayed dates beside the native date field;
  - the Focus management reference's removal-confirmation preview meets H10: its dialog takes a subject that destroys nothing, and it keeps its `returnFocus` fallback and `autofocus` demonstration;
  - `check:app:browser` runs `tsc` on its TypeScript-only scope (rule 26), fixed in scaffold where scaffold generates the script, then adopted here;
  - the workbench recipes for Settings' alert slot and Launch's quotes carousel match their guide contracts (rule 32);
  - the comment on the layer-ownership reader in `tests/setup.ts` points at guide § Composition in place of the roadmap;
  - each shipped behavior that holds no proof case yet is proven, then stated in the guide: the Tree reference list takes its card's width and stays in document flow with no nested scroller; the interface uses English and native select popups keep the operating system's presentation; no page calls the browser's `alert`, `confirm`, or `prompt`.
- Evidence: each proof's red count under its planted omission, then green; `npm run test:guides`; the touched projects.

### S3. Scoped captures Unit 1: selection and measurement

The design is `.orkestrel/veneer/scoped-captures.md` § Units; T8 governs over its timing threshold.

- Exit: a `pages:mail` selection runs exactly its population, scope membership derives from tags, an unknown scope is refused, and other scopes stay untouched; one full variant's per-case boot cost is measured and brought to the user (T8). Unit 1 or Unit 2 adds rule 23's refusals.
- Evidence: the unit's acceptance list and its measurements, recorded in its commit and not as a rule.

### S4. Scoped captures Unit 2: split cases

- Exit: J3 runs one case per section and the One Half sweep splits without weakening the full census or the family proof; a single section and a single page run alone; a full run proves the original population; each case's state declarations agree with its placements.
- Evidence: the unit's acceptance list.

### S5. Scoped captures Unit 3: integrity

- Exit: scope directories, per-variant records, the post-run manifest, source digests, and the stale classification land; a partial run validates exactly its selected union and claims no full acceptance; missing, duplicate, orphaned, unstamped, own-source-stale, and shared-source-stale controls fail; a shared product change stales every frame (T3); the capture-row proof of rule 22 lands.
- Evidence: the unit's acceptance list with each control red.

### S6. The whole-matrix capture and the re-verdict, once

- Exit:
  - one whole-matrix capture through the runner, every scope and the four declared variants in one process, from the S5 tree, preflighted, with contact sheets;
  - one re-verdict over `.orkestrel/veneer/reverdict-items.md`: design on `opus`, state truth on `analyst` (Astra), and inventory on `grok`; Prices' states take a design verdict of their own, line density included;
  - verdicts reconciled, each rejection carried as follow-up work, and no fix round inside the re-verdict.
- Evidence: the stamped manifest, the preflight output, the contact sheets, and the reconciliation entry in `.orkestrel/veneer/plan.md`. Read no portfolio older than the S5 tree. This closes the visual round's exit criterion.

### S7. Scoped captures Unit 4 in scaffold

Gated on open decision 2.

- Exit: through scaffold `PARALLEL.md` (W8), the `capture` and `stale` scripts land with their proofs, and the `captures.md` amendment admits an assembled portfolio only when every required frame is current; scaffold releases; Veneer's `capture` script runs the installed built twin, and Veneer's local capture instruments retire.
- Evidence: the scaffold release, the adopted pin, and Veneer's capture run on the twin.

### S8. Reconcile the open decision and identity ids, then audit each family

- Exit: D-1 to D-7, D-9, D-11, and I-1 to I-4 are located in the stage B verdict's W4 through scaffold history, and each has its claim, owner, status, and proof requirement; then each Bootstrap family is audited against Bootstrap 5.3.8's specification and guide § Engine departures. Do not reconstruct a decision from its id.
- Evidence: the reconciliation in the closing commit, and a failing-first proof for each departure the audit finds.

### S9 to S15. The styles phase proper

Close each gap with a failing-first proof, the full set of § Consistency rules its layers touch, and a move to the closed index. The user may reorder these chunks by the research ranking in `.orkestrel/veneer/research.md`.

- **S9.** Gap 56, then gap 55. Exit: a Default frame nested inside One Half resolves Bootstrap's complete paint in both modes, with omitted-value controls; the contrast opt-out has its class, an isolation proof, its guide contract, and its reference specimen.
- **S10.** Layout and reservation: gaps 1, 2, 5, 6, 10, 12, 27, and 30, in that order. Exit: each capability proven on its consumer before its workaround leaves; gap 2 closes only on a device reading; narrow flow stays natural.
- **S11.** Paint and environment: gaps 11, 18, 28, 31, 32, 41b, 57, and 60. Exit: each paint contract proven across Bootstrap and One Half, both modes, reached states, and the relevant media, opt-in under tenet S3; forced-color focus proven with system colors under tenet S5.
- **S12.** Surfaces: gaps 9, 13, 17, 25, 46, 49, and 52. Exit: each treatment proven on a real consumer with positive and boundary cases, with the Bootstrap recreation byte-equal.
- **S13.** Browser integration: gaps 35, 36, 37b, 44, 45, 50, 51, 53, and 54. Exit: public maps, types, plugin precedence, references, journeys, and engine departure rows updated per rule 16.
- **S14.** Form and table packages: gaps 61, 62, 65, 66, and 67 in their own repositories, released and re-pinned here (W10, E2); then gaps 63 and 64 in their presentation owners. Exit: each local workaround in Prices, Mail, and Settings removed only after the installed adoption preserves its behavior.
- **S15.** Capture and media: gaps 48 and 58, published in `@orkestrel/test` and adopted before Veneer claims them.

### S16. Platform evidence

- Exit: headed or device readings record gap 38's native validation-bubble anchor, the Tree's platform position and set-size announcements, operating-system drag, native chooser navigation and Cancel, real-device touch, and a physical virtual keyboard. Each interaction not performed stays unverified in guide § Journey families (T7).
- Evidence: the dated readings in the closing commit.

### S17. The Vue face

- Exit: the composables the browser ownership contract calls for are defined; Vue is declared an optional peer that only `./vue` reads, with `vue` and its subpaths admitted and `@vue/*` refused; a packed consumer under npm, pnpm strict, and Yarn Plug'n'Play proves mounting, updates, ownership, and teardown; `.` and `./browser` are proven without Vue. Add no composable without a consumer.
- Evidence: the distribution and Vue proofs.

### S18. The skill trials

- Exit: the release and field-evidence carriers in the scaffold campaign record are re-established before any pass is claimed; the frozen zero-failed-call criterion and the prior failures stand; a substantiated teaching change precedes the trial; one unaided trial runs with its next-use accounting. No tier has a retrospective pass.
- Evidence: the trial transcript and its accounting.

### S19. Veneer publication

- Exit: registry-served dependencies only; the release gates pass, distribution in `--mode release` included; `npm audit` is re-read and its state recorded; both showcase pages are rebuilt from the accepted inputs with verified stamps (rule 25); the release is prepared and verified before the user's one-time code is requested, through scaffold's release procedure; the served package and a clean consumer are verified.
- Evidence: the release commit and the served-package reading.

## Deferred work and triggers

- Before the next Bootstrap pin change, repair and prove the record writers (rule 3).
- When a sheet first needs nested selector resolution, add and prove it in that change.
- When you upgrade `vite-plugin-singlefile`, revalidate its `micromatch` override. Remove the override after scaffold's showcase policy proves and releases a supported replacement and Veneer adopts it.
- When scaffold releases, re-pin, run `repair`, and adopt.
- When an `@orkestrel` release supplies what a gap names, re-pin and close the gap (rule 18).
- In a later `@orkestrel/test` release than the one S1 adopts, the window the user designated 0.0.28, move `adoptSheet`, `SheetAdoption`, and `readLayerNames` into the package, prove their consumers, and delete the Veneer copies. Fold none of it into the chooser release.
- When a display-typography need appears with a consumer, open gap 15 and settle its API on rendered evidence.
- When the user authorizes a scope expansion, define the consumer and the acceptance contract before you build any of these: date and time picker grids, ratings, CSV export, a data-grid keyboard model, view transitions, computed outputs, and virtualization.

## Library gaps

Apply D4: keep each gap's number for life; a gap you record takes the next unused number.

### Open gaps

- **Gap 1: Sticky offset and anchor clearance.** Need: keyboard focus scrolling and native fragment scrolls land below the fixed banner, and sticky parts clear it without a fixed band. Wanted by: J3's upper-quarter heading arrival and `keeps the stuck table of contents below the banner at 1280`; the arrival proofs read the computed `scroll-padding-top`. Nearest stock: `fixed-top` over an `mt-5` body, `sticky-lg-top` with a `pt-lg-5` band, and the shell's scripted arrival offset; no stock class writes `scroll-padding-top`. Addition: a native module that writes `--vn-sticky-size` on the root from the banner's rendered height, a `composables/_sticky.scss` rule that sets `scroll-padding-top` from it, and a `sticky-below` class (`composables` and `modifiers`, the token in `_tokens.scss`).
- **Gap 2: Dynamic viewport height.** Need: a sticky rail or drawer exactly one visible viewport tall where a mobile toolbar changes the visible height. Wanted by: `fits the reference rail inside its padded viewport at $width × $height` and the 390 px drawer's last link on a device. Nearest stock: `vh-100`, the large viewport. Addition: `dvh-100` and `max-dvh-100` (`utilities`). No desktop proof tells the dynamic unit from `vh`.
- **Gap 5: Form feedback reservation.** Need: blur validation that does not move the actions after the fields. Wanted by: `keeps Save stationary through invalid email blur at %s`, the Accounts editor, the Launch contact dialog, and Sign in. Nearest stock: `invalid-feedback` in normal flow, with Settings' actions placed before its fields. Addition: a rule that reserves one line plus the feedback margin on a binding-marked feedback host, or a binding `reserve` option that marks it (`components`).
- **Gap 6: Line reservation for live status.** Need: a status whose length changes without moving the content after it. Wanted by: `keeps Records bulk-state geometry stable at %i` and `filters by name and owner, clears the empty result, and keeps natural status height at 390`. Nearest stock: an `invisible` sizer of the longest sentence under a `position-absolute` output, or the sizer and the output in one `level` grid cell, as Files holds them. Addition: `min-lh-1`, `min-lh-2`, and `min-lh-3` (`utilities`).
- **Gap 9: Empty drop target size and hint.** Need: an empty Board column that stays a comfortable target at narrow widths and shows its own hint. Wanted by: `commits a real pointer drag into an empty column` and `moves a selected Board group to an empty stage through trusted %s input`. Nearest stock: `py-5 border border-dashed rounded` on the empty list and a separate hint paragraph. Addition: `composables/_drag.scss` paints the empty host's `data-vn-empty` text, and the surface reads a `--vn-drag-empty` size (`composables`).
- **Gap 10: Resize utilities.** Need: a textarea whose geometry only its own Expand and Reduce change, where a design asks for that. Wanted by: `keeps long text, names, expansion, and navigation usable at %s` and `resolves native color schemes, resizable textareas, and empty targets in %s`. Nearest stock: none; Reboot's vertical resize stands. Addition: `resize-none` and `resize-y` (`utilities`).
- **Gap 11: Progress contrast in dark mode.** Need: a progress bar at 3:1 against its track in the dark mode. Wanted by: Dispatch's route performance, which pairs native progress with text and badges. Nearest stock: `progress-bar` and native `progress`, under 3:1 on the dark track; the paint partial routes `--bs-progress-bar-bg` through a value a pack can retune. Addition: an opt-in dark-mode rule that sets the bar from `--bs-primary-text-emphasis` (`components`).
- **Gap 12: Reading measure.** Need: prose bounded by a measure independent of the grid. Wanted by: the shell's leads and help paragraphs. Nearest stock: `col-lg-8` columns and `mw-100`. Addition: `mw-measure` at 66ch (`utilities`).
- **Gap 13: Overlay elevation.** Need: dialogs and drawers visibly above page cards. Wanted by: the capture review. Nearest stock: none on the component, because `$enable-shadows` is off and `shadow-lg` would be a utility on a component part. Addition: a rule that gives `.modal-content` and `.offcanvas` the large shadow token (`components`).
- **Gap 15: Display tracking.** Need: tighter tracking on display headings, for look alone. Wanted by: no proof; the Overview headline keeps Bootstrap's tracking. Nearest stock: none. Addition: `ls-tight` (`utilities`). Deferred until a consumer appears.
- **Gap 17: Carousel controls on body-colored slides.** Need: overlaid stock arrow icons and indicators that read on a slide in either mode. Wanted by: Launch's quotes carousel. Nearest stock: an adaptive testimonial card with neutral indicator bars and outline navigation buttons in normal flow. Addition: a `carousel-surface` class that sets the control icon filter and the indicator color from `--bs-emphasis-color` (`modifiers`).
- **Gap 18: Disabled control contrast.** Need: a disabled label that stays legible. Wanted by: the contrast population, which excludes disabled controls by this gap's number. Nearest stock: Bootstrap's disabled opacity, which drops labels under 4.5:1; WCAG exempts inactive controls. Addition: an opt-in rule that paints disabled controls with a full-opacity disabled ink and fill from paint tokens a pack can retune (`components`).
- **Gap 25: Intake rest boundary.** Need: a drop target that reads as one at rest, before a drag starts. Wanted by: the Files window. Nearest stock: the window's border, glyph, and copy. Addition: a rest-state dashed `--bs-border-color` outline on `[data-vn-intake]` in `composables/_intake.scss`, or a drop-zone skin (`composables`).
- **Gap 27: Responsive border sides.** Need: a rail border that exists only while the rail sits beside the editor. Wanted by: the Workspace window. Nearest stock: an `hr.d-lg-none` and `vr.d-none.d-lg-block` pair. Addition: `border-BREAKPOINT-SIDE` classes in `utilities/_borders.scss`, leaving the Bootstrap recreation stock (`utilities`).
- **Gap 28: Link buttons on tinted bars.** Need: a quiet text action at 4.5:1 on `bg-body-tertiary`. Wanted by: the Files pane bar's Reset and the contrast population. Nearest stock: `btn-link`, at the 4.5:1 bar with no margin on the tinted bar. Addition: an opt-in adaptive link tier for tinted surfaces, or a recorded rule that quiet buttons stay on `bg-body` (`components`).
- **Gap 30: `hidden` under a display utility.** Need: the `hidden` attribute hides an element that also carries a `d-*` utility. Wanted by: the Mail reader's tracking, attachment, and action rows and the Workspace editor wrappers. Nearest stock: a plain `div[hidden]` wrapper around the flex row, because `.d-flex`'s important display follows reboot's `[hidden]` rule at equal specificity. Addition: a `[hidden]` rule that outranks the display utilities, pinned by a resolved-style proof on `hidden.d-flex` (`elements`).
- **Gap 31: Blockquote footer in dark mode.** Need: a quote caption at 4.5:1 in the dark mode. Wanted by: the contrast population over quotes. Nearest stock: `blockquote-footer` on Bootstrap's stock `$gray-600`, under 4.5:1 on the dark body; the paint partial keeps Bootstrap's value. Addition: a recorded rule, or an opt-in reading of the footer from `--bs-secondary-color` (`components`).
- **Gap 32: Navbar ink token.** Need: a pack sets the navbar's 0.65-alpha emphasis ink directly. Wanted by: the Launch navbar under One Half. Nearest stock: the pack derives its emphasis color so that the 0.65-alpha ink clears 4.5:1. Addition: a navbar ink paint token in `components/_paint.scss` with its own bar row in the pack's derivation (`components`).
- **Gap 34: Accessibility-tree reader and touch tap.** Need: protocol-level accessibility-tree readings and a one-touch tap in browser proofs. Wanted by: the listbox and palette proofs and `picks with one touch tap at 390 while the field keeps focus`. Nearest stock: `readAXNode` and `tapTouch` in `tests/setupBrowser.ts`. Addition: both in `@orkestrel/test/browser`.
- **Gap 35: Cross-kind plugin context.** Need: a plugin that composes another kind, such as the palette's Modal, reaches the scope's registry. Wanted by: `createPalettePlugin`. Nearest stock: a document `Registry`, so the palette rather than the scope owns its modal. Addition: the engine hands a plugin's `create` the scope's registry or a cross-kind context (`src/browser`).
- **Gap 36: Listbox candidate exclusion.** Need: hide elements from a listbox's candidates without removing them. Wanted by: the palette's Recent group while the query is nonblank. Nearest stock: removing the recent copies from the DOM. Addition: a `Listbox` option that excludes elements from its candidates (`src/browser`).
- **Gap 37b: Combobox adoption of the presented-control contract.** Need: the Combobox over a bound select takes the Form binding's control-write signal and presenting target. Wanted by: `tests/src/browser/Combobox.test.ts`. Nearest stock: the `render.vn.form` reread and a dispatched `focusout` on the select in `src/browser/Combobox.ts`. Addition: adopt the installed `@orkestrel/form/browser` signal and target in `Combobox` and delete the bridge (`src/browser`, rule 18).
- **Gap 38: Validation focus on a presented select.** Need: native constraint validation focuses the visible field and anchors its bubble there. Wanted by: the Combobox's refused native submit. Nearest stock: the Combobox moves focus from the hidden select to its input; where the platform bubble shows is unestablished. Addition: none settled; record the bubble's anchor with a headed or device reading before choosing one.
- **Gap 39c: Journey wrapper on the scaffold override.** Need: the journey wrapper composes its capture directory, commands, and execution group through the root `appJourney` factory's `override` parameter. Wanted by: `configs/app/vite.journey.config.ts`. Nearest stock: the authored journey wrapper. Addition: adopt the released override in the wrapper (Veneer configuration).
- **Gap 41b: Text control and select rest boundary.** Need: the rest boundary of an ordinary `form-control` or `form-select` reads 3:1. Wanted by: the contrast population, which excludes it by this gap's number. Nearest stock: Bootstrap's `--bs-border-color`, under 3:1 in every look, or the `form-control-flush` modifier where a field opts in. Addition: an opt-in scope that draws that boundary in `--bs-secondary-color` (`modifiers`), chosen through a showcase use.
- **Gap 44: Grouped option inset in an engine-rendered listbox.** Need: a group label set apart from its options where the engine renders both. Wanted by: the guide's Combobox markup, whose optgroups render labels at their options' inset. Nearest stock: none for an author, because the Combobox engine writes each label's classes and each option's `dropdown-item`; the Go to palette meets the need in its own markup with `ps-5` options under `gap-3` labels. Addition: the engine writes the inset on an option inside a group (`src/browser`), chosen when a showcase specimen renders an optgroup.
- **Gap 45: Drawer-mode reading on `OffcanvasInterface`.** Need: know whether a responsive `offcanvas-lg` panel behaves as a drawer, to choose between `show()` and an inline reader. Wanted by: the Mail reader, whose controller decides it from the panel's computed position. Nearest stock: `getComputedStyle(panel).position === 'fixed'`, the test the Offcanvas engine's own resize listener uses. Addition: a readonly `modal` getter on `OffcanvasInterface` (`src/browser/bootstrap`).
- **Gap 46: Visible offcanvas header from `lg`.** Need: a responsive reader or sidebar keeps its title visible where `offcanvas-lg` is not a drawer. Wanted by: the Mail reader, which renders a second heading with `d-none d-lg-block` because `.offcanvas-lg` hides its `offcanvas-header` from `lg`. Nearest stock: that second, breakpoint-gated heading. Addition: an `offcanvas-header` rule in Veneer's styles that stays visible while the panel sits inline (`components`).
- **Gap 47: External file drag verb.** Need: a journey carries files from outside the page over a target and away again through trusted input. Wanted by: the Files journey's `files-over` state. Nearest stock: `sendFileDrag` in `tests/setupBrowser.ts`, over the browser protocol's `Input.dispatchDragEvent`; Chromium raises no `dragleave` for a protocol `dragCancel` alone, so the helper first moves the held drag outside the page. Addition: a role-and-name file drag verb in `@orkestrel/test/browser`.
- **Gap 48: A capture while an element is fullscreen.** Need: a frame of the page while the Fullscreen toggle's preview fills the screen. Wanted by: the held `fullscreen-toggle-on` state. Nearest stock: none; the fullscreen layout resizes the runner's tester pane to the window, and `stagePane` refuses a pane that does not render the frame's size. Addition: a fullscreen-aware frame in `@orkestrel/test/browser`, or a portfolio variant that accepts the runner's fullscreen layout.
- **Gap 49: A list of actionable rows.** Need: a labelled `list` of buttons whose open row reads `active`, with the list group's borders and radii. Wanted by: `lists the documents as one labelled group of buttons that press, and not as a navigation landmark`. Nearest stock: `div.list-group[role="group"]` holding `button.list-group-item-action[aria-pressed]`, because Bootstrap's sibling and edge rules stop matching once an `li` wraps each button. Addition: list-group rules for an `li` wrapper that carries the item (`components`).
- **Gap 50: Sortable boundary state.** Need: a command button that would move nothing, such as the Up of the first row, is disabled, and focus moves to the row's grip first. Wanted by: `disables each sortable move that has nowhere to go and hands focus to its grip, in the lists and across the parcel board`. Nearest stock: `syncCommands` in `app/browser/helpers.ts` after each `end.vn.drag` event. Addition: the Drag engine writes `disabled` on each command button it serves, through the group and selection it already reads (`src/browser`), together with Board's selection-aware edges.
- **Gap 51: Two navigations over one spied region.** Need: a list group and nav pills that both mark the section in view of one region. Wanted by: the Scrollspy reference. Nearest stock: one region per navigation, because a spy keys its links by hash, as Bootstrap's does. Addition: the Scrollspy engine marks every link in its target whose hash names the section, a recorded engine departure that `edges` follows (`src/browser/bootstrap`).
- **Gap 52: List height from markup.** Need: a suggestion field with a list shorter or taller than 16rem, set in its markup. Wanted by: the Suggestion lists reference. Nearest stock: the `--vn-listbox-height` default. Addition: `listbox-sm` and `listbox-lg` modifier classes that set the token on a host, or a `data-vn-height` host attribute the sheet reads (`modifiers`).
- **Gap 53: Splitter options in markup.** Need: one scope boots splitters whose axis, bounds, step, and collapse differ, from their markup alone. Wanted by: `stacks the route panes within their own bounds and step, and refuses every key on the disabled separator`. Nearest stock: `createSplitterPlugin({ collapsible: true })` with the default bounds, and `app/browser/Reference.ts` composing the stacked specimen through `createSplitter` before the scope boots. Addition: the plugin reads `data-vn-size`, `data-vn-min`, `data-vn-max`, `data-vn-step`, `data-vn-vertical`, and `data-vn-collapsible` on the host before its own options (`src/browser`).
- **Gap 54: Intake limits in markup.** Need: one scope boots intake hosts whose size and count limits differ, from their markup alone. Wanted by: `lists an accepted batch, refuses a mixed batch with a reason for each file, and refuses a batch over the count`. Nearest stock: `createIntakePlugin` carries the Files limits for every host it boots; the input's `accept` and `multiple` attributes decide the format and the single-file count. Addition: the plugin reads `data-vn-size` and `data-vn-count` on the host before its own `limit` option (`src/browser`).
- **Gap 55: Contrast scope opt-out.** Need: a subtree inside a page that carries `contrast-check` or `contrast-outline` renders Bootstrap's stock boundary or outline ink. Wanted by: `reads each contrast scope beside the Bootstrap value it replaces`. Nearest stock: none; the Contrast reference reads the stock value from the token each scope replaces and shows no stock specimen. Addition: a `contrast-none` class that each scope's selectors stop at, through `@scope (.contrast-KEY) to (.contrast-none)` (`modifiers`).
- **Gap 56: Default pack retune.** Need: a `data-vn-theme="default"` subtree inside a One Half page renders Bootstrap's look. Wanted by: `frames each Themes specimen in both packs and both modes on a page with the pack %s`. Nearest stock: none; `themes/_default.scss` declares empty maps, so such a frame keeps every One Half value that Bootstrap's own mode rules do not redeclare. Addition: the default pack's complete light and dark maps from Bootstrap 5.3.8's values, closing the pack's TODO (`theme`).
- **Gap 57: Placeholders and grow spinners under forced colors.** Need: a loading placeholder and a `spinner-grow` stay visible when the reader forces colors. Wanted by: the Environments reference's `environments-forced` capture. Nearest stock: none; Bootstrap paints both with `background-color: currentcolor`, which forced colors replaces with the canvas. Addition: a forced-colors rule that paints `.placeholder` and `.spinner-grow` with `CanvasText` under `forced-color-adjust: none` (`components`).
- **Gap 58: Pointer axis in the media stage.** Need: a journey stages a coarse pointer the way it stages reduced motion and forced colors. Wanted by: `adapts the Environments wall to reduced motion, forced colors, a touch pointer, and a short viewport`. Nearest stock: `sendProtocol('Emulation.setTouchEmulationEnabled', …)` in the journey, released in the case's `finally` block. Addition: a `pointer` axis on `stageMedia` that `releaseMedia` restores, in `@orkestrel/test/browser`.
- **Gap 60: Component focus under forced colors.** Need: `.btn`, `.form-control`, and `.nav-link` show focus under forced colors. Wanted by: the forced-colors reading of the contrast population. Nearest stock: Bootstrap's focus shadow, which forced colors drop. Addition: a forced-colors rule that draws a system-color outline on Bootstrap's focused components, as the `ring` mixin in `src/styles/_mixins.scss` does for Veneer's own users (`components`).
- **Gap 61: Empty list against an absent baseline.** Need: a list field with no baseline value reads clean while its value is an empty list. Wanted by: Mail's Compose, whose recipients would otherwise read as changed before the first edit. Nearest stock: Mail seeds a fresh Compose's recipients as `to: []`, because `extractChanges` counts an empty list against an absent baseline as a change. Addition: `extractChanges` treats an empty list and an absent baseline as equal (`@orkestrel/form`).
- **Gap 62: Deferred blur while a gated reset is armed.** Need: leaving a field for a reset button that a Confirm gate holds keeps the field's validation hidden until the reset runs or the gate disarms. Wanted by: Settings Discard and `applies a deferred blur when the arming Discard press ends, clears it on the confirming press, and keeps keyboard blur immediate`. Nearest stock: `@orkestrel/form/browser` applies a deferred blur when a press ends without a reset, which the arming press does. Addition: the binding treats a press whose click was prevented as pending until a reset or the next focus change (`@orkestrel/form`).
- **Gap 63: A changed-cell mark.** Need: a control whose value differs from its saved baseline shows that it differs, without an application class or a `style` attribute. Wanted by: `marks an edited row Unsaved, counts unsaved changes across pages, and clears both on Save`. Nearest stock: the row's Unsaved badge, `invisible` while the row is clean, and the status count, both written from the form's `render` hook. Addition: `VeneerForm` projects a state class on a changed control, and the flush paint draws it (`components`).
- **Gap 64: A cell control floor.** Need: a select or input in a percentage-width table cell gives its column a minimum width that holds its longest value. Wanted by: `shows every sample value whole in its control at %i px`. Nearest stock: an `invisible` sizer of the longest category under the Category header label. Addition: a cell-control rule that gives a control inside a table cell its content width as a column minimum (`components`).
- **Gap 65: Number projection keeps the typed decimal.** Need: a number field the form refills keeps the decimal a person typed, such as 1.50. Wanted by: Prices' Price cell. Nearest stock: an `inputmode="decimal"` text field with a two-decimal pattern and a rule for amounts over 0.00, because the projection writes `String(value)` and 1.50 returns as 1.5. Addition: the projection keeps the control's own text while the control's parsed number equals the document value (`@orkestrel/form`).
- **Gap 66: A reveal hook before focusing an off-document field.** Need: the binding gives the host a place to bring a refused field into the document before it focuses the field. Wanted by: `refuses Save with an invalid cell on another page, shows that page, and focuses the cell` and `clears a search that hides the refused cell and says so`. Nearest stock: the binding never focuses a detached control or one with no client rects, so Prices' `submit` listener and `#reveal` method clear the search, turn the page, refresh the binding, and focus the field. Addition: a binding option that runs before the focus with the refused field name and lets the host reveal it (`@orkestrel/form`).
- **Gap 67: The page that holds a key.** Need: the page a row's key falls on under the current filter and sort. Wanted by: Prices' `#reveal` method. Nearest stock: `pagination` has no `locate(key)`, so the application derives the page from `filterRows` and `sortRows` with the table's own filters and orders, then calls `move(page)` once. Addition: `pagination.locate(key)`, which returns the page that holds the key or `undefined` (`@orkestrel/table`).
- **Gap 68b: Adopt the disabled-portfolio duplicate check.** Need: a run without capture refuses a duplicate or unregistered placement through the package rather than a local guard. Wanted by: the journey suite. Nearest stock: `placeShowcaseCapture` in `tests/setupBrowser.ts` carries the check. Addition: adopt `createPortfolio`'s disabled-run checks from the `@orkestrel/test` release S1 adopts, retire the local guard, and rewrite the journey's disabled-output proof, which places `arrival` through the portfolio after J1 placed it (`tests/`).

### Closed gaps

| Gap | Status   | Where its contract lives                                                                                 |
| --- | -------- | -------------------------------------------------------------------------------------------------------- |
| 3   | DONE     | guide § Viewport heights: the `svh-KEY` heights                                                          |
| 4   | OBSOLETE | superseded by the Files window's `svh-lg-75` and natural narrow flow; guide § Working examples           |
| 7   | DONE     | guide § Contrast classes: `contrast-outline`                                                             |
| 8   | DONE     | guide § Current state and sequences: `components/_current.scss`                                          |
| 14  | DONE     | guide § Viewport heights: `min-w-0` and `min-h-0`                                                        |
| 16  | OBSOLETE | withdrawn by the focus rulings (tenet S5); guide § Theme packs and § Contrast classes                    |
| 19  | DONE     | `@orkestrel/form` named rule messages; guide § Harborline pages                                          |
| 20  | DONE     | the Form binding's password field; guide § Harborline pages, Sign in                                     |
| 21  | DONE     | opt-in `returnFocus`; guide § Overlay focus and readable hints                                           |
| 22  | DONE     | the `edges` option of `createScrollspy`; guide § Harborline pages, Article                               |
| 23  | OBSOLETE | its consumer retired when Copy results moved to their buttons (H9)                                       |
| 24  | DONE     | Toaster's `overlay` hold and `ToastOptions.dismiss.overlay`; guide § Toast stack and § Engine departures |
| 26  | DONE     | the Files window's `card-header` band; guide § Working examples                                          |
| 29  | OBSOLETE | superseded by the Files window's `svh-lg-75`                                                             |
| 33  | DONE     | `@orkestrel/form/browser` keeps unconsumed typed text through its drain                                  |
| 37a | DONE     | `@orkestrel/form/browser` control-write signal and presenting target; adoption is gap 37b                |
| 39a | DONE     | captures from acceptance journeys; guide § Capture portfolio                                             |
| 39b | DONE     | scaffold's `appJourney` `override` parameter; adoption is gap 39c                                        |
| 40  | DONE     | the Form binding's `defer`; guide § Form presentation and § Harborline pages                             |
| 41a | DONE     | `contrast-check` and `form-control-flush`; guide § Contrast classes and § Flush controls                 |
| 42  | DONE     | the natural-side popup in `surfaces/_listbox.scss`; guide § Listbox                                      |
| 43  | OBSOLETE | superseded by Dispatch's scrolling tab content in its `svh-lg-75` window                                 |
| 59  | DONE     | `utilities/_overflow.scss`; guide § Viewport heights                                                     |
| 68a | DONE     | `createPortfolio` disabled-run checks in `@orkestrel/test`; adoption is gap 68b                          |
