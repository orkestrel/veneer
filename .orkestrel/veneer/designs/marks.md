# Status marks and callouts (ratified 2026-12-26)

The report of `design-3`, ratified with one change that its second report made: a `callout` is a plain surface. Its edge takes the fill of its role, and `light` and `dark` take the emphasis ink; its marks take the two-part paint; its label keeps the emphasis ink. The build departs in one form: `$tints` names Bootstrap classes in attribute form, as the sheet law asks.

No decision blocks the build. Every point of § Contract has a ruling, and six judgment calls stand under Tensions for the Orchestrator. Nothing was rendered: the lane is read-only, so every paint claim here is arithmetic over `/tmp/claude-0/s/901013658852/scratchpad/briefs/inks.txt` or a shown computation, and the build lane must capture the first render.

Terms: the *shape* is the outline of a mark (circle, triangle, octagon); the *sign* is the dash, check, `i`, `!`, or pause inside it; a *two-part mark* paints the shape in one color and the sign in another; a *role home* is a surface that writes its role in the emphasis ink.

## 1. Status marks on a plain surface

**Ruling.** Six keys take the badge pair: `primary`, `secondary`, `success`, `info`, `warning`, and `danger` fill their shape with `--bs-KEY`, and the five of them that have a sign paint it in the ink `text-bg-KEY` takes (`--bs-black` on `info` and `warning`, `--bs-white` on the others). `light` and `dark` keep the emphasis ink in one color, because their fill is the page of one mode.

**How the sign is painted.** The element is the solid shape in the fill. Its `::before` paints the ink through a mask of the same shape at 80%, less the glyph, which leaves the hole of the glyph alone. The 80% edge lies under the body of the glyph, so no ink reaches the outer rim, and the sign's edge is the exact complement of the glyph's edge. This answers the brief's unknown by construction: one element, `background`, `mask`, and one pseudo-element.

**Figures.** Each cell reads shape against body, then sign against fill (`fill:body` and `badge ink:fill` of `inks.txt`).

| Key | Default light | Default dark | One Half light | One Half dark |
| --- | --- | --- | --- | --- |
| `primary` (no sign) | 4.50 | 3.43 | 4.78 | 3.06 |
| `secondary` | 4.69 / 4.69 | 3.29 / 4.69 | 4.67 / 4.87 | 2.97 / 4.71 |
| `success` | 4.53 / 4.53 | 3.40 / 4.53 | 4.54 / 4.74 | 2.72 / 5.14 |
| `info` | 1.96 / 10.72 | 7.88 / 10.72 | 3.30 / 6.09 | 5.91 / 8.87 |
| `warning` | 1.63 / 12.88 | 9.46 / 12.88 | 3.06 / 6.57 | 8.10 / 12.16 |
| `danger` | 4.53 / 4.53 | 3.41 / 4.53 | 4.66 / 4.87 | 2.94 / 4.76 |
| `light` (emphasis, `emphasis:body`) | 8.18 | 14.63 | 5.67 | 10.48 |
| `dark` (emphasis, `emphasis:body`) | 8.18 | 11.85 | 10.86 | 6.08 |

**The four cases the brief names.**
- `warning`, default light: the sign serves, at 12.88:1 on the fill; the shape reads 1.63:1.
- `info`, default light: the sign serves, at 10.72:1; the shape reads 1.96:1.
- `dark`, dark mode: the emphasis ink serves, at 11.85:1 (default) and 6.08:1 (One Half); the bright fill reads 1.00:1.
- `light`, light mode: the emphasis ink serves, at 8.18:1 (default) and 5.67:1 (One Half); the bright fill reads 1.05:1 and 1.00:1.

The sign reads 4.53:1 or more on its fill in all four looks, whatever the surface. In dark mode the emphasis ink of `light` equals its bright fill in both packs (14.63 and 10.48 in both columns of `inks.txt`).

**`/home/user/veneer/src/styles/_mixins.scss`, two entries added to `$icons`.** Both are read from `/home/user/veneer/node_modules/bootstrap-icons/icons/triangle-fill.svg` and `octagon-fill.svg`, version 1.13.2.

```scss
	'triangle-fill':
		'M7.022 1.566a1.13 1.13 0 0 1 1.96 0l6.857 11.667c.457.778-.092 1.767-.98 1.767H1.144c-.889 0-1.437-.99-.98-1.767z',
	'octagon-fill':
		'M11.107 0a.5.5 0 0 1 .353.146l4.394 4.394a.5.5 0 0 1 .146.353v6.214a.5.5 0 0 1-.146.353l-4.394 4.394a.5.5 0 0 1-.353.146H4.893a.5.5 0 0 1-.353-.146L.146 11.46A.5.5 0 0 1 0 11.107V4.893a.5.5 0 0 1 .146-.353L4.54.146A.5.5 0 0 1 4.893 0z',
```

**`/home/user/veneer/src/styles/components/_status.scss`, whole file.**

```scss
@use '../mixins' as *;

@layer components {
	// The shape wears the status color. A mark that names a solid shape draws its sign over it: the
	// shape at 80%, so its edge stays under the glyph, less the glyph, which leaves the hole alone.
	.status-dot {
		display: inline-block;
		inline-size: 1em;
		block-size: 1em;
		flex: 0 0 auto;
		vertical-align: -0.125em;
		background-color: var(--vn-status-color, currentColor);
		mask: var(--vn-status-shape, var(--vn-status-icon, #{icon('circle-fill')})) center / contain
			no-repeat;

		&::before {
			display: block;
			block-size: 100%;
			content: '';
			background-color: var(--vn-status-ink, transparent);
			mask:
				var(--vn-status-shape, linear-gradient(transparent, transparent)) center / 80% 80% no-repeat,
				var(--vn-status-icon, #{icon('circle-fill')}) center / contain no-repeat;
			mask-composite: subtract;
		}

		@include forced-fill {
			&::before {
				background-color: Canvas;
			}
		}
	}
}
```

The transparent gradient is the fallback on purpose: a mark with no shape keeps a real, empty top layer, so its `::before` paints nothing in any engine.

**`/home/user/veneer/src/styles/modifiers/_status.scss`, whole file** (the `/*! */` notice stays as it stands).

```scss
@use 'sass:list';
@use 'sass:map';
@use '../../bootstrap/maps';
@use '../mixins' as *;
@use '../variants';

@layer modifiers {
	/*!
	 * Status glyphs are Bootstrap Icons 1.13.2 (https://icons.getbootstrap.com), MIT License,
	 * Copyright (c) 2019-2024 The Bootstrap Authors.
	 */
	// Bootstrap's alert-icon pairing, with a distinct outline for each status. A key that names a shape
	// draws two parts, as a `text-bg-KEY` badge does: the shape in the fill and the sign in the ink.
	$glyphs: (
		'primary': (
			'icon': 'circle-fill',
		),
		'secondary': (
			'icon': 'dash-circle-fill',
			'shape': 'circle-fill',
		),
		'success': (
			'icon': 'check-circle-fill',
			'shape': 'circle-fill',
		),
		'info': (
			'icon': 'info-circle-fill',
			'shape': 'circle-fill',
		),
		'warning': (
			'icon': 'exclamation-triangle-fill',
			'shape': 'triangle-fill',
		),
		'danger': (
			'icon': 'exclamation-octagon-fill',
			'shape': 'octagon-fill',
		),
		'light': (
			'icon': 'circle',
		),
		'dark': (
			'icon': 'pause-circle-fill',
		),
	);
	// The fill of `light` is the page in light and the fill of `dark` the page in dark, so both keep
	// the emphasis ink, which turns with the mode.
	$neutral: ('light', 'dark');
	// A role's own surface, where a mark is one glyph in the emphasis ink, as an alert's icon is.
	$tints: ('.alert', '.callout');
	@each $key in map.keys(maps.$theme-colors) {
		$tints: list.append($tints, '.bg-#{$key}-subtle', $separator: comma);
	}

	@each $key in map.keys(maps.$theme-colors) {
		$glyph: require-key($glyphs, $key, 'Status glyphs');
		$shape: map.get($glyph, 'shape');
		$color: var(--bs-#{$key});
		@if list.index($neutral, $key) {
			$color: var(--bs-#{$key}-text-emphasis);
		}

		.status-dot-#{$key} {
			--vn-status-color: #{$color};
			--vn-status-icon: #{icon(require-key($glyph, 'icon', 'The #{$key} glyph'))};
			@if $shape {
				$variant: require-key(variants.$variants, $key, 'variants.$variants');
				$ink: 'white';
				@if require-key($variant, 'ink', 'The #{$key} variant') == variants.$black {
					$ink: 'black';
				}
				--vn-status-shape: #{icon($shape)};
				--vn-status-ink: var(--bs-#{$ink});
			}
		}

		@if not list.index($neutral, $key) {
			:where(#{$tints}) .status-dot-#{$key} {
				--vn-status-color: var(--bs-#{$key}-text-emphasis);
				@if $shape {
					--vn-status-shape: initial;
				}
			}
		}
	}
}
```

The ink comes from `variants.$variants`, the Bootstrap data `/home/user/veneer/src/styles/_variants.scss:25-74` holds, and is emitted as `var(--bs-white)` or `var(--bs-black)`, so no literal color enters the partial. The pack and the mode stay independent: every value is a `var()` the mark resolves in its own scope, and no pack value is added.

**Refused alternative:** one color with the sign left as a hole, recolored to the bright fill, because the hole shows the page and the sign of `warning` would read 1.63:1 and of `info` 1.96:1 in default light.

## 2. Status marks on a tinted surface

**Ruling.** Inside a role home (an `alert`, a `callout`, or a `bg-KEY-subtle` part, which covers a subtle badge, a tinted state line, a tinted card header, and a tinted chip) a mark keeps today's paint: one glyph in `--bs-KEY-text-emphasis`, with the sign as a hole. The selector is the second rule of the preceding modifiers partial: `:where(.alert, .callout, .bg-primary-subtle, …, .bg-dark-subtle) .status-dot-KEY`. It has the specificity of one class and follows the base rule, so it wins by order and adds no weight.

- **Toast:** no selector. A stock toast is a plain surface (`--vn-toast-bg` is the body color), so it takes the bright paint. No specimen holds a mark in an alert toast; when one does, add `[data-vn-toaster] > [data-vn-severity='alert']` to `$tints`.
- **Solid `text-bg-KEY` fill:** no selector; the mark takes the bright paint. On its own key's fill the shape merges with the fill and the sign stands in the badge's own ink at the `badge ink:fill` figure (4.50 or more). The emphasis ink would fail there: `success` emphasis on its fill reads 13.43 / 4.53 = 2.96:1 in default light and 6.60 / 3.40 = 1.94:1 in default dark. `primary` and `light` have no sign, so the guide must refuse those two on their own solid fill and name the unkeyed `status-dot`, which reads `currentColor`.

**Why the emphasis ink on a tint.** The bright fill reads 1.47 (`warning`) and 1.68 (`info`) on its own subtle fill in default light, and 1.81 to 2.23 for the white-ink keys in One Half dark (`fill:subtle`). The emphasis ink is the pair Bootstrap's alert icon wears (B4). One Half holds it at 4.5:1 on its subtle fill at compile (`/home/user/veneer/src/styles/themes/_one-half.scss:178-183`). Default light `success` reads 10.35:1: emphasis luminance 1.05 / 13.43 − 0.05 = 0.0282, `#d1e7dd` luminance 0.7593, (0.7593 + 0.05) / (0.0282 + 0.05).

**Homes read:**
- State lines that `paintState` and `writeState` write (`/home/user/veneer/app/browser/helpers.ts:1122-1140`) and `Conversation.ts:84-97`: plain at rest in the `secondary` tone, tinted in every other tone.
- Subtle badges: `card.html:571-576`, `1355-1360`, `2002`, `2402`; `tables.html:464-505`; `button-states.html:200-250`; `conversation.html:800`, `973`.
- Tinted card headers `card.html:1021-1099`, the chip `tags-input.html:347`, and the tinted lines `form-state.html:124`, `progress.html:286`, `notification-center.html:255`, `319`.
- Callout headings `alerts.html:586-644`.
- Plain homes: `status-dots.html`, `themes.html:944-1058`, `tokens.html:249`, the avatar rings `avatars.html:388-429` (`bg-body`), `gantt.html:104-229`, the unread dots `notification-center.html:63-601`, and the `table-active` cells `tables.html:773-804`.
- No specimen puts a mark directly in an `alert`, a toast, or a `text-bg-KEY` fill (a pattern search over `app/browser`; the build lane's reader confirms it).

**Refused alternative:** the bright paint everywhere with no selector, because `status-dot-primary` has no sign and reads 2.12:1 on `bg-primary-subtle` in One Half dark.

## 3. Forced colors

**Ruling.** Under `forced-colors: active` the shape paints `CanvasText` and the sign paints `Canvas`, both kept from the repaint by `forced-color-adjust: none`; a one-part mark keeps its hole. The rule is the `forced-fill` include of the preceding component partial, whose content block sets `&::before { background-color: Canvas; }`. The shapes stay circle, triangle, octagon, and ring, so a person tells the marks apart by outline and sign with no color.

## 4. The test criterion

**Ruling.** A contrast case reads one figure for each mark, at 3:1 or more:
- **A two-part mark** (its `--vn-status-shape` computes non-empty): the `background-color` of its `::before`, composited over its fill, against that fill composited over the surface behind the mark.
- **A one-part mark:** its `background-color`, composited over the surface behind it, against that surface, as the cases read it today.

A mark nobody can see fails both ways: a sign that matches its fill reads 1:1, and a signless fill that matches its surface reads 1:1. A two-part mark that passes is visible on any surface, because the sign always sits on the fill.

Put the reading in `readMarkContrast` of `/home/user/veneer/tests/setupBrowser.ts:1563` as a branch for `.status-dot` (one term for one concept; no added export), and call it from the section cases in place of their inline `background-color` reading. In the styles case, hold the stronger bar the paint gives: sign against fill at 4.5:1 for the five signed keys, and fill at 3:1 on `--bs-body-bg` for `primary`, `light`, and `dark`.

## 5. The token contract

**Ruling.** Both tokens keep their meaning. `--vn-status-color` stays the color of the shape; its value moves to `var(--bs-KEY)` for six keys on a plain surface. `--vn-status-icon` stays the whole glyph with the sign cut out, with the same eight values. Two tokens are added, both set only by the `modifiers` variant rules:

- `--vn-status-ink`: the color of the sign. It follows `--vn-btn-outline-KEY-ink` and `--vn-table-KEY-ink`. Leaf `TOKEN_NAMES.veneer.status.ink`.
- `--vn-status-shape`: the solid outline, an image. It follows `--vn-status-icon`. Leaf `TOKEN_NAMES.veneer.status.shape`.

No class and no option is added. The shape token is the least that draws the sign from the glyph the sheet already ships; the other route needs six sign paths that are no Bootstrap Icons glyph.

## 6. Outline badges in One Half dark

**Ruling.** Leave it. The edge of an outline badge is no boundary a person needs: the word carries the state in the emphasis ink at 6.94 (`success`), 5.96 (`danger`), and 6.33 (`secondary`) on the body, and the edge at 2.72, 2.94, and 2.97 stays visible.

- **A pack token: refused.** `border-KEY` paints `--bs-KEY-rgb`, the badge fill. White ink at 4.5:1 on a fill and that fill at 3:1 on the body leave a window of 3.00 to 14.00 / 4.5 = 3.11 against the body (white on the One Half dark body reads 14.00). The pack moves a fill in 5% steps and returns the lightest step that holds the ink (`/home/user/veneer/src/styles/_mixins.scss:95-122`), so the next lighter step of each of the three reads over 3.11, and no step lands in the window.
- **The emphasis ink: refused.** Bootstrap has no `border-KEY-emphasis` class, so it needs a class no specimen needs.

No file changes for this point.

## 7. The resting Dark tooltip

**Ruling.** Frame it as the mirror of the Light one: `<div class="bg-light border rounded p-2" data-bs-theme="dark">` around `tooltip tooltip-dark bs-tooltip-bottom show position-relative`. The working tree already holds exactly this at `/home/user/veneer/app/browser/sections/tooltips.html:386-391`; keep it.

The frame fixes its own mode, so the reading is the same in both page modes:
- **Default pack:** `--bs-dark-bg-subtle` in dark (`#1a1d20`, luminance 0.0120) on `bg-light` (`#f8f9fa`, luminance 0.95): (0.95 + 0.05) / (0.0120 + 0.05) = 16.1:1.
- **One Half:** the dark subtle fill equals the dark body (`_one-half.scss:177`, the hue and the body are both `#282c34`), and `bg-light` is the One Half dark `light` fill, so it reads 10.48:1 (`inks.txt`, One Half dark, `light` `fill:body`).

The case `fills the resting Light and Dark tooltips at 3:1 or more against the surface behind each in the $theme mode with One Half $pack` (`tests/app/browser/sections/Tooltips.test.ts:272`) holds the claim.

## 8. `text-success`, `text-danger`, and `text-secondary` in One Half dark

**Ruling.** The pack keeps its values, and the guide sends text to the emphasis inks. `text-KEY` paints `--bs-KEY-rgb`, the fill that holds white ink at 4.5:1. Text needs 4.5:1 on the body, and 4.5 × 4.5 = 20.25 exceeds the 14.00 that white reads on the One Half dark body, so no one value serves both.

Add one author rule beside the `btn-link` and `blockquote-footer` rules of guide § Component paint (`/home/user/veneer/guides/veneer.md:8290-8298`): write status text in `text-KEY-emphasis` (6.94, 5.96, and 6.33 on the body, `emphasis:body`) and quiet text in `text-body-secondary`, which the pack holds at 4.5:1 on every text surface (`_one-half.scss:312-321`); no opt-in class is built. State it without figures, because the guide derives its figures from committed code. The Charts sentence at `guides/veneer.md:9023` already applies the rule; point it at the one home.

## Files and cases a build lane must change

In this order, registry first:

1. `/home/user/veneer/src/core/constants.ts:1223-1226`: add `ink` and `shape` to `TOKEN_NAMES.veneer.status`. `/home/user/veneer/tests/src/core/index.test.ts:248-249`: add both names to the token list.
2. `/home/user/veneer/src/styles/_mixins.scss`: the two `$icons` entries.
3. `/home/user/veneer/src/styles/components/_status.scss` and `/home/user/veneer/src/styles/modifiers/_status.scss`: the files of point 1.
4. `/home/user/veneer/src/styles/utilities/_print.scss:20-22`: add `.paper .status-dot::before` to the transparent rule, so the sign leaves the paper with its shape (the guide claims this at `guides/veneer.md:9137`).
5. `/home/user/veneer/tests/setupBrowser.ts:1563`: the `.status-dot` branch of `readMarkContrast`, with its proof case in `tests/setupBrowser.test.ts`.
6. `/home/user/veneer/tests/src/styles/integration.test.ts:909`, case `gives each status a distinct glyph, theme token, 1em box, and accessible name`:
   - read distinctness from `--vn-status-icon`, because the element's `mask-image` holds the shape and three keys share the circle;
   - match `background-color` to `--bs-KEY` for six keys and to `--bs-KEY-text-emphasis` for `light` and `dark`;
   - match the `::before` color to `--bs-white` or `--bs-black`, and hold the bars of point 4;
   - add a fixture of marks inside `.alert`, `.callout`, and `.bg-KEY-subtle` that reads the emphasis token and an empty `--vn-status-shape`.
7. Same file, line 1070, case `animates intrinsic disclosure height and preserves shapes in forced colors`: add the `Canvas` reading of the warning mark's `::before`.
8. Section cases that read a mark by its `background-color`; swap each to `readMarkContrast`: `tests/app/browser/sections/Apps.test.ts:131-141`, `Cards.test.ts:633-644`, `Cart.test.ts:137-148`, and `Offers.test.ts:130-148`.
9. Specimen words that say "text emphasis color": `app/browser/sections/status-dots.html:20-23`, plus the Status dots captions of `themes.html` (near line 1068) and `tokens.html` (near line 245).
10. `/home/user/veneer/guides/veneer.md`: § Status marks and keycaps (lines 9319-9330: the two parts, the role homes, the two added tokens, the forced-colors pair, the `primary` and `light` refusal on their own solid fill); the partial rows at 6910 and 6963; and the author rule of point 8.
11. Run `tests/src/styles/index.test.ts` (token parity and the D-6 and D-7 cases over the built sheet) and `tests/guides.test.ts`; both read the changed sheet and guide.

## Tensions

1. **`light` and `dark` depart from the letter of the user's direction.** They keep the emphasis ink on a plain surface because their bright fill reads 1.05 and 1.00 against the page of one mode. No tenet forbids the bright fill; the alternative is a per-mode selector for two keys.
2. **`status-dot-primary` has no sign.** It reads 3:1 or more on the body in all four looks (4.50, 3.43, 4.78, 3.06), and under it on dark neutral surfaces: 2.96 (default dark) and 2.65 (One Half dark) on tertiary, and 2.56 on `--bs-secondary-bg` in default dark ((0.1833 + 0.05) / (0.0413 + 0.05)). The styles case held every key at 3:1 on `--bs-secondary-bg`; that claim narrows to the body for `primary` (H8). The ruling accepts it, as Bootstrap's own primary fills read the same there.
3. **`.callout` counts as a role home**, though its surface is the neutral tertiary one. Its edge and its label already wear the emphasis ink (`/home/user/veneer/src/styles/components/_callout.scss:3-5`), and it removes the 2.96 and 2.65 readings of tension 2 from `alerts.html:588`.
4. **Default-pack `warning` and `info` shapes read 1.63 and 1.96 in light.** The sign carries each mark, and P3 keeps the default pack on Bootstrap's values.
5. **Point 7 was already in the tree** when read; the ruling ratifies a lane's uncommitted edit.
6. **Graphics outside point 8.** `spinners.html:10-52` and `progress.html:658-762` paint spinners and rings in `text-success`, `text-danger`, and `text-secondary`, which read 2.72 to 2.97 in One Half dark. Point 8 covers text only; those are recreated Bootstrap specimens and no ruling here moves them.

## Risks

- **Unrendered.** The first build step must capture `reference:components:status-dots` at `light-390` and inspect the seams at 1em and at `small`. The margins are arithmetic: the 80% shape clears every sign by 0.58 of a 16-unit box or more, and a miss only thins the sign's own edge pixels; it never puts ink outside the shape.
- **`mask-composite: subtract`** carries the sign. It needs the same engine floor the unprefixed `mask` shorthand of the sheet already needs.
- **The sheet cases** (`tests/src/styles/index.test.ts`) might read the `:where(.alert, …) .status-dot-KEY` selector as a Bootstrap-class rule; it names a Veneer class, so no § Additions row is due.
- **Captures.** Every frame is stale after a change under `src/` (V3).
- **Line numbers** come from a tree three lanes were editing during the read.