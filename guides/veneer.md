# Veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

An agent building an interface with Veneer reads the `enterprise-veneer` skill at
`skills/enterprise-veneer/SKILL.md` in this repository first.

## Install

Install the package with npm:

```sh
npm install @orkestrel/veneer
```

The package publishes the token and class name registries, the stylesheet cascade contract, the
Bootstrap sheet, and the browser engine. Additional Veneer styles and the Vue
composables follow the sequence the roadmap sets; see the [Roadmap](../ROADMAP.md). Each published surface has its own
section in this guide, and the Composition section states how the sheets combine.

## Surface

### Core

`TOASTER_ATTRIBUTES` names the toast stack's authored attributes and projected count in `src/core/constants.ts`.

Import the registries, error contract, and their types from `@orkestrel/veneer`:

| Name                 | Kind     | Summary                                                                                                               |
| -------------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| `TOKEN_NAMES`        | const    | Names custom properties by joining each key path with hyphens after its group prefix, omitting a terminal `base` key. |
| `TokenMap`           | type     | Describes the grouped tree of custom-property names the registry pins.                                                |
| `TokenName`          | type     | Names one custom property the registry pins.                                                                          |
| `RegistryLeaf`       | type     | Reduces a registry group to the union of names at its leaves.                                                         |
| `CLASS_NAMES`        | const    | Names classes by face, category, and hyphen segments, omitting a terminal `base` key.                                 |
| `ClassMap`           | type     | Describes the frozen tree of class names keyed by face, category, and hyphen segments.                                |
| `ClassName`          | type     | Names one class declared in a style-rule selector, including compound-only names.                                     |
| `HIGHLIGHT_NAMES`    | const    | Names the CSS Custom Highlight API registrations the engine writes and the built styles sheet paints.                 |
| `ATTRIBUTE_NAMES`    | const    | Names the follow surface, copy feedback, and confirmation attributes shared by markup and the engine.                 |
| `LISTBOX_NAMES`      | const    | Names the author attributes configuring remote listbox suggestions.                                                   |
| `TAGS_ATTRIBUTES`    | const    | Names the token field's host, generated-chip list, and status markers.                                                |
| `VeneerError`        | class    | Reports a browser engine failure with its machine-readable code and optional context.                                 |
| `VeneerErrorCode`    | type     | Names a browser engine failure that callers can distinguish by code.                                                  |
| `isVeneerError`      | function | Checks whether a caught value is an error instance created by this package.                                           |
| `TIP_ATTRIBUTES`     | const    | Names the opt-in tooltip and popover markup attributes.                                                               |
| `OVERLAY_ATTRIBUTES` | const    | Names the opt-in focus-return markup attribute.                                                                       |

Both registries hold names, not CSS values. A `TOKEN_NAMES.bootstrap` member states that Bootstrap
5.3.8's bundled CSS declares the custom property, and a `TOKEN_NAMES.veneer` member states that the
built `./styles` sheet declares it. A `CLASS_NAMES.bootstrap` member states that a style-rule
selector in Bootstrap's bundled CSS reacts to the class name, and a `CLASS_NAMES.veneer` member
names a class the built `./styles` sheet reacts to, `.active` included. A `HIGHLIGHT_NAMES` member names a
`CSS.highlights` registration the browser engine writes and the built `./styles` sheet paints through a
`::highlight()` selector of the same name. The Vue entry point exports no symbol.

### Toast attribute registry

The core entry also exports the stack's attribute vocabulary.

| Name                 | Kind  | Summary                                                          |
| -------------------- | ----- | ---------------------------------------------------------------- |
| `TOASTER_ATTRIBUTES` | const | Names the toast stack's authored attributes and projected count. |

### Browser

Import the engine's contract and the names it writes that no sheet rule declares from `@orkestrel/veneer/browser`:

| Name                                    | Kind      | Summary                                                                                                                                                            |
| --------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `BootstrapAlert`                        | class     | Owns an alert's cancellable close and detached completion within an engine scope.                                                                                  |
| `BootstrapBackdrop`                     | class     | Owns a Bootstrap backdrop node with abortable transition completion.                                                                                               |
| `BootstrapButton`                       | class     | Owns a button's synchronous pressed-state writes and toggle notification.                                                                                          |
| `BootstrapCarousel`                     | class     | Owns carousel selection, slide transitions, cycling, and interaction pauses.                                                                                       |
| `BootstrapCollapse`                     | class     | Owns a measured disclosure and its accordion interactions within an engine scope.                                                                                  |
| `UNDECLARED_CLASS_NAMES`                | const     | Names the classes the engine reads or writes that no rule of Bootstrap's bundled sheet declares, keyed by hyphen segments.                                         |
| `BOOTSTRAP_ALERT_EVENTS`                | const     | Maps alert hooks to their wire events.                                                                                                                             |
| `BOOTSTRAP_BUTTON_EVENTS`               | const     | Maps button hooks to their wire events.                                                                                                                            |
| `BOOTSTRAP_CAROUSEL_EVENTS`             | const     | Maps carousel hooks to their wire events.                                                                                                                          |
| `BOOTSTRAP_CAROUSEL_DEFAULTS`           | const     | Supplies Bootstrap carousel option defaults.                                                                                                                       |
| `BOOTSTRAP_COLLAPSE_EVENTS`             | const     | Maps collapse hooks to their wire events.                                                                                                                          |
| `BOOTSTRAP_COLLAPSE_DEFAULTS`           | const     | Supplies Bootstrap collapse option defaults.                                                                                                                       |
| `BOOTSTRAP_DROPDOWN_EVENTS`             | const     | Maps dropdown hooks to their wire events.                                                                                                                          |
| `BOOTSTRAP_DROPDOWN_DEFAULTS`           | const     | Supplies Bootstrap dropdown option defaults.                                                                                                                       |
| `BOOTSTRAP_MODAL_EVENTS`                | const     | Maps modal hooks to their wire events.                                                                                                                             |
| `BOOTSTRAP_MODAL_DEFAULTS`              | const     | Supplies Bootstrap modal option defaults.                                                                                                                          |
| `BOOTSTRAP_OFFCANVAS_EVENTS`            | const     | Maps offcanvas hooks to their wire events.                                                                                                                         |
| `BOOTSTRAP_OFFCANVAS_DEFAULTS`          | const     | Supplies Bootstrap offcanvas option defaults.                                                                                                                      |
| `BOOTSTRAP_SCROLLSPY_EVENTS`            | const     | Maps scrollspy hooks to their wire events.                                                                                                                         |
| `BOOTSTRAP_SCROLLSPY_DEFAULTS`          | const     | Supplies Bootstrap scrollspy option defaults.                                                                                                                      |
| `BOOTSTRAP_TAB_EVENTS`                  | const     | Maps tab hooks to their wire events.                                                                                                                               |
| `BOOTSTRAP_TOAST_EVENTS`                | const     | Maps toast hooks to their wire events.                                                                                                                             |
| `BOOTSTRAP_TOAST_DEFAULTS`              | const     | Supplies Bootstrap toast option defaults.                                                                                                                          |
| `BOOTSTRAP_TIP_EVENTS`                  | const     | Maps tip profile hooks to Bootstrap wire events.                                                                                                                   |
| `BOOTSTRAP_TIP_DEFAULTS`                | const     | Supplies Bootstrap tip defaults by profile.                                                                                                                        |
| `BOOTSTRAP_TIP_FALLBACK`                | const     | Lists Bootstrap tip fallback sides in preference order.                                                                                                            |
| `BOOTSTRAP_DROPDOWN_TOGGLE`             | const     | Selects an enabled dropdown toggle, as Bootstrap's data API and keyboard handler do (`node_modules/bootstrap/js/src/dropdown.js:55`).                              |
| `BOOTSTRAP_LOCK_SELECTORS`              | const     | Names Bootstrap's fixed and sticky content selectors for scrollbar compensation.                                                                                   |
| `HTML_ALLOWLIST`                        | const     | Lists Bootstrap's allowed HTML tags and attributes, including the aria attribute pattern.                                                                          |
| `HTML_URI_ATTRIBUTES`                   | const     | Lists attributes whose allowed values must also satisfy Bootstrap's URI pattern.                                                                                   |
| `HTML_URI_PATTERN`                      | const     | Matches Bootstrap's accepted URI forms while refusing a javascript scheme.                                                                                         |
| `BOOTSTRAP_TIP_TEMPLATES`               | const     | Supplies Bootstrap tooltip and popover templates using the declared class registry.                                                                                |
| `BOOTSTRAP_TIP_SLOTS`                   | const     | Maps each tip profile to its content selectors and keys.                                                                                                           |
| `BOOTSTRAP_TIP_CLASSES`                 | const     | Supplies the automatic placement class for each tip profile.                                                                                                       |
| `BOOTSTRAP_TIP_ARROWS`                  | const     | Selects the placement arrow for each tip profile.                                                                                                                  |
| `resolveTipDelegate`                    | function  | Selects a delegator's non-default leaves while preserving its supplied offset, resolved container, and delay.                                                      |
| `BOOTSTRAP_PLACEMENT_NAMES`             | const     | Names the placement attribute and the physical sides used in fallback ranking.                                                                                     |
| `BOOTSTRAP_PLACEMENT_PROPERTIES`        | const     | Lists inline properties restored after a floating lifetime ends.                                                                                                   |
| `BootstrapDropdown`                     | class     | Owns a dropdown's menu, cancellable visibility, placement, and routed interactions.                                                                                |
| `Veneer`                                | class     | Owns a boot scope, its components, and capture-phase plugin routing.                                                                                               |
| `createBootstrapPopover`                | function  | Creates or returns the registered popover with resolved markup and typed options.                                                                                  |
| `createBootstrapTooltip`                | function  | Creates or returns the registered tooltip with resolved markup and typed options.                                                                                  |
| `createBootstrapScrollspy`              | function  | Creates or returns the registered section observer with resolved markup and typed options.                                                                         |
| `createBootstrapCarousel`               | function  | Creates or returns the registered carousel with resolved markup and typed options.                                                                                 |
| `createBootstrapDropdown`               | function  | Creates or returns the registered dropdown with resolved markup and typed options.                                                                                 |
| `createVeneer`                          | function  | Creates or returns a root's scope with explicitly selected plugins.                                                                                                |
| `createBootstrapTab`                    | function  | Creates or returns the registered tab with typed hooks and Bootstrap selection behavior.                                                                           |
| `createBootstrapCollapse`               | function  | Creates or returns the panel's registered disclosure with resolved markup and typed options.                                                                       |
| `createBootstrapAlert`                  | function  | Creates or returns the registered alert with cancellable dismissal and detached completion.                                                                        |
| `createBootstrapButton`                 | function  | Creates or returns the registered button with synchronous pressed-state writes and notification.                                                                   |
| `createBootstrapToast`                  | function  | Creates or returns the registered toast with transitions and automatic dismissal held by interaction.                                                              |
| `createBootstrapModal`                  | function  | Creates or returns the registered modal with resolved markup and typed options.                                                                                    |
| `createBootstrapOffcanvas`              | function  | Creates or returns the registered panel with resolved markup and typed options.                                                                                    |
| `buildPlugin`                           | function  | Binds typed plugin routes and boot work into executable descriptors.                                                                                               |
| `resolvePlugins`                        | function  | Resolves duplicate plugin names by replacing each earlier record in its original position.                                                                         |
| `resolveDismiss`                        | function  | Resolves the first explicit dismiss target or the nearest matching ancestor.                                                                                       |
| `resolveDropdownToggle`                 | function  | Resolves an enabled dropdown toggle from itself, siblings, or its parent.                                                                                          |
| `focusDropdownItem`                     | function  | Focuses the next visible enabled dropdown entry under Bootstrap's wrapping rules.                                                                                  |
| `renderTip`                             | function  | Renders a detached tip root with sanitized template and selector-addressed content.                                                                                |
| `resolveScalar`                         | function  | Resolves a scalar against a default of the same primitive type.                                                                                                    |
| `resolveElement`                        | function  | Resolves a Bootstrap selector input to an HTML element in its document.                                                                                            |
| `resolveCarouselOptions`                | function  | Projects Bootstrap carousel keys into grouped typed options.                                                                                                       |
| `resolveCollapseOptions`                | function  | Projects Bootstrap collapse keys into typed options.                                                                                                               |
| `resolveModalOptions`                   | function  | Projects Bootstrap modal keys into grouped typed options.                                                                                                          |
| `resolveOffcanvasOptions`               | function  | Projects Bootstrap offcanvas keys into grouped typed options.                                                                                                      |
| `resolveToastOptions`                   | function  | Projects Bootstrap toast keys into grouped typed options.                                                                                                          |
| `resolveOffset`                         | function  | Resolves Bootstrap offset arrays and comma-separated integer strings.                                                                                              |
| `valueToSerializable`                   | function  | Copies JSON-shaped Popper leaves without functions, accessors, or cyclic descendants.                                                                              |
| `resolveDropdownOptions`                | function  | Projects Bootstrap dropdown keys into grouped typed options.                                                                                                       |
| `resolveScrollspyOptions`               | function  | Projects Bootstrap scrollspy keys into grouped typed options.                                                                                                      |
| `resolveTipOptions`                     | function  | Projects Bootstrap tooltip and popover keys while preserving typed sanitizer callbacks and hooks.                                                                  |
| `resolveTargets`                        | function  | Resolves Bootstrap target and href selectors, escaping IDs in comma-separated selectors.                                                                           |
| `resolveSelector`                       | function  | Resolves a Bootstrap target selector from trigger attributes, escaping each selector's IDs.                                                                        |
| `findNext`                              | function  | Selects the next or previous member with Bootstrap's absent-member and wrapping rules.                                                                             |
| `findFocusable`                         | function  | Finds Bootstrap focusable descendants that are visible and enabled.                                                                                                |
| `emitEvent`                             | function  | Dispatches a cancelable bubbling component event with typed detail and legacy own properties.                                                                      |
| `activateOverlay`                       | function  | Toggles an overlay from its Element trigger, hides another open overlay, and restores focus to a visible HTML trigger after close.                                 |
| `restoreFocus`                          | function  | Focuses a visible HTML trigger after a live component's next named completion; a stale listener is consumed by the next completion and does nothing.               |
| `bindEventMap`                          | function  | Binds known hook keys to wire events with one idempotent teardown.                                                                                                 |
| `bindTouch`                             | function  | Binds one lifetime's touch workaround to every body child until its signal aborts.                                                                                 |
| `reflow`                                | function  | Flushes layout at the point Bootstrap separates its transition writes.                                                                                             |
| `awaitTransition`                       | function  | Waits for an element's own CSS transitions, bounded by the first computed duration and delay plus 5 ms.                                                            |
| `sanitizeMarkup`                        | function  | Sanitizes HTML with Bootstrap's tag, attribute, and URI rules or the explicit typed replacement.                                                                   |
| `computePlacementArea`                  | function  | Converts a physical Popper placement into logical anchor area keywords.                                                                                            |
| `readPlacement`                         | function  | Converts a resolved anchor area back to a physical Popper placement.                                                                                               |
| `resolvePlacementFallbacks`             | function  | Builds keyword flips for same-axis fallbacks and named rules for perpendicular fallbacks.                                                                          |
| `computePlacementMargin`                | function  | Maps physical separation and skidding to margins without changing the anchor box.                                                                                  |
| `resolvePlacementInsets`                | function  | Narrows Popper padding into physical inset values.                                                                                                                 |
| `resolvePlacementOverflow`              | function  | Narrows the flip and overflow modifier leaves into the correction contract.                                                                                        |
| `resolvePlacementOptions`               | function  | Narrows the serializable Popper subset with Bootstrap's modifier-list replacement semantics.                                                                       |
| `computePlacementBox`                   | function  | Computes the unconstrained physical box Popper uses to test overflow.                                                                                              |
| `computeArrow`                          | function  | Computes Popper's anchor-relative arrow coordinate with edge clamping.                                                                                             |
| `isVisible`                             | function  | Checks whether an element occupies visible layout outside a closed details body.                                                                                   |
| `isDisabled`                            | function  | Checks whether a DOM candidate has Bootstrap's disabled state.                                                                                                     |
| `BootstrapLock`                         | class     | Shares Bootstrap body and fixed-content scrollbar compensation across overlapping owners.                                                                          |
| `BootstrapModal`                        | class     | Composes modal dismissal, transitions, focus, and document compensation.                                                                                           |
| `BootstrapOffcanvas`                    | class     | Composes panel dismissal, responsive hiding, focus, and document compensation.                                                                                     |
| `parseDatum`                            | function  | Decodes Bootstrap attribute scalars and URI-encoded JSON without changing non-string values.                                                                       |
| `parseAttributes`                       | function  | Parses Bootstrap attributes into an input record without the config attribute.                                                                                     |
| `parseInput`                            | function  | Parses Bootstrap config followed by individual attributes.                                                                                                         |
| `parseTipInput`                         | function  | Parses tip attributes while excluding config and sanitizer overrides.                                                                                              |
| `parsePopper`                           | function  | Copies serializable Popper configuration while dropping callback leaves.                                                                                           |
| `BootstrapPlacement`                    | class     | Positions an ordinary-layer floating element through anchors and bounded overflow correction.                                                                      |
| `createBootstrapAlertPlugin`            | function  | Creates the alert plugin without registering components or listeners.                                                                                              |
| `createBootstrapButtonPlugin`           | function  | Creates the button plugin without registering components or listeners.                                                                                             |
| `createBootstrapCarouselPlugin`         | function  | Creates the carousel plugin without registering components or listeners.                                                                                           |
| `createBootstrapCollapsePlugin`         | function  | Creates the collapse plugin without registering components or listeners.                                                                                           |
| `createBootstrapDropdownPlugin`         | function  | Creates the dropdown plugin without registering components or listeners.                                                                                           |
| `createBootstrapModalPlugin`            | function  | Creates the modal plugin without registering components or listeners.                                                                                              |
| `createBootstrapOffcanvasPlugin`        | function  | Creates the offcanvas plugin without registering components or listeners.                                                                                          |
| `createBootstrapPopoverPlugin`          | function  | Creates the popover plugin without registering components or listeners.                                                                                            |
| `createBootstrapScrollspyPlugin`        | function  | Creates the scrollspy plugin without registering components or listeners.                                                                                          |
| `createBootstrapTabPlugin`              | function  | Creates the tab plugin without registering components or listeners.                                                                                                |
| `createBootstrapToastPlugin`            | function  | Creates the toast plugin without registering components or listeners.                                                                                              |
| `createBootstrapTooltipPlugin`          | function  | Creates the tooltip plugin without registering components or listeners.                                                                                            |
| `createBootstrapPlugins`                | function  | Creates Bootstrap's plugins in bundle order.                                                                                                                       |
| `VeneerRegistry`                        | class     | Shares component identity and factory configuration across views of one document.                                                                                  |
| `BootstrapScrollspy`                    | class     | Owns section observation, navigation activation, and smooth scrolling within an engine scope.                                                                      |
| `BootstrapSwipe`                        | class     | Owns Bootstrap's horizontal touch and pen recognition and its release callbacks.                                                                                   |
| `BootstrapTab`                          | class     | Owns a tab selection, its pane, and keyboard navigation within an engine scope.                                                                                    |
| `BootstrapTip`                          | class     | Owns shared tip rendering, triggers, delays, placement, and disposal for a Bootstrap tip profile.                                                                  |
| `BootstrapToast`                        | class     | Owns a toast's transitions, automatic dismissal, and interaction pauses.                                                                                           |
| `BootstrapTrap`                         | class     | Wraps document focus through the visible enabled descendants of a container.                                                                                       |
| `VisibilityPhase`                       | type      | Names the transition phase of a component that shows and hides.                                                                                                    |
| `SlideDirection`                        | type      | Names the direction a carousel slide moves its items, as Bootstrap's carousel events report it.                                                                    |
| `BootstrapCarouselRide`                 | type      | Selects when a carousel starts cycling on its own.                                                                                                                 |
| `FloatingSide`                          | type      | Names the physical side of its anchor a floating part sits on, as Popper 2 names it.                                                                               |
| `FloatingPlacement`                     | type      | Names a requested or resolved floating placement as Popper 2 spells it.                                                                                            |
| `BootstrapDropdownDisplay`              | type      | Selects how a dropdown positions its menu, as Bootstrap's `display` config value names it.                                                                         |
| `BootstrapDropdownReference`            | type      | Names the element a dropdown places its menu against, as Bootstrap's `reference` config values name it.                                                            |
| `FloatingOffset`                        | interface | Describes the gap between a floating part and its anchor, as Popper's `offset` modifier reads `[skidding, distance]`.                                              |
| `RelatedDetail`                         | interface | Carries the Element a modal, offcanvas, tab, or scrollspy event relates to its host.                                                                               |
| `MenuDetail`                            | interface | Carries the toggle and the closing click of a dropdown event.                                                                                                      |
| `SlideDetail`                           | interface | Carries the item, direction, and indexes of a carousel slide.                                                                                                      |
| `ToggleDetail`                          | interface | Carries the pressed state a button toggle wrote.                                                                                                                   |
| `ComponentEvent`                        | interface | Describes a lifecycle event the engine dispatches under its wire name, with a typed `detail` beside Bootstrap's legacy own properties.                             |
| `ComponentHooks`                        | type      | Maps each hook name of an event map to an optional listener the factory binds to the matching wire event.                                                          |
| `BootstrapAlertEventMap`                | interface | Maps each alert hook to the event its wire name dispatches.                                                                                                        |
| `BootstrapButtonEventMap`               | interface | Maps each button hook to the event its wire name dispatches.                                                                                                       |
| `BootstrapCarouselEventMap`             | interface | Maps each carousel hook to the event its wire name dispatches.                                                                                                     |
| `BootstrapCollapseEventMap`             | interface | Maps each collapse hook to the event its wire name dispatches.                                                                                                     |
| `BootstrapDropdownEventMap`             | interface | Maps each dropdown hook to the event its wire name dispatches.                                                                                                     |
| `BootstrapModalEventMap`                | interface | Maps each modal hook to the event its wire name dispatches.                                                                                                        |
| `BootstrapOffcanvasEventMap`            | interface | Maps each offcanvas hook to the event its wire name dispatches.                                                                                                    |
| `BootstrapPopoverEventMap`              | interface | Maps each popover hook to the event its wire name dispatches.                                                                                                      |
| `BootstrapScrollspyEventMap`            | interface | Maps each scrollspy hook to the event its wire name dispatches.                                                                                                    |
| `BootstrapTabEventMap`                  | interface | Maps each tab hook to the event its wire name dispatches.                                                                                                          |
| `BootstrapToastEventMap`                | interface | Maps each toast hook to the event its wire name dispatches.                                                                                                        |
| `BootstrapTooltipEventMap`              | interface | Maps each tooltip hook to the event its wire name dispatches.                                                                                                      |
| `ComponentInterface`                    | interface | Describes the members every component shares: its host element and its teardown.                                                                                   |
| `VeneerInterface`                       | interface | Describes the boot scope that serves its listed plugins' data API over a document or a subtree and owns the components it creates.                                 |
| `BootstrapAlertInterface`               | interface | Describes a dismissible alert, which leaves the document when it closes.                                                                                           |
| `BootstrapButtonInterface`              | interface | Describes a toggle button that carries its pressed state in class `active` and `aria-pressed`.                                                                     |
| `BootstrapCarouselInterface`            | interface | Describes a carousel that slides between its `.carousel-item` children and cycles on an interval.                                                                  |
| `BootstrapCollapseInterface`            | interface | Describes a collapsible panel that expands and collapses with Bootstrap's measured transition.                                                                     |
| `BootstrapDropdownInterface`            | interface | Describes a dropdown toggle and the menu it opens.                                                                                                                 |
| `BootstrapModalInterface`               | interface | Describes a modal dialog with its backdrop, focus trap, and scroll lock.                                                                                           |
| `BootstrapOffcanvasInterface`           | interface | Describes an offcanvas panel with its backdrop, conditional focus trap, and scroll lock.                                                                           |
| `BootstrapTipInterface`                 | interface | Describes the trigger and generated tip a tooltip and a popover share, with a readonly `profile` identifying its content contract.                                 |
| `BootstrapTooltipContent`               | interface | Describes the content a tooltip shows.                                                                                                                             |
| `BootstrapPopoverContent`               | interface | Describes the content a popover shows in its header and body.                                                                                                      |
| `BootstrapTooltipInterface`             | interface | Describes a tooltip on its trigger.                                                                                                                                |
| `BootstrapPopoverInterface`             | interface | Describes a popover on its trigger.                                                                                                                                |
| `BootstrapScrollspyInterface`           | interface | Describes a scrollspy that marks the navigation link of the section in view.                                                                                       |
| `BootstrapTabInterface`                 | interface | Describes a tab, pill, or list-group toggle and the pane it shows.                                                                                                 |
| `BootstrapToastInterface`               | interface | Describes a toast that shows, hides, and hides itself after a delay.                                                                                               |
| `OverlayDismissOptions`                 | interface | Configures how a modal or an offcanvas panel dismisses.                                                                                                            |
| `BootstrapDropdownDismissOptions`       | interface | Configures which clicks close an open dropdown menu.                                                                                                               |
| `BootstrapToastDismissOptions`          | interface | Configures how a toast hides itself.                                                                                                                               |
| `BootstrapDropdownPositionOptions`      | interface | Configures where a dropdown places its menu.                                                                                                                       |
| `BootstrapTipPositionOptions`           | interface | Configures where a tooltip or a popover places its tip.                                                                                                            |
| `BootstrapTipTriggerOptions`            | interface | Configures which interactions with the trigger open and close a tip.                                                                                               |
| `BootstrapTipDelayOptions`              | interface | Configures the waits before a triggered tip shows and hides.                                                                                                       |
| `BootstrapTooltipContentOptions`        | interface | Configures the content and markup of a tooltip's tip.                                                                                                              |
| `BootstrapPopoverContentOptions`        | interface | Configures the content and markup of a popover's tip.                                                                                                              |
| `BootstrapTipSanitizeOptions`           | interface | Configures how a tip sanitizes the HTML it inserts.                                                                                                                |
| `BootstrapCarouselAutoplayOptions`      | interface | Configures when and how fast a carousel cycles.                                                                                                                    |
| `BootstrapScrollspyIntersectionOptions` | interface | Configures the intersection observer a scrollspy reads its sections with.                                                                                          |
| `BootstrapScrollspyScrollOptions`       | interface | Configures how a scrollspy scrolls to a section when its link is clicked.                                                                                          |
| `BootstrapAlertOptions`                 | interface | Configures an alert at creation.                                                                                                                                   |
| `BootstrapButtonOptions`                | interface | Configures a toggle button at creation.                                                                                                                            |
| `BootstrapCarouselOptions`              | interface | Configures a carousel at creation.                                                                                                                                 |
| `BootstrapCollapseOptions`              | interface | Configures a collapsible panel at creation.                                                                                                                        |
| `BootstrapDropdownOptions`              | interface | Configures a dropdown at creation.                                                                                                                                 |
| `BootstrapModalOptions`                 | interface | Configures a modal at creation.                                                                                                                                    |
| `BootstrapOffcanvasOptions`             | interface | Configures an offcanvas panel at creation.                                                                                                                         |
| `BootstrapPopoverOptions`               | interface | Configures a popover at creation.                                                                                                                                  |
| `BootstrapScrollspyOptions`             | interface | Configures a scrollspy at creation.                                                                                                                                |
| `BootstrapTabOptions`                   | interface | Configures a tab at creation.                                                                                                                                      |
| `BootstrapToastOptions`                 | interface | Configures a toast at creation.                                                                                                                                    |
| `BootstrapTooltipOptions`               | interface | Configures a tooltip at creation.                                                                                                                                  |
| `PopperInput`                           | interface | Transliterates the serializable subset of Popper 2's options object, as Bootstrap's `popperConfig` key carries it in markup.                                       |
| `PopperModifierInput`                   | interface | Transliterates the serializable fields of one Popper 2 modifier entry.                                                                                             |
| `BootstrapCarouselInput`                | interface | Transliterates Bootstrap's carousel config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the carousel options.   |
| `BootstrapCollapseInput`                | interface | Transliterates Bootstrap's collapse config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the collapse options.   |
| `BootstrapDropdownInput`                | interface | Transliterates Bootstrap's dropdown config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the dropdown options.   |
| `BootstrapModalInput`                   | interface | Transliterates Bootstrap's modal config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the modal options.         |
| `BootstrapOffcanvasInput`               | interface | Transliterates Bootstrap's offcanvas config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the offcanvas options. |
| `BootstrapScrollspyInput`               | interface | Transliterates Bootstrap's scrollspy config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the scrollspy options. |
| `BootstrapToastInput`                   | interface | Transliterates Bootstrap's toast config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the toast options.         |
| `BootstrapTooltipInput`                 | interface | Transliterates Bootstrap's tooltip config, the record the parser reads from `data-bs-*` attributes before projecting the tooltip options.                          |
| `BootstrapPopoverInput`                 | interface | Transliterates Bootstrap's popover config, the tooltip record with the popover's `content` key and defaults.                                                       |
| `VeneerInteraction`                     | interface | Carries an Element trigger, its native event, and the dispatching scope's registry to a plugin handler.                                                            |
| `ComponentContext`                      | interface | Carries a component's view of its own kind in the document registry.                                                                                               |
| `PluginInteraction`                     | interface | Carries an Element trigger, its native event, and the plugin's context to a typed handler.                                                                         |
| `PluginClearInput`                      | interface | Describes document-wide closing through a plugin's component context.                                                                                              |
| `PluginRouteInput`                      | interface | Describes a typed data API route from an Element trigger to HTMLElement hosts.                                                                                     |
| `PluginBootInput`                       | interface | Describes the hosts a plugin initializes when its scope boots.                                                                                                     |
| `PluginClearInterface`                  | interface | Describes document-wide closing a plugin runs in every live scope on its events.                                                                                   |
| `PluginInput`                           | interface | Describes a plugin's name, guard, construction, routing, boot, and clearing.                                                                                       |
| `PluginRouteInterface`                  | interface | Describes a bound route the engine dispatches.                                                                                                                     |
| `PluginBootInterface`                   | interface | Describes bound boot work the engine runs over the root.                                                                                                           |
| `PluginInterface`                       | interface | Describes a built plugin that a scope routes and a registry keys.                                                                                                  |
| `VeneerRegistryInterface`               | interface | Describes document-wide lookup, component contexts, and factory settlement by plugin and host.                                                                     |
| `VeneerOptions`                         | interface | Configures a boot scope at creation.                                                                                                                               |
| `BootstrapTipPluginOptions`             | interface | Configures optional initialization of a tip profile at scope boot.                                                                                                 |
| `BootstrapTipProfile`                   | type      | Names a tip's Bootstrap profile.                                                                                                                                   |
| `BootstrapTipProfileMap`                | interface | Maps each Bootstrap tip profile to its options and writable content.                                                                                               |
| `BootstrapBackdropOptions`              | interface | Configures a backdrop node and its mousedown callback.                                                                                                             |
| `BootstrapBackdropInterface`            | interface | Describes a backdrop lifetime with abortable show and hide transitions.                                                                                            |
| `BootstrapTrapOptions`                  | interface | Configures the initial focus of a Bootstrap focus trap.                                                                                                            |
| `BootstrapTrapInterface`                | interface | Describes the active document focus trap and its owned listeners.                                                                                                  |
| `BootstrapLockInterface`                | interface | Describes a reference-counted body scroll lock for one document.                                                                                                   |
| `BootstrapLockTarget`                   | interface | Names a compensated scroll-lock property without retaining its original value.                                                                                     |
| `BootstrapLockContext`                  | interface | Carries the shared document compensation and the lifetimes holding it.                                                                                             |
| `BootstrapTipRenderOptions`             | interface | Configures the markup a tip renders.                                                                                                                               |
| `BootstrapPlacementInterface`           | interface | Exposes the resolved placement and the lifetime of an anchored floating element.                                                                                   |
| `BootstrapPlacementOptions`             | interface | Configures ordinary-layer anchor positioning for a visible floating element.                                                                                       |
| `BootstrapPlacementInsets`              | interface | Describes physical inset values in CSS pixels.                                                                                                                     |
| `BootstrapPlacementOverflowOptions`     | interface | Describes narrowed overflow checks shared by flip and tether correction.                                                                                           |
| `BootstrapPlacementSettings`            | interface | Carries the narrowed serializable Popper subset consumed by the anchor mechanism.                                                                                  |
| `BootstrapPlacementFallback`            | interface | Describes a fallback value and the constructed rules it references.                                                                                                |
| `BootstrapPlacementSnapshot`            | interface | Carries one inline declaration restored when an anchor lifetime ends.                                                                                              |
| `BootstrapSwipeOptions`                 | interface | Configures callbacks for Bootstrap's horizontal touch and pen gesture recognizer.                                                                                  |
| `BootstrapSwipeInterface`               | interface | Describes a touch-capable host's horizontal gesture lifetime.                                                                                                      |
| `isBrowserElement`                      | function  | Checks whether a value is an HTML element in its own browser realm.                                                                                                |
| `isRealmElement`                        | function  | Checks whether a value is an element of any namespace in its own browser realm.                                                                                    |
| `isBrowserRecord`                       | function  | Checks whether a value is a readable Bootstrap input record with own data properties.                                                                              |
| `isInputAllowlist`                      | function  | Checks whether a Bootstrap input allowlist maps tags to serializable attribute names.                                                                              |
| `isFloatingSide`                        | function  | Checks whether a value names a Bootstrap floating side.                                                                                                            |
| `isFloatingPlacement`                   | function  | Checks whether a value names a supported Popper placement.                                                                                                         |
| `VeneerHold`                            | class     | Restores single-valued DOM slots when their last owner releases them.                                                                                              |
| `VeneerHoldSlotInterface`               | interface | Acquires counted holds on one shape of single-valued DOM slot.                                                                                                     |
| `VeneerHoldInterface`                   | interface | Retains single-valued DOM slots until their last owner releases them.                                                                                              |
| `VeneerHoldEntry`                       | interface | Carries a slot's recorded value and its live owners.                                                                                                               |
| `VeneerHoldStyle`                       | interface | Carries an inline property's recorded value and priority.                                                                                                          |
| `VeneerHoldGroup`                       | interface | Groups the held slots on one element by their shape.                                                                                                               |
| `VeneerHoldRecord`                      | interface | Names an owner's acquisition for ordered release.                                                                                                                  |
| `findOpener`                            | function  | Finds the focused opener outside an overlay, falling back to the related trigger.                                                                                  |
| `returnFocus`                           | function  | Returns abandoned focus to an available opener or ordered fallback.                                                                                                |
| `resolveFocusOptions`                   | function  | Resolves the opt-in focus policy and its markup fallback selectors.                                                                                                |
| `FocusReturnOptions`                    | interface | Configures ordered focus destinations when an overlay's opener is unavailable.                                                                                     |
| `FocusReturnInput`                      | interface | Describes markup selectors for ordered focus fallbacks.                                                                                                            |
| `BOOTSTRAP_TIP_HOVER_DELAY`             | const     | Sets the minimum pointer travel allowance between an opted-in trigger and its tip, in milliseconds.                                                                |

The browser surface publishes the engine's typed contracts, the plugin families, and their shared mechanics.

### Native

The stack and announcement contracts are exported from the browser entry.

| Name                        | Kind      | Summary                                                                       |
| --------------------------- | --------- | ----------------------------------------------------------------------------- |
| `VeneerToaster`             | class     | Owns a bounded toast stack, shared timer holds, and persistent live channels. |
| `VeneerToasterInterface`    | interface | Describes a stack that adopts page toasts and clones its template.            |
| `VeneerToasterOptions`      | interface | Configures stack capacity, timers, overlay holding, count wording, and hooks. |
| `VeneerToasterInput`        | interface | Supplies text and optional dismissal policy for a template clone.             |
| `VeneerToasterSeverity`     | type      | Names the live channel of a toast.                                            |
| `VeneerToasterEventMap`     | interface | Maps stack admission and completed dismissal to host events.                  |
| `VeneerToasterEntry`        | interface | Retains one adopted toast's admission and remaining timer budget.             |
| `VENEER_TOASTER_EVENTS`     | const     | Maps stack hooks to their wire events.                                        |
| `createVeneerToaster`       | function  | Creates or returns the registered toast stack.                                |
| `createVeneerToasterPlugin` | function  | Creates the toast stack plugin without registering components or listeners.   |
| `describeToasterCount`      | function  | Describes the waiting toast count in English.                                 |
| `VeneerDragDescribeHandler` | type      | Describes the accepted move, or the output's name when absent.                |
| `VeneerDragAnnouncement`    | interface | Carries the position and destination of an accepted move.                     |
| `describeDragMove`          | function  | Describes a drag output or an accepted move in English.                       |

Import native surfaces from `@orkestrel/veneer/browser`; compose each plugin explicitly.

| Name                             | Kind      | Summary                                                                                                                                                                      |
| -------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VeneerCopier`                   | class     | Owns a host's cancelable clipboard writes, result notifications, and in-button success feedback.                                                                             |
| `describeCopyResult`             | function  | Describes a clipboard result with English wording derived from its platform error name.                                                                                      |
| `buildButtonLabel`               | function  | Builds the nodes that label a button with one word while keeping its icons.                                                                                                  |
| `inferCopierPaint`               | function  | Infers the success class that replaces a button's resting theme variant.                                                                                                     |
| `holdWidth`                      | function  | Keeps an element at no less than its rendered width until the owner releases its inline style.                                                                               |
| `VeneerCopierPaint`              | interface | Pairs a button's resting theme variant class with the success class of the same fill.                                                                                        |
| `VENEER_COPIER_DURATION`         | const     | Sets how long a copy button shows its success label and paint, in milliseconds.                                                                                              |
| `VeneerConfirm`                  | class     | Owns a button's two-press confirmation, its armed label, and the window that ends it.                                                                                        |
| `VeneerConfirmInterface`         | interface | Describes a button whose action waits for a second press.                                                                                                                    |
| `VeneerConfirmOptions`           | interface | Configures the confirmation label, its window, the initial hooks, and which presses arm.                                                                                     |
| `VeneerConfirmEventMap`          | interface | Maps confirmation transitions to their notifications.                                                                                                                        |
| `VENEER_CONFIRM_EVENTS`          | const     | Maps confirmation hooks to their wire events.                                                                                                                                |
| `VENEER_CONFIRM_DEFAULTS`        | const     | Supplies confirmation options with no initial hooks.                                                                                                                         |
| `VENEER_CONFIRM_DURATION`        | const     | Sets how long an armed button waits for its second press, in milliseconds.                                                                                                   |
| `VENEER_CONFIRM_ICON`            | const     | Draws the armed button's warning glyph, Bootstrap Icons 1.13.2 `exclamation-triangle-fill`, on a 16 by 16 view box.                                                          |
| `buildConfirmIcon`               | function  | Builds the warning glyph an armed confirmation button shows before its label.                                                                                                |
| `createVeneerConfirm`            | function  | Creates or returns the registered two-press confirmation for a native button.                                                                                                |
| `createVeneerConfirmPlugin`      | function  | Creates the two-press confirmation plugin without registering components or listeners.                                                                                       |
| `resolveClearTargets`            | function  | Resolves a clear command to the enabled input's nearest list-control host.                                                                                                   |
| `VeneerFollow`                   | class     | Owns settled following state and the focus handoff from a Jump control.                                                                                                      |
| `VeneerFollowInterface`          | interface | Describes a scroller whose end sentinel anchors appended and streaming content.                                                                                              |
| `VeneerFollowOptions`            | interface | Configures hooks for a following scroller.                                                                                                                                   |
| `VeneerFollowEventMap`           | interface | Maps settled scroll transitions to their notifications.                                                                                                                      |
| `VENEER_FOLLOW_EVENTS`           | const     | Maps settled following hooks to their wire events.                                                                                                                           |
| `createVeneerFollow`             | function  | Creates or returns the registered following controller for a scroll host.                                                                                                    |
| `createVeneerFollowPlugin`       | function  | Creates the following plugin with eager marked-host adoption and a Jump command route.                                                                                       |
| `VeneerCopierInterface`          | interface | Describes a host whose text can be copied to the clipboard.                                                                                                                  |
| `VeneerCopierOptions`            | interface | Configures the initial copy and result hooks.                                                                                                                                |
| `VeneerCopierEventMap`           | interface | Maps copy notifications to their payloads.                                                                                                                                   |
| `VENEER_COPIER_EVENTS`           | const     | Maps copy hooks to their wire events.                                                                                                                                        |
| `VENEER_COPIER_DEFAULTS`         | const     | Supplies copy options with no initial hooks.                                                                                                                                 |
| `createVeneerCopier`             | function  | Creates or returns the registered copy controller for a text host.                                                                                                           |
| `createVeneerCopierPlugin`       | function  | Creates the copy plugin without registering components or listeners.                                                                                                         |
| `VeneerDrag`                     | class     | Owns a list's native drag session, cancelable moves, and position announcement.                                                                                              |
| `VeneerDragInterface`            | interface | Describes a list controller that receives native pointer and keyboard input.                                                                                                 |
| `VeneerDragOptions`              | interface | Configures sortable-list ownership and initial hooks.                                                                                                                        |
| `VeneerDragSelectionHandler`     | type      | Resolves the source host's selected direct children at session preparation.                                                                                                  |
| `VeneerDragOutcome`              | type      | Names the verified terminal state of an admitted drag.                                                                                                                       |
| `VeneerDragSession`              | interface | Captures immutable source membership before admission.                                                                                                                       |
| `VeneerDragProposal`             | interface | Describes one proposed move of ordered stable-keyed members between model-owned lists.                                                                                       |
| `VeneerDragCommitHandler`        | type      | Commits a proposal synchronously and returns true after rendering the accepted keyed order.                                                                                  |
| `readDragKeys`                   | function  | Reads the unique nonempty keys of a model-owned drag host's direct children.                                                                                                 |
| `VeneerDragEventMap`             | interface | Maps sortable-list notifications to their payloads.                                                                                                                          |
| `VeneerDragSlotInput`            | interface | Supplies ordered item geometry and a pointer for slot resolution.                                                                                                            |
| `VeneerDragSlotResult`           | interface | Describes an insertion among the remaining items and its adjacent physical edge.                                                                                             |
| `findSlot`                       | function  | Resolves a pointer to an insertion index and a physical edge without reading the DOM.                                                                                        |
| `VeneerDragScrollInput`          | interface | Supplies a scroll container's visible rectangle and a pointer for auto-scroll.                                                                                               |
| `VeneerDragScrollResult`         | interface | Describes one auto-scroll step in CSS pixels along each physical axis.                                                                                                       |
| `computeScroll`                  | function  | Computes one auto-scroll step from a pointer's depth into a container's edge zones.                                                                                          |
| `VENEER_DRAG_EVENTS`             | const     | Maps sortable-list hooks to their wire events.                                                                                                                               |
| `VENEER_DRAG_DEFAULTS`           | const     | Supplies sortable-list options with no initial hooks.                                                                                                                        |
| `VENEER_DRAG_SLOP`               | const     | Sets the CSS pixel distance that a touch or pen press travels before its drag starts.                                                                                        |
| `VENEER_DRAG_SCROLL`             | const     | Sets the auto-scroll edge-zone depth and the largest per-move step in CSS pixels.                                                                                            |
| `createVeneerDrag`               | function  | Creates or returns the registered sortable-list controller for a host.                                                                                                       |
| `createVeneerDragPlugin`         | function  | Creates the sortable-list plugin without registering components or listeners.                                                                                                |
| `VeneerFullscreen`               | class     | Owns a host's cancelable fullscreen requests and platform notifications.                                                                                                     |
| `VeneerFullscreenInterface`      | interface | Describes a host's platform fullscreen session.                                                                                                                              |
| `VeneerFullscreenOptions`        | interface | Configures the initial fullscreen hooks.                                                                                                                                     |
| `VeneerFullscreenEventMap`       | interface | Maps fullscreen notifications to their payloads.                                                                                                                             |
| `VENEER_FULLSCREEN_EVENTS`       | const     | Maps fullscreen hooks to their wire events.                                                                                                                                  |
| `VENEER_FULLSCREEN_DEFAULTS`     | const     | Supplies fullscreen options with no initial hooks.                                                                                                                           |
| `createVeneerFullscreen`         | function  | Creates or returns the registered fullscreen controller for a host.                                                                                                          |
| `createVeneerFullscreenPlugin`   | function  | Creates the fullscreen plugin without registering components or listeners.                                                                                                   |
| `VeneerTime`                     | class     | Owns a host's relative text, boundary timeout, and visibility lifetime.                                                                                                      |
| `VeneerTimeInterface`            | interface | Describes a host whose text follows its datetime attribute.                                                                                                                  |
| `VeneerTimeOptions`              | interface | Configures the initial relative-time hooks.                                                                                                                                  |
| `VeneerTimeEventMap`             | interface | Maps relative-time notifications to their payloads.                                                                                                                          |
| `VENEER_TIME_EVENTS`             | const     | Maps relative-time hooks to their wire events.                                                                                                                               |
| `VENEER_TIME_DEFAULTS`           | const     | Supplies relative-time options with no initial hooks.                                                                                                                        |
| `createVeneerTime`               | function  | Creates or returns the registered relative-time controller for a host.                                                                                                       |
| `createVeneerTimePlugin`         | function  | Creates the relative-time plugin without registering components or listeners.                                                                                                |
| `VeneerForm`                     | class     | Presents a native form binding with Bootstrap feedback and unsaved departure protection.                                                                                     |
| `VeneerFormInterface`            | interface | Presents a borrowed form document through its native binding and Bootstrap feedback.                                                                                         |
| `VeneerFormOptions`              | interface | Configures native form binding, departure protection, and dirtiness notifications.                                                                                           |
| `VeneerFormEventMap`             | interface | Maps form dirtiness transitions and binding renders to their notifications.                                                                                                  |
| `VeneerFormDocumentHandler`      | type      | Resolves the explicit document borrowed by an admitted native form.                                                                                                          |
| `VENEER_FORM_EVENTS`             | const     | Maps unsaved-changes and render hooks to their wire events.                                                                                                                  |
| `VENEER_FORM_DEFAULTS`           | const     | Supplies unsaved-changes options with no initial hooks.                                                                                                                      |
| `createVeneerForm`               | function  | Creates or returns the registered Bootstrap adapter for a borrowed form document.                                                                                            |
| `createVeneerFormPlugin`         | function  | Creates the form presentation plugin with an explicit document resolver.                                                                                                     |
| `VeneerTable`                    | class     | Presents a native table binding with Bootstrap selection, opening detail panels, and cancelable sort notifications.                                                          |
| `VeneerTableInterface`           | interface | Presents a borrowed table document through its native binding and Bootstrap selection.                                                                                       |
| `VeneerTableEventMap`            | interface | Maps native sort requests, rendered selection, and failures to DOM notifications.                                                                                            |
| `VeneerTableOptions`             | interface | Configures native table binding and presentation notifications.                                                                                                              |
| `VeneerTableDocumentHandler`     | type      | Resolves the explicit document borrowed by an admitted native table.                                                                                                         |
| `VENEER_TABLE_EVENTS`            | const     | Maps native table hooks to their wire events.                                                                                                                                |
| `VENEER_TABLE_DEFAULTS`          | const     | Supplies column sorting options with no initial hooks.                                                                                                                       |
| `createVeneerTable`              | function  | Creates or returns the registered Bootstrap adapter for a borrowed table document.                                                                                           |
| `createVeneerTablePlugin`        | function  | Creates the table presentation plugin with an explicit document resolver.                                                                                                    |
| `VeneerClassState`               | interface | Records authored and projected class membership without owning unrelated presentation.                                                                                       |
| `projectVeneerClasses`           | function  | Projects class membership while retaining the authored state of each owned class.                                                                                            |
| `restoreVeneerClasses`           | function  | Restores only class membership still carrying the adapter's last projection.                                                                                                 |
| `VeneerWake`                     | class     | Owns a host's screen wake lock, retained intent, and visibility lifetime.                                                                                                    |
| `VeneerWakeInterface`            | interface | Describes a host's screen wake lock and retained intent.                                                                                                                     |
| `VeneerWakeOptions`              | interface | Configures the initial screen wake lock hooks.                                                                                                                               |
| `VeneerWakeEventMap`             | interface | Maps screen wake lock notifications to their payloads.                                                                                                                       |
| `VENEER_WAKE_EVENTS`             | const     | Maps screen wake lock hooks to their wire events.                                                                                                                            |
| `VENEER_WAKE_DEFAULTS`           | const     | Supplies screen wake lock options with no initial hooks.                                                                                                                     |
| `createVeneerWake`               | function  | Creates or returns the registered screen wake lock controller for a host.                                                                                                    |
| `createVeneerWakePlugin`         | function  | Creates the screen wake lock plugin without registering components or listeners.                                                                                             |
| `VeneerIntake`                   | class     | Owns atomic file admission from a contained native input and external file drops.                                                                                            |
| `VeneerIntakeInterface`          | interface | Describes atomic delivery from a contained native file input or file drop.                                                                                                   |
| `VeneerIntakeBatch`              | interface | Carries an ordered immutable snapshot of native file references.                                                                                                             |
| `VeneerIntakeIssue`              | interface | Describes a batch or indexed file admission failure.                                                                                                                         |
| `VeneerIntakeOptions`            | interface | Configures file metadata limits and admission hooks.                                                                                                                         |
| `VeneerIntakeEventMap`           | interface | Maps file admission proposals, deliveries, and atomic refusals.                                                                                                              |
| `VeneerIntakeSnapshot`           | interface | Carries the immutable native validation constraints of one batch.                                                                                                            |
| `VeneerIntakePayload`            | interface | Carries synchronously read file-drop payloads and unreadable-entry issues.                                                                                                   |
| `VENEER_INTAKE_EVENTS`           | const     | Maps file admission hooks to their wire events.                                                                                                                              |
| `VENEER_INTAKE_MIME`             | const     | Matches normalized exact MIME spelling with HTTP token punctuation and no parameters.                                                                                        |
| `createVeneerIntake`             | function  | Creates or returns the registered intake for an explicit borrowed native input.                                                                                              |
| `createVeneerIntakePlugin`       | function  | Creates the intake plugin with exact native-input id resolution.                                                                                                             |
| `parseIntakeAccept`              | function  | Parses native accept tokens while refusing malformed nonempty restrictions.                                                                                                  |
| `readIntakeSnapshot`             | function  | Reads a file input's authoritative constraints for one atomic batch.                                                                                                         |
| `hasIntakeFiles`                 | function  | Recognizes declared file transfers without claiming text or unidentified drags.                                                                                              |
| `readIntakePayload`              | function  | Reads native drop files synchronously and records unreadable file entries.                                                                                                   |
| `auditIntakeFiles`               | function  | Audits native file metadata against one immutable batch constraint snapshot.                                                                                                 |
| `VeneerSplitter`                 | class     | Owns physical paired-pane resize, accessible collapse, and captured-gesture rollback.                                                                                        |
| `VeneerSplitterInterface`        | interface | Describes an explicit paired-pane separator and its lifetime.                                                                                                                |
| `VeneerSplitterOptions`          | interface | Configures pane bounds, physical axis, collapse, and hooks.                                                                                                                  |
| `VeneerSplitterChange`           | interface | Carries one proposed or committed pane percentage transition.                                                                                                                |
| `VeneerSplitterEventMap`         | interface | Maps captured gesture and pane transition notifications.                                                                                                                     |
| `VeneerSplitterAnatomy`          | interface | Carries validated direct paired-pane anatomy.                                                                                                                                |
| `VeneerSplitterGeometry`         | interface | Carries physical pane geometry used by one captured gesture.                                                                                                                 |
| `VeneerSplitterGesture`          | interface | Carries a captured pointer's starting size and physical geometry.                                                                                                            |
| `VENEER_SPLITTER_EVENTS`         | const     | Maps pane interaction hooks to their wire events.                                                                                                                            |
| `VENEER_SPLITTER_DEFAULTS`       | const     | Supplies expanded pane bounds and physical interaction defaults.                                                                                                             |
| `createVeneerSplitter`           | function  | Creates or returns the registered paired-pane separator engine.                                                                                                              |
| `createVeneerSplitterPlugin`     | function  | Creates the paired-pane plugin without registering components or listeners.                                                                                                  |
| `readSplitterAnatomy`            | function  | Validates the direct pane markers, primary identity, and authored separator name.                                                                                            |
| `readSplitterGeometry`           | function  | Measures physical pane space and placement independently of logical direction.                                                                                               |
| `hasAuthoredName`                | function  | Checks whether an element carries an authored accessible name: a nonblank `aria-label`, or an `aria-labelledby` naming an element of its document with text.                 |
| `VeneerResizer`                  | class     | Owns a table's resizable columns: paired width trades, accessible separators, and captured-gesture rollback.                                                                 |
| `VeneerResizerInterface`         | interface | Describes the resizable columns of a native table and the widths the user chose for them.                                                                                    |
| `VeneerResizerOptions`           | interface | Configures column minimums, the keyboard step, and hooks.                                                                                                                    |
| `VeneerResizerChange`            | interface | Carries one proposed or committed transition of the column widths, absent for the authored layout.                                                                           |
| `VeneerResizerEventMap`          | interface | Maps captured gesture and column-width transition notifications.                                                                                                             |
| `VeneerResizerAnatomy`           | interface | Carries a table's validated header row and the column each separator resizes.                                                                                                |
| `VeneerResizerGeometry`          | interface | Carries measured column percentages, content minimums, the header row width, and its physical order.                                                                         |
| `VeneerResizerGesture`           | interface | Carries a captured pointer's column, the widths before it, and its starting geometry.                                                                                        |
| `VENEER_RESIZER_EVENTS`          | const     | Maps column-width interaction hooks to their wire events.                                                                                                                    |
| `VENEER_RESIZER_DEFAULTS`        | const     | Supplies the column minimum in CSS pixels and the keyboard percentage step.                                                                                                  |
| `createVeneerResizer`            | function  | Creates or returns the registered resizable-columns engine for a native table.                                                                                               |
| `createVeneerResizerPlugin`      | function  | Creates the resizable-columns plugin without registering components or listeners.                                                                                            |
| `readResizerAnatomy`             | function  | Validates a resizable table's last header row and the authored separators its cells hold.                                                                                    |
| `readResizerGeometry`            | function  | Measures the header row's column percentages and the content minimum of each column.                                                                                         |
| `computeResizerRange`            | function  | Computes the percentages a column can take while the next column keeps its minimum.                                                                                          |
| `computeResizerSizes`            | function  | Computes the percentages after one column takes a size and its next column gives the difference.                                                                             |
| `EngineProjection`               | interface | Records authored and latest projected values of an owned DOM property.                                                                                                       |
| `emitEngineEvent`                | function  | Emits an engine event with explicit cancellation semantics and frozen detail.                                                                                                |
| `projectEngineProperty`          | function  | Projects one DOM property while retaining its authored value and priority.                                                                                                   |
| `restoreEngineProperties`        | function  | Restores each property only while it still matches the latest projection.                                                                                                    |
| `VeneerListbox`                  | class     | Owns the input-driven listbox every listbox kind composes: filtering, the active option, the popup frame, and the status sentence.                                           |
| `VeneerListboxInterface`         | interface | Describes the input-driven listbox every listbox kind composes.                                                                                                              |
| `VeneerListboxOptions`           | interface | Configures the shared listbox engine.                                                                                                                                        |
| `VeneerListboxQuery`             | interface | Carries remote suggestion text and the signal that invalidates its response.                                                                                                 |
| `VeneerListboxAnatomy`           | interface | Carries the validated parts of one input-driven listbox.                                                                                                                     |
| `VeneerListboxOption`            | interface | Carries one option's submitted value and displayed label.                                                                                                                    |
| `VeneerListboxRange`             | interface | Carries one matched span in source text indices, end exclusive.                                                                                                              |
| `VeneerListboxFolding`           | interface | Carries folded text and the source index of each folded code unit.                                                                                                           |
| `VeneerListboxSelection`         | interface | Carries one proposed or committed option choice.                                                                                                                             |
| `VeneerListboxSelectHandler`     | type      | Receives a commit request from Enter, Tab on a popup, a click, or a tap.                                                                                                     |
| `VeneerListboxDescribeHandler`   | type      | Returns the polite status sentence for a filter result; an empty string announces nothing.                                                                                   |
| `VeneerListboxShowHandler`       | type      | Decides whether typed text shows the list, given the enabled match count and the query.                                                                                      |
| `VENEER_LISTBOX_SETTLE`          | const     | Sets the milliseconds a listbox waits after its last filter before writing the status sentence.                                                                              |
| `computeFolding`                 | function  | Folds text per code point for listbox matching and keeps the source index of each folded unit.                                                                               |
| `computeMatch`                   | function  | Matches every whitespace-separated query token as a folded substring of the text, in any order.                                                                              |
| `readListboxOption`              | function  | Reads one option's value and label from its markers or its text.                                                                                                             |
| `readListboxAnatomy`             | function  | Reads and validates the host, input, frame, listbox, and empty row of one listbox field.                                                                                     |
| `describeListboxCount`           | function  | Describes a filter result as the default polite status sentence.                                                                                                             |
| `VeneerAutocomplete`             | class     | Owns a free-text field's suggestion popup, its cancelable commit, and the value write a form binding reads.                                                                  |
| `VeneerAutocompleteInterface`    | interface | Describes a free-text field whose suggestions show in a popup listbox.                                                                                                       |
| `VeneerAutocompleteOptions`      | interface | Configures the autocomplete's status sentence and initial hooks.                                                                                                             |
| `VeneerAutocompleteEventMap`     | interface | Maps autocomplete hooks to the events their wire names dispatch.                                                                                                             |
| `VENEER_AUTOCOMPLETE_EVENTS`     | const     | Maps autocomplete hooks to their wire events.                                                                                                                                |
| `VENEER_AUTOCOMPLETE_DEFAULTS`   | const     | Supplies autocomplete options with the default status sentence and no initial hooks.                                                                                         |
| `createVeneerAutocomplete`       | function  | Creates or returns the registered autocomplete for a free-text field and its suggestion popup.                                                                               |
| `createVeneerAutocompletePlugin` | function  | Creates the autocomplete plugin without registering components or listeners.                                                                                                 |
| `VeneerPalette`                  | class     | Owns a command palette: a filtered list of actions in a Bootstrap modal, its shortcut, its recent group, and activation after the modal hides.                               |
| `VeneerPaletteInterface`         | interface | Describes a command palette: a filtered list of actions inside the engine's Bootstrap modal.                                                                                 |
| `VeneerPaletteOptions`           | interface | Configures the palette's shortcut, status sentence, and initial hooks.                                                                                                       |
| `VeneerPaletteEventMap`          | interface | Maps palette hooks to the events their wire names dispatch.                                                                                                                  |
| `VENEER_PALETTE_EVENTS`          | const     | Maps palette hooks to their wire events.                                                                                                                                     |
| `VENEER_PALETTE_DEFAULTS`        | const     | Supplies palette options with no shortcut, the default status sentence, and no initial hooks.                                                                                |
| `VENEER_PALETTE_RECENT`          | const     | Sets how many chosen options a palette's recent group lists, most recent first.                                                                                              |
| `createVeneerPalette`            | function  | Creates or returns the registered command palette for a modal host.                                                                                                          |
| `createVeneerPalettePlugin`      | function  | Creates the command palette plugin without registering components or listeners.                                                                                              |
| `VeneerCombobox`                 | class     | Owns a searchable select: the options of a borrowed native select rendered into a popup listbox, the commit into the select, and the refusal of text that matches no option. |
| `VeneerComboboxInterface`        | interface | Describes a searchable select: a text field over a borrowed native select whose options show in a popup listbox.                                                             |
| `VeneerComboboxOptions`          | interface | Configures the combobox's refusal message, status sentence, and initial hooks.                                                                                               |
| `VeneerComboboxEventMap`         | interface | Maps combobox hooks to the events their wire names dispatch.                                                                                                                 |
| `VeneerComboboxChange`           | interface | Carries one committed combobox value transition.                                                                                                                             |
| `VENEER_COMBOBOX_EVENTS`         | const     | Maps combobox hooks to their wire events.                                                                                                                                    |
| `VENEER_COMBOBOX_DEFAULTS`       | const     | Supplies combobox options with the default refusal message and no initial hooks.                                                                                             |
| `createVeneerCombobox`           | function  | Creates or returns the registered combobox for a native select and its searchable popup.                                                                                     |
| `createVeneerComboboxPlugin`     | function  | Creates the combobox plugin without registering components or listeners.                                                                                                     |
| `VeneerTagger`                   | class     | Owns token entry, chip removal, and suggestions over a borrowed native multiple select.                                                                                      |
| `VeneerTaggerInterface`          | interface | Describes a token field backed by a borrowed native multiple select.                                                                                                         |
| `VeneerTaggerOptions`            | interface | Configures the token limit, localized wording, and change hooks.                                                                                                             |
| `VeneerTaggerEventMap`           | interface | Maps token changes to the committed values the native select holds.                                                                                                          |
| `VeneerTaggerNotice`             | interface | Carries a token operation or a suggestion count for localized wording.                                                                                                       |
| `VeneerTaggerDescribeHandler`    | type      | Returns the wording for a token operation, remove button, or suggestion count.                                                                                               |
| `VENEER_TAGGER_EVENTS`           | const     | Maps token change hooks to their wire events.                                                                                                                                |
| `createVeneerTagger`             | function  | Creates or returns the registered token field over a native multiple select.                                                                                                 |
| `createVeneerTaggerPlugin`       | function  | Creates the token-field plugin without registering components or listeners.                                                                                                  |
| `describeTagsNotice`             | function  | Describes a token operation, remove button, or suggestion count in English.                                                                                                  |

### Tree

The core entry exports `TREE_ATTRIBUTES`, which names the flat navigation tree's host, lazy parent,
and active row attributes. The sheet declares `TOKEN_NAMES.veneer.tree.indent` as `--vn-tree-indent`.

| Name              | Kind  | Summary                                                                        |
| ----------------- | ----- | ------------------------------------------------------------------------------ |
| `TREE_ATTRIBUTES` | const | Names the flat navigation tree's host, lazy parent, and active row attributes. |

Import the navigation engine from `@orkestrel/veneer/browser`:

| Name                     | Kind      | Summary                                                                          |
| ------------------------ | --------- | -------------------------------------------------------------------------------- |
| `VeneerTree`             | class     | Owns flat tree disclosure, roving focus, typeahead, and abortable lazy children. |
| `VeneerTreeInterface`    | interface | Describes a flat navigation tree and its owned focus and disclosure state.       |
| `VeneerTreeOptions`      | interface | Configures navigation tree event hooks.                                          |
| `VeneerTreeRequest`      | interface | Carries a lazy parent and the lifetime of its child request.                     |
| `VeneerTreeEventMap`     | interface | Maps lazy child requests and their settled outcomes to DOM notifications.        |
| `VeneerTreeEntry`        | interface | Carries a validated flat row and its structural parent.                          |
| `VENEER_TREE_EVENTS`     | const     | Maps lazy tree hooks to their wire events.                                       |
| `VENEER_TREE_SETTLE`     | const     | Sets the idle milliseconds that clear a tree's typeahead prefix.                 |
| `createVeneerTreePlugin` | function  | Creates the flat navigation tree plugin without binding a host.                  |
| `readTreeEntries`        | function  | Reads flat tree rows and validates their preorder levels before projection.      |

## Methods

#### `VeneerToasterInterface`

The stack owns the controllers it constructs and retains authored nodes.

| Method    | Returns                    | Summary                                                       |
| --------- | -------------------------- | ------------------------------------------------------------- |
| `push`    | `HTMLElement \| undefined` | Clones and queues text.                                       |
| `destroy` | `void`                     | Tears the component down and releases every resource it owns. |

#### `VeneerTaggerInterface`

The token field exposes these operations.

| Method    | Returns   | Summary                                                                      |
| --------- | --------- | ---------------------------------------------------------------------------- |
| `add`     | `boolean` | Adds a trimmed token, refusing an empty value, duplicate, or exceeded limit. |
| `remove`  | `boolean` | Removes a selected value and returns focus to an adjacent chip or the input. |
| `refresh` | `void`    | Rereads native selection and availability after a programmatic change.       |
| `show`    | `boolean` | Opens the suggestions for the typed text.                                    |
| `hide`    | `boolean` | Closes the suggestions without changing committed tokens.                    |
| `destroy` | `void`    | Tears the component down and releases every resource it owns.                |

#### `VeneerTreeInterface`

The readonly `active` property returns the visible row holding the tab stop. The engine never
writes `aria-selected` or `aria-current`.

| Method     | Returns   | Summary                                                                        |
| ---------- | --------- | ------------------------------------------------------------------------------ |
| `refresh`  | `void`    | Reconciles authored direct rows, hierarchy metadata, and the visible tab stop. |
| `activate` | `boolean` | Focuses a visible row without selecting it.                                    |
| `expand`   | `boolean` | Expands a parent or requests its lazy children.                                |
| `collapse` | `boolean` | Collapses a parent and aborts pending requests in its branch.                  |
| `destroy`  | `void`    | Tears the component down and releases every resource it owns.                  |

#### `VeneerIntakeInterface`

The readonly `input` property exposes the borrowed native file input. The readonly `over`
property reports an owned file drag over the host. The controller inherits this method.

| Method    | Returns | Summary                                                       |
| --------- | ------- | ------------------------------------------------------------- |
| `destroy` | `void`  | Tears the component down and releases every resource it owns. |

#### `VeneerSplitterInterface`

The readonly `size` property reports the primary pane percentage. The readonly `collapsed`
property derives from size zero. The readonly `resizing` property reports captured pointer
interaction. The controller exposes these methods.

| Method     | Returns   | Summary                                                                  |
| ---------- | --------- | ------------------------------------------------------------------------ |
| `resize`   | `boolean` | Proposes an expanded finite percentage clamped to the configured bounds. |
| `collapse` | `boolean` | Proposes primary collapse and preserves its expanded ratio.              |
| `expand`   | `boolean` | Restores the last committed expanded ratio.                              |
| `destroy`  | `void`    | Tears the component down and releases every resource it owns.            |

#### `VeneerResizerInterface`

The readonly `sizes` property returns each header cell's percentage of the header row, absent while
the table keeps its authored layout. The readonly `resizing` property reports captured pointer
interaction. The controller exposes these methods.

| Method    | Returns   | Summary                                                                                                  |
| --------- | --------- | -------------------------------------------------------------------------------------------------------- |
| `resize`  | `boolean` | Proposes a column percentage and gives the difference to the next column, within both columns' minimums. |
| `clear`   | `boolean` | Proposes the authored layout and drops every width the resizer holds.                                    |
| `destroy` | `void`    | Tears the component down and releases every resource it owns.                                            |

#### `VeneerListboxInterface`

The readonly `input`, `frame`, and `listbox` properties expose the anatomy. The readonly `expanded`
property reports whether the list shows, `active` returns the active option, and `count` returns the
number of visible enabled options. The engine exposes these methods.

| Method     | Returns   | Summary                                                                                                                   |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------- |
| `filter`   | `number`  | Filters options by folded tokens, paints the matches, schedules the status sentence, and returns the enabled match count. |
| `expand`   | `boolean` | Filters by the input's text and shows the list.                                                                           |
| `collapse` | `boolean` | Hides the list, clears the active option, the painted matches, and a pending status sentence.                             |
| `activate` | `boolean` | Makes a visible enabled option active, or clears the active option with undefined.                                        |
| `next`     | `boolean` | Moves the active option to the next visible enabled option, wrapping.                                                     |
| `previous` | `boolean` | Moves the active option to the previous visible enabled option, wrapping.                                                 |
| `write`    | `boolean` | Writes text into the input as the platform's suggestion insertion does, without refiltering.                              |
| `destroy`  | `void`    | Tears the component down and releases every resource it owns.                                                             |

#### `VeneerAutocompleteInterface`

The readonly `input` and `listbox` properties expose the field and its listbox. The readonly
`visible` property reports whether the popup shows, and `active` returns the active option. The
controller exposes these methods.

| Method    | Returns   | Summary                                                       |
| --------- | --------- | ------------------------------------------------------------- |
| `show`    | `boolean` | Opens the popup over the matches of the input's text.         |
| `hide`    | `boolean` | Closes the popup and keeps the text.                          |
| `select`  | `boolean` | Commits an option through the cancelable select event.        |
| `destroy` | `void`    | Tears the component down and releases every resource it owns. |

#### `VeneerPaletteInterface`

The readonly `modal` property exposes the borrowed or owned modal that shows the palette, and the
readonly `input` and `listbox` properties expose the search field and its listbox. The readonly
`active` property returns the active option. Open and close the palette through `modal`. The
controller exposes these methods.

| Method    | Returns   | Summary                                                                         |
| --------- | --------- | ------------------------------------------------------------------------------- |
| `select`  | `boolean` | Activates an option through the cancelable select event, after the modal hides. |
| `destroy` | `void`    | Tears the component down and releases every resource it owns.                   |

#### `VeneerComboboxInterface`

The readonly `input`, `control`, and `listbox` properties expose the text input, the borrowed
select, and the listbox the engine renders. The readonly `visible` property reports whether the
popup shows, `active` returns the active option, `value` returns the select's value, and `option`
returns the rendered option of the select's chosen option. The controller exposes these methods.

| Method    | Returns   | Summary                                                                                             |
| --------- | --------- | --------------------------------------------------------------------------------------------------- |
| `show`    | `boolean` | Opens the popup over every option with the chosen option active.                                    |
| `hide`    | `boolean` | Closes the popup and keeps the text.                                                                |
| `select`  | `boolean` | Commits an option through the cancelable select event.                                              |
| `refresh` | `void`    | Renders the select's options again and writes its chosen option into the field, clearing a refusal. |
| `clear`   | `void`    | Empties the field, chooses the select's empty-value option or none, and clears a refusal.           |
| `destroy` | `void`    | Tears the component down and releases every resource it owns.                                       |

#### `VeneerWakeInterface`

The readonly `active` property reports whether a live sentinel is held. The readonly `pressed`
property reports retained intent, including after a platform release. The controller exposes these methods.

| Method    | Returns         | Summary                                                                         |
| --------- | --------------- | ------------------------------------------------------------------------------- |
| `acquire` | `Promise<void>` | Requests a screen wake lock after a cancelable notification.                    |
| `release` | `Promise<void>` | Clears the intent and releases a held sentinel after a cancelable notification. |
| `toggle`  | `Promise<void>` | Acquires or releases according to the retained intent.                          |
| `destroy` | `void`          | Tears the component down and releases every resource it owns.                   |

#### `VeneerTableInterface`

The readonly `element`, `document`, `binding`, and `destroyed` properties expose the native host,
borrowed core document, upstream browser binding, and adapter lifetime. Use the upstream managers
directly; the adapter adds no forwarding setters.

| Method    | Returns | Summary                                                                            |
| --------- | ------- | ---------------------------------------------------------------------------------- |
| `destroy` | `void`  | Releases presentation and binding resources while retaining the borrowed document. |

#### `VeneerTimeInterface`

The controller exposes these methods; `active` reports whether a timeout is armed.

| Method    | Returns | Summary                                                              |
| --------- | ------- | -------------------------------------------------------------------- |
| `write`   | `void`  | Re-reads the instant, writes relative text, and re-arms its timeout. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.        |

#### `VeneerFormInterface`

The readonly `element`, `document`, `binding`, and `destroyed` properties expose the native host,
borrowed core document, upstream browser binding, and adapter lifetime. Use the upstream managers
directly; the adapter adds no forwarding setters.

| Method    | Returns | Summary                                                                            |
| --------- | ------- | ---------------------------------------------------------------------------------- |
| `destroy` | `void`  | Releases presentation and binding resources while retaining the borrowed document. |

#### `VeneerFullscreenInterface`

| Method    | Returns         | Summary                                                                        |
| --------- | --------------- | ------------------------------------------------------------------------------ |
| `enter`   | `Promise<void>` | Requests fullscreen after a cancelable notification and reports any rejection. |
| `exit`    | `Promise<void>` | Exits this host's fullscreen session after a cancelable notification.          |
| `toggle`  | `Promise<void>` | Enters or exits according to the platform's current fullscreen element.        |
| `destroy` | `void`          | Tears the component down and releases every resource it owns.                  |

#### `VeneerDragInterface`

The `end` method takes an optional `native` argument. The `end(true)` call leaves a touch or pen
session active, and `end()` ends a native, touch, or pen session; see § Sortable list. The
controller exposes the following methods.

| Method    | Returns | Summary                                                                   |
| --------- | ------- | ------------------------------------------------------------------------- |
| `receive` | `void`  | Routes native input for a direct child or drag target input for the host. |
| `end`     | `void`  | Ends an outstanding drag without requesting another member move.          |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.             |

#### `VeneerCopierInterface`

| Method    | Returns         | Summary                                                                                     |
| --------- | --------------- | ------------------------------------------------------------------------------------------- |
| `copy`    | `Promise<void>` | Copies the current host text after a cancelable notification and reports the settled write. |
| `destroy` | `void`          | Tears the component down and releases every resource it owns.                               |

#### `VeneerConfirmInterface`

The readonly `element` and `armed` properties expose the gated button and whether it waits for its
second press.

| Method    | Returns | Summary                                                                                                       |
| --------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `receive` | `void`  | Gates one click or Escape key press that reaches the button; an event the gate already read passes untouched. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                                 |

The core entry exposes the token and class registries without public methods, as the
`exports the registries and coded error contract` case pins; see the
[core proofs](../tests/src/core/index.test.ts). The browser entry's behavioral interfaces follow,
one table per interface, each row carrying the method's doc-block description.

#### `BootstrapSwipeInterface`

| Method    | Returns | Summary                                                                              |
| --------- | ------- | ------------------------------------------------------------------------------------ |
| `destroy` | `void`  | Removes the owned gesture listeners and the pointer-event class this lifetime added. |

#### `VeneerFollowInterface`

| Method    | Returns | Summary                                                                          |
| --------- | ------- | -------------------------------------------------------------------------------- |
| `jump`    | `void`  | Scrolls to the end sentinel and focuses the log before hiding its Jump controls. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                    |

#### `BootstrapPlacementInterface`

| Method    | Returns | Summary                                                                                            |
| --------- | ------- | -------------------------------------------------------------------------------------------------- |
| `update`  | `void`  | Requests one coalesced correction after the next frame resolves anchor scroll snapshots.           |
| `destroy` | `void`  | Restores owned styles and attributes and releases pending frames, tasks, listeners, and observers. |

#### `ComponentInterface`

| Method    | Returns | Summary                                                       |
| --------- | ------- | ------------------------------------------------------------- |
| `destroy` | `void`  | Tears the component down and releases every resource it owns. |

#### `VeneerInterface`

| Method    | Returns | Summary                                                                                                                                                                                                           |
| --------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `destroy` | `void`  | Removes the scope's delegated listeners and destroys every component the scope created. Thrown when a component teardown fails: `VeneerError` with code `VENEER_DESTROY` and the aggregate errors in its context. |

#### `BootstrapAlertInterface`

| Method    | Returns | Summary                                                                                                                                                        |
| --------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `close`   | `void`  | Dispatches `close.bs.alert` and, unless a listener prevents it, removes class `show`, waits for the fade, removes the alert, and dispatches `closed.bs.alert`. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                                                                                  |

#### `BootstrapButtonInterface`

| Method    | Returns | Summary                                                                                    |
| --------- | ------- | ------------------------------------------------------------------------------------------ |
| `toggle`  | `void`  | Toggles class `active`, writes `aria-pressed` to match, and dispatches `toggle.vn.button`. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                              |

#### `BootstrapCarouselInterface`

| Method     | Returns | Summary                                                                                                 |
| ---------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `next`     | `void`  | Slides to the following item, wrapping to the first when `wrap` allows.                                 |
| `previous` | `void`  | Slides to the preceding item, wrapping to the last when `wrap` allows.                                  |
| `select`   | `void`  | Slides to the item at an index, after any slide in flight completes.                                    |
| `start`    | `void`  | Begins or restarts cycling at the active item's interval.                                               |
| `pause`    | `void`  | Suspends cycling and lets a slide in flight finish its transition.                                      |
| `resume`   | `void`  | Continues cycling after a pause when the ride mode is not `false`, after any slide in flight completes. |
| `destroy`  | `void`  | Tears the component down and releases every resource it owns.                                           |

#### `BootstrapCollapseInterface`

| Method    | Returns | Summary                                                                        |
| --------- | ------- | ------------------------------------------------------------------------------ |
| `show`    | `void`  | Expands the panel and collapses its open siblings under the configured parent. |
| `hide`    | `void`  | Collapses the panel.                                                           |
| `toggle`  | `void`  | Collapses an expanded panel and expands a collapsed one.                       |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                  |

#### `BootstrapDropdownInterface`

| Method    | Returns | Summary                                                                                          |
| --------- | ------- | ------------------------------------------------------------------------------------------------ |
| `show`    | `void`  | Opens the menu. Thrown when construction found no menu: `VeneerError` with code `DROPDOWN_MENU`. |
| `hide`    | `void`  | Closes the menu.                                                                                 |
| `toggle`  | `void`  | Closes an open menu and opens a closed one.                                                      |
| `update`  | `void`  | Recomputes the open menu's placement.                                                            |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                    |
| `dismiss` | `void`  | Closes an enabled open menu when the event satisfies its dismissal policy.                       |

#### `BootstrapModalInterface`

| Method    | Returns | Summary                                                                              |
| --------- | ------- | ------------------------------------------------------------------------------------ |
| `show`    | `void`  | Opens the modal with an optional Element related target.                             |
| `hide`    | `void`  | Closes the modal.                                                                    |
| `toggle`  | `void`  | Closes an open modal and opens a closed one with an optional Element related target. |
| `update`  | `void`  | Recomputes the dialog's overflow compensation after its content changes height.      |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                        |

#### `BootstrapOffcanvasInterface`

| Method    | Returns | Summary                                                                              |
| --------- | ------- | ------------------------------------------------------------------------------------ |
| `show`    | `void`  | Opens the panel with an optional Element related target.                             |
| `hide`    | `void`  | Closes the panel.                                                                    |
| `toggle`  | `void`  | Closes an open panel and opens a closed one with an optional Element related target. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                        |

#### `BootstrapTipInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Stores the map used by subsequent renders and renders a shown tip again.                                 |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `BootstrapTooltipInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Stores the map used by subsequent renders and renders a shown tooltip again.                             |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `BootstrapPopoverInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Stores the map used by subsequent renders and renders a shown popover again.                             |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `BootstrapScrollspyInterface`

| Method    | Returns | Summary                                                          |
| --------- | ------- | ---------------------------------------------------------------- |
| `refresh` | `void`  | Rereads the target's links and sections and observes them again. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.    |

#### `BootstrapTabInterface`

| Method    | Returns | Summary                                                                         |
| --------- | ------- | ------------------------------------------------------------------------------- |
| `show`    | `void`  | Activates the tab and its pane and deactivates the active sibling and its pane. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                   |

#### `BootstrapToastInterface`

| Method    | Returns | Summary                                                                                  |
| --------- | ------- | ---------------------------------------------------------------------------------------- |
| `show`    | `void`  | Shows the toast and, when `dismiss.automatic` allows, schedules its hide after it shows. |
| `hide`    | `void`  | Hides the toast.                                                                         |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                            |

#### `BootstrapBackdropInterface`

A backdrop owns its node and transition lifetime.

| Method    | Returns         | Summary                                                                     |
| --------- | --------------- | --------------------------------------------------------------------------- |
| `show`    | `Promise<void>` | Appends and shows the backdrop, resolving after its transition or an abort. |
| `hide`    | `Promise<void>` | Hides and removes the backdrop, resolving after its transition or an abort. |
| `destroy` | `void`          | Aborts pending work and removes the backdrop and its listener.              |

#### `BootstrapTrapInterface`

A trap owns focus wrapping while active.

| Method       | Returns | Summary                                                              |
| ------------ | ------- | -------------------------------------------------------------------- |
| `activate`   | `void`  | Activates wrapping and replaces the document's previous active trap. |
| `deactivate` | `void`  | Removes this trap's wrapping without destroying its lifetime.        |
| `destroy`    | `void`  | Tears the component down and releases every resource it owns.        |

#### `VeneerHoldSlotInterface`

| Method    | Returns | Summary                                         |
| --------- | ------- | ----------------------------------------------- |
| `acquire` | `void`  | Retains a slot without changing its live value. |

#### `VeneerHoldInterface`

| Method    | Returns | Summary                                                                                         |
| --------- | ------- | ----------------------------------------------------------------------------------------------- |
| `release` | `void`  | Releases this owner's holds in acquisition order, restoring only slots with no remaining owner. |

#### `BootstrapLockInterface`

Overlapping lifetimes share a document's compensation.

| Method    | Returns | Summary                                                                             |
| --------- | ------- | ----------------------------------------------------------------------------------- |
| `acquire` | `void`  | Acquires the shared lock, measuring and compensating only on the first acquisition. |
| `release` | `void`  | Releases this acquisition, restoring original writes after the last release.        |
| `destroy` | `void`  | Releases this acquisition and ends the lifetime.                                    |

#### `VeneerRegistryInterface`

The registry shares identities across views of one document.

| Method      | Returns               | Summary                                                                                       |
| ----------- | --------------------- | --------------------------------------------------------------------------------------------- |
| `component` | `T or undefined`      | Returns a live component accepted by the plugin's guard, or undefined.                        |
| `context`   | `ComponentContext<T>` | Returns a context for components of the plugin's kind.                                        |
| `settle`    | `T`                   | Retains a live component or replaces markup configuration when explicit options first arrive. |

#### `ComponentContext`

The context supplies lookup and readonly `own` and `release` function properties for creator ownership of one component kind.

| Method      | Returns          | Summary                                                           |
| ----------- | ---------------- | ----------------------------------------------------------------- |
| `component` | `T or undefined` | Returns a live sibling on the host, or undefined.                 |
| `admits`    | `boolean`        | Reports whether a peer host belongs to this context's live scope. |

## Examples

Read Bootstrap token names from their key paths:

```ts
import { TOKEN_NAMES } from '@orkestrel/veneer'

TOKEN_NAMES.bootstrap.primary.base // '--bs-primary'
TOKEN_NAMES.bootstrap.primary.bg.subtle // '--bs-primary-bg-subtle'
TOKEN_NAMES.bootstrap.btn.padding.x // '--bs-btn-padding-x'
```

Read Bootstrap class names from their face, category, and key path:

```ts
import { CLASS_NAMES } from '@orkestrel/veneer'

CLASS_NAMES.bootstrap.components.btn.base // 'btn'
CLASS_NAMES.bootstrap.components.btn.primary // 'btn-primary'
CLASS_NAMES.bootstrap.utilities.d.md.none // 'd-md-none'
CLASS_NAMES.bootstrap.modifiers.bg.opacity['50'] // 'bg-opacity-50'
CLASS_NAMES.bootstrap.composables.show // 'show'
CLASS_NAMES.bootstrap.utilities.lh.base.base // 'lh-base'
```

## Core entry

The core entry exports `VeneerError`, its `VeneerErrorCode` union, and `isVeneerError` for narrowing this package's own error instances. The guard uses `instanceof`; cross-realm errors are outside its contract, and hostile proxies return false. The error carries a readonly code and optional context. Scope, registry, and Bootstrap failures use `VENEER_DESTROY`, `VENEER_DESTROYED`, `VENEER_ROOT`, `REGISTRY_CONFLICT`, `REGISTRY_COMPONENT`, `TIP_HIDDEN`, and `DROPDOWN_MENU`. File intake uses `INTAKE_INPUT`, `INTAKE_LIMIT`, and `INTAKE_OWNER`; pane interaction uses `SPLITTER_ANATOMY`, `SPLITTER_ID`, `SPLITTER_NAME`, `SPLITTER_OPTIONS`, and `SPLITTER_SIZE`; column resizing uses `RESIZER_ANATOMY`, `RESIZER_NAME`, `RESIZER_OPTIONS`, `RESIZER_COLUMN`, and `RESIZER_SIZE`. See the [error contract proofs](../tests/src/core/errors.test.ts).

The `.` entry, imported as `@orkestrel/veneer`, ships the `TOKEN_NAMES` and `CLASS_NAMES` registries with their
`TokenMap`, `TokenName`, `ClassMap`, `ClassName`, and `RegistryLeaf` types, as the preceding Surface table
shows. The `bootstrap` group of `TOKEN_NAMES` holds every distinct `--bs-*` name Bootstrap 5.3.8's
bundled CSS declares in root, theme, and component rules, excluding names read only through a
`var()` fallback. The `veneer` group holds every `--vn-*` name the built `./styles` sheet declares
on any selector. Its drag group declares `--vn-drag-color`, `--vn-drag-size`, and
`--vn-drag-opacity` under `TOKEN_NAMES.veneer.drag`. Its splitter group declares
`--vn-splitter-size` and `--vn-splitter-handle` under `TOKEN_NAMES.veneer.splitter`. Its form
group declares `--vn-form-focus-border` and `--vn-form-range-active-bg`, and the valid and invalid
icons as `--vn-form-valid-icon` and `--vn-form-invalid-icon`, under `TOKEN_NAMES.veneer.form`.
Both registries hold names, not CSS values, so the entry ships no sheet,
writes no cascade layer, and has no override path. The `exports the registries and coded error contract`
case pins the entry; see the [core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap registry leaf to the inventory both ways` and
`pins every Bootstrap registry leaf to the built sheet both ways` cases pin every `bootstrap` leaf
to the committed inventory and the built sheet, and `pins the root subset separately` checks
root membership independently; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts). The
`pins every Veneer token leaf to the built styles sheet both ways` case pins every `veneer` leaf to
the custom properties the built `./styles` sheet declares, in both directions; see the
[styles proofs](../tests/src/styles/index.test.ts).

The `bootstrap` face of `CLASS_NAMES` holds every class name a style-rule selector of Bootstrap
5.3.8's bundled CSS reacts to, compound-only names included, such as `collapsed` and
`accordion-flush`: 2025 names, as the `reads the committed class census under the category law`
case pins; see the [setup proofs](../tests/setup.test.ts). A keyframe frame is not a selector, and
a name the engine reads or writes that no rule declares, such as the carousel's `slide`,
`modal-open`, or the toast `hide`, is not a member; `UNDECLARED_CLASS_NAMES` names those. Keys run face, then category, then the hyphen segments of the name. A numeric or digit-led segment is a quoted key. A name that another name in its category subtree extends by a hyphen segment sits under a terminal `base` key, which adds nothing, so `components.btn.base` is `btn`; a name whose own last segment is `base` writes it twice, so `utilities.lh.base.base` is `lh-base`. The category law files a name by its specificity: a modifier specific to a component is a variant and stays with the component, while a general one does not, so `btn-primary` is a component beneath `btn` and `bg-primary`, general to any background, is a utility; an engine state specific to a component, especially in its name, stays with that component, so `bs-tooltip-auto` is a component beneath `bs.tooltip`, while a general engine-set name such as `show`, `active`, `fade`, or `collapsing` is a composable. The first matching rule decides the category. A root is a name declared outside the utilities API that another declared name extends by a hyphen segment, such as `btn` or `accordion`; a root is a component even when the engine writes it, as `collapse` is, and a name that a root prefixes, or that the engine writes and that carries a root as a hyphen segment, such as `btn-primary`, `modal-static`, or `bs-popover-auto`, is a component beneath it; a utility that carries a root's name in a later segment, such as `d-table`, stays a utility. A name whose every rule declares custom properties only, such as `bg-opacity-50`, is a modifier. A name the engine adds, removes, toggles, or assigns, such as `show` or `collapsing`, is a composable. A name whose every site is in the utilities API, such as `d-md-none`, is a utility. Every other name, such as `h1`, is a component. A name with sites inside and outside the utilities API is refused, and Bootstrap 5.3.8 has none. The
`freezes every group and matches the declared inventory population` case pins every group of both
registries frozen and the leaf count of each registry's `bootstrap` group to the inventory; see the
[core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap class leaf to the inventory both ways` and
`derives every Bootstrap class category and key path from the inventory` cases pin each leaf, its
category, and its key path to the committed inventory, and the
`pins every Bootstrap class leaf to the built sheet and the bundled sheet both ways` and
`reads every inventory class name from the built and the bundled sheets` cases pin the registry and
the inventory to the selectors of both sheets; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts). The
`cites a class write at every engine fixture site and finds no written literal the fixture lacks`
case pins every committed engine write to the line of Bootstrap's JavaScript source that writes the name, one cited write per name, and finds no written `CLASS_NAME_*` literal, `className` default, or `bs-NAME-auto` template name the record lacks; see the
[conformance proofs](../tests/conformance.test.ts). A bundler that reads the ES entry drops the registry a consumer does not import, as the `drops the registry a packed consumer does not import` case pins; see the [distribution proofs](../tests/distribution.test.ts). A CommonJS consumer loads both registries.

The `veneer` face of `CLASS_NAMES` names every class a style-rule selector of the built `./styles`
sheet reacts to. `composables.active` is `active`, which the sortable's line rule reads on an
`.active` item, and `modifiers.drag` holds one `drag-KEY` variant class for each key of Bootstrap's
`$theme-colors` map, where `KEY` names that key, so `modifiers.drag.success` is `drag-success`.
`utilities.svh` holds the `svh-KEY` small viewport heights, so `utilities.svh['75']` is `svh-75`.
§ Styles sheet lists the classes. The `pins every Veneer class leaf to the built styles sheet both ways`
case pins every `veneer` leaf to the classes the built `./styles` sheet selects, in both
directions; see the [styles proofs](../tests/src/styles/index.test.ts).

## Browser entry

The `./browser` entry, imported as `@orkestrel/veneer/browser`, runs Bootstrap 5.3.8's JavaScript
contract on Veneer's own engine. A page keeps Bootstrap's markup, classes, and `data-bs-*`
attributes, and the engine serves Bootstrap's data API, plugin methods, and `*.bs.*` events without
Bootstrap's JavaScript or Popper. The entry declares `@orkestrel/contract` as a runtime dependency,
which the package uses throughout by the user's ruling of 2026-10-02, and `@orkestrel/form` and
`@orkestrel/table`, which the user's ruling of 2026-10-08 added for the native track: the
`carries no Bootstrap, Popper, or Vue in the packed browser graph` case reads the module graph of a
packed consumer and finds none of those three; see the
[distribution proofs](../tests/distribution.test.ts).

The browser entry doesn’t provide Bootstrap’s class statics (`VERSION`, `NAME`, `DATA_KEY`, `EVENT_KEY`, `Default`, and `DefaultType`), mutable global defaults (`BootstrapToast.Default` and `Tooltip.Default.allowList`), selector-string constructors, `toggleEnabled` and `isShown` methods, or jQuery interface.

Boot a page with `createVeneer(root?,options?)`, passing a `Document` or an `HTMLElement`; the root defaults to `document`. The call returns the root's `VeneerInterface` scope. `options.plugins` defaults to none: a bare scope adds no listener, boots nothing, and reserves its root. Opt into the Bootstrap data API with `createVeneer(document, { plugins: createBootstrapPlugins() })`; the collection returns the plugins in Bootstrap bundle order. A repeated call ignores its options; destroy the scope to change its plugins. A repeated call over a live root returns the same scope, and a call after `destroy` boots a replacement. The scope listens for Bootstrap's delegated clicks and keys in the capture phase on the root's document, and nested roots route each interaction to the nearest live scope, so a click inside a subtree with its own scope is handled by that scope alone. Each scope whose list includes the dropdown plugin clears, in the bubble phase after capture routes, the open dropdowns for which it is the nearest live scope on a document click or key release, regardless of which creator owns their teardown. A page that uses factories alone has no document listeners; call `createVeneer` with the dropdown plugin on the document or a subtree for outside-click and key-release clearing. When the document has loaded, the scope runs its listed plugins' load-time initialization at boot; while the document is loading, a scope with a listed boot entry subscribes to the window's `load` event. With the Bootstrap collection, that initialization covers carousels with `data-bs-ride="carousel"`, elements with `data-bs-spy="scroll"`, `.offcanvas.show` panels, and active tab toggles. Tip hosts stay inert until a factory constructs them or their plugin opts into boot. `destroy` removes the scope's listeners and destroys only the components that scope created. See the [boot factory proofs](../tests/src/browser/factories.test.ts), the [boot and registry proofs](../tests/src/browser/Veneer.test.ts), and the [browser composition proofs](../tests/src/browser/integration.test.ts).

The `Veneer` class implements the scope. `Veneer.resolve(root, plugins)` returns a live scope or creates one, while a second constructor on a live root throws `VENEER_ROOT`. The `VeneerRegistry` constructor with a document shares document storage without boot or listeners. The registry exposes `component`, `context`, and `settle`. Each component receives a `ComponentContext` for its own kind and registers through its readonly `own` function. Admission first applies the plugin guard and throws `REGISTRY_COMPONENT` for a rejected component. A plugin name is a document-wide family identity: a same-named replacement whose component meets a live incumbent on its host gets `REGISTRY_CONFLICT`. A retained scope context refuses ownership after destruction with `VENEER_DESTROYED`; a plain registry context remains usable by factories. Settlement through a scope registry uses that guarded context, refuses after scope destruction, and records constructed components for scope teardown, including failed boot. The component carries no plugin record. Plugin factories in `plugins.ts` construct values through `buildPlugin`, which binds construction, routes, boot, and clearing to typed contexts. The scope routes exactly its supplied list. A later same-named plugin replaces the earlier entry in its original position. Capture routes run in list order, followed by bubble-phase clearing in list order. Selector matching and trigger ownership checks run inside each route's failure boundary. Each route and clear failure is reported through the document realm's `reportError`, and the remaining handlers continue. A nested scope's list is its subtree's whole data API: an absent family is inert there, including dropdown clearing and modal toggles. Each host boot failure is reported through the document realm's `reportError`, and initialization continues with the remaining hosts and plugins. Boot selector matching runs inside each plugin's failure boundary: a selector failure is reported through the document realm's `reportError`, and initialization continues with the next plugin. The scope stays live and routes later interactions even when every host boot fails. Routes resolve hosts, apply their gate, evaluate click prevention, apply `restricted`, and construct or reach each host. An explicit prevention predicate replaces the anchor-or-area fallback; `restricted: true` skips disabled triggers after prevention. Scope cancellation stops the remaining work after consumer callbacks. See `refuses foreign components and null before reading them` in the [registry proofs](../tests/src/browser/VeneerRegistry.test.ts); `contains a failed boot and preserves its conflict, deferred=%s`, `refuses a retained dead context before writes and leaves plain factories usable`, `pins the nested plugin list as the whole subtree data API`, `isolates selector failures from later routes: %s`, `isolates boot selector failures from later plugins: %s`, `owns settled components and refuses retained registries after destroy: %s`, and `retains settled components and routes when every boot fails: deferred=%s` in the [boot and registry proofs](../tests/src/browser/Veneer.test.ts); and `pins an explicit false predicate over the anchor fallback and invokes it only for clicks` and `pins unrestricted disabled triggers, restricted=%s` in the [plugin helper proofs](../tests/src/browser/helpers.test.ts).

Create or reach a component with its plugin's factory: `createBootstrapAlert`, `createBootstrapButton`, `createBootstrapCarousel`, `createBootstrapCollapse`, `createBootstrapDropdown`, `createBootstrapModal`, `createBootstrapOffcanvas`, `createBootstrapPopover`, `createBootstrapScrollspy`, `createBootstrapTab`, `createBootstrapToast`, or `createBootstrapTooltip`. A factory takes Bootstrap's host element and typed options and returns the host's live component. The registry belongs to the document and is keyed by host element and plugin, so one element can host several plugins, and the data API and the factories share each entry: a factory called on a host that a click already initialized returns the component that click created. `VeneerRegistryInterface.settle` settles each factory call against that entry. Ownership follows the creator: a scope destroys the components its data API or boot created, while a factory-created component lives until its own `destroy` call. A subtree scope that opens a body-level modal owns that modal and destroys it with the subtree scope, even though the modal is outside its root. On a shared host, markup keys configure every family that reads them; typed options configure one family. A call whose options are omitted or empty returns the existing component. A call with options replaces a component the boot or the data API built from markup alone: it destroys that component and builds one from the options. A later call returns the configured component and ignores its options. Each family proof pins this rule in its `replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime` case, and the `settles retained, configured, replaced, and destroyed lifetimes` case pins settlement; see the [registry proofs](../tests/src/browser/VeneerRegistry.test.ts).

The `BootstrapTip<P>` class implements `BootstrapTipInterface<P>`. Its profile selects the options and writable content in `BootstrapTipProfileMap`: `BootstrapTooltipInterface` extends `BootstrapTipInterface<'tooltip'>`, and `BootstrapPopoverInterface` extends `BootstrapTipInterface<'popover'>`. Their factories return these narrow interfaces, and each plugin guard accepts only its own profile. A delegated child retains its parent's profile and belongs to its delegator's creator. The child receives the parent's non-default leaves, any offset supplied through markup or options even when it equals the profile default, its resolved container and delay, no selector, no trigger listeners, and no hooks. Child markup supplies the other leaves; a parent hook receives each bubbling child event once. The profile contract cases prove the factory types, guards, registry separation, and independent disposal on one host; see the [tip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts).

A shared host keeps tooltip and popover lifetimes independent. Each profile drives its own panel, events, hooks, and enabled state. Each tip adds its panel ID to the host's description token list and removes only that ID on hide completion or destroy, including when a delayed re-show retains the hidden panel. A refused or throwing renderer also removes the previous panel's ID. Author tokens and the other panel survive. Each placement adds and removes its own anchor name. The native title returns after the last live tip is destroyed. A factory replacement and a scope's teardown affect only the profile they own. Bootstrap refuses a second profile on the host, so this behavior follows Veneer's shared-host contract under the `registry-plugins:tips` departure.

A delegator configures only children that no scope or factory has constructed. For container delegation, compose the document scope with `createBootstrapPlugins()`, then create the delegators through the tip factories. To initialize existing tip hosts at scope boot instead, pass `{ plugins: [...createBootstrapPlugins(), createBootstrapTooltipPlugin({ boot: true }), createBootstrapPopoverPlugin({ boot: true })] }`. Later same-named entries replace their earlier entries in place. Reserve a delegated subtree with its own scope before an ancestor with opted-in tip boot initializes children. A host inserted after boot, or a host whose component was destroyed, stays inert until a factory constructs its profile. See `reserves a delegated subtree before document boot` in the [tip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts).

A tip shows only when its configured title (or original native title), or its configured body for a popover, has content. A `write` call replaces the map used by subsequent renders without changing that gate. The first render takes the map whole; later renders merge it into the last rendered map. An omitted slot keeps the template's own content on the first render (empty in the default template) and its last rendered content afterward. See `gates configured content before rendering: $name`, `merges previously rendered slots on a partial write`, and `keeps omitted first-render content from the template: custom=%s` in the [tip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts).

A tip hides with its closest modal only. For an interactive tip inside a modal or offcanvas focus trap, set `container` to an element inside that trap so the tip's controls can receive focus. Factory ownership does not protect a tip from its container becoming hidden: scope teardown hides an owned modal without a hide event, so a factory tip can retain its panel and description ID. Destroy the tips inside a container before destroying the scope that owns it; the `pins factory tip teardown before its container scope: %s` case in the [tip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts) pins the teardown limit and that order.

Every component carries the `ComponentInterface` members `element`, `destroyed`, and `destroy`. The alert, collapse, modal, offcanvas panel, toast, tooltip, and popover add `visible` and `phase`, a `VisibilityPhase` of `hidden`, `showing`, `shown`, or `hiding`; the dropdown adds `visible`, `menu`, `placement`, and `dismiss(event)`; `menu` is undefined when construction found no menu, and `show` then throws `VeneerError` with code `DROPDOWN_MENU`; the tooltip and popover add `enabled`, `panel`, and `placement`; the button adds `active`; the tab adds `active` and `panel`; the carousel adds `index`, `cycling`, and `sliding`; and the scrollspy adds `current`, its active link. `placement` reports the resolved `FloatingPlacement`. The methods share one vocabulary, which the Methods section lists per interface: `show`, `hide`, and `toggle`; `close` on the alert; `next`, `previous`, `select`, `start`, `pause`, and `resume` on the carousel; `update` to recompute placement or a modal's overflow compensation; `write` to store a tip's render map; `enable` and `disable` on a tip; and `refresh` on the scrollspy. `destroy` aborts pending work, releases what the component owns, and dispatches no event; afterward, the getters stay readable and the mutating methods do nothing.

Pass hooks in the `on` option. The factory binds each hook to its wire event through `bindEventMap` and unbinds it on `destroy`. The per-family event constants, including `BOOTSTRAP_MODAL_EVENTS` and profile-keyed `BOOTSTRAP_TIP_EVENTS`, map each one-word hook to Bootstrap's event name: `show`, `open` for `shown`, `hide`, `close` for `hidden`, `insert` for `inserted`, and `prevent` for `hidePrevented`; the alert's `close` and `remove` for `closed`; the carousel's `slide` and `change` for `slid`; and the scrollspy's `activate`. Each event is a `ComponentEvent`, a bubbling `CustomEvent` dispatched from the element Bootstrap dispatches it from, with a typed `detail` beside the legacy own properties Bootstrap copies onto its events (`relatedTarget`, `clickEvent`, `direction`, `from`, and `to`), so a listener written for Bootstrap reads the event unchanged. Every `.bs.` event is cancelable, as Bootstrap's are, and `preventDefault` stops work only where Bootstrap gates on it, so a `show` or `hide` hook vetoes the change as a Bootstrap listener does. The button dispatches `toggle.vn.button` after its synchronous pressed-state write, because Bootstrap's button emits no event; its `ToggleDetail` carries the written state, and cancelling the event leaves the write in place.

The options records group Bootstrap's config keys under one-word keys. `dismiss` holds `backdrop` and `escape` on a modal or an offcanvas panel, `inside` and `outside` on a dropdown, and `automatic` and `delay` on a toast; the tips group `position`, `trigger`, `delay`, `content`, and `sanitize`; the carousel groups `autoplay`; and the scrollspy groups `intersection` and `scroll`. Bootstrap's markup input comes first: `parseInput` parses `data-bs-config` and then individual `data-bs-*` attributes in Bootstrap's merge order. `parseTipInput` reads no `data-bs-config` and strips sanitizer settings. Each constructor parses markup and resolves its options once. Entity factories pass typed options; plugin construction passes `{ toggle: false }` for collapse and no explicit options for other families. The option projections, `resolveModalOptions` and its siblings, then lay the typed options over Bootstrap's defaults and the markup leaves; an omitted leaf keeps the earlier value. A mistyped markup leaf resolves to its default where Bootstrap throws a `TypeError`. A function-valued input resolves to the default leaf and a Popper callback is omitted, because both are JavaScript API that markup cannot carry; the typed `sanitize.transform` and `on` callbacks stay supported. `data-bs-popper-config` carries the serializable Popper subset that `PopperInput` describes. An explicit `sanitize.transform` replaces the built-in sanitizer, which applies Bootstrap's tag, attribute, and URI rules through `sanitizeMarkup`.

The plugin families share these mechanics. `awaitTransition` waits on the element's own CSS transitions from `getAnimations()`, ignores descendant transitions, and resolves when the first own transition finishes, on cancellation, at its bound of the first computed duration plus delay plus 5 ms, or on abort; it waits for that padded bound when the element runs no transition (Bootstrap's sheet removes transitions under reduced motion), has no reduced-motion branch, and it dispatches no synthetic `transitionend`. When your own code awaits it, check your abort signal before the next write, because an aborted wait still resolves. `BootstrapBackdrop` owns a backdrop node and its transitions. `BootstrapTrap` owns the document's focus wrapping exclusively: the last activation replaces the previous trap, release affects only that owner, and closing the last trap restores no earlier trap. `VeneerHold` counts owners of individual attributes, class tokens, and inline properties; the first acquisition records the value and the final release restores it. `BootstrapLock` owns a `VeneerHold` and retains only scrollbar measurements, compensation targets, and participating locks. Joining locks acquire the recorded footprint without measuring or writing. The tip title follows the last-tip rule and reads the live `data-bs-original-title` on restoration. The `aria-describedby` and `anchor-name` lists keep per-owner tokens. The sheet owns overlay stacking; the engine adds no overlay stack. `BootstrapModal` removes `body.modal-open` on close, while destroy removes it only when no shown modal remains. `renderTip(document,options)` returns a detached tip root with sanitized template and content, moves element content under HTML mode, reads it as text otherwise, and removes falsy slots. `BootstrapTip` supplies the tooltip and popover profiles. See the [input and transition proofs](../tests/src/browser/helpers.test.ts), [backdrop proofs](../tests/src/browser/bootstrap/BootstrapBackdrop.test.ts), [focus trap proofs](../tests/src/browser/bootstrap/BootstrapTrap.test.ts), [scroll-lock proofs](../tests/src/browser/bootstrap/BootstrapLock.test.ts), and [template proofs](../tests/src/browser/helpers.test.ts).

The browser entry requires Chromium 153 or later, the floor that the user's ruling of 2026-10-06 on decision D-10 sets. It requires CSS anchor positioning, `Array.prototype.findLast`, event listeners bound to an `AbortSignal`, Invoker Commands, `Element.moveBefore`, and `Promise.withResolvers`. The copy button, fullscreen toggle, and keep-screen-on toggle resolve each button's host through the Invoker Commands `commandForElement` property, and the table column sort relocates its rows through `moveBefore`. The caller's `@orkestrel/form` document calls `Promise.withResolvers` when it is constructed. The engine carries no fallback for these readers. The sortable list reads `commandForElement` and calls `moveBefore` only when the platform provides each, with the fallbacks that § Sortable list states. Supported browsers provide `PointerEvent` and `scrollTo`; the engine omits the touch-event swipe branch and Bootstrap's `scrollTop` fallback for smooth scrolling.

Run one copy of the browser entry per document. Independent entry copies do not share registries, holds, or traps. Placement names avoid the names inline `anchor-name` declarations carry, in any property spelling, and read a computed style only for an inline declaration that uses a substitution function such as `var()`, so a name that only a stylesheet declares is not reserved. `VeneerRegistry.settle` writes a single tip's title back when it destroys that tip and migrates the title again when it constructs the replacement; the final state equals Bootstrap. See `avoids document anchor names allocated by another entry copy`, `reserves inline anchor names without scanning stylesheet names`, `reserves an inline anchor name supplied through a custom property`, and `reserves an inline anchor with CSS property spelling: %s` in the [placement proofs](../tests/src/browser/bootstrap/BootstrapPlacement.test.ts) and `restores and migrates a single replacement tip title with Bootstrap final state` in the [browser composition proofs](../tests/src/browser/integration.test.ts).

`BootstrapPlacement` replaces Popper for the dropdown's dynamic menu, the tooltip, and the popover, and positions in the ordinary layer without a `popover` attribute. An inline `anchor-name` hides a stylesheet `anchor-name` on the same element. Chromium resolves both names in a comma-separated list: the `anchors a dropdown and tooltip through both comma-separated names` proof measures a 100 × 40 px anchor at (120, 180), an 80 × 30 px menu at (120, 220), and a 60 × 20 px tooltip at (140, 160); removing either name unanchors only its panel. It pairs a unique `anchor-name` with `position-anchor`, maps the requested placement to a logical `position-area`, compiles same-axis fallbacks to `position-try-fallbacks` keywords, and writes the offset as a margin. A perpendicular keyword fallback swaps a 120 × 80 px box to 80 × 120 px, as the `measures the perpendicular keyword dimension swap warrant for constructed rules` case measures, so a perpendicular fallback compiles to a named rule in a constructed stylesheet that keeps the box's dimensions. After layout, `BootstrapPlacement` reads the resolved side back, writes it to `data-popper-placement`, positions the arrow at an edge-clamped anchor-relative coordinate, and runs a bounded correction for the boundary, tether, and clipping shifts that anchor positioning does not supply. `update` requests one correction after the next frame; captured scroll, resize, and observed size changes request it as well, and a scroll burst rewrites no unchanged placement. `destroy` restores the inline declarations and the placement attribute it replaced, cancels a correction task pending after its requested frame, and leaves the placement idle. `BootstrapPlacement` positions every panel it anchors with `position: fixed`, which departs from Bootstrap under a clipping ancestor. After the toggle scrolls out of a plain `overflow: auto` scroller's box, the dropdown menu's center stays hit-testable where Bootstrap's menu is clipped, and a clipping ancestor with a `transform` value clips both menus, as the `measures the fixed dropdown menu escaping a plain scroller clip that clips the Bootstrap menu, with both clipped under a transformed ancestor` case measures. The static dropdown path, `display: 'static'` or a menu in a `.navbar`, keeps `data-bs-popper="static"` and the sheet's positioning. The population cases measure every floating and arrow box within 1 px of Popper's under Bootstrap 5.3.8, across dropdown parents and alignments in both directions, tooltip and popover sides and edges, and scroll, resize, and transform motion; see the [placement proofs](../tests/src/browser/bootstrap/BootstrapPlacement.test.ts) and the [placement helper proofs](../tests/src/browser/helpers.test.ts).

Every family proof runs Bootstrap 5.3.8's own engine as the oracle. `bootstrap.bundle.js` loads with Bootstrap's sheet and the fixture markup in a same-origin child frame, so its document listeners and registry never see the test document, and the engine runs on identical markup in the test document. One scenario drives both through the same steps: clicks, keys, focus, hover, Tab traversal, scroll, resize, and method calls. At each checkpoint the recorder drains pending mutations and records every class and attribute write with its before and after values, every added and removed node with its parent, each element's tag, classes, attributes, and scroll position, the settled focus, and each event in the fixed `ORACLE_EVENTS` list in `tests/setupBrowser.ts` with its host, `cancelable`, `defaultPrevented`, and legacy payload. A generated ID compares by the relationship that references it, and a style attribute compares by property. That fixed event list bounds the instrument. The floating cases add rendered boxes. The tooltip and popover proofs compare placement through the placement departure rows rather than style readings. The harness proves the comparison with Bootstrap against a second Bootstrap frame, and an extra transient class write, a dropped event, an orphan row, and a row with a wrong value each fail it; see the [oracle harness proofs](../tests/setupBrowser.test.ts). The browser composition proofs then drive every plugin on one page through one document scope without an oracle. The browser proofs run in Chromium 153.0.8010.12 through Playwright 1.63.0.

The alert proofs compare data API dismissal with and without fade, programmatic close, a prevented close, a delegated anchor dismissing its `href` target, reduced motion, and destruction during close. Reduced motion is emulated with a `transition: none` rule on the alert. The delegated-anchor case names its completion host by selector, so the recorder keeps the completion listener after the alert leaves the document. The alert's error and synthetic-transition counts are supplemental readings from native event recorders, compared through the same departure matcher. The button proofs compare button, nested child, anchor, repeated, and method toggles, each against the `button-toggle` rows for its host tag; a missing event observation and an emitted event field whose value is absent remain distinct transcript entries. The toast proofs compare show and hide with and without animation, automatic dismissal after a 30 ms delay, the hover and focus pauses, repeated show, a prevented hide, data API dismissal, and disposal during a scheduled hide. See the [alert proofs](../tests/src/browser/bootstrap/BootstrapAlert.test.ts), [button proofs](../tests/src/browser/bootstrap/BootstrapButton.test.ts), and [toast proofs](../tests/src/browser/bootstrap/BootstrapToast.test.ts).

The collapse proofs compare creation with `toggle: false`, nested accordion selection with and without a vetoed sibling hide, a prevented show through the data API, two clicks before the transition completes, and destruction during a pending expansion; a planted transient dimension write fails the comparison even when the final state agrees. The tab proofs compare tab, pill, and list toggles with disabled anchors and `AREA` default prevention, construction with absent roles, disabled neighbours with wrapped arrow, Home, and End keys, dropdown tab coupling in both directions, each veto on its dispatch host, boot initialization of an active toggle without selection events, fading panes, and destruction before a fading pane completes. See the [collapse proofs](../tests/src/browser/bootstrap/BootstrapCollapse.test.ts) and [tab proofs](../tests/src/browser/bootstrap/BootstrapTab.test.ts).

The modal proofs compare show and hide through the data API and methods, disabled focus, a static backdrop, a refused Escape, a drag out of the dialog, overflow compensation through `update`, each veto, `transition: none`, overlapping modals, a saved body overflow, fixed and sticky content, destruction while opening, and the focus trap. The offcanvas proofs compare the data API, methods, scrolling with and without a backdrop, the lock without a backdrop, a static backdrop, Escape and a refused Escape, a backdrop click, each veto, overlapping panels, a responsive panel crossing its breakpoint, a panel open at load, `transition: none`, and destruction while closing. The overlay transcript cases use a `transition: none` rule on both realms. The backdrop focus proof emulates the reduced-motion preference and presses the backdrop through Chrome DevTools Protocol in each realm; focus stays on the opener after the press completes. The load-open case delivers Bootstrap's `load` event after installing the recorder and boots the engine on identical `.offcanvas.show` markup. The recorder reads focus after the step runner drains its checkpoint. Scrollbar compensation uses the width each realm measures, and the lock proofs log that width as the `scrollbar-compensation` measurement. The `modal:overlap` rows expand the shared-lock departure into ordered transcript readings: the shared lock skips repeated overflow and padding saves and retains compensation until the final owner closes. The padded waits preserve Bootstrap's hide and show write order; the skipped saves shift the transcript indices. See the [modal proofs](../tests/src/browser/bootstrap/BootstrapModal.test.ts) and [offcanvas proofs](../tests/src/browser/bootstrap/BootstrapOffcanvas.test.ts).

The dropdown proofs compare dynamic writes for every parent and alignment at both widths, the offset, boundary, reference, and flip inputs through the data API, and static interactions under each `autoClose` mode, forms, Tab, menu keys, the navbar, a disabled toggle, each veto, and destruction; a scoped dropdown also closes on a document click outside its boot root. The tooltip proofs compare hover, focus, simultaneous hover and focus, click, manual, and delegated triggers, a cancelled delay, re-entry, title restoration, an empty trigger, sanitized HTML content, a `sanitize.transform` replacement against Bootstrap's `sanitizeFn`, a container, a modal, a detached trigger, the show, hide, and insert vetoes, reduced motion, a missing title, and `display: none`, with manual insertion and its generated relationships. The popover proofs compare an absent header, an absent body, both, empty, text, and HTML content, the default click trigger, custom triggers, `write`, flip, destruction, and each veto. See the [dropdown proofs](../tests/src/browser/bootstrap/BootstrapDropdown.test.ts), [tooltip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts), [popover proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts), and [shared tip proofs](../tests/src/browser/bootstrap/BootstrapTip.test.ts).

The carousel proofs compare controls, methods, queued selection, keyboard direction, wrapping, cycling, interaction pauses, load-time ride initialization, and teardown against Bootstrap. CDP (the Chrome DevTools Protocol) touch emulation enables pointer gestures in both realms, and CDP emulates `prefers-reduced-motion: reduce` for the reduced-motion case. The timer and queued-selection cases use `transition: none` in both realms so that no transition deadline competes. The hidden-document case sets an own `document.hidden` value on both documents through CDP `Runtime.evaluate` and removes it afterward; the case proves the visibility gate, not the operating system's background scheduling. `pause` clears the interval and lets a slide in flight finish its transition; Bootstrap's synthetic host event reaches no item listener, so both realms finish the slide the same way, and the swipe and hover case checkpoints both realms mid-slide. `destroy` restores the first owned class and attribute values and aborts pending completion, where Bootstrap leaves its pending callback live. See the [carousel proofs](../tests/src/browser/bootstrap/BootstrapCarousel.test.ts) and the [gesture proofs](../tests/src/browser/bootstrap/BootstrapSwipe.test.ts).

The scrollspy keeps Bootstrap's intersection algorithm for scroll direction, its `active` writes on links and their parents, and its activation events. The observer uses the element as its root when the element's computed overflow is not `visible`, and the viewport otherwise. `refresh` rereads the eligible links and visible sections; `destroy` disconnects the observer and removes the smooth-scroll listeners; `current` reads the active link. The `edges` option, a Veneer addition with no Bootstrap key and no markup input, makes the spy mark the first link while the scroll position is at the start and the last link while it is at the end, each only while its section is in view. The observer's band can hold no section at either edge: the first section can start below it at rest, and the last section can be too short to reach it at the page end. A scroll listener on the root reads the edge, the link the band last chose stays recorded beneath it, and a position that leaves the edge hands the mark back to that link; without `edges` the spy matches Bootstrap. The `marks the first link at the start and the last link at the end where the band holds neither, and hands back to the band between them, beside a spy without edges` and `marks an edge link only while its section is in view, and stops reading edges after destroy` cases read it. The oracle cases compare element and viewport scrolling in both directions, encoded hashes, hidden and disabled sections, nested navigation, list groups, dropdowns, observer options, smooth clicks, refresh, load initialization, and disposal; see the [section observation proofs](../tests/src/browser/bootstrap/BootstrapScrollspy.test.ts).

Delegated interactions carry an `Element` trigger; each component host stays an `HTMLElement`. Overlay methods accept an `Element` related target, carried by `RelatedDetail.related` and `ComponentEvent.relatedTarget`; the legacy member also admits `null` where Bootstrap supplies it. Focus restoration acts on visible HTML triggers.

### Overlay focus and readable hints

Pass `returnFocus: true` to Modal, Offcanvas, or Dropdown to return focus after a close.
Dropdown applies this option only to item-click dismissal. The shared `returnFocus` helper
acts only while focus is on the body or inside the closed surface. A deliberate focus move
outside that surface wins. Pass `{ returnFocus: { fallback: [nextRow, createButton] } }` to try
connected, visible, enabled targets in order when the opener is unavailable. Unfocusable
targets, disabled fieldsets, and inert regions are skipped. The `returning` getter on Modal
and Offcanvas tells the data API to leave focus return to the component. A canceled hide
and destruction return no focus.

Markup can opt in with `data-bs-return-focus="true"`, or with
`data-bs-config='{"returnFocus":{"fallback":["#next-row","#create"]}}'`. Fallback selectors
resolve in the host document at construction. Typed options override markup.

Modal and Offcanvas preserve an authored role, including `alertdialog`, through opening,
closing, and destruction. When initial focus is enabled, the trap selects the first visible,
enabled `[autofocus]` descendant. Without authored role or autofocus, Bootstrap's default
transcripts stay unchanged. The `records opted-in focus and authored dialog departures` cases
in the Modal and Offcanvas proofs consume the corresponding departure rows.

Tooltip and Popover accept `persistent: true`, also written `data-bs-persistent="true"`.
Escape dismisses an open tip without moving focus. The panel stays open while the pointer
is over it; leaving both trigger and panel starts the configured hide delay, with a minimum
100 ms allowance for pointer travel. Focus and click triggers continue to hold the tip open
until their own exit or Escape. Delegated tips inherit this option. The default remains
Bootstrap's behavior. The `records persistent tip departures for %s` cases compare both profiles.

The Overlay focus reference section demonstrates a menu opener that disappears, an
`alertdialog` confirmation preview whose Keep draft button has `autofocus`, and a hoverable hint.
Its `returns confirmation focus to a fallback and holds an escapable hint` journey places
`overlay-focus-confirmation` and `overlay-focus-hint`.

### Grouped dropdown sections

Use a Collapse toggle inside a menu with `data-bs-auto-close="outside"`; no grouped-menu
option is required. Hidden group items stay outside arrow navigation. During a Collapse
transition, navigation follows Bootstrap's visibility reading. Placement observes menu
growth and corrects its position. The `matches grouped collapse navigation and growth inside
a scrollable modal body` case proves these paths and hit-tests the expanded Veneer menu.
The existing fixed-position departure still applies to clipping ancestors.

```text
<div class="dropdown">
	<button
		type="button"
		class="btn btn-outline-secondary dropdown-toggle"
		data-bs-toggle="dropdown"
		data-bs-auto-close="outside"
		aria-expanded="false"
	>
		Projects
	</button>
	<div class="dropdown-menu">
		<button
			type="button"
			class="dropdown-item"
			data-bs-toggle="collapse"
			data-bs-target="#project-actions"
			aria-controls="project-actions"
			aria-expanded="false"
		>
			Saved projects
		</button>
		<div class="collapse" id="project-actions">
			<button type="button" class="dropdown-item">Archive project</button>
			<button type="button" class="dropdown-item">Duplicate project</button>
		</div>
		<button type="button" class="dropdown-item">Settings</button>
	</div>
</div>
```

The `matches nested Escape inside a %s` cases compare Dropdown inside Modal and Offcanvas:
Escape closes the menu and focuses its toggle; the next Escape closes the containing overlay.

### Hold

Create one `VeneerHold` per owner. Acquire the whole known restoration footprint before its first write, including an absent-only write, and acquire again before a later write reaches another slot. The `attributes`, `classes`, and `styles` groups each expose `acquire(element,name)`. Acquisition changes no DOM value. `release()` drops that owner's slots in acquisition order and restores only a slot with no remaining owner. Repeated acquisition and release are idempotent, and acquisition after release records again. An HTML element's attribute names share a slot regardless of ASCII case when its document's `contentType` is `text/html`; other namespaces and content types retain case. `BootstrapSwipe` acquires its `pointer-event` class through a `VeneerHold`, so the class remains while another owner lives and an author-supplied class survives release. Class restoration preserves other tokens; style restoration preserves other properties and restores priority. Collapse, Tab, and Carousel use this engine for teardown. Tab's dropdown coupling leaves Bootstrap's live writes on the dropdown toggle, menu, and outer item.

Placement keeps its own snapshots because it reads its original width during layout. List slots and the tip's live-title restoration remain outside Hold. See the [counted-slot proofs](../tests/src/browser/VeneerHold.test.ts) and `retains a shared pointer class until the last owner: author=%s` in the [gesture proofs](../tests/src/browser/bootstrap/BootstrapSwipe.test.ts).

### Boot a Bootstrap page

Choose the Bootstrap collection explicitly. Its tooltip and popover hosts wait for a factory call.

```ts
import { createVeneer, createBootstrapPlugins } from '@orkestrel/veneer/browser'

const veneer = createVeneer(document, { plugins: createBootstrapPlugins() })
veneer.destroy()
```

### Compose browser plugins

Compose individual plugins or replace one entry in the Bootstrap collection. The replacement retains the button's toggle and emits a page-owned notification.

```ts
import {
	BootstrapButton,
	buildPlugin,
	createBootstrapPlugins,
	createBootstrapButtonPlugin,
	createVeneer,
	createBootstrapModalPlugin,
} from '@orkestrel/veneer/browser'

const root = document.createElement('section')
const selected = createVeneer(root, {
	plugins: [createBootstrapButtonPlugin(), createBootstrapModalPlugin()],
})
selected.destroy()
const replacement = buildPlugin({
	name: 'button',
	is: createBootstrapButtonPlugin().is,
	create: (element, context) => new BootstrapButton(element, context),
	routes: [
		{
			event: 'click',
			selector: '[data-bs-toggle="button"]',
			prevent: () => true,
			execute: (component) => {
				component.toggle()
				component.element.dispatchEvent(new Event('selection-change'))
			},
		},
	],
})
const veneer = createVeneer(root, { plugins: [...createBootstrapPlugins(), replacement] })
veneer.destroy()
```

The browser factory proofs execute this composition and verify that a click reaches the replacement once.

The `PluginInput.create(element, context, registry)` callback receives the exact registry that
started construction. Use `context` for the component's own kind and `registry.context(plugin)`
for a collaborator's kind. A callback that needs only `element` and `context` can omit the
registry parameter. The plugin helper proofs verify registry identity and cross-kind construction.

Custom plugin factories return `PluginInterface` parameterized by the engine's public interface.
For example, `createVeneerConfirmPlugin()` returns `PluginInterface<VeneerConfirmInterface>`,
and the `VeneerConfirm` constructor receives `ComponentContext<VeneerConfirmInterface>`. Registry lookup,
construction, and registration retain that interface type. Registration still checks the engine's
class identity. See the [plugin type proofs](../tests/src/browser/plugins.test.ts).

Palette, Table, and Toaster construct Modal, Collapse, and Toast collaborators through that
registry. A scope tracks the collaborators its composites create. Parent destruction, a detail row leaving the expansion,
and toast dismissal release owned children early; scope destruction skips children
already destroyed and continues after a component throws. Palette and Table leave borrowed
collaborators alive, and Toaster skips an existing Toast controller. Standalone factories keep
caller ownership. An explicit factory call that replaces a scope-created component owns the
replacement, while an empty call retains the incumbent's creator. See the
[scope proofs](../tests/src/browser/Veneer.test.ts),
[factory proofs](../tests/src/browser/factories.test.ts),
[Palette proofs](../tests/src/browser/VeneerPalette.test.ts),
[Table proofs](../tests/src/browser/VeneerTable.test.ts), and
[Toaster proofs](../tests/src/browser/VeneerToaster.test.ts).

A registry refuses a component whose host belongs to another document before registration.
This document boundary leaves same-document overlay hosts outside a subtree root available.
Releasing an instance removes scope ownership and only that instance's registry entry, so a
replacement keeps its identity. See the [registry proofs](../tests/src/browser/VeneerRegistry.test.ts).

### Engine departures

Restricted engine routes and command routes include `aria-disabled="true"` in their disabled
reading. Ordinary application listeners still receive clicks and native commands. Direct component
methods and unrestricted Bootstrap routes retain their own contracts; the engine installs no
scope-wide click guard.

The following table records deliberate differences between Bootstrap’s JavaScript and the engine on identical markup through the data API and the component behavior that markup configures; factory contracts, teardown method refusals, and `VeneerError` messages remain in the browser entry prose. Read a row as: in the case the Scenario cell names, at the reading the Path cell names, Bootstrap records the Bootstrap value and the engine records the Engine value, for the reason given, as the case in the Proof cell consumes through `compareTranscripts`. The Proof cell names the test file and the consuming case title; a parameterized title names its literal prefix before the parameter. Each family proof checks that every row names a case that successfully consumed it. A family row names the checkpoint label its proof records. A label from the step runner joins the plugin, the case, the step number, and the step action, so `modal:overlap:2:click` is the overlap case's second step, a click. The Path cell joins an element path from the observed root `$` and a property after `::`, and `<absent>` marks a reading that one side does not record; `<unset>` marks a recorded reading with no value, and `<none>` marks a recorded node reference with no node. A family row can also carry a supplemental reading from a native recorder, such as `$::errors` under `alert-destroy`, which the proof compares through the same matcher. A shared-mechanics row, such as `mistyped-input` or `anchor-placement`, names its subject and reading. Its Proof case consumes a supplemental comparison using the oracle's reading, or a source reading cited in Reason when the oracle exposes no reading.

| Scenario                                  | Path                                                       | Bootstrap                                                                                                                                                                                                                                                                                                                                                                 | Engine                                                                                                               | Reason                                                                                                                                                                                                          | Proof                                                                                                                         |
| ----------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| helpers:aria-disabled                     | $::retained                                                | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | An aria-disabled dismiss trigger leaves its alert intact; application click listeners still run.                                                                                                                | helpers.test.ts: records the aria-disabled restricted-route departure from Bootstrap                                          |
| tab:orphan                                | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | A missing tablist is treated as an unavailable selection.                                                                                                                                                       | bootstrap/BootstrapTab.test.ts: refuses activation for the orphan toggle                                                      |
| tab:selector                              | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | An invalid pane selector cannot identify a pane, so the engine refuses selection without reporting an error.                                                                                                    | bootstrap/BootstrapTab.test.ts: refuses activation for the selector toggle                                                    |
| toast:overlay-dismiss                     | $::visible                                                 | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | With dismiss.overlay enabled, a document show.bs.modal or show.bs.offcanvas event hides the toast. The default retains Bootstrap behavior.                                                                      | bootstrap/BootstrapToast.test.ts: hides on document overlay show only when opted in and releases the listener                 |
| toast:orphan-dismiss                      | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | A dismiss trigger without a toast host resolves no component, so the engine ignores the click without reporting an exception.                                                                                   | bootstrap/BootstrapToast.test.ts: records orphan dismiss errors against Bootstrap                                             |
| offcanvas:instance-less                   | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | An unregistered shown panel does not block the target toggle.                                                                                                                                                   | bootstrap/BootstrapOffcanvas.test.ts: records a toggle beside an instance-less shown panel                                    |
| offcanvas:instance-less                   | $::events                                                  | []                                                                                                                                                                                                                                                                                                                                                                        | ["show.bs.offcanvas","shown.bs.offcanvas"]                                                                           | An unregistered shown panel does not block the target toggle.                                                                                                                                                   | bootstrap/BootstrapOffcanvas.test.ts: records a toggle beside an instance-less shown panel                                    |
| helpers:dismiss-href                      | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | An invalid dismiss selector keeps the host without reporting a selector exception.                                                                                                                              | helpers.test.ts: keeps the alert for an invalid dismiss                                                                       |
| helpers:dismiss-target                    | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | An invalid dismiss selector keeps the host without reporting a selector exception.                                                                                                                              | helpers.test.ts: keeps the alert for an invalid dismiss                                                                       |
| helpers:collapse-trigger                  | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:collapse-trigger                  | $::constructed                                             | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:collapse-trigger                  | panel::shown                                               | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:collapse-parent                   | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:collapse-parent                   | $::constructed                                             | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:collapse-parent                   | panel::shown                                               | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Invalid selectors resolve no element, so collapse construction and toggling remain available.                                                                                                                   | helpers.test.ts: records invalid collapse selector                                                                            |
| helpers:transition-cancel                 | $::completion                                              | Padded bound                                                                                                                                                                                                                                                                                                                                                              | Cancellation                                                                                                         | A cancelled native transition settles its finished promise before the computed timeout.                                                                                                                         | helpers.test.ts: compares first transition completion with cancellation=                                                      |
| modal:backdrop-reentry                    | $::events                                                  | ["show","shown","hide","show","hidden","shown"]                                                                                                                                                                                                                                                                                                                           | ["show","shown","hide","hidden"]                                                                                     | Refusing a show until close completes prevents the earlier backdrop callback from releasing the reopened modal’s document lock.                                                                                 | bootstrap/BootstrapModal.test.ts: records refusal to show during backdrop fade-out                                            |
| tip-description:live:hide                 | host::description                                          | <unset>                                                                                                                                                                                                                                                                                                                                                                   | page                                                                                                                 | Hide removes only the panel token from the live list, retaining a page token added while shown.                                                                                                                 | bootstrap/BootstrapTip.test.ts: preserves live page description edits through hide and destroy                                |
| tip-description:live:destroy              | host::description                                          | @panel page                                                                                                                                                                                                                                                                                                                                                               | page                                                                                                                 | Destroy removes only its panel token from the live list; an author token removed while shown stays absent.                                                                                                      | bootstrap/BootstrapTip.test.ts: preserves live page description edits through hide and destroy                                |
| anchor-stylesheet                         | reference::anchor                                          | --author-sheet                                                                                                                                                                                                                                                                                                                                                            | none                                                                                                                 | While the panel shows, an author element anchored to the stylesheet name loses its anchor.                                                                                                                      | bootstrap/BootstrapPlacement.test.ts: measures stylesheet anchor masking through placement release                            |
| anchor-stylesheet                         | follower::position                                         | 120,220                                                                                                                                                                                                                                                                                                                                                                   | 5,5                                                                                                                  | While the panel shows, an author element anchored to the stylesheet name loses its anchor.                                                                                                                      | bootstrap/BootstrapPlacement.test.ts: measures stylesheet anchor masking through placement release                            |
| touch-ownership                           | host::1                                                    | 1                                                                                                                                                                                                                                                                                                                                                                         | 2                                                                                                                    | Each lifetime owns its touch workaround, so overlap retains both listeners.                                                                                                                                     | integration.test.ts: retains each touch workaround owner through overlap and first release                                    |
| touch-ownership                           | host::2                                                    | 0                                                                                                                                                                                                                                                                                                                                                                         | 1                                                                                                                    | Releasing the tooltip retains the dropdown owner's touch workaround.                                                                                                                                            | integration.test.ts: retains each touch workaround owner through overlap and first release                                    |
| trap-owner:offcanvas-first:modal:show     | body::saved                                                | hidden                                                                                                                                                                                                                                                                                                                                                                    | <unset>                                                                                                              | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:offcanvas-first:modal:show     | body::writes                                               | ["data-bs-overflow","data-bs-padding-right"]                                                                                                                                                                                                                                                                                                                              | []                                                                                                                   | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:offcanvas-first:offcanvas:hide | $::trap                                                    | hold-outside                                                                                                                                                                                                                                                                                                                                                              | hold-inside                                                                                                          | Bootstrap util/focustrap.js:84 removes the newer trap when the older overlay releases; each Veneer trap releases only its own focus wrapping.                                                                   | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:offcanvas-first:offcanvas:hide | body::writes                                               | ["data-bs-overflow","data-bs-padding-right"]                                                                                                                                                                                                                                                                                                                              | []                                                                                                                   | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:offcanvas-first:modal:hide     | $::focus                                                   | hold-outside                                                                                                                                                                                                                                                                                                                                                              | hold-inside                                                                                                          | Bootstrap util/focustrap.js:84 removes the newer trap when the older overlay releases; each Veneer trap releases only its own focus wrapping.                                                                   | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:modal-first:modal:show         | body::saved                                                | hidden                                                                                                                                                                                                                                                                                                                                                                    | <unset>                                                                                                              | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:modal-first:modal:show         | body::writes                                               | ["data-bs-overflow","data-bs-padding-right"]                                                                                                                                                                                                                                                                                                                              | []                                                                                                                   | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| trap-owner:modal-first:modal:hide         | body::writes                                               | ["data-bs-overflow","data-bs-padding-right"]                                                                                                                                                                                                                                                                                                                              | []                                                                                                                   | Lock shares one compensation hold; a joining lock writes nothing and an intermediate release restores nothing.                                                                                                  | bootstrap/BootstrapOffcanvas.test.ts: keeps the newer modal trap when the older offcanvas releases, modal first %s            |
| lock-priority                             | body::padding-right.priority                               | normal                                                                                                                                                                                                                                                                                                                                                                    | important                                                                                                            | Lock restores the inline priority Bootstrap js/src/util/scrollbar.js:96 drops.                                                                                                                                  | bootstrap/BootstrapLock.test.ts: preserves inline priority that Bootstrap drops on release                                    |
| dropdown:virtual-reference                | $::position                                                | 100,102                                                                                                                                                                                                                                                                                                                                                                   | 300,240                                                                                                              | CSS anchor positioning requires an element; an untyped virtual reference falls back to the toggle.                                                                                                              | bootstrap/BootstrapDropdown.test.ts: records the dropdown refusal %s in both directions                                       |
| dropdown:static-config                    | $::placement                                               | bottom-start                                                                                                                                                                                                                                                                                                                                                              | <unset>                                                                                                              | Static menus retain stylesheet positioning even when a Popper modifier list requests dynamic positioning.                                                                                                       | bootstrap/BootstrapDropdown.test.ts: records the dropdown refusal %s in both directions                                       |
| dropdown:no-menu                          | $::errors                                                  | TypeError                                                                                                                                                                                                                                                                                                                                                                 | DROPDOWN_MENU                                                                                                        | A missing menu reports the engine's named error code.                                                                                                                                                           | bootstrap/BootstrapDropdown.test.ts: records the dropdown refusal %s in both directions                                       |
| dropdown:focus-destroy                    | $::errors                                                  | a TypeError thrown from the disposed instance's nulled element, no event, no write                                                                                                                                                                                                                                                                                        | returns after destroy(), no event, no write                                                                          | The engine's destroy() aborts a show in flight where Bootstrap's dispose() leaves the resumed show to throw from a nulled element.                                                                              | bootstrap/BootstrapDropdown.test.ts: measures destruction from focus against the Bootstrap oracle                             |
| scrollspy:detail                          | $::detail.related                                          | <unset>                                                                                                                                                                                                                                                                                                                                                                   | second-link                                                                                                          | Typed activation detail accompanies the unchanged legacy relatedTarget property.                                                                                                                                | bootstrap/BootstrapScrollspy.test.ts: proves typed detail departures in both directions                                       |
| scrollspy:destroyed                       | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destruction releases the smooth listener before it can access disposed state.                                                                                                                                   | bootstrap/BootstrapScrollspy.test.ts: records smooth disposal errors without a late activation                                |
| scrollspy:shared-target                   | $::prevented                                               | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Each spy owns its smooth listener independently when navigation is shared.                                                                                                                                      | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | An absent dropdown ancestor leaves the section link usable.                                                                                                                                                     | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].name                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | activate.bs.scrollspy                                                                                                | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].cancelable                             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].defaultPrevented                       | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].relatedTarget                          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | $/nav[1]/div[1]/div[1]/a[1]                                                                                          | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].clickEvent                             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].direction                              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].from                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| scrollspy:dropup                          | $/div[1]::events[0].to                                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Activation reports the selected section even when its link has no dropdown ancestor.                                                                                                                            | bootstrap/BootstrapScrollspy.test.ts: records the %s departure in both directions                                             |
| mistyped-input                            | toast::dismiss.delay                                       | TypeError                                                                                                                                                                                                                                                                                                                                                                 | 5000                                                                                                                 | A mistyped input leaf resolves to its default.                                                                                                                                                                  | helpers.test.ts: projects defaults and explicit leaves independently                                                          |
| input-functions                           | tip::input-callbacks                                       | Callback evaluated                                                                                                                                                                                                                                                                                                                                                        | Default leaf                                                                                                         | Function-valued input offset, placement, title, content, customClass, and popperConfig are JavaScript API; typed sanitize.transform and on callbacks remain supported.                                          | helpers.test.ts: refuses input functions while preserving typed functions and grouped leaves                                  |
| popper-callbacks                          | position.config::callbacks                                 | Callback retained                                                                                                                                                                                                                                                                                                                                                         | Callback omitted                                                                                                     | onFirstUpdate and modifier fn and effect are outside the serializable input contract.                                                                                                                           | helpers.test.ts: copies serializable Popper leaves and refuses callbacks, cycles, and accessors                               |
| event-detail                              | event::detail                                              | Absent                                                                                                                                                                                                                                                                                                                                                                    | Typed payload                                                                                                        | One CustomEvent carries typed detail beside Bootstrap's legacy own properties.                                                                                                                                  | helpers.test.ts: hydrates legacy properties, bubbles, and carries cancellation                                                |
| transition-wait                           | element::synthetic-transitionend                           | Fallback event                                                                                                                                                                                                                                                                                                                                                            | No synthetic event                                                                                                   | Native CSS transition completion is bounded by the first computed duration plus delay plus 5 ms.                                                                                                                | helpers.test.ts: observes CSS transitions synchronously after the write and bounds completion                                 |
| transition-abort                          | element::pending-wait                                      | Pending callback                                                                                                                                                                                                                                                                                                                                                          | Resolved without writes                                                                                              | Teardown aborts stale transition work; Bootstrap js/src/util/index.js:229-257 retains its private callback until transition completion and exposes no abort signal.                                             | helpers.test.ts: resolves the transition-none control and aborts before and during a wait                                     |
| registry-plugins                          | element::registered-plugins                                | One plugin                                                                                                                                                                                                                                                                                                                                                                | Several plugins                                                                                                      | Registry identity includes the plugin namespace.                                                                                                                                                                | Veneer.test.ts: keys by host and plugin across scopes and destroys only owned instances                                       |
| overlapping-locks                         | body::compensation                                         | Independent helpers                                                                                                                                                                                                                                                                                                                                                       | Shared acquisition                                                                                                   | The first owner measures; the last release restores.                                                                                                                                                            | bootstrap/BootstrapLock.test.ts: shares measurement across owners and restores only on final release                          |
| alert-closed                              | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Completed alert lifetimes refuse further close calls before dispatching events.                                                                                                                                 | bootstrap/BootstrapAlert.test.ts: records close after completion errors against Bootstrap                                     |
| alert-reclose                             | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Removing the alert aborts its remaining transition waits before they can use a disposed host.                                                                                                                   | bootstrap/BootstrapAlert.test.ts: records repeated fade close errors against Bootstrap                                        |
| alert-hook-destroy                        | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destroying the alert inside its close listener stops the close before its next host access.                                                                                                                     | bootstrap/BootstrapAlert.test.ts: records destruction inside the close listener errors against Bootstrap                      |
| alert-orphan                              | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | A dismiss trigger without an alert host resolves no component, so the engine ignores the click.                                                                                                                 | bootstrap/BootstrapAlert.test.ts: records orphan dismiss errors against Bootstrap                                             |
| alert-destroy                             | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destroy aborts the pending callback that dereferences Bootstrap's disposed host.                                                                                                                                | bootstrap/BootstrapAlert.test.ts: compares destruction during close against Bootstrap disposal with a bounded no-error window |
| alert-reduced                             | $::synthetic-transitionend                                 | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | The native wait dispatches no synthetic completion event.                                                                                                                                                       | bootstrap/BootstrapAlert.test.ts: measures the reduced-motion synthetic transition departure in both directions               |
| button-toggle                             | $/button[1]::events[0].name                                | <absent>                                                                                                                                                                                                                                                                                                                                                                  | toggle.vn.button                                                                                                     | Notifies observers after the pressed-state write.                                                                                                                                                               | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].cancelable                          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Uses the component dispatcher; cancellation cannot undo the write.                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].defaultPrevented                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Records the notification's cancellation state.                                                                                                                                                                  | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].relatedTarget                       | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without a related target.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].clickEvent                          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Records the notification without a closing click.                                                                                                                                                               | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].direction                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].from                                | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/button[1]::events[0].to                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].name                                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | toggle.vn.button                                                                                                     | Notifies observers after the pressed-state write.                                                                                                                                                               | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].cancelable                               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Uses the component dispatcher; cancellation cannot undo the write.                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].defaultPrevented                         | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Records the notification's cancellation state.                                                                                                                                                                  | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].relatedTarget                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without a related target.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].clickEvent                               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | Records the notification without a closing click.                                                                                                                                                               | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].direction                                | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].from                                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-toggle                             | $/a[1]::events[0].to                                       | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Records the notification without slide properties.                                                                                                                                                              | bootstrap/BootstrapButton.test.ts: matches button, nested child, anchor, repeat, and method toggles                           |
| button-destroyed                          | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destroy releases the instance and leaves a later `toggle` call with nothing to write, where Bootstrap's `toggle` dereferences the nulled element of its disposed instance.                                      | bootstrap/BootstrapButton.test.ts: compares a toggle after teardown against Bootstrap disposal                                |
| saved-attributes                          | body::data-bs-overflow                                     | Saved attribute removed                                                                                                                                                                                                                                                                                                                                                   | Original attribute restored                                                                                          | A lock restores the attribute it replaced.                                                                                                                                                                      | bootstrap/BootstrapLock.test.ts: keeps an unrelated document unlocked and preserves existing save attributes                  |
| modal:overlap:2:click                     | $::writes[1].data-bs-overflow.before                       | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[1].data-bs-overflow.after                        | hidden                                                                                                                                                                                                                                                                                                                                                                    | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[2].data-bs-padding-right.before                  | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[2].data-bs-padding-right.after                   | 0px                                                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[3].class.before                                  | ["modal-open"]                                                                                                                                                                                                                                                                                                                                                            | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[3].class.after                                   | ["modal-open"]                                                                                                                                                                                                                                                                                                                                                            | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[4].added[0]                               | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]}                                                                                                                                                                                                                                                                                                     | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[5].class.before                           | ["fade","modal-backdrop"]                                                                                                                                                                                                                                                                                                                                                 | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[5].class.after                            | ["fade","modal-backdrop","show"]                                                                                                                                                                                                                                                                                                                                          | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[6].style.before                           | [["display","block",""]]                                                                                                                                                                                                                                                                                                                                                  | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[6].style.after                            | [["display","none",""]]                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[7].aria-hidden.before                     | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[7].aria-hidden.after                      | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[8].aria-modal.before                      | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[8].aria-modal.after                       | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[9].role.before                            | dialog                                                                                                                                                                                                                                                                                                                                                                    | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[9].role.after                             | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[10].class.before                          | ["fade","modal-backdrop","show"]                                                                                                                                                                                                                                                                                                                                          | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[10].class.after                           | ["fade","modal-backdrop"]                                                                                                                                                                                                                                                                                                                                                 | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[11].style.before                          | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[11].style.after                           | [["display","block",""]]                                                                                                                                                                                                                                                                                                                                                  | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[12].aria-hidden.before                    | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[12].aria-hidden.after                     | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[13].aria-modal.before                     | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[13].aria-modal.after                      | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[14].role.before                           | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[14].role.after                            | dialog                                                                                                                                                                                                                                                                                                                                                                    | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[15].class.before                          | ["fade","modal"]                                                                                                                                                                                                                                                                                                                                                          | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[15].class.after                           | ["fade","modal","show"]                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[16].removed[0]                            | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]}                                                                                                                                                                                                                                                                                                            | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[17].class.before                                 | ["modal-open"]                                                                                                                                                                                                                                                                                                                                                            | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[17].class.after                                  | []                                                                                                                                                                                                                                                                                                                                                                        | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[18].data-bs-overflow.before                      | hidden                                                                                                                                                                                                                                                                                                                                                                    | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[18].data-bs-overflow.after                       | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[19].data-bs-padding-right.before                 | 0px                                                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[19].data-bs-padding-right.after                  | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[1].class.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["modal-open"]                                                                                                       | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[1].class.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["modal-open"]                                                                                                       | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[2].added[0]                               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]}                                                | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[3].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal-backdrop"]                                                                                            | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[4]::writes[3].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal-backdrop","show"]                                                                                     | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[4].style.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["display","block",""]]                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[4].style.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["display","none",""]]                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[5].aria-hidden.before                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[5].aria-hidden.after                      | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[6].aria-modal.before                      | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[6].aria-modal.after                       | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[7].role.before                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | dialog                                                                                                               | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[1]::writes[7].role.after                             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[8].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal-backdrop","show"]                                                                                     | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[8].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal-backdrop"]                                                                                            | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[3]::writes[14].removed[0]                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]}                                                       | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[9].style.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[9].style.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["display","block",""]]                                                                                             | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[10].aria-hidden.before                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[10].aria-hidden.after                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[11].aria-modal.before                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[11].aria-modal.after                      | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[12].role.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[12].role.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | dialog                                                                                                               | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[13].class.before                          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal"]                                                                                                     | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $/div[2]::writes[13].class.after                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal","show"]                                                                                              | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[15].class.before                                 | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["modal-open"]                                                                                                       | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:overlap:2:click                     | $::writes[15].class.after                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | The shared overlapping lock skips Bootstrap's repeated overflow and padding saves and retains compensation until the final owner closes, shifting the write indices.                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for overlap                                                               |
| modal:destroy opening:2:call              | $::class                                                   | ["modal-open"]                                                                                                                                                                                                                                                                                                                                                            | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::style                                                   | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                                                                                                                                                                                                                                                                        | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[1].style.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[1].style.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[2].style.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[2].style.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[3].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal"]                                                                                                     | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[3].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","modal"]                                                                                                     | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[4].style.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[4].style.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["display","none",""]]                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[5].aria-hidden.before                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::writes[5].aria-hidden.after                      | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[6].class.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["modal-open"]                                                                                                       | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $::writes[6].class.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| modal:destroy opening:2:call              | $/div[1]::style                                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["display","none",""]]                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapModal.test.ts: matches Bootstrap for destroy opening                                                       |
| offcanvas:destroy closing:3:call          | $::style                                                   | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                                                                                                                                                                                                                                                                        | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::class                                 | ["hiding","offcanvas","offcanvas-start","show"]                                                                                                                                                                                                                                                                                                                           | ["offcanvas","offcanvas-start"]                                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::aria-modal                            | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::role                                  | dialog                                                                                                                                                                                                                                                                                                                                                                    | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $::writes[1].style.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $::writes[1].style.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $::writes[2].style.before                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $::writes[2].style.after                                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[3].class.before                | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["hiding","offcanvas","offcanvas-start","show"]                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[3].class.after                 | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["offcanvas","offcanvas-start"]                                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[4].aria-modal.before           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[4].aria-modal.after            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[5].role.before                 | <absent>                                                                                                                                                                                                                                                                                                                                                                  | dialog                                                                                                               | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| offcanvas:destroy closing:3:call          | $/section[1]/div[1]::writes[5].role.after                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for destroy closing                                                   |
| collapse-destroy                          | $/a[1]::aria-expanded                                      | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Teardown restores the trigger.                                                                                                                                                                                  | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::class                                     | ["collapsing"]                                                                                                                                                                                                                                                                                                                                                            | ["collapse"]                                                                                                         | Teardown restores the panel.                                                                                                                                                                                    | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::style                                     | [["height","48px",""]]                                                                                                                                                                                                                                                                                                                                                    | []                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[0].class.before                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["collapsing"]                                                                                                       | Teardown restores the panel.                                                                                                                                                                                    | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[0].class.after                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["collapse","collapsing"]                                                                                            | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[1].class.before                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["collapse","collapsing"]                                                                                            | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[1].class.after                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["collapse"]                                                                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[2].style.before                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | [["height","48px",""]]                                                                                               | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/div[1]/div[1]::writes[2].style.after                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/a[1]::writes[3].aria-expanded.before                     | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Teardown restores the trigger.                                                                                                                                                                                  | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroy                          | $/a[1]::writes[3].aria-expanded.after                      | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Teardown records removal of the trigger ARIA attribute.                                                                                                                                                         | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroyed                        | $/a[1]::aria-expanded                                      | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Aborted completion preserves the restored trigger.                                                                                                                                                              | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroyed                        | $/div[1]/div[1]::class                                     | ["collapsing"]                                                                                                                                                                                                                                                                                                                                                            | ["collapse"]                                                                                                         | Aborted completion preserves the restored panel.                                                                                                                                                                | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| collapse-destroyed                        | $/div[1]/div[1]::style                                     | [["height","48px",""]]                                                                                                                                                                                                                                                                                                                                                    | []                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCollapse.test.ts: compares destruction during a pending expansion with a bounded no-write window           |
| tab-destroy                               | $/div[1]/button[1]::class                                  | ["active","nav-link"]                                                                                                                                                                                                                                                                                                                                                     | ["nav-link"]                                                                                                         | Teardown restores the toggle.                                                                                                                                                                                   | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::aria-selected                          | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | Teardown restores the toggle.                                                                                                                                                                                   | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::class                                            | ["active","fade","tab-pane"]                                                                                                                                                                                                                                                                                                                                              | ["fade","tab-pane"]                                                                                                  | Teardown restores the pane.                                                                                                                                                                                     | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]::writes[0].role.before                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tablist                                                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]::writes[0].role.after                             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tablist                                                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[1].class.before                 | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active","nav-link"]                                                                                                | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[1].class.after                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["nav-link"]                                                                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[2].role.before                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tab                                                                                                                  | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[2].role.after                   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tab                                                                                                                  | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[3].aria-selected.before         | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[3].aria-selected.after          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | false                                                                                                                | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[4].tabindex.before              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::writes[4].tabindex.after               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | -1                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[5].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active","fade","tab-pane"]                                                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[5].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["fade","tab-pane"]                                                                                                  | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[6].role.before                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tabpanel                                                                                                             | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[6].role.after                             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | tabpanel                                                                                                             | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[7].aria-labelledby.before                 | <absent>                                                                                                                                                                                                                                                                                                                                                                  | @$/div[2]:aria-labelledby[0]                                                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[2]::writes[7].aria-labelledby.after                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | @$/div[2]:aria-labelledby[0]                                                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroy                               | $/div[1]/button[1]::tabindex                               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | -1                                                                                                                   | Teardown restores the toggle.                                                                                                                                                                                   | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[2]::writes[0].class.before                           | ["active","fade","tab-pane"]                                                                                                                                                                                                                                                                                                                                              | <absent>                                                                                                             | Teardown aborts the stale completion write.                                                                                                                                                                     | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[2]::writes[0].class.after                            | ["active","fade","show","tab-pane"]                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | Teardown aborts the stale completion write.                                                                                                                                                                     | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[1]/button[1]::class                                  | ["active","nav-link"]                                                                                                                                                                                                                                                                                                                                                     | ["nav-link"]                                                                                                         | Aborted completion preserves the restored toggle.                                                                                                                                                               | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[1]/button[1]::aria-selected                          | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | Aborted completion preserves the restored toggle.                                                                                                                                                               | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[2]::class                                            | ["active","fade","show","tab-pane"]                                                                                                                                                                                                                                                                                                                                       | ["fade","tab-pane"]                                                                                                  | Aborted completion preserves the restored pane.                                                                                                                                                                 | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| tab-destroyed                             | $/div[1]/button[1]::tabindex                               | <absent>                                                                                                                                                                                                                                                                                                                                                                  | -1                                                                                                                   | Aborted completion preserves the restored toggle.                                                                                                                                                               | bootstrap/BootstrapTab.test.ts: compares destruction before a fading pane completes with a bounded no-write window            |
| anchor-placement                          | floating::style                                            | Popper position/inset/margin/transform writes                                                                                                                                                                                                                                                                                                                             | Fixed ordinary-layer anchor pair, logical position-area, fallbacks, margin, measured width, and translate correction | Anchor areas replace Popper positioning; preserving pre-area width prevents shrink-wrapping.                                                                                                                    | bootstrap/BootstrapPlacement.test.ts: proves the anchor-placement and inline-arrow style departures in both implementations   |
| inline-arrow                              | arrow::style                                               | Absolute positioning with transform coordinates                                                                                                                                                                                                                                                                                                                           | Absolute positioning with physical left or top coordinates                                                           | The anchor-relative coordinate is edge-clamped after the resolved placement attribute is written.                                                                                                               | bootstrap/BootstrapPlacement.test.ts: proves the anchor-placement and inline-arrow style departures in both implementations   |
| config-popover-flip                       | floating::box                                              | Initial y offset: 4px                                                                                                                                                                                                                                                                                                                                                     | Settled box within 1px: true                                                                                         | A popperConfig modifier list replaces Bootstrap's own early-placement and arrow modifiers; after one update the oracle moves 4 px and every settled engine box coordinate is within 1 px of the settled oracle. | bootstrap/BootstrapPlacement.test.ts: records the config-popover-flip transient departure and compares the settled box        |
| popper-visibility-attributes              | floating::data-popper-reference-hidden,data-popper-escaped | Popper hide modifier attributes present for a clipped reference and escaped box                                                                                                                                                                                                                                                                                           | Absent                                                                                                               | Bootstrap's sheet targets neither metadata attribute.                                                                                                                                                           | bootstrap/BootstrapPlacement.test.ts: proves Popper visibility metadata is absent from the Bootstrap sheet and engine         |
| placement-restore                         | floating::teardown                                         | Popper clears owned properties and the placement attribute                                                                                                                                                                                                                                                                                                                | Original inline values, priorities, and placement attribute restored                                                 | The anchor lifetime owns reversible writes and cancels its pending frame and correction task.                                                                                                                   | bootstrap/BootstrapPlacement.test.ts: proves placement-restore preserves declarations that Popper clears                      |
| carousel-destroyed                        | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destruction aborts the pending completion before it can access released state.                                                                                                                                  | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy-touch                    | $/div[1]::class                                            | ["carousel","pointer-event","slide"]                                                                                                                                                                                                                                                                                                                                      | ["carousel","slide"]                                                                                                 | Destruction releases the gesture class acquired for touch input.                                                                                                                                                | bootstrap/BootstrapCarousel.test.ts: records touch disposal classes and timeout errors                                        |
| carousel-destroy-touch                    | $/div[1]::writes[0].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel","pointer-event","slide"]                                                                                 | Gesture teardown restores the class value from before acquisition.                                                                                                                                              | bootstrap/BootstrapCarousel.test.ts: records touch disposal classes and timeout errors                                        |
| carousel-destroy-touch                    | $/div[1]::writes[0].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel","slide"]                                                                                                 | Gesture teardown restores the class value from before acquisition.                                                                                                                                              | bootstrap/BootstrapCarousel.test.ts: records touch disposal classes and timeout errors                                        |
| carousel-destroy-touch                    | $::errors                                                  | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Destruction clears the touch timeout before it can access released configuration.                                                                                                                               | bootstrap/BootstrapCarousel.test.ts: records touch disposal classes and timeout errors                                        |
| carousel-pause                            | $::synthetic-transitionend                                 | 1                                                                                                                                                                                                                                                                                                                                                                         | 0                                                                                                                    | Pause emits no synthetic event; Bootstrap's event reaches only the carousel host, so in both the slide finishes its transition.                                                                                 | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-pause                            | $::typed-detail                                            | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Typed detail accompanies the legacy own properties.                                                                                                                                                             | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::class                           | []                                                                                                                                                                                                                                                                                                                                                                        | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::class                           | ["active"]                                                                                                                                                                                                                                                                                                                                                                | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::aria-current                    | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[1]::class                              | ["carousel-item"]                                                                                                                                                                                                                                                                                                                                                         | ["active","carousel-item"]                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[2]::class                              | ["active","carousel-item","carousel-item-start"]                                                                                                                                                                                                                                                                                                                          | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[3]::class                              | ["carousel-item","carousel-item-next","carousel-item-start"]                                                                                                                                                                                                                                                                                                              | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[1]::writes[0].class.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item"]                                                                                                    | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[1]::writes[0].class.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active","carousel-item"]                                                                                           | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[2]::writes[1].class.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active","carousel-item","carousel-item-start"]                                                                     | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[2]::writes[1].class.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item","carousel-item-start"]                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[2]::writes[2].class.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item","carousel-item-start"]                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[2]::writes[2].class.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item"]                                                                                                    | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[3]::writes[3].class.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item","carousel-item-next","carousel-item-start"]                                                         | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[3]::writes[3].class.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item","carousel-item-start"]                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[3]::writes[4].class.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item","carousel-item-start"]                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[2]/div[3]::writes[4].class.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["carousel-item"]                                                                                                    | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::writes[5].class.before          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::writes[5].class.after           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active"]                                                                                                           | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::writes[6].aria-current.before   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::writes[6].aria-current.after    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::writes[7].class.before          | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["active"]                                                                                                           | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::writes[7].class.after           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | []                                                                                                                   | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::writes[8].aria-current.before   | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[3]::writes[8].aria-current.after    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The last hold restores each owned slot in acquisition order; teardown aborts completion.                                                                                                                        | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroy                          | $/div[1]/div[1]/button[1]::aria-current                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[3]::writes[0].class.before             | ["carousel-item","carousel-item-next","carousel-item-start"]                                                                                                                                                                                                                                                                                                              | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[3]::writes[0].class.after              | ["carousel-item"]                                                                                                                                                                                                                                                                                                                                                         | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[3]::writes[1].class.before             | ["carousel-item"]                                                                                                                                                                                                                                                                                                                                                         | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[3]::writes[1].class.after              | ["active","carousel-item"]                                                                                                                                                                                                                                                                                                                                                | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[2]::writes[2].class.before             | ["active","carousel-item","carousel-item-start"]                                                                                                                                                                                                                                                                                                                          | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[2]::writes[2].class.after              | ["carousel-item"]                                                                                                                                                                                                                                                                                                                                                         | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[1]/button[1]::class                           | []                                                                                                                                                                                                                                                                                                                                                                        | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[1]/button[3]::class                           | ["active"]                                                                                                                                                                                                                                                                                                                                                                | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[1]/button[3]::aria-current                    | true                                                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[1]::class                              | ["carousel-item"]                                                                                                                                                                                                                                                                                                                                                         | ["active","carousel-item"]                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[2]/div[3]::class                              | ["active","carousel-item"]                                                                                                                                                                                                                                                                                                                                                | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| carousel-destroyed                        | $/div[1]/div[1]/button[1]::aria-current                    | <absent>                                                                                                                                                                                                                                                                                                                                                                  | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | bootstrap/BootstrapCarousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window   |
| dropdown:placement                        | reference::anchor                                          | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Inherits anchor-placement: the reference owns an anchor name.                                                                                                                                                   | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:placement                        | floating::position                                         | absolute                                                                                                                                                                                                                                                                                                                                                                  | fixed                                                                                                                | Inherits anchor-placement: the menu uses ordinary-layer fixed anchors.                                                                                                                                          | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:placement                        | floating::transform                                        | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | Inherits anchor-placement: correction uses translate instead of Popper transform.                                                                                                                               | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:placement                        | floating::area                                             | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Inherits anchor-placement: the menu resolves a logical anchor area.                                                                                                                                             | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:detail                           | $::typed-detail                                            | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Typed detail accompanies the unchanged legacy relatedTarget.                                                                                                                                                    | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:restore                          | floating::position                                         | <unset>                                                                                                                                                                                                                                                                                                                                                                   | relative                                                                                                             | Inherits placement-restore: destruction restores the menu's original declarations.                                                                                                                              | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:restore                          | floating::top                                              | <unset>                                                                                                                                                                                                                                                                                                                                                                   | 11px                                                                                                                 | Inherits placement-restore: destruction restores the menu's original declarations.                                                                                                                              | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| dropdown:restore                          | floating::placement                                        | <unset>                                                                                                                                                                                                                                                                                                                                                                   | original                                                                                                             | Inherits placement-restore: destruction restores the menu's original attribute.                                                                                                                                 | bootstrap/BootstrapDropdown.test.ts: proves placement and typed detail departures in both directions                          |
| tooltip:show                              | $/div[1]::writes[2].class.before                           | ["bs-tooltip-auto","tooltip"]                                                                                                                                                                                                                                                                                                                                             | <absent>                                                                                                             | Synchronous placement precedes show; Popper places after show in a microtask. Write indices omit inherited placement styles.                                                                                    | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[2].class.after                            | ["bs-tooltip-auto","show","tooltip"]                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Synchronous placement precedes show.                                                                                                                                                                            | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[3].data-popper-placement.before           | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | Bootstrap has this write; the engine has no reading at this index.                                                                                                                                              | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[3].data-popper-placement.after            | top                                                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | Popper's preSetPlacement runs after show.                                                                                                                                                                       | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[4].data-popper-placement.before           | top                                                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | Popper's applyStyles repeats the attribute; Placement writes only a changed side.                                                                                                                               | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[4].data-popper-placement.after            | top                                                                                                                                                                                                                                                                                                                                                                       | <absent>                                                                                                             | Popper's applyStyles repeats the attribute.                                                                                                                                                                     | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[2].data-popper-placement.before           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The engine has this write; Bootstrap has no reading at this index.                                                                                                                                              | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[2].data-popper-placement.after            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | top                                                                                                                  | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[3].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["bs-tooltip-auto","tooltip"]                                                                                        | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| tooltip:show                              | $/div[1]::writes[3].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["bs-tooltip-auto","show","tooltip"]                                                                                 | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[2].class.before                           | ["bs-popover-auto","popover"]                                                                                                                                                                                                                                                                                                                                             | <absent>                                                                                                             | Synchronous placement precedes show; Popper places after show in a microtask. Write indices omit inherited placement styles.                                                                                    | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[2].class.after                            | ["bs-popover-auto","popover","show"]                                                                                                                                                                                                                                                                                                                                      | <absent>                                                                                                             | Synchronous placement precedes show.                                                                                                                                                                            | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[3].data-popper-placement.before           | <unset>                                                                                                                                                                                                                                                                                                                                                                   | <absent>                                                                                                             | Bootstrap has this write; the engine has no reading at this index.                                                                                                                                              | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[3].data-popper-placement.after            | right                                                                                                                                                                                                                                                                                                                                                                     | <absent>                                                                                                             | Popper's preSetPlacement runs after show.                                                                                                                                                                       | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[4].data-popper-placement.before           | right                                                                                                                                                                                                                                                                                                                                                                     | <absent>                                                                                                             | Popper's applyStyles repeats the attribute; Placement writes only a changed side.                                                                                                                               | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[4].data-popper-placement.after            | right                                                                                                                                                                                                                                                                                                                                                                     | <absent>                                                                                                             | Popper's applyStyles repeats the attribute.                                                                                                                                                                     | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[2].data-popper-placement.before           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | The engine has this write; Bootstrap has no reading at this index.                                                                                                                                              | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[2].data-popper-placement.after            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | right                                                                                                                | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[3].class.before                           | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["bs-popover-auto","popover"]                                                                                        | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| popover:show                              | $/div[1]::writes[3].class.after                            | <absent>                                                                                                                                                                                                                                                                                                                                                                  | ["bs-popover-auto","popover","show"]                                                                                 | Placement resolves synchronously before show.                                                                                                                                                                   | bootstrap/BootstrapTip.test.ts: matches manual insertion, generated relationships, and removal                                |
| registry-plugins:tips                     | host::panels                                               | [1,2,3,3]                                                                                                                                                                                                                                                                                                                                                                 | [1,0,1,0]                                                                                                            | Bootstrap refuses the second profile; each click creates another unregistered panel and the retained constructor handle cannot hide those panels. Veneer registers each profile.                                | bootstrap/BootstrapTip.test.ts: records the refused profile and the unreachable accumulating panels                           |
| registry-plugins:tips                     | host::errors                                               | ["Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip.","Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip.","Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip.","Bootstrap doesn't allow more than one instance per element. Bound instance: bs.tooltip."] | []                                                                                                                   | Bootstrap logs its registry refusal at construction and on each refused-profile click.                                                                                                                          | bootstrap/BootstrapTip.test.ts: records the refused profile and the unreachable accumulating panels                           |
| tip-description                           | host::show                                                 | @panel                                                                                                                                                                                                                                                                                                                                                                    | author @panel                                                                                                        | A tip preserves author description tokens when adding its panel.                                                                                                                                                | bootstrap/BootstrapTip.test.ts: records author description preservation against Bootstrap overwrite                           |
| tip-description                           | host::hide                                                 | <unset>                                                                                                                                                                                                                                                                                                                                                                   | author                                                                                                               | A tip removes only its panel description token.                                                                                                                                                                 | bootstrap/BootstrapTip.test.ts: records author description preservation against Bootstrap overwrite                           |
| floating-direction:tooltip                | panel::placement                                           | left                                                                                                                                                                                                                                                                                                                                                                      | right                                                                                                                | Bootstrap fixes horizontal tip sides at module evaluation; Veneer reads document direction at show.                                                                                                             | bootstrap/BootstrapTip.test.ts: records direction changes after module evaluation for tooltip placement                       |
| floating-direction:dropdown               | panel::placement                                           | left-start                                                                                                                                                                                                                                                                                                                                                                | right-start                                                                                                          | Bootstrap fixes horizontal sides at module evaluation; Veneer reads direction at show.                                                                                                                          | bootstrap/BootstrapDropdown.test.ts: records direction changes after module evaluation for dropdown placement                 |
| tip-disposal:tooltip:hide veto            | $/button[1]::aria-describedby                              | @tooltip[1]                                                                                                                                                                                                                                                                                                                                                               | <absent>                                                                                                             | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches lifecycle and content with bounded absence windows                                    |
| tip-disposal:tooltip:hide veto            | $/button[1]::writes[1].aria-describedby.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | @tooltip[1]                                                                                                          | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches lifecycle and content with bounded absence windows                                    |
| tip-disposal:tooltip:hide veto            | $/button[1]::writes[1].aria-describedby.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches lifecycle and content with bounded absence windows                                    |
| tip-disposal:popover:hide veto            | $/button[1]::aria-describedby                              | @popover[1]                                                                                                                                                                                                                                                                                                                                                               | <absent>                                                                                                             | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| tip-disposal:popover:hide veto            | $/button[1]::writes[1].aria-describedby.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | @popover[1]                                                                                                          | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| tip-disposal:popover:hide veto            | $/button[1]::writes[1].aria-describedby.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| tip-disposal:popover:destroy              | $/button[1]::aria-describedby                              | @popover[1]                                                                                                                                                                                                                                                                                                                                                               | <absent>                                                                                                             | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| tip-disposal:popover:destroy              | $/button[1]::writes[1].aria-describedby.before             | <absent>                                                                                                                                                                                                                                                                                                                                                                  | @popover[1]                                                                                                          | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| tip-disposal:popover:destroy              | $/button[1]::writes[1].aria-describedby.after              | <absent>                                                                                                                                                                                                                                                                                                                                                                  | <unset>                                                                                                              | Destroy removes this tip's description token; Bootstrap leaves its removed panel referenced.                                                                                                                    | bootstrap/BootstrapTip.test.ts: matches slots, triggers, placement, and disposal with bounded absence windows                 |
| horizontal-collapse-destroy               | panel::width                                               | 240px                                                                                                                                                                                                                                                                                                                                                                     | <unset>                                                                                                              | Teardown restores the pending expansion's inline width; Bootstrap dispose retains it.                                                                                                                           | bootstrap/BootstrapCollapse.test.ts: restores horizontal width when destroyed during expansion                                |
| tip-hover-description:tooltip             | host::hide                                                 | @panel                                                                                                                                                                                                                                                                                                                                                                    | <unset>                                                                                                              | Hide completion removes the hidden panel's token before the active-trigger return; Bootstrap returns at tooltip.js:269 before removal at :277.                                                                  | bootstrap/BootstrapTip.test.ts: removes a hidden description when hovered re-show is refused: true                            |
| tip-hover-description:popover             | host::hide                                                 | @panel                                                                                                                                                                                                                                                                                                                                                                    | <unset>                                                                                                              | Hide completion removes the hidden panel's token before the active-trigger return; Bootstrap returns at tooltip.js:269 before removal at :277.                                                                  | bootstrap/BootstrapTip.test.ts: removes a hidden description when hovered re-show is refused: true                            |
| modal:authored-focus                      | $::roles                                                   | ["dialog",null]                                                                                                                                                                                                                                                                                                                                                           | ["alertdialog","alertdialog"]                                                                                        | Authored roles survive opening and closing.                                                                                                                                                                     | bootstrap/BootstrapModal.test.ts: records opted-in focus and authored dialog departures                                       |
| modal:authored-focus                      | $::focus                                                   | overlay                                                                                                                                                                                                                                                                                                                                                                   | safe                                                                                                                 | An eligible authored autofocus descendant receives initial focus.                                                                                                                                               | bootstrap/BootstrapModal.test.ts: records opted-in focus and authored dialog departures                                       |
| modal:authored-focus                      | $::returned                                                | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Only an opted-in overlay returns abandoned focus to its opener or fallback.                                                                                                                                     | bootstrap/BootstrapModal.test.ts: records opted-in focus and authored dialog departures                                       |
| offcanvas:authored-focus                  | $::roles                                                   | ["dialog",null]                                                                                                                                                                                                                                                                                                                                                           | ["alertdialog","alertdialog"]                                                                                        | Authored roles survive opening and closing.                                                                                                                                                                     | bootstrap/BootstrapOffcanvas.test.ts: records opted-in focus and authored dialog departures                                   |
| offcanvas:authored-focus                  | $::focus                                                   | overlay                                                                                                                                                                                                                                                                                                                                                                   | safe                                                                                                                 | An eligible authored autofocus descendant receives initial focus.                                                                                                                                               | bootstrap/BootstrapOffcanvas.test.ts: records opted-in focus and authored dialog departures                                   |
| offcanvas:authored-focus                  | $::returned                                                | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Only an opted-in overlay returns abandoned focus to its opener or fallback.                                                                                                                                     | bootstrap/BootstrapOffcanvas.test.ts: records opted-in focus and authored dialog departures                                   |
| dropdown:return-focus                     | $::returned                                                | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | Item-click focus return is opt-in.                                                                                                                                                                              | bootstrap/BootstrapDropdown.test.ts: records opted-in item-click focus departure                                              |
| tip-persistent:tooltip                    | $::hover                                                   | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | An opted-in panel stays open under the pointer.                                                                                                                                                                 | bootstrap/BootstrapTip.test.ts: records persistent tip departures for                                                         |
| tip-persistent:tooltip                    | $::escape                                                  | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | An opted-in tip dismisses on Escape without moving focus.                                                                                                                                                       | bootstrap/BootstrapTip.test.ts: records persistent tip departures for                                                         |
| tip-persistent:popover                    | $::hover                                                   | false                                                                                                                                                                                                                                                                                                                                                                     | true                                                                                                                 | An opted-in panel stays open under the pointer.                                                                                                                                                                 | bootstrap/BootstrapTip.test.ts: records persistent tip departures for                                                         |
| tip-persistent:popover                    | $::escape                                                  | true                                                                                                                                                                                                                                                                                                                                                                      | false                                                                                                                | An opted-in tip dismisses on Escape without moving focus.                                                                                                                                                       | bootstrap/BootstrapTip.test.ts: records persistent tip departures for                                                         |
| offcanvas:load dialog:2:call              | $/section[1]/div[1]::writes[5].role.after                  | <unset>                                                                                                                                                                                                                                                                                                                                                                   | dialog                                                                                                               | The role authored before boot is restored on hide.                                                                                                                                                              | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for load dialog                                                       |
| offcanvas:load dialog:2:call              | $/section[1]/div[1]::role                                  | <absent>                                                                                                                                                                                                                                                                                                                                                                  | dialog                                                                                                               | The role authored before boot is retained after hide.                                                                                                                                                           | bootstrap/BootstrapOffcanvas.test.ts: matches Bootstrap for load dialog                                                       |

Each family proof selects its rows by scenario prefix and reads the table in both directions: a difference that no row declares fails the comparison, and a row that no difference uses fails it as unused. The family proofs add controls that delete a row, alter its value, or plant an extra write or row, and each control fails the comparison. The destruction rows compare immediate disposal, and separate unit cases prove that no completion event fires late.

The entry ships stage A of the engine: every plugin on Bootstrap's own markup, classes, and data attributes, proven equal to the oracle for the cases the family proofs drive, subject to this table. A scope routes and boots only the plugins its list names; tip boot is an opt-in. Stage B, the native surfaces, is designed next inside this chunk.

## Native surfaces

### File intake

Use `createVeneerIntake(element, input, options)` with a `data-vn-intake` host and an explicit
contained native file input in the same owner document. Construction and destruction preserve
an existing selection. A nonempty input change snapshots and clears the consumed selection
before callbacks, permitting same-file reselection. Empty changes and dialog cancellation
emit nothing. The `createVeneerIntakePlugin(options)` factory boots marked hosts by resolving the
marker's exact input id without selector interpolation. A native input has one live owner;
a factory call with a different input fails before replacing an existing lifetime.

The input's accept restriction, multiple flag, and effective disabled state are read at batch
start. A disabled fieldset counts. The optional limit record bounds bytes per file with a
nonnegative safe integer and files per batch with a positive safe integer. Admission is atomic:
the engine freezes ordered file-reference snapshots and records, while leaving native File
objects intact. A count issue has no index and precedes file issues; format precedes size
within each file. The native metadata check does not inspect file contents or provide a
security boundary.

Extension suffixes and MIME tokens match without case sensitivity. An empty MIME can match an
extension restriction. Only image, audio, and video wildcard families are supported. Empty
comma segments between valid tokens are ignored. A trimmed empty accept value is unrestricted;
a nonempty comma-only expression, parameterized MIME, or other malformed restriction refuses
with a payload issue. The input's multiple flag still restricts a batch to one file when false.

The cancelable intake event proposes a valid batch before accept delivery. A veto emits neither
accept nor refuse. The noncancelable refuse event reports validation issues, while the
noncancelable accept event delivers references without upload, persistence, or a held-file
collection. Batch records carry files and by, whose value is picker or drop. Validation keeps
its batch-start snapshot across callbacks; delivery rechecks lifetime, input ownership,
connection, containment, and effective disabled state. Recursive admission is ignored until
dispatch completes. Hook exceptions follow native DOM listener exception reporting, and the
admission guard is released after dispatch.

A recognized file drop prevents navigation within the nearest registered intake in its composed
path, including disabled or vetoed drops. A disabled child retains ownership against an enabled
parent. Disabled input and host aria-disabled drops produce no admission notifications.
Text-only and unidentified drags remain untouched. Drop payloads are read synchronously;
unreadable file entries and declared Files transfers without readable files refuse with payload
issues. An absent item list falls back to the file list. The engine leaves effectAllowed intact.

Owned hover uses the scoped data-vn-over attribute. Exit, document exterior leave, drop,
Escape, blur, a hidden document, and destruction clear it. A child-owned drop clears prior
parent hover. The sheet supplies a Bootstrap subtle-primary background and dashed emphasis
outline, while background utilities retain their important declaration priority. A child surface
shows that tint through only where its own paint is translucent: Bootstrap's `card-header` paints
3% of the body color, so a header inside a `card` host reads as the tint, while a child with a
`bg-*` utility keeps its own tone. The
`shows the over tint through a translucent card header, where a background utility keeps its own tone, in light and dark`
case reads both beside the host's tint. Destruction
restores still-owned author attributes and releases registry, input ownership, and listeners.
The engine provides no page-wide navigation guard or directory traversal.

See the [intake proofs](../tests/src/browser/VeneerIntake.test.ts),
[accept parser proofs](../tests/src/browser/parsers.test.ts), and
[engine leaf proofs](../tests/src/browser/helpers.test.ts). Picker changes and file drops in
these source proofs use fixture-dispatched events with actual FileList and DataTransfer
objects. Native chooser activation and operating-system drag are distinct integration proofs;
the source suite does not claim them. Unreadable native file entries, the files-only fallback,
and a declared Files transfer with no readable files are source-audited branches. Chromium's
native HTML drag serialized a script-added File as text metadata rather than delivering a
protected file entry, so that experiment did not establish null getAsFile behavior. Hidden-page
hover clearing also awaits a genuine document visibility transition.

### Pane interaction

Use `createVeneerSplitter(element, options)` with a data-vn-splitter host whose distinct direct
children carry data-vn-pane="primary", data-vn-separator, and data-vn-pane="secondary".
The primary id is unique in its document. Author the separator's accessible name with
aria-label or aria-labelledby. Hidden valid markup can be constructed, and operations become
available when the connected host and separator are visible. Host or separator aria-disabled
refuses operations. The `createVeneerSplitterPlugin(options)` factory boots the same anatomy.

Defaults are size 50, min 10, max 90, and step 5 percent, with side-by-side panes and collapse
disabled. Expanded bounds satisfy 0 < min < max < 100; the initial size lies within them;
step satisfies 0 < step <= 100. Nonfinite API percentages throw a coded error. Finite resize
requests clamp to expanded bounds, including requests from collapsed state. Unchanged,
disabled, unavailable, reentrant, destroyed, and competing pointer-gesture commands return false.

Size is the primary share of actual available pane space, excluding separator and gaps.
The sheet uses zero-basis flex tracks with growth size and 100 minus size. Pane wrappers have
zero minimum dimensions, padding, and border; place padding on their content children.
The panes use a percentage flex basis: an unconstrained vertical host keeps their natural
content height, while a constrained host distributes its available extent by ratio. The
`keeps natural pane heights in an unconstrained vertical host and ratios in a constrained host`
case reads both sides of `lg`; see the [splitter geometry proofs](../tests/src/styles/surfaces/splitter.test.ts).

The host's unitless --vn-splitter-size property defaults to 50. Its --vn-splitter-handle property
defaults to 1.5rem. Vertical mode projects data-vn-splitter-vertical, stacks the panes, and uses
a horizontal separator; the caller supplies a bounded container height. A native hidden host
retains its hidden layout. Physical pane placement decides pointer and arrow signs, including
RTL and reversed flex order. Arbitrary grid replacements and writing modes are outside this contract.

The sheet draws the separator as a divider in the border color along its whole length, with a grip
on it: a pill two rem long and three border widths thick, centered on the separator by automatic
margins, in the secondary color at rest. A pointer over the separator and a drag in progress paint
the grip in the primary emphasis color, the text color that pairs with the primary subtle fill that
tints a host under a file drag, and a disabled separator paints it in the tertiary color. The
separator keeps no fill, so both marks draw over the host's surface and a tinted host, such as an
Intake window under a file drag, shows through on each side of the divider. See the
[splitter style proofs](../tests/src/styles/composables/splitter.test.ts), which read the divider
and the grip in light, dark, One Half light, and One Half dark, in both axes, in forced colors, and
over a tinted host. The `draws a small grip centered on the divider, quiet at rest and in the primary emphasis color on hover and while resizing, in four looks and both axes`
case reads the grip's size, centering, and 3:1 contrast, and the
`draws a full-length divider in the border color over a tinted host in four looks and both axes`
case reads the grip against the tint.

A keyboard-focused separator draws Bootstrap's ring around the grip alone: a shadow of
`--bs-focus-ring-width` in `--bs-focus-ring-color`, which the grip's pill radius rounds into a halo.
The separator paints no outline of its own, so no stroke runs its length and meets the edges of the
card, the toolbar, or the pane beside it. Every pack draws Bootstrap's translucent ring, One Half's over its own primary, and
a proof reads the ring from the grip's `::after` box. Under forced colors,
which drop every shadow, the divider and the resting grip take `CanvasText`, a hovered or dragged
grip takes `Highlight`, the ring returns as a `Highlight` outline of twice the border width, and a
disabled grip takes `GrayText`. The
`draws one ring around the grip alone when the separator takes keyboard focus, in four looks and both axes`
and `draws truthful disabled chrome and keeps every mark in a system color under forced colors`
cases read each.

While the primary pane is hidden, as after a collapse, the separator keeps no footprint on the main
axis, so the secondary pane starts at the host's own edge. The separator stays rendered, takes
keyboard focus, and reads visible to the engine. It draws no divider, because the card's own edge
is the pane edge, and no resting grip; the grip shows only to carry the ring, half a rem inside the
pane's leading edge so the ring clears that edge. With no footprint the separator has no hit area,
so a pointer cannot start a drag from it; Enter, an API call, and the application's own control
restore the pane. The
`leaves a collapsed separator no divider and no resting grip, and draws its ring inside the pane edge, in both axes and directions`
and `keeps a hidden primary hidden and leaves the separator no footprint, so the secondary takes the host in either axis`
cases read the mark, the ring, and the geometry.

Unmodified, non-composing arrows operate on the physical axis. Home and End reach the expanded
bounds. Enter toggles collapse when configured. Collapse keeps the separator reachable and moves
focus out of the primary only after proposal acceptance, before hiding it. Expansion restores the
last committed expanded ratio. The engine projects separator role, tabindex, aria-controls,
orientation, range, value, and value text, plus pane hidden and inert attributes. Collapsible
range includes zero, while expanded requests remain bounded by min and max.

A primary-button press on the separator starts a single captured pointer with no initial jump.
Failed capture leaves the engine idle, and a second pointer cannot compete. Cancelable start
and resize events precede writes; noncancelable change follows size and ARIA projection.
End follows capture and gesture cleanup. Transition records carry from, to, and by, whose value
is pointer, keyboard, api, or restore. Escape, pointer cancellation, lost capture, blur, a hidden
document, disconnection, or changed host geometry restores the starting ratio without a veto.
A changed rollback emits change by restore before canceled end. Observers run only during a
captured gesture and disconnect while idle or destroyed. Teardown emits no late completion.

Destruction restores each projected attribute or inline property only while it still equals
the engine's last projection, preserving original absence, values, style priority, and unrelated
author mutations. See the [pane proofs](../tests/src/browser/VeneerSplitter.test.ts),
[engine leaf proofs](../tests/src/browser/helpers.test.ts), and
[operating sheet proofs](../tests/src/styles/index.test.ts). The pane suite drives native
keyboard and captured mouse input. Pointer cancellation and blur events are fixture-dispatched;
lost capture, geometry changes, and disconnection use real browser operations. The document-hidden
branch shares the same rollback path and awaits a genuine hidden-page transition proof.

### Column widths

Use `createVeneerResizer(table, options)` with a `table[data-vn-resizer]` whose last header row holds the
separators. A separator is a direct child of a header cell, carries `data-vn-separator` and an
authored `aria-label` or `aria-labelledby`, and resizes its cell's column against the next cell's
column, so its cell has a next cell and neither cell spans columns. The
`createVeneerResizerPlugin(options)` factory boots the same anatomy. A hidden table can be constructed,
and operations become available when the table is connected and visible. Table or separator
`aria-disabled` refuses operations.

The table keeps its authored layout until the first change. A change writes every header cell's
width as an important percentage of the header row, so a width utility such as `w-100` yields to
the chosen widths, and the row keeps its width: the column takes exactly what the next column gives.
The `clear()` method drops every width and the authored layout returns. A column never narrows past
the larger of `min` and its content minimum, the width the table's automatic layout gives it at zero
table width, so no content overflows its cell and a table that fits its container still fits after
any change. A column whose next column sits at its content minimum has no width to take. Each
operation reads the rendered columns again, so a page of wider content that moved a column starts
the next trade from what renders.

Defaults are a 48 CSS pixel `min` and a 2 percent `step`. A nonfinite API percentage throws
`RESIZER_SIZE`, and a column that holds no separator throws `RESIZER_COLUMN`. The `resize()` method
clamps to the trade range; unchanged, unavailable, vetoed, and competing pointer-gesture commands
return false.

The engine projects each separator's `separator` role, tab stop, and vertical orientation, and its
column's range, value, and value text in whole percent, measured at construction when the table is
visible and again when the separator takes focus. A browser reads a focusable separator's value into
its header cell's name from content, so the engine names each separator's cell with its own text
through `aria-label` where the author named the cell neither way, and the
`keeps each header name its text while the separator in it reads as a named range` case reads both
names from the browser's accessibility tree. Unmodified, non-composing ArrowLeft and
ArrowRight step on the physical axis, Home and End reach the range bounds, and Enter clears the
widths. A primary-button press starts one captured pointer with no initial jump, and a double click
clears the widths. Escape, pointer cancellation, lost capture, blur, a hidden document, and a
viewport resize restore the widths before the gesture. The document hears the pointer's release,
cancellation, and lost capture in the capture phase, so a separator removed mid-drag still ends the
gesture, and a separator that turns `aria-disabled` mid-drag commits no further width. Cancelable
start and resize events precede writes; noncancelable change follows the writes, and end follows
capture cleanup. Only a captured pointer gesture emits start and end; every change, from any source,
moves the next column too. Transition
records carry `from` and `to` percentage lists, absent for the authored layout, and `by`, whose
value is pointer, keyboard, api, or restore. While a pointer resizes, the table and the separator
carry `data-vn-resizing`.

The sheet centers a 1.5rem hit area, the splitter's handle width, on the column edge across the
header row. It draws a divider over the middle of the edge in the secondary color at rest, thickened
in the primary emphasis color on hover and while resizing, with Bootstrap's focus ring around the
divider alone, rounded into a halo by the pill radius, and system colors under forced colors, where
the ring returns as a `Highlight` outline. A disabled separator keeps its resting
divider in the tertiary color. Destruction restores each projected attribute and inline width only
while it still equals the engine's last projection. See the
[resizer proofs](../tests/src/browser/VeneerResizer.test.ts), the
[engine leaf proofs](../tests/src/browser/helpers.test.ts), and the
[resizer chrome proofs](../tests/src/styles/composables/resizer.test.ts) and
[resizer geometry proofs](../tests/src/styles/surfaces/resizer.test.ts).

### Keep-screen-on toggle

Compose `createVeneerWakePlugin()` to route a button's `command="--wake"` click through its native
`commandForElement` property. The browser still dispatches its native `command` event to the host.
A different command creates no wake controller. The following button associates the lock with a
checklist; `HOST_ID` names that checklist's element ID.

```text
<section id="HOST_ID">
	<button type="button" commandfor="HOST_ID" command="--wake" aria-pressed="false">
		Keep screen on
	</button>
</section>
```

A page can call `createVeneerWake(host)` for its own controls. The controller requests
`navigator.wakeLock.request('screen')` and retains the returned `WakeLockSentinel` object.
Its `active` property reads the held sentinel; its `pressed` property retains intent after a
platform release. Every bound button with `command="--wake"` reflects intent through
`aria-pressed`, and a button bound to the same host by another command keeps its own
`aria-pressed` value, as the
`writes pressed intent only onto --wake buttons on a host that other commands target` case pins.
The plugin finds buttons in the host document after a change, including buttons inserted after
acquisition, as the
`projects retained intent onto a button inserted after acquisition when the platform releases the sentinel`
case pins. The controller also writes intent when a request starts, fails, is canceled while
pending, or is destroyed.

The controller publishes the following events.

| Event             | Detail            | Behavior                                                                                                                                                                                       |
| ----------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `acquire.vn.wake` | None              | Fires before a request. Prevention leaves the intent and lock unchanged.                                                                                                                       |
| `release.vn.wake` | None              | Fires before releasing a held sentinel. Prevention keeps the lock and intent.                                                                                                                  |
| `change.vn.wake`  | `active: boolean` | Reports acquisition or the sentinel's release event, including an external release.                                                                                                            |
| `error.vn.wake`   | `error: unknown`  | Carries the platform rejection unchanged, the controller's `NotAllowedError` in an insecure context, or its `NotSupportedError` when a secure context has no wake lock API, and clears intent. |

Acquisition requires a secure context and the `screen-wake-lock` permissions-policy permission.
The controller reads the `isSecureContext` property of the host's window first. In an insecure
context, it reports a `NotAllowedError` `DOMException` with the message
`The screen wake lock needs a secure context` and clears intent, as the
`reports a NotAllowedError DOMException and clears intent in an insecure context` case pins.
When a secure context has no `navigator.wakeLock` property, it reports a `NotSupportedError`
`DOMException` with the message `This browser does not support the screen wake lock` and clears
intent, as the
`reports a NotSupportedError DOMException and clears intent when a secure context has no wake lock API`
case pins. The platform can release the lock when the document hides. When the document returns
to visible with retained intent, the controller requests another lock and publishes the same
events. The `requests another lock on a visible visibilitychange only while intent is retained`
case drives that handler through a synthetic `visibilitychange` event, and after `toggle()`
clears intent, a second event requests nothing. Recovery after a real hidden-to-visible
transition is unestablished; see the Wake visibility recovery row in Native departures. A refused
request clears intent and doesn't retry. The `toggle()` method selects by intent, so toggling after
an external release clears intent without requesting another lock. See the
[Screen Wake Lock specification](https://www.w3.org/TR/screen-wake-lock/).

The granted proofs use `Browser.grantPermissions` with `permissions: ['wakeLockScreen']` for
the harness origin. See the [CDP Browser domain](https://chromedevtools.github.io/devtools-protocol/tot/Browser/).
Chromium 141 and 153 acquire under the harness default permission without a protocol grant.
The permission query returns `granted`; this differs from the catalog's refusal prediction.
The refusal proof explicitly denies the permission in the test browser context.
The granted journey grants nothing and expects the pressed button with `Screen stays on` in the polite output and the refusal detail list empty.

With the test context permission explicitly denied, the rejection is the realm's `DOMException`
and the error event retains it unchanged. The following readings each emit an error without a change
and leave the controller inactive and its button unpressed.

| Build                  | Name              | Message                               |
| ---------------------- | ----------------- | ------------------------------------- |
| Chromium 141.0.7390.37 | `NotAllowedError` | `Wake Lock permission request denied` |
| Chromium 153.0.8010.12 | `NotAllowedError` | `Wake Lock permission request denied` |

Destroying a controller releases a held sentinel, removes its visibility and sentinel listeners,
and releases its registry entry. A pending acquisition releases its returned sentinel after teardown
and publishes no change or error notification. Destroying the controller clears its button intent.

The [controller proofs](../tests/src/browser/VeneerWake.test.ts) cover vetoes, independent hosts,
external sentinel release, the insecure-context and absent-API refusals, recovery on a synthetic visibility change with
its cleared-intent control, pending cancellation, and teardown. The
`reads a platform sentinel release without visibility changes from focus and lifecycle probes`
case reads the external release. The
[routing proofs](../tests/src/browser/plugins.test.ts) cover real clicks, native command
delivery, bound buttons, inserted buttons, refusal, other commands, nested scopes, and listener
ownership. The
[factory proof](../tests/src/browser/factories.test.ts) covers configured identity and
replacement. The [purity proof](../tests/src/browser/index.test.ts) pins the Bootstrap plugin
collection and excludes wake imports and tokens from the Bootstrap implementation files.

### Table presentation

Call `createVeneerTable(table, document, options)` with an explicit `TableInterface` from
`@orkestrel/table`. Compose `createVeneerTablePlugin(resolve, options)` to bind
`table[data-vn-table]` at boot or its first later click. The resolver returns the caller-owned
document for that native host. Blank nested scopes and unmarked tables remain unbound.

Native mechanics belong to `@orkestrel/table/browser`. For authored rows, call `readTable(table)`
and supply its schema and rows to `createTable`. Declare the identity column through the table's
`data-table-key`, an explicit `data-table-key` on each row, and `data-table-column` plus
`data-table-cell` on headers. Cells carry `data-table-column`; omitting a cell's metadata means
the optional value is absent. The identity column needs a header declaration even when hidden.
Native buttons use `data-table-sort="COLUMN"`, row checkboxes use `data-table-select`, and
page selection uses `data-table-page`. Row expansion uses `data-table-expand`.

Pass native options through `binding`, including a row renderer for model-owned rows, a detail
renderer, an optional control scope, native hooks, and listener error handling. Authored rows
retain their nodes and focus during sorting and filtering. Cell edits and insertion reconcile
through the native binding. Explicit metadata removes positional inference: unambiguous spanned
cells are supported, while duplicate keys, duplicate cell declarations, mismatches, and unknown
columns refuse before document mutation. Declare collation through core comparator options.

Veneer adds `table-active` to selected visible keyed rows and `form-check-input` to native
selection controls. The sort indicator stylesheet reads `data-vn-table` and native `aria-sort`.
Core rows, sort, filter, selection, expansion, and pagination managers remain the state authority.

A detail row opens through Collapse. The detail renderer writes each panel as a `collapse` element
that is a direct child of a detail cell, and moves the cell's block padding onto the panel's content
so the row grows from no height. A panel that arrives with a newly opened row opens through its
registered Collapse over Bootstrap's measured height transition, which reduced motion removes. A
panel whose row stays open while a page or a filter hides it keeps its open state, so the row
returns without a transition. A request to close a row whose panel is shown, from its row control
or from the page control, is cancelable in the binding's `expand` event, and Veneer prevents it and
hides the panel through Collapse. The detail row stays attached through the transition; on the
panel's `hidden` event Veneer clears the key through the document's `expansion`, the binding removes
the row on its next render, and the panel it retains returns to its authored hidden state, so the
next opening transitions again. A row press while its panel is in transition is refused, as
Collapse refuses a toggle there; a page press applies to the other rows and leaves a panel in
transition to finish. A detail row with several panels hides each and clears its key when the last
reports `hidden`. Reduced motion removes the transition and the close completes at once; destroying
the table mid-close removes its listeners and leaves the key open. A key with no panel in play
clears at once, and an opening in the same request applies through the document. Records is the
page whose detail rows close through this path. The binding keeps writing
`aria-expanded` and `aria-controls` on the row control. Inside `data-vn-table`, a row's
`data-table-expand` button ends in an empty border chevron toward the reading direction that turns
down as its row opens, over the 0.2-second transform transition Bootstrap's accordion chevron takes,
and holds still under reduced motion. A detail cell, the cell of the unkeyed row that follows a
keyed row, sits on `--bs-tertiary-bg` in the table's ink, and drops the inset shadow Bootstrap paints
a stripe and a hover with, so `table-striped` and `table-hover` paint no detail row. The
`paints a detail cell on the tertiary surface, which neither a hover nor a stripe paints over, beside a keyed row that takes both`
case reads the cell at rest and under each hover in light and dark. The
`opens a newly expanded detail panel through Collapse, keeps a hidden open row open, and closes a collapsed row back to hidden`
case reads the panel and the refused second press; the
`holds every shown detail row through its hide on a page close and removes each after hidden`,
`completes a close and clears the key when the transition is off, then shows the retained panel on the next open`,
`leaves the key open when an app-owned panel finishes hiding after the table is destroyed`,
`keeps a row whose filter hides it during the close from reopening over a hidden panel`,
`holds no released panel in the closing set, so a later outside hide clears no key`,
`hides every panel a detail row holds and clears the key once, after the last hidden`,
`applies the opening entries of a prevented request that also closes a row`,
`clears a key that holds no panel inside a prevented page close`,
`leaves the key and holds nothing when a panel vetoes its hide`, and
`clears no key when a collapse nested in the panel reports hidden during the close` cases read the
page close, the close under reduced motion, the destroy, the filter during a close, the reset, the
several panels, the mixed request, the panel-less key, the veto, and the nested collapse; the
`points a row toggle chevron toward the reading direction and down while open, in the button text color`
case reads the chevron; see the [expand style proofs](../tests/src/styles/composables/expand.test.ts).

Inside `data-vn-table`, a header button reserves one mark's width at rest. Its quiet both-ways
cue becomes an upward or downward chevron when `aria-sort` reads `ascending` or `descending`.
The mark has empty generated content, so the column remains the button's accessible name.
Sorting changes neither the button width nor its typography. The
`keeps a quiet both-ways sort cue at rest and a stable header width across sort states` case
proves the resting cue and its width; see the [style integration proofs](../tests/src/styles/integration.test.ts).

| Event             | Detail                                        | Effect                                                      |
| ----------------- | --------------------------------------------- | ----------------------------------------------------------- |
| `sort.vn.table`   | Readonly array of requested core sort orders. | Canceling prevents the native sort.                         |
| `render.vn.table` | None.                                         | Announces an upstream render after presentation projection. |
| `error.vn.table`  | `error: unknown`.                             | Forwards a native binding failure.                          |

Initial binding hooks are available through `binding.on`; subsequent native notifications also
reach the DOM hooks. Existing upstream hooks are retained. Destroying the adapter releases its
binding and restores only class membership still owned by its last projection. It never destroys
the caller's document. A live registry entry refuses replacement with a different document.

The [adapter proofs](../tests/src/browser/VeneerTable.test.ts) cover click cycles, cancellation,
consumer collation, live edits, error recovery, focus, borrowed managers, selection presentation,
metadata refusal, and teardown. [Plugin proofs](../tests/src/browser/plugins.test.ts) cover scope
and lazy admission; [factory proofs](../tests/src/browser/factories.test.ts) cover registry identity.

The Data tables reference adds a Selection, filter, and pages figure and an Options and events
figure beside the sortable columns. The first figure's table sits in a `data-table-scope` card with
`data-table-select` row checkboxes, a `data-table-limit` select, `data-table-move` buttons, and a
`data-table-range` output that `describeConsignments` words. `Reference` gives it `limit: 3` and a
filter on the Reference column, which matches case-sensitively. The
`selects consignments across a filter and pages, and disables the pager at its bounds` journey
places `column-sort-selected`.

### Relative time

Compose `createVeneerTimePlugin()` to write relative text on `<time datetime="INSTANT" data-vn-time>`
hosts at boot. `INSTANT` is an ISO date-time that the `Date` constructor parses. Other `time`
elements retain their authored text. Call `createVeneerTime(host)` for a page-owned controller.

The controller writes only text content. It leaves `datetime`, `title`, and other attributes
unchanged. Absolute date formatting stays with the page or the table host at draw time.
`Intl.RelativeTimeFormat` uses the closest ancestor-or-self `lang` attribute, falling back to
`navigator.language`, with `numeric: 'auto'` and `style: 'long'`.

The signed difference from the clock uses the largest complete unit: year, month, week, day,
hour, or minute. Differences under a minute use zero seconds. Days use 86,400,000 ms and weeks
use seven days. Calendar months adjust the month difference for the day of month; complete
calendar years use the same anniversary adjustment.

Each controller arms a timeout for its next unit boundary. A day value schedules local midnight,
as the Time 1 contract requires; this can differ from the next elapsed-day text change.
Calendar values schedule the day boundary where their value changes. Delays longer than the
browser's 2,147,483,647-ms timer limit retain their deadline across bounded timeout chunks,
with no intermediate text writes. Hiding the document releases the timeout; becoming visible
writes immediately and re-arms it. `destroy()` releases the timeout, listeners, and ownership.
Call `write()` after changing `datetime`; it re-reads the attribute and replaces the timeout.

The host emits these bubbling notifications.

| Event            | Detail              | Behavior                                                                                                   |
| ---------------- | ------------------- | ---------------------------------------------------------------------------------------------------------- |
| `change.vn.time` | `value`, `unit`     | Reports the boot write and each changed string. An unchanged later write emits nothing.                    |
| `error.vn.time`  | `error: RangeError` | Names a missing or unparseable `datetime` attribute. The host keeps its authored text and arms no timeout. |

An invalid attribute emits a refusal for that value. The plugin retains ownership so `write()`
can recover after the author repairs the attribute. Teardown suppresses later writes and re-arming
from a change listener.

The [controller proofs](../tests/src/browser/VeneerTime.test.ts) derive expected strings from
the same instant and clock through `Intl.RelativeTimeFormat`. They cover past and future
magnitudes, closest language, a minute-boundary rewrite, refusal and repair, and teardown.
Chromium 141 and 153 remain `visible` after focus emulation is disabled and after a synthetic
`visibilitychange`, as the visibility case reads. The installed lifecycle command accepts
`frozen` and `active`, with no hidden-state option. The fallback proof releases through `destroy()`
and re-arms through `write()`; hidden-to-visible delivery remains unproved.
The [plugin proofs](../tests/src/browser/plugins.test.ts) cover boot discovery and unmarked
hosts. Insertion discovery remains blocked: the engine's boot scan has no mutation observer,
and the drag plugin discovers later hosts through input events: a crossing key or a transfer
command on a booted host reaches a group host inserted after boot, as the
`crosses into a group host inserted after boot by Alt+ArrowRight and --forward` case pins.
The [purity proof](../tests/src/browser/index.test.ts) reads the Bootstrap implementation files and pins the
Bootstrap plugin list. Relative time adds no engine departure or stylesheet.

Native surfaces serve concepts Bootstrap does not implement. Each has a root implementation class and
opts in through composition or its factory. Nothing in the Bootstrap engine changes:
`createBootstrapPlugins()` keeps its plugins and their order, and markup alone enables no native
behavior on a page that composes only those plugins.

### Form presentation

Call `createVeneerForm(form, document, options)` with an explicit `FormInterface` from
`@orkestrel/form`. Compose `createVeneerFormPlugin(resolve, options)` for
`form[data-vn-form]` hosts. Boot and later native form interactions use the resolver's document;
the plugin never infers a schema from controls. Values, validation, touched state, disabled state,
and dirtiness belong to the core document. Control discovery, parsing, native validation,
feedback associations, submit, and reset belong to `@orkestrel/form/browser`.

Group native options under `binding`. Supplied feedback destinations receive
`invalid-feedback` and visible feedback receives `d-block`; summary destinations receive
`alert alert-danger` while their native summary is visible, and the summary's links receive
`alert-link` with it, so they read on the danger alert. The summary's list receives `mb-0` with
them, so the bottom padding of the alert equals its other sides, as the
`pads the summary alert evenly by clearing its list margin while the alert shows` case reads. A
heading authored as a direct child of the destination, with `d-none` in its markup, loses `d-none`
while the alert shows and regains it after, as the
`shows a heading authored in the summary only while the alert shows and restores it on teardown`
case reads; a deeper heading and a heading outside the destination keep their authoring. Controls
receive `is-invalid` only when the native binding exposes touched invalidity. Teardown restores
owned presentation without removing unrelated authored or external classes.

The adapter emits `dirty.vn.form` and `clean.vn.form` on transitions of
`document.dirty`. Its departure guard defaults to enabled; `guard: false` omits that listener.
These events describe comparison with the acknowledged baseline, never persistence by themselves.
After each binding render and its own projection, the adapter emits the noncancelable
`render.vn.form` on the form, so a component that presents a control the binding writes without an
event, such as the combobox field's select, rereads it in the same task, as the
`emits render after each binding render, after its own projection, without a veto` case pins.

Native submit prepares a receipt and prevents navigation. Subscribe through
`binding.on.submit` or `adapter.binding.emitter`, persist the receipt's captured values, and
call `document.accept(receipt)` only after persistence succeeds. On failure, the application can
invalidate fields or abort the receipt. Acceptance leaves newer in-flight edits dirty and permits
later saves. A canceled native submit does not acknowledge anything. Native reset synchronously
restores the acknowledged baseline, and prior reset prevention is honored. Calling the platform's
`form.submit()` bypasses submit events and cannot acknowledge application persistence.

Both factory and plugin borrow the explicit document. Destroying a scope or adapter releases
listeners, binding, and owned presentation while leaving that document available to its caller.
There are no compatibility aliases, submit-time clean method, or retired marker support.

The [adapter proofs](../tests/src/browser/VeneerForm.test.ts) cover editing, reversal, control kinds,
external and replaced controls, native refusal, feedback, repeated acknowledgement, reset,
departure, reentrant teardown, and borrowed lifetime. [Plugin proofs](../tests/src/browser/plugins.test.ts)
cover admission and scope; [factory proofs](../tests/src/browser/factories.test.ts) cover identity.

The Form state reference adds a Validation feedback figure and an Options and events figure beside
the unsaved-changes form. The figure's form is a `form[data-form-validation]` that `Reference`
binds through `createVeneerForm` over `CONTACT_SCHEMA`, with a `feedback` map from
`[data-form-feedback]` destinations and a `render` hook that counts renders. A touched malformed
address takes `is-invalid` and shows its message, and a valid address clears both, as the
`shows validation feedback on a touched field and clears it when the address is valid` journey
reads and places as `unsaved-changes-invalid`.

### Copy button

Compose `createVeneerCopierPlugin()` after the page's Bootstrap plugins. Use
`<button type="button" commandfor="HOST_ID" command="--copy">Copy</button>`, where `HOST_ID` is
the text host's `id`. The plugin routes the button's click to the element its `commandfor`
attribute names, through the platform's `commandForElement`, and a host that receives any other
command gains no copier; the browser also dispatches its native `command` event on the host for
the page's own listeners. An `input` or `textarea` supplies its current
`value` unchanged. Every other host supplies `textContent` with leading and trailing whitespace
trimmed. `createVeneerCopier(host).copy()` provides the same operation for a page's own control.

Give each copy button an `id` and author an `<output for="BUTTON_ID">` beside it. When the button
reports success on itself, as the showcase's buttons do, give the output `visually-hidden`, so the
button alone shows Copied and the output stays the polite announcement. The engine clears
the output before each fill, writes `Copied` on success, and describes a failure from its
`DOMException.name`. Pass `describe(error)` to the factory or plugin to translate those sentences;
`error` is absent for success. Failure temporarily assigns `role="alert"`; success or teardown
restores the authored role.

After a successful write, the button reports the copy itself for `duration` milliseconds,
`VENEER_COPIER_DURATION` (2000) by default. Its label becomes `describe(undefined)`, `Copied` by default:
`buildButtonLabel` keeps every icon child and replaces the text, and an icon button whose name sits in
a `visually-hidden` span keeps its look and takes the word in a new `visually-hidden` span.
`inferCopierPaint` trades a `btn-KEY` class for `btn-success` and a `btn-outline-KEY` class for
`btn-outline-success`, so a fill stays a fill and an outline stays an outline; a button without a
theme variant, such as a `dropdown-item`, keeps its paint. The button carries `data-vn-copied`, and
`holdWidth` keeps it at no less than its resting width, so a longer success word may widen it. A
button that carries `aria-label` takes the success word as that name, and one that carries
`aria-labelledby` drops the reference, until the feedback ends. `buildButtonLabel` judges a
connected button's text by rendering, so an icon button whose text a breakpoint utility hides stays
icon-only. Every copier shares one resting label per button, restored when the last copier that
holds the button releases it. When the duration ends, `VeneerHold` restores the resting label, classes,
attributes, and inline style; a later copy, a failure, or teardown restores them at once. A zero or non-finite `duration` turns this feedback off. The authored output
stays the accessible channel, and a failure leaves the button at rest beside the alert. With the
styles sheet loaded, a copied `btn-outline-success` rests on `--bs-success-bg-subtle` with
`--bs-success-text-emphasis` ink, under the pointer and inside `contrast-outline` as well, because
the stock outline ink reads under 4.5:1 on a tertiary or dark surface. A button that wears a role
other than `button`, such as a palette option, keeps its label and paint, because it names an
action and its output alone reports the copy.
A routed copy updates only its invoking button's
outputs; `copy(button)` does the same from code, while `copy()` finds the host's bound copy buttons.
An overlapping attempt supersedes earlier pending feedback for that host; each completed write
still emits its result event. The
`fills the invoking output after clearing repeat feedback and expires the copied hook`,
`labels each invoking button with the success word in its success paint until the duration ends`,
`keeps success feedback off for a zero duration and restores an armed label on destroy`, and
`writes a named clipboard failure as an alert and restores its authored role` cases prove this
feedback in the [copy proofs](../tests/src/browser/VeneerCopier.test.ts). The
`paints a copied outline button on the success surface at 4.5:1, under the pointer too, in $name`
case reads the success surface in every look; see the
[copier style proofs](../tests/src/styles/composables/copier.test.ts).

### Two-press confirmation

Compose `createVeneerConfirmPlugin()` and mark a native button with `data-vn-confirm`, or call
`createVeneerConfirm(button)` for a button your page owns. A press of a resting button arms it instead of
acting: the gate holds back that press's page listeners, plugin routes, and native activation, such
as a form submission or a command, because it listens in the window's capture phase ahead of all of
them. The armed button shows `buildConfirmIcon`'s warning glyph and the word `describe(button)`
returns, `VeneerConfirm` by default, keeps its own classes and colors, takes `data-vn-armed`, and keeps no
less than its resting width through `holdWidth`. The word becomes the accessible name of a host
named by its content, `aria-label`, or `aria-labelledby`, and the resting name returns on disarm;
`arm.vn.confirm` fires on the button. Arming moves focus to the button, so a pointer press that did not focus it, as in Safari,
still lets Escape and focus leaving disarm it. The `when(button)` option reports whether a press of
the resting button arms it; a press it declines passes untouched and acts at once, an armed
button ignores it, and one that throws holds the press back and rethrows. A second press acts: the gate restores the resting label, fires
`disarm.vn.confirm`, and lets that press reach the page. Escape, focus leaving the button, and the
end of `duration`, `VENEER_CONFIRM_DURATION` (5000) milliseconds by default, disarm it without acting and
fire `disarm.vn.confirm`; Escape stops there, so an enclosing dialog stays open. A zero or
non-finite `duration` keeps the button armed until one of the others. A press that belongs to a
multi-click run, which a click's `detail` above 1 reads, stays held back, so a double click never
acts; a keyboard press carries no such run, so Enter or Space confirms at any pace. A disabled or
`aria-disabled` button passes untouched. The plugin adopts marked buttons at boot and a later one
on its first pointer press, focus, or key press; a click that reaches a button the scope has not
yet adopted arms it through the click route, after earlier plugins' routes for that click have run.
A host that isn't a native button throws `CONFIRM_BUTTON`. Teardown restores the resting label
without an event.

The gate announces nothing itself beyond the changed name: subscribe to `arm` and `disarm` and
write the consequence into a live region the page owns, as Workspace does in its status line. Gate a
button-triggered destructive action this way rather than with a confirmation dialog.

| Event               | Detail | Behavior                                                                             |
| ------------------- | ------ | ------------------------------------------------------------------------------------ |
| `arm.vn.confirm`    | none   | Fires on the button after it shows its confirmation label.                           |
| `disarm.vn.confirm` | none   | Fires on the button after its resting label returns, before a confirming press acts. |

The `arms on the first click, holds the press back, and acts on the second click`,
`holds back the second click of a double click without acting`,
`arms by Enter and acts on a later Space with no timing demand`,
`disarms on Escape without acting or reaching an enclosing listener`,
`disarms when focus leaves and when its window ends`,
`keeps an armed button at least as wide as its resting label`,
`restores the resting label on destroy and stays inert`,
`reads the armed word over an aria-labelledby name and restores it on disarm`,
`holds the press back and rethrows when the when option throws`,
`has armed before the arm event moves focus`, and
`leaves nothing held when describe throws and arms on the next press` cases drive the
[confirmation proofs](../tests/src/browser/VeneerConfirm.test.ts). The
`adopts confirmation buttons at boot and on first contact and gates the first press` case reads the
plugin; see the [plugin proofs](../tests/src/browser/plugins.test.ts).

### Follow log

Compose `createVeneerFollowPlugin()` and load the styles sheet. Mark a focusable scroll host with
`data-vn-follow` and give it a final direct child with `data-vn-follow-end`. The CSS excludes entries
from scroll anchoring and makes the end sentinel the initial scroll target. Appended entries and
streaming text stay followed while the reader is at the end; scrolling up leaves the reader alone.
Keep chronological DOM order.

Place a named `button[command="--follow"][commandfor="LOG_ID"]` outside the host. Jump scrolls to
the sentinel and focuses the host before the engine hides that button. The surface's smooth scroll
becomes instant under reduced motion. `following` and the present-only `data-vn-following` attribute
reflect the last `scrollend` reading; arrival emits `follow.vn.follow`, and departure emits
`leave.vn.follow`. `VeneerHold` restores the outside buttons' authored `hidden` values on teardown.
The page chooses `role="log"`, `aria-live`, and `aria-busy`; the engine writes none of them.
An unmarked host or missing final sentinel throws `FOLLOW_ANATOMY`.

The `follows appended and streaming content and leaves a reader above the end alone` and
`jumps instantly with reduced motion and restores borrowed attributes on destroy` cases exercise
the [follow controller](../tests/src/browser/VeneerFollow.test.ts). The reference fragment is
`app/browser/sections/follow-log.html`. `app/browser/Reference.ts` composes the plugin and appends
a finite word-stream sample through Stream dispatch update. The specimen leaves no padding after
the end sentinel so Jump reaches the scroll boundary. The journey `clears the destination search
and reaches the chronological follow specimen` proves following, reading earlier entries while
another update streams, and Jump's focus return.

### Clear command

Lead with `type="search"` for an Autocomplete search field. A named Clear button uses
`command="--clear"` and `commandfor="INPUT_ID"`. With the styles sheet loaded, a `type="search"`
field that a `--clear` button follows inside the same parent shows no native cancel control, so the
field keeps one clear control; a search field without that button keeps the browser's own. The
`hides the native cancel control only on a search field that a Clear button follows` case reads the
rule against every search field in the showcase; see the
[guard proofs](../tests/app/browser/Showcase.test.ts).
The Autocomplete plugin empties the field and dispatches `input` and `change` through the existing
settle path. The Combobox plugin calls `clear()` so the borrowed select and its input stay aligned.
Both return focus to the input and ignore readonly or disabled inputs, including disabled fieldsets.
The Autocomplete plugin also clears a plain text or search input without constructing a listbox.
It dispatches `input`, then `search` for a search input, and returns focus. It leaves enhanced
Tags inputs and unrelated input types alone. Mail and Workspace use this route for their visible
Clear buttons.
The button can share an `.input-group` with the input; keep the popup frame outside that group.
The `clears an autocomplete command through input settling and returns focus` and
`clears a combobox command through its select and returns focus` cases pin the routes in the
[plugin proofs](../tests/src/browser/plugins.test.ts).

The Clear button reference shows each route in its own figure: the Autocomplete field, a Combobox
field whose button names the visible text input in `commandfor`, plain text and search inputs, and
a read-only and a disabled input that Clear leaves unchanged. The
`clears a combobox and a plain input and leaves a read-only input alone` journey places
`clear-command-combobox` and `clear-command-guard`.

### Copy lifecycle

| Event              | Detail                               | Behavior                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `copy.vn.copier`   | `text`                               | Fires on the host before the write. Preventing it leaves the clipboard unchanged and emits no result.                                                                                                                                                                                                                                                                          |
| `result.vn.copier` | `text`, with `error` only on failure | Fires on the host after the write settles. A failure carries a `DOMException`: the platform's rejection; after selection copying fails, a `NotAllowedError` in an insecure context or a `NotSupportedError` when a secure context has no clipboard API; or an `UnknownError` that wraps any other rejection value. The copy promise resolves without throwing into the router. |

The asynchronous write needs a secure context and user activation or the `clipboard-write` permission. When selection copying doesn't succeed, the result carries a `NotAllowedError` exception with the message “The clipboard needs a secure context” in an insecure context, and a `NotSupportedError` exception with the message “This browser does not support the clipboard API” when a secure context has no clipboard API. When the clipboard API exists in a secure context, the copier tries its asynchronous `writeText` method first. In an insecure context, when the API is absent, or when the write rejects, the copier tries the selection path through `execCommand('copy')` while transient activation remains, because that path doesn't require a secure context.
The selection path inserts its temporary text area directly after the host, so it copies inside an active focus trap that contains the host. When the text area can't take focus, or a page `copy` listener cancels the event, the selection path fails, and the result carries the error that sent the copier to that path. After transient activation expires, a rejected write reports that rejection and leaves the document and its focus unchanged.
The page owns read-back and its separate permission requirements.
Destroying a controller releases its registry entry and hooks and suppresses pending result
notifications; a write already handed to the platform cannot be recalled.

The [module proofs](../tests/src/browser/VeneerCopier.test.ts) read copied text by a real paste,
cover value whitespace, trimmed text, empty text, prevention, teardown, and a real permission
rejection. The `copies through the selection fallback inside an active focus trap` case reads the
trapped copy by a real paste, and the
`reports refusal when a page copy listener cancels the selection fallback` case reads a
`NotSupportedError` and pastes no host text. The
`reports a NotAllowedError DOMException without activation in an insecure context` and
`reports a NotSupportedError DOMException without activation when a secure context has no clipboard API`
cases read each controller refusal with its message. The
`reports the platform write rejection after transient activation expires` case reads the
rejection that a direct platform write reports, and the
`leaves the document untouched when the write rejects after transient activation expires` case
records no document mutation and no focus change. The [routing proofs](../tests/src/browser/plugins.test.ts) drive a native click,
check its command and source, and prove the composition boundary and nested scope.
The [purity proof](../tests/src/browser/index.test.ts) reads the Bootstrap implementation source and pins the
Bootstrap plugin order. The [factory proof](../tests/src/browser/factories.test.ts) checks
configured identity and replacement after destruction.

### Fullscreen toggle

Compose `createVeneerFullscreenPlugin()` beside the page's Bootstrap plugins. A button with
`commandfor="HOST_ID"`, `command="--fullscreen"`, and `aria-pressed="false"` toggles the host
whose `id` is `HOST_ID`. The host can be a media box, a card, or a section. Keep the exit
button inside the host so it remains reachable in fullscreen. This markup places the control
inside a section.

```text
<section id="preview">
	<button type="button" commandfor="preview" command="--fullscreen" aria-pressed="false">
		VeneerFullscreen
	</button>
</section>
```

The plugin routes the click through the platform's `commandForElement`. The native `command`
event still reaches the host's listeners; another command acquires no controller.
`createVeneerFullscreen(host)` exposes `enter()`, `exit()`, `toggle()`, and the platform-derived
`active` property. Entry requests `navigationUI: 'hide'`. Exit only acts while that host is
the document's fullscreen element. At each change, the plugin discovers every button with
`command="--fullscreen"` that is bound to the host in its document and updates `aria-pressed`,
including buttons added after entry. A button bound to the same host by another command keeps
its own `aria-pressed` value, as the `writes active state only onto --fullscreen buttons` case
pins.

The host receives these notifications.

| Event                  | Detail           | Behavior                                                                                           |
| ---------------------- | ---------------- | -------------------------------------------------------------------------------------------------- |
| `enter.vn.fullscreen`  | None             | Fires before the request. Prevention cancels entry.                                                |
| `exit.vn.fullscreen`   | None             | Fires before exit. Prevention keeps the session.                                                   |
| `change.vn.fullscreen` | `active`         | Reports entry or departure, including a platform exit.                                             |
| `error.vn.fullscreen`  | `error: unknown` | Carries the unchanged promise rejection value. An external native error event carries `undefined`. |

The `enter()` and `exit()` methods settle after the host's change notification, so a caller that
awaits them reads the button's `aria-pressed` current, as the `emits its change before enter and exit settle when the platform resolves ahead of fullscreenchange` case proves.

Entry requires transient user activation and permission to use fullscreen. A frame's permissions
policy can deny the feature; `allow="fullscreen 'none'"` is the refusal fixture. Omitting
`allowfullscreen` and `allow` inherits the default allowlist and does not by itself prove denial.
A disconnected host also refuses entry. The controller reports rejection without retrying or
throwing into the router. Chromium 141 and 153 reject the policy-denied request with a `TypeError`
whose message is `Disallowed by permissions policy`. Its later native `fullscreenerror` event
adds no second notification. A native error from the page's own request has no error payload;
the controller relays it with `error: undefined`.

The module ships no stylesheet. This optional host recipe keeps the background on the body token
and permits overflow while fullscreen.

```css
:fullscreen {
	background-color: var(--bs-body-bg);
	overflow: auto;
}
```

The showcase uses `bg-body overflow-auto` on its host for these declarations. Destroying a
controller releases its registry entry and listeners and suppresses pending notifications.
A session already granted remains with the platform; teardown does not call `exitFullscreen()`.

The [controller proofs](../tests/src/browser/VeneerFullscreen.test.ts) read vetoes,
policy and disconnected-host refusals, error deduplication, external native errors, platform exit,
and teardown. The [routing proofs](../tests/src/browser/plugins.test.ts) read trusted
click entry and exit, event order, every bound button, the native command, and listener ownership.
The [factory proof](../tests/src/browser/factories.test.ts) checks configured identity
and replacement. The [purity proof](../tests/src/browser/index.test.ts) pins the
Bootstrap plugin order and excludes fullscreen tokens from its implementation files.

### Toast stack

Compose `createVeneerToasterPlugin()` explicitly with the Bootstrap plugins. A `[data-vn-toaster]` host adopts its direct `.toast` children, including renderer insertions, and `createVeneerToaster(host).push({ text })` clones its direct `template[data-vn-toast]`. The template contains one `.toast` with a `[data-vn-toast-text]` text slot. The engine writes text without interpreting HTML. An adopted toast carrying `aria-live`, `role="status"`, or `role="alert"`, on itself or a descendant, is refused. A toast with an existing registered controller is also refused, so timers have one owner.

`limit` overrides `data-vn-limit` and defaults to 3. Capacity is a positive integer. Waiting toasts remain hidden; `[data-vn-toaster-more]` receives `describe(count)`, whose English default is `N more`, and the host receives `data-vn-hidden-count`. A cancelled `admit.vn.toaster` leaves an authored toast hidden and removes a refused clone. `release.vn.toaster` follows a completed hide and cannot be cancelled. The engine destroys the released controller and removes only a cloned toast. Renderer removal destroys the controller without removing authored content. Remove and reinsert an authored toast to queue it again.

The stack mounts an empty polite `output` and an assertive region at boot, before any fill. `severity: 'alert'` or `data-vn-severity="alert"` selects the assertive channel; the default is `status`. The engine clears a channel before filling it in a later task and serializes messages in that channel. `silent: true` or `data-vn-silent` suppresses a toast's announcement. Neither admission nor dismissal moves focus. The `composables/_toaster.scss` partial paints a
`[data-vn-toaster] > [data-vn-severity='alert']` with the danger subtle triad through the toast's own
`--bs-toast-*` variables and leaves a status toast on Bootstrap's values. Keep alert copy urgent but
transient; an error that needs action belongs in the page, not in a toast.

The stack disables each Toast's automatic timer and owns the remaining delay. Hover or focus anywhere in the stack pauses every timer; both must leave before timers resume. The default delay is 5000 ms. An alert or a toast containing an interactive control other than its dismiss button persists. An explicit `push` delay or `data-bs-autohide="true"` opts such a toast into automatic dismissal; `data-bs-autohide="false"` keeps any authored toast. `overlay: true`, or the host's `data-vn-overlay`, holds admission and timers while a surface carries the engine's `aria-modal="true"` state. This queue hold preserves existing visible receipts. A standalone Toast instead takes `dismiss: { overlay: true }` to hide on bubbling `show.bs.modal` and `show.bs.offcanvas`; its default follows Bootstrap.

The [stack proof](../tests/src/browser/VeneerToaster.test.ts) cases `adopts a bounded stack, counts waiting toasts, and keeps authored nodes on release`, `mounts live channels before filling, clears identical repeats, and keeps silent and alert policy`, and `holds every timer until both pointer and keyboard leave the stack` prove capacity, live channels, and shared holding. `holds admission under an open modal and resumes after it releases aria-modal` proves the overlay option. The reference section is `toaster`.

The reference's push controls call `push()` with the authored text, severity, and silent flag.
The journey `opens the toast stack reference and its receipt dialog` proves the visible limit,
waiting count, silent receipt, persistent alert, and a queued receipt admitted after its dialog closes.

The Clipboard copy, Fullscreen, Wake lock, Relative time, Log tail, and Toast queue references each
end with an Options and events figure. The figure lists the options, the markup attributes, and the
events of its section, and marks each cancelable event. It is a definition list, so it adds no
scroll region.

### Sortable list

`VeneerDragOptions.describe` supplies the output name when called without a move and the accepted move sentence otherwise. `describeDragMove` supplies the English default. The engine clears the output before filling it in a later task, cancels an obsolete fill after a renderer change, and cancels pending fills on destruction. The `clears before repeating a move sentence and describes the output and outcome` case proves the wording and clear-before-fill sequence.

Compose `createVeneerDragPlugin()` to boot each `[data-vn-drag]` host. Its direct children are the
items. The controller places its owned `output[aria-live="polite"]` element immediately after
the host, with the accessible name `Sort status`, and removes it on teardown. Before an
announcement, the controller restores the output to that position if it has moved or been removed.
A move into another host of the group writes its sentence on the target's output and clears the
source's output, because the source no longer holds the items its earlier sentence reported; the
`clears the source output after a move into another host and keeps its own sentence through a reorder`
case reads both outputs, and a reorder inside one host keeps that host's sentence; see the
[Drag proofs](../tests/src/browser/VeneerDrag.test.ts).
The controller observes the host's direct children and clears the output when they differ in
membership or order from the children its last sentence counted, because the sentence then names a
position the list no longer holds; a re-append of the same nodes in the same order keeps it. The
`clears a host sentence when its children change outside the engine and keeps it through a same-order re-append`
case reads the append, the reorder, and the control.
Use a `ul` or `ol` host with `li` items, or a `div` host with `role="list"` and children with
`role="listitem"`. The owned output stays outside the item indexes and list ownership.
Hosts whose `data-vn-drag` values are equal and non-empty form a group, and an item can move
between the hosts of its group. An empty value forms no group, so that host accepts only its own
items. The group order is the hosts' document order. No payload and no shared record carry
transferred members. On the native path, the target host admits the element its group's source marked
with `data-vn-dragging`, and only while the source controller's native session holds the anchor.
On the touch and pen path, the source controller hit-tests its own session's point and finds the
target host itself.

Selection belongs to your application. Pass the optional `selection` resolver to `createVeneerDrag` or
`createVeneerDragPlugin`; it receives only the source host and returns selected direct children. Drag
validates the whole collection before choosing members: duplicates, foreign or non-HTML children,
disabled children, and a throwing resolver refuse preparation. When the collection contains the
anchor, Drag takes that selection in source DOM order; otherwise it takes the anchor alone.
Without a resolver, every move is a singleton. Target selection never participates.

The exported `VeneerDragSession` snapshot holds the anchor, ordered members, original `from` indexes,
all source children, all source keys under model ownership, and the initial focused element.
Its object and arrays are frozen before `start`; changing application selection during a gesture
does not change membership. The DOM elements themselves remain live. Source child order and
model keys must still match the snapshot when the move begins. The anchor can be any member,
including a later member; group order and focus do not make it the first member.

Write `draggable="true"` on each item or on its grip handle. The module never adds or removes
that attribute. A handle limits the grab to that handle and uses the whole item's drag image
at the grab offset. An `input`, `textarea`, `select`, `button`, `a[href]`, or `contenteditable`
descendant refuses a grab unless it is the handle. Give an item `tabindex="0"`, or use a
focusable handle such as a button. An item with `aria-disabled="true"` refuses pointer,
keyboard, and command moves and remains a slot neighbor. Selection members also refuse a
disabled property or attribute and Bootstrap's `disabled` class. This markup supplies a handle, command buttons, and
keyboard focus stops.

```text
<ul id="priorities" data-vn-drag class="list-group" aria-label="Priorities">
	<li class="list-group-item">
		<button type="button" draggable="true" aria-label="Move Review orders">⠿</button>
		<button type="button" command="--previous" commandfor="priorities" aria-label="Move Review orders up">↑</button>
		<button type="button" command="--next" commandfor="priorities" aria-label="Move Review orders down">↓</button>
		Review orders
	</li>
	<li class="list-group-item">
		<button type="button" draggable="true" aria-label="Move Prepare labels">⠿</button>
		<button type="button" command="--previous" commandfor="priorities" aria-label="Move Prepare labels up">↑</button>
		<button type="button" command="--next" commandfor="priorities" aria-label="Move Prepare labels down">↓</button>
		Prepare labels
	</li>
</ul>
```

Alt+ArrowUp and Alt+ArrowDown move the prepared members across the nearest unselected sibling
outside their original span, without wrapping. Noncontiguous members compact into one block
while keeping their original order. A row axis
uses Alt+ArrowLeft and Alt+ArrowRight. The host's computed flex direction, writing mode, and
direction determine the axis and its orientation. Other modifiers and composing input leave
the list alone. An out-of-range press emits no events. Each completed move keeps focus and
announces `Moved to position N of M` for a singleton or `Moved to K items, positions N–P of M`
for a group. The positions are one-based, `K` counts the members, and `M` counts the resulting
host children. Announcements follow verified acceptance.

In a host group, the Alt+Arrow pair that crosses the list axis moves the prepared members to the previous
or next host in document order: Alt+ArrowLeft and Alt+ArrowRight for a column axis, and
Alt+ArrowUp and Alt+ArrowDown for a row axis. The pair reads document order, not the hosts'
on-screen placement. A group host inserted after boot takes part, as the
`crosses into a group host inserted after boot by Alt+ArrowRight and --forward` case pins, and a
group host nested inside the moved item is skipped, as the
`skips a group host nested inside the moved item for crossing keys, --forward, and a native drop`
case pins. Every host nested inside any member is skipped. The group takes its earliest original
source index in the target host, clamped to that host's length,
and focus stays on the handle. A press at either end of the group emits no events. A host outside
every group leaves the crossing pair alone. A crossing key that finds no host to reach, at either
end of the group or outside every group, keeps its default action, as the
`refuses the crossing keys and the transfer commands between hosts with $name` case pins. The
target host writes its own announcement as
`Moved to LIST, position N of M`, where `LIST` is the target's `aria-labelledby` text or, without
one, its `aria-label` value. A target with neither label announces `Moved to position N of M`. Group moves use
`Moved to LIST, K items, positions N–P of M`, omitting `LIST` when it has no label.

Command buttons provide the single-pointer path for WCAG 2.5.7 without dragging or Alt chords.
Place a `button[command][commandfor]` inside an item and point its `commandfor` attribute at
the host's `id`. The route uses the button's `commandForElement` reference when the platform
provides it; otherwise, it resolves the attribute through the button's owner document.
The target must be a `[data-vn-drag]` host in the button's realm. The anchor is the
button's ancestor that is a direct child of that host. A button outside an item, or a target
that isn't a sortable host, does nothing. Command buttons need no `draggable` attribute.

The `command` attribute accepts `--previous`, `--next`, `--first`, `--last`, `--backward`, and
`--forward` exactly. These commands move in DOM order regardless of the host's writing mode,
direction, or flex reversal. Previous/Next cross the nearest unselected sibling outside the
selected span. First/Last compact the members at the respective edge, including a noncontiguous
selection that already touches that edge. No-op detection compares the complete resulting order.
The `--backward` and `--forward` commands move the members to the
previous or next host of its group, as the crossing keys do, with the same inserted and nested
hosts. A transfer leaves each button's
`commandfor` attribute naming the host the item left, so the route accepts a `commandfor` value
that names any host of the group and serves the host that holds the button's item. A command that
leaves the complete order unchanged or moves beyond either end emits
nothing, as does an unknown command. Each admitted command emits `start`, then the cancelable
`move` with `by: 'command'`, then `end`. A prevented `start` emits nothing further; a prevented
`move` withholds controller movement and commit. It ends with `outcome: 'unchanged'` when the
participating orders still match their snapshots, or `outcome: 'interrupted'` after interference.
Prevention does not roll back a listener's changes. A completed
move keeps focus on the button and writes the same position announcement as the pointer and
keyboard paths. Alt+Home and Alt+End aren't sortable commands.

The native path accepts a session that started in the same host or in a host of its group,
except on a group host nested inside any member. It sets both transfer effects to `move`,
writes no payload, and refuses external text and files. While a touch or pen session holds an
item, the host also refuses an external file drag, and an external drop moves nothing and leaves
that session holding the item and the pointer capture until the finger or pen lifts, as the
`refuses an external file drag over the host while a touch session holds an item` case pins. An
unrelated native `drop` or `dragend` event also leaves the host that a touch or pen session hovers
with its over state and insertion edge, as the
`keeps a touch crossing and the target over state through an unrelated native drop` case pins.
A drop on a group host moves the members into that host at the hovered slot. Item midpoints resolve
the insertion slot throughout the host, including padding, gaps, and items with
`pointer-events: none`. The axis is read from computed style for each hover and drop.
The `findSlot` helper makes this decision from readonly rectangles, a point, the axis, and the
readonly `sources` indexes. It removes all those rectangles before returning the insertion index
and adjacent physical edge. An empty `sources` array includes every target rectangle for a
cross-host move. Duplicate, fractional, and out-of-range source indexes return `undefined`; the
helper does not decide no-ops. Drag compares the complete projected order and suppresses the
indicator for an unchanged order.
The indicator marks the leading edge of the next item, or the trailing edge of the last item
at the end. The attribute changes only when the adjacent item or edge changes.
A leave across a nested child keeps the insertion state. A leave out of the host clears the
indicator and the host's over state. A drop outside requests no move. A refused move performs
no further controller movement; listener or DOM-reaction changes can still yield interruption.
Escape ends a session on either path
when its key event reaches the controller. During native dragging, injected Escape reaches
no document listener in the Chromium proofs; physical Escape cancellation remains unestablished.
See the Escape row in Native departures.

The geometry helper excludes a noncontiguous selection before counting slots:

```ts
import { findSlot } from '@orkestrel/veneer/browser'

findSlot({
	boxes: [
		{ top: 0, left: 0, width: 80, height: 40 },
		{ top: 60, left: 0, width: 80, height: 40 },
		{ top: 120, left: 0, width: 80, height: 40 },
		{ top: 180, left: 0, width: 80, height: 40 },
	],
	point: { x: 10, y: 230 },
	axis: { horizontal: false, reversed: false },
	sources: [0, 2],
}) // { index: 2, edge: 'bottom' }
```

The mouse keeps native drag and drop. Touch and pen input take the touch and pen path instead,
because HTML fires `pointercancel` at the source after `dragstart`, so one gesture can't run
both. A `pointerdown` event whose `pointerType` value is `touch` or `pen` arms a session on a
handle that a `dragstart` event would admit, with the same refusals, `aria-disabled` included.
The path also refuses a press from a pointer that isn't primary, such as a second touch, and a
press with a non-zero `button` value, as the
`refuses a touch press that lands while another touch is down and a pen press with a non-zero button`
case pins. It refuses a press while the controller already holds an armed or running session or
a grabbed item. The session starts when the pointer travels more than the `VENEER_DRAG_SLOP` constant, 15 CSS pixels, from
the press. At start, the controller captures the pointer on the host, emits the cancelable `start`
event, and writes `data-vn-dragging` on every member. The slop equals the touch click boundary of Chromium 141 and
153 at page zoom 1: an emulated touch tap that moves 15 device-independent pixels delivers a click,
and a tap that moves 16 delivers none, so a tap within the slop stays a click. Page zoom and a scaled
frame change how many device-independent pixels a CSS pixel spans, so they move the two boundaries
apart. The capture waits for the slop because Chromium 153 delivers the click of a pen tap
under capture to the capturing host. The capture sits on the host, not on the item, so a listener
that re-renders the items leaves the session's input on the host.

A finger or pen drag crosses between the hosts of its group. After the session starts, each
`pointermove` event hit-tests the point and takes the nearest `[data-vn-drag]` host around the
element there. When that host is the source host or a host of its group, the `findSlot` helper
resolves the slot in it, and the controller writes `data-vn-insert` and `data-vn-over` there as the
native path does. The nearest host alone decides: a group host nested inside any member, a host
of another group, and an element outside the hosts that covers one refuse the point, and a refused
host never passes it to a host around it. Hit testing ignores the pointer capture, so a covering
element refuses the slot as it refuses a native drop. When the point moves onto another host or off
every admitted host, the host it left loses both attributes. A group host inserted after boot takes
part, and a connected group host whose controller was destroyed gets a fresh controller on the next
admitted hit. The module has no disabled-host feature: hit testing reads the element behind an
`inert` host on both paths, so that host takes no drop.

The `pointerup` event moves the members into the admitted host under the point with `by: 'pointer'`.
A release outside every admitted host, or over a refused host, ends without a DOM move. A crossing
emits the native path's events: `start` and `end` on the source host and the cancelable `move` on
the target host, and the target host writes the verified position or group-range announcement. A
`pointercancel` event, a `lostpointercapture` event on the source host before `pointerup`, Escape,
and `end()` request no further member move, release the capture, and clear the hovered host.
The terminal outcome is `unchanged` when the original orders survive, or `interrupted` otherwise.
The `end(true)` call, which the plugin makes for every native `drop` and `dragend` event, ends a
native session and leaves a touch or pen session and its hovered host in place. Teardown removes
the session attributes, clears the hovered host, and releases the capture without an `end` event,
as it does for every session. A `dragstart` event that arrives while a touch or pen session is
armed is prevented. The `--backward` and `--forward` command buttons remain a transfer that needs
no drag. No floating preview follows the pointer: every source member stays in place and carries
`data-vn-dragging` until movement, and the insertion line marks the slot.

Each `pointermove` event scrolls one container on each axis while the pointer sits in that
container's edge zone. For each axis, the walk starts at the element under the finger or pen and
moves outward: that element or its nearest ancestor that scrolls its overflow on that axis takes
the step. When that step leaves its scroll position unchanged, because the pointer sits outside its
edge zone or it can scroll no further, the walk continues outward. When no container on that chain
changes its scroll position on the axis, the walk repeats from the source host outward. A
scrollable group host under the finger therefore takes the step before any container on the source
host's chain, and a point outside every host scrolls the page while a scrollable source host keeps
still, as the `scrolls the group host under the touch on each move in its edge zone` and
`scrolls the page outside every host while a scrollable source column keeps still` cases pin. The
body counts as a scroll container only when the root element's `overflow` value isn't `visible`,
and the viewport takes the step when no element does.
Each edge zone sits on the container's box clipped to the viewport, so a container whose edge lies
past the viewport still scrolls. The `computeScroll` helper grows the step with the depth into the
zone, up to the step and within the zone depth that the `VENEER_DRAG_SCROLL` constant sets. No timer or
animation frame runs, so a finger held still at an edge scrolls no further; move it to keep
scrolling, and keep moving it in the edge zone to bring a group host that sits off screen into
reach.

The touch and pen path needs `touch-action: none` on the handle, from the `./styles` sheet or from
your own rule. Without it, the browser pans the page, fires `pointercancel`, and the session ends
with `outcome: 'unchanged'` when the original order survives. Real Android behavior is unestablished; see the Android row in Native
departures.

The host receives these events through the shared `emitEvent` dispatcher. An admitted session
emits one start, at most one move and commit, and one end; destruction suppresses the end.

| Event           | Detail                                            | Behavior                                                                                                                                                                                                                                                                                                                            |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start.vn.drag` | `anchor`, `members`                               | Fires on the source before admission. Ordered membership is frozen; prevention refuses the session.                                                                                                                                                                                                                                 |
| `move.vn.drag`  | `anchor`, `members`, `source`, `from`, `to`, `by` | Fires on the target before movement. The readonly `from` array holds original source indexes; `to` is the target slot after removing all members. Prevention withholds controller movement and commit, without rolling back listener changes.                                                                                       |
| `end.vn.drag`   | `anchor`, `members`, `outcome`                    | Fires on the source after an admitted session. `moved` means the accepted complete order was verified; `unchanged` means the original participating orders survived; `interrupted` means acceptance failed and an order differs. Native `drop` and `dragend` leave touch and pen sessions active. Destruction suppresses the event. |

The move uses the platform's state-preserving `moveBefore` method. When that method is absent
or throws a `DOMException`, the controller attempts `insertBefore` and restores focus with
`preventScroll`. See the [DOM move contract](https://dom.spec.whatwg.org/#dom-parentnode-movebefore).
Chromium 141 and 153 ship `moveBefore`, so the `insertBefore` fallback has no proof under this
harness. The fixtures don't replace platform methods. The fallback cannot promise every state
preserved by an atomic move. An idle controller holds no listeners: its plugin routes
`pointerdown`, the native drag events, `keydown`, and clicks on command buttons through the scope.
A touch or pen session listens on the document for `pointermove`, `pointerup`, `pointercancel`,
and `lostpointercapture` events, because a pen has no implicit capture before the slop, and
removes those listeners when the session ends, as the
`adds four document pointer listeners for a touch session and removes them when it ends by %s`
cases pin for a release, Escape, and `destroy()`.
`receive(event, item)` is the same input boundary for an explicit `createVeneerDrag(host)` consumer that
owns routing.
Pass the host itself for `dragenter`, `dragover`, `dragleave`, and `drop` events on host space;
grab, end, pointer press, keyboard, and command routes take a direct child.

For application-owned ordering, pass a shared `commit` callback to `createVeneerDragPlugin` before
booting the scope. Every direct child carries a unique nonempty `data-vn-key`. The callback
receives one frozen `VeneerDragProposal` after an unprevented move event. Its `anchor` is the grabbed
key, `keys` contains the members in source order, and `from` contains their original source
indexes. `source` and `target` identify the hosts; `to` is the target slot after removing all
members, and `before` is the following unselected key or `undefined` when appending. `by` names
the input. Remove all proposed keys from the source and insert them together in the target.
Render those complete orders synchronously, then return true. Returning false refuses acceptance.
A true return produces `outcome: 'moved'` and an announcement only after both rendered key orders
match exactly. Preserve keyed nodes to retain control state; the controller restores a retained
focused descendant, or the replacement anchor's draggable descendant or focusable row.
The callback owns its changes, including recovery after rejection or an exception; Drag does
not roll them back. Both controllers reject reentrant movement while the move event, commit,
and DOM reactions run. DOM-owned movement checks each intermediate projection and the final
order; interference stops the remaining moves without promising rollback. A reentrant `end()`
waits for mutation to unwind before notifying; destruction releases resources immediately and
suppresses notification. Async persistence follows the application commit rather than becoming
another ordering owner.

Model-owned peers must share the same callback. They never transfer to a DOM-owned list or an
uninitialized model peer. A scoped controller discovers peers only within its nearest live
scope, including when a nested scope has no drag plugin. An explicit factory remains an
unscoped controller whose consumer owns routing. Missing, repeated, or observer-changed keys
refuse the proposal before the callback. DOM-owned lists do not require keys.

The module exposes these data attributes, and the `./styles` sheet paints each one.

| Attribute          | Location                        | Values and behavior                                                                                                                                                                                           |
| ------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-vn-drag`     | Host                            | Presence boots the composed plugin; equal non-empty values form a group.                                                                                                                                      |
| `data-vn-key`      | Direct child in model ownership | Stable nonempty identity, unique across the participating lists.                                                                                                                                              |
| `data-vn-dragging` | Every source member             | Empty during the admitted session; removed when the session ends.                                                                                                                                             |
| `data-vn-insert`   | Item adjacent to the slot       | `top`, `right`, `bottom`, or `left` names the physical insertion edge; absent when the complete projected order is unchanged.                                                                                 |
| `data-vn-over`     | Host                            | Empty while an admitted drag is over the host; removed on an outside leave or session end. Sessions share it: when two hover one host, the end or departure of either removes it until the other's next move. |

An empty host refuses external drags and drags from outside its group. An empty group host accepts
the prepared members from its group at index 0 on either path, as the
`drops by touch into an empty group host and names the target in the announcement` case pins for
the touch and pen path.

The `./styles` sheet paints the sortable through its drag partials. The
`src/styles/surfaces/_drag.scss` partial writes the `surfaces` layer and keys on the markup alone,
so it applies before any script runs. The `src/styles/composables/_drag.scss` partial writes the
`composables` layer and keys on the state attributes the controller writes. The
`src/styles/modifiers/_drag.scss` partial writes the `modifiers` layer and keys on the `drag-KEY`
variant classes, where `KEY` names a key of Bootstrap's `$theme-colors` map. Each layer follows the
`bootstrap` layer, so each rule wins over Bootstrap's normal declarations by layer order, with no
`!important` declaration and no added specificity. The following table lists each rule:

| Selectors                                                                      | Layer         | Result                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[data-vn-drag] > [draggable='true']`, `[data-vn-drag] > * [draggable='true']` | `surfaces`    | A handle inside a host item takes `cursor: grab`, `touch-action: none`, and `user-select: none`. A handle inside an `[aria-disabled='true']` item takes `cursor: default`.                                           |
| `[data-vn-drag] > [data-vn-dragging]`                                          | `composables` | Each source member takes `opacity: var(--vn-drag-opacity)` through the `transition` mixin, which writes `transition: none` under `prefers-reduced-motion: reduce`.                                                   |
| `[data-vn-drag] > [data-vn-insert]`                                            | `composables` | The item's `::after` pseudo-element draws the line as a border of `--vn-drag-size` on the edge the attribute names. It is absolutely positioned, takes no pointer events, and stacks over `.list-group-item.active`. |
| `[data-vn-drag]:not([data-vn-drag='']):not(:has(> *))`                         | `surfaces`    | An empty group host takes a `min-block-size` of one list-group item's content height, so it keeps an area that can receive a drop.                                                                                   |
| `[data-vn-drag][data-vn-over]`                                                 | `composables` | The host takes a background of the line color mixed with `transparent` in the `oklab` space.                                                                                                                         |
| `[data-vn-drag][data-vn-over]:not(:has(> *))`                                  | `composables` | An empty host takes a dashed outline of `--vn-drag-size` in the line color.                                                                                                                                          |
| `[data-vn-drag].drag-KEY`, `[data-vn-drag].drag-KEY > [data-bs-theme]`         | `modifiers`   | One rule per key sets `--vn-drag-color` to `var(--bs-KEY-text-emphasis)` on the host and on each direct item that carries its own `data-bs-theme`, so that item resolves the color in its own color mode.            |

The line uses `::after` because `.list-group-numbered` owns `::before`, and it uses a border
because a border keeps the item's box and survives forced colors. The item keeps its box, its
numbered marker, and its corner radii with the attribute on. The partials declare the following
component-scoped properties on the `[data-vn-drag]` host, and you can override each one on the host:

| Property            | Default                                   | Use                                                                        |
| ------------------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| `--vn-drag-color`   | None on a host without a `drag-KEY` class | The color of the insertion line, the over tint, and the empty-host outline |
| `--vn-drag-size`    | `calc(var(--bs-border-width) * 2)`        | The width of the insertion line and the empty-host outline                 |
| `--vn-drag-opacity` | `0.5`                                     | The opacity of each source member                                          |

The line color resolves on the item through
`var(--vn-drag-color, var(--bs-list-group-active-bg, var(--bs-primary)))`, and the over tint and
the empty-host outline resolve the same chain on the host. A `drag-KEY` class on the host sets
`--vn-drag-color` to the text-emphasis color of its key, and § Styles sheet lists the classes. On a
host without one, the sheet declares no `--vn-drag-color` property, so the chain falls to
Bootstrap's tokens. Bootstrap's `.list-group` class sets `--bs-list-group-active-bg` to `#0d6efd`,
and each `list-group-item-KEY` class sets it again on its item to that key's text-emphasis color,
so a contextual item retints its line with no per-key rule. On an `.active` item the line uses
`--bs-list-group-active-color`, which contrasts with the active background.

The line color on an item resolves through the following steps, and the first step that applies
wins:

1. Under `forced-colors: active`, the line takes `Highlight`.
2. On an `.active` item, the line takes `--bs-list-group-active-color`.
3. Your unlayered or inline `--vn-drag-color` declaration on the item applies next.
4. On an item that carries its own `data-bs-theme` inside a host with a `drag-KEY` class, the
   class rule applies next and resolves the key in the item's color mode.
5. The host's own `--vn-drag-color` applies next: your unlayered or inline declaration or a
   `utilities` declaration first, then the `drag-KEY` class, then a declaration in an earlier
   layer such as `composables`.
6. A `--vn-drag-color` value that the host inherits from an ancestor, such as an outer colored
   host, applies next.
7. The item's `--bs-list-group-active-bg` token applies next: a `list-group-item-KEY` class's
   text-emphasis color, or else the `#0d6efd` value of `.list-group`.
8. The `--bs-primary` token applies last.

A host class wins over Bootstrap's contextual classes. On a host without a `drag-KEY` class, a
`list-group-item-KEY` class colors its own item's line along with its fill. On a host with one, the
line takes the host's color on every item that isn't `.active`, a contextual item included, while
Bootstrap keeps painting that item's text, fill, and border. A `drag-KEY` class on an item does
nothing, because each selector compounds the class on the host attribute, so color one item through
its `list-group-item-KEY` class or your own `--vn-drag-color` declaration. The over tint and the
empty-host outline resolve on the host, where no item class reaches, so the host class is the one
markup path to their color.

The variant classes have the following limits. The
`keeps an unlisted class, an item class, nested hosts, a grouped neighbor, a background utility, and an author declaration on their documented colors`
case reads the unlisted class, the grouped neighbor, the nested hosts, the author declaration, and
the background utility that the list names:

- A host takes one color. Give it one `drag-KEY` class; with two, the key later in the map wins,
  because both rules share one specificity and the partial writes them in map order. Each host of
  a group resolves its own color, so a transfer paints the target host's color, and a grouped
  neighbor without a class keeps the default chain.
- A class outside the key list, a misspelled one included, matches no rule and leaves the default
  chain in place, with no refusal.
- An item that carries a `list-group-item-KEY` class and its own `data-bs-theme` takes the host's
  key in the item's color mode, where Bootstrap paints that item, and its line holds 3:1 against
  its background, as the
  `resolves a colored host's line in the color mode of an item that carries its own` case reads.
- A plain `list-group-item` that carries its own `data-bs-theme` keeps the host mode's background,
  because Bootstrap resolves that background on the `.list-group` host, while its line takes the
  key in the item's mode. The
  `resolves a colored host's line in the color mode of an item that carries its own` case logs
  ratios from 1.05 to 2.53 between that line and that background under Chromium 141 and 153,
  under the 3:1 that WCAG 2.2 asks of a state graphic. Carry `data-bs-theme` on the host instead,
  or give the item a `list-group-item-KEY` class so that Bootstrap paints it in its own mode.
- An uncolored host nested in a colored host's item inherits the outer key. Declare
  `--vn-drag-color: initial` on the nested host to restore its default chain, because the initial
  value of a custom property makes `var()` take its fallback. A nested host with its own class
  keeps that key on its items.
- Your unlayered `--vn-drag-color` declaration on a colored host stops at an item that carries its
  own `data-bs-theme`, which keeps the class's color. Remove the class when you declare your own
  color on the host.
- A `bg-KEY` class on a colored host keeps its background under `data-vn-over`, because Bootstrap
  writes each utility as an `!important` declaration outside every layer.
- In light mode, the `light` and `dark` keys draw one line color, `#495057`; in dark mode they
  differ. In light mode, `primary` draws `#052c65`, darker than the `#0d6efd` line of a host
  without a class; in dark mode it draws `#6ea8fe`. The
  `recolors the line, the over tint, and the empty outline for every theme color on every list-group variant`
  case reads both pairs.

Under `forced-colors: active`, the line and the empty-host outline use the `Highlight` system
color for every key. Forced colors replace a background color with the system background color and
keep only its alpha channel (see
[CSS Color Adjustment Module Level 1](https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties)),
so the over tint computes to `rgba(255, 255, 255, 0.15)` for every key and for a host without a
class under Chromium 141 and 153, as the `paints every theme color alike under forced colors` case
logs. Every key therefore renders alike under forced colors. A variant is decoration: give a
colored list its meaning in its accessible name and its text, never in its color alone, as WCAG 2.2
asks (see
[Understanding SC 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).
No rule draws with `box-shadow`, which forced colors remove. Bootstrap writes each utility as an
`!important` declaration outside every layer, so a utility on the same element and property wins
over these rules: an author `opacity-25` class on a dragged item keeps its opacity.

The [surface proofs](../tests/src/styles/surfaces/drag.test.ts) and the
[composable proofs](../tests/src/styles/composables/drag.test.ts) run under Chromium 141 and 153
with the built `./bootstrap` and `./styles` sheets adopted. They render a variation matrix built
from `CLASS_NAMES.bootstrap`: the plain, flush, numbered, and horizontal list groups, each
`list-group-horizontal-BREAKPOINT` class at the widths on both sides of its boundary in the
Bootstrap sheet, each `list-group-item-*` class, `.active`, and `.disabled`, in the light and
dark modes. The proofs set the state attributes directly, because the attributes are the contract.
The `sets the grab cursor, touch action, and selection on every handle of every list-group variant`
case reads the handles, and the
`draws the line on the named edge of every list-group variant without moving the item` case reads
the line's width, color, and geometry on every edge of every cell. The
`dims the dragged item through the transition mixin, stops it under reduced motion, and yields to an author opacity utility`
case reads the dim, the reduced-motion transition, and the utility yield. The
`keeps the line in the system highlight under forced colors, where a box-shadow line vanishes` case
and the `tints the over host and outlines an empty one, in the system highlight under forced colors`
case read the forced-colors paint.

The [modifier proofs](../tests/src/styles/modifiers/drag.test.ts) run on the same matrix under
Chromium 141 and 153 and take the keys from the `theme-colors` entry of the
`tests/fixtures/bootstrap/maps.json` fixture, as the following list states:

- The `recolors the line, the over tint, and the empty outline for every theme color on every list-group variant`
  case reads each key's line on every edge, its over tint, and its empty-host outline in both color
  modes.
- The `holds 3:1 between every color line and its item background in both modes` case reads the
  contrast of every key's line against every item that isn't active.
- The `resolves a colored host's line in the color mode of an item that carries its own` case reads
  both island kinds and logs the plain-island ratios.
- The `keeps an unlisted class, an item class, nested hosts, a grouped neighbor, a background utility, and an author declaration on their documented colors`
  case reads the limits it names.
- The `keeps the class color over a composables declaration and yields to a utilities declaration`
  case reads the layer order.
- The `paints every theme color alike under forced colors` case reads `Highlight` on every key's
  line and outline and logs the over tint.
- The `misses the emphasis color and the contrast floor when a control reads the base theme colors`
  and `keeps the host mode on an island when a control drops the island selector` cases are the
  controls. The base-family control reads each line off the emphasis color wherever the base token
  differs from it, and under 3:1 for `info`, `warning`, and `light` in light mode and for `dark` in
  dark mode. Without the island selector, every contextual island item keeps the host mode's
  color, under 3:1.

The [module proofs](../tests/src/browser/VeneerDrag.test.ts) drive real pointer input and keys,
read prevention and grab refusals, verify event indexes and position text, and retain an edited
input's value and focus through `moveBefore`. The [routing proofs](../tests/src/browser/plugins.test.ts)
read command order, detail, announcements, focus, prevention, target refusals, and native listener
acquisition and release, external refusals, group transfers by native drag, crossing keys, and
transfer commands, refusals between hosts outside one group, a real nested-child crossing, and
Escape during a native drag. The
`refuses the crossing keys and the transfer commands between hosts with $name` and
`refuses a native drag between hosts with $name` cases read the refusals between hosts with
different values and with empty values: nothing moves, the other host fires no event, and the
crossing key keeps its default. The `refuses a touch drop on a host of another group`,
`refuses a touch drop on an element covering a group host`,
`refuses a touch drop on a group host nested inside the moved item`, and
`refuses a touch drop on a host of another group nested in a sibling item` cases read the touch and
pen path's refusals: the refused host takes no over state, nothing moves, and the source host ends
with `outcome: 'unchanged'`. The [purity proof](../tests/src/browser/index.test.ts)
reads every Bootstrap implementation file and pins the Bootstrap plugin order. The
[factory proof](../tests/src/browser/factories.test.ts) covers configured identity and owned-output
cleanup.

The touch and pen proofs in the module proofs drive emulated touch through the browser protocol's
`Input.dispatchTouchEvent` command with `Emulation.setTouchEmulationEnabled`, and pen input
through `Input.dispatchMouseEvent` with `pointerType: 'pen'`, under Chromium 141 and 153. The
`reorders by touch with start, move, and end while the source keeps its place` case reads the
event order, the slot state, and the capture. The
`keeps a pen tap and a touch tap within the slop as clicks on the grip with no session` case moves
the touch tap one CSS pixel less than the slop and reads the click target. Under Chromium 153 that
case passed in one module run and timed out waiting for the touch click in a later one, so its
click delivery under Chromium 153 is unestablished. The
`sets the slop at the touch click boundary of the browser in device-independent pixels` case reads
the boundary in the top-level page, because the test runner scales the test frame. The `ends a touch session on touchCancel with moved false and releases the capture`,
`ends a touch session on Escape and on a lost host capture with moved false`, and
`releases the capture and removes the session attributes when destroyed during a touch drag`
cases read the endings. The
`refuses a touch grab on an aria-disabled item or outside a handle and leaves a prevented start uncaptured`
case reads the refusals and a prevented start. The `reads the page scroll during a vertical touch drag from $name` cases
read a still page under `touch-action: none` and a pan without it. The
`scrolls a scrollable host on each touch move in its edge zone and holds still while the touch rests`
case reads the auto-scroll. The `DRAG_SCROLL_CASES` constant in the journey setup lists the
layouts of the per-axis walk, each run as a test of the same title:
`scrolls the page during a vertical touch drag when the host sits in a horizontally scrolling wrapper`,
`scrolls a vertical scroller whose bottom edge lies past the viewport`,
`scrolls a body that is its own scroll container on a touch move in its edge zone`, and
`scrolls the page on each touch move in the viewport edge zone when no ancestor scrolls`. Each one
reads the container scrolling on edge-zone moves, scrolling further on the next move, and
holding still while the touch rests. The
`keeps host capture and withholds pointer events from other elements when a listener re-renders the items`
case reads the host capture. The
`prevents a native dragstart while a touch session is armed and then completes the touch move` and
`reorders by pen and prevents a competing native dragstart` cases read the one-engine
rule. Chrome 153.0.8010.12 produced no trusted native dragstart from the pen in the 2026-10-11
managed and unmanaged probes; the mouse positive control did. The pen cases inject a competing
native DragEvent after a trusted pen press, assert its prevention, then complete the real pen
movement and cleanup. They prove arbitration without requiring a browser-generated pen dragstart.
The
`leaves the mouse on the native drag path without pointer capture` case reads the mouse path.

The crossing cases in the module proofs drive the touch and pen path between two hosts of one
group. The `moves an item into a group host by touch with the native event contract` and
`moves an item into another group host by pen and prevents a competing native dragstart`
cases read the event order and detail, the target's announcement, and the released capture. The
`moves the over state and insert edge to the group host under the touch and clears the host it left`
case reads the hover moving between hosts, and the
`drops by touch into an empty group host and names the target in the announcement` case reads an
empty target. The `ends a touch crossing by %s and clears the target host` cases read the endings by
touchCancel, Escape, a lost capture, and `destroy()`. The
`leaves both hosts unchanged when the target prevents a touch move and ends on the source` case
reads target prevention, and the
`keeps a touch crossing and the target over state through an unrelated native drop` case reads the
native-event isolation. The `moves a parcel across the board by touch at phone width` case in the
[browser journey](../tests/app/browser/integration.test.ts) drags the Desk lamp parcel from the
Packing queue into the Loading dock in a 384 × 854 viewport and reads both lists and the
`Sort status` announcement. These desktop proofs, the phone-width journey included, don't establish
touch dragging on Android.

The Sortable list reference adds two figures. Theme colors holds eight lanes, one for each of
`drag-primary` to `drag-dark`, each with two draggable items and only its first item in the Tab
order. Options and events lists the key and commit contract, the selection resolver, the status
wording, `VENEER_DRAG_SLOP`, `VENEER_DRAG_SCROLL`, the Escape cancel, and the three events. The
`moves a parcel inside a colored lane with Alt and an arrow key` journey places
`sortable-list-roles`.

### Listbox

`VeneerListbox` is the engine under the autocomplete field, and every later listbox kind composes it.
Construct it directly only to build another listbox kind; `createVeneerAutocomplete` constructs it for
you. It takes the `VeneerListboxAnatomy` that `readListboxAnatomy(host)` reads: the host, its one text,
search, email, url, or tel input, its one `[role="listbox"]` element, the frame, and an optional
`[data-vn-empty]` row that sits in the frame beside the listbox. The frame is the listbox's closest
`popover="manual"` ancestor-or-self inside the host; without a popover, the frame is the listbox's
parent and the list stays in flow. A missing or doubled input or listbox, an input without
`autocomplete="off"`, a popover other than `popover="manual"`, a listbox inside an `.input-group`,
a frame that holds the input, and an empty row inside the listbox each throw `LISTBOX_ANATOMY`, as
the `reads listbox anatomy and refuses a missing or doubled input, listbox, frame, or empty row with LISTBOX_ANATOMY`
case pins.

Write the list's static semantics yourself: `role="listbox"` and an accessible name on the list,
`role="option"` on each option, and `role="group"` with `aria-labelledby` on a group whose label
element carries `role="presentation"`. Declare `autocomplete="off"`, `autocapitalize="none"`, and
`spellcheck="false"` on the input, and choose its `inputmode` and `enterkeyhint`; the engine writes
none of them. The engine projects `role="combobox"`, `aria-autocomplete="list"`, `aria-controls`,
`aria-expanded`, and, while an option is active, `aria-activedescendant` on the input. It gives the
listbox and each option an ID where they lack one, from a counter, and marks the active option with
`aria-selected="true"` and `data-vn-active`. The composable's active paint, weight, match highlight,
and forced-color treatment read `aria-selected="true"`; `data-vn-active` remains an author hook.
It writes `hidden` on unmatched options, on groups left
with no visible option, and on the empty row while anything matches, and it writes
`data-vn-expanded` on the host while the list shows. This documented author hook remains available
for application selectors even though Veneer's sheet does not read it. Use the input's
`aria-expanded` for accessibility and an option's `aria-selected` when selecting its active state.
The `clears the active descendant after option replacement and retains the expanded author hook`
case reads the removed descendant through the accessibility tree and pins the hook's lifecycle.
Destruction restores each projected attribute
only while it still equals the engine's last projection, as the
`projects the combobox contract on the input and restores every authored attribute on destroy`
case pins.

An option's value is its `data-vn-value` and its label is its `data-vn-label`, each falling back to
the option's text with whitespace collapsed; `readListboxOption` reads both. An option matches by
its text alone. `computeMatch(text, query)` folds both through `computeFolding`, which lowercases
each code point, decomposes it, and drops its combining marks, then splits the query on whitespace
and matches when every word occurs in any order. `Gdańsk` matches `gdansk`, and a letter with no
decomposition, such as `ł`, matches only itself. Filtering keeps your option order, reads the
options again on every filter, and paints matched text through the `HIGHLIGHT_NAMES.match`
highlight of the CSS Custom Highlight API, so the options' DOM never changes and each engine
removes only its own ranges. An option with `aria-disabled="true"` stays listed and refuses
movement and selection. A display utility such as `d-flex` on an option overrides the `hidden`
attribute the filter writes; put a flex row inside the option instead. The
`filters options and emptied groups by folded tokens and shows the empty row only when nothing matches`
and `paints matched text through the vn-match highlight and releases only its own ranges` cases pin
the filter and the paint.

The resting option keeps Bootstrap's match highlight. An active option takes Bootstrap's solid
active fill at the resting weight, as an active dropdown item does, so its label keeps its width,
and its match highlight inherits the option's ink with a transparent fill. The
`keeps match highlights at rest and removes their fill on active options at the rest weight` case
reads both states; see the [style integration proofs](../tests/src/styles/integration.test.ts).

DOM focus stays on the input. ArrowDown and ArrowUp open the list with the first or last option
active and then move the active option, wrapping and skipping hidden and disabled options;
Alt+ArrowDown opens with no option active, and Alt+ArrowUp closes. Home and End clear the active
option and move the caret. Enter with an active option commits it and prevents the form's submit;
without one, Enter closes a popup and passes through. Tab commits a popup's active option and moves
focus on. Escape closes an open popup with `preventDefault` and `stopPropagation`, so an enclosing
modal or offcanvas panel stays open, and passes through while the popup is closed. Keys are ignored
during composition, and `compositionend` filters. A press on the frame is prevented, so a click or
the first tap commits on `click` with focus still in the input; a touch drag scrolls the frame and
commits nothing, and hover changes no state. Focus leaving the host, the form's `reset`, a window
`blur`, and an input that loses its box close a popup. The
`moves the active option with wrapping arrows, skips hidden and disabled options, and clears it on Home and End`,
`selects on a mouse click without moving focus from the input`, and
`ignores keys during composition and filters on compositionend` cases pin the keys and the
pointer.

The engine filters typed text from an `input` listener on the window that reads only its own input,
so a form binding's document listener reads the keystroke before the filter writes `hidden`. The
`@orkestrel/form` binding repaints its stored values when an attribute it observes changes, so a
filter that ran first would erase the character the person typed last; the
`writes the value through insertReplacementText input and change events the form binding reads`
case pins the order. With `automatic`, the first visible enabled option stays active after every
filter; otherwise typing clears the active option. The `show` handler decides whether typed text
shows the list, and a list with no visible option and no empty row never shows. The engine writes
one polite sentence into an owned visually hidden `output` appended to the host
`VENEER_LISTBOX_SETTLE` milliseconds after the last filter; supply `describe` to word it, and the default
`describeListboxCount` reads `No results`, `1 result`, or `N results` and nothing for a blank query.
The `writes the status sentence once after the input settles and never after destroy` case pins
the settle.

With a `popover="manual"` frame, the engine calls only `showPopover()` and `hidePopover()` and
writes no inline style; the styles sheet anchors the frame to the host through
`anchor-name: --vn-listbox`, scoped to the host by `anchor-scope`. The frame opens under the field
at the field's width and stays there while the room below holds its height, which the host's
`--vn-listbox-height` bounds at 16rem by default. It flips above the field when only the room above
holds that height, and it shrinks into the room above when neither does. On a viewport shorter than
36rem the frame takes the side with more room and shrinks to it, so a popup lifted above a virtual
keyboard keeps its height. The frame hides while the field is scrolled out of its scroller, keeps
the side it chose while it stays open, and paints its translucent border over its own surface, so a
control under its edge shows through no part of it. Declare `interactive-widget=resizes-content` in
your page's viewport meta: Android Chrome then shrinks the layout viewport to the area above the
virtual keyboard, and the popup stays above the keyboard. The
`keeps the popup under its field while the room below holds the list and flips above only when it does not, beside a planted larger-room order`
case reads the side at 1280 × 800, the
`paints the open popup border over its own surface, so a control under its edge shows through no part of it, beside a stock dropdown menu`
case reads the border, and the
`bounds the popup above a 300 px keyboard inset at 390 by the resized layout viewport` case reads
the short viewport. See the [listbox proofs](../tests/src/browser/VeneerListbox.test.ts), the
[engine leaf proofs](../tests/src/browser/helpers.test.ts), and the
[listbox sheet proofs](../tests/src/styles/surfaces/listbox.test.ts).

The Suggestion lists reference shows the shared list once, from markup attributes alone. Its
Local filter field leaves `data-vn-filter` out and holds 24 ports, so the open list stops at the
height token and scrolls; its Source filter field sets `data-vn-filter="none"` over a delayed
sample directory that ranks ports by traffic, so the list keeps the source's order and the host
reads `aria-busy="true"` until the source clears it. The attribute has no other value. The Fitting
figure's Vessel field opens above itself at the foot of the window, and its rules list the short
viewport and touch padding that the Environments section shows. The
`filters the tall port list by folded words, paints each match, writes the count sentence after the settle, and bounds the open list at its height token`,
`keeps the source order under the none filter and completes the busy search when the source clears aria-busy`,
and `flips the open list above its field when only the room above holds it` cases read them; see
the [reference proofs](../tests/app/browser/Reference.test.ts). A page sets another list height
only through the token in its own sheet, because no class sets it.

### Autocomplete field

For a search field, use `type="search"`; the browser draws its native cancel control until a named
Clear button follows the field, which the Clear command section describes.

Use `createVeneerAutocomplete(element, options)` on a `data-vn-autocomplete` host that wraps exactly the
field's box and a `popover="manual"` frame holding the listbox, or compose
`createVeneerAutocompletePlugin(options)` to boot marked hosts at load; a host inserted later waits for
its factory. Keep the label and the field's feedback outside the host. Leave out the empty row: the
field admits any text, so the popup closes when nothing matches. The following markup offers the
session's correspondents:

```text
<label class="form-label" for="to">To</label>
<div data-vn-autocomplete>
	<input class="form-control" id="to" name="to" type="text" inputmode="email"
		autocomplete="off" autocapitalize="none" spellcheck="false" />
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Contacts">
			<div role="option" class="dropdown-item" data-vn-value="marta@balticbroker.test">
				Marta Nowak<span class="d-block small">marta@balticbroker.test</span>
			</div>
		</div>
	</div>
</div>
```

Typing opens the popup over the matches of nonblank text and closes it when nothing matches.
ArrowDown opens every match of the current text with the first active, and Alt+ArrowDown opens with
none active. No option is active until the person moves to one, so Enter with nothing active closes
the popup and submits a surrounding form as before. A commit dispatches the cancelable
`select.vn.autocomplete`; unless it is prevented, the engine writes the option's value into the
field, dispatches `input` with `inputType` `insertReplacementText` and then `change`, closes the
popup, and dispatches `change.vn.autocomplete`. Both events carry a `VeneerListboxSelection`: `option`,
`value`, `label`, and `by`, which is keyboard, pointer, or api. A form binding reads the written
value from those events, and focus stays in the field through a pick, so the binding touches the
field only when the person leaves it. A prevented select keeps the text and the popup. Tab commits
an active option and moves on, Escape closes the popup and keeps the text, and `show`, `hide`, and
`select` drive the field from code. The
`commits the active option on Enter without submitting its form and lets Enter submit with none active`,
`selects on the first touch tap at 390 while the input keeps focus, and a touch drag scrolls without a pick`,
and `stays above an open modal and offcanvas panel and stops Escape at its open popup` cases pin
the commit, the tap, and the overlays; see the
[autocomplete proofs](../tests/src/browser/VeneerAutocomplete.test.ts).

#### Remote suggestions

On an Autocomplete or Combobox host, set `data-vn-filter="none"` to keep the source's ordering
and matching. Set `data-vn-debounce` to the delay in milliseconds; omitted or invalid values use
zero, negative values clamp to zero, and values beyond the browser timer limit clamp to that limit.
Each typed query sets the host's `aria-busy="true"` immediately. After the debounce, the host emits
`query.vn.autocomplete` or `query.vn.combobox` with a `VeneerListboxQuery` detail containing the unmodified
`query` and an abort `signal`. Both events bubble, are noncancelable, and are available as `on.query`.
Another edit, composition start, dismissal, reset, or destruction aborts the preceding request.
Composition text emits no query until committed, and picking a suggestion emits no query.

Pass the signal to the source and check `signal.aborted` before changing the DOM. Replace the
Autocomplete listbox's option nodes, or write Combobox results into its borrowed native select
with `new Option(label, value)`. Preserve a selected option when the application needs its value
to remain posted across searches; the browser owns selection and required validity. Remote select
replacement preserves the focused query and leaves no option active until keyboard movement.
Clear the host's `aria-busy` to `false` after rendering, including an empty response or failure.
An aborted response must neither replace results nor clear the later query's busy state.

Place a hidden `[data-vn-loading]` row beside the listbox inside its frame. The engine shows that
row while busy, hides options and the empty row, and suspends its count sentence. The loading row
can open an otherwise empty popup. The page owns its wording and any visible failure message. The
showcase's row is a `dropdown-item-text` holding a `d-flex align-items-center gap-2` line with a
`spinner-border spinner-border-sm` that carries `aria-hidden="true"` beside the words; the flex line
sits inside the row because `d-flex` would override the row's `hidden` attribute.
On completion, the engine reads the replaced options, clears a removed active descendant, hides
the loading row, and announces the resulting count through `describe`. An empty result shows
`[data-vn-empty]` where supplied. Dismissal aborts the source and prevents a late popup reopening.

The `debounces remote queries, aborts superseded work, and suppresses counts until completion`,
`cancels remote debounce on teardown and active work on dismissal or composition`, and
`keeps remote results in the native select and preserves the query during replacement` cases
cover the query lifecycle and native posting. The showcase's Remote suggestions section uses a
delayed sample directory; its `replaces a pending directory search and chooses a remote suggestion`
journey reaches loading, canceled, result, and empty states through the field.

### Command palette

Use `createVeneerPalette(element, options)` on a `.modal[data-vn-palette]` host, or compose
`createVeneerPalettePlugin(options)` to boot marked hosts at load; a host inserted later waits for its
factory. The host is a Bootstrap modal whose header holds a visually hidden title, the search
field, and the close button, and whose body holds the listbox in a static `dropdown-menu` frame
with an optional empty row beside it. The list stays in flow: a host that is not a `.modal` throws
`PALETTE_MODAL`, and a popover frame throws `LISTBOX_ANATOMY`. Leave `fade` off the modal, so the
field takes focus in the same task as the press that opened it. The following markup offers the
page's sections and actions:

```text
<div class="modal" id="actions" tabindex="-1" aria-labelledby="actions-title" data-vn-palette>
	<div class="modal-dialog modal-dialog-scrollable">
		<div class="modal-content">
			<div class="modal-header gap-2">
				<h2 class="visually-hidden" id="actions-title">Actions</h2>
				<input class="form-control" type="text" aria-labelledby="actions-title"
					autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" />
				<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
			</div>
			<div class="modal-body p-0">
				<div class="dropdown-menu position-static d-block w-100 border-0 rounded-0">
					<div role="listbox" aria-label="Actions">
						<div role="group" aria-labelledby="actions-recent" data-vn-recent>
							<div role="presentation" id="actions-recent"
								class="dropdown-header fw-semibold text-uppercase text-body-secondary d-flex align-items-center gap-3 pb-1">
									<svg class="bi bi-clock-history" width="16" height="16" aria-hidden="true">…</svg>Recent</div>
						</div>
						<div role="group" aria-labelledby="actions-sections">
							<div role="presentation" id="actions-sections"
								class="dropdown-header fw-semibold text-uppercase text-body-secondary d-flex align-items-center gap-3 pb-1">
									<svg class="bi bi-layout-text-window" width="16" height="16" aria-hidden="true">…</svg>Sections</div>
							<a role="option" class="dropdown-item text-wrap hstack gap-2 ps-5" href="#board">
									<svg class="bi bi-kanban flex-shrink-0" width="16" height="16" aria-hidden="true">…</svg>Board</a>
							<button role="option" type="button" class="dropdown-item text-wrap hstack gap-2 ps-5"
								command="--copy" commandfor="reference">
								<svg class="bi bi-clipboard flex-shrink-0" width="16" height="16" aria-hidden="true">…</svg>Copy the reference</button>
						</div>
					</div>
					<p class="dropdown-item-text mb-0" data-vn-empty>No matching actions</p>
				</div>
			</div>
		</div>
	</div>
</div>
```

Set each group label apart from its options: give the label a dropdown header's type in the
body's secondary ink, `d-flex align-items-center gap-3`, and a leading `16px` glyph, as the
preceding markup does. Give each option `hstack gap-2` with its own leading glyph and `ps-5` when
it sits under a label, so the option's glyph starts under the label's text and its own text sits
further in, as a file tree sets its children. A flat list drops `ps-5`. Use `hstack`, never `d-flex`,
because the utility's `!important` display would outrank the `[hidden]` of a filtered option, as the
showcase's Go to and Command palette draw them. Bootstrap's `dropdown-header` reads
`--bs-dropdown-header-color`, which the styles sheet keeps at Bootstrap's `$gray-600` on every
menu without `dropdown-menu-dark` in both color modes, 3.29:1 on the dark menu, so the label
carries `text-body-secondary` instead.

The palette borrows the live `BootstrapModal` on its host through the registry, or constructs one and
registers it there; `destroy` destroys only a modal the palette constructed. Open and close the
palette through `palette.modal`, a `data-bs-toggle="modal"` trigger, or the shortcut. On
`show.bs.modal` the palette records the focused element, empties the query, and lists every
option; on `shown.bs.modal` it focuses the field and makes the first option active. Typing filters
the options, a group left with no visible option hides, and the empty row shows when nothing
matches. Enter with no active option does nothing, and Escape closes the modal. The status
sentence's `output` sits in the host, inside the modal. The
`opens through the data API trigger, focuses the input, lists every option with the first active, and empties the query on each open`
and `hides emptied groups, shows the empty row when nothing matches, and announces inside the modal`
cases pin the opening and the filter.

Enter, a click, or a tap dispatches the cancelable `select.vn.palette`, which carries a
`VeneerListboxSelection` naming the option. Unless it is prevented, the modal hides. After
`hidden.bs.modal` has reached every listener on the host, the data API's focus return included,
the palette returns focus to the element focused before it opened when focus is still on the page
body or in the modal, records the option as recent, and clicks it. A link option navigates, an
option that is a `button` with `command` and `commandfor` runs its invoker command and the
composed plugin that serves it, such as `createVeneerCopierPlugin` for `--copy`, and any other option
reaches its own click listener. The palette stops a press on an option at the window's capture
phase, before a scope's capture routes, so the option's click runs once. A prevented select or a
prevented `hide.bs.modal` keeps the palette open and clicks nothing. Chromium 153 focuses a
focusable fragment target while it follows the link, before `hashchange`. The
`restores focus to the opener and then follows a link option on Enter and on a click`,
`runs an invoker-command option once through its plugin after the modal hides`,
`activates a listener option once after the modal hides on Enter, a click, and a touch tap`, and
`keeps the palette open and clicks nothing when select or the modal hide is prevented` cases pin
the order.

For letter shortcuts, the palette also accepts the matching physical `event.code`, such as
`KeyK` when `event.key` is non-Latin. Digits still match `event.key` only. The
`falls back to the physical letter code on a non-Latin keyboard layout` case pins the fallback.

With `key`, a letter or digit, Control or Meta with that key opens and closes the palette from
anywhere in the document and prevents the browser's own shortcut. The shortcut does nothing, and
prevents nothing, when Alt or Shift is held, the key repeats, composition is running, another
listener already prevented the event, or another dialog or drawer the engine holds open is on the
page: the Modal and Offcanvas engines write `aria-modal="true"` while they show, whatever class the
panel wears, and a frozen `modal show` drawn in flow never carries it, so it refuses nothing. A key
that is not one letter or digit, or a key another live palette
of the document holds, throws `PALETTE_KEY`. The palette projects `aria-keyshortcuts`, such as
`Control+K Meta+K`, on the field and restores it on `destroy`. The
`opens on Control+K and Meta+K, suppresses the default, and closes on the second press`,
`refuses to open over an open modal or offcanvas panel and opens once they close`, and
`refuses a second live palette claiming the same key in one document` cases pin the shortcut.

A `[role="group"][data-vn-recent]` group in the listbox receives copies of the last
`VENEER_PALETTE_RECENT` activated options, most recent first, each with its source's ID and a `-recent`
suffix. The copies show only while the query is blank, so a filtered list never shows an option
twice, and activating a copy activates its source. The list lives for the palette's lifetime;
nothing is stored. The
`lists up to five recent options for a blank query, most recent first, and hides them while filtering`
and `destroys a modal it constructed and leaves a borrowed one` cases pin the recent group and the
teardown. The styles sheet paints the active option with the active tokens of its frame:
`--bs-dropdown-link-active-color` on `--bs-dropdown-link-active-bg` in a dropdown menu and
`--bs-list-group-active-color` on `--bs-list-group-active-bg` in a list group, as the
`paints a palette option with the active tokens of its dropdown menu or list group at 4.5:1 in light, dark, One Half light, and One Half dark`
case pins. See the [palette proofs](../tests/src/browser/VeneerPalette.test.ts) and the
[listbox composable proofs](../tests/src/styles/composables/listbox.test.ts).

The Command palette reference shows a second palette, Recent choices, whose listbox holds a
`data-vn-recent` group and three route options. `Reference` configures it through `createVeneerPalette`
with a `select` hook that writes the chosen label into the figure's status output. The Options and
events figure states the shortcut key, which the specimens leave unclaimed because Control and K
belong to Go to, the Recent group, and the `select.vn.palette` event. The
`lists a chosen route as Recent when the palette opens again` journey places
`command-palette-recent`.

### Combobox field

Use `createVeneerCombobox(element, options)` on a `data-vn-combobox` host, or compose
`createVeneerComboboxPlugin(options)` to boot marked hosts at load; a host inserted later waits for its
factory. The host wraps one native `select`, a text input that carries `hidden`, and a
`popover="manual"` frame that holds an empty listbox and an empty row. The select stays the form
control: it carries the `name`, the label, and the validation attributes, and without script it
stands as the field. Give the input `form-select` for the select's chevron. The following markup
offers ports grouped by sea:

```text
<label class="form-label" for="port">Destination port</label>
<div data-vn-combobox>
	<select class="form-select" id="port" name="port" required>
		<option value="">Choose a port</option>
		<optgroup label="Baltic">
			<option value="gdansk">Gdańsk</option>
			<option value="riga">Rīga</option>
		</optgroup>
		<optgroup label="North Sea">
			<option value="hamburg">Hamburg</option>
		</optgroup>
	</select>
	<input class="form-select" type="text" autocomplete="off" autocapitalize="none"
		spellcheck="false" enterkeyhint="next" hidden />
	<div class="dropdown-menu" popover="manual">
		<div role="listbox" aria-label="Ports"></div>
		<p class="dropdown-item-text mb-0" data-vn-empty>No matching ports</p>
	</div>
</div>
```

A host without exactly one select, a `multiple` select, a select inside the frame, and a select
another live combobox owns each throw `COMBOBOX_CONTROL`. A frame that isn't `popover="manual"`, a
frame without an empty row, a listbox that holds options, and anatomy that `readListboxAnatomy`
refuses each throw `LISTBOX_ANATOMY`, as the
`rejects invalid anatomy and rolls back registry construction failures` case pins.

The engine renders one `div.dropdown-item[role="option"]` per option of the select, with the
option's value in `data-vn-value`, and one `[role="group"]` per `optgroup`, labelled by a
`role="presentation"` element that wears `small fw-semibold text-uppercase text-body-secondary`
with `px-3 pt-2 pb-1`. The engine writes no inset on a grouped option, so a group label starts at
its options' inset; library gap 44 records the need. See the
[roadmap's library gaps](../ROADMAP.md). An option with `hidden` is left out, and a disabled option
or an option of a disabled group renders with `aria-disabled="true"`. The engine projects
`visually-hidden`, `tabindex="-1"`, and `aria-hidden="true"` on the select, removes `hidden` from
the input, labels the input with the select's `label` elements through `aria-labelledby`, and moves
focus that reaches the select, from its label or a form summary link, to the input. An attribute
observer mirrors the select's `aria-invalid`, `aria-describedby`, `required` as `aria-required`,
`disabled`, and `is-invalid` onto the input. `destroy` removes the rendered options, restores each
projected attribute and class, and leaves the select's value. The
`renders options and groups from the select and rereads on mutation`,
`mirrors aria-invalid, describedby, required, disabled, and is-invalid onto the input`,
`focuses the input from the form summary link and a label without touching the field`, and
`restores the select and removes generated options on destroy` cases pin the projection.

A press on the input opens and closes the whole list with the chosen option active and an empty
query, as a select's picker does. ArrowDown opens the same list while the input shows the chosen
option's label, and the matches of typed text otherwise. Typing filters the options with the first
match active, and the empty row shows when nothing matches; a blank input leaves no option active.
Enter, Tab, a click, a tap, or `select(option)` dispatches the cancelable `select.vn.combobox` with
a `VeneerListboxSelection`. Unless it is prevented, the engine selects the option in the select,
dispatches `input` and `change` on the select, writes the option's label into the input, clears the
refusal, closes the popup, and dispatches `change.vn.combobox` with a `VeneerComboboxChange`: `from`,
`to`, and `by`. A commit of the option the select already holds dispatches neither the select's
events nor `change.vn.combobox`. A prevented select keeps the text, the select, and the popup. The
`opens with the chosen option active and an empty query on a press and on ArrowDown`,
`commits on Enter, click, tap, and Tab and writes the select for the binding`, and
`vetoes a commit through the select hook and keeps the text, the select, and the popup` cases pin
the opening and the commit.

When focus leaves the field, or Enter arrives with no active option, the engine settles text it
didn't write. Text whose folded form equals one enabled option's folded label commits that option
with `by` set to `blur` or `keyboard`. Blank text commits the select's empty-value option, or
chooses no option when the select has none. Any other text stays as typed, the select keeps its
value, and the input and the select take `setCustomValidity(message)`, where `message` defaults to
`Choose an option from the list.`, so native validation and the form binding refuse the submit and
focus the field. The engine replaces nothing the person typed. `clear()` empties the input, chooses
the empty-value option or none, and clears the refusal. The
`commits an exact folded match on blur, clears on blank, and keeps a mismatch with its custom validity`,
`refuses a native submit through the mismatch's validity and the form binding focuses the field`,
and `clears the committed value and validity through clear` cases pin the rule.

The engine rereads the select after a mutation of its options, their labels, `disabled`, or
`selected`, a task after the form's `reset`, and on `render.vn.form`, which `VeneerForm` emits
after the binding writes the document into the controls, so a document fill shows in the input
before that event reaches the window. A reread that leaves the select's value unchanged keeps text
the person typed. Call `refresh()` after a script writes `select.value` directly. The
`reflects a document fill through render.vn.form and a reset` case pins the rereads. The combobox
host shares the autocomplete field's popup geometry, touch targets, and active paint in the styles
sheet. Its frame reads `--vn-listbox-height` from the host or an ancestor and falls back to 16rem.
See the [combobox proofs](../tests/src/browser/VeneerCombobox.test.ts).

### Native departures

The native modules have no Bootstrap counterparts. The following rows record platform readings in
the desktop proofs (input, top layer, permission, and page lifecycle) and the device behavior
those proofs don't establish.

| Scenario                                            | Path                                  | Bootstrap                                                         | Engine                                                                                               | Reason                                                                                                                                                                                                                                                                  | Proof                                                                                                                                                                                         |
| --------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wake visibility recovery, Chromium 141 and 153      | CDP focus and lifecycle probes        | No counterpart                                                    | External sentinel release reports `active: false` while intent remains pressed.                      | `Emulation.setFocusEmulationEnabled` false/true and `Page.setWebLifecycleState` frozen/active leave the document visible and dispatch no visibility change. Recovery after a real hidden-to-visible transition remains unestablished.                                   | See the [controller proofs](../tests/src/browser/VeneerWake.test.ts).                                                                                                                         |
| Wake default permission, Chromium 141 and 153       | Harness without a wake grant          | No counterpart                                                    | Acquisition succeeds; the permission query reports `granted`.                                        | The catalog predicted refusal without a grant. The harness grants no wake permission; the denial proof explicitly sets the test context permission to denied.                                                                                                           | See the [routing proofs](../tests/src/browser/plugins.test.ts).                                                                                                                               |
| Escape during native dragging, Chromium 141 and 153 | CDP mouse and raw Escape key          | No counterpart                                                    | No document `keydown`; native cancellation ends on `dragend` with `outcome: 'unchanged'`.            | The injected key reaches no document listener and doesn't cancel this session. The proof then explicitly sends the browser protocol’s `dragCancel`; physical Escape cancellation isn't established by that reading.                                                     | `keeps the indicator across a real nested-child crossing and reads swallowed Escape before native cancellation`; see the [routing proofs](../tests/src/browser/plugins.test.ts).              |
| Touch dragging on Android                           | Real Android touch input              | No counterpart                                                    | Unestablished.                                                                                       | No device proof ran. Emulated touch through the browser protocol under desktop Chromium 141 and 153 is the proof that exists, and it can't show a device's gesture, scroll, or long-press handling.                                                                     | `reorders by touch with start, move, and end while the source keeps its place`; see the [module proofs](../tests/src/browser/VeneerDrag.test.ts).                                             |
| Escape during fullscreen, Chromium 141 and 153      | Harness keyboard                      | No counterpart                                                    | The injected key leaves the session active; `document.exitFullscreen()` then relays `active: false`. | The headless key doesn't exit fullscreen. Physical Escape isn't established by this reading.                                                                                                                                                                            | `preserves a prevented entry and exit and reads Escape through the platform`; see the [controller proofs](../tests/src/browser/VeneerFullscreen.test.ts).                                     |
| Tooltip during fullscreen, Chromium 141 and 153     | Bootstrap tooltip with body container | The tooltip is outside the fullscreen top-layer host and covered. | The platform covers the body tooltip; a container inside the host remains visible.                   | Set the tooltip's `container` inside the fullscreen host. The proof reads nonempty tooltip geometry and hit-tests its center against the opaque host and the inside-container control.                                                                                  | `reads the Bootstrap body tooltip behind fullscreen and the host-container remedy`; see the [controller proofs](../tests/src/browser/VeneerFullscreen.test.ts).                               |
| Virtual keyboard, Chromium 153                      | 390 × 844 resized to 390 × 544        | No counterpart                                                    | The popup's block size follows the resized layout viewport.                                          | Desktop Chromium has no virtual keyboard. Resizing the viewport stands in for `interactive-widget=resizes-content`, which Android Chrome applies. iOS Safari ignores the key, so a popup there can extend under its keyboard.                                           | `bounds the popup above a 300 px keyboard inset at 390 by the resized layout viewport`; see the [listbox sheet proofs](../tests/src/styles/surfaces/listbox.test.ts).                         |
| Touch selection on Android and iOS                  | Real device touch                     | No counterpart                                                    | Unestablished.                                                                                       | Emulated touch through the browser protocol under desktop Chromium 153 is the proof that exists, and it can't show a device's tap timing, scroll, or long press.                                                                                                        | `selects on the first touch tap at 390 while the input keeps focus, and a touch drag scrolls without a pick`; see the [autocomplete proofs](../tests/src/browser/VeneerAutocomplete.test.ts). |
| Listbox screen readers                              | VoiceOver on iOS, TalkBack, NVDA      | No counterpart                                                    | Unestablished beyond the accessibility tree.                                                         | The proofs read the computed accessibility tree through the browser protocol. iOS VoiceOver is known to ignore `aria-activedescendant` changes, and no device run checked its swipe path.                                                                               | `reads the active option through activedescendant and selected in the accessibility tree`; see the [listbox proofs](../tests/src/browser/VeneerListbox.test.ts).                              |
| Anchor positioning outside Chromium                 | Safari 26, Firefox                    | No counterpart                                                    | Unestablished.                                                                                       | The floor is Chromium 153. Safari ships anchor positioning and ignores `interactive-widget`; Firefox support wasn't checked. Without anchoring, the popup sits at the platform's default popover position.                                                              | No proof runs outside Chromium.                                                                                                                                                               |
| Physical Control+K, Chromium 153                    | Browser shortcut                      | No counterpart                                                    | Unestablished.                                                                                       | Keys sent through the browser protocol reach the page and never the browser's own interface, so the proof reads the page's `defaultPrevented` on the keydown. Whether a physical Control+K reaches the page before the browser's own search shortcut isn't established. | `opens on Control+K and Meta+K, suppresses the default, and closes on the second press`; see the [palette proofs](../tests/src/browser/VeneerPalette.test.ts).                                |
| Palette link focus, Chromium 153                    | Option click on a fragment link       | No counterpart                                                    | The platform focuses a focusable fragment target while it follows the link, before `hashchange`.     | The palette returns focus to the opener before it clicks the option, so the navigation's focus lands last and a hash router that focuses the destination on `hashchange` finds it focused.                                                                              | `restores focus to the opener and then follows a link option on Enter and on a click`; see the [palette proofs](../tests/src/browser/VeneerPalette.test.ts).                                  |
| Combobox picker on touch devices                    | Real device touch                     | A `form-select` opens the platform's own picker.                  | The popup listbox replaces the platform's picker.                                                    | The field filters by typed text, which the platform's picker can't. Keep a short select native. Emulated touch through the browser protocol under desktop Chromium 153 is the proof that exists.                                                                        | `commits on Enter, click, tap, and Tab and writes the select for the binding`; see the [combobox proofs](../tests/src/browser/VeneerCombobox.test.ts).                                        |
| Combobox validation bubble, Chromium 153            | Native submit with refused text       | No counterpart                                                    | Unestablished where the bubble shows.                                                                | Native validation focuses the first invalid control in tree order, the select in the documented markup, and the engine moves focus to the input. The proofs read `validity` and focus; a headless run draws no bubble.                                                  | `refuses a native submit through the mismatch's validity and the form binding focuses the field`; see the [combobox proofs](../tests/src/browser/VeneerCombobox.test.ts).                     |

### Input tags

Use `createVeneerTagger` on a `data-vn-tags` host or compose `createVeneerTaggerPlugin` to boot it. Supply one
native `select multiple`, an empty `ul[data-vn-tokens]`, a text input with `autocomplete="off"`,
and an authored listbox in a `popover="manual"` frame outside any input group. Put the list and
input inside a `form-control tags` wrapper and give the input `tags-input`. The native select
carries the name, labels, required constraint, and help references. The engine makes it visually
hidden with `tabindex="-1"` and `aria-hidden="true"`, redirects focus to the input, and restores
borrowed attributes on destruction. It never gives the select the `hidden` attribute. Native
validation bubble anchoring remains gap 38.

Enter adds trimmed text or the active suggestion. Backspace on an empty field removes the last
token; Left at the start enters the chip remove buttons. Left and Right move between chips,
Delete and Backspace remove the focused chip, and Escape returns to the input. Remove buttons
read "Remove <label>" and have a 24 px target. A suggestion pick keeps the popup open. Native
`beforeinput` handles empty-field deletion; a scheduled keydown fallback handles a missing
event. The Chromium test observes `deleteContentBackward` on an empty input. Mobile IME behavior
remains a device proof boundary.

Paste splits commas, semicolons, and line breaks. Duplicate values are compared exactly after
trimming. `maximum` limits committed values; refused text remains editable. `describe` supplies
every generated remove label and status sentence through `VeneerTaggerNotice`. The visible polite output
announces batch operations in their input order, including duplicate and maximum refusals. The
engine writes it directly after the host, outside the host's box, so the popup frame anchored to
the host opens at the field; teardown removes it. The host needs a parent node when the field is
created, because the output is placed beside it. A host with no parent is refused with
`LISTBOX_ANATOMY` before any work, and a host inside a fragment keeps its output when the fragment
is inserted.
Native input and change events precede `change.vn.tags` on the host.

Each created token uses `new Option(label, value, true, true)`. FormData reads the selected native
options. After an uncanceled form reset, a task queued after the reset removes options the engine created and
reflects the authored native defaults; a canceled reset keeps the edits. Destroy retains selected
values. Programmatic selected-property edits require `refresh` or a native change event.

The `input-tags` reference section demonstrates recipients. The cases
`adds with Enter, keeps suggestions open after a pick, and navigates and removes chips with keys`,
`submits token values through FormData and restores authored defaults on an uncanceled native reset`,
and `splits paste and announces ordered additions, duplicate refusals, and maximum refusals`
prove the interaction and form contract. See the [Tags proofs](../tests/src/browser/VeneerTagger.test.ts).

The reference adds a Limit and wording figure and an Options and events figure. The first holds a
reviewers field that `Reference` configures through `createVeneerTagger` with `maximum: 2` and a `describe`
handler that words the maximum refusal itself. The `refuses a third reviewer in Input tags and words the refusal`
journey enters two addresses, enters a third, reads the sentence, and places `input-tags-maximum`.

### Navigation tree

The Tree reference at `#tree` demonstrates a flat `.list-group` with direct `role="treeitem"`
rows inside a named `role="tree"` host carrying `data-vn-tree`. Author preorder `aria-level`
values, starting at 1 without skipping a parent. Rows carry `aria-setsize` and `aria-posinset`;
the engine recomputes both across siblings, including collapsed rows. Parents carry
`aria-expanded`; leaves do not. No nested list-groups, selection modes, or drag binding are used.
Use a link row for navigation to a destination; Enter invokes its native click. A parent row's
click or Enter toggles disclosure. Disabled rows remain discoverable but cannot expand or activate.

Register the engine through the scope:

```ts
import { createVeneerTreePlugin, createVeneer } from '@orkestrel/veneer/browser'

createVeneer(document, { plugins: [createVeneerTreePlugin()] })
```

Up and Down move through visible rows without wrapping. Right expands or enters a branch; Left
collapses or climbs. Home and End reach visible ends, `*` expands siblings, and typeahead matches
folded name prefixes. Repeated letters cycle matching rows; the prefix expires after 500 ms.
Focus remains independent of authored selection and current-location attributes. The
`drives every APG navigation key without wrapping or selecting` case follows the
[APG Tree View keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).

A parent carrying `data-vn-lazy` emits cancelable `request.vn.tree`. During that event, call
`event.detail.respond(children)` with detached direct row elements or a promise of them. Pass
`event.detail.signal` to the data loader. The first response wins; no response or prevention
aborts the request. Pending parents carry `aria-busy`. Collapse, parent removal, and destruction
abort pending work; stale fulfillment and rejection cannot commit. Failure emits `error.vn.tree`
and leaves the parent retryable. Success emits `load.vn.tree`; an empty response makes a leaf.
The engine writes no English status text; the application owns any loading or failure message.
The `cancels requests, aborts collapse and destruction, and ignores stale completions` and
`recovers from lazy rejection, refuses attached children, and turns an empty load into a leaf`
cases prove those boundaries.

The engine owns row `tabindex`, `hidden`, `data-vn-active`, hierarchy metadata, disclosure, and busy
attributes. It observes direct child changes; call `refresh()` after changing authored levels.
Teardown removes adopted lazy rows still in the host, restores still-owned attribute values, and
releases listeners and registry ownership.
The `projects flat hierarchy metadata and roving focus without changing selection` case reads
role, level, focus, and expansion through `readAccessibilityNode`. Chromium's accessibility protocol omits
`setsize` and `posinset`; those attributes have DOM assertions, not a platform accessibility reading.

The sheet derives indentation from typed `attr(aria-level)` and `--vn-tree-indent`, with a 1.25rem
default. Its empty border chevron, the one a summary and a table detail toggle draw, adds no
accessible text, follows RTL, retains its stroke in forced colors, and turns over 0.2 seconds
`ease-in-out`, not at all under reduced motion. A current row that is a `list-group-item` takes the
list group's solid active fill, and the chevron takes the row's ink. A focused row draws
Bootstrap's own ring as an inset shadow and no outline, and under forced colors a `Highlight`
outline of twice the border width. See the
[Tree engine proofs](../tests/src/browser/VeneerTree.test.ts),
[Tree style proofs](../tests/src/styles/composables/tree.test.ts), and the
`navigates the Tree folder outline with disclosure keys and typeahead` journey.

The Tree reference adds three figures beside the folder outline. Lazy children marks two parents
with `data-vn-lazy` and a `data-folder-source` marker; `Reference` answers the `request.vn.tree`
event with `createTreeRows` rows for the Sailing archive, rejects the Offline archive request, and
writes the application's own sentence into the figure's status output on `load.vn.tree` and
`error.vn.tree`. Right-to-left outline sets `dir="rtl"` on a second tree. Options and events lists
the lazy marker, the active marker, the indentation token, the type-ahead reset, and the three
events. The `opens a lazy folder, reports an offline archive, and reads the outline right to left`
journey places `tree-lazy-loaded` and `tree-lazy-failed`.

## Vue entry

The `./vue` entry, imported as `@orkestrel/veneer/vue`, exports no symbol, as the
`has no starter exports` case pins; see the [Vue proofs](../tests/src/vue/index.test.ts).
You supply Vue: the Vue
chunk of the roadmap declares the `vue` package an optional peer dependency that only this entry reads, and
proves the `.` and `./browser` entries without Vue. It ships no sheet, writes no cascade layer, and
has no override path. The `does not re-export the browser entry public surface` and
`ships no vue package import` cases pin the entry; see the
[Vue proofs](../tests/src/vue/index.test.ts).

## Bootstrap sheet

The `./bootstrap` sheet is Veneer's recreation of Bootstrap 5.3.8 from one authored Sass source,
in a drop-in form and a built, lifted form. The
`configures the drop-in through the published barrel and defaults to the shared order` case pins
these forms; see the [conformance proofs](../tests/conformance.test.ts).

The drop-in form keeps every `!important` declaration in place, writes no layer, and compiles
byte-equal to `bootstrap.css` after one Sass round trip on each side. The
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
case pins this form.

The built sheet ships the lifted form: every normal declaration sits in the `bootstrap` layer, and
every `!important` declaration sits outside every layer. The
`enforces placement on the built sheet and real mixins and refuses layered importance` and
`matches important layer exceptions to the departure record in both directions` cases pin this
placement; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The lifted form keeps Bootstrap's order among the `!important` declarations, including rules that
Sass moves from an enclosing media block into separate media blocks after it. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins this order.

A Sass round trip compiles CSS in Sass's compressed style, which drops ordinary comments and
whitespace and keeps the `/*!` license comment, every declaration, and every repeated declaration.
The `certifies the Sass round trip on comments, an empty property, and duplicate declarations` case
pins this round trip; see the [server setup proofs](../tests/setupServer.test.ts).

The drop-in comparison uses a changed value, a removed importance, a swapped rule pair, and a
changed media parameter as controls, in the
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
case.

Each partial and each utilities pass compares with the matching part of `bootstrap.css`. Each
partial compiles alone, and one compile of the utilities module is sliced at its media headers.
The `recreates the literal regions of %s` and `recreates the utilities pass %s` cases run these
comparisons; see the [conformance proofs](../tests/conformance.test.ts).

The compared side is one Sass compile of `bootstrap.css`, as the
`pins the bundled fixture to one Sass pass and detects a changed bundled value` case pins; see the
[conformance proofs](../tests/conformance.test.ts).

One Sass pass rewrites 16 of the 8214 statements in `bootstrap.css`: it unwraps 12 nested `calc()`
wrappers and drops 4 trailing spaces, as measured on 2026-10-01. The
`measures the one Sass pass over bootstrap.css as 16 of 8214 statements and detects a seventeenth`
case pins this measurement; see the [conformance proofs](../tests/conformance.test.ts).

In Chromium, the built sheet carries the same normal declarations in the same order, and the same
`!important` declarations in the same order, as `bootstrap.css` after one Sass pass, each with its
selector, property, value, and grouping context. Both sides read
`calc(1.5em + 0.5rem + var(--bs-border-width) * 2)` for the `min-height` property of the
`.form-control-sm` selector. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins both sequences and the SHA-256 of the browser import to the same one-pass record, with a
changed value, a removed importance, a moved rule, a changed media boundary, and a
media-to-container change as controls; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The built sheet keeps the bundled `@keyframes` rules, as the
`preserves bundled keyframe names, contexts, and frames and detects a deleted step` case pins; see
the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

Import the built sheet, the lifted form, from CSS:

```css
@import '@orkestrel/veneer/bootstrap';
```

Compile the drop-in form with the Sass compiler's `NodePackageImporter` in its `importers`
option, using the `pkg:` URL that the following packed package case proves:

```scss
@use 'pkg:@orkestrel/veneer/bootstrap/scss' with (
	$layered: false
);
```

The `pkg:` URL compiles from a packed install to a result that holds no `@layer` rule and equals
`bootstrap.css` after one round trip on each side. With only a `node_modules` load path and the
bare specifier, Sass reports `Can't find stylesheet`. The
`compiles the drop-in export through a package importer [requires the registry]` case pins both
readings; see the [distribution proofs](../tests/distribution.test.ts).

A bundler's Sass importer resolves the bare `@use '@orkestrel/veneer/bootstrap/scss'` form with
the `$layered` switch set to `false` from the packed install, and the result equals `bootstrap.css` after one round
trip on each side. The
`builds the bare drop-in export through Vite from a packed consumer [requires the registry]` case
pins this resolution; see the [distribution proofs](../tests/distribution.test.ts).

Omit the `with` clause to compile the lifted form that the built sheet ships. The
`./bootstrap/scss` barrel forwards the `$layered` variable from its tokens partial, so one `with`
clause configures the whole face. The
`configures the drop-in through the published barrel and defaults to the shared order` case pins
both facts.

The built sheet equals the default compile after one round trip on each side. The
`proves link 2 between the authored Sass compile and the built sheet with an appended-rule control`
case pins this equality; see the [conformance proofs](../tests/conformance.test.ts).

The lifted form opens with the following order statement, as the
`opens with the shared order and confines layer blocks to Bootstrap` case pins:

```css
@layer reset, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

In Chromium, that statement is the built sheet's first rule and its only layer statement, and no
layer block sits outside `bootstrap`. The
`opens with the shared order and confines layer blocks to Bootstrap` case reads these facts.

Every `@keyframes` rule sits inside the `bootstrap` layer, and every `!important` declaration sits
outside every layer. The
`enforces placement on the built sheet and real mixins and refuses layered importance` case pins
the keyframes placement, and the
`matches important layer exceptions to the departure record in both directions` case pins the
importance placement; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

In the built file's text, only the `@charset "UTF-8";` line that Sass writes for non-ASCII text can
precede the order statement, as the
`proves link 2 between the authored Sass compile and the built sheet with an appended-rule control`
case pins.

The tokens partial carries the switch for both forms, as the
`compiles the drop-in fixture through the tokens switch without layers and keeps importance in place`
and
`compiles the layered fixture through the tokens switch with the shared order first and importance lifted in place`
cases pin on a sample partial; see the
[conformance proofs](../tests/conformance.test.ts).

Your overrides over the lifted sheet resolve as the following table states, and each row names the
case that pins it:

| Override                                                              | Result                                                 | Proof                                                                                                                                |
| --------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| An unlayered `!important` loaded later at equal or higher specificity | Wins, as in Bootstrap                                  | `resolves consumer overrides (consumer first: %s)` and `lets unlayered importance win at higher specificity (consumer first: %s)`    |
| A layered `!important` at any specificity                             | Wins in either load order                              | `lets layered importance win at lower specificity (consumer first: %s)`                                                              |
| A `--bs-*` token set unlayered or in `theme`                          | Wins; the `theme` declaration departs from the drop-in | `lets an unlayered root token beat Bootstrap (consumer first: %s)` and `lets a theme root token beat Bootstrap (consumer first: %s)` |
| A later rule inside `bootstrap` at equal importance and specificity   | Wins by source order, as in Bootstrap                  | `resolves source order inside bootstrap (consumer first: %s)` and `rejects a later bootstrap rule at lower specificity`              |
| An unlayered normal rule at any specificity                           | Wins; departs from the drop-in                         | `resolves consumer overrides (consumer first: %s)`                                                                                   |
| An unlayered `@keyframes spinner-border` loaded before the sheet      | Consumer frames win; departs from the drop-in          | `resolves an earlier unlayered spinner animation over the lifted sheet but not the drop-in`                                          |

The unlayered normal rule, the `theme` layer token, and the earlier unlayered keyframes rows
depart from the drop-in form, as their named cases pin. Under the built sheet, `getAnimations()`
and `effect.getKeyframes()` read `rotate(-360deg)` from the consumer frames; under the bundled
sheet, they read `rotate(360deg)` from Bootstrap. The
`resolves an earlier unlayered spinner animation over the lifted sheet but not the drop-in` case
pins both readings; see the [composition proofs](../tests/integration.test.ts).

Against the lifted fixture, a later unlayered `!important` rule on the `.d-flex` class takes its
`display` value. A layered `!important` rule on the `.grid` class wins in both orders, and an
unlayered `button` rule's `border-radius` value beats the `.btn` class rule in both orders. The
`resolves consumer overrides (consumer first: %s)` case loads a consumer sheet before and after
the lifted fixture to pin these readings; see the
[composition proofs](../tests/integration.test.ts).

Under Bootstrap's own unlayered sheet, specificity and source order decide the unlayered
normal-rule collision, as the same case pins.

The token row holds for both halves, unlayered and in the `theme` layer, as the
`lets an unlayered root token beat Bootstrap (consumer first: %s)` and
`lets a theme root token beat Bootstrap (consumer first: %s)` cases pin; see the
[composition proofs](../tests/integration.test.ts).

With no consumer rule loaded, the built sheet resolves Bootstrap's own collisions as
`bootstrap.css` after one Sass pass does. The navbar offcanvas resets, navbar collapse, responsive
offcanvas background, hidden helper with display utility, and text background helper with color
utility witnesses read the same computed values under both sheets, as the
`preserves Bootstrap resolution for $name` case pins. The general claim is a declaration-order
claim, which the
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case pins; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The witnesses cover the `.navbar-expand-lg .offcanvas` and `.navbar-expand-lg .navbar-collapse`
elements at 991 px and 992 px viewport widths, the `.offcanvas-sm` background at 575 px and
576 px, the `.visually-hidden` helper with the `.d-block` utility, and the `.text-bg-primary`
helper with the `.text-white` utility. The `preserves Bootstrap resolution for $name` case also
asserts the viewport boundary with `matchMedia`, reads different bundled values across each
two-width witness, and detects an appended `!important` override of a read property; see the
[composition proofs](../tests/integration.test.ts).

## Departures

A departure is an `!important` declaration kept inside the `bootstrap` layer, named with its proof
in the Reason cell. This contract holds against the built sheet, and a recorded scratch exception
passes it, as the
`matches important layer exceptions to the departure record in both directions` case pins.

The Condition cell names the grouping context, such as `@media print`, or `all` outside grouping
rules, as the
`reads populated and empty departure tables and refuses missing or incomplete records` case pins;
see the [setup proofs](../tests/setup.test.ts).

A value, selector, or context departure is inadmissible in the Bootstrap sheet. The
`proves link 1: the pure published drop-in matches bootstrap.css with value, importance, order, and media controls`
and `recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
cases refuse it; see the [conformance proofs](../tests/conformance.test.ts) and
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The CSSOM precondition of link 3 holds, as the
`proves the link 3 precondition from the inventory: no rule declares one property at both priorities, so CSSOM's duplicate collapse cannot differ between the forms, and the 17 fallback groups sit within one priority`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

Importance precedes layer order in the cascade. Bootstrap's order holds within each priority, as
the link 3 case pins, and the collision witnesses hold, as the
`preserves Bootstrap resolution for $name` case pins; see the
[composition proofs](../tests/integration.test.ts).

The record is empty for Bootstrap 5.3.8, as the
`matches important layer exceptions to the departure record in both directions` case pins:

| Selector | Property | Condition | Reason |
| -------- | -------- | --------- | ------ |

Every layered important declaration must have a row, and every row must name an important
declaration inside the `bootstrap` layer, as that case requires. A planted row and an unrecorded
declaration moved inside the layer fail their respective directions, and the recorded scratch
exception passes; see the [Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The `readDepartures` function reads backticked cells and closing pipes and refuses a second table,
as the `reads populated and empty departure tables and refuses missing or incomplete records` case
pins; see the [setup proofs](../tests/setup.test.ts).

## Additions

The Bootstrap sheet records no addition, because it holds no declaration that `bootstrap.css`
after one Sass pass lacks, and additions belong to the styles face that the Styles sheet section
describes. The
`recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)`
case reads no such declaration.

## Styles sheet

The `chip` component holds a label and a remove button the engine writes as `btn-close chip-remove`
with no text: Bootstrap draws the glyph, ring, and disabled opacity, and `chip-remove` adds only
geometry and a 24 px hit area. The
`tags` class composes a wrapping token field on `form-control`; `tags-input` removes the
inner input's chrome. Focus within the wrapper paints its border with
`--vn-form-focus-border`, and each chip remove button keeps the `btn-close` focus ring.

The `./styles` sheet is Veneer's own layer: it records additions against the Bootstrap pin and
does not copy the Bootstrap cascade. It can declare a Bootstrap class name to
record an addition, and that rule wins over Bootstrap's rule by layer order. The built sheet
carries no theme pack; import the `./styles/themes` sheet for packs. The sheet carries the order
statement, as the `ships its declared order and writes no foreign layer or Bootstrap declarations`
case pins; see the [styles proofs](../tests/src/styles/index.test.ts).

The styles face can load `src/bootstrap/_maps.scss` through a relative Sass load. Every other
load between the faces is refused, and the Bootstrap compilation barrel doesn't load the maps
partial. Upstream Bootstrap Sass and package-specifier loads remain refused in the styles face.
The `admits only the Bootstrap maps module from styles and reports every other crossing` case
pins the exception; see the [conformance proofs](../tests/conformance.test.ts).

The maps partial emits no CSS and mirrors Bootstrap 5.3.8's `$grays`, `$colors`, `$theme-colors`,
`$theme-colors-text`, `$theme-colors-bg-subtle`, `$theme-colors-border-subtle`, `$grid-breakpoints`,
`$container-max-widths`, `$spacers`, `$border-widths`, `$font-sizes`, `$display-font-sizes`,
`$position-values`, `$aspect-ratios`, and `$zindex-levels` maps in upstream key order. Each map
declares `!default`. A value uses `var(--bs-NAME)` where the built Bootstrap sheet declares a root
custom property for that key; otherwise it keeps the upstream literal. The `$grid-breakpoints`
map keeps literal lengths for media queries, and its `$breakpoint-tokens` twin holds
`var(--bs-breakpoint-*)` values under the same keys. The `pins the ordered keys and resolved values of $%s`
case reads the committed fixture, and the `references only custom properties declared on the built sheet root`
case checks the token references; see the [conformance proofs](../tests/conformance.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/styles';
```

Compile it from Sass:

```scss
@use '@orkestrel/veneer/styles/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme`, `reset`, `elements`, `components`, `surfaces`, `composables`,
`modifiers`, and `utilities` layers, and it never writes the `bootstrap` layer. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the order
and the owned layers; see the [styles proofs](../tests/src/styles/index.test.ts). The
`ships the shared order with only pack scopes, token declarations, and no fabricated defaults` case
pins that the built `./styles` sheet carries no `data-vn-theme` selector; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts). The
`resolves the same cascade in all 6 sheet permutations` case pins that a `surfaces` rule wins over
a `bootstrap` rule on the same class in every load order. The
`places every at-rule inside an owned layer and nests no layer, beside planted controls` case pins
that every at-rule the sheet writes sits inside an owned layer and that no owned layer nests another.

The sheet holds the following partials:

| Partial                        | Layer         | Rules                                                                                                                                                            |
| ------------------------------ | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `elements/_controls.scss`      | `elements`    | Neutral defaults on admitted individual controls                                                                                                                 |
| `elements/_progress.scss`      | `elements`    | Native progress tracks and value fills from Bootstrap tokens                                                                                                     |
| `elements/_details.scss`       | `elements`    | Native `details` and `summary` defaults: the summary chevron and the disclosure's size transition                                                                |
| `elements/_meter.scss`         | `elements`    | Native meter tracks and state fills from Bootstrap's progress tokens                                                                                             |
| `components/_tabs.scss`        | `components`  | The `level` tab content's shared pane cell and pane visibility                                                                                                   |
| `components/_paint.scss`       | `components`  | Bootstrap's compiled variant and state paint, read through tokens                                                                                                |
| `components/_flush.scss`       | `components`  | The `form-control-flush` underline field and its hover, focus, and validation states                                                                             |
| `components/_current.scss`     | `components`  | Active paint for a nonempty, non-false `aria-current` on navigation and list-group items                                                                         |
| `components/_steps.scss`       | `components`  | The `steps` horizontal numbered sequence and its current, completed, and invalid steps                                                                           |
| `components/_status.scss`      | `components`  | The `status-dot` glyph mask and its forced-colors paint                                                                                                          |
| `components/_timeline.scss`    | `components`  | The `timeline` list group's connecting line and markers                                                                                                          |
| `components/_keycap.scss`      | `components`  | The `kbd.keycap` key surface and its nested key combinations                                                                                                     |
| `components/_placeholder.scss` | `components`  | Placeholder glow and wave stopped under reduced motion                                                                                                           |
| `components/_chip.scss`        | `components`  | The `chip` token and its `chip-remove` button geometry                                                                                                           |
| `components/_tags.scss`        | `components`  | The `tags` token field, its focus-within border, and its `tags-input` field                                                                                      |
| `surfaces/_drag.scss`          | `surfaces`    | The sortable handle's cursor, touch action, and selection                                                                                                        |
| `surfaces/_follow.scss`        | `surfaces`    | The follow log host's smooth scroll, scroll anchoring, and end sentinel                                                                                          |
| `surfaces/_listbox.scss`       | `surfaces`    | The listbox popup's anchoring, room bound, option cursor, and touch-width targets                                                                                |
| `surfaces/_resizer.scss`       | `surfaces`    | The column separator's hit area on its header cell's edge                                                                                                        |
| `surfaces/_splitter.scss`      | `surfaces`    | The splitter host's pane layout, axis, and `--vn-splitter-size` basis                                                                                            |
| `composables/_clear.scss`      | `composables` | No native cancel control on a search field that a `--clear` button follows                                                                                       |
| `composables/_copier.scss`     | `composables` | The copied outline button's success surface and emphasis ink                                                                                                     |
| `composables/_drag.scss`       | `composables` | The sortable's dim, insertion line, over tint, and empty-host outline                                                                                            |
| `composables/_expand.scss`     | `composables` | The table row toggle's turning chevron and its detail row's tertiary surface                                                                                     |
| `composables/_intake.scss`     | `composables` | The intake host's over tint and outline while a file drag is over it                                                                                             |
| `composables/_listbox.scss`    | `composables` | The active option's paint in a dropdown menu or list group, the matched-text highlight, and the forced-colors active mark                                        |
| `composables/_resizer.scss`    | `composables` | The column separator's resize cursor, its divider, and its focus ring                                                                                            |
| `composables/_sort.scss`       | `composables` | The resting sort cue and sorted table header's direction mark                                                                                                    |
| `composables/_splitter.scss`   | `composables` | The separator's resize cursor, its full-length divider, its centered grip, the focus ring on that grip, and its transparent fill, which takes the host's surface |
| `composables/_toaster.scss`    | `composables` | The danger subtle paint of an alert toast in a Toaster stack                                                                                                     |
| `composables/_tree.scss`       | `composables` | The tree's level indentation, parent chevron, current row fill, and focus ring                                                                                   |
| `modifiers/_contrast.scss`     | `modifiers`   | The `contrast-check` boundary and `contrast-outline` secondary, primary, success, and danger buttons                                                             |
| `modifiers/_drag.scss`         | `modifiers`   | The sortable's `drag-KEY` variant classes                                                                                                                        |
| `modifiers/_status.scss`       | `modifiers`   | The `status-dot-KEY` variant colors and glyphs                                                                                                                   |
| `utilities/_sizing.scss`       | `utilities`   | Base and responsive small viewport heights and zero minimum flex dimensions                                                                                      |
| `utilities/_borders.scss`      | `utilities`   | The `border-dashed` border style                                                                                                                                 |
| `utilities/_overflow.scss`     | `utilities`   | The `overflow-BREAKPOINT-VALUE`, `overflow-x-BREAKPOINT-VALUE`, and `overflow-y-BREAKPOINT-VALUE` classes                                                        |

§ Listbox states the listbox selectors, the `--vn-listbox-height` property, and the listbox proofs,
§ Sortable list states the drag selectors, the `--vn-drag-*` properties, and the drag proofs,
§ Table column sort states the sort mark and its proofs, § Level tab panes states the `level`
class and its proofs, § Viewport heights states the `svh-KEY` classes and their proofs,
§ Contrast classes states the `contrast-check` and `contrast-outline` classes and their proofs, and
§ Component paint states the paint tokens and their proofs. Each partial
writes its folder's layer a single time, as the
`writes the tabs component partial in one components block, beside a planted bootstrap control`
case, the
`writes the paint component partial in one components block, beside a planted bootstrap control`
case, the
`writes the drag surface partial in one surfaces block, beside a planted bootstrap control` case,
the `writes the listbox surface partial in one surfaces block, beside a planted bootstrap control`
case, the `writes the listbox composable partial in one composables block, beside a planted bootstrap control`
case, the `writes the drag composable partial in one composables block, beside a planted bootstrap control`
case, the
`writes the sort composable partial in one composables block, beside a planted bootstrap control`
case, the
`writes the drag modifier partial in one modifiers block, beside a planted bootstrap control` case,
the
`writes the contrast modifier partial in one modifiers block, beside a planted bootstrap control`
case, and the
`writes the sizing utility partial in one utilities block, beside a planted bootstrap control` case
pin. Each partial reaches Bootstrap's tokens through `var(--bs-*)` references alone and calls none
of Bootstrap's mixins, because those mixins write the `bootstrap` layer or `!important`
declarations outside every layer. The `modifiers/_drag.scss` and `components/_paint.scss` partials
load `src/bootstrap/_maps.scss` for the keys and values of their variant classes, and
`_variants.scss` loads it for the keys of its paint tokens. The `elements/_controls.scss` partial reads that
module's spacer scale and theme-color keys for its component exclusions, and the
`surfaces/_listbox.scss` partial reads its `md` grid breakpoint for the touch-width option target.
The `utilities/_sizing.scss` and `utilities/_overflow.scss` partials read its `$grid-breakpoints`
for their responsive classes, and the `modifiers/_status.scss` partial reads its `$theme-colors`
keys for the status classes. Every other partial loads nothing from `src/bootstrap`. A partial reads the
token that a Bootstrap class already varies on its host instead of generating a rule per variant.
Where no Bootstrap class varies a color on
the host, as for the sortable's line, over tint, and outline, the partial generates one variant
class per key with one `@each` over the keys of a Bootstrap map. Every `transition` declaration
goes through the `transition` mixin, which writes `transition: none` under
`prefers-reduced-motion: reduce`, and every animation goes through the `reduced-motion` mixin.

A variant class follows Bootstrap's class convention, as `list-group-item-success` does: it names
its component and the key of the Bootstrap map it varies over. The `modifiers/_drag.scss` partial
writes the sortable's classes in the `modifiers` layer with one `@each` over the keys of
`$theme-colors`, one class per key in map order, and each class sets `--vn-drag-color` on a
`[data-vn-drag]` host to its key's value in `$theme-colors-text`. The default maps generate the
following classes:

| Class            | Layer       | Sets `--vn-drag-color` to           |
| ---------------- | ----------- | ----------------------------------- |
| `drag-primary`   | `modifiers` | `var(--bs-primary-text-emphasis)`   |
| `drag-secondary` | `modifiers` | `var(--bs-secondary-text-emphasis)` |
| `drag-success`   | `modifiers` | `var(--bs-success-text-emphasis)`   |
| `drag-info`      | `modifiers` | `var(--bs-info-text-emphasis)`      |
| `drag-warning`   | `modifiers` | `var(--bs-warning-text-emphasis)`   |
| `drag-danger`    | `modifiers` | `var(--bs-danger-text-emphasis)`    |
| `drag-light`     | `modifiers` | `var(--bs-light-text-emphasis)`     |
| `drag-dark`      | `modifiers` | `var(--bs-dark-text-emphasis)`      |

The `lists every theme-color key as a sortable variant class in map order` case reads the table
against the `theme-colors` keys of the `tests/fixtures/bootstrap/maps.json` fixture; see the
[guide proofs](../tests/guides.test.ts). A class acts only on a `[data-vn-drag]` host, and a class
outside the table, a misspelled one included, matches no rule and leaves the default chain in
place, with no refusal.

The classes generate from the maps. The keys come from `$theme-colors` and the values from
`$theme-colors-text`, so a compilation that configures either map through `@use … with` before it
loads the partial changes the generated classes, and a `$theme-colors-text` map that lacks a key
refuses the compile with the message `maps.$theme-colors-text holds no KEY key`. The
`generates one sortable color rule per theme-color key from the text-emphasis map`,
`generates exactly a planted key set through @use with, where a hand-listed control emits every key`,
and `refuses a family map that lacks a theme-color key` cases pin the rules, a configured key set,
and the refusal; see the [conformance proofs](../tests/conformance.test.ts). The
`compiles the styles Sass export through a package importer [requires the registry]` case reads one
class rule per key from an install, and the
`compiles the themes Sass export through a package importer with no color rule [requires the registry]`
case reads none in the themes export; see the [distribution proofs](../tests/distribution.test.ts).

The `modifiers` layer follows `composables`, so layer order decides a `--vn-drag-color` declaration
on the host: a `composables` declaration loses to the class, and a `utilities` declaration or your
unlayered declaration wins over it. The
`keeps the class color over a composables declaration and yields to a utilities declaration` case
reads both layers. The `pins every Veneer token leaf to the built styles sheet both ways` case
reads every declaration of a `--vn-*-color` property in the `modifiers` layer under a selector that
carries a `CLASS_NAMES.veneer.modifiers` class, and the
`pins every Veneer class leaf to the built styles sheet both ways` case pins the classes to the
`CLASS_NAMES.veneer` group.

The maps give a variant three color families that retune by color mode: `$theme-colors-text`,
`$theme-colors-bg-subtle`, and `$theme-colors-border-subtle`, whose values are the
`--bs-KEY-text-emphasis`, `--bs-KEY-bg-subtle`, and `--bs-KEY-border-subtle` tokens. The `--bs-KEY`
tokens of `$theme-colors` keep one value in both modes. The sortable reads the text-emphasis family,
so a theme pack moves its colors only by retuning the `--bs-KEY-text-emphasis` tokens. Every map
value is a `var()` reference that no Sass color function can read, and no map holds a contrasting
foreground, because Bootstrap computes the foreground of `btn-KEY` and `text-bg-KEY` at compile
time. For a solid fill with a contrasting foreground, carry Bootstrap's own `text-bg-KEY` class. A
theme pack that retunes `--bs-KEY` derives the fill so that Bootstrap's label ink keeps reading on
it, because no token reaches that ink. The `$spacers`, `$border-widths`, and `$font-sizes` maps hold literal lengths, so they give a
variant no size that a theme retunes.

Your overrides over the sheet resolve as the following table states:

| Override                                                                     | Result                                                                                                                                          | Proof                                                                                                                                                  |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| An unlayered normal rule at any specificity                                  | Wins over every rule the sheet writes                                                                                                           | `lets an unlayered rule beat both faces (consumer position: %s)`                                                                                       |
| A rule in a layer later in the order                                         | Wins over an earlier layer at any specificity                                                                                                   | `resolves the same cascade in all 6 sheet permutations`                                                                                                |
| A Bootstrap utility on the same element and property                         | Wins over the sheet's declaration, because the utility is `!important` outside every layer                                                      | `dims the dragged item through the transition mixin, stops it under reduced motion, and yields to an author opacity utility`                           |
| An unlayered `--vn-drag-color` declaration on a host with a `drag-KEY` class | Wins over the class on the host and on every item without its own `data-bs-theme`; an item with its own `data-bs-theme` keeps the class's color | `keeps an unlisted class, an item class, nested hosts, a grouped neighbor, a background utility, and an author declaration on their documented colors` |

### Level tab panes

Add the `level` class to a Bootstrap `tab-content` to hold the content at its tallest pane's height
at every tab, with no script. Bootstrap removes an inactive pane from layout with `display: none`,
so without the class the content's height follows the active pane. The `components/_tabs.scss`
partial writes three rules in the `components` layer: `.tab-content.level` is a one-column grid
whose track has a zero minimum, every `.tab-pane` child shares that one cell and stays displayed
under `visibility: hidden`, and the `.active` pane is `visibility: inherit`, so it shows on the page
and stays hidden inside a closed drawer or dialog that parks its content at `visibility: hidden`. A
hidden pane still sizes the cell, and it stays out of the tab order and the accessibility tree. The
Tab engine keeps
toggling `active` and `show`, and Bootstrap's `fade` keeps its own opacity transition. The zero
track minimum keeps a pane's wide content, such as a scrolling table, inside the content's inline
size. The `CLASS_NAMES.veneer.modifiers.level` member names the class. The class also holds a slot of
in-place alternatives that no tabs switch, as the Settings alert slot does; the owner then toggles
`active` on the pane to show and leaves the others at `visibility: hidden`, which takes their
controls out of the tab order and the accessibility tree, and the tallest alternative sets the
height. Author no `inert` or `aria-hidden` on such a pane, because the cascade already hides it.

With three panes of 100px, 300px, and 200px, the
`holds a level content at its tallest pane at every tab and moves no pane, beside an unlevelled Bootstrap control`
case reads a 300px content and an unmoved pane at every tab, where the unlevelled control follows
the active pane. The
`keeps inactive level panes out of the tab order and the accessibility tree, beside a planted visible control`
case walks the Tab key and reads the tab panels, the
`keeps the active level pane hidden inside a hidden ancestor, beside a planted visible control`
case reads the panes under a hidden wrapper, where a planted `visibility: visible` on the active
pane puts it back into the accessibility tree, the
`runs the pane fade on show inside a level content, where an immediate pane runs none` case reads
the incoming pane's opacity transition, and the
`keeps a wide scrolling pane inside the level content inline size, beside an unlevelled Bootstrap control`
case reads the scrolling pane's width; see the
[tabs proofs](../tests/src/styles/components/tabs.test.ts).

### Viewport heights

Add an `svh-KEY` class to give an element a fixed height in a fraction of the small viewport
height, the height a mobile browser leaves while it shows its toolbars, where `KEY` is 25, 50,
75, or 100. The `utilities/_sizing.scss` partial writes the classes in the `utilities` layer
with one `@each` over its `$viewport-heights` map, as the following table lists:

| Class     | Layer       | Sets `height` to |
| --------- | ----------- | ---------------- |
| `svh-25`  | `utilities` | `25svh`          |
| `svh-50`  | `utilities` | `50svh`          |
| `svh-75`  | `utilities` | `75svh`          |
| `svh-100` | `utilities` | `100svh`         |

The responsive forms use the same scale: `svh-sm-KEY`, `svh-md-KEY`, `svh-lg-KEY`,
`svh-xl-KEY`, and `svh-xxl-KEY`. They apply from Bootstrap's respective minimum widths
of 576, 768, 992, 1200, and 1400 pixels. Before the breakpoint they set no height, so
content determines the element's height. Use `svh-lg-75` for a window that holds its height
on desktop and flows naturally on a narrow screen. The registry nests each breakpoint under
`CLASS_NAMES.veneer.utilities.svh`, such as `svh.lg['75']`.

Add `min-w-0` to a flex child that must shrink for truncation, or `min-h-0` to one that must
shrink for scrolling. Each sets only its named minimum dimension. The
`applies responsive svh scales only from each Bootstrap breakpoint` case reads every scale
immediately before, at, and after its threshold. The
`lets flex children shrink only with the zero minimum utilities` case reads each minimum beside
an unclassed control; see the [style integration proofs](../tests/src/styles/integration.test.ts).

Put one on a region whose item count, folder, or tab changes, and Bootstrap's
`overflow-y-auto` on the part that scrolls, so the region keeps one height at every count. The
small viewport doesn't change while a toolbar shows or hides, so the region fits the visible
area and keeps its size while the page scrolls; Bootstrap's `vh-100` reads the large viewport,
which runs under a toolbar that shows. The classes declare normal values, so they win over a
Bootstrap component's height by layer order. A Bootstrap height utility on the same element,
such as `h-100`, wins over them, because Bootstrap writes each utility `!important` outside
every layer, so don't pair an `svh-KEY` class with an `h-*` class. The
`CLASS_NAMES.veneer.utilities.svh` group names the classes. A dropdown, tooltip, or popover
inside such a region escapes its overflow, because the engine's `BootstrapPlacement` positions the
panel `fixed`.

Add `overflow-y-lg-auto` with `svh-lg-25` to bound a scrolling region from `lg` only. Bootstrap
ships `overflow-auto`, `overflow-x-auto`, and `overflow-y-auto` with no breakpoint forms, so the
`utilities/_overflow.scss` partial writes `overflow-BREAKPOINT-VALUE`,
`overflow-x-BREAKPOINT-VALUE`, and `overflow-y-BREAKPOINT-VALUE` for `sm`, `md`, `lg`, `xl`, and
`xxl` with the values `auto`, `hidden`, `scroll`, and `visible`, 60 classes in all. Each sits in
the `utilities` layer inside the breakpoint's minimum-width query and carries `!important`, as
Bootstrap's own overflow utilities do. Below the breakpoint the element keeps its natural
overflow and height, so a phone page carries no scroll inside its scroll. The Bootstrap entry
ships none of them. The `CLASS_NAMES.veneer.utilities.overflow` group names the classes by
breakpoint, such as `overflow.lg.y.auto` for `overflow-y-lg-auto`. The
`emits each breakpoint form of overflow, overflow-x, and overflow-y with every value, none of them in the Bootstrap sheet`
and `scrolls a region from lg only and leaves its natural overflow below, at 390 and 1280` cases
read them; see the [overflow proofs](../tests/src/styles/utilities/overflow.test.ts).

Hold a side-by-side window at one height with the following markup, where the side columns
hold `offcanvas-lg` drawers:

```text
<div class="row g-0 flex-lg-nowrap svh-75">
	<div class="col-lg-3 border-end d-flex flex-column">
		<div class="offcanvas-lg offcanvas-start flex-grow-1 overflow-y-auto" id="folders"></div>
	</div>
	<section class="col-lg-4 h-100 d-flex flex-column">
		<div class="px-3 pt-3 pb-2 border-bottom"><h2 class="h6 mb-1">Inbox</h2></div>
		<div class="flex-grow-1 overflow-y-auto"></div>
	</section>
	<div class="col-lg-5 border-start d-flex flex-column">
		<div class="offcanvas-lg offcanvas-end flex-grow-1 overflow-y-auto" id="reader"></div>
	</div>
</div>
```

Below `lg` each drawer is fixed, so its column lays out zero tall, and `h-100` holds the middle
column at the row's height. The divider between the list and the reader is the reader column's
`border-start`, which draws from `lg` only because that column has no height below it; a
`border-end` on the list section would draw a second edge against the frame's own border. From
`lg`, `flex-lg-nowrap` keeps the columns on one flex line exactly as tall as the row, so a pane
taller than the row scrolls inside it; a wrapping row sizes its line to the tallest pane and
overflows. Each scroller is the flex item that shrinks, because a scroll container's automatic
minimum size is zero. The proofs run in desktop Chromium, which has no dynamic toolbar, so they
read `svh` equal to `vh`; no device reading of a toolbar change exists. The
`writes the sizing utility partial in one utilities block, beside a planted bootstrap control`,
`sizes each svh class to its fraction of the viewport height at 1280 × 800 and 390 × 844, beside an unclassed control`,
`yields to a Bootstrap height utility and an unlayered rule and wins over a Bootstrap component height`,
and
`holds a side-by-side window at its svh height from lg while one pane outgrows it, where a wrapping row grows with that pane`
cases pin the layer, the heights, the cascade, and the window; see the
[sizing proofs](../tests/src/styles/utilities/sizing.test.ts). The
`lists every small viewport height class in map order` case reads the table against the
registry; see the [guide proofs](../tests/guides.test.ts).

### Contrast classes

Add `contrast-outline` to a container to lift its `btn-outline-secondary`, `btn-outline-primary`,
`btn-outline-success`, and `btn-outline-danger` descendants; a `data-vn-copied` button keeps its
success surface. Secondary ink and borders use `--bs-emphasis-color`;
primary, success, and danger mix their text-emphasis color equally with that emphasis color. Hover mixes
92% body background with emphasis color, and active buttons pair the body background as ink with the resting ink
as their fill. Keyboard focus keeps Bootstrap's own button shadow. Disabled
buttons use secondary ink and Bootstrap's disabled opacity. Tokens resolve on each button,
including inside a nested color mode. Outside the scope, Bootstrap's outline treatment stays
unchanged. The `CLASS_NAMES.veneer.modifiers.contrast.outline` leaf names the scope. The
`lifts scoped outline ink and borders in every look and distinguishes interactive and disabled states`
case measures light, dark, One Half light, and One Half dark. The
`lifts every showcased outline pairing in $name` case reads each variant on the body, tertiary,
and every alert surface in those looks, including hover, active, keyboard focus, and disabled
distinctions; see the [style integration proofs](../tests/src/styles/integration.test.ts).

Add `contrast-check` to a page root or to any container to lift the rest boundary of a check box,
radio, or switch, which reads under 3:1 in every look. The class is opt-in: a page without it
renders as Bootstrap renders it, and the default pack keeps Bootstrap's values, because the class
changes no token and no rule outside its own scope. A theme pack reaches it through the tokens it
reads, so One Half needs no pack token of its own. The `modifiers/_contrast.scss` partial writes
both contrast classes in the `modifiers` layer, which wins over the `components` paint by layer
order, so no rule needs the specificity that the paint partial's selectors carry. The
`CLASS_NAMES.veneer.modifiers.contrast.check` leaf names the class. Veneer adds no focus class:
every control keeps Bootstrap's own focus ring, which § Theme packs states for each pack.

Bootstrap draws an unchecked check box, radio, and switch with `--bs-border-color`, which reads
1.30:1 on the light body, 1.89:1 on the dark one, 1.42:1 under One Half light, and 1.68:1 under
One Half dark (library gap 41a, closed). Inside a `contrast-check` scope, each unchecked box draws that
boundary in `--bs-secondary-color`, the secondary text color, and the reading rises to 5.18:1 or
better in the four looks. The rule skips every state that paints its own border: a checked box, an
indeterminate check box, `is-valid`, `is-invalid`, and a valid or invalid box inside `was-validated`.
A radio matches `:indeterminate` while its group has no checked member, so only a check box reads
that state. A focused box keeps its boundary, and a disabled box takes the same boundary at its own
opacity. The rule touches no divider, because `--bs-border-color` keeps its value, and the boundary
of a text control stays Bootstrap's. The
`paints the rest boundary of check boxes, radios, and switches at 3:1 in four looks and keeps every other state`
case reads the boundary of a box at rest on both surfaces beside the stock boundary, and reads that
each other state keeps the paint it has without the scope; see the
[contrast proofs](../tests/src/styles/modifiers/contrast.test.ts).

### Selection

Veneer adds no selection class. An active or selected item takes Bootstrap's solid active paint,
as `list-group-item.active`, an active `nav-pills` link, and an active `dropdown-item` draw it, and
an item that carries `aria-current` takes the same paint through the current-location rules. A
Veneer listbox's selected option reads the active-item tokens of the dropdown menu or list group
that frames it, and a current `list-group-item` row of a `data-vn-tree` host takes the list
group's active fill at every level. Selection draws no start edge and changes no font weight, as
Bootstrap's own active items do not, so a label keeps its width as it activates. The
`paints a list row, a nav pill, a listbox option, and a current tree row with Bootstrap's solid active fill at the weight of their rest neighbours`
case reads each family in the light, dark, One Half light, and One Half dark looks; see the
[style integration proofs](../tests/src/styles/integration.test.ts).

### Dashed borders

Pair `border-dashed` with a Bootstrap border utility for an empty drop target. It changes only
the border style, preserving the chosen width and color. Its important declaration overrides
Bootstrap's important border shorthand. The `CLASS_NAMES.veneer.utilities.border.dashed` leaf
names it. The `sets dashed borders only on an opted-in border` case compares it with the solid
stock border; see the [style integration proofs](../tests/src/styles/integration.test.ts). The
Borders reference names it in a Dashed borders figure, through an `OWNERSHIP` row that precedes the
border width rows.

### Native progress

A native `<progress value="35" max="100" aria-label="Route completed">` element uses the
Bootstrap progress track, height, radius, and primary fill without an inline width. The browser
derives the filled fraction from `value` and `max`. The element reads `--bs-progress-*`
properties when supplied and otherwise uses Bootstrap's root surface, radius, and primary
tokens with the stock `1rem` height. The `elements/_progress.scss` partial affects the native
element alone; class-based `.progress` bars retain their Bootstrap treatment. Forced colors
use a `Canvas` track, `Highlight` fill, and `CanvasText` border. The
`skins native progress with Bootstrap track geometry and mode tokens with a native forced-colors fallback`
case compares geometry in both modes and packs and captures the Chromium rendering; see the
[style integration proofs](../tests/src/styles/integration.test.ts). The Progress reference shows
the element beside a Bootstrap bar at the same value, in a Native progress element figure.

### Component paint

Bootstrap compiles the colors of its variants and of its control states into the component rules
as literal values: `.btn-primary` sets `--bs-btn-hover-bg` to `#0b5ed7`, and `.form-control:focus`
sets `border-color` to `#86b7fe`. A root token reaches none of those values. The
`components/_paint.scss` partial points each of them at a token in the `components` layer: at
`var(--bs-KEY)` where Bootstrap's value equals a root token, and at a `--vn-*` paint token where it
doesn't. The `_defaults.scss` partial declares the paint tokens on `:where(:root)` in the `theme`
layer, each equal to the value Bootstrap 5.3.8 compiles, so with no theme pack every component
renders as Bootstrap renders it in light and dark. A theme pack retunes the tokens, and the
components follow.

The partial covers the following components:

- `btn-KEY`: the fill, the border, and the disabled fill read `--bs-KEY`, and hover, press, and the
  focus shadow read `--vn-btn-KEY-hover-bg`, `--vn-btn-KEY-hover-border`,
  `--vn-btn-KEY-active-bg`, `--vn-btn-KEY-active-border`, and `--vn-btn-KEY-focus-rgb`.
- `btn-outline-KEY`: the label and the border read `--vn-btn-outline-KEY-ink`, hover and press
  fill with `--bs-KEY`, and the focus shadow reads `--bs-KEY-rgb`.
- `table-KEY`: the row reads `--vn-table-KEY-bg`, `--vn-table-KEY-ink`, `--vn-table-KEY-border`,
  `--vn-table-KEY-striped-bg`, `--vn-table-KEY-active-bg`, and `--vn-table-KEY-hover-bg`.
- The active items of `dropdown-menu`, `nav-pills`, `pagination`, and `list-group` and the bars of
  `progress` and `progress-stacked` fill with `--bs-primary`.
- The focus shadows of `pagination`, `accordion`, `btn-close`, and `nav-link` read
  `--bs-focus-ring-width` of `--bs-focus-ring-color`, and the `btn-link` focus shadow reads
  `--vn-btn-primary-focus-rgb`.
- A focused `form-control`, `form-select`, or `form-check-input` border reads
  `--vn-form-focus-border` and its ring reads `--bs-focus-ring-width` of `--bs-focus-ring-color`,
  and a checked or indeterminate `form-check-input` fills with `--bs-primary`.
- A `form-range` thumb fills with `--bs-primary`, a pressed thumb with `--vn-form-range-active-bg`,
  and a disabled thumb with `--bs-secondary-color`, and a focused thumb's ring reads
  `--bs-focus-ring-width` of `--bs-focus-ring-color` around a `--bs-white` gap.
- A `form-control` or `form-select` with `is-valid`, `is-invalid`, or a `:valid` or `:invalid`
  state inside `was-validated` draws its icon from `--vn-form-valid-icon` or
  `--vn-form-invalid-icon`; a select sets `--bs-form-select-bg-icon` to it.
- The `blockquote-footer` text, the `dropdown-menu` header, the disabled `btn-link` label, and a
  disabled `form-floating` label read `--bs-gray-600`, the token Bootstrap's Sass source names for
  those grays.

Bootstrap compiles each of these rings at a literal `0.25rem`; the partial reads the width token in
its place, so a scope or a theme pack that sets `--bs-focus-ring-width` moves every ring with the
color. The
`draws every focus ring it re-expresses at the ring width a scope sets, beside the stock width` case
walks the Tab order through each ringed component at the stock width and under a scope that sets
another; see the [paint proofs](../tests/src/styles/components/paint.test.ts).

Every label ink keeps Bootstrap's value: white on primary, secondary, success, danger, and dark, and
black on info, warning, and light. The `text-bg-KEY` classes write the same ink as an important
literal that no layered rule changes, so a pack derives its fills under those inks. Validation
paint stays Bootstrap's: each focus, checked, and indeterminate rule skips a control that carries
`is-valid` or `is-invalid` or matches `:valid` or `:invalid` inside `was-validated`. The one
exception is the validation icon. Bootstrap writes its color into the image, so no root token
reaches it; a `form-control` and a `form-select` with a valid or invalid state read the
`--vn-form-valid-icon` or `--vn-form-invalid-icon` token, which holds the whole image, drawn in
Bootstrap's `#198754` and `#dc3545` by default and in the pack's own `--bs-form-valid-color` and
`--bs-form-invalid-color` under One Half, so the icon and the feedback text beside it share one
color in both color modes. The
`dropdown-menu-dark` class keeps its own header gray. The badge ink, the check, radio, dash, and
switch marks, the switch focus knob, the accordion chevrons, the select chevron, the close icon,
the `navbar` and `carousel-dark` dark variants, placeholders, striped progress bars, backdrops, and
tooltips keep Bootstrap's compiled colors.

The following table lists the paint tokens of the `primary` key and the four form tokens, with the
Bootstrap property each one feeds and its default; every key carries the same token names:

| Token                            | Feeds                                                           | Default            |
| -------------------------------- | --------------------------------------------------------------- | ------------------ |
| `--vn-btn-primary-hover-bg`      | `--bs-btn-hover-bg` of `btn-primary`                            | `#0b5ed7`          |
| `--vn-btn-primary-hover-border`  | `--bs-btn-hover-border-color` of `btn-primary`                  | `#0a58ca`          |
| `--vn-btn-primary-active-bg`     | `--bs-btn-active-bg` of `btn-primary`                           | `#0a58ca`          |
| `--vn-btn-primary-active-border` | `--bs-btn-active-border-color` of `btn-primary`                 | `#0a53be`          |
| `--vn-btn-primary-focus-rgb`     | `--bs-btn-focus-shadow-rgb` of `btn-primary` and `btn-link`     | `49, 132, 253`     |
| `--vn-btn-outline-primary-ink`   | The label and border of `btn-outline-primary`                   | `#0d6efd`          |
| `--vn-table-primary-bg`          | `--bs-table-bg` of `table-primary`                              | `#cfe2ff`          |
| `--vn-table-primary-ink`         | The plain, striped, active, and hover colors of `table-primary` | `#000`             |
| `--vn-table-primary-border`      | `--bs-table-border-color` of `table-primary`                    | `#a6b5cc`          |
| `--vn-table-primary-striped-bg`  | `--bs-table-striped-bg` of `table-primary`                      | `#c5d7f2`          |
| `--vn-table-primary-active-bg`   | `--bs-table-active-bg` of `table-primary`                       | `#bacbe6`          |
| `--vn-table-primary-hover-bg`    | `--bs-table-hover-bg` of `table-primary`                        | `#bfd1ec`          |
| `--vn-form-focus-border`         | The focused control border                                      | `#86b7fe`          |
| `--vn-form-range-active-bg`      | The pressed range thumb                                         | `#b6d4fe`          |
| `--vn-form-valid-icon`           | The valid icon of a `form-control` and a `form-select`          | Check in `#198754` |
| `--vn-form-invalid-icon`         | The invalid icon of a `form-control` and a `form-select`        | Mark in `#dc3545`  |

The `_variants.scss` partial holds Bootstrap's eight fills, their inks, and its hover, press, and
table amounts as Sass data, and `_defaults.scss` computes every default from it with the
`_mixins.scss` functions a pack uses, so one arithmetic derives both. Only the styles barrel loads
`_defaults.scss`, and `_tokens.scss` declares only the shared layer order, so the themes sheet
carries no root. A theme-color key that `_variants.scss` holds no Bootstrap data for refuses the
compile with the message `variants.$variants holds no KEY key`. The `TOKEN_NAMES.veneer.btn`, `TOKEN_NAMES.veneer.table`, and
`TOKEN_NAMES.veneer.form` groups name the tokens, and every class the partial selects sits under
`CLASS_NAMES.veneer.components` at the key path it holds under `CLASS_NAMES.bootstrap.components`.

The `resolves every re-expressed paint to Bootstrap's value with no pack in light and dark, beside a planted wrong default`
case reads every property with and without the styles sheet, the
`keeps hover, keyboard focus, press, and disabled paint equal to Bootstrap's through a real pointer and Tab`
case drives the button states, the
`paints focus, checked, indeterminate, and range states from tokens and keeps validation paint, beside the partial with its guard removed`
case reads the control states, the
`repaints every covered component from a sentinel pack in a light root and a dark island, keeping Bootstrap's inks`
case retunes every token at once, the
`keeps the dark dropdown menu's own header gray under a sentinel pack, beside a light menu that follows it`
case reads the dark menu, and the
`draws the validation icons from paint tokens, equal to Bootstrap's with no pack in light and dark, beside a pack that retunes one token`
case reads the icons of seven fields with and without the styles sheet and with one token retuned; see
the [paint proofs](../tests/src/styles/components/paint.test.ts). The
`draws the One Half valid and invalid icons in the pack's feedback colors in %s, where Bootstrap's fixed fills differ from them in dark`
case reads each icon's color from the resolved image beside the pack's feedback token in light and
dark, and reads Bootstrap's fixed `#198754` outside the pack; see the
[theme proofs](../tests/src/styles/themes/index.test.ts).
Chromium computes no style for a range thumb pseudo-element, so the state case reads the thumb
rules where the sheet declares them. The `pins every Veneer token leaf to the built styles sheet both ways`
case pins the paint tokens to the one `:where(:root)` site, and the
`declares Bootstrap component properties on registered components or native meters and never a root name, beside planted controls`
case pins every other property the sheet declares. The
`emits the paint roots from the defaults partial alone, so the themes sheet carries none` and
`refuses a theme-color key the paint defaults hold no Bootstrap data for` cases pin the roots and
the refusal; see the [conformance proofs](../tests/conformance.test.ts).

### Element-local control defaults

Load `./bootstrap` and `./styles` together. The styles sheet gives an ordinary `button` a neutral
surface and gives `textarea`, `select`, and text-like `input` elements a full-width field treatment.
The admitted input types are `text`, `search`, `email`, `url`, `tel`, `password`, `number`, `date`,
`time`, and `datetime-local`, including case variants. An omitted or empty `type` also receives
the treatment. Checkbox, radio, range, color, file, hidden, button, submit, reset, image, month,
week, and unrecognized input types stay outside it. Selects retain the browser's arrow and picker.

Each rule styles only its matched element. Ancestors never admit a skin or create a page layout.
Bootstrap Reboot still owns ordinary text, links, lists, and tables. Table cells and rows,
input groups, floating labels, and validation feedback require their Bootstrap component classes.
An ordinary control nested inside those structures receives only its own neutral skin.

Exact same-element class tokens exclude a control from the default:

- `btn`, `btn-sm`, `btn-lg`, `btn-link`, `btn-check`, `btn-close`, and `btn-close-white`;
- `btn-KEY`, `btn-outline-KEY`, and `list-group-item-KEY` for each Bootstrap theme-color key;
- `navbar-toggler`, `accordion-button`, `page-link`, `nav-link`, `dropdown-item`,
  `dropdown-toggle`, `dropdown-toggle-split`, `list-group-item`, and `list-group-item-action`;
- `carousel-control-prev` and `carousel-control-next`;
- `form-control`, `form-control-sm`, `form-control-lg`, `form-control-plaintext`,
  `form-control-color`, `form-select`, `form-select-sm`, `form-select-lg`, `form-check-input`,
  and `form-range`.

A button carrying `data-bs-slide-to` also stays outside the skin because Bootstrap carousel
indicators have no component class on the button. A `data-bs-target` alone does not exclude an
ordinary collapse or modal trigger. Use the complete Bootstrap indicator markup, including its
slide marker, for an indicator.

Utility-only classes preserve the default. Compose margin, width, display, text, color, padding,
and border utilities normally; their important declarations win on the properties they own.
Unrelated classes and names that merely contain a component name also preserve the default.
Admission and state selectors use `:where()` in the `elements` layer, so an element selector in
that same layer can override them even when loaded earlier, after the shared layer-order statement.
No class or custom-property registry
entry is added by these defaults.

The skin reads Bootstrap's body, adaptive surface, border, secondary foreground, radius,
border-width, focus-ring, and validation tokens. A control's rest border reads
`--bs-border-color`, as `form-control` draws it. Disabled controls use the secondary surface and
foreground. Read-only fields keep their dimensions and use the tertiary surface. Native
`:user-invalid` changes the border after browser validation; a pristine required field remains
neutral. Keyboard focus draws Bootstrap's ring, a shadow of `--bs-focus-ring-width` in
`--bs-focus-ring-color` with no outline, and a focused field also takes `--vn-form-focus-border`
unless it is `:user-invalid`, which keeps its invalid border. Under forced colors, which drop every
shadow, the ring returns as a `Highlight` outline of twice the border width. The skin adds no
script, validation messages, or compound behavior.

The [control proofs](../tests/src/styles/elements/controls.test.ts) compare resolved Bootstrap
components and variants with and without the styles sheet, and exercise utilities, native states,
nested semantics, light and dark modes, and narrow layouts. Removing the close-button exclusion
changes its measured padding; a classless-only admission control loses utility-bearing defaults.
The same-layer override proof detects raised admission specificity. The
`paints disabled, read-only, native invalid and keyboard focus states in %s` case reads the rest
border, the ring, and the focus border, and the
`returns the ring as a Highlight outline under forced colors, which drop every shadow` case reads
the forced ring. This follows the canonical
`enterprise-veneer` element-local composition procedure and `enterprise-bootstrap` component,
token, native-affordance, and color-mode guidance. Application journeys and visual acceptance
belong to the consuming interface.

### Flush controls

Add `form-control-flush` beside `form-control` for an editable field that keeps Bootstrap's padding
and uses a secondary-color underline at rest with square corners. On hover-capable devices the
field shows its full `--bs-border-color` box at `--bs-border-radius`. Focus shows the full
`--vn-form-focus-border` box, the radius, and Bootstrap's focus ring. Readonly and disabled fields keep their dimensions, transparent surface,
and text color. Validation classes retain their validation paint. The underline clears 3:1 on the
body in the default and One Half packs, in light and dark; a custom surface needs its own reading.
The modifier lives in `components/_flush.scss`. The Flush controls reference shows each state on a text input, on a text area, on a select, and
under valid and invalid validation.

### Native disclosures and meters

The `elements/_details.scss` partial styles `details` and `summary` through zero-specificity
admission. The summary leads with the empty border chevron a tree row and a table detail toggle
draw, through the `chevron` mixin: one box, one stroke in the text color, toward the reading
direction while closed and down while open, turning over Bootstrap's accordion transition of
0.2 seconds `ease-in-out`. The border stroke keeps its system color under forced colors. The
`::details-content` box animates its intrinsic block size through `interpolate-size` over
Bootstrap's collapse transition of 0.35 seconds `ease`. Both transitions use the motion mixin, so
neither runs under reduced motion. The
`S6 draws one chevron for a summary, a tree row, and a table detail toggle, turning over 0.2s and not at all under reduced motion`
case reads the shared box, stroke, and timing; see the
[style integration proofs](../tests/src/styles/integration.test.ts). A shared `name` gives native
exclusive disclosures.
These document disclosures do not replace Bootstrap Collapse or its events. The Native disclosures
reference demonstrates the exclusive group by keyboard.

The `elements/_meter.scss` partial gives `:where(meter)` the `--bs-progress-*` component tokens.
Height and font size derive from the body font size; background and radius read the root tokens,
and the track paints no shadow. The native value, min, max, low, high, and optimum attributes own
the measurement. Each fill takes Bootstrap's `bg-*` color where it reads 3:1 on the secondary
surface and the text-emphasis color where it does not: success and danger use `--bs-success` and
`--bs-danger` in light and their text-emphasis in dark, and warning uses its text-emphasis in light
and `--bs-warning` in dark (default pack readings 3.82, 3.82, and 7.06; the kept emphasis fills
read 6.74, 4.92, and 4.55). One Half keeps the same choice. Write the state in
the visible label too. Forced colors restores native appearance. Native meters shows each state;
Chromium state paint is checked through the parsed sheet because its native pseudo-elements do
not expose independent computed paint. Firefox branches are authored but not browser-verified.

### Current state and sequences

The `components/_current.scss` partial maps a nonempty, non-false `aria-current` to the owning
active variables for pills, tabs, underline navigation, navbar links, page links, and list-group
items. Disabled items keep their disabled treatment. This paint adds no routing behavior and
does not replace `aria-selected` on tabs. A list item with `aria-current="step"` uses the same paint.

Add `steps` to `list-group list-group-numbered` with `list-group-horizontal` or its responsive
breakpoint variant. The current step takes Bootstrap's primary subtle triad, the `list-group-item-primary`
paint, at weight 600, in place of the solid paint a current item takes. Earlier `li` siblings,
derived through `li:has(~ [aria-current="step"])`, keep body ink and end in a 1em `check2` mask in
`--bs-success-text-emphasis`, drawn in CanvasText under forced colors. Later siblings read in
`--bs-secondary-color`. Add a `visually-hidden` span saying Completed to each completed
step; update those spans when the current step changes. An `aria-invalid="true"` step uses the danger
triad and also needs authored error text. CSS cannot announce derived completion. The
`components/_steps.scss` partial keeps Bootstrap's counter and responsive direction.

Add `timeline` to a list group for a chronological list. The `components/_timeline.scss` partial
reads list-group padding and border tokens. It draws the connecting line in `--bs-border-color` and
each marker as a 1px `--bs-secondary-color` ring, and an active row or a row that takes
`aria-current` fills its marker in `currentColor`. Flush, active, and disabled states retain their
list-group paint. Use an ordered list when the sequence matters. The Sequences reference shows steps
and a timeline.

### Status marks and keycaps

Use `status-dot` with `status-dot-KEY`, where KEY is a Bootstrap theme-color key. The
`components/_status.scss` partial draws a 1em mask, aligned at `-0.125em` as Bootstrap Icons
align, from the component's `--vn-status-color` and `--vn-status-icon` tokens. The
`modifiers/_status.scss` partial generates the variants from the theme-color map and refuses a key
without a glyph; the `icon()` function in `_mixins.scss` reads its path data from the `$icons` map of
Bootstrap Icons 1.13.2 (MIT, notice carried in the sheet). Each key has a distinct glyph: primary
`circle-fill`, secondary `dash-circle-fill`, success `check-circle-fill`, info `info-circle-fill`,
warning `exclamation-triangle-fill`, danger `exclamation-octagon-fill`, light `circle`, and dark
`pause-circle-fill`. The color reads the matching text-emphasis token. Forced colors paints the
glyph in CanvasText. No pulse runs. Give the mark adjacent visible words and `aria-hidden="true"`,
or use `role="img"` and an `aria-label` when it stands alone. The Status dots reference shows every
key beside its word and three marks that stand alone with a name, as the
`draws each status key in a glyph of its own beside its word, names each mark that stands alone, and leaves Sequences its steps and timeline`
case reads; see the [reference proofs](../tests/app/browser/Reference.test.ts).

Add `keycap` to `kbd` for adaptive body ink, a tertiary surface, weight 500, and one
`--bs-border-width` edge in `--bs-border-color` on every side.
Nested `kbd` elements describe key combinations; write modifier names as words or label a glyph.
Board help uses nested `kbd.keycap` elements for its Alt and arrow combination; the
`describes the movement shortcut with nested keycaps` case pins the authored structure.
Plain `kbd` retains Bootstrap's treatment. The `components/_keycap.scss` partial owns this
modifier, and Keyboard hints shows Ctrl + K and the Board's arrow shortcuts.

### Pending paint and motion preference

The `components/_paint.scss` partial paints `.btn[aria-disabled="true"]` and
`.btn[aria-busy="true"]` from Bootstrap's disabled color, background, border, and opacity
variables. It preserves pointer access and focus. Draw a busy button as Bootstrap's docs do:
`<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>` and a space before
the visible label, which stays the button's accessible name. The button grows by the 1rem spinner
and the space; it does not hold its resting width. The spinner turns on Bootstrap's `spinner-border`
keyframes and slows under reduced motion, as Bootstrap's does. An `aria-disabled`
button without `aria-busy` shows no spinner.
Applications must refuse their own unavailable actions. This style adds no click guard and
changes no native disabled behavior. Explain the refusal through `aria-describedby`.

The `components/_placeholder.scss` partial stops glow and wave animation under reduced motion
and removes the wave mask. Ordinary motion keeps Bootstrap's behavior. Pending and unavailable
shows the focusable button specimens and both placeholder treatments.

The [published cascade proofs](../tests/src/styles/integration.test.ts) exercise these skins
with the Bootstrap and theme sheets. The cases named with the S15, S6, S7, N4, S5, S2, S4, S12,
S8, and I9 research identifiers cover geometry, state paint, native keyboard operation,
accessible names, contrast, and reduced motion. The showcase journey
`styles2 reaches flush fields, exclusive disclosures, meters, sequences, keycaps, and pending paint`
places the reference sections plus `flush-controls-focused` and `native-disclosures-open`.

## Theme packs

The `./styles/themes` sheet ships the theme packs, compiled apart from the `./styles` sheet. Every
pack is opt-in: set the `data-vn-theme` attribute to a pack's name on an element to apply that pack
to the element and its subtree. The barrel loads the following packs:

- The default pack answers `data-vn-theme="default"` and emits no declaration from its empty light
  and dark maps.
- The One Half pack answers `data-vn-theme="one-half"`. Its light map is One Half Light and its dark
  map is One Half Dark, so the pack follows the nearest `data-bs-theme` attribute as Bootstrap's own
  modes do. The palette is the One Half table and the Vim schemes; see the
  [One Half repository](https://github.com/sonph/onehalf).

The `ships the shared order with only pack scopes, token declarations, and no fabricated defaults`
case pins the two scopes, the empty default pack, and that every declaration the One Half pack
writes is `color-scheme` or a registered token; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts).

A pack retunes tokens and nothing else: Bootstrap's `--bs-*` root tokens and the `--vn-*` paint
tokens § Component paint names. Load the `./styles` sheet beside the themes sheet, and a pack
reaches buttons, table variants, active items, checked controls, and focus borders through the
paint partial. Without the styles sheet a pack still retunes the body, links, emphasis text, subtle
surfaces, borders, alerts, badge fills, and the `bg-*`, `text-*`, and `text-bg-*` utilities, and
Bootstrap's compiled component paint keeps Bootstrap's colors.

One Half maps primary to blue, success to green, info to cyan, warning to yellow, danger to red, and
secondary to the comment gray in light and the gutter gray in dark. Light and dark are the scheme's
white and black, and code is purple. Indigo, purple, and pink share purple, orange shares yellow,
teal shares cyan, and `--bs-blue` through `--bs-cyan` carry the raw hues. The pack leaves
`--bs-black`, `--bs-white`, the gray ramp other than `--bs-gray-600`, `--bs-heading-color`, the
fonts, radii, shadows, gradient, and the focus ring's width on Bootstrap's values.

The pack derives every value at compile time from the palette, as the following list states. A step
is the smallest 5% mix toward a target, starting at 0%, and text steps toward black in the light map
and toward white in the dark map. A value that no step brings to its bar stops the compile with an
error that names the token, its ratio, and the bar.

- A fill keeps Bootstrap's label ink and steps away from it until the ink reads at 4.5:1. In the
  light map a white-label fill also reads at 4.5:1 on the body, and in both maps the primary fill
  reads at 3:1 on the body, because checked controls and active pills and pages paint it. The light
  and dark fills are the scheme's white and black, checked against their inks.
- A subtle surface mixes 20% of the hue into the body. A subtle border mixes Bootstrap's 40% of the
  hue into the light body or 60% into the dark body, then steps toward the body until the emphasis
  color reads at 4.5:1 on it.
- An emphasis token steps until it reads at 4.5:1 on the body, tertiary, and secondary surfaces and
  on its own subtle surface. The secondary color, `--bs-gray-600`, the link, and the code color step
  until they read at 4.5:1 on those three surfaces, and the link hover color moves a further 20%.
  The code color also reads at 4.5:1 on every `--bs-KEY-bg-subtle` surface, because code sits inside
  alerts and subtle cards.
- The emphasis color steps the foreground until its ink at 65% opacity reads at 4.5:1 on the body,
  tertiary, and secondary surfaces, because Bootstrap paints navbar links and text with
  `rgba(var(--bs-emphasis-color-rgb), 0.65)`. One Half's emphasis is therefore darker than its body
  text in light, as Bootstrap's own black emphasis is, and in dark it stays the foreground, whose
  navbar ink already reads at that bar.
- The tertiary color steps the comment gray until it reads at Bootstrap's own tertiary ratio on the
  body, 3.12:1 in light and 4.09:1 in dark, because Bootstrap's tertiary text doesn't reach 4.5:1
  either.
- The body color is the scheme's foreground, checked at 4.5:1 on the three surfaces and on every
  neutral subtle surface, as the emphasis color is.
- The highlight that `mark` and a match mark paint is the warning subtle surface, with the warning
  emphasis color as its text, checked at 4.5:1, so a match reads as Bootstrap's `mark` and never as
  a primary-tinted selection.
- The valid and invalid colors are the success and danger fills in light and their emphasis colors
  in dark, as Bootstrap maps them. The focus border is the pack's primary fill tinted 50% toward
  white, as Bootstrap tints its active color, and the pressed range thumb mixes 70% white into the
  primary fill.
- The focus ring is Bootstrap's own halo over the pack's primary: the primary fill at Bootstrap's 25%
  focus-ring opacity, `rgba(1, 119, 169, 0.25)` in light and `rgba(68, 122, 167, 0.25)` in dark. The
  pack steps neither the ring nor the focus border to a contrast bar, so no focus ring in the pack
  reads as a dark band. The
  `draws the One Half focus ring and focus border by Bootstrap's formula over the pack's primary in light and dark`
  case reads both tokens against the primary and focuses a field and a button; see the
  [theme pack proofs](../tests/src/styles/themes/index.test.ts).
- Button hover, press, and focus values and table border, stripe, press, and hover values follow
  Bootstrap 5.3.8's own amounts from the fill and from the table surface, which is the subtle surface
  for a role key and the fill for light and dark. The table ink is the foreground or the body,
  whichever reads at 4.5:1 first, and every label and table ink is checked on every state.

In the dark map a white-label fill is darker than One Half Dark's hue, because white text must read
on it; the One Half Dark body allows such a fill at most 3.11:1 against it. The bright hues carry
the text, link, focus, info, and warning colors.

The following table lists the One Half fills and text tokens, each with the lowest ratio it reads
over the surfaces its bar names. The emphasis row reads its navbar ink, composited over the surface:

| Token                          | One Half Light | Lowest ratio                                | One Half Dark | Lowest ratio                                |
| ------------------------------ | -------------- | ------------------------------------------- | ------------- | ------------------------------------------- |
| `--bs-body-color`              | `#383a42`      | 7.64 on `--bs-dark-bg-subtle`               | `#dcdfe4`     | 6.06 on `--bs-light-bg-subtle`              |
| `--bs-emphasis-color`          | `#1f2024`      | 4.63 at 0.65 opacity on `--bs-secondary-bg` | `#dcdfe4`     | 4.53 at 0.65 opacity on `--bs-secondary-bg` |
| `--bs-secondary-color`         | `#606164`      | 4.92 on `--bs-secondary-bg`                 | `#a2aab7`     | 4.73 on `--bs-secondary-bg`                 |
| `--bs-tertiary-color`          | `#88898e`      | 3.34 on `--bs-body-bg`                      | `#8d929b`     | 4.48 on `--bs-body-bg`                      |
| `--bs-link-color`              | `#016a96`      | 4.76 on `--bs-secondary-bg`                 | `#61afef`     | 4.69 on `--bs-secondary-bg`                 |
| `--bs-code-color`              | `#952294`      | 4.82 on `--bs-dark-bg-subtle`               | `#e0b5ec`     | 4.63 on `--bs-light-bg-subtle`              |
| `--bs-primary`                 | `#0177a9`      | 4.78 on `--bs-body-bg`                      | `#447aa7`     | 3.06 on `--bs-body-bg`                      |
| `--bs-secondary`               | `#707175`      | 4.67 on `--bs-body-bg`                      | `#6d7480`     | 4.71 with a white label                     |
| `--bs-success`                 | `#40813f`      | 4.54 on `--bs-body-bg`                      | `#5b7549`     | 5.14 with a white label                     |
| `--bs-info`                    | `#0997b3`      | 6.09 with a black label                     | `#56b6c2`     | 8.87 with a black label                     |
| `--bs-warning`                 | `#c18401`      | 6.57 with a black label                     | `#e5c07b`     | 12.16 with a black label                    |
| `--bs-danger`                  | `#c2493e`      | 4.66 on `--bs-body-bg`                      | `#b3565e`     | 4.76 with a white label                     |
| `--bs-light`                   | `#fafafa`      | 20.12 with a black label                    | `#dcdfe4`     | 15.72 with a black label                    |
| `--bs-dark`                    | `#383a42`      | 11.34 with a white label                    | `#282c34`     | 14.00 with a white label                    |
| `--bs-primary-text-emphasis`   | `#01638d`      | 4.91 on `--bs-primary-bg-subtle`            | `#71b7f1`     | 4.51 on `--bs-primary-bg-subtle`            |
| `--bs-secondary-text-emphasis` | `#606164`      | 4.92 on `--bs-secondary-bg`                 | `#a7afbb`     | 4.56 on `--bs-secondary-bg-subtle`          |
| `--bs-success-text-emphasis`   | `#387137`      | 4.59 on `--bs-success-bg-subtle`            | `#98c379`     | 4.60 on `--bs-success-bg-subtle`            |
| `--bs-info-text-emphasis`      | `#066a7d`      | 4.77 on `--bs-info-bg-subtle`               | `#6fc1cb`     | 4.68 on `--bs-info-bg-subtle`               |
| `--bs-warning-text-emphasis`   | `#875c01`      | 4.60 on `--bs-warning-bg-subtle`            | `#e5c07b`     | 5.10 on `--bs-warning-bg-subtle`            |
| `--bs-danger-text-emphasis`    | `#a03c33`      | 4.96 on `--bs-danger-bg-subtle`             | `#e89198`     | 4.52 on `--bs-danger-bg-subtle`             |
| `--bs-light-text-emphasis`     | `#646464`      | 4.70 on `--bs-secondary-bg`                 | `#dcdfe4`     | 6.06 on `--bs-light-bg-subtle`              |
| `--bs-dark-text-emphasis`      | `#383a42`      | 7.64 on `--bs-dark-bg-subtle`               | `#a9abae`     | 4.82 on `--bs-secondary-bg`                 |

The `applies One Half's light and dark maps from the derived fixture, beside an element outside the pack`
case reads every declaration against a fixture that an independent reader derives from the same
rules, and the `holds every One Half bar at or above its ratio in light and dark, beside buildContrast controls`
case renders every bar pair inside the pack and reads its ratio; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts). The
`stops the One Half pack's compile when a palette edit breaks a bar, where the committed palette compiles`
and `refuses a derived token under its contrast bar and names the token` cases pin the refusal;
see the [conformance proofs](../tests/conformance.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/styles/themes';
```

Compile it from Sass:

```scss
@use '@orkestrel/veneer/styles/themes/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme` layer alone. The `theme` layer follows the `bootstrap` layer, so a
pack's `--bs-*` value wins over Bootstrap's declaration on the same element by layer alone. The
`ships the shared order with only pack scopes, token declarations, and no fabricated defaults` case
pins the order, the single layer, and the empty default pack. The styles sheet declares its paint
tokens on `:where(:root)`, whose specificity is zero, so a pack's value wins over them in the same
`theme` layer whichever sheet loads first, as the
`wins over the styles roots on the document root in both sheet orders (themes first: %s)` case pins.
The
`beats Bootstrap on a dark pack root by layer (pack first: %s)` case pins the layer win, and the
`loses to Bootstrap when the pack uses reset (pack first: %s)` case is its control; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts). A pack retunes the line of a
sortable with a `drag-KEY` class through the `--bs-KEY-text-emphasis` tokens, not through
`--bs-KEY`, as § Styles sheet states.

Inside a pack root, the pack follows the nearest `data-bs-theme` attribute, as the following list
states:

- A pack root takes the pack's light values, and a pack root that carries `data-bs-theme="dark"`
  takes its dark values. The `beats Bootstrap on a dark pack root by layer (pack first: %s)` case
  pins the dark root.
- A descendant with `data-bs-theme="dark"` takes the dark values, and a `data-bs-theme="light"`
  descendant inside it returns to the light values. The
  `resolves light, dark, and nested light islands (pack first: %s)` case pins both islands. A
  `data-bs-theme="dark"` element inside a One Half root takes One Half Dark, paint tokens included,
  so its buttons, tables, and checked controls repaint, and its plain text keeps the color it
  inherits unless it carries `text-body`, as in Bootstrap's own modes. The
  `resolves a dark island inside One Half, a light island inside that, and a nested default pack by inheritance`
  case pins the One Half islands.
- A nested `data-vn-theme` element stops the outer pack's selectors. The boundary stops selectors,
  not inheritance: a token the inner pack omits inherits the outer pack's value, so a pack stops
  inherited paint only where it declares the token. The
  `stops selectors at a nested pack but keeps inheritance (pack first: %s)` case pins the limit. A
  nested `data-vn-theme="default"` element inherits One Half's values, because the default pack
  declares none yet (library gap 56), and a `data-bs-theme` element inside it takes Bootstrap's mode
  tokens beside One Half's inherited fills and paint tokens.
- A pack root inside a dark ancestor carries its own `data-bs-theme="dark"` attribute, or it
  renders light, because the pack's light values sit on the pack root itself. The
  `requires dark on the pack root inside a dark ancestor (pack first: %s)` case pins the rule.
- An element that carries `data-bs-theme` outside every pack root receives Bootstrap's modes and no
  pack value. The `requires a pack opt-in (pack first: %s)` case pins the opt-in.

Your overrides over a pack resolve as the following table states:

| Override                                         | Result                                                   | Proof                                                                           |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| An unlayered token declaration                   | Wins over the pack value at any specificity              | `lets an unlayered consumer token beat the One Half value (consumer first: %s)` |
| A nested `data-vn-theme` root                    | Stops the outer pack's selectors; omitted tokens inherit | `stops selectors at a nested pack but keeps inheritance (pack first: %s)`       |
| A `data-bs-theme` attribute inside the pack root | Switches between the pack's light and dark values        | `resolves light, dark, and nested light islands (pack first: %s)`               |

A custom property is a normal declaration, so the unlayered row follows the unlayered normal row
the consumer case pins against the `bootstrap` layer; see the
[composition proofs](../tests/integration.test.ts).

## Composition

Every Veneer sheet opens with the same order statement. The first statement a page reads fixes the
order, and a later statement cannot move an existing layer, so whichever Veneer sheet loads first
fixes the order and the others add nothing. The
`resolves the same cascade in all 6 sheet permutations` case loads the fixture of every published
sheet in every order and reads one layer order and one resolved style; see the
[composition proofs](../tests/integration.test.ts).

The order places each layer for a reason, as the following list states:

- The `reset` layer precedes the `bootstrap` layer, so a `bootstrap` rule beats a
  `reset` rule by layer alone, as the `loses to Bootstrap when the pack uses reset (pack first: %s)`
  case reads; see the [theme pack proofs](../tests/src/styles/themes/index.test.ts).
- The `theme` layer follows the `bootstrap` layer, so a theme pack retunes a `--bs-*` token on the
  element where Bootstrap declares it by layer alone.
- The `surfaces`, `composables`, and `modifiers` layers precede the `utilities` layer, so a
  single-property class still wins over state chrome.

A `@layer` statement can precede `@import` rules, so your entry sheet can open with the full order
statement before it imports anything; see
[CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/#at-import).

## Showcase

The phone page bars use deliberate rows at 320, 360, 390, and 440 px. Settings, Dispatch, Files,
and Accounts remove their phone-only status reservations; desktop retains its held geometry.
Mail keeps Folders and Compose the same height beside the brand glyph, and the recipient field
draws one focus ring: the tags wrapper takes Bootstrap's ring and focus border, and the input
inside it draws neither an outline nor a shadow.
Workspace puts its title above Rename and Remove, with 10/16 textarea rows below `lg` and 14/28
from `lg`. Accounts stacks its range, page-size row, and equal-width pager buttons below `sm`.
Article stacks Related reading and its full-width comparison action below `sm`.
The page proofs are `keeps the phone settings bar and active hint compact at %s`,
`keeps phone dispatch controls grouped and shipment rows compact at %s`,
`keeps phone mail actions aligned and recipient focus singular at %s`,
`keeps phone file feedback natural and resize controls aligned at %s`,
`keeps the phone document title readable and expansion bounded at %s`,
`keeps phone account feedback compact and pager deliberately stacked at %s`, and
`keeps phone article navigation and comparison actions deliberately stacked at %s`.
The journey `keeps the mobile page actions reachable through navigation and editor expansion`
captures those pages plus expanded Workspace, Shipments, `article-comparison`, and
`mail-compose-focus`, through visible navigation and actions.

The browser showcase is a workbench on Bootstrap's markup and classes alone, run by Veneer's sheets
and engine. It opens on Overview with “Bootstrap. Put to work.” and the actual Board. An empty hash
or `#overview` shows that opening; `#board` shows the same mounted Board without it. Overview shows
one `h1`, the opening's headline, and the Board's task heading becomes an `h2` beside it; on
`#board` the Board's own heading is the `h1` again, and Settings shows its task heading as its one
`h1`, as the
`shows one h1 on every destination and heads the Board with an h2 only beside the Overview opening`
case reads on Overview, Board, and Settings. Each example and page stage heads its task with an
`h1`; the Dispatch and Accounts fragments add an `h1.h3` page header inside their frame, as
§ Page header and empty states draws it, and the Typography section's Display headings figure keeps
Bootstrap's six `h1` elements beside the section title. Six examples
(Board, Settings, Records, Prices, Files, and Workspace), six pages for Harborline, a fictional freight
dispatcher (Dispatch, Mail, Accounts, Launch, Sign in, and Article), the Reference index, and each
retained reference section have focused destinations. Settings saves real workspace preferences on
this device through versioned IndexedDB; every other example and every page holds sample data for
one page session.

The Overview opening sets the headline in `display-3 fw-bold lh-1 mb-4` beside a lead, a primary Try
the board link to `#board`, and an outline secondary Open the pages link to `#dispatch`. The How
this page is built plates stack on one left edge and one right edge at every width, each led by its
figure in `strong` and closed by a link of two words, and they stay still under either motion
preference. A gallery follows with one linked card and component preview per page, in
`PAGE_SECTIONS` order. The page footer separates its inline facts with `vr` rules hidden from
readers. The `shell design shows component previews for every page and leads each plate with its figure`,
`keeps Overview plates still under either motion preference and points the secondary action to pages`,
`stacks the Overview plates on one left edge and one right edge at narrow and wide widths, beside a planted indent`,
and `shell design separates footer facts with vertical rules` cases read the opening; see the
[factory proofs](../tests/app/browser/factories.test.ts).

The page loads no app stylesheet. `Showcase.start` appends the built Bootstrap, styles, and themes
sheets to the head as `style#veneer-bootstrap`, `style#veneer-styles`, and `style#veneer-themes`,
in that order. Every class the app authors is a registry name: a `CLASS_NAMES.bootstrap` class, a
Veneer class such as `drag-primary`, `level`, or `contrast-check`, an `UNDECLARED_CLASS_NAMES`
marker, which is the carousel's `slide` or, inside the State classes section alone, `hide` and
`modal-open`, or an icon token. Authored markup carries no `style` attribute, and the shell's hooks are
attributes: the root `[data-workbench]`, the banner `[data-workbench-banner]`, the body container
`[data-workbench-body]`, each destination's `[data-workbench-screen]`, each example or page stage's
`[data-workbench-stage]`, and each page's `[data-workbench-frame]`. The
`mounts three ordered sheets without app rules or root inline geometry` case reads the three
sheets in that order with no app rule and no root inline style; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts). The
`carries only registry, engine marker, and icon class tokens, no style attribute, and unique ids`
case reads the mounted shell's classes; see the [factory proofs](../tests/app/browser/factories.test.ts).
Where stock classes fall short, the page composes the nearest stock answer, and the
Library gaps section of the [roadmap](../ROADMAP.md) records the need as a numbered gap.

Build the package before the page, because the page reads the built Bootstrap sheet:

```sh
npm run build
npm run build:showcase
```

The `build:showcase` script writes one self-contained file. Its `build-id` stamp is the SHA-256 of
the page with the stamp line omitted, so you can recompute it from the page alone.

### Header

Light, Dark, One Half, and Go to pair their words with sun, moon-stars, palette, and search icons.
Go to shows an `aria-hidden` Ctrl K keycap beside its existing `aria-keyshortcuts` declaration.
Its combination nests `kbd` elements inside `kbd.keycap`; the Go to footer uses `keycap` on each key.
Contents adopts a flat `data-vn-tree` host with collapsed group parents and native section links
inside its leaf rows. Each arrival, by the rail, Go to, a typed hash, Back, or Forward, opens the
group that holds the destination and leaves every other group as the reader left it. Search
replaces the active row set with matching leaves and their parents and opens each matching group;
a blank field gives the groups back as they stood before the search. The Tree retains ownership of
disclosure and roving focus. The
`boots with only the current Contents group open and opens the destination group on every route`
case proves the disclosure in the [Showcase proofs](../tests/app/browser/Showcase.test.ts). Its Clear button sends `--clear` to the
search field, which clears, emits input and change, and takes focus. The
`discloses Contents groups by keyboard, filters the Tree, and follows a leaf without losing current state`
case proves the shell composition in the [Showcase proofs](../tests/app/browser/Showcase.test.ts).
The shell carries `contrast-outline` with its check scope and leaves focus to Bootstrap. The
`shell design gives the %s header button an icon` case reads the icons; see the
[factory proofs](../tests/app/browser/factories.test.ts).

The banner is `header[data-workbench-banner].fixed-top.bg-body.border-bottom`, so Bootstrap's
fixed z-index of 1030 holds it above every sticky element, which Bootstrap stacks at 1020. Its bar
holds the skip link first, then the Overview brand link with the Bootstrap version pill from `lg`,
the Primary navigation from `md`, the Color mode group with Light and Dark, the Theme group with One
Half, the Go to button from `md`, the Contents button below `lg`, and the visually hidden
`Showcase state` status. Its only `.btn` elements are Light, Dark, One Half, Go to, and Contents,
and a color mode press repaints each of them with that mode's outline variant, `btn-outline-dark`
or `btn-outline-light`. Bootstrap supplies their hover, pressed, and focus states. The bar carries
`py-1 py-md-0`, so the banner is 43 px tall from `md` and a 40 px row below it; at 390 px the
brand, Light, Dark, One Half, and Contents share that one row. The One Half button keeps its name
and explains the pack to a reader who does not know it: the button takes `PACKS`' description, A
second color palette that works with Light or Dark, as its `title` and as an `aria-describedby`
sentence in a visually hidden `span` beside the group, because a sibling inside a button group would
change which button Bootstrap rounds. The
`explains the One Half pack to a reader who does not know the name, beside the button that selects it`
case reads the description against the Color mode buttons, which carry none; see the
[factory proofs](../tests/app/browser/factories.test.ts).

The Primary navigation's Overview, Examples, Pages, and Reference links open `#overview`,
`#board`, `#dispatch`, and `#reference`. The exact destination link reads
`aria-current="location"`, and the link of the area that holds the destination reads
`aria-current="true"` and carries `active`. The Examples switcher shows only on examples and the
Pages switcher only on pages, as the
`marks exact destinations and containing areas while showing only their switcher` case reads. The
`keeps the fixed banner above rail and page layers after scrolling at %i` case scrolls Buttons,
Clearfix, Dispatch, and Article at 1280 and 992 px and hit-tests every theme button and the banner
over each column, and the `keeps the compact sticky header within its bounds at narrow and wide viewports`
case reads the banner's height; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).
Destroy restores the previous root attributes and inline style.

### Contents

One searchable navigation, named Sections inside Contents, lists the populated reference groups.
Showcase, Examples, and Pages stay outside the rail. Go to and the area switchers reach those
destinations by their bare titles. The `names its navigation Sections, apart from the Contents region that holds it`
case reads the navigation's name; see the [factory proofs](../tests/app/browser/factories.test.ts).
Find a section filters only the navigation; Clear, a `btn btn-outline-secondary` in the input group,
restores it and returns focus to the field. The text input carries `role="searchbox"` so no native
search clear duplicates the visible action. The count under the field, `output#contents-results`,
takes `mt-2` and stays empty at rest, so it reserves no band between the field and the tree. The
navigation indents entries under their group labels inside a tree that carries `nav-pills`. Each
entry's link is a `nav-link` with `px-2 py-1`, and the current entry's link takes `active` in place
of `link-body-emphasis`, so it reads as Bootstrap's active pill: the pill's radius, its padding,
and the solid primary fill, sized to its own row inside the rail's gutter and never flush to the
rail's edge, at the weight of every other entry. The
`paints the current Contents link as Bootstrap's active pill inside the rail and Go to's active option with the same solid fill in %s at %i px`
case reads the pill at 1280 and 390 px in light and dark; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts). A filtered-empty block shows its search
icon, heading, and guidance. The
filter matches a link's text through `computeMatch`, the engine's listbox matcher: it folds case and
accents and matches when every word of the query occurs in any order, so `controls form` finds
Form controls as `form controls` does. The field declares `autocomplete="off"`, `autocapitalize="none"`,
`spellcheck="false"`, and `enterkeyhint="next"`. Enter, outside composition, moves focus to the
first visible link, so a phone's keyboard closes over the results; with no visible link it leaves
focus in the field. The count sentence reads `N matching sections`, or `1 matching section` for
one, and an empty result reads
`No matching sections. Clear your search to see all sections.` without hiding the current task.
Native hash links mark their destination with `aria-current="location"`, and the current link
trades `link-body-emphasis` for `active`. The
`filters local navigation, reports no results, clears search, and marks the destination` and
`moves focus from the Contents search to the first match on Enter and keeps Clear and the count sentence`
cases drive the field; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).

The same `div#contents-panel.offcanvas-lg.offcanvas-start` panel is a real Veneer Offcanvas below
992 px and, from that breakpoint, a sticky rail in a `col-lg-3` column on reference destinations.
On Overview, examples, and pages the column carries `d-lg-none` and the main column keeps the
complete container width. From `lg` the panel is `sticky-lg-top vh-100 d-flex flex-column pt-lg-5`:
its top 3rem is a clearance band under the banner, and its
`offcanvas-body d-block flex-grow-1 overflow-y-auto p-3 ps-lg-0` body is the scroller, so the pills
start below the banner, scroll under it, and keep `pe-3` between them and the scrollbar. The body
row's `gy-lg-5` and the rail column's `mt-lg-0` put the band under the banner at rest, so the rail's
first link aligns with the main content. The
`fits the reference rail inside its padded viewport at $width × $height` case reads that geometry
at 992 and 1280 px; see the workbench styles cases of the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

The narrow trigger keeps the label Contents. The drawer owns its dialog role, focus trap, backdrop,
body lock, Escape, and dismiss controls. A link pick closes it and transfers focus to the
destination section, so the next Tab reaches the section's first control. Crossing `lg` releases
modal state, as the `opens the real responsive drawer, traps focus, dismisses it, and releases it across lg`
case reads; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).

### Go to

Go to is a command palette over area and reference destinations, beside the visible
navigation. `createGoTo(document, groups, sections)` reads all populated groups from `GROUPS`;
`createContents` takes the reference groups and their sections from that same registry. The
shell appends it after the footer as `div#go-to.modal[data-vn-palette]` without `fade`, with a
`modal-dialog-scrollable` dialog, a visually hidden `Go to` title, and the search field beside the
close button. The field has no label, so it takes the words it shows, `Find a section`, as its
`aria-label`, and the dialog keeps the name Go to. The list is a static `dropdown-menu position-static d-block w-100 border-0 rounded-0`
frame with a listbox whose active option takes the dropdown's solid active fill: an empty `[data-vn-recent]` Recent group labelled with the `clock-history` icon, then one
group per populated registry group, labelled with the Contents label's type classes and icon, the icon set
`gap-3` from the title, then the centred `No matching sections` icon, heading, and guidance block.
The modal footer shows arrows to move and Enter to go in `kbd` elements at every width, and Esc to
close from `sm`, where the header's close button stands for it below, so the hints keep one row
from 320 px. Each option is an `a.dropdown-item.text-wrap.hstack.gap-2.ps-5[role="option"]` linking
to its section. It leads with its own icon (the section's `icon`, else `hash`) under its group
label's text, and its text sits further in, as a tree row does. Its accessible name is the
section title, and its Veneer mark is described separately. The field declares
`autocomplete="off"`, `autocapitalize="none"`, `spellcheck="false"`, and `enterkeyhint="go"`.

`Showcase.start` composes `createVeneerPalette` on it with `key: 'k'` and `describeSections` for the
status sentence, before the reference scope boots, and `destroy` destroys it. The header button
opens it from `md`, and Control+K or Meta+K opens it at any width while no drawer or dialog is open.
Typing filters options through `computeMatch`, the matcher the Contents search uses. The reference
results agree; Go to also searches area destinations. Enter, a click, or a tap closes the palette, returns
focus to the element that opened it, and follows the option's link, so the destination lands as a
Contents link does, with focus on its heading. While the query is blank, the Recent group lists up
to five destinations chosen in this page session, most recent first. The
`opens Go to from the header button and Control+K and lands on the chosen destination with its heading focused`,
`finds the same destinations as the Contents search for the same query`,
`lists the last destination under Recent on the next open`, and
`ignores Control+K while the Contents drawer or another dialog is open` cases drive it by keyboard
and pointer; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts). The shortcut
refuses only while a dialog or drawer the engine holds open carries `aria-modal="true"`, so the
reference's frozen `.modal.show` specimens drawn in flow don't block it. A departure Go to didn't
start, such as Back, Forward, or a typed hash, dismisses it before the arriving heading takes focus,
as the `dismisses Go to on Back before focusing the arriving page heading` case reads. The
`renders one Go to option per Contents destination in Contents order under the Contents group labels`
case reads its anatomy, the field's name included, against the Contents; see the
[factory proofs](../tests/app/browser/factories.test.ts). The
`sets each Go to option's glyph under its group label's text and its text further in, at %i`
case reads that alignment at 1280 and 390 px before and after a Recent pick, the
`keeps the Go to key hints on one row and the Contents tree under its field without a blank band at %i`
case reads the footer and the Contents field at 320, 360, 390, and 440 px, and the
`paints the current Contents link as Bootstrap's active pill inside the rail and Go to's active option with the same solid fill in %s at %i px`
case reads the active option's dropdown fill and weight beside the current pill in both color
modes; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).

The Dispatch page's own app bar carries a Switch to menu, a Bootstrap dropdown that links to Mail,
Accounts, and Article; it is page content, not the shell's palette, and its name keeps the two
controls apart from `md`, where both render.

### Arrival

A fresh load scrolls the current destination into place and moves no focus, so focus stays on the
body and the destination heading takes no `tabindex`, as the
`leaves native focus alone on a fresh #%s mount` case reads on Overview, Buttons, and Dispatch.
Every later arrival, through a link, a repeated link, Back, or Forward, focuses the destination
heading, so a screen reader announces the destination.

An in-app arrival lands where the content starts at rest. The shell scrolls to the arrival
carrier's document position less the larger of the banner's rendered height and the rest offset of
the `[data-workbench-body]` container, its top margin plus its top padding. The carrier is the Examples
switcher for an example, the Pages switcher for a page, and the destination's screen for a
reference section, so its top reads 72 px from the viewport's top at 1280 and at 390 px, the same as
before any scroll, as the `lands example, page, and reference carriers at their rest clearance after a viewport resize`
case reads. The `arrives at an Overview descendant from Board with the same mounted task and header clearance`
and `arrives at visible owner headings for closed component descendants without opening them`
cases read a descendant fragment's arrival; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts). Keyboard focus scrolling and a native
fragment scroll carry no `scroll-padding-top`, because no stock class writes one; that limit is
library gap 1 in the roadmap.

### Color mode and theme

Light and Dark set the root's `data-bs-theme` immediately and remember the choice under the
`veneer.workbench.theme` local storage key. The One Half button in the Theme group sets the root's
`data-vn-theme` to `one-half` and remembers it under the `veneer.workbench.pack` key; pressing it
again removes the attribute and the key, and the page returns to Bootstrap's look. The two choices
are independent: Dark keeps One Half, and One Half keeps the color mode. The status line reads
`Light color mode` with Bootstrap's look and `Light color mode with the One Half theme` with One
Half. A storage refusal leaves the current choice usable and adds
`This browser could not remember the choice.` An unknown stored mode selects Light, and an unknown
stored theme selects Bootstrap's look. The showcase appends the Bootstrap, styles, and themes
sheets in that order, so the pack retunes the root tokens, and the component paint tokens carry the
retuned fills into Bootstrap's buttons, tables, pills, and form states; see the
[Theme packs](#theme-packs) section for the derivation and its bars. The
`applies One Half beside either color mode and remembers each choice on its own` case reads both
keys, the root attributes, the body, and the brand mark across a restart against the derived One
Half values. The `reports a refused memory and keeps the chosen look` case fills local storage
until a one-character write throws, then reads the refusal sentence beside the applied pack. The
`reads every header button at 4.5:1 or more, pressed or not, in both color modes and both themes`
case reads the banner's buttons under all four combinations. See the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

The contrast population is every rendered text and state mark the app authors: the shell chrome,
the examples, the pages, figure chrome, the index, headings, leads, tables, and overlays, in every
reached state, in both color modes, under Bootstrap's look and under One Half. Text includes a
field's typed value, a select's chosen label, and a shown placeholder, which
`collectPlaceholderSubjects` collects and `readColorContrast` from `@orkestrel/test/browser`
measures through its `::placeholder` pseudo-element; a state mark includes a pressed or active button beside the checked boxes, active
pills, pages, and list items, the valid and invalid borders, and the rest boundary of an unchecked
check box, radio, or switch, which `readMarkContrast` reads from the border color over the box's own
fill. Text must read 4.5:1 and a non-text state mark 3:1. The population excludes, by name,
disabled controls (library gap 18), the rest boundary of a text control, which Bootstrap's
`--bs-border-color` draws under 3:1 in every look (library gap 41b, open), the reference specimen
interiors, whose isolation the reference proofs read, and the clipped skip link while it is
unfocused. The
`reads every example and page text at 4.5:1 and every state mark at 3:1 under One Half in both color modes`
case measures Overview, every example, and every page in both modes; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

The shell root `[data-workbench]` carries `contrast-check` and `contrast-outline`, so every
unchecked check box, radio, and switch draws a boundary that reads 3:1 in light, dark, One Half
light, and One Half dark, and it leaves focus to Bootstrap's own treatment (user ruling,
2026-10-15): a field shows its focus border and soft ring, a button or nav link its focus shadow, a
plain link the browser's ring, a Contents link its pill's ring and a Contents group row
Bootstrap's ring drawn inside the row, and a tag field such as the Mail recipients one ring and the
focus border around
the whole field, with none on the input inside it. Bootstrap's translucent ring reads under the 3:1 that library gap 16 names, which
the ruling accepts; no page and no Veneer class draws a solid ring in its place. The
`shows Bootstrap's own focus, never the heavy solid ring, on every control Tab reaches on the Overview, every example, and every page in light, dark, and One Half, beside a planted heavy ring`
case focuses each reachable control of those destinations after a key press and reads it through
`readFocusRing`: `collectBareFocus` names a control that shows neither an outline nor a shadow, and
`collectHeavyRings` names one that draws the solid emphasis ring of the ring width. A button under
the ring `plantHeavyRing` plants is the one heavy reading. The case leaves out the Launch quote
carousel's controls, which `OVERLAID_CONTROLS` names; the dedicated
`shows focus on the quote controls without the heavy ring in light, dark, and One Half` case reads
them. The
`draws Bootstrap's focus ring around the focused Contents result pill and inside the tree row in light, dark, and One Half at 1280 and 390 px`
case reads the first Contents result after Enter in the search field, whose pill ring stays inside
the rail's scroller, and the group row the arrow keys reach, in the rail from `lg` and in the
drawer below it, the
`draws Bootstrap's focus shadow on the refused password field, with no outline beside it`
case reads the Sign in password field after a refused check, and the
`leaves the confirmation that takes focus after a keyboard send to the browser's own ring, beside a planted heavy ring`
case reads the Launch confirmation that takes focus after Send; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts), the
[Access proofs](../tests/app/browser/Access.test.ts), and the
[Launch proofs](../tests/app/browser/Launch.test.ts).

### Working examples

`EXAMPLE_SECTIONS` declares the six examples, and `createExample` renders each stage's compact intro:
the Example eyebrow from `md`, the task heading at `fs-3 mb-1`, and a wrapping small row holding the
lead, the Page session or This device pill, and What runs here. That button opens a full-width
Collapse containing the scope note, each export with its package entry and role, and reference links.
The `shell design keeps compact intros and opens their details at full width` factory case and
`shell intro geometry raises each window at 1280` journey read the structure and window positions.
The
`names every run in the reader vocabulary, with no engine term and no repeat on one stage` case
reads every stage's labels; see the [constant proofs](../tests/app/browser/constants.test.ts). The
example's controller renders the task below that row.

Board, the Plan a release task, retains card identity through a shared synchronous Drag commit
across cross-column moves, empty targets, keyboard movement, and the Move dropdown.
Labelled native checkboxes select cards within one stage; checking a card in another stage replaces
the selection, and Clear removes it. A selected anchor moves the ordered group; an unselected anchor
moves alone. Checked identities survive accepted transfers. Up and Down cross the selected span,
First and Last compact it at an edge, and Previous stage and Next stage move it between columns.
The dropdown groups worded commands under Order and Stage, adds the card title to each command's
accessible name, and keeps unavailable moves disabled. The separate grip supports dragging and Alt
arrows; a menu move returns focus to that grip. Cards show a tag and their stable id, and each
column title has a stage mark. Selection takes `border-primary bg-primary-subtle`. Clear and Add
card share one trailing group at narrow widths. The
`distinguishes a selected card by its border and surface`,
`offers worded moves in one dropdown and preserves keyboard movement`, and
`keeps Clear and Add card together at 390 with a selection sentence` cases read these treatments.
Column counts derive from accepted cards. A column's
badge shows its figure and holds a visually hidden noun, singular for one, and the column region is
named by its title and that badge, such as Planned 2 cards and Complete 1 card, as the
`names each column region by its title and its card count, with the noun in the singular for one`
case reads. An empty
column's `drag-primary` list takes `py-5 border border-dashed rounded` and shows one centered hint,
so it stays at least 96 px tall. Status sentences stay visible in secondary text, and the selection
number is a primary badge.
Group feedback reports the accepted card count, stage, and occupied positions; interrupted movement
requests a position check and retry. Add card and Edit use the Bootstrap modal, whose Save refuses
a blank title. While its fields differ from what it opened with, Cancel confirms with a second
press, Close, Escape, and a backdrop click arm it instead of hiding, and the footer note gives way
to the discard warning in the polite Card editor status, as the
`arms Cancel on changed card fields and discards them on the second press`,
`closes the card editor on the first press of Cancel while its fields are unchanged`, and
`turns Close, Escape, and the backdrop into an arming press of Cancel while card fields are changed`
cases read. The `selects native checkboxes without dragging, replaces column scope, and clears the last selection`
and `commits a real pointer drag into an empty column` cases drive it; see the
[Board proofs](../tests/app/browser/Board.test.ts).

Board, Settings, and Records reserve filled primary buttons for Add card, Save, and Mark reviewed
in their respective tasks. Their secondary actions, including Retry, Reload, Reset, Discard,
Clear, Undo, Edit, and Details, use `btn-outline-secondary`; the Records pager retains its small
pagination. The `keeps example secondary actions outlined and one filled primary per task` case
checks the action census in the [Board proofs](../tests/app/browser/Board.test.ts).

Settings, the Workspace preferences task, borrows a Form document through its native binding. Form
owns values, validation, touched and dirty state, reset, and submitted receipts; Settings owns
device persistence and acknowledges a receipt only after its readwrite transaction completes. Settings
uses native required and email controls with named rule messages, and `binding: { defer: true }`
holds blur feedback through a button press. The
`lists one summary entry for an invalid email and one for each blank required field` and
`applies a deferred blur when the arming Discard press ends, clears it on the confirming press, and keeps keyboard blur immediate`
cases prove those paths. Discard, Reload while the draft is `dirty`, and the recovery Reset confirm
through `createVeneerConfirm` with a second press, and the render that writes every status writes the
armed Discard's or Reload's consequence, so no later render overwrites it, as the
`arms Discard and a dirty Reload on the first press, names the loss in the status, and acts on the second`
case reads. One
control bar of a single height precedes the field groups: the status leads it, Reload, Cancel,
Discard, and Save close it, each appearing in its place, and Save shows a `spinner-border-sm` while a
save runs. Under the bar, one slot holds the form summary, a failed save, a revision conflict,
unavailable storage, or unreadable storage as an alert with its icon and its recovering action, and
the `form-text` hint on editing where no alert shows. The slot is a `tab-content` with the `level`
class, whose `tab-pane` children are in-place alternatives, not tabs; it takes the height of its
tallest pane from `lg`, including an `invisible` copy of the longest summary, so the first field, the bar,
and the slot keep their places through every desktop state, as the
`holds the first field, the control bar, and the alert slot in place through every state at %i`
case reads at 1280 px. Below `lg`, inactive panes and sizers leave layout, the active hint or alert
takes its natural height, and the status sits directly above the actions. The
`keeps the phone settings bar and active hint compact at %s` case reads all four phone widths.
Feedback a blur reveals never moves Save, as the
`keeps Save stationary through invalid email blur at %s` case reads. Settings toggles `active` on
the panes and toggles `d-none` on inactive panes, with desktop display overrides, and authors no `inert`. The `level` content holds each inactive desktop pane at
`visibility: hidden` and the pane leaves the tab order and the accessibility tree, as the
`keeps the inactive slot panes out of the tab order and the accessibility tree while the failure pane stays reachable, beside a planted visible cascade`
case reads: the Tab walk and the accessibility tree reach the failure alert's Retry alone, and a
planted `visibility: visible` rule on the panes exposes the unavailable, conflict, and recovery
controls, the summary region, and the sizer's heading. The focus guard that moves focus off a control
whose pane hid reads the control through `checkVisibility` with `visibilityProperty`, as the
`moves focus to the field being edited when the slot pane that holds the focused control hides`
case reads with an enabled Retry. The
`shows the form summary in the slot under the control bar, ahead of the fields, with the alerts out of sight`
case reads the summary there. A failed save shows its sentence in an `alert-danger` with Retry beside
it, and a conflict shows an `alert-warning` with the one visible Reload, as the
`shows a failed save as a danger alert that holds its icon, the error, and Retry` and
`shows a revision conflict as a warning alert that holds its icon, the sentence, and the one visible Reload`
cases read. Retry, Reset, and Reload take `btn-outline-secondary` under the shell's
`contrast-outline` scope; the same cases read each label against a planted control. The unavailable-storage, conflict,
and unreadable-storage alerts keep the slot ahead of the summary, because Save cannot submit there
and the alert holds the one control that recovers; a failed save leaves Save available, so the next
refused submission takes the slot. The
`holds the %s alert over a listed refusal, because Save cannot stand in for its action` case reads
the order. An action with nothing to do is disabled: Save once the saved preferences match the draft,
and Discard once the draft matches them. Focus moves to the field the person was editing before a
control that holds it becomes disabled or leaves the slot, as the
`disables Save while the saved draft is clean and returns focus to the field being edited` case
reads, and the
`shows a spinner inside Save while the save runs and removes it when the save settles` case reads
the spinner. Concurrent revision conflicts preserve the draft and offer Reload; newer edits made
during Save stay dirty. If initial storage access fails, Settings opens an editable default Form,
disables Save, and its alert reports that changes cannot be saved and will be lost when the page
closes. Typing and Discard retain that alert. Retry checks storage with the fields editable and
Save, Retry, and Discard disabled. A successful Retry adopts saved values for a pristine draft; for
a dirty draft it preserves the latest edits, cleared answers, and touched feedback against the
loaded baseline without acknowledging a save. Reload explicitly replaces the draft. Malformed stored
preferences remain protected until the recovery alert's Reset, while its disabled fields show their
defaults, as the
`shows unreadable preferences as a warning alert with its icon, an outline Reset, and the default digest cadence`
case reads; recovery preserves an existing fallback draft. A failed save retains its draft, and
Retry submits its current values. The contact email is a
`type="text"` field with `inputmode="email"`, because `type="email"` adds the browser's own sentence
beside the Form's, and presence is a custom rule for the same reason, so the form summary lists one
entry for an invalid email and one for each blank required field, as the
`lists one summary entry for an invalid email and one for each blank required field` case reads. See
the [Settings proofs](../tests/app/browser/Settings.test.ts).

Records, the Review the work task, delegates row data, sorting, filtering, selection, expansion, and
pagination to Table managers. Its pager uses `data-table-limit`, `data-table-move`, and
`output[data-table-range]` in the binding scope, with `describe.range` supplying its record sentence.
The binding disables the bounded directions and returns focus to the opposite button, or the table
when both directions are unavailable. The application keeps the `pagination` presentation and
reserves the range's space while the binding clears and refills its announcement.
Each title sits on one line with its stable WK identity under it, and
selection persists across pages. Mark reviewed updates the selected records that are not yet
reviewed and enables Undo, which restores their previous statuses. It stays disabled while every
selected record is reviewed, and focus passes from a control that goes inactive to its partner, Undo
for Mark reviewed and Previous for Next, as the
`disables Mark reviewed while every selected record is reviewed and hands focus to its partner`
case reads. Reset restores the sample, and Clear empties the search and the status filter. While a
status differs from the sample or Undo is held, Reset confirms through `createVeneerConfirm` with a
second press, gated by `when`, and the status names the loss until it disarms; otherwise it only
clears the filters at once, as the
`arms Reset while a review is held, names the loss inside the status sizer, and resets on the second press at %i`
and `clears the filters on the first press of Reset while every record matches the sample` cases
read. The status sits under the bulk actions in a row that an `invisible` sizer holds at the height of the
longest sentence the controller writes, so a sentence of any length leaves the table in place, as
the `keeps Records bulk-state geometry stable at %i` case reads at 320, 390, and 1280 px. The status
and the range text read in `text-body-secondary`, which clears 4.5:1 on the strip. The toolbar sets
Clear beside Reset, and the pager is one row of the page size, the range, and a `pagination-sm`
from 576 px, and the page size on its own line over the range and the pages under 576 px, as the
`names the actions column, sets Clear beside Reset, and keeps the pager in one row with a quiet status at %i`
case reads at 1280, 576, 390, and 320 px. The page size select is named by a `label` that points at
it with `for`, and not by a label that wraps it, so its name reads `Rows per page` without its
options, as the `names the Rows per page select by its label alone and not by the options it wraps`
case reads. The Updated cell prints the record's date in the one date form, `Oct 9, 2026`, while
the document keeps the ISO value that sorts, as the
`shows each updated date in the one date form and sorts by the date underneath` case reads.

The table region is `table-responsive position-relative border rounded-3 svh-lg-50`, so from `lg`
it keeps half the small viewport at every page, open detail, and filter, and below `lg` it follows
its rows at their natural height, as the `lets the Records region follow its rows below lg at %i px`
case reads at 320, 360, 390, 440, 768, and 991 px. `position-relative` holds the visually hidden Selection and Actions headers inside the
region, because an absolutely positioned box with no positioned ancestor widens the document and
not the scroller. A sort and a filter open the rows at their top. The Title column takes `w-100`
and the other columns take their content, so a page of different titles moves no column while the
table fits its region; where it scrolls sideways its content sets each column, and the visible
hint stays. The Title, Owner, Status, and Updated headers end in separators that resize each column
against the next one through `createVeneerResizer`, at the region's width, and Enter or a double click on
a separator restores the authored columns, as the
`resizes Title against Owner from its separator by keyboard and pointer at the region's width and restores the authored columns`
case reads at 1280 px. Each cell draws its rule on its top edge, so the region's border is the only bottom
edge when a short page ends above it. The
`holds the Records table region at one height across pages, details, and an empty search, and its columns at one position where the table fits, at $width × $height`
case reads the region's height, the pager's offset, the cue, a sort and a filter that open the rows
at their top, and the columns at 1280 × 800 and 1280 × 600, beside a region without `svh-lg-50`
that follows its rows.

Each status is a `badge rounded-pill border` toned by `RECORD_TONES`. The Open tone fills with the
body surface, and In progress and Reviewed take a subtle fill, emphasis text, and a subtle border,
so a badge keeps its edge on a selected row, where Bootstrap's secondary fill read under 1.1:1
against it. The
`sets each status badge off from a selected row by its border and its fill in $theme with the pack $pack`
case reads each tone's fill, border, and 4.5:1 text in light and dark, with and without One Half,
beside the secondary fill. Details ends in the sheet's row chevron, which turns with the row's
expansion, and the detail row opens through Collapse and splits its spanning cell so the note starts
under the titles. Both cells take the tertiary surface, no rule, and no block padding, and the
note's box inside the panel carries that padding and sticks to the region's leading edge, so a
table that scrolls sideways keeps the note in view. The
`ties an expanded record to its detail row by a chevron, a tint, and a note in view at $width × $height`
case reads the chevron on the pressed row alone, the surface, the missing rule, the note under the
titles, and the note in view at the end of a sideways scroll at 1280, 390, and 320 px, beside a note
that does not stick. A filter that matches nothing folds the header and the rows into one row of the
table's `tfoot`, inside the frame, with a glyph, an `h2`, the sentence that names Clear filters, and
that button, and the sideways hint hides with the columns. While empty, the table fills its frame
and folds its empty body so the recovery block centers in the pane. The block uses a tertiary
icon, an `h6`-styled heading, and a quiet sentence; the selected count stays a primary badge in the
bulk strip. The `centres the filtered empty block inside its table pane at %s` case reads the
geometry at 1280 and 390 px. The
`shows the filtered-empty state as one row inside the table frame, with its recovery, at %i` case
reads that row, the folded header, the focus that returns to the search, and the toolbar's Clear at
1280 and 390 px. The
`splits the spanning cell so the note starts under the titles, and keeps its panel and box across updates` and
`draws each rule on the row top edge, so the last row leaves the region border as the only bottom edge`
cases read the two row renderers; see the [row proofs](../tests/app/browser/helpers.test.ts) and the
[Records proofs](../tests/app/browser/Records.test.ts).

Prices, the Update the price list task, edits a price list in place. The Table document holds the
saved rows and answers search, sort, and paging. One Form document, bound by `createVeneerForm`
around the save bar and the table, holds every pending cell, so a row that leaves the view keeps its
edits and its Unsaved badge returns with it. Each cell is a flush control named by its column and its
SKU, such as Price (required) PL-104, and carries `autocomplete="off"`; a required column states that
in its header. Price is a text field with `inputmode="decimal"` and a two-decimal pattern, because the
form's number projection writes a value back as text and drops a typed trailing zero (library gap 65).
Effective is the browser's own date field, so it shows the browser's date form. The Unsaved badge
stays rendered and `invisible` while its row is clean, so the SKU column keeps one width, and the
status counts changes across every page. The
`keeps a typed price across a sort, a page, and a search that hides its row, and saves it into the table`
and `marks an edited row Unsaved, counts unsaved changes across pages, and clears both on Save` cases
read the edits that survive a view change and the badge and count that follow them.

Save is a native submit, so Enter in a cell saves, and a save that re-sorts its row keeps focus and
the caret in the cell, as the
`saves with Enter in a cell and keeps focus and the caret there as its row re-sorts` case reads. Save
refuses an invalid cell and a product name that another row holds, and keeps every edit. When the
first refused cell sits on another page, Save turns to that page, clears a search that hides the
cell, focuses it, and says so in the status, as the
`refuses Save with an invalid cell on another page, shows that page, and focuses the cell`,
`clears a search that hides the refused cell and says so`, and
`refuses a duplicate product name, keeps every edit, and saves after the fix` cases read; library
gaps 66 and 67 record what the form and table packages could supply in its place. Discard and Reset
confirm through `createVeneerConfirm` with a second press. Discard returns every cell, paged-out cells
included, to the saved list, and Reset restores the sample while anything differs from it and clears
the search at once otherwise, as the
`confirms Discard with a second press and restores a paged-out row` and
`confirms Reset while anything differs from the sample and acts at once otherwise` cases read. When
Save and Discard go inactive, focus passes to the cell last edited, or to the search where the save
moved that cell off the page, as the
`moves focus from a disabled Save to the edited cell, or to the search when the save moves it away`
case reads.

The table region is `table-responsive position-relative border rounded-3 svh-lg-50`, so it keeps
half the small viewport from `lg` across pages, a search, and saves, and takes its rows' height
below `lg`, as the `holds the region height from lg across pages, search, and saves` case reads. The
Product column takes `w-100`, and each editable header takes `px-3`, so its label starts on its
control's text edge, as the
`sets each editable header label on its control text edge within 1 px at %i px` case reads at 1280
and 390 px. The Category header lays its label over an `invisible` sizer of the longest category,
because a select whose width is a percentage gives its column no minimum (library gap 64); the
`shows every sample value whole in its control at %i px` case reads every control whole, beside a
hidden sizer. The column headers end in separators that resize through `createVeneerResizer`. At 390 px
the region is the one scroller and scrolls sideways, as the
`keeps the region the one scroller at 390 px, scrolling sideways and taking its rows height` case
reads. The sideways hint shows exactly while the region overflows, measured by a resize observer, so
it shows at 390 and 992 px and hides at 1199 px and wider, as the
`shows the sideways hint at %i px where the region overflows: %s` case reads. The
`names each control by its column and SKU, and declares autocomplete off on every one` case reads
each control's name and `autocomplete` attribute.

The `edits Prices by keyboard and pointer and keeps its edits across sort, pages, and search until Save`
case is the Prices journey. It Tabs into a Price cell, types, Tabs on, and saves with Enter, then
sorts, pages, and edits three products across two pages, refuses an invalid price and a duplicate
name, arms Discard, saves, and searches to an empty list while one edit is held, and places the
`prices-*` states. The
`withholds Save and Discard while clean, arms Discard without dropping an edit, and refuses an invalid price and a duplicate name without changing the saved prices`
case is its Refusal twin: it reads a withheld Save and Discard, a first Discard press that drops
nothing, and a refused Save that leaves the saved sort order where it was, beside a Save that moves
it. See the [Prices proofs](../tests/app/browser/Prices.test.ts) and the
[browser journeys](../tests/app/browser/integration.test.ts).

Files composes Intake and Splitter in one window, `div.card.shadow-sm.rounded-3[data-vn-intake]`,
which is the Intake host, so a drop anywhere on the window admits through the engine and a file
drag over it tints the whole window. The window carries no `bg-*` utility, because a background
utility's important declaration would suppress the tint. Its intake band, `card-header p-3`, holds
the Add files label, an `h6`, and its help, the visible native multiple input, and the polite Files
status on the band's last row. The band's translucent paint lets the tint show through, so the
band reads as part of the tinted window. Add files admits PDF, PNG, JPEG, and plain text, with
5 MiB per file and 5 files per batch. The application vetoes a valid batch when adding it would
exceed 10 held files and says to remove files or press Reset to make room. Every rejected batch
adds no files and reports its validation issues as a danger alert, `alert alert-danger` with a
`bi-exclamation-octagon-fill` glyph, whose text reads at 4.5:1 on its own surface, where the
light-mode `text-danger` color alone read 4.25:1 on the band in the 2026-10-14 capture review. A
count takes `small text-body-secondary`. A refusal of more than one file lists its rows in a
`list-unstyled mb-0`, one `name: reason` row for each refused file. The status shares one grid cell, a `tab-content level`,
with an `invisible` sizer shaped as the alert and holding the capacity sentence, so a count and
every refusal leave the window at one height from `lg`. Below `lg`, the sizer leaves layout and
the status takes its natural height. Below `sm`, Smaller list and Larger list share a full-width
row under Hide list and Reset.
The first action that admits no file, Hide list, Show list, Smaller list, Larger list, a list row,
or a keyboard or pointer resize of the panes, returns a refusal to the count of held files, because
the refusal described the batch and not the list a person now works on. When an indexed unreadable
drop entry breaks filename correspondence, per-file constraints use an unnamed subject; picker and
wholly readable drop batches retain filenames. Issue order and Add files recovery remain intact.
Empty changes preserve the list and status. File references stay on this page; reloading, Reset, or
final destruction clears the list. There is no upload, storage, content read, object URL, or preview
processing. The `paints the whole intake window during a file drag and clears it on departure` and
`vetoes additions beyond the held-list cap separately from the engine batch cap` cases read the
window's tint and the veto, the
`refuses a mixed batch atomically and reports every issue from handler fixtures` case reads the
alert, the `returns the status to a count of held files after %s, where a refusal no longer holds`
and `returns the status to a count of held files after a keyboard resize of the panes` cases read
the return to a count, and the
`holds the Files window from lg and flows naturally below it through counts and refusals at %i px` case reads
the window's height.

The pane bar follows the band, outside the collapsing pane: Hide list or Show list, Reset as a link
button, and the List size group with Smaller list and Larger list at the trailing edge, in the
order Tab reaches them. Where the bar is too narrow for all four, as at 320 px, the group wraps to
a second row and Reset keeps the row of Hide list, so no control wraps alone; the
`keeps Reset on the row of Hide list and wraps only the list size group at %i px, over %i rows`
case reads the rows at 320, 390, and 1280 px. The
splitter frame holds the file list and the File details inspector. Each list row holds a type glyph
from `FILE_KINDS`, the name, and a kind, size, and identity line inside a native selector button
inside a `list-group` row. The selected row carries `active`, Bootstrap's solid active fill,
around its selector and glyph-only Remove. Remove is `btn-outline-danger` on a row at rest and
`btn-outline-light` on the selected row, where the danger outline reads under 3:1 on the primary
fill in dark. Each attachment has a stable page-session identity, so equal
filenames coexist, and each Remove name identifies both the filename and the identity. The
inspector shows a glyph tile with the name, kind, and byte size in its header, then a stacked
definition list of the declared type or Unknown type, the byte size with a readable unit, and the
last-modified time as text in the one date form with its time in UTC, such as
`Nov 14, 2023, 22:13 UTC`. The header names the file once, so the list holds no Name row to repeat
it; the declared type is native metadata, not inspected content. While no file is held, it reads
"Add a file to see its details." Removing the selection chooses the nearest
surviving neighbor and focuses its selector. Removing the last file and Reset return focus to Add
files, as the `renders safe metadata and independent duplicate identities with removal focus` case
reads.

File list size is the separator's accessible name. Expanded list size starts at 45%, with 25–55%
bounds and a 5% step. From `lg` the cap leaves the details at least 45% of the frame. Narrow panes
take their natural height, so 390 px and 320 px read the declared type and size without a pane scroll, as the
`caps the list at 55 percent and leaves the details the rest, with the declared type and size readable, at %i px`
and `keeps the declared type and size readable beside a long file name at 320 px` cases read. With
the list hidden, the details start at the toolbar's content edge, because the separator keeps no
footprint, and the separator keeps focus, as the
`starts the details at the toolbar content edge with the list hidden, and keeps the handle focusable, at %i px`
case reads. Smaller list and Larger list call the engine API and keep focus at a bound
through Bootstrap's disabled treatment and `aria-disabled`, with guarded actions; collapse and
active dragging disable them through that same path. Reset clears attachments and restores the
expanded 45% ratio. While files are held, Reset confirms through `createVeneerConfirm` with a second
press, gated by `when`, and the status names the loss inside the cell its refusal sizer holds until
it disarms and returns to the held count; with no file held it acts at once, as the
`arms Reset while files are held, names the loss inside the status cell, and resets on the second press`
and `resets the list size on the first press of Reset while no file is held` cases read. During a captured drag, Reset destroys and recreates the application-owned
splitter on the same axis before restoring the empty list and Add files focus, and a late release
from the retired capture changes no pane state, as the
`%s retires native capture without late movement or completion` case reads. The whole intake window
carries `svh-lg-75`; its frame uses `flex-grow-1 min-h-0`. From `lg` the panes scroll within the
remaining height. Below `lg` their natural height leaves the page as the scroller; below `md`
the engine stacks them. A host extent change cancels a live gesture. Media-query changes recreate only the
splitter, preserve its last expanded ratio and collapse state, and retain attachments, selection,
and input focus, as the
`preserves expanded ratio, collapse, entries, and input focus across physical axes and hidden navigation`
case reads. Reconciliation needing visible geometry waits until the destination is shown. The app
browser barrel exposes the Files composition, the Attachment contract, `FILES_TEMPLATE`,
`FILE_LIMITS`, `FILE_PANES`, `FILE_KINDS`, and the metadata and refusal description helpers.
`Files.reveal` reconciles visible axis changes; `Files.destroy` releases its local and engine
ownership. See the [Files proofs](../tests/app/browser/Files.test.ts).

Files and Workspace empty panes centre an icon, a heading, and one quiet instruction across the
pane; the Workspace block starts under the empty-state recipe's padding. The
`keeps Files pane scrolling unnested and centres its empty block at %i px`,
`keeps Workspace pane scrolling unnested at %i px`, and
`centres the Workspace empty block across its available pane and sets it under the recipe padding at %i px`
cases read their geometry.
The `keeps the 148-character document name on one line with its full title`,
`fills the editor to within 16 px of the pane bottom`,
`groups Rename and danger Remove on the header row`, and
`shows the saved search match beneath its truncated document name with one clear` cases read the
Workspace layout. See the [Files proofs](../tests/app/browser/Files.test.ts) and
[Documents proofs](../tests/app/browser/Documents.test.ts).

Workspace at `#workspace` composes `@orkestrel/workspace` saved text and a Form draft for one page
session through the app-private Documents class, and starts with release-notes.txt,
accessibility-checklist.txt, and handoff.txt. It is one editor window, `border rounded-3 shadow-sm`
around a `row g-0 flex-lg-nowrap svh-lg-75 min-h-0` row that holds its height from `lg`.
Below `lg` the panes take their natural height and the page scrolls. The rail,
`col-12 col-lg-4 col-xl-3 overflow-y-auto`, holds the Documents heading with New, Find in saved
text with its help, the results line with Clear, and the document `list-group`, a `group` named
Documents whose buttons press, with `aria-pressed` on the open document, so it is no navigation
landmark made of buttons, as the
`lists the documents as one labelled group of buttons that press, and not as a navigation landmark`
case reads. From `lg` the rail scrolls inside the window and the textarea fills the editor pane.
No pane scrolls inside another pane. The
`holds the Workspace window from lg and flows naturally below it through document counts and Expand at %s`
case reads it; see the [Documents proofs](../tests/app/browser/Documents.test.ts). An
`hr.d-lg-none` separates the rail from the editor below `lg`, and a `vr.d-none.d-lg-block` from
`lg`. The editor's title bar holds the document name, a pill reading
Saved, Unsaved, or Saving in its subtle color pair, and a `btn-group-sm` containing icon-labelled
Rename in `btn-outline-secondary` and Remove in `btn-outline-danger`; the
commit row holds Save and Discard with the Workspace status on the next line; then the Document text
label with Expand or Reduce over the textarea. New is `btn-outline-secondary` while documents exist and
`btn-primary` while the session is empty, where an empty state with a journal glyph replaces the
editor. Save and Discard are disabled while the draft matches the saved text and while a save runs,
because neither has anything to do. When focus sits on the one that goes inactive, as it does on Save
after an accepted save and on Discard after a discard, focus moves first to the text the person was
editing. The
`disables Save and Discard while the draft matches the saved text and moves focus to the text before the focused one goes inactive`
and `shows Save and Discard as inactive when the draft is clean at open` cases read both. The status
stays visible in every state as `small text-body-secondary`, with "No unsaved changes." while the
draft is clean, and the rows a dirty draft withholds take `opacity-50`, because Bootstrap's
disabled list color equals its action color; the
`dims the document rows it withholds beside the selected row, so a withheld row reads as inactive`
case reads the rows' opacity.

New opens a Bootstrap modal with an editable unused `untitled-N.txt` name. Names are trimmed,
nonblank, case-sensitive session keys without slash or backslash, and Create and Rename refuse
collisions before writing or moving. Remove confirms with a second press through `createVeneerConfirm`
rather than a dialog: the first press arms it in place, its outline danger paint unchanged, with the
warning glyph and the word Confirm, and the Workspace status names the selected document and the
saved-text loss, "Remove NAME? Its saved text will be removed from this page session. This cannot
be undone. Choose Confirm to remove it.", until it disarms. Escape, leaving the button, or the
five-second window disarm it and restore the status; the second press removes the document and
moves focus to the selected surviving document, then New. The shared `returnFocus` helper returns
New and Rename's dialogs to their openers. The
`confirms scalar removal with a second press, disarms safely, selects a neighbor, and recovers an empty workspace`
case proves the arming, the disarming, and the focus paths. Save writes the submitted Form receipt synchronously, verifies saved text, and
accepts that receipt as the baseline. Empty text is valid. A failure keeps the draft, shows the
status as a danger alert, `alert alert-danger` with a `bi-exclamation-octagon-fill` glyph whose text
reads at 4.5:1 on its own surface, and leaves Save available for the retry, as the
`preserves the draft and baseline after a refused saved receipt and retries with actual Workspace`
case reads; a later edit stays dirty if it occurs during the write. Discard restores the last
acknowledged text on its second press: a second `createVeneerConfirm` gate, apart from Remove's, arms it,
and the status names the document until it disarms, as the
`arms Discard on the first press, names the document and the loss, and discards on the second`
case reads. Dirty or preparing drafts withhold
choosing another document, creating, renaming, and removing; the status explains the Save and
Discard recovery. Contents navigation retains the mounted draft. Closing or reloading the page
clears the session. There is no filesystem, directory, binary import, or persistence binding. The
`Documents` class takes an optional `DocumentsOptions.workspace` store. It edits a handed store as
found, opens on `release-notes.txt` when the store holds one, and leaves the store to its caller on
destroy; it seeds, clears, and releases a store it creates itself. `ShowcaseOptions.documents`
hands a store through the `Showcase` entity. The `app/browser/main.ts` entry hands none, and the
Workspace transport journey hands a seeded store whose next save another writer replaces.

Find in saved text performs literal case-insensitive content search through Workspace, excluding
names and unsaved edits. Repeated matches appear as one document in insertion order, with a small
snippet marking the first saved-text match. The list, whose selected document takes Bootstrap's
solid active fill, and the header truncate names on
one line, with their full name in `title` inside `flex-grow-1 min-w-0` containers. Search waits
for composition to end. Clear is `invisible` while the query is empty, so the results row keeps its
height, and the row's `align-items-baseline` keeps Clear on the first line of the results sentence
whether it runs one line or two, as the
`keeps Clear in place while the results sentence changes between one line and two` case reads; it
restores the list immediately and returns focus to the field. A filtered-out selected
document keeps its editor. Successful create, rename, and removal clear the query. The textarea
starts at 10 rows below `lg`; Expand sets 16 and reads Reduce until it restores 10. From `lg`,
the corresponding row counts remain 14 and 28. The title sits above Rename and Remove below `lg`.
From `lg` the textarea
fills the available editor height; below `lg` its rows set its natural height. It keeps its stock
resize grip. Pane resizing remains in Files. The
`searches literal saved text case-insensitively with deduplicated Workspace order and keeps a filtered editor`,
`confirms scalar removal with a second press, disarms safely, selects a neighbor, and recovers an empty workspace`, and
`keeps long text, names, expansion, and navigation usable at %s` cases drive it; see the
[Documents proofs](../tests/app/browser/Documents.test.ts). The
`reads every Workspace secondary action through its usable state in $label mode` case reads each
secondary and link action at 4.5:1 at rest, on hover, and under a held press; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

`@orkestrel/workspace` is a development dependency consumed only by the application, at the range
`package.json` declares; Veneer publishes no Workspace wrapper.

### Harborline pages

`PAGE_SECTIONS` declares the six pages in order, `dispatch`, `mail`, `accounts`, `launch`,
`sign-in`, and `article`, each with its heading, lead, icon, scope note, the engines its What runs
here disclosure names, and its reference links. `createPage(document, page)` reuses the
`createExample` header row with the Page eyebrow and appends a
`div[data-workbench-frame].border.rounded-3.shadow-sm.bg-body` frame holding the page's fragment,
`app/browser/pages/ID.html`, which the `PAGE_FRAGMENTS` glob bundles. A fragment writes each icon as
a `span[data-workbench-icon]` slot that `createIcon` replaces, opens with the page's app bar, starts
its section headings at `h2` under the stage's `h1`, and prefixes every id with the page id; the
Dispatch and Accounts fragments also open their panes with the `h1.h3` page header that
§ Page header and empty states draws. Static copy lives in the fragment;
data a controller mutates or derives from lives in `app/browser/constants.ts`. The frame carries no
`overflow-hidden`, so overlays escape it. `createPages` constructs the `Dispatch`, `Mail`,
`Accounts`, `Launch`, `Access`, and `Article` controllers before `Reference` boots the shared Veneer
scope over the page, so each page's markup is in place when the plugins discover it; the shell calls
a controller's `reveal` on arrival and its `destroy` on teardown. The
`declares six session pages with installed icons, exported engines, and resolving reference links`
case reads the declaration; see the [constant proofs](../tests/app/browser/constants.test.ts). The
`frames every page with a Page heading row and prefixed, resolving fragment ids` case reads the
frames; see the [factory proofs](../tests/app/browser/factories.test.ts).

Each app bar sits on `bg-body-tertiary border-bottom rounded-top-3` and lays its controls out on the
same column classes as the body below it, so its content edges align with the body's columns. The
`aligns the Mail bar controls with the window columns within one pixel at $width × $height`,
`aligns the Dispatch bar controls with the window columns within one pixel at $width × $height`,
`aligns the Accounts bar controls with the table region within one pixel at $width × $height`, and
`aligns the Article bar controls with the body content edges within one pixel at $width × $height`
cases read those edges at 1280 and 390 px wide, each against a control whose extra column padding
moves the controls off them; see the [Mail proofs](../tests/app/browser/Mail.test.ts), the
[Dispatch proofs](../tests/app/browser/Dispatch.test.ts), the
[Accounts proofs](../tests/app/browser/Accounts.test.ts), and the
[Article proofs](../tests/app/browser/Article.test.ts). A
copy button shows its result on itself alone: a successful copy labels the button `Copied` in its
success paint for two seconds, and a failure leaves it at rest. Its authored `output[for]` is
`visually-hidden` and carries the announcement: Copier writes `Copied` or the failure reason to the
output associated with the invoking button's id. Dispatch assigns each row's button and output a
shared identity. The
`announces copying beside the matching button through authored Copier outputs` case
reads; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).

Dispatch runs Offcanvas, Tab, Tooltip, Dropdown, Toaster, Table with `createVeneerTable`, column
widths with `createVeneerResizer`, Relative time, and Copy over the sample shipments. Its `offcanvas-lg`
sidebar holds Overview, Shipments, and Exceptions as icon pills with Bootstrap's solid active
fill; it takes a quarter of the window from `lg` and a sixth from `xl`, as the app bar's brand
column does, so the Shipments table takes the width its columns need at 1280 px. Saved views labels
its own pill group of Delayed, Due today, and All. Below `lg`, Views opens the drawer; choosing a tab or saved view
closes it and returns focus to Views. Switch to keeps its links to Mail, Accounts, and Article.
The `svh-lg-75` window holds its height from `lg`, with one scrolling pane under the reserved
Dispatch status line. Below `lg` the pane takes its natural height. Shipments fits at 1280 without
sideways scrolling. Below `lg` its table alone scrolls sideways under a hint. The `caption-top`
class keeps the hidden caption from adding vertical overflow to that table region.
Overview places the figures note beside Period and reprices its metric cards when Period changes.
Its info buttons keep their tooltips, and `row-cols-2 g-2` keeps the cards inside the narrow frame.
Each route carries its percentage, a named native `progress` with that value, and an On target,
Watch, or Behind badge. Activity writes relative times.
Shipments searches tracking numbers and destinations, with the search hint directly under its
input, filters by status, sorts Destination, Ship by, and ETA, and retains selection across pages.
The table keeps its headers on one line and its Parcels gutter; below `lg`, cells stay on one line
inside the table's horizontal scroller. From `lg` a date wraps only where the window is too narrow
for it, and at 1280 px every cell holds one line. The selection column takes `ps-3` and the Actions
column `pe-3`, so the check boxes line up with Select this page above the table and neither edge
column sits on the region's border. The Tracking number, Destination, Carrier, Status, Ship by, and
ETA headers end in separators that resize each column against the next one. At 1280 px most columns
hold little more than their one-line width, so a trade moves the width a wrapping column such as
ETA holds above its content minimum. A small outline
Actions dropdown holds Mark delivered and Copy, which reports on itself in the open menu while its
visually hidden output announces the copy.
Ship by
and ETA print in the one date form, `Oct 10, 2026` and `Oct 12, 2026, 10:00 UTC`, with the instant in
the cell's `datetime`, as the
`shows Ship by and ETA in the one date form and keeps the instant in the datetime attribute` case
reads. Clear empties the filters and returns focus to the search. Mark delivered, in
the bulk strip and in each row's Actions menu, sets the chosen shipments to Delivered and shows a
toast with Undo that restores their previous status, and each row's Copy writes its tracking number
and reports on itself. Exceptions lists each open exception as a warning alert with Resolve,
which removes it and adds an Activity entry. Nothing reopens an exception, so each Resolve confirms
through its own `createVeneerConfirm` gate with a second press, and the status names the exception while
it is armed, because the armed word replaces the button's hidden subject; the gate is destroyed with
its exception and with the page, as the
`arms Resolve on the first press, names the exception, and resolves on the second` case reads. The
polite Dispatch status reports each change in
`text-body-secondary`, in a row an `invisible` sizer holds at the longest sentence the page writes,
with the sentence on the row's bottom edge from `lg`. Below `lg`, the sizer leaves layout and
the sentence takes its natural height. Period stays beside its select; the phone toolbar keeps
Views beside Switch to by showing the brand glyph with its full accessible name. The
`applies each saved view and reaches Mail through Switch to`,
`holds the panes under the Dispatch status where they are through every status sentence, and sets the status quieter than the body, at $width × $height`,
`holds the Dispatch window at one height across tabs, saved views, and resolved exceptions at $width × $height and opens each pane at its top`,
`D9 Shipments has no nested scrolling at %s`,
`D9 each route row carries a bar whose value equals its percentage: %s`,
`D9 the fourth KPI is fully inside the 390 frame`,
`holds every Shipments header on one line, Tracking number among them, in each view at $width × $height`,
`shows the sideways hint wherever the Shipments table scrolls sideways, at every width, at $width × $height`,
`keeps the Parcels figures a full gutter clear of the Actions column at 1280 × 800`,
`sets the check boxes in from the region edge in line with Select this page and keeps every shipment cell on one line at 1280 × 800`,
`narrows ETA against Parcels from its separator inside the fitted table and restores the authored columns at 1280 × 800`,
`reprices every period metric while route performance stays fixed`,
`filters and pages shipments while retaining selection outside the visible page`,
`copies only beside its row and marks a delivery through Actions with Undo`, and
`resolves every exception into Activity without changing shipment status` cases drive it; see the
[Dispatch proofs](../tests/app/browser/Dispatch.test.ts).

Mail runs `createBootstrapOffcanvas` for its folders and reader, Dropdown, `createBootstrapModal` for Compose,
`createVeneerTagger` for the To field, `createVeneerToaster`, Form with `createVeneerForm`, Relative time, and Copy
over the sample messages. The Inbox, Flagged, Sent, and Archive folders carry derived unread badges
in an `offcanvas-lg offcanvas-start` panel that Folders opens below `lg`. The folders, the list, and
the reader share one `row g-0 flex-lg-nowrap svh-lg-75` window from `lg`, with one scroller per pane.
Below `lg` the list takes its natural height and the page scrolls; the folders and reader are drawers,
each with one scroller. The folder name and the results line share one block above the list's
scroller, a folder or a query opens the list at its first message, and another message opens the
reader at its top, while Flag and Mark as unread keep the reader where it was. The app bar's search
filters the current folder by sender, address, subject, and body, and the results line reports the
count or that nothing matches, with Clear. Choosing a message marks it read and shows it in the
`offcanvas-lg offcanvas-end` reader, a drawer below `lg` that returns focus to the message when it
closes; reader actions stay hidden until a message is chosen. A folder or a search that leaves out
the chosen message empties the reader, so it never shows a message the list does not hold, and a
search that still matches it keeps it open. The results line and the Mail status read in
`text-body-secondary`. Archive files the message, selects its nearest neighbor, and shows a toast
with Undo; the neighbor reads as read only where the reader shows it inline, so a drawer that stays
closed leaves it unread. More actions offers Flag or Unflag, Mark as unread, and Move to Inbox; a
tracking number has its own Copy. Reply opens Compose with the recipient and a
reply subject filled; Compose validates each To recipient as an email address, Subject, and Message through a
focusable summary, and Send saves the message to Sent with the receipt
`Saved to Sent. Nothing left this page.` Cancel, Close, Escape, and a departure release the draft
unsent. While the draft is `dirty`, Cancel confirms through `createVeneerConfirm` with a second press,
its `when` reading the draft, and the modal's cancelable `hide.bs.modal` turns Close, Escape, and a
backdrop click into an arming press of Cancel, because a `.btn-close` cannot show the armed word.
The scrollable dialog puts Cancel then Send in its footer; both name the form through their
`form` attributes. The binding's `defer: true` holds blur feedback through the pointer press.
The footer keeps the sentence explaining that Send saves to Sent on this page, in a
`tab-content level` cell it shares with the polite Compose status, which reads
`Discard this message? Choose Confirm to discard it.` in its place while Cancel is armed. The
`AF keeps Compose actions after the fields in a footer associated with the form` case reads this
structure and presses both actions while a field holds focus, and the
`arms Cancel on a changed draft, names the discard in the footer, and discards on the second press at %s`,
`closes Compose on the first press of Cancel while the draft is unchanged`,
`closes Compose on the first press of Cancel after a refused Send of an empty draft`, and
`turns Close, Escape, and the backdrop into an arming press of Cancel while the draft is changed`
cases read the guard.
Compose and Reply focus the To field through its authored `autofocus`. Modal's `returnFocus`
returns to the opener, or the folder heading when the opener is unavailable. Named `required` and
`email` rules run over a required native multiple select bound as `control: 'list'`; empty fields report
`Complete this field.` without a second native sentence. The
`uses authored autofocus and returns Compose to its opener or the folder heading` and
`uses named native validation and accepts the first footer press at %s` cases prove these paths.
Mail uses `createVeneerToaster` and its template for the latest receipt. Undo persists until dismissal,
action, or replacement by another receipt. The stack's persistent announcer speaks each receipt;
the visible toast is a named group with no live region. Its overlay hold keeps queued receipts and
timers while Compose or a reader drawer is open. The container's `z-1` keeps existing receipts below
those overlays. The `holds the Undo receipt through Compose and reader overlays with one persistent announcer`
case proves retention, Undo, dismissal, and the persistent announcer.
Mail rows carry initials, an announced unread dot, and badges derived from Flagged, Shipment, and
Attachment state. Folder unread badges state their meaning visibly. The current folder and the
selected message take Bootstrap's solid active fill. Compose is the primary action and matches the search field height; Clear joins the
text search input group. Reply leads the outlined reader actions. Empty states center an icon,
heading, and quiet sentence. The `D7 centres the empty reader block`,
`D7 matches Compose to the search field height with one grouped Clear`, and
`D3 keeps Mail panes out of nested scrollers at %s` cases prove these layouts.
The To field uses Input tags over `MAIL_CONTACTS`, one suggestion per distinct correspondent
in message order with the account's own address left out, and its empty field shows the example
`e.g. marta@balticbroker.test`. It folds case and accents, matches every
word in any order and counts the matches in a polite sentence. Enter, paste, or a suggestion adds
recipients; leaving the input commits its remaining text. The Form 0.0.12 open list validates each
address and names every failed value once. The binding maps the native select to the presenting
input and refreshes Tags after writes. Sent displays every recipient, Reply restores the complete
list, and Cancel restores an empty Compose. The suggestions stay open after a pick and open under
the Tags field at its width, below its label and
the error summary, while the room below holds the list, and closes on the first Escape before the
dialog closes on the next. The
`hides reader actions until selection and filters the named query within each folder`,
`returns the reader to its empty state when a search leaves out the opened message, and keeps the message while it still matches`,
`marks the neighbour that Archive selects read only where the reader shows it at $width × $height`,
`holds Mail at one height from lg and lets its list flow below lg at $width × $height`,
`copies beside the tracking row and files a message with Archive and Undo`,
`flags, unflags, marks unread, and moves an archived message through More actions`,
`prefills Reply, clears Cancel, validates all required fields, and sends a fresh message`,
`commits the picked address into the draft the form validates and sends it`,
`validates every free-text recipient and sends the complete open list`,
`keeps compose open on Escape from the suggestions and closes it on the next Escape`,
`picks with one touch tap at 390 while the field keeps focus`,
`opens the suggestions under the To field at its width at %s`,
`opens the suggestions under the To field after a refused Send, leaving the error summary and the label uncovered, at $width × $height`, and
`paints the suggestions border over its own surface where the open list lies over the invalid Subject field at 390 × 844`
cases drive it; see the [Mail proofs](../tests/app/browser/Mail.test.ts).

Accounts runs Table with `createVeneerTable`, column widths with `createVeneerResizer`, Form with
`createVeneerForm`, Offcanvas, Tab, `createBootstrapModal`, Toaster, and Relative time over the sample
accounts. Stage pills with derived counts,
Find account, and Owner filter the table, and Clear empties all three; the table sorts Account,
Annual value, and Last contact, selects across pages, and pages through Previous and Next. Assign to
me sets each selected account's owner to Dana Ortiz, and Move sets its stage; each shows a receipt
with Undo, which restores the previous owner or stage of every changed account that still holds the
bulk value, as the
`offers Undo for a bulk Assign and a bulk Move and keeps a later edit through Undo` case reads. The polite Accounts
status reports each change and how many changed accounts the filters no longer show, in a row an
`invisible` sizer holds at the longest sentence from `md`, with the sentence on the row's bottom edge
so a short one leaves the reserved line above it and no gap before the account list.
The selection summary reserves its longest sentence from `md` too; below `md`, both take natural
height. Below `sm`, the pager stacks its range, page-size row, and equal-width Previous and Next. With no
filter set the status reads `12 accounts, no filters set.`, because the pager states how many of
them the page shows. From `md`, the table region, `table-responsive border rounded-3 bg-body-tertiary svh-md-50`,
holds the no-match sentence and scrolls on both axes, so no stage, filter, or page moves the pager,
and a page, filter, or sort change opens the rows at their top. The region is the window's one
vertical scroller, and nothing inside it scrolls vertically. Its `bg-body-tertiary` surface shows
as the band under a page shorter than the region, so the band reads as space and not as a missing
row. Each row draws its rule above its cells (`border-top border-bottom-0`), so the region's own
border is the only bottom edge where the rows fill it. The header row holds one line
(`text-nowrap` on the `thead`), and so do the Account, Region, and Owner cells. The Account column
is `w-100`, so it takes the slack and the others take their content: where the table fits, as it
does at 1280 px, a longer name moves no column. The Account, Region, Stage, Owner, and Annual value
headers end in separators that resize each column against the next one, so the Account column's
slack can widen the columns after it, as the
`resizes Account against Region from its separator at the region's width and restores the authored columns at 1280 × 800`
case reads. Between `md` and `xl` its hint explains sideways scrolling. Below `md` a `d-md-none` list-group shows the same accounts as cards with selection,
Open, identity, stage, owner, region, annual value, and last contact. Owner and Clear sit behind
Filters. The cards share the table model and take their natural height. The
`D9 shows the same accounts as cards at 390 with Owner and Clear in Filters` case drives them. The Annual value header and cells take `pe-4`, which sets the figures
a full gutter clear of the dates, and the Account and Last contact sort buttons carry the
`text-start` class and the Annual value button the `text-end` class, so each header sits on its
cells' edge. Save returns focus to the saved row's selection box and not to its Open button,
because the box lies at the table start while Open lies past the right edge of a table that scrolls
sideways, so the saved name stays in view; the
`draws a rule under every account row but the last, so the region border is the only bottom edge at $width × $height`,
`sets every sortable header on the edge of its column cells, each on one line, at $width × $height`,
`scrolls the Accounts window through its table region alone, nothing nested in it, at $width × $height`,
`holds every account header, name, region, and owner on one line, and shows the sideways hint where the table scrolls sideways, at $width × $height`,
`sets the Annual value figures a full gutter clear of the Last contact dates at 1280 × 800`,
`paints the band under a short page as the region surface the rows sit on at 1280 × 800`,
`sets phone account status at its natural height with no reserved blank line at $width × $height`,
and `keeps every column where it is across a rename where the table fits and shows the saved account at the table start at $width × $height`
cases read them. Each row's Open shows the account in an
`offcanvas offcanvas-end` drawer whose Overview, Contacts, and Activity tabs share a
`tab-content level` height and which closes from its header control, Close account, so Edit is the
one footer action, as the
`closes the account drawer from its header alone and keeps Edit as the one footer action` case
reads; Last contact prints in the one date form in the table and the drawer, as the
`shows Last contact in the one date form in the table and in the drawer` case reads. Edit hands the
account to the editor dialog, and New opens it empty.
The editor validates a Name of up to 80 characters that no other account uses and an Annual value
in whole dollars of 0 or more. Save writes through the Form into the Table, shows a receipt toast,
and reports the page that holds the account or that the filters hide it. The editor guards its
draft as Compose does: while the draft is `dirty`, Cancel confirms with a second press, Close,
Escape, and a backdrop click arm it instead of hiding, and the footer note gives way to
`Discard your changes? Choose Confirm to discard them.` in the polite Editor status, as the
`arms Cancel on a changed draft and discards on the second press without moving the footer at $width × $height`,
`turns Close, Escape, and the backdrop into an arming press of Cancel while the draft is changed`, and
`closes the editor on the first press of Cancel while the draft is unchanged` cases read. The
`filters by name and owner, clears the empty result, and keeps natural status height at 390`,
`holds the accounts table region at one height across stages, pages, and an empty search at $width × $height`,
`moves a selected proposal to Contract while an unselected account stays in Proposal`,
`opens detail tabs at a level height and saves an invalid editor through the Form`, and
`creates an account on its destination page and discards a canceled draft` cases drive it; see the
[Accounts proofs](../tests/app/browser/Accounts.test.ts).

Launch runs Collapse, Carousel, Popover, `createBootstrapModal`, and Form with `createVeneerForm`. Its app bar
is a `navbar navbar-expand-lg` whose Menu toggler folds the Features, Pricing, Questions, and Sign in
links below `lg`. Following a link folds the menu, and a link followed while the menu is still
opening folds it after the opening ends. Bill annually reprices Starter and Team from `LAUNCH_PLANS`
as ten monthly payments over twelve months, and names the nearest-dollar rounding beside both yearly totals in its polite
output; Enterprise stays custom. Each plan's Terms opens a popover titled for its plan, and each
Choose follows to `#sign-in`. The hero and the plans show the same words more than once, so each
control keeps those words first and adds a visually hidden subject: Terms for Starter, Team, and
Enterprise, Choose Starter and Choose Team, and Contact sales for Enterprise beside the hero's
Contact sales, as the
`gives every hero and Pricing control a name of its own that still starts with the words it shows`
case reads. The hero pairs its copy with a sample shipment card built from a list group. Stat labels
identify the sample figures. Each quote has initials, a name, and a company on a
`card bg-body-tertiary rounded-4` surface. The carousel inherits the page's color mode and never
cycles on its own; its navigation buttons follow the card. Pricing puts Terms in each card footer,
insets the featured badge, and fills only Team's action. The other pricing actions use
`btn-outline-primary`, and secondary actions use `btn-outline-secondary`. The
`matches the quote border to the pricing card border in dark mode` and
`keeps one filled primary in each Launch action row and outlines secondary actions` cases read
those treatments. Contact sales, from the hero or the Enterprise plan, opens a dialog whose Send
validates Name and Work email and thanks the sender without contacting anyone; the next opening
starts an empty form. Its sent alert pairs the confirmation with a check icon and has no bottom margin. The
`reprices the paid plans annually and restores monthly prices while Enterprise stays custom`,
`titles every Terms popover by plan and routes each Choose to Sign in`,
`validates Contact sales, sends the request, and reopens an empty form from Enterprise`,
`uses native contact constraints and lands Send and Cancel on their first unguarded press`,
`lists one summary sentence per blank Contact sales field, ahead of the fields`,
`opens Menu below lg and folds it after a link during its opening transition`, and
`resolves every page link and reaches Pricing and Questions` cases drive it; see the
[Launch proofs](../tests/app/browser/Launch.test.ts).

Sign in runs Tab, Button, Collapse, and Form with `createVeneerForm`, and `Access` checks the
password through Web Crypto: it derives a PBKDF2 digest from the pinned `ACCESS_PARAMETERS` and
compares it in constant time while the form is `aria-busy`, the submit button is busy, and its
spinner shows. An unknown
email pays for the same derivation, so timing tells nothing. The sample account alert shows the
email and the password, and Fill writes both through the form document, so the binding paints the
fields and the draft turns dirty, then focuses Sign in. The named password control stays bound
when Show password switches its type between `password` and `text`; the Form binding owns its
value, validity, feedback, and summary link. Show password is a glyph-only button with no `title`,
at least 24 px in each dimension: an eye glyph while the password is hidden and an eye-slash glyph
while it shows, under the fixed accessible name Show password, with `aria-pressed` carrying the
state. Sign in and Create account use native `required` and email constraints with
named rule messages. Each blank field reports `Enter a value for this field.` once, beside its
label in the summary. Their bindings set `defer: true`, so blur feedback waits through a footer
press without canceling the button's native focus behavior. A mismatch shows the refusal alert and selects
the password; a match hides the access tabs and centers the welcome card with Sign out; a departure while a check runs cancels it
and says so; and without Web Crypto the page reports that it can't check the password and stays
editable. The Create account tab validates a Name, a Work email no session account uses, a Password of at
least 12 characters, and a matching confirmation, then adds the account to the session directory and
returns to Sign in with the email filled and a success alert. The brand appears in the app bar;
the panel holds a fictional testimonial, initials, attribution, and session facts. Secondary actions
use `btn-outline-secondary`, as the
`keeps one filled primary in each access action view and outlines secondary actions` case reads.
Both tab panes share a `tab-content level` height, and
the grid holds a third pane, a copy of the fullest Sign in state with the summary and both messages
showing, so the frame keeps one height through the screen, invalid,
refused, accepted, signed-out, and created states and the page does not jump when a submission
fails. The copy carries no `inert` or `aria-hidden`, because the `level` content holds it at
`visibility: hidden`: its Fill button takes no focus and neither that button nor its heading reaches
the accessibility tree, and a planted `visibility: visible` rule on the panes shows both, as the
`keeps the Sign in height sizer from taking focus or reaching the accessibility tree, beside a planted visible cascade`
case reads. Ordinary status reads in `text-body-secondary`; the created status takes the success alert's foreground. The row reserves the longest sentence the page
writes in an `invisible` sizer, with the sentence on the row's bottom edge. The Create account
tab's own invalid state, with its four messages, is taller than that copy and still lengthens the
frame. No password enters
a URL, storage, a log, or a capture. The
`fills the sample through the Form, focuses Sign in, accepts the check, and signs out`,
`refuses an incorrect check without exposing the entered value`,
`marks the Sign in form, its button, and its spinner busy during a check and clears all three on refusal and acceptance`,
`cancels a check the person leaves, says so on return, and keeps the form ready to sign in again`,
`refuses the check without Web Crypto, keeps the form editable, and checks again when Web Crypto returns`,
`toggles Show password under one fixed label while aria-pressed carries the state and Email uses its native type`,
`binds native required fields and the revealed password with one message per constraint`,
`links the Password summary entry to the password field and asks for each blank field in app copy`,
`lands a pointer press on Sign in and Create while a field holds an invalid draft`,
`holds the Sign in frame at one height through its screen, invalid, refused, accepted, signed-out, and created states, and sets the status quieter than the body, at $width × $height`, and
`keeps access panes level, validates Create, and returns a created account to Sign in` cases drive
it; see the [Access proofs](../tests/app/browser/Access.test.ts).

Article runs Scrollspy, Popover, Relative time, Copy, and Fullscreen through the shared scope's
plugins. The article body spies on `#article-toc`, a `list-group` table of contents in the
`sticky-lg-top pt-lg-5` wrapper of the `col-lg-4 mt-lg-0` aside, so from `lg` the contents start
level with the article at rest, stick below the banner, and mark the section in view; `Article`
creates the spy with the `edges` option, so the contents mark Intake at rest, when its heading lies
below the observer's band, and Lessons at the page end, when the last section is too short to reach
the band, and no spacer follows the last section, which ends the article with its last paragraph.
Below `lg` an inline contents list leads the article and the aside adds nothing above the tools
beyond the row gutter. Footnotes are popovers that stay open until their own trigger, Escape, or a click
elsewhere closes them, and a close that arrives while one is still opening hides it when the
opening ends. Full screen shows the carrier event figure on its own. The snippet's Copy and the
Share card's Copy each report on themselves, reading `Copied` in the success paint of their own
style for two seconds while the visually hidden output beside each carries the announcement, and
keep the word Copy first in a name of their own, Copy snippet and Copy link, as the
`names the snippet Copy and the Share card Copy apart while each still shows the word Copy` case
reads. The Share card holds the fixed sample address
`https://harborline.example/journal/shipment-timeline` in a readonly small input group. The snippet
Copy sits in its code wrapper's corner with its output immediately after it. Initials identify the
author, badges name the topics, and each footnote stays with its preceding word. The
`D7 keeps Copy and its following output in the code block wrapper` and
`D7 shares a fixed readonly sample address across navigation` cases prove the copy composition. The
`keeps the stuck table of contents below the banner at 1280`,
`starts the table of contents level with the article at rest from lg`,
`marks Intake at rest and Lessons at the page end from lg, with nothing after the last section`,
`adds nothing above the tools beyond the row gutter below lg`,
`dismisses footnotes with Escape, another footnote, and an outside click`,
`writes each Copy result only beside the button that requested it`, and
`reaches Related reading and keeps the quote caption secondary` cases drive it; see the
[Article proofs](../tests/app/browser/Article.test.ts).

Every `textarea`, every `select`, and every `input` of a kind the HTML standard applies
`autocomplete` to declares its token: search, filter, and sample-data fields read `off`, the Sign in
email and password read `username` and `current-password`, the Create account tab's fields read `name`,
`email`, and `new-password`, and Settings keeps `organization` and `email`. A search field's `name`
never reads like a credential. Checkbox, radio, file, submit, image, reset, and button inputs carry
none. The `declares autocomplete only on applicable fields across the mounted app` case censuses
the mounted app with a planted bare field as its control; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

`autocomplete="off"` alone does not keep a saved credential out of a search. Chromium gathers every
field outside a `form` into one implicit form and takes the text field before that form's first
password field as its username, so a formless password field lets the browser fill a formless
search before it with a saved address. Every password field therefore sits inside
its own `form`, and every search and filter field carries each `SEARCH_ATTRIBUTES` entry from
`app/browser/constants.ts`: `autocomplete="off"`, `data-1p-ignore`, `data-lpignore="true"`,
`data-bwignore`, and `data-form-type="other"`, the hints 1Password, LastPass, Bitwarden, and
Dashlane read. The `keeps every credential field inside a form whose username field is no search or filter field`
and `gives every search and filter field the attributes that keep autofill out` cases census the
mounted showcase; see the [guard proofs](../tests/app/browser/Showcase.test.ts).

Every date the examples and pages print reads through `describeDate(value, time)`: a medium English
date in UTC, such as `Oct 9, 2026`, and with `time` set a 24-hour time of day that ends in `UTC`,
such as `Oct 12, 2026, 10:00 UTC`. Records, Dispatch, Accounts, and Files share it, so one date
reads one way on every page. A value that names no date prints as written. The
`reads %s as the one English date %s in UTC`,
`reads %s with its time on a 24-hour clock that names UTC`, and
`hands back text that names no date, so a bad value shows rather than reading Invalid Date` cases
read both forms and the fallback; see the [row proofs](../tests/app/browser/helpers.test.ts).

Every field a form requires ends its label text with `(required)`, on the Sign in, Create account,
Mail compose, Accounts editor, Contact sales, Settings, Board card, and Workspace name forms and on
the Combobox and Browser validation specimens, so one convention names a required field. The
`names every required field with (required) in its label across the mounted app` case censuses
every `required` and `aria-required` field with a planted bare field as its control. Every form
uses native `required` and `type="email"` attributes with named rule messages, and Form 0.0.11
keeps one message per failed constraint; Accounts' Annual value keeps a custom presence
sentence because rule messages are shared across fields. Each binding sets `defer: true` to
hold blur feedback through a footer press. Each form's summary region carries an
`h2.fs-6` heading with the `bi-exclamation-octagon` glyph and the region's name, such as
`Check your message`, and every summary leads the fields of its form; the Settings summary sits in
the slot under its control bar, whose held height keeps the fields in place when feedback appears.
The `heads every form summary with its icon and check name and leads the fields of its form` case
reads both, with a planted form whose summary follows its fields as its control; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

Bootstrap stacks the toast container at 1090, above the modal at 1055 and the offcanvas at 1045,
so a shown toast covers an open overlay's controls. Mail, Dispatch, and Accounts use Toaster with overlay
holding: an open overlay pauses admission and timers while visible receipts remain. Mail places
its Toaster at `z-1` and Dispatch and Accounts at `z-3`, below overlay controls, so a held receipt
cannot cover the next drawer's Edit action. The
`keeps a held save receipt below the next drawer action` case reads the pointer target in the
[Accounts proofs](../tests/app/browser/Accounts.test.ts).
No page hides its receipts before opening an overlay (their adoption of library gap 24).
The Dispatch, Mail, and Accounts toasts carry the `bg-body` class, because
Bootstrap's toast surface resolves to an alpha of 0.85 and lets the footer and the pager show
through its text; the Dispatch, Mail, and Accounts proofs read the resolved background alpha at 1
with the class and below 1 without it, and the reference toasts keep Bootstrap's surface. Each of
those three toasts closes through a control named Close notification, as the
`names the close control of every Harborline page toast Close notification` case reads; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

Dispatch and Accounts delegate their page-size selects, Previous and Next bounds, focus handoff,
and range outputs to Table. Their range formatters retain shipment and account wording; the
Dispatch sort formatter names its column, direction, and priority. Neither table renders expandable
detail rows. See `integrates the native pager with shipment wording and focus at both bounds` in
the [Dispatch proofs](../tests/app/browser/Dispatch.test.ts) and
`integrates the native pager with account wording and focus at both bounds` in the
[Accounts proofs](../tests/app/browser/Accounts.test.ts).

Accounts uses authored autofocus, overlay focus return with a table-region fallback, and Form's
blur deferral through footer presses. Named rules supply Name's required message and Annual value's
minimum and integer messages; the value's custom presence check retains its field-specific wording.
Toaster owns the save receipt's live channel and retains receipts through another overlay, as
`integrates editor focus fallback and retains receipts through another overlay` proves in the
[Accounts proofs](../tests/app/browser/Accounts.test.ts).

### Lifecycle and continuity

The production entry and browser proofs mount the same Showcase lifecycle. Its `ready` promise
settles after device preferences load or report a visible load error. Teardown releases page
controllers and child bindings before their application-owned documents. A persisted pagehide
retains the composition. Native hash links, repeated links, and Back and Forward select mounted
destinations without recreating their models. Board order, Settings drafts and pending receipts,
Records filters, selection, and details, Workspace saved text, selected editor, search, and draft,
Files list, selection, ratio, and collapse state, and each page's session state survive in-app
navigation, as the
`retains page session state across destinations and keeps page chrome independent of theme choices`
case reads. Inactive outer wrappers use `hidden` to withhold their rendering, accessibility, and Tab
stops. The destination title precedes “Veneer showcase” in the document title. Section-local
anchors reveal their owning destination; the skip link focuses the active main region without
changing routes. Unknown or malformed fragments show Destination not found with Go to Overview and
Browse the reference recovery links. Every reference hash, specimen, and utility family remains
reachable in the searchable Contents.

Before hiding a departing owner, Showcase dismisses its live dropdown, modal, offcanvas, toast,
tooltip, and popover through their public controllers, as the
`dismisses the page-owned %s before hiding its destination` case reads for each family on the
pages. A refused dismissal retains the owner and restores its committed fragment. Reference releases
acquired fullscreen and wake resources before departure, pauses cycling carousels while hidden, and
refreshes Scrollspy on reveal. Superseded arrivals cannot apply their focus change. See the
[navigation proofs](../tests/app/browser/Showcase.test.ts) for the declared route, refusal,
fullscreen, and offscreen-save readings. § Journey families states the physical-input limits.

### Page header and empty states

Each application page opens with one `header` built from Bootstrap utilities, as Bootstrap's
Dashboard example draws it: `d-flex flex-wrap align-items-end justify-content-between gap-3 pb-3
mb-4 border-bottom`. It holds an `h1.h3.mb-1`, an optional `text-body-secondary mb-0` subtitle, an
optional `small text-uppercase fw-semibold text-body-secondary mb-1` pretitle only where it names
the section, and an action group, `d-flex flex-wrap gap-2`, with at most one `btn-primary`. The
header has one bottom hairline and no fill, banner, or shadow. Sign in and Launch keep their own
composition, and a page whose actions live in a toolbar the phone settled, as Mail's do, keeps that
toolbar.

Every first-use and filtered-empty state is a `d-flex flex-column align-items-center text-center
py-5` column holding a decorative `bi` glyph (`fs-1 lh-1 mb-2 text-body-secondary`, with
`aria-hidden="true"`), a heading at the host's level sized `h6`, a `small text-body-secondary`
sentence that names the next action, and at most one small button for it. A filtered-empty state
repeats the clear path as that button. The state uses no card and no illustration.

### Reference destinations

The `GROUPS` constant in `app/browser/constants.ts` owns ordered section arrays. Showcase,
Examples, and Pages are area groups outside Contents. The rail follows Getting started,
Customize, Layout, Content, Forms, Search and selection, Components, Helpers, Utilities, and Platform.
`SECTIONS` flattens the rail groups.
Go to includes area destinations and the same reference order. J3 visits every retained reference
destination and keeps its capture name; the Matrix family retains the registry census.

Each reference header derives its provenance badge from its section kind. In Bootstrap groups,
Veneer additions have a described mark in Contents and Go to; the accessible name stays the title.
Index cards derive their page and addition counts. Previous and Next cross group boundaries;
the first available reference section links back to Reference and Wake lock has no Next.
Examples and Pages have neither. The `keeps provenance in descriptions and navigation continuous across the rail`
case proves those contracts in the [factory proofs](../tests/app/browser/factories.test.ts).
Inside a section of the `bootstrap-class` or `veneer-engine` kind, each figure that shows a Veneer
class, a `data-vn-*` or Veneer `data-bs-*` attribute, a `--vn-*` token, a `--` command, a
`@orkestrel/veneer/browser` export its caption names, or an element the elements layer skins carries a `badge text-bg-secondary` reading Veneer after its
caption title, and no other figure does; a generated matrix that holds a Veneer utility carries the
same badge. A section that the engine table lists takes the `veneer-engine` kind, and each What
runs here export that `@orkestrel/veneer/browser` provides carries the badge after its package. The
[guard proofs](../tests/app/browser/Showcase.test.ts) derive each set from `CLASS_NAMES`,
`TOKEN_NAMES`, `OWNERSHIP`, `ENGINE_ROWS`, and the built sheet.

Paired specimen cards in one grid row share one height, because each column carries the `d-flex`
class and each figure the `flex-fill` class, except in the Sizing section, whose grid aligns its
cards to the top beside the Small viewport height matrix, as Specimen geometry states. The
`%s shows every class it owns and only admitted classes` case reads every specimen figure's
`card flex-fill mb-0` classes inside a `col d-flex` column; see the
[section proofs](../tests/app/browser/sections/integration.test.ts).
Each caption lists its classes as separate `code` tokens in a wrapping row, so a line breaks between
two classes and never inside one, as the
`lists each caption class as its own unbreakable token in every figure` case pins; see the
[factory proofs](../tests/app/browser/factories.test.ts). Value tokens in matrices and in the engine
table take the caption's `text-body-secondary` tone. A white, light, black, or dark color token
renders on a fixed frame of the opposite tone, so it shows in both color modes, as the
`keeps the licensed light, white, dark, and black text frames readable in the %s color mode` case measures. In every variant, the
J3 case requires each table that scrolls sideways inside a specimen to show a visible scroll hint
above it. The matrix hints hide from the `xl` breakpoint, so no matrix scrolls at 1280 px.

The Autocomplete and Combobox port specimens show the example `e.g. Gdańsk` while their field is
empty, and their labels, not the placeholder, name them, as the
`shows an example in the empty Autocomplete and Combobox port fields and the Mail To field, and leaves each name to its label`
case reads; see the [reference proofs](../tests/app/browser/Reference.test.ts).

A specimen's names say what its figure shows. Every tablist takes a name, the title of its figure
where the figure holds one, such as Tabs with panes and Disabled tab selection, or the words of its
content, such as Warehouse, and none reads an engine word such as refusal, as the
`names every tablist in %s, after the title its figure shows where it has one, and in no engine vocabulary`
case reads in Navs and tabs and List group. A dismiss control carries its action and its object,
Close the unsaved changes alert and Close the retained notification toast, and never its state, as
the `names every dismiss control in %s for its action and never for its state` case reads in Alerts and
Toasts. The retained notification status takes the name of its heading, as the
`names the retained notification status of the Toasts section` case reads. The primary, success,
warning, and danger alerts with icons draw an icon each, the danger alert's octagon beside the
warning triangle, and every icon is `aria-hidden`, as the
`draws each alert status with an icon of its own and keeps every icon out of the accessibility tree`
case reads; see the [reference proofs](../tests/app/browser/Reference.test.ts). The Overflow
specimens show their sideways hint before a frame whose overflow class scrolls sideways, `auto` and
`scroll` on either axis and `hidden` on the block axis, from the breakpoint a responsive class names
and not below it, and before no other, as the
`keeps overflow visible outside its frame and hints before the specimen scrollers that scroll sideways, and before no other`
case reads at 1280 and 390 px, with a hint planted before a frame that does not scroll sideways as
its control; see the [factory proofs](../tests/app/browser/factories.test.ts).

A figure whose caption says it carries Bootstrap's example markup keeps that markup as the
documentation writes it, names and elements included. The Navbar text example stays a `nav` with no
name, and the Display headings example keeps its six `h1` elements, because naming the one or
setting the others as paragraphs would make the figure something other than Bootstrap's example. The
named navbars and the Display headings on `p` elements beside them show the same classes with the
names and levels a reader expects. The
`names every Navbar landmark but the text example that Bootstrap writes without a name` and
`keeps the six display headings of Bootstrap's own markup in their documented figure, beside the section title as the only other h1`
cases pin both exceptions, so a name or a level added to either is a reported change; see the
[reference proofs](../tests/app/browser/Reference.test.ts).

Leads define their subject in one sentence without hints or cross-pointers. The
`defines each destination in one sentence without hints or lead cross-pointers` and
`derives destinations from their owning groups without duplicate ids or titles` cases prove the
metadata shape in the [constant proofs](../tests/app/browser/constants.test.ts).

A card body whose specimens each fill its width carries the `vstack` class and a `row-gap-*` class,
and those specimens carry no width class, because a `vstack` child takes the full width; a card
body whose specimens sit side by side keeps the `d-flex` and `flex-wrap` classes.

### Customize

The Customize group holds Themes, Color modes, Tokens, and Contrast, each a fragment with no
ownership row. Each reading these sections show is a `code` element whose `data-workbench-read`
attribute names a property and whose `data-workbench-probe` attribute names a selector; the reference controller
writes the property the first matching element resolves, searched in the reading's section, then the
page, then the document, and keeps the authored text while nothing resolves. A mutation observer on
the root's `data-bs-theme` and `data-vn-theme` attributes rereads every reading, and a change inside
Contrast rereads that section.

- Themes states that the Default pack is not retuned yet: `data-vn-theme="default"` declares no
  token, so a Default frame inside a One Half page keeps every One Half value that Bootstrap's own
  mode rules don't redeclare, the Veneer paint tokens among them (library gap 56). Seven figures
  frame Buttons, Tables, Checks and radios, Validation, Navs and tabs, List group, and Status dots
  in Default light, Default dark, One Half light, and One Half dark, each frame a labelled group
  that carries its own `data-vn-theme` and `data-bs-theme` attributes.
- Color modes reads the root's body tokens, a dark and a light subtree, and five tokens on four
  pack-and-mode frames, and shows `text-bg-*`, the subtle classes, and a close button that takes
  its surface's `data-bs-theme="dark"` in place of `btn-close-white`.
- Tokens builds one row per `TOKEN_NAMES.veneer` leaf in the figure whose id is `tokens-KEY` for
  the leaf's group. Each row names the first rule of the styles sheet that declares the token, the
  value that rule sets, and the value the first element the rule matches resolves.
- Contrast reads the unchecked box's boundary and each outline button's ink beside the Bootstrap
  token each scope replaces. The showcase root keeps Bootstrap's focus and carries `contrast-check`
  and `contrast-outline`, and no class takes a subtree out of a scope, so the boundary and lift
  specimens show no stock paint (library gap 55).

The
`catalogs every Veneer token with its rule, default, and resolved value, and follows the pack`,
`frames each Themes specimen in both packs and both modes on a page with the pack %s`,
`reads the color mode of the page and of each frame, and rereads the page after a mode change`,
and `reads each contrast scope beside the Bootstrap value it replaces`
cases read the rendered sections, the token rows against the built styles sheet's declarations and
the One Half fixture; see the [reference proofs](../tests/app/browser/Reference.test.ts). The
`frames the Customize specimens in every pack and mode, one catalog per token group, and one scope per contrast figure`
case reads the static fragments; see the
[section proofs](../tests/app/browser/sections/integration.test.ts). The
`reads the Customize values that follow the pack and the color mode` journey
presses One Half and Light or Dark and reads the values that change; see the
[browser journeys](../tests/app/browser/integration.test.ts).

### Specimen geometry

Every specimen stays inside its figure. Sizing percentage bars use a `ratio-21x9` track with
`overflow-hidden`, whose definite width and height bound their percentages, so each bar reads its
parent percentage, and whose rounded border clips the bar's square corner instead of letting it paint
over the border. The
`clips each sizing bar to its rounded track and keeps each percentage bar at its parent percentage, where an unclipped track lets the bar paint over its border`
case reads the clip, and hit-tests the bar's corner on the track's padding edge beside the same bar
with the clip removed; see the [factory proofs](../tests/app/browser/factories.test.ts). Specimens sized to the viewport
retain clipping to fit inside the figure, except the Small viewport height matrix: a fraction of
the viewport only differs from its neighbors where the bars stand beside each other in a row as
tall as the viewport, so the `createViewport` function heads each bar with its value, sits the
base bars on one baseline in one body row, and lists responsive heights in a separate table with
breakpoint columns over value rows. Every responsive cell holds its own unclipped bar; below its
breakpoint the bar has its natural height. The responsive card fills its own grid row. The
`shows responsive viewport heights in breakpoint columns over value rows beside the base baseline`
case pins the arrangement. The Sizing grid aligns its cards to the top so the
Minimum viewport size card keeps its own height, and the Minimum size matrix follows the Small
viewport height matrix so that card keeps its row beside the Small viewport height matrix. The
`stands each Veneer viewport height at its own fraction of the viewport and leaves the card beside it at the height of its rows at $width × $height`
case reads each bar's visible height against the viewport at 1280 × 800 and 390 × 844, beside a
bar in a clipped frame that reads the frame's height for every fraction. Carousel images write `d-block w-100`. Percentage offsets
retain Bootstrap's anchor and transform geometry; padding gives markers at an outside edge room
inside their figure. The following table names the spelling each layout intent uses:

| Intent                                              | Spelling                                                                               | Specimen                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------- |
| Fill the card body                                  | a `vstack` card body and no width class                                                | Alerts                           |
| A fraction of the container                         | `col-3`, `col-6`, `col-9`, or `col-12`                                                 | Progress                         |
| Center a sized box on one axis                      | `start-0 end-0 mx-auto`, or `top-0 bottom-0 my-auto`                                   | Tooltip and popover arrows       |
| Center content over a box                           | `top-0 start-0 bottom-0 end-0` with `d-flex align-items-center justify-content-center` | Layer below the content          |
| Center a badge on a corner                          | a `top-0 end-0` anchor holding a `top-0 start-0 translate-middle` badge                | Counters on buttons              |
| A transform that keeps its place                    | `offset-6 translate-middle-x`                                                          | Fixed top and bottom             |
| Hold a frozen panel inside its frame                | a positioned wrapper sized by `col-9` or by a `ratio-21x9` box                         | The offcanvas previews           |
| A term that truncates inside a wrapping body        | `mw-100` on the wrapper                                                                | The Typography description lists |
| Reserve room for visible overflow                   | `pb-5` on the cell of a visible frame, `pb-BP-2` from where it contains, `py-2` else   | Overflow                         |
| Keep an image at its intrinsic height in a flex row | `align-self-start` on the image                                                        | Media row with a stretched link  |

A demonstration bar that stands for a size, a column, an offset, a margin, a padding, or a flex item
fills with `bg-primary bg-opacity-50` and takes a `border-primary` edge, so its extent reads against
a light and a dark surface and against both One Half looks, where the subtle fill vanished on a
dark surface. The
`fills every demonstration bar so its edge reads 3:1 and its body 1.5:1 against its track in the $name look, beside the stock subtle pair`
case reads the edge at 3:1 and the body at 1.5:1 against the surface behind the bar in the light,
dark, One Half light, and One Half dark looks, and reads the stock `bg-primary-subtle` pair under
both bars on the same surface; see the [factory proofs](../tests/app/browser/factories.test.ts).

The Overflow section stands three axis figures, Both axes, Horizontal axis, and Vertical axis, each
a table of the values `auto`, `hidden`, `visible`, and `scroll` over the Base column and the
breakpoint columns, and each cell holds one frame carrying its one class. A frame is a
`ratio-4x3 w-50` box with a border that holds three fixed lines, and the first line is wider than the
frame's inner width and ends before the next cell's content box, so it spills in the cell and scrolls
in the frame. Each column header pads by `px-5`, so the table stays under the card at 1280 px and
scrolls sideways at 390 px. A cell pads by `py-2`, and the cell of a frame whose overflow stays
visible pads below by `pb-5`, which holds the spill the frame lets out; a breakpoint column adds
`pb-BREAKPOINT-2`, which takes that room back from where the class contains the frame. No square
reserves room under a frame that spills nothing, so the section stays under 2500 px at 1280 px and
at 390 px. The
`keeps overflow visible outside its frame and hints before the specimen scrollers that scroll sideways, and before no other`
case reads the padding of each cell, the clearance of each visible frame, and the section height at
both widths.

The Spacing section stands its matrices behind `createTabs` tabs, one for each edge, All sides, Top,
Bottom, Start, End, Horizontal, and Vertical, each holding its margin matrix and its padding
matrix, and one Gap tab holding the row gap, gap, and column gap matrices. A section names its tabs
in `Section.tabs` and each `Owner` row names its tab in `Owner.tab`; the tablist takes the name
`SECTION groups`, a tab and its pane take the ids `ID-tab-TITLE` and `ID-pane-TITLE`, and the section
carries no "On this page" strip, because a link to a figure in a hidden pane lands nowhere. Only the
first tab's pane shows at rest, and each tab shows its pane through Bootstrap's tab engine. The
`names a tab of its section on every row that stands in a tab, and fills every tab` case pins the
data, the
`stands each entry behind a tab that names its pane, with the first tab selected and its pane shown`
case pins `createTabs`, and the
`stands the Spacing matrices behind one tab for each edge and the gaps, so one pair of matrices shows at a time in a section of a readable length`
case reads each pane's figures, shows one pane at a time, and keeps each pane under 2500 px at
1280 px beside the section with every pane shown at once; see the
[constant proofs](../tests/app/browser/constants.test.ts) and the
[factory proofs](../tests/app/browser/factories.test.ts).

The Wrapping and breaking matrix draws each of `text-wrap`, `text-nowrap`, and `text-break` through
`createProse`: one sentence with a token longer than its frame, in a `d-flex` frame of `w-50`. A card
sets `word-wrap: break-word` on everything in it, which would break the token under every class in a
block frame, so the sentence is a flex item whose minimum size is its longest unbreakable run: under
`text-wrap` it breaks at the space and lets the token run past the frame, under `text-nowrap` it
keeps one line, and only under `text-break` the token splits inside the frame. The
`draws each wrapping class in a narrow frame, where wrap breaks at the spaces, nowrap keeps one line, and break splits the long token inside the frame`
case reads each frame's lines and overrun at 1280 px and 390 px, and reads the overrun inside the
card.

A shadow stands on a fixed light stage, a `text-bg-light rounded p-4 bg-white` frame with
`data-bs-theme="light"`, because a shadow only darkens and no dark surface shows it, and a fixed dark
fill stands on a `bg-body-secondary border rounded p-3` stage: the dark navbars, the `table-dark`
row, the `list-group-item-dark` item, the `bg-dark` close-button surfaces, and the `text-bg-dark`
tiles and card. The `placeholder` color row draws `bg-secondary` where `bg-body-secondary` equaled
the card at half opacity. The
`stands each shadow on a light stage that reads its edge in the $name look, beside a shadow on the card`
case reads the contrast of black at each shadow's alpha against its stage at 1.15 in the four looks,
and the
`stages each fixed dark specimen on a lighter stage so it reads apart from it in the $name look, beside the card it vanished into`
case reads each dark specimen against its stage at 1.15, beside a dark fill on the card, which reads
as no fill in both dark looks; see the [factory proofs](../tests/app/browser/factories.test.ts).

The engine table sits in a `card` with its sideways hint, and its prose column wraps, so no word is
cut at the card edge from the `sm` breakpoint; the hint shows only below it, where the table scrolls,
and the
`frames the engine table in a card and lets its prose wrap, with the sideways hint only where the table scrolls`
case reads the scroll width and the hint at 1280 px and 390 px. The Images and Figures illustrations
draw their scenes in the dark palette that the Card and Carousel sections use, so none glares on a
dark surface, and the
`draws the Images and Figures illustrations in the dark scene palette that the Card section uses, beside the pale scene they drew before`
case reads each image's mean luminance. The Object fit specimens fit `SPECIMEN_IMAGE`, an SVG with
`preserveAspectRatio="none"` that stretches itself to the box it is given, so `object-fit-fill`
stretches the circle where `object-fit-contain` letterboxes it, and `object-fit-scale-down` fits
`SPECIMEN_THUMBNAIL`, an image smaller than its box, so it draws at its own size where contain
scales it up; the
`stretches the fill specimen where contain letterboxes it, and draws scale-down at the image own smaller size`
case reads a painted pixel of each specimen and the natural size of each image. The Input group's
readonly share link reads `larkspur.example/t/LF-2041` and the Breadcrumb's crumbs read Projects, Harbor Bridge, and
Inspections, so the link fits its field and each trail stays on one line at 390 px, as the
`keeps the readonly share link inside its field and each breadcrumb on one line at 390` case reads.

The `holds each z-index panel at half its stage` case reads each Index over source order panel at
half its stage's width and height, anchored at its corner or its center, within 1 px at 1280 px
and 390 px in the dark color mode, and planted `w-75` and `h-75` panels are its control; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts).

A specimen card body whose descendants resolve a `z-index` of 3 or more at rest carries `z-0`, so
the card body forms a stacking context under the fixed banner and the Contents drawer, and the
frozen tooltips and popovers paint under both. A card body holding a live dropdown, modal,
offcanvas, or toast container, or any descendant whose computed `position` is `fixed`, carries no
`z-0`, because a stacking context would cap the fixed element. The
`keeps every specimen layer under the sticky header at narrow and wide viewports` case hit-tests
every painted layer of 3 or more under the header at 390 and 1280 px, reads
the shown upload toast uncovered, and reads the frozen tooltip taking the hit when its card body
loses `z-0`; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts).

### Class coverage

The `OWNERSHIP` table in `app/browser/constants.ts` routes each `CLASS_NAMES.bootstrap` name and
each `CLASS_NAMES.veneer.utilities` name to one section; the Sizing section's
`Small viewport height` matrix shows the `svh-KEY` classes, and its `Minimum size` matrix shows
`min-w-0` and `min-h-0` beside the `Minimum viewport size` matrix of `min-vw-100` and `min-vh-100`
(the Text truncation section's Shrinking a flex child figure demonstrates the zero minimums, since
a matrix section carries no hand-written fragment). A row matches a name equal to its
prefix or followed by a hyphen, and a row with
`values` only the names whose value it lists. The first matching row owns the name, so a narrower
row such as `btn-check` precedes `btn`. A row with a template generates its family as a matrix
titled for one concept, such as Border widths, Border sides, or Text alignment: one figure holding
a table whose columns are the base column and each infix the family ships among `sm`, `md`, `lg`,
`xl`, `xxl`, and `print`, with one specimen per cell. The
`splits borders, corners, text, and flex into one concept per matrix` case pins those concepts; see
the [constant proofs](../tests/app/browser/constants.test.ts). A row without a template leaves its names to the section's hand-written fragment,
`app/browser/sections/ID.html`. Every general engine-set name, such as `show` or `fade`, belongs to
the State classes section.

The `createSection` function renders the heading and lead, the engine table where applicable,
and the generated matrix grid before appending the section's retained HTML fragment. The
`FRAGMENTS` glob includes `app/browser/sections/*.html` except `settings.html`, which belongs to
the Settings task. Borders, Gutters, and Shadows therefore retain their fragment composition.
Fragment caption class lists pass through `createClassList`, and caption code receives
`text-body-secondary text-nowrap`. A `Section` entry has no caption field, and an `Owner` row
has no note field; explanatory content belongs to the retained fragments. See the
`app/browser/factories.ts`, `app/browser/constants.ts`, and `app/browser/types.ts`.

The following cases pin the coverage:

- The `routes every registry leaf to a first-matching row` case reads every Bootstrap registry name
  and every Veneer utility, each with an owner, and a planted unknown name without one. The
  `gives every row at least one leaf it wins` case refuses a dead prefix and a row that a broader
  row shadows; see the [constant proofs](../tests/app/browser/constants.test.ts).
- The `%s shows every class it owns and only admitted classes` case renders each section and finds
  every name it owns, no class outside the registry, the `UNDECLARED_CLASS_NAMES` markers, and the
  icon tokens, no `style` attribute, and no `hidden` attribute except the Combobox host's
  progressive text input, which the engine reveals at init; the Combobox section holds exactly one.
  The `reports a removed owned class, a planted class, a style attribute, and a hidden element`
  case is its control; see the [section proofs](../tests/app/browser/sections/integration.test.ts).
- The matrix case reads the class tokens of the complete mounted population, pages included, equal
  to the `CLASS_NAMES` registry, Bootstrap's names and Veneer's `drag-KEY`, `level`, and `svh-KEY`
  classes, plus every `UNDECLARED_CLASS_NAMES` marker and the icon tokens, with a planted census
  fixture as the control. The State classes section holds the `hide` and `modal-open` specimens, and
  the case refuses either class outside it, so a toast left hidden or a dialog left open fails. At rest the `style` attributes on the page are Splitter's
  `--vn-splitter-size` on each host it runs, the Files panes and the Splitter specimens, and the
  Go to dialog's `display`; see the [browser journeys](../tests/app/browser/integration.test.ts).

The page places Bootstrap Icons where Bootstrap's documentation shows them in components: icon
links, alerts, buttons, nav and list group items, input group text, toasts, breadcrumbs, and cards.
The `bootstrap-icons` package is pinned at exactly `1.13.2` as a development dependency, like
`bootstrap`. The `ICONS` constant in `app/browser/templates.ts` inlines each
`icons/NAME.svg` file the page uses as an `svg.bi` element sized `1em` and hidden from the
accessibility tree, so Bootstrap's `.bi` selectors, such as `.icon-link > .bi`, match without the
icon font's stylesheet. No loaded sheet declares a `bi-NAME` class, so the page census lists every
`bi-NAME` token as undeclared.

### Interaction

The following specimens exercise the native modules:

| Specimen                | Control                                                                                                                                                              | Result                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copy button             | The copy button, composed through `createVeneerCopierPlugin()` in `app/browser/Reference.ts`                                                                         | A polite `Copy status` output reads `Copied` after success, and the button reads `Copied` in its success paint for two seconds; after a failure the output names the reason and the button stays at rest.                                                                                                                                                                    |
| Native sortable list    | The `Dispatch priorities` list and the `Returns queue` list with the `drag-success` class, composed through `createVeneerDragPlugin()` in `app/browser/Reference.ts` | A grip moves a row by pointer or Alt+ArrowUp/Down; the owned `Sort status` output announces its position. The `./styles` sheet paints the dragged row and the insertion line, and on the Returns queue it draws the line and the drop tint in the success emphasis color, over its warning row too. A move with nowhere to go is disabled and hands focus to its row's grip. |
| Wake lock               | The Keep screen on switch, composed through `createVeneerWake()` in `app/browser/Reference.ts`                                                                       | The polite Screen lock status output reads Screen stays on, Screen can sleep, a refusal with its reason, or Screen lock release failed. After a refusal, a detail list beside it prints the facts behind the reason.                                                                                                                                                         |
| Fullscreen toggle       | The Fullscreen button, composed through `createVeneerFullscreenPlugin()` in `app/browser/Reference.ts`                                                               | The preview enters or leaves fullscreen; its pressed state and polite Fullscreen status output report Fullscreen or Windowed.                                                                                                                                                                                                                                                |
| Relative time           | The card footer and dispatch table, composed through `createVeneerTimePlugin()` in `app/browser/Reference.ts`                                                        | Fixed ISO instants gain relative text at runtime. The polite Relative time changes output counts the section's change events.                                                                                                                                                                                                                                                |
| Acknowledged form edits | The Dispatch preferences form, composed through `createVeneerForm()` in `app/browser/Reference.ts`                                                                   | The session-only specimen acknowledges a Form receipt on Save and restores its baseline on Reset, and holds both disabled while the form is clean. Settings demonstrates actual device persistence; submitting alone never acknowledges a save.                                                                                                                              |
| Table column sort       | The Dispatch table, composed through `createVeneerTable()` in `app/browser/Reference.ts`                                                                             | Header buttons cycle ascending, descending, and store order. The polite Dispatch sort status output names the column and direction, or reads Unsorted.                                                                                                                                                                                                                       |
| Command palette         | The Actions button and its palette, composed through `createVeneerPalettePlugin()` in `app/browser/Reference.ts`, with no shortcut                                   | Enter, a click, or a tap closes the palette and runs the option: Copy the dispatch note copies the note and the polite Action status output reads `Copied`; Full screen toggles the preview, which holds the palette, and the output reads Fullscreen or Windowed; Go to Sortable list follows its link.                                                                     |
| Splitter                | The three separators, composed through `createVeneerSplitterPlugin({ collapsible: true })` and `createVeneerSplitter()` in `app/browser/Reference.ts`                | Arrows, Home, End, Enter, and a drag resize or collapse the side-by-side panes, and the Last splitter event output reads each event; the stacked pair keeps its own bounds and step, and the disabled separator refuses every key.                                                                                                                                           |
| File drop               | The Add files here input and its drop area, composed through `createVeneerIntakePlugin()` in `app/browser/Reference.ts` with the Files limits                        | The polite Intake status output counts the accepted files and names the picker or the drop; Accepted files lists each name, kind, and size, and Refused files gives each refused file its reason.                                                                                                                                                                            |

The `runs the command palette specimen's copy, full-screen, and link actions after its dialog closes`
case runs each option by keyboard through the mounted showcase and reads the status, the
full-screen element, and the arrival; see the
[section proofs](../tests/app/browser/sections/integration.test.ts).

Layout opens with Breakpoints and closes with Splitter, Content opens with Reboot, and File drop
follows Flush controls in Forms; Files links to File drop and Splitter. The Breakpoints section
names the active breakpoint with no script: each breakpoint and print has one mark, which carries
the display classes that show it in its own range, and the table states each minimum width and
container width. The Reboot section shows every control the element defaults admit with no class,
at rest in a `method="dialog"` form whose fields are all required, disabled, and read-only. The
reference scope boots the side-by-side and disabled Splitter specimens from markup, and composes
the stacked specimen, whose axis and bounds no markup carries, before the boot; that limit is
library gap 53, and the File drop limits, which the scope's plugin carries, are gap 54. The
`places Breakpoints and Splitter around Layout, Reboot first in Content, and File drop after Flush controls, and links Files to both engines`,
`builds the Breakpoints strip from display classes alone, one mark for each row of its table`,
`shows every bare control the element sheet admits with no class, required at rest, disabled, and read-only`,
`lists every %s event in the order of its map`, and
`words each File drop refusal reason as the page reports it` cases read the markup; see the
[section proofs](../tests/app/browser/sections/integration.test.ts). The
`names the active breakpoint from display classes alone at each minimum width and on the printed page`
and `lists each breakpoint at the minimum width and the container width the Bootstrap sheet resolves`
cases resize the viewport and read the marks, the `--bs-breakpoint-KEY` tokens, and a container's
width. The
`leaves every bare control neutral until Check the controls validates its form, then marks each invalid and focuses the first`
and
`paints the disabled bare controls on the secondary surface and the read-only fields on the tertiary surface`
cases read the `:user-invalid` border, the focus ring, and both surfaces. The
`resizes the side-by-side panes by keyboard, reports each change, and collapses and restores them on Enter`,
`stacks the route panes within their own bounds and step, and refuses every key on the disabled separator`,
and
`lists an accepted batch, refuses a mixed batch with a reason for each file, and refuses a batch over the count`
cases drive the live specimens; see the [reference proofs](../tests/app/browser/Reference.test.ts).

Reference cards end at their content, and tall specimens and the final unpaired frame fill a row.
The index uses cards with list-group links. Copy readouts follow their icon buttons, the Column sort
table explains its blank count, and JavaScript scrolls with the document, with no scroll-spy region,
no fixed ratio, and no nested scroller.
The `D11 composes native controls with adjacent readouts and document scrolling`,
`D10 detects stretched cards and an isolated half-width final frame`, and
`D11 updates range readouts through keyboard input` cases pin the composition and range feedback;
see the [reference proofs](../tests/app/browser/Reference.test.ts).

An action with nothing to do is disabled in the reference as it is on the pages. The Form state
specimen disables Save and Reset while its form is clean, enables both on the first edit, and moves
focus to the field the person was editing before a press that ends the edit disables the button
that holds focus, as the
`holds Save and Reset disabled while the Form changes specimen is clean, and returns focus to the edited field when a press ends the edit`
case reads through typing and real presses; its Reset drops the edit, so it confirms through
`createVeneerConfirm` with a second press and the save status names the loss while it is armed. Input
tags' Reset recipients confirms the same way while the recipients differ from the authored ones,
and acts at once otherwise, as the
`arms Reset recipients while the recipients differ from the authored ones and restores them on the second press`
case reads. The Sortable list specimen disables the Up of a list's
first row, the Down of its last row, and, on the parcel board, the previous-list move of the first
list and the next-list move of the last, after every move, and hands focus to the row's grip when the
press that reached an edge held it, as the
`disables each sortable move that has nowhere to go and hands focus to its grip, in the lists and across the parcel board`
case reads. `holdButton` disables or enables a button after handing focus to an heir, `collectIdleCommands`
names the command buttons that have nowhere to move their row, and `syncCommands` applies both after
each `end.vn.drag` event, as the
`disables a button after handing focus to its heir, and moves nothing for a button that does not hold focus`,
`names the commands with nowhere to go at each end of a list and of a group, beside a list outside every group`,
and
`disables the idle commands, enables the rest, and hands focus to the row grip when a focused command goes idle`
cases read; see the [Reference proofs](../tests/app/browser/Reference.test.ts) and the
[helper proofs](../tests/app/browser/helpers.test.ts). The Drag engine still refuses a press at an
edge without a move; the page decides which buttons to disable, as the Board does for its own
cards.

After a refused acquisition, the Wake lock's polite output names one reason, chosen
in this order: the page isn't in a secure context; the browser has no screen lock, read from a
`NotSupportedError` exception or an undefined `navigator.wakeLock` property; the permissions
policy blocks the lock in a frame, where it reads that the app showing the page withholds it; the
same policy blocks it on the top-level page itself; the page was hidden when the request started;
otherwise a plain Screen lock refused. The page reads the policy from the `allowsFeature` method of
`document.featurePolicy` where the browser provides it, and treats a missing answer as unknown,
never as a refusal. A failed release reads Screen lock release failed. The detail list isn't a
live region; the switch names it through `aria-describedby`, and its `user-select-all` class makes
a selection inside it take the whole list for copying. It prints the error's name and message, the `location.protocol` value, the
`isSecureContext` value, whether `navigator.wakeLock` is undefined, whether `self` is `top`,
the policy answer or `unknown`, the visibility when the request started, the
`navigator.userAgent` value, and the screen-wake-lock permission state after the permission query
answers. The list stays empty until a refusal, and a later change event empties it.

After a failed copy, Copier temporarily makes the associated output an alert and names the
reason from the exception. A `NotAllowedError` reports denied clipboard access; a
`NotSupportedError` reports unavailable clipboard copying; another exception reports that the
text could not be copied. Each sentence directs the reader to select and copy the text instead.
A successful retry restores the authored role and reports `Copied`. The output prints no detail list.

The [browser journey](../tests/app/browser/integration.test.ts) clicks the copy button, reads the
live status, and pastes into a temporary textarea with Control+V to compare the clipboard with the
copied text; it also reorders the sortable list by pointer and keyboard, reads the Returns queue's
insertion line and drop tint in the success emphasis color, and drives the fullscreen
toggle through the shipped entry, reading the pressed state, platform host, and status on entry and exit.
Copier releases its result hooks on teardown. The
`names a missing screen lock and prints the deciding facts when the browser has no wake lock API`
case removes `Navigator.prototype.wakeLock`, and the
`reports a plain refusal and the denied permission when the browser denies the screen lock` case
denies the permission through the CDP `Browser.setPermission` command; each presses Keep screen on
by a real click and reads the reason and every detail line. The
`names a missing clipboard API in the copy status when the page also cancels the selection copy`
case removes `Navigator.prototype.clipboard`, cancels the page's `copy` event so that selection
copying fails too, presses Copy reference by a real click, and reads the reason.

Every specimen is interactive the way the same markup is on a page of your own. Fields take typing,
floating labels float, selects, checkboxes, radios, switches, `btn-check` toggles, and ranges
change, links and buttons show their hover, active, and focus states, scrolling frames scroll, and
text selects, with no script involved. The
`J7 fills, checks, picks, slides, follows, and submits specimen controls with no engine` case drives
those controls through the interface, and the
`J2 reaches the skip link, themes, navigation, and a specimen field by keyboard`
case reaches a specimen field by Tab; see the
[browser journeys](../tests/app/browser/integration.test.ts).

The `Showcase` entity guards the main region the way Bootstrap's documentation pages do: a click on
a link whose `href` is exactly `#` and the submission of a form do not navigate. Every specimen link
without a real destination carries `href="#"`, and the Contents links and the in-page anchors keep
their default. The entity adds both listeners when it starts and removes them when it is destroyed,
as the `keeps the page in place for a placeholder link and a specimen form, and follows an in-page anchor`
and `releases the main-region guard on destroy` cases pin; see the
[Showcase proofs](../tests/app/browser/Showcase.test.ts). A button whose `aria-controls` names a
toast shows that toast, because Bootstrap's data API has no route that shows a toast.

The page refuses what the markup refuses: a `disabled` button, the controls of a
`fieldset[disabled]`, and a link carrying `aria-disabled="true"`. The
`refuses disabled and aria-disabled controls and the fieldset-disabled form` case reads each one as
`Interactive target "NAME" is not visible and focus-reachable`.

### Engine states

The component sections carry Bootstrap's `data-bs-*` attributes, and the `app/browser/main.ts` entry
boots `createVeneer` over the whole document, so the alerts dismiss, the toggle buttons press, the
carousels slide, the collapses and accordions open, every dropdown opens and closes, the modal and
offcanvas triggers open real dialogs and panels, the tooltips and popovers show, the tabs, pills,
and list group tabs switch, and the toast buttons show their toasts. The
`J8 drives the engine through the component sections and opens nothing on arrival` case drives each
family through the interface and reads that no window-wide backdrop and no dialog exists on
arrival. Every id on the page is unique, and every `aria-controls`, `data-bs-target`, and
`data-bs-parent` reference resolves; see the [factory proofs](../tests/app/browser/factories.test.ts).

A specimen that shows a frozen engine state stays static: a dialog drawn open in flow, a panel drawn
open in its frame, the `showing`, `hiding`, and `collapsing` transition states, the slide
transition classes, and the positioned tooltips and popovers, `bs-tooltip-auto` and
`bs-popover-auto` included. Its controls carry no `data-bs-*` attribute, a frozen panel carries
`showing` rather than `show` because the engine opens every `.offcanvas.show` on load, and its
caption calls it a static preview and names the live example beside it, because the page never
shows its reader the word frozen: the
`speaks no harness word in a caption, a lead, or an accessible name of any section` case reads every
section's text and labels for it; see the [section proofs](../tests/app/browser/sections/integration.test.ts). The
`leaves every frozen-state specimen where it was drawn when the engine runs` case refuses the
Engine-set preview controls in the accessibility tree, clicks the visible static previews by their
geometry, and reads their states unchanged.

A popover or tooltip preview draws its trigger beside the panel to show the placement. That trigger
carries `tabindex="-1"` and `aria-hidden="true"`, the attributes Bootstrap's documentation writes for
a control that does nothing and for a mark that is decorative, so a preview adds no tab stop and no
repeated name, such as a row of buttons that all read Status. The panel stays in the accessibility tree, and the
live triggers in the section's first figure keep their names and their place in the tab order. The
`leaves the %s previews out of the tab order and the accessibility tree and keeps their live triggers`
case reads the Popovers and Tooltips snapshots and focus orders, against a preview trigger left
plain as its control; see the [reference proofs](../tests/app/browser/Reference.test.ts).

The State classes links and buttons and the Static dismissible alert's close preview carry
the same two attributes and retain their Bootstrap classes. Control-only lists, groups, and accordion
headings also carry `aria-hidden="true"`, so they add no empty structure to the tree. The
`AF hides static controls in %s from the tree and tab order` case reads those specimens beside a
plain control. The Command palette field is named Find an action, matching its prompt, while
the dialog keeps Actions; the `AF names the action field by its visible prompt and keeps the dialog named`
case reads both names. The Background matrix stages `bg-gradient` on `bg-primary`; the
`AF stages the gradient on a colored base in %s mode` case reads its gradient and base in both modes.

The State classes section opens with a table whose columns are Module, What it toggles, Shown
in, and What the engine adds. Its rows cover the Alert, Button, Carousel, Collapse, Dropdown, Modal,
Offcanvas, Popover, Scrollspy, Tab, Toast, and Tooltip modules and the backdrop and swipe utilities.
The section's lead names `modal-open` and `hide`, which the engine writes and no Bootstrap rule
styles. The `writes exactly the registry classes the engine fixture records, in both directions`
case pins the union of the table's class cells to the registry names that
`tests/fixtures/bootstrap/engine.json` records as written, with an appended and a dropped name as
controls, and the `names written classes no registry rule reacts to only in the engine lead` case
pins the lead.
The fixture cites one witness site per name, so the case pins the union and never a module's own
row; see the [constant proofs](../tests/app/browser/constants.test.ts).

The Scrollspy row names the Scrollspy section, the one section whose fragment holds a spied
region, as the
`gives the status marks to Status dots and the Scrollspy state to the section that spies, and keeps no selection scope`
case reads; see the [section proofs](../tests/app/browser/sections/integration.test.ts). That
section's List group figure spies a voyage log that `overflow-y-lg-auto svh-lg-25` bounds from `lg` with `data-bs-smooth-scroll`, and
`app/browser/Reference.ts` creates its spy with the `edges` option and writes each `activate`
link into the Marked stage output. Its Nav pills figure spies a second region with
`data-bs-root-margin` and `data-bs-threshold` from markup, because a spy marks one link per
section and so drives one navigation. Its Options and Events and state figures list the
attributes, `edges`, the event, and the class, and its Page contents figure is a static preview of
the Article page's sticky contents. The
`marks the voyage stage in view, holds the last stage at the region end, follows a stage link, and reports each mark`
case reads both regions. Below `lg` the regions take their natural height and the page scrolls, so
no scroll sits inside the page's scroll (Q14), the observer reads the viewport, and several
stages can sit in its band at once. The
`bounds both Scrollspy regions from lg and gives them their natural height below it, where the page scroll moves the voyage mark`
case reads each region's `overflow-y` and extent at 1280 and 390; see the
[reference proofs](../tests/app/browser/Reference.test.ts).

### JavaScript

The JavaScript section of the Getting started group documents the engine scope in two figures,
Scope and registry and Plugins and factories, then gathers one example of each plugin in four
top-level figures under the standard On this page strip. It has no scroll region, no scroll-spy
region, and no sticky navigation, and it uses the document's scroll. The Scope and registry figure
states `createVeneer`, the `VeneerRegistry`, the nested scope, and `destroy`. The Plugins and factories
figure states the plugin and factory routes, the boot selectors, the tooltip and popover
`{ boot: true }` opt-in, and the `VeneerHold` restoration. The `app/browser/main.ts` entry starts the `Showcase` entity, which owns its reference
Veneer scope on the mounted page element. A `pagehide` event whose `persisted` value is false
destroys the engine scope and the mount, and a page that the back/forward cache stores and
restores keeps both, as the `keeps the restored page interactive until a later departure` case
pins in the [browser journeys](../tests/app/browser/integration.test.ts) and the
`keeps the mount through a persisted pagehide and destroys it on a later departure` case pins in
the [Showcase proofs](../tests/app/browser/Showcase.test.ts).
The section's fragment, `app/browser/sections/live-components.html`, carries Bootstrap's markup and
`data-bs-*` attributes for a dismissible alert, a toggle button, a toast, tabs, a collapse, a modal
holding a dropdown and a tooltip, an offcanvas, a popover, and a carousel. The `Showcase` entity
shows the toast from the Show notification button and writes the dialog status sentence when the
dialog opens or closes.

The section owns no `OWNERSHIP` row, because each class it shows belongs to a static specimen, and
the section census reads every class it carries as a registry name or as the carousel's
`UNDECLARED_CLASS_NAMES.slide` marker, which the engine reads and no sheet rule declares. The
`boots the showcase and the engine, drives every plugin in the live components, and tears both down on page departure`
case drives each plugin through the section's controls by role and name, then reads every component
destroyed after the page departs and the controls unanswered; see the
[entry proof](../tests/app/browser/main.test.ts).

### Getting started sections

The Getting started group opens with Stylesheets and Environments, the CSS facts, and follows
JavaScript with Options, Events, and Commands, the engine contracts. Each section ends with a
Related line whose links name reference sections, as the
`captions every %s figure with its titled span and ends with a Related line of reference links`
case reads; see the [section proofs](../tests/app/browser/sections/integration.test.ts).

Stylesheets tables the three imports, `./bootstrap`, `./styles`, and `./styles/themes`, lists
the nine cascade layers in order, and shows an unclassed button whose rounded corners come from
the `elements` layer over Reboot's square corners in the `bootstrap` layer. The
`lists the layer order every loaded sheet declares and lets a later layer win over a more specific earlier rule`
case reads the listed order against the layer statement of each loaded sheet, and an id rule
adopted into the `bootstrap` layer still loses while the same rule outside every layer wins; see the
[reference proofs](../tests/app/browser/Reference.test.ts).

Environments is one wall of strips. Forced colors holds status dots, a disclosure, a tree, split
panes, a drop line, a file drop, and a progress bar; Reduced motion holds placeholders, spinners,
a collapse, and a carousel; Right to left holds a disclosure, a tree, pills, and pagination in a
`dir="rtl"` frame; and Touch and short screens holds a suggestion field. The
`mirrors the Environments disclosure marker, closed chevron, and link order inside the right-to-left frame`
case reads the frame against a left-to-right copy, and the
`adapts the Environments wall to reduced motion, forced colors, a touch pointer, and a short viewport`
journey stages each medium, reads the system colors, the stilled animations, and the touch padding,
and keeps the suggestion list inside a 480 px viewport.

Options proves the merge order on four menus: defaults, a `data-bs-config` JSON object, a
`data-bs-auto-close` attribute over it, and script options over that markup, each changing whether
an item press or an outside press closes the menu. An index lists the option attributes each
component reads. The
`closes each Options menu by the source that set its behavior last, the script over the markup it shares`
case and the `walks the option merge order through the four Options menus` journey read the four
outcomes.

Events renders one table row for every published wire event from `EVENT_ROWS` in
`app/browser/constants.ts`, with its hook, detail, and whether `preventDefault` stops the change.
A live log lists the events a dialog, a menu, and a tab dispatch, and a switch cancels every show
event. A locked dialog reports its refused close through the `prevent` hook. The
`generates one Events row for every published wire event and cancels a show while the switch is on`
case reads the table against every map the browser entry exports, the
`reports the refused close of the locked Events dialog through its prevent hook` case reads the
hook, and the `logs the dialog, menu, and tab events in dispatch order and marks a canceled show`
journey reads the log in order.

Commands tables every invoker command with the plugin that honors it, its target, and what a
missing target does. A copy button with its target copies, and a copy button that names no element
does nothing. The
`copies through a command with its target, runs nothing for a command whose target is missing, and lists every routed command`
case and the `copies through a command with its target and runs nothing for one whose target is missing`
journey read both; the refused button is the one `commandfor` reference on the page that resolves
to nothing, as the `carries only registry, engine marker, and icon class tokens, no style attribute, and unique ids`
case admits by its figure.

### Variants

The `configs/app/vite.journey.config.ts` file declares the `light-1280` and `dark-1280` variants at
1280 by 800 px and the `light-390` and `dark-390` variants at 390 by 844 px. Each variant is a
Vitest project named `journey:VARIANT`, where `VARIANT` is the variant name, that runs the browser journeys in headless Chromium at the
variant's viewport, and each journey selects the variant's color mode through the Color mode
buttons. The projects share one execution group, so they run concurrently. The journey config
provides every declared variant to each project.

The first hyphen-separated segment of a variant name is its color mode, `light` or `dark`; the
browser journeys throw for a name whose first segment names neither. Build the package before any journey
run, as the earlier fence shows, because the `Showcase` entity that the journeys mount imports the
built Bootstrap sheet.

No variant declares a theme pack. A case that reads One Half reads Bootstrap's look first, presses
One Half in the banner's Theme group, and reads the pack under the variant's color mode; after each
case the journeys remove the `veneer.workbench.pack` key, so the next case opens under Bootstrap's
look. Each variant therefore reads both looks in its own color mode.

### Journey families

The browser journeys group their cases into families, and each passing case adds its family to
a proven set. The `places every registered state and writes the variant artifact` case, the
portfolio case, requires that set to equal the declared families, as the following table states;
see the [browser journeys](../tests/app/browser/integration.test.ts):

| Family     | Cases                                                                                                                                                         | What the family proves                                                                                                 | Declared when                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Journey    | The J1, J2, J3, J6, J7, and J8 cases, the Contents and Go to journeys, and one journey per example and page                                                   | A person reaches, reads, and operates the page by role, name, and key                                                  | Always                                         |
| Transport  | The Board, Settings, and Records workflow, the Settings transport cases, and the page continuity proof                                                        | Session state survives destination changes; device preferences follow real transaction receipts, refusal, and recovery | Always                                         |
| Refusal    | `refuses disabled and aria-disabled controls and the fieldset-disabled form` and `leaves every frozen-state specimen where it was drawn when the engine runs` | Disabled controls, frozen specimens, and each page's refused input                                                     | Always                                         |
| Matrix     | The matrix case, the One Half case, and one case per page                                                                                                     | The variant resolves its color mode, values, census, and contrast under Bootstrap's look and under One Half            | The journey config declares 2 or more variants |
| Statechart | `drives the $family header table through the header buttons` and `drives the $family table through its controls with motion=$motion`                          | Every row of a transition table passes through the interface                                                           | Always                                         |
| Capture    | `places every registered state and writes the variant artifact`                                                                                               | Every capture state writes its file                                                                                    | The `CAPTURE` environment variable is `1`      |

In a statechart case title, Vitest replaces the `$family` placeholder with each table's family name, so the
`modal` table's case is `drives the modal table through its controls with motion=false`. Because each project reads
every declared variant, a `--project` run of one variant still declares the Matrix family. The
later Capture portfolio subsection states what the `CAPTURE` environment variable writes.

The `J1 arrives on the showcase and reads its header, state, and contents` case reads the Overview
opening with its plates' derived facts and no animation, the body holding focus after the fresh
load, an Overview document title, the pressed states of Light, Dark, and One Half, the banner's one
row at 390 px, and the Showcase state sentence, and after a page change it reads the arrival
clearance. It places `arrival`, `overview-stack`, and `page-footer` before opening Contents, then
places `contents-panel` and asserts that it holds one rendered navigation. The J2 case tabs to Skip to content, places
`visually-hidden-skip-focused` with the skip link in view, and then activates the link. It reaches
Light, Dark, and One Half, opens Contents at narrow width or follows Reference at wide width,
searches for Form controls, tabs to the Contents Tree's one row stop, the Forms group, moves to Form
controls with ArrowDown, follows it with Enter, and tabs to its Email address field. J3 visits every declared reference
destination, reads its focused heading, checks its visible scroll hints, follows the section's first
strip link, and places its section capture. It places `reference-composition` on the Reference index. The J6
case reads page text and refuses the `undefined`, `NaN`, `null`, and `[object ` tokens in it. The
rail journey places `contents-current` on Buttons at 1280 and 390 px. The Contents journey types
`panes`, reads the count sentence, presses Enter to the first match at 390 px, and places
`contents-filtered` and `contents-first-focused`. The Go to journey opens the palette with
Control+K at 1280 px in both looks, types `sortable`, moves with ArrowDown, and presses Enter, then
reads the Sortable list heading focused and its hash set, the Recent group on the next open, and the
shortcut refused while the Contents drawer is open at 390 px. The section lead and the Color mode,
Interaction, and Engine states subsections cover the other journeys and both refusal cases.

Each page has one journey in the Journey family with its Refusal twin, Matrix rows in all four
variants, Statechart rows from the page's transitions, and a continuity proof: page state survives
route changes, a reload resets it, and the color mode and the pack persist through real storage.
Each page journey places its captures after the assertion that proves their condition, and the
Sign in journey uses Fill and never captures a revealed password. The
`reads, archives, undoes, filters, and composes Mail through its visible controls` case is the Mail
journey, and the `reads $title text, state marks, controls, and autocomplete in both looks` case
reads each page's text and state marks at their bars, its reached controls, and its autocomplete
census under Bootstrap's look and under One Half.

The `arrives through native descendant entry with native body focus and closed component ownership`
case loads the Overview heading and closed modal or editor fragments. It preserves the requested
fragment, marks the owning destination, leaves focus on the body with the owner's heading below the
banner, and leaves the closed component unopened; see the
[browser journeys](../tests/app/browser/integration.test.ts).

The workflow journey moves a Board card into the empty Complete column, refuses invalid Settings,
saves and reloads device preferences across a new app lifetime, reviews selected Records across
pages, reads each selected row's status before and after Undo, and recovers from filtered-empty.
It registers Board, saved and invalid Settings, and cleared and filtered-empty Records capture
states. Settings transport journeys use real IndexedDB transaction blockers,
a competing connection, an incompatible store key path, and malformed stored data. Visible
Cancel, Reload, Retry, and Reset actions place the declared pending, canceled, conflict, reloaded,
error, retried, recovery, and recovered Settings captures; no storage operation is mocked.
Continuity cases retain keyed Board edits, reversible navigation search, Records details and manager
state, and a pending Settings receipt that completes offscreen without acknowledging newer edits or
taking focus. The `keeps mounted reference controls, cells, and a live overlay isolated from app styling`
case compares a mounted reference field, an outline button, a table cell, and a live tooltip with
their counterparts under the published sheets alone in an isolated document, through
`readReferenceIsolation`, and reads no difference in inherited paint or intrinsic geometry. These
declarations require the coordinated journey and capture runs before rendered acceptance.

The
`Files marks its window under a dragged file, chooses local attachments through the native pointer picker, and resizes the workspace`
case first carries a file from outside the page over the empty window through the browser
protocol's external drag, reads the dashed outline and the tint, places files-over, and moves the
drag out of the page without a drop. It then observes chooser activation through the
`chooseAccessible` operation of `@orkestrel/test/browser`, inspects metadata, refuses a file, resizes with arrows, Home, End, and
visible buttons, and collapses/restores through both buttons and Enter. It places files-empty,
files-over, files-selected, files-rejected, files-collapsed, files-restored, and files-full across
the declared color-mode and viewport variants. The
`Files uses the native keyboard chooser, retains its session across navigation, and releases it on destruction`
case activates the chooser with forward Tab and Enter, removes and reselects the same file,
enforces the held-list veto, resets, and proves final teardown. The
`Files keeps long names and native controls readable at 320` cases record light/dark narrow
geometry, focus order, and files-reading captures. Source handler fixtures separately establish
drop/picker parity and atomic mixed-batch refusal. The journey's protocol drag enters through the
browser's drag input, the path a desktop drag takes into the page; neither it nor the fixtures are
the operating-system gesture itself.

`configs/commands.ts` registers `chooseFiles` from `@orkestrel/test/server` through scaffold's
commands hook, and every browser and journey project reads it from there. `@orkestrel/test` comes
from the registry install, so these journeys prove the published package's Chromium integration.
Operating-system drag, dialog navigation, physical Cancel, real-device touch, and other browser
engines remain unverified.

The Matrix family reads the declared viewport, theme tokens, body background, complete mounted
class census, and resolved contrast over the contrast population the Color mode and theme
subsection names, with its exclusions. Its at-rest markup checks admit no `style` attribute but
Splitter's `--vn-splitter-size` on the Files host, and use planted inline paint and body style
elements as controls. The
`reads the One Half pack on the remaining destinations under its declared variant and returns to Bootstrap`
case presses One Half, reads the root token and the body against the derived pack, visits Overview,
Buttons, Tables, Checks and radios, Validation, Navs and tabs, List group, Board, Dispatch, and
Settings at 4.5:1, places each `one-half-*` capture, and presses One Half again to read Bootstrap's
look restored. Destination traversal establishes reachability separately from the retained
population's census. Refusal and Statechart families retain their disabled, frozen, accepted, and
refused outcomes.

When the portfolio case runs and its placement checks pass, it writes the
`tmp/journey/VARIANT.txt` file, with or without the `CAPTURE=1` setting. The file holds the accessible tree of the whole screen, the focus
order of the banner, the matrix case's resolved values, the journal of journey steps and the
page's console output and uncaught errors, and the names of the captures the run wrote.

### Statecharts

A statechart row names a transition, its `from` state, its event, and its `to` state, and drives
it through an arrange, an act, and an assert phase, in that order. The `createHarness` function of
the `@orkestrel/test/browser` entry renders a table on the page, runs every row even past a
failing one, and renders where each row left the entity. Both statechart cases require the harness
to read the `idle` status with every row counted before the run, and the `passed` status with no
failed row after it.
When a row fails, the case reports the sentence the harness announces for it, which starts with
the row's name.

The `drives the $family header table through the header buttons` case drives the `theme` and `pack`
tables. The `theme` table presses the Color mode buttons and reads the pressed pair, the
`Showcase state` sentence, and the body background. The rows that press the button already selected
leave the state unchanged. The `pack` table's four rows take Bootstrap's look to One Half, One Half
back to Bootstrap's look, One Half through Dark, and Bootstrap's look through Dark, and each reads
the pressed state, the root's `data-vn-theme`, the status sentence, and the body.

Each `drives the $family table through its controls with motion=$motion` case drives one table that the
`COMPONENT_TABLES` constant lists, as the following table states:

| Family                                                     | Specimens                                                                                                                                    | Events                                                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `button`                                                   | The Email updates and Desktop alerts buttons in the Buttons section, and Toggle selection in JavaScript                                      | Click, `{Enter}`, Space, and `{Escape}`                                                        |
| `alert`                                                    | The Close button in the Alerts section, and Dismiss notice in JavaScript                                                                     | Click, `{Enter}`, Space, and `{Escape}`                                                        |
| `tooltip`                                                  | The Hint above, Hint to the right, Hint below, and Hint to the left buttons in the Tooltips section, and Show hint inside the Dialog example | Hover, focus, leave, blur, `{Escape}`, and click                                               |
| `popover`                                                  | The Customs status, Delivery status, and Billing status buttons in the Popovers section, and More context in JavaScript                      | Click, `{Enter}`, Space, and `{Escape}`                                                        |
| `tab`                                                      | The tabs in the Navs and tabs and List group sections, and the tabs in JavaScript                                                            | Click, the arrow keys, `{Home}`, `{End}`, and `{Escape}`                                       |
| `dropdown`                                                 | The menus in the Dropdowns section, the Notebooks menu in the Navbar section, and the Example menu inside the Dialog example                 | Click, `{Enter}`, `{ArrowDown}`, `{ArrowUp}`, `{Escape}`, an outside click, and each menu item |
| `collapse`                                                 | The Depot hours, Delivery details, and Order filters buttons in the Collapse section, and Expand details in JavaScript                       | Click, `{Enter}`, Space, `{Escape}`, and `{Enter}{Enter}`                                      |
| `accordion`                                                | The headers of both accordions in the Accordion section                                                                                      | Click, `{Enter}`, Space, `{Escape}`, and `{Enter}{Enter}`                                      |
| `toast`                                                    | The toasts in the Toasts section, and the notification in JavaScript                                                                         | Show and dismiss actions by click, `{Enter}`, or Space, and `{Escape}`                         |
| `carousel`                                                 | The Next route, Next photo, and Next sketch carousels in the Carousel section, and Next slide in JavaScript                                  | The previous and next controls, the indicators, `{ArrowLeft}`, `{ArrowRight}`, and `{Escape}`  |
| `offcanvas`                                                | The start, end, top, and bottom panels in the Offcanvas section, and Open side panel in JavaScript                                           | Open, the close control, `{Escape}`, a backdrop click, and Tab                                 |
| `modal`                                                    | The archive, static, centered, and scrollable dialogs in the Modal section, and Open dialog in JavaScript                                    | Open, each dismiss control, `{Escape}`, a backdrop click, and Tab                              |
| `navbar-390` and `navbar-1280`                             | The togglers of the Field notes, Harborline, and Expands from `sm` to `xxl` navigation in the Navbar section                                 | Click and `{Escape}`, and for Field notes `{Enter}`, Space, and `{Enter}{Enter}`               |
| `responsive-offcanvas-390` and `responsive-offcanvas-1280` | The `sm` to `xxl` drawer openers in the Offcanvas section                                                                                    | Open, the close control, `{Escape}` while hidden, and Tab                                      |

A state is what the table's reader reports: the announced `pressed`, `expanded`, `selected`, or
`described` state for the `button`, `dropdown`, `collapse`, `accordion`, `navbar`, `tab`,
`tooltip`, and `popover` tables; a rendered element with the dialog role for the `modal`,
`offcanvas`, and `responsive-offcanvas` tables; a rendered box or sentence for the `toast` and
`alert` tables; and the `active` class of the slide or link for the `carousel` and `scrollspy`
tables. An event is an input a person makes, such as a click, a key like `{Enter}` or `{Escape}`,
a hover, or an overlay action like `open:click` or `escape:hidden`.

In the `button` table, the act phase records no event. In the `scrollspy` tables, it requires an
`activate.bs.scrollspy` event when the active link changes and none on `{Escape}`, and compares no
order. In every other table, it records the Bootstrap lifecycle events the component dispatches
and compares their order with the expected order. The `collapse`, `accordion`, and `navbar` tables
listen only for the events a row expects, so their refusal rows prove the refusal through the
assert phase alone. The assert phase waits for the state within the `COMPONENT_WAIT` budget of
5000 ms.

A row whose `from` state equals its `to` state leaves the state unchanged. A refusal is such a row
whose input the component declines, such as `{Escape}` on a hidden overlay: its act phase records
no event, or only the `hidePrevented` event, for `{Escape}` on a dialog whose `data-bs-keyboard`
attribute is `false` and for a backdrop click on a dialog whose `data-bs-backdrop` attribute is
`static`, and its assert phase reads the state
unchanged. Unchanged rows that refuse nothing include a toast shown again, which records the `show`
and `shown` events, a `tab:shown` row, which reads focus kept inside the dialog, and an arrow row on
an open menu, which reads focus on a menu option.

The rows of a component table share one mount and one scope, which the `startJourneyVeneer`
function boots in place of the `app/browser/main.ts` entry, with the same plugin list that entry
passes: the Bootstrap collection and the tooltip and popover plugins with `boot: true`. The `sequenceComponentScenarios`
function orders the rows of every table except the `tooltip` and `toast` tables so that a row
starts, where it can, in the state the preceding row on the same specimen left, and each row's
arrange phase drives its specimen to the row's `from` state. When a row fails, read the row before
it too, because both rows act on one mount. The table remounts the page only when an alert row, or
a toast row without an opener, finds its specimen sentence gone, as the
`reuses one engine mount and restores a dismissed specimen before the next row` case pins; see the
[setup proofs](../tests/setupBrowser.test.ts). The following Variant placement subsection places
each table.

### Variant placement

A case runs in every variant unless the `JOURNEY_PLACEMENTS` or `COMPONENT_TABLES` constant places
it, as the following table states; see the [journey setup](../tests/setupBrowser.ts). The `theme`
and `pack` header tables run in `light-390`. Logged `variant` fields and resolved-value row prefixes name the reading; the `host` field names the project:

| Variant      | Header tables      | Component tables                                                                         | Shared cases                                                                                               |
| ------------ | ------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `light-1280` | None               | `alert`, `popover`, `carousel`, and `modal`                                              | None                                                                                                       |
| `dark-1280`  | None               | `button`, `tab`, `dropdown`, `offcanvas`, `navbar-1280`, and `responsive-offcanvas-1280` | J7, J8, the frozen-state case, the Returns queue case, the control reach case, and the disabled route case |
| `light-390`  | `theme` and `pack` | `accordion`                                                                              | J7, J8, the frozen-state case, the Returns queue case, the control reach case, and the disabled route case |
| `dark-390`   | None               | `tooltip`, `collapse`, `toast`, `navbar-390`, and `responsive-offcanvas-390`             | None                                                                                                       |

The `theme` and `pack` rows set their state from a fresh mount and read no width, so one variant
runs them.
The shared cases run a single time at each width, in opposite color modes. The
`paints the returns queue's insertion line in its drag-success class` case reads the line in the
color mode its variant sets, so the pair reads both modes. The `touch` entry of the
`JOURNEY_PLACEMENTS` constant runs the `moves a parcel across the board by touch at phone width`
case in `light-390` alone; that case sets its own 384 × 854 viewport and reads no color mode. The
`reaches every rendered enabled control through its native Tab and pointer routes in %s` cases
check control reach separately for each destination. The
`keeps every shipped disabled engine route unchanged after activation` case is the disabled route
case. The component tables read no color mode and spread over the variants to balance run
time. The `offcanvas` table runs at 1280 px because its 400 px start panel covers a 390 px viewport
and leaves no backdrop point; the `modal` table runs at 1280 px to balance run time. The `navbar`
and `responsive-offcanvas` tables keep only the rows whose specimen renders at their width, because
a responsive navbar toggler or drawer opener renders only below its breakpoint; the Field notes
navbar carries no `navbar-expand` class, so its toggler renders at both widths. At 1280 px, the
`navbar-1280` table keeps the click rows and the `Field notes hidden through {Escape}` row, and the
`responsive-offcanvas-1280` table drops the `tab:shown` rows. The 390 px tables carry every event,
so the 1280 px tables keep only the rows that prove the control is available there, as the
`keeps wide navbar and drawer availability with an unchanged row in each table` case pins; see the
[setup proofs](../tests/setupBrowser.test.ts).

The JavaScript section carries no scroll-spy region and no sticky navigation, so no `scrollspy`
component table drives it.

When you rename or add a variant, update every `JOURNEY_PLACEMENTS` entry and every
`COMPONENT_TABLES` row that names it, because a placement under an undeclared name runs in no
variant and no case refuses it.

### Reduced motion

The `motion` argument of the `buildJourney` function in the journey setup declares each case's
motion preference; no project setting declares one. With the `false` value, the function stages the
`prefers-reduced-motion: reduce` media feature through the `stageMedia` function of the
`@orkestrel/test/browser` entry. With the `true` value, it requires default motion and throws the
`Default-motion journey found reduced motion` error when reduced motion matches, as the
`refuses default motion while a reduced stage holds` case pins. Under reduced motion, the Depot
hours collapse panel runs no CSS transition, and under default motion it runs one, as the
`declares motion %s before mounting the engine page` case reads; see the
[setup proofs](../tests/setupBrowser.test.ts). After each case, the journeys release a staged
preference. The following table states each case's motion:

| Motion      | Cases                                                                                                                 |
| ----------- | --------------------------------------------------------------------------------------------------------------------- |
| Reduced     | J2, J6, J7, both refusal cases, every header table, and the portfolio case; J1 and J3 without the `CAPTURE=1` setting |
| Default     | The matrix case, every component table, and J1 and J3 under the `CAPTURE=1` setting                                   |
| Per variant | J8: default in the `light-390` variant and reduced in the `dark-1280` variant, as the case reads                      |

In every run, the J3 case requires each clicked section's heading to land in the upper quarter of
the viewport within 5000 ms. Without the `CAPTURE=1` setting, the J3 case also reads each heading
after the first at or below the upper quarter before its click and records the minimum margin. It
then releases the staged preference before the last section and reads the `scroll-behavior: smooth` declaration on the root element, which Bootstrap's sheet sets only under the
`prefers-reduced-motion: no-preference` media feature. A component table that remounts the page
keeps the preference in force.

### Capture portfolio

With the `CAPTURE` environment variable set to `1`, the journeys write one PNG capture per state
and variant into the `tmp/captures/states` directory, named `STATE--VARIANT.png`, where `STATE` is
the state name. Without that setting, the journeys write no PNG capture. Each state is placed
immediately after the assertion that proves its condition, and each family frames one way at
every declared width:

- A page family frames the whole page in its ordinary states: the Board, Settings, Records, Prices,
  Files, and Workspace examples and the Dispatch, Mail, Accounts, Launch, and Sign in pages. A state that
  shows an open drawer, dialog, or palette frames the viewport at the journey's scroll position.
  The `dispatch-menu` and `mail-reader` states frame the viewport below 992 px, where their
  drawers open, and the whole page from 992 px, where Views and the reader are inline panes.
- The Article states frame the viewport a person has, because the Scrollspy mark reads that
  viewport.
- A reference section and the Overview plates and
  footer frame their own element. A whole-page capture in the reference area from 992 px is a
  section capture, because the viewport-high rail lets no whole-page frame settle there.
- At 320 px, the separate Files reading capture frames its screen.

Every capturing placement first settles the page: it parks the real pointer outside the page, waits
out every transition, and holds each endless animation, such as a spinner, at its first frame, so
no frame pictures a hover fill, an in-between fill, or an animation phase that differs by variant.
A placement that holds a pointer drag in flight, such as `sortable-list-dragging`, leaves the
pointer where the journey holds it. The protocol file drag behind `files-over` is no pointer drag,
so its placement parks the pointer and the drag holds through it. The placement also logs
`describeScrollRegions` of the framed subtree into the journey's output, which reads each scroll
region's offsets beside the largest offset it reaches, because the capture browser hides scrollbars
and no image shows that a pane scrolls. A whole-page frame shows each scroll region at its origin,
except the region that holds focus, and puts every offset back after the shot; a crop rounds a
fractional box down to whole pixels so it holds no row of the next element. The `settles a capture by parking the pointer, waiting out transitions, and holding endless animations at their first frame, beside the page left unsettled`
and
`shows each scroll region at its origin for a whole-page frame except the one holding focus, restores every offset, and logs the regions, beside element, viewport, and uncaptured placements`
cases read these; see the [setup proofs](../tests/setupBrowser.test.ts). Each page journey also
records its accessible tree and focus order through `describePage`, so the
per-variant artifact holds a tree for Dispatch, Mail, Accounts, Launch, Sign in, and Article.

Contents states frame the viewport, including the rail at desktop and the drawer on a phone.
The `AF frames every open modal, drawer, and palette placement through the viewport` case guards
these placements. The `AF2 retires the duplicate Contents index capture while keeping the navigation assertion`
case keeps one Contents state, and `AF2 frames %s as a viewport below lg and a whole page from lg`
guards the Dispatch and Mail width branches. The `reveals the reference skip link by keyboard and records its focused state`
journey Tabs to Skip to the shipment list, records its tree and focus, and places
`visually-hidden-specimen-focused` as a reference section capture. The global skip link keeps
its separate `visually-hidden-skip-focused` state.
Capture staging holds every rendered
`vh-100` and `svh-KEY` frame at its height in the declared viewport, the Files frame, the Mail,
Dispatch, and Workspace windows, the Accounts table region, and the Sizing specimens among them,
then restores it, as the
`holds every rendered vh-100 and svh frame at its measured height through a capture viewport change and restores each style attribute, beside an unheld inline control`
case reads; see the [setup proofs](../tests/setupBrowser.test.ts).
A frame inside a clipping scroller opens that scroller for the shot, and its element then paints
the opaque surface it sits on and rises above the content that follows it, so the footer cannot
show through the Contents index; the
`paints the framed element with the surface behind it while its clipping ancestor opens, beside an unclipped control`
case reads the shot's pixels. A whole-page frame starts at the page top at the document's
height, as the
`frames a whole page from its top at the document height and leaves no frame behind, beside an uncaptured control`
case reads, and a placement that rejects restores every borrowed style.
The four Article states frame the viewport a person has: a transparent box fixed over the
viewport, so the capture stages no taller pane and the page keeps its scroll. A whole-page frame
restages a viewport as tall as the page at the page top, where the Scrollspy band rereads and the
contents mark only the first section. The page keeps no spacer after the last section, because the
Scrollspy `edges` option marks Lessons at the page end; `article-end` frames that viewport after
the End key, and the journey records the scroll position and document height beside it. The
viewport frames show the contents mark: Intake on arrival, Handover after following its link,
Timeline after a copy, and Lessons at the page end. The
`frames the viewport a person has at the scroll the page keeps and leaves no frame behind, beside a whole-page frame and an uncaptured control`
and
`stages no taller viewport and keeps the scroll for a viewport frame, beside the whole-page frame that restages both`
cases read the frame and the staging; see the [setup proofs](../tests/setupBrowser.test.ts).
Each entry arrival frames what its entry names: the Overview region, the Overlays figure that
holds the closed modal's opener, or the viewport the closed editor entry lands in; the names
`overview-entry`, `modal-entry-closed`, and `editor-entry-closed` say that the modal and the
editor are closed.
Screen section captures also reserve scroll clearance below the sticky banner so their headings
remain visible; that temporary margin is restored after capture.
Whole-page captures remain where they settle. The following table lists the states and the
journey that places each:

| State                                                                                                                                                                                                                                                                 | Element captured                                                                                                                                                                                                                | Placed by                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `arrival`, `overview-stack`, and `page-footer`                                                                                                                                                                                                                        | The complete Overview screen before Contents opens, the How this page is built plates, and the `contentinfo` footer                                                                                                             | J1                          |
| `overview-entry`, `modal-entry-closed`, and `editor-entry-closed`                                                                                                                                                                                                     | The Overview region at its heading, the Overlays figure that holds the closed modal's opener, and the viewport the closed editor entry lands in, with focus on the body                                                         | Descendant arrival          |
| `contents-panel`                                                                                                                                                                                                                                                      | The open Contents panel, the drawer under `lg` and the rail from `lg`, and its rendered navigation                                                                                                                              | J1                          |
| `contents-current`                                                                                                                                                                                                                                                    | Buttons with its current Contents link as the solid active pill, at 1280 and 390 px                                                                                                                                             | Rail journey                |
| `contents-filtered`, `contents-empty`, and `contents-first-focused`                                                                                                                                                                                                   | The navigation filtered by `Form controls`, where Form controls is the one match, the no-results sentence, and the first match focused after Enter at 390 px only                                                               | Contents journey            |
| `go-to-open`, `go-to-filtered`, `go-to-empty`, and `go-to-recent`                                                                                                                                                                                                     | The Go to palette on a blank query, filtered with painted matches, with no match, and with its Recent group                                                                                                                     | Go to journey               |
| Each section id, such as `containers`                                                                                                                                                                                                                                 | The section region                                                                                                                                                                                                              | J3                          |
| `reference-anchor`                                                                                                                                                                                                                                                    | Buttons after its Outline variants strip link                                                                                                                                                                                   | J3                          |
| `reference-composition`                                                                                                                                                                                                                                               | The complete Reference index screen                                                                                                                                                                                             | J3                          |
| `form-controls-screen`                                                                                                                                                                                                                                                | The edited Form controls section                                                                                                                                                                                                | J3                          |
| `overlay-screen`                                                                                                                                                                                                                                                      | The Tooltips section with a live tooltip                                                                                                                                                                                        | Style isolation             |
| `autocomplete-open` and `autocomplete-folded`                                                                                                                                                                                                                         | The Autocomplete specimen's suggestions open, and narrowed by a folded spelling                                                                                                                                                 | Autocomplete journey        |
| `combobox-open`                                                                                                                                                                                                                                                       | The Combobox specimen's list open under its field for a typed prefix                                                                                                                                                            | Autocomplete journey        |
| `remote-loading`, `remote-aborted`, `remote-results`, and `remote-empty`                                                                                                                                                                                              | The delayed directory's loading row, canceled query, replacement suggestions, and empty response                                                                                                                                | Remote suggestions journey  |
| `command-palette-open`                                                                                                                                                                                                                                                | The open Actions dialog in the Command palette specimen                                                                                                                                                                         | Autocomplete journey        |
| `board`, `board-screen`, and `board-runs-open`                                                                                                                                                                                                                        | Board detail after two moves, the complete task screen as it arrives, and its open What runs here disclosure                                                                                                                    | Workflow and Board journeys |
| `board-selection` and `board-group-moved`                                                                                                                                                                                                                             | Board with a selection in one stage and after the group moves                                                                                                                                                                   | Board journeys              |
| `card-editor-screen`                                                                                                                                                                                                                                                  | The viewport with the card editor open                                                                                                                                                                                          | Board continuity            |
| `settings-screen`                                                                                                                                                                                                                                                     | The complete Settings screen after a save                                                                                                                                                                                       | Workflow                    |
| `settings-invalid`                                                                                                                                                                                                                                                    | Settings with refused input and associated validation feedback                                                                                                                                                                  | Workflow                    |
| `settings-pending`, `settings-canceled`, `settings-conflict`, `settings-reloaded`, `settings-error`, `settings-retried`, `settings-recovery`, and `settings-recovered`                                                                                                | Settings transaction and explicit recovery details                                                                                                                                                                              | Settings transport          |
| `records-screen`                                                                                                                                                                                                                                                      | The complete Records screen                                                                                                                                                                                                     | Workflow                    |
| `records-empty`                                                                                                                                                                                                                                                       | Records with no matching rows and reachable filter recovery                                                                                                                                                                     | Workflow                    |
| `records-selected`, `records-reviewed`, and `records-undo`                                                                                                                                                                                                            | Complete Records screens before review, after review, and after Undo                                                                                                                                                            | Workflow                    |
| `records-details`                                                                                                                                                                                                                                                     | The complete screen with retained record details                                                                                                                                                                                | Records continuity          |
| `prices-screen`                                                                                                                                                                                                                                                       | The complete Prices screen as it arrives, clean                                                                                                                                                                                 | Prices journey              |
| `prices-editing` and `prices-unsaved`                                                                                                                                                                                                                                 | A Price cell focused by keyboard after typing, with its row's Unsaved badge, and the screen with edits in three products across two pages and the out-of-view sentence                                                          | Prices journey              |
| `prices-invalid` and `prices-duplicate`                                                                                                                                                                                                                               | A refused Save with two cells flagged and focus on the first, and the duplicate-name refusal on its cell                                                                                                                        | Prices journey              |
| `prices-discard`, `prices-saved`, and `prices-empty`                                                                                                                                                                                                                  | Discard armed with its consequence in the status, the screen after Save sorted by Price, and a search with no match while one edit is held                                                                                      | Prices journey              |
| `files-empty`, `files-over`, `files-selected`, `files-rejected`, `files-full`, `files-collapsed`, and `files-restored`                                                                                                                                                | The Files window empty, under a file dragged in from outside the page, with a selection, after a refusal, at the held-list cap, collapsed, and restored                                                                         | Files journeys              |
| `workspace-clean`, `workspace-dirty`, `workspace-saved`, `workspace-search-match`, `workspace-search-empty`, `workspace-expanded`, `workspace-long-name`, `workspace-rename-collision`, `workspace-remove-confirmation`, `workspace-empty`, and `workspace-recovered` | The Workspace window through its draft, search, expanded editor, long name, naming, armed Remove with its consequence in the status, and empty-session states; the empty session frames before the Tab that moves focus on      | Workspace journeys          |
| `workspace-failed`                                                                                                                                                                                                                                                    | The Workspace window after another writer replaced the saved text during Save, with the draft kept and Save offered again                                                                                                       | Workspace transport         |
| `dispatch-screen`, `dispatch-shipments`, `dispatch-menu`, and `dispatch-undo`                                                                                                                                                                                         | Dispatch on arrival, the Shipments pane with a saved view and a selection, Views as a drawer below `lg` and a rail from `lg`, and a delivery toast with Undo                                                                    | Dispatch journey            |
| `mail-screen`, `mail-reader`, `mail-archived`, `mail-empty`, `mail-compose-invalid`, and `mail-compose-suggestions`                                                                                                                                                   | Mail on arrival, an open message, an archive toast with Undo, a search with no match, a refused Compose, and the To suggestions by keyboard at 1280 px and by touch at 390 px                                                   | Mail journey                |
| `accounts-screen`, `accounts-detail`, `accounts-editor-invalid`, and `accounts-saved`                                                                                                                                                                                 | Accounts on arrival, the detail drawer, a refused editor, and a saved account                                                                                                                                                   | Accounts journey            |
| `launch-screen`, `launch-annual`, and `launch-contact-sent`                                                                                                                                                                                                           | Launch on arrival, annual prices, and the Contact sales thanks                                                                                                                                                                  | Launch journey              |
| `sign-in-screen`, `sign-in-invalid`, `sign-in-refused`, `sign-in-accepted`, and `sign-in-created`                                                                                                                                                                     | Sign in on arrival, refused fields, a refused check, the welcome, and a created account, never with a revealed password                                                                                                         | Sign in journey             |
| `article-screen`, `article-handover`, `article-copied`, and `article-end`                                                                                                                                                                                             | The Article on arrival with Intake marked from `lg`, after following Handover with its entry marked from `lg`, after a copy, with Copied shown and Timeline marked from `lg`, and at the page end with Lessons marked from `lg` | Article journey             |
| `overlay-focus-menus`, `overlay-focus-popover`, and `overlay-focus-trap`                                                                                                                                                                                              | The Focus management returning menu with focus back on its toggle, its popover held open by keyboard focus, and the viewport with the trapping dialog open and focus kept inside it after five Tab presses                      | RF1 journey                 |
| `dropdowns-options`, `offcanvas-options`, `carousel-options`, and `modal-options`                                                                                                                                                                                     | The Dropdowns figure with the pinned menu open, the viewport with the static Offcanvas panel open, the Carousel figure stopped on its last stage, and the viewport with the Modal open and focus left on its opener             | RF1 journey                 |
| `tooltips-options` and `popovers-options`                                                                                                                                                                                                                             | The Tooltips and Popovers sections each with the HTML content overlay open                                                                                                                                                      | RF1 journey                 |
| `navs-tabs-current`, `pagination-current`, `navbar-current`, and `list-group-current`                                                                                                                                                                                 | The Navs and tabs, Pagination, Navbar, and List group figures, each with its current item in Bootstrap's solid active paint                                                                                                     | RF1 journey                 |
| `focus-ring-focused`                                                                                                                                                                                                                                                  | The Focus ring section with the first link focused by Tab                                                                                                                                                                       | J3                          |
| `clipboard-copy-copied` and `clipboard-copy-unavailable`                                                                                                                                                                                                              | The Clipboard copy section after a copy reports Copied in its output and on its button in the success paint, and after the missing clipboard API is named beside a button at rest                                               | Clipboard journeys          |
| `column-sort-ascending`, `column-sort-descending`, and `column-sort-restored`                                                                                                                                                                                         | The Data tables section after the first, second, and third tap on one header                                                                                                                                                    | Column sort journey         |
| `sortable-list-dragging`                                                                                                                                                                                                                                              | The Sortable list section with a native drag held over a row, the insertion edge painted                                                                                                                                        | Sortable list journey       |
| `visually-hidden-skip-focused`                                                                                                                                                                                                                                        | The viewport at the page top with the skip link focused by forward Tab                                                                                                                                                          | J2                          |
| `visually-hidden-specimen-focused`                                                                                                                                                                                                                                    | The Visually hidden reference with Skip to the shipment list focused by Tab; its tree and focus are recorded beside the image                                                                                                   | Reference skip link journey |
| `unsaved-changes-dirty`                                                                                                                                                                                                                                               | The Form state section after an edit, with Unsaved changes read and Save and Reset enabled                                                                                                                                      | Form changes journey        |
| `unsaved-changes-invalid`                                                                                                                                                                                                                                             | The Form state section with a touched malformed address marked invalid and its message shown                                                                                                                                    | Form state journey          |
| `tree-lazy-loaded` and `tree-lazy-failed`                                                                                                                                                                                                                             | The Tree section after the Sailing archive opens with two folders, and after the Offline archive fails and stays closed                                                                                                         | Tree journey                |
| `input-tags-open`, `input-tags-committed`, and `input-tags-duplicate`                                                                                                                                                                                                 | The Input tags section with the Contacts suggestions open for a typed prefix, with a chosen contact committed as a chip and the list still open, and after a repeated address is refused with the field's own sentence          | Input tags journey          |
| `tree-expanded`                                                                                                                                                                                                                                                       | The Tree section after the Projects folders open and typeahead moves focus to October sailings                                                                                                                                  | Tree journey                |
| `input-tags-maximum`                                                                                                                                                                                                                                                  | The Input tags section after a third reviewer is refused with the field's own sentence                                                                                                                                          | Input tags journey          |
| `command-palette-recent`                                                                                                                                                                                                                                              | The viewport with the routes palette open and its Recent group listing the last two choices                                                                                                                                     | Command palette journey     |
| `clear-command-filled` and `clear-command-empty`                                                                                                                                                                                                                      | The Clear button section with the destination search filled and its suggestions open, and after Clear destination empties it, closes the list, and leaves focus in the field                                                    | Clear button journey        |
| `follow-log-reading` and `follow-log-streamed`                                                                                                                                                                                                                        | The Log tail section with a second update streamed while the reader sits above the newest entry and Jump to newest offered, and after Jump returns to the newest entry with the button withdrawn                                | Follow journey              |
| `toaster-ready`, `toaster-queued`, and `toaster-alert`                                                                                                                                                                                                                | The Toast queue section at rest, with receipts waiting beyond the limit counted as more, and with an alert receipt kept after the ordinary receipt expires                                                                      | Toast stack journey         |
| `toaster-dialog`                                                                                                                                                                                                                                                      | The viewport with the Hold receipts dialog open and its queued receipt held out of the stack                                                                                                                                    | Toast stack journey         |
| `clear-command-combobox` and `clear-command-guard`                                                                                                                                                                                                                    | The Clear button section after the combobox and the plain inputs are cleared, and after Clear leaves the read-only and disabled inputs unchanged                                                                                | Clear button journey        |
| `column-sort-selected`                                                                                                                                                                                                                                                | The Data tables section with one consignment selected across a filter and the pager at its bounds                                                                                                                               | Data tables journey         |
| `sortable-list-roles`                                                                                                                                                                                                                                                 | The Sortable list section after a parcel moves inside the Danger lane                                                                                                                                                           | Sortable list journey       |
| `live-components-disclosure`, `live-components-overlays`, and `live-components-motion`                                                                                                                                                                                | The JavaScript cards with the details expanded, a popover open, and the second slide shown                                                                                                                                      | JavaScript journey          |
| `suggestion-lists-rest`, `suggestion-lists-matched`, `suggestion-lists-tall`, and `suggestion-lists-source`                                                                                                                                                           | The Local filter figure at rest, the ports narrowed by hav with each match painted, every port open at the height token, and the Port directory after its source completes                                                      | Suggestion lists journey    |
| `suggestion-lists-flipped`                                                                                                                                                                                                                                            | The viewport with the Vessel list flipped above its field at the foot of the window                                                                                                                                             | Suggestion lists journey    |
| `status-dots-rest`                                                                                                                                                                                                                                                    | The Shapes and colors figure with every key beside its word                                                                                                                                                                     | Status dots journey         |
| `scrollspy-rest` and `scrollspy-end`                                                                                                                                                                                                                                  | The List group figure with Booked marked at rest, and with Berthed marked at the end of the voyage log                                                                                                                          | Scrollspy journey           |
| `breakpoints-rest`, `splitter-rest`, `reboot-rest`, and `file-drop-rest`                                                                                                                                                                                              | The Breakpoints, Splitter, Reboot, and File drop sections at rest, each placed by the journey that then drives it                                                                                                               | Foundations journeys        |
| `splitter-resizing`, `splitter-collapsed`, `splitter-vertical`, and `splitter-disabled`                                                                                                                                                                               | The side-by-side panes during a held pointer drag and collapsed by Enter, the stacked panes after an arrow key, and the disabled separator holding keyboard focus                                                               | Splitter journey            |
| `reboot-invalid`                                                                                                                                                                                                                                                      | The Bare controls figure after Enter submits its form, every field marked invalid and the first field focused                                                                                                                   | Reboot journey              |
| `file-drop-over`, `file-drop-accepted`, and `file-drop-refused`                                                                                                                                                                                                       | The drop area under a file dragged in from outside the page, after a keyboard choice of two files, and after a refused choice with its reason                                                                                   | File drop journey           |
| `stylesheets-rest`                                                                                                                                                                                                                                                    | The Stylesheets section at rest                                                                                                                                                                                                 | Getting started journeys    |
| `environments-rest`, `environments-reduced-motion`, `environments-forced`, and `environments-coarse`                                                                                                                                                                  | The Environments wall at rest, under reduced motion with the notes open, under forced colors with a suggestion active, and under a touch pointer with its suggestions open                                                      | Getting started journeys    |
| `options-rest`                                                                                                                                                                                                                                                        | The Options section at rest                                                                                                                                                                                                     | Getting started journeys    |
| `events-rest` and `events-logged`                                                                                                                                                                                                                                     | The Events section at rest, and with its log after a dialog, a menu, a tab, and a canceled show                                                                                                                                 | Getting started journeys    |
| `commands-rest` and `commands-copied`                                                                                                                                                                                                                                 | The Commands section at rest, and after a copy with the refused button pressed                                                                                                                                                  | Getting started journeys    |
| `one-half-arrival`, `one-half-board`, `one-half-dispatch`, and `one-half-settings`                                                                                                                                                                                    | Overview, Board, Dispatch, and Settings under One Half                                                                                                                                                                          | One Half matrix             |
| `themes-one-half` and `SECTION-one-half`                                                                                                                                                                                                                              | Themes, and the first Veneer addition of each rail group that holds Bootstrap pages, under One Half                                                                                                                             | One Half matrix             |

The foundations journeys are
`reads the active breakpoint from the stock display strip as the viewport crosses each minimum width`,
`resizes Splitter panes by pointer and keyboard, collapses the list, stacks the route panes, and refuses the disabled separator`,
`shows Reboot element defaults and every bare control neutral at rest, invalid after a check, and focused by keyboard`,
and
`admits files into the File drop by keyboard, paints it under a dragged file, and lists each refusal with its reason`.
The Splitter journey holds a real mouse drag on the grip through the `splitter-resizing` placement,
which leaves the pointer where the journey holds it, and reads the grip in the canvas text color
under forced colors. The File drop journey carries a file over the area through `sendFileDrag`, as
the Files journey does, and chooses files through Tab and Enter on Add files here.

Every capture comes from a journey. The Files journey places `files-over` after it carries a file
over the window through the browser protocol's external drag, through `sendFileDrag` from
`@orkestrel/test/browser`; the page receives trusted drag events whose types
list `Files`, and the drag ends without a drop. Chromium raises no `dragleave` for a protocol
cancel alone, so the helper first moves the held drag outside the page, where the target receives
the event as it does when a person drags a file away. The
`keeps a Workspace draft when another writer replaces the saved text during Save, and saves it on retry`
transport case places `workspace-failed`: it hands the showcase a seeded store through
`ShowcaseOptions.documents`, a second writer replaces the saved text during the next Save, and the
case reads the failure sentence and then saves on retry. Both states render at every declared
variant, and no component case writes a capture.

The portfolio case requires one file name per state and variant and every state placed in the run.
With the `CAPTURE=1` setting, the portfolio case reads the written capture names equal to the
variant's names; without that setting, the case reads no capture written. After building the
package as the Variants subsection states, run every variant with captures through the following
command:

```sh
CAPTURE=1 npm run test:journey
```

### Run one variant

Build the package as the Variants subsection states. Then select one variant's project, and narrow
it to cases whose title matches `CASE_TITLE`, such as `J3 browses every section through the contents`,
through the following commands:

```sh
npm run test:journey -- --project journey:VARIANT
npm run test:journey -- --project journey:VARIANT -t "CASE_TITLE"
```

For a statechart case, write the family name in place of the `$family` placeholder, and select the
variant that the Variant placement subsection places the table in; a project that does not hold the
table runs no case for it. The following command selects the `modal` table:

```sh
npm run test:journey -- --project journey:light-1280 -t 'drives the modal table through its controls with motion=false'
```

When a `-t` pattern selects the portfolio case, also select every case that places a capture state
or proves a family, as the preceding Journey families and Capture portfolio subsections require.

### Serve the page for browse

When you inspect the rendered page with the `browse` MCP server, serve the built page over HTTP;
`browse` refuses a `file:` URL. Build the page as the earlier fence shows, then serve the
`showcase/` directory:

```sh
npx vite preview --config configs/app/vite.showcase.config.ts
```

Open `/browser.html` at the local URL that the command prints. A `browse` session is exploratory:
the journeys accept the page, and the repository commits no browse recording.

## Tests

See the [core proofs](../tests/src/core), [browser proofs](../tests/src/browser),
[Vue proofs](../tests/src/vue), [Bootstrap proofs](../tests/src/bootstrap),
[styles proofs](../tests/src/styles),
[composition proofs](../tests/integration.test.ts),
[conformance proofs](../tests/conformance.test.ts),
[browser journeys](../tests/app/browser/integration.test.ts),
[showcase proofs](../tests/app/browser), and
[Vue journeys](../tests/app/vue/integration.test.ts).
