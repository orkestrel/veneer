# Changed-control mark (gap 63)

The `planner` ruled gap 63 on 2026-11-12 under the overnight directive, from the gap 63 probe against `@orkestrel/form` 0.0.18 (`plan.md` § State; ledger rows of 2026-11-12). The probe's recommendation stands with one repair: its paint selector would have drawn the mark on read-only and disabled fields, so the selector and its placement change. The W1 ruling of 2026-11-12 admits the control-keyed selector. Gap 63 is unbuilt; this file is its build's specification.

## The ruling

- **State.** "Changed": the control's field name is in `extractChanges(document.values, document.baseline)`. Compute the set once at the top of `VeneerForm`'s `#project`, on every render, and add no document subscription.
- **Carrier.** The presence attribute `data-vn-changed`, registered as `ATTRIBUTE_NAMES.veneer.form.changed` beside `form.host` (`src/core/constants.ts:4808`).
- **Elements.** Every control the existing `is-invalid` loop visits (`VeneerForm.ts:116-127`), tested by `changes.has(control.name)`. That covers each member of a radio or checkbox group and a select, single or multiple, on the select itself.
- **No opt-out option.** The attribute draws nothing without `form-control-flush`.
- **Clears** on the next render after the answer equals the baseline: A→B→A, an equal number parse, Save (`accept`), `clear()`, and native reset.
- **Stays** after `abort`, `disable`, and `enable`, after a receipt accepted following a later edit, and on a list whose authored reset differs from its accepted baseline.
- **Paint.** In `src/styles/components/_flush.scss`, layer `components`, nested in the rest rule, after the hover `@media` block and before `&:focus`:

  ```scss
  &[data-vn-changed]:not(:focus, [readonly], :disabled) {
  	border-block-end-color: var(--bs-warning-text-emphasis);
  	border-block-end-style: dashed;
  }
  ```

  - **The repair.** The rest rule is (0,3,0), `&[readonly]` and `&:disabled` are (0,4,0), and the probe's `&[data-vn-changed]:not(:focus)` is (0,5,0). It would win on a changed read-only or disabled field, and a disabled field stays changed. The probe measured the rule without `:not(:focus)`, at (0,4,0), where the later block won.
  - **The placement.** The hover rule is also (0,5,0) and sets the `border-color` shorthand. Placed before it, the mark would fall to `--bs-border-color` (1.1 to 1.9) whenever a pointer rests on the cell.
  - **What holds.** Invalid and valid paint win through the rest rule's exclusions, and focus keeps P5's border and ring because the rule stops matching.
- **Token.** None; One Half already retunes `--bs-warning-text-emphasis`.
- **D-6.** No admission and no § Additions row. The rule names a Veneer class and an engine attribute, which the D-7 case already expects out of the record (`tests/src/styles/index.test.ts:852-857`).
- **Unknown 1, check groups.** Carry the attribute and draw nothing. No consumer has a check group in a bound form with a baseline cue (E4, H4).
- **Unknown 2, list after native reset.** Accept it as the form's documented behavior. The mark agrees with `dirty`, which also stays true, and E1 keeps form state in `@orkestrel/form`. A change, if ever wanted, is a form release (W10), never a Veneer workaround.
- **Unknown 3, specimen.** Yes: one bound-form specimen and one capture state at S11. H4 and H5 require a showcase use, the sitting reviews on frames, and gaps 5 and 64 both landed their specimen at S11.
- **Prices takes the mark at S11.** Its cells are the only `form-control-flush` fields in a `VeneerForm` (`app/browser/templates.ts:340`). The Unsaved badge and status count stay until S15.

## Build specification

The build waits for the re-pin to form 0.0.18; the untouched-multiple-select proof needs gap 61.

**Files**

- `src/core/constants.ts`: the `changed` leaf.
- `src/browser/VeneerForm.ts`:
  - Write the mark with a direct call: `projectEngineProperty(this.#projections, control, ATTRIBUTE_NAMES.veneer.form.changed, changed ? '' : null, 'attribute')`. The registry case's pattern needs the leaf inside that call (`tests/src/styles/index.test.ts:334`).
  - Guard the call with `control.hasAttribute(leaf) !== changed`, so an unchanged render writes nothing.
  - Update the `#paint` comment and the class doc.
- `src/browser/types.ts`: the `VeneerFormInterface` TSDoc sentence.
- `src/styles/components/_flush.scss`: the rule above.
- `app/browser/sections/flush-controls.html`:
  - Add a fourth figure, "Changed fields": a `form[data-vn-form]` holding one flush text input and one flush select with saved values and no buttons.
  - Repair the first caption. It says read-only and disabled fields "keep the underline" (lines 38-40), while the sheet and `tests/src/styles/integration.test.ts:562` make it transparent.
- `app/browser/Reference.ts`: compose `#flush-controls form[data-vn-form]` as the Form state block does (lines 485-547). Reuse an existing schema where its fields fit, else add a two-field schema in `app/browser/constants.ts`.

**Proofs, each with what turns it red** (paint proofs under `stageMedia({ motion: false })`)

`tests/src/browser/VeneerForm.test.ts`:

| Proof | Red when |
| --- | --- |
| A keystroke marks the field and an untouched sibling stays clean; A→B→A and 1.50 over 1.5 clear | The source is form-wide `dirty`, or the projection is gone |
| `accept` in the hook and later, `clear()`, and native reset clear | The mark is written outside the render path |
| It stays after `abort`, after a held receipt accepted following a later edit, and on a list after native reset | The form's reset behavior or Veneer's handling changes, which reopens unknown 2 |
| Every radio and checkbox member carries it; a multiple select carries it; an untouched multiple select is clean | Membership is not by name, or form is below 0.0.18 |
| A control drawn later takes it on the next render | The set is cached across renders |
| `destroy` removes a projected attribute and restores an authored one, read through the leaf | The write bypasses `#projections` |
| A changed invalid control carries both `is-invalid` and the attribute | One state gates the other |

`tests/src/styles/integration.test.ts`, extending the S15 flush case (line 510):

| Proof | Red when |
| --- | --- |
| Over `CONTRAST_LOOKS`, on body, card, tertiary, secondary, and a table cell: the bottom edge equals `--bs-warning-text-emphasis`, reads 3:1 or more, and is dashed | The token is swapped or the rule removed |
| Height and padding equal the unchanged field | A width or shadow is added |
| Focused: solid bottom, four `--vn-form-focus-border` sides, ring present; dashed again after blur | `:focus` leaves the `:not` |
| Hovered: bottom stays dashed warning, top takes `--bs-border-color` | The rule moves before the hover block |
| With `readonly` and with `disabled`: bottom edge transparent | Either leaves the `:not` |
| Forced colors: dashed when changed, solid at rest | The shape becomes color-only |
| A plain `.form-control[data-vn-changed]` paints as stock | The selector widens past flush |
| `data-vn-changed` set by hand on a `.form-control-flush` control in a fixture with no engine and no `data-vn-form` paints the dashed warning edge (the W1 ruling's required proof) | The rule is scoped under the module's host attribute |

Other cases:

- `S15 retains validation paint…` (line 1015) gains changed with `is-invalid` and with `is-valid`, each equal to the stock validation paint. It turns red when the rule leaves the rest rule.
- `tests/src/styles/index.test.ts:288` and `tests/src/core/index.test.ts` cover the leaf. The first turns red on a literal attribute name.
- `tests/app/browser/Prices.test.ts:81` asserts edited cells carry the leaf across pages and lose it on Save. The badge assertions stay.

**Specimen and capture state**

- State `flush-controls-changed`, placed in `styles2 flush-controls reaches its specimen` (`tests/app/browser/integration.test.ts:3206`).
- The case types in the specimen's input with real keys, Tabs to the select, asserts the attribute, places the frame, then types the saved value back and asserts the mark clears.
- Register it in `STATES` (line 268), declare it in `meta.states`, and add the guide row.
- Run the scoped journey pass over the `flush-controls` and Prices owners.

**Guide rows** (`guides/veneer.md`)

- § Flush controls (5445): the changed sentence, covering dashed warning-emphasis, hidden under focus, validation, read-only, and disabled, and 3:1 on the five surfaces.
- The `VeneerForm` subsection (862):
  - the attribute and its elements;
  - when it clears and when it stays, with the list-reset sentence;
  - only the flush paint draws it;
  - it carries no accessible meaning, so the application states the change in text (H9).
- The partial inventory row (4648).
- § Capture portfolio (8170) and the sentence at 5587.
- No § Additions row and no token row.

**Close at S15.** The Prices review rules on the Unsaved badge and keeps the status count (H9). It rewrites the test title if the badge goes, checks `skills/enterprise-veneer/references/workbench.md:124` under the `recipes` rule, and moves gap 63 to § Closed as DONE.

## Rejected options

- **`is-changed` class.** Not a bare-adjective state class; it takes on the `class` rule's duties, and every class `VeneerForm` projects today is one an author can also write.
- **Bare `.changed` class.** Collides with application classes.
- **`data-vn-dirty` as the name.** `dirty` names the form-wide state and its events.
- **Document-event subscriptions.** The render event had zero mismatches over 43 steps.
- **The probe's `:not(:focus)` selector as written.** It paints read-only and disabled fields, as above.
- **Scoping the rule under `[data-vn-form]`.** `VeneerForm` marks `form.elements` (`VeneerForm.ts:116`), which includes controls associated by `form=` from outside the form's subtree, so a selector by descent from the host cannot select every marked element. The W1 ruling of 2026-11-12, which `@orkestrel/scaffold` 0.0.134 lands after the scoping sentence of `.claude/rules/styles.md`, admits a state keyed on the marked element when descent cannot reach every marked element, no other module of the package writes the attribute, and the selector compounds it with the class whose paint it changes; this rule meets all three, and scaffold 0.0.134 adds the exception after `styles.md:112`. Required proof: `data-vn-changed` set by hand on a `.form-control-flush` control in a fixture with no engine and no `data-vn-form`, with its negative row, a plain `.form-control[data-vn-changed]` painting as stock.
- **Color-only line.** Forced colors lose it, and One Half light differs from rest by 1.05.
- **Border plus inset shadow.** Forced colors drop the shadow, and it sits where the focus ring does.
- **Warning tint fill.** 1.02 to 1.59 against the surface, and it needs four exclusions.
- **`--bs-primary`.** 2.56 and 2.42 in the dark looks, and it reads as the focus hue.
- **`--bs-warning`.** 1.37 and 2.54 in the light looks.
- **Info, primary-emphasis, and emphasis colors.** They pass but sit within about 1.1 of rest or focus, or read as a heavier rest line.
- **A `--vn-form-changed-*` token.** The stock token passes everywhere, so it would be `token` and `paint` rule work for nothing.
- **A check-group paint now.** No consumer.
- **Veneer handling of the list reset.** E1 and W10.
- **Tests alone until S15.** H4, H5, and the frame-based sitting.
- **An option to turn the mark off.** Nothing asks for one.

## Evidence

- Probe: the gap 63 probe of 2026-11-12, whose readings this file and `plan.md` § State carry.
- Engine: `src/browser/VeneerForm.ts:113-127` and `187-203`; `src/browser/helpers.ts:1962-2009`.
- Paint: `src/styles/components/_flush.scss:9-33`.
- Binding: its observer filters attributes, so the write causes no render (the `@orkestrel/form` browser binding's mutation observer); `extractChanges` returns a `ReadonlySet<string>` (the `@orkestrel/form` core declarations).
- Law: `tenets.md` E1, E4, H4, H5, H9, P5, and the `attribute`, `addition`, and `state` rules; `plan.md:86` (the directive) and `:112` (D-6); `@orkestrel/scaffold` `.claude/rules/styles.md` § Naming and its scoping sentence, with the exception scaffold 0.0.134 adds.
- Consumer: `app/browser/Prices.ts:392-402`.

**Stop.** The build is one medium unit; stop it if the hover or read-only proof cannot go green with the selector above, and take that reading to the `planner`.
