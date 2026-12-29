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
| veneer  | 0.0.1, the first publish | The user's approval; the wave ended and its versions stand in the manifest (2026-12-29) |
| scaffold | The versions of the wave of 2026-12-29, the catalog row of Veneer, the 60 s limit of the whole-tree case in `tests/policy.test.ts`, which veneer holds as drift, and a longer limit than 20 s for `enforces the workspace policy laws` there, which reads 19 s on a busy machine | The first publish of veneer, then the user's approval |

Veneer 0.0.1 holds the versions of the wave that ended on 2026-12-29: `contract` 0.0.34, `form` 0.0.36, and `table` 0.0.29 as runtime dependencies. `scaffold` stays at 0.0.180, which npm serves on the versions before the wave; it runs the checks of veneer and ships in no install of it.
