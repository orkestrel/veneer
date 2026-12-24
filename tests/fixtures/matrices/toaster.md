# Toaster

Which toasts `VeneerToaster` admits, which of them leave on a timer, what holds the timers, and where Escape and focus go.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                            |
| ----------- | --------- | ------------------------------------------------------------------------------- |
| by          | condition | push, or adopt for a toast the page inserts                                     |
| place       | condition | free or full, against the `limit` option                                        |
| modal       | condition | whether an `aria-modal` surface is open while the `overlay` option is on        |
| verdict     | condition | allowed, refused through `admit.vn.toaster`, or blocked through `show.bs.toast` |
| severity    | condition | status or alert                                                                 |
| interactive | condition | whether the toast holds a control other than its dismiss button                 |
| autohide    | condition | absent, on, or off, read from the toast's `data-bs-autohide`                    |
| hover       | condition | whether the pointer is over the stack                                           |
| focus       | condition | whether focus is in the stack                                                   |
| holder      | condition | pointer or focus, which holds the timers                                        |
| ended       | condition | moved out, hidden with its toast, or removed with its toast by the page         |
| focused     | condition | whether the toast that hides holds focus                                        |
| next        | condition | whether the next shown toast has a control                                      |
| previous    | condition | whether the previous shown toast has a control                                  |
| origin      | condition | whether the control focus came from is still connected                          |
| seat        | condition | shown, waiting, or host, where the key is pressed                               |
| guard       | condition | nothing, composing, prevented, or vetoed through `hide.bs.toast`                |
| toast       | outcome   | shown, waiting, hidden, or removed                                              |
| asked       | outcome   | whether `admit.vn.toaster` is sent: yes or no                                   |
| leaves      | outcome   | whether a timer hides the toast: elapses or stays                               |
| timers      | outcome   | run or paused                                                                   |
| resumes     | outcome   | whether the other toasts' timers run again: yes or no                           |
| lands       | outcome   | where focus is after the hide: next, previous, origin, host, or kept            |
| escape      | outcome   | whether Escape hides the toast: hides or stays                                  |
| default     | outcome   | prevented or kept                                                               |

## Admission

| id        | by    | place | modal | verdict            | toast   | asked | why                                                             | state | today |
| --------- | ----- | ----- | ----- | ------------------ | ------- | ----- | --------------------------------------------------------------- | ----- | ----- |
| toaster-1 |       | full  |       |                    | waiting | no    | A toast beyond the limit waits, and no listener is asked yet.   | holds |       |
| toaster-2 |       |       | true  |                    | waiting | no    | An open modal holds admission.                                  | holds |       |
| toaster-3 |       | free  | false | allowed            | shown   | yes   | A free place shows the next toast.                              | holds |       |
| toaster-4 | push  | free  | false | refused \| blocked | removed | yes   | A pushed toast that is refused leaves the page.                 | holds |       |
| toaster-5 | adopt | free  | false | refused \| blocked | hidden  | yes   | An authored toast that is refused stays in the page and hidden. | holds |       |

## Persistence

| id         | severity | interactive | autohide | leaves  | why                                                        | state | today |
| ---------- | -------- | ----------- | -------- | ------- | ---------------------------------------------------------- | ----- | ----- |
| toaster-6  |          |             | off      | stays   | An autohide value of false keeps any toast.                | holds |       |
| toaster-7  |          |             | on       | elapses | An autohide value of true puts any toast on the timer.     | holds |       |
| toaster-8  | alert    |             | absent   | stays   | An alert stays until a person dismisses it.                | holds |       |
| toaster-9  |          | true        | absent   | stays   | A toast with an interactive control stays for its control. | holds |       |
| toaster-10 | status   | false       | absent   | elapses | A plain status toast leaves after its delay.               | holds |       |

## Timer holds

| id         | hover | focus | modal | timers | why                                         | state | today |
| ---------- | ----- | ----- | ----- | ------ | ------------------------------------------- | ----- | ----- |
| toaster-11 | true  |       |       | paused | A pointer over the stack pauses the timers. | holds |       |
| toaster-12 |       | true  |       | paused | Focus in the stack pauses the timers.       | holds |       |
| toaster-13 |       |       | true  | paused | An open modal pauses the timers.            | holds |       |
| toaster-14 | false | false | false | run    | With nothing to hold them, the timers run.  | holds |       |

## Hold endings

| id         | holder  | ended                      | resumes | why                                                                          | state | today |
| ---------- | ------- | -------------------------- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| toaster-15 | pointer | moved \| hidden \| removed | yes     | A pointer hold ends when the pointer or the toast under it leaves the stack. | holds |       |
| toaster-16 | focus   | moved \| removed           | yes     | A focus hold ends when focus or the toast that has it leaves the stack.      | holds |       |

## Focus hand-off

| id         | focused | next  | previous | origin | lands    | why                                                                     | state | today |
| ---------- | ------- | ----- | -------- | ------ | -------- | ----------------------------------------------------------------------- | ----- | ----- |
| toaster-17 | false   |       |          |        | kept     | A toast that holds no focus moves none.                                 | holds |       |
| toaster-18 | true    | true  |          |        | next     | The next shown toast with a control takes the focus.                    | holds |       |
| toaster-19 | true    | false | true     |        | previous | Without a control in the next toast, the previous one takes the focus.  | holds |       |
| toaster-20 | true    | false | false    | true   | origin   | Without a control in either toast, focus returns to where it came from. | holds |       |
| toaster-21 | true    | false | false    | false  | host     | With nowhere else to go, focus lands on the stack.                      | holds |       |

## Escape

| id         | seat            | guard             | escape | default   | why                                                           | state | today |
| ---------- | --------------- | ----------------- | ------ | --------- | ------------------------------------------------------------- | ----- | ----- |
| toaster-22 | shown           | nothing           | hides  | prevented | Escape hides the toast it is pressed in.                      | holds |       |
| toaster-23 | shown           | vetoed            | stays  | prevented | A vetoed hide keeps the toast, and the key still stops there. | holds |       |
| toaster-24 |                 | composing         | stays  | kept      | Escape belongs to the composition.                            | holds |       |
| toaster-25 |                 | prevented         | stays  | prevented | A key another listener prevented hides no toast.              | holds |       |
| toaster-26 | waiting \| host | nothing \| vetoed | stays  | kept      | Escape outside a shown toast passes through.                  | holds |       |
