# Toaster

Which toasts `VeneerToaster` admits, which of them leave on a timer, what holds the timers, and where Escape and focus go.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column      | part      | from                                                                                                                                                                                                   |
| ----------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| by          | condition | push, or adopt for a toast the page inserts                                                                                                                                                            |
| place       | condition | free or full, against the `limit` option, which counts status toasts                                                                                                                                   |
| modal       | condition | whether a visible `aria-modal` or `:modal` surface that does not contain the host is open; admission and timers read it while the `overlay` option is on                                               |
| waits       | condition | where a toast waits for the place that an `admit.vn.toaster` listener frees: before the asked toast, after it, or behind another waiting toast                                                         |
| fills       | outcome   | shown for the toast that takes the freed place, or waiting                                                                                                                                             |
| verdict     | condition | allowed, refused through `admit.vn.toaster`, or blocked through `show.bs.toast`                                                                                                                        |
| severity    | condition | status or alert                                                                                                                                                                                        |
| interactive | condition | control for one other than the dismiss button, negative for a `tabindex="-1"` element alone, or bare                                                                                                   |
| autohide    | condition | absent, on, or off, read from the toast's `data-bs-autohide`                                                                                                                                           |
| hover       | condition | over a toast, in the gap between two, or away, for a mouse or a pen                                                                                                                                    |
| focus       | condition | visible for a focused element that matches `:focus-visible`, quiet for one that does not, or absent                                                                                                    |
| touch       | condition | whether a finger that pressed the stack still rests                                                                                                                                                    |
| view        | condition | shown or hidden, the document's visibility                                                                                                                                                             |
| holder      | condition | pointer, focus, touch, or view, which holds the timers                                                                                                                                                 |
| ended       | condition | moved out, hidden with its toast, removed with its toast by the page, lifted, or returned to view                                                                                                      |
| delay       | condition | short under 2,000 ms, or long                                                                                                                                                                          |
| left        | condition | under or over 2,000 ms, the time a held toast has left                                                                                                                                                 |
| template    | condition | first, named, missing, or malformed, the template a push asks for                                                                                                                                      |
| known       | condition | whether the pushed `severity` is status or alert                                                                                                                                                       |
| match       | condition | shown, waiting, leaving, or absent, the toast that carries the pushed `key`                                                                                                                            |
| order       | condition | ascending or descending                                                                                                                                                                                |
| cause       | condition | timer, dismiss, call, escape, swipe, or clear                                                                                                                                                          |
| swipe       | condition | whether the `swipeable` option is on                                                                                                                                                                   |
| part        | condition | title, body, control, small, or hidden, a part of the toast's markup                                                                                                                                   |
| silent      | condition | whether the toast carries `data-vn-silent`                                                                                                                                                             |
| channel     | condition | filled, cleared, or lost                                                                                                                                                                               |
| attribute   | condition | live for `aria-live` and a live role, or atomic for `aria-atomic`                                                                                                                                      |
| from        | condition | page or stack, where the shortcut is pressed                                                                                                                                                           |
| showing     | condition | whether the stack shows a toast                                                                                                                                                                        |
| edge        | condition | foot, head, or flow, where the stack stands                                                                                                                                                            |
| slot        | condition | whether the toast holds `[data-vn-toast-time]`                                                                                                                                                         |
| focused     | condition | whether the toast that hides holds focus                                                                                                                                                               |
| next        | condition | whether the next shown toast has a control                                                                                                                                                             |
| previous    | condition | whether the previous shown toast has a control                                                                                                                                                         |
| origin      | condition | whether the control focus came from is still connected                                                                                                                                                 |
| seat        | condition | shown, waiting, or host, where the key is pressed                                                                                                                                                      |
| guard       | condition | nothing, composing, prevented, or vetoed through `hide.bs.toast`                                                                                                                                       |
| entry       | condition | control, body, window for a window that lost and regained the focus, stack for the stack's own move, or dialog for a modal or a drawer that a toast opened and that closed, where the focus comes from |
| remembers   | outcome   | what the stack returns the focus to afterwards: the control it was entered from, nothing, or the one kept from before                                                                                  |
| toast       | outcome   | shown, waiting, hidden, or removed                                                                                                                                                                     |
| asked       | outcome   | whether `admit.vn.toaster` is sent: yes or no                                                                                                                                                          |
| leaves      | outcome   | whether a timer hides the toast: elapses or stays                                                                                                                                                      |
| timers      | outcome   | run or paused                                                                                                                                                                                          |
| resumes     | outcome   | whether the other toasts' timers run again: yes or no                                                                                                                                                  |
| arms        | outcome   | the time a resumed toast keeps: whole, floor, or left                                                                                                                                                  |
| pushes      | outcome   | clones or throws                                                                                                                                                                                       |
| answers     | outcome   | whether a keyed push adds a toast or rewrites the match                                                                                                                                                |
| stands      | outcome   | last or first among the toasts, where a clone lands                                                                                                                                                    |
| reason      | outcome   | the `reason` of `release.vn.toaster`, or unsent for a toast that stays                                                                                                                                 |
| spoken      | outcome   | yes or no                                                                                                                                                                                              |
| acts        | outcome   | what the engine does with a live channel: clears, fills, or returns it                                                                                                                                 |
| written     | outcome   | lifted or kept while the stack manages the toast                                                                                                                                                       |
| moves       | outcome   | where the shortcut puts the focus: toast, back, or nowhere                                                                                                                                             |
| room        | outcome   | whether `--vn-toaster-size` stands on the root: held or empty                                                                                                                                          |
| line        | outcome   | whether the line of the time left is drawn: drawn or empty                                                                                                                                             |
| lands       | outcome   | where focus is after the hide: next, previous, origin, host, or kept                                                                                                                                   |
| escape      | outcome   | whether Escape hides the toast: hides or stays                                                                                                                                                         |
| default     | outcome   | prevented or kept                                                                                                                                                                                      |
| proof       | outcome   | the title of the test case that drives the row                                                                                                                                                         |

## Admission

| id         | by    | place | modal | verdict            | severity | toast   | asked | why                                                                  | state | today |
| ---------- | ----- | ----- | ----- | ------------------ | -------- | ------- | ----- | -------------------------------------------------------------------- | ----- | ----- |
| toaster-1  |       | full  |       |                    | status   | waiting | no    | A status toast beyond the limit waits, and no listener is asked yet. | holds |       |
| toaster-2  |       |       | true  |                    |          | waiting | no    | An open modal holds admission.                                       | holds |       |
| toaster-3  |       | free  | false | allowed            |          | shown   | yes   | A free place shows the next toast.                                   | holds |       |
| toaster-4  | push  | free  | false | refused \| blocked |          | removed | yes   | A pushed toast that is refused leaves the page.                      | holds |       |
| toaster-5  | adopt | free  | false | refused \| blocked |          | hidden  | yes   | An authored toast that is refused stays in the page and hidden.      | holds |       |
| toaster-27 |       | full  | false | allowed            | alert    | shown   | yes   | An alert takes no place, so it is shown at once.                     | holds |       |
| toaster-28 | push  | full  | false | refused \| blocked | alert    | removed | yes   | A pushed alert that is refused leaves the page.                      | holds |       |
| toaster-29 | adopt | full  | false | refused \| blocked | alert    | hidden  | yes   | An authored alert that is refused stays in the page and hidden.      | holds |       |

## Freed places

| id         | waits           | fills   | why                                                                                     | state | today |
| ---------- | --------------- | ------- | --------------------------------------------------------------------------------------- | ----- | ----- |
| toaster-68 | before \| after | shown   | A place that a listener frees goes to a waiting toast, wherever it stands in the queue. | holds |       |
| toaster-69 | behind          | waiting | The toast that waited first takes the place, and a later one waits.                     | holds |       |

## Pushes

| id         | template             | known | pushes | why                                                      | state | today |
| ---------- | -------------------- | ----- | ------ | -------------------------------------------------------- | ----- | ----- |
| toaster-30 | first \| named       | true  | clones | A push clones the template it names, or the first one.   | holds |       |
| toaster-31 | missing \| malformed |       | throws | A push with no usable template is a mistake of the page. | holds |       |
| toaster-32 |                      | false | throws | An unknown severity is a mistake of the caller.          | holds |       |

## Repeats

| id         | match             | answers  | why                                                | state | today |
| ---------- | ----------------- | -------- | -------------------------------------------------- | ----- | ----- |
| toaster-33 | shown \| waiting  | rewrites | A repeated key rewrites the toast that carries it. | holds |       |
| toaster-34 | leaving \| absent | adds     | A key with no live toast starts one.               | holds |       |

## Order

| id         | order      | stands | why                                                                      | state | today |
| ---------- | ---------- | ------ | ------------------------------------------------------------------------ | ----- | ----- |
| toaster-35 | ascending  | last   | The oldest toast stands first, and the waiting count follows the toasts. | holds |       |
| toaster-36 | descending | first  | The latest toast stands first.                                           | holds |       |

## Persistence

| id         | severity | interactive      | autohide | leaves  | why                                                                                    | state | today |
| ---------- | -------- | ---------------- | -------- | ------- | -------------------------------------------------------------------------------------- | ----- | ----- |
| toaster-6  |          |                  | off      | stays   | An autohide value of false keeps any toast.                                            | holds |       |
| toaster-7  |          |                  | on       | elapses | An autohide value of true puts any toast on the timer.                                 | holds |       |
| toaster-8  | alert    |                  | absent   | stays   | An alert stays until a person dismisses it.                                            | holds |       |
| toaster-9  |          | control          | absent   | stays   | A toast with an interactive control stays for its control.                             | holds |       |
| toaster-10 | status   | bare \| negative | absent   | elapses | A plain status toast leaves after its delay, and a negative tabindex makes no control. | holds |       |

## Timer holds

| id         | hover       | focus           | touch | view   | modal | timers | why                                                                | state | today |
| ---------- | ----------- | --------------- | ----- | ------ | ----- | ------ | ------------------------------------------------------------------ | ----- | ----- |
| toaster-11 | over \| gap |                 |       |        |       | paused | A pointer inside the bounds of the shown toasts pauses the timers. | holds |       |
| toaster-12 |             | visible         |       |        |       | paused | Focus that shows its ring pauses the timers.                       | holds |       |
| toaster-13 |             |                 |       |        | true  | paused | An open modal pauses the timers.                                   | holds |       |
| toaster-37 |             |                 | true  |        |       | paused | A finger on the stack pauses the timers.                           | holds |       |
| toaster-38 |             |                 |       | hidden |       | paused | Nobody reads a hidden document.                                    | holds |       |
| toaster-14 | away        | quiet \| absent | false | shown  | false | run    | With nothing to hold them, the timers run.                         | holds |       |

## Hold endings

| id         | holder  | ended                      | resumes | why                                                                          | state | today |
| ---------- | ------- | -------------------------- | ------- | ---------------------------------------------------------------------------- | ----- | ----- |
| toaster-15 | pointer | moved \| hidden \| removed | yes     | A pointer hold ends when the pointer or the toast under it leaves the stack. | holds |       |
| toaster-16 | focus   | moved \| removed           | yes     | A focus hold ends when focus or the toast that has it leaves the stack.      | holds |       |
| toaster-39 | touch   | lifted                     | yes     | A touch hold ends with the touch, so a tap leaves none behind.               | holds |       |
| toaster-40 | view    | returned                   | yes     | The timers run again when the document shows.                                | holds |       |

## Resumption

| id         | delay | left  | arms  | proof                                                                    | why                                           | state | today |
| ---------- | ----- | ----- | ----- | ------------------------------------------------------------------------ | --------------------------------------------- | ----- | ----- |
| toaster-41 | short |       | whole | keeps a resumed toast of $delay ms, and its line, for at least $floor ms | A delay under the floor starts again.         | holds |       |
| toaster-42 | long  | under | floor | keeps a resumed toast of $delay ms, and its line, for at least $floor ms | A resumed toast keeps enough time to read it. | holds |       |
| toaster-43 | long  | over  | left  | keeps a resumed toast of $delay ms, and its line, for at least $floor ms | A long remainder goes on.                     | holds |       |

## Release reasons

| id         | cause           | swipe | reason  | why                                                  | state | today |
| ---------- | --------------- | ----- | ------- | ---------------------------------------------------- | ----- | ----- |
| toaster-44 | timer           |       | delay   | The timer of the toast released it.                  | holds |       |
| toaster-45 | dismiss \| call |       | dismiss | A dismiss control or a caller hid the toast.         | holds |       |
| toaster-46 | escape          |       | escape  | The Escape key hid the toast.                        | holds |       |
| toaster-47 | swipe           | true  | swipe   | A sideways swipe hid the toast.                      | holds |       |
| toaster-48 | swipe           | false | unsent  | A stack takes no swipe until the page asks for it.   | holds |       |
| toaster-49 | clear           |       | clear   | The page emptied the stack, waiting toasts included. | holds |       |

## Speech

| id         | part                       | silent | spoken | why                                                     | state | today |
| ---------- | -------------------------- | ------ | ------ | ------------------------------------------------------- | ----- | ----- |
| toaster-50 | title \| body              | false  | yes    | The title and then the body say what happened.          | holds |       |
| toaster-51 | control \| small \| hidden |        | no     | A control, small print, or a hidden part is no message. | holds |       |
| toaster-52 |                            | true   | no     | A silent toast says nothing.                            | holds |       |

## Live channels

| id         | channel | acts    | proof                                                                     | why                                                                  | state | today |
| ---------- | ------- | ------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----- | ----- |
| toaster-53 | filled  | clears  | keeps a channel busy for the gap after every fill and clears it afterward | A text leaves its channel after the gap, so none outlives its toast. | holds |       |
| toaster-54 | cleared | fills   | keeps a channel busy for the gap after every fill and clears it afterward | Each waiting text gets the channel for itself.                       | holds |       |
| toaster-55 | lost    | returns | puts the live channels back after a page clears the host                  | A page that empties the host keeps its channels.                     | holds |       |

## Live attributes

| id         | attribute | written | proof                                                                                                 | why                                                   | state | today |
| ---------- | --------- | ------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----- | ----- |
| toaster-56 | live      | lifted  | adopts a toast that carries Bootstrap's live attributes, takes them off, and restores them on release | The channels of the stack speak in the toast's place. | holds |       |
| toaster-57 | atomic    | kept    | adopts a toast that carries Bootstrap's live attributes, takes them off, and restores them on release | The attribute announces nothing alone.                | holds |       |

## Shortcut

| id         | from  | showing | modal | moves   | why                                                    | state | today |
| ---------- | ----- | ------- | ----- | ------- | ------------------------------------------------------ | ----- | ----- |
| toaster-58 | page  | true    | false | toast   | The shortcut takes the focus to the first shown toast. | holds |       |
| toaster-59 | stack |         |       | back    | Pressed again, it returns the focus.                   | holds |       |
| toaster-60 | page  | false   |       | nowhere | With no toast to reach, the key passes through.        | holds |       |
| toaster-61 | page  |         | true  | nowhere | An open modal keeps the focus.                         | holds |       |

## Return target

| id         | entry   | remembers | proof                                                                                                             | why                                                                                      | state | today |
| ---------- | ------- | --------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----- | ----- |
| toaster-70 | control | entered   | keeps the element the shortcut returns to while the window has no focus, and forgets it on an entry from the page | The focus returns to the control it came from.                                           | holds |       |
| toaster-71 | body    | nothing   | keeps the element the shortcut returns to while the window has no focus, and forgets it on an entry from the page | An entry from the page itself leaves nothing to return to.                               | holds |       |
| toaster-72 | window  | kept      | keeps the element the shortcut returns to while the window has no focus, and forgets it on an entry from the page | A window that regains the focus gives it back to the stack, and no entry took place.     | holds |       |
| toaster-74 | dialog  | kept      | keeps the element the shortcut returns to when a dialog that a toast opened closes                                | A dialog that a toast opened gives the focus back as it closes, and no entry took place. | holds |       |
| toaster-73 | stack   | kept      | keeps the element the shortcut returns to when a keyed push moves the focus to $name                              | The stack moves the focus from a toast it changed, and no entry took place.              | holds |       |

## Room

| id         | edge         | showing | room  | why                                                        | state | today |
| ---------- | ------------ | ------- | ----- | ---------------------------------------------------------- | ----- | ----- |
| toaster-62 | foot         | true    | held  | The page keeps room for a stack that covers its foot.      | holds |       |
| toaster-63 | head \| flow |         | empty | Only a stack fixed at the foot covers the end of the page. | holds |       |
| toaster-64 |              | false   | empty | A stack with no toast covers nothing.                      | holds |       |

## Time left

| id         | slot  | autohide | line  | why                                       | state | today |
| ---------- | ----- | -------- | ----- | ----------------------------------------- | ----- | ----- |
| toaster-65 | true  | on       | drawn | A timed toast shows the time it has left. | holds |       |
| toaster-66 | true  | off      | empty | A toast that stays has no time to show.   | holds |       |
| toaster-67 | false |          | empty | The template asks for no line.            | holds |       |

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
