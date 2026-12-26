# Collapse

Which phase a `BootstrapCollapse` panel is in after each call and each match of the browser's search, where the `searchable` option takes its value, what the `hidden` attribute of a panel holds, and which panels a match opens.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column     | part      | from                                                                                    |
| ---------- | --------- | --------------------------------------------------------------------------------------- |
| from       | condition | closed, opening, open, closing, or destroyed, read from `phase` and `destroyed`         |
| event      | condition | show, hide, toggle, or destroy as a public call, or match for a `beforematch` event     |
| vetoed     | condition | whether a listener prevents the cancelable event                                        |
| option     | condition | the `searchable` option of the factory: absent, on, or off                              |
| attribute  | condition | `data-bs-searchable`: absent, on, off, or other for a text that is neither              |
| config     | condition | the `searchable` key of `data-bs-config`: absent, on, or off                            |
| searchable | condition | whether the option resolved to true                                                     |
| authored   | condition | the `hidden` attribute of the markup: bare for none, plain, or found for `until-found`  |
| moment     | condition | closed, opening, open, closing, again for a second close, or destroyed after an opening |
| sibling    | condition | missing, or open for an open panel that names the same accordion                        |
| outer      | condition | closed or open, the panel around an inner searchable panel that is closed               |
| text       | condition | inner or outer, the innermost panel that holds the found text                           |
| mark       | condition | the markup before a scope starts: attribute, config, off for a `false`, or bare         |
| to         | outcome   | closed, opening, open, closing, or destroyed                                            |
| resolves   | outcome   | the value the option resolves to: on or off                                             |
| hidden     | outcome   | the `hidden` attribute of the panel: bare for none, plain, or found for `until-found`   |
| after      | outcome   | the `hidden` attribute of the panel after the match: bare or found                      |
| starts     | outcome   | the `hidden` attribute of the panel after the scope starts: bare or found               |
| panel      | outcome   | the panel after the match: open or closed                                               |
| trigger    | outcome   | `aria-expanded` of the trigger after the match: expanded or collapsed                   |
| beside     | outcome   | the sibling after the match: missing, open, or closed                                   |
| around     | outcome   | the outer panel of a nested pair after the match: open or closed                        |
| inner      | outcome   | the inner panel after the match: open or closed                                         |
| built      | outcome   | whether a scope builds the component as it starts: yes or no                            |

## Lifecycle transitions

| id          | from          | event                           | vetoed | to        | why                                                                                      | state | today |
| ----------- | ------------- | ------------------------------- | ------ | --------- | ---------------------------------------------------------------------------------------- | ----- | ----- |
| collapse-1  | closed        | show \| toggle                  | false  | opening   | A show request starts the transition of a closed panel.                                  | holds |       |
| collapse-2  | closed        | match                           | false  | open      | A match opens the panel with no transition, so the browser scrolls to text in its place. | holds |       |
| collapse-3  | closed        | show \| toggle \| match         | true   | closed    | A vetoed request leaves the panel closed.                                                | holds |       |
| collapse-4  | closed        | hide                            |        | closed    | A closed panel has nothing to close.                                                     | holds |       |
| collapse-5  | opening       | show \| hide \| toggle \| match |        | opening   | A panel in transition refuses every request, as in Bootstrap.                            | holds |       |
| collapse-6  | open          | hide \| toggle                  | false  | closing   | A hide request starts the transition of an open panel.                                   | holds |       |
| collapse-7  | open          | hide \| toggle                  | true   | open      | A vetoed request leaves the panel open.                                                  | holds |       |
| collapse-8  | open          | show \| match                   |        | open      | An open panel has nothing to open.                                                       | holds |       |
| collapse-9  | closing       | show \| hide \| toggle \| match |        | closing   | A panel in transition refuses every request, as in Bootstrap.                            | holds |       |
| collapse-10 | not destroyed | destroy                         |        | destroyed | Teardown ends every live state.                                                          | holds |       |
| collapse-11 | destroyed     |                                 |        | destroyed | A destroyed panel answers nothing.                                                       | holds |       |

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
| collapse-18 | true       |          | closed \| again            | found  | The browser searches a closed panel that carries `until-found`.           | holds |       |
| collapse-19 | true       |          | opening \| open \| closing | bare   | A panel that shows any of its content carries no `hidden`.                | holds |       |
| collapse-20 | true       | bare     | destroyed                  | bare   | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-21 | true       | plain    | destroyed                  | plain  | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-22 | true       | found    | destroyed                  | found  | Teardown returns the attribute of the markup.                             | holds |       |
| collapse-23 | false      | bare     |                            | bare   | Without the option, the engine writes no `hidden`, as Bootstrap does not. | holds |       |
| collapse-24 | false      | plain    |                            | plain  | Without the option, the attribute of the markup stands.                   | holds |       |
| collapse-25 | false      | found    |                            | found  | Without the option, the attribute of the markup stands.                   | holds |       |

## Matches

| id          | sibling | vetoed | panel  | trigger   | after | beside  | why                                                                                 | state | today |
| ----------- | ------- | ------ | ------ | --------- | ----- | ------- | ----------------------------------------------------------------------------------- | ----- | ----- |
| collapse-26 | missing | false  | open   | expanded  | bare  | missing | A match opens the panel and says so on its trigger.                                 | holds |       |
| collapse-27 | open    | false  | open   | expanded  | bare  | closed  | A match closes the open sibling of an accordion, as a press does.                   | holds |       |
| collapse-28 | missing | true   | closed | collapsed | found | missing | The browser drops the attribute after a refused match, and the engine puts it back. | holds |       |
| collapse-29 | open    | true   | closed | collapsed | found | open    | A refused match moves no panel, and its text stays within reach of the next search. | holds |       |

## Nested panels

| id          | outer          | text  | around | inner  | why                                                 | state | today |
| ----------- | -------------- | ----- | ------ | ------ | --------------------------------------------------- | ----- | ----- |
| collapse-30 | closed \| open | inner | open   | open   | A match opens every closed panel around its text.   | holds |       |
| collapse-31 | closed \| open | outer | open   | closed | A match opens no panel that stands beside its text. | holds |       |

## Scope start

| id          | mark        | built | starts | why                                                                                       | state | today |
| ----------- | ----------- | ----- | ------ | ----------------------------------------------------------------------------------------- | ----- | ----- |
| collapse-32 | attribute   | yes   | found  | A scope builds a searchable panel as it starts, because no press comes before the search. | holds |       |
| collapse-33 | config      | yes   | found  | The config marks a panel as the attribute does.                                           | holds |       |
| collapse-34 | off \| bare | no    | bare   | A panel that is not searchable waits for its first press, as in Bootstrap.                | holds |       |
