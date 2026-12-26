# Rulings of design-2, ratified by the Orchestrator on 2026-12-26

Every **Drop** in this file is ratified: build nothing for a dropped part, and read the brief as if its sentence were absent.

Path keys: T = `/home/user/veneer/src/browser/types.ts`; BC = `/home/user/veneer/src/browser/constants.ts`; CC = `/home/user/veneer/src/core/constants.ts`; TN = `/home/user/veneer/.orkestrel/veneer/tenets.md`; SA = `/home/user/scaffold/AGENTS.md`; FB = `/home/user/form/src/browser/FormBinding.ts`; ST = `/home/user/veneer/src/styles`.

Rules for every table:

- Constants are `VENEER_<ENGINE>_EVENTS` and `VENEER_<ENGINE>_DEFAULTS`, the event map is `Veneer<Engine>EventMap`, and the wire name is `<event>.vn.<engine>`, as Timer has them (BC:560-572).
- Each options type with events holds `on?: ComponentHooks<…EventMap>`.
- Each leaf resolves default, plugin option, host markup, then factory option (TN:100).
- Part and option attributes carry the host prefix, as Timer's do (CC:5317-5326).

## Calendar

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerCalendar`, `VeneerCalendarInterface`, `VeneerCalendarOptions`, `createVeneerCalendar(element, options?)`, `createVeneerCalendarPlugin(options?)`, code `CALENDAR_OPTIONS` | Code: a malformed day or month, `min` after `max`, a marks id naming no element |
| Host | `data-vn-calendar` | The engine draws the `table`; no part attribute |
| Options | `month?: string` (`-month`, default the present month); `min?`, `max?: string` (`-min`, `-max`); `range?: boolean` (`-range`, default `false`); `refuse?: (day: string) => boolean` (`-refuse`, days separated by spaces); `marks?: ReadonlyMap<string, number>` (`-marks`, the id of an element whose `time[datetime]` children it counts by day); `describe?: (count: number) => string` (script only, default `describeCalendarCount`) | A day is `YYYY-MM-DD`, a month `YYYY-MM` |
| Commands | `--previous`, `--next`, `--today` | `commandfor` the host |
| Members | `value: VeneerCalendarRange \| undefined`; `month: string`; `select(day: string): boolean`; `clear(): void`; `refresh(): void` | `VeneerCalendarRange { start: string; end: string }`; one day has equal ends |
| Events | `select` (cancelable) `{ value: VeneerCalendarRange }`; `change` `{ value: VeneerCalendarRange \| undefined }`; `view` `{ month: string }` | |
| Classes | `calendar` (seven equal columns); `calendar-day` (a 2.5rem square button with the pack ring); `calendar-day-between`; `calendar-day-outside` (secondary ink); `calendar-day-marked` (a dot, `forced-fill`); `active` on a chosen day or range end | |
| Helpers | `readCalendarMarkup`, `describeCalendarCount` | |

- **Siblings.** `select`, `change`, `clear`, `refresh`, and `value` follow Combobox (T:4820-4842, 4896-4898), so the lane's `choose` leaves. `refuse` follows Drag (T:3418), `min` and `max` Splitter (CC:5292-5293), `describe(count)` `describeToasterCount` (`/home/user/veneer/src/browser/helpers.ts:816`), and the code `TIMER_OPTIONS` (CC:5432).
- **Departure.** `range` replaces `-choice`: "Binary switches are booleans" (SA:55), and `choice` names the chosen value in Mode (T:3592).
- **Range over a refused day: no.** A second press whose span holds a refused day, or leaves `min` to `max`, takes no choice. The calendar brief says a refused day "takes no choice", and a day between the ends is chosen.
- **Field writes: none. Drop** `-fields` and the field specimen. A month that writes a field is the date picker row `uicookies-99` refuses under B1 (`/home/user/veneer/tests/fixtures/matrices/uicookies.md:184`); row 98 owes a grid of entries (line 183). The application copies `change` (TN:93). The day specimen names its choice in its status line.
- **First-day option: none.** Read `new Intl.Locale(lang).getWeekInfo().firstDay` through a guard, with Monday where the browser reports none. The `lang="de"` specimen needs no more.
- **Date type: `string`.** The tree handles dates through `Date` and `Intl` alone (`/home/user/veneer/src/browser/VeneerTime.ts:90,154`), and `package.json:215` declares only Node. Whether `Temporal` stands is unsettled. A case reading `typeof Temporal` under the Chromium 141 leg the guide cites (`/home/user/veneer/guides/veneer.md:3087`) settles it. The public type needs none.
- **Paint.** A chosen day and both range ends take `active`. `calendar-day-between` takes the checked-item paint P6 admits, primary-subtle fill with primary border (TN:77). Today is `[aria-current='date']` and a refused day `[aria-disabled='true']`, with no class, as `steps` keys ARIA (ST`/components/_steps.scss:21`). Seven 2.5rem columns fit 390 px (TN:110).
- **Drop.**
  - The "nothing" arm of choice: no specimen, and an inert day button fails H6.
  - A mark's short text: `describe` words the count.
  - The classes `-today`, `-start`, and `-end`: no paint differs.
  - The lane's `view()` method and `active` member: no consumer (SA:65).

## Wizard

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerWizard`, `VeneerWizardInterface`, `VeneerWizardOptions`, `createVeneerWizard(element: HTMLFormElement, options?)`, `createVeneerWizardPlugin(options?)`, code `WIZARD_ANATOMY` | Code: no `form`, no step, a step without `legend`, a marker count that differs |
| Host and parts | `form[data-vn-wizard]`; `data-vn-wizard-step` on each step `fieldset`; `data-vn-wizard-markers` on the `steps` list; `data-vn-wizard-status` on the polite line | Each marker holds one authored `button` |
| Options | `describe?: VeneerWizardDescribeHandler` (script only, default `describeWizardNotice`) | No markup option |
| Commands | `--previous`, `--next` | |
| Members | `step: HTMLFieldSetElement`; `show(step: HTMLFieldSetElement): boolean` | |
| Events | `move` (cancelable) and `change`, each `VeneerWizardMove { from: HTMLFieldSetElement; to: HTMLFieldSetElement }` | A refused check emits neither |
| Classes | None added | Reads `steps`; writes `was-validated` |
| Helpers | `describeWizardNotice(notice)`, with `VeneerWizardNotice { reason: 'step' \| 'refusal' \| 'completed'; label: string; position: number; total: number; count: number }` | |

- **Siblings.** `move` then `change` follows Tree (T:279-287), `from` and `to` Combobox (T:4860-4862), the notice Tagger (T:4923-4940), and the code `TREE_ANATOMY`. The engine disables each unfinished marker's authored button, as Drag's availability writes `disabled` (T:3428).
- **Checks.** The verdict is native validity alone: each step control with `willValidate` and an invalid `validity`. `FormBinding` writes every document error into custom validity (FB:432-434), so one path serves both forms.
- **Presentation.** The constructor takes `forms: ComponentContext<VeneerFormInterface>`, as Tree takes `drags` (`/home/user/veneer/src/browser/VeneerTree.ts:84-88`).
  - With a live `VeneerForm`, the wizard calls `document.touch(name)` on each refused field; the binding repaints on `touch` (FB:110) and shows feedback (FB:413-436).
  - Without one, it writes `was-validated` on the step.
  - It never calls `submit()` or `prepare()`, which check every field (`/home/user/form/src/core/types.ts:652-664`).
- **Drop: the session option.** E1 gives persistence to the application (TN:93), no specimen names it, and a checkout would store card answers.
- **Drop: the engine-drawn review.** Wording a password or a file as an answer is policy (SA:68). The review is an authored step that the page fills on `change`; its Edit buttons call `show(step)`.
- **Risk.** A final submit refused in a hidden step needs the application's `reveal` hook to call `show` (`/home/user/form/src/browser/types.ts:36`).

## Password

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerPassword`, `VeneerPasswordInterface`, `VeneerPasswordOptions`, `createVeneerPassword(element, options?)`, `createVeneerPasswordPlugin(options?)`, code `PASSWORD_ANATOMY` | Code: no single password input, an unknown rule, a field id naming nothing, `length` without `minlength` |
| Host and parts | `data-vn-password` wrapper; `-rule` (value: the rule name); `-field` (id of the other field); `-required`; `-word` (inside a rule, takes its state word); `-meter` (native `meter`); `-level` (level word); `-caps` (hint) | |
| Options | `duration?: number` (`-duration`, the milliseconds revealed text outlasts focus, default 5000); `describe?: VeneerPasswordDescribeHandler` (default `describePasswordNotice`) | |
| Command | `--reveal` | Projects `aria-pressed` |
| Members | `input: HTMLInputElement`; `state: VeneerPasswordState`; `reveal(): boolean`; `conceal(): boolean` | |
| Event | `state` (not cancelable): `VeneerPasswordState { revealed: boolean; caps: boolean; level: number; total: number; valid: boolean }` | |
| Classes | `form-rule` (a rule line with its glyph and tint); the engine writes `is-valid` on a met rule | |
| Helpers | `readPasswordMarkup`; `describePasswordNotice(notice)` with `VeneerPasswordNotice { reason: 'met' \| 'unmet' \| 'level'; count: number; total: number }`; `VENEER_PASSWORD_RULES`; `VeneerPasswordRule` | |

- **Siblings.** The `state` event and snapshot follow Tagger (T:4946) and the `design-1` ruling; `duration` follows Confirm (BC:433-436), `input` Tagger (T:4964), `-word` Timer (CC:5325), and `form-rule` `form-rating` (CC:4603). `--reveal` with `aria-pressed` follows Fullscreen (T:3555). The button's name stays constant, as the sign-in page rules (`/home/user/veneer/app/browser/Access.ts:116`).
- **Rules in markup.** `data-vn-password-rule` holds one of `length`, `lower`, `upper`, `digit`, `symbol`, `differ`, or `match`.
  - `length` reads the input's own `minlength`, so the limit has one source.
  - `differ` and `match` read the other field's id from `-field`, as `data-vn-timer-next` holds an id (T:3827).
  - `-required` marks a rule that sets custom validity.
  - No script rule option exists: no specimen needs one.
- **Level.** The default words it as a count of rules, and the engine ships no strength words.
- **Risk.** Inside a form with `VeneerForm`, two writers set custom validity (FB:432-434, 710). The lane proves the pair in one case or keeps the specimens off `VeneerForm`. E1 tension: the rules are validation state outside `@orkestrel/form`, fixed by the brief.

## Player

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerPlayer`, `VeneerPlayerInterface`, `VeneerPlayerOptions`, `createVeneerPlayer(element, options?)`, `createVeneerPlayerPlugin(options?)`, code `PLAYER_ANATOMY` | Code: no single `audio` or `video` |
| Host and parts | `data-vn-player` wrapper; `-seek` and `-volume` (range inputs); `-elapsed` and `-duration` (text); `-tracks` (a list of `a[href]`); `-captions` (takes the active cue's text) | |
| Option | `exclusive?: boolean` (`-exclusive`, default `false`) | Pauses when another media element of the document starts |
| Commands | `--play`, `--mute`, `--captions`, `--previous`, `--next` | Each toggle projects `aria-pressed` |
| Members | `media: HTMLMediaElement`; `active: boolean`; `play(): Promise<void>`; `pause(): void` | |
| Events | `play` (cancelable); `change` `{ active: boolean }`; `end`; `track` `{ track: HTMLAnchorElement }`; `error` `{ error: unknown }` | |
| Class | `video-caption` (cue text sized in the frame's container units, a solid backing, safe-area padding) | |
| Helper | `readPlayerMarkup` | |

| Kind | Names |
| --- | --- |
| Identity | `VeneerPopout`, `VeneerPopoutInterface`, `VeneerPopoutOptions`, `createVeneerPopout(element, options?)`, `createVeneerPopoutPlugin(options?)`; no code, no attribute, no class |
| Command | `--popout` |
| Members | `active: boolean`; `enter()`, `exit()`, `toggle()`, each `Promise<void>` |
| Events | `enter` and `exit` (cancelable); `change` `{ active: boolean }`; `error` `{ error: unknown }` |

- **Siblings.** `change { active }`, `error`, and a `play()` that reports a refusal and never rejects follow Fullscreen (T:3559-3580; `/home/user/veneer/src/browser/VeneerFullscreen.ts:73-89`). `pause` and `end` follow Timer (BC:563-567). `play` mirrors `HTMLMediaElement.play()`.
- **Pop-out is its own engine.** Row `chromium-189` owes any host in a small window (`/home/user/veneer/tests/fixtures/matrices/chromium.md:259`), which a player bound to one media element cannot own. Fullscreen's `active` means the fullscreen element (T:3561). `VeneerPopout` copies Fullscreen member for member. A `video` host takes `requestPictureInPicture`; any other host takes the document picture-in-picture window. Unsupported, it hides each bound button.
- **Drop.**
  - The pop-out option: the button is the switch.
  - The speed select: no specimen and no owed row names it.
  - Separate play and pause events: `change` carries both.
- **Captions.** `::cue` takes no padding, so the safe area cannot hold there. The engine writes the active cue into the `-captions` part with the track hidden.
- **Risk.** The video picture-in-picture window shows no page overlay. The lane sets the track to `showing` while popped, and proves it.

## Rove

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerRove`, `VeneerRoveInterface`, `VeneerRoveOptions`, `createVeneerRovePlugin(options?)`, code `ROVE_ANATOMY` | No standalone factory. Code: a host without `role` |
| Host | `data-vn-rove` | No part attribute |
| Option | `wrap?: boolean` (`data-vn-rove-wrap`, default `false`) | |
| Member | `active: HTMLElement \| undefined` | The item holding the Tab stop |
| Events, commands, classes | None | |
| Helper | `readRoveMarkup` | |

- **Siblings.** No event map and no factory follow Menu (T:4770-4788; `/home/user/veneer/src/browser/factories.ts` lists none). `active` follows Tree (T:10). `wrap` follows the platform token the section shows (`/home/user/veneer/app/browser/sections/button-group.html:232`). The constructor takes `dropdowns`, as Menu does (`/home/user/veneer/src/browser/VeneerMenu.ts:48-53`).
- **Orientation.** The engine reads `aria-orientation`; an option would duplicate it (SA:57).
- **Items.** An item is each `button`, `a[href]`, `input`, `select`, or `[tabindex]` descendant outside a `dropdown-menu`, read at each key.

## Overflow

| Kind | Names | Notes |
| --- | --- | --- |
| Identity | `VeneerOverflow`, `VeneerOverflowInterface`, `VeneerOverflowOptions`, `createVeneerOverflowPlugin(options?)`, code `OVERFLOW_ANATOMY` | No standalone factory. Code: no More part holding a `dropdown-menu` |
| Host and part | `data-vn-overflow`; `data-vn-overflow-more` on the More item | |
| Option | `on` alone | |
| Members | None past `ComponentInterface` | |
| Event | `change` (not cancelable) `{ count: number }` | |
| Classes | None added | Writes `active` on the More toggle and `dropdown-item` on a folded item |

- **Siblings.** `-more` follows Toaster (CC:5247), and `change` with a lone `count` follows the scaffold tally rule (`/home/user/scaffold/.claude/rules/names.md:174`).
- **Depends on Rove: no.** Rove reads its items from the live DOM at each key, so a row carrying both composes as Tree and Drag do on one host. A `nav-tabs` row keeps Bootstrap's own keys.
- **No Dropdown peer.** The engine reads the More toggle's `aria-expanded` and refits on `hidden.bs.dropdown`.
- **Drop.** The earlier design's `refresh()` and minimum-visible count (`/home/user/veneer/.orkestrel/veneer/designs/engines.md:377`): no specimen.
- **Tension.** The brief moves the original tab into the menu. `/home/user/veneer/.orkestrel/veneer/designs/bootstrap.md:97-100` forbids that, because Tab's keys count a folded tab. The evidence does not settle it. One case settles it: ArrowRight across a row with one folded tab. If it fails, the unit stops under its deviation contract.

## Point 5: the names of `print`

- `break-inside-avoid`, `break-before-page`, and `break-after-page` hold: each is property then value, as `text-nowrap` is (ST`/utilities/_break.scss:4-13`; CC:5085-5087).
- `paper`, `paper-links`, and `paper-alone` hold as a component and two modifiers, as `nav` and `nav-tabs` are (CC:4496-4500).
- Unsettled: `paper-links` and `paper-alone` have rules only in the `utilities` layer (ST`/utilities/_print.scss:36,44`) under a `components` leaf. The category case of `/home/user/veneer/tests/src/styles/index.test.ts` settles it.
- `@page paper` changes to `@page vn-paper`, with `page: vn-paper` (ST`/utilities/_print.scss:6,12`). Every other global author name carries the prefix: `vn-pane`, `vn-toast-time`, `vn-match` (ST`/components/_bento.scss:14`, ST`/composables/_toaster.scss:121`, CC:5188).

## Point 6: the checked `btn-check` label

Repair it: the fill is the only mark of the state, and forced colors repaint it. Add the following rule to ST`/components/_forced.scss`, as the listbox paints its selected option (ST`/composables/_listbox.scss:79-85`).

```scss
.btn-check:checked + .btn {
	@media (forced-colors: active) {
		color: HighlightText;
		background-color: Highlight;
		border-color: Highlight;
		forced-color-adjust: none;
	}
}

.btn-check:checked:focus-visible + .btn {
	@media (forced-colors: active) {
		outline-offset: calc(var(--bs-border-width) * 2);
	}
}
```

- The offset keeps a Canvas gap, because the forced ring is itself a `Highlight` outline (ST`/_mixins.scss:394-400`).
- The rule names Bootstrap classes alone, so it takes a guide § Additions row with the admission `forced` (TN:160) and a rendered case in system colors (TN:76).
- `.btn.active` loses its fill the same way. It stands outside this finding; the lane reports it for a census.
