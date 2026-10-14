# Veneer recommendation: what to build next

Written 2026-10-14 by the recommendation lane. This is read-only research. It reconciles the
synthesizer's list (`tmp/research/candidates.md`) with three judges' verdicts. Each judge read
from one lens: Bootstrap fidelity and the native platform, consumer value, and accessibility
with engineering feasibility. The verdicts reached this lane inline and are not on disk. Every
tier below is a recommendation for the project to weigh, not a decision.

## 0. Keys, the rule applied, and what this pass checked

### Keys

Path keys follow `tmp/research/candidates.md` § 0:

- A bare path (`src/...`, `app/...`, `guides/...`, `ROADMAP.md`) is relative to
  `C:\Users\mikes\WebstormProjects\veneer`.
- `gap N` is the numbered library gap on `ROADMAP.md` line 174+N.
- `BS:` is `node_modules/bootstrap/` (5.3.8).
- `PV:<slug>` is https://primevue.dev/<slug>, read from `tmp/primevue/text/<slug>.txt`.
- `V3:<slug>` is https://vuetifyjs.com/en/components/<slug>/, read from `tmp/vuetify/v3/<slug>.md`.
- `V0:<path>` is https://0.vuetifyjs.com/<path>, read from `tmp/vuetify/v0/<path>.md`.
- `lloyds:`, `terrain:`, `taverna:`, and `supervisor:` are Bootstrap 5 + Vue apps that use
  Halfmoon. `elements:`, `mailbox:`, and `scsr:` are non-Bootstrap frameworks. Each resolves to
  `C:\Users\mikes\WebstormProjects\<name>\`.

Lens keys:

- **F** is the fidelity lens. It read Bootstrap's `scss` and `js/src` and ran local probes in
  Playwright's Chromium 153.0.8010.12 with no network.
- **V** is the value lens. It counted consumers by opening the files.
- **A** is the accessibility and feasibility lens. It cited the WAI-ARIA and APG patterns and
  Veneer's proof style.

How facts are marked:

- "measured (F)" is the fidelity lens's probe.
- "reproduced" means this pass ran the probe again.
- "(unverified here)" marks a URL cited from general knowledge that was not fetched.

### Rule applied

1. A candidate goes into build-next only when no lens cuts it and at least two lenses rate it
   build-next.
2. Every other disagreement goes to the stronger evidence, and the reason is stated in § 5. When
   the evidence is equal, the majority decides.
3. A judge's shape fix is adopted when the evidence behind it holds.
4. A judge's missing candidate is added when the evidence supports it. Added items carry IDs
   `N1` to `N10`.

### Facts checked directly in this pass

**Native focusgroup at the floor (reproduced).**

- Setup: `playwright-core` driving
  `%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe`, which reports
  `153.0.8010.12`, with Playwright's default switches and a `page.setContent` fixture.
- Fixture: `<div role=toolbar aria-label=T focusgroup=toolbar>` holding four buttons: a plain
  one, one with `disabled`, one with `aria-disabled=true`, and a plain one.
- Results:
  - ArrowRight skipped the `disabled` button, stopped on the `aria-disabled` one, and did not
    wrap at the end.
  - Tab left the group for the next control.
  - Shift+Tab returned to the last focused item, so the group remembers its stop.
  - Home and End reached the ends.
  - A `role=toolbar` without the attribute did not move on ArrowRight.
  - `'focusgroup' in div` is `false`, so support must be detected by behavior.
- Scope: the browser entry's floor is Chromium 153 alone, with no fallbacks for the features it
  requires (`guides/veneer.md:938`).

**CSS scroll anchoring as a follow log (reproduced).**

- Setup: a 200 px scroller. Its items carry `overflow-anchor: none`. A 1 px end sentinel carries
  `overflow-anchor: auto; scroll-initial-target: nearest`.
- Results:
  - The log opened at its end (41 of 41).
  - It followed text streaming into the last entry (101 of 101).
  - It followed an appended entry (121 of 121).
  - It left a reader who had scrolled up where they were (40 of 141).
  - `onscrollend` is present, `CSS.supports('container-type: scroll-state')` is true, and
    `content-visibility: auto` is supported.

**Consumers.**

- `taverna/app` contains no "toast" anywhere (case-insensitive grep, 0 matches), so the
  candidate list's taverna Toast consumer does not exist.
- No neighbor app depends on Veneer. Each lists `bootstrap ^5.3.8` and `halfmoon ^2.0.2` in its
  `package.json` (`lloyds:package.json`, `terrain:package.json`, `taverna:package.json`,
  `supervisor:package.json`).
- `role="toolbar"` appears in `lloyds:app/browser/components/Toolbar.vue:143`, in
  `taverna:app/vue/components/content/EntityContent.vue:594,629`, and in the showcase's
  `app/browser/sections/button-group.html:57`. It does not appear in terrain or supervisor.
- supervisor's toasts never expire, and two of its three are silent on purpose
  (`supervisor:app/browser/ApplicationView.vue:168-237`).

**Toast.**

- Veneer's Toast holds one toast at a time on hover and focus (`src/browser/bootstrap/Toast.ts:37-40,150-162`).
  It schedules its hide only when `dismiss.automatic` allows (`Toast.ts:137-143`).
- `ToastInterface` exposes only `visible`, `phase`, `show`, and `hide` (`src/browser/types.ts:847-856`).

**Showcase toasts.**

- `app/browser/pages/accounts.html:392` and `app/browser/pages/mail.html:266` put
  `role="status" aria-live="polite"` on the `.toast` itself. That element is `display: none`
  until it is shown (`BS:scss/_toasts.scss:35-37`).
- `app/browser/pages/dispatch.html:440` uses `role="group"`.
- Mail writes its receipt after the toast displays so that the region announces it
  (`app/browser/Mail.ts:652-653`). It hides the toast before a drawer and before the dialog
  (`Mail.ts:582-583,685-686`).

**Tooltips.** Bootstrap's `tooltip.js` has no keydown handler and hides on the trigger's
`mouseleave` (`BS:js/src/tooltip.js:48,459`). `src/browser/bootstrap/Tip.ts` has no keydown or
Escape handling.

**Announcers.** Drag writes `output.value` without clearing it first (`src/browser/Drag.ts:1028`).
Listbox clears its output, then fills it after a settle timer (`src/browser/Listbox.ts:383-396`).

**Focus colors.** The element defaults draw focus in `--bs-primary`
(`src/styles/elements/_controls.scss:116-119`). Gap 16 proposes `--bs-primary-text-emphasis`
for component classes (`ROADMAP.md:190`).

**Pagination paint.** `.page-link` gets the active and disabled paint only through the `.active`
or `.disabled` class on the link or its parent (`BS:scss/_pagination.scss:56-70`).

**Clear controls.** The showcase's Contents search is `type="search"` and still builds a visible
Clear button, shown only for a non-blank query (`app/browser/factories.ts:1611-1622`;
`app/browser/Showcase.ts:174-183,354-355`).

**Pager focus.** The Records and Accounts pagers disable whichever button reaches a bound
(`app/browser/Records.ts:157-160`; `app/browser/Accounts.ts:377-378`).

**Palette's focus rule.** At open, Palette records the opener. At close, it refocuses the opener
only when focus fell to `body` or stayed inside the closed surface (`src/browser/Palette.ts:214-253`).

**Upstream table binding.** The table package binds only `data-table-key`, `-column`, `-cell`,
`-choices`, `-select`, `-expand`, `-sort`, and `-page`. It has no pager control
(`node_modules/@orkestrel/table/dist/src/browser/index.js:443-919`).

**Roadmap rules this document leans on.**

- New additions are chosen through concrete showcase uses (`ROADMAP.md:169`).
- Table and form DOM bindings belong to the owning packages (`ROADMAP.md:19`; `guides/veneer.md:1537`).
- Covered Bootstrap families keep their mechanics: no native dialog, popover, or alternate select
  replaces them (`ROADMAP.md:18`).
- Exclusions and deferrals are listed at `ROADMAP.md:245`.
- Pure style additions follow engine work (`ROADMAP.md:237`).
- The styles face does not copy the Bootstrap cascade (`ROADMAP.md:15`).
- Every transition and animation goes through the motion mixins (`ROADMAP.md:97`).

## 1. Summary

### Build-next (ranked)

| Rank | Candidate | Kind | Why | Effort | Builds on |
| --- | --- | --- | --- | --- | --- |
| 1 | **E1 Toaster**: a toast stack that adopts the toasts a page renders | Native-track engine that composes Bootstrap's Toast | F and A build-next; V build-later; no lens cuts it. Three showcase pages run a toast by hand (`app/browser/Accounts.ts:186`, `Mail.ts:242`, `Dispatch.ts:125`). Two of them hide it before overlays (gap 24), and two announce from a region that is `display: none` until shown. The lloyds/terrain lineage and supervisor render toast stacks with no Toast instance. Bootstrap has no queue (`BS:js/src/toast.js:37-44,138-160`) | M | Toast, Hold, the per-document Registry as Palette uses it, and N1 (the gap 24 option) first |
| 2 | **E2 Follow log**: a scroller that stays on the newest entry | CSS-first surface plus one command route | F and V build-next; A build-later; no lens cuts it. supervisor `FeedList.vue` and taverna `ChatContent.vue` hand-roll it, and taverna's version does not follow streaming text. Native scroll anchoring does the following at the floor (measured by F, reproduced). It needs a showcase specimen (`ROADMAP.md:169`) | S | Invoker Commands routing as Copier uses it (`src/browser/plugins.ts:444-470`), Hold, `overflow-anchor`, `scroll-initial-target`, `scrollend` |

Only two candidates pass the build-next rule. E3, the roving-focus engine, fails it: F cut it with
a measurement this pass reproduced. Its need moves to **N2**, which uses native `focusgroup`
toolbars and needs no engine. N2 ranks high under improve-existing.

### Build-later (one line each)

- **E3 Roving focus engine**: native `focusgroup` covers toolbars at the floor (reproduced). Keep
  a kernel only as a fallback, or for E4 and E5, and name its options after focusgroup's tokens.
- **E4 Tree**: no Bootstrap app wants one, since supervisor chose flat indented rows. Effort is L,
  and its keyboard weight is close to the deferred data-grid keyboard.
- **E5 Input tags**: no consumer. It is the next Autocomplete-family member by shape, not by
  demand.
- **E6 Number stepper**: no consumer. lloyds and terrain carry eleven native number fields with
  no steppers.
- **E7 Busy timing (grace and minimum hold)**: one consumer, which is a Vue composable. The
  busy-button paint half moves to I9.
- **E8 Shortcut registry**: one Bootstrap-app consumer (taverna). Palette already owns a shortcut,
  so generalize that one instead.
- **E10 Two-thumb range**: no consumer, and `.form-range` defeats the native ticks.
- **E11 Rating**: deferred by `ROADMAP.md:245` and has no consumer. A style-only shape over
  `.btn-check` radios is ready if one appears.
- **I4 Multiple selection in the Listbox family**: no consumer, and a native `select multiple` is
  usable.
- **I7 Intake page-wide drop**: one lineage (lloyds/terrain). The page-wide guard was left out by
  design.
- **I10 Palette ranking and drill-in**: the consumers are inline searches that I2 serves. Folding
  keywords into matching could ride with I2.
- **I12 Carousel pause and announcement**: no carousel autoplays anywhere, and each change is an
  oracle departure.
- **I13 Tab manual activation**: a departure from Bootstrap with no consumer.
- **S3 Avatar group**: icons stand in today, and a single avatar is stock.
- **S9 Density scale**: compiled control and table padding would have to be restated. Start with
  a coarse-pointer target floor.
- **S10 Subtle button `btn-subtle-KEY`**: no app asks for a subtle button. The stock utility
  triad already serves the subtle surfaces.
- **S11 Chip**: stock `.badge` and `.btn-check` serve today's chips. A chip is needed only with E5.
- **S13 Sticky table header**: no table consumer. Inside `.table-responsive` it would not stick to
  the page (measured by F).
- **S14 Stacked table**: both consumers rearrange content, which a generic stack cannot reproduce.
- **S16 `content-visibility` lists**: measured hazard (F): it makes each item a containing block
  for the fixed panels that Placement positions.
- **C9 Theme pack factors**: waits on S9.
- **N5 Find-in-page for Collapse (`hidden=until-found`)**: conflicts with `.collapse:not(.show)`
  and the intrinsic-collapse exclusion, so it needs a ruling first.
- **N6 Halfmoon-replacement pack**: every neighbor skins with Halfmoon. Adoption is a project
  decision.

### Style-only (ranked)

- **S15 Flush control**: three apps from two lineages hand-roll it. It needs a 3:1 rest boundary
  (gap 41).
- **S6 Native `details`/`summary` defaults**: supervisor uses `details` 13 times and taverna's chat
  uses it too. `::details-content` and `interpolate-size` work at the floor (measured by F).
- **S7 Native `progress`/`meter` defaults**: supervisor uses a native `progress`. Bootstrap's
  `.progress` has no indeterminate state.
- **S5 Steps**: a list-group modifier keyed on `aria-current="step"`, landing after N4. taverna's
  LifecycleStrip is the consumer, and `ROADMAP.md:237` names steps.
- **S2 Status mark**: supervisor and taverna are the consumers, and `ROADMAP.md:237` names it.
  Meaning must not rest on color alone.
- **S4 Timeline**: a list-group variant, not a new block. `ROADMAP.md:237` names it, and stock
  nearly serves taverna.
- **S12 Keycap modifier**: an opt-in modifier on `kbd`, using nested `kbd` for combinations. The
  showcase's Board help is the consumer.

### Improve-existing (ranked; detail in § 3)

1. **S1 Focus ring (gap 16)**: every lens agrees. Three neighbor apps hand-roll it, and it
   unifies the element and component focus colors.
2. **I1 Table pager**: three showcase pages hand-roll it, and two of them drop focus to `body`
   at the last page.
3. **N1 Toast hides on an overlay's show (gap 24)**: Mail and Accounts do this by hand. It is E1's
   prerequisite.
4. **I5 Overlay focus return (gap 21)**: every lens agrees. Palette's rule exists to lift, and
   every neighbor app hand-rolls it.
5. **C5/C1 Announcer defects**: Drag repeats a sentence silently and hard-codes English, and the
   showcase toasts announce from a `display: none` region.
6. **I15 Copier result**: the showcase hand-rolls copy feedback for nine buttons.
7. **I6 Modal keeps an authored `alertdialog` and honors `autofocus`**: two lineages work around
   it.
8. **I9 Disabled with a reason, plus the busy button**: Bootstrap's `pointer-events: none` hides
   the reasons.
9. **N2 Toolbar arrow keys through native `focusgroup`**: a guide example, a showcase adoption,
   and a journey proof. No engine.
10. **S8 Placeholder reduced motion**: a guard Bootstrap lacks. taverna uses `placeholder-glow`.
11. **I2 Remote suggestions for Autocomplete and Combobox**: taverna rebuilds the whole APG
    combobox only to load options on demand.
12. **I3 Clear command**: Combobox already has `clear()`, and the showcase and taverna hand-roll
    visible clears.
13. **N4 `aria-current` painting (gap 8), extended to `.page-link` and steps**: it feeds I1 and S5.
14. **I11 Grouped dropdown sections**: a proof and a guide example only. Placement's escape is
    already proven.
15. **C6 Nested-overlay Escape**: an oracle-parity proof only.
16. **S17 Contrast gaps 7, 11, 13, 28, 31, 41**: recorded internal gaps that neighbor apps also
    work around.
17. **N3 Tooltip and Popover Escape dismissal and hoverable panels (WCAG 1.4.13)**: neither
    Bootstrap nor Veneer meets the criterion. Opt-in departure.
18. **I8 Expand-all over table rows**: one lineage, and the work sits upstream in
    `@orkestrel/table/browser`.
19. **I16 Focused-input write guard (gap 33)**: upstream in `@orkestrel/form/browser`.
20. **C3 Dead-write audit**: Listbox writes `data-vn-expanded`, and no rule in the styles reads it.
21. **N7 Keyboard-layout-independent Palette shortcut**: low effort. The risk is unverified.

### Cut

- **E9 Check-all group**: `data-table-page` already drives a native mixed checkbox in bound
  tables, and every consumer is a table.
- **E12 Date and time picker grid**: native inputs and `showPicker()` serve at the floor (measured
  by F). It also runs against `ROADMAP.md:18` and the deferral at `:245`.
- **E13 Context menu**: no consumer. Bootstrap ignores the secondary button, and Placement needs
  an element anchor.
- **E14 TreeSelect and CascadeSelect**: no consumer. It depends on E4 and falls under the
  alternate-select exclusion.
- **I14 Time absolute title**: the guide gives absolute formatting to the page on purpose, and
  `title` is a weak channel.
- **`text-bg-subtle-KEY` helper (part of S10)**: the stock utility triad already composes it.
- **N10 `appearance: base-select` and `interestfor`**: record both as excluded. They are present
  at the floor but would replace covered families.
- **Scope-wide click guard for `aria-disabled` (part of I9)**: it would swallow application
  handlers.
- **Toast swipe dismiss (part of E1)**: Bootstrap has no counterpart.
- **The synthesizer's § 6 cuts**: no lens contested them. They are Menubar, MegaMenu, flyouts,
  SpeedDial, FAB, Dock, galleries, ScrollTop, infinite scroll, a JavaScript virtual scroller,
  masks, OTP, PickList, OrderList, Kanban as a module, TreeTable and grid editing, MeterGroup,
  custom scrollbars, overflow priority+, an empty-state class, application policies, providers,
  native dialog and top-layer menus, layout primitives, calendars and charts, image states, color
  pickers, a dropzone component, and pass-through modes.

## 2. Build-next and build-later detail

### Build-next 1. E1 Toaster: a stack that adopts toasts

**Verdicts.** F build-next, A build-next, V build-later. No lens cuts it, so it qualifies.
§ 5 explains the ranking.

**Real consumers, counted honestly.**

- **Showcase.** Accounts, Mail, and Dispatch each construct one reused toast
  (`app/browser/Accounts.ts:186`; `app/browser/Mail.ts:242`; `app/browser/Dispatch.ts:125`).
  - Mail and Dispatch carry an Undo control with automatic hiding turned off (`Mail.ts:242`;
    `Dispatch.ts:126`).
  - Mail and Accounts hide the toast by hand before an overlay opens (gap 24; `Mail.ts:582-583,685-686`;
    `Accounts.ts:567-568,629-630`).
  - Accounts and Mail announce from a toast that stays `display: none` until shown
    (`accounts.html:392`; `mail.html:266`). Dispatch's toast has no live role at all
    (`dispatch.html:440`).
  - What the showcase needs is reliable announcement and overlay behavior more than a queue (V).
- **lloyds and terrain.** They count as one design lineage of forked twins (V).
  `ToastHost.vue` renders `.toast.show` from a store with no Toast instance. Successes hide
  themselves and failures persist (`lloyds:app/browser/stores/ToastStore.ts:47-61`).
- **supervisor.** `supervisor:app/browser/ApplicationView.vue:168-237` derives up to three
  fact-bound toasts that never expire. It keeps two of them silent on purpose (lines 186-192),
  which is application policy.
- **taverna.** None (grep in this pass).
- **Caveat.** Every neighbor consumer is prospective, because no neighbor app depends on Veneer.
  All of them render their toasts with Vue, so a `push()` that only clones a template would not
  serve them (V).

**Bootstrap-faithful shape.**

```html
<div class="toast-container position-fixed bottom-0 end-0 p-3" data-vn-toaster data-vn-limit="3">
	<!-- Toasts the page renders (v-for, server markup) or that push() clones: Bootstrap's own
	     toast anatomy, carrying no live role because the engine owns the announcement. -->
	<div class="toast" aria-atomic="true">
		<div class="d-flex">
			<div class="toast-body">Saved Pine Street.</div>
			<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
		</div>
	</div>
	<template data-vn-toast>
		<div class="toast" aria-atomic="true">
			<div class="d-flex">
				<div class="toast-body" data-vn-toast-text></div>
				<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
			</div>
		</div>
	</template>
	<p class="visually-hidden" data-vn-toaster-more></p>
</div>
```

**What the engine does.**

- **Adopting toasts.** Adopting the toasts a page inserts is V's shape fix. A MutationObserver on
  the host's children follows the same precedent as Combobox rereading its select
  (`src/browser/Combobox.ts:183`). The engine constructs a Toast for each `.toast` with
  `dismiss.automatic: false` (`Toast.ts:137-143`).
- **Timers.** The engine runs the timers itself, so hovering or focusing anywhere in the stack
  holds every timer. This is A's fix: Toast has no pause API (`types.ts:847-856`), and
  Bootstrap's hold covers one toast only (`Toast.ts:150-162`).
- **Visible limit.**
  - It shows at most `data-vn-limit` toasts. The rest wait unshown, and Bootstrap's
    `.toast:not(.show)` already removes them from layout, the Tab order, and the accessibility
    tree (`BS:scss/_toasts.scss:35-37`).
  - It writes the waiting count as text ("2 more") into `[data-vn-toaster-more]`, which is A's
    fix, and as `data-vn-hidden-count` for CSS.
  - F suggested making any visible card past the limit `inert`. That only matters if a later
    "deck" display shows overflow cards.
- **Announcing.**
  - The engine owns two visually hidden regions, mounted at boot: an `<output>`, whose implicit
    role is `status` (measured by F), and an assertive region.
  - For each message it clears the region and then fills it (C5).
  - The message's severity picks the region.
  - A present-only `data-vn-silent` keeps a toast quiet, for supervisor's two silent toasts.
  - The anatomy check refuses an adopted toast that carries `role="status|alert"` or
    `aria-live`, the way `LISTBOX_ANATOMY` refuses bad markup. One live channel, not two (F, A).
- **Persistence.** An alert-severity toast, or one that holds an interactive control such as
  Undo, never hides by itself unless the author asks. A's fix matches what the showcase already
  does.
- **Focus.** It never moves focus (`V0:components/semantic/snackbar`).
- **Removal.** It removes on `hidden.bs.toast` only the nodes it cloned from the template (V).
- **Overlays.**
  - With an opt-in, it holds the queue while an engine-held `aria-modal` surface is open: nothing
    new shows and timers pause. Palette's shortcut reads that same state (`ROADMAP.md:144`).
  - The opt-in matters because supervisor keeps its toasts above its drawer on purpose
    (`supervisor:app/browser/ApplicationView.vue:728-730`).
  - There is no z-index token (F). Bootstrap's order already puts `$zindex-toast` 1090 above the
    modal at 1055 (`BS:scss/_variables.scss:1139-1142`), and "The sheet owns overlay stacking;
    the engine adds no overlay stack" (`guides/veneer.md:936`).

**Sass and custom properties.** Nothing new is required. The knobs stay Bootstrap's own
`--bs-toast-spacing`, `--bs-toast-zindex`, and `--bs-toast-max-width`
(`BS:scss/_toasts.scss:3-17`). Any enter or exit motion goes through the `transition` and
`reduced-motion` mixins (`ROADMAP.md:97`).

**Native base.** `<template>`, `<output>`, and MutationObserver.

**Composition.**

- It composes Toast, Hold, and the per-document Registry the way Palette reaches its Modal
  (`src/browser/plugins.ts:847`; `src/browser/Registry.ts:16-28`). That is gap 35's "nearest
  stock" (`ROADMAP.md:209`), so gap 35 does not block E1 (A).
- Event names are sketches: `admit.vn.toaster` (cancellable, before a toast shows) and
  `release.vn.toaster` (after its `hidden`).
- `push({ text, delay, severity, silent })` clones the template for pages without a framework.

**Behaviors to bring, by source.**

| Behavior | Source |
| --- | --- |
| Visible limit with a hold strategy | `V3:snackbar-queue` (`total-visible`, `display-strategy`) |
| A hold across the whole stack that resumes only after both hover and focus leave | `V0:components/semantic/snackbar` |
| An announcer mounted before the first toast and cleared before each refill | `V0:components/semantic/snackbar` |
| Severity mapped to the announcing region | V0 useNotifications |
| Failures that persist | `lloyds:app/browser/stores/ToastStore.ts:47-61` |
| A "+N" count | `elements:src/browser/factories/createToast.ts` |

Declined: swipe dismiss, which has no Bootstrap counterpart (F).

**WAI-ARIA.** There is no APG toast pattern. The relevant pieces are:

- The WAI-ARIA `status` and `alert` live regions.
- APG Alert (https://www.w3.org/WAI/ARIA/apg/patterns/alert/, unverified here).
- WCAG 4.1.3 Status Messages and 2.2.1 Timing Adjustable (https://www.w3.org/TR/WCAG22/,
  unverified here).
- Bootstrap's own docs, which ask that the live region exist before the toast is generated
  (https://getbootstrap.com/docs/5.3/components/toasts/#accessibility, unverified here).

**Proof.** There is no oracle, so module cases cover it:

- The announcer's text sequence, including an identical repeat.
- Live-region readings through `readAXNode` (`tests/setupBrowser.ts`).
- `userEvent` hover and Tab holds across the stack.
- The limit and the count text.
- Silent toasts, and alert persistence.
- Refusal of an authored live role.
- The hold under an open Modal.
- Reduced motion.
- Teardown that leaves authored nodes in place.

The showcase's Mail, Accounts, and Dispatch pages adopt the Toaster, and their journeys read
the announcement.

**Risks.**

- Some screen readers may ignore a live region outside an open `aria-modal` dialog (A,
  unverified here).
- A framework re-render can remove a node that the engine holds a Toast for. It must destroy
  that Toast when its node is removed.
- Effort is M.

**Sequence.** Land N1 (the gap 24 option) and the showcase's persistent announcer (item 5 in
§ 3) first. Both stand alone and serve the showcase now.

### Build-next 2. E2 Follow log

**Verdicts.** F build-next, V build-next, A build-later. No lens cuts it, so it qualifies.

**Real consumers.**

- `supervisor:app/browser/components/FeedList.vue:76-98,105-115,142-150` keeps:
  - a stuck flag with a 1 px tolerance;
  - following keyed on an admission ordinal, because the entry count stops changing at the
    500-entry cap;
  - a Jump button wired by `aria-controls`;
  - `role="log"` on the list.
- `taverna:app/vue/components/content/ChatContent.vue:86-96` scrolls only when the message count
  or the streaming flag changes. Tokens growing inside the streaming message are not followed,
  and a reader who scrolled up is pulled back down by every new message (V).
- The showcase has no feed (no `role="log"` under `app/browser`), so `ROADMAP.md:169` requires a
  specimen (V, A).

**Bootstrap-faithful shape.** CSS comes first, following F's measured design, which this pass
reproduced.

```html
<div id="feed" class="overflow-auto" role="log" aria-label="Activity" tabindex="0" data-vn-follow>
	<article class="border-bottom py-2">…</article>
	<article class="border-bottom py-2">…</article>
	<div data-vn-follow-end></div>
</div>
<button type="button" class="btn btn-sm btn-secondary" command="--follow" commandfor="feed" hidden>
	Jump to newest
</button>
```

**The CSS partial, `surfaces/_follow.scss`.** The `surfaces` layer holds attribute APIs
(`ROADMAP.md:107`).

- `[data-vn-follow] > :not([data-vn-follow-end]) { overflow-anchor: none }`.
- `[data-vn-follow-end] { overflow-anchor: auto; block-size: 1px; scroll-initial-target: nearest }`.
- With these two rules the browser itself:
  - opens the log at its end;
  - follows new entries and text streaming into the last entry;
  - leaves a reader who scrolled up alone (reproduced).
- An optional no-script Jump control can sit inside the scroller. The scroller gets
  `container-type: scroll-state`, and the control is shown under
  `@container scroll-state(scrollable: bottom)` (measured by F). The cost: a button inside
  `role="log"` becomes log content. supervisor keeps its Jump outside the log.

**The engine, which stays small.**

- It routes `button[command="--follow"][commandfor]` the way Copier routes `--copy`
  (`src/browser/plugins.ts:444-470`).
- On Jump, it scrolls the sentinel into view (instantly under reduced motion), then moves focus
  to the log host before the button hides. This is A's fix: supervisor removes its button with
  `v-if` on press and drops focus (`FeedList.vue:83-88,106-111`).
- It writes a present-only `data-vn-following` on the host and toggles the outside Jump's
  `hidden` through Hold.
- It reads the following state at `scrollend`, so its own scroll never reads as the reader
  leaving (F, A).
- It never writes `role`, `aria-live`, or `aria-busy`. taverna puts `aria-live` on an inner
  wrapper (`ChatContent.vue:111-116`), so those choices stay the page's (V, F).
- Events: `follow.vn.follow` and `leave.vn.follow`.

**Sass and custom properties.** None is needed. Any smooth scroll goes through the reduced-motion
mixin.

**Native base.**

- `overflow-anchor` (https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor,
  unverified here).
- `scroll-initial-target`, scroll-state container queries, and `scrollend` (all present at the
  floor: measured by F, reproduced).
- Invoker Commands, which the floor already requires (`guides/veneer.md:938`).

**Behaviors to bring.**

| Behavior | Source |
| --- | --- |
| Follow only while stuck | supervisor `FeedList.vue` |
| Follow growth, not counts | supervisor's ordinal; V's streaming finding in taverna |
| A Jump control that re-sticks | supervisor `FeedList.vue` |
| `aria-busy` while streaming, set by the page | taverna `ChatContent.vue` |
| Start at the bottom | `V3:infinite-scroller` side `start` |

Never use `flex-direction: column-reverse`, which reverses the reading order (candidates.md E2).

**WAI-ARIA.** The `log` role (https://www.w3.org/TR/wai-aria-1.2/#log, unverified here). There
is no APG pattern, and the keyboard surface is the focusable scroller plus the Jump button.

**Proof.**

- CDP wheel and PageUp to leave the bottom.
- Appended entries, text growth inside the last entry, and late-loading images.
- A Jump press, with focus asserted on the host.
- Reduced-motion emulation.
- `role=log` read through `readAXNode`.
- A showcase specimen picked by the project.
- A guide note on the re-announcement a filter re-render causes
  (`FeedList.vue:93-97,142-151`).

**Risks.**

- A change to the anchor node itself suppresses anchoring.
- S16's `content-visibility` must stay off these items (A).

**Effort.** S.

### Build-later detail

Each entry gives the shape, behaviors and their sources, the WAI-ARIA pattern, consumers, proof,
and risks. Shapes are sketches.

#### E3 Roving focus engine (fallback only)

- **Verdicts.** F cut; V and A build-next. § 5 rules that the need moves to N2.
- **Shape, if it is ever built.**
  - A `Roving` class with no plugin, listening on its host and never through a document capture
    route, so the Dropdown and Listbox handlers keep priority (A).
  - It reads `aria-orientation` at keydown time, because lloyds switches its toolbar between row
    and column by media query (`lloyds:app/browser/components/Toolbar.vue:118-141`) (V).
  - It keeps `aria-disabled` items focusable.
  - It refuses radio groups, text inputs, and selects inside the host (A).
  - It names its options after focusgroup's tokens (inline or block, wrap, memory) so it can
    retire (F).
- **When to build it.** Only if a floor change loses `focusgroup`, or if E4 or E5 needs an
  internal kernel.
- **WAI-ARIA.** APG Toolbar (https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/, unverified here).
- **Risk.** It duplicates a platform feature.

#### E4 Tree

- **Shape.** Prefer the flat form (F, A).

  ```html
  <div class="list-group" role="tree" aria-label="Runs" data-vn-tree>
  	<div class="list-group-item" role="treeitem" aria-level="1" aria-setsize="3" aria-posinset="1" aria-expanded="true">…</div>
  	<div class="list-group-item" role="treeitem" aria-level="2" aria-setsize="2" aria-posinset="1">…</div>
  </div>
  ```

  - Indent with
    `padding-inline-start: calc(var(--bs-list-group-item-padding-x) + (attr(aria-level type(<integer>), 1) - 1) * var(--vn-tree-indent, 1.25rem))`.
    Typed `attr()` is supported at the floor (measured by F).
  - Draw the chevron like the rotated mark in `src/styles/composables/_sort.scss`.
  - Avoid nested list-groups.
  - Start with navigation only, with no selection modes and no drag (A).
- **Behaviors.**
  - The APG keys: Up and Down; Right to expand or enter; Left to collapse or climb; Home and End;
    `*`; typeahead (`V0:components/disclosure/treeview`).
  - Lazy children through a cancellable request (`V3:treeview` `load-children`).
  - Active kept separate from selected (V0).
  - Selection named leaf, independent, or classic when it comes later (V3).
- **WAI-ARIA.** APG Tree View (https://www.w3.org/WAI/ARIA/apg/patterns/treeview/, unverified
  here).
- **Consumers.** `supervisor:app/browser/components/StackItem.vue` chose flat rows, and scsr is
  not a Bootstrap app.
- **Proof.** Every APG key, plus level, setsize, and posinset read through `readAXNode`.
- **Risks.**
  - Effort is L.
  - Drag binds direct children and crosses groups in host order, which does not map to indent
    (`src/browser/plugins.ts:525-541`).
  - Its keyboard weight approaches the deferred grid keyboard (`ROADMAP.md:245`).

#### E5 Input tags

- **Shape.** The candidate's shape (candidates.md E5), with these fixes:
  - Paint the `.form-control` wrapper on `:focus-within` from `--vn-form-focus-border`
    (`src/styles/components/_paint.scss:106-109`) (F).
  - Size remove buttons to 24 px. A `.btn-close` inside a `.badge` is about 18 px
    (`BS:scss/_variables.scss:1489,1705-1708`) (F).
  - Borrow the `select multiple` the way Combobox borrows its select: visually hidden,
    `tabindex="-1"`, `aria-hidden`, with focus redirected (`guides/veneer.md:2567-2571`). Never
    use `hidden`, because of gap 38 (A).
  - Keep the Listbox popup frame outside any `.input-group` (`guides/veneer.md:2309`).
  - Commit a token with `new Option(text, value, true, true)`.
- **Behaviors.**
  - The PrimeVue keymap (`PV:inputtags`): Enter adds, Backspace on empty removes, Left enters the
    chips.
  - Paste splitting.
  - Announced duplicate and maximum refusals.
  - Remove buttons named "Remove <label>".
  - A popup that stays open after a pick (`V0:components/forms/combobox`).
- **WAI-ARIA.** APG Combobox (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/, unverified
  here) plus a list of buttons.
- **Consumers.** None (V, A).
- **Proof.** The keymap, FormData, reset, `required`, and the announcement sequence.
- **Risks.**
  - Whether `beforeinput` reports `deleteContentBackward` on an empty input is unverified here.
  - Mobile IMEs cannot be proven in the desktop suite (`guides/veneer.md:2631`).

#### E6 Number stepper

- **Shape.**

  ```html
  <div class="input-group" data-vn-number>
  	<button type="button" class="btn btn-secondary" tabindex="-1" command="--step-down" commandfor="qty" aria-label="Decrease quantity">−</button>
  	<input id="qty" type="number" class="form-control" min="0" max="99" step="1">
  	<button type="button" class="btn btn-secondary" tabindex="-1" command="--step-up" commandfor="qty" aria-label="Increase quantity">+</button>
  </div>
  ```

  - The engine calls `stepUp()` or `stepDown()`, which dispatch nothing (F), then dispatches
    `input` and `change`.
  - A button at its bound gets native `disabled` (F).
  - Hide the UA spin buttons only inside `[data-vn-number]`.
  - Drop Shift×10 and PageUp/PageDown (F, A).
- **WAI-ARIA.** APG Spinbutton (https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/, unverified
  here). The native input already exposes the role.
- **Consumers.** None. lloyds and terrain carry eleven native number fields without steppers, for
  example `lloyds:app/browser/components/BuildingTable.vue:434,445,456,623,685` (V).
- **Risk.** Low value.

#### E7 Busy timing

- **Shape.** `begin()` and `end()` methods. The engine writes `aria-busy` and never reads it as
  input (F, A). The grace period lives in CSS where possible (F).
- **Alternative.** A Vue composable (V). supervisor's version is a 75-line composable
  (`supervisor:app/browser/composables/usePlaceholder.ts`).
- **Proof.** Fake timers across grace, minimum, and resume.
- **Risk.** `aria-busy` is read unevenly (https://www.w3.org/TR/wai-aria-1.2/#aria-busy,
  unverified here).

#### E8 Shortcut registry

- **Shape.**
  - Generalize Palette's per-document claim map (`src/browser/Palette.ts:34,79-83`) into one
    registry that Palette joins (A).
  - The first new consumer is an Autocomplete that focuses its input on a shortcut, as
    `taverna:app/vue/components/CommandBar.vue:362-368` does (V).
  - Key display fills `<kbd data-vn-keys="Mod+K">` with nested
    `<kbd><kbd>Ctrl</kbd>+<kbd>K</kbd></kbd>`, which Bootstrap already styles
    (`BS:scss/_reboot.scss:309-321`) (F).
  - Fall back to `event.code` for letter keys (A; see N7).
- **WAI-ARIA.** `aria-keyshortcuts` (https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts,
  unverified here) and WCAG 2.1.4.
- **Risks.** Keys the browser reserves (`guides/veneer.md:2634`), and double binding.

#### E10 Two-thumb range

- **Shape.**
  - `<div class="vn-range" data-vn-range>` holding two `input.form-range` and a shared track
    painted from `--vn-range-start` and `--vn-range-end`.
  - Both inputs' tracks are transparent. The inputs take `pointer-events: none`, restored on the
    thumbs only (F).
  - Ticks are drawn in CSS from the `datalist` values, because `.form-range` sets
    `appearance: none` (`BS:scss/forms/_form-range.scss:11,31,57`) (F).
  - Clamp in script without rewriting `min` or `max`. When the values coincide, raise the thumb
    that can move toward the pointer (A).
- **WAI-ARIA.** APG Multi-Thumb Slider
  (https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/, unverified here). Each thumb
  needs its own label and `aria-valuetext`.
- **Consumers.** None.
- **Proof.** CDP touch on coincident thumbs.
- **Risk.** Chromium exposes no computed style for range thumbs (`ROADMAP.md:219`).

#### E11 Rating (deferred)

- **Shape.**
  - `<fieldset class="rating"><legend>…</legend>` with radios that reuse `.btn-check`'s visually
    hidden anatomy (`BS:scss/forms/_form-check.scss:168-181`).
  - Focus is drawn through `:focus-visible + label`.
  - Fill in DOM order with `label:has(~ :checked)`, never `row-reverse`, which breaks WCAG 1.3.2
    and 2.4.3 (A).
  - The glyph comes from a Veneer token, because the styles face may not call `escape-svg`
    (`ROADMAP.md:247`) (F).
  - A visible "No rating" radio clears the rating.
- **WAI-ARIA.** APG Radio Group (https://www.w3.org/WAI/ARIA/apg/patterns/radio/, unverified here).
- **Consumers.** None (V).

#### I4 Multiple selection in the Listbox family

- **Shape.** Combobox over a borrowed `select multiple` (C2), with `aria-multiselectable` and
  per-option `aria-selected`, sharing E5's chips.
- **Risks.**
  - iOS VoiceOver ignores `aria-activedescendant` changes (`guides/veneer.md:2632`).
  - `appearance: base-select` computes for `select multiple` at the floor (measured by F), but it
    falls under the alternate-select exclusion (`ROADMAP.md:18,245`).

#### I7 Intake page-wide drop

- **Shape.** An opt-in `data-vn-intake-scope="document"` and an authored
  `[data-vn-intake-overlay]`. The tint is an inset `box-shadow`, per gap 26.
- **Consumers.** One lineage: `lloyds:app/browser/composables/useDragDrop.ts:18-57` and its
  terrain twin.
- **Risks.**
  - An early refusal is unreliable for extension-based accept lists
    (`guides/veneer.md:1353-1354`).
  - Operating-system drags remain manual proof boundaries (`guides/veneer.md:1385-1388`;
    `ROADMAP.md:239`).

#### I10 Palette ranking and drill-in

- **Shape.**
  - `data-vn-keywords` folded into matching. It is cheap and could ride with I2 (V).
  - Ranking happens inside groups and only for a non-blank query (A).
  - Drill-in uses a prevented `select.vn.palette` that swaps in a group with a Back option, and
    the group's name is announced (A).
  - Footer hints use nested `kbd` (F).
- **Consumers.** taverna and scsr. scsr is not a Bootstrap app.

#### I12 Carousel pause and announcement

- **Shape.** Opt-in options, all off by default so oracle parity holds (F).
- **Required piece.** A documented rotation-control recipe, because APG and WCAG 2.2.2 require
  one (https://www.w3.org/WAI/ARIA/apg/patterns/carousel/, unverified here) (A).
- **Consumers.** None; nothing under `app/browser` uses `data-bs-ride` (V, A).

#### I13 Tab manual activation

- **Shape.** An opt-in departure from Bootstrap's automatic activation (`BS:js/src/tab.js:155-175`).
- **Consumers.** None.

#### S3 Avatar group

- **Shape.** When a consumer appears, ship only `.avatar-group` overlap (`--vn-avatar-overlap`,
  ringed in `var(--bs-body-bg)`) and an initials fallback (F). Write "+N" as text (A).
- **Why so little.** A single avatar is already stock: `.rounded-circle` plus the object-fit
  utilities (`BS:scss/_utilities.scss:26-38`).

#### S9 Density

- **First step.** A coarse-pointer target floor that extends Listbox's
  (`src/styles/surfaces/_listbox.scss:49-53`) to the controls the engine owns. WCAG 2.5.8 sets
  24 px (V, A).
- **Later.** Retune only the custom properties Bootstrap exposes: `--bs-btn-padding-*`,
  `--bs-list-group-item-padding-*`, `--bs-nav-link-padding-*`, `--bs-dropdown-item-padding-*`,
  and `--bs-pagination-padding-*`. Leave controls and tables to `-sm` and `.table-sm` (F).
  Form-control and table-cell padding are compiled (`BS:scss/forms/_form-control.scss:8`;
  `BS:scss/_tables.scss:34,71`), and restating them breaks `ROADMAP.md:15`.

#### S10 Subtle button

- **Shape.** `btn-subtle-KEY` generated with `@each` over `$theme-colors` (`ROADMAP.md:106`).
  - It sets `--bs-btn-color`, `--bs-btn-bg`, and `--bs-btn-border-color` from
    `--bs-KEY-text-emphasis`, `--bs-KEY-bg-subtle`, and `--bs-KEY-border-subtle`.
  - Hover and active states use a `color-mix` state layer (F).
  - Each pair needs a pack contrast assertion.
- **Consumers.** None ask for a subtle button (V).

#### S11 Chip

- **Gate.** Waits for E5.
- **Shape.** A 24 px remove target (A).

#### S13 Sticky table header

- **Shape.** `table-sticky` makes `thead th` stick at `var(--vn-sticky-size, 0)` (gap 1), with a
  z-index below `$zindex-dropdown`.
  - `.sticky-top` sits at 1020, above dropdowns at 1000 (`BS:scss/_variables.scss:1133-1134`),
    which is why taverna gave it up (`taverna:app/vue/components/ContentHeader.vue:8-9`).
  - Inside `.table-responsive` a sticky header binds to that scroller instead of the page
    (measured by F; `BS:scss/_tables.scss:166-168`), so document a block-bounded scroller
    (gap 3).
  - Cells are already opaque (`BS:scss/_tables.scss:37-39`).
- **Proof.** WCAG 2.4.11, with `scroll-padding-top` on the scroller (A).

#### S14 Stacked table

- **Shape.** `table-stack-md` and its siblings, with `td::before { content: attr(data-label) / "" }`
  so the label stays out of each cell's accessible name (F, A; the alt-text syntax is unverified
  here).
  - Under `display: block` and `display: grid`, Playwright's accessibility snapshot still showed
    table roles at the floor (measured by F). Other engines are unverified.
- **Consumers.** Both rearrange content: `lloyds:app/browser/components/CarrierResults.vue:250-319`
  and `taverna:app/vue/components/content/entity/JunctionTable.vue:89-132` (V).

#### S16 content-visibility lists

- **Hazard.** `content-visibility: auto` made an item the containing block for a `position: fixed`
  child (measured by F). Placement positions every panel fixed (`guides/veneer.md:942`), so a
  dropdown inside such an item would anchor to the item.
- **Shape.** Opt-in, on items that hold no overlay, and kept off Drag hosts and E2 logs (A).

#### C9 Theme pack factors

- **Gate.** Waits on S9.
- **Shape.** Registered radius and density factors (`mailbox:src/styles/_tokens.scss`).

#### N5 Find-in-page for Collapse

- **The idea.** `hidden="until-found"` plus a `beforematch` listener that calls `show()`.
  `onbeforematch` is present at the floor (measured by F).
- **The conflict.** Bootstrap's `.collapse:not(.show) { display: none }`
  (`BS:scss/_transitions.scss:10-13`) defeats it, and the intrinsic-collapse exclusion
  (`ROADMAP.md:245`) covers the change. It needs a ruling before any work.

#### N6 Halfmoon-replacement pack

- **Evidence.**
  - All four neighbor apps skin Bootstrap with Halfmoon 2.0.2 (their `package.json` files).
  - Some of their hand-rolled CSS only undoes Halfmoon: lloyds restores the outlines Halfmoon
    strips (`lloyds:app/browser/styles/main.scss:70-74`), and taverna notes Halfmoon has no
    transparent border (`taverna:app/vue/components/EntityField.vue:69-71`) (V).
- **The question.** Whether those apps become consumers depends on a pack replacing that skin.
  That is a project decision.
- **Related sequencing.** The planned Vue composables chunk (`ROADMAP.md:146,249`;
  `src/vue/composables/index.ts`, empty today) is the path by which the neighbor Vue apps would
  adopt E1, I5, and I6 (V).

## 3. Improvements to existing modules and styles, ranked

The ranking weighs four things in order: agreement among the lenses, evidence inside the
showcase (`ROADMAP.md:169`), the accessibility defect fixed, and effort.

### 3a. Modules, recorded gaps, and existing styles

#### 1. S1 Focus ring (gap 16). Effort S.

- **Evidence.**
  - Gap 16 reads Bootstrap's half-opacity ring at about 1.7 to 1.9:1 (`ROADMAP.md:190`).
  - Bootstrap's scss has no `forced-colors` rule (F).
  - Three Bootstrap neighbor apps hand-roll an outline: `lloyds:app/browser/styles/main.scss:81-87`,
    `terrain:app/browser/styles/index.scss:14-24`, and `supervisor:app/browser/styles/focus.css:40-58`.
    taverna's sheet only imports Halfmoon (V).
- **Shape.**
  - Draw one `:focus-visible` outline for both the element defaults
    (`src/styles/elements/_controls.scss:116-119`, today `--bs-primary`) and Bootstrap's
    interactive component classes, in one color: gap 16's `--bs-primary-text-emphasis` (F).
  - Reuse `--bs-focus-ring-width`, and add only `--vn-focus-color` and `--vn-focus-offset` (F).
  - Neutralize the focus box-shadows wherever the outline is drawn, including those
    `components/_paint.scss` sets (`src/styles/components/_paint.scss:69,85,89,92-93,110`), so
    two rings never stack (F, A).
  - Cover `.btn-check:focus-visible + .btn` (`BS:scss/_buttons.scss:70`).
  - Map the outline to `Highlight` under `forced-colors` (A).
  - Bootstrap already raises a focused grouped button (`BS:scss/_button-group.scss:15-21`), so
    the ring is not clipped (F).
- **Proof.** `readOutlineColors` (`tests/setupBrowser.ts:2501`) at 3:1 in both modes and in every
  pack.

#### 2. I1 Table pager. Effort M.

- **Evidence.**
  - The showcase hand-rolls previous and next, the bounds, and the range sentence three times:
    `app/browser/Records.ts:99-106,151-160`, `app/browser/Accounts.ts:269-270,366-381`, and
    `app/browser/Dispatch.ts:217-220,544-553`. It does this on `.btn` pairs
    (`app/browser/pages/accounts.html:146-152`), not on `.pagination`.
  - Only Accounts moves focus off a pager button that disables while focused (`Accounts.ts:376-381`).
    Records and Dispatch drop focus to `body` at the last page (V, A).
  - None announces a page change.
- **Ownership.** Native pager controls are DOM binding, so they belong in `@orkestrel/table/browser`
  beside `data-table-sort` and `data-table-page` (`ROADMAP.md:19`; `guides/veneer.md:1537-1543`).
  Veneer presents them. § 5 rules on this.
- **Shape.** The attribute names below are sketches for the table package to choose.

  ```html
  <nav class="d-flex flex-wrap align-items-center gap-2" aria-label="Record pages">
  	<output for="records" class="small me-auto" data-vn-page-range></output>
  	<select class="form-select form-select-sm w-auto" aria-label="Rows per page" data-table-limit>…</select>
  	<button type="button" class="btn btn-secondary" data-table-move="previous">Previous</button>
  	<button type="button" class="btn btn-secondary" data-table-move="next">Next</button>
  </nav>
  ```

  - The table binding reads these controls from its control scope (`guides/veneer.md:1545`). It
    sets native `disabled` at the bounds and hands focus to the sibling as Accounts does. The
    browser face owns focus (`ROADMAP.md:227`).
  - Veneer writes the range sentence into the authored `<output>`. The output's implicit role is
    `status` (measured by F), so it needs no `aria-live`. The sentence is cleared before each
    fill, written only on page changes, and worded through a `describe` option with an English
    default (C1). The default template is PrimeVue's "{first} to {last} of {totalRecords}"
    (`PV:paginator`).
  - An optional numbered window clones `li.page-item > button.page-link` from an authored
    `<template>`. Veneer writes `.active` on the item and `aria-current="page"` on the button, or
    N4 lets `aria-current` paint it, because `.page-link` paints only through classes
    (`BS:scss/_pagination.scss:56-70`). Keep authored `href="?page=N"` links as an option for
    server-rendered pages (F).
  - The alternative routing is Invoker Commands (`--previous-page` and its siblings with
    `commandfor=TABLE_ID`) through Veneer's table plugin (A). The table host makes this possible,
    but it puts native binding in Veneer.
- **Proof.**
  - Module cases in the `tests/src/browser/VeneerTable.test.ts` style.
  - The three showcase journeys reaching the last page by keyboard, with focus asserted (A).
  - The output read through `readAXNode`.
- **Fix now.** The Records and Dispatch focus loss can be fixed in the showcase at once (A).

#### 3. N1 Toast option to hide on an overlay's show (gap 24). Effort S.

- **Evidence.** Mail and Accounts hide their toast by hand
  (`app/browser/Mail.ts:582-583,685-686`; `app/browser/Accounts.ts:567-568,629-630`). Gap 24
  names this exact addition (`ROADMAP.md:198`).
- **Shape.** Opt-in, because supervisor keeps its toasts above its drawer on purpose (V). A sketch
  is `dismiss: { overlay: true }` on Toast. It listens at the document for the bubbling
  `show.bs.modal` and `show.bs.offcanvas` (`guides/veneer.md:932`) and records a departure row.
- **Prerequisite for.** E1.

#### 4. I5 Overlay focus return (gap 21). Effort S-M.

- **Evidence.**
  - Gap 21 (`ROADMAP.md:195`).
  - `Modal.show` has no return path (`src/browser/bootstrap/Modal.ts:122-131`).
  - Dropdown refocuses its toggle only on Escape (`src/browser/plugins.ts:200-205`).
  - Every neighbor app hand-rolls focus return: `taverna:app/vue/components/ConfirmDialog.vue:40-58`,
    `terrain:app/browser/components/TipsTricksModal.vue:14-28`,
    `lloyds:app/browser/components/Toolbar.vue:96-109`, and
    `supervisor:app/browser/ApplicationView.vue:260-271`. Three of them need a fallback (V).
- **Shape.**
  - Lift Palette's rule (`src/browser/Palette.ts:214-253`) into a helper. It refocuses the opener
    only if focus fell to `body` or stayed in the closed surface.
  - Offer it as one opt-in `returnFocus` option across Modal, Offcanvas, and Dropdown, applied on
    Dropdown to hides that an item click causes (A).
  - Make the fallback first-class as an ordered list of targets or a resolver (V).
- **Proof.** Departure rows the oracle proofs read, recorded only for opted-in fixtures (F, A).

#### 5. C5/C1 Announcer defects. Effort S.

- **Drag.**
  - It writes `output.value` without clearing (`src/browser/Drag.ts:1028`), so a repeated
    identical outcome goes unannounced.
  - It hard-codes "Sort status" and the "Moved to … position N of M" sentences
    (`src/browser/Drag.ts:72,1015-1030`).
  - Fix: clear before fill, as Listbox does (`src/browser/Listbox.ts:383-396`), and add a
    `describe` option (A, V).
- **Showcase toasts.** Move their announcements to a persistent `<output class="visually-hidden">`
  outside the toast (`app/browser/pages/accounts.html:392`; `mail.html:266`; `dispatch.html:440`).
  This works before E1 lands (A).
- **Upstream.** The table binding's "Sort priority" sentence is hard-coded
  (`node_modules/@orkestrel/table/dist/src/browser/index.js:868`) (A).

#### 6. I15 Copier result. Effort S.

- **Evidence.**
  - The showcase finds the output after each `--copy` button and writes "Copied" or a described
    failure (`app/browser/Showcase.ts:680-703`).
  - It writes the same sentence again without clearing (`Showcase.ts:695-702`) (A).
  - supervisor states the copy result in place (`supervisor:app/browser/components/UserPanel.vue:430-434`).
- **Shape.**
  - Copier writes into an authored `<output for="BUTTON_ID">`, clearing before each fill.
  - The wording comes from a `describe` option with English defaults (C1). The failure sentence
    derives from the `DOMException` name (V).
  - On failure the output switches to `role="alert"` (F).
  - `data-vn-copied` stays optional as a timed CSS hook.

#### 7. I6 Modal keeps an authored `alertdialog` and honors `autofocus`. Effort S.

- **Evidence.**
  - Modal and Offcanvas stamp `role="dialog"` and then remove the role
    (`src/browser/bootstrap/Modal.ts:185,214,234`; `src/browser/bootstrap/Offcanvas.ts:124,165,187`),
    as Bootstrap does (`BS:js/src/modal.js:179-180,248-249`).
  - Trap focuses the host (`src/browser/bootstrap/Trap.ts:45`; `BS:js/src/util/focustrap.js:67-69`).
  - taverna re-applies `alertdialog` after shown (`taverna:app/vue/components/ConfirmDialog.vue:60-65`).
  - lloyds left the Modal family for native dialog autofocus (`lloyds:app/browser/components/DeleteDialog.vue:9-18`).
- **Shape.** Hold the authored role and restore it, writing `dialog` only when none is authored.
  On shown, focus the first visible, enabled `[autofocus]` descendant.
- **Proof.** Markup without either keeps the default transcripts, so oracle parity holds (A).
  Record two departure rows.

#### 8. I9 Disabled with a reason, plus the busy button (N9). Effort S.

- **Evidence.**
  - `.btn:disabled` and `.btn.disabled` set `pointer-events: none` (`BS:scss/_buttons.scss:112-120`),
    so title and tooltip reasons never show.
  - Bootstrap's `isDisabled` ignores `aria-disabled` (`BS:js/src/util/index.js:126-139`), and so
    does Veneer's (`src/browser/helpers.ts:1435-1444`).
  - Consumers: `supervisor:app/browser/components/CommandBar.vue:189-229` and
    `lloyds:app/browser/components/Toolbar.vue:216-227`.
- **Shape.**
  - Paint `.btn[aria-disabled="true"]` from Bootstrap's own `--bs-btn-disabled-color`, `-bg`,
    `-border-color`, and `-opacity`, without `pointer-events: none` (F).
    `components/_paint.scss` already routes those to tokens (`_paint.scss:19-20,32-33,51`), and
    gap 18 retunes them.
  - Only the engine's own restricted and command routes treat `aria-disabled="true"` as disabled.
    There is no scope-wide click guard (V, A).
  - The busy button is the style half of E7. `.btn[aria-busy="true"]` keeps its width and focus
    and pairs with `aria-disabled="true"`, so it reuses this paint rather than adding a third
    state (F, V, A). Its consumer is taverna, where disabling Save and Delete during a request
    drops focus (`taverna:app/vue/components/content/EntityContent.vue:597-611,632-647`) (V).
- **Proof.** Record a departure for the route change.

#### 9. N2 Toolbar arrow keys through native `focusgroup`. Effort S.

- **Evidence.**
  - `role="toolbar"` is declared without arrow keys in the showcase
    (`app/browser/sections/button-group.html:57`), in `lloyds:app/browser/components/Toolbar.vue:143`,
    and in `taverna:app/vue/components/content/EntityContent.vue:594,629`.
  - Bootstrap ships `.btn-toolbar` as CSS only (`BS:scss/_button-group.scss:26-34`).
  - The attribute alone gives one Tab stop, arrow movement, Home and End, disabled skipping, a
    reachable `aria-disabled` item, and memory at the floor (reproduced).
- **Shape.** `<div class="btn-toolbar" role="toolbar" aria-label="…" focusgroup="toolbar">` with
  `.btn-group[role=group]` children.
- **Proof.** A guide example, plus a journey proof that pins how the toolbar behaves with:
  - `.btn-check` radio groups (A: native radios move and check with arrows);
  - dropdown toggles, whose capture route handles only ArrowUp, ArrowDown, and Escape
    (`src/browser/plugins.ts:184-216`);
  - text inputs inside the toolbar (F: Tab from an inner field went to the next item).
- **Fallback.** Plain Tab order elsewhere, which remains operable.

#### 10. S8 Placeholder reduced motion. Effort S.

- **Evidence.** Bootstrap's placeholder animations carry no guard (`BS:scss/_placeholders.scss:29-51`),
  while progress stripes do (`BS:scss/_progress.scss:62-64`). taverna uses `placeholder-glow`
  (`taverna:app/vue/components/ContentStatus.vue:27`) (V).
- **Shape.** In `./styles`, through the `reduced-motion` mixin (`src/styles/_mixins.scss:241`):
  `animation: none` on `.placeholder-glow .placeholder` and `.placeholder-wave`, and the wave's
  mask dropped.
- **Constraint.** The guard is unconditional, because the styles face cannot read
  `$enable-reduced-motion` (`ROADMAP.md:247`) (F).

#### 11. I2 Remote suggestions for Autocomplete and Combobox. Effort M.

- **Evidence.**
  - `taverna:app/vue/components/EntityPicker.vue:9-130` re-implements the APG combobox that
    Autocomplete already ships, only to load options on demand with a debounce and a sequence
    guard (lines 37-77).
  - taverna's CommandBar repeats the pattern (V).
- **Shape.**
  - A `query.vn.autocomplete` event carrying `{ query, signal }` after `data-vn-debounce` ms.
  - `data-vn-filter="none"` ships with the event.
  - For Combobox, the page writes results into the borrowed select through `new Option`, so
    posting and validity stay native (F).
- **Shared-engine fixes (A).**
  - Suspend the count sentence while a query is pending (`src/browser/Listbox.ts:383-390`).
  - Clear the active option when options are replaced. Listbox holds it as an element
    (`Listbox.ts:398-415`) and observes only resize (`Listbox.ts:375-378`).
  - Let a loading row count as showable (`Listbox.ts:362`).
- **Proof.** A fake source with controlled latency and abort, plus `readAXNode` after
  replacement.

#### 12. I3 Clear command. Effort S.

- **Shape.**
  - `button[command="--clear"][commandfor=INPUT_ID]` routed like Copier.
  - For Combobox it calls the existing `clear()` (`src/browser/Combobox.ts:280-282`). For
    Autocomplete it empties the input and runs the existing settle path (V).
  - Focus returns to the input. Readonly and disabled inputs ignore it. The button is named for
    its field (A).
  - The button may share an `.input-group` with the input, but the popup frame stays outside it
    (`src/browser/helpers.ts:1911-1913`).
- **Guide.** Lead with `type="search"` for Autocomplete. Bootstrap's reboot styles the native
  cancel button (`BS:scss/_reboot.scss:534-542`), and Escape clears the field once the popup is
  closed (measured by F).

#### 13. N4 Current state from `aria-current` (gap 8), extended. Effort S.

- **Shape.**
  - Gap 8's rule (`ROADMAP.md:182`) maps `.nav-link[aria-current]:not([aria-current=false])` and
    the list-group counterpart to the active variables.
  - Extend it to `.page-link[aria-current]` for I1 (F) and to list-group items with
    `aria-current="step"` for S5 (V).
- **Why.** The visual and announced states can no longer drift apart (A).

#### 14. I11 Grouped dropdown sections. Effort S.

- **Evidence.**
  - Placement's fixed escape from a plain `overflow: auto` rail is already proven, except under a
    transformed ancestor (`guides/veneer.md:942`). That answers the synthesizer's open question.
  - Dropdown's keys skip hidden items (`BS:js/src/dropdown.js:60,328`; `src/browser/helpers.ts:286-293`).
  - Consumers: `taverna:app/vue/components/NavMenu.vue:95-155` and `CreateMenu.vue:58-133`.
- **Shape.** Add no option. Prove a Collapse toggle inside a menu with
  `data-bs-auto-close="outside"`, arrow keys during a collapsing transition, Placement
  re-measuring as the menu grows (`src/browser/bootstrap/Placement.ts:116-124`), and a menu
  inside a scrollable modal body (A). Add a guide example.

#### 15. C6 Escape in nested overlays. Effort S.

- **Evidence.** Routes run in the capture phase at the document (`src/browser/Veneer.ts:69-73`),
  and Dropdown stops Escape there (`src/browser/plugins.ts:200-205`), as Bootstrap does
  (`BS:js/src/dropdown.js:428-431`). `Dropdown.test.ts` has no modal or offcanvas case, while
  Autocomplete has one (`tests/src/browser/Autocomplete.test.ts:306`) (A).
- **Shape.** An oracle-parity proof for a Dropdown inside a Modal and inside an Offcanvas.

#### 16. S17 Contrast gaps 7, 11, 13, 28, 31, 41. Effort S-M.

- **Evidence.** These are recorded internal gaps with measured readings (`ROADMAP.md:181-215`).
  Neighbor apps work around the same problems:
  - `lloyds:app/browser/components/Toolbar.vue:35-39` keeps solid fills.
  - `supervisor:app/browser/components/FeedList.vue:126-129` picks `outline-primary` (V).
- **Shape.** As each gap states.

#### 17. N3 Tooltip and Popover Escape dismissal and hoverable panels (WCAG 1.4.13). Effort S-M.

- **Evidence.** `src/browser/bootstrap/Tip.ts` has no keydown handler. Bootstrap's `tooltip.js`
  has none and hides on the trigger's `mouseleave` (`BS:js/src/tooltip.js:48,459`). Checked in
  this pass.
- **Shape.** An opt-in departure: Escape hides an open tip without moving focus, and the panel
  stays open while the pointer is over it. Record departure rows.
- **Source.** WCAG 1.4.13 (https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus,
  unverified here) (A). The other tooltip ideas in the synthesis (`V0:components/disclosure/tooltip`)
  stay out: each is a departure with no consumer.

#### 18. I8 Expand-all over table rows. Effort S-M, upstream.

- **Evidence.** The binding writes `aria-expanded` and `aria-controls`
  (`node_modules/@orkestrel/table/dist/src/browser/index.js:853-856`), and the core expansion
  manager can open every row (`core/index.d.ts:268-307`) (A).
- **Shape.**
  - Scope expand-all to the visible view's keys.
  - Keep a fixed label and let `aria-expanded` carry the state (A).
  - A stable detail row is an upstream change (index.js:855).
- **Consumers.** One lineage (`lloyds:app/browser/components/BuildingTable.vue:333-339`).
  Ownership sits in `@orkestrel/table/browser` (`ROADMAP.md:19`).

#### 19. I16 Focused-input write guard (gap 33). Upstream.

- **Shape.** Narrow it to skipping writes to the focused input
  (`lloyds:app/browser/components/BuildingTable.vue:151-159`), in `@orkestrel/form/browser`.
- **Out of scope.** The 400 ms commit debounce and the `pagehide` flush are application
  persistence (`ROADMAP.md:19`) (V).

#### 20. C3 Dead-write audit. Effort S.

- **Evidence.** Listbox writes `data-vn-expanded` (`src/browser/Listbox.ts:175,372`). No rule under
  `src/styles` reads it, although the guide documents it as a hook (`guides/veneer.md:2322-2323`).
  The active-option paint reads `data-vn-active` while `aria-selected` carries the same state
  (`src/styles/composables/_listbox.scss:6-7`) (A).
- **Shape.** Prefer ARIA-state selectors. Exempt documented author hooks from the "read by CSS"
  check.

#### 21. N7 Keyboard-layout-independent Palette shortcut. Effort S.

- **Evidence.** Palette matches `event.key` (`src/browser/Palette.ts:342`), which may not be a
  Latin letter under a non-Latin layout (A, unverified here).
- **Shape.** Fall back to `event.code` for letter keys.

### 3b. Style-only additions, ranked

#### 1. S15 Flush control. Effort S.

- **Evidence.**
  - lloyds and terrain compose `border-0 rounded-0 shadow-none bg-transparent`, where
    `shadow-none` also removes the focus paint (`lloyds:app/browser/components/BuildingTable.vue`).
  - taverna keeps the control with transparent chrome because `.form-control-plaintext` reflows
    (`taverna:app/vue/components/EntityField.vue:68-71`) (V).
- **Shape.**
  - `form-control-flush` keeps the padding.
  - At rest it shows a boundary or underline at 3:1 (gap 41; WCAG 1.4.11), not a transparent
    edge (A).
  - Focus restores the standard paint from `--vn-form-focus-border` (F).
  - Readonly and disabled states read as text without reflow.

#### 2. S6 Native `details`/`summary` defaults. Effort S.

- **Evidence.** supervisor uses 13 `details` elements across five components, and
  `taverna:app/vue/components/content/ChatContent.vue:128-153` uses them too (V). Bootstrap's
  reboot gives `summary` only `display` and `cursor` (`BS:scss/_reboot.scss:596-599`).
- **Shape.**
  - `:where(details)` and `:where(summary)` live in the elements layer.
  - The marker comes from a Veneer token, because the styles face may not call `escape-svg`
    (`ROADMAP.md:247`).
  - The marker rotates through the `transition` mixin.
  - Height motion through `::details-content` and `interpolate-size`, both measured at the floor
    by F.
  - `details[name]` gives exclusive groups.
  - Never offer it as a Collapse replacement (`ROADMAP.md:245`).
- **Specimen.** The showcase needs one.

#### 3. S7 Native `progress`/`meter` defaults. Effort S.

- **Evidence.** `supervisor:app/browser/components/ActivityDetail.vue:35-40` uses a native
  `progress`. `--bs-progress-*` is declared only on `.progress` and `.progress-stacked`
  (`BS:scss/_progress.scss:11-21`).
- **Shape.**
  - Declare the same `--bs-progress-*` names on `:where(progress, meter)` from the root tokens.
    `$progress-bg` is `var(--bs-secondary-bg)` (`BS:scss/_variables.scss:1569,1573`) (F).
  - Follow gap 11 for the bar's ink.
  - Run indeterminate motion through the `reduced-motion` mixin.
  - Paint meter states from `--bs-KEY-text-emphasis` at 3:1.

#### 4. S5 Steps. Effort S, after N4.

- **Evidence.** `taverna:app/vue/components/LifecycleStrip.vue:36-61` draws its steps with stock
  `list-group-horizontal` and writes `aria-current="step"`.
- **Shape.**
  - A modifier on `.list-group-numbered.list-group-horizontal{-bp}`. Bootstrap already numbers
    with a counter (`BS:scss/_list-group.scss:35-44,122-130`) (F).
  - Completed steps derive from `li:has(~ [aria-current="step"])`.
  - Completed and error states still need visually hidden text such as "Completed", because a
    `:has()` fill is not announced (A).

#### 5. S2 Status mark. Effort S.

- **Evidence.** `supervisor:app/browser/styles/status.css:25-47` and
  `taverna:app/vue/components/content/CollectionContent.vue:224` are the consumers.
- **Shape.**
  - `status-dot-KEY` generated with `@each` over `$theme-colors`, each class setting a token
    rather than a color (`ROADMAP.md:106`) (F).
  - The meaning travels in `.visually-hidden` text or `role="img"` with `aria-label`.
  - Each status gets a distinct shape or glyph beside its hue, for WCAG 1.4.1 (A).
  - Any pulse goes through the `reduced-motion` mixin.

#### 6. S4 Timeline. Effort S.

- **Evidence.** taverna builds its timeline from stock list-group rows and an icon
  (`taverna:app/vue/components/content/CollectionContent.vue:213-224`) (V).
- **Shape.** A list-group variant, like `.list-group-numbered` (`BS:scss/_list-group.scss:35-44`),
  that reads the `--bs-list-group-*` tokens so flush, active, and disabled compose (F). The marker
  `::before` is drawn in `currentColor`.

#### 7. S12 Keycap modifier. Effort S.

- **Evidence.** The showcase's Board help sets `<kbd>Alt</kbd>` inside muted copy
  (`app/browser/templates.ts:156`). Bootstrap's reboot styles `kbd` and nested `kbd kbd`
  (`BS:scss/_reboot.scss:309-321`).
- **Shape.**
  - An opt-in modifier on `kbd`, not an element rule, because reboot's look is Bootstrap's (F).
  - Combinations use nested `kbd`, with no `.kbd-group` class.
  - Modifier names are written as words, or the ⌘ glyph gets a label (A).

## 4. Library-wide conventions

### Adopt

| Convention | From | Reason |
| --- | --- | --- |
| Every sentence or name an engine writes has an option hook with an English default, and proofs assert structure rather than English (C1) | `V0:composables/plugins/use-locale` (`ti(key) ?? default`); `V0:guide/tooling/testing`; PrimeVue locale aria keys (`PV:paginator`, `PV:datepicker`) | Listbox's `describe` is the precedent (`src/browser/Listbox.ts:388`). Drag and the table binding hard-code English today (`src/browser/Drag.ts:72,1015-1030`; table `index.js:868`) |
| State attributes are present only when true, and each is read by CSS. Prefer an ARIA state where one exists (C3) | `V0:guide/fundamentals/styling`; `elements:guides/composables.md` | Already Veneer's practice. A cheap proof finds dead writes (`data-vn-expanded`, § 3a item 20) |
| One table states, for every control, how `disabled`, `aria-disabled`, `readonly`, and busy affect focus, activation, submission, and paint (C4) | `V0:components/actions/button`; `V0:systems/emerald/text-field`; `V3:forms` | The neighbor apps disagree on disabled handling. Bootstrap's semantics are `isDisabled` plus `pointer-events: none` (`BS:js/src/util/index.js:126-139`; `BS:scss/_buttons.scss:116`). The table produces I9 |
| One owned announcer per instance: an `<output>`, mounted before its first message, cleared before a repeat, and summarizing rather than speaking per item (C5) | V0 snackbar announcer; `PV:inputtags` count region; `V0:systems/emerald/text-field` | `<output>` has the implicit role `status` at the floor (measured by F). Listbox already clears; Drag does not |
| Escape closes only the innermost overlay (C6) | `V0:systems/bulma/dropdown` | Bootstrap's mechanism already does this (`BS:js/src/dropdown.js:428-431`), so this needs a parity proof, not a mechanism |
| Each new native module documents its parts and the attributes the engine may add, and proofs assert that nothing else is added (C7) | `V0:systems/bulma/index`; V3 anatomy tables; `data-pc-section` in PrimeVue's rendered markup (`tmp/primevue/html/`) | `LISTBOX_ANATOMY` is the precedent. Scope it to new modules so it adds no retroactive documentation overhead (V) |
| Every picker posts through a real native control (C2) | `PV:rating` radios; V0 hidden native mirrors | Combobox already does (`guides/veneer.md:2525-2614`). Make it an acceptance criterion rather than a work item (V), and hide the borrowed control as Combobox does, never with `hidden` (A) |
| Reduced motion and forced colors on every addition (C8) | Absent from PrimeVue CSS, the V0 Emerald spinner, and the V3 docs | Veneer's mixins and forced-colors branches already do this (`src/styles/composables/_drag.scss:63`, `_listbox.scss:18`, `_intake.scss:8`, `_splitter.scss:55`). Make it an acceptance criterion (V) |
| Queue vocabulary: a visible limit and a hold strategy | `V3:snackbar-queue` | The shape E1 needs |
| Tree vocabulary: active kept separate from selected; selection named leaf, independent, or classic | `V0:components/disclosure/treeview`; `V3:treeview` | For E4 when it comes |
| A range-report template behind a describe option | `PV:paginator` | For I1 |

### Decline

| Convention | From | Reason |
| --- | --- | --- |
| Pass-through props and unstyled mode | `PV:passthrough`, `PV:theming/unstyled` | Veneer is markup-first on Bootstrap classes. C7 is the analogue |
| A parallel design-token preset system | PrimeVue presets; V3 theme objects | Veneer retunes `--bs-*` through `--vn-*` paint tokens and `data-vn-theme` packs (`ROADMAP.md:52,96`) |
| A density prop on every component | `V3:alerts`, `V3:lists`, `V3:grids` | Bootstrap's density is `-sm`, `-lg`, and `.table-sm`. Control and cell padding are compiled, and restating them copies the cascade (`ROADMAP.md:15`) |
| Defaults, locale, theme, and other providers | `V3:defaults-providers` and its siblings | Vue idioms. `data-bs-theme` covers a scoped theme |
| Elevation as a component prop | `V3:sheets`, `V3:cards` | Bootstrap's shadow utilities, plus gap 13 for overlays |
| Top-layer popover or native dialog for toasts, menus, or tips; `interestfor`; `appearance: base-select` | Neighbor floaters; platform features present at the floor (measured by F) | They replace covered families (`ROADMAP.md:18,245`). Record them as excluded (N10) |
| JavaScript virtual scrolling | `PV:virtualscroller`, `V3:virtual-scroller`, V0 createVirtual | It breaks Listbox, the Table binding, Drag, and find-in-page. Rows that are not rendered drop out of set size |
| Menu roles on Bootstrap dropdowns | `PV:menubar`, `PV:tieredmenu` | Bootstrap dropdowns are not APG menus. Menu roles fork link navigation |
| A loading button that stays activatable | `V0:components/actions/button` | Bootstrap's loading button is a disabled button holding a spinner (https://getbootstrap.com/docs/5.3/components/spinners/#buttons, unverified here). Veneer pairs `aria-busy` with `aria-disabled` (I9) |
| Up decrements a slider | `PV:slider` | It contradicts `PV:knob`, the APG slider, and V0 |
| An `aria-modal` popup while focus stays in a combobox input | `PV:datepicker` | An unusual mix that PrimeVue itself shows (candidates.md E12) |
| `role="tab"` outside a tablist | `V0:systems/emerald/step` | Invalid ARIA, which the V0 page itself flags |
| Zero treated as indeterminate progress | `V0:components/semantic/progress` | A quirk |
| A clear control that remains on readonly fields | `V3:text-fields` | Veneer's clear ignores readonly and disabled (I3) |
| Formatted number display and input masks | `PV:inputnumber`, `PV:mask`, `V3:mask-inputs` | They split the shown value from the submitted value and break native validation and posting |
| Swipe-to-dismiss toasts | `elements:src/styles/composables/_toast.scss` | No Bootstrap counterpart (F) |
| `column-reverse` chat and `row-reverse` rating tricks | Common practice; candidates.md E2 and E11 | They put visual order against reading and focus order (WCAG 1.3.2, 2.4.3) |

## 5. Where the lenses disagreed, and how this lane ruled

| Item | F | V | A | Ruling and the evidence that decided it |
| --- | --- | --- | --- | --- |
| E1 Toaster | build-next | build-later | build-next | **Build-next.** No lens cut it and two support it. V's consumer correction is accepted: taverna has no toast (grep), lloyds and terrain are one lineage, and supervisor's silence is policy. Its adopt-don't-render shape is adopted. The announcer stays on by default with a per-toast `data-vn-silent`, because Bootstrap's own guidance and every showcase toast intend to announce, while V's opt-in rests on supervisor's policy alone |
| E1 announcer channel | one channel: owned output or container region | opt-in announcer | owned polite and assertive outputs; toast has no role | **Owned outputs, with the toast carrying no live role** (A, F option a). A region inserted with its text may not announce (V0 snackbar), and clearing before a fill makes repeats audible (C5). An authored live role is refused by the anatomy check |
| E1 and gap 35 | sequence after gap 35 | n/a | gap 35 does not block | **Not blocked.** Palette already composes Modal through the per-document Registry (`src/browser/plugins.ts:847`; `ROADMAP.md:209`) |
| E1 and gap 24 | hold the queue while an `aria-modal` overlay is open; no z-index token | a separate opt-in Toast option | hold the queue | **Both, opt-in:** N1 for single toasts and a queue hold in E1. No stacking token, because the sheet owns stacking (`guides/veneer.md:936`) |
| E1 vs E2 rank | both build-next | E2 first | E1 first | **E1 first.** `ROADMAP.md:169` chooses additions through showcase uses, and only E1 has them (three pages). E2 is smaller but needs a specimen first |
| E2 Follow log | build-next, CSS first | build-next | build-later (no showcase use) | **Build-next.** No lens cut it and two support it. A's showcase concern becomes a required specimen. CSS-first is adopted because the measurement was reproduced, and it also follows streaming text, which V's ResizeObserver plan was designed to catch |
| E2 and `aria-busy` | page's | engine never writes it | engine sets it during bulk replacement | **The page's** (F, V). Two lenses agree, and taverna and supervisor place their live attributes differently |
| E3 Roving engine | cut (native `focusgroup` measured) | build-next | build-next | **Not build-next**, because a lens cut it. The measurement was reproduced on the floor binary (§ 0), and the floor is Chromium-only with no fallbacks (`guides/veneer.md:938`). The toolbar need all three lenses accept moves to N2 (improve-existing, rank 9). The engine moves to build-later as a fallback |
| E6 Number stepper | build-later | cut | build-later | **Build-later**, lowest. Two lenses hold it a sound native fit. V's evidence (eleven unstepped number fields) sets its rank |
| E9 Check-all | build-later | cut | cut | **Cut.** Two lenses cut it, and `data-table-page` covers bound tables (`node_modules/@orkestrel/table/dist/src/browser/index.js:871-877`) |
| E11 Rating | build-later | cut | build-later | **Build-later (deferred).** Two lenses agree, and the roadmap defers rather than excludes it (`ROADMAP.md:245`) |
| E12 Date grid | cut | cut | build-later | **Cut.** Two lenses cut it, and `showPicker()` is present at the floor (measured by F) |
| I1 ownership | commands-first | upstream table package | Veneer's table plugin | **Upstream native controls with Veneer presentation.** `ROADMAP.md:19` and `guides/veneer.md:1537` assign native table mechanics to `@orkestrel/table/browser`. The command form is kept as the stated alternative |
| I1 numbered window | optional, from a `<template>` | later | later | **Optional and later.** No pager in any consumer uses numbered pages |
| I3 for Autocomplete | `type="search"` only | command | command | **Command for both, with the guide leading with `type="search"`.** The showcase's `type="search"` Contents field still builds a visible Clear (`app/browser/factories.ts:1611-1622`), and so does taverna (`EntityPicker.vue:100-109`) |
| I7 Intake | improve-existing | build-later | build-later | **Build-later.** Two lenses, one lineage, and an omission the guide made on purpose (`guides/veneer.md:1380`) |
| I8 Expand-all | improve-existing | build-later | improve-existing | **Improve-existing, upstream.** Two lenses, and the core manager makes it a thin command |
| I9 guard | cancel in the scope router or capture root | engine routes only | engine routes only | **Engine routes only.** Two lenses, and a scope-wide guard would swallow application handlers |
| I9 paint | `--bs-btn-disabled-*` | gap 18 tokens | gap 18 tokens | **Compatible:** paint from `--bs-btn-disabled-*`, which `_paint.scss` routes to the tokens gap 18 retunes |
| I12 Carousel | improve-existing | build-later | build-later | **Build-later.** Two lenses, and nothing autoplays |
| I13 Tab manual | build-later | cut | build-later | **Build-later**, lowest |
| I14 Time title | improve-existing | build-later | cut | **Cut.** The guide's deliberate ruling (`guides/veneer.md:1578-1579`) and the weakness of `title` (WCAG technique H33, unverified here) outweigh a low-value opt-in |
| S1 color | unify the colors | n/a | n/a | **One rule, in gap 16's `--bs-primary-text-emphasis`** for elements and components, because the element default uses `--bs-primary` today (`src/styles/elements/_controls.scss:118`) |
| S2 Status mark | style-only | build-later (app policy) | style-only | **Style-only.** Two lenses, and `ROADMAP.md:237` names it. The color policy stays the app's, because the classes only set tokens |
| S3 Avatar | build-later | build-later | style-only | **Build-later.** Two lenses, and no consumer |
| S4 Timeline | style-only (a list-group variant) | build-later (stock serves) | style-only | **Style-only, as a list-group variant, ranked low.** Two lenses, and `ROADMAP.md:237` names it |
| S5 Steps | style-only | improve-existing via gap 8 | style-only | **N4 first, then a style-only modifier.** The two shapes compose |
| S6 `::details-content` | measured at the floor | n/a | unverified | **Supported.** A measurement outranks an unverified flag |
| S10 Subtle variants | style-only (`btn-subtle-KEY` only) | cut | style-only | **Build-later for `btn-subtle-KEY`; cut `text-bg-subtle-KEY`.** Two lenses accept the fit, but no lens cites a consumer, and `ROADMAP.md:169` selects by use |
| S11 Chip | build-later | cut | build-later | **Build-later**, gated on E5 |
| S12 Keycap | style-only | build-later | style-only | **Style-only.** Two lenses, and an internal consumer (`app/browser/templates.ts:156`) |
| S13 Sticky header | style-only | build-later | style-only | **Build-later.** No lens cites a table consumer, and `ROADMAP.md:169` selects by use |
| S14 Stacked table | style-only | build-later | build-later | **Build-later.** Two lenses, and both consumers rearrange content |
| S15 Flush rest boundary | n/a | n/a | 3:1 rest boundary | **A's boundary**, over mailbox's transparent-at-rest. WCAG 1.4.11 and gap 41 back it |
| S16 content-visibility | build-later (measured hazard) | build-later | style-only | **Build-later.** Two lenses and a measured containing-block hazard |
| C2, C8 | adopt | cut (already practice) | adopt | **Adopt as acceptance criteria, not work items.** This satisfies all three |
| C7 | adopt | build-later | adopt | **Adopt, scoped to new modules.** This answers V's overhead concern |

Each judge's missing candidates were handled as follows:

- **F:**
  - Native `focusgroup` became N2.
  - The find-in-page idea became N5 (build-later).
  - One focus color folded into S1.
  - Gap 8 on `.page-link` became N4.
  - `base-select` and `interestfor` were recorded as excluded (N10).
  - The Placement answer closed I11's open question.
- **V:**
  - The Vue face is a sequencing note under N6.
  - The gap 24 option became N1.
  - The busy button folded into I9.
  - The pager focus handoff folded into I1.
  - The sticky inner header is a guide note: stock `position-sticky top-0 z-1` composes it
    (`taverna:app/vue/components/ContentHeader.vue:8-9`).
  - The Halfmoon pack became N6.
- **A:**
  - Tip Escape became N3.
  - The Drag strings became § 3a item 5.
  - The pager focus loss folded into I1.
  - Gap 8 became N4.
  - The stack hold folded into E1.
  - The showcase's `display: none` live region became § 3a item 5.
  - The Palette layout issue became N7.

## 6. Sources

### Veneer (repository files)

- `ROADMAP.md`, lines 15, 18, 19, 52, 96, 97, 106, 107, 144, 146, 169, 175-217 (gaps 1-43),
  219, 227, 237, 239, 245, 247, 249
- `guides/veneer.md`, lines 932, 934, 936, 938, 942, 1052, 1335-1391, 1537-1545, 1578-1579,
  2304-2309, 2322-2323, 2385-2425, 2427-2523, 2525-2614, 2631-2636, 3174-3225, 3227-3406
- `tmp/research/candidates.md`
- `src/browser/bootstrap/Toast.ts`
- `src/browser/bootstrap/Modal.ts`
- `src/browser/bootstrap/Offcanvas.ts`
- `src/browser/bootstrap/Trap.ts`
- `src/browser/bootstrap/Tip.ts`
- `src/browser/bootstrap/Placement.ts`
- `src/browser/bootstrap/Tab.ts`
- `src/browser/bootstrap/Carousel.ts`
- `src/browser/types.ts`
- `src/browser/plugins.ts`
- `src/browser/Registry.ts`
- `src/browser/Palette.ts`
- `src/browser/Listbox.ts`
- `src/browser/Combobox.ts`
- `src/browser/Drag.ts`
- `src/browser/helpers.ts`
- `src/browser/Veneer.ts`
- `src/browser/VeneerTable.ts`
- `src/browser/Time.ts`
- `src/styles/elements/_controls.scss`
- `src/styles/components/_paint.scss`
- `src/styles/surfaces/_listbox.scss`
- `src/styles/composables/_listbox.scss`
- `src/styles/composables/_sort.scss`
- `src/styles/composables/_drag.scss`
- `src/styles/composables/_intake.scss`
- `src/styles/composables/_splitter.scss`
- `src/styles/_mixins.scss`
- `src/vue/composables/index.ts`
- `app/browser/Accounts.ts`
- `app/browser/Mail.ts`
- `app/browser/Dispatch.ts`
- `app/browser/Records.ts`
- `app/browser/Showcase.ts`
- `app/browser/factories.ts`
- `app/browser/templates.ts`
- `app/browser/pages/accounts.html`
- `app/browser/pages/mail.html`
- `app/browser/pages/dispatch.html`
- `app/browser/sections/button-group.html`
- `tests/setupBrowser.ts`
- `tests/src/browser/Autocomplete.test.ts`
- `tests/src/browser/Listbox.test.ts`
- `tests/src/browser/VeneerTable.test.ts`
- `node_modules/@orkestrel/table/dist/src/browser/index.js`
- `node_modules/@orkestrel/table/dist/src/core/index.d.ts`
- `%LOCALAPPDATA%\ms-playwright\chromium-1243\chrome-win64\chrome.exe` (Chromium 153.0.8010.12,
  the probe binary)

### Bootstrap 5.3.8 (`node_modules/bootstrap/`)

- `scss/_toasts.scss`
- `scss/_pagination.scss`
- `scss/_buttons.scss`
- `scss/_button-group.scss`
- `scss/_placeholders.scss`
- `scss/_progress.scss`
- `scss/_spinners.scss`
- `scss/_reboot.scss`
- `scss/_tables.scss`
- `scss/_list-group.scss`
- `scss/_transitions.scss`
- `scss/_utilities.scss`
- `scss/_variables.scss`
- `scss/helpers/_focus-ring.scss`
- `scss/forms/_form-check.scss`
- `scss/forms/_form-control.scss`
- `scss/forms/_form-range.scss`
- `js/src/toast.js`
- `js/src/modal.js`
- `js/src/offcanvas.js`
- `js/src/dropdown.js`
- `js/src/tooltip.js`
- `js/src/tab.js`
- `js/src/collapse.js`
- `js/src/util/index.js`
- `js/src/util/focustrap.js`
- `js/src/dom/event-handler.js`

### Neighbor apps

**lloyds** (`C:\Users\mikes\WebstormProjects\lloyds\`)

- `package.json`
- `app/browser/components/ToastHost.vue`
- `app/browser/stores/ToastStore.ts`
- `app/browser/components/Toolbar.vue`
- `app/browser/components/DeleteDialog.vue`
- `app/browser/components/CarrierGuidesModal.vue`
- `app/browser/components/BuildingTable.vue`
- `app/browser/components/CarrierResults.vue`
- `app/browser/composables/useDragDrop.ts`
- `app/browser/composables/useExpandable.ts`
- `app/browser/styles/main.scss`
- `app/browser/helpers.ts`

**terrain** (`C:\Users\mikes\WebstormProjects\terrain\`)

- `package.json`
- `app/browser/components/ToastHost.vue`
- `app/browser/components/Toolbar.vue`
- `app/browser/components/TipsTricksModal.vue`
- `app/browser/components/BuildingTable.vue`
- `app/browser/styles/index.scss`

**taverna** (`C:\Users\mikes\WebstormProjects\taverna\`)

- `package.json`
- `app/vue/components/content/ChatContent.vue`
- `app/vue/components/content/EntityContent.vue`
- `app/vue/components/content/CollectionContent.vue`
- `app/vue/components/content/entity/JunctionTable.vue`
- `app/vue/components/EntityPicker.vue`
- `app/vue/components/CommandBar.vue`
- `app/vue/components/ConfirmDialog.vue`
- `app/vue/components/ContentStatus.vue`
- `app/vue/components/LifecycleStrip.vue`
- `app/vue/components/EntityField.vue`
- `app/vue/components/ContentHeader.vue`
- `app/vue/components/NavMenu.vue`
- `app/vue/components/CreateMenu.vue`
- `app/vue/composables/DropdownBinding.ts`

**supervisor** (`C:\Users\mikes\WebstormProjects\supervisor\`)

- `package.json`
- `app/browser/ApplicationView.vue`
- `app/browser/components/FeedList.vue`
- `app/browser/components/CommandBar.vue`
- `app/browser/components/StackItem.vue`
- `app/browser/components/UserPanel.vue`
- `app/browser/components/ActivityDetail.vue`
- `app/browser/composables/usePlaceholder.ts`
- `app/browser/styles/focus.css`
- `app/browser/styles/status.css`

### Neighbor frameworks

- `elements:src/browser/factories/createToast.ts`
- `elements:src/styles/composables/_toast.scss`
- `elements:src/browser/factories/createMenu.ts`
- `elements:guides/composables.md`
- `mailbox:src/styles/_tokens.scss`
- `mailbox:src/styles/_disclosure.scss`
- `scsr:app/browser/styles/components.css`

### PrimeVue (from `tmp/primevue/text/<slug>.txt`)

- https://primevue.dev/paginator
- https://primevue.dev/inputtags
- https://primevue.dev/autocomplete
- https://primevue.dev/rating
- https://primevue.dev/slider
- https://primevue.dev/knob
- https://primevue.dev/datepicker
- https://primevue.dev/inputnumber
- https://primevue.dev/mask
- https://primevue.dev/menubar
- https://primevue.dev/tieredmenu
- https://primevue.dev/virtualscroller
- https://primevue.dev/passthrough
- https://primevue.dev/theming/unstyled
- https://primevue.dev/commandmenu

### Vuetify 3 (from `tmp/vuetify/v3/<slug>.md`)

- https://vuetifyjs.com/en/components/snackbar-queue/
- https://vuetifyjs.com/en/components/infinite-scroller/
- https://vuetifyjs.com/en/components/treeview/
- https://vuetifyjs.com/en/components/text-fields/
- https://vuetifyjs.com/en/components/forms/
- https://vuetifyjs.com/en/components/alerts/
- https://vuetifyjs.com/en/components/lists/
- https://vuetifyjs.com/en/components/grids/
- https://vuetifyjs.com/en/components/sheets/
- https://vuetifyjs.com/en/components/cards/
- https://vuetifyjs.com/en/components/defaults-providers/
- https://vuetifyjs.com/en/components/virtual-scroller/
- https://vuetifyjs.com/en/components/mask-inputs/

### Vuetify 0 (from `tmp/vuetify/v0/<path>.md`)

- https://0.vuetifyjs.com/components/semantic/snackbar
- https://0.vuetifyjs.com/components/disclosure/treeview
- https://0.vuetifyjs.com/components/disclosure/tooltip
- https://0.vuetifyjs.com/components/forms/combobox
- https://0.vuetifyjs.com/components/actions/button
- https://0.vuetifyjs.com/components/semantic/progress
- https://0.vuetifyjs.com/composables/plugins/use-locale
- https://0.vuetifyjs.com/guide/fundamentals/styling
- https://0.vuetifyjs.com/guide/tooling/testing
- https://0.vuetifyjs.com/systems/bulma/index
- https://0.vuetifyjs.com/systems/bulma/dropdown
- https://0.vuetifyjs.com/systems/emerald/text-field
- https://0.vuetifyjs.com/systems/emerald/step

### Platform and standards (cited by URL; none fetched in this pass, all unverified here)

- https://www.w3.org/WAI/ARIA/apg/patterns/alert/
- https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/
- https://www.w3.org/WAI/ARIA/apg/patterns/treeview/
- https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
- https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/
- https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/
- https://www.w3.org/WAI/ARIA/apg/patterns/radio/
- https://www.w3.org/WAI/ARIA/apg/patterns/carousel/
- https://www.w3.org/TR/wai-aria-1.2/#log
- https://www.w3.org/TR/wai-aria-1.2/#aria-busy
- https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts
- https://www.w3.org/TR/WCAG22/
- https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus
- https://www.w3.org/WAI/WCAG22/Techniques/html/H33
- https://getbootstrap.com/docs/5.3/components/toasts/#accessibility
- https://getbootstrap.com/docs/5.3/components/spinners/#buttons
- https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-anchor
- https://open-ui.org/components/focusgroup.explainer/
