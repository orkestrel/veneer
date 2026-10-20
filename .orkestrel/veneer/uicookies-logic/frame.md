# uiCookies engine-logic research — shared frame for both Grok lanes

## Why

The user, 2026-10-20:

> add to S2 the checking of the engine logic and comparing to the uicookie's logic to see how we can improve each, we should be looking at what we have for both bootstrap and veneer and what we plan to add in our S2 plan … For example, uicookies has a cool way of grouping sortable list that allows dragging of a group and dropping which would be perfect for tree and something that tree and drag can do together if wired correctly. https://uicookies.com/snippets/nested-sortable-list-and-priority-ranking/ … These are ideas that we need to record in our research and see what we can add/improve in our engine as well, not just styles.

You record logic: what a snippet does and how it behaves. Veneer takes patterns and behavior from it, never code. You return evidence, not decisions.

## Veneer's engines, the comparison targets

- **Veneer engines** (`src/browser/`): VeneerAutocomplete, VeneerCombobox, VeneerConfirm (two-press confirm), VeneerCopier (clipboard), VeneerDrag (sortable lists and transfer between groups, with pointer, touch, pen, and keyboard commands), VeneerFollow (log tail), VeneerForm (form presentation), VeneerFullscreen, VeneerHold (press and hold), VeneerIntake (file drop and chooser), VeneerListbox, VeneerPalette (command palette), VeneerResizer (table column resize), VeneerSplitter (resizable panes), VeneerTable (data-table presentation: sort, filter, paging, selection, expansion), VeneerTagger (tags input), VeneerTime (relative time), VeneerToaster (toast queue), VeneerTree (tree view with lazy children), and VeneerWake (wake lock).
- **Bootstrap engines** (`src/browser/bootstrap/`, recreating Bootstrap 5.3.8's JavaScript): Alert, Button, Carousel (with Swipe), Collapse, Dropdown (with Placement), Modal and Offcanvas (with Backdrop, Trap, and Lock), Scrollspy, Tab, Tip (Tooltip and Popover), and Toast.
- **Planned and reference sections.** The accepted tree is the table in `C:\Users\mikes\WebstormProjects\veneer\ROADMAP.md` § S2, and the existing collection map is `C:\Users\mikes\WebstormProjects\veneer\.orkestrel\veneer\uicookies.md`.

## Behavior families (classify every finding into one)

1. drag, sort, and nest: sortable lists, nested sorting, group drag, kanban, and priority ranking;
2. tree and hierarchy: expand and collapse, lazy load, checkbox trees, and drag between levels;
3. search and select: autocomplete, combobox, multiselect, tags, and command palette;
4. file intake: drop zones, previews, and progress;
5. overlays: modal, offcanvas, dropdown, popover, tooltip, and context menu;
6. disclosure and navigation: tabs, accordion, collapse, scrollspy, steps, and wizard;
7. feedback: toasts, alerts, progress, loading, and confirm;
8. data tables: sort, filter, paging, selection, expansion, and resize;
9. layout interaction: splitter, resize, sticky, and fullscreen;
10. media and carousel: swipe, autoplay, and thumbnails;
11. time and live: relative time, countdowns, live logs, and tails;
12. input widgets: range or dual slider, rating, date and time, stepper, and color;
13. other.

## Record per finding

Give each finding one row with:

- the source URL, and the demo, CodePen, or GitHub URL where the code is;
- the behavior family;
- the library the snippet uses: vanilla, SortableJS, jQuery UI, or another;
- the logic summary: what the user does and what happens, as precise steps;
- the interaction modes: pointer, touch, and keyboard (which keys);
- the data model and states: empty, loading, error, disabled, and limits;
- accessibility: roles, ARIA, live regions, and focus handling, or "none";
- the Veneer or Bootstrap engine and the section it maps to, or "none";
- the improvement idea for Veneer: what our engine lacks or does differently, said plainly;
- your confidence that you read the logic from source (`code`) or inferred it from the demo or description (`described`).

Mark anything you could not reach as `unreached`, with the reason. Never fill a row from memory.

## Rules

- Use web search and page fetches only.
- Read nothing in the repository apart from the two files named above and your brief. Edit nothing apart from your one output file.
- Run no shell commands or long-running processes, and install nothing.
