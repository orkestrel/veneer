# Closer

Which open `BootstrapModal`, `BootstrapOffcanvas`, or `BootstrapDropdown` answers a close request of the platform, and whether it closes. The Back gesture of a phone, and an Escape that no layer takes, send such a request through the browser's `CloseWatcher`.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                |
| -------- | --------- | ----------------------------------------------------------------------------------- |
| layer    | condition | modal, offcanvas, or dropdown, the kind of the one open layer                       |
| keyboard | condition | the `dismiss.escape` option, Bootstrap's `keyboard`                                 |
| backdrop | condition | dimmed, static, or none, the `dismiss.backdrop` option                              |
| phase    | condition | showing or shown, read from `phase` when the request arrives                        |
| vetoed   | condition | whether a listener prevents the hide event                                          |
| upper    | condition | closes or refuses, the answer of the layer that opened last                         |
| sent     | condition | first or second, the layer whose `CloseWatcher` takes the request                   |
| focus    | condition | first, second, or page, where focus is when a person presses Escape                 |
| to       | outcome   | open or closed, the layer after the request                                         |
| told     | outcome   | whether `hidePrevented.bs.modal` or `hidePrevented.bs.offcanvas` is sent: yes or no |
| watch    | outcome   | held or ended, whether the layer answers the next request                           |
| first    | outcome   | open or closed, the layer that opened first                                         |
| second   | outcome   | open or closed, the layer that opened last                                          |

## One layer

| id       | layer              | keyboard | backdrop   | phase   | vetoed | to     | told | watch | why                                                                            | state | today |
| -------- | ------------------ | -------- | ---------- | ------- | ------ | ------ | ---- | ----- | ------------------------------------------------------------------------------ | ----- | ----- |
| closer-1 | modal \| offcanvas | false    |            |         |        | open   | yes  | held  | A layer without the keyboard option refuses the request as it refuses Escape.  | holds |       |
| closer-2 | modal \| offcanvas | true     | static     |         |        | open   | yes  | held  | A static backdrop refuses the request as it refuses a press outside the layer. | holds |       |
| closer-3 | modal              | true     | not static | showing |        | open   | no   | held  | A modal still showing refuses every close, as in Bootstrap.                    | holds |       |
| closer-4 | modal              | true     | not static | shown   | false  | closed | no   | ended | A request closes a shown modal.                                                | holds |       |
| closer-5 | modal              | true     | not static | shown   | true   | open   | no   | held  | A vetoed request leaves the modal open.                                        | holds |       |
| closer-6 | offcanvas          | true     | not static |         | false  | closed | no   | ended | A request closes a panel, and one still showing too.                           | holds |       |
| closer-7 | offcanvas          | true     | not static |         | true   | open   | no   | held  | A vetoed request leaves the panel open.                                        | holds |       |
| closer-8 | dropdown           |          |            |         | false  | closed | no   | ended | A request closes an open menu.                                                 | holds |       |
| closer-9 | dropdown           |          |            |         | true   | open   | no   | held  | A vetoed request leaves the menu open.                                         | holds |       |

## Two layers

| id        | upper   | sent | first | second | why                                                                                      | state | today |
| --------- | ------- | ---- | ----- | ------ | ---------------------------------------------------------------------------------------- | ----- | ----- |
| closer-10 | closes  |      | open  | closed | The layer that opened last answers the request, whichever layer the browser sends it to. | holds |       |
| closer-11 | refuses |      | open  | open   | An upper layer that refuses the request keeps it from the layer that opened first.       | holds |       |

## Escape over two layers

| id        | upper   | focus | first | second | why                                                                            | state | today |
| --------- | ------- | ----- | ----- | ------ | ------------------------------------------------------------------------------ | ----- | ----- |
| closer-12 | closes  |       | open  | closed | One key closes one layer, the last opened, wherever focus is.                  | holds |       |
| closer-13 | refuses |       | open  | open   | An upper layer that refuses the key keeps it from the layer that opened first. | holds |       |
