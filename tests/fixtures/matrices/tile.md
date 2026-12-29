# Tile

How the `tile` class paints a checked choice from its control across both structures, phases, layouts, color modes, contrast scopes, forced colors, and text directions, and which pairs the contract refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                                           |
| --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| control   | condition | the native choice input type, radio or checkbox                                                                                                |
| structure | condition | after `btn-check`, around one visible control, multi for more than one control, or mixed for `btn-check` beside a wrapped control              |
| variant   | condition | the host surface class: btn-body, btn-outline, or card                                                                                         |
| phase     | condition | the control state: unchecked, checked, hover (checked under pointer), focus-visible (checked in keyboard focus), disabled, or checked-disabled |
| layout    | condition | inline button flow or flex-gap container with an authored gap utility                                                                          |
| mode      | condition | the color mode, light or dark                                                                                                                  |
| contrast  | condition | the active contrast scope: plain, field, outline, disabled, or more (`prefers-contrast: more`)                                                 |
| forced    | condition | whether `forced-colors: active` is active or off                                                                                               |
| dir       | condition | the text direction, ltr or rtl                                                                                                                 |
| refusal   | condition | how the control reports a refusal: class for `is-invalid`, validated for `:invalid` inside `was-validated`, or absent                          |
| fill      | outcome   | the resolved background paint: rest, subtle (`--bs-primary-bg-subtle`), inverted, highlight (`Highlight`), or system                           |
| edge      | outcome   | the resolved border color: rest, primary (`--bs-primary`), lifted (`--bs-secondary-color` or outline ink), inverted, or highlight              |
| check     | outcome   | the drawn `::before` check mark: absent, hidden (box reserved), visible, or forced (`forced-color-adjust: none`)                               |
| gap       | outcome   | how the check and words stay apart: single (one flex gap, never doubled) or control (native control spacing)                                   |
| side      | outcome   | where the check stands: start (inline-start edge, mirrored in rtl) or control (native control placement)                                       |
| shift     | outcome   | how far the words move when checked: zero                                                                                                      |
| mark      | outcome   | the edge that a refusal writes over `edge`: danger (`--bs-form-invalid-border-color`) or nothing                                               |
| ruling    | outcome   | refused for impossible or contract-violating pairs                                                                                             |

## Paint and check

| id     | control           | structure | variant  | phase                                                 | mode          | contrast | forced | fill      | edge      | check   | shift | why                                                                                                  | state | today |
| ------ | ----------------- | --------- | -------- | ----------------------------------------------------- | ------------- | -------- | ------ | --------- | --------- | ------- | ----- | ---------------------------------------------------------------------------------------------------- | ----- | ----- |
| tile-1 | radio \| checkbox | after     | btn-body | unchecked \| disabled                                 | light \| dark | plain    | off    | rest      | rest      | hidden  | zero  | An unchecked or disabled tile after `btn-check` keeps its rest paint and reserves the check box.     | holds |       |
| tile-2 | radio \| checkbox | after     | btn-body | checked \| hover \| focus-visible \| checked-disabled | light \| dark | plain    | off    | subtle    | primary   | visible | zero  | A checked tile after `btn-check` takes the subtle fill, primary edge, and drawn check over hover.    | holds |       |
| tile-3 | radio \| checkbox | around    | card     | unchecked \| disabled                                 | light \| dark | plain    | off    | rest      | rest      | absent  | zero  | An unchecked or disabled tile around a visible control keeps its card paint and draws no check.      | holds |       |
| tile-4 | radio \| checkbox | around    | card     | checked \| hover \| focus-visible \| checked-disabled | light \| dark | plain    | off    | subtle    | primary   | absent  | zero  | A checked tile around a visible control takes the subtle fill and primary edge with its own control. | holds |       |
| tile-5 | radio \| checkbox | after     | btn-body | unchecked \| disabled                                 | light \| dark |          | active | system    | rest      | hidden  | zero  | Under forced colors an unchecked button tile stays on system colors with its check hidden.           | holds |       |
| tile-6 | radio \| checkbox | after     | btn-body | checked \| hover \| focus-visible \| checked-disabled | light \| dark |          | active | highlight | highlight | forced  | zero  | Under forced colors a checked button tile takes Highlight and draws its masked check unadjusted.     | holds |       |
| tile-7 | radio \| checkbox | around    | card     | unchecked \| disabled                                 | light \| dark |          | active | system    | rest      | absent  | zero  | Under forced colors an unchecked card tile keeps system colors with no drawn check.                  | holds |       |
| tile-8 | radio \| checkbox | around    | card     | checked \| hover \| focus-visible \| checked-disabled | light \| dark |          | active | system    | highlight | absent  | zero  | Under forced colors a checked card tile keeps its native control and takes a Highlight border.       | holds |       |

## Contrast scopes

| id      | structure | variant     | phase                       | contrast                             | forced | fill     | edge     | why                                                                                                                                                         | state | today |
| ------- | --------- | ----------- | --------------------------- | ------------------------------------ | ------ | -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tile-9  | after     | btn-body    | unchecked                   | outline \| disabled                  | off    | rest     | rest     | Outside `contrast-field` and `more`, an unchecked `btn-body` tile keeps its rest border.                                                                    | holds |       |
| tile-10 | after     | btn-body    | unchecked                   | field \| more                        | off    | rest     | lifted   | Inside `contrast-field` or `more`, an unchecked `btn-body` tile lifts its rest border to secondary ink.                                                     | holds |       |
| tile-11 | after     | btn-body    | checked                     | field \| outline \| disabled \| more | off    | subtle   | primary  | A checked `btn-body` tile keeps its subtle fill and primary border in every contrast scope.                                                                 | holds |       |
| tile-12 | after     | btn-body    | checked-disabled            | field \| outline                     | off    | subtle   | primary  | Outside `contrast-disabled` and `more`, a checked disabled `btn-body` tile keeps the tile paint dimmed.                                                     | holds |       |
| tile-13 | after     | btn-body    | checked-disabled            | disabled \| more                     | off    | inverted | primary  | Inside `contrast-disabled` or `more`, a checked disabled `btn-body` tile inverts its fill at full opacity and keeps the primary edge that tells it is held. | holds |       |
| tile-14 | after     | btn-outline | unchecked                   | plain \| field \| disabled           | off    | rest     | rest     | Outside `contrast-outline` and `more`, an unchecked outline tile keeps Bootstrap's outline paint.                                                           | holds |       |
| tile-15 | after     | btn-outline | unchecked                   | outline \| more                      | off    | rest     | lifted   | Inside `contrast-outline` or `more`, an unchecked outline tile lifts its border to the scope ink.                                                           | holds |       |
| tile-16 | after     | btn-outline | checked                     | plain \| field \| disabled           | off    | subtle   | primary  | Outside `contrast-outline` and `more`, a checked outline tile takes the tile fill and primary edge.                                                         | holds |       |
| tile-17 | after     | btn-outline | checked                     | outline \| more                      | off    | inverted | inverted | Inside `contrast-outline` or `more`, the modifiers layer repaints checked `btn-outline` in the scope ink.                                                   | holds |       |
| tile-18 | after     | btn-outline | checked-disabled            | plain \| field                       | off    | subtle   | primary  | Without outline or disabled contrast, a checked disabled outline tile keeps the dimmed tile paint.                                                          | holds |       |
| tile-19 | after     | btn-outline | checked-disabled            | outline                              | off    | inverted | inverted | Under `contrast-outline` alone, a checked disabled outline tile inverts in the disabled ink, so it still reads as held.                                     | holds |       |
| tile-20 | after     | btn-outline | checked-disabled            | disabled \| more                     | off    | inverted | inverted | Under `contrast-disabled` or `more`, the checked disabled toggle rule inverts the tile at full opacity.                                                     | holds |       |
| tile-21 | around    | card        | unchecked                   | field \| outline \| disabled \| more | off    | rest     | rest     | No contrast scope alters an unchecked card tile's surface or border.                                                                                        | holds |       |
| tile-22 | around    | card        | checked \| checked-disabled | field \| outline \| disabled \| more | off    | subtle   | primary  | A checked card tile keeps its subtle fill and primary edge under every contrast scope.                                                                      | holds |       |

## Layout and direction

| id      | structure | layout             | dir        | gap     | side    | shift | why                                                                                                           | state | today |
| ------- | --------- | ------------------ | ---------- | ------- | ------- | ----- | ------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tile-23 | after     | inline \| flex-gap | ltr \| rtl | single  | start   | zero  | Flex `gap` spaces the inline-start check once, never doubling an authored gap utility, and moves no words.    | holds |       |
| tile-24 | around    | inline \| flex-gap | ltr \| rtl | control | control | zero  | A tile around a visible control draws no pseudo-element, leaving placement and spacing to its native control. | holds |       |

## Refusal

| id      | structure       | contrast       | refusal            | mark    | why                                                                                                                                 | state | today |
| ------- | --------------- | -------------- | ------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tile-30 | after \| around | plain \| field | class \| validated | danger  | A refused tile takes the validation border, because the hidden control shows no box of its own, and the scope for fields leaves it. | holds |       |
| tile-31 | after \| around | plain \| field | absent             | nothing | A tile whose control reports no refusal keeps the edge of its phase.                                                                | holds |       |

## Impossible pairs

| id      | structure | variant     | phase   | contrast      | forced | ruling  | why                                                                                                               | state | today |
| ------- | --------- | ----------- | ------- | ------------- | ------ | ------- | ----------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| tile-25 | multi     | card        |         |               |        | refused | A tile holding more than one checkbox or radio misreads `:has(input:checked)` when any second control is checked. | holds |       |
| tile-26 | mixed     | btn-body    |         |               |        | refused | A tile after a `btn-check` that also wraps a visible control draws a check beside the native control's own box.   | holds |       |
| tile-27 | after     | card        |         |               |        | refused | A hidden `btn-check` needs a `btn` label for its focus ring and forced-colors selection fill; a card lacks both.  | holds |       |
| tile-28 | around    | btn-body    | checked | field \| more | off    | refused | Inside `contrast-field`, a `btn-body` around a visible control loses its primary border to the field modifier.    | holds |       |
| tile-29 | around    | btn-outline |         |               |        | refused | An outline button wraps no native checkbox or radio; a visible-control tile uses a card or neutral surface.       | holds |       |
