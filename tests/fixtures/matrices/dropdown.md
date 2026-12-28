# Dropdown

Whether a `BootstrapDropdown` menu is open after each call and native event, which events its dismissal policy admits, where focus goes after a close, what a call from inside an event does, how a submenu opens, stands, and closes, how a locked item answers, what a menu does as its panel closes, and what it does as its toggle leaves the view.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                                                                                                                                         |
| ----------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| from        | condition | closed, open, or destroyed, read from `visible` and `destroyed`                                                                                                                              |
| event       | condition | a public call, or an outside click or Tab release passed to `dismiss`                                                                                                                        |
| disabled    | condition | whether the toggle is disabled                                                                                                                                                               |
| vetoed      | condition | whether a listener prevents the cancelable event                                                                                                                                             |
| autoClose   | condition | the `autoClose` option: both for `true`, inner for `inside`, outer for `outside`, or neither for `false`                                                                                     |
| release     | condition | click, secondary, tab, enter, or context: a click, a secondary click, a key release, or a context request                                                                                    |
| target      | condition | toggle, item, locked for an `aria-disabled` item, content, field, or page                                                                                                                    |
| returnFocus | condition | the `returnFocus` option                                                                                                                                                                     |
| by          | condition | item, content, page, or hide: the click that closes the menu, or a call                                                                                                                      |
| focus       | condition | menu, body, or elsewhere, where focus is when the menu closes                                                                                                                                |
| during      | condition | show, open, hide, or close, the event whose listener makes the call                                                                                                                          |
| call        | condition | show, hide, toggle, or destroy                                                                                                                                                               |
| parent      | condition | root or submenu, the menu that holds the opener                                                                                                                                              |
| seat        | condition | opener or item: focus on the item that opens the submenu, or on one inside it                                                                                                                |
| submenu     | condition | closed or open when the key or the pointer arrives                                                                                                                                           |
| key         | condition | ahead (Right), back (Left), enter, space, escape, or arrow (Up and Down)                                                                                                                     |
| input       | condition | rest for a mouse at rest, mouse or tap for its click, finger for a touch move                                                                                                                |
| spot        | condition | opener, or beside for another item of the parent menu                                                                                                                                        |
| stands      | condition | side or inline, where the open submenu stands                                                                                                                                                |
| press       | condition | opener, item in the submenu, or page: the element a click lands on                                                                                                                           |
| room        | condition | end, start, both, or neither: the sides of the opener the submenu fits at                                                                                                                    |
| mark        | condition | locked for an item with `aria-disabled="true"`, or plain                                                                                                                                     |
| act         | condition | press, enter, space, or arrow from the item before it                                                                                                                                        |
| holder      | condition | root or submenu, the menu that holds the item                                                                                                                                                |
| panel       | condition | offcanvas, responsive for `offcanvas-lg`, modal, or collapse, the panel that closes                                                                                                          |
| way         | condition | backdrop, call, button, escape, widen, or reopen for a show inside the close                                                                                                                 |
| motion      | condition | whether the page moves panels, or `prefers-reduced-motion` stops them                                                                                                                        |
| home        | condition | what takes the toggle out of view: drawer for `offcanvas-lg`, navbar for `navbar-expand-lg`, utility for `d-none d-lg-block`, page for nothing, or unseen for a toggle hidden at every width |
| closer      | condition | toast for a toast that hides, or tab for a pane that another tab replaces                                                                                                                    |
| resize      | condition | narrow for a window that crosses `lg`, or near for one that stays over it                                                                                                                    |
| to          | outcome   | closed, open, or destroyed                                                                                                                                                                   |
| menu        | outcome   | the menu after the event: open or closed                                                                                                                                                     |
| leaves      | outcome   | the menu after the outer request returns: open or closed                                                                                                                                     |
| lands       | outcome   | where focus is after the close: toggle or kept                                                                                                                                               |
| completes   | outcome   | how often the outer request's completion event is sent: never, once, or twice                                                                                                                |
| level       | outcome   | the submenu after the key: open or closed                                                                                                                                                    |
| outer       | outcome   | the parent menu after the key: open or closed                                                                                                                                                |
| goes        | outcome   | first, next, opener, owner for the parent menu's toggle, or kept, after a key                                                                                                                |
| shows       | outcome   | the submenu after the pointer: open or closed                                                                                                                                                |
| levels      | outcome   | the root menu and its submenu after the press: open or closed                                                                                                                                |
| inner       | outcome   | the submenu after the root menu closes: open or closed                                                                                                                                       |
| opens       | outcome   | end, start, or inline, where the submenu opens                                                                                                                                               |
| answers     | outcome   | nothing, runs for a close and the item's own action, or reached                                                                                                                              |
| ends        | outcome   | the panel after the close: open or closed                                                                                                                                                    |
| held        | outcome   | the menu inside the panel after the close: open or closed                                                                                                                                    |
| tells       | outcome   | how often `hidden.bs.dropdown` is sent: never or once                                                                                                                                        |
| rests       | outcome   | where focus is after the close: opener, panel, toggle, item, or page                                                                                                                         |
| falls       | outcome   | where focus is after the resize: item or page                                                                                                                                                |
| kept        | outcome   | the menu after the toast or the pane is hidden: open or closed                                                                                                                               |
| told        | outcome   | how often the menu sends its hidden event then: never or once                                                                                                                                |
| apart       | outcome   | the menu outside the panel after the close: open or closed                                                                                                                                   |
| stays       | outcome   | the menu after the resize: open or closed                                                                                                                                                    |
| sends       | outcome   | how often a resize sends `hidden.bs.dropdown`: never or once                                                                                                                                 |
| current     | condition | `aria-current` on a `.dropdown-item`: page, on (`"true"`), off (`"false"`), empty (`""`), or absent                                                                                          |
| item        | condition | state carried on the `.dropdown-item`: plain, disabled-class, disabled-attr, or active                                                                                                       |
| paint       | outcome   | how the `.dropdown-item` paints: current (takes `--bs-dropdown-link-active-*`) or bootstrap (keeps Bootstrap's own paint)                                                                    |

## Lifecycle transitions

| id          | from          | event                          | disabled | vetoed | to        | why                                                                    | state | today |
| ----------- | ------------- | ------------------------------ | -------- | ------ | --------- | ---------------------------------------------------------------------- | ----- | ----- |
| dropdown-1  | closed        | show \| toggle                 | false    | false  | open      | A show request opens a closed menu.                                    | holds |       |
| dropdown-2  | closed        | show \| toggle                 | true     |        | closed    | A disabled toggle opens no menu.                                       | holds |       |
| dropdown-3  | closed        | show \| toggle                 |          | true   | closed    | A vetoed request leaves the menu closed.                               | holds |       |
| dropdown-4  | closed        | hide \| click \| tab           |          |        | closed    | A closed menu has nothing to close.                                    | holds |       |
| dropdown-5  | open          | hide \| toggle                 | false    | false  | closed    | A hide request closes an open menu.                                    | holds |       |
| dropdown-6  | open          | hide \| toggle                 | true     |        | open      | A disabled toggle refuses the calls that close its menu, as Bootstrap. | holds |       |
| dropdown-7  | open          | click \| tab                   |          | false  | closed    | A dismissal on the page closes the menu, whatever the toggle's state.  | holds |       |
| dropdown-8  | open          | hide \| toggle \| click \| tab |          | true   | open      | A vetoed request leaves the menu open.                                 | holds |       |
| dropdown-9  | open          | show                           |          |        | open      | An open menu ignores a second show request.                            | holds |       |
| dropdown-10 | not destroyed | destroy                        |          |        | destroyed | Teardown ends every live state.                                        | holds |       |
| dropdown-11 | destroyed     |                                |          |        | destroyed | A destroyed dropdown answers nothing.                                  | holds |       |

## Dismissal

| id          | autoClose        | release            | target                   | menu   | why                                                                         | state | today |
| ----------- | ---------------- | ------------------ | ------------------------ | ------ | --------------------------------------------------------------------------- | ----- | ----- |
| dropdown-12 |                  | secondary \| enter |                          | open   | A secondary click and any key release except Tab dismiss nothing.           | holds |       |
| dropdown-13 |                  | click \| tab       | toggle                   | open   | The toggle's own event belongs to its toggle request.                       | holds |       |
| dropdown-14 | outer \| neither | click \| tab       | item \| content \| field | open   | Without a close from inside, an event in the menu dismisses nothing.        | holds |       |
| dropdown-15 | both \| inner    | click              | item \| content          | closed | A close from inside closes the menu on a click in it.                       | holds |       |
| dropdown-63 |                  | click \| tab       | locked                   | open   | A click on a locked item, or Tab from it, keeps the menu open.              | holds |       |
| dropdown-16 |                  | click              | field                    | open   | A click on a form control in the menu keeps the menu open.                  | holds |       |
| dropdown-17 | both \| inner    | tab                | item \| content \| field | open   | Tab moves between the controls of an open menu.                             | holds |       |
| dropdown-18 | both \| outer    | click \| tab       | page                     | closed | A close from outside closes the menu on an event elsewhere on the page.     | holds |       |
| dropdown-19 | inner \| neither | click \| tab       | page                     | open   | Without a close from outside, an event elsewhere on the page keeps it open. | holds |       |

## Focus after a close

| id          | returnFocus | by              | focus        | lands  | why                                                                       | state | today |
| ----------- | ----------- | --------------- | ------------ | ------ | ------------------------------------------------------------------------- | ----- | ----- |
| dropdown-20 | false       |                 |              | kept   | Without the returnFocus option, a close moves no focus.                   | holds |       |
| dropdown-21 | true        | page \| hide    |              | kept   | A press on the page or a hide call returns no focus.                      | holds |       |
| dropdown-22 | true        | item \| content | menu \| body | toggle | A press in the menu that leaves focus abandoned returns it to the toggle. | holds |       |
| dropdown-23 | true        | item \| content | elsewhere    | kept   | Focus the page already moved elsewhere stays there.                       | holds |       |

## Calls inside events

| id          | during | call           | leaves | completes | why                                                                       | state | today |
| ----------- | ------ | -------------- | ------ | --------- | ------------------------------------------------------------------------- | ----- | ----- |
| dropdown-24 | show   | show \| toggle | open   | twice     | A show request nested in the show event completes, and so does the outer. | holds |       |
| dropdown-25 | show   | hide           | open   | once      | A menu that is not open yet refuses a hide request.                       | holds |       |
| dropdown-26 | open   | show           | open   | once      | An open menu refuses a second show request.                               | holds |       |
| dropdown-27 | open   | hide \| toggle | closed | once      | A hide request nested in the open event closes the menu.                  | holds |       |
| dropdown-28 | hide   | hide \| toggle | closed | twice     | A hide request nested in the hide event completes, and so does the outer. | holds |       |
| dropdown-29 | hide   | show           | closed | once      | A menu that is still open refuses a show request.                         | holds |       |
| dropdown-30 | close  | show \| toggle | open   | once      | A show request nested in the close event opens the menu again.            | holds |       |
| dropdown-31 | close  | hide           | closed | once      | A closed menu refuses a hide request.                                     | holds |       |
| dropdown-32 | show   | destroy        | closed | never     | Teardown in the show event stops the opening.                             | holds |       |
| dropdown-33 | hide   | destroy        | open   | never     | Teardown in the hide event stops the close and leaves the menu as it is.  | holds |       |
| dropdown-34 | open   | destroy        | open   | once      | Teardown leaves an open menu as it is.                                    | holds |       |
| dropdown-35 | close  | destroy        | closed | once      | Teardown leaves a closed menu as it is.                                   | holds |       |

## Submenu keys

| id          | parent  | seat   | submenu | key                     | level  | outer  | goes   | why                                                                            | state | today |
| ----------- | ------- | ------ | ------- | ----------------------- | ------ | ------ | ------ | ------------------------------------------------------------------------------ | ----- | ----- |
| dropdown-36 |         | opener |         | ahead \| enter \| space | open   | open   | first  | A key that opens a submenu moves focus to its first item.                      | holds |       |
| dropdown-37 |         | opener |         | arrow                   | closed | open   | next   | Up and Down move within the parent menu and close the submenu left behind.     | holds |       |
| dropdown-38 |         | opener | open    | back \| escape          | closed | open   | opener | Back and Escape close the submenu alone.                                       | holds |       |
| dropdown-39 |         | opener | closed  | escape                  | closed | closed | owner  | Escape with no submenu open closes the parent menu.                            | holds |       |
| dropdown-40 | submenu | opener | closed  | back                    | closed | closed | owner  | Back steps out of a parent that is itself a submenu.                           | holds |       |
| dropdown-41 | root    | opener | closed  | back                    | closed | open   | opener | A root menu has no level to step back to.                                      | holds |       |
| dropdown-42 |         | item   |         | back \| escape          | closed | open   | opener | Back and Escape in a submenu return focus to the item that opened it.          | holds |       |
| dropdown-43 |         | item   |         | arrow                   | open   | open   | next   | Up and Down move within the submenu that holds focus.                          | holds |       |
| dropdown-44 |         | item   |         | ahead \| enter \| space | open   | open   | kept   | An item with no submenu has nothing to open and keeps its own Enter and Space. | holds |       |

## Submenu pointer

| id          | input         | spot   | submenu | stands | shows  | why                                                                                   | state | today |
| ----------- | ------------- | ------ | ------- | ------ | ------ | ------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-45 | rest \| mouse | opener |         |        | open   | A mouse that rests on the item or clicks it opens the submenu, and neither closes it. | holds |       |
| dropdown-46 | tap           | opener | closed  |        | open   | A tap opens the submenu.                                                              | holds |       |
| dropdown-47 | tap           | opener | open    |        | closed | A second tap closes the submenu, because a finger rests on nothing.                   | holds |       |
| dropdown-48 | rest          | beside | open    | side   | closed | A mouse that rests on another item closes the submenu at the side.                    | holds |       |
| dropdown-49 | rest          | beside | open    | inline | open   | A submenu under its item stays open, so no row moves under the mouse.                 | holds |       |
| dropdown-50 | rest          | beside | closed  |        | closed | Another item has no submenu to open.                                                  | holds |       |
| dropdown-51 | finger        |        | closed  |        | closed | A finger that moves over the menu opens nothing.                                      | holds |       |
| dropdown-52 | finger        |        | open    |        | open   | A finger that moves over the menu closes nothing.                                     | holds |       |

## Submenu presses

| id          | autoClose        | press  | levels | why                                                                                   | state | today |
| ----------- | ---------------- | ------ | ------ | ------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-53 |                  | opener | open   | A click on the item that opens a submenu belongs to that submenu.                     | holds |       |
| dropdown-54 | both \| inner    | item   | closed | The root's close from inside closes every level on a click in any of them.            | holds |       |
| dropdown-55 | outer \| neither | item   | open   | Without the root's close from inside, a click in a submenu closes no level.           | holds |       |
| dropdown-56 | both \| outer    | page   | closed | The root's close from outside closes every level on a click elsewhere on the page.    | holds |       |
| dropdown-57 | inner \| neither | page   | open   | Without the root's close from outside, a click elsewhere on the page closes no level. | holds |       |

## Submenu closes

| id          | vetoed | disabled | inner  | why                                                                               | state | today |
| ----------- | ------ | -------- | ------ | --------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-58 | false  |          | closed | Closing the root closes its submenus, whatever the state of their openers.        | holds |       |
| dropdown-59 | true   |          | open   | A submenu whose hide event is vetoed keeps its open state inside the closed root. | holds |       |

## Submenu layout

| id          | room        | opens  | why                                                                                   | state | today |
| ----------- | ----------- | ------ | ------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-60 | both \| end | end    | A submenu opens at the end side of its item where that side has room.                 | holds |       |
| dropdown-61 | start       | start  | With no room at the end side, the submenu opens at the start side.                    | holds |       |
| dropdown-62 | neither     | inline | With no room at either side, the submenu opens under its item inside the parent menu. | holds |       |

## Locked items

| id          | mark   | act                     | holder | answers | why                                                                 | state | today |
| ----------- | ------ | ----------------------- | ------ | ------- | ------------------------------------------------------------------- | ----- | ----- |
| dropdown-64 | locked | press \| enter \| space |        | nothing | A locked item keeps every level open and runs no action of its own. | holds |       |
| dropdown-65 | plain  | press \| enter \| space |        | runs    | Any other item runs and closes every level.                         | holds |       |
| dropdown-66 |        | arrow                   |        | reached | The arrow keys reach a locked item as they reach any other.         | holds |       |

## Panel closes

| id          | panel                   | way                        | vetoed | ends   | held   | tells | rests  | why                                                                                           | state | today |
| ----------- | ----------------------- | -------------------------- | ------ | ------ | ------ | ----- | ------ | --------------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-67 | not collapse            | backdrop \| call \| button | false  | closed | closed | once  | opener | A panel that closes takes its open menu with it, and focus goes to the opener of the panel.   | holds |       |
| dropdown-68 | collapse                | call \| button \| reopen   | false  | closed | closed | once  | page   | A collapse that folds closes the menu inside it, and it returns no focus.                     | holds |       |
| dropdown-69 | modal                   | reopen                     | false  | closed | closed | once  | opener | A modal refuses to open while it closes, so its close ends and its menu closes.               | holds |       |
| dropdown-70 | offcanvas \| responsive | reopen                     | false  | open   | closed | once  | panel  | A drawer that opens again before its close ends still reports that close, so its menu closes. | holds |       |
| dropdown-71 | responsive              | widen                      | false  | closed | closed | once  | opener | A drawer that becomes a column from `lg` closes, and its open menu with it.                   | holds |       |
| dropdown-72 | not responsive          | widen                      |        | open   | open   | never | item   | A change of width closes no other panel and no menu inside it.                                | holds |       |
| dropdown-73 |                         | escape                     |        | open   | closed | once  | toggle | One Escape closes the menu alone, because it opened after its panel.                          | holds |       |
| dropdown-74 |                         | call \| reopen             | true   | open   | open   | never | item   | A panel whose hide event is vetoed closes no menu.                                            | holds |       |
| dropdown-75 | responsive              | widen                      | true   | open   | open   | never | item   | A panel whose hide event is vetoed closes no menu.                                            | holds |       |
| dropdown-76 | not modal               | backdrop \| button         | true   | open   | closed | once  | page   | A press outside the menu closes it, and a vetoed close leaves the panel open.                 | holds |       |
| dropdown-77 | modal                   | backdrop                   | true   | open   | closed | once  | panel  | A press on a modal beside its dialog closes the menu and gives the modal focus.               | holds |       |
| dropdown-78 | modal                   | button                     | true   | open   | closed | once  | page   | A press outside the menu closes it, and a vetoed close leaves the panel open.                 | holds |       |

## Panel closes beside the menu

| id          | panel                                        | way  | apart | why                                                        | state | today |
| ----------- | -------------------------------------------- | ---- | ----- | ---------------------------------------------------------- | ----- | ----- |
| dropdown-79 | offcanvas \| responsive \| modal \| collapse | call | open  | A panel that closes leaves a menu outside it as it stands. | holds |       |

## Toggle leaves the view

| id          | home                        | resize | vetoed | stays  | sends | falls | why                                                                                                | state | today |
| ----------- | --------------------------- | ------ | ------ | ------ | ----- | ----- | -------------------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-80 | drawer \| navbar \| utility | narrow | false  | closed | once  | page  | A menu closes when a resize takes its toggle out of view.                                          | holds |       |
| dropdown-81 | drawer \| navbar \| utility | narrow | true   | open   | never | page  | A vetoed request leaves the menu open, though no person sees it.                                   | holds |       |
| dropdown-82 | page                        | narrow |        | open   | never | item  | A resize that keeps the toggle in view closes nothing.                                             | holds |       |
| dropdown-83 | unseen                      |        |        | open   | never | item  | A toggle that was out of view as its menu opened rules nothing, as under a menu opened at a point. | holds |       |
| dropdown-84 | not unseen                  | near   |        | open   | never | item  | A resize that keeps the toggle in view closes nothing.                                             | holds |       |

## Toast and pane closes

| id          | closer       | vetoed | kept   | told  | why                                                                                   | state | today |
| ----------- | ------------ | ------ | ------ | ----- | ------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-85 | toast \| tab | false  | closed | once  | A toast that hides, or a pane that another tab replaces, takes its open menu with it. | holds |       |
| dropdown-86 | toast \| tab | true   | open   | never | A vetoed request leaves the menu open, though no person sees it.                      | holds |       |

## Current item

| id          | current                | item                                      | paint     | why                                                                                       | state | today |
| ----------- | ---------------------- | ----------------------------------------- | --------- | ----------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-87 | page \| on             | plain                                     | current   | A current dropdown item without an excluding state takes the active dropdown link colors. | holds |       |
| dropdown-88 | off \| empty \| absent |                                           | bootstrap | An item with false, empty, or absent aria-current keeps Bootstrap's paint.                | holds |       |
| dropdown-89 | page \| on             | disabled-class \| disabled-attr \| active | bootstrap | A disabled or active dropdown item keeps Bootstrap's own rule.                            | holds |       |

## Context dismissal

| id          | autoClose        | release | target                                       | menu   | why                                                                                   | state | today |
| ----------- | ---------------- | ------- | -------------------------------------------- | ------ | ------------------------------------------------------------------------------------- | ----- | ----- |
| dropdown-90 |                  | context | toggle \| item \| locked \| content \| field | open   | A context request from the toggle or from inside the menu leaves the menu open.       | holds |       |
| dropdown-91 | both \| outer    | context | page                                         | closed | A close from outside closes the menu on a context request elsewhere on the page.      | holds |       |
| dropdown-92 | inner \| neither | context | page                                         | open   | Without a close from outside, a context request elsewhere on the page leaves it open. | holds |       |
