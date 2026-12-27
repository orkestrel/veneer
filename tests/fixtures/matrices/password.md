# Password

Which rules `VeneerPassword` marks as met for each kind of text, when it shows and hides the text, when it shows the Caps Lock hint, and when it holds a form back.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                                                                                                                                                                                                        |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| rule    | condition | the name that `data-vn-password-rule` holds                                                                                                                                                                                                                                                                                 |
| text    | condition | blank, lower-case letters, upper-case letters, digits, symbols, or spaces, each under the least length; long lower-case letters; the text of the other field, `dana.keller`; or that text recased                                                                                                                           |
| mark    | outcome   | met, where the rule holds `is-valid`, or unmet                                                                                                                                                                                                                                                                              |
| from    | condition | hidden, revealed, or destroyed, read from the `type` of the field and `destroyed`                                                                                                                                                                                                                                           |
| event   | condition | a press of the `--reveal` button, a call of reveal, conceal, or destroy, a wait of the whole duration without the focus, a return of the focus inside it, a submission, a read of the form data, `display: none` on an ancestor, `visibility: hidden` on an ancestor, `hidden` on a step, a closed modal, or a removed node |
| to      | outcome   | hidden, revealed, or destroyed                                                                                                                                                                                                                                                                                              |
| emits   | outcome   | state where the engine reports a state, or nothing                                                                                                                                                                                                                                                                          |
| lock    | condition | off or on, the Caps Lock state that the last key event left                                                                                                                                                                                                                                                                 |
| signal  | condition | a key event with Caps Lock, a key event without it, or a leave of the focus                                                                                                                                                                                                                                                 |
| reports | outcome   | state where the engine reports a change of the hint, or nothing                                                                                                                                                                                                                                                             |
| hint    | outcome   | shown or hidden                                                                                                                                                                                                                                                                                                             |
| missing | condition | which rules are unmet: nothing, optional ones, required ones, or both                                                                                                                                                                                                                                                       |
| form    | outcome   | held where the field holds a custom validity message, or free                                                                                                                                                                                                                                                               |

## Rules

| id          | rule   | text                                               | mark  | why                                                                       | state | today |
| ----------- | ------ | -------------------------------------------------- | ----- | ------------------------------------------------------------------------- | ----- | ----- |
| password-1  | length | long                                               | met   | A text as long as `minlength` meets the length.                           | holds |       |
| password-2  | length | not long                                           | unmet | A shorter text does not meet the length.                                  | holds |       |
| password-3  | lower  | lower \| long \| other \| recased                  | met   | One lower-case letter meets the rule.                                     | holds |       |
| password-4  | lower  | blank \| upper \| digit \| symbol \| space         | unmet | No other character is a lower-case letter.                                | holds |       |
| password-5  | upper  | upper \| recased                                   | met   | One upper-case letter meets the rule.                                     | holds |       |
| password-6  | upper  | none upper \| recased                              | unmet | No other character is an upper-case letter.                               | holds |       |
| password-7  | digit  | digit                                              | met   | One digit meets the rule.                                                 | holds |       |
| password-8  | digit  | not digit                                          | unmet | No other character is a digit.                                            | holds |       |
| password-9  | symbol | symbol \| other \| recased                         | met   | One mark of punctuation or one symbol meets the rule.                     | holds |       |
| password-10 | symbol | blank \| lower \| upper \| digit \| space \| long  | unmet | A letter, a digit, and a space are no symbols.                            | holds |       |
| password-11 | differ | blank \| other \| recased                          | unmet | A blank text differs from nothing, and a change of case is no difference. | holds |       |
| password-12 | differ | lower \| upper \| digit \| symbol \| space \| long | met   | Any other text differs.                                                   | holds |       |
| password-13 | match  | other                                              | met   | The exact text of the other field matches.                                | holds |       |
| password-14 | match  | not other                                          | unmet | A change of case or any other text does not match.                        | holds |       |

## Text in view

| id          | from          | event                                                                                              | to        | emits   | why                                                                                         | state | today |
| ----------- | ------------- | -------------------------------------------------------------------------------------------------- | --------- | ------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| password-15 | hidden        | press \| reveal                                                                                    | revealed  | state   | A press and a call show the text.                                                           | holds |       |
| password-16 | hidden        | conceal \| wait \| return \| submit \| read \| display \| visibility \| hidden \| modal \| removed | hidden    | nothing | Hidden text stays hidden, and observes nothing while hidden.                                | holds |       |
| password-17 | revealed      | press \| conceal \| wait \| submit \| read                                                         | hidden    | state   | A second press, a call, the end of the wait, and a form that reads the field hide the text. | holds |       |
| password-27 | revealed      | display \| visibility \| hidden \| modal \| removed                                                | hidden    | state   | Revealed text hides as soon as its field is no longer rendered.                             | holds |       |
| password-18 | revealed      | reveal \| return                                                                                   | revealed  | nothing | A second call changes nothing, and the focus ends the wait.                                 | holds |       |
| password-19 | not destroyed | destroy                                                                                            | destroyed | nothing | Teardown hides the text and reports nothing.                                                | holds |       |
| password-20 | destroyed     |                                                                                                    | destroyed | nothing | A destroyed field answers nothing.                                                          | holds |       |

## Caps Lock

| id          | lock | signal           | hint   | reports | why                                                                   | state | today |
| ----------- | ---- | ---------------- | ------ | ------- | --------------------------------------------------------------------- | ----- | ----- |
| password-21 | off  | with             | shown  | state   | A key event with Caps Lock shows the hint.                            | holds |       |
| password-22 | on   | with             | shown  | nothing | A second key event with Caps Lock changes nothing.                    | holds |       |
| password-23 | on   | without \| leave | hidden | state   | A key event without Caps Lock and a leave of the focus hide the hint. | holds |       |
| password-24 | off  | without \| leave | hidden | nothing | A hidden hint stays hidden.                                           | holds |       |

## Validity

| id          | missing             | form | why                                                              | state | today |
| ----------- | ------------------- | ---- | ---------------------------------------------------------------- | ----- | ----- |
| password-25 | required \| both    | held | One unmet rule that the page requires holds the form back.       | holds |       |
| password-26 | nothing \| optional | free | An unmet rule that the page does not require holds nothing back. | holds |       |
