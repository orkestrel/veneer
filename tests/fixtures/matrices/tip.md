# Tip

When a `BootstrapTip` shows, waits, and leaves, which triggers hold it open, which show requests it refuses, and when Escape dismisses it.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column     | part      | from                                                                                              |
| ---------- | --------- | ------------------------------------------------------------------------------------------------- |
| from       | condition | hidden, crossed, waiting, held, shown, leaving, or destroyed                                      |
| event      | condition | enter or exit by the pointer, elapse of the delay in progress, or a call                          |
| hover      | condition | whether the pointer holds the tip                                                                 |
| focus      | condition | whether focus holds the tip                                                                       |
| click      | condition | whether a click holds the tip                                                                     |
| exit       | condition | mouseout, focusout, or click, the event that arrives on the shown tip                             |
| door       | condition | show or toggle                                                                                    |
| displayed  | condition | whether the trigger's own style displays it                                                       |
| enabled    | condition | whether `disable` ran last                                                                        |
| fault      | condition | nothing, empty, vetoed, detached, or destroyed                                                    |
| persistent | condition | the `persistent` option                                                                           |
| visible    | condition | whether the tip shows when the key arrives                                                        |
| guard      | condition | nothing, composing, or prevented, read from the event                                             |
| to         | outcome   | the state after the event: crossed follows an exit before the tip shows, and held needs a trigger |
| tip        | outcome   | stays or hides                                                                                    |
| answer     | outcome   | opens, refused, or throws                                                                         |
| escape     | outcome   | whether Escape hides the tip: hides or stays                                                      |
| default    | outcome   | prevented or kept                                                                                 |

## Lifecycle transitions

| id     | from                     | event                             | to        | why                                                                      | state | today |
| ------ | ------------------------ | --------------------------------- | --------- | ------------------------------------------------------------------------ | ----- | ----- |
| tip-1  | hidden \| crossed        | enter \| toggle                   | waiting   | The pointer and a toggle start the show delay.                           | holds |       |
| tip-2  | hidden \| crossed        | exit                              | crossed   | An exit marks the trigger as left, although no tip shows.                | holds |       |
| tip-3  | hidden                   | elapse \| hide                    | hidden    | A hidden tip has nothing to hide.                                        | holds |       |
| tip-4  | crossed                  | elapse \| hide                    | crossed   | The mark of an exit outlasts the delay and a hide call.                  | holds |       |
| tip-5  | hidden                   | show                              | shown     | A show call opens the tip at once, and the tip stays.                    | holds |       |
| tip-6  | crossed                  | show                              | leaving   | A show call after an exit starts the hide delay, as Bootstrap's does.    | holds |       |
| tip-7  | waiting                  | enter \| hide \| toggle           | waiting   | Nothing but an exit stops a show delay.                                  | holds |       |
| tip-8  | waiting                  | exit                              | crossed   | An exit before the delay ends shows no tip.                              | holds |       |
| tip-9  | waiting                  | elapse \| show                    | held      | The end of the delay and a show call open the tip under the pointer.     | holds |       |
| tip-10 | held                     | enter \| elapse \| show \| toggle | held      | A trigger that is still active keeps the tip open.                       | holds |       |
| tip-11 | held \| shown \| leaving | exit                              | leaving   | An exit starts the hide delay.                                           | holds |       |
| tip-12 | held \| shown \| leaving | hide                              | hidden    | A hide call closes the tip at once.                                      | holds |       |
| tip-13 | shown \| leaving         | enter                             | held      | The pointer keeps an open tip open.                                      | holds |       |
| tip-14 | shown                    | elapse                            | shown     | No delay runs on a tip that a call opened.                               | holds |       |
| tip-15 | shown \| leaving         | show \| toggle                    | leaving   | A second show call and a toggle start the hide delay, as Bootstrap's do. | holds |       |
| tip-16 | leaving                  | elapse                            | hidden    | The end of the hide delay closes the tip.                                | holds |       |
| tip-17 | not destroyed            | destroy                           | destroyed | Teardown ends every live state.                                          | holds |       |
| tip-18 | destroyed                |                                   | destroyed | A destroyed tip answers nothing.                                         | holds |       |

## Trigger holds

| id     | hover | focus | click | exit     | tip   | why                                                  | state | today |
| ------ | ----- | ----- | ----- | -------- | ----- | ---------------------------------------------------- | ----- | ----- |
| tip-19 |       | true  |       | mouseout | stays | Focus holds the tip after the pointer leaves.        | holds |       |
| tip-20 |       |       | true  | mouseout | stays | A click holds the tip after the pointer leaves.      | holds |       |
| tip-21 |       | false | false | mouseout | hides | With no trigger active, the tip hides.               | holds |       |
| tip-22 | true  |       |       | focusout | stays | The pointer holds the tip after focus leaves.        | holds |       |
| tip-23 |       |       | true  | focusout | stays | A click holds the tip after focus leaves.            | holds |       |
| tip-24 | false |       | false | focusout | hides | With no trigger active, the tip hides.               | holds |       |
| tip-25 |       |       | false | click    | stays | A click on an open tip that no click holds pins it.  | holds |       |
| tip-26 | true  |       | true  | click    | stays | The pointer holds the tip after a click releases it. | holds |       |
| tip-27 |       | true  | true  | click    | stays | Focus holds the tip after a click releases it.       | holds |       |
| tip-28 | false | false | true  | click    | hides | A second click hides a tip that nothing else holds.  | holds |       |

## Requests

| id     | door   | displayed | enabled | fault                       | answer  | why                                                                       | state | today |
| ------ | ------ | --------- | ------- | --------------------------- | ------- | ------------------------------------------------------------------------- | ----- | ----- |
| tip-29 |        |           |         | destroyed                   | refused | A destroyed tip answers nothing.                                          | holds |       |
| tip-30 | show   | false     |         | not destroyed               | throws  | A show call reports a trigger that is not displayed before anything else. | holds |       |
| tip-31 | toggle | false     | true    | not destroyed               | throws  | A toggle reports a trigger that is not displayed when its delay ends.     | holds |       |
| tip-32 | toggle | false     | false   | not destroyed               | refused | A disabled tip ignores a toggle, so nothing is reported.                  | holds |       |
| tip-33 |        | true      | false   | not destroyed               | refused | A disabled tip refuses every request.                                     | holds |       |
| tip-34 |        | true      | true    | nothing                     | opens   | A request with no fault opens the tip.                                    | holds |       |
| tip-35 |        | true      | true    | empty \| vetoed \| detached | refused | A tip with no content, a veto, and a detached trigger open nothing.       | holds |       |

## Escape

| id     | persistent | visible | guard         | escape | default   | why                                                               | state            | today     |
| ------ | ---------- | ------- | ------------- | ------ | --------- | ----------------------------------------------------------------- | ---------------- | --------- |
| tip-36 | true       | true    | nothing       | hides  | prevented | Escape dismisses an open persistent tip and stops there.          | holds            |           |
| tip-37 | false      |         |               | stays  |           | Without the persistent option, Escape passes the tip by.          | holds            |           |
| tip-38 | true       | false   |               | stays  |           | A persistent tip that is not visible has nothing to dismiss.      | holds            |           |
| tip-39 | false      |         | not prevented |        | kept      | Without the persistent option, the key keeps its default.         | holds            |           |
| tip-40 | true       | false   | not prevented |        | kept      | A persistent tip that is not visible leaves the key alone.        | holds            |           |
| tip-41 |            |         | prevented     |        | prevented | A key another listener prevented stays prevented.                 | holds            |           |
| tip-42 | true       | true    | composing     | stays  |           | Escape belongs to the composition.                                | owed composition | hides     |
| tip-43 | true       | true    | composing     |        | kept      | Escape belongs to the composition, so the tip leaves its default. | owed composition | prevented |
| tip-44 | true       | true    | prevented     | stays  |           | A key another listener prevented dismisses no tip.                | owed prevention  | hides     |
