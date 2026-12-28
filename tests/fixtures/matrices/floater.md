# Floater

Which rest `VeneerFloater` holds after each call, key, press, and gesture ending, where a release and a key put the host, when its toolbar turns, and which requests it refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                                                |
| --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from      | condition | authored, placed, captured, or destroyed, read from `place`, `point`, `captured`, and `destroyed`                                                                   |
| event     | condition | a public call, a key, a press, a pointer step, or a change outside the engine                                                                                       |
| origin    | condition | authored or placed, the rest the gesture started from                                                                                                               |
| moved     | condition | whether the pointer left the click boundary before the gesture ended                                                                                                |
| ending    | condition | the event that ends the gesture; disabled is a release after the grip turned disabled; vetoed is a prevented move                                                   |
| form      | condition | snap or free, read from the `free` option                                                                                                                           |
| direction | condition | ltr or rtl                                                                                                                                                          |
| key       | condition | ArrowLeft, ArrowRight, ArrowUp, ArrowDown, or Home                                                                                                                  |
| room      | condition | free, or spent when no listed place (snap) or no room (free) lies the way the key points                                                                            |
| at        | condition | listed, sole, unlisted, or point for presses; other or origin for endings; nearest, tied, or led for snap releases; led is a pointer that still moves as it lets go |
| toolbar   | condition | whether a direct child of the host has `role="toolbar"`                                                                                                             |
| side      | condition | whether `data-vn-place` is `start` or `end`                                                                                                                         |
| door      | condition | move, press, arrow, home, grab, or escape during a gesture                                                                                                          |
| fault     | condition | nothing, or the one reason to refuse that the request or constructor meets                                                                                          |
| guard     | condition | nothing, composing, or prevented, read from the Escape event                                                                                                        |
| to        | outcome   | authored, placed, captured, or destroyed                                                                                                                            |
| rest      | outcome   | resolved where the form puts it, or origin                                                                                                                          |
| land      | outcome   | nearest, earlier, ahead, or clamped for a release                                                                                                                   |
| change    | outcome   | whether a change event is sent: sent or nothing                                                                                                                     |
| end       | outcome   | committed or aborted, read from the end event's `aborted` detail, or nothing without the event                                                                      |
| target    | outcome   | the place or point an arrow or Home key reaches, or kept, with a change event for each move and none without one                                                    |
| spot      | outcome   | the place a press reaches (next, first, or kept), with a change event for each move and none without one                                                            |
| turn      | outcome   | vertical, horizontal, or kept                                                                                                                                       |
| answer    | outcome   | accepted, refused, or thrown with `FLOATER_PLACE`                                                                                                                   |
| default   | outcome   | prevented or kept                                                                                                                                                   |
| gesture   | outcome   | whether Escape ends the gesture: ends or continues                                                                                                                  |
| code      | outcome   | the `VeneerError` code thrown at construction                                                                                                                       |
| position  | condition | `fixed` (`position-fixed`) or `absolute` (`position-absolute`)                                                                                                      |
| sticky    | condition | whether `--vn-sticky-size` is `set` (non-zero) or `unset`                                                                                                           |
| top       | outcome   | whether the top inset adds `--vn-sticky-size`: `offset` or `base`                                                                                                   |
| cap       | outcome   | whether `max-block-size` subtracts `--vn-sticky-size`: `reduced` or `base`                                                                                          |

## Lifecycle transitions

| id         | from               | event                                                                                                      | origin   | to        | why                                                                                 | state | today |
| ---------- | ------------------ | ---------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------------------------------------------------------------------------------- | ----- | ----- |
| floater-1  | authored \| placed | move \| press \| arrow                                                                                     |          | placed    | A request that changes the rest writes the place or the point.                      | holds |       |
| floater-2  | authored \| placed | home                                                                                                       |          | authored  | Home returns the rest the page gave.                                                | holds |       |
| floater-3  | authored \| placed | grab                                                                                                       |          | captured  | A primary press on the grip starts a captured gesture.                              | holds |       |
| floater-4  | authored           | travel \| release \| escape \| cancel \| lost \| blur \| focus \| viewport \| hide \| disable \| dragstart |          | authored  | An ending event with no gesture in progress changes nothing.                        | holds |       |
| floater-5  | placed             | travel \| release \| escape \| cancel \| lost \| blur \| focus \| viewport \| hide \| disable \| dragstart |          | placed    | An ending event with no gesture in progress changes nothing.                        | holds |       |
| floater-6  | captured           | move \| press \| arrow \| home                                                                             |          | captured  | A gesture in progress refuses every other request.                                  | holds |       |
| floater-7  | captured           | grab \| travel \| disable \| dragstart                                                                     |          | captured  | A gesture in progress outlives a disabled grip, another press, and a native drag.   | holds |       |
| floater-8  | captured           | escape \| cancel \| lost \| blur \| focus \| viewport \| hide                                              | authored | authored  | An interrupted gesture returns to the rest it left.                                 | holds |       |
| floater-9  | captured           | escape \| cancel \| lost \| blur \| focus \| viewport \| hide                                              | placed   | placed    | An interrupted gesture returns to the rest it left.                                 | holds |       |
| floater-10 | captured           | release                                                                                                    |          | placed    | A release after travel rests where the Gesture endings table rules.                 | holds |       |
| floater-11 | not destroyed      | destroy                                                                                                    |          | destroyed | Teardown ends every live state and writes back the authored attributes and classes. | holds |       |
| floater-12 | destroyed          |                                                                                                            |          | destroyed | A destroyed floater answers nothing.                                                | holds |       |

## Gesture endings

| id         | origin | moved | ending                                                                              | at     | rest     | change  | end       | why                                                                                     | state | today |
| ---------- | ------ | ----- | ----------------------------------------------------------------------------------- | ------ | -------- | ------- | --------- | --------------------------------------------------------------------------------------- | ----- | ----- |
| floater-13 |        | true  | release \| disabled                                                                 | other  | resolved | sent    | committed | A release rests the host where the form rules, also on a disabled grip.                 | holds |       |
| floater-14 |        | true  | release \| disabled                                                                 | origin | origin   | nothing | committed | A release that resolves to the rest it left reports no change.                          | holds |       |
| floater-15 |        | false | release \| disabled                                                                 |        | origin   | nothing | committed | A press inside the click boundary moves nothing by its gesture; its click is the press. | holds |       |
| floater-16 |        | true  | vetoed                                                                              |        | origin   | nothing | aborted   | A prevented `move` event returns the host.                                              | holds |       |
| floater-17 |        |       | escape \| cancel \| lost \| blur \| focus \| viewport \| hide \| disconnect \| grip |        | origin   | nothing | aborted   | An interruption returns the host; no rest changed, so no change is reported.            | holds |       |
| floater-18 |        |       | destroy                                                                             |        | origin   | nothing | nothing   | Teardown sends no completion.                                                           | holds |       |

## Releases

| id         | form | at      | land    | why                                                                              | state | today |
| ---------- | ---- | ------- | ------- | -------------------------------------------------------------------------------- | ----- | ----- |
| floater-19 | snap | nearest | nearest | The reader lets go near where the host is to rest.                               | holds |       |
| floater-20 | snap | tied    | earlier | The list order settles a tie.                                                    | holds |       |
| floater-66 | snap | led     | ahead   | A quick release lands on the way that the hand was going, the same at each side. | holds |       |
| floater-21 | free |         | clamped | The host rests where it was let go, inside its bounds.                           | holds |       |

## Steps

| id         | form | direction | key                                             | room  | target      | why                                                       | state | today |
| ---------- | ---- | --------- | ----------------------------------------------- | ----- | ----------- | --------------------------------------------------------- | ----- | ----- |
| floater-22 | snap | ltr       | ArrowRight                                      | free  | end         | The arrow moves the host the way it points on the screen. | holds |       |
| floater-23 | snap | rtl       | ArrowLeft                                       | free  | end         | The arrow moves the host the way it points on the screen. | holds |       |
| floater-24 | snap | ltr       | ArrowLeft                                       | free  | start       | The arrow moves the host the way it points on the screen. | holds |       |
| floater-25 | snap | rtl       | ArrowRight                                      | free  | start       | The arrow moves the host the way it points on the screen. | holds |       |
| floater-26 | snap |           | ArrowUp                                         | free  | top         | The block axis has one direction.                         | holds |       |
| floater-27 | snap |           | ArrowDown                                       | free  | bottom      | The block axis has one direction.                         | holds |       |
| floater-28 | free | ltr       | ArrowRight                                      | free  | inline-up   | A step is a share of the free room.                       | holds |       |
| floater-29 | free | rtl       | ArrowLeft                                       | free  | inline-up   | A step is a share of the free room.                       | holds |       |
| floater-30 | free | ltr       | ArrowLeft                                       | free  | inline-down | A step is a share of the free room.                       | holds |       |
| floater-31 | free | rtl       | ArrowRight                                      | free  | inline-down | A step is a share of the free room.                       | holds |       |
| floater-32 | free |           | ArrowUp                                         | free  | block-down  | A step is a share of the free room.                       | holds |       |
| floater-33 | free |           | ArrowDown                                       | free  | block-up    | A step is a share of the free room.                       | holds |       |
| floater-34 |      |           | ArrowLeft \| ArrowRight \| ArrowUp \| ArrowDown | spent | kept        | Nothing lies the way the key points.                      | holds |       |
| floater-35 |      |           | Home                                            |       | authored    | Home is the rest the page gave.                           | holds |       |

## Presses

| id         | at                | spot  | why                                        | state | today |
| ---------- | ----------------- | ----- | ------------------------------------------ | ----- | ----- |
| floater-36 | listed            | next  | A press moves the host on without a drag.  | holds |       |
| floater-37 | unlisted \| point | first | A rest outside the list has no next place. | holds |       |
| floater-38 | sole              | kept  | A list of one has no other place.          | holds |       |

## Turn

| id         | from               | toolbar | side  | turn       | why                                                                           | state | today |
| ---------- | ------------------ | ------- | ----- | ---------- | ----------------------------------------------------------------------------- | ----- | ----- |
| floater-39 | authored \| placed | true    | true  | vertical   | The toolbar takes `aria-orientation="vertical"` and its groups turn vertical. | holds |       |
| floater-40 | authored \| placed | true    | false | horizontal | The authored attribute and classes return.                                    | holds |       |
| floater-41 |                    | false   |       | kept       | A host with no toolbar has nothing to turn.                                   | holds |       |
| floater-42 | captured           | true    |       | kept       | The bar keeps its shape under the pointer.                                    | holds |       |

## Requests

| id         | door                  | fault                                        | answer   | default   | why                                                                                                      | state | today |
| ---------- | --------------------- | -------------------------------------------- | -------- | --------- | -------------------------------------------------------------------------------------------------------- | ----- | ----- |
| floater-43 |                       | nothing                                      | accepted |           | A request with no fault changes the rest or starts a gesture.                                            | holds |       |
| floater-44 | move                  | malformed                                    | thrown   |           | A value that is no place name and no point of two fractions from 0 to 1 throws.                          | holds |       |
| floater-45 | move                  | unlisted \| point-on-snap                    | refused  |           | `places` and `free` bind a call as they bind the grip.                                                   | holds |       |
| floater-46 | move                  | hidden \| grip \| host                       | accepted |           | A call writes attributes alone, so a hidden host, a disabled grip, and a disabled host do not refuse it. | holds |       |
| floater-47 | not move              | hidden \| grip \| host                       | refused  |           | A hidden host, a disabled grip, and a disabled host take no press, no key, and no gesture.               | holds |       |
| floater-48 |                       | vetoed \| reentrant \| same                  | refused  |           | A veto, a request from inside a request, and no change refuse.                                           | holds |       |
| floater-49 | arrow \| home         | shift \| control \| meta \| alt \| composing | refused  |           | A modifier key and composition pass every key through.                                                   | holds |       |
| floater-50 | arrow \| home \| grab | prevented \| secondary                       | refused  |           | A key another listener prevented and a secondary press move nothing.                                     | holds |       |
| floater-51 | press                 | travelled                                    | refused  |           | The click that follows a gesture that left the click boundary is no press.                               | holds |       |
| floater-52 | arrow \| home         | nothing \| same \| vetoed \| prevented       |          | prevented | A key the grip owns never scrolls the page, whether or not the host moves.                               | holds |       |
| floater-53 | arrow \| home         | none nothing \| same \| vetoed \| prevented  |          | kept      | A key the grip does not take keeps its default.                                                          | holds |       |
| floater-54 | grab                  | not prevented                                |          | kept      | A press on the grip focuses it; the sheet stops text selection.                                          | holds |       |

## Escape

| id         | door   | guard     | gesture   | default   | why                                               | state | today |
| ---------- | ------ | --------- | --------- | --------- | ------------------------------------------------- | ----- | ----- |
| floater-55 | escape | nothing   | ends      | prevented | Escape ends the gesture and claims the key.       | holds |       |
| floater-56 | escape | composing | continues | kept      | Escape belongs to the composition.                | holds |       |
| floater-57 | escape | prevented | continues | prevented | A key another listener prevented ends no gesture. | holds |       |

## Construction refusals

| id         | fault        | code            | why                                            | state | today |
| ---------- | ------------ | --------------- | ---------------------------------------------- | ----- | ----- |
| floater-58 | grip-count   | FLOATER_ANATOMY | One grip moves one host.                       | holds |       |
| floater-59 | grip-group   | FLOATER_ANATOMY | The arrow keys there belong to the group.      | holds |       |
| floater-60 | static-host  | FLOATER_ANATOMY | Bootstrap's position class names the bounds.   | holds |       |
| floater-61 | unnamed-grip | FLOATER_NAME    | A control needs a name.                        | holds |       |
| floater-62 | bad-options  | FLOATER_OPTIONS | Options are checked one time, at construction. | holds |       |

## Fixed top

| id         | position | sticky | top    | cap     | why                                                                                              | state | today |
| ---------- | -------- | ------ | ------ | ------- | ------------------------------------------------------------------------------------------------ | ----- | ----- |
| floater-63 | fixed    | set    | offset | reduced | A fixed floater adds `--vn-sticky-size` to its top inset and subtracts it from `max-block-size`. | holds |       |
| floater-64 | fixed    | unset  | base   | base    | Without `--vn-sticky-size` a fixed floater falls back to zero sticky inset.                      | holds |       |
| floater-65 | absolute |        | base   | base    | An absolute floater stays relative to its container and ignores `--vn-sticky-size`.              | holds |       |
