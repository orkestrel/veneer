# Owed releases

What each Orkestrel package still owes a fix, a merge, or a publish, by the user's request of 2026-12-27. Read this file at the start of a session and before each status report, and remind the user of every open row.

- Before work on a package, fetch its `origin/main` and read the version npm serves, and start from both.
- Add a row in the change that finds the debt. Delete the row after npm serves the release and `origin/main` holds it.
- Publish on the user's approval alone.

## Open

| Package  | Owes                                                                                                                                                      | Waits for                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| scaffold | A release with `00d22e0`, which admits the member names of a replaced third-party class, and `c9f88a3`, which keeps the render blocking of an entry script. Both sit on the branch `claude/sleepy-ritchie-b123kc`; 0.0.178 holds neither. Veneer reads 25 lint errors without the first. The branch holds `main` at 0.0.178. | The other three releases on `main`, whose guides it copies, then its release checks, then the user's code. Approved by the user on 2026-12-27 as 0.0.179, for npm and `main` |
| test     | 0.0.71: `readName` for the nine roles it leaves out and for nested collections; `readAnimations` without scroll-driven animations                          | The user's code                             |
| table    | 0.0.27: hidden rows of an authored table stay in the body; the page checkbox is disabled in an empty view                                                 | The user's code                             |
| table    | A filter hook that waits for an input method, which five example pages write by hand                                                                      | The user's ruling on the proposal           |
| form     | 0.0.32: `readForm` reads a form document from markup                                                                                                      | The user's code                             |
| veneer   | 0.0.1, the first publish, and the `main` branch, which trails the working branch                                                                          | The end of all work on veneer, by the user's ruling of 2026-12-27, then the user's approval |
