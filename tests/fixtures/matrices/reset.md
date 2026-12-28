# Reset

What `VeneerTagger`, `VeneerTree`, `VeneerCombobox`, `VeneerCalendar`, `VeneerWizard`, and `VeneerEditor` show after a reset of their form that nothing prevents, that a form binding or a live `VeneerForm` prevents to write its defaults itself, and that a page cancels. `attach.md` rules the same resets for `VeneerAttach`.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                                                                                                                            |
| ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| engine | condition | tagger, tree, combobox, calendar, wizard, or editor                                                                                                                                                                             |
| reset  | condition | allowed; bound, prevented by a form binding or a live `VeneerForm` that writes its defaults in the event; or prevented alone                                                                                                    |
| change | condition | what the person changed before the reset: replaced, another choice; added, a token beside the one that the page selects; accepted, a token that a binding took into the defaults and then another; or typed, text and no choice |
| view   | outcome   | the choice, month, step, or document that the engine shows: defaults, kept, or stale where it differs from the control                                                                                                          |
| text   | outcome   | the text in the visible input: settled where the engine leaves its own, kept where the typed text stands, lost for any other, or absent for an engine without one                                                               |
| says   | outcome   | the status sentence: reset for the one that names the reset, step for the first step of a wizard, other for any other, or absent for an engine without one                                                                      |

## Resets

| id       | engine             | reset            | change    | view     | text    | says   | why                                                                          | state | today |
| -------- | ------------------ | ---------------- | --------- | -------- | ------- | ------ | ---------------------------------------------------------------------------- | ----- | ----- |
| reset-1  |                    | allowed \| bound |           | defaults |         |        | The view shows the defaults that an allowed or a bound reset writes.         | holds |       |
| reset-2  |                    | prevented        | not typed | kept     |         |        | A prevented reset leaves the person's choice, month, or step.                | holds |       |
| reset-3  |                    | prevented        | typed     | defaults |         |        | Typed text alone changes no choice, so a prevented reset finds none.         | holds |       |
| reset-4  | tagger \| combobox | allowed \| bound |           |          | settled |        | An allowed or a bound reset takes the typed text.                            | holds |       |
| reset-5  | tagger \| combobox | prevented        | typed     |          | kept    |        | A prevented reset leaves the typed text.                                     | holds |       |
| reset-10 | tagger \| combobox | prevented        | not typed |          | settled |        | A prevented reset leaves the text that the engine wrote.                     | holds |       |
| reset-6  | tree \| calendar   |                  |           |          | absent  | absent | A tree and a calendar have no text and no sentence of their own for reset.   | holds |       |
| reset-7  | tagger             | allowed \| bound |           |          |         | reset  | The token field says that an allowed or a bound reset returned its tokens.   | holds |       |
| reset-8  | tagger             | prevented        |           |          |         | other  | A prevented reset says nothing of a reset.                                   | holds |       |
| reset-9  | combobox           |                  |           |          |         | absent | A combobox says no reset.                                                    | holds |       |
| reset-11 | wizard             | allowed \| bound |           |          | absent  | step   | An allowed or a bound reset returns the wizard to its first step sentence.   | holds |       |
| reset-12 | wizard             | prevented        |           |          | absent  | other  | A prevented reset leaves the wizard's status line as it stood.               | holds |       |
| reset-13 | editor             |                  |           |          | absent  | absent | An editor has no separate input and no status sentence of its own for reset. | holds |       |
