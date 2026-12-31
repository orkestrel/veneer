# Progress

How a progress bar, stacked progress segment, or progress label sizes itself from `data-vn-share` and transitions by `--vn-progress-transition` (`inline-size 0.6s ease` by default, `none` to stop, or a custom glide) across full and reduced motion.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                                                                                     |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| host   | condition | `bar` (`.progress-bar`), `stacked` (`.progress-stacked > .progress`), `label` (`.progress-label`), or `plain` (standalone `.progress`)                                                   |
| share  | condition | `number` (numeric `data-vn-share`), `empty` (`data-vn-share=""`), `invalid` (non-numeric), or `absent`                                                                                   |
| motion | condition | `full` (`prefers-reduced-motion: no-preference`) or `reduced` (`prefers-reduced-motion: reduce`)                                                                                         |
| token  | condition | `default` (unset `--vn-progress-transition`), `off` (`--vn-progress-transition: none`), or `custom` (`--vn-progress-transition: inline-size 0.2s linear`)                                |
| size   | outcome   | computed `inline-size`: `share` (`data-vn-share` percent), `zero` (`0%` fallback), or `bootstrap` (left untouched)                                                                       |
| glide  | outcome   | computed transition: `inline-size` (`inline-size 0.6s ease`), `custom` (`inline-size 0.2s linear`), `stopped` (`none` under reduced motion or `none` token), or `bootstrap` (left alone) |

## Share

| id          | host                    | share            | motion  | token   | size      | glide       | why                                                                                                                                                                  | state | today |
| ----------- | ----------------------- | ---------------- | ------- | ------- | --------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| progress-1  | bar \| stacked \| label | number           | full    | default | share     | inline-size | A bar, stacked segment, or label with a numeric share takes that percent of inline-size and transitions by the default `--vn-progress-transition` under full motion. | holds |       |
| progress-2  | bar \| stacked \| label | number           | reduced |         | share     | stopped     | Under reduced motion a bar, stacked segment, or label takes its share with no transition.                                                                            | holds |       |
| progress-3  | bar \| stacked \| label | empty \| invalid | full    | default | zero      | inline-size | An empty or non-numeric share falls back to zero percent and transitions by the default `--vn-progress-transition` under full motion.                                | holds |       |
| progress-4  | bar \| stacked \| label | empty \| invalid | reduced |         | zero      | stopped     | Under reduced motion an empty or non-numeric share falls back to zero percent with no transition.                                                                    | holds |       |
| progress-5  | bar \| stacked \| label | absent           |         |         | bootstrap | bootstrap   | Without `data-vn-share` a bar, stacked segment, or label keeps its unshared width and transition.                                                                    | holds |       |
| progress-6  | plain                   |                  |         |         | bootstrap | bootstrap   | A standalone progress track outside `progress-stacked` stays untouched by the share rule.                                                                            | holds |       |
| progress-7  | bar \| stacked \| label | number           | full    | off     | share     | stopped     | Setting `--vn-progress-transition: none` stops the transition of a shared bar, stacked segment, or label under full motion.                                          | holds |       |
| progress-8  | bar \| stacked \| label | number           | full    | custom  | share     | custom      | Setting a custom `--vn-progress-transition` drives the transition of a shared bar, stacked segment, or label under full motion.                                      | holds |       |
| progress-9  | bar \| stacked \| label | empty \| invalid | full    | off     | zero      | stopped     | Setting `--vn-progress-transition: none` stops the transition of an empty or non-numeric share under full motion.                                                    | holds |       |
| progress-10 | bar \| stacked \| label | empty \| invalid | full    | custom  | zero      | custom      | Setting a custom `--vn-progress-transition` drives the transition of an empty or non-numeric share under full motion.                                                | holds |       |
