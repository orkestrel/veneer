# Vue

What a render of Vue leaves of the state, the nodes, and the values that an engine wrote, for each binding a template can put on a node of the engine.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- The `shows whose write a render leaves as vue.md rules: $kind, $binding, $change, $path, $event` case in `tests/src/vue/helpers.test.ts` renders the binding of each row over a live engine, so it reads the erasure of each `refused` row.

## Axes

| column  | part      | from                                                                                                                                                                    |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kind    | condition | what the engine writes: state on its nodes, rendered children, an editable region, a borrowed document, the place of a mover's nodes, or nothing on the root of a scope |
| binding | condition | what the template binds on that node: the named attribute, directive, text, list, or options, or absent                                                                 |
| change  | condition | what the render does to the bound value: same, changed, or emptied                                                                                                      |
| path    | condition | the comparison of Vue: full in a render function, or block in a compiled template, which skips each part with no binding                                                |
| event   | condition | whether the page prevents the event before the engine moves or removes a node: prevented or default                                                                     |
| shows   | outcome   | whose write the page shows after the render: both, engine, or vue                                                                                                       |
| rule    | outcome   | whether a template can carry the binding: allowed, or refused where one write erases the other                                                                          |

## State of the engine

| id     | kind  | binding                         | change          | path  | shows | rule    | why                                                                          | state | today |
| ------ | ----- | ------------------------------- | --------------- | ----- | ----- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| vue-1  | state | static class                    |                 |       | both  | allowed | Vue writes a static class one time.                                          | holds |       |
| vue-2  | state | bound class                     | same            |       | both  | allowed | Vue compares the class text and writes nothing where it is the same.         | holds |       |
| vue-3  | state | bound class                     | changed         |       | vue   | refused | A changed class replaces the whole attribute, `show` included.               | holds |       |
| vue-4  | state | class of a wrapper              |                 |       | both  | allowed | The engine writes nothing on a wrapper, so it carries the conditional look.  | holds |       |
| vue-5  | state | style object                    | same \| changed |       | both  | allowed | Vue writes only the properties that the object names.                        | holds |       |
| vue-6  | state | style object \| style text      | emptied         |       | vue   | refused | An empty binding removes the whole attribute.                                | holds |       |
| vue-7  | state | style text                      | same            |       | both  | allowed | Vue compares the style text and writes nothing where it is the same.         | holds |       |
| vue-8  | state | style text                      | changed         |       | vue   | refused | A changed style text replaces every declaration.                             | holds |       |
| vue-9  | state | v-show                          | changed         |       | vue   | refused | The directive owns `display`, which the engine writes too.                   | holds |       |
| vue-10 | state | attribute                       | same            |       | both  | allowed | Vue writes an attribute only where its bound value changes.                  | holds |       |
| vue-11 | state | attribute                       | changed         |       | vue   | refused | A changed attribute replaces the value of the engine.                        | holds |       |
| vue-12 | state | static value                    |                 | full  | vue   | refused | A render function writes each `value` at every render.                       | holds |       |
| vue-13 | state | static value                    |                 | block | both  | allowed | A compiled template skips a static `value`.                                  | holds |       |
| vue-14 | state | bound value                     |                 |       | vue   | refused | Vue writes a bound `value` at every render, changed or not.                  | holds |       |
| vue-25 | state | v-model                         | changed         |       | vue   | refused | The directive overwrites the value that the engine wrote on the control.     | holds |       |
| vue-28 | state | Teleport                        | changed         |       | vue   | refused | Moving the host alone leaves sibling outputs or backdrops in the old target. | holds |       |
| vue-29 | state | Teleport of a wrapper           | changed         |       | both  | allowed | Moving the enclosing element carries the host and its siblings together.     | holds |       |
| vue-30 | state | Transition                      | changed         |       | vue   | refused | The transition writes classes and keeps the element while the engine ended.  | holds |       |
| vue-31 | state | v-memo                          | same            |       | both  | allowed | An unchanged memo skips the patch and leaves every engine write.             | holds |       |
| vue-32 | state | v-memo                          | changed         |       | vue   | refused | A changed memo patches the node and applies its inner binding.               | holds |       |
| vue-33 | state | unowned attribute               | changed         |       | both  | allowed | Vue writes only the attribute it binds and leaves every engine attribute.    | holds |       |
| vue-34 | state | fallthrough beside static value | same            | block | vue   | refused | Fallthrough forces a full prop patch, so Vue rewrites the static `value`.    | holds |       |

## Children of the engine

| id     | kind                 | binding        | change  | shows | rule    | why                                                                              | state | today |
| ------ | -------------------- | -------------- | ------- | ----- | ------- | -------------------------------------------------------------------------------- | ----- | ----- |
| vue-15 | rendered \| editable | absent         |         | both  | allowed | Vue counts no child of an element that its template leaves empty.                | holds |       |
| vue-16 | rendered \| editable | text \| v-html | changed | vue   | refused | A changed text or markup replaces every child of the element.                    | holds |       |
| vue-17 | rendered             | options        | changed | both  | allowed | Vue owns the options of the select, and the combobox renders its list from them. | holds |       |

## Borrowed documents

| id     | kind     | binding              | change  | shows  | rule    | why                                                                     | state | today |
| ------ | -------- | -------------------- | ------- | ------ | ------- | ----------------------------------------------------------------------- | ----- | ----- |
| vue-18 | borrowed | absent               |         | both   | allowed | The document alone writes the value of its control.                     | holds |       |
| vue-19 | borrowed | bound value          | changed | engine | refused | The document writes its own value over the one that Vue bound.          | holds |       |
| vue-23 | borrowed | v-model              | changed | engine | refused | Vue writes the control with no event, so the engine keeps its old view. | holds |       |
| vue-24 | borrowed | v-model with refresh | changed | both   | allowed | A refresh in the next tick makes the engine reread the control.         | holds |       |

## Nodes that an engine moves

| id     | kind  | binding                                            | change  | event     | shows  | rule    | why                                                                                                | state | today |
| ------ | ----- | -------------------------------------------------- | ------- | --------- | ------ | ------- | -------------------------------------------------------------------------------------------------- | ----- | ----- |
| vue-20 | mover | list \| v-if                                       |         | prevented | both   | allowed | A prevented event leaves the move or the removal to the state, which Vue renders.                  | holds |       |
| vue-21 | mover | list \| v-if                                       |         | default   | engine | refused | Vue still counts the node in its old place, so a later node lands wrong or the browser refuses it. | holds |       |
| vue-26 | mover | table row append \| table row remove \| table cell | changed |           | both   | allowed | The table reconciles appended, removed, and edited rows into its document.                         | holds |       |
| vue-27 | mover | table row insert \| table row reorder              | changed |           | engine | refused | The table appends new rows at the end and keeps the prior store order.                             | holds |       |

## Root of a scope

| id     | kind  | binding | shows | rule    | why                                 | state | today |
| ------ | ----- | ------- | ----- | ------- | ----------------------------------- | ----- | ----- |
| vue-22 | scope |         | both  | allowed | A scope writes nothing on its root. | holds |       |
