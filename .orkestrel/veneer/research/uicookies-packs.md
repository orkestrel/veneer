# uiCookies pack and catalog reads

This file holds the 2026-11-10 reads of the live uiCookies pack pages and a search-level catalog sweep. The `planner` ruling of 2026-11-11 rests on it (`.orkestrel/veneer/plan.md` § State). The user asked on 2026-11-11: "provide Fable 5.2 all the information we have about uicookies, it's candidates, and even the research we have about the other candidates that might not have made it through, do the research in parallel first and even have them looked up directly with haiku and/or sonnet and bring everything to Fable 5.2 to decide what to add/remove/change."

`.orkestrel/veneer/research/uicookies-premises.md` holds the premise reads of candidates C1 to C12, `.orkestrel/veneer/research/uicookies-engines.md` holds the comparison, and `.orkestrel/veneer/research/uicookies.md`, `uicookies-collections.md`, and `uicookies-snippets.md` hold the earlier 2026-10-20 maps and reads.

## Method and limits

- **Page reads.** The web-fetch agent read each page below verbatim, and every request returned HTTP 200, with none refused. The notes describe behavior in prose, and no code was read or copied.
- **Search sweep.** The catalog sweep had WebSearch alone, so every fact in § Catalog sweep comes from a result title or snippet and no page read. Confirm any load-bearing fact on its page before a candidate rests on it.
- **Clock.** The sweep's brief dated its read 2026-11-11 and the environment clock read 2026-11-10, so the date is flagged and unresolved.
- **User ruling.** On 2026-11-11 the user ruled: "I know bootstrap 6 is out but not stable, so let's keep everything at the latest bootstrap version for 5, but we can still look at those bootstrap 6 components for inspiration and information." § Bootstrap 6 (alpha) holds inspiration only.
- **License.** https://uicookies.com/license/ says the templates are free for personal and commercial use, attribution is optional, and changing anything is allowed. Reselling or redistributing the templates is not. The terms cover template files, not ideas or interaction patterns.

## Headline facts

- The five October 2026 packs each hold eight sets in three versions: plain HTML and CSS, Bootstrap 5.3.8, and Tailwind CSS 4. The packs are Tree Views, Drag and Drop, Notifications, Scroll Effects, and Comments.
- The two Bootstrap 6 pages describe an alpha that the dialogs page calls "not published to npm". That page says: "For a site you have to maintain today, Bootstrap 5 is still the safer answer."
- Drag appears only in the Drag and Drop pack.
- Checkbox hierarchy and tree filtering appear only in Tree Views, which has no drag.
- Context menus appear only as a named Menus item with no trigger described. Action submenus appear on no pack page.

## Tabs

Source: https://uicookies.com/downloads/tabs/.

- **Count:** 22 designs, 14 with no JavaScript. The CSS-only sets are radio groups, and the JavaScript sets "carry the full ARIA pattern".
- **Kinds:**
  - sliding underline, pill segments, vertical, and boxed;
  - scrollable bars;
  - closable browser tabs;
  - two-level navigation;
  - deep-linkable panels (the URL fragment);
  - swipeable panels, a wizard, filter tabs, and a pricing comparison.
- **Overflow:** scrollable bars, and one design that folds overflowing tabs into a "More" menu by measured widths. On mobile the options are to scroll, to fold into a menu, or to become an accordion. The page describes the folding design and does not show its script, so this read does not verify the overflow-tabs card (`.orkestrel/veneer/research/uicookies-premises.md` § C10-a).

## Menus

Source: https://uicookies.com/downloads/menus/.

- **Count:** 22 designs (21 named), 17 with no JavaScript.
- **Designs:**
  - navbar dropdowns, a hamburger drawer, and a mega menu;
  - nested flyouts;
  - breadcrumbs, a footer sitemap, a stepper, a fullscreen overlay, and a sticky table of contents;
  - an icon rail, a bottom sheet, a radial menu, an account dropdown, an admin sidebar, and a mobile bottom nav;
  - a context menu (its trigger is not described);
  - an accordion, a dock, a file tree, and a command palette.
- **Keyboard:** dropdowns open on focus-within. The page describes no other key handling.

## Tree Views

Source: https://uicookies.com/css-tree-view/ (Oct 19).

1. Details Element: a native disclosure with no JavaScript.
2. File Explorer: the full ARIA tree pattern, with roving focus, arrows, Home and End, type-ahead, and Enter or Space.
3. Checkbox: a permissions tree with a select-all root and tallies, and a shop category filter with counts. Parent-to-child cascade, plus a mixed state.
4. Sidebar Navigation: native folds, and the current path stays open.
5. Org Chart: top-down from 1100 px, an indented list below that.
6. Searchable:
   - hides non-matching branches;
   - opens the ancestors of matches;
   - highlights matches;
   - announces the count politely;
   - Escape restores the tree.
7. Dark IDE: git markers and the ARIA tree keyboard model.
8. Modern CSS: animated opening, and a grouped native disclosure (one section open at a time).

**Guidance:** use a nested list with native disclosure for navigation, and reserve the `tree` role for selectable app explorers with the full keyboard model.

**Linked, not followed:** Filegrove, a download with a folder-move rule that blocks moving a folder into its own descendant, and Accessgrid, permission trees tied to roles.

## Drag and Drop

Source: https://uicookies.com/bootstrap-drag-and-drop/ (Oct 16).

**Pack-wide:** each handle is a real button named after its item. Space or Enter picks up, the arrows move, Space or Enter drops, and Escape cancels. A live region announces each step, for example "Write brief moved to Done, position 2 of 4". Each set is a short vanilla block: pointer events for sets 1 to 7, and the native API for set 8.

1. Sortable Lists: grips, and agenda times that recalculate after each move.
2. Kanban: a column limit, pipeline totals, and Left or Right to the next column.
3. Reorderable Grids: Up and Down jump a row, and Left and Right move one place.
4. Drag-to-Assign: target limits. A full target turns red and refuses the drop, and a capacity bar warns.
5. Nested Sortable and Ranking: a two-level outline; pages move between sections, with Move up and Move down buttons.
6. Handles and Drop States: four handle styles, three placeholder styles, and idle, ready, over, and full zone states.
7. Dark: a layers panel with live order numbers.
8. Native HTML Drag and Drop: accepts links dragged in from other tabs.

## Notifications

Source: https://uicookies.com/bootstrap-notifications/ (Oct 19).

1. Toast stack:
   - a position menu;
   - a countdown ring on each close button;
   - hover or focus pauses the countdown;
   - errors stay until closed.
2. Bell dropdown: an unread count in the accessible name, Today and Earlier groups, and arrow keys in the Bootstrap version.
3. Notification centre page: ARIA tabs, select-all, Mark as read, Archive, an Unread-only switch, filters, and an empty state.
4. Actionable:
   - invitations answered in place;
   - an undo snackbar with a ten-second countdown;
   - an upload toast with per-file progress.
5. Settings matrix: 21 switches, each named by its row and column (no JavaScript).
6. What's New popover: a version timeline, and Mark as seen announced.
7. Dark panels.
8. Modern CSS: a native popover anchored to the bell, and starting-style animations.

Escape closes a panel and returns focus to the bell. Toast stacks are polite live regions, and urgent errors take the `alert` role.

## Scroll Effects

Source: https://uicookies.com/css-scroll-animations/ (Oct 16).

1. Reveal on scroll.
2. Scroll progress.
3. Parallax (CSS only).
4. Sticky scrollytelling ("Step n of 4").
5. Horizontal pinned and snap scrollers, keyboard-scrollable.
6. Scroll-linked header:
   - shrinks;
   - hides on scroll down and returns on scroll up;
   - returns on keyboard focus;
   - never hides under reduced motion.
7. Dark.
8. Modern CSS: scroll-state container queries, and a CSS-only scroll spy.

## Comments

Source: https://uicookies.com/html-comment-section/ (Oct 19).

1. Comment box forms: a live character count, focus on the first error, and Posting and Posted states.
2. Nested threads: collapse buttons report the hidden count ("Hide 3 replies"), and focus moves to a posted reply.
3. Blog section: sort, and Load more focuses the first new comment.
4. Voting and reactions: named toggles, announced politely.
5. Product reviews.
6. Inline code review comments: a conversation pinned to a line, with Resolve and Unresolve.
7. Dark forum: a quote action.
8. Modern CSS: a container-query layout.

## Bootstrap 6 (alpha)

The user's ruling of 2026-11-11 (§ Method and limits) makes these inspiration only. The pin stays on Bootstrap 5, and idea 283 holds the reopen trigger.

**Dialogs page** (https://uicookies.com/bootstrap-6-modal/, Sept 1):

- Modal becomes Dialog, and Offcanvas becomes Drawer, both on the native `dialog` element.
- Non-modal dialogs have no backdrop, no inert content, and no trap.
- Drawers sit on four edges.
- A bottom sheet.
- A toast container.
- Entry animations that respect reduced motion.

**Templates category** (https://uicookies.com/downloads/category/bootstrap-6/): the page mentions "the new combobox, datepicker and stepper components", and no template blurb shows them. The templates show:

- a mega menu with a nested mobile drawer;
- a date-range control;
- a range slider;
- an apply dialog;
- sort controls.

## Linked, not followed

- The pack demos: `/demo/packs/tabs/`, `/demo/packs/menus/`, `/demo/packs/tree-views/`, and `/demo/packs/drag-drop/`.
- The Filegrove and Accessgrid downloads.
- Inspiration archive pages 3 to 6.
- Bootstrap 6 category pages 2 and 3.

## Catalog sweep

The sweep read search results alone. Counts come from snippets and disagree between pages, so treat them as indicative.

### Sections of the site

| Section | URL | Notes |
| --- | --- | --- |
| Home | https://uicookies.com/ | "Free HTML Templates & UI Components"; groups templates by industry |
| Inspiration archive | https://uicookies.com/category/inspiration/ | Lists the Oct 19 2026 component packs; 84 posts in the category count |
| Website Templates | https://uicookies.com/category/website-templates/ | 51 posts; paginated |
| Bootstrap Templates | https://uicookies.com/category/bootstrap-templates/ | Category archive |
| Freebies | https://uicookies.com/category/freebies/ | Admin templates (8), Bootstrap templates (88) |
| Downloads: Menus | https://uicookies.com/downloads/menus/ | "22 free CSS menu templates" |
| Downloads: Tabs | https://uicookies.com/downloads/tabs/ | "8 Free Tab Templates (CSS & Vanilla JS)" |
| Downloads: Portfolio | https://uicookies.com/downloads/category/portfolio/ | Free portfolio Bootstrap templates |
| Downloads: Bootstrap 6 | https://uicookies.com/downloads/category/bootstrap-6/ | Bootstrap 6 templates |
| CSS tabs (standalone page) | https://uicookies.com/css-tabs/ | "22 free CSS tab templates" |
| Free HTML website templates | https://uicookies.com/free-html-website-templates/ | Counts differ between snapshots (188 and 233) |
| Admin dashboards | https://uicookies.com/admin-dashboard-templates/ | 34 free admin dashboards |
| Free UI kits | https://uicookies.com/free-ui-kits/ | "30 Best Free UI Kits & Templates 2026" |
| License | https://uicookies.com/license/ | Read by the page lane (§ Method and limits) |
| Blog | https://uicookies.com/blog/ | Not read |

### Interactive families on the site today

| Family | Example items | URLs | Behavior shown at snippet level | Terms |
| --- | --- | --- | --- | --- |
| Tabs | "8 Free Tab Templates (CSS & Vanilla JS)"; "22 free CSS tab templates" | https://uicookies.com/downloads/tabs/; https://uicookies.com/css-tabs/ | ARIA tab roles; at most about 20 lines of vanilla JavaScript per item; 14 of the 22 CSS tabs need no JavaScript | Free; commercial use allowed under the standard uiCookies license |
| Menus | "22 free CSS menu templates"; account dropdown; admin sidebar | https://uicookies.com/downloads/menus/ | Dropdown and sidebar navigation; each item is one HTML file with inline CSS; key handling not shown | Not stated in the snippet |
| Tree Views | A pack of eight tree sets, listed under the Oct 19 2026 packs | https://uicookies.com/category/inspiration/ | Tree expand and collapse, per the pack title | Not stated in the snippet |
| Drag and Drop | "8 Free CSS, Bootstrap & Tailwind Sets" | No URL from the sweep; § Drag and Drop holds the page read | The pack name only | Not stated in the snippet |
| Dialogs and drawers (Bootstrap 6) | "Bootstrap 6 dialogs showcase template" | https://uicookies.com/bootstrap-6-modal/ | Native `dialog` in basic, scrollable, sizes and fullscreen, form, destructive confirm, and non-modal forms; drawers; bottom sheets; a stacked toast container | The page presents them as free |
| Bootstrap 6 components | Threshold, Northstar, Shortlist; a new combobox, datepicker, and stepper; drawer navigation; native dialog | https://uicookies.com/downloads/category/bootstrap-6/ | The combobox, datepicker, and stepper are named, and their behavior is not shown | Not stated in the snippet |
| Notifications | Toast and notification-centre sets (pack dated Oct 19 2026) | https://uicookies.com/category/inspiration/ | Toast stacking and a notification centre | Not stated in the snippet |
| Admin dashboard: Helm | Helm | https://uicookies.com/admin-dashboard-templates/ | Bootstrap 6 alpha pinned build, vanilla ESM JavaScript, light and dark modes; page updated 2026-09-24 | Not stated in the snippet |
| To-do lists | "To-Do Lists" | https://uicookies.com/html-todo-list/ | An interactive list; the snippet does not say which interactions | Free for personal and commercial projects, including client work and products sold; attribution optional |
| Glassmorphism UI kit | "Glassmorphism CSS UI Kit" | https://uicookies.com/glassmorphism-css/ | Visual styling; no interaction described | Free for personal and commercial projects; attribution optional |

**Not found in search:** uiCookies filter bars, multiselect dropdowns, datatables, calendars, clocks, carousels, forms, file upload, range sliders, keyboard handling, and comment sections returned no uiCookies result. Empty search coverage is no evidence of absence, and these families need a page read.

### Families new to the 2026-10-14 names

The sweep checked the `###` headings of `.orkestrel/veneer/research/uicookies.md`, which has no Glassmorphism or Claymorphism heading.

- Bootstrap 6 dialogs, drawers, bottom sheets, and the toast container (https://uicookies.com/bootstrap-6-modal/). Veneer has Modal and notification rows, and no drawer, bottom sheet, or non-modal dialog variant, which the Bootstrap 5 pin keeps out (B1).
- The Bootstrap 6 combobox, datepicker, and stepper (https://uicookies.com/downloads/category/bootstrap-6/). The stepper relates to the form wizard that Veneer already maps, and the page shows none of the three.
- The Helm admin dashboard on the Bootstrap 6 alpha (https://uicookies.com/admin-dashboard-templates/). It is new as a template, and its alpha status matters to any adoption.
- The Glassmorphism UI kit (https://uicookies.com/glassmorphism-css/). Veneer has no row for it.
- The Claymorphism pack of Oct 19 2026 (https://uicookies.com/category/inspiration/). Veneer has no row for it.
- The Comments pack of Oct 19 2026 refreshes the Comment Sections row, and the Drag and Drop pack refreshes the Drag row. Neither is a new family.

Veneer's OUT verdicts for scroll animations and hover effects have no contrary evidence in the sweep. The Scroll Effects pack read in § Scroll Effects confirms its scroll-linked header returns on keyboard focus and never hides under reduced motion, which the ruling of 2026-11-11 records as idea 289.

### Facts and sources

Every row below is a snippet reading, unless the row says it is a title only.

1. uiCookies is the free-template site at https://uicookies.com/ (home title "Free HTML Templates & UI Components").
2. The Inspiration category lists Inspiration (84), Tutorials (3), Website Templates (51), and WordPress Themes (3). https://uicookies.com/category/inspiration/
3. The Oct 19 2026 packs are Notifications (toast and notification-centre sets), Comments, Claymorphism, Tree Views, and Scroll Effects, each with eight sets. https://uicookies.com/category/inspiration/
4. The Tabs pack holds eight tab components, each standalone HTML with ARIA roles, inline CSS, and at most about 20 lines of vanilla JavaScript; free, with commercial use allowed under the standard license. https://uicookies.com/downloads/tabs/
5. The CSS tabs page holds 22 components, 14 with no JavaScript, all designed and coded in-house. https://uicookies.com/css-tabs/
6. The Menus pack holds 22 navigation components, single HTML files with inline CSS, including an account dropdown and an admin sidebar. https://uicookies.com/downloads/menus/
7. The Bootstrap 6 dialogs showcase shows basic, scrollable, sizes and fullscreen, form, destructive confirm, and non-modal dialogs; drawers; bottom sheets; a toast container; and native `dialog`. https://uicookies.com/bootstrap-6-modal/ The snippet's claim that Bootstrap 6 exists as a release is not independently confirmed here.
8. The Bootstrap 6 category holds templates with native dialog, drawer navigation, theme tokens, a combobox, a datepicker, and a stepper, named Threshold, Northstar, and Shortlist. https://uicookies.com/downloads/category/bootstrap-6/
9. Helm runs the Bootstrap 6 alpha as a pinned build on vanilla ESM, in light and dark modes; its page updated 2026-09-24. https://uicookies.com/admin-dashboard-templates/
10. Every to-do set is free for personal and commercial projects, including client work and products sold, with optional attribution. https://uicookies.com/html-todo-list/
11. The Glassmorphism kit is free for personal and commercial projects, with optional attribution. https://uicookies.com/glassmorphism-css/
12. uiCookies pages point to one license page, https://uicookies.com/license/, and describe attribution as an optional footer credit.
13. The Drag and Drop pack holds 8 free CSS, Bootstrap, and Tailwind sets. The sweep confirmed no URL, and the page read in § Drag and Drop supplies https://uicookies.com/bootstrap-drag-and-drop/.
14. "30 Best Free UI Kits & Templates 2026" is a title only. https://uicookies.com/free-ui-kits/
15. The Tree Views pack holds eight sets, dated Oct 19 2026. https://uicookies.com/category/inspiration/
16. "34 free admin dashboard templates (HTML & CSS)" is a title only. https://uicookies.com/admin-dashboard-templates/

### Gaps in the sweep

- No page was fetched in the sweep, so no row of § Catalog sweep has been checked on its page, and every behavior claim there is a snippet reading.
- The sweep did not read the license page. The page lane read it (§ Method and limits).
- The site's counts disagree across pages (188 and 233 templates; 82 and 83 component packs), and current counts need the live home page.
