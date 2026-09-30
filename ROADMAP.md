# Roadmap

Sequenced plan of record for `@orkestrel/veneer`. Each chunk reaches green before the next opens. Keep the standing shape. Do not invent a different package layout.

## Product

`@orkestrel/veneer` carries Bootstrap 5.3.8 contracts on its own CSS and its own JavaScript. Bootstrap, Tailwind compatibility, Veneer styles, and the Vue face are separate published surfaces. The browser face owns the JavaScript engine. The consumer supplies Vue when importing the Vue face.

## Tenets

- The browser face owns the interaction engine. Do not implement that engine with Bootstrap JavaScript at runtime.
- The consumer supplies Vue. Bootstrap, Tailwind, and Vue are not runtime dependencies and not peer dependencies. Runtime dependencies are `@orkestrel/*` only.
- No right-to-left sheet.
- The Bootstrap surface recreates Bootstrap 5.3.8 in authored source order with the same output. The pin is the map. Pin `bootstrap` at `5.3.8` as a `devDependency`. Import official `bootstrap` only from tests and setup; those proofs compare against the exported CSS.
- The Tailwind surface maps Tailwind. Do not recreate Tailwind. The map feeds a compatibility layer tested the same way against the real Tailwind package, imported only from tests and setup. Bootstrap wins on a shared class.
- The styles surface is Veneer's own layer. It records additions against the Bootstrap pin. It does not copy the Bootstrap cascade or the Tailwind map.
- Semantic tags get useful defaults. Do not infer a component from tag position. Classes stay the explicit control.
- CSS variables are the customization contract. The rendered browser result decides UI correctness.
- Prefer native browser APIs.

## Standing shape

### Published faces

- `src/core` exports `.` — `TOKEN_NAMES`, `TokenMap`, `TokenName`, and `TokenLeaf`. `TOKEN_NAMES` holds the `veneer` (`--vn-*`) and `bootstrap` (`--bs-*`) groups. Core holds CSS variable token names only.
- `src/browser` exports `./browser` and owns the engine.
- `src/vue` exports `./vue`. `src/vue/index.ts` star-exports `src/vue/composables`. Each composable imports the browser functions it wraps. The composables barrel is empty until the Vue chunk. `check:src:vue` runs `tsc`. `isVueBuildExternal` throws on `vue` and `vue/*`.
- `src/bootstrap` exports `./bootstrap` (built CSS) and `./bootstrap/scss` (compilation barrel `index.scss`).
- `src/tailwindcss` exports `./tailwindcss` (built CSS) and `./tailwindcss/scss` (compilation barrel `index.scss`).
- `src/styles` exports `./styles` (built CSS without themes) and `./styles/scss` (compilation barrel `index.scss` without themes). `./styles/themes` is the themes barrel (`themes/index.scss`); that barrel loads the default pack `themes/_default.scss`. Extra theme packs are optional files the consumer imports. `data-vn-theme` selects the Veneer theme; the default pack answers `data-vn-theme="default"`. `data-bs-theme="light"` and `data-bs-theme="dark"` are the modes that pack complies with. Bootstrap's own light/dark remains `data-bs-theme` on the bootstrap surface; `data-vn-theme` stays off `src/bootstrap`.
- `app/browser` is the browser application. `app/vue` is separate, holds `.vue` files, and is checked with `vue-tsc` (`check:app:vue`). Path alias `@app/vue`.

Each CSS face has tests at `tests/src/<face>/`, a Vite wrapper and a tsconfig wrapper under `configs/src/`, a package export of the built `dist/src/<face>/index.css`, and a package export of that face's SCSS compilation barrel. The published `files` list names `dist/src` and the SCSS trees under `src/bootstrap`, `src/tailwindcss`, and `src/styles`.

`src/bootstrap/index.ts` and `src/tailwindcss/index.ts` star-export `sheet.ts`, and `sheet.ts` imports `index.scss`, because only the styles `index.ts` may be a side-effect SCSS import. `sheet.ts` is not a style kind file.

### Configs

Root `vite.config.ts` and root `tsconfig.json` stay on the selected axis of `core`, `browser`, and `server`. A surface that axis does not list gets its own wrapper under `configs/` and a script that passes `--config`.

One showcase file: `configs/app/vite.showcase.config.ts`. `--mode vue` writes `showcase/vue.html`; any other mode writes `showcase/browser.html`. Both files sit at the repository root under `showcase/`. The build writes them there. There is no copy step.

One journey file: `configs/app/vite.journey.config.ts`. `--mode vue` collects `tests/app/vue/integration.test.ts`. Any other mode collects the browser journey. The Vue project stays inline in that branch.

Pure decisions live in `configs/helpers.ts` and are tested from `tests/config.test.ts`. CSS library builds set `cssMinify` off so the authored `@layer` order survives. Each CSS surface setup loads the built sheet once per process and returns the cached text.

Repair can restore `configs/helpers.ts`, `tests/config.test.ts`, root `tsconfig.json`, and `.oxlintrc.json`.

### Style centralization

Style centralization comes first. Any styles surface uses the full kind-file and folder set. A package adds a folder only when that surface has that job. `src/styles` is the canonical full set. Bootstrap and Tailwind are narrower applications: kind files plus `components/`, `elements/`, and `utilities/` only.

Kind files:

- `index.scss` — sole compilation barrel. It loads tokens, reset, and the folder barrels with `@use`. On `src/styles` it does not `@use` themes; themes ship under `./styles/themes`. It does not `@use` mixins.
- `index.ts` — published TypeScript entry. On `styles`, a side-effect `import './index.scss'` alone. On `bootstrap` and `tailwindcss`, a star-export of `sheet.ts`.
- `_tokens.scss` — `:root` public custom properties and the face's cascade-layer order. Literal colors appear only here, and only as the value that declares a token.
- `_mixins.scss` — `@function` values and `@mixin` declaration emitters only. No top-level CSS. Partials load it with `@use '../mixins' as *`. The compilation barrel never loads it.
- `_reset.scss` — the face's reset layer. Bootstrap and styles ship a reset. The Tailwind face keeps a reset file for compatibility participation and does not copy Bootstrap reset rules.

Folders. Each of `elements/`, `components/`, `utilities/`, `surfaces/`, `composables/`, and `modifiers/` carries a folder barrel `_index.scss` that `@use`s its partials. An empty folder still keeps that barrel. `themes/` is styles-only: its barrel is `themes/index.scss`, and `themes/_default.scss` is the default pack.

- `elements/` — styles one element alone, for that element's own sake.
- `components/` — a static class skin. The skin applies with the class present and no script running.
- `utilities/` — a class that sets one property on the carrier.
- `modifiers/` — a class that sets a token other rules read. If it sets the property itself, it is a utility.
- `surfaces/` — pseudo-elements, attribute APIs, and user-agent pieces.
- `composables/` — chrome that applies only after the engine or a composable sets state. If the look exists with only the class in the markup, it is a component.
- `themes/` — named packs on `src/styles` only. Barrel is `themes/index.scss`. Default pack is `themes/_default.scss`.

Bootstrap cascade-layer order is the single `bootstrap` layer. Tailwind order is `theme`, `reset`, `base`, `elements`, `components`, `utilities`. Styles declares `surfaces`, `composables`, and `modifiers` ahead of `utilities`. Theme packs live under the `theme` layer `_tokens.scss` already names. Bootstrap and Tailwind never declare the styles-only layer names.

`src/bootstrap` and `src/tailwindcss` hold kind files plus `components/`, `elements/`, and `utilities/`. They omit the `themes/` folder. `src/styles` holds the full set, including `themes/index.scss` and `themes/_default.scss`.

Official framework packages are imported only from tests and setup that read the exported CSS. Published face sheets do not import those packages.

#### Style file to TypeScript map

| SCSS kind              | TypeScript counterpart                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `_mixins.scss`         | `helpers.ts` — pure calculation and repeated declaration patterns                      |
| `_tokens.scss`         | `constants.ts` for the token name registry; `types.ts` for `TokenMap`, `TokenName`, `TokenLeaf` in `src/core` |
| `_reset.scss`          | No twin — reset is cascade only                                                        |
| `index.scss`           | Face `index.ts`, and `sheet.ts` on faces that keep the sheet entry                     |
| `elements/` partial    | Element registry or element module after the browser face owns one                     |
| `components/` partial  | Component module after that face owns the matching component                           |
| `surfaces/` partial    | No twin per partial — attribute and pseudo surfaces ship as CSS on styles              |
| `composables/` partial | Browser or Vue composable module after that composable exists                          |
| `modifiers/` partial   | Modifier name constants after a registry exists                                        |
| `themes/index.scss`    | No twin — the themes barrel ships as `./styles/themes`                                 |
| `themes/` pack         | No twin per pack — the default pack loads from the themes barrel; other packs are optional imports |
| `utilities/` partial   | No twin — core holds token names only, not class maps                                  |

Folder barrels (`_index.scss`) have no TypeScript twin. The `themes/` barrel is `themes/index.scss`, not `_index.scss`.

## Sequence

Work each chunk only in its own tree. Do not mix trees in one session. Each reaches green before the next opens.

- Bootstrap cascade in `src/bootstrap`: recreate Bootstrap 5.3.8, matching the pin map and output.
- Tailwind map and compatibility sheet in `src/tailwindcss`: map Tailwind; do not recreate it. Add the Tailwind compiler as a `devDependency` when a proof drives it.
- Veneer styles in `src/styles`: tokens and Veneer rules only. Do not copy the Bootstrap cascade or the Tailwind map.
- Browser engine in `src/browser`: interactive contracts without Bootstrap JavaScript.
- Vue composables in `src/vue`: wrap that engine. The consumer supplies Vue. The face may import Vue only in that chunk, and the external check changes in the same chunk.

Publication stays a separate decision.
