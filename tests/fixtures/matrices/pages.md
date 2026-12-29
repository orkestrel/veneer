# Pages

What each page of the showcase shows on a phone, a tablet, and a desktop, and what a figure with its trend says. Each part of a page is one element at every width, so no row names a second one.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column   | part      | from                                                                                                                              |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| page     | condition | the id of a page or example, read from `PAGE_SECTIONS` or `EXAMPLE_SECTIONS`                                                      |
| width    | condition | the width of the window in px, read from `PAGE_WIDTHS`                                                                            |
| change   | condition | which way a figure moved and how a reader judges it, read from `FIGURE_SAMPLES`                                                   |
| mode     | condition | light or dark, the color mode                                                                                                     |
| count    | condition | 2, 3, or 4, the number of figures in the set                                                                                      |
| screen   | condition | the width of the window in px, read from `FIGURE_WIDTHS`                                                                          |
| repeated | outcome   | nothing, or each role with an accessible name that two shown elements of the page share; a table cell holds a value, so it is out |
| sideways | outcome   | fits when the page has no sideways scroll, or scrolls                                                                             |
| spill    | outcome   | nothing, or each control, card, and badge that passes the edge of the page outside a region that scrolls                          |
| region   | outcome   | scrolls when the table region holds more than its width, fits when it holds no more, or nothing when no table shows               |
| word     | outcome   | the first word of the badge, or No change                                                                                         |
| icon     | outcome   | the name of the icon in the badge, which a screen reader skips                                                                    |
| role     | outcome   | success, danger, or secondary, the color of the badge                                                                             |
| readable | outcome   | yes when the words of the badge reach 4.5:1 on its color                                                                          |
| columns  | outcome   | two or four, the number of figures that a full row of the set holds                                                               |
| whole    | outcome   | yes when each name, number, and badge stands in one line inside its card, with `Down 12 pts` in the badge                         |
| path     | condition | the Sign in action or route: `reveal`, `blur`, `submit`, `locked`, `expired`, `sign-out`, `link`, `back`, `change`, or `tab`      |
| text     | outcome   | `shown` or `hidden`, the password input type after the path completes                                                             |
| caret    | outcome   | `kept` when `selectionStart`, `selectionEnd`, and `selectionDirection` survive, or blank when unchanged                           |
| board    | condition | the Yard board state before an action: `free`, `full`, `empty`, or `taken`                                                        |
| act      | condition | the Yard, Shipment, Full view, or Settings action or event                                                                        |
| next     | condition | the control that follows a departed dock: `depart`, `call`, or `nothing`                                                          |
| view     | condition | `framed` or `full`, whether the page stands in the showcase frame or alone                                                        |
| place    | condition | `first`, `between`, or `last`, where the page stands in `PAGE_SECTIONS`                                                           |
| banner   | outcome   | `shown` or `hidden`, whether the showcase banner renders                                                                          |
| floater  | outcome   | `nothing` or `bottom`, whether the full-view floater is hidden or rests at `bottom`                                               |
| covered  | outcome   | `nothing`, when no control at the end of the scroll is covered by the floater at rest                                             |
| outcome  | outcome   | the visible Yard, Shipment, or Settings result                                                                                    |
| focus    | outcome   | where focus stands after the action, or blank                                                                                     |
| sentence | outcome   | the sentence shown on the page for a Shipment or Settings act                                                                     |
| proof    | outcome   | the title of the test case that drives the row                                                                                    |

## One list

| id      | page                                                      | width                       | repeated | sideways | spill   | region  | why                                                                        | state | today |
| ------- | --------------------------------------------------------- | --------------------------- | -------- | -------- | ------- | ------- | -------------------------------------------------------------------------- | ----- | ----- |
| pages-1 |                                                           | 320 px \| 768 px \| 1280 px | nothing  | fits     | nothing |         | One element serves every width, and the page alone never scrolls sideways. | holds |       |
| pages-2 | accounts                                                  | 320 px \| 768 px            |          |          |         | scrolls | The one table keeps every column, and its region scrolls alone.            | holds |       |
| pages-3 | accounts                                                  | 1280 px                     |          |          |         | fits    | Every column stands in the page.                                           | holds |       |
| pages-4 | article                                                   | 320 px                      |          |          |         | scrolls | The table of the article keeps every column, and its region scrolls alone. | holds |       |
| pages-5 | article                                                   | 768 px \| 1280 px           |          |          |         | fits    | Every column stands in the text.                                           | holds |       |
| pages-6 | dispatch \| yard \| shipment \| mail \| launch \| sign-in |                             |          |          |         | nothing | The page opens on no table region.                                         | holds |       |

## Figure

A blank `mode` is the claim: the badge says the same in both modes.

| id       | change      | mode | word      | icon             | role      | readable | why                                                                 | state | today |
| -------- | ----------- | ---- | --------- | ---------------- | --------- | -------- | ------------------------------------------------------------------- | ----- | ----- |
| pages-7  | up better   |      | Up        | arrow-up-right   | success   | yes      | The word and the icon carry the direction, and the color judges it. | holds |       |
| pages-8  | up worse    |      | Up        | arrow-up-right   | danger    | yes      | More exceptions is worse, so the same arrow takes the other color.  | holds |       |
| pages-9  | down better |      | Down      | arrow-down-right | success   | yes      | Fewer exceptions is better, so a fall takes the color of a gain.    | holds |       |
| pages-10 | down worse  |      | Down      | arrow-down-right | danger    | yes      | A lower share of deliveries on time is worse.                       | holds |       |
| pages-11 | zero        |      | No change | dash             | secondary | yes      | A figure that held says so, and the badge is never empty.           | holds |       |

## Set

| id       | count | screen                     | columns | whole | why                                                                                          | state | today |
| -------- | ----- | -------------------------- | ------- | ----- | -------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-12 |       | 320 px \| 390 px \| 768 px | two     | yes   | Two figures share a row under `xl`, and an odd last figure keeps the width of its neighbors. | holds |       |
| pages-13 |       | 1280 px                    | four    | yes   | Four figures share a row from `xl`, and a shorter set keeps the same width for each.         | holds |       |

## Sign in

| id       | page    | path                                                           | text   | caret | proof                                                                                                   | why                                                                                                            | state | today |
| -------- | ------- | -------------------------------------------------------------- | ------ | ----- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-14 | sign-in | reveal                                                         | shown  | kept  | keeps the caret and selection when revealing and hiding a Sign in password                              | Pressing the reveal button shows the password text and keeps the caret and selection range in place.           | holds |       |
| pages-15 | sign-in | blur                                                           | hidden |       | hides a revealed password after focus leaves and before a refused submission reads the form             | Leaving a revealed password field hides the text after the engine duration expires.                            | holds |       |
| pages-16 | sign-in | submit                                                         | hidden |       | hides a revealed password after focus leaves and before a refused submission reads the form             | Submitting any Sign in or Register form hides revealed password text before form listeners read the values.    | holds |       |
| pages-17 | sign-in | locked \| expired \| sign-out \| link \| back \| change \| tab | hidden |       | returns every password to hidden text across locked, ended, sign-out, link, change, and tab transitions | Locking, expiring, signing out, navigating away, stepping back, or switching tabs returns passwords to hidden. | holds |       |

## Yard

| id       | page | act           | board | next    | outcome              | focus           | why                                                                                                                            | state | today |
| -------- | ---- | ------------- | ----- | ------- | -------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----- | ----- |
| pages-18 | yard | wake-on       |       |         | awake-on             |                 | Pressing Awake acquires the lock, presses the button, and states that the screen stays on.                                     | holds |       |
| pages-19 | yard | wake-release  |       |         | awake-off            |                 | A platform release after hiding keeps Awake pressed and states that the screen can turn off.                                   | holds |       |
| pages-20 | yard | wake-return   |       |         | awake-on             |                 | Returning to the visible page reacquires the lock and states that the screen stays on.                                         | holds |       |
| pages-21 | yard | wake-error    |       |         | awake-error          |                 | A refused screen lock clears Awake and states that the browser did not keep the screen on.                                     | holds |       |
| pages-22 | yard | call          | free  |         | called               | moved           | Calling a queued truck moves it to the lowest free dock and announces the call.                                                | holds |       |
| pages-23 | yard | call          | full  |         | refused-call         | kept            | Calling with no free dock refuses the move, leaves focus on Call, and states to send a truck off first.                        | holds |       |
| pages-24 | yard | expire-two    | full  |         | both-late-one-status |                 | Two slots ending in real time mark both rows Late, hide their countdowns, and write Docks 1 and 2 are late.                    | holds |       |
| pages-25 | yard | depart        | free  | depart  | departed             | next-depart     | Departing a dock marks it Free, opens the Undo toast, writes the resting yard status, and focuses the following Depart button. | holds |       |
| pages-26 | yard | depart        | free  | call    | departed             | first-call      | Departing the last taken dock with trucks queued writes the resting yard status and focuses the first Call button.             | holds |       |
| pages-27 | yard | depart        | empty | nothing | departed             | docks-heading   | Departing the last taken dock with an empty queue leaves all docks Free, writes the resting status, and focuses Docks.         | holds |       |
| pages-28 | yard | undo          | free  |         | restored             | restored-depart | Pressing Undo while the dock is still free returns the truck to that dock and focuses its Depart button.                       | holds |       |
| pages-29 | yard | undo          | taken |         | refused-undo         |                 | Pressing Undo after another truck took that dock refuses the return and puts the departed truck back in queue.                 | holds |       |
| pages-30 | yard | undo-late     | free  |         | restored-late        | restored-depart | Pressing Undo for an already-late truck restores Late and danger dot without overwriting the back-at-dock status.              | holds |       |
| pages-31 | yard | past-deadline | free  |         | late-on-build        |                 | A dock whose deadline has already passed when built fires end.vn.timer, shows Late, hides its countdown, and announces it.     | holds |       |

## Shipment

| id       | page     | act                | outcome            | focus        | sentence                                                              | why                                                                                                        | state | today |
| -------- | -------- | ------------------ | ------------------ | ------------ | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-32 | shipment | route-refused      | stays-route        | account      | Choose an account from the list.                                      | Pressing Next on an empty Route step refuses the move, names its fields, and focuses Account.              | holds |       |
| pages-33 | shipment | goods-refused      | stays-goods        | pallets      | Enter 1 to 33 pallets.                                                | Pressing Next on Goods with invalid pallets and weight refuses the move and focuses Pallets.               | holds |       |
| pages-34 | shipment | collection-refused | stays-collection   | calendar     | Choose a first and a last day.                                        | Pressing Next on Collection without a closed window refuses the move and focuses the calendar.             | holds |       |
| pages-35 | shipment | place-retry        | place-loaded       |              | Places did not load.                                                  | The first Narvik lookup fails with its sentence, and Retry loads Narvik for selection.                     | holds |       |
| pages-36 | shipment | paper-size         | paper-refused      |              | huge.pdf is over 10 MB.                                               | A paper over 10 MB is refused with its size sentence and leaves the list unchanged.                        | holds |       |
| pages-37 | shipment | paper-format       | paper-refused      |              | notes.txt is not a PDF or an image.                                   | A paper outside PDF and image types is refused with its format sentence.                                   | holds |       |
| pages-38 | shipment | paper-count        | paper-refused      |              | Only 5 papers fit.                                                    | More than five papers are refused with the count sentence.                                                 | holds |       |
| pages-39 | shipment | last-paper-removed | papers-empty       | browse       | No papers yet.                                                        | Removing the last paper shows the empty note and moves focus to Browse through VeneerAttach.               | holds |       |
| pages-40 | shipment | hazardous-no-paper | stays-goods        | browse       | Add the dangerous goods note.                                         | Pressing Next with Hazardous goods checked and no paper refuses Goods and focuses Browse.                  | holds |       |
| pages-41 | shipment | day-refused        | window-unchanged   | calendar     | The depot is closed on 17 March.                                      | Pressing a closed day reports its refusal sentence through refuse.vn.calendar without changing the window. | holds |       |
| pages-42 | shipment | range-across       | window-open        | calendar     | The depot is closed on 17 March.                                      | Pressing a second day across 17 March reports the first closed day and leaves the range open.              | holds |       |
| pages-43 | shipment | open-range-next    | stays-collection   | calendar     | Choose a first and a last day.                                        | Pressing Next while a range holds its first day alone refuses Collection and focuses the calendar.         | holds |       |
| pages-44 | shipment | window-refused     | returns-collection | calendar     | No carrier has room on those days. Choose a wider window.             | Booking 24 to 25 March returns to Collection, shows the window refusal, and focuses the active day.        | holds |       |
| pages-45 | shipment | desk-offline       | stays-review       | retry        | Not booked. The desk did not answer, and your entries are still here. | Booking with reference OFFLINE shows the desk alert, keeps entries, and focuses Retry.                     | holds |       |
| pages-46 | shipment | another            | reset-route        | route-legend | No days chosen.                                                       | Pressing Another resets the wizard, form, papers, and calendar to an empty Route step.                     | holds |       |

## Full view

| id       | view   | act          | place            | banner | floater | covered | focus     | why                                                                                                   | state | today |
| -------- | ------ | ------------ | ---------------- | ------ | ------- | ------- | --------- | ----------------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-47 | framed | show         |                  | hidden | bottom  | nothing | Close     | Pressing Full view hides showcase chrome, shows the floater at bottom, and moves focus to Close.      | holds |       |
| pages-48 | full   | close        |                  | shown  | nothing | nothing | Full view | Pressing Close full view restores showcase chrome, hides the floater, and returns focus to Full view. | holds |       |
| pages-49 | full   | previous     | between \| last  | hidden | bottom  | nothing | heading   | Following Previous opens the earlier page in full view and focuses its heading.                       | holds |       |
| pages-50 | full   | previous     | first            | hidden | bottom  | nothing | Close     | On the first page Previous is disabled without an href, so full view and focus stay as they stood.    | holds |       |
| pages-51 | full   | next         | first \| between | hidden | bottom  | nothing | heading   | Following Next opens the later page in full view and focuses its heading.                             | holds |       |
| pages-52 | full   | next         | last             | hidden | bottom  | nothing | Close     | On the last page Next is disabled without an href, so full view and focus stay as they stood.         | holds |       |
| pages-53 | full   | list         |                  | hidden | bottom  | nothing | heading   | Choosing a page from the Pages dropup opens that page in full view and focuses its heading.           | holds |       |
| pages-54 | full   | another area |                  | shown  | nothing | nothing | heading   | Following a route outside the Harborline pages ends full view and focuses the destination heading.    | holds |       |

## Settings

| id       | page     | act               | outcome          | focus       | sentence                                             | why                                                                                                     | state | today |
| -------- | -------- | ----------------- | ---------------- | ----------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----- | ----- |
| pages-70 | settings | picture-browse    | picture-shown    |             | Picture added.                                       | Choosing a valid PNG through Browse decodes it into an object URL, shows the image, and enables Remove. | holds |       |
| pages-71 | settings | picture-drop      | picture-shown    |             | Picture added.                                       | Dropping a valid JPEG onto the Picture group replaces the picture and revokes the previous URL.         | holds |       |
| pages-72 | settings | picture-paste     | picture-shown    |             | Picture added.                                       | Pasting a valid WebP into the Picture group replaces the picture and revokes the previous URL.          | holds |       |
| pages-73 | settings | picture-size      | picture-kept     |             | huge.png is over 1 MB.                               | A file over 1 MB is refused through data-vn-limit-size and leaves the picture unchanged.                | holds |       |
| pages-74 | settings | picture-format    | picture-kept     |             | notes.txt is not a PNG, JPEG, or WebP image.         | A file outside PNG, JPEG, and WebP is refused and leaves the picture unchanged.                         | holds |       |
| pages-75 | settings | picture-corrupt   | picture-kept     |             | broken.png did not open as an image.                 | A PNG whose bytes fail to decode revokes its URL and leaves the previous picture untouched.             | holds |       |
| pages-76 | settings | picture-remove    | initials-shown   | browse      | Picture removed.                                     | Pressing Remove revokes the URL, restores the initials, disables Remove, and moves focus to Browse.     | holds |       |
| pages-77 | settings | name-save         | initials-updated | name        | Saved on this device                                 | Saving a new workspace display name updates the avatar initials and alt text from the saved name.       | holds |       |
| pages-78 | settings | key-empty         | stays-form       | key-name    | Enter a name for this key.                           | Submitting Create with an empty name refuses the form and focuses Name.                                 | holds |       |
| pages-79 | settings | key-long          | stays-form       | key-name    | Use 40 characters or fewer.                          | Submitting Create with more than 40 characters refuses the form and focuses Name.                       | holds |       |
| pages-80 | settings | key-duplicate     | stays-form       | key-name    | Another key already uses this name.                  | Submitting Create with an existing key name refuses the form and focuses Name.                          | holds |       |
| pages-81 | settings | key-create-done   | key-added        | create      | Key Billing sync created.                            | Submitting an accepted name shows the secret once, adds the row at the end, and Done focuses Create.    | holds |       |
| pages-82 | settings | key-close-guard   | close-armed      | key-close   | Press Close again to lose it.                        | Closing the secret pane before Done holds the dialog open, arms Close, and warns what is lost.          | holds |       |
| pages-83 | settings | key-close-confirm | key-added        | create      | Key Staging hook created. Closed before Done.        | Pressing the armed Close button closes the secret pane and returns focus to Create.                     | holds |       |
| pages-84 | settings | key-revoke-arm    | revoke-armed     | revoke      | Press Revoke again. Warehouse scanner stops at once. | The first press of Revoke keeps its word, takes btn-danger, and warns on the status line.               | holds |       |
| pages-85 | settings | key-revoke-next   | key-removed      | next-revoke | Key Warehouse scanner revoked.                       | The second press removes the first row and moves focus to the next row's Revoke button.                 | holds |       |
| pages-86 | settings | key-revoke-prev   | key-removed      | prev-revoke | Key Staging hook revoked.                            | Revoking the last row while another stays moves focus to the previous row's Revoke button.              | holds |       |
| pages-87 | settings | key-revoke-last   | keys-empty       | create      | Key Nightly export revoked.                          | Revoking the final key replaces the list with No keys yet. and moves focus to Create.                   | holds |       |
