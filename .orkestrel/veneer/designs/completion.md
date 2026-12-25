# Completion: the plan to serve brokerage, terrain, and lloyds

**Status: proceeding from 2026-12-24.** The user ruled that day: "Find the most efficient way to go through everything to completion and use the perfection cycle to help you from orkestrel-harden". The Orchestrator reads it as the word this file waited for; `.orkestrel/veneer/plan.md` § Open decisions holds the confirmation, and § Sequence carries the stages as chunks S21 to S26. The status until that day follows.

**Status until 2026-12-24: held. The user ruled its decisions on 2026-11-25 (§ The user's rulings), then: "Fix the border now and hold the rest until until I say so. Be open for communication in case brokerage needs information from you but don't start the plan without my go ahead. In the meantime make sure to properly save the plan." § The ring alone is authorized. Nothing else here starts before the user's word.** The direction of 2026-11-25: "I don't want veneer to implement anything more yet but I want it to know and learn about them and this that I want, and I want it to plan for it and take into context them and this that I speak of so it can be ready for the time that I tell it to proceed, and I want it to tell me what it's plans are for completion accordingly." `.orkestrel/veneer/plan.md` § Sequence stands until then. `.orkestrel/veneer/research/applications.md` holds the inventory under this plan. The `planner` judged the draft once on 2026-11-25; the user's rulings then removed the WebKit, Vue, and early-release work.

## The user's rulings

| Decision | The user, 2026-11-25 | What it means here |
| --- | --- | --- |
| Browsers | "I don't care about any other browsers except chromium, chrome, and edge, forget about safari, Firefox, and any other browser." | The Chromium 153 floor stands with no fallback. No WebKit or Firefox work, proof, or scaffold unit. A phone means Chromium on Android; every iPhone browser is expected to run Safari's engine, so the engines don't run there |
| Focus ring | "Agreed as recommended, please get rid of the black ring, there's also always a black border/decoration around stuff in focus and I hate that, I think it's in brokerage not sure if it's still in veneer." | § The ring |
| Theme | "Agreed" | One Half for all three, with the blue by mode |
| Composables and Vue | "I was confused, and I'm looking to add Vue stuff after we finish with veneer, so not yet, since a vue composable would be an easy addition later anyway." | No Vue in this plan. § After completion |
| The six pages | "Agreed" | Mail, Board, Documents, Dispatch, Launch, and Accounts with Records stop where they are |
| Releases | "Finish veneer first" | One release, at the end. The standing permission to commit and push holds until it |

## The ring

Done on 2026-11-25 as the unit `ring` (`.orkestrel/veneer/plan.md` § State).

- **What the user sees** is the browser's own focus outline, `outline: auto`, which Chromium draws near black. Bootstrap replaces it on buttons, fields, nav links, page links, and close buttons, and leaves it on a plain link, a dropdown item, an actionable list row, a summary, a scroll region with `tabindex="0"`, and a heading or a region that takes focus by script.
- **It is in Veneer.** The work of 2026-10-15 removed Veneer's own black ring and left the browser's. The guard accepts it: `collectHeavyRings` in `tests/setupBrowser.ts` looks for a solid 4-pixel ring alone, and `collectBareFocus` counts `auto` as shown.
- **The change.** In `./styles`, every element that can take focus draws the pack's ring, and the browser's outline shows nowhere: the default pack draws Bootstrap's halo, and One Half a 2-pixel ring in its own blue, never black. A heading or a region that takes focus by script and is no Tab stop draws none. `./bootstrap` stays byte for byte (P1), and forced colors keep system colors.
- **The color.** In light, the pack's primary, `#0177a9`: 4.78, 4.37, and 3.96 on the body, tertiary, and secondary surfaces. In dark the primary falls under 3 on two surfaces (3.06, 2.65, 2.42), so dark takes the scheme's own blue, `#61afef`: 5.92, 5.13, 4.69. All are computed, and stage 1 reads them in the browser.
- **The proof.** The sweep fails on any `auto` outline on every control Tab reaches and every target script focuses, in light, dark, the default pack, and One Half, beside a planted one. P5 and the `focus` rule change in the same unit.

## The labels

The user ruled on 2026-12-24: "the buttons have too much words like what runs here and see plans, go for more intuitive buttons, less is more, there are plenty of icons that everyone recognizes, and for the most part a single word makes sense, at most would be 2 when really needed". The Orchestrator fixed the following rule the same day, and `readLabelFindings` in `tests/setupBrowser.ts` checks it over the whole shell.

1. **One word.** A command control (`button`, `a.btn`, a button-type `input`, a `dropdown-item`) shows one word: the verb (`Save`, `Edit`, `Remove`) or the noun it opens (`Plans`, `Log`, `Filters`). The heading, card title, row, or caption beside the control names the object; the control never repeats it.
2. **An icon alone.** A control shows an icon and no word only where the glyph is one of this set and the control sits in a toolbar, a table row, an input group, or a header: close `x-lg`, menu `list`, search `search`, add `plus-lg`, edit `pencil`, remove `trash`, copy `copy`, download `download`, upload `upload`, settings `gear`, more `three-dots`, filter `funnel`, refresh `arrow-clockwise`, show and hide `eye` and `eye-slash`, about `info-circle`, help `question-circle`, previous and next `chevron-left` and `chevron-right`, up and down `arrow-up` and `arrow-down`, full screen `arrows-fullscreen`, print `printer`, the color modes light `sun`, dark `moon-stars`, and system `circle-half`, and drag `grip-vertical` on a handle that is `draggable`. It carries an `aria-label` of one or two words and a `title` equal to it. Where the control hosts a Bootstrap tooltip, the engine holds that `title` in `data-bs-original-title` while the tooltip lives, and the tooltip shows the name.
3. **An icon with a word.** The primary action of a bar or card can show an icon before its word. The primary action of a card or form always shows a word.
4. **Two words.** A button shows two words only where one word names nothing or names two sibling controls alike, and the label stands in `TWO_WORD_LABELS`. A menu item can show two words. No command shows three.
5. **A variant specimen.** A specimen button that exists to show a variant shows the one word that differs among its siblings (`Light`, `Static`, `Start`, `Above`); the figure's caption names the component.
6. **The accessible name.** The visible label is the accessible name. A control takes an `aria-label` only where it shows no word, or where another control in the same region shows the same word; that name starts with the visible word (`Remove manifest.pdf`). The name of a control that shows no word holds at most two words beyond the words its own row (`li` or `tr`) already shows.
7. **Content is exempt.** A control that names content keeps its content: a tab, an option, an accordion header, a list row, a navigation or page link, and a person, format, or status in a menu. The check skips each by its class or role.
8. **Fixed names.** The page-head button reads `About` behind `info-circle`. Sign in: `Plans`, `Fill`, `Forgot password?`, and the tabs, forms, and submit buttons `Sign in` and `Register`. An armed confirmation keeps its resting word and its width: the button takes the danger fill, and the status sentence beside it states what the second press does. A wider armed label moves the neighboring button out from under a press (measured on Settings, Workspace, Prices, and Records on 2026-12-24).

## The philosophy

The user ruled these for every application on 2026-11-25, and Veneer plans under them:

- Give people the foundation and the tools, and never work them into a corner. An engine offers; the application decides. No engine saves, stores, files, retries, or reorders by itself. Bootstrap's own defaults stand (B1): a toast that hides itself is Bootstrap's, and an application keeps one open in markup.
- Nothing automatic, prescriptive, or judging; nothing that nudges or preempts. Veneer ships no hint, tour, suggestion, or greeting, and no default a person must undo.
- Show work happening. Every engine that starts something says it started, and says how it ended.
- Simple over complete. A part earns its place when an application deletes code or a defect by taking it.
- Stock Bootstrap classes, with no custom or inline style in an application. Solid active states, never a light tint with an edge bar. Never a black focus ring. Beautiful, professional, and right on a phone.

A part that breaks one of these is refused, whatever asked for it.

## What completion means

Veneer is complete when each part brokerage, terrain, and lloyds would take is proved in Veneer's own reference at a phone's width, in light and dark, on Chromium; when the black outline shows nowhere; and when the package is published with every claim it makes proved. Adoption follows, each application's own work, opened by the user. The showcase stops growing and stays the reference that proves the parts.

## What changes in the present plan

| Chunk | Proposal | Why |
| --- | --- | --- |
| S14, the reference milestone | Keep, first, with the Board paint, P6's sentence, and gap 85 under D4 | It closes the tree the rest builds on, and it is nearly done |
| S15, examples, pages, and shell | Shrink to `prices` as the ledger, `files`, `access`, and the shell | The applications replace the Harborline pages as consumers (the user's ruling) |
| The gaps whose only consumer is a stopped page (9, 10, 11, 17, 27, 32, 45, 46, 49, 50, 61) | Close each on its reference specimen, by adding to § Closing a gap: "When the consumer is a page this plan stops (Mail, Board, Documents, Dispatch, Launch, Accounts with Records), close the gap on its reference specimen's proof and its sitting's record, and file one `ideas.md` row naming the page and the workaround it keeps." | A stopped page is no longer what proves a part |
| Gaps 5, 6, and 70 | Close at the kept unit; the stopped pages' halves take an `ideas.md` row | Each has one kept consumer |
| Gap 84, gap 48 | Retarget their triggers: 84 to Sign in or an adopting application, 48 to stage 5's capture | Their triggers name pages that stop |
| S16, the whole matrix and the re-verdict | Shrink to one capture and one verdict over the reference, the shell, and the kept examples. The stopped pages keep their page tests and are named unjudged | Stage 1 changes every frame, so no earlier frame of a stopped page stays current (V3) |
| S17, platform evidence | Keep as it stands: the `checker` pass at stage 5, and any Android or headed reading the user takes | The user ruled the browsers |
| S19, the skill trials | Keep as it stands | Adoption follows the release, so it can't be the trial |
| S20, publication | Keep: one release at the end | "Finish veneer first" |
| Candidates C13 to C18, the scope reservation, grids, calendars, charts, page-wide drop as an engine | Stay out | No application asks, or a recipe serves |

### Claims that change

The claim rows are what the user's word to proceed ratifies; a change to one is a rescoping the ledger records.

| Claim | Change |
| --- | --- |
| Stock showcase | Closes at stage 0 for the reference and at stage 5 for the shell, Prices, Files, Sign in, and Settings |
| Gaps | "and no reference specimen, kept example, or shell keeps a workaround an adopted mechanism replaces; each workaround a stopped page keeps is a row of `ideas.md`" |
| Task behavior, Rendered acceptance | Scope: the reference, the shell, and the kept examples |
| New: Focus | No element that takes focus shows the browser's own outline, in either pack and either mode |

### The request's ideas

| Idea | Proposal |
| --- | --- |
| 460 | Declined by the user's browser ruling |
| 461 | Declined as an engine (E1); its ring is idea 470 |
| 462, 469, 471 | Stage 2 |
| 463, 466, 467 | Recipes at stage 4; no clock, count, or transaction in an engine |
| 464 | Declined: Collapse and the application's flag |
| 465 | Declined after one reading |
| 468 | Stage 1: the purple role, the page token, and the blue by mode; the monospace stack is the application's `--bs-font-monospace` |
| 470 | Stage 1 |
| 472 | Stays a follow-up; no application takes Follow |

### The open gaps

| Gap | What closes it |
| --- | --- |
| 2 | A device reading by the user, or open and unverified in the guide |
| 5, 62, 70 | `access`, stage 5 |
| 6 | `files`, stage 3; the working line's recipe uses it at stage 4 |
| 9, 10, 11, 17, 27, 30, 45, 46, 49, 50 | The reference specimen's proof. The row recipe at stage 1 names `list-group-rows` as its host (49); whether the reference lists call the showcase's own helper is read before 50 closes |
| 12 | The shell's adoption of `mw-measure`, stage 5 |
| 15 | Deferred, its trigger unchanged |
| 25, 54 | `files`, stage 3 |
| 32 | The reference proof, with the navbar bar row re-derived at stage 1 |
| 38 | A headed reading by the user, or open and unverified in the guide |
| 48 | `@orkestrel/test`, then stage 5's capture |
| 61 | `@orkestrel/form`'s proof and the `form-state` record |
| 63, 64, 65, 66, 67 | `prices`, stage 3 |
| 83 | `@orkestrel/capture`; holds no stage |
| 84 | Deferred to its retargeted trigger, else D4 at stage 5 |
| 85 | D4 at stage 0; reopens when a consumer needs another empty-area height |
| 88 | `@orkestrel/form`; holds no stage |

## The stages

A unit is one writer and one review. Each stage ends with the tree-wide gates, the showcase rebuilt, and a push. The spend ceiling of 2026-11-22 doesn't cover this plan; re-derive it at the start. The lane protocol of 2026-11-23 stands, so brokerage has priority.

| Stage | What lands | The proof that decides it | Size |
| --- | --- | --- | --- |
| 0. Close the reference | S14's closing pass; the Board paint and P6's sentence; gap 85 | The gates S14 names | small |
| 1. The look | The ring, first; One Half with the purple role in the classes brokerage uses, a page token, and the blue by mode; the ring around a compound field (idea 470); the recipes as one reference section and one skill chapter; print | § The ring; every bar of the pack in both modes; a token-by-token difference list against brokerage's compiled palette; the recipes' frames in four variants | medium, 5 units |
| 2. The field | Listbox: a pinned row, a locked row, an option held by its value, Enter for the text in the field, a state event, and filtering while composing | The cases by keystroke, at a phone's width, with the composition driven through the browser protocol | medium, 4 to 5 units |
| 3. The ledger | `prices` and `files`; recipes for a page-wide drop and a wide table a keyboard can scroll | The ledger's journey at 390 and 1280 | medium, 3 units |
| 4. Work in progress | Recipes for a working line's stable lines, a button that becomes a receipt, and a count that moves nothing beside it; a color mode that resolves the system's and a choice the application passes, paints the root, and reports a change | The states spoken and seen; a root that paints before the first frame | small, 2 to 3 units |
| 5. Close | `access`, the shell, one scoped capture and verdict, the Evidence `checker` pass, the skill trial, the falsify round, the release, the debrief | The claims | medium, 5 units |

Stage 4 waits for brokerage's asking and changes screens, and can move ahead of any stage after 1.

## After completion

- **Adoption.** brokerage takes the sheets and drops its palette and its three focus rules, which the user allowed on 2026-11-25 ("allow brokerage those three rules, just until it adopts Veneer"), then its overlays and its bar's list; terrain and lloyds drop Halfmoon, their toasts, and their ledger code at a visit the user opens.
- **Vue.** The user adds it after Veneer is finished. The ground for it: the Vue face dropped on 2026-10-28 was empty, so the ruling cost no code. A Vue workspace is held at TypeScript 6 by the checker that reads `.vue` files, and a composables-only face holds none, but scaffold holds any workspace that selects Vue. Every engine has one shape, a factory with `destroy()`, so one composable constructs on mount and destroys on unmount, and the rest are a few lines over it. No Veneer proof renders under Vue, so each composable owes one for a re-render while open and an unmount mid-transition. The row stays a recipe: one inside, five hosts. Until then brokerage keeps its `useHost` and passes Veneer's factories as `create`.

## How brokerage and Veneer work together

- **brokerage sends,** when a screen's design settles and again when it lands: the files; captures in light and dark at 390 and 1440; what it wrote by hand that a library could own, with its length; each contrast reading under a bar; what a person said about it. brokerage asks when it chooses.
- **Veneer answers** in the same turn, reading only: the counterpart and its proof, or the gap and its idea number; what to copy now; what not to build. It takes no lane ticket, edits nothing in brokerage, and files what it learned in `ideas.md`.
- **Neither approves for the user.** A disagreement about the look or a rule goes to the user with a picture of both.

Under the delegation of 2026-11-16 the `planner` settles the rest at the start: the purple role's and the page token's shape, the ring's mechanism, the ideas' disposition, the gap closing rule, and the claim rows.
