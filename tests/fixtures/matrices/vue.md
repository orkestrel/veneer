# Vue

What a render of Vue leaves of the state, the nodes, and the values that an engine wrote, for each binding a template can put on a node of the engine.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.
- The `shows whose write a render leaves as vue.md rules: $kind, $binding, $change, $path, $event` case in `tests/src/vue/helpers.test.ts` renders the binding of each row over a live engine, so it reads the erasure of each `refused` row.

## Axes

| column  | part      | from                                                                                                                                                                                        |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kind    | condition | what the engine writes: state on its nodes, rendered children, an editable region, a borrowed document, a borrowed hidden control, the place of a mover's nodes, or nothing on a scope root |
| binding | condition | what the template binds on that node: the named attribute, directive, text, list, or options, or absent                                                                                     |
| change  | condition | what the render does to the bound value: same, changed, or emptied                                                                                                                          |
| path    | condition | the comparison of Vue: full in a render function, or block in a compiled template, which skips each part with no binding                                                                    |
| event   | condition | whether the page prevents the event before the engine moves or removes a node: prevented or default                                                                                         |
| shows   | outcome   | whose write the page shows after the render: both, engine, or vue                                                                                                                           |
| rule    | outcome   | whether a template can carry the binding: allowed, or refused where one write erases the other                                                                                              |

## State of the engine

| id     | kind  | binding                           | change          | path  | shows | rule    | why                                                                                                          | state | today |
| ------ | ----- | --------------------------------- | --------------- | ----- | ----- | ------- | ------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| vue-1  | state | static class                      |                 |       | both  | allowed | Vue writes a static class one time.                                                                          | holds |       |
| vue-2  | state | bound class                       | same            |       | both  | allowed | Vue compares the class text and writes nothing where it is the same.                                         | holds |       |
| vue-3  | state | bound class                       | changed         |       | vue   | refused | A changed class replaces the whole attribute, `show` included.                                               | holds |       |
| vue-4  | state | class of a wrapper                |                 |       | both  | allowed | The engine writes nothing on a wrapper, so it carries the conditional look.                                  | holds |       |
| vue-5  | state | style object                      | same \| changed |       | both  | allowed | Vue writes only the properties that the object names.                                                        | holds |       |
| vue-6  | state | style object \| style text        | emptied         |       | vue   | refused | An empty binding removes the whole attribute.                                                                | holds |       |
| vue-7  | state | style text                        | same            |       | both  | allowed | Vue compares the style text and writes nothing where it is the same.                                         | holds |       |
| vue-8  | state | style text                        | changed         |       | vue   | refused | A changed style text replaces every declaration.                                                             | holds |       |
| vue-9  | state | v-show                            | changed         |       | vue   | refused | The directive owns `display`, which the engine writes too.                                                   | holds |       |
| vue-10 | state | attribute                         | same            |       | both  | allowed | Vue writes an attribute only where its bound value changes.                                                  | holds |       |
| vue-11 | state | attribute                         | changed         |       | vue   | refused | A changed attribute replaces the value of the engine.                                                        | holds |       |
| vue-12 | state | static value                      |                 | full  | vue   | refused | A render function writes each `value` at every render.                                                       | holds |       |
| vue-13 | state | static value                      |                 | block | both  | allowed | A compiled template skips a static `value`.                                                                  | holds |       |
| vue-14 | state | bound value                       |                 |       | vue   | refused | Vue writes a bound `value` at every render, changed or not.                                                  | holds |       |
| vue-25 | state | v-model                           | changed         |       | vue   | refused | The directive overwrites the value that the engine wrote on the control.                                     | holds |       |
| vue-28 | state | Teleport                          | changed         |       | vue   | refused | Retired in favor of vue-35 and vue-36 because only a sibling-writing host loses its sibling on Teleport.     | out   |       |
| vue-29 | state | Teleport of a wrapper             | changed         |       | both  | allowed | Moving the enclosing element carries the host and its siblings together.                                     | holds |       |
| vue-30 | state | Transition                        | changed         |       | vue   | refused | The transition writes classes and keeps the element while the engine ended.                                  | holds |       |
| vue-31 | state | v-memo                            | same            |       | both  | allowed | An unchanged memo skips the patch and leaves every engine write.                                             | holds |       |
| vue-32 | state | v-memo                            | changed         |       | vue   | refused | Retired in favor of vue-38 and vue-39 because a changed memo keeps engine writes under an allowed binding.   | out   |       |
| vue-33 | state | unowned attribute                 | changed         |       | both  | allowed | Vue writes only the attribute it binds and leaves every engine attribute.                                    | holds |       |
| vue-34 | state | fallthrough beside static value   | same            | block | vue   | refused | Fallthrough forces a full prop patch, so Vue rewrites the static `value`.                                    | holds |       |
| vue-35 | state | Teleport of a sibling host        | changed         |       | vue   | refused | Moving a host that writes a sibling leaves its sibling output or backdrop in the old target.                 | holds |       |
| vue-36 | state | Teleport of a self-contained host | changed         |       | both  | allowed | Moving a host with no sibling keeps its engine state and any document body backdrop intact.                  | holds |       |
| vue-37 | state | cross-document Teleport           | changed         |       | vue   | refused | Moving an overlay host to another document leaves its body backdrop bound to the initial document.           | holds |       |
| vue-38 | state | v-memo with refused binding       | changed         |       | vue   | refused | A changed memo patches the node and applies its refused inner binding.                                       | holds |       |
| vue-39 | state | v-memo with allowed binding       | changed         |       | both  | allowed | A changed memo patches the node and leaves engine writes when its inner binding is allowed.                  | holds |       |
| vue-40 | state | v-once                            | same            |       | both  | allowed | Vue reuses the cached node and skips every later patch of it.                                                | holds |       |
| vue-44 | state | v-model                           | same            |       | vue   | refused | On a text or select control, v-model compares the live control against its value and overwrites on a render. | holds |       |
| vue-45 | state | checkbox v-model                  | same            |       | both  | allowed | A boolean checkbox v-model returns before touching `checked` when its bound value stays the same.            | holds |       |
| vue-46 | state | v-show                            | same            |       | both  | allowed | An unchanged true `v-show` returns before touching `display`.                                                | holds |       |
| vue-47 | state | false v-show beside style         | same            |       | vue   | refused | A false `v-show` marks the node hidden, so patching `:style` forces `display: none` over the engine.         | holds |       |
| vue-48 | state | bound class                       | emptied         |       | vue   | refused | An emptied class binding removes the attribute or resets it to the static part, erasing engine classes.      | holds |       |
| vue-49 | state | owned style object                | same \| changed |       | vue   | refused | Vue writes each property that the object names at every render, and clears each one that it drops.           | holds |       |
| vue-50 | state | boolean property                  | same            |       | both  | allowed | Vue skips a boolean DOM property when its bound value stays the same.                                        | holds |       |
| vue-51 | state | boolean property                  | changed         |       | vue   | refused | A changed boolean DOM property writes over the property of the engine.                                       | holds |       |

## Children of the engine

| id     | kind                 | binding        | change  | shows | rule    | why                                                                                         | state | today |
| ------ | -------------------- | -------------- | ------- | ----- | ------- | ------------------------------------------------------------------------------------------- | ----- | ----- |
| vue-15 | rendered \| editable | absent         |         | both  | allowed | Vue counts no child of an element that its template leaves empty.                           | holds |       |
| vue-16 | rendered \| editable | text \| v-html | changed | vue   | refused | A changed text or markup replaces every child of the element.                               | holds |       |
| vue-17 | rendered             | options        | changed | both  | allowed | Vue owns the options of the select, and the combobox renders its list from them.            | holds |       |
| vue-54 | rendered \| editable | text \| v-html | same    | both  | allowed | Vue compares the text or the markup with its last one, and writes neither where they match. | holds |       |

## Borrowed documents

| id     | kind     | binding              | change  | shows  | rule    | why                                                                                                | state | today |
| ------ | -------- | -------------------- | ------- | ------ | ------- | -------------------------------------------------------------------------------------------------- | ----- | ----- |
| vue-18 | borrowed | absent               |         | both   | allowed | The document alone writes the value of its control.                                                | holds |       |
| vue-19 | borrowed | bound value          | changed | vue    | refused | Vue writes the control with no event, and the form document takes that text at its next read.      | holds |       |
| vue-23 | borrowed | v-model              | changed | engine | refused | Retired in favor of vue-41 and vue-43 because borrowed forms and borrowed hidden controls diverge. | out   |       |
| vue-24 | borrowed | v-model with refresh | changed | both   | allowed | Retired in favor of vue-42 because refresh rereads a borrowed hidden control, not a form document. | out   |       |
| vue-41 | control  | v-model              | changed | engine | refused | Vue writes the hidden control with no event, so the engine keeps its old view.                     | holds |       |
| vue-42 | control  | v-model with refresh | changed | both   | allowed | A refresh in the next tick makes the engine reread the hidden control.                             | holds |       |
| vue-43 | borrowed | v-model              | changed | vue    | refused | Vue writes the control with no event, and the form document takes that text at its next read.      | holds |       |

## Nodes that an engine moves

| id     | kind  | binding                                                                                                                                                          | change  | event     | shows  | rule    | why                                                                                                       | state | today |
| ------ | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------- | ------ | ------- | --------------------------------------------------------------------------------------------------------- | ----- | ----- |
| vue-20 | mover | list \| v-if                                                                                                                                                     |         | prevented | both   | allowed | A prevented event leaves the move or the removal to the state, which Vue renders.                         | holds |       |
| vue-21 | mover | list \| v-if                                                                                                                                                     |         | default   | engine | refused | Vue still counts the node in its old place, so a later node lands wrong or the browser refuses it.        | holds |       |
| vue-26 | mover | table row append \| table row remove \| table cell                                                                                                               | changed |           | both   | allowed | The table reconciles appended, removed, and edited rows into its document.                                | holds |       |
| vue-27 | mover | table row insert \| table row reorder                                                                                                                            | changed |           | both   | allowed | The table places each inserted or moved row at the position it takes in the body.                         | holds |       |
| vue-55 | mover | table row append under a sort \| table row insert under a sort \| table row reorder under a sort \| table row remove under a sort \| table row cell under a sort | changed |           | both   | allowed | A sort in force orders the body after the change.                                                         | holds |       |
| vue-56 | mover | overflow item reorder \| overflow item insert \| overflow item remove \| overflow item class                                                                     | changed |           | both   | allowed | The overflow row seats each folded item in place and reconciles its classes.                              | holds |       |
| vue-52 | mover | TransitionGroup                                                                                                                                                  | changed | default   | engine | refused | Vue still counts a moved node in its old place under `TransitionGroup`.                                   | holds |       |
| vue-53 | mover | TransitionGroup                                                                                                                                                  | changed | prevented | vue    | refused | A leaving `TransitionGroup` child stays inside the host during its transition, where the engine reads it. | holds |       |

## Root of a scope

| id     | kind  | binding | shows | rule    | why                                 | state | today |
| ------ | ----- | ------- | ----- | ------- | ----------------------------------- | ----- | ----- |
| vue-22 | scope |         | both  | allowed | A scope writes nothing on its root. | holds |       |
