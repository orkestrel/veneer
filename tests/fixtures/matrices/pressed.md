# Pressed

What the command button of `VeneerFullscreen`, `VeneerWake`, `VeneerPassword`, `VeneerPlayer`, and `VeneerPopout` wears while its engine is on, off, and destroyed.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                             |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| engine   | condition | fullscreen, wake, password, player for its `--mute` button, popout for a video, or window for an element that `VeneerPopout` moves out of the page of the button |
| phase    | condition | pressed after a change that turned the engine on, released after one that turned it off, or destroyed after a teardown while the button was pressed              |
| role     | condition | the `role` of the bound button: absent, button, or option                                                                                                        |
| authored | condition | whether the page wrote the class `active` on the button before the engine                                                                                        |
| pressed  | outcome   | `aria-pressed` of the button: on where it is true, off where it is false, or absent                                                                              |
| active   | outcome   | worn where the button holds the class `active`, or bare                                                                                                          |

## Buttons

| id        | engine | phase     | role       | authored | pressed | active | why                                                                   | state | today |
| --------- | ------ | --------- | ---------- | -------- | ------- | ------ | --------------------------------------------------------------------- | ----- | ----- |
| pressed-1 |        | pressed   | not option |          | on      | worn   | A pressed button wears the paint of Bootstrap's own toggle.           | holds |       |
| pressed-2 |        | released  | not option |          | off     | bare   | A released button wears no paint, whatever the page wrote.            | holds |       |
| pressed-3 |        | destroyed | not option | false    | absent  | bare   | Teardown takes the paint off.                                         | holds |       |
| pressed-4 |        | destroyed | not option | true     | absent  | worn   | Teardown returns the authored class.                                  | holds |       |
| pressed-5 |        |           | option     | false    | absent  | bare   | A bound button that wears another role takes neither from the engine. | holds |       |
| pressed-6 |        |           | option     | true     | absent  | worn   | Another role keeps the authored class through every phase.            | holds |       |
