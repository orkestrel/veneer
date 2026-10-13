# Showcase redesign campaign

Opened 2026-10-12 at `4a4ce42` on `main`. The user's instruction: redesign the browser showcase with the `enterprise-veneer` skill, update the showcase and the skill with whatever is missing, adapt the journeys and tests to the design while keeping every claim they prove and adding better ones, and make the page beautiful and clearly better than the Elements and Mailbox showcases. The styles layer opens after this campaign closes.

## Goal

A redesigned `showcase/browser.html`, built from `app/browser`, that a developer reads as beautiful and distinctive, whose every control keeps working for real, with the journeys, entity proofs, factory proofs, section census, guide, design context, behavior contract, and the canonical `enterprise-veneer` skill updated to match.

## Exit criterion

The campaign ends when all of the following hold, in this order:

1. The design round (planner on Opus, analyst on Astra, one brief, blind) is reconciled into the unit plan below.
2. Every unit in the plan is implemented, integrated serially on the main checkout, and committed.
3. One `orkestrel-falsify` round on the integrated result returns `VERDICT: PASS`, or its `BROKEN` findings are repaired and the repaired claims re-audited.
4. One `orkestrel-polish` verdict round over the regenerated capture portfolio (`CAPTURE=1 npm run test:journey`, all four variants) returns `CONVERGED`, or its confirmed findings are fixed and re-verdicted once.
5. `verifier` runs the tree-wide gates once, bare: `npm run format:check`, `npm run lint:check`, `npm run check`, `npm run build`, `npm test`; every gate exits 0.
6. Both standalone pages are rebuilt (`npm run build:showcase`, `npm run build:showcase:vue`) and committed.
7. The `enterprise-veneer` skill change is committed in the scaffold checkout, and this file is deleted in the acceptance commit.

## Routing ledger

| Dispatch | Role | Engine | Transport | Result |
| --- | --- | --- | --- | --- |
| Contract inventory | scout | Haiku 5.5 | Explore agent | `tmp/units/showcase-contract.md` |
| Design, subjective | planner | Opus 5.5 | Workflow `wf_961ff818-645` | pending |
| Design, objective, round 1 | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/showcase-design.jsonl`, 358,926 ms | stopped under the deviation contract: the unqualified contrast bar conflicted with unchanged stock specimens; ruled in `tmp/units/showcase-design-brief-2.md` |
| Design, objective, round 2 | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/showcase-design-2.jsonl` | `tmp/units/showcase-design-analyst-2.md`; reconciled with the planner into `tmp/units/showcase-design.md` |
| Phase I writers A2, A3, A4 | opus, builder, builder | Opus 5.5, Sonnet 5.5, Sonnet 5.5 | Workflow `wf_c9adfd26-eb1`, 972,402 ms, 3 of 3 returned | integrated and committed as `90f7423` after the Orchestrator's repairs (rulings 3–6) |
| Observation run `app:browser` after phase I | verifier (Orchestrator-run) | — | `tmp/units/phase1-app-browser.log` | 369 of 392 passed in 244.6 s; 23 red, all predicted or ruled; the layer case passed under load this time |
| Phase II writers T1, T2 | astra | GPT-6 Astra | `codex exec` journals `tmp/codex/T1.jsonl`, `tmp/codex/T2.jsonl`, cap 7,200 s each | stopped by the Orchestrator at about 15 minutes after the user's redirect (below); partial edits to `constants.test.ts`, `index.test.ts`, `templates.test.ts`, and `setupBrowser.ts` stay in the tree uncommitted and typecheck |
| Phase II writer T3 | builder | Sonnet 5.5 | Workflow `wf_d27f416d-6c5` | stopped with T1 and T2; no file written |

| Design round 3, subjective | planner | Opus 5.5 | Workflow `wf_762abb0c-15b`, 1,617,455 ms, brief `tmp/units/showcase-design-brief-3.md` | `tmp/units/showcase-design-planner-3.md` |
| Design round 3, objective | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/showcase-design-3.jsonl`, 854,822 ms, wrapper `tmp/codex/showcase-design-3-brief.md` | `tmp/units/showcase-design-analyst-3.md`; tree unchanged |
| Design round 3, reconciliation | Orchestrator | — | — | `tmp/units/showcase-design-3.md`: 18 rulings, names, units in seven waves |
| Wave 1 writer S | astra | GPT-6 Astra | `codex exec` journal `tmp/codex/S.jsonl`, 635,327 ms | stopped under its deviation contract: `configs/app/tsconfig.browser.json` includes `tests/`, so deleting `WORKBENCH_CLASS_NAMES` broke two test imports it may not touch. Landed types, data, factories, routing, templates, six controller skeletons, and the sheet deletion; not the fragments, runs, build, or readings. The Orchestrator removed the retired import and census entry from `tests/app/browser/factories.test.ts` and `integration.test.ts` (the ruled census: registry classes, the slide marker, icon tokens) and the typecheck exits 0 again. S staged its six new files; kept. |
| Wave 1 writer S2 (successor), Astra start | astra | GPT-6 Astra | `codex exec` journal `tmp/codex/S2.jsonl` | stopped by the Orchestrator after about two minutes when the user redirected engines to Claude; it had written three page fragments (accounts, dispatch, mail), kept for the Opus successor to review |
| Wave 1 writer S2 (successor) | opus | Opus 5.5 | Workflow `wf_4bc49e46-6f5`, 1,136,292 ms, brief `tmp/units/S2-brief.md` | `tmp/units/S2-report.md`: six fragments landed with their ids and hooks, ruling 18 verified, build green, 16 rendered readings (body active after a fresh load, heading after an in-app arrival, 15.75px pill gap), every red case predicted except SHO:1456 (round 1 predicted it); one acceptance conflict: the routing case's line 266 asserts the pre-ruling-18 focus, left to T1 |
| Ruling 19 (sticky banner) | Orchestrator | — | `app/browser/factories.ts`, `Showcase.ts`; probe `tmp/units/sticky-probe.ts` | applied after S2 and committed as `3468ea5` (wave 1) and `234e0c0` (rail aligned at rest through `gy-lg-5` and `mt-lg-0`): banner 43px from md, rail body 48px when stuck and level with the main content at rest, brand link reachable through the band, drawer unaffected |
| Ruling 19 (fixed banner) | Orchestrator | — | `app/browser/factories.ts`; probe `tmp/units/sticky-probe.ts` on `#buttons` and `#clearfix` | the user's sixth message showed rail pills through the banner at a short page's end; the banner is now `fixed-top` (z-index 1030) with the skip link inside and `mt-5` on the body, the pointer pass-through removed; committed (see `git log`), measured at 1280, 992 × 480, and 390 |
| L1 level tab panes (library) | opus | Opus 5.5 | Workflow `wf_cf2edbfd-804`, 673,193 ms, brief `tmp/units/L1-brief.md` | `tmp/units/L1-report.md`: `level` on `tab-content` in the `components` layer with a zero-minimum track (sound deviation), three registry names, five proofs; styles 72, guides 20, conformance 106 green; committed (see `git log`) |
| Unit W (first start) and X design lane (first start) | opus, planner | Opus 5.5 | Workflow, failed at once on the session limit ("resets 3:30pm") | no file written; re-dispatched after the theme redo (W) and beside the theme design round (X design) |
| Theme audit | Orchestrator | — | `tmp/units/onehalf-contrast.ts` (measured ratios), the compiled Bootstrap literal inventory | `tmp/units/themes-audit.md`; the draft committed as the checkpoint `Draft the One Half theme packs before the audit` |
| Theme design round, subjective, and X design lane | planner ×2 | Opus 5.5 | Workflow `wf_6d2e73e6-b6e`, 2,160,242 ms, briefs `tmp/units/themes-design-brief.md` and `tmp/units/X-design-brief.md` | `tmp/units/themes-design-planner.md` (759 lines), `tmp/units/X-design.md` (400 lines) |
| Theme design round, reconciliation | Orchestrator | — | — | `tmp/units/themes-design.md`: rulings T1–T10 (mechanism B in `components/_paint.scss` over `:where(:root)` defaults; 98 tokens; Bootstrap's inks stand and fills step; one `one-half` pack derived at compile time under asserted bars; strict proofs; a single One Half toggle in a Theme group; two storage keys; the Matrix family's pack phase with 40 captures); X addenda rulings 30–34 appended to `tmp/units/showcase-design-3.md` |
| Theme design round, objective, Astra start | analyst | GPT-6 Astra | `codex exec` journal `tmp/codex/themes-design.jsonl`, wrapper `tmp/codex/themes-design-brief.md`, 16,991 ms | bench dark: `turn.failed` with "You've hit your usage limit … try again at Oct 18th, 2026 7:31 PM"; no file written |
| Theme design round, objective, fallback | analyst | Opus 5.5 (fallback, bench dark) | Workflow `wf_0b19dae8-ed0`, 2,338,045 ms, brief `tmp/units/themes-design-brief.md` read as the objective lane | `tmp/units/themes-design-analyst.md` (816 lines): confirmed F1–F7, added F8 (`text-bg-*` ink is an unlayered important literal), F9 (draft rules erased validation paint), F10 (`retune` widened) |
| Wave T1: L themes-library and W | opus ×2 | Opus 5.5 | Workflow `wf_f186d02c-571`, 2,786,868 ms, briefs `tmp/units/themes-library-brief.md`, `tmp/units/W-brief-2.md` | `tmp/units/L-report.md` (98 tokens, 44 classes, the `one-half` pack, 6 paint cases, strict themes proof with 133 bar rows, reader fixture 0 mismatches, planted palette refused); `tmp/units/W-report.md` (rename ledger, copy outputs, bars within 1 px, level readings, autocomplete census, Fill, underlines, `FILE_KINDS`; a Mail `hidden` defect fixed; shared patches to `Showcase.#announce` and the Contents search applied by the Orchestrator). Orchestrator gates: `npm run check` 0, `format:check` 0, styles project 0, `src:core`+`setup`+`conformance`+`integration` 0, guides 0, scoped lint 0, `build:showcase` 0; `test:distribution` 1 on three pre-existing `./browser` consumer cases (`@orkestrel/form` exports no `./browser` under the consumer's conditions; `src/browser` untouched). Rendered read: `tmp/units/themes-capture.ts` → `tmp/units/themes/*.png`, 10 views × 2 modes × 2 widths under `data-vn-theme="one-half"`: body `#fafafa`/`#282c34`, primary `#0177a9`/`#447aa7`, every button, badge, table, and list item follows the pack |
| Wave T1 commit | Orchestrator | — | — | `8c1d95a` |
| Wave T2: A themes-app, X, C | opus ×2, builder | Opus 5.5, Sonnet 5.5 | Workflow `wf_0f56d6b2-95d`, 2,349,124 ms, briefs `tmp/units/themes-app-brief.md`, `tmp/units/X-brief.md`, `tmp/units/C-brief.md` | `tmp/units/A-report.md` (the toggle, two keys, quota refusal proof, four-combination header contrast, the sweep: two One Half defects, Launch navbar 0.65-alpha emphasis ink 3.78 light and sample `code` on info subtle 4.14 dark, two Bootstrap-only page defects; `gap-1` fallback, 2.9 px slack at 390); `tmp/units/X-report.md` (Files and Workspace rebuilt, every ruling-34 reading holds, `vr` never wraps; gap: `hidden` under a display utility); `tmp/units/C-report.md` (54 specimen fields). Orchestrator: ruling 35 applied (`[data-workbench-body]` hook, rest offset in `#arrive`; measured: pills at 72 after every arrival at 1280 and 390, scrollY 0 for top-of-page carriers); `text-reset` on the sample `code`, `text-body-secondary` on the article figcaption; gates `check` 0, `format:check` 0, app lint 0, `build:showcase` 0; captures through the real toggle under `tmp/units/themes/` |
| Wave T2 commit | Orchestrator | — | — | see `git log` (the commit after `8c1d95a`) |
| Wave T3: L2 pack bars and P journeys | opus, builder | Opus 5.5, Sonnet 5.5 | Workflow `wf_6a72555c-5d1`, 4,586,238 ms, briefs `tmp/units/themes-library-2-brief.md`, `tmp/units/themes-journeys-brief.md` | `tmp/units/L2-report.md` (emphasis stepped for the 0.65 navbar ink: light `#1f2024`; code `#952294` light, `#e0b5ec` dark on eleven surfaces; 144 bar rows; the sweep case green); `tmp/units/P-report.md` (the Matrix pack case on ten destinations × four variants, 40 images; the `pack` statechart; J1 and J2; every sweep reading ≥ 4.5; the journey suite's 344 pre-existing reds are wave 3's; three `setupBrowser` patches, of which the Orchestrator applied `openContents` on `[data-workbench]` and the focusable skip-link exclusion, leaving the helper move to T0). Orchestrator gates: `check` 0, `format:check` 0, lint 0, styles 0, `setup`+`conformance`+`integration` 0, guides 0; `setup:browser` 13 red, all pre-existing `.workbench` drift in the test file (T0) |
| Wave T3 commit | Orchestrator | — | — | see `git log` |
| Wave T4 commit | Orchestrator | — | — | `35178be` after `check`, `format:check`, lint, guides, `src:core`+`src:browser`, styles, `setup`+`conformance`+`integration` all 0 (distribution: the three pre-existing consumer cases only); both pages rebuilt |
| Wave T5: AC2 Palette and AC3 Mail To | opus, builder | Opus 5.5, Sonnet 5.5 | Workflow `wf_bab3799d-80c`, 2,275,856 ms, briefs `tmp/units/AC2-brief.md`, `tmp/units/AC3-brief.md` | `tmp/units/AC2-report.md` (`Palette` over a borrowed or owned Modal, the shortcut, recent copies, activation after `hidden.bs.modal` with focus restored, 1,348 browser proofs green; gaps 35–36); `tmp/units/AC3-report.md` (Mail To suggests seven correspondents, the port specimen with sixteen folded names, ten Mail proofs and three specimen proofs green, readings: popup at the field's width 2 px under it, 44 px options at 390, focus kept through a tap). Orchestrator: applied AC2's surfaces patch (palette options share the pointer guard and touch target, with a control in the surfaces proof) and AC3's `PAGE_SECTIONS` patch (the Mail runs and links name the Autocomplete); gates `check`, `format:check`, lint, guides 0 before the patches |
| Wave T5 commit | Orchestrator | — | — | `6151519` after `check`, `format:check`, lint, guides, `src:core`+`src:browser` (1,348), styles (96), `setup`+`conformance`+`integration` (292), Mail (10) all 0; rendered reads `tmp/units/themes/mail-suggestions-{1280,390}.png`, `autocomplete-specimen-{1280,390}.png` through the preview; both pages rebuilt |
| Wave T6: AC4 Go to, the Contents matcher, the palette specimen | opus | Opus 5.5 | Workflow `wf_9178cad5-517`, 1,829,442 ms, brief `tmp/units/AC4-brief.md` | `tmp/units/AC4-report.md`: Go to built over the Contents destinations with Recent and parity proofs, the Contents matcher and Enter, the command-palette specimen running `--copy`, `--fullscreen`, and a link; stopped under the deviation contract on an engine defect: the palette's shortcut refused on `.modal.show` (the six frozen specimen modals carry it) and missed the `.offcanvas-lg` drawer; the Orchestrator applied its hypothesis (refuse on `[aria-modal="true"]`, which only the engines write while open) with controls in the Palette proof and the guide sentence; gap: the fullscreen plugin writes `aria-pressed` on a palette option (folded into AC5) |
| Wave T6 verification and commit | Orchestrator | — | Palette proof 15 (two new controls: a frozen `modal show` in flow refuses nothing; a shown `offcanvas-lg` refuses), the four Go to cases, guides, lint, format all 0; rendered reads `tmp/units/themes/go-to-{open,filtered,recent}-1280.png`, `palette-specimen-1280.png` (Control+K opens with 93 destinations; `sortable` and Enter land with the heading focused; Recent lists the last destination) | see `git log` |
| Wave T7: AC5 Combobox | opus | Opus 5.5 | Workflow, brief `tmp/units/AC5-brief.md` (with the fullscreen `aria-pressed` fix) | pending |
| Wave T4: AC1 Listbox and Autocomplete | opus | Opus 5.5 | Workflow `wf_15900c6a-641`, 3,071,951 ms, brief `tmp/units/AC1-brief.md` | `tmp/units/AC1-report.md`: the gate held with one sound deviation (the dropdown spacer sits only on the side facing the field and the clamp subtracts it, so a clamped frame never overlaps the field); `Listbox`, `Autocomplete`, five helper leaves, plugin and factory, two partials, `HIGHLIGHT_NAMES` and the listbox token, 1,331 browser proofs green, 95 styles proofs green, guides green; `setup:browser` 13 red, the same pre-existing drift |
| Autocomplete design round, subjective and objective | planner, analyst (Opus fallback, bench dark) | Opus 5.5 ×2 | Workflow `wf_dd38a3aa-cb5`, 1,756,200 ms, brief `tmp/units/autocomplete-design-brief.md`, read-only beside wave T2 | `tmp/units/autocomplete-design-planner.md`, `tmp/units/autocomplete-design-analyst.md`; reconciled into `tmp/units/autocomplete-design.md` (U1–U10: `Listbox` core with `Autocomplete`, `Palette`, `Combobox` over it; author-written roles and `autocomplete="off"` refused when absent; manual popover anchored by the sheet; focus kept in the input; `vn-match` highlight; Mail To, Go to over the Contents destinations through the engine Modal with Ctrl+K, two specimens; units E1, E2, S1, S2, conditional E3 and S3) |
| Wave 2 writers E1–E5, P1–P6 | opus ×6, builder ×5 | Opus 5.5, Sonnet 5.5 | Workflow `wf_9f6a255d-bae`, 1,942,884 ms, 11 of 11 returned, briefs `tmp/units/<unit>-brief.md` with `wave-2-common.md` | reports `tmp/units/<unit>-report.md`; typecheck, formatter, and build green after integration; every red case a ruled reading, a shell reading (`clickContents` at lg on examples), or the deleted-sheet import; E3's Records narrow case red by 8px from a wrapping title, repaired by `text-nowrap` on the title span; optional patches (schemas into `constants.ts`, up and down icons) carried into W; library gaps raised: doubled validation sentences and the password reveal (Form binding), focus return on Offcanvas and Dropdown (engine), sticky offset, scrollspy end activation (gap list) |

## User note (2026-10-12, twelfth message: arrival clearance)

Browsing the preview while wave T2 ran, the user showed the Examples switcher flush under the banner after changing pages: an in-app arrival scrolls the carrier to the banner's bottom edge with no breathing room, while at rest the content starts 72 px from the top. Ruled as addendum 35 to the round-3 ruling: the arrival offset is the larger of the banner height and the body container's rest offset (computed `margin-top` plus `padding-top`), read through a `[data-workbench-body]` hook; applied by the Orchestrator after wave T2 (unit A owns the two files meanwhile) and proven by wave 3's T1 at both widths.

## User note (2026-10-12, eleventh message: the Autocomplete family, and the theme switch)

While wave T2 ran, the user said the browser's autocomplete does not work well on mobile and asked for our own way: a mix of a text or search input and a dropdown, as an Autocomplete implementation in the engine that opens the door to a Combobox and perhaps a Command palette like an IDE's. Ruled as a new design round (planner on Opus, objective lane on Opus while the Astra bench is dark; brief `tmp/units/autocomplete-design-brief.md`), read-only beside wave T2; its units follow the theme units and precede or join wave 3 as the ruling sequences them. The user also said they see no way to switch between One Half and Bootstrap's own theme in the app: the committed page at `8c1d95a` still carries the draft's two pack buttons, which the single-pack library no longer answers; unit A, running in wave T2, replaces them with the ruled "One Half" toggle in a Theme group beside Light and Dark (ruling T7), and the rebuilt page after T2 shows it.

## User note (2026-10-12, tenth message: the One Half themes)

The user resumed after a session-limit stop and asked, before the campaign continues, for a rigorous audit and redo of the One Half theme work another session on another model left uncommitted (two packs, a component retune mixin, app theme-pack buttons, proofs, guide text), under that session's instructions: One Half Light and One Half Dark from https://github.com/sonph/onehalf, the scaffold rules strictly, the app updated to use them, the `enterprise-veneer` skill, and "go all-in with the theme colors … make sure they work correctly in all modes and they have the proper contrast". The Orchestrator committed the draft as the checkpoint `Draft the One Half theme packs before the audit`, wrote the audit `tmp/units/themes-audit.md` (F1 packs write component rules against `styles.md:36`; F2 two single-scheme packs instead of one pack with light and dark maps and an orthogonal app Theme choice; F3 measured contrast failures of the raw hues as text on the light body and of white ink on every fill; F4 lint-red and draft-model proofs, guide, and roadmap; F5 no pack × mode proof or capture coverage; F6 run-time `color-mix` where compile time would do; F7 the banner's second button group at 390), and opened a design round (planner on Opus, analyst on Astra, blind, brief `tmp/units/themes-design-brief.md`). Unit W and the X design lane resume after the redo lands; the X design lane, being read-only, runs beside this round.

## User notes (2026-10-12, ninth message)

The user added: the browser prefilled the Contents search with a saved email (ruling 25: every input declares `autocomplete`, credentials get their real tokens, searches and sample fields `off`, plus a census proof); the Sign in page should fill itself rather than offer a copy (ruling 26: a "Fill" button in the sample-account alert writes both fields through the Form); the Sortable list specimen's glyph handles are underlined because Bootstrap 5.3 underlines `btn-link` (ruling 27: `text-decoration-none` on every glyph-only link button, including the Board's); Files and Workspace get a redesign (ruling 28: one Opus design lane after wave 2 with captures, then unit X implements before wave 3). W carries 25–27.

## User notes (2026-10-12, seventh and eighth messages)

The user accepted the fixed banner and added: copy feedback lands far from its button (ruling 20: an inline output after every copy button, written by the shell's announcer); button wording must be minimal (ruling 21, with a rename table); tab panes must share the tallest pane's height without script (ruling 22: the library's first styles addition, `level` on `tab-content`, unit L1 on Opus in parallel with wave 2); alignment must respect the grid around it, as the Mail search box showed (ruling 23). Unit W (ruling 24) applies 20–23 across every fragment, template, and controller label after wave 2 and before wave 3.

## User note (2026-10-12, sticky elements inside pages)

The user reported the Article's sticky table of contents painting over the banner. Ruled as an addendum to design ruling 19: every sticky element inside a page uses the rail's band, pointer pass-through, and gutter composition; the Orchestrator applies it to `pages/article.html` at wave-2 integration (the P6 lane owns the file meanwhile), and T1 and T3 prove that nothing but the banner paints or receives clicks at the banner's box after scrolling on every page.

## User note (2026-10-12, sticky banner)

The user, viewing the live source, reported that the top bar no longer sticks. Ruled as design ruling 19: the banner returns to `sticky-top` with a 3rem stock composition, the rail scrolls inside its `offcanvas-body` with `pt-lg-5` clearance and a pointer-events pass-through, and `#arrive` offsets its scroll by the banner height. Applied by the Orchestrator after the Opus shell successor returns; keyboard-focus clearance stays library gap 1.

## User note (2026-10-12, engines)

The user asked to use Claude models and reserve Astra for the objective side when necessary. From here every writer is a Claude Workflow node (Opus or Sonnet); Astra runs only the objective lane of the falsify round and the state-truth lane of the polish round. Design ruling 15 records it.
| Prior-art captures | Orchestrator | — | `tmp/units/prior-art-capture.ts` through the installed Chromium 1243 against the loopback server | 13 pages at 1280 light under `tmp/units/prior-art/`, plus the user's rail screenshot |

## User note (2026-10-12, after the round-3 ruling)

The user agreed with the ruling and added one defect: opening the home page from a link leaves the default focus ring around the Overview headline. Ruled as design ruling 18 (no focus on the initial load; in-app arrivals still focus the heading); applied by the Orchestrator at the shell unit's integration and proven by T1.

## User redirect (2026-10-12, after phase I)

The user reviewed the rebuilt page and said: it is much better than the original, but the shell copied Elements and Mailbox too closely; the Contents rail's active highlighting looks weird and the items sit against the scrollbar with no space; the app must use only Bootstrap and Veneer styles, built from their classes, components, and utilities, with no custom CSS except what keeps the examples isolated for proper testing; `app/browser/styles.css` carries far too much custom treatment; any gap in Bootstrap or Veneer that the app runs into is to be brought up for the library to fix, not patched in the app; we are not beholden to the prior work; redesign the examples; and add our own versions of the prior art's examples, especially their full pages, done our way. This reopens the design: a successor design round runs before any further implementation or test adaptation.
| Bench probe | — | GPT-6 Astra | `tmp/codex/bench.jsonl` | live, 11,672 ms |
| Baseline `app:browser` at HEAD | verifier (Orchestrator-run) | — | `tmp/units/baseline-app-browser.log` | 353 of 354 passed in 262.5 s; the layer case at `Showcase.test.ts:643` failed under load and passed alone in 8.98 s |

## Rulings

1. The contrast bars govern authored chrome, examples, figure chrome, index, headings, leads, and tables; reference specimen interiors are Bootstrap's stock exhibits, excluded from the bars and proven by `readReferenceIsolation`. The guide records the limit.
2. An example markup view is in scope only as the composed template plus its plugin list, copyable through a proven paste.

## Units

Round 3 supersedes the table below for everything after phase I: the reconciled design is `tmp/units/showcase-design-3.md` (units S; E1–E5 and P1–P6; T0–T4; D and K; A; V; G in seven waves), built on round 1's `tmp/units/showcase-design.md` for the behaviors it keeps. Briefs live at `tmp/units/<unit>-brief.md` and Codex wrappers at `tmp/codex/<unit>-brief.md`. The phase-II briefs T1–T4 written against round 1 are superseded and will be rewritten for wave 3.

| Unit | Role, engine | Owned files | Depends on | Status |
| --- | --- | --- | --- | --- |
| A2 shell, Overview, examples chrome, reference pages, navigation state | opus, Opus 5.5 | `app/browser/{types,constants,templates,factories,helpers,Showcase,index}.ts` | design | integrated |
| A3 stylesheet | builder, Sonnet 5.5 | `app/browser/styles.css` | design | integrated |
| A4 task controllers and task fragments | builder, Sonnet 5.5 | `app/browser/{Board,Records,Files,Documents}.ts`, `sections/{settings,workspace}.html` | design | integrated |
| T1 unit and census proofs | astra, GPT-6 Astra | `tests/app/browser/{factories,templates,constants,index}.test.ts`, `tests/app/browser/sections/integration.test.ts` | A2–A4 integrated | planned |
| T2 shell proofs and instruments | astra, GPT-6 Astra | `tests/app/browser/{Showcase,styles,main}.test.ts`, `tests/setupBrowser.ts`, `tests/setupBrowser.test.ts` | A2–A4 integrated | planned |
| T3 task proofs | builder, Sonnet 5.5 | `tests/app/browser/{Board,Records,Files,Documents,Settings,Preferences,helpers}.test.ts` | A2–A4 integrated | planned |
| T4 journeys and portfolio | astra, GPT-6 Astra | `tests/app/browser/integration.test.ts` | T2 | planned |
| D1 contract documents | opus, Opus 5.5 | `DESIGN.md`, `UX-CONTRACT.md`, `guides/veneer.md` § Showcase, `guides/README.md`, `ROADMAP.md` § Next | T4 green | planned |
| S1 canonical skill | opus, Opus 5.5 | scaffold checkout: `.agents/skills/enterprise-veneer/SKILL.md`, `references/workbench.md`, `.claude/skills/enterprise-veneer/SKILL.md` | D1 | planned |
| R falsify round | reviewer (Opus) and analyst (Astra) | none | A–T integrated | planned |
| P polish verdict round | design-fit (Opus), state-truth (Astra), inventory (Haiku) | none | captures regenerated | planned |
| V gates | verifier, Haiku 5.5 | none | all | planned |

### Theme redo waves (2026-10-12, from `tmp/units/themes-design.md` T10)

| Wave | Unit | Role, engine | Owned files | Status |
| --- | --- | --- | --- | --- |
| T1 | L themes-library | opus, Opus 5.5 | `src/styles/**` (mixins, tokens, `components/_paint.scss`, `themes/_one-half.scss`, barrel), `src/core/constants.ts`, `tests/setupStyles*`, `tests/src/core/index.test.ts`, `tests/src/styles/**`, `tests/conformance.test.ts`, `tests/distribution.test.ts`, fixtures, guide § Styles sheet and § Theme packs, `ROADMAP.md` | dispatched |
| T1 | W | opus | `tmp/units/W-brief-2.md` (adds `FILE_KINDS`, `FileKind`, four icons; ruling 31 autocomplete) | dispatched |
| T2 | A themes-app | opus | `app/browser/{Showcase,types,constants,helpers,factories}.ts`, `tests/app/browser/{Showcase,factories,helpers,constants,index}.test.ts`, `tests/setupBrowser*`, guide § Showcase, `UX-CONTRACT.md`, `DESIGN.md` | after L and W |
| T2 | X | opus | `templates.ts` (`FILES_TEMPLATE`), `Files.ts`, `sections/workspace.html`, `Documents.ts` | after W |
| T2 | C specimen autocomplete | builder, Sonnet 5.5 | the eleven reference fragments W listed (`form-controls`, `select`, `range`, `input-group`, `floating-labels`, `form-layout`, `validation`, `navbar`, `stacks`, `unsaved-changes`, `clipboard-copy` under `app/browser/sections/`) | after W (ruling 25 census) |
| T3 | P themes-journeys | builder, Sonnet 5.5 | `tests/app/browser/integration.test.ts` | after A |
| T4 | AC1 Listbox and Autocomplete | opus, Opus 5.5 | `tmp/units/AC1-brief.md` (engine, two styles partials, registry, proofs, guide, the viewport meta) | after L2 |
| T5 | AC2 Palette; AC3 Mail To and the autocomplete specimen | opus; builder | as `tmp/units/autocomplete-design.md` U10 | after AC1 |
| T6 | AC4 Go to, the Contents matcher, the palette specimen | opus | as U10 | after AC2 and AC3 |
| T7 | AC5 Combobox and AC6 its specimen (conditional) | opus; builder | as U10 | after AC2, if AC1 and AC2 landed on their first run |
| then | wave 3 T0–T4 (with the Autocomplete journeys and captures), D (with gaps 1–32), K (with the theme-pack and list-control paragraphs), falsify, polish, gates | as ruled | | |

## Integration rulings (phase I)

Read from the rebuilt page in the preview and from the `app:browser` observation run (23 red of 392 before repairs, every red predicted by planner § 12 or by A2's report except the Records trio below):

3. The Settings 44rem cap moves from the form to each fields column, so the two group sections use the container at lg and the fields keep a reading measure.
4. The breadcrumb is the first child of each reference section, so a native fragment scroll to the section's hash shows it below the sticky header.
5. Records keeps its three geometry claims unchanged: the Status select rejoins Clear filters on one row at every width (`col-6 col-sm col-md-auto`, the half-row floor below sm keeps "All statuses" unclipped and pushes Reset example to the next row); the bulk status reserves two lines below md (an R13 rule) and the strip takes `p-2 p-md-3` so its two buttons share a row at 390; the first record stays inside the first 390 × 844 viewport on arrival because the example eyebrow hides below md, the scope note flows inline beside its badge, and the lead, switcher, and strip take one spacing step less below md.
6. Accepted A4 deviation: the Workspace status output stays after the editor rather than inside its footer, because the editor hides when nothing is selected.

## Open seams

None after phase I.
