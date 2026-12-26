# Sidebars

What each example of the Sidebars section shows, and where the focus stands, after each event that a person can send, in each state and at each width. Each example is one element at every width, so no row names a second one.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- A `refused` row states no other outcome: the control, the state, or the width stands out of a person's reach.

## Axes

| column  | part      | from                                                                                                                                         |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| example | condition | application, settings, or rail, the figure of the section, read from `SIDEBAR_FIGURES`                                                       |
| width   | condition | phone or wide, the side of the `lg` breakpoint, read from `SIDEBAR_WIDTHS`                                                                   |
| from    | condition | the state before the event: rest, open for the drawer, account or depot for the open menu, or folded for the rail, read from `SIDEBAR_PATHS` |
| event   | condition | the control that a person presses, escape, beside for a press on the page or the backdrop, widen, or narrow, read from `SIDEBAR_EVENTS`      |
| to      | outcome   | the state after the event, or refused                                                                                                        |
| panel   | outcome   | closed, open as a drawer, or standing in the page; row or column for the settings list                                                       |
| current | outcome   | kept or moved, the link that carries `aria-current="page"`                                                                                   |
| focus   | outcome   | the control that holds the focus, link for any link, panel for the drawer itself, or page for a focus outside the figure                     |
| line    | outcome   | kept, page, or depot, what the status words name                                                                                             |
| groups  | outcome   | kept, opened, or closed, the folding groups of the application sidebar                                                                       |

## Application on a phone

| id          | example     | width | from                     | event            | to      | panel    | current | focus   | line | groups | why                                                                                                                                  | state | today |
| ----------- | ----------- | ----- | ------------------------ | ---------------- | ------- | -------- | ------- | ------- | ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| sidebars-1  | application | phone | rest                     | menu             | open    | open     | kept    | panel   | kept | kept   | The menu button opens the one panel as a drawer and moves the focus into it.                                                         | holds |       |
| sidebars-2  | application | phone | rest                     | escape \| beside | rest    | closed   | kept    | page    | kept | kept   | A closed drawer has nothing to close.                                                                                                | holds |       |
| sidebars-3  | application | phone | rest                     | widen            | rest    | standing | kept    | page    | kept | kept   | The panel stands beside the page from `lg` with no press.                                                                            | holds |       |
| sidebars-4  | application | phone | open \| account \| depot | close            | rest    | closed   | kept    | menu    | kept | kept   | The close button closes the drawer and an open menu with it, and the focus returns to the menu button.                               | holds |       |
| sidebars-5  | application | phone | open                     | escape           | rest    | closed   | kept    | menu    | kept | kept   | Escape closes the drawer when no menu is open over it.                                                                               | holds |       |
| sidebars-6  | application | phone | open \| account \| depot | beside           | rest    | closed   | kept    | menu    | kept | kept   | A press on the backdrop closes the drawer and an open menu with it.                                                                  | holds |       |
| sidebars-7  | application | phone | open \| account \| depot | choose           | rest    | closed   | moved   | menu    | page | kept   | A choice moves the current mark, closes the drawer, and names the page after the drawer has left it.                                 | holds |       |
| sidebars-8  | application | phone | open \| account \| depot | unfold           | open    | open     | kept    | group   | kept | opened | A group opens inside the drawer, and the press closes an open menu.                                                                  | holds |       |
| sidebars-9  | application | phone | open \| account \| depot | fold             | open    | open     | kept    | group   | kept | closed | A group closes inside the drawer, and the press closes an open menu.                                                                 | holds |       |
| sidebars-10 | application | phone | open \| depot            | account          | account | open     | kept    | account | kept | kept   | The account button opens its menu, and the menu of the depot closes.                                                                 | holds |       |
| sidebars-11 | application | phone | account                  | account          | open    | open     | kept    | account | kept | kept   | A second press on the account button closes its menu.                                                                                | holds |       |
| sidebars-12 | application | phone | open \| account          | depot            | depot   | open     | kept    | depot   | kept | kept   | The depot button opens its menu, and the menu of the account closes.                                                                 | holds |       |
| sidebars-13 | application | phone | depot                    | depot            | open    | open     | kept    | depot   | kept | kept   | A second press on the depot button closes its menu.                                                                                  | holds |       |
| sidebars-14 | application | phone | account                  | settings         | rest    | closed   | moved   | menu    | page | kept   | A link of the account menu leads to a page, as a link of the sidebar does.                                                           | holds |       |
| sidebars-15 | application | phone | depot                    | select           | open    | open     | kept    | depot   | kept | kept   | The depot changes in its button, and the words wait until the drawer closes, because the drawer hides the page from a screen reader. | holds |       |
| sidebars-16 | application | phone | account                  | escape           | open    | open     | kept    | account | kept | kept   | Escape closes the menu alone, and the drawer answers the next one.                                                                   | holds |       |
| sidebars-17 | application | phone | depot                    | escape           | open    | open     | kept    | depot   | kept | kept   | Escape closes the menu alone, and the drawer answers the next one.                                                                   | holds |       |
| sidebars-18 | application | phone | open                     | widen            | rest    | standing | kept    | page    | kept | kept   | The drawer becomes the sidebar, and its opener leaves the page, so no control takes the focus.                                       | holds |       |
| sidebars-19 | application | phone | account                  | widen            | rest    | standing | kept    | account | kept | kept   | The drawer closes on its way to the sidebar and its menu with it, and the focus stays on the button.                                 | holds |       |
| sidebars-20 | application | phone | depot                    | widen            | rest    | standing | kept    | depot   | kept | kept   | The drawer closes on its way to the sidebar and its menu with it, and the focus stays on the button.                                 | holds |       |

## Application beside the page

| id          | example     | width | from                     | event            | to      | panel    | current | focus   | line  | groups | why                                                                                            | state | today |
| ----------- | ----------- | ----- | ------------------------ | ---------------- | ------- | -------- | ------- | ------- | ----- | ------ | ---------------------------------------------------------------------------------------------- | ----- | ----- |
| sidebars-21 | application | wide  | rest \| account \| depot | choose           | rest    | standing | moved   | link    | page  | kept   | A choice moves the current mark, names the page, and keeps the focus on the link.              | holds |       |
| sidebars-22 | application | wide  | rest \| depot            | unfold           | rest    | standing | kept    | group   | kept  | opened | A group opens in place, and the press closes an open menu.                                     | holds |       |
| sidebars-23 | application | wide  | rest \| account \| depot | fold             | rest    | standing | kept    | group   | kept  | closed | A group closes in place, and the press closes an open menu.                                    | holds |       |
| sidebars-24 | application | wide  | rest \| depot            | account          | account | standing | kept    | account | kept  | kept   | The account button opens its menu, and the menu of the depot closes.                           | holds |       |
| sidebars-25 | application | wide  | account                  | account          | rest    | standing | kept    | account | kept  | kept   | A second press on the account button closes its menu.                                          | holds |       |
| sidebars-26 | application | wide  | rest \| account          | depot            | depot   | standing | kept    | depot   | kept  | kept   | The depot button opens its menu, and the menu of the account closes.                           | holds |       |
| sidebars-27 | application | wide  | depot                    | depot            | rest    | standing | kept    | depot   | kept  | kept   | A second press on the depot button closes its menu.                                            | holds |       |
| sidebars-28 | application | wide  | account                  | settings         | rest    | standing | moved   | account | page  | kept   | The menu closes on the press, so its button takes the focus.                                   | holds |       |
| sidebars-29 | application | wide  | depot                    | select           | rest    | standing | kept    | depot   | depot | kept   | The words name the depot at once, because no drawer hides the page.                            | holds |       |
| sidebars-30 | application | wide  | rest                     | escape \| beside | rest    | standing | kept    | page    | kept  | kept   | A sidebar beside the page has nothing to close.                                                | holds |       |
| sidebars-31 | application | wide  | account                  | escape           | rest    | standing | kept    | account | kept  | kept   | Escape closes the menu and returns the focus to its button.                                    | holds |       |
| sidebars-32 | application | wide  | depot                    | escape           | rest    | standing | kept    | depot   | kept  | kept   | Escape closes the menu and returns the focus to its button.                                    | holds |       |
| sidebars-33 | application | wide  | account \| depot         | beside           | rest    | standing | kept    | page    | kept  | kept   | A press on the page closes the menu.                                                           | holds |       |
| sidebars-34 | application | wide  | rest                     | narrow           | rest    | closed   | kept    | page    | kept  | kept   | The panel leaves the page and waits behind the menu button.                                    | holds |       |
| sidebars-35 | application | wide  | account                  | narrow           | account | closed   | kept    | page    | kept  | kept   | A change of width closes no menu, so the menu waits inside the closed drawer as the groups do. | holds |       |
| sidebars-36 | application | wide  | depot                    | narrow           | depot   | closed   | kept    | page    | kept  | kept   | A change of width closes no menu, so the menu waits inside the closed drawer as the groups do. | holds |       |

## Settings

| id          | example  | width | from | event            | to   | panel  | current | focus | line | why                                                            | state | today |
| ----------- | -------- | ----- | ---- | ---------------- | ---- | ------ | ------- | ----- | ---- | -------------------------------------------------------------- | ----- | ----- |
| sidebars-37 | settings | phone | rest | choose           | rest | row    | moved   | link  | page | A choice moves the current mark, shows the part, and names it. | holds |       |
| sidebars-38 | settings | wide  | rest | choose           | rest | column | moved   | link  | page | A choice moves the current mark, shows the part, and names it. | holds |       |
| sidebars-39 | settings | phone | rest | escape \| beside | rest | row    | kept    | page  | kept | The list has nothing to close.                                 | holds |       |
| sidebars-40 | settings | wide  | rest | escape \| beside | rest | column | kept    | page  | kept | The list has nothing to close.                                 | holds |       |
| sidebars-41 | settings | phone | rest | widen            | rest | column | kept    | page  | kept | The one list becomes a column from `lg`.                       | holds |       |
| sidebars-42 | settings | wide  | rest | narrow           | rest | row    | kept    | page  | kept | The one list becomes a row under `lg`.                         | holds |       |

## Rail

| id          | example | width | from   | event            | to     | panel    | current | focus  | line | why                                                         | state | today |
| ----------- | ------- | ----- | ------ | ---------------- | ------ | -------- | ------- | ------ | ---- | ----------------------------------------------------------- | ----- | ----- |
| sidebars-43 | rail    |       | rest   | choose           | rest   | standing | moved   | link   | page | A choice moves the current mark and names the page.         | holds |       |
| sidebars-44 | rail    |       | folded | choose           | folded | standing | moved   | link   | page | A choice leaves the rail folded.                            | holds |       |
| sidebars-45 | rail    |       | rest   | toggle           | folded | standing | kept    | toggle | kept | The first button folds the rail and keeps the focus.        | holds |       |
| sidebars-46 | rail    |       | folded | toggle           | rest   | standing | kept    | toggle | kept | The same button opens the rail.                             | holds |       |
| sidebars-47 | rail    |       | rest   | escape \| beside | rest   | standing | kept    | page   | kept | The rail has nothing to close.                              | holds |       |
| sidebars-48 | rail    |       | folded | escape           | folded | standing | kept    | toggle | kept | Escape closes a tooltip at most, and the rail stays folded. | holds |       |
| sidebars-49 | rail    |       | folded | beside           | folded | standing | kept    | page   | kept | A press on the page leaves the rail folded.                 | holds |       |
| sidebars-50 | rail    | phone | rest   | widen            | rest   | standing | kept    | page   | kept | The rail has one look at every width.                       | holds |       |
| sidebars-51 | rail    | wide  | rest   | narrow           | rest   | standing | kept    | page   | kept | The rail has one look at every width.                       | holds |       |
| sidebars-52 | rail    | phone | folded | widen            | folded | standing | kept    | toggle | kept | A folded rail stays folded through the change of width.     | holds |       |
| sidebars-53 | rail    | wide  | folded | narrow           | folded | standing | kept    | toggle | kept | A folded rail stays folded through the change of width.     | holds |       |

## Out of reach

| id          | example     | width | from                     | event                                                                               | to      | why                                                    | state | today |
| ----------- | ----------- | ----- | ------------------------ | ----------------------------------------------------------------------------------- | ------- | ------------------------------------------------------ | ----- | ----- |
| sidebars-54 |             | phone |                          | narrow                                                                              | refused | The window has that width.                             | holds |       |
| sidebars-55 |             | wide  |                          | widen                                                                               | refused | The window has that width.                             | holds |       |
| sidebars-56 | application |       | folded                   |                                                                                     | refused | The application sidebar has no button that folds it.   | holds |       |
| sidebars-57 | application | wide  | open                     |                                                                                     | refused | A panel beside the page opens as no drawer.            | holds |       |
| sidebars-58 | settings    |       | not rest                 |                                                                                     | refused | The settings list has no drawer, no menu, and no fold. | holds |       |
| sidebars-59 | rail        |       | open \| account \| depot |                                                                                     | refused | The rail has no drawer and no menu.                    | holds |       |
| sidebars-60 | application |       |                          | toggle                                                                              | refused | The application sidebar has no button that folds it.   | holds |       |
| sidebars-61 | application | phone | rest                     | close \| choose \| unfold \| fold \| account \| depot \| settings \| select         | refused | The closed drawer holds the control.                   | holds |       |
| sidebars-62 | application | phone | open \| account \| depot | menu                                                                                | refused | The open drawer covers the menu button.                | holds |       |
| sidebars-63 | application | wide  |                          | menu \| close                                                                       | refused | The buttons of the drawer leave the page from `lg`.    | holds |       |
| sidebars-64 | application |       | rest \| open \| depot    | settings                                                                            | refused | The closed account menu holds the link.                | holds |       |
| sidebars-65 | application |       | rest \| open \| account  | select                                                                              | refused | The closed depot menu holds the choice.                | holds |       |
| sidebars-66 | application | wide  | account                  | unfold                                                                              | refused | The open account menu covers the closed group.         | holds |       |
| sidebars-67 | settings    |       |                          | menu \| close \| unfold \| fold \| account \| depot \| settings \| select \| toggle | refused | The settings list holds links alone.                   | holds |       |
| sidebars-68 | rail        |       |                          | menu \| close \| unfold \| fold \| account \| depot \| settings \| select           | refused | The rail holds its links and the button that folds it. | holds |       |
