# Intake

When `VeneerIntake` shows its file-drag hover, which picks, drops, and pastes it proposes and delivers, and which refusal leads its issue list.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                                                           |
| ----------- | --------- | -------------------------------------------------------------------------------------------------------------- |
| from        | condition | away, over, nested for a drag that also entered a child, or destroyed                                          |
| event       | condition | a drag step, a key, or a change outside the engine                                                             |
| receptive   | condition | whether the input is enabled and the host carries no `aria-disabled` of true                                   |
| door        | condition | picker, drop, or paste                                                                                         |
| fault       | condition | nothing, bare for files alone in an editable target, or the one reason to deliver no file that the batch meets |
| surplus     | condition | nothing, or the bound the batch passes: count for the option, multiple for an input without it                 |
| restriction | condition | open for no accept value, match, miss, or malformed                                                            |
| oversize    | condition | whether a file passes the size limit                                                                           |
| to          | outcome   | away, over, nested, or destroyed                                                                               |
| asked       | outcome   | whether `intake.vn.intake` is sent: yes or no                                                                  |
| answer      | outcome   | accepted through `accept.vn.intake`, refused through `refuse.vn.intake`, or nothing without both               |
| selection   | outcome   | whether the native input still holds the pick: cleared or kept                                                 |
| default     | outcome   | prevented or kept                                                                                              |
| leads       | outcome   | the reason of the first issue: count, unreadable, format, size, or nothing without an issue                    |
| batch       | outcome   | accepted or refused, always whole                                                                              |
| field       | condition | plain, or folder for an input that carries `webkitdirectory`                                                   |
| cargo       | condition | loose files, a folder, a deep one with a folder inside, a mixed drop, a hollow one, or a lost one              |
| bound       | condition | nothing, or the limit that the files pass: count or size                                                       |
| meanwhile   | condition | what happens while a folder is read: nothing, a second batch, an end, or a host shut at the drop               |
| ends        | outcome   | how a drop that can hold a folder ends: accepted, refused, or nothing without an event                         |
| cites       | outcome   | the reason of its first issue: count, disabled, unreadable, size, or nothing without an issue                  |
| reads       | outcome   | every for each file at every depth                                                                             |
| command     | condition | the command sent to the host: browse for `--browse`, or other                                                  |
| trigger     | condition | whether the command button is enabled or marked aria-disabled                                                  |
| input       | condition | enabled, disabled, fieldset, detached, or destroyed                                                            |
| chooser     | outcome   | opened when the input receives the click that opens its chooser, or nothing                                    |

## Hover transitions

| id        | from           | event                                       | receptive | to        | why                                                                            | state | today |
| --------- | -------------- | ------------------------------------------- | --------- | --------- | ------------------------------------------------------------------------------ | ----- | ----- |
| intake-1  | away           | enter \| move                               | true      | over      | A file drag that enters or moves over a receptive host shows the hover.        | holds |       |
| intake-2  | away           | enter \| move                               | false     | away      | A host that refuses the drop, as a receptive one does not, shows no hover.     | holds |       |
| intake-3  | over           | enter                                       | true      | nested    | A drag that enters a child keeps the hover through the leave that follows.     | holds |       |
| intake-4  | over           | move                                        | true      | over      | A move adds no entry.                                                          | holds |       |
| intake-5  | nested         | enter \| move                               | true      | nested    | A drag inside the host keeps the hover.                                        | holds |       |
| intake-6  | over           | enter \| move                               | false     | away      | A host that stops being receptive under the drag drops its hover.              | holds |       |
| intake-7  | nested         | enter \| move                               | false     | away      | A host that stops being receptive under the drag drops its hover.              | holds |       |
| intake-8  | over           | leave                                       |           | away      | The last leave ends the hover.                                                 | holds |       |
| intake-9  | nested         | leave                                       |           | over      | A leave of the child or the host keeps the hover for the other one.            | holds |       |
| intake-10 | over \| nested | exit                                        |           | away      | A leave toward an element outside the host ends the hover, whatever the count. | holds |       |
| intake-11 | over \| nested | drop \| inner \| escape \| blur \| exterior |           | away      | A drop, a drop in a child intake, Escape, and leaving the page end the hover.  | holds |       |
| intake-12 | over           | composing \| prevented                      |           | over      | Escape in a composition, or prevented by another listener, ends no hover.      | holds |       |
| intake-13 | nested         | composing \| prevented                      |           | nested    | Escape in a composition, or prevented by another listener, ends no hover.      | holds |       |
| intake-14 | away           | none enter \| move \| destroy               |           | away      | An ending event with no hover changes nothing.                                 | holds |       |
| intake-15 | not destroyed  | destroy                                     |           | destroyed | Teardown ends every live state.                                                | holds |       |
| intake-16 | destroyed      |                                             |           | destroyed | A destroyed intake answers no drag.                                            | holds |       |

## Admission

| id        | door          | fault                                                                      | asked | answer   | selection | default   | why                                                                                                                        | state | today |
| --------- | ------------- | -------------------------------------------------------------------------- | ----- | -------- | --------- | --------- | -------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| intake-17 |               | nothing                                                                    | yes   | accepted |           |           | A valid batch is proposed and then delivered.                                                                              | holds |       |
| intake-18 | drop \| paste | host                                                                       | no    | refused  |           |           | An aria-disabled host refuses a drop or paste with `disabled` and prevents its default.                                    | holds |       |
| intake-19 | picker        | host                                                                       | yes   | accepted |           |           | An aria-disabled host refuses drops and pastes alone.                                                                      | holds |       |
| intake-20 |               | detached                                                                   | no    | nothing  |           |           | A host outside the page takes no batch.                                                                                    | holds |       |
| intake-53 | drop \| paste | input \| fieldset                                                          | no    | refused  |           |           | A disabled input or fieldset refuses a drop or paste with `disabled` and prevents its default.                             | holds |       |
| intake-54 | picker        | input \| fieldset                                                          | no    | refused  |           |           | An open chooser that returns files to an input disabled meanwhile refuses them, so the person learns that nothing arrived. | holds |       |
| intake-21 |               | invalid                                                                    | no    | refused  |           |           | An invalid batch is refused before any proposal.                                                                           | holds |       |
| intake-22 |               | vetoed \| ended                                                            | yes   | nothing  |           |           | A veto, or a listener that disables the input, ends the proposal with no event.                                            | holds |       |
| intake-23 |               | busy \| destroyed \| empty \| text                                         | no    | nothing  |           |           | A batch inside a proposal, and one with no file, are ignored.                                                              | holds |       |
| intake-24 | picker        | none busy \| destroyed                                                     |       |          | cleared   |           | A consumed pick leaves the input empty, so the same file can be picked again.                                              | holds |       |
| intake-25 | picker        | busy \| destroyed                                                          |       |          | kept      |           | An ignored pick stays in the native input.                                                                                 | holds |       |
| intake-26 | drop          | none text \| destroyed                                                     |       |          |           | prevented | A file drop on the host never navigates the page, delivered or not.                                                        | holds |       |
| intake-27 | drop \| paste | text \| destroyed                                                          |       |          |           | kept      | A drop or paste without files, and any after teardown, stays with the browser.                                             | holds |       |
| intake-48 | paste         | field                                                                      | no    | nothing  |           | kept      | A paste carrying plain text into an editable target belongs to the field and leaves its default alone.                     | holds |       |
| intake-49 | paste         | bare                                                                       | yes   | accepted |           | prevented | A paste of files alone into an editable target is admitted and prevents its default.                                       | holds |       |
| intake-50 | paste         | prevented                                                                  | no    | nothing  |           | prevented | A paste that another listener already prevented is ignored.                                                                | holds |       |
| intake-51 | paste         | detached                                                                   |       |          |           | kept      | A detached host takes no paste and leaves its default alone.                                                               | holds |       |
| intake-52 | paste         | nothing \| host \| input \| fieldset \| invalid \| vetoed \| ended \| busy |       |          |           | prevented | A taken paste prevents its default, delivered, refused, or vetoed.                                                         | holds |       |

## Refusal order

| id        | surplus           | restriction   | oversize | leads   | batch    | why                                                                | state | today |
| --------- | ----------------- | ------------- | -------- | ------- | -------- | ------------------------------------------------------------------ | ----- | ----- |
| intake-28 | count \| multiple |               |          | count   | refused  | A surplus batch leads with its count, whatever each file meets.    | holds |       |
| intake-29 | nothing           | malformed     |          | format  | refused  | A malformed restriction refuses the batch before any file is read. | holds |       |
| intake-30 | nothing           | miss          |          | format  | refused  | A format miss leads an oversize file.                              | holds |       |
| intake-31 | nothing           | open \| match | true     | size    | refused  | An oversize file of an admitted format is refused for its size.    | holds |       |
| intake-32 | nothing           | open \| match | false    | nothing | accepted | A batch inside every bound is delivered whole.                     | holds |       |

## Dropped folders

| id        | door | field  | cargo                            | bound     | meanwhile                 | ends     | cites      | reads | why                                                                                                 | state | today |
| --------- | ---- | ------ | -------------------------------- | --------- | ------------------------- | -------- | ---------- | ----- | --------------------------------------------------------------------------------------------------- | ----- | ----- |
| intake-33 | drop | plain  | folder \| deep \| hollow \| lost |           |                           | refused  | unreadable |       | A field without `webkitdirectory` refuses a folder as an entry that it cannot read.                 | holds |       |
| intake-34 | drop | plain  | mixed                            | not count |                           | refused  | unreadable |       | A folder beside a loose file refuses the whole batch of a field that takes no folder.               | holds |       |
| intake-35 | drop | plain  | mixed                            | count     |                           | refused  | count      |       | A refused folder counts as one entry, so a surplus batch leads with its count.                      | holds |       |
| intake-36 |      | folder | files                            | nothing   |                           | accepted | nothing    | every | A folder field takes every file it is handed, with or without `multiple`.                           | holds |       |
| intake-37 | drop | folder | folder \| deep \| mixed          | nothing   | nothing \| batch          | accepted | nothing    | every | The files of a dropped folder are read to every depth and delivered in one batch.                   | holds |       |
| intake-38 |      | folder | files \| folder \| deep \| mixed | count     |                           | refused  | count      |       | The count limit applies to the files that are read, not to the entries that are dropped.            | holds |       |
| intake-39 |      | folder | files \| folder \| deep \| mixed | size      |                           | refused  | size       |       | The size limit applies to each file that is read.                                                   | holds |       |
| intake-40 | drop | folder | hollow                           |           |                           | refused  | unreadable |       | A folder that holds no file is refused, as a file drop without a readable file is.                  | holds |       |
| intake-41 | drop | folder | lost                             |           |                           | refused  | unreadable |       | A folder that the browser cannot list refuses the batch.                                            | holds |       |
| intake-42 | drop | folder | folder \| deep \| mixed          | nothing   | detached \| destroyed     | nothing  | nothing    |       | A host detached or destroyed while a folder is read receives none and reports nothing.              | holds |       |
| intake-55 | drop | folder | folder \| deep \| mixed          | nothing   | input \| fieldset \| host | refused  | disabled   |       | A field turned off while a folder is read stops reading and refuses with `disabled`.                | holds |       |
| intake-43 | drop | folder | folder \| deep \| mixed          | nothing   | shut                      | refused  | disabled   |       | A host shut at the drop refuses with `disabled` and reads no folder, even if re-enabled afterwards. | holds |       |

## Browse command

| id        | command | trigger       | input                                         | chooser | why                                                                   | state | today |
| --------- | ------- | ------------- | --------------------------------------------- | ------- | --------------------------------------------------------------------- | ----- | ----- |
| intake-44 | browse  | enabled       | enabled                                       | opened  | An enabled browse command button opens the file chooser of the input. | holds |       |
| intake-45 | browse  | enabled       | disabled \| fieldset \| detached \| destroyed | nothing | A disabled, detached, or destroyed intake opens nothing.              | holds |       |
| intake-46 | browse  | aria-disabled |                                               | nothing | A command button marked aria-disabled opens nothing.                  | holds |       |
| intake-47 | other   |               |                                               | nothing | Another command on the host opens nothing.                            | holds |       |
