# Drag

Which gesture a `VeneerDrag` host is in after each event, which grabs it refuses, where a drop moves the item, which host refuses it, when the end detail carries a refusal reason, which command buttons availability disables under `limited`, what a listener that interferes leaves behind, and what two hosts do after a handler calls one of them inside a crossing.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                     |
| --------- | --------- | -------------------------------------------------------------------------------------------------------- |
| from      | condition | idle, armed, native, touch, or destroyed                                                                 |
| event     | condition | a drag, touch, key, or click event on the item, a call, or remove, where the page takes the item out     |
| by        | condition | drag, touch, key, or command, the input that asks, or abort, a touch the browser aborts                  |
| fault     | condition | nothing, or the one reason to refuse that the grab meets                                                 |
| target    | condition | own, group, foreign, or page, where the pointer ends                                                     |
| slot      | condition | same or other, against the item's place in its own list                                                  |
| rule      | condition | the `refuse` option of the host under the item: absent, admits, or refuses                               |
| during    | condition | start, move, end, refuse, commit, or describe, the event or the option whose handler interferes          |
| act       | condition | nothing, veto, end, destroy, or reorder, what the listener does                                          |
| asks      | condition | source or peer, the host that the handler calls inside a crossing                                        |
| call      | condition | end, destroy, or refresh, what the handler calls inside a crossing                                       |
| to        | outcome   | the gesture after the event: armed is a press before it travels, and touch a held item                   |
| answer    | outcome   | starts or refused                                                                                        |
| default   | outcome   | prevented or kept, on a drag start and a key                                                             |
| result    | outcome   | the end event's outcome after a drop: moved or unchanged                                                 |
| lands     | outcome   | the end event's outcome after a gesture that meets a rule: moved or unchanged                            |
| paint     | outcome   | the drag class of the host while the item is over it: danger, or kept as authored                        |
| said      | outcome   | what the host's output says after the gesture: the position, or the reason of the refusal                |
| ended     | outcome   | the end event's outcome after a step: moved, unchanged, interrupted, or nothing if unsent                |
| crosses   | outcome   | the end event's outcome after such a crossing: moved, unchanged, interrupted, or nothing if unsent       |
| left      | outcome   | nothing, or the drag paint that stays on a host or an item after the gesture                             |
| next      | outcome   | the end event's outcome of the next key step on each of the two hosts                                    |
| limited   | condition | whether availability is on (`true`) or off (`false`)                                                     |
| authored  | condition | the authored disabled state of the button: enabled or disabled                                           |
| step      | condition | own for an in-list step, edge for a list or peer end, or peer for a transfer command                     |
| button    | outcome   | the button's disabled state after refresh: enabled or disabled                                           |
| reads     | outcome   | whether refresh asks `refuse`: yes or no                                                                 |
| notice    | outcome   | what refresh writes to output or drag paint: nothing                                                     |
| route     | condition | native for a native drop, pointer for a pointer release, key for a crossing key, or command              |
| end       | condition | refused by the last host, home or away after passing over a refusing host, escape, moved, or interrupted |
| reason    | outcome   | end detail's reason: sentence, absent, or fail for an impossible pair                                    |
| layout    | condition | grid or linear                                                                                           |
| hidden    | condition | middle, last, all-others, origin, row-end, held-row, own-place, head, held-item, or key-step             |
| placement | outcome   | joins-row, last-shown, cleared, row-start, unchanged, leading, or moves                                  |
| proof     | outcome   | the title of the test case that drives the row                                                           |

## Lifecycle transitions

| id      | from                     | event                                                                                  | to        | why                                                                   | state | today |
| ------- | ------------------------ | -------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- | ----- | ----- |
| drag-1  | idle                     | dragstart                                                                              | native    | A drag from the grip holds the item.                                  | holds |       |
| drag-2  | idle                     | press                                                                                  | armed     | A finger on the grip waits for travel.                                | holds |       |
| drag-3  | idle                     | slide \| lift \| drop \| dragend \| abort \| escape \| key \| command \| end \| remove | idle      | Nothing is held, and a key or command step ends where it begins.      | holds |       |
| drag-4  | armed                    | slide                                                                                  | touch     | Travel past the slop holds the item.                                  | holds |       |
| drag-5  | armed                    | lift \| abort \| escape \| end                                                         | idle      | A finger that leaves before it travels holds nothing.                 | holds |       |
| drag-6  | armed                    | dragstart \| press \| drop \| dragend \| key \| command                                | armed     | A finger on the grip refuses every other gesture.                     | holds |       |
| drag-7  | native                   | dragstart                                                                              | native    | A second drag start replaces the first drag.                          | holds |       |
| drag-8  | native                   | press \| slide \| lift \| abort \| key \| command                                      | native    | A drag in progress refuses a finger, a key, and a command.            | holds |       |
| drag-9  | native                   | drop \| dragend \| escape \| end                                                       | idle      | A drop, the end of the drag, Escape, and an end call let the item go. | holds |       |
| drag-10 | touch                    | lift \| abort \| escape \| end                                                         | idle      | A lift, an interruption, Escape, and an end call let the item go.     | holds |       |
| drag-11 | touch                    | dragstart \| press \| slide \| drop \| dragend \| key \| command                       | touch     | A finger that holds an item refuses every other gesture.              | holds |       |
| drag-12 | not destroyed            | destroy                                                                                | destroyed | Teardown ends every live state.                                       | holds |       |
| drag-13 | destroyed                |                                                                                        | destroyed | A destroyed host answers nothing.                                     | holds |       |
| drag-83 | armed \| native \| touch | remove                                                                                 | idle      | An item the page takes out, alone or with its list, is held no more.  | holds |       |

## Grab admission

| id      | by            | fault                                                   | answer  | default   | why                                                                   | state | today |
| ------- | ------------- | ------------------------------------------------------- | ------- | --------- | --------------------------------------------------------------------- | ----- | ----- |
| drag-14 |               | nothing                                                 | starts  |           | A grab with no fault starts a gesture.                                | holds |       |
| drag-15 |               | disabled \| vetoed \| unresolved                        | refused |           | A disabled item, a veto, and a selection that repeats an item refuse. | holds |       |
| drag-16 | drag \| touch | handle \| button                                        | refused |           | A grab off the handle or on a button inside it starts nothing.        | holds |       |
| drag-17 | key           | button \| bare \| shift \| control \| meta \| composing | refused |           | Only Alt with an arrow, on the item or its handle, moves the item.    | holds |       |
| drag-18 | key           | prevented                                               | refused |           | A key another listener prevented moves nothing.                       | holds |       |
| drag-19 | drag          | nothing                                                 |         | kept      | The browser runs an admitted drag.                                    | holds |       |
| drag-20 | drag          | not nothing                                             |         | prevented | The browser runs no refused drag.                                     | holds |       |
| drag-21 | key           | nothing \| vetoed                                       |         | prevented | The host claims the chord on every item it can move, vetoed or not.   | holds |       |
| drag-32 | key           | prevented                                               |         | prevented | A key another listener prevented stays prevented.                     | holds |       |
| drag-22 | key           | none nothing \| vetoed \| prevented                     |         | kept      | A key the host does not take keeps its default.                       | holds |       |

## Drops

| id      | target          | slot  | result    | why                                                            | state | today |
| ------- | --------------- | ----- | --------- | -------------------------------------------------------------- | ----- | ----- |
| drag-23 | own             | other | moved     | A drop at another slot of the list moves the item there.       | holds |       |
| drag-24 | own             | same  | unchanged | A drop at the slot the item already fills moves nothing.       | holds |       |
| drag-25 | group           |       | moved     | A drop on another host of the group moves the item into it.    | holds |       |
| drag-26 | foreign \| page |       | unchanged | A host of another group and the rest of the page take no item. | holds |       |

## Refusals

| id      | by             | target | rule             | lands     | paint  | said     | why                                                                              | state | today |
| ------- | -------------- | ------ | ---------------- | --------- | ------ | -------- | -------------------------------------------------------------------------------- | ----- | ----- |
| drag-33 |                | own    |                  | moved     |        | position | A list takes its own item at another slot and asks no rule.                      | holds |       |
| drag-34 |                | group  | absent \| admits | moved     |        | position | A host of the group without a rule, or whose rule admits the item, takes it.     | holds |       |
| drag-35 |                | group  | refuses          | unchanged |        | reason   | A host of the group whose rule refuses the item takes none and says the reason.  | holds |       |
| drag-36 | drag \| touch  | group  | refuses          |           | danger |          | A host of the group that refuses the item takes the danger class while it waits. | holds |       |
| drag-37 | drag \| touch  | group  | absent \| admits |           | kept   |          | A host of the group that takes the item keeps its own drag class.                | holds |       |
| drag-38 | drag \| touch  | own    |                  |           | kept   |          | The list the item comes from keeps its own drag class.                           | holds |       |
| drag-39 | key \| command |        |                  |           | kept   |          | A key and a command step at once, so no host is painted while the item waits.    | holds |       |

## Interference

| id      | during | act         | ended       | why                                                                      | state | today |
| ------- | ------ | ----------- | ----------- | ------------------------------------------------------------------------ | ----- | ----- |
| drag-27 |        | nothing     | moved       | A step that no listener touches moves the item.                          | holds |       |
| drag-28 | start  | not nothing | nothing     | A step stopped in the start event never began, so no end is sent.        | holds |       |
| drag-29 | move   | veto \| end | unchanged   | A step stopped in the move event leaves the order as it was.             | holds |       |
| drag-30 | move   | reorder     | interrupted | A listener that reorders the list in the move event keeps its own order. | holds |       |
| drag-31 | move   | destroy     | nothing     | Teardown in the move event sends no end.                                 | holds |       |

## Calls inside a crossing

| id      | by             | during          | call           | asks           | crosses     | next  | left    | why                                                                                        | state | today |
| ------- | -------------- | --------------- | -------------- | -------------- | ----------- | ----- | ------- | ------------------------------------------------------------------------------------------ | ----- | ----- |
| drag-40 | not abort      | move            | end            |                | unchanged   |       |         | An end that a listener of the move event asks of either host stops the crossing.           | holds |       |
| drag-41 | not abort      | end             |                |                | moved       |       |         | A crossing is complete in the end event.                                                   | holds |       |
| drag-42 | abort          | end             |                |                | unchanged   |       |         | An aborted touch moves nothing.                                                            | holds |       |
| drag-43 |                |                 |                | source \| peer |             | moved |         | A call inside a crossing leaves both hosts free, so the next step of each moves.           | holds |       |
| drag-44 | not abort      |                 | refresh        |                | moved       |       |         | A refresh interrupts no crossing.                                                          | holds |       |
| drag-45 | abort          |                 | refresh        |                | unchanged   |       |         | A refresh interrupts no abort.                                                             | holds |       |
| drag-46 |                | not end         | destroy        | source         | nothing     |       |         | A destroyed source sends no end.                                                           | holds |       |
| drag-47 |                | start           | end            | source         | nothing     |       |         | A source ended in the start event never held the item.                                     | holds |       |
| drag-48 | drag \| touch  | start \| refuse | end \| destroy | peer           | moved       |       |         | A pointer finds the peer again at each move and at the drop, a fresh one after a teardown. | holds |       |
| drag-49 | abort          | start \| refuse | end \| destroy | peer           | unchanged   |       |         | An aborted touch moves nothing, whatever became of the peer.                               | holds |       |
| drag-50 | key \| command | start           | end            | peer           | moved       |       |         | A peer that holds nothing has nothing to end before the step reaches it.                   | holds |       |
| drag-51 | key \| command | start           | destroy        | peer           | unchanged   |       |         | A step takes its peer before it starts, so a destroyed peer takes no item.                 | holds |       |
| drag-52 |                | refuse          | end            | source         | unchanged   |       |         | A refusal handler that ends the source lets the item go.                                   | holds |       |
| drag-53 | key \| command | refuse          | end \| destroy | peer           | unchanged   |       |         | A refusal handler that ends its own host stops the step it was asked about.                | holds |       |
| drag-54 |                | commit          | end            |                | interrupted |       |         | An end asked inside the commit leaves the order the commit wrote.                          | holds |       |
| drag-55 |                | commit          | destroy        | peer           | interrupted |       |         | A teardown inside the commit leaves the order the commit wrote.                            | holds |       |
| drag-56 |                | describe        | end            |                | moved       |       |         | A crossing stands before its sentence is asked.                                            | holds |       |
| drag-57 |                | describe        | destroy        | peer           | moved       |       |         | A crossing stands before its sentence is asked, whoever hears it.                          | holds |       |
| drag-58 |                | move            | destroy        | peer           | unchanged   |       |         | A peer destroyed in the move event takes no item.                                          | holds |       |
| drag-59 |                |                 |                | source \| peer |             |       | nothing | No call inside a crossing leaves a held item, an insertion line, or a drag paint behind.   | holds |       |

## Availability

| id      | limited | authored | step | rule    | button   | reads | notice  | why                                                                                         | state | today |
| ------- | ------- | -------- | ---- | ------- | -------- | ----- | ------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| drag-60 | false   | enabled  |      |         | enabled  | no    | nothing | Availability off writes no button and asks no rule.                                         | holds |       |
| drag-61 | false   | disabled |      |         | disabled | no    | nothing | Availability off keeps an authored disabled button and asks no rule.                        | holds |       |
| drag-62 | true    | disabled |      |         | disabled | no    | nothing | An authored disabled button stays disabled without asking a rule.                           | holds |       |
| drag-63 | true    | enabled  | edge |         | disabled | no    | nothing | A command at either end disables without asking a rule.                                     | holds |       |
| drag-64 | true    | enabled  | own  |         | enabled  | no    | nothing | A command inside the host stays enabled and asks no rule.                                   | holds |       |
| drag-65 | true    | enabled  | peer | absent  | enabled  | no    | nothing | A transfer command to a peer without a rule stays enabled.                                  | holds |       |
| drag-66 | true    | enabled  | peer | admits  | enabled  | yes   | nothing | A transfer command whose rule admits the members stays enabled and writes no word or paint. | holds |       |
| drag-67 | true    | enabled  | peer | refuses | disabled | yes   | nothing | A transfer command whose rule refuses the members disables and writes no word or paint.     | holds |       |

## Reported reason

| id      | route             | end                    | reason   | proof                                                                                                                          | why                                                                                                  | state | today |
| ------- | ----------------- | ---------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ----- | ----- |
| drag-68 |                   | refused                | sentence | reports the refusal sentence on end.vn.drag for native, pointer, key, and command refusals without asking refuse an extra time | The last host's refusal sentence travels on the end detail for every route.                          | holds |       |
| drag-69 | native \| pointer | home \| away \| escape | absent   | reports reason undefined after leaving a refusing host for home, outside, or Escape, and on moved or interrupted outcomes      | A drag that leaves a refusing host, ends over no host, or stops at Escape carries no refusal reason. | holds |       |
| drag-70 |                   | moved \| interrupted   | absent   | reports reason undefined after leaving a refusing host for home, outside, or Escape, and on moved or interrupted outcomes      | A moved or interrupted step carries no refusal reason.                                               | holds |       |
| drag-71 | key \| command    | home \| away \| escape | fail     |                                                                                                                                | A key or command runs in one step, so it never leaves a refusing host or stops at Escape.            | holds |       |

## Hidden items

| id      | layout | hidden     | placement  | proof                                                                                                                         | why                                                                                     | state | today |
| ------- | ------ | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----- | ----- |
| drag-72 | grid   | middle     | joins-row  | keeps a grid row unbroken around a hidden middle tile for pointer drops and Alt+ArrowDown                                     | A hidden tile leaves its rendered row unbroken for drops and row keys.                  | holds |       |
| drag-73 | linear | last       | last-shown | marks the trailing edge of the last shown item past hidden trailing items and clears the line when every other item is hidden | A linear drop past hidden trailing items marks the trailing edge of the last shown row. | holds |       |
| drag-74 | linear | all-others | cleared    | marks the trailing edge of the last shown item past hidden trailing items and clears the line when every other item is hidden | When every other item is hidden, no insertion line shows.                               | holds |       |
| drag-75 | linear | origin     | last-shown | marks the trailing edge of the last shown item of an RTL row past a hidden item and drops after both                          | A hidden item's empty rectangle takes no slot in a reversed list or one scrolled away.  | holds |       |
| drag-76 | grid   | row-end    | last-shown | marks the last tile that stays in a grid row before a hidden tile and a held one, and drops after it                          | A row ends at its last tile that stays, not at a hidden tile before a held one.         | holds |       |
| drag-77 | grid   | all-others | cleared    | writes no insertion line in $name whose every other item is hidden                                                            | When every other tile is hidden, no insertion line shows.                               | holds |       |
| drag-78 | grid   | held-row   | row-start  | ends a grid row of held tiles alone at its first tile before a hidden tile between them                                       | A row of held tiles alone ends at its first tile, before a hidden tile between them.    | holds |       |
| drag-79 |        | own-place  | unchanged  | moves nothing and marks nothing for $name dropped in its own place                                                            | A drop that keeps the order of the shown items moves nothing and marks nothing.         | holds |       |
| drag-80 | grid   | head       | leading    | marks the leading edge of the tile that a drop of two tiles moves past when a hidden tile leads the grid                      | A slot with only hidden tiles before it marks the leading edge of the next shown tile.  | holds |       |
| drag-81 |        | held-item  | moves      | moves an item that the page hides while the drag holds it                                                                     | An item that showed at the start still moves when the page hides it during its drag.    | holds |       |
| drag-82 |        | key-step   | moves      | steps an item past a hidden one with each key press                                                                           | A key step past a hidden item moves the item in the document, so the next step goes on. | holds |       |
