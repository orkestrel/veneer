# uiCookies logic snippets, pass 2

Lane for families 4, 5, 9, 10, 11, and 12, plus assign-to-target, tag input, scrollspy, and column resize. Catalogue cards 313–329. Code was read on the snippet page. Pages that show “Edit on CodePen” and “StackBlitz” did not include those hrefs in the fetch, so the demo URL is the snippet URL. JavaScript is vanilla unless a row names Bootstrap 5.3.8. Rows the first pass already finished are not repeated. `glassmorphism-modals-and-toasts` stays in the first pass.

## Cards 313–329

Order is the unpaginated index between Split Hero Sections and Tab and Toggle Comparisons. Static means the page’s JavaScript field is “None”, the page says no JavaScript, or the set is on the CSS-only tag page whose intro says the plain CSS version has no JavaScript.

| # | Category | Title | URL | Mark |
|---|---|---|---|---|
| 313 | Hero Sections | Email Capture Hero Sections | https://uicookies.com/snippets/email-capture-hero-sections/ | static |
| 314 | Hero Sections | Image Background Hero Sections | https://uicookies.com/snippets/image-background-hero-sections/ | static |
| 315 | Hero Sections | App Download Hero Sections | https://uicookies.com/snippets/app-download-hero-sections/ | static |
| 316 | Hero Sections | Editorial Agency Hero Sections | https://uicookies.com/snippets/editorial-agency-hero-sections/ | static |
| 317 | Hero Sections | Dark Gradient Hero Sections | https://uicookies.com/snippets/dark-gradient-hero-sections/ | static |
| 318 | Hero Sections | Modern CSS Hero Sections | https://uicookies.com/snippets/modern-css-hero-sections/ | static |
| 319 | Hover Effects | Image Zoom & Pan Hover Effects | https://uicookies.com/snippets/image-zoom-pan-hover-effects/ | static |
| 320 | Hover Effects | Caption Reveal Hover Overlays | https://uicookies.com/snippets/caption-reveal-hover-overlays/ | static |
| 321 | Hover Effects | Card Lift, Tilt & Glow Hovers | https://uicookies.com/snippets/card-lift-tilt-glow-hover-effects/ | static |
| 322 | Hover Effects | Image Filter & Mask Hovers | https://uicookies.com/snippets/image-filter-mask-hover-effects/ | static |
| 323 | Hover Effects | Border Draw Hover Effects | https://uicookies.com/snippets/border-draw-hover-effects/ | static |
| 324 | Hover Effects | Direction-Aware & Cursor Hovers | https://uicookies.com/snippets/direction-aware-cursor-hover-effects/ | interactive |
| 325 | Hover Effects | Dark Media Hover Effects | https://uicookies.com/snippets/dark-media-hover-effects/ | static |
| 326 | Hover Effects | Modern CSS Hover Effects | https://uicookies.com/snippets/modern-css-hover-effects/ | static |
| 327 | Image Compare | Before and After Sliders | https://uicookies.com/snippets/classic-before-after-image-sliders/ | interactive |
| 328 | Image Compare | Vertical and Hover Sliders | https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/ | interactive |
| 329 | Image Compare | CSS-Only Image Comparisons | https://uicookies.com/snippets/css-only-image-comparison-sliders/ | static |

313–318, 319–323, 325, and 326 are CSS hover or layout. 329 uses radios and `:has()` for Before, Split, and After, plus a `resize: horizontal` grip that has no keyboard and fails on most touch screens. 324, 327, and 328 have rows below. Hover Effects is the pack between Hero Sections and Image Compare; the fetched index does not print a separate category label.

## Family 4, file intake

| Field | Drag and drop file upload | Image upload preview | File upload progress |
|---|---|---|---|
| Source | https://uicookies.com/snippets/drag-and-drop-file-upload/ | https://uicookies.com/snippets/image-upload-preview/ | https://uicookies.com/snippets/file-upload-progress-bar/ |
| Family | 4 | 4 | 4 |
| Library | vanilla | vanilla | vanilla |
| Logic | `[data-dz]`. A real file input is stretched over the zone at opacity 0, so click, Enter, Space, and drop hit it. `change` skips a file whose name and size match one already kept, then rejects type (`accept`, message from `data-types`), size (`data-max-size`), and count (`data-max-files`, or 1 when the input is not `multiple`). A `DataTransfer` writes the kept list back onto `input.files`. Each row is a template: extension badge, name, formatted size, Remove. Remove splices, re-syncs, and focuses the next Remove or the input. | Same checks, plus image MIME types. `URL.createObjectURL` is stored in a Map and revoked on remove. Gallery (`data-ip="gallery"`) inserts thumbnails before the add tile; CSS `:first-child` marks the first photo Cover; the count reads “N of max”. Cover (`data-ip="cover"`) replaces the previous file and revokes its URL. Replace is the input still covering the zone. | `[data-q]`. Each accepted file becomes a row that starts a fake upload at once. `input.value` is cleared so the same file can be picked again; the queue owns the files and does not write them back. `simulate` adds 160000–300000 bytes every 150 ms. Every third file (`added % 3 === 0`) fails once at 45%. The comment says to replace `simulate` with `XMLHttpRequest` `upload.onprogress`. |
| Modes | Pointer and touch through the native input. Keyboard: Enter and Space on the input. Drop is the browser’s, because the input is under the pointer. `dragenter` sets `data-drag`; `dragleave` and `drop` clear it. | Same as the drop zone. | Button opens a hidden input. Cancel, Retry, and Remove are buttons. |
| Data and states | Empty list is hidden with `:empty`. Errors go in `id="{input.id}-error"`, hidden when empty. Kinds `pdf`, `image`, `sheet`, and `file` paint the badge. | Gallery count and Cover badge. Cover preview and bar are hidden when empty; `data-filled` on the zone. | `data-status` is `uploading`, `done`, or `error`. Text is “{loaded} of {size} · pct%”, “✓ Uploaded · size”, or “Upload failed: connection lost”. Summary `[data-q-summary]`: “No uploads yet”, “Uploading N files · M done”, “N uploaded, M failed”, “All N files uploaded”. |
| Accessibility | `[data-dz-live]` is `aria-live="polite"`. Remove says “Removed {name}. N left.” or “No files selected.” | Same live region and error id. | Progress uses a progress element or `aria-valuenow`, and `--p` paints a ring. If the row had focus, focus moves to the action for the new status. |
| Engine | VeneerIntake | VeneerIntake | VeneerIntake |
| Improvement | Type, size, and count checks; skip duplicates; write the shown files back onto the input; move focus after remove; speak the result. | Object-URL previews, revoke on remove, cover versus gallery, first-item cover, “N of max”. | Per-file queue, progress, retry, cancel, summary counts, and focus that follows the status action. The demo network is fake. |
| Confidence | code | code | code |

## Family 5, overlays

`glassmorphism-modals-and-toasts` is not repeated. The first pass already listed one Escape handler for tips and disclosure menus, and native `showModal`.

| Field | Basic modals | Bottom and side sheets | Nested dropdown submenus |
|---|---|---|---|
| Source | https://uicookies.com/snippets/basic-modals/ | https://uicookies.com/snippets/bottom-side-sheets/ | https://uicookies.com/snippets/nested-dropdown-submenus/ |
| Family | 5 | 5 | 5 |
| Library | vanilla on the CSS copy. Bootstrap copy uses the Bootstrap 5.3.8 JS bundle. | vanilla on the CSS copy. Bootstrap copy uses the Modal plugin (`data-bs-toggle="modal"`, `data-bs-dismiss`). | vanilla APG menu. Bootstrap copy uses the Dropdown plugin. |
| Logic | `[data-open="dialog-id"]` calls `showModal()`. One `close` listener returns focus to the trigger. A click whose target is the dialog itself calls `dialog.close()`, because the form fills the box and the backdrop click lands on the dialog. `form method="dialog"` closes with no script. | Same `showModal`, backdrop click, and focus return. `[data-clear]` unticks every checkbox and empties text fields in that form; the sheet stays open. CSS: bottom sheet, side sheet, and a sheet that becomes a centered dialog from 640 px, with safe-area padding. | Trigger has `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls`. Click toggles the top menu. A keyboard click (`detail === 0`) moves focus inside. ArrowDown and ArrowUp on a closed trigger open the first or last item. Inside, ArrowUp and ArrowDown wrap, Home and End jump, type-ahead matches the first letter and wraps. ArrowRight opens a submenu on its first item. ArrowLeft or Escape closes the submenu and focuses the parent. Tab closes all. Space on a link clicks it. `menuitemcheckbox` toggles `aria-checked` and stays open. `menuitemradio` sets the group. `pointerenter` on a submenu item opens it. `pointerleave` closes after 250 ms. Disabled items are skipped. |
| Modes | Pointer click. Escape is native on `dialog`. | Same, plus Clear. | Pointer, including hover with the 250 ms delay (not touch). Keys: arrows, Home, End, letters, Escape, Tab, Space. |
| Data and states | Open or closed. Native dialog makes the page inert. | Open or closed. Filter fields can be cleared while open. | Open, submenu open, checkbox checked, radio selected. |
| Accessibility | Native focus trap, Escape, and inert page. Focus returns to the trigger. | Same. | Menu roles. Type-ahead. Checkbox and radio items. |
| Engine | Bootstrap Modal. No Veneer modal engine. VeneerConfirm is two-press confirm. | Bootstrap Modal | Bootstrap Dropdown |
| Improvement | Backdrop-click close and `method="dialog"` are new. `showModal` itself is already listed. | Same dialog contract, plus clear-all that leaves the sheet open, and a sheet that is a dialog on a wide viewport. | Nested submenus, type-ahead, checkbox and radio items that stay open, and a hover close delay. |
| Confidence | code | code | code |

| Field | Right-click context menu | Rich tooltips and popovers | Shortcut tooltips and coach marks |
|---|---|---|---|
| Source | https://uicookies.com/snippets/right-click-context-menu/ | https://uicookies.com/snippets/rich-tooltips-and-popovers/ | https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/ |
| Family | 5 | 5 | 5 |
| Library | vanilla | vanilla on the CSS copy. Bootstrap copy uses Tooltip and Popover. | Bootstrap Tooltip and Popover |
| Logic | Zone is `role="region"` and `tabindex="0"`. `contextmenu` calls `preventDefault` and opens at `clientX` and `clientY`, clamped 8 px from the edges, then focuses the first `menuitem`. Shift+F10 or the ContextMenu key opens at the zone’s top-left plus 24 px. Touch `pointerdown` starts a 500 ms timer; `pointerup`, `pointerleave`, and `pointercancel` clear it. Menu keys: ArrowUp and ArrowDown wrap, Home and End, Escape or Tab close and focus the zone. A click on a `menuitem` closes and refocuses. `focusout` to outside closes without refocus. `pointerdown` outside closes. `resize` closes. | Hovercards `.tt`: `pointerenter` and `focusin` open one and close the others. Fit sets `--tt-nudge` so the tip stays 8 px inside the viewport. Touch `pointerdown` toggles `is-open`. Escape on `:hover`, `:focus-within`, or `.is-open` removes `is-open`, adds `is-dismissed`, and if focus was inside the card returns it to the first child. Click popovers use the `popover` attribute, so Escape, outside click, and focus are native. The script places the popover under the button on toggle and on scroll and resize, and sets `--arrow-x`. `[data-copy]` writes `navigator.clipboard` and sets `role="status"` to “Link copied”; the catch leaves it empty. | Tooltips: `trigger: 'manual'`, `animation: false`, `offset: [0, 10]`, `allowList` adds `kbd`. Open on `mouseenter` and focus. The tip stays open while the pointer is on it. `mouseleave` hides after 150 ms unless the trigger is focused. Blur hides unless `:hover`. `pointerdown` outside hides all. Coach tour: one Popover per `[data-tour-step]`, manual, `role="dialog"` template with a labelled header. Next, Back, Skip, and Done. Next focuses the new tip. `tabIndex = -1` is set in script because the sanitizer strips `tabindex`. Skip, Done, and Escape call `end`; if focus was inside the tip it returns to `[data-tour-start]`. `aria-expanded` on the start button. `inserted.bs.popover` removes `aria-describedby` from the target. |
| Modes | Secondary click, long-press, Shift+F10, ContextMenu key, arrows, Home, End, Escape, Tab. | Pointer hover, keyboard focus, touch tap, Escape. Popover is native. | Pointer hover, focus, tap, Escape. Tour: Next, Back, Skip, Done, Escape. |
| Data and states | Open at a point, or closed. Shortcut text in `kbd` is `aria-hidden` and is not executed. | One hovercard open. `is-dismissed` after Escape. Copy status. | Tooltip open or closed. Tour index `cur`, or `-1` when ended. Parent gets `is-current`. |
| Accessibility | `menuitem` buttons, `tabindex="-1"`, roving focus, focus returns to the zone. | Comment cites WCAG 1.4.13. Escape returns focus. Copy uses `role="status"`. | Buttons have `aria-keyshortcuts` and `aria-label`. The visible shortcut is `aria-hidden` with visually hidden key names. Tour popover is `role="dialog"`. |
| Engine | none. Bootstrap Dropdown needs a toggle. | Bootstrap Tip. The copy action is smaller than VeneerCopier. | Bootstrap Tip. No coach-mark engine. |
| Improvement | A menu at the pointer, 500 ms long-press, Shift+F10 and the Menu key, and roving focus. | Hovercard that dismisses with Escape and returns focus, viewport nudge, and a copy-link status. The shared Escape-for-tips idea is already listed. | Shortcut tips that stay open under the pointer, and a stepped tour that moves focus to each step and returns it on Escape. |
| Confidence | code | code | code |

## Family 9, layout interaction

| Field | Resizable table columns | Retro desktop windows | Before and after sliders | Vertical and hover sliders |
|---|---|---|---|---|
| Source | https://uicookies.com/snippets/resizable-table-columns/ | https://uicookies.com/snippets/retro-desktop-with-draggable-windows/ | https://uicookies.com/snippets/classic-before-after-image-sliders/ | https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/ |
| Family | 9 and 8 | 9 | 9 | 9 |
| Library | vanilla | vanilla. A separate media-player script is on the same page. | vanilla | vanilla |
| Logic | `table-layout: fixed`. Widths live on `col`. On load each `col` is pinned to the rendered `th` width so the first move does not snap. `setWidth` clamps 90–480, rounds, and sets `aria-valuenow` and `aria-valuetext` to “{w} pixels”. `pointerdown` calls `preventDefault` and `setPointerCapture`. `pointermove` applies the delta from `startX`. `pointerup` and `pointercancel` clear. ArrowLeft and ArrowRight step 12 px, or 40 with Shift. The Amount column has no grip. | `[data-retro-desktop]`, windows `[data-win]`. Drag only when `matchMedia` is min-width 761 px. Title bar `[data-drag]` `pointerdown` on button 0 captures the pointer and moves by offset, clamped inside `[data-desk-area]`. `[data-move]` Arrow keys step 16, Shift 64. `pointerdown` or `focusin` raises z-index, sets `data-idle` on other bars, and `aria-pressed` on the task button. `[data-open]` shows the window and focuses the mover. `[data-min]` hides the window, clears `aria-pressed`, and focuses the task button. `[data-close]` hides the window and the task item, then focuses the icon. A task button shows a hidden window, hides an already pressed one, or else activates and focuses the mover. `[data-desk-clock]` updates every 15 s and sets `datetime`. | `[data-compare]`. A native range, 0–100, is stretched over the photos. `input` copies `range.value` into `--v`, which drives `clip-path` and the divider, and sets `aria-valuetext` to “{100 − value}% after”. No pointer-event code. | Same `--v` sync. `[data-vertical]` turns the range with `writing-mode: vertical-lr` and `direction: rtl`, and the spoken value is “{value}% after”, so Up reveals more of the after photo. `[data-hover]` on `pointermove` maps `clientX` to the range only when `pointerType === 'mouse'`. |
| Modes | Pointer drag, `touch-action: none`. Keys: ArrowLeft, ArrowRight, Shift for the large step. | Pointer drag of the title bar. Arrow keys and Shift+Arrow. Taskbar click. | Native range: pointer, touch, arrows, Home, End. | Same, plus mouse hover that does not require a click. Touch and pen are ignored by the hover listener. |
| Data and states | Width 90–480. Last column fixed. Horizontal scroller is `role="region"` `tabindex="0"`. | Window shown, minimized, or closed. Drag disabled when stacked. Player: seek range, Play and Pause label swap, +1 s until max, Stop resets. | Divider 0–100. Before and After pills fade as the divider reaches them. | Vertical share of “after”, or hover position. |
| Accessibility | Grip is `role="separator"` `tabindex="0"` `aria-orientation="vertical"` `aria-valuemin="90"` `aria-valuemax="480"` and `aria-label` “Resize the {name} column”. | Task button `aria-pressed`. Clock `datetime`. Mover takes focus. | `aria-label` on the range names the two photos. `aria-valuetext` is the percent after. Tags are `aria-hidden`. | Same, with the vertical percent. |
| Engine | VeneerResizer and VeneerTable | none. VeneerFullscreen and VeneerSplitter are different. | none. The control is a range, not VeneerSplitter. | none |
| Improvement | Keyboard step with a Shift multiplier, spoken pixel value, min and max, and pinning the rendered width before the first drag. | Draggable windows, z-order, a taskbar, keyboard nudge, and focus return on minimize and close. | A comparison driven by a native range and one custom property, with a spoken percent. | Upright range and mouse-only hover that leaves touch scrolling alone. |
| Confidence | code | code | code | code |

## Family 10, media and carousel

| Field | Hero image carousels | Autoplay carousel progress | Thumbnail gallery carousels |
|---|---|---|---|
| Source | https://uicookies.com/snippets/hero-image-carousels/ | https://uicookies.com/snippets/autoplay-carousel-progress/ | https://uicookies.com/snippets/thumbnail-gallery-carousels/ |
| Family | 10 | 10 | 10 |
| Library | vanilla scroll-snap. Bootstrap copy uses the Carousel plugin (`data-bs-slide`, `aria-roledescription="slide"`, `aria-live="polite"`). | same scroll-snap script, plus autoplay | same `[data-carousel]` script |
| Logic | The track scrolls and swipes with no script. The script reveals `[data-controls]`, wires previous, next, and dots, and sets `aria-current` from `scrollLeft` divided by the step. `data-loop` wraps at the ends; otherwise previous and next get `aria-disabled`. `perView` comes from the slide width, so a multi-card track moves by a page. `scrollTo` is smooth unless `prefers-reduced-motion`. The scroll listener uses `requestAnimationFrame`. | CSS animation `pr-fill` runs on the current segment for `--pr-interval`. `animationend` on the current dot calls `move(1)`. Hover, `focus-within`, or `.is-paused` sets `animation-play-state`. The Play button toggles `is-paused` and the `aria-label` between Play and Pause slideshow. Dots before the current one get `data-done`. A manual essay variant sets `--progress` to `(i + 1) / slides.length` and `[data-count]` zero-padded. | Thumbnails are `[data-dot]` buttons. `aria-current` draws an inset ring. Side thumbs become a row under 640 px. |
| Modes | Pointer, swipe, previous, next, dots. | Same, plus hover, focus, and the pause button. | Same, with thumbnail buttons. |
| Data and states | Index from scroll position. Loop, or disabled ends. Controls hidden until the script runs. | Playing or paused. Segment progress. Slide counter. | Current thumbnail. |
| Accessibility | `aria-current` on the active dot. `aria-disabled` on ends when not looping. | Pause button name swaps. | `aria-current` on the current thumbnail. |
| Engine | Bootstrap Carousel | Bootstrap Carousel | Bootstrap Carousel |
| Improvement | Scroll-snap as the swipe engine, controls hidden until script, instant scroll under reduced motion, and loop versus disabled ends. | Autoplay driven by CSS animation end, pause on hover, focus, and a button, plus story segments and a counter. | A thumbnail strip as the dot control, a current ring, and a side column that reflows. |
| Confidence | code | code | code |

## Family 11, time and live

| Field | Countdown timers | Stopwatch with laps | Live ticking counters | Analogue clocks |
|---|---|---|---|---|
| Source | https://uicookies.com/snippets/countdown-timers/ | https://uicookies.com/snippets/stopwatch-with-laps/ | https://uicookies.com/snippets/live-ticking-counters/ | https://uicookies.com/snippets/analogue-clocks/ |
| Family | 11 | 11 | 11 | 11 |
| Library | vanilla | vanilla | vanilla | vanilla |
| Logic | `COUNTDOWN_TARGET` is `Date.now()` plus 32 days and 7 hours. The comment shows a fixed `Date`. `tick` sets `left` to `max(0, target − Date.now())`, splits days, hours, minutes, and seconds, and writes `[data-show]` for `d`, `h`, `m`, `s`, and `inline`. `[data-say]` updates at most once a minute. `setTimeout` aligns to the next second (`1000 − Date.now() % 1000`) and stops when `left` is 0. | Elapsed is banked time plus, when running, `Date.now() − started`. `requestAnimationFrame` redraws only while running. Start and Stop toggle the button text. Lap prepends “Lap N — mm:ss.t” and sets `tabindex="0"` on the list once it has entries. Reset clears banked time, laps, and tabindex. Lap is ignored when elapsed is 0. Spoken form is minutes plus tenths. | `[data-live]` with `data-rate` units per second. The value is `(Date.now() − t0) * rate`, so a pause stays correct. The initial number is parsed out of the element so no-JS still shows the load-time value. `data-raised` caps at `data-goal` and sets `[data-bar]` width. `data-to-go` counts down. `[data-countdown]` uses `data-ends` or `data-seconds`. `[data-live-pause]` is hidden until script, toggles `data-paused`, and swaps Pause and Resume. `[data-live-state]` is Live or Paused. `IntersectionObserver` skips off-screen cards. `document.hidden` skips the tab. Interval is 250 ms. `Intl.NumberFormat` uses `documentElement.lang`. | Each second sets `--s` to `s * 6deg`, `--m` to `m * 6 + s * 0.1`, and `--h` to `(h % 12) * 30 + m * 0.5`. The timeout aligns to the second. |
| Modes | None. It runs until zero. | Start, Stop, Lap, Reset. | Pause and Resume. | None. |
| Data and states | Remaining time, then stopped at zero. | Running or stopped, banked elapsed, lap list. | Rate, goal, paused, hidden tab, off-screen. | Hours, minutes, seconds as angles. |
| Accessibility | Visible numbers are `aria-hidden`. `[data-say]` is not a live region. It says “N days, N hours and N minutes” at most once a minute. | `[data-say]` is polite: “Started”, “Stopped at …”, the lap, “Reset”. The display is not spoken every frame. | Numbers are not live regions. Pause label and Live or Paused state. | `role="img"` and `aria-label` “Clock showing h:mm AM/PM”, rewritten when the minute changes, not a live region. |
| Engine | none. VeneerTime is relative time. | none | none. VeneerFollow is a log tail. | none |
| Improvement | A countdown to a Date, second-aligned so a background tab stays correct, and minute-precision text that is not a live region. | A stopwatch with a pause bank, laps, frame redraw, and announcements that do not speak every tick. | Rate-based counters, pause when off-screen or the tab is hidden, an explicit pause, a goal bar, and a countdown in the same card. | A decorative clock whose name updates once a minute. |
| Confidence | code | code | code | code |

The retro desktop clock is a 15 s readout on the family 9 page. It is not a separate family 11 snippet.

## Family 12, input widgets

| Field | Price range slider | Basic range sliders | Date picker input |
|---|---|---|---|
| Source | https://uicookies.com/snippets/price-range-slider/ | https://uicookies.com/snippets/basic-range-sliders/ | https://uicookies.com/snippets/date-picker-input/ |
| Family | 12 | 12 | 12 |
| Library | vanilla, two native ranges | vanilla, one native range | vanilla. The Bootstrap copy says the same small script runs the dialog. |
| Logic | The moved thumb is clamped so min stays at or below max. `--lo` and `--hi` are fractions for the painted range. When the thumbs meet and the position is past 0.5, the min thumb gets `z-index: 2`. `output[for=id]` and `aria-valuetext` use `fmt`: `data-format="time"` is HH:MM, otherwise a dollar amount from `toLocaleString`. `.pr-sum` reads “lo – hi”. Histogram bars `[data-in]` when their center is inside the span. Demos: nightly price 0–1000 step 10, home price with a histogram, departure time. | `--p` is `(value − min) / (max − min)` and paints the fill and a bubble. Output text is prefix, `toLocaleString`, and suffix. `aria-valuetext` matches. Arrows, Page Up, Page Down, Home, and End are the browser’s. | Button is `aria-haspopup="dialog"`. A hidden input stores ISO `yyyy-mm-dd`. The visible value is an en-GB long date, or “Select a date” with `data-empty`. The dialog is `role="dialog"` `aria-modal`, a grid of day buttons, Monday-first `((getDay() + 6) % 7)`. Keys: arrows move ±1 or ±7, Home and End move within the week, PageUp and PageDown move a month and clamp the day to the month length, Escape closes and focuses the field, Tab cycles the buttons. Enter and Space are native button activation. Clear and Today are buttons. An outside click closes when the target is still connected. |
| Modes | Pointer, touch, and native range keys on each thumb. | Pointer, touch, and native range keys. | Pointer. Keys listed above. |
| Data and states | Low, high, histogram membership, time or money format. | One value, prefix, suffix. | Empty or a selected date. Month shown in the dialog. |
| Accessibility | `aria-valuetext` and `output`. | `aria-valuetext` and `output`. | `aria-pressed` on the selected day, `aria-current="date"` on today, `aria-label` the full date. Month title is `aria-live="polite"`. |
| Engine | none | none | none |
| Improvement | Dual thumbs with a collision rule, a histogram, time versus money format, and paired outputs. | A formatted `aria-valuetext` and a bubble tied to one custom property. | A calendar dialog, grid keyboard, a hidden ISO value separate from the label, and Clear and Today. |
| Confidence | code | code | code |

## Named snippets outside those families

| Field | Assign to targets | Tag multiselect | Sticky table of contents | Docs sidebar scroll spy |
|---|---|---|---|---|
| Source | https://uicookies.com/snippets/drag-and-drop-assign-to-targets/ | https://uicookies.com/snippets/tag-multiselect-inputs/ | https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/ | https://uicookies.com/snippets/docs-sidebars-scroll-spy/ |
| Family | 1 | 3 | 6 | 6 |
| Library | vanilla. Same `[data-dd]` engine as the nested list page, plus a sprint listener. | vanilla | vanilla. Bootstrap copy uses Scrollspy. | vanilla. Bootstrap copy uses Scrollspy. |
| Logic | People: `data-dd="wrap"`, lists `data-dd-list="people"`, Design max 3, Engineering 4, Research 2, unassigned pool uncapped. `data-dd-zone` makes the whole team box the hit target. An empty list with `data-empty` shows “Drop people here”. A full list refuses the insert and `data-full` paints red through `:has()`. Counts are `[data-dd-count]`. Sprint: a separate root, backlog and sprint, `data-capacity` on the sprint list, items `data-points`. A `dd:change` listener sums points, sets the bar to `min(100, pts / cap * 100)`, and the note to “Over capacity by N points” or “N points free”, and toggles `data-over-capacity`. Left and Right move to the previous or next list of the same group at the same index. A full target is announced. | A hidden `select multiple` is the form value and stays visible if the script does not run. Chips come from `selectedOptions`, each with “Remove {text}”. `data-max` (demo 5) shows “N / max”, sets `data-full`, sets unselected options `aria-disabled`, and says “You can pick up to N”. The filter wraps the match in `mark`. `data-create` email: Enter or comma adds a valid email that is not already an option, as a new `Option` with `data-new`, so form reset drops it. Down and Up wrap. Alt+Down opens without moving. Enter toggles the active option, creates an email, or matches an exact name. Escape closes or clears the text. Backspace on an empty field deselects the last option. Tab closes. Left, Right, Home, and End clear the active option. `pointermove` moves the active option. Click toggles and keeps that option active. Chip remove refocuses the input. `pointerdown` outside closes. `mousedown` on the popup calls `preventDefault` so focus stays in the input. A click on the field that is not a button focuses the input and opens. Form reset re-renders. | The current section is the last whose top has passed 30% of the viewport height. Within 2 px of the bottom, the last section wins. A click marks at once and locks updates for 150 ms. Scroll is passive and uses `requestAnimationFrame`. Resize updates too. The sticky contents is static under 760 px. Anchors work with no script. Bootstrap: `data-bs-spy="scroll"`, `data-bs-root-margin="0px 0px -70%"`, `data-bs-target`. `activate.bs.scrollspy` copies `.active` onto `aria-current`. | `[data-spy]` points at a scrolling article id. The line is the scroller top plus 72 px. The current link is the last target whose top is at or above that line, or the last link if the scroller is at the bottom. Green finished steps are CSS `:has()` from the one current link, not script. The article is `tabindex="0"` and labelled. Step numbers are hidden and “Step N:” is text. Smooth scroll is off under reduced motion. The on-this-page column hides below 900 px. |
| Modes | Pointer, touch, pen, and keyboard, from the shared engine. Left and Right transfer. | Pointer and the keys above. | Click and scroll. | Scroll inside the article. |
| Data and states | Per-list max, empty, full, point total, over capacity. Over capacity warns. It does not refuse the drop. | Chips, max, filter, new email option. | Current section, click-lock. | Current link, passed steps from `:has()`. |
| Accessibility | Handle “Move {name}”, `aria-pressed`, an assertive live region cleared and set after 60 ms. Example: “Felix Wu moved to Design, position 1 of 3.” | `role="status"`: “{name} added” or removed and “N selected”, suggestion counts, “No matches”, “Press Enter to add {email}”. Combobox. | `aria-current="true"`. | `aria-current="true"`. |
| Engine | VeneerDrag | VeneerTagger and VeneerCombobox | Bootstrap Scrollspy. No Veneer scrollspy. | Bootstrap Scrollspy |
| Improvement | Named-target assignment and a point budget that warns when over. Already listed on the shared engine: per-list capacity refusal, Left and Right transfer, `dd:change` with no payload, `[data-dd-zone]`, and live counts. | Chips inside the field, email create, Backspace removing the last chip, a max that sets `aria-disabled`, match highlight, and suggestion counts. This page’s script does not implement Ctrl+A. | A 30% line, a 150 ms click lock, last section at the bottom, and copying Bootstrap’s active class onto `aria-current`. | Scrollspy inside a nested scroller, and passed steps painted from `:has()` of one current link. |
| Confidence | code | code | code | code |

## Card 324, direction-aware hover

| Field | Value |
|---|---|
| Source | https://uicookies.com/snippets/direction-aware-cursor-hover-effects/ |
| Family | other. Pointer hover, not one of the six families. |
| Library | vanilla |
| Logic | Mouse only, and off when `prefers-reduced-motion` matches. `[data-direction]`: on `pointerenter` and `pointerleave`, the nearer edge sets `--da-x` and `--da-y` to `-100%` or `100%`, `data-da` becomes `in` or `out`, and the overlay animation is restarted by clearing it and reading `offsetWidth`. `[data-spotlight]` and `[data-glow-group]` write `--px` and `--py` from the pointer. `[data-tilt]` sets `--rx` up to 12 deg, `--ry` up to 14 deg, and glare `--gx` and `--gy`; `pointerleave` removes those properties. Touch, keyboard, and reduced motion use the static CSS hover. |
| Modes | Mouse pointer. Keyboard focus uses CSS only. |
| Data and states | Enter edge, spotlight position, tilt angles. |
| Accessibility | Cards are links. Focus shows an outline and the static state. Touch uses a bottom caption instead of the sliding overlay. |
| Engine | none |
| Improvement | Hover that records the entry edge and the pointer, and that leaves a complete static state when there is no mouse. |
| Confidence | code |

## Not opened

These sit in the six families, are not marked static in the first pass, and this pass did not fetch them. Status is not fetched. They are not rows.

| Family | URL | Status |
|---|---|---|
| 4 | https://uicookies.com/snippets/styled-file-input-css/ | not fetched |
| 4 | https://uicookies.com/snippets/avatar-upload-css/ | not fetched |
| 4 | https://uicookies.com/snippets/file-attachment-ui/ | not fetched |
| 4 | https://uicookies.com/snippets/dark-file-upload/ | not fetched |
| 4 | https://uicookies.com/snippets/file-upload-status-cards/ | not fetched |
| 4 | https://uicookies.com/snippets/upload-progress-bars/ | not fetched |
| 5 | https://uicookies.com/snippets/action-dropdown-menus/ | not fetched |
| 5 | https://uicookies.com/snippets/account-dropdown-menus/ | not fetched |
| 5 | https://uicookies.com/snippets/split-button-dropdowns/ | not fetched |
| 5 | https://uicookies.com/snippets/navbar-dropdown-menus/ | not fetched |
| 5 | https://uicookies.com/snippets/overflow-context-menus/ | not fetched |
| 5 | https://uicookies.com/snippets/dark-dropdown-menus/ | not fetched |
| 5 | https://uicookies.com/snippets/form-modals/ | not fetched |
| 5 | https://uicookies.com/snippets/media-modals/ | not fetched |
| 5 | https://uicookies.com/snippets/multi-step-onboarding-modals/ | not fetched |
| 5 | https://uicookies.com/snippets/dark-modals/ | not fetched |
| 5 | https://uicookies.com/snippets/basic-tooltips/ | not fetched |
| 5 | https://uicookies.com/snippets/icon-button-tooltips/ | not fetched |
| 5 | https://uicookies.com/snippets/themed-tooltips/ | not fetched |
| 5 | https://uicookies.com/snippets/animated-tooltips/ | not fetched |
| 5 | https://uicookies.com/snippets/dark-ui-tooltips/ | not fetched |
| 5 | https://uicookies.com/snippets/notification-bell-dropdown/ | not fetched |
| 5 | https://uicookies.com/snippets/whats-new-changelog-popover/ | not fetched |
| 5 | https://uicookies.com/snippets/session-expired-login-modal/ | not fetched |
| 5 | https://uicookies.com/snippets/lightbox-image-galleries/ | not fetched |
| 5 | https://uicookies.com/snippets/mini-cart-dropdowns/ | not fetched |
| 9 | https://uicookies.com/snippets/shrinking-sticky-header/ | not fetched |
| 9 | https://uicookies.com/snippets/glass-pill-sticky-header/ | not fetched |
| 9 | https://uicookies.com/snippets/sticky-cookie-bar/ | not fetched |
| 9 | https://uicookies.com/snippets/sticky-header-table/ | not fetched |
| 9 | https://uicookies.com/snippets/sticky-scrollytelling/ | not fetched |
| 9 | https://uicookies.com/snippets/header-with-reading-progress/ | not fetched |
| 10 | https://uicookies.com/snippets/product-card-sliders/ | not fetched |
| 10 | https://uicookies.com/snippets/testimonial-sliders/ | not fetched |
| 10 | https://uicookies.com/snippets/dark-carousels/ | not fetched |
| 10 | https://uicookies.com/snippets/3d-carousel-rings/ | not fetched |
| 10 | https://uicookies.com/snippets/multi-card-testimonial-slider/ | not fetched |
| 11 | https://uicookies.com/snippets/digital-clocks/ | not fetched |
| 11 | https://uicookies.com/snippets/flip-clock/ | not fetched |
| 11 | https://uicookies.com/snippets/world-clocks/ | not fetched |
| 11 | https://uicookies.com/snippets/neon-clocks/ | not fetched |
| 11 | https://uicookies.com/snippets/dashboard-clock-widgets/ | not fetched |
| 11 | https://uicookies.com/snippets/countdown-launch-page/ | not fetched |
| 11 | https://uicookies.com/snippets/event-countdown-card/ | not fetched |
| 11 | https://uicookies.com/snippets/count-up-number-counters/ | not fetched |
| 11 | https://uicookies.com/snippets/odometer-and-flip-counters/ | not fetched |
| 12 | https://uicookies.com/snippets/range-slider-tick-marks/ | not fetched |
| 12 | https://uicookies.com/snippets/volume-brightness-sliders/ | not fetched |
| 12 | https://uicookies.com/snippets/vertical-range-slider/ | not fetched |
| 12 | https://uicookies.com/snippets/step-range-slider/ | not fetched |
| 12 | https://uicookies.com/snippets/dark-range-slider/ | not fetched |
| 12 | https://uicookies.com/snippets/appointment-time-slot-picker/ | not fetched |
| 12 | https://uicookies.com/snippets/booking-range-calendar/ | not fetched |

## What these pages add

Already listed by the first pass, and seen again here: native `showModal`; one Escape path for tips; per-list `data-dd-max` refusal; Left and Right transfer; `dd:change` with no payload; `[data-dd-zone]`; live drag counts.

| Family | Capability this pass found | Source |
|---|---|---|
| 4 | Validate type, size, and count, skip a duplicate name and size, and write the kept list back onto `input.files`. | https://uicookies.com/snippets/drag-and-drop-file-upload/ |
| 4 | Speak remove and errors, and move focus to the next Remove or the input. | https://uicookies.com/snippets/drag-and-drop-file-upload/ |
| 4 | Object-URL previews, revoke on remove, cover versus gallery, first photo as cover. | https://uicookies.com/snippets/image-upload-preview/ |
| 4 | A per-file queue with progress, cancel, retry, a summary, and focus that follows the new status. The demo upload is fake. | https://uicookies.com/snippets/file-upload-progress-bar/ |
| 5 | Backdrop click closes a dialog because the click target is the dialog, and `method="dialog"` closes with no script. `showModal` is already listed. | https://uicookies.com/snippets/basic-modals/ |
| 5 | Clear filters without closing, and a sheet that becomes a centered dialog from 640 px. | https://uicookies.com/snippets/bottom-side-sheets/ |
| 5 | Nested menu: ArrowRight and ArrowLeft, type-ahead, checkbox and radio items that stay open, 250 ms hover close. | https://uicookies.com/snippets/nested-dropdown-submenus/ |
| 5 | Context menu at the pointer, 500 ms long-press, Shift+F10 and the ContextMenu key, clamped to the viewport. | https://uicookies.com/snippets/right-click-context-menu/ |
| 5 | Hovercard nudge, one open at a time, touch toggle, and a copy action that sets a status. Escape-for-tips is already listed. | https://uicookies.com/snippets/rich-tooltips-and-popovers/ |
| 5 | Shortcut tips that stay open under the pointer, and a coach-mark tour that focuses each step and returns focus on Escape. | https://uicookies.com/snippets/shortcut-tooltips-and-coach-marks/ |
| 9 | Column grip with min 90, max 480, arrow step 12, Shift step 40, spoken pixels, and a pinned starting width. | https://uicookies.com/snippets/resizable-table-columns/ |
| 9 | Windows dragged by the title bar, arrow nudge, z-order, taskbar, and focus return, only when the viewport is at least 761 px wide. | https://uicookies.com/snippets/retro-desktop-with-draggable-windows/ |
| 9 | Before and after driven by a native range copied into `--v`, with a spoken percent after. | https://uicookies.com/snippets/classic-before-after-image-sliders/ |
| 9 | Vertical range and mouse-only hover that does not capture touch. | https://uicookies.com/snippets/vertical-hover-image-comparison-sliders/ |
| 10 | Scroll-snap carousel whose script only syncs controls, with loop or disabled ends, and instant scroll under reduced motion. | https://uicookies.com/snippets/hero-image-carousels/ |
| 10 | Autoplay from CSS `animationend`, paused by hover, focus, and a button. | https://uicookies.com/snippets/autoplay-carousel-progress/ |
| 10 | Thumbnails as the dot buttons, with a current ring. | https://uicookies.com/snippets/thumbnail-gallery-carousels/ |
| 11 | Countdown to a timestamp, aligned to the next second, with minute-precision text that is not a live region. | https://uicookies.com/snippets/countdown-timers/ |
| 11 | Stopwatch with a pause bank, laps, and announcements that are not every frame. | https://uicookies.com/snippets/stopwatch-with-laps/ |
| 11 | Rate counters that pause off-screen and in a hidden tab, plus a goal bar. | https://uicookies.com/snippets/live-ticking-counters/ |
| 11 | Clock face whose accessible name changes once a minute. | https://uicookies.com/snippets/analogue-clocks/ |
| 12 | Dual range with a collision rule, histogram, and time or money text. | https://uicookies.com/snippets/price-range-slider/ |
| 12 | Single range fill and bubble from one custom property, with formatted `aria-valuetext`. | https://uicookies.com/snippets/basic-range-sliders/ |
| 12 | Calendar dialog, Monday-first grid, hidden ISO value, Clear and Today. | https://uicookies.com/snippets/date-picker-input/ |
| 1 | Assignment onto named targets, and a point budget that warns when over. The shared drag contract is already listed. | https://uicookies.com/snippets/drag-and-drop-assign-to-targets/ |
| 3 | Chips in the field, email create, Backspace on the last chip, and a max that disables further options. | https://uicookies.com/snippets/tag-multiselect-inputs/ |
| 6 | Scrollspy with a 30% line, a 150 ms click lock, and `aria-current` copied from Bootstrap’s active class. | https://uicookies.com/snippets/sticky-table-of-contents-scroll-spy/ |
| 6 | Scrollspy on a nested scroller, and passed steps from `:has()` of the current link. | https://uicookies.com/snippets/docs-sidebars-scroll-spy/ |
| other | Direction-aware overlay, spotlight, and tilt that run for the mouse only. | https://uicookies.com/snippets/direction-aware-cursor-hover-effects/ |
