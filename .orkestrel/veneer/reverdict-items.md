# Re-verdict items — consolidated

Kept here for the next session's re-verdict (the handoff in `plan.md`, step 3). The item texts live in the two Grok answers named under Sources. Those stay under `tmp/cursor/` and are spared by the session-close sweep. Prices' eight states, merged after these items were drawn, take a design verdict of their own.

The round's repaired items for the re-verdict on the recaptured portfolio, distilled by the `grok` lane in two runs and corrected by the Orchestrator. Each lane judges only its own items, plus any regression of an item already listed.

## Sources

- Run 1: `tmp/cursor/reverdict-items-answer-1.md`, read from `tmp/units/*-report.md` and the plan.
  - Design D-1 to D-35.
  - State truth S-1 to S-25.
  - Inventory I-1 to I-22.
  - The `Superseded` section.
  - Ignore its `Uncarried` section; run 2 replaces it.
- Run 2: `tmp/cursor/reverdict-items-answer-2.md`, read from the Codex lane reports in `tmp/codex/*-last.md`.
  - Its `Reconciled` section closes run 1's Uncarried entries.
  - It adds design D-36 to D-58, state truth S-26 to S-34, and inventory I-23 to I-26.
  - Its `Still open` section becomes the settle items below.

## Orchestrator corrections

- I-14 stands, and run 2's correction to it is withdrawn.
  - The final-shell lane found Mail's tracking Copy unassociated (`tmp/codex/F-shell-last.md:82`).
  - The ledger carried that to the select lane (`.orkestrel/veneer/plan.md`, row `Final lanes`).
  - The select lane then repaired it in `5159737`, "Keep the subtle selection over current-state paint and name Mail's copy result", which is later than the final lanes in `git log`.
  - Run 2's `Still open` entry "Mail tracking Copy" is withdrawn with it.
- D-10: run 2's note stands. The in-place armed Confirm replaced the integration lane's authored `alertdialog` on Workspace Remove.
- D-1's Board clause is open for the user. rf-select kept `border-primary bg-primary-subtle` on a selected Board card (ledger row `rf-select merged`). Judge it as rendered and report the treatment, without ruling on it.

## Settle items (judge as found, no repair claimed)

Each item reads `RENDERED-PROVEN` when the recaptured state shows the finding resolved, and `OPEN(<capture>, <what still shows>)` when it does not.

- U-1. N75: the reference overlay triggers are solid grey secondary buttons. Unsettled against `aeaae4c`. States: `dropdowns`, `modal`, `offcanvas`, `popovers`, `tooltips`, `collapse`.
- U-2. Several reference layout findings, unsettled against `aeaae4c`. States: `reference-composition`, `buttons`, `sizing`, `overflow`, `tables`, `images`.
  - N56: stretched reference cards.
  - N72: the "On this page" strip.
  - N73: mixed matrix headers.
  - N76: sparse static previews.
  - N78: odd last cards.
- U-3. Several reference specimen findings. States: `buttons`, `live-components`, `sortable-list`, `native-meters`.
  - N57: icon-less native buttons.
  - N58: the empty fullscreen preview.
  - N65: the sortable-list arrow cluster.
  - N80: a range readout.
- U-4. L11: at 390, Switch to sits on its own row under the Dispatch title. Q12 keeps the control. States: `dispatch-screen` at 390.
- U-5. 15b: a long Workspace file name is truncated beside Rename and Remove. States: `workspace-long-name`.
- U-6. Settings at 390: a large blank band, and the status apart from Save and Discard. States: `settings-screen`, `settings-error` at 390.
- U-7. Files at 390: a reserved status band in the window. States: `files-empty`, `files-selected` at 390.
- U-8. Article at 390: Related reading and the comparison caption wrap. States: `article-screen`, `article-comparison` at 390.
- U-9. Accounts at 390: selection, status, and the pager read as separate bands. States: `accounts-screen`, `accounts-saved` at 390.

## Lane assignment

- **Design.** Lane `reviewer`, Opus 5.5. Items D-1 to D-58, then U-1 to U-3 and U-6 to U-9.
- **State truth.** Lane `grok`, Cursor `grok-4.7-xhigh`, by the user's ruling of 2026-10-16. Items S-1 to S-34, then U-4 and U-5.
- **Inventory.** Lane `grok`, the same ruling, run after the state-truth lane. Items I-1 to I-26, except I-21, which the guide and skill cover and `test:guides` reads, plus I-14 read from the accessibility snapshot.
