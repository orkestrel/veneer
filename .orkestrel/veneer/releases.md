# Owed releases

What each Orkestrel package still owes a fix, a merge, or a publish, by the user's request of 2026-12-27. Read this file at the start of a session and before each status report, and remind the user of every open row.

- Before work on a package, fetch its `origin/main` and read the version npm serves, and start from both.
- Add a row in the change that finds the debt. Delete the row after npm serves the release and `origin/main` holds it.
- Publish on the user's approval alone.

## Open

| Package  | Owes | Waits for |
| -------- | ---- | --------- |
| scaffold | 0.0.179: admits the member names of a replaced third-party class; keeps the render blocking of an entry script; refuses an upload that lacks its built files. Veneer reads 25 lint errors without it. | Its release checks, then the user's code. Approved by the user on 2026-12-27, for npm and `main` |
| scaffold | `tests/src/bin/CLI.test.ts` starts a shared registry in one group and closes it in another, so a run filtered by title fails cases that pass in the whole file | The release after 0.0.179; tests only |
| veneer   | 0.0.1, the first publish, and the `main` branch, which trails the working branch | The end of all work on veneer, by the user's ruling of 2026-12-27, then the user's approval |
