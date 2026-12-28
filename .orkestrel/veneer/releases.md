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
| table | 0.0.28, one release of the whole working branch: `data-table-filter="COLUMN"` for a filter field, and a row that a page inserts or moves keeps its place in the store order | The user's approval and one-time code |
| scaffold | 0.0.180, one release of the whole working branch: the inputs, overlays, signals, lists, and places matrices, and the script that prints the recipe of an answer | The user's approval and one-time code |
| veneer | The skill files of `held/skills.patch`, which read the scaffold matrices, and the cases of `held/proofs.patch`, which prove them | The publish and the adoption of scaffold 0.0.180 |
| veneer  | 0.0.1, the first publish | The end of all work on veneer, by the user's ruling of 2026-12-27, then the user's approval |
