# @orkestrel/veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

A page keeps Bootstrap's markup, classes, `data-bs-*` attributes, and `*.bs.*` events. Veneer serves
them without Bootstrap's JavaScript or Popper, and adds engines and classes of its own: a command
palette, a combobox, a calendar, a tree, a sortable list, a toast stack, and a media player among them.

## Install

```sh
npm install @orkestrel/veneer
```

## Requirements

- Chromium 153 or later for the sheets and the browser entry
- A bundler that resolves package `exports`
- Vue 3.5.48 or later for the `./vue` entry, which declares `vue` as an optional peer dependency

## Use

Import the sheets from a stylesheet, in this order. Each line after `styles` holds one theme pack:
the default pack, One Half, and High contrast. Leave out the line of each pack your page doesn't
offer:

```css
@import '@orkestrel/veneer/bootstrap';
@import '@orkestrel/veneer/styles';
@import '@orkestrel/veneer/styles/themes';
@import '@orkestrel/veneer/onehalf';
@import '@orkestrel/veneer/highcontrast';
```

Set `data-vn-theme` to `onehalf` or `highcontrast` on an element to apply a pack to it and its
subtree, beside `data-bs-theme` for light or dark.

Compose the document's scope from the plugins the page uses:

```ts
import {
	createBootstrapPlugins,
	createVeneer,
	createVeneerComboboxPlugin,
} from '@orkestrel/veneer/browser'

const veneer = createVeneer(document, {
	plugins: [...createBootstrapPlugins(), createVeneerComboboxPlugin()],
})

// Before the page goes away, end the engines and release their listeners.
veneer.destroy()
```

In the `setup` of a Vue component, build an engine on an element of the template. Install `vue`
beside the package. The engine ends when Vue removes the element:

```ts
import { createBootstrapModal } from '@orkestrel/veneer/browser'
import { useEngine } from '@orkestrel/veneer/vue'
import { useTemplateRef } from 'vue'

const host = useTemplateRef<HTMLDivElement>('invite')
const modal = useEngine(host, (element) => createBootstrapModal(element))

function open(): void {
	modal.value?.show()
}
```

Read a token name or a class name from the registries of the core entry, which runs in any host:

```ts
import { CLASS_NAMES, TOKEN_NAMES } from '@orkestrel/veneer'

CLASS_NAMES.bootstrap.components.btn.primary // 'btn-primary'
TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
```

## Skill

Point a coding agent at `node_modules/@orkestrel/veneer/skills/enterprise-veneer/SKILL.md`, the skill
that the package installs for composing interfaces with it.

## Guide

See the [Veneer guide](https://github.com/orkestrel/veneer/blob/main/guides/veneer.md) for each export,
engine, class, and token, and for what the package leaves out. Download the
[showcase](https://github.com/orkestrel/veneer/blob/main/showcase/browser.html), one file that opens
without a server, to try each component in both modes. Download the
[Vue showcase](https://github.com/orkestrel/veneer/blob/main/showcase/vue.html) to try the `./vue`
entry in a member desk of three screens, Members, Compose, and Board; its source is
[app/vue](https://github.com/orkestrel/veneer/tree/main/app/vue).

## Development

Install dependencies, build the package, and run the proofs:

```sh
npm install
npm run build
npm test
```

The CSS-face proofs read `dist/`. Their scoped test scripts build the required faces.

The manifest pins `vite-plugin-singlefile` to `2.3.3` and substitutes its `micromatch` dependency
with `picomatch` `2.3.2`. The plugin uses only `isMatch`, which delegates to that same Picomatch
version in Micromatch. This removes the unused, vulnerable `braces` dependency. Revalidate the
override when upgrading the plugin. npm 12 install-script approval is limited to
`@parcel/watcher@2.6.0`, whose source-build script is used only when source compilation is requested.

On 2026-12-26, `npm audit` reports six moderate findings, each through `@microsoft/api-extractor`, a
development dependency that reads a vulnerable range of `semver`. The suggested fix downgrades API
Extractor to `7.9.0`, a breaking change, so the chain stands until a release takes a repaired
`semver`. `npm audit --omit=dev` reports no vulnerability in the runtime dependencies on that date.

## License

MIT © [Orkestrel](https://github.com/orkestrel): see the
[license](https://github.com/orkestrel/veneer/blob/main/LICENSE).
