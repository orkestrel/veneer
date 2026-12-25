# Reconciliation of 2026-12-25

The user directed this reading on 2026-12-25, before the 0.0.1 release: set Veneer's parts beside the uiCookies catalog, the native features of Chromium, and the three reference applications (garage, terrain, and brokerage), and rule on each part that Veneer lacks.

## Sources and limits

- **uiCookies.** The `cookies-sweep` lane (Claude Haiku 5.5, 2026-12-25) read the catalog page, the sitemaps, and 70 of the 87 collection pages. It did not open 17 collections that the map of 2026-11-10 holds and the sitemap dates before that day. A set whose page states no script use is marked as the lane inferred it.
- **Chromium.** The Orchestrator read each feature with `CSS.supports` and prototype tests in Chromium 159.0.8154.112, the build of the session's own Playwright, on 2026-12-25. The `native-sweep` lane read the release notes of Chromium 141 through 154; they name the release of 14 of the 75 features asked, so most versions stay unread. The package's floor is Chromium 153, and § Findings states what build the proofs run on.
- **Applications.** The `parts-status` lane (Claude Haiku 5.5, 2026-12-25) marked the 62 rows of `applications.md` § Parts that name a gap against the tree at `71bfe60`. It matched by heading and keyword, so the Orchestrator read `ideas.md` and `plan.md` for each row it left open.

## Rulings

Each row takes one ruling:

- `held`: the tree holds the part, as an engine, a class, a section, a page, or a recipe of the guide.
- `add`: the part joins 0.0.1, in the unit that § The additions names.
- `later`: the part waits for the trigger its row names, with a row in `ideas.md`.
- `declined`: the part stays out, for the reason its row gives.

## What the three sources agree on

The following parts stand in two or more sources and in no class or recipe of Veneer:

| Part | Sources | Ruling |
| --- | --- | --- |
| A text capped at a count of lines | garage (`focus.css:220`, the toast), brokerage (`RecordText.vue:28`, the long record text) | `add`: `max-lh-N`, the pair of `min-lh-N` |
| A region capped at a share of the window | garage (`focus.css:225`), brokerage (`palette.scss:189`, its own `max-height` utilities) | `add`: `max-svh-KEY` and its breakpoint forms, the pair of `svh-KEY` |
| A text area that grows with its text | brokerage (`TurnField.vue:28`, by script), uiCookies Text inputs (the Textareas set), Chromium (`field-sizing: content`) | `add`: `field-sizing-content`, with no script |
| A toolbar with one tab stop and arrow keys | Chromium (`focusgroup`), research N2 | `later`: ruled on 2026-12-25; see § Decisions owed |
| A choice drawn as a tile over a hidden radio | brokerage (Choice tiles), uiCookies (Sign-up ticket cards, Product swatches, Pricing billing toggle) | `later`: `btn-check` composes it; a recipe waits for a kept page that needs one |
| A one-time code field | uiCookies (Text inputs, Login forms, and two Bootstrap 6 packs) | `later`: one field with `autocomplete="one-time-code"` and `inputmode="numeric"` is the form a password manager and a screen reader both read; a recipe waits for a kept page |
| Printing with no chrome, tint, or shadow | garage (its print rule), uiCookies (Invoices and receipts, the papertrail kit) | `later`: Bootstrap's `d-print-none` leaves chrome out; a paper sheet in a pack waits for a second application |

## uiCookies

The catalog page lists 107 packs on 2026-12-25: 87 collections and 20 application kits. The map of `uicookies.md` § Map holds 50 collections, and each keeps its verdict: the sweep found no set that changes one.

The following table rules on the 31 collections for Bootstrap 5 or plain CSS that the map lacks, in the map's own verdict words:

| Collection | Verdict | Veneer's home | Ruling |
| --- | --- | --- | --- |
| Text inputs | REFINE | `form-controls`, `floating-labels`, `input-group`, `clear-button`, `tags-input`, `validation` | `held`, except the growing text area (`add`), the one-time code (`later`), and input masks (`declined`: a mask rewrites what a person types, and `@orkestrel/form` parses a value at its edge) |
| Login forms | COMPOSE | the Sign in page | `held` |
| Sign-up and registration | COMPOSE | the Sign in page, `validation`, `meters` | `held`; a strength meter is a `meter` and the page's own rule |
| Hamburger menus and close buttons | STOCK | `navbar`, `close-button`, `offcanvas` | `held`; an animated glyph is decoration |
| Countdown timers | COMPOSE | `relative-time` | `later`: `VeneerTime` writes relative and absolute times; a countdown waits for a kept page with a deadline |
| Dashboard widgets | COMPOSE | the Overview destination, `meters`, `progress`, `card` | `held`; a chart is outside the package |
| Profile cards | COMPOSE | `card`, `avatars` | `held` |
| Interactive maps | OUT | none | `declined`: a map is an application with its own library |
| Hero sections | COMPOSE | the Launch page | `held` |
| Testimonials | COMPOSE | the Launch page, `figures`, `carousel` | `held` |
| Feature sections and calls to action | COMPOSE | the Launch page | `held` |
| Newsletter signup forms | COMPOSE | `form-layout`, `validation`, `modal` | `held` |
| Stats and animated counters | OUT | none | `declined`: a figure that counts up is motion with no information (P7) |
| Glassmorphism, Neumorphism, Neobrutalism, Claymorphism, and Retro kits | OUT | `themes` | `declined`: each is a skin; a pack sets tokens, and One Half is the one pack beside the default |
| Dark UI kit | STOCK | `color-modes`, `themes` | `held` |
| Product cards | COMPOSE | `card`, `checks-radios` | `held`; the swatch picker is the choice tile (`later`) |
| Shopping cart and checkout | COMPOSE | `offcanvas`, `form-layout`, `steps-timeline` | `held` as parts; the flow is an application |
| Pricing tables | COMPOSE | `card`, `tables`, `button-group` | `held` |
| Invoices and receipts | COMPOSE | the Recipes wide table and footer-band card, `tables` | `held`, except the paper sheet (`later`) |
| Image galleries and lightboxes | COMPOSE | `images`, `modal`, `carousel` | `held` as parts; a lightbox engine is `later`, behind a kept page that shows images |
| Image comparison sliders | OUT | none | `declined`: a media part with one use; `VeneerSplitter` shares a space between two panes and is not built for one image over another |
| Colour palettes | STOCK | `tokens`, `color-background` | `held` |
| 3D effects | OUT | none | `declined`: decoration |
| 404 pages, error pages, and coming soon pages | COMPOSE | the Recipes failed block, `alerts` | `held` as parts; a whole page is an application |

Six collections build on the Bootstrap 6 alpha (forms, cards, tables, navbars, modals, and login). They are `declined` under the user's ruling of 2026-11-11, which pins Bootstrap 5.3.8. Their parts that Bootstrap 5 can hold have rows in the preceding table or in the map.

The 20 application kits are whole applications, so each is COMPOSE. The following list names the Veneer page or engine nearest to each kit that has one:

- filegrove (a file manager): the Files page, `VeneerIntake`, `VeneerSplitter`.
- tablecraft (a table configurator) and giftledger: the Prices page, `VeneerTable`.
- importbench (a CSV import): `VeneerIntake`, `steps-timeline`, `VeneerTable`.
- stateframe (loading skeletons) and fallback (empty and failed states): `placeholders`, the Recipes loading and failed blocks.
- papertrail (print documents): the paper sheet row of § What the three sources agree on.
- accessgrid (a permission grid): `tables`, `checks-radios`.
- querynest (a filter builder) and formweave (a conditional form builder): `VeneerTagger`, `VeneerCombobox`, `form-state`. A builder of nested conditions is `later`, behind an application that needs one.
- The other 11 kits (flowpath, gatehouse, hourledger, loanroom, hirelane, routeboard, claimdesk, shiftkind, taskharbor, seatloom, and one dashboard) compose cards, tables, lists, and forms that the sections hold.

## Chromium features

The engines and sheets use the following features: the Popover API with `popover=hint`, anchor positioning with `position-try-fallbacks` and `position-area`, Invoker Commands, `@starting-style` with `transition-behavior: allow-discrete`, `interpolate-size`, `content-visibility`, `scrollend`, `moveBefore`, `inert`, `:user-invalid`, `:has()`, `light-dark()`, `color-mix()`, `text-wrap`, `@scope`, `@layer`, `@property`, the CSS Custom Highlight API, `overscroll-behavior`, `::details-content`, the Screen Wake Lock, Fullscreen, and Clipboard APIs, `Intl.RelativeTimeFormat` and `Intl.DurationFormat`, the three observers, and the dynamic viewport units.

The following table rules on each feature that Chromium 159 has and Veneer does not use:

| Feature | What it could do here | Ruling |
| --- | --- | --- |
| `field-sizing: content` | Grow a text area with its text | `add`; ideas 331 and 333 keep it out of table cells and selects |
| `focusgroup` | Give a toolbar one tab stop and arrow keys | `later`: research N2; see § Decisions owed |
| `hidden=until-found` | Let find-in-page open a Collapse | `later`: research N5, idea 137; it conflicts with `.collapse:not(.show)` |
| `dialog` with `closedby` | Draw Modal as a native dialog | `declined`: Bootstrap's Modal is a `div` with a backdrop, and B1 keeps its markup |
| `CloseWatcher` | Close a Modal or an Offcanvas on the Android back gesture | `later`: no device reading says what the gesture does under an open Modal; a row joins `ideas.md` |
| Trusted Types | Run under `require-trusted-types-for 'script'` | `later`: see § Findings; the guide names the limit |
| Sanitizer API, `setHTML` | Replace `sanitizeMarkup` | `declined`: Tooltip and Popover take Bootstrap's `allowList` option, which the Sanitizer's configuration does not express one for one |
| Container queries, scroll-state queries | Lay a part out by its pane's width; read `stuck` with no script | `later`: Bootstrap 5 lays out by viewport breakpoints; a row joins `ideas.md` for a pane-width form of the grid |
| `appearance: base-select`, `::picker(select)`, `interestfor` | Style the native select; open a tip on interest | `declined`: research N10, idea 196 |
| View transitions | Animate a pane or a mode change | `declined`: idea 191 |
| Scroll-driven and scroll-triggered animations | Reveal on scroll | `declined`: P7 |
| `::scroll-marker`, `::scroll-button`, `scroll-target-group` | A carousel and a contents list with no script | `later`: idea 257 |
| `details` with `name` | One open disclosure of a set | `held` as markup: the `details` section styles native details, and the attribute needs no class |
| The `search` element | Mark a search landmark | `later`: the Navbar section and the Mail page write `role="search"` on a form; the element replaces the role when a unit next edits them |
| `showPicker()`, `EyeDropper`, Web Share, Badging, File System Access | Open a native picker or sheet | `declined`: no reference application calls one, and `VeneerCopier` holds the one share act the applications show, a copy |
| `text-box-trim`, `corner-shape`, `border-shape`, `contrast-color()`, `sibling-index()`, `if()`, `calc-size()`, typed `attr()`, `reading-flow`, gap decorations | Sheet conveniences | `declined`: each would change a value that Bootstrap compiles (B1), and no part needs one |
| Navigation API, Speculation Rules, `scheduler`, `Temporal`, `AbortSignal.any`, Compression Streams | Application plumbing | `declined`: an application's own, with no part in a component package |
| `scrollbar-gutter`, `scrollbar-color` | Hold a scroller's width; tint a scrollbar | `declined`: the guide's scroll regions reserve by layout, and a tinted scrollbar is a skin |

## Applications

Of the 62 rows that name a gap, the tree holds 20: 5 as classes or engines and 15 as recipes or guide sections. `applications.md` predates the recipes of 2026-12-24, so its Gap cells for those 20 are stale.

The following table rules on the other 42 rows, by group:

| Rows | Ruling |
| --- | --- |
| Text capped at lines; height up to that of the window | `add`: see § The additions |
| Shadow with an edge; heading scale; quiet underline navigation; action row in body ink; room for a toast; primary retint | `declined`: ideas 489 through 494, each drawn by one application |
| Search-and-ask bar; thinking that is remembered; the question thread, proposed change, and dated answer | `later`: ideas 461, 462, and 464; brokerage alone holds them |
| Focus ring on a validated field | `later`: idea 473 |
| Field written while typing; typed text kept through a refresh; row state that settles in the background; batch answer | `declined`: the record and its transport are the application's (E1); the fix round of 2026-12-25 states the Settings form's own rule for a read that replaces a draft |
| Page head that shrinks; summary band; one-line empty section; count tile; verdict card; sibling strip; comparison table; long list preview; history with before and after; reasons list; question rows; follow-up well; repeating rows; record folded to a line; running total; secret shown one time; destructive control that waits; phone menu of a record's parts; field as wide as its content; paper form; stage rail with a count | `later`: each composes from classes the sections hold, and none needs a rule in a sheet. A recipe joins the guide when a kept page of the showcase builds the part, which is how the 12 recipes of 2026-12-24 arrived |
| Choice tiles; printing | `later`: see § What the three sources agree on |
| Focus after a removal | `held` in Tagger and on the Files page, which each move focus to a named neighbor; a recipe sentence is `later` |

## Findings

- **Trusted Types.** The showcase built from `71bfe60` loads with no error under no policy, and under `require-trusted-types-for 'script'` it stops at its first `innerHTML` write (Chromium 159, 2026-12-25). In `src/browser`, two lines write markup from a string, both on the Tooltip and Popover path (`helpers.ts:419` and `helpers.ts:430`), and `sanitizeMarkup` parses a string through `DOMParser`. No reading ran of an engine alone under the policy. The guide states the limit, and a gap row holds the repair: a named policy that wraps `sanitizeMarkup`.
- **The stale gap cells.** `applications.md` names a gap in 20 rows that the tree holds, and `recommendation.md` cites gaps 13, 28, 31, 41b, 69, 72, and 76a as open where `gaps.md` records each done. Both files are research of their date; `gaps.md` and this file hold the standing.
- **The floor.** The guide states a floor of Chromium 153, and the proofs of this tree run on Chromium 161.0.8219.4, the build that the project's Playwright 1.66.1 installs. The readings at 141 and 153 that the guide cites date from 2026-10 and 2026-11, before the Playwright upgrade, so no proof of the release tree ran at the floor. The guide names that, and a deferral row holds the floor reading.

## The additions

One unit, `caps`, adds three utilities to `src/styles/utilities`, each with its constant, its sheet case, its specimen, and its guide sentence:

- `max-lh-N` sets `max-height` to N lines, for N of 2, 3, and 6. A page pairs it with `overflow-hidden` or `overflow-auto`.
- `max-svh-KEY` and `max-svh-BREAKPOINT-KEY` set `max-height` to a share of the small viewport height, for each key and breakpoint that `svh-KEY` takes. Tenet P7 holds: a page caps a scroller under `lg` only where the page itself does not scroll.
- `field-sizing-content` sets `field-sizing: content` on a text area, which then grows from one line, or from a `min-lh-N` floor, to a `max-lh-N` cap; `rows` has no effect on it (Chromium 161.0.8219.4, read by the unit `caps` on 2026-12-25). The cap counts padding and border, so a framed field puts `form-control` on a parent.

## Decisions owed

One ruling was owed: research N2, a toolbar's arrow keys through the native `focusgroup` attribute. The user handed the open decisions to the Orchestrator on 2026-12-25 ("you may plan, design, and decide"), and the Orchestrator ruled it `later`: the attribute joins the showcase's toolbars after 0.0.1, as idea 192 holds it. The attribute gives one tab stop, arrow movement, `Home` and `End`, and memory, with no engine, and `recommendation.md` § Facts checked holds its reading at the floor. Bootstrap's own toolbar keeps a tab stop on each button. The Orchestrator recommends the attribute on the showcase's toolbars with one guide sentence, after 0.0.1.
