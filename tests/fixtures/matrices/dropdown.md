# Dropdown

Whether a `BootstrapDropdown` menu is open after each call and native event, which events its dismissal policy admits, where focus goes after a close, and what a call from inside an event does.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                          |
| ----------- | --------- | ----------------------------------------------------------------------------- |
| from        | condition | closed, open, or destroyed, read from `visible` and `destroyed`               |
| event       | condition | a public call, or an outside click or Tab release passed to `dismiss`         |
| disabled    | condition | whether the toggle is disabled                                                |
| vetoed      | condition | whether a listener prevents the cancelable event                              |
| inside      | condition | the `dismiss.inside` option                                                   |
| outside     | condition | the `dismiss.outside` option                                                  |
| release     | condition | click, secondary, tab, or enter: a click, a secondary click, or a key release |
| target      | condition | toggle, item, content, field, or page, the element the event starts on        |
| returnFocus | condition | the `returnFocus` option                                                      |
| by          | condition | item, content, page, or hide: the click that closes the menu, or a call       |
| focus       | condition | menu, body, or elsewhere, where focus is when the menu closes                 |
| during      | condition | show, open, hide, or close, the event whose listener makes the call           |
| call        | condition | show, hide, toggle, or destroy                                                |
| to          | outcome   | closed, open, or destroyed                                                    |
| menu        | outcome   | the menu after the event: open or closed                                      |
| leaves      | outcome   | the menu after the outer request returns: open or closed                      |
| lands       | outcome   | where focus is after the close: toggle or kept                                |
| completes   | outcome   | how often the outer request's completion event is sent: never, once, or twice |

## Lifecycle transitions

| id          | from          | event                          | disabled | vetoed | to        | why                                                                    | state | today |
| ----------- | ------------- | ------------------------------ | -------- | ------ | --------- | ---------------------------------------------------------------------- | ----- | ----- |
| dropdown-1  | closed        | show \| toggle                 | false    | false  | open      | A show request opens a closed menu.                                    | holds |       |
| dropdown-2  | closed        | show \| toggle                 | true     |        | closed    | A disabled toggle opens no menu.                                       | holds |       |
| dropdown-3  | closed        | show \| toggle                 |          | true   | closed    | A vetoed request leaves the menu closed.                               | holds |       |
| dropdown-4  | closed        | hide \| click \| tab           |          |        | closed    | A closed menu has nothing to close.                                    | holds |       |
| dropdown-5  | open          | hide \| toggle                 | false    | false  | closed    | A hide request closes an open menu.                                    | holds |       |
| dropdown-6  | open          | hide \| toggle                 | true     |        | open      | A disabled toggle refuses the calls that close its menu, as Bootstrap. | holds |       |
| dropdown-7  | open          | click \| tab                   |          | false  | closed    | A dismissal on the page closes the menu, whatever the toggle's state.  | holds |       |
| dropdown-8  | open          | hide \| toggle \| click \| tab |          | true   | open      | A vetoed request leaves the menu open.                                 | holds |       |
| dropdown-9  | open          | show                           |          |        | open      | An open menu ignores a second show request.                            | holds |       |
| dropdown-10 | not destroyed | destroy                        |          |        | destroyed | Teardown ends every live state.                                        | holds |       |
| dropdown-11 | destroyed     |                                |          |        | destroyed | A destroyed dropdown answers nothing.                                  | holds |       |

## Dismissal

| id          | inside | outside | release            | target                   | menu   | why                                                                       | state | today |
| ----------- | ------ | ------- | ------------------ | ------------------------ | ------ | ------------------------------------------------------------------------- | ----- | ----- |
| dropdown-12 |        |         | secondary \| enter |                          | open   | A secondary click and any key release except Tab dismiss nothing.         | holds |       |
| dropdown-13 |        |         | click \| tab       | toggle                   | open   | The toggle's own event belongs to its toggle request.                     | holds |       |
| dropdown-14 | false  |         | click \| tab       | item \| content \| field | open   | Without the inside option, an event in the menu dismisses nothing.        | holds |       |
| dropdown-15 | true   |         | click              | item \| content          | closed | The inside option closes the menu on a click in it.                       | holds |       |
| dropdown-16 |        |         | click              | field                    | open   | A click on a form control in the menu keeps the menu open.                | holds |       |
| dropdown-17 | true   |         | tab                | item \| content \| field | open   | Tab moves between the controls of an open menu.                           | holds |       |
| dropdown-18 |        | true    | click \| tab       | page                     | closed | The outside option closes the menu on an event elsewhere on the page.     | holds |       |
| dropdown-19 |        | false   | click \| tab       | page                     | open   | Without the outside option, an event elsewhere on the page keeps it open. | holds |       |

## Focus after a close

| id          | returnFocus | by       | focus        | lands  | why                                                                    | state | today |
| ----------- | ----------- | -------- | ------------ | ------ | ---------------------------------------------------------------------- | ----- | ----- |
| dropdown-20 | false       |          |              | kept   | Without the returnFocus option, a close moves no focus.                | holds |       |
| dropdown-21 | true        | not item |              | kept   | Only an item click returns focus.                                      | holds |       |
| dropdown-22 | true        | item     | menu \| body | toggle | An item click that leaves focus abandoned returns focus to the toggle. | holds |       |
| dropdown-23 | true        | item     | elsewhere    | kept   | Focus the page already moved elsewhere stays there.                    | holds |       |

## Calls inside events

| id          | during | call           | leaves | completes | why                                                                       | state | today |
| ----------- | ------ | -------------- | ------ | --------- | ------------------------------------------------------------------------- | ----- | ----- |
| dropdown-24 | show   | show \| toggle | open   | twice     | A show request nested in the show event completes, and so does the outer. | holds |       |
| dropdown-25 | show   | hide           | open   | once      | A menu that is not open yet refuses a hide request.                       | holds |       |
| dropdown-26 | open   | show           | open   | once      | An open menu refuses a second show request.                               | holds |       |
| dropdown-27 | open   | hide \| toggle | closed | once      | A hide request nested in the open event closes the menu.                  | holds |       |
| dropdown-28 | hide   | hide \| toggle | closed | twice     | A hide request nested in the hide event completes, and so does the outer. | holds |       |
| dropdown-29 | hide   | show           | closed | once      | A menu that is still open refuses a show request.                         | holds |       |
| dropdown-30 | close  | show \| toggle | open   | once      | A show request nested in the close event opens the menu again.            | holds |       |
| dropdown-31 | close  | hide           | closed | once      | A closed menu refuses a hide request.                                     | holds |       |
| dropdown-32 | show   | destroy        | closed | never     | Teardown in the show event stops the opening.                             | holds |       |
| dropdown-33 | hide   | destroy        | open   | never     | Teardown in the hide event stops the close and leaves the menu as it is.  | holds |       |
| dropdown-34 | open   | destroy        | open   | once      | Teardown leaves an open menu as it is.                                    | holds |       |
| dropdown-35 | close  | destroy        | closed | once      | Teardown leaves a closed menu as it is.                                   | holds |       |
