# Owed releases

What each Orkestrel package still owes a fix, a merge, or a publish, by the user's request of 2026-12-27. Read this file at the start of a session and before each status report, and remind the user of every open row.

- Before work on a package, fetch its `origin/main` and read the version npm serves, and start from both.
- Before a publish, read which published packages name the package in `peerDependencies`: a range of `^0.0.N` admits that one version, so each of them owes a release in the same window.
- Add a row in the change that finds the debt. Delete the row after npm serves the release and `origin/main` holds it.
- Publish on the user's approval alone.
- Hold one open version for each package. Until npm serves it, add every later change to that version, and run its release check again on the last commit.
- List the packages this environment holds (scaffold, veneer, guide, form, lsp, markdown, html, table, test, capture) and a package that veneer needs directly. Another system runs the release waves of every other package, by the user's ruling of 2026-12-28: name such a package to the user when it blocks veneer, and prepare no release of it.

## Open

| Package | Owes                     | Waits for                                                                                    |
| ------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| veneer  | 0.0.1, the first publish | The end of the publishing wave that the user runs elsewhere (told on 2026-12-28), the adoption of its versions, then the user's approval |
| scaffold | The catalog row of Veneer, and the 60 s limit of the whole-tree case in `tests/policy.test.ts`, which veneer holds as drift | The first publish of veneer, then the user's approval |

Veneer 0.0.1 keeps `@orkestrel/contract` 0.0.33, the version that `form` 0.0.35 and `table` 0.0.28 depend on. Adopt `contract` 0.0.34, `html` 0.0.33, and `indexeddb` 0.0.29 in the visit that follows the releases of `form` and `table` on `contract` 0.0.34. Read on 2026-12-28.
