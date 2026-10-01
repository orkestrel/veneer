# Roadmap

Sequenced plan of record for `@orkestrel/veneer`. Each chunk reaches green before the next opens. Keep the standing shape. Do not invent a different package layout.

## Product

`@orkestrel/veneer` carries Bootstrap 5.3.8 contracts on its own CSS and its own JavaScript. Bootstrap, Tailwind compatibility, Veneer styles, Veneer theme packs, and the Vue face are separate published surfaces. The browser face owns the JavaScript engine. The consumer supplies Vue.

## Tenets

- The browser face owns the interaction engine. Do not implement that engine with Bootstrap JavaScript at runtime.
- The consumer supplies Vue. Bootstrap and Tailwind are neither runtime dependencies nor peer dependencies. Vue is an optional peer dependency (`peerDependencies.vue` with `peerDependenciesMeta.vue.optional`) that only the `./vue` export reads; no install adds Vue, and `.` and `./browser` work without it. Runtime dependencies are `@orkestrel/*` only.
- No right-to-left sheet.
- The Bootstrap surface recreates Bootstrap 5.3.8 in authored source order with the same rules, declarations, values, and importance. It is reached in two stages from one authored Sass source: first the drop-in form, byte-equal to the exported `bootstrap.css` after one Sass round trip, which is the baseline every later proof measures against; then the lifted form, which writes every normal declaration into the `bootstrap` cascade layer and every `!important` declaration outside every layer. The lifted form ships built; the drop-in form stays reachable through `@use '@orkestrel/veneer/bootstrap/scss' with ($layered: false)`. An `!important` declaration stays inside the layer only where a proof shows the lift changes a behaviour Bootstrap itself relies on, and that case is named with its proof. The pin is the map. Pin `bootstrap` at `5.3.8` as a `devDependency`. Import official `bootstrap` only from tests and setup; those proofs compare against the exported CSS.
- The Tailwind surface maps Tailwind. Do not recreate Tailwind. The map feeds a compatibility layer tested the same way against the real Tailwind package, imported only from tests and setup. Bootstrap wins on a shared class against that compatibility layer: the compatibility sheet declares no class name Bootstrap declares, and the real-Tailwind recipe excludes each shared name. The styles surface can declare a Bootstrap class name to record an addition and wins by layer order; a consumer's own rule wins as § Cascade contract states.
- The styles surface is Veneer's own layer. It records additions against the Bootstrap pin. It does not copy the Bootstrap cascade or the Tailwind map.
- Semantic tags get useful defaults. Do not infer a component from tag position. Classes stay the explicit control.
- CSS variables are the customization contract. The rendered browser result decides UI correctness.
- Prefer native browser APIs.

## Cascade contract

Every published sheet opens with one cascade-layer order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The first statement a page reads fixes the order, and a later statement cannot move an existing layer, so whichever Veneer sheet loads first wins and the others add nothing. `theme` follows `bootstrap` so a theme pack retunes `--bs-*` on the element Bootstrap declares them by layer alone. `bootstrap` follows `base` so Bootstrap's reboot beats Tailwind's preflight. `surfaces`, `composables`, and `modifiers` precede `utilities` so a single-property class still wins over state chrome.

The layers each face writes are fixed:

| Face              | Layers written                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `./bootstrap`     | `bootstrap`, plus every `!important` declaration outside every layer                            |
| `./tailwindcss`   | `theme`, `reset`, `elements`, `components`, `utilities`                                         |
| `./styles`        | `theme`, `reset`, `elements`, `components`, `surfaces`, `composables`, `modifiers`, `utilities` |
| `./styles/themes` | `theme`                                                                                         |

No face writes `base`, which Tailwind's preflight owns. Faces that share a layer write disjoint class names, and the Tailwind chunk adds the proof that guards the disjointness.

The consumer's override paths over the lifted Bootstrap sheet are these. An unlayered `!important` that loads later at equal or higher specificity wins, as in Bootstrap. A layered `!important` wins at any specificity. A `--bs-*` token set unlayered or in `theme` wins over Bootstrap's declaration of it. Source order decides inside `bootstrap` as it does in Bootstrap. Any unlayered normal rule wins over a Bootstrap normal declaration at any specificity; that is the one departure from a drop-in, and `tests/integration.test.ts` pins it.

A consumer who loads real Tailwind writes the full order statement inside the Tailwind entry before `@import 'tailwindcss'`, never in a separate Veneer sheet linked ahead of a separately compiled Tailwind sheet: Tailwind prepends its own `@layer properties;` to its compiled output for the `@property` fallback of engines without `@property`, and that layer must stay first. When Tailwind's own statement loads before any Veneer statement, `bootstrap` lands after `utilities`; the composition proof keeps that case as its control and the guide states the limit.

## Standing shape

### Published faces

- `src/core` exports `.` — `TOKEN_NAMES`, `TokenMap`, `TokenName`, and `TokenLeaf`. `TOKEN_NAMES` holds the `bootstrap` (`--bs-*`) group; the styles chunk adds the `veneer` (`--vn-*`) group with its first declared token. Every leaf is its group's prefix followed by its key path joined with `-`, where a `base` key adds nothing, and the keys are the hyphen segments of Bootstrap's own name: `TOKEN_NAMES.bootstrap.primary.bg.subtle` is `--bs-primary-bg-subtle`. The `bootstrap` group pins the 117 names of Bootstrap 5.3.8's combined `:root, [data-bs-theme=light]` block on the foundation; the Bootstrap cascade chunk grows it to every `--bs-*` name Bootstrap declares on `:root`, the `--bs-breakpoint-*` block included, because the surface maps everything Bootstrap declares. Core holds CSS variable token names only.
- `src/browser` exports `./browser` and owns the engine.
- `src/vue` exports `./vue`. `src/vue/index.ts` star-exports `src/vue/composables`. Each composable imports the browser functions it wraps. The composables barrel is empty until the Vue chunk. `check:src:vue` runs `tsc`. `isVueBuildExternal` throws on `vue`, `vue/*`, and `@vue/*` until the Vue chunk declares the optional peer and externalizes `vue`.
- `src/bootstrap` exports `./bootstrap` (built CSS, the lifted form) and `./bootstrap/scss` (compilation barrel `index.scss`, which forwards `$layered`).
- `src/tailwindcss` exports `./tailwindcss` (built CSS) and `./tailwindcss/scss` (compilation barrel `index.scss`).
- `src/styles` exports `./styles` (built CSS without themes), `./styles/scss` (compilation barrel `index.scss` without themes), `./styles/themes` (built themes CSS), and `./styles/themes/scss` (themes barrel `themes/index.scss`). That barrel loads the default pack `themes/_default.scss`. Extra theme packs are optional files the consumer imports. `data-vn-theme` opts an element and its subtree into a pack; the default pack answers `data-vn-theme="default"`. Inside that subtree the pack follows the nearest `data-bs-theme` and stops at a nested `data-vn-theme`; the boundary stops selectors, not inheritance, so every pack declares its complete defaults, and a pack root inside a dark ancestor carries its own `data-bs-theme="dark"` or renders light. A consumer who sets only `data-bs-theme` receives Bootstrap's modes and `./styles` defaults, never a pack value. Bootstrap's own light/dark remains `data-bs-theme` on the bootstrap surface; `data-vn-theme` stays off `src/bootstrap`.
- `app/browser` is the browser application. `app/vue` is separate, holds `.vue` files, and is checked with `vue-tsc` (`check:app:vue`). Path alias `@app/vue`.

Each CSS face has tests at `tests/src/<face>/`, a Vite wrapper and a tsconfig wrapper under `configs/src/`, a package export of the built `dist/src/<face>/index.css`, and a package export of that face's SCSS compilation barrel. The published `files` list names `dist/src`, excludes the empty `index.js` stubs of the CSS faces, and names the SCSS trees under `src/bootstrap`, `src/tailwindcss`, and `src/styles`. `sideEffects` names `**/*.css` and `**/*.scss` so a bundler keeps a stylesheet import.

`src/bootstrap/index.ts` and `src/tailwindcss/index.ts` star-export `sheet.ts`, and `sheet.ts` imports `index.scss`, because only the styles `index.ts` may be a side-effect SCSS import. `src/styles/themes/sheet.ts` is the themes build entry. `sheet.ts` is not a style kind file.

### Configs

Root `vite.config.ts` and root `tsconfig.json` stay on the selected axis of `core`, `browser`, and `server`. A surface that axis does not list gets its own wrapper under `configs/` and a script that passes `--config`. The root configuration exports one `sheetProject` factory that composes the Playwright provider once for every CSS face, and registers the `setup:browser`, `conformance`, `guides`, and `integration` projects; those hand edits wait on scaffold propagation (§ Scaffold propagation).

Each CSS face wrapper is a Chromium project with `tests/setup.ts`, `tests/setupBrowser.ts`, and `tests/setupStyles.ts`, collecting `tests/src/<face>/**/*.test.ts` alone. The proofs read the built sheet through a `?raw` import and compile fixtures through `?inline`, so Vite transforms each sheet once and serves it hot. The face projects set `isolate: false` so every file of a project shares one module instance: measured on 2026-09-30 over 120 files against the full Bootstrap sheet, 13.5 s isolated, 5.9 s shared, and 1.5 s in the Node threads pool. Text proofs stay in Node: the `setup` and `conformance` projects run `pool: 'threads'` with `isolate: false`, and `tests/setupServer.ts` reads each built sheet once per process and returns the cached text. `test:src:<face>` builds the face and then runs its wrapper; `test:setup` builds nothing.

One themes build target, `configs/src/vite.themes.config.ts`, emits `dist/src/styles/themes/index.css`; `build:src:styles` runs it after the styles build, because that build empties `dist/src/styles`, and the themes build empties only its own directory. The themes barrel loads `../tokens` for the order statement while that file declares nothing else; when the styles chunk declares its first `:root` token there, the barrel switches to its own copy of the statement so the themes sheet carries no styles default. CSS library builds set `cssMinify` off so the authored `@layer` order survives.

One showcase file: `configs/app/vite.showcase.config.ts`. `--mode vue` writes `showcase/vue.html`; any other mode writes `showcase/browser.html`. Both files sit at the repository root under `showcase/`. The build writes them there. There is no copy step. The `build-id` stamp is the SHA-256 of the final single-file page with the stamp line omitted, computed after every asset is inlined, so a rebuild of unchanged inputs reproduces the page byte for byte and a reader recomputes the stamp from the page alone. No test gates the pages: `prepublishOnly` rebuilds both modes after `npm run build`, so the committed pages are current at every publish. The journey projects drive the application source through Vite, not the pages, so the two never depend on each other.

One journey file: `configs/app/vite.journey.config.ts`. `--mode vue` collects `tests/app/vue/integration.test.ts`. Any other mode collects the browser journey. The Vue project stays inline in that branch. Each journey mounts its application, reads the arrival screen through the role engine, proves the families it declares, and captures under `CAPTURE=1`.

Pure decisions live in `configs/helpers.ts` and are tested from `tests/config.test.ts`. Repair can restore `tsconfig.json`, `vite.config.ts`, `configs/src/vite.core.config.ts`, `configs/app/vite.showcase.config.ts`, `configs/helpers.ts`, `.oxlintrc.json`, `.prettierignore`, and `tests/config.test.ts`; § Scaffold propagation lists the behaviours those files carry by hand until scaffold generates them.

### Proofs

The proofs that pin each surface have fixed homes. The table lists them.

| Project                                     | Environment    | Proves                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `conformance` (`tests/conformance.test.ts`) | Node           | The installed `bootstrap` version and the SHA-256 digest of its exported CSS; link 1, the drop-in compile byte-equal to `bootstrap.css` after one Sass round trip (`it.todo` until the Bootstrap cascade chunk); link 2, the built sheet equal to the Sass compile after the same round trip; the two fixture forms                                                                                                                                               |
| `src:bootstrap`                             | Chromium       | The order statement first; every block in `bootstrap`; the placement invariant (every important declaration outside every layer, every normal one inside `bootstrap`) with a planted control; no literal `!important` or `@layer` outside `_mixins.scss` and `_tokens.scss`; the token registry pinned both ways to `bootstrap.css` with a renamed, an appended, and a mis-keyed control; link 3, the CSSOM sequence equality (`it.todo` until the cascade chunk) |
| `src:tailwindcss`, `src:styles`             | Chromium       | The order statement first; blocks only in the owned layers; the theme-pack cases under `tests/src/styles/themes/`                                                                                                                                                                                                                                                                                                                                                 |
| `integration` (`tests/integration.test.ts`) | Chromium       | Every load permutation of the four sheets resolves one order; the Tailwind-first control; the consumer override cases under the lift                                                                                                                                                                                                                                                                                                                              |
| `setup`, `setup:browser`                    | Node, Chromium | Every exporting `tests/setup*.ts` module from its sibling `tests/setup*.test.ts` proof against its controls, including the round trip's four controls and the CSSOM-loss pair that names the round trip's reason; `tests/setupStyles.test.ts` runs in `setup:browser`                                                                                                                                                                                             |
| `distribution`                              | Node           | Every CSS subpath and every `/scss` barrel resolves through the packed package                                                                                                                                                                                                                                                                                                                                                                                    |

The Sass round trip is `compileString(text, { syntax: 'css', style: 'compressed' })` with the installed compiler: it keeps the `/*!` banner, every declaration, duplicates, and the empty custom property, and drops ordinary comments and the source-map comment. CSSOM discards unsupported and overridden declarations, so it never stands alone as the equality oracle. Link 3 compares a merged rule's declarations as two stable sequences, normal and important, because Sass emits a selector's normal declarations together and the lifted ones after them.

### Style centralization

Style centralization comes first. Any styles surface uses the full kind-file and folder set. A package adds a folder only when that surface has that job. `src/styles` is the canonical full set. Bootstrap and Tailwind are narrower applications: Tailwind keeps kind files plus `components/`, `elements/`, and `utilities/`; Bootstrap keeps kind files plus `components/` and `elements/`, and generates its utilities from the map in its `_utilities.scss` kind file, so it has no `utilities/` folder.

Kind files:

- `index.scss` — sole compilation barrel. It loads tokens, reset, and the folder barrels with `@use`. On `src/bootstrap` it opens with `@forward 'tokens' show $layered`, so one consumer `@use … with` configures the whole face. On `src/styles` it does not `@use` themes; themes ship under `./styles/themes`. It does not `@use` mixins.
- `index.ts` — published TypeScript entry. On `styles`, a side-effect `import './index.scss'` alone. On `bootstrap` and `tailwindcss`, a star-export of `sheet.ts`.
- `_tokens.scss` — `:root` public custom properties and the face's copy of the shared order statement. On `src/bootstrap` it also declares `$layered: true !default` and emits the statement only when the switch is on. Literal colors appear only here, and only as the value that declares a token; on `src/bootstrap`, a literal the pin declares stays where the pin declares it.
- `_mixins.scss` — `@function` values and `@mixin` declaration emitters only. No top-level CSS. Partials load it with `@use '../mixins' as *`. The compilation barrel never loads it. On `src/bootstrap` it holds `layer` (wraps `@content` in `@layer bootstrap` when the switch is on) and `unlayer` (writes each pair `!important` and lifts it through `@at-root (without: layer)` when the switch is on), and no other file in the face carries a literal `@layer` or `!important`, except the shared order statement in `_tokens.scss`. On `src/styles` it holds `retune`, the one home of the theme-pack selector scheme.
- `_reset.scss` — the face's reset layer. Bootstrap and styles ship a reset. The Tailwind face keeps a reset file for compatibility participation and does not copy Bootstrap reset rules.

Folders. Each of `elements/`, `components/`, `utilities/`, `surfaces/`, `composables/`, and `modifiers/` carries a folder barrel `_index.scss` that `@use`s its partials. An empty folder still keeps that barrel. `themes/` is styles-only: its barrel is `themes/index.scss`, compiled into its own sheet, and `themes/_default.scss` is the default pack.

- `elements/` — styles one element alone, for that element's own sake.
- `components/` — a static class skin. The skin applies with the class present and no script running.
- `utilities/` — a class that sets one property on the carrier. A face that generates its utilities from a map keeps the map and its emission schedule in the `_utilities.scss` kind file instead, and the one emitter the schedule calls lives in `_mixins.scss`; a face never keeps both forms.
- `modifiers/` — a class that sets a token other rules read. If it sets the property itself, it is a utility.
- `surfaces/` — pseudo-elements, attribute APIs, and user-agent pieces.
- `composables/` — chrome that applies only after the engine or a composable sets state. If the look exists with only the class in the markup, it is a component.
- `themes/` — named packs on `src/styles` only. Barrel is `themes/index.scss`. Default pack is `themes/_default.scss`. A pack calls `retune($name, $light, $dark)`, which emits inside `@layer theme` one `@scope ([data-vn-theme='NAME']) to ([data-vn-theme])` block with the light values on `:scope, [data-bs-theme='light']` and the dark values after them on `:scope[data-bs-theme='dark'], [data-bs-theme='dark']`.

Every face wraps its partials in the layer § Cascade contract assigns it; `src/bootstrap` does so through `layer`. Bootstrap and Tailwind never write a block in a styles-only layer.

The Bootstrap partials mirror Bootstrap's source files in the import order of `scss/bootstrap.scss`: `_tokens.scss` holds `_root.scss`, `_reset.scss` holds `_reboot.scss`, `elements/` keeps an empty barrel, `components/` holds `_type.scss` through `_placeholders.scss` and then the helper partials, and `_utilities.scss` holds the utilities map and its emission schedule, calling the one `utility` emitter in `_mixins.scss`. A partial per element cannot keep reboot's interleaved `button` and `select` rules, and a partial per utility group reorders `.m-sm-0` against `.mt-3`, so the barrels follow Bootstrap's file order rather than the alphabet. The foundation's per-element and per-utility placeholder partials are empty, and the cascade chunk replaces them with that map.

Official framework packages are imported only from tests and setup that read the exported CSS. Published face sheets do not import those packages.

#### Style file to TypeScript map

| SCSS kind              | TypeScript counterpart                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `_mixins.scss`         | `helpers.ts` — pure calculation and repeated declaration patterns                                             |
| `_tokens.scss`         | `constants.ts` for the token name registry; `types.ts` for `TokenMap`, `TokenName`, `TokenLeaf` in `src/core` |
| `_reset.scss`          | No twin — reset is cascade only                                                                               |
| `index.scss`           | Face `index.ts`, and `sheet.ts` on faces that keep the sheet entry                                            |
| `elements/` partial    | Element registry or element module after the browser face owns one                                            |
| `components/` partial  | Component module after that face owns the matching component                                                  |
| `surfaces/` partial    | No twin per partial — attribute and pseudo surfaces ship as CSS on styles                                     |
| `composables/` partial | Browser or Vue composable module after that composable exists                                                 |
| `modifiers/` partial   | Modifier name constants after a registry exists                                                               |
| `themes/index.scss`    | `themes/sheet.ts` — the build entry of `./styles/themes`                                                      |
| `themes/` pack         | No twin per pack — the default pack loads from the themes barrel; other packs are optional imports            |
| `utilities/` partial   | No twin — core holds token names only, not class maps                                                         |
| `_utilities.scss`      | No twin — the map and its schedule are cascade only; core holds token names, not class maps                   |

Folder barrels (`_index.scss`) have no TypeScript twin. The `themes/` barrel is `themes/index.scss`, not `_index.scss`.

## Sequence

Work each chunk only in its own tree. Do not mix trees in one session. Each reaches green before the next opens.

- Bootstrap cascade in `src/bootstrap`, in two stages. First the drop-in: fill the partials from `scss/bootstrap.scss` in its file order until the `$layered: false` compile is byte-equal to `bootstrap.css` after the round trip (link 1 leaves `it.todo`). Then the lift: every `!important` moves through `unlayer`, link 3 goes green with its controls, and any declaration kept inside the layer under the "unless pivotal" clause is named with its proof. The chunk also grows the registry to every `--bs-*` name Bootstrap declares on `:root`, the `--bs-breakpoint-*` block included, and pins the registry against the built sheet in both directions.
- Tailwind map and compatibility sheet in `src/tailwindcss`: map Tailwind; do not recreate it. Add the Tailwind compiler as a `devDependency` when a proof drives it. The chunk derives the shared-name set against real Tailwind, withholds every shared name from the compatibility sheet, proves the exclusion recipe, and proves the `properties` placement rule of § Cascade contract.
- Veneer styles in `src/styles`: tokens and Veneer rules only. Do not copy the Bootstrap cascade or the Tailwind map. The chunk declares the first `--vn-*` token, adds the `veneer` registry group with a two-way pin, fills the default theme pack.
- Browser engine in `src/browser`: interactive contracts without Bootstrap JavaScript.
- Vue composables in `src/vue`: wrap that engine. The consumer supplies Vue. The chunk declares the optional peer, externalizes `vue`, keeps `@vue/*` refused, and proves a packed consumer under npm, pnpm strict, and Yarn Plug'n'Play, plus `.` and `./browser` without Vue.

## Scaffold propagation

Scaffold `0.0.82` carries the behaviours in `tsconfig.json`, `vite.config.ts`, `configs/src/vite.core.config.ts`, `configs/app/vite.showcase.config.ts`, `configs/helpers.ts`, `.oxlintrc.json`, `.prettierignore`, and `tests/config.test.ts`. Veneer adopted the release from the registry on 2026-10-01. The offline audit reports these artifacts aligned, with no hand-edited divergence.

1. CSS faces as a surface kind: generated wrappers compose Chromium through `sheetProject` with `setupStyles.ts` and `isolate: false`; packaging retains the CSS and SCSS exports; output cleanup stays independent; themes build after styles; `setup:browser` collects the browser setup proofs; the policy sweep checks exporting root setup modules against sibling or shared proofs. `src/styles/index.ts` star-exports `sheet.ts`, which imports the stylesheet. Carried by scaffold `0.0.82`; adopted on 2026-10-01.
2. The `vue` browser extension on both axes: generated factories, aliases, Chromium projects, declaration rewrites, and lint boundaries cover `src/vue` and `app/vue`. The authored `check:app:vue` script checks single-file components with `vue-tsc`. The Node artifact assertions live in `tests/conformance.test.ts`, and the Vue entry proof runs in Chromium. Carried by scaffold `0.0.82`; adopted on 2026-10-01.
3. Showcase and journey modes: `resolveApplication` selects the application for `appShowcase(mode)` and `appJourney(variant, variants, mode)`; the showcase builds write root pages with final-page digests through `computeStamp` and `stampPage`; publication rebuilds both pages; formatting excludes `showcase/`. The journey wrapper keeps its authored viewports. Carried by scaffold `0.0.82`; adopted on 2026-10-01.
4. Core externals and browser declaration specifiers: `resolveExternal` replaces `isCoreBuildExternal`; `rewriteBrowserSpecifier` rewrites browser references in declaration rollups. Carried by scaffold `0.0.82`; adopted on 2026-10-01.
5. Framework import refusals: `resolveExternal` replaces `isVueBuildExternal`, admits a declared peer and its subpaths, and keeps the `@vue/` implementation scope refused. The Vue product chunk still owns declaring its optional peer. Carried by scaffold `0.0.82`; adopted on 2026-10-01.
6. Browser dependency optimization: shared projects include `@orkestrel/contract`, `@orkestrel/test`, and `@orkestrel/test/browser`; Vue projects also include `vue`. The vendored config proof checks the selected factories and source-derived faces. Carried by scaffold `0.0.82`; adopted on 2026-10-01.

The generated root configuration carries the `sheetProject`, `setupBrowser`, `conformance`, `guides`, and `integration` factories. Adoption passed formatting, lint, typechecking, the package build, both showcase builds, the full test chain, and the release-mode distribution proof on Windows on 2026-10-01, first from the packed release and then from the registry, whose tarball the lockfile resolves. The offline audit retains non-blocking advisories for authored wrapper scripts and the live `guides/guide.md` mirror.

Publication stays a separate decision.
