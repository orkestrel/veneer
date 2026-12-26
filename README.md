# @orkestrel/veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

Point a coding agent at `node_modules/@orkestrel/veneer/skills/enterprise-veneer/SKILL.md`, the skill
that the package installs for composing interfaces with it.

Install the package:

```sh
npm install @orkestrel/veneer
```

The browser workbench includes grouped card movement in Board, page-session text editing in
Workspace, and local Files over Intake and Splitter. Workspace offers explicit Save/Discard,
guarded naming and removal, and saved-text search. Choose files, inspect their
declared metadata, and collapse the list or, from 768 px, resize it. Files stay on the page without upload or
storage; reloading or resetting clears the list. See the
[Working examples](https://github.com/orkestrel/veneer/blob/main/guides/veneer.md#working-examples)
section of the Veneer guide.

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

On 2026-10-09, `npm audit` reports moderate findings through
`@microsoft/api-extractor` → `@rushstack/ts-command-line` → `argparse` → `sprintf-js`.
The [sprintf-js advisory](https://github.com/advisories/GHSA-hp3w-g68c-fv3c) lists no patched release.
Keep this chain until a compatible upstream fix is available: the suggested `npm audit fix --force`
downgrades API Extractor to `7.7.8`, and overriding Argparse to `2.0.1` breaks API Extractor's CLI.
`npm audit --omit=dev` reports no vulnerabilities in the runtime dependency graph on that date.
