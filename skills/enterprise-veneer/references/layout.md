# Layout

## Hold a window at one height

```html
<div class="border rounded-3 bg-body">
	<header class="row g-0 align-items-center border-bottom">
		<h1 class="col col-lg-4 h5 px-3 py-2 mb-0">Lanes</h1>
		<div class="col-auto col-lg-8 px-3 py-2">
			<button class="btn btn-primary" type="button">Add</button>
		</div>
	</header>
	<div class="row g-0 flex-lg-nowrap svh-lg-75">
		<section class="col-lg-4 d-flex flex-column" aria-labelledby="open-title">
			<h2 class="h6 px-3 py-2 mb-0 border-bottom" id="open-title">Open</h2>
			<div class="list-group list-group-flush overflow-y-lg-auto position-relative">
				<a class="list-group-item list-group-item-action" href="/lanes/4471"
					>Rotterdam to Dresden</a
				>
			</div>
		</section>
		<div class="col-lg-8 border-lg-start d-flex flex-column">
			<div
				class="offcanvas-lg offcanvas-end offcanvas-titled d-lg-flex flex-lg-column min-h-0"
				id="lane"
				tabindex="-1"
				aria-labelledby="lane-title"
			>
				<div class="offcanvas-header p-lg-3">
					<h2 class="offcanvas-title h5" id="lane-title">Rotterdam to Dresden</h2>
					<button
						class="btn-close"
						type="button"
						data-bs-dismiss="offcanvas"
						data-bs-target="#lane"
						aria-label="Close"
					></button>
				</div>
				<div
					class="offcanvas-body d-block overflow-y-lg-auto position-relative px-lg-3"
					role="region"
					aria-labelledby="lane-title"
					tabindex="0"
				>
					<p>Leaves dock 4 at 06:10.</p>
				</div>
			</div>
		</div>
	</div>
</div>
```

- Write `flex-lg-nowrap svh-lg-75`, or another `svh-lg-N`, on the `row` that holds the panes, and `d-flex flex-column` on each column. Refuse `vh-N`, and `h-N` beside `svh-lg-N`.
- Keep one pane in the page under `lg`. Make each other pane an `offcanvas-lg` panel: § Open a drawer under a breakpoint.
- Put the words for an empty list inside the region that scrolls.
- Set the `scrollTop` of a region to `0` when it takes other content: a folder, a filter, a sort, a page, a tab, or a record. Leave it when the same record changes.

## Own one scroll region

| Region                             | Write                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| A pane of a window                 | `overflow-y-lg-auto` on the part of the pane that varies                                          |
| A list or a text of one height     | `svh-lg-50 overflow-y-lg-auto`                                                                    |
| A list or a text that can be short | `max-svh-lg-50 overflow-y-lg-auto`                                                                |
| A table on its own                 | `table-responsive svh-lg-50`                                                                      |
| A table in a pane                  | `table-responsive`, with no height; `caption-top` on a `table` whose caption is `visually-hidden` |
| A long `dropdown-menu`             | `max-svh-50 overflow-y-auto`                                                                      |
| The host of `VeneerFollow`         | `overflow-auto svh-N`, at every width                                                             |

- Let the page alone scroll up and down under `lg`. Refuse `svh-N` and `overflow-y-auto` with no breakpoint on any other part of the page.
- Give each pane one region that scrolls up and down. Refuse a second one inside it.
- Write `role="region"`, a name, and `tabindex="0"` on a region that holds no control, and `position-relative` on a region that holds `visually-hidden` words.

## Clear a fixed banner

```html
<header class="navbar fixed-top bg-body border-bottom" data-vn-sticky>
	<div class="container-fluid"><a class="navbar-brand" href="/">Northline</a></div>
</header>
<main class="sticky-offset container-fluid">
	<div class="row">
		<nav class="col-lg-3" aria-label="Depot">
			<div class="sticky-lg-below overflow-y-lg-auto pt-3">
				<a class="nav-link" href="#docks">Docks</a>
			</div>
		</nav>
		<section class="col-lg-9 pt-3"><h2 class="sticky-target" id="docks">Docks</h2></section>
	</div>
</main>
```

- Construct the engine by `engines-platform.md` § VeneerSticky.
- Write `sticky-offset` one time, on the first part after the banner. Refuse `m-N`, `mt-N`, and `my-N` beside it.
- Write `sticky-below` or `sticky-BREAKPOINT-below` on a part that sticks as the page scrolls. Put the space over its words in its own padding.
- Write `sticky-target` on each part that a `#` link or a script goes to. Call `scrollIntoView()` with no offset of your own.

## Place a bar at an edge

| Bar                                            | Write                                                                |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| At the top of the screen                       | `fixed-top bg-body border-bottom`: § Clear a fixed banner            |
| At the foot of the screen                      | `fixed-bottom bg-body border-top`                                    |
| At the top of a region that scrolls from `lg`  | `sticky-lg-top bg-body border-bottom`, the first child of the region |
| At the foot of a region that scrolls from `lg` | `sticky-lg-bottom bg-body border-top`, the last child of the region  |
| Over or under the region of a pane             | No class: a child of the `flex-column`, beside the region            |

- Write `pb-5 mb-5` on the content before a `fixed-bottom` bar, and `pb-5` on the `body`.
- Write `viewport-fit=cover` in the `content` of the `viewport` `meta`.
- Refuse `sticky-bottom` for a bar of the screen, and an `env()` padding of your own on a bar.

## Align a bar to the grid

- Lay out a bar over panes as a `row g-0` with the column classes of the panes, and give each column the side padding of its pane, as the `header` of § Hold a window at one height does.

## Hold panes at one height

- Write `tab-content level` where views differ in height, with each view a `tab-pane` child and `active` on the one that shows. Leave `level` off in a window.
- Take the same classes, with no tabs, for messages that replace one another in one place: move `active` in your script.
- Refuse `d-none`, `hidden`, `inert`, and `aria-hidden` on a pane.
- Write `min-lh-1` on a line of words that stands empty at first.

## Open a drawer under a breakpoint

```html
<button
	class="btn btn-body d-lg-none"
	type="button"
	data-bs-toggle="offcanvas"
	data-bs-target="#depot"
	aria-controls="depot"
>
	Sections
</button>
<div class="d-lg-flex">
	<div
		class="offcanvas-lg offcanvas-start offcanvas-titled col-lg-3"
		id="depot"
		tabindex="-1"
		aria-labelledby="depot-title"
	>
		<div class="offcanvas-header p-lg-3">
			<h2 class="offcanvas-title h5" id="depot-title">Depot</h2>
			<button
				class="btn-close"
				type="button"
				data-bs-dismiss="offcanvas"
				data-bs-target="#depot"
				aria-label="Close"
			></button>
		</div>
		<nav class="offcanvas-body d-block pt-0 px-lg-3 pb-lg-3" aria-labelledby="depot-title">
			<ul class="nav nav-pills nav-body flex-column gap-1">
				<li class="nav-item">
					<a class="nav-link active" aria-current="page" href="/docks">Docks</a>
				</li>
				<li class="nav-item"><a class="nav-link" href="/lanes">Lanes</a></li>
			</ul>
		</nav>
	</div>
	<main class="flex-grow-1 min-w-0 border-lg-start p-3">Docks</main>
</div>
```

- Write one breakpoint on the panel, on the opener, and on each class that serves one side of it. Refuse `offcanvas` beside `offcanvas-lg`.
- Turn the one panel from a drawer into a column by classes. Refuse a second panel, a second list, and a script for the phone.
- Write `nav-body` on each `nav`, a nested one too. Put an icon at the start of a link, and a count or a caret at its end with `ms-auto`.
- Put the menu of the person at the foot with `mt-auto border-top pt-3`, on an `offcanvas-body` that is `d-flex flex-column flex-lg-grow-1`.
- Write `data-bs-display="static"` and `w-100` on a menu inside the panel. Write no script that closes the menu: it closes with the panel, and when the page narrows into the closed drawer.
- Show a panel from a press in a list by `createBootstrapOffcanvas(element)`: call its `show(link)` only while its `modal` is `true`.

## Turn a column of links into a row

```html
<nav class="col-lg-3" aria-label="Depot settings">
	<ul
		class="nav nav-pills nav-body flex-nowrap flex-lg-column text-nowrap overflow-x-auto position-relative gap-1 p-2"
	>
		<li class="nav-item">
			<a class="nav-link active" aria-current="page" href="#profile">Profile</a>
		</li>
		<li class="nav-item"><a class="nav-link" href="#members">Members</a></li>
	</ul>
</nav>
```

- Use a row for a few links with short names. Use a drawer for groups, counts, or more links.
- Call `scrollIntoView({ block: 'nearest', inline: 'nearest' })` on a link after its press.

## Fold a sidebar to its icons

```html
<nav class="flex-shrink-0 border-end p-2" aria-label="Depot">
	<ul class="nav nav-pills nav-body flex-column gap-1" id="rail">
		<li class="nav-item">
			<button
				class="nav-link d-flex align-items-center gap-2"
				type="button"
				aria-expanded="true"
				aria-controls="rail"
			>
				<svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#layout-sidebar" /></svg
				><span>Fold</span>
			</button>
		</li>
		<li class="nav-item">
			<a class="nav-link d-flex align-items-center gap-2" href="/docks"
				><svg width="1em" height="1.5em" fill="currentColor" aria-hidden="true">
					<use href="#box-seam" /></svg
				><span>Docks</span></a
			>
		</li>
	</ul>
</nav>
```

- Fold on a press: put `visually-hidden` on each word, write `aria-expanded="false"`, change `Fold` to `Unfold`, and construct `createBootstrapTooltip(link, { content: { title: NAME }, position: { side: 'right' } })` on each row. `NAME` is the word of the row.
- Unfold on the next press: undo each step, and call `destroy()` on each tooltip.
- Refuse a rail that hides a link, and a second list of icons.
