# Mode

When `createVeneerModePlugin` routes `--mode` command clicks, how `VeneerMode` projects `aria-pressed` and `active` onto matching command buttons across root and inner hosts, authored states, and teardown, and which pairs the contract refuses.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                              |
| -------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| host     | condition | root (`document.documentElement` with an id), inner (descendant element with an id), or unnamed (host without an id)                                              |
| creation | condition | plugin (`createVeneer` with `createVeneerModePlugin()`) or factory (`createVeneerMode` without the plugin)                                                        |
| phase    | condition | constructed, changed, added (button inserted before the next change), unmounted (buttons appended after construction), or destroyed                               |
| choice   | condition | the host's active `VeneerModeChoice`: light, dark, or system                                                                                                      |
| button   | condition | match (value equals choice), other (another valid choice), unknown (value outside choices), bare (no value), disabled, aria-disabled, or option (`role="option"`) |
| authored | condition | the button's authored `aria-pressed` and `active` state: absent, pressed, or unpressed                                                                            |
| routes   | outcome   | whether clicking the button calls `select` (and boots an unbooted host): selects or ignores                                                                       |
| pressed  | outcome   | the button's `aria-pressed` state: pressed (`true`), unpressed (`false`), untouched, or authored                                                                  |
| active   | outcome   | whether the button carries the `active` class: present, absent, untouched, or authored                                                                            |
| ruling   | outcome   | refused for impossible or contract-violating pairs                                                                                                                |

## Command routing

| id     | host          | creation | button                                                           | routes  | why                                                                                                          | state | today |
| ------ | ------------- | -------- | ---------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| mode-1 | root \| inner | plugin   | match \| other \| option                                         | selects | A registered mode plugin routes enabled `--mode` clicks with a known choice to the named root or inner host. | holds |       |
| mode-2 | root \| inner | plugin   | unknown                                                          | ignores | A `--mode` button whose value is not `light`, `dark`, or `system` neither selects nor boots a host.          | holds |       |
| mode-3 | root \| inner | plugin   | disabled \| aria-disabled                                        | ignores | A restricted `--mode` route skips buttons that are disabled or marked `aria-disabled`.                       | holds |       |
| mode-4 | root \| inner | factory  | match \| other \| unknown \| disabled \| aria-disabled \| option | ignores | Without `createVeneerModePlugin` on a scope, clicking a `--mode` button routes nothing.                      | holds |       |

## Pressed projection

| id      | host          | phase                           | choice                  | button            | authored                       | pressed   | active    | why                                                                                                     | state | today |
| ------- | ------------- | ------------------------------- | ----------------------- | ----------------- | ------------------------------ | --------- | --------- | ------------------------------------------------------------------------------------------------------- | ----- | ----- |
| mode-5  | root \| inner | constructed \| changed \| added | light \| dark \| system | match             | absent \| pressed \| unpressed | pressed   | present   | The `--mode` button matching the host's choice wears `aria-pressed` true and `active`.                  | holds |       |
| mode-6  | root \| inner | constructed \| changed \| added | light \| dark \| system | other             | absent \| pressed \| unpressed | unpressed | absent    | Every other valid `--mode` button targeting the host wears `aria-pressed` false and drops `active`.     | holds |       |
| mode-7  | root \| inner | constructed \| changed \| added | light \| dark \| system | unknown           | absent \| pressed \| unpressed | untouched | untouched | A `--mode` button with an unknown value takes no pressed or active projection.                          | holds |       |
| mode-8  | root \| inner | constructed \| changed \| added | light \| dark \| system | option            | absent \| pressed \| unpressed | untouched | untouched | ARIA admits `aria-pressed` on a button role alone, so a button wearing `role="option"` stays untouched. | holds |       |
| mode-9  | root \| inner | destroyed                       | light \| dark \| system | match \| other    | absent \| pressed \| unpressed | authored  | authored  | Teardown releases the hold and restores each projected button's authored `aria-pressed` and `active`.   | holds |       |
| mode-10 | root \| inner | destroyed                       | light \| dark \| system | unknown \| option | absent \| pressed \| unpressed | untouched | untouched | Buttons never projected stay untouched across teardown.                                                 | holds |       |

## Impossible pairs

| id      | host    | creation | phase       | button  | ruling  | why                                                                                                       | state | today |
| ------- | ------- | -------- | ----------- | ------- | ------- | --------------------------------------------------------------------------------------------------------- | ----- | ----- |
| mode-11 | unnamed |          |             |         | refused | A host without an `id` cannot be named by `commandfor`, so `--mode` buttons cannot target it.             | holds |       |
| mode-12 |         |          |             | bare    | refused | A `--mode` button without a `value` names no choice and matches neither routing nor pressed projection.   | holds |       |
| mode-13 |         | plugin   |             | unknown | refused | An unknown value is outside `VeneerModeChoice` and must neither select nor construct on an unbooted host. | holds |       |
| mode-14 |         |          | unmounted   | match   | refused | A banner appended after `createVeneerMode` runs misses the initial construction projection.               | holds |       |
| mode-15 |         |          | constructed | option  | refused | Projecting `aria-pressed` onto a `role="option"` button violates ARIA button-role rules.                  | holds |       |
