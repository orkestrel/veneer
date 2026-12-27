# Mount

When a reference screen of the showcase fills, which screen an address shows, and what a filled screen keeps until the page ends.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                 |
| --------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| screen    | condition | empty or filled, the carrier of the section before the arrival                                                                                                       |
| hash      | condition | section, its id; authored, an id its fragment writes; generated, an id `createSection` writes; stale, an absent id that opens with the id of the section; or unknown |
| departure | condition | accepted or refused, the answer of the screen that a person leaves                                                                                                   |
| fills     | outcome   | whether the arrival fills a screen: yes or no                                                                                                                        |
| shows     | outcome   | section, missing, or current, the one screen that shows after the arrival                                                                                            |
| lands     | outcome   | heading, element, or nothing, what the arrival focuses                                                                                                               |
| address   | outcome   | kept, or restored to the address of the current screen                                                                                                               |
| turn      | condition | first or last, the place of an address among the changes of one task                                                                                                 |
| builds    | outcome   | whether that address fills a screen: yes or no                                                                                                                       |
| arrives   | outcome   | whether the page arrives there: yes or no                                                                                                                            |
| from      | condition | empty, filled, or ended, read from the carrier and the abort of the page                                                                                             |
| event     | condition | arrive, a call of `mount`; throw, the same call while a specimen refuses to start; hide, a persisted `pagehide`; destroy; or start, a mount of the page again        |
| to        | outcome   | empty, filled, or ended                                                                                                                                              |
| answers   | outcome   | what the call of `mount` gives back: yes, no, or error, or nothing for an event that calls no `mount`                                                                |
| nodes     | outcome   | same, fresh, or nothing, the content of the carrier after the event                                                                                                  |
| match     | condition | where the first element that a reading looks for stands: section, root, shell, another screen, or nowhere                                                            |
| reads     | outcome   | value, the resolved value of that element, or words, the text the reading was authored with                                                                          |
| moment    | condition | filled, shown, or left, the last step of a carousel that cycles by itself                                                                                            |
| cycles    | outcome   | whether the carousel moves by itself: yes or no                                                                                                                      |
| part      | condition | section, authored, or generated, every id that a built screen holds                                                                                                  |
| owner     | outcome   | the screen that the lookup names before any screen is built                                                                                                          |
| holders   | outcome   | the count of built screens that hold the id                                                                                                                          |

## Arrivals

| id      | screen | hash                  | departure | fills | shows   | lands   | address  | why                                                                                            | state | today |
| ------- | ------ | --------------------- | --------- | ----- | ------- | ------- | -------- | ---------------------------------------------------------------------------------------------- | ----- | ----- |
| mount-1 | empty  | not unknown           |           | yes   |         |         |          | The screen fills before the page looks for the target, so a refused departure leaves it ready. | holds |       |
| mount-2 | filled |                       |           | no    |         |         |          | A screen fills one time.                                                                       | holds |       |
| mount-3 |        | unknown               |           | no    |         |         |          | No section holds the id, so no screen fills.                                                   | holds |       |
| mount-4 |        | section               | accepted  |       | section | heading | kept     | The address of a section leads to its heading.                                                 | holds |       |
| mount-5 |        | authored \| generated | accepted  |       | section | element | kept     | An address inside a screen leads to its element, on a first visit too.                         | holds |       |
| mount-6 |        | stale \| unknown      | accepted  |       | missing | heading | kept     | An id that stands nowhere shows the page for a missing destination.                            | holds |       |
| mount-7 |        |                       | refused   |       | current | nothing | restored | A refused departure keeps the screen and its address, and no arrival takes the focus.          | holds |       |

## Changes in one task

| id      | turn  | builds | arrives | why                                                                                                | state | today |
| ------- | ----- | ------ | ------- | -------------------------------------------------------------------------------------------------- | ----- | ----- |
| mount-8 | first | no     | no      | The page reads the address after the task, so an address that another one replaces builds nothing. | holds |       |
| mount-9 | last  | yes    | yes     | The last address of a task is the one screen that shows.                                           | holds |       |

## Lifecycle transitions

| id       | from      | event           | to     | answers | nodes   | why                                                                                         | state | today |
| -------- | --------- | --------------- | ------ | ------- | ------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| mount-10 | empty     | arrive          | filled | yes     | fresh   | The first arrival fills the screen and starts its specimens.                                | holds |       |
| mount-11 | empty     | throw           | empty  | error   | nothing | A specimen that refuses to start takes the whole mount back, so a later arrival tries anew. | holds |       |
| mount-12 | empty     | hide            | empty  | nothing | nothing | A page that the browser keeps for Back changes nothing.                                     | holds |       |
| mount-13 | filled    | arrive \| throw | filled | no      | same    | A filled screen starts nothing again and keeps what a person typed.                         | holds |       |
| mount-14 | filled    | hide            | filled | nothing | same    | A page that the browser keeps for Back keeps its state.                                     | holds |       |
| mount-15 | not ended | destroy         | ended  | nothing | nothing | The end of the page ends the specimens of every filled screen, then its scope.              | holds |       |
| mount-16 | ended     | arrive \| throw | ended  | no      | nothing | An ended page fills nothing.                                                                | holds |       |
| mount-17 | ended     | hide \| destroy | ended  | nothing | nothing | An ended page has nothing to keep or to end.                                                | holds |       |
| mount-18 |           | start           | empty  | nothing | nothing | A page that starts again fills no screen before an arrival.                                 | holds |       |

## Readings

| id       | match                    | reads | why                                                                                            | state | today |
| -------- | ------------------------ | ----- | ---------------------------------------------------------------------------------------------- | ----- | ----- |
| mount-19 | section \| root \| shell | value | These elements stand on the page whichever screens are filled.                                 | holds |       |
| mount-20 | another \| nowhere       | words | A value of another screen would change with the visits of a person, so the reading names none. | holds |       |

## Carousels

| id       | moment         | cycles | why                                                            | state | today |
| -------- | -------------- | ------ | -------------------------------------------------------------- | ----- | ----- |
| mount-21 | filled \| left | no     | A hidden carousel holds its slide.                             | holds |       |
| mount-22 | shown          | yes    | A carousel starts when its screen shows, on a first visit too. | holds |       |

## Ids

| id       | part                             | owner | holders | why                                                                               | state | today |
| -------- | -------------------------------- | ----- | ------- | --------------------------------------------------------------------------------- | ----- | ----- |
| mount-23 | section \| authored \| generated | own   | 1       | Every address of a screen leads to that screen alone, before the screen is built. | holds |       |
