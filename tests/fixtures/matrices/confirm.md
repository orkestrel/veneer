# Confirm

Which label `VeneerConfirm` shows after each press, key, and interruption, and which presses it lets the page act on.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- `proof` holds the title of the test case that drives the row.

## Axes

| column       | part      | from                                                                                                                                |
| ------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| from         | condition | resting, armed, or destroyed, read from `armed` and `destroyed`                                                                     |
| event        | condition | a press, a run press with a click detail above 1, a repeat, which is an auto-repeated `keydown` of Enter, a key, or an interruption |
| disabled     | condition | whether the button is `aria-disabled`                                                                                               |
| verdict      | condition | what the `when` option answers: accepts, declines, or throws                                                                        |
| guard        | condition | nothing, composing, or prevented, read from the Escape event                                                                        |
| duration     | condition | positive, zero, infinite, or huge, which exceeds the platform's longest timer                                                       |
| during       | condition | the option or the event whose handler destroys the gate                                                                             |
| kept         | condition | whether `kept` is `off`, passed as an `option`, or set by `data-vn-confirm-kept` (`markup`)                                         |
| variant      | condition | the host's resting button class: `fill`, `outline`, `body`, `link`, `danger`, `outline-danger`, `plain`, `unknown`, or `bare`       |
| edited       | condition | whether the page changed the button's variant class while armed                                                                     |
| ending       | condition | what disarms or ends the armed state: `press`, `elapse`, `leave`, `escape`, or `destroy`                                            |
| output       | condition | `output[for]` targets: `absent`, `one`, `several`, or `shared-click` (two hosts, second arms by `button.click()`)                   |
| toned        | condition | whether a matching output carries `data-vn-tone`: `off`, `ancestor`, or `self`                                                      |
| wording      | condition | what `describe` yields under `kept`: `sentence`, `absent`, `empty`, or `throws`                                                     |
| written      | condition | whether the page overwrote the output text or tone while armed                                                                      |
| guarded      | condition | whether `guarded` is `off`, passed as an `option`, or set by `data-vn-confirm-guarded` (`markup`)                                   |
| surface      | condition | the surface receiving the close: `modal`, `offcanvas`, `responsive-drawer`, `responsive-inline`, or `nested-modal`                  |
| route        | condition | the non-host close route: `escape`, `backdrop`, `static-backdrop`, `other`, `hide`, or `resize`                                     |
| host         | condition | the guarded host's state when the close arrives: `resting`, `armed`, `disabled`, `inert`, `hidden`, or `destroyed`                  |
| press-kind   | condition | how the guarded host is pressed: `click`, `script` (`button.click()`), `enter`, `space`, or `run` (detail above 1)                  |
| peers        | condition | whether the surface holds `one` or `two` guarded hosts                                                                              |
| to           | outcome   | resting, armed, or destroyed                                                                                                        |
| page         | outcome   | whether the press reaches the page: acts or held                                                                                    |
| native       | outcome   | whether the browser's default for the press's first event is prevented or kept                                                      |
| label        | outcome   | resting or armed, read from the button                                                                                              |
| default      | outcome   | prevented or kept                                                                                                                   |
| reaches      | outcome   | whether the key reaches the listeners after the gate: yes or no                                                                     |
| window       | outcome   | whether a timer disarms the button: elapses or stays                                                                                |
| leaves       | outcome   | the label after the teardown: resting or armed                                                                                      |
| press        | outcome   | whether the press that ran the handler reaches the page: acts or held                                                               |
| armed-paint  | outcome   | class change on arm: `traded`, `added`, or `untouched`                                                                              |
| after-paint  | outcome   | class state after disarm or teardown: `resting`, `page`, or `untouched`                                                             |
| output-armed | outcome   | output text on arm: `sentence` or `untouched`                                                                                       |
| tone-armed   | outcome   | `data-vn-tone` value on arm: `warning` or `untouched`                                                                               |
| output-after | outcome   | output text after disarm or teardown: `resting`, `page`, or `untouched`                                                             |
| tone-after   | outcome   | `data-vn-tone` value after disarm or teardown: `resting`, `page`, or `untouched`                                                    |
| closes       | outcome   | whether the surface closes on a non-host route: `yes` or `no`                                                                       |
| host-after   | outcome   | guarded host state after a non-host close request: `armed`, `resting`, or `destroyed`                                               |
| press-closes | outcome   | whether the surface closes on a guarded host press: `yes` or `no`                                                                   |
| press-host   | outcome   | guarded host state after a guarded host press: `armed` or `resting`                                                                 |
| held         | condition | what the output held at rest: `elements`                                                                                            |
| page-write   | condition | what the page wrote to the output while armed: `nothing`, `text`, or `nodes`                                                        |
| nodes-armed  | outcome   | output content on arm: `sentence`                                                                                                   |
| nodes-after  | outcome   | output content after disarm or teardown: `same-nodes`, `page-text`, or `page-nodes`                                                 |
| proof        | outcome   | the title of the test case                                                                                                          |

## Lifecycle transitions

| id         | from          | event                     | disabled | verdict            | to        | why                                                                       | state | today |
| ---------- | ------------- | ------------------------- | -------- | ------------------ | --------- | ------------------------------------------------------------------------- | ----- | ----- |
| confirm-1  | resting       | press \| run              | false    | accepts            | armed     | A press arms a resting button, whatever its place in a click run.         | holds |       |
| confirm-2  | resting       | press \| run              |          | declines \| throws | resting   | A press the when option does not accept arms nothing.                     | holds |       |
| confirm-3  | resting       | press \| run \| repeat    | true     |                    | resting   | A disabled button passes every press untouched.                           | holds |       |
| confirm-4  | resting       | escape \| leave \| elapse |          |                    | resting   | A resting button has nothing to disarm.                                   | holds |       |
| confirm-5  | armed         | press                     | false    |                    | resting   | The second press disarms the button, whatever the when option answers.    | holds |       |
| confirm-6  | armed         | run                       |          |                    | armed     | A press inside a click run confirms nothing.                              | holds |       |
| confirm-7  | armed         | press \| escape \| repeat | true     |                    | armed     | A disabled button passes every event untouched and keeps its armed label. | holds |       |
| confirm-8  | armed         | escape                    | false    |                    | resting   | Escape disarms the button.                                                | holds |       |
| confirm-9  | armed         | leave \| elapse           |          |                    | resting   | Focus leaving and the end of the window disarm the button.                | holds |       |
| confirm-10 | not destroyed | destroy                   |          |                    | destroyed | Teardown ends every live state.                                           | holds |       |
| confirm-11 | destroyed     |                           |          |                    | destroyed | A destroyed gate answers nothing.                                         | holds |       |
| confirm-27 | resting       | repeat                    | false    |                    | resting   | A repeat of a held Enter arms nothing.                                    | holds |       |
| confirm-28 | armed         | repeat                    | false    |                    | armed     | A repeat confirms nothing, so a held Enter never confirms its own arming. | holds |       |

## Presses

| id         | from    | event        | disabled | verdict           | page | native    | why                                                                 | state | today |
| ---------- | ------- | ------------ | -------- | ----------------- | ---- | --------- | ------------------------------------------------------------------- | ----- | ----- |
| confirm-12 |         |              | true     |                   | acts | kept      | A disabled button passes every press untouched.                     | holds |       |
| confirm-13 | resting | press \| run | false    | accepts \| throws | held | prevented | The arming press and a press whose when option throws are held.     | holds |       |
| confirm-14 | resting | press \| run | false    | declines          | acts | kept      | A press the when option declines acts at once.                      | holds |       |
| confirm-15 | armed   | press        | false    |                   | acts | kept      | The second press reaches the page after the resting label returns.  | holds |       |
| confirm-16 | armed   | run          | false    |                   | held | prevented | A press inside a click run stays held, so a double click acts once. | holds |       |
| confirm-29 |         | repeat       | false    |                   | held | prevented | A repeat of a held Enter is held, whatever the when option answers. | holds |       |

## Escape

| id         | from    | disabled | guard                | label   | default   | reaches | why                                                    | state | today |
| ---------- | ------- | -------- | -------------------- | ------- | --------- | ------- | ------------------------------------------------------ | ----- | ----- |
| confirm-17 | armed   | false    | nothing              | resting | prevented | no      | Escape disarms the button and stops there.             | holds |       |
| confirm-18 | armed   | false    | composing            | armed   | kept      | yes     | Escape belongs to the composition.                     | holds |       |
| confirm-19 | armed   | true     | nothing \| composing | armed   | kept      | yes     | A disabled button passes the key untouched.            | holds |       |
| confirm-20 | armed   |          | prevented            | armed   | prevented | yes     | A key another listener prevented disarms nothing.      | holds |       |
| confirm-21 | resting |          | nothing \| composing | resting | kept      | yes     | A resting button leaves Escape to the page.            | holds |       |
| confirm-22 | resting |          | prevented            | resting | prevented | yes     | A key another listener prevented passes as it arrived. | holds |       |

## Window

| id         | duration                 | window  | why                                                                    | state | today |
| ---------- | ------------------------ | ------- | ---------------------------------------------------------------------- | ----- | ----- |
| confirm-23 | positive                 | elapses | The button disarms when its duration ends.                             | holds |       |
| confirm-24 | zero \| infinite \| huge | stays   | A duration with no end in reach keeps the button armed for its person. | holds |       |

## Destroy inside a handler

| id         | during                  | leaves  | press | why                                                                             | state | today |
| ---------- | ----------------------- | ------- | ----- | ------------------------------------------------------------------------------- | ----- | ----- |
| confirm-25 | when \| describe \| arm | resting | held  | A gate destroyed while it arms leaves the resting label and holds the press.    | holds |       |
| confirm-26 | disarm                  | resting | acts  | A gate destroyed by the confirming press has already passed that press through. | holds |       |

## Kept paint

| id         | kept             | variant                                           | edited | ending                                        | armed-paint | after-paint | why                                                                                         | state | today |
| ---------- | ---------------- | ------------------------------------------------- | ------ | --------------------------------------------- | ----------- | ----------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| confirm-30 | off              |                                                   |        |                                               | untouched   | untouched   | Without kept, the host keeps its classes on arm and disarm.                                 | holds |       |
| confirm-31 | option \| markup | danger \| bare                                    |        |                                               | untouched   | untouched   | A host already in btn-danger or without btn needs no class trade.                           | holds |       |
| confirm-32 | option \| markup | fill \| outline \| body \| link \| outline-danger | false  | press \| elapse \| leave \| escape \| destroy | traded      | resting     | A known variant trades for btn-danger while armed and returns on every disarm and teardown. | holds |       |
| confirm-33 | option \| markup | plain \| unknown                                  | false  | press \| elapse \| leave \| escape \| destroy | added       | resting     | A btn with no known variant adds btn-danger beside any page class and drops it on disarm.   | holds |       |
| confirm-34 | option \| markup | fill \| outline \| body \| link \| outline-danger | true   | press \| elapse \| leave \| escape \| destroy | traded      | page        | A class the page changed while armed stays untouched on disarm.                             | holds |       |
| confirm-35 | option \| markup | plain \| unknown                                  | true   | press \| elapse \| leave \| escape \| destroy | added       | page        | A btn-danger the page replaced while armed stays untouched on disarm.                       | holds |       |

## Kept output

| id         | kept             | output                         | toned            | wording                   | written | ending                                        | output-armed | tone-armed | output-after | tone-after | why                                                                                                           | state | today |
| ---------- | ---------------- | ------------------------------ | ---------------- | ------------------------- | ------- | --------------------------------------------- | ------------ | ---------- | ------------ | ---------- | ------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| confirm-36 | off              |                                |                  |                           |         |                                               | untouched    | untouched  | untouched    | untouched  | Without kept, Confirm writes no output and no tone.                                                           | holds |       |
| confirm-37 | option \| markup | absent                         |                  |                           |         |                                               | untouched    | untouched  | untouched    | untouched  | With no matching output, Confirm writes no output and no tone.                                                | holds |       |
| confirm-38 | option \| markup | one \| several \| shared-click |                  | absent \| empty \| throws |         |                                               | untouched    | untouched  | untouched    | untouched  | Without a non-empty sentence from describe, Confirm leaves every output and tone untouched.                   | holds |       |
| confirm-39 | option \| markup | one \| several \| shared-click | off              | sentence                  | false   | press \| elapse \| leave \| escape \| destroy | sentence     | untouched  | resting      | untouched  | Under kept, Confirm writes describe to each output, shared click included, and restores it before press acts. | holds |       |
| confirm-40 | option \| markup | one \| several \| shared-click | off              | sentence                  | true    | press \| elapse \| leave \| escape \| destroy | sentence     | untouched  | page         | untouched  | A page write to the output while armed survives disarm.                                                       | holds |       |
| confirm-41 | option \| markup | one \| several \| shared-click | ancestor \| self | sentence                  | false   | press \| elapse \| leave \| escape \| destroy | sentence     | warning    | resting      | resting    | Under kept, Confirm sets data-vn-tone to warning on the nearest toned ancestor-or-self and restores it.       | holds |       |
| confirm-42 | option \| markup | one \| several \| shared-click | ancestor \| self | sentence                  | true    | press \| elapse \| leave \| escape \| destroy | sentence     | warning    | page         | page       | Page writes to the output text or tone while armed survive disarm.                                            | holds |       |

## Kept output nodes

| id         | held     | output         | page-write | ending                                        | nodes-armed | nodes-after | proof                                                                                                | why                                                                                                                | state | today |
| ---------- | -------- | -------------- | ---------- | --------------------------------------------- | ----------- | ----------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| confirm-66 | elements | one \| several | nothing    | press \| elapse \| leave \| escape \| destroy | sentence    | same-nodes  | restores kept output child nodes, order, and listeners in one write across every disarm and teardown | Arming swaps the child nodes for the sentence, and every disarm or teardown puts the same nodes back in one write. | holds |       |
| confirm-67 | elements | one \| several | text       | press \| elapse \| leave \| escape \| destroy | sentence    | page-text   | keeps page text written into a kept output holding elements while armed                              | Plain text written by the page while armed stays after disarm instead of restoring the earlier elements.           | holds |       |
| confirm-68 | elements | one \| several | nodes      | press \| elapse \| leave \| escape \| destroy | sentence    | page-nodes  | keeps page nodes written into a kept output while armed                                              | Replacement nodes written by the page while armed stay after disarm instead of restoring earlier nodes.            | holds |       |
| confirm-69 | elements | shared-click   | nothing    | press \| elapse \| leave \| escape \| destroy | sentence    | same-nodes  | passes resting output nodes to a second kept host arming over the same output                        | A second kept host taking over an armed output inherits the earlier resting nodes and puts them back on disarm.    | holds |       |
| confirm-70 | elements | shared-click   | text       | press \| elapse \| leave \| escape \| destroy | sentence    | page-text   | passes resting output nodes to a second kept host arming over the same output                        | Plain text written while the first host was armed becomes the resting content the second host restores.            | holds |       |
| confirm-71 | elements | shared-click   | nodes      | press \| elapse \| leave \| escape \| destroy | sentence    | page-nodes  | passes resting output nodes to a second kept host arming over the same output                        | Replacement nodes written while the first host was armed become the resting nodes the second host restores.        | holds |       |

## Guarded close

| id         | guarded          | surface                                 | route                               | host                                   | verdict           | closes | host-after | why                                                                                         | state | today |
| ---------- | ---------------- | --------------------------------------- | ----------------------------------- | -------------------------------------- | ----------------- | ------ | ---------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| confirm-43 |                  | nested-modal                            |                                     | resting \| disabled \| inert \| hidden |                   | yes    | resting    | A hide event bubbling from a nested modal closes it and leaves the outer host resting.      | holds |       |
| confirm-44 |                  | nested-modal                            |                                     | armed                                  |                   | yes    | armed      | A hide event bubbling from a nested modal leaves an armed outer host armed.                 | holds |       |
| confirm-45 |                  | nested-modal                            |                                     | destroyed                              |                   | yes    | destroyed  | A nested modal closes freely after the outer host ends.                                     | holds |       |
| confirm-46 |                  | responsive-inline                       | resize                              | resting \| disabled \| inert \| hidden |                   | yes    | resting    | Widening a responsive offcanvas past its breakpoint clears its drawer state without arming. | holds |       |
| confirm-47 |                  | responsive-inline                       | resize                              | destroyed                              |                   | yes    | destroyed  | Teardown leaves a responsive offcanvas resize alone.                                        | holds |       |
| confirm-48 |                  | modal \| offcanvas \| responsive-drawer | static-backdrop                     | resting \| disabled \| inert \| hidden |                   | no     | resting    | A static backdrop emits no hide event and never reaches the guard.                          | holds |       |
| confirm-49 |                  | modal \| offcanvas \| responsive-drawer | static-backdrop                     | armed                                  |                   | no     | armed      | A static backdrop emits no hide event and leaves an armed host alone.                       | holds |       |
| confirm-50 |                  | modal \| offcanvas \| responsive-drawer | static-backdrop                     | destroyed                              |                   | no     | destroyed  | A static backdrop emits no hide event after teardown.                                       | holds |       |
| confirm-51 | off              | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | resting \| disabled \| inert \| hidden |                   | yes    | resting    | Without guarded, every other close route closes the surface at once.                        | holds |       |
| confirm-52 | off              | modal \| offcanvas \| responsive-drawer | backdrop \| other \| hide           | armed                                  |                   | yes    | armed      | Without guarded, another close route closes the surface without guarding it.                | holds |       |
| confirm-53 |                  | modal \| offcanvas \| responsive-drawer | escape                              | armed                                  |                   | no     | resting    | Escape on an armed host disarms it and stops before the surface.                            | holds |       |
| confirm-54 |                  | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | destroyed                              |                   | yes    | destroyed  | Teardown releases the surface guard.                                                        | holds |       |
| confirm-55 | option \| markup | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | disabled \| inert \| hidden            |                   | yes    | resting    | A disabled, inert, or hidden guarded host never holds a person in the surface.              | holds |       |
| confirm-56 | option \| markup | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | resting                                | accepts           | no     | armed      | While when admits, another close route is refused and arms the guarded host.                | holds |       |
| confirm-57 | option \| markup | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | resting                                | declines          | yes    | resting    | When the when option declines, every close route passes.                                    | holds |       |
| confirm-58 | option \| markup | modal \| offcanvas \| responsive-drawer | escape \| backdrop \| other \| hide | resting                                | throws            | no     | resting    | A when option that throws refuses the close without arming the host.                        | holds |       |
| confirm-59 | option \| markup | modal \| offcanvas \| responsive-drawer | backdrop \| other \| hide           | armed                                  | accepts \| throws | no     | armed      | While the host is armed and when admits or throws, another close route is refused.          | holds |       |
| confirm-60 | option \| markup | modal \| offcanvas \| responsive-drawer | backdrop \| other \| hide           | armed                                  | declines          | yes    | armed      | When the when option declines while armed, another close route passes.                      | holds |       |

## Guarded host press

| id         | from    | surface            | press-kind                               | peers      | verdict                       | press-closes | press-host | why                                                                                          | state | today |
| ---------- | ------- | ------------------ | ---------------------------------------- | ---------- | ----------------------------- | ------------ | ---------- | -------------------------------------------------------------------------------------------- | ----- | ----- |
| confirm-61 | resting | modal \| offcanvas | click \| script \| enter \| space \| run | one \| two | accepts                       | no           | armed      | First press on a guarded host arms it and holds the close back.                              | holds |       |
| confirm-62 | resting | modal \| offcanvas | click \| script \| enter \| space \| run | one \| two | declines                      | yes          | resting    | When the when option declines, the host press closes the surface at once.                    | holds |       |
| confirm-63 | resting | modal \| offcanvas | click \| script \| enter \| space \| run | one \| two | throws                        | no           | resting    | A when option that throws holds the host press back and keeps the surface open.              | holds |       |
| confirm-64 | armed   | modal \| offcanvas | click \| script \| enter \| space        | one \| two | accepts \| declines \| throws | yes          | resting    | An armed press of a guarded host disarms it and closes the surface even beside a second one. | holds |       |
| confirm-65 | armed   | modal \| offcanvas | run                                      | one \| two | accepts \| declines \| throws | no           | armed      | A double click on an armed guarded host stays held back and keeps the surface open.          | holds |       |
