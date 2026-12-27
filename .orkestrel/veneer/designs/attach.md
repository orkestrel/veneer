# Attachments form (gap 75) and idea 291

The `planner` ruled the `file-drop` form-submit specimen that gap 75's Owner line names, and idea 291, on 2026-11-16 (`7269464`; ledger rows of 2026-11-16). This file is the build's specification. Gap 75 closes at the `file-drop` sitting, not at this build's landing: `gaps.md` § Closing a gap closes a gap whose consumer is the reference at its owning sitting (§ 6).

## 1. The ruling

- **Specimen.** One new figure in `file-drop`, "Attachments form": a native `form method="dialog"` holding one host that carries `data-vn-intake` and `data-vn-attach`, a Submit button, and a gated Reset button.
- **Insufficiency.** One figure shows what a form-submit consumer needs: two picker visits, one keyboard removal, a Submit that reads the form's own `FormData`, and a reset. The contrast with batch delivery is a proof control, not a second figure (§ 3, P2).
- **Images.** The specimen shows file names only. The preview lifecycle does not build (idea 371).
- **Retained limit.** The host declares `data-vn-limit="5"`, which gives the attribute and the `error` event their showcase use (H4).
- **Status (H9).** Every outcome writes one polite output named "Attachment status":

  | Outcome | Sentence |
  | --- | --- |
  | Rest, or an empty list | `No files attached.` |
  | Attach `change` | `1 file attached.` or `N files attached.` |
  | Intake `refuse` | `Nothing attached. ` plus each reason from `describeFileRefusal`, joined by a space |
  | Attach `error`, reason `limit` | `Nothing attached. This form holds up to 5 files; remove one to attach another.` (the number read from the host through `readAttachMarkup`) |
  | Attach `error`, any other reason | `Nothing changed. The browser refused the new file list.` |
  | Submit | `Submitted 2 files: label.pdf, packing.txt.`, `Submitted 1 file: NAME.`, or `Submitted no files.` |
  | Reset armed | `Reset removes every attached file. Choose Confirm to reset.` |

- **Reset is gated (H10).** It uses the two-press Confirm with `when: () => input.files.length > 0`, as the Tags input Reset does (`app/browser/Reference.ts`, the Tags input composition).
- **Row removal is not gated.** The file stays on the person's disk and one picker visit re-attaches it, Tagger's chip removal is ungated under the same tenet, and C8 merged with an immediate `btn-close`. The user may revisit this (idea 378).
- **Idea 291.** No new leaf. The shared ordered-fallback leaf already exists as `returnFocus` (`src/browser/helpers.ts`); the two removal sites route through it in this unit, as its first commit. The load-more half has no consumer and is parked (§ 7).
- **Capture states.** `file-drop-attached` and `file-drop-submitted`, owner `file-drop`.

## 2. Files

The unit lands after gap 63 merges and rebases on it; both edit `app/browser/Reference.ts`, `STATES`, and `guides/veneer.md`. Line numbers below date from 2026-11-16; find each anchor by its text.

**Commit 1, idea 291 (`src`)**

- `src/browser/VeneerTagger.ts` (the removal at about 346-350): replace the `next` and `else` branch with `returnFocus(chip, chip.nextElementSibling?.querySelector('button') ?? undefined, { fallback: [this.input] })`, kept inside the existing `chip?.contains(activeElement)` guard.
- `src/browser/VeneerAttach.ts` (about 261-265): keep the containment guard; its body becomes `returnFocus(row, this.#rows[removed + 1]?.[1].querySelector('button') ?? undefined, { fallback: [input] })`.
- Leave these alone: `VeneerAttach.ts` at about 316, `VeneerTagger.ts` at about 454, and Tagger's arrow navigation at about 544-550.
- The containment guard stays at both sites. `returnFocus` alone also takes focus from `body`, which would steal focus on a programmatic `remove()`.

**Commit 2, the specimen (`app`)**

- `app/browser/sections/file-drop.html`: insert a second full-width column, `col-12 col-xl-12 d-flex`, after the Drop area figure:

  ```html
  <figure class="card flex-fill mb-0" aria-labelledby="file-drop-attach-title">
    <div class="card-body">
      <form method="dialog">
        <div class="drop-zone rounded-3 p-3" data-vn-intake="file-drop-attach-input"
             data-vn-attach data-vn-limit="5">
          <label for="file-drop-attach-input" class="form-label fw-semibold mb-1">Attach files</label>
          <p id="file-drop-attach-help" class="small text-body-secondary mb-2">Choose files more
            than once, or drop them here. PDF, PNG, JPEG, or plain text, up to 5 MiB each and
            5 in all.</p>
          <input id="file-drop-attach-input" class="form-control" type="file" name="attachments"
                 accept="(the Drop area input's list, unchanged)" multiple
                 aria-describedby="file-drop-attach-help" />
          <p id="file-drop-attach-list-title" class="small fw-semibold mt-3 mb-2">Attached files</p>
          <ul class="list-group" data-vn-files aria-labelledby="file-drop-attach-list-title"></ul>
        </div>
        <output class="d-block small text-body-secondary mt-3" aria-label="Attachment status"
          >No files attached.</output>
        <div class="d-flex flex-wrap gap-2 mt-3">
          <button class="btn btn-primary" type="submit">Submit</button>
          <button class="btn btn-outline-secondary" type="reset" data-vn-confirm>Reset</button>
        </div>
      </form>
    </div>
    <figcaption class="card-footer bg-transparent small">…</figcaption>
  </figure>
  ```

  - The caption follows the Drop area caption's shape: title span `id="file-drop-attach-title"` "Attachments form", then `<code>data-vn-attach</code>`.
  - Caption text: "Choose files twice and both visits stay in the list. The list always names the files the form sends: remove one with its button, and Submit reads the form's own data. An intake alone hands each batch to the page and leaves the input empty, so a native form would send nothing."
  - The figure takes the id `file-drop-attach` from its label (`app/browser/factories.ts`).
- The same file's Events table gains two rows after `refuse.vn.intake`:
  - `change.vn.attach`, `files`, No.
  - `refuse.vn.attach`, `reason`, `files`, `error`, No.
  - Its caption gains: "The attachments form reports change after each committed list and error for a refused one."
- `app/browser/Reference.ts`:
  - Add `createVeneerAttachPlugin({ on: { change, error } })` after the intake plugin. Each hook writes the § 1 sentence to the output of `host.closest('form')`.
  - `#settle` gains a first branch for a host inside `#file-drop form`: with `issues`, write the refuse sentence, keeping the payload-index rule; then return. An accept writes nothing, because the `change` hook does.
  - Add one loop over `#file-drop form`, placed after the last specimen loop and before `const registry`:
    - A `submit` listener under `lifetime.signal` reads `new FormData(form).getAll(input.name)`, keeps `File` entries with a non-empty name, and writes the Submit sentence. An empty file input contributes one unnamed placeholder entry, which this filter drops.
    - `createVeneerConfirm(reset, { when, on: { arm, disarm } })`, destroyed on abort. `disarm` restores the count sentence only while the output still shows the warning.
- `app/browser/constants.ts`: the `file-drop` lead becomes "A drop area that admits files by type, size, and count and reports each one it refuses, and a form that keeps attached files across picker visits."

## 3. Proofs, each with what turns it red

**`tests/src/browser/`, commit 1**

| Proof | Red when |
| --- | --- |
| The `VeneerAttach.test.ts` removal-focus case, unedited | The next-button or chooser target is lost |
| Same case, one added reading: with focus on `body`, `attach.remove(file)` leaves `document.activeElement` on `body` | The containment guard is dropped |
| The `VeneerTagger.test.ts` chip-removal case, one added step: Delete on a chip that has a later chip lands on that chip's Remove button | The successor target is dropped; today the case reaches only the last chip |
| The `helpers.test.ts` `returnFocus` case, unedited | `returnFocus` changes |

**`tests/app/browser/Reference.test.ts`**, one new case beside the file-drop cases, using `dispatchIntakeSelection`:

| Proof | Red when |
| --- | --- |
| P1: two visits (two files, then one) list three rows in order, the status reads `3 files attached.`, and a click on Submit reads `Submitted 3 files: …` | The attach plugin leaves the scope, or the submit reading stops using the form's data |
| P2, control: the same fragment with `data-vn-attach` removed and `createVeneerIntake` alone leaves `input.files` empty and no named file in `FormData` after an accepted visit; with no engine, the second visit replaces the first | Intake stops emptying its picker, which would remove gap 75's premise |
| P3: a visit with `unaccepted.exe` writes the refuse sentence and leaves the rows and `FormData` unchanged; a visit that would make six writes the limit sentence and leaves both unchanged | The attach branch of `#settle` or the `error` hook is lost, so a refusal is silent (H9) |
| P4: a click on a row's button removes that row and the next Submit omits it; the first Reset click arms, writes the warning, and keeps the files; the second clears the rows, the status reads `No files attached.`, and Submit reads `Submitted no files.` | The Confirm composition is dropped, or the reset stops clearing the input |

**`tests/app/browser/sections/integration.test.ts`**

| Proof | Red when |
| --- | --- |
| The File drop row of `lists every %s event in the order of its map` expects `{ ...VENEER_INTAKE_EVENTS, ...VENEER_ATTACH_EVENTS }` | The table omits an attach event |

**Journey, `tests/app/browser/integration.test.ts`**, one new case after the file-drop journey cases: `keeps attached files across two keyboard choices, removes one by keyboard, and submits and resets what the list shows`, timeout 120 000.

1. `clickContents('File drop')`, then `chooseAccessible('Attach files', [manifest.txt, label.pdf], { keyboard: true })`; wait for `2 files attached.`
2. Choose again by keyboard with one long-named text file; wait for `3 files attached.` and three rows.
3. Assert no page-level sideways scroll and every Remove button inside the figure's right edge, then place `file-drop-attached`.
4. Tab to `Remove manifest.txt` and press Enter: two rows remain, focus is on `Remove label.pdf`, and the status reads `2 files attached.`
5. Tab to Submit and press Enter: the status reads `Submitted 2 files: …`; place `file-drop-submitted`.
6. Tab to Reset and press Enter: the button reads Confirm and the status reads the warning. Press Enter again: no rows, `No files attached.`
7. Shift+Tab to Submit and press Enter: `Submitted no files.`
8. Record `describeTree` of the figure, and add `Journey` and `Refusal` to `proven`.

It turns red when a native chooser visit no longer retains the earlier files, when successor focus is lost, or when the Tab order skips a control.

## 4. Specimen and capture states

- `file-drop-attached`: the figure after the second visit, three rows with their Remove buttons.
- `file-drop-submitted`: the figure after the keyboard removal and Submit, two rows, focus on Submit, the status naming both files.
- Both go in `STATES` after `file-drop-refused` and in the new case's `states`, with owner `resolveRegistryOwner(GROUPS, 'file-drop')`.
- `file-drop-rest` places the whole region, so its frame gains the new figure at the next refresh.
- Scoped journey pass after the last edit: the `file-drop` and `tags-input` owners, plus any owner whose cases assert chip-removal focus.

## 5. Guide rows (`guides/veneer.md`)

- § Retained file selection:
  - The focus sentence names `returnFocus`, and says a next button that cannot take focus falls to the input.
  - A native chooser is now proved by the File drop attachments journey; an operating-system drag still waits.
  - One new sentence names the Attachments form as the reference consumer.
- The section table's `file-drop` row: add the Attachments form, composed through `createVeneerAttachPlugin()`, with what Submit, Reset, and the status show.
- The `data-vn-limit` row: the Attachments form's host declares it; the gap 54 sentence stays as written.
- § Capture portfolio: one row for `file-drop-attached` and `file-drop-submitted`, labelled "File drop attachments journey", with keys `states::reference:forms:file-drop::tmp/captures/states/reference::file-drop-attached` and `states::reference:forms:file-drop::tmp/captures/states/reference::file-drop-submitted`.
- The journey case list: add the new case title and one sentence: the journey chooses twice through Tab and Enter and removes by Enter.
- No § Additions row, no token row, and no export row.

## 6. Close condition

- The landing meets gap 75's build conditions: the native-form consumer, the insufficiency control (P2), and the retained selection driven through a real chooser.
- Gap 75 moves to § Closed as DONE at the `file-drop` sitting's acceptance on current frames. It does not wait for S15, because its consumer is the reference.
- The D4 fail-closed clause did not fire: the `DataTransfer` assignment reads back in Chromium (`tests/src/browser/VeneerAttach.test.ts`).
- The preview clause leaves the gap as idea 371.

**Stop.** The build is one medium unit. Stop and return to the `planner` in two cases:

- A commit 1 focus proof cannot go green without editing an existing assertion. Revert commit 1 and land the specimen alone.
- `chooseAccessible` cannot reach the second input by keyboard.

## 7. Idea 291

- **Removal half: centralize now, onto `returnFocus`.** Both engine sites compute "the first available of the next control, then the chooser", which `returnFocus(element, opener, { fallback })` already does. It also skips a target that is disconnected, hidden, disabled, or inert, which neither site checks today. The change adds no export and widens no API.
- **In this unit, as commit 1.** The journey's step 4 is the real-key proof of the routed path, and a separate unit would cost a dispatch and a review for about six lines.
- **Load-more half: parked.** Neither `src` nor `app` has a list that appends rows on a button (idea 372).
- **Application sites: left alone.** `app/browser/Dispatch.ts` (next, previous, then the container) and `app/browser/Files.ts` (the selected survivor) are application policy on S15 pages (idea 375).

## 8. Rejected options

- **A new `focusSuccessor` helper.** It would duplicate `returnFocus`'s ordered fallback behind a new export, guide row, and proof (scaffold `AGENTS.md`). Idea 373.
- **Leaving both sites as they are.** The idea's own term fired, and the shared leaf costs no API.
- **`returnFocus` without the containment guard.** It takes focus from `body` on a programmatic removal.
- **Routing the render-path fallbacks and Tagger's arrow keys.** Each has one target or no abandoned focus. Idea 374.
- **A separate unit for idea 291.** Overhead beyond the change.
- **`data-vn-attach` on the existing Drop area figure.** It has no form, its journey and tests assert batch lists, and one figure would hide the contrast. Idea 376.
- **A paired "without and with" figure.** It would show a broken form as a specimen; the control belongs in P2. Idea 377.
- **Image thumbnails.** They would force the preview lifecycle for no consumer. Idea 371.
- **A live "would send" line instead of Submit.** It never exercises a submission and repeats the list.
- **A real upload.** C8 owns no upload network (`designs/engines.md` § C8).
- **Confirm on each row removal.** See § 1. Idea 378.
- **An ungated Reset.** H10, and the Tags input precedent.
- **Submit disabled while empty.** `Submitted no files.` is the proof that reset cleared the input.
- **Attach reasons in the Refusal reasons table.** That table and its case are Intake's four reasons, and the guide carries the attach reasons.
- **More capture states (armed reset, empty after reset, refused).** Confirm has its own frames, empty equals rest, and P3 proves the refusals.
- **`light-320` frames.** The S10 ruling keeps 320 out of the variants; the journey asserts no sideways scroll at 390.
- **Closing gap 75 at landing.** `gaps.md` § Closing a gap.

**Observation, not ruled.** The Attachments host is a second intake host under the reference scope. Adding `data-vn-size` or `data-vn-count` to it would make it gap 54's consumer; this specification leaves gap 54 untouched.

Evidence: `gaps.md` Gap 75 and § Closing a gap; `designs/engines.md` § C8; `7f3afbb` (the C8 ruling) and `plan.md` § S11 at `420f66a` (the `file-drop` row); `ideas.md` rows 97 and 291; `src/browser/VeneerAttach.ts`, `src/browser/VeneerTagger.ts`, `src/browser/helpers.ts` (`returnFocus`), and `src/browser/plugins.ts`; their proofs in `tests/src/browser/`; `app/browser/Reference.ts`, `app/browser/sections/file-drop.html`, `app/browser/factories.ts`, `app/browser/Dispatch.ts`, and `app/browser/Files.ts`; `tests/app/browser/integration.test.ts`, `tests/app/browser/Reference.test.ts`, and `tests/app/browser/sections/integration.test.ts`; `guides/veneer.md` § Retained file selection and § Capture portfolio; `tenets.md` E5, H4, H5, H8, H9, H10, and D4; `research/uicookies-packs.md` § Comments; and `chooseAccessible` in `@orkestrel/test` 0.0.43.
