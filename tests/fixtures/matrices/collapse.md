# Collapse

Which phase a `BootstrapCollapse` panel is in after each call and each match of the browser's search, where the `searchable` option takes its value, what the `hidden` attribute of a panel holds, and which panels a match opens.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column     | part      | from                                                                                   |
| ---------- | --------- | -------------------------------------------------------------------------------------- |
| from       | condition | hidden, showing, shown, hiding, or disposed, read from `phase` and `isDisposed()`      |
| event      | condition | show, hide, toggle, or dispose as a public call, or match for a `beforematch` event    |
| vetoed     | condition | whether a listener prevents the cancelable event                                       |
| option     | condition | the `searchable` option of the factory: absent, on, or off                             |
| attribute  | condition | `data-bs-searchable`: absent, on, off, or other for a text that is neither             |
| config     | condition | the `searchable` key of `data-bs-config`: absent, on, or off                           |
| searchable | condition | whether the option resolved to true                                                    |
| authored   | condition | the `hidden` attribute of the markup: bare for none, plain, or found for `until-found` |
| moment     | condition | hidden, showing, shown, hiding, again for a second hide, or disposed after a show      |
| sibling    | condition | missing, or shown for an open panel that names the same accordion                      |
| outer      | condition | hidden or shown, the panel around an inner searchable panel that is hidden             |
| text       | condition | inner or outer, the innermost panel that holds the found text                          |
| mark       | condition | the markup before a scope starts: attribute, config, off for a `false`, or bare        |
| to         | outcome   | hidden, showing, shown, hiding, or disposed                                            |
| resolves   | outcome   | the value the option resolves to: on or off                                            |
| hidden     | outcome   | the `hidden` attribute of the panel: bare for none, plain, or found for `until-found`  |
| after      | outcome   | the `hidden` attribute of the panel after the match: bare or found                     |
| starts     | outcome   | the `hidden` attribute of the panel after the scope starts: bare or found              |
| panel      | outcome   | the panel after the match: shown or hidden                                             |
| trigger    | outcome   | `aria-expanded` of the trigger after the match: expanded or collapsed                  |
| beside     | outcome   | the sibling after the match: missing, shown, or hidden                                 |
| around     | outcome   | the outer panel of a nested pair after the match: shown or hidden                      |
| inner      | outcome   | the inner panel after the match: shown or hidden                                       |
| built      | outcome   | whether a scope builds the component as it starts: yes or no                           |

## Lifecycle transitions

| id          | from         | event                           | vetoed | to       | why                                                                                      | state | today |
| ----------- | ------------ | ------------------------------- | ------ | -------- | ---------------------------------------------------------------------------------------- | ----- | ----- |
| collapse-1  | hidden       | show \| toggle                  | false  | showing  | A show request starts the transition of a closed panel.                                  | holds |       |
| collapse-2  | hidden       | match                           | false  | shown    | A match opens the panel with no transition, so the browser scrolls to text in its place. | holds |       |
| collapse-3  | hidden       | show \| toggle \| match         | true   | hidden   | A vetoed request leaves the panel closed.                                                | holds |       |
| collapse-4  | hidden       | hide                            |        | hidden   | A closed panel has nothing to close.                                                     | holds |       |
| collapse-5  | showing      | show \| hide \| toggle \| match |        | showing  | A panel in transition refuses every request, as in Bootstrap.                            | holds |       |
| collapse-6  | shown        | hide \| toggle                  | false  | hiding   | A hide request starts the transition of an open panel.                                   | holds |       |
| collapse-7  | shown        | hide \| toggle                  | true   | shown    | A vetoed request leaves the panel open.                                                  | holds |       |
| collapse-8  | shown        | show \| match                   |        | shown    | An open panel has nothing to open.                                                       | holds |       |
| collapse-9  | hiding       | show \| hide \| toggle \| match |        | hiding   | A panel in transition refuses every request, as in Bootstrap.                            | holds |       |
| collapse-10 | not disposed | dispose                         |        | disposed | Teardown ends every live state.                                                          | holds |       |
| collapse-11 | disposed     |                                 |        | disposed | A disposed panel answers nothing.                                                        | holds |       |

## Option sources

| id          | option | attribute    | config        | resolves | why                                                                      | state | today |
| ----------- | ------ | ------------ | ------------- | -------- | ------------------------------------------------------------------------ | ----- | ----- |
| collapse-12 | on     |              |               | on       | The option of the factory wins over the markup.                          | holds |       |
| collapse-13 | off    |              |               | off      | The option of the factory wins over the markup.                          | holds |       |
| collapse-14 | absent | on           |               | on       | The attribute wins over the config.                                      | holds |       |
| collapse-15 | absent | off \| other |               | off      | A text that is no `true` reads as the default, whatever the config says. | holds |       |
| collapse-16 | absent | absent       | on            | on       | The config answers where nothing nearer does.                            | holds |       |
| collapse-17 | absent | absent       | absent \| off | off      | A panel is not searchable by default, as in Bootstrap.                   | holds |       |

## Hidden attribute

| id          | searchable | authored | moment                     | hidden | why                                                                       | state | today |
| ----------- | ---------- | -------- | -------------------------- | ------ | ------------------------------------------------------------------------- | ----- | ----- |
| collapse-18 | true       |          | hidden \| again            | found  | The browser searches a closed panel that carries `until-found`.           | holds |       |
| collapse-19 | true       |          | showing \| shown \| hiding | bare   | A panel that shows any of its content carries no `hidden`.                | holds |       |
| collapse-20 | true       | bare     | disposed                   | bare   | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-21 | true       | plain    | disposed                   | plain  | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-22 | true       | found    | disposed                   | found  | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-23 | false      | bare     |                            | bare   | Without the option, the engine writes no `hidden`, as Bootstrap does not. | holds |       |
| collapse-24 | false      | plain    |                            | plain  | Without the option, the attribute of the markup stands.                   | holds |       |
| collapse-25 | false      | found    |                            | found  | Without the option, the attribute of the markup stands.                   | holds |       |

## Matches

| id          | sibling | vetoed | panel  | trigger   | after | beside  | why                                                                                 | state | today |
| ----------- | ------- | ------ | ------ | --------- | ----- | ------- | ----------------------------------------------------------------------------------- | ----- | ----- |
| collapse-26 | missing | false  | shown  | expanded  | bare  | missing | A match opens the panel and says so on its trigger.                                 | holds |       |
| collapse-27 | shown   | false  | shown  | expanded  | bare  | hidden  | A match closes the open sibling of an accordion, as a press does.                   | holds |       |
| collapse-28 | missing | true   | hidden | collapsed | found | missing | The browser drops the attribute after a refused match, and the engine puts it back. | holds |       |
| collapse-29 | shown   | true   | hidden | collapsed | found | shown   | A refused match moves no panel, and its text stays within reach of the next search. | holds |       |

## Nested panels

| id          | outer           | text  | around | inner  | why                                                 | state | today |
| ----------- | --------------- | ----- | ------ | ------ | --------------------------------------------------- | ----- | ----- |
| collapse-30 | hidden \| shown | inner | shown  | shown  | A match opens every closed panel around its text.   | holds |       |
| collapse-31 | hidden \| shown | outer | shown  | hidden | A match opens no panel that stands beside its text. | holds |       |

## Scope start

| id          | mark        | built | starts | why                                                                                       | state | today |
| ----------- | ----------- | ----- | ------ | ----------------------------------------------------------------------------------------- | ----- | ----- |
| collapse-32 | attribute   | yes   | found  | A scope builds a searchable panel as it starts, because no press comes before the search. | holds |       |
| collapse-33 | config      | yes   | found  | The config marks a panel as the attribute does.                                           | holds |       |
| collapse-34 | off \| bare | no    | bare   | A panel that is not searchable waits for its first press, as in Bootstrap.                | holds |       |
