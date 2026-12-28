# Splitter

Which state `VeneerSplitter` holds after each call, key, press, box change, and gesture ending, what each ending restores and reports, which requests it refuses, and how it releases and restores markup while dormant.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                                                                       |
| ----------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| from        | condition | expanded, collapsed, grabbed, dormant, or destroyed, read from `size`, `captured`, separator box presence, and `destroyed` |
| event       | condition | a public call, a key, a pointer step, a separator box change, or a change outside the engine                               |
| collapsible | condition | the `collapsible` option                                                                                                   |
| origin      | condition | expanded or collapsed, the state the gesture started from or the state held while dormant                                  |
| moved       | condition | whether the gesture changed the size before it ended                                                                       |
| ending      | condition | the event that ends the gesture                                                                                            |
| travel      | condition | the pointer's path: toward a larger primary pane, toward a smaller one, or across the axis                                 |
| pane        | outcome   | moves or kept                                                                                                              |
| door        | condition | resize, collapse, expand, arrow, home, enter, press, or escape during a gesture                                            |
| fault       | condition | nothing, or the one reason to refuse that the request meets                                                                |
| guard       | condition | nothing, composing, or prevented, read from the Escape event                                                               |
| gesture     | outcome   | whether Escape ends the gesture: ends or continues                                                                         |
| to          | outcome   | expanded, collapsed, grabbed, dormant, or destroyed                                                                        |
| size        | outcome   | kept as the gesture left it, or back at the origin                                                                         |
| restore     | outcome   | whether a change event with `by: 'restore'` is sent: sent or nothing                                                       |
| end         | outcome   | committed or aborted, read from the end event's `aborted` detail, or nothing without the event                             |
| answer      | outcome   | accepted or refused                                                                                                        |
| default     | outcome   | prevented or kept                                                                                                          |
| surface     | condition | boxless container form: d-none, hidden-host, closed-details, or hidden-tab                                                 |
| step        | condition | dormant lifecycle step: construct, vanish, request, appear, or destroy                                                     |
| markup      | outcome   | whether host and panes hold authored markup or projected attributes and styles                                             |
| kept        | outcome   | whether `size` and `collapsed` stay retained                                                                               |
| notice      | outcome   | whether an idle dormant transition or refusal emits anything: silent                                                       |

## Lifecycle transitions

| id          | from                             | event                                                                            | collapsible | origin    | to        | why                                                                            | state | today |
| ----------- | -------------------------------- | -------------------------------------------------------------------------------- | ----------- | --------- | --------- | ------------------------------------------------------------------------------ | ----- | ----- |
| splitter-1  | expanded                         | collapse \| enter                                                                | true        |           | collapsed | A collapsible primary pane closes on a collapse call and on Enter.             | holds |       |
| splitter-2  | expanded                         | collapse \| enter                                                                | false       |           | expanded  | Without the collapsible option, a collapse call and Enter close nothing.       | holds |       |
| splitter-3  | expanded                         | resize \| expand \| arrow \| home                                                |             |           | expanded  | An expanded request stays between the bounds.                                  | holds |       |
| splitter-4  | collapsed                        | resize \| expand \| arrow \| home \| enter                                       |             |           | expanded  | A collapsed primary pane opens on every request for an expanded size.          | holds |       |
| splitter-5  | collapsed                        | collapse                                                                         |             |           | collapsed | A collapsed primary pane refuses a second collapse call.                       | holds |       |
| splitter-6  | expanded \| collapsed            | press                                                                            |             |           | grabbed   | A primary press on the separator starts a captured gesture.                    | holds |       |
| splitter-7  | expanded                         | drag \| release \| escape \| cancel \| lost \| blur \| disable \| grow \| appear |             |           | expanded  | An ending event or box check with no gesture in progress changes nothing.      | holds |       |
| splitter-8  | collapsed                        | drag \| release \| escape \| cancel \| lost \| blur \| disable \| grow \| appear |             |           | collapsed | An ending event or box check with no gesture in progress changes nothing.      | holds |       |
| splitter-9  | grabbed                          | resize \| collapse \| expand \| arrow \| home \| enter                           |             |           | grabbed   | A gesture in progress refuses every call and key that sizes a pane.            | holds |       |
| splitter-10 | grabbed                          | press \| drag                                                                    |             |           | grabbed   | A gesture in progress follows its own pointer and refuses another press.       | holds |       |
| splitter-34 | grabbed                          | grow                                                                             |             |           | grabbed   | A host that grows across the resizing axis keeps the gesture.                  | holds |       |
| splitter-35 | grabbed                          | appear                                                                           |             |           | grabbed   | A box check while a gesture in progress has a box keeps the gesture.           | holds |       |
| splitter-11 | grabbed                          | release \| escape \| cancel \| lost \| blur \| disable                           |             | expanded  | expanded  | An unmoved gesture that started on an expanded pane leaves the pane expanded.  | holds |       |
| splitter-26 | grabbed                          | release \| escape \| cancel \| lost \| blur \| disable                           |             | collapsed | collapsed | An unmoved gesture that started on a collapsed pane leaves the pane collapsed. | holds |       |
| splitter-36 | expanded \| collapsed \| grabbed | vanish                                                                           |             |           | dormant   | Losing the separator box makes the splitter dormant and ends any gesture.      | holds |       |
| splitter-37 | dormant                          | appear                                                                           |             | expanded  | expanded  | Taking a separator box restores a held expanded state.                         | holds |       |
| splitter-38 | dormant                          | appear                                                                           |             | collapsed | collapsed | Taking a separator box restores a held collapsed state.                        | holds |       |
| splitter-39 | dormant                          | none appear \| destroy                                                           |             |           | dormant   | A dormant splitter refuses calls, keys, and pointer events and stays dormant.  | holds |       |
| splitter-12 | not destroyed                    | destroy                                                                          |             |           | destroyed | Teardown ends every live state.                                                | holds |       |
| splitter-13 | destroyed                        |                                                                                  |             |           | destroyed | A destroyed splitter answers nothing.                                          | holds |       |

## Gesture endings

| id          | origin | moved | ending                                                                          | size   | restore | end       | why                                                                                  | state | today |
| ----------- | ------ | ----- | ------------------------------------------------------------------------------- | ------ | ------- | --------- | ------------------------------------------------------------------------------------ | ----- | ----- |
| splitter-14 |        |       | release                                                                         | kept   | nothing | committed | A release keeps the size under the pointer.                                          | holds |       |
| splitter-15 |        | true  | escape \| cancel \| lost \| blur \| disable \| disconnect \| geometry \| vanish | origin | sent    | aborted   | An interruption after a move returns the size and reports the change before the end. | holds |       |
| splitter-16 |        | false | escape \| cancel \| lost \| blur \| disable \| disconnect \| geometry \| vanish | kept   | nothing | aborted   | An interruption before any move has no size to return.                               | holds |       |
| splitter-17 |        |       | destroy                                                                         | kept   | nothing | nothing   | Teardown sends no completion.                                                        | holds |       |

## Gesture travel

| id          | origin    | travel            | pane  | why                                                                        | state | today |
| ----------- | --------- | ----------------- | ----- | -------------------------------------------------------------------------- | ----- | ----- |
| splitter-27 | expanded  | larger \| smaller | moves | A gesture that started on an expanded pane follows its pointer.            | holds |       |
| splitter-28 | expanded  | across            | kept  | Travel across the resizing axis changes no size.                           | holds |       |
| splitter-29 | collapsed | larger            | moves | A gesture that started on a collapsed pane opens it toward a larger size.  | holds |       |
| splitter-30 | collapsed | smaller \| across | kept  | A gesture that started on a collapsed pane never jumps to the lower bound. | holds |       |

## Requests

| id          | door                   | fault                                                      | answer   | default   | why                                                                             | state | today |
| ----------- | ---------------------- | ---------------------------------------------------------- | -------- | --------- | ------------------------------------------------------------------------------- | ----- | ----- |
| splitter-18 |                        | nothing                                                    | accepted |           | A request with no fault changes the size or starts a gesture.                   | holds |       |
| splitter-19 |                        | host \| separator \| hidden \| vetoed \| reentrant \| same | refused  |           | A disabled or hidden splitter, a veto, a reentrant call, and no change refuse.  | holds |       |
| splitter-20 |                        | shift \| control \| meta \| alt \| composing               | refused  |           | A modifier key and composition pass every key through.                          | holds |       |
| splitter-21 |                        | prevented                                                  | refused  |           | A key another listener prevented sizes no pane.                                 | holds |       |
| splitter-22 | arrow \| home \| enter | nothing \| same \| vetoed \| prevented                     |          | prevented | A key the separator owns never scrolls the page, whether or not the size moves. | holds |       |
| splitter-23 | arrow \| home \| enter | none nothing \| same \| vetoed \| prevented                |          | kept      | A key the separator does not take keeps its default.                            | holds |       |
| splitter-24 | press                  | nothing                                                    |          | prevented | A captured press selects no text.                                               | holds |       |
| splitter-25 | press                  | not nothing                                                |          | kept      | A press that starts no gesture keeps its default.                               | holds |       |

## Escape

| id          | door   | guard     | gesture   | default   | why                                               | state | today |
| ----------- | ------ | --------- | --------- | --------- | ------------------------------------------------- | ----- | ----- |
| splitter-31 | escape | nothing   | ends      | prevented | Escape ends the gesture and claims the key.       | holds |       |
| splitter-32 | escape | composing | continues | kept      | Escape belongs to the composition.                | holds |       |
| splitter-33 | escape | prevented | continues | prevented | A key another listener prevented ends no gesture. | holds |       |

## Dormant

| id          | surface                                               | step      | markup    | kept     | notice | why                                                                                                                               | state | today |
| ----------- | ----------------------------------------------------- | --------- | --------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| splitter-40 | d-none \| hidden-host \| closed-details \| hidden-tab | construct | authored  | retained | silent | Constructed without a separator box writes nothing, keeps initial size, and emits nothing.                                        | holds |       |
| splitter-41 | d-none \| hidden-host \| closed-details \| hidden-tab | vanish    | authored  | retained | silent | Losing the separator box releases host and pane projections to authored markup, keeps size and collapsed state, and stays silent. | holds |       |
| splitter-42 | d-none \| hidden-host \| closed-details \| hidden-tab | request   | authored  | retained | silent | A dormant splitter refuses pointer, key, and member changes without an event, writes nothing, and keeps size and collapsed state. | holds |       |
| splitter-43 | d-none \| hidden-host \| closed-details \| hidden-tab | appear    | projected | retained | silent | Taking a separator box writes the kept size and collapsed state back and emits nothing.                                           | holds |       |
| splitter-44 | d-none \| hidden-host \| closed-details \| hidden-tab | destroy   | authored  | retained | silent | Teardown from dormant keeps authored markup intact, keeps the final size readable, and emits nothing.                             | holds |       |
