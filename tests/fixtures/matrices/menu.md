# Menu

Which requests open the action menu `VeneerMenu` owns, which element each session returns focus to, which close returns it, and what the menu opens against.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                            |
| -------- | --------- | ----------------------------------------------------------------------------------------------- |
| from     | condition | idle, plain, session, armed, or destroyed, read from the menu and from where a focus lands      |
| event    | condition | a context request, a Dropdown call, an item click, a key, a press, or a focus on the toggle     |
| verdict  | condition | allowed, or vetoed through `show.bs.dropdown`                                                   |
| input    | condition | secondary click, key for the Menu key and Shift+F10, or press for a click on the toggle         |
| pointer  | condition | the `pointer` option                                                                            |
| menu     | condition | closed or open when the request or the teardown arrives                                         |
| toggle   | condition | enabled or disabled                                                                             |
| items    | condition | whether the menu holds an enabled item                                                          |
| focused  | condition | control for one inside the target, owned for the toggle or the menu, or elsewhere               |
| session  | condition | whether an earlier request still holds the menu open                                            |
| by       | condition | what closes the menu: escape, item, hide, toggle, page, or tab                                  |
| seat     | condition | menu or toggle, where focus is before the close                                                 |
| origin   | condition | live, or lost for a disconnected origin                                                         |
| guard    | condition | nothing, composing, or prevented, read from the Escape event that closes the menu               |
| dropdown | condition | constructed by the menu, borrowed, or replacement for one that took the constructed one's place |
| to       | outcome   | idle, plain, session, armed for a closed menu with a return in force, or destroyed              |
| native   | outcome   | whether the browser's own menu shows: prevented or kept                                         |
| focus    | outcome   | where focus is after the request: item, toggle, or kept                                         |
| returns  | outcome   | which element the session returns focus to: control, earlier, or target                         |
| lands    | outcome   | where focus is after the close: origin, toggle, or page, or kept for a menu that stays open     |
| leaves   | outcome   | the menu after the teardown: closed or open                                                     |
| at       | outcome   | what the menu opens against: toggle, pointer, or origin                                         |
| peer     | condition | another shown root Dropdown on the page: plain, vetoed, ancestor, or manual                     |
| peers    | outcome   | the state of that other root Dropdown after the request: closed or open                         |

## Lifecycle transitions

| id      | from             | event                                           | verdict | to        | why                                                                       | state | today |
| ------- | ---------------- | ----------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------- | ----- | ----- |
| menu-1  | not destroyed    | invoke                                          | allowed | session   | A context request starts a session that holds its origin.                 | holds |       |
| menu-2  | plain \| session | invoke                                          | vetoed  | session   | An open menu sends no show event, so the request moves the origin.        | holds |       |
| menu-3  | idle \| armed    | invoke \| show                                  | vetoed  | idle      | A vetoed show starts no session and ends an earlier return.               | holds |       |
| menu-4  | idle \| armed    | show                                            | allowed | plain     | A script's show holds no origin and ends an earlier return.               | holds |       |
| menu-5  | plain            | show \| key \| press \| focus                   |         | plain     | An open menu with no origin stays as it is.                               | holds |       |
| menu-6  | session          | show \| key \| press \| focus                   |         | session   | An open session keeps its origin through keys, presses, and toggle focus. | holds |       |
| menu-7  | plain            | hide \| item \| escape                          |         | idle      | A menu no request opened returns no focus.                                | holds |       |
| menu-8  | session          | hide \| item                                    |         | armed     | A close that leaves the toggle alone keeps the return in force.           | holds |       |
| menu-9  | session          | escape                                          |         | idle      | The Dropdown focuses the toggle on Escape, which spends the return.       | holds |       |
| menu-10 | idle             | hide \| item \| escape \| key \| press \| focus |         | idle      | A closed menu with no origin has nothing to return.                       | holds |       |
| menu-11 | armed            | hide \| item                                    |         | armed     | A closed menu has nothing to close.                                       | holds |       |
| menu-12 | armed            | escape \| key \| press                          |         | idle      | The next key press or pointer press ends the return.                      | holds |       |
| menu-13 | armed            | focus                                           |         | idle      | The first focus on the toggle spends the return.                          | holds |       |
| menu-14 | not destroyed    | destroy                                         |         | destroyed | Teardown ends every live state.                                           | holds |       |
| menu-15 | destroyed        |                                                 |         | destroyed | A destroyed menu answers nothing.                                         | holds |       |

## Requests

| id      | input     | menu   | toggle   | verdict | items | native    | focus  | why                                                                  | state | today |
| ------- | --------- | ------ | -------- | ------- | ----- | --------- | ------ | -------------------------------------------------------------------- | ----- | ----- |
| menu-16 |           |        | disabled |         |       | kept      | kept   | A disabled toggle leaves the browser's own menu.                     | holds |       |
| menu-17 |           | closed | enabled  | vetoed  |       | prevented | kept   | A vetoed show opens nothing and moves no focus.                      | holds |       |
| menu-18 | secondary | closed | enabled  | allowed |       | prevented | toggle | A secondary click leaves focus where the Dropdown put it.            | holds |       |
| menu-19 | key       | closed | enabled  | allowed | true  | prevented | item   | A key request moves focus to the first enabled item.                 | holds |       |
| menu-20 | key       | closed | enabled  | allowed | false | prevented | toggle | A key request with no enabled item leaves focus on the toggle.       | holds |       |
| menu-21 | secondary | open   | enabled  |         |       | prevented | kept   | A secondary click on an open menu moves no focus.                    | holds |       |
| menu-22 | key       | open   | enabled  |         | true  | prevented | item   | A key request on an open menu moves focus to the first enabled item. | holds |       |
| menu-23 | key       | open   | enabled  |         | false | prevented | kept   | A key request on an open menu with no enabled item moves no focus.   | holds |       |

## Origins

| id      | focused   | session | returns | why                                                                   | state | today |
| ------- | --------- | ------- | ------- | --------------------------------------------------------------------- | ----- | ----- |
| menu-24 | control   |         | control | A control inside the target takes the focus back.                     | holds |       |
| menu-25 | elsewhere |         | target  | With focus elsewhere, the target takes the focus.                     | holds |       |
| menu-26 | owned     | true    | earlier | A request from inside the open session keeps its origin.              | holds |       |
| menu-27 | owned     | false   | target  | A request from the toggle or the menu with no session has no control. | holds |       |

## Closes

| id      | by           | guard                  | seat   | origin | lands  | why                                                                              | state | today |
| ------- | ------------ | ---------------------- | ------ | ------ | ------ | -------------------------------------------------------------------------------- | ----- | ----- |
| menu-28 | escape       | nothing                |        | live   | origin | Escape returns focus to the origin from the menu and from the toggle.            | holds |       |
| menu-29 | escape       | composing \| prevented |        |        | kept   | The Dropdown leaves a key another listener prevented and a composition's Escape. | holds |       |
| menu-30 | escape       | nothing                |        | lost   | toggle | A lost origin leaves focus on the toggle.                                        | holds |       |
| menu-31 | item \| hide |                        | menu   | live   | origin | Focus still inside a menu that hides moves to the origin.                        | holds |       |
| menu-32 | item \| hide |                        | menu   | lost   | toggle | A lost origin leaves focus on the toggle.                                        | holds |       |
| menu-33 | item \| hide |                        | toggle |        | toggle | A close other than Escape leaves focus on the toggle that holds it.              | holds |       |
| menu-34 | toggle       |                        |        |        | toggle | A click on the toggle closes the menu and keeps focus there.                     | holds |       |
| menu-35 | page \| tab  |                        |        |        | page   | Focus that left the menu before the close stays where the person took it.        | holds |       |

## Teardown

| id      | dropdown                | menu | leaves | why                                                                                        | state | today |
| ------- | ----------------------- | ---- | ------ | ------------------------------------------------------------------------------------------ | ----- | ----- |
| menu-36 | constructed             | open | closed | Teardown closes the open menu of a Dropdown the menu constructed.                          | holds |       |
| menu-37 | borrowed \| replacement | open | open   | Teardown leaves an open menu that a borrowed or a replacement Dropdown shows as it stands. | holds |       |

## Placement

| id      | pointer | input     | menu   | at      | why                                                                                  | state | today |
| ------- | ------- | --------- | ------ | ------- | ------------------------------------------------------------------------------------ | ----- | ----- |
| menu-38 | false   |           |        | toggle  | Without the option, every request opens the menu at its toggle.                      | holds |       |
| menu-39 | true    | secondary |        | pointer | A secondary click opens the menu at the pointer and moves a menu that is open there. | holds |       |
| menu-40 | true    | key       | closed | origin  | A key request opens the menu at the element it returns focus to.                     | holds |       |
| menu-41 | true    | key       | open   | toggle  | A key request leaves an open menu where it stands.                                   | holds |       |
| menu-42 | true    | press     | closed | toggle  | A press on the toggle opens the menu at the toggle.                                  | holds |       |

## Other menus

| id      | input            | verdict | peer  | peers  | why                                                                                                                                                           | state | today |
| ------- | ---------------- | ------- | ----- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| menu-43 | secondary \| key | allowed | plain | closed | A context request that shows a menu closes every other root Dropdown whose hide is allowed, whose auto-close is on, and that holds neither target nor toggle. | holds |       |
