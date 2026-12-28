# Progress

How a progress bar or stacked progress segment sizes itself from `data-vn-share` and transitions on `inline-size` across full and reduced motion.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column | part      | from                                                                                                                  |
| ------ | --------- | --------------------------------------------------------------------------------------------------------------------- |
| host   | condition | `bar` (`.progress-bar`), `stacked` (`.progress-stacked > .progress`), or `plain` (standalone `.progress`)             |
| share  | condition | `number` (numeric `data-vn-share`), `empty` (`data-vn-share=""`), `invalid` (non-numeric), or `absent`                |
| motion | condition | `full` (`prefers-reduced-motion: no-preference`) or `reduced` (`prefers-reduced-motion: reduce`)                      |
| size   | outcome   | computed `inline-size`: `share` (`data-vn-share` percent), `zero` (`0%` fallback), or `bootstrap` (left untouched)    |
| glide  | outcome   | computed transition: `inline-size` (`inline-size 0.6s ease`), `stopped` (`none` under reduced motion), or `bootstrap` |

## Share

| id         | host           | share            | motion  | size      | glide       | why                                                                                                             | state | today |
| ---------- | -------------- | ---------------- | ------- | --------- | ----------- | --------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| progress-1 | bar \| stacked | number           | full    | share     | inline-size | A bar or stacked segment with a numeric share takes that percent of inline-size and transitions on inline-size. | holds |       |
| progress-2 | bar \| stacked | number           | reduced | share     | stopped     | Under reduced motion a bar or stacked segment takes its share with no transition.                               | holds |       |
| progress-3 | bar \| stacked | empty \| invalid | full    | zero      | inline-size | An empty or non-numeric share falls back to zero percent and transitions on inline-size under full motion.      | holds |       |
| progress-4 | bar \| stacked | empty \| invalid | reduced | zero      | stopped     | Under reduced motion an empty or non-numeric share falls back to zero percent with no transition.               | holds |       |
| progress-5 | bar \| stacked | absent           |         | bootstrap | bootstrap   | Without `data-vn-share` a bar or stacked segment keeps Bootstrap's width and transition.                        | holds |       |
| progress-6 | plain          |                  |         | bootstrap | bootstrap   | A standalone progress track outside `progress-stacked` stays untouched by the share rule.                       | holds |       |
