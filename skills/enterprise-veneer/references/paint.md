# Paint

## Pick a pack and a mode

```html
<html lang="en" data-vn-theme="one-half" data-bs-theme="light">
	<body class="bg-page">
		<div class="card">
			<div class="card-body">Lanes</div>
		</div>
		<section class="bg-body text-body p-3" data-vn-theme="default" data-bs-theme="dark">
			Preview
		</section>
	</body>
</html>
```

| `data-vn-theme` | Look                                                   |
| --------------- | ------------------------------------------------------ |
| none            | Bootstrap's look                                       |
| `one-half`      | The One Half palette, light and dark                   |
| `default`       | Bootstrap's look again, on a part of a `one-half` page |

- Import `@orkestrel/veneer/styles/themes` for either value: `scope.md` § Load the sheets.
- Pick the pack and the mode apart: `data-vn-theme` holds the pack, and `data-bs-theme` holds `light` or `dark`.
- Write the pack on `html`. To change it at a press, set or remove `data-vn-theme` there, and leave the mode as it stands.
- Write `data-bs-theme` beside `data-vn-theme` on a part: without it, the part shows the light map on a dark page.
- Write `bg-body text-body` on a part that carries either attribute: the attribute alone paints nothing.
- Let the reader choose the mode by `engines-platform.md` § VeneerMode, which writes `data-bs-theme` for you.
- Write `bg-page` on the `body` of a page of cards, and leave each `card` its own fill.
- Refuse a `data-vn-theme` value of your own, and a token map of your own beside a pack.

## Set a token

```html
<main class="bg-page" data-depot>
	<div class="card" data-depot-card>
		<div class="card-body"><h2>Gdańsk</h2></div>
	</div>
</main>
```

```css
[data-depot] {
	--bs-border-radius: 1rem;
	--vn-heading-2-size: 1.25rem;
	--vn-page-bg: var(--bs-secondary-bg);
}

[data-depot-card] {
	--bs-card-bg: var(--bs-tertiary-bg);
	--bs-card-spacer-x: 1.5rem;
}
```

- Write the rule in your application's own stylesheet, after its imports and outside every `@layer`.
- Name the scope by a `data-*` attribute of your own, or by a class that the application has.
- Point a color at another token of the palette, as in `var(--bs-tertiary-bg)`. Refuse a color literal where a token of the palette serves.
- Write a second rule under `[data-bs-theme='dark'] [data-depot]` for a value that differs by mode.
- Write a color again under `[data-depot] [data-bs-theme]` for a part of the scope with a mode of its own: the part takes the colors of its mode afresh.
- Refuse a `style` attribute in markup, a token of your own under a `vn` name, and a write of a token that an engine's card marks `Engine`.

| To change                          | Set                                                                                                                                                                                                                                                                                                      | On                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| The corners                        | `--bs-border-radius`, `--bs-border-radius-sm`, `--bs-border-radius-lg`                                                                                                                                                                                                                                   | The scope                                                                 |
| The size of a heading level        | `--vn-heading-1-size` to `--vn-heading-6-size`                                                                                                                                                                                                                                                           | The scope                                                                 |
| The color behind the cards         | `--vn-page-bg`                                                                                                                                                                                                                                                                                           | The element that wears `bg-page`                                          |
| One component                      | Its own tokens, as `--bs-card-bg` and `--bs-btn-padding-x`                                                                                                                                                                                                                                               | The element that wears the class: a value on its parent does not reach it |
| A palette color                    | The token and its `-rgb` twin, as `--bs-tertiary-bg` and `--bs-tertiary-bg-rgb`: `bg-*`, `text-*`, and links read the twin                                                                                                                                                                               | The scope                                                                 |
| The fill and the buttons of a role | `--bs-KEY`, `--bs-KEY-rgb`, `--vn-btn-KEY-hover-bg`, `--vn-btn-KEY-hover-border`, `--vn-btn-KEY-active-bg`, `--vn-btn-KEY-active-border`, `--vn-btn-KEY-focus-rgb`, `--vn-btn-outline-KEY-ink`, `--vn-btn-outline-KEY-focus-rgb`, together; the ink of `text-bg-KEY` stays, so pick a fill that holds it | The scope                                                                 |

Write a token from a script only for a value that is known at run time:

```ts
export function paintDepot(card: HTMLElement, color: string | undefined): void {
	if (color === undefined) card.style.removeProperty('--bs-card-border-color')
	else card.style.setProperty('--bs-card-border-color', color)
}
```

## Hold the contrast bars

Take the bars from `enterprise-bootstrap` § Contrast bars and pattern rules, and hold them in light and in dark of each pack that the page offers.

```html
<body
	class="bg-page contrast-check contrast-field contrast-outline contrast-disabled contrast-progress"
></body>
```

| Class               | Lifts                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `contrast-check`    | The edge of a check box, a radio, and a switch at rest                                                                  |
| `contrast-field`    | The edge of `form-control`, `form-select`, `input-group-text`, and `btn-body`                                           |
| `contrast-outline`  | The ink and the edge of `btn-outline-primary`, `btn-outline-secondary`, `btn-outline-success`, and `btn-outline-danger` |
| `contrast-disabled` | The words of a disabled button, check label, floating label, and menu item                                              |
| `contrast-progress` | The fill of a `progress-bar` and of a native `progress` in dark                                                         |
| `contrast-none`     | Nothing: it keeps a part out of every class of this table                                                               |

- Write every lifting class on the `body` to hold the bars on each control of the page, or on one part for that part alone.
- Expect every lift with no class where the reader's device asks for more contrast. Refuse a `prefers-contrast` rule of your own.
- Refuse the `--bs-btn-color` repair of `btn-outline-secondary` that `enterprise-bootstrap` gives: take `btn-body`, or `contrast-outline`.
- Write a word that tells a state in `text-KEY-emphasis`, and a quiet word in `text-body-secondary`. Refuse `text-KEY` for a word.
- Write `link-body-emphasis` on a link or a `btn-link` that stands on `bg-page` or `bg-body-tertiary`.
- Write `text-body-secondary` on a `blockquote-footer`.
- Put a validated field on a `card`, not on `bg-page`.
- Write `carousel-body-emphasis` on a `carousel` whose slides wear `bg-body` or `bg-body-tertiary`.

## Ink a mark

```html
<span><span class="status-dot status-dot-success" aria-hidden="true"></span> Complete</span>
<span class="status-dot status-dot-warning" role="img" aria-label="Delayed"></span>
<span class="badge bg-danger-subtle text-danger-emphasis">
	<span class="status-dot status-dot-danger" aria-hidden="true"></span> Failed
</span>
<span class="spinner-border spinner-border-sm text-primary" aria-hidden="true"></span>
<span role="status">Matching</span>
```

| Class                  | Draws                               | Take for            |
| ---------------------- | ----------------------------------- | ------------------- |
| `status-dot-primary`   | A disc with no sign                 | Scheduled, unread   |
| `status-dot-secondary` | A disc with a dash                  | Queued, not started |
| `status-dot-success`   | A disc with a check                 | Complete            |
| `status-dot-info`      | A disc with an `i`                  | Update              |
| `status-dot-warning`   | A triangle with an exclamation mark | At risk             |
| `status-dot-danger`    | An octagon with an exclamation mark | Failed              |
| `status-dot-light`     | A ring                              | Draft               |
| `status-dot-dark`      | A disc with a pause sign            | Paused              |

| Mark                                                       | Ink                                                                                                 |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A state on a page, a `card`, a `toast`, or a `callout`     | `status-dot status-dot-KEY`, which wears the bright fill and the ink of a badge                     |
| A state in an `alert` or on `bg-KEY-subtle`                | The same classes, which take the ink of the words there                                             |
| A state on `text-bg-KEY` or on an active item              | The same classes; `status-dot` alone in the place of `primary`, `light`, and `dark`                 |
| A figure or a glyph of the icon set as a mark              | `badge text-bg-KEY` around it                                                                       |
| The label of a `callout`                                   | `text-KEY-emphasis` on the words; the mark beside them stays bright                                 |
| A `spinner-border`, a `spinner-grow`, or a `progress-ring` | `text-KEY` on a plain surface, no class on a tint; the word or the figure beside it tells the state |
| A thing that no role describes                             | `bg-purple-subtle text-purple-emphasis`, with `border border-purple-subtle` for an edge             |

- Write a word beside each mark and `aria-hidden="true"` on the mark. Write `role="img"` and an `aria-label` on a mark that stands alone.
- Change a state by its `status-dot-KEY` class and its word together.
- Refuse `text-KEY-emphasis` on a mark that stands on a plain surface.
- Refuse a write of `--vn-status-color`, `--vn-status-icon`, `--vn-status-ink`, or `--vn-status-shape`.

## Paint focus and selection

```html
<ul class="nav nav-pills">
	<li class="nav-item"><a class="nav-link active" aria-current="page" href="/lanes">Lanes</a></li>
	<li class="nav-item"><a class="nav-link" href="/depots">Depots</a></li>
</ul>
```

- Leave the focus ring to the pack: it draws one on every element that the keyboard reaches. Refuse `outline: none` and a ring of your own.
- Give each `btn` a variant class, `btn-body` for a neutral one: a bare `btn` draws no ring.
- Refuse `shadow`, `shadow-sm`, `shadow-lg`, and `shadow-none` on a control: each one hides its ring.
- Change every ring together by `--bs-focus-ring-width` on a scope. Leave its color to the pack.
- Mark the one current item by `active`, with `aria-current` on a link and `aria-selected` on a tab. Let the engine write both where an engine owns the item.
- Refuse a tint, an edge mark, and a font weight of your own for a current item.
- Take `text-body-secondary` and `text-KEY-emphasis` off the words inside an active item.
- Mark a checked item among many by the check of its own control. Add `border-primary bg-primary-subtle` to its `card` or its tile where the whole item answers the press.
- Mark a selected table row by `table-active` beside its checked box.

## Paint a floating surface

- Write `bg-body` on a `toast`: Bootstrap's own fill lets the page show through. Leave it off the `template` of an alert, which takes the danger tint.
- Write `bg-body border-bottom` on a `fixed-top` bar, and `bg-body border-top` on a `fixed-bottom` bar: a `navbar` has no fill.
- Write `shadow-lg` on a `modal-content` and on an `offcanvas` that covers the page. Refuse it on `offcanvas-BREAKPOINT`, which stands in the page from that width.
- Leave `dropdown-menu`, `popover`, and `tooltip` their own fill. Tell a state by `popover-KEY` or `tooltip-KEY` in `data-bs-custom-class`; refuse `bg-*` and `text-*` on the panel.
- Pass `container`, the part, to the factory of a Popover or a Tooltip in a part that carries `data-bs-theme` or `data-vn-theme`: a panel stands in the `body` and takes the look of the page.
