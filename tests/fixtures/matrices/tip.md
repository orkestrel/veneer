# Tip

When a `BootstrapTip` shows, waits, and leaves, what holds it open, what closes it, which show requests it refuses, where it stands, what it shows, and where it moves the focus.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column     | part      | from                                                                                                                                                                                                |
| ---------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from       | condition | hidden, crossed, waiting, held, shown, leaving, or destroyed                                                                                                                                        |
| event      | condition | enter or exit by the pointer, elapse of the delay in progress, or a call                                                                                                                            |
| hover      | condition | whether the pointer holds the tip                                                                                                                                                                   |
| focus      | condition | whether focus holds the tip                                                                                                                                                                         |
| click      | condition | whether a click holds the tip                                                                                                                                                                       |
| exit       | condition | mouseout, focusout, or click, the event that arrives on the shown tip                                                                                                                               |
| door       | condition | show or toggle                                                                                                                                                                                      |
| displayed  | condition | whether the trigger's own style displays it                                                                                                                                                         |
| enabled    | condition | whether `disable` ran last                                                                                                                                                                          |
| fault      | condition | nothing, empty, vetoed, detached, or destroyed                                                                                                                                                      |
| persistent | condition | the `persistent` option                                                                                                                                                                             |
| visible    | condition | whether the tip shows when the key or the write arrives                                                                                                                                             |
| guard      | condition | nothing, composing, or prevented, read from the event                                                                                                                                               |
| painted    | condition | whether the open panel is painted, which it is not while its trigger is scrolled out of view                                                                                                        |
| tips       | condition | one or two, the tips open when the key arrives                                                                                                                                                      |
| change     | condition | what happens to the trigger of an open tip, or to the panel that holds the trigger; unseen is a trigger that is scrolled away and then hidden                                                       |
| outside    | condition | whether the `autoClose` option holds `outside`                                                                                                                                                      |
| act        | condition | what happens while the popover is open: the place of a press, a keyboard click elsewhere after a press abandoned in the panel, or the popover, nested, hinting as a tooltip, or foreign, that opens |
| opens      | condition | hover, focus, click, or manual, the one trigger kind the tip has                                                                                                                                    |
| hold       | condition | pointer or focus, which enters the panel                                                                                                                                                            |
| at         | condition | inside the panel, left for the page, or returned to the trigger                                                                                                                                     |
| role       | condition | the `role` option, tooltip or dialog                                                                                                                                                                |
| return     | condition | the `returnFocus` option                                                                                                                                                                            |
| within     | condition | whether the panel holds the focus when it closes                                                                                                                                                    |
| value      | condition | text or empty, the value written to the slot                                                                                                                                                        |
| room       | condition | enough, tight at less than 8 px over the panel, or short, on the side the tip asks for                                                                                                              |
| other      | condition | enough or short, the room on the opposite side                                                                                                                                                      |
| padding    | condition | the `padding` option in pixels                                                                                                                                                                      |
| lines      | condition | one or two, the lines the trigger takes                                                                                                                                                             |
| side       | condition | top, right, bottom, or left in the placement                                                                                                                                                        |
| align      | condition | start or end in the placement, or alone for a side with no alignment                                                                                                                                |
| dir        | condition | the document's direction, ltr or rtl                                                                                                                                                                |
| tap        | condition | first or second on the trigger, or elsewhere after the first                                                                                                                                        |
| template   | condition | stock, known, missing, or option, the source of the panel's markup                                                                                                                                  |
| option     | condition | placement, customClass, content, or title                                                                                                                                                           |
| given      | condition | string or function, the kind of the option's value                                                                                                                                                  |
| text       | condition | whether the trigger has text                                                                                                                                                                        |
| labeled    | condition | whether the trigger has an `aria-label`                                                                                                                                                             |
| titled     | condition | whether the trigger has a text `data-bs-title`                                                                                                                                                      |
| ended      | condition | whether the tip has been destroyed                                                                                                                                                                  |
| to         | outcome   | the state after the event: crossed follows an exit before the tip shows, and held needs a trigger                                                                                                   |
| tip        | outcome   | stays or hides                                                                                                                                                                                      |
| answer     | outcome   | opens, refused, or throws                                                                                                                                                                           |
| escape     | outcome   | whether Escape hides the tip: hides or stays                                                                                                                                                        |
| default    | outcome   | prevented or kept                                                                                                                                                                                   |
| fate       | outcome   | whether the tip stays or hides after the change                                                                                                                                                     |
| verdict    | outcome   | whether the tip stays or hides after the act                                                                                                                                                        |
| keeps      | outcome   | whether the panel stays or hides at that place                                                                                                                                                      |
| starts     | outcome   | where the engine moves the focus as the tip opens: panel or nowhere                                                                                                                                 |
| ends       | outcome   | where the engine moves the focus as the tip closes: trigger or nowhere                                                                                                                              |
| wiring     | outcome   | whether the panel describes its trigger, or the trigger controls it                                                                                                                                 |
| slot       | outcome   | filled, removed, or waits for the next show                                                                                                                                                         |
| panel      | outcome   | kept or absent after the write                                                                                                                                                                      |
| announces  | outcome   | the lifecycle events a write fires                                                                                                                                                                  |
| lands      | outcome   | requested or opposite, the side the panel stands on                                                                                                                                                 |
| arrow      | outcome   | what the point of the arrow meets: the trigger's text, or the space between its lines                                                                                                               |
| faces      | outcome   | the physical side the panel stands on                                                                                                                                                               |
| edge       | outcome   | center, start, or end, the resolved alignment                                                                                                                                                       |
| shows      | outcome   | open or closed after the tap                                                                                                                                                                        |
| fills      | outcome   | configured, clone, or option, the content the panel shows, or refused                                                                                                                               |
| takes      | outcome   | the value, or the code of the error                                                                                                                                                                 |
| name       | outcome   | own, title, or nothing, what names the trigger                                                                                                                                                      |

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

| id     | persistent | visible | guard         | painted | tips | escape | default   | why                                                               | state | today |
| ------ | ---------- | ------- | ------------- | ------- | ---- | ------ | --------- | ----------------------------------------------------------------- | ----- | ----- |
| tip-36 | true       | true    | nothing       |         |      | hides  | prevented | Escape dismisses an open persistent tip and stops there.          | holds |       |
| tip-37 | false      |         |               |         |      | stays  |           | Without the persistent option, Escape passes the tip by.          | holds |       |
| tip-38 | true       | false   |               |         |      | stays  |           | A persistent tip that is not visible has nothing to dismiss.      | holds |       |
| tip-39 | false      |         | not prevented |         |      |        | kept      | Without the persistent option, the key keeps its default.         | holds |       |
| tip-40 | true       | false   | not prevented |         |      |        | kept      | A persistent tip that is not visible leaves the key alone.        | holds |       |
| tip-41 |            |         | prevented     |         |      |        | prevented | A key another listener prevented stays prevented.                 | holds |       |
| tip-42 | true       | true    | composing     |         |      | stays  |           | Escape belongs to the composition.                                | holds |       |
| tip-43 | true       | true    | composing     |         |      |        | kept      | Escape belongs to the composition, so the tip leaves its default. | holds |       |
| tip-44 | true       | true    | prevented     |         |      | stays  |           | A key another listener prevented dismisses no tip.                | holds |       |
| tip-45 | true       | true    | nothing       | false   |      | hides  | prevented | A panel hidden with its trigger out of view is still open.        | holds |       |
| tip-46 | true       | true    | nothing       |         | two  | hides  | prevented | One Escape dismisses every persistent tip that is open.           | holds |       |

## Trigger changes

| id     | change                                          | fate  | why                                                                         | state | today |
| ------ | ----------------------------------------------- | ----- | --------------------------------------------------------------------------- | ----- | ----- |
| tip-47 | hidden \| unseen \| removed \| pane \| collapse | hides | A trigger that loses its box leaves the panel nothing to point at.          | holds |       |
| tip-48 | modal                                           | hides | A closing modal takes the tips inside it with it.                           | holds |       |
| tip-49 | scrolled                                        | stays | A trigger scrolled out of a region comes back with its tip.                 | holds |       |
| tip-50 | inert \| disabled                               | stays | A trigger that answers no press keeps its box, and so its tip.              | holds |       |
| tip-51 | offcanvas                                       | stays | A closed offcanvas hides its trigger by `visibility`, which leaves the box. | holds |       |

## Dismissal

| id     | outside | act                                           | verdict | why                                                                                                                     | state | today |
| ------ | ------- | --------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tip-52 | true    | elsewhere \| abandoned \| tip                 | hides   | A press outside and another popover of the scope close a popover that opts in.                                          | holds |       |
| tip-53 | true    | trigger \| panel \| nested \| hint \| foreign | stays   | The trigger, the panel, a popover that opens from the panel, a tooltip, and a popover of another scope are not outside. | holds |       |
| tip-54 | false   | not control                                   | stays   | A tip that does not opt in ignores every press and every other tip.                                                     | holds |       |
| tip-55 |         | control                                       | hides   | A dismiss control closes the popover that holds it.                                                                     | holds |       |

## Panel holds

| id     | persistent | opens     | hold    | at             | keeps | why                                                                   | state | today |
| ------ | ---------- | --------- | ------- | -------------- | ----- | --------------------------------------------------------------------- | ----- | ----- |
| tip-56 | true       |           |         | inside         | stays | The pointer or the focus inside a persistent panel holds it.          | holds |       |
| tip-57 | true       |           |         | left           | hides | With neither inside, a persistent panel closes after its delay.       | holds |       |
| tip-58 | true       | hover     | pointer | returned       | stays | The trigger that opens on hover holds the pointer that returns to it. | holds |       |
| tip-59 | true       | not hover | pointer | returned       | hides | A trigger that does not open on hover holds no pointer.               | holds |       |
| tip-60 | true       | focus     | focus   | returned       | stays | The trigger that opens on focus holds the focus that returns to it.   | holds |       |
| tip-61 | true       | not focus | focus   | returned       | hides | A trigger that does not open on focus holds no focus.                 | holds |       |
| tip-62 | false      |           |         | inside \| left | hides | Without the persistent option, the panel holds nothing.               | holds |       |

## Focus and role

| id     | role    | return | within | starts  | ends    | wiring    | why                                                            | state | today |
| ------ | ------- | ------ | ------ | ------- | ------- | --------- | -------------------------------------------------------------- | ----- | ----- |
| tip-63 | tooltip |        |        | nowhere |         | describes | The panel describes its trigger and takes no focus.            | holds |       |
| tip-64 | dialog  |        |        | panel   |         | controls  | A dialog takes the focus, and its trigger controls it.         | holds |       |
| tip-65 |         | true   | true   |         | trigger |           | A close returns the focus that the panel holds.                | holds |       |
| tip-66 |         | false  |        |         | nowhere |           | Without the return option, a close moves no focus.             | holds |       |
| tip-67 |         | true   | false  |         | nowhere |           | The focus elsewhere on the page stays where the person put it. | holds |       |

## Writes

| id     | visible       | value | slot    | panel  | announces | why                                                                          | state | today |
| ------ | ------------- | ----- | ------- | ------ | --------- | ---------------------------------------------------------------------------- | ----- | ----- |
| tip-68 | true          | text  | filled  |        |           | A write fills the slot in place.                                             | holds |       |
| tip-69 | true          | empty | removed |        |           | An empty value removes its slot.                                             | holds |       |
| tip-70 | true          |       |         | kept   |           | A write on a shown tip keeps the panel, and with it the focus and the holds. | holds |       |
| tip-71 | false         |       | waits   | absent |           | A write on a hidden tip waits for the next show.                             | holds |       |
| tip-72 | true \| false |       |         |        | nothing   | A write asks for no show, so it fires no event.                              | holds |       |

## Room

| id     | room   | other  | padding | lands     | why                                                            | state | today |
| ------ | ------ | ------ | ------- | --------- | -------------------------------------------------------------- | ----- | ----- |
| tip-73 | enough |        |         | requested | A side with room takes the panel.                              | holds |       |
| tip-74 | tight  |        | 0       | requested | Without padding, the panel can stand in less room.             | holds |       |
| tip-75 | tight  | enough | 8       | opposite  | The panel turns before it leaves less room than the padding.   | holds |       |
| tip-76 | short  | enough |         | opposite  | The panel turns where its side has no room.                    | holds |       |
| tip-77 |        | short  |         | requested | Where no side has room, the panel keeps the side it was given. | holds |       |

## Arrow

| id     | lines | arrow   | why                                                                            | state | today |
| ------ | ----- | ------- | ------------------------------------------------------------------------------ | ----- | ----- |
| tip-78 | one   | text    | The arrow points at the center of the trigger.                                 | holds |       |
| tip-79 | two   | between | The arrow points at the center of the box around both lines, as Popper's does. | holds |       |

## Sides

| id     | side          | align | dir | faces  | edge   | why                                                        | state | today |
| ------ | ------------- | ----- | --- | ------ | ------ | ---------------------------------------------------------- | ----- | ----- |
| tip-80 | top           |       |     | top    |        | The direction moves no panel over its trigger.             | holds |       |
| tip-81 | bottom        |       |     | bottom |        | The direction moves no panel under its trigger.            | holds |       |
| tip-82 | left          |       | ltr | left   |        | The side is the one named.                                 | holds |       |
| tip-83 | left          |       | rtl | right  |        | A right-to-left document mirrors the sides.                | holds |       |
| tip-84 | right         |       | ltr | right  |        | The side is the one named.                                 | holds |       |
| tip-85 | right         |       | rtl | left   |        | A right-to-left document mirrors the sides.                | holds |       |
| tip-86 |               | alone |     |        | center | A side alone centers the panel.                            | holds |       |
| tip-87 |               | start | ltr |        | start  | The alignment is the one named.                            | holds |       |
| tip-88 |               | end   | ltr |        | end    | The alignment is the one named.                            | holds |       |
| tip-89 | top \| bottom | start | rtl |        | end    | A right-to-left document mirrors the edges along the line. | holds |       |
| tip-90 | top \| bottom | end   | rtl |        | start  | A right-to-left document mirrors the edges along the line. | holds |       |
| tip-91 | left \| right | start | rtl |        | start  | The direction mirrors no edge across the line.             | holds |       |
| tip-92 | left \| right | end   | rtl |        | end    | The direction mirrors no edge across the line.             | holds |       |

## Taps

| id     | opens          | tap                | shows  | why                                                                   | state | today |
| ------ | -------------- | ------------------ | ------ | --------------------------------------------------------------------- | ----- | ----- |
| tip-93 | manual         |                    | closed | A manual trigger answers no tap.                                      | holds |       |
| tip-94 | hover \| focus | first \| second    | open   | A tap brings the pointer and the focus, and a second tap leaves both. | holds |       |
| tip-95 | hover \| focus | elsewhere          | closed | A tap elsewhere takes the pointer and the focus away.                 | holds |       |
| tip-96 | click          | first \| elsewhere | open   | A click holds the tip until a second one.                             | holds |       |
| tip-97 | click          | second             | closed | The second click releases the tip.                                    | holds |       |

## Popover content

| id      | template | fills      | why                                                          | state | today |
| ------- | -------- | ---------- | ------------------------------------------------------------ | ----- | ----- |
| tip-98  | stock    | configured | A popover shows its configured title and body.               | holds |       |
| tip-99  | known    | clone      | A named template takes the place of the configured content.  | holds |       |
| tip-100 | option   | option     | A template option outranks the name in the markup.           | holds |       |
| tip-101 | missing  | refused    | A name that no template carries is a mistake in the options. | holds |       |

## Option values

| id      | option | given    | takes       | why                                                        | state | today |
| ------- | ------ | -------- | ----------- | ---------------------------------------------------------- | ----- | ----- |
| tip-106 |        | string   | value       | A placement, a class, a content, or a title is a value.    | holds |       |
| tip-107 |        | function | TIP_OPTIONS | A function in the place of a value is refused, not called. | holds |       |

## Trigger name

| id      | text  | labeled | titled | ended | name    | why                                          | state | today |
| ------- | ----- | ------- | ------ | ----- | ------- | -------------------------------------------- | ----- | ----- |
| tip-102 | true  |         |        |       | own     | The text of a trigger names it.              | holds |       |
| tip-103 |       | true    |        |       | own     | An authored label names a trigger.           | holds |       |
| tip-104 | false | false   | true   | false | title   | A title names a trigger that has neither.    | holds |       |
| tip-105 | false | false   | false  |       | nothing | With no title, the tip has no name to give.  | holds |       |
| tip-108 | false | false   | true   | true  | nothing | A destroyed tip takes back the name it gave. | holds |       |
