# Status

Where the status line of `VeneerDrag`, `VeneerTree`, and `VeneerTagger` stands after each sentence, and what it does to the element that follows its host.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                                                                                                                                   |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| engine   | condition | drag, tree, or tagger                                                                                                                                                                                                                  |
| parent   | condition | the box that holds two hosts of the engine and the element after them: block, vstack, row for a flex row, or table for two tables whose `tbody` is a `VeneerDrag` host                                                                 |
| sentence | condition | empty before the first sentence, seen after a move or an added chip, removed after a chip left, refusal after a refused step, spent after the next key on the refusing host, retried after the next key on the host the item stands in |
| line     | outcome   | shown where the box of the line is taller than 1 px, or hidden                                                                                                                                                                         |
| next     | outcome   | kept where each element after the two hosts stands at the place it has without the lines, or moved                                                                                                                                     |
| place    | outcome   | under where a shown line starts at the start edge of its own host, at most 8 px under it, inside a viewport of 320 px; away where it stands elsewhere                                                                                  |
| said     | outcome   | how many times the words of the sentence entered the line: nothing, once, or repeated                                                                                                                                                  |

## Lines

| id       | engine         | parent                          | sentence         | line   | next | place | said    | why                                                                     | state | today |
| -------- | -------------- | ------------------------------- | ---------------- | ------ | ---- | ----- | ------- | ----------------------------------------------------------------------- | ----- | ----- |
| status-1 |                | block \| vstack \| row \| table |                  |        | kept |       |         | The line stands out of flow, so it moves nothing.                       | holds |       |
| status-2 |                |                                 | empty            | hidden |      |       | nothing | A host at rest shows no line.                                           | holds |       |
| status-3 |                |                                 | seen \| removed  | hidden |      |       | once    | The eye has the change, so the line speaks only.                        | holds |       |
| status-4 | drag \| tagger |                                 | refusal          | shown  |      | under | once    | Nothing on the page shows a refusal, so its words stand under the host. | holds |       |
| status-5 | drag \| tagger |                                 | spent \| retried | hidden |      |       | once    | The next input hides the line and speaks nothing again.                 | holds |       |
| status-6 | tree           |                                 | refusal \| spent | hidden |      |       | nothing | `VeneerTree` words no refusal, so its line speaks and shows nothing.    | holds |       |
