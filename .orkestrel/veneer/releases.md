# Owed releases

What each Orkestrel package still owes a fix, a merge, or a publish, by the user's request of 2026-12-27. Read this file at the start of a session and before each status report, and remind the user of every open row.

- Before work on a package, fetch its `origin/main` and read the version npm serves, and start from both.
- Before a publish, read which published packages name the package in `peerDependencies`: a range of `^0.0.N` admits that one version, so each of them owes a release in the same window.
- Add a row in the change that finds the debt. Delete the row after npm serves the release and `origin/main` holds it.
- Publish on the user's approval alone.
- List the packages this environment holds (scaffold, veneer, guide, form, lsp, markdown, html, table, test, capture) and a package that veneer needs directly. Another system runs the release waves of every other package, by the user's ruling of 2026-12-28: name such a package to the user when it blocks veneer, and prepare no release of it.

## Open

| Package | Owes                     | Waits for                                                                                    |
| ------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| table | 0.0.28, `data-table-filter="COLUMN"` for a filter field, and the scaffold pin `^0.0.179` | The user's approval and one-time code. Every gate passed on 2026-12-28 |
| scaffold | 0.0.180, the inputs matrix and its script in `enterprise-bootstrap`, commit `e564f33` | The user's approval and one-time code. Every gate passed on 2026-12-28 |
| table | 0.0.29, a row that a page inserts or moves keeps its place in the store order, on the working branch over `84fd89a` | The publish of 0.0.28 |
| scaffold | 0.0.181, the overlays, signals, lists, and places matrices, `account` and `emails` in the inputs matrix, and the recipe that the script prints, on the working branch over `e564f33` | The publish of 0.0.180, then the adoption in veneer |
| veneer | The skill files of `held/skills.patch`, which read the scaffold matrices, and the cases of `held/proofs.patch`, which prove them | The publish and the adoption of scaffold 0.0.181 |
| veneer  | 0.0.1, the first publish | The end of all work on veneer, by the user's ruling of 2026-12-27, then the user's approval |
