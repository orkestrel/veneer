# Owed releases

What each Orkestrel package still owes a fix, a merge, or a publish, by the user's request of 2026-12-27. Read this file at the start of a session and before each status report, and remind the user of every open row.

- Before work on a package, fetch its `origin/main` and read the version npm serves, and start from both.
- Before a publish, read which published packages name the package in `peerDependencies`: a range of `^0.0.N` admits that one version, so each of them owes a release in the same window.
- Add a row in the change that finds the debt. Delete the row after npm serves the release and `origin/main` holds it.
- Publish on the user's approval alone.
- List the packages this environment holds (scaffold, veneer, guide, form, lsp, markdown, html, table, test, capture) and a package that veneer needs directly. Another system runs the release waves of every other package, by the user's ruling of 2026-12-28: name such a package to the user when it blocks veneer, and prepare no release of it.

## Open

| Package  | Owes | Waits for |
| -------- | ---- | --------- |

| scaffold | 0.0.179: admits the member names of a replaced third-party class; keeps the render blocking of an entry script; refuses an upload that lacks its built files; names capture 0.0.36. Veneer reads 25 lint errors without it. | The user's code. Its release checks passed on 2026-12-28. Approved by the user on 2026-12-27, for npm and `main` |
| form     | 0.0.33: moves the focus to the refused field when a refusal arrives after the submission. Two example pages move it by hand without it. | Its release checks, then the user's approval and code |
| veneer   | 0.0.1, the first publish, and the `main` branch, which trails the working branch | The end of all work on veneer, by the user's ruling of 2026-12-27, then the user's approval |
