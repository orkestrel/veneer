# Copier

Which clipboard type `VeneerCopier` writes beside the plain text, which plain text it writes, and what it does after the browser refuses the type.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column  | part      | from                                                                                                                                     |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| markup  | condition | the host's `data-vn-copier-format`: absent, known, or unknown                                                                            |
| option  | condition | whether the instance passes a `format` option: absent or given                                                                           |
| format  | condition | the format the copier resolves: plain without one, html, png, or svg                                                                     |
| host    | condition | what is copied: a table, a field, a section, which the sanitizer removes, an image, a blank image that did not load, or a vector drawing |
| reports | condition | whether `ClipboardItem.supports` reports the type                                                                                        |
| item    | condition | whether the browser takes the clipboard item: granted or refused                                                                         |
| moment  | condition | what stands when the browser refuses the item: newest, superseded by a later copy, or destroyed                                          |
| source  | outcome   | where the format comes from: nothing, markup, or option                                                                                  |
| beside  | outcome   | the format that reaches the clipboard beside the plain text: nothing, html, png, or svg                                                  |
| text    | outcome   | the plain text: the value of a field, the rendered text, the alternative text of a picture, or the trimmed text content                  |
| plain   | outcome   | whether the refusal is followed by a write of the plain text alone: written or unwritten                                                 |
| answer  | outcome   | what the result event says: copied, failed, or nothing without an event                                                                  |

## Option sources

| id       | markup            | option | source  | why                                                         | state | today |
| -------- | ----------------- | ------ | ------- | ----------------------------------------------------------- | ----- | ----- |
| copier-1 |                   | given  | option  | The instance option is the last source.                     | holds |       |
| copier-2 | known             | absent | markup  | The host's attribute names the format where no option does. | holds |       |
| copier-3 | absent \| unknown | absent | nothing | Without a known format the copier writes plain text alone.  | holds |       |

## Written formats

| id        | format    | host                  | reports | item    | beside  | why                                                                               | state | today |
| --------- | --------- | --------------------- | ------- | ------- | ------- | --------------------------------------------------------------------------------- | ----- | ----- |
| copier-4  | plain     |                       |         |         | nothing | A copier without a format writes the plain text alone.                            | holds |       |
| copier-5  | html      | none field \| section | true    | granted | html    | The sanitized markup of the host stands beside its text.                          | holds |       |
| copier-6  | html      | field \| section      |         |         | nothing | A field holds no markup, and a host that the sanitizer removes leaves none.       | holds |       |
| copier-7  | png       | image                 | true    | granted | png     | The picture of the host stands beside its alternative text.                       | holds |       |
| copier-8  | png       | not image             |         |         | nothing | A host without a loaded `img` has no picture to draw.                             | holds |       |
| copier-9  | svg       | vector                | true    | granted | svg     | The inline `svg` of the host stands beside its alternative text.                  | holds |       |
| copier-10 | svg       | not vector            |         |         | nothing | A host without an inline `svg` has no drawing to write.                           | holds |       |
| copier-11 | not plain |                       | false   |         | nothing | A type that the browser does not report is never tried.                           | holds |       |
| copier-12 | not plain |                       | true    | refused | nothing | A refused item leaves the plain text, which a second write puts on the clipboard. | holds |       |

## Plain text

| id        | format | host                               | text        | why                                                                               | state | today |
| --------- | ------ | ---------------------------------- | ----------- | --------------------------------------------------------------------------------- | ----- | ----- |
| copier-13 |        | field                              | value       | A field supplies its value unchanged.                                             | holds |       |
| copier-14 | html   | not field                          | rendered    | Rendered text parts the cells of a table with tabs and its rows with line breaks. | holds |       |
| copier-15 | png    | image \| blank                     | alternative | The alternative text of the `img` stands for the picture.                         | holds |       |
| copier-16 | svg    | vector                             | alternative | The label of the `svg` stands for the drawing.                                    | holds |       |
| copier-17 | plain  | not field                          | trimmed     | Without a format the text content is trimmed, whatever the host holds.            | holds |       |
| copier-18 | png    | table \| section \| vector         | trimmed     | A host without an `img` supplies its text content.                                | holds |       |
| copier-19 | svg    | table \| section \| image \| blank | trimmed     | A host without an inline `svg` supplies its text content.                         | holds |       |

## Refused items

| id        | moment     | plain     | answer  | why                                                                              | state | today |
| --------- | ---------- | --------- | ------- | -------------------------------------------------------------------------------- | ----- | ----- |
| copier-20 | newest     | written   | copied  | The plain text reaches the clipboard, and the result names no format.            | holds |       |
| copier-21 | superseded | unwritten | failed  | A second write would replace the later copy, so the attempt reports the refusal. | holds |       |
| copier-22 | destroyed  | unwritten | nothing | Teardown starts no write and ends every pending result.                          | holds |       |
