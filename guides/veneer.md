# Veneer

> Bootstrap 5.3.8 contracts on Veneer's own CSS and JavaScript

## Install

Install the package with npm:

```sh
npm install @orkestrel/veneer
```

The package publishes the token and class name registries, the stylesheet cascade contract, the
Bootstrap sheet, the Tailwind compatibility sheet, and the browser engine. The Veneer styles and Vue
composables follow the sequence the roadmap sets; see the [Roadmap](../ROADMAP.md). Each published surface has its own
section in this guide, and the Composition section states how the sheets combine.

## Surface

### Core

Import the registries, error contract, and their types from `@orkestrel/veneer`:

| Name              | Kind     | Summary                                                                                                               |
| ----------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| `TOKEN_NAMES`     | const    | Names custom properties by joining each key path with hyphens after its group prefix, omitting a terminal `base` key. |
| `TokenMap`        | type     | Describes the grouped tree of custom-property names the registry pins.                                                |
| `TokenName`       | type     | Names one custom property the registry pins.                                                                          |
| `RegistryLeaf`    | type     | Reduces a registry group to the union of names at its leaves.                                                         |
| `CLASS_NAMES`     | const    | Names classes by face, category, and hyphen segments, omitting a terminal `base` key.                                 |
| `ClassMap`        | type     | Describes the frozen tree of class names keyed by face, category, and hyphen segments.                                |
| `ClassName`       | type     | Names one class declared in a style-rule selector, including compound-only names.                                     |
| `VeneerError`     | class    | Reports a browser engine failure with its machine-readable code and optional context.                                 |
| `VeneerErrorCode` | type     | Names a browser engine failure that callers can distinguish by code.                                                  |
| `isVeneerError`   | function | Checks whether a caught value is an error instance created by this package.                                           |

Both registries hold names, not CSS values: a `TOKEN_NAMES` member states that Bootstrap 5.3.8's
bundled CSS declares the custom property, and a `CLASS_NAMES` member states that a style-rule
selector in that CSS reacts to the class name. The Vue entry point exports no symbol.

### Browser

Import the engine's contract and the names it writes that no sheet rule declares from `@orkestrel/veneer/browser`:

| Name                           | Kind      | Summary                                                                                                                                                                                                               |
| ------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Alert`                        | class     | Owns an alert's cancellable close and detached completion within an engine scope.                                                                                                                                     |
| `Backdrop`                     | class     | Owns a Bootstrap backdrop node with abortable transition completion.                                                                                                                                                  |
| `Button`                       | class     | Owns a button's synchronous pressed-state writes and toggle notification.                                                                                                                                             |
| `Carousel`                     | class     | Owns carousel selection, slide transitions, cycling, and interaction holds.                                                                                                                                           |
| `Collapse`                     | class     | Owns a measured disclosure and its accordion interactions within an engine scope.                                                                                                                                     |
| `UNDECLARED_CLASS_NAMES`       | const     | Names the classes the engine writes that no rule of Bootstrap's bundled sheet declares, keyed by hyphen segments.                                                                                                     |
| `ALERT_EVENTS`                 | const     | Maps alert hooks to their wire events.                                                                                                                                                                                |
| `BUTTON_EVENTS`                | const     | Maps button hooks to their wire events.                                                                                                                                                                               |
| `CAROUSEL_EVENTS`              | const     | Maps carousel hooks to their wire events.                                                                                                                                                                             |
| `CAROUSEL_DEFAULTS`            | const     | Supplies Bootstrap carousel option defaults.                                                                                                                                                                          |
| `COLLAPSE_EVENTS`              | const     | Maps collapse hooks to their wire events.                                                                                                                                                                             |
| `COLLAPSE_DEFAULTS`            | const     | Supplies Bootstrap collapse option defaults.                                                                                                                                                                          |
| `DROPDOWN_EVENTS`              | const     | Maps dropdown hooks to their wire events.                                                                                                                                                                             |
| `DROPDOWN_DEFAULTS`            | const     | Supplies Bootstrap dropdown option defaults.                                                                                                                                                                          |
| `MODAL_EVENTS`                 | const     | Maps modal hooks to their wire events.                                                                                                                                                                                |
| `MODAL_DEFAULTS`               | const     | Supplies Bootstrap modal option defaults.                                                                                                                                                                             |
| `OFFCANVAS_EVENTS`             | const     | Maps offcanvas hooks to their wire events.                                                                                                                                                                            |
| `OFFCANVAS_DEFAULTS`           | const     | Supplies Bootstrap offcanvas option defaults.                                                                                                                                                                         |
| `SCROLLSPY_EVENTS`             | const     | Maps scrollspy hooks to their wire events.                                                                                                                                                                            |
| `SCROLLSPY_DEFAULTS`           | const     | Supplies Bootstrap scrollspy option defaults.                                                                                                                                                                         |
| `TAB_EVENTS`                   | const     | Maps tab hooks to their wire events.                                                                                                                                                                                  |
| `TOAST_EVENTS`                 | const     | Maps toast hooks to their wire events.                                                                                                                                                                                |
| `TOAST_DEFAULTS`               | const     | Supplies Bootstrap toast option defaults.                                                                                                                                                                             |
| `TIP_EVENTS`                   | const     | Maps tip profile hooks to Bootstrap wire events.                                                                                                                                                                      |
| `TIP_DEFAULTS`                 | const     | Supplies Bootstrap tip defaults by profile.                                                                                                                                                                           |
| `TIP_FALLBACK`                 | const     | Lists Bootstrap tip fallback sides in preference order.                                                                                                                                                               |
| `DROPDOWN_TOGGLE`              | const     | Selects an enabled dropdown toggle, as Bootstrap's data API and keyboard handler do (`node_modules/bootstrap/js/src/dropdown.js:55`).                                                                                 |
| `LOCK_SELECTORS`               | const     | Names Bootstrap's fixed and sticky content selectors for scrollbar compensation.                                                                                                                                      |
| `HTML_ALLOWLIST`               | const     | Lists Bootstrap's allowed HTML tags and attributes, including the aria attribute pattern.                                                                                                                             |
| `HTML_URI_ATTRIBUTES`          | const     | Lists attributes whose allowed values must also satisfy Bootstrap's URI pattern.                                                                                                                                      |
| `HTML_URI_PATTERN`             | const     | Matches Bootstrap's accepted URI forms while refusing a javascript scheme.                                                                                                                                            |
| `TIP_TEMPLATES`                | const     | Supplies Bootstrap tooltip and popover templates using the declared class registry.                                                                                                                                   |
| `PLACEMENT_NAMES`              | const     | Names the placement attribute and the physical sides used in fallback ranking.                                                                                                                                        |
| `PLACEMENT_PROPERTIES`         | const     | Lists inline properties restored after a floating lifetime ends.                                                                                                                                                      |
| `Dropdown`                     | class     | Owns a dropdown's menu, cancellable visibility, placement, and routed interactions.                                                                                                                                   |
| `Engine`                       | class     | Owns a boot scope, its components, and capture-phase plugin routing.                                                                                                                                                  |
| `createPopover`                | function  | Creates or returns the registered popover with resolved markup and typed options.                                                                                                                                     |
| `createTooltip`                | function  | Creates or returns the registered tooltip with resolved markup and typed options.                                                                                                                                     |
| `createScrollspy`              | function  | Creates or returns the registered section observer with resolved markup and typed options.                                                                                                                            |
| `createCarousel`               | function  | Creates or returns the registered carousel with resolved markup and typed options.                                                                                                                                    |
| `createDropdown`               | function  | Creates or returns the registered dropdown with resolved markup and typed options.                                                                                                                                    |
| `createEngine`                 | function  | Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.                                                                                                                      |
| `createTab`                    | function  | Creates or returns the registered tab with typed hooks and Bootstrap selection behavior.                                                                                                                              |
| `createCollapse`               | function  | Creates or returns the panel's registered disclosure with resolved markup and typed options.                                                                                                                          |
| `createAlert`                  | function  | Creates or returns the registered alert with cancellable dismissal and detached completion.                                                                                                                           |
| `createButton`                 | function  | Creates or returns the registered button with synchronous pressed-state writes and notification.                                                                                                                      |
| `createToast`                  | function  | Creates or returns the registered toast with transitions and automatic dismissal held by interaction.                                                                                                                 |
| `createModal`                  | function  | Creates or returns the registered modal with resolved markup and typed options.                                                                                                                                       |
| `createOffcanvas`              | function  | Creates or returns the registered panel with resolved markup and typed options.                                                                                                                                       |
| `buildPlugin`                  | function  | Binds typed plugin routes and boot work into executable descriptors.                                                                                                                                                  |
| `resolvePlugins`               | function  | Resolves duplicate plugin names by replacing each earlier record in its original position.                                                                                                                            |
| `resolveDismiss`               | function  | Resolves the first explicit dismiss target or the nearest matching ancestor.                                                                                                                                          |
| `resolveDropdownToggle`        | function  | Resolves an enabled dropdown toggle from itself, siblings, or its parent.                                                                                                                                             |
| `focusDropdownItem`            | function  | Focuses the next visible enabled dropdown entry under Bootstrap's wrapping rules.                                                                                                                                     |
| `renderTip`                    | function  | Renders a detached tip root with sanitized template and selector-addressed content.                                                                                                                                   |
| `resolveScalar`                | function  | Resolves a scalar against a default of the same primitive type.                                                                                                                                                       |
| `resolveElement`               | function  | Resolves a Bootstrap selector input to an HTML element in its document.                                                                                                                                               |
| `resolveCarouselOptions`       | function  | Projects Bootstrap carousel keys into grouped typed options.                                                                                                                                                          |
| `resolveCollapseOptions`       | function  | Projects Bootstrap collapse keys into typed options.                                                                                                                                                                  |
| `resolveModalOptions`          | function  | Projects Bootstrap modal keys into grouped typed options.                                                                                                                                                             |
| `resolveOffcanvasOptions`      | function  | Projects Bootstrap offcanvas keys into grouped typed options.                                                                                                                                                         |
| `resolveToastOptions`          | function  | Projects Bootstrap toast keys into grouped typed options.                                                                                                                                                             |
| `resolveOffset`                | function  | Resolves Bootstrap offset arrays and comma-separated integer strings.                                                                                                                                                 |
| `valueToSerializable`          | function  | Copies JSON-shaped Popper leaves without functions, accessors, or cyclic descendants.                                                                                                                                 |
| `resolveDropdownOptions`       | function  | Projects Bootstrap dropdown keys into grouped typed options.                                                                                                                                                          |
| `resolveScrollspyOptions`      | function  | Projects Bootstrap scrollspy keys into grouped typed options.                                                                                                                                                         |
| `resolveTipOptions`            | function  | Projects Bootstrap tooltip and popover keys while preserving typed sanitizer callbacks and hooks.                                                                                                                     |
| `resolveTargets`               | function  | Resolves Bootstrap target and href selectors, escaping IDs in comma-separated selectors.                                                                                                                              |
| `findNext`                     | function  | Selects the next or previous member with Bootstrap's absent-member and wrapping rules.                                                                                                                                |
| `findFocusable`                | function  | Finds Bootstrap focusable descendants that are visible and enabled.                                                                                                                                                   |
| `emitEvent`                    | function  | Dispatches a cancelable bubbling component event with typed detail and legacy own properties.                                                                                                                         |
| `activateOverlay`              | function  | Toggles an overlay from its data API trigger as Bootstrap does: hides another open overlay, restores focus to the trigger after the overlay closes while the trigger is visible, and relates the trigger to the open. |
| `restoreFocus`                 | function  | Focuses a visible trigger after a live component's next named completion; a stale listener is consumed by the next completion and does nothing.                                                                       |
| `bindEventMap`                 | function  | Binds known hook keys to wire events with one idempotent teardown.                                                                                                                                                    |
| `reflow`                       | function  | Flushes layout at the point Bootstrap separates its transition writes.                                                                                                                                                |
| `awaitTransition`              | function  | Waits for an element's own CSS transitions, bounded by the first computed duration and delay plus 5 ms.                                                                                                               |
| `sanitizeMarkup`               | function  | Sanitizes HTML with Bootstrap's tag, attribute, and URI rules or the explicit typed replacement.                                                                                                                      |
| `computePlacementArea`         | function  | Converts a physical Popper placement into logical anchor area keywords.                                                                                                                                               |
| `readPlacement`                | function  | Converts a resolved anchor area back to a physical Popper placement.                                                                                                                                                  |
| `resolvePlacementFallbacks`    | function  | Builds keyword flips for same-axis fallbacks and named rules for perpendicular fallbacks.                                                                                                                             |
| `computePlacementMargin`       | function  | Maps physical separation and skidding to margins without changing the anchor box.                                                                                                                                     |
| `resolvePlacementInsets`       | function  | Narrows Popper padding into physical inset values.                                                                                                                                                                    |
| `resolvePlacementOverflow`     | function  | Narrows the flip and overflow modifier leaves into the correction contract.                                                                                                                                           |
| `resolvePlacementOptions`      | function  | Narrows the serializable Popper subset with Bootstrap's modifier-list replacement semantics.                                                                                                                          |
| `computePlacementBox`          | function  | Computes the unconstrained physical box Popper uses to test overflow.                                                                                                                                                 |
| `computeArrow`                 | function  | Computes Popper's anchor-relative arrow coordinate with edge clamping.                                                                                                                                                |
| `isVisible`                    | function  | Checks whether an element occupies visible layout outside a closed details body.                                                                                                                                      |
| `isDisabled`                   | function  | Checks whether a DOM candidate has Bootstrap's disabled state.                                                                                                                                                        |
| `Lock`                         | class     | Shares Bootstrap body and fixed-content scrollbar compensation across overlapping owners.                                                                                                                             |
| `Modal`                        | class     | Composes modal dismissal, transitions, focus, and document compensation.                                                                                                                                              |
| `Offcanvas`                    | class     | Composes panel dismissal, responsive hiding, focus, and document compensation.                                                                                                                                        |
| `parseDatum`                   | function  | Decodes Bootstrap attribute scalars and URI-encoded JSON without changing non-string values.                                                                                                                          |
| `parseAttributes`              | function  | Parses Bootstrap attributes into an input record without the config attribute.                                                                                                                                        |
| `parseInput`                   | function  | Parses Bootstrap config followed by individual attributes.                                                                                                                                                            |
| `parseTipInput`                | function  | Parses tip attributes while excluding config and sanitizer overrides.                                                                                                                                                 |
| `parsePopper`                  | function  | Copies serializable Popper configuration while dropping callback leaves.                                                                                                                                              |
| `Placement`                    | class     | Positions an ordinary-layer floating element through anchors and bounded overflow correction.                                                                                                                         |
| `createAlertPlugin`            | function  | Creates the alert plugin without registering components or listeners.                                                                                                                                                 |
| `createButtonPlugin`           | function  | Creates the button plugin without registering components or listeners.                                                                                                                                                |
| `createCarouselPlugin`         | function  | Creates the carousel plugin without registering components or listeners.                                                                                                                                              |
| `createCollapsePlugin`         | function  | Creates the collapse plugin without registering components or listeners.                                                                                                                                              |
| `createDropdownPlugin`         | function  | Creates the dropdown plugin without registering components or listeners.                                                                                                                                              |
| `createModalPlugin`            | function  | Creates the modal plugin without registering components or listeners.                                                                                                                                                 |
| `createOffcanvasPlugin`        | function  | Creates the offcanvas plugin without registering components or listeners.                                                                                                                                             |
| `createPopoverPlugin`          | function  | Creates the popover plugin without registering components or listeners.                                                                                                                                               |
| `createScrollspyPlugin`        | function  | Creates the scrollspy plugin without registering components or listeners.                                                                                                                                             |
| `createTabPlugin`              | function  | Creates the tab plugin without registering components or listeners.                                                                                                                                                   |
| `createToastPlugin`            | function  | Creates the toast plugin without registering components or listeners.                                                                                                                                                 |
| `createTooltipPlugin`          | function  | Creates the tooltip plugin without registering components or listeners.                                                                                                                                               |
| `createBootstrapPlugins`       | function  | Creates the default plugins in Bootstrap's bundle order.                                                                                                                                                              |
| `Registry`                     | class     | Shares component identity and factory configuration across views of one document.                                                                                                                                     |
| `Scrollspy`                    | class     | Owns section observation, navigation activation, and smooth scrolling within an engine scope.                                                                                                                         |
| `Swipe`                        | class     | Owns Bootstrap's horizontal touch and pen recognition and its release callbacks.                                                                                                                                      |
| `Tab`                          | class     | Owns a tab selection, its pane, and keyboard navigation within an engine scope.                                                                                                                                       |
| `Tip`                          | class     | Owns shared tip rendering, triggers, delays, placement, and disposal for a Bootstrap tip profile.                                                                                                                     |
| `Toast`                        | class     | Owns a toast's transitions, automatic dismissal, and interaction holds.                                                                                                                                               |
| `Trap`                         | class     | Wraps document focus through the visible enabled descendants of a container.                                                                                                                                          |
| `VisibilityPhase`              | type      | Names the transition phase of a component that shows and hides.                                                                                                                                                       |
| `SlideDirection`               | type      | Names the direction a carousel slide moves its items, as Bootstrap's carousel events report it.                                                                                                                       |
| `CarouselRide`                 | type      | Selects when a carousel starts cycling on its own.                                                                                                                                                                    |
| `FloatingSide`                 | type      | Names the physical side of its anchor a floating part sits on, as Popper 2 names it.                                                                                                                                  |
| `FloatingPlacement`            | type      | Names a requested or resolved floating placement as Popper 2 spells it.                                                                                                                                               |
| `DropdownDisplay`              | type      | Selects how a dropdown positions its menu, as Bootstrap's `display` config value names it.                                                                                                                            |
| `DropdownReference`            | type      | Names the element a dropdown places its menu against, as Bootstrap's `reference` config values name it.                                                                                                               |
| `FloatingOffset`               | interface | Describes the gap between a floating part and its anchor, as Popper's `offset` modifier reads `[skidding, distance]`.                                                                                                 |
| `RelatedDetail`                | interface | Carries the element a modal, offcanvas, tab, or scrollspy event relates to its host.                                                                                                                                  |
| `MenuDetail`                   | interface | Carries the toggle and the closing click of a dropdown event.                                                                                                                                                         |
| `SlideDetail`                  | interface | Carries the item, direction, and indexes of a carousel slide.                                                                                                                                                         |
| `ToggleDetail`                 | interface | Carries the pressed state a button toggle wrote.                                                                                                                                                                      |
| `ComponentEvent`               | interface | Describes a lifecycle event the engine dispatches under its wire name, with a typed `detail` beside Bootstrap's legacy own properties.                                                                                |
| `ComponentHooks`               | type      | Maps each hook name of an event map to an optional listener the factory binds to the matching wire event.                                                                                                             |
| `AlertEventMap`                | interface | Maps each alert hook to the event its wire name dispatches.                                                                                                                                                           |
| `ButtonEventMap`               | interface | Maps each button hook to the event its wire name dispatches.                                                                                                                                                          |
| `CarouselEventMap`             | interface | Maps each carousel hook to the event its wire name dispatches.                                                                                                                                                        |
| `CollapseEventMap`             | interface | Maps each collapse hook to the event its wire name dispatches.                                                                                                                                                        |
| `DropdownEventMap`             | interface | Maps each dropdown hook to the event its wire name dispatches.                                                                                                                                                        |
| `ModalEventMap`                | interface | Maps each modal hook to the event its wire name dispatches.                                                                                                                                                           |
| `OffcanvasEventMap`            | interface | Maps each offcanvas hook to the event its wire name dispatches.                                                                                                                                                       |
| `PopoverEventMap`              | interface | Maps each popover hook to the event its wire name dispatches.                                                                                                                                                         |
| `ScrollspyEventMap`            | interface | Maps each scrollspy hook to the event its wire name dispatches.                                                                                                                                                       |
| `TabEventMap`                  | interface | Maps each tab hook to the event its wire name dispatches.                                                                                                                                                             |
| `ToastEventMap`                | interface | Maps each toast hook to the event its wire name dispatches.                                                                                                                                                           |
| `TooltipEventMap`              | interface | Maps each tooltip hook to the event its wire name dispatches.                                                                                                                                                         |
| `ComponentInterface`           | interface | Describes the members every component shares: its host element and its teardown.                                                                                                                                      |
| `EngineInterface`              | interface | Describes the boot scope that serves Bootstrap's data API over a document or a subtree and owns the components it creates.                                                                                            |
| `AlertInterface`               | interface | Describes a dismissible alert, which leaves the document when it closes.                                                                                                                                              |
| `ButtonInterface`              | interface | Describes a toggle button that carries its pressed state in class `active` and `aria-pressed`.                                                                                                                        |
| `CarouselInterface`            | interface | Describes a carousel that slides between its `.carousel-item` children and cycles on an interval.                                                                                                                     |
| `CollapseInterface`            | interface | Describes a collapsible panel that expands and collapses with Bootstrap's measured transition.                                                                                                                        |
| `DropdownInterface`            | interface | Describes a dropdown toggle and the menu it opens.                                                                                                                                                                    |
| `ModalInterface`               | interface | Describes a modal dialog with its backdrop, focus trap, and scroll lock.                                                                                                                                              |
| `OffcanvasInterface`           | interface | Describes an offcanvas panel with its backdrop, conditional focus trap, and scroll lock.                                                                                                                              |
| `TipInterface`                 | interface | Describes the trigger and generated tip a tooltip and a popover share, with a readonly `profile` identifying its content contract.                                                                                    |
| `TooltipContent`               | interface | Describes the content a tooltip shows.                                                                                                                                                                                |
| `PopoverContent`               | interface | Describes the content a popover shows in its header and body.                                                                                                                                                         |
| `TooltipInterface`             | interface | Describes a tooltip on its trigger.                                                                                                                                                                                   |
| `PopoverInterface`             | interface | Describes a popover on its trigger.                                                                                                                                                                                   |
| `ScrollspyInterface`           | interface | Describes a scrollspy that marks the navigation link of the section in view.                                                                                                                                          |
| `TabInterface`                 | interface | Describes a tab, pill, or list-group toggle and the pane it shows.                                                                                                                                                    |
| `ToastInterface`               | interface | Describes a toast that shows, hides, and hides itself after a delay.                                                                                                                                                  |
| `OverlayDismissOptions`        | interface | Configures how a modal or an offcanvas panel dismisses.                                                                                                                                                               |
| `DropdownDismissOptions`       | interface | Configures which clicks close an open dropdown menu.                                                                                                                                                                  |
| `ToastDismissOptions`          | interface | Configures how a toast hides itself.                                                                                                                                                                                  |
| `DropdownPositionOptions`      | interface | Configures where a dropdown places its menu.                                                                                                                                                                          |
| `TipPositionOptions`           | interface | Configures where a tooltip or a popover places its tip.                                                                                                                                                               |
| `TipTriggerOptions`            | interface | Configures which interactions with the trigger open and close a tip.                                                                                                                                                  |
| `TipDelayOptions`              | interface | Configures the waits before a triggered tip shows and hides.                                                                                                                                                          |
| `TooltipContentOptions`        | interface | Configures the content and markup of a tooltip's tip.                                                                                                                                                                 |
| `PopoverContentOptions`        | interface | Configures the content and markup of a popover's tip.                                                                                                                                                                 |
| `TipSanitizeOptions`           | interface | Configures how a tip sanitizes the HTML it inserts.                                                                                                                                                                   |
| `CarouselAutoplayOptions`      | interface | Configures when and how fast a carousel cycles.                                                                                                                                                                       |
| `ScrollspyIntersectionOptions` | interface | Configures the intersection observer a scrollspy reads its sections with.                                                                                                                                             |
| `ScrollspyScrollOptions`       | interface | Configures how a scrollspy scrolls to a section when its link is clicked.                                                                                                                                             |
| `AlertOptions`                 | interface | Configures an alert at creation.                                                                                                                                                                                      |
| `ButtonOptions`                | interface | Configures a toggle button at creation.                                                                                                                                                                               |
| `CarouselOptions`              | interface | Configures a carousel at creation.                                                                                                                                                                                    |
| `CollapseOptions`              | interface | Configures a collapsible panel at creation.                                                                                                                                                                           |
| `DropdownOptions`              | interface | Configures a dropdown at creation.                                                                                                                                                                                    |
| `ModalOptions`                 | interface | Configures a modal at creation.                                                                                                                                                                                       |
| `OffcanvasOptions`             | interface | Configures an offcanvas panel at creation.                                                                                                                                                                            |
| `PopoverOptions`               | interface | Configures a popover at creation.                                                                                                                                                                                     |
| `ScrollspyOptions`             | interface | Configures a scrollspy at creation.                                                                                                                                                                                   |
| `TabOptions`                   | interface | Configures a tab at creation.                                                                                                                                                                                         |
| `ToastOptions`                 | interface | Configures a toast at creation.                                                                                                                                                                                       |
| `TooltipOptions`               | interface | Configures a tooltip at creation.                                                                                                                                                                                     |
| `PopperInput`                  | interface | Transliterates the serializable subset of Popper 2's options object, as Bootstrap's `popperConfig` key carries it in markup.                                                                                          |
| `PopperModifierInput`          | interface | Transliterates the serializable fields of one Popper 2 modifier entry.                                                                                                                                                |
| `CarouselInput`                | interface | Transliterates Bootstrap's carousel config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the carousel options.                                                      |
| `CollapseInput`                | interface | Transliterates Bootstrap's collapse config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the collapse options.                                                      |
| `DropdownInput`                | interface | Transliterates Bootstrap's dropdown config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the dropdown options.                                                      |
| `ModalInput`                   | interface | Transliterates Bootstrap's modal config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the modal options.                                                            |
| `OffcanvasInput`               | interface | Transliterates Bootstrap's offcanvas config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the offcanvas options.                                                    |
| `ScrollspyInput`               | interface | Transliterates Bootstrap's scrollspy config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the scrollspy options.                                                    |
| `ToastInput`                   | interface | Transliterates Bootstrap's toast config, the record the parser reads from `data-bs-*` attributes and `data-bs-config` before projecting the toast options.                                                            |
| `TooltipInput`                 | interface | Transliterates Bootstrap's tooltip config, the record the parser reads from `data-bs-*` attributes before projecting the tooltip options.                                                                             |
| `PopoverInput`                 | interface | Transliterates Bootstrap's popover config, the tooltip record with the popover's `content` key and defaults.                                                                                                          |
| `EngineInteraction`            | interface | Carries a routed trigger, its native event, and the dispatching scope's registry to a plugin handler.                                                                                                                 |
| `ComponentContext`             | interface | Carries a component's view of its own kind in the document registry.                                                                                                                                                  |
| `PluginInteraction`            | interface | Carries a routed trigger, its native event, and the plugin's context to a typed handler.                                                                                                                              |
| `PluginClearInput`             | interface | Describes document-wide closing through a plugin's component context.                                                                                                                                                 |
| `PluginRouteInput`             | interface | Describes a typed data API route that the plugin binder translates into executable work.                                                                                                                              |
| `PluginBootInput`              | interface | Describes the hosts a plugin initializes when its scope boots.                                                                                                                                                        |
| `PluginClearInterface`         | interface | Describes document-wide closing a plugin runs in every live scope on its events.                                                                                                                                      |
| `PluginInput`                  | interface | Describes a plugin's name, guard, construction, routing, boot, and clearing.                                                                                                                                          |
| `PluginRouteInterface`         | interface | Describes a bound route the engine dispatches.                                                                                                                                                                        |
| `PluginBootInterface`          | interface | Describes bound boot work the engine runs over the root.                                                                                                                                                              |
| `PluginInterface`              | interface | Describes a built plugin that a scope routes and a registry keys.                                                                                                                                                     |
| `RegistryInterface`            | interface | Describes document-wide lookup, component contexts, and factory settlement by plugin and host.                                                                                                                        |
| `EngineOptions`                | interface | Configures a boot scope at creation.                                                                                                                                                                                  |
| `TipProfile`                   | type      | Names a tip's Bootstrap profile.                                                                                                                                                                                      |
| `TipProfileMap`                | interface | Maps each Bootstrap tip profile to its options and writable content.                                                                                                                                                  |
| `BackdropOptions`              | interface | Configures a backdrop node and its mousedown callback.                                                                                                                                                                |
| `BackdropInterface`            | interface | Describes a backdrop lifetime with abortable show and hide transitions.                                                                                                                                               |
| `TrapOptions`                  | interface | Configures the initial focus of a Bootstrap focus trap.                                                                                                                                                               |
| `TrapInterface`                | interface | Describes the active document focus trap and its owned listeners.                                                                                                                                                     |
| `LockInterface`                | interface | Describes a reference-counted body scroll lock for one document.                                                                                                                                                      |
| `LockSnapshot`                 | interface | Carries an inline style and saved-attribute snapshot owned by a scroll lock.                                                                                                                                          |
| `LockContext`                  | interface | Carries the shared document compensation and the lifetimes holding it.                                                                                                                                                |
| `TipRenderOptions`             | interface | Configures the markup a tip renders.                                                                                                                                                                                  |
| `PlacementInterface`           | interface | Exposes the resolved placement and the lifetime of an anchored floating element.                                                                                                                                      |
| `PlacementOptions`             | interface | Configures ordinary-layer anchor positioning for a visible floating element.                                                                                                                                          |
| `PlacementInsets`              | interface | Describes physical inset values in CSS pixels.                                                                                                                                                                        |
| `PlacementOverflowOptions`     | interface | Describes narrowed overflow checks shared by flip and tether correction.                                                                                                                                              |
| `PlacementSettings`            | interface | Carries the narrowed serializable Popper subset consumed by the anchor mechanism.                                                                                                                                     |
| `PlacementFallback`            | interface | Describes a fallback value and the constructed rules it references.                                                                                                                                                   |
| `PlacementSnapshot`            | interface | Carries one inline declaration restored when an anchor lifetime ends.                                                                                                                                                 |
| `SwipeOptions`                 | interface | Configures callbacks for Bootstrap's horizontal touch and pen gesture recognizer.                                                                                                                                     |
| `SwipeInterface`               | interface | Describes a touch-capable host's horizontal gesture lifetime.                                                                                                                                                         |
| `isBrowserElement`             | function  | Checks whether a value is an HTML element in its own browser realm.                                                                                                                                                   |
| `isBrowserRecord`              | function  | Checks whether a value is a readable Bootstrap input record with own data properties.                                                                                                                                 |
| `isInputAllowlist`             | function  | Checks whether a Bootstrap input allowlist maps tags to serializable attribute names.                                                                                                                                 |
| `isFloatingSide`               | function  | Checks whether a value names a Bootstrap floating side.                                                                                                                                                               |
| `isFloatingPlacement`          | function  | Checks whether a value names a supported Popper placement.                                                                                                                                                            |

The browser surface publishes the engine's typed contracts, the plugin families, and their shared mechanics.

## Methods

The core entry exposes the token and class registries without public methods, as the
`exports the registries and coded error contract` case pins; see the
[core proofs](../tests/src/core/index.test.ts). The browser entry's behavioral interfaces follow,
one table per interface, each row carrying the method's doc-block description.

#### `SwipeInterface`

| Method    | Returns | Summary                                                                              |
| --------- | ------- | ------------------------------------------------------------------------------------ |
| `destroy` | `void`  | Removes the owned gesture listeners and the pointer-event class this lifetime added. |

#### `PlacementInterface`

| Method    | Returns | Summary                                                                                            |
| --------- | ------- | -------------------------------------------------------------------------------------------------- |
| `update`  | `void`  | Requests one coalesced correction after the next frame resolves anchor scroll snapshots.           |
| `destroy` | `void`  | Restores owned styles and attributes and releases pending frames, tasks, listeners, and observers. |

#### `ComponentInterface`

| Method    | Returns | Summary                                                       |
| --------- | ------- | ------------------------------------------------------------- |
| `destroy` | `void`  | Tears the component down and releases every resource it owns. |

#### `EngineInterface`

| Method    | Returns | Summary                                                                                                                                                                                                           |
| --------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `destroy` | `void`  | Removes the scope's delegated listeners and destroys every component the scope created. Thrown when a component teardown fails: `VeneerError` with code `ENGINE_DESTROY` and the aggregate errors in its context. |

#### `AlertInterface`

| Method    | Returns | Summary                                                                                                                                                        |
| --------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `close`   | `void`  | Dispatches `close.bs.alert` and, unless a listener prevents it, removes class `show`, waits for the fade, removes the alert, and dispatches `closed.bs.alert`. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                                                                                  |

#### `ButtonInterface`

| Method    | Returns | Summary                                                                                    |
| --------- | ------- | ------------------------------------------------------------------------------------------ |
| `toggle`  | `void`  | Toggles class `active`, writes `aria-pressed` to match, and dispatches `toggle.vn.button`. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                              |

#### `CarouselInterface`

| Method     | Returns | Summary                                                                                                 |
| ---------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `next`     | `void`  | Slides to the following item, wrapping to the first when `wrap` allows.                                 |
| `previous` | `void`  | Slides to the preceding item, wrapping to the last when `wrap` allows.                                  |
| `select`   | `void`  | Slides to the item at an index, after any slide in flight completes.                                    |
| `start`    | `void`  | Begins or restarts cycling at the active item's interval.                                               |
| `pause`    | `void`  | Suspends cycling and completes a slide in flight.                                                       |
| `resume`   | `void`  | Continues cycling after a pause when the ride mode is not `false`, after any slide in flight completes. |
| `destroy`  | `void`  | Tears the component down and releases every resource it owns.                                           |

#### `CollapseInterface`

| Method    | Returns | Summary                                                                        |
| --------- | ------- | ------------------------------------------------------------------------------ |
| `show`    | `void`  | Expands the panel and collapses its open siblings under the configured parent. |
| `hide`    | `void`  | Collapses the panel.                                                           |
| `toggle`  | `void`  | Collapses an expanded panel and expands a collapsed one.                       |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                  |

#### `DropdownInterface`

| Method    | Returns | Summary                                                                                          |
| --------- | ------- | ------------------------------------------------------------------------------------------------ |
| `show`    | `void`  | Opens the menu. Thrown when construction found no menu: `VeneerError` with code `DROPDOWN_MENU`. |
| `hide`    | `void`  | Closes the menu.                                                                                 |
| `toggle`  | `void`  | Closes an open menu and opens a closed one.                                                      |
| `update`  | `void`  | Recomputes the open menu's placement.                                                            |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                    |
| `dismiss` | `void`  | Closes an enabled open menu when the event satisfies its dismissal policy.                       |

#### `ModalInterface`

| Method    | Returns | Summary                                                                         |
| --------- | ------- | ------------------------------------------------------------------------------- |
| `show`    | `void`  | Opens the modal.                                                                |
| `hide`    | `void`  | Closes the modal.                                                               |
| `toggle`  | `void`  | Closes an open modal and opens a closed one.                                    |
| `update`  | `void`  | Recomputes the dialog's overflow compensation after its content changes height. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                   |

#### `OffcanvasInterface`

| Method    | Returns | Summary                                                       |
| --------- | ------- | ------------------------------------------------------------- |
| `show`    | `void`  | Opens the panel.                                              |
| `hide`    | `void`  | Closes the panel.                                             |
| `toggle`  | `void`  | Closes an open panel and opens a closed one.                  |
| `destroy` | `void`  | Tears the component down and releases every resource it owns. |

#### `TipInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Replaces the tip's content; a shown tip renders again with it.                                           |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `TooltipInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Replaces the tooltip's title; a shown tooltip renders again with it.                                     |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `PopoverInterface`

| Method    | Returns | Summary                                                                                                  |
| --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `write`   | `void`  | Replaces the popover's header and body; a shown popover renders again with them.                         |
| `show`    | `void`  | Shows the tip. Thrown when the trigger has inline `display: none`: `VeneerError` with code `TIP_HIDDEN`. |
| `hide`    | `void`  | Hides the tip.                                                                                           |
| `toggle`  | `void`  | Hides a shown tip and shows a hidden one.                                                                |
| `enable`  | `void`  | Lets triggers and `show` open the tip.                                                                   |
| `disable` | `void`  | Stops triggers and `show` from opening the tip.                                                          |
| `update`  | `void`  | Recomputes the shown tip's placement.                                                                    |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                                            |

#### `ScrollspyInterface`

| Method    | Returns | Summary                                                          |
| --------- | ------- | ---------------------------------------------------------------- |
| `refresh` | `void`  | Rereads the target's links and sections and observes them again. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.    |

#### `TabInterface`

| Method    | Returns | Summary                                                                         |
| --------- | ------- | ------------------------------------------------------------------------------- |
| `show`    | `void`  | Activates the tab and its pane and deactivates the active sibling and its pane. |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                   |

#### `ToastInterface`

| Method    | Returns | Summary                                                                                  |
| --------- | ------- | ---------------------------------------------------------------------------------------- |
| `show`    | `void`  | Shows the toast and, when `dismiss.automatic` allows, schedules its hide after it shows. |
| `hide`    | `void`  | Hides the toast.                                                                         |
| `destroy` | `void`  | Tears the component down and releases every resource it owns.                            |

#### `BackdropInterface`

A backdrop owns its node and transition lifetime.

| Method    | Returns         | Summary                                                                     |
| --------- | --------------- | --------------------------------------------------------------------------- |
| `show`    | `Promise<void>` | Appends and shows the backdrop, resolving after its transition or an abort. |
| `hide`    | `Promise<void>` | Hides and removes the backdrop, resolving after its transition or an abort. |
| `destroy` | `void`          | Aborts pending work and removes the backdrop and its listener.              |

#### `TrapInterface`

A trap owns focus wrapping while active.

| Method       | Returns | Summary                                                              |
| ------------ | ------- | -------------------------------------------------------------------- |
| `activate`   | `void`  | Activates wrapping and replaces the document's previous active trap. |
| `deactivate` | `void`  | Removes this trap's wrapping without destroying its lifetime.        |
| `destroy`    | `void`  | Tears the component down and releases every resource it owns.        |

#### `LockInterface`

Overlapping lifetimes share a document's compensation.

| Method    | Returns | Summary                                                                             |
| --------- | ------- | ----------------------------------------------------------------------------------- |
| `acquire` | `void`  | Acquires the shared lock, measuring and compensating only on the first acquisition. |
| `release` | `void`  | Releases this acquisition, restoring original writes after the last release.        |
| `destroy` | `void`  | Releases this acquisition and ends the lifetime.                                    |

#### `RegistryInterface`

The registry shares identities across views of one document.

| Method      | Returns               | Summary                                                                                       |
| ----------- | --------------------- | --------------------------------------------------------------------------------------------- |
| `component` | `T or undefined`      | Returns a live component accepted by the plugin's guard, or undefined.                        |
| `context`   | `ComponentContext<T>` | Returns a context for components of the plugin's kind.                                        |
| `settle`    | `T`                   | Retains a live component or replaces markup configuration when explicit options first arrive. |

#### `ComponentContext`

The context supplies lookup and creator ownership for one component kind.

| Method      | Returns          | Summary                                             |
| ----------- | ---------------- | --------------------------------------------------- |
| `component` | `T or undefined` | Returns a live sibling on the host, or undefined.   |
| `own`       | `void`           | Registers a live component on its host.             |
| `release`   | `void`           | Releases a component only while it holds the entry. |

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

The core entry exports `VeneerError`, its `VeneerErrorCode` union, and `isVeneerError` for narrowing this package's own error instances. The guard uses `instanceof`; cross-realm errors are outside its contract, and hostile proxies return false. The error carries a readonly code and optional context; browser failures use `ENGINE_DESTROY`, `ENGINE_ROOT`, `REGISTRY_CONFLICT`, `TIP_HIDDEN`, or `DROPDOWN_MENU`. See the [error contract proofs](../tests/src/core/errors.test.ts).

The `.` entry, imported as `@orkestrel/veneer`, ships the `TOKEN_NAMES` and `CLASS_NAMES` registries with their
`TokenMap`, `TokenName`, `ClassMap`, `ClassName`, and `RegistryLeaf` types, as the preceding Surface table
shows. The `bootstrap` group of `TOKEN_NAMES` holds every distinct `--bs-*` name Bootstrap 5.3.8's
bundled CSS declares in root, theme, and component rules, excluding names read only through a
`var()` fallback. Both registries hold names, not CSS values, so the entry ships no sheet, writes no
cascade layer, and has no override path. The `exports only the Bootstrap registries with names keyed by their segments`
case pins the entry; see the [core proofs](../tests/src/core/index.test.ts). The
`pins every Bootstrap registry leaf to the inventory both ways` and
`pins every Bootstrap registry leaf to the built sheet both ways` cases pin every registry leaf
to the committed inventory and the built sheet, and `pins the root subset separately` checks
root membership independently; see the
[Bootstrap sheet proofs](../tests/src/bootstrap/index.test.ts).

The `bootstrap` face of `CLASS_NAMES` holds every class name a style-rule selector of Bootstrap
5.3.8's bundled CSS reacts to, compound-only names included, such as `collapsed` and
`accordion-flush`: 2025 names, as the `reads the committed class census under the category law`
case pins; see the [setup proofs](../tests/setup.test.ts). A keyframe frame is not a selector, and
a name the engine writes that no rule declares, such as `modal-open` or the toast `hide`, is not a
member. Keys run face, then category, then the hyphen segments of the name. A numeric or digit-led segment is a quoted key. A name that another name in its category subtree extends by a hyphen segment sits under a terminal `base` key, which adds nothing, so `components.btn.base` is `btn`; a name whose own last segment is `base` writes it twice, so `utilities.lh.base.base` is `lh-base`. The category law files a name by its specificity: a modifier specific to a component is a variant and stays with the component, while a general one does not, so `btn-primary` is a component beneath `btn` and `bg-primary`, general to any background, is a utility; an engine state specific to a component, especially in its name, stays with that component, so `bs-tooltip-auto` is a component beneath `bs.tooltip`, while a general engine-set name such as `show`, `active`, `fade`, or `collapsing` is a composable. The first matching rule decides the category. A root is a name declared outside the utilities API that another declared name extends by a hyphen segment, such as `btn` or `accordion`; a root is a component even when the engine writes it, as `collapse` is, and a name that a root prefixes, or that the engine writes and that carries a root as a hyphen segment, such as `btn-primary`, `modal-static`, or `bs-popover-auto`, is a component beneath it; a utility that carries a root's name in a later segment, such as `d-table`, stays a utility. A name whose every rule declares custom properties only, such as `bg-opacity-50`, is a modifier. A name the engine adds, removes, toggles, or assigns, such as `show` or `collapsing`, is a composable. A name whose every site is in the utilities API, such as `d-md-none`, is a utility. Every other name, such as `h1`, is a component. A name with sites inside and outside the utilities API is refused, and Bootstrap 5.3.8 has none. The
`freezes every group and matches the declared inventory population` case pins every group of both
registries frozen and each registry's leaf count to the inventory; see the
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

## Browser entry

The `./browser` entry, imported as `@orkestrel/veneer/browser`, runs Bootstrap 5.3.8's JavaScript contract on Veneer's own engine. A page keeps Bootstrap's markup, classes, and `data-bs-*` attributes, and the engine serves Bootstrap's data API, plugin methods, and `*.bs.*` events without Bootstrap's JavaScript or Popper. The entry's one runtime dependency is `@orkestrel/contract`, which the package uses throughout by the user's ruling of 2026-10-02: the `carries no Bootstrap, Popper, or Vue in the packed browser graph` case reads the module graph of a packed consumer and finds none of those three; see the [distribution proofs](../tests/distribution.test.ts).

Boot a page with `createEngine(root?, options?)`, passing a `Document` or an `HTMLElement`; the root defaults to `document`. The call returns the root's `EngineInterface` scope. `options.plugins` defaults to `createBootstrapPlugins()`, which returns the plugins in Bootstrap bundle order. A repeated call ignores its options; destroy the scope to change its plugins. A repeated call over a live root returns the same scope, and a call after `destroy` boots a replacement. The scope listens for Bootstrap's delegated clicks and keys in the capture phase on the root's document, and nested roots route each interaction to the nearest live scope, so a click inside a subtree with its own scope is handled by that scope alone. Every live scope clears the open dropdowns for which it is the nearest live scope on a document click or key release, regardless of which creator owns their teardown. A page that uses factories alone has no document listeners; call `createEngine` on the document or a subtree for outside-click and key-release clearing. When the document has loaded, the scope runs Bootstrap's load-time initialization at boot; while the document is loading, the scope waits for the window's `load` event. That initialization covers carousels with `data-bs-ride="carousel"`, elements with `data-bs-spy="scroll"`, `.offcanvas.show` panels, active tab toggles, and the `[data-bs-toggle="tooltip"]` and `[data-bs-toggle="popover"]` triggers present at boot, which Bootstrap leaves to page script. `destroy` removes the scope's listeners and destroys only the components that scope created. See the [boot factory proofs](../tests/src/browser/factories.test.ts), the [boot and registry proofs](../tests/src/browser/Engine.test.ts), and the [browser composition proofs](../tests/src/browser/integration.test.ts).

The `Engine` class implements the scope. `Engine.resolve(root, plugins)` returns a live scope or creates one, while a second constructor on a live root throws `ENGINE_ROOT`. `new Registry(document)` shares document storage without boot or listeners. The registry exposes `component`, `context`, and `settle`. Each component receives a `ComponentContext` for its own kind and registers through `own`; a conflicting live component throws `REGISTRY_CONFLICT`. The component carries no plugin record. Plugin factories in `plugins.ts` construct values through `buildPlugin`, which binds construction, routes, boot, and clearing to typed contexts. The scope routes exactly its supplied list. A later same-named plugin replaces the earlier entry in its original position. Every plugin clears before its matching routes, in list order.

Create or reach a component with its plugin's factory: `createAlert`, `createButton`, `createCarousel`, `createCollapse`, `createDropdown`, `createModal`, `createOffcanvas`, `createPopover`, `createScrollspy`, `createTab`, `createToast`, or `createTooltip`. A factory takes Bootstrap's host element and typed options and returns the host's live component. The registry belongs to the document and is keyed by host element and plugin, so one element can host several plugins, and the data API and the factories share each entry: a factory called on a host that a click already initialized returns the component that click created. `RegistryInterface.settle` settles each factory call against that entry. Ownership follows the creator: a scope destroys the components its data API or boot created, while a factory-created component lives until its own `destroy` call. A call whose options are omitted or empty returns the existing component. A call with options replaces a component the boot or the data API built from markup alone: it destroys that component and builds one from the options. A later call returns the configured component and ignores its options. Each family proof pins this rule in its `replaces a markup-built lifetime with explicit hooks and keeps the configured lifetime` case, and the `settles retained, configured, replaced, and destroyed lifetimes in the registry` case pins settlement; see the [registry proofs](../tests/src/browser/Engine.test.ts).

The `Tip<P>` class implements `TipInterface<P>`. Its profile selects the options and writable content in `TipProfileMap`: `TooltipInterface` extends `TipInterface<'tooltip'>`, and `PopoverInterface` extends `TipInterface<'popover'>`. Their factories return these narrow interfaces, and each plugin guard accepts only its own profile. A delegated child retains its parent's profile. The profile contract cases prove the factory types, guards, registry separation, and independent disposal on one host; see the [tip proofs](../tests/src/browser/Tip.test.ts).

Every component carries the `ComponentInterface` members `element`, `destroyed`, and `destroy`. The alert, collapse, modal, offcanvas panel, toast, tooltip, and popover add `visible` and `phase`, a `VisibilityPhase` of `hidden`, `showing`, `shown`, or `hiding`; the dropdown adds `visible`, `menu`, `placement`, and `dismiss(event)`; `menu` is undefined when construction found no menu, and `show` then throws `VeneerError` with code `DROPDOWN_MENU`; the tooltip and popover add `enabled`, `panel`, and `placement`; the button adds `active`; the tab adds `active` and `panel`; the carousel adds `index`, `cycling`, and `sliding`; and the scrollspy adds `current`, its active link. `placement` reports the resolved `FloatingPlacement`. The methods share one vocabulary, which the Methods section lists per interface: `show`, `hide`, and `toggle`; `close` on the alert; `next`, `previous`, `select`, `start`, `pause`, and `resume` on the carousel; `update` to recompute placement or a modal's overflow compensation; `write` to replace a tip's content; `enable` and `disable` on a tip; and `refresh` on the scrollspy. `destroy` aborts pending work, releases what the component owns, and dispatches no event; afterward, the getters stay readable and the mutating methods do nothing.

Pass hooks in the `on` option. The factory binds each hook to its wire event through `bindEventMap` and unbinds it on `destroy`. The per-family event constants, including `MODAL_EVENTS` and profile-keyed `TIP_EVENTS`, map each one-word hook to Bootstrap's event name: `show`, `open` for `shown`, `hide`, `close` for `hidden`, `insert` for `inserted`, and `prevent` for `hidePrevented`; the alert's `close` and `remove` for `closed`; the carousel's `slide` and `change` for `slid`; and the scrollspy's `activate`. Each event is a `ComponentEvent`, a bubbling `CustomEvent` dispatched from the element Bootstrap dispatches it from, with a typed `detail` beside the legacy own properties Bootstrap copies onto its events (`relatedTarget`, `clickEvent`, `direction`, `from`, and `to`), so a listener written for Bootstrap reads the event unchanged. Every `.bs.` event is cancelable, as Bootstrap's are, and `preventDefault` stops work only where Bootstrap gates on it, so a `show` or `hide` hook vetoes the change as a Bootstrap listener does. The button dispatches `toggle.vn.button` after its synchronous pressed-state write, because Bootstrap's button emits no event; its `ToggleDetail` carries the written state, and cancelling the event leaves the write in place.

The options records group Bootstrap's config keys under one-word keys. `dismiss` holds `backdrop` and `escape` on a modal or an offcanvas panel, `inside` and `outside` on a dropdown, and `automatic` and `delay` on a toast; the tips group `position`, `trigger`, `delay`, `content`, and `sanitize`; the carousel groups `autoplay`; and the scrollspy groups `intersection` and `scroll`. Bootstrap's markup input comes first: `parseInput` parses `data-bs-config` and then individual `data-bs-*` attributes in Bootstrap's merge order. `parseTipInput` reads no `data-bs-config` and strips sanitizer settings. Each constructor parses markup and resolves its options once. Entity factories pass typed options; plugin construction passes `{ toggle: false }` for collapse and no explicit options for other families. The option projections, `resolveModalOptions` and its siblings, then lay the typed options over Bootstrap's defaults and the markup leaves; an omitted leaf keeps the earlier value. A mistyped markup leaf resolves to its default where Bootstrap throws a `TypeError`. A function-valued input resolves to the default leaf and a Popper callback is omitted, because both are JavaScript API that markup cannot carry; the typed `sanitize.transform` and `on` callbacks stay supported. `data-bs-popper-config` carries the serializable Popper subset that `PopperInput` describes. An explicit `sanitize.transform` replaces the built-in sanitizer, which applies Bootstrap's tag, attribute, and URI rules through `sanitizeMarkup`.

The plugin families share these mechanics. `awaitTransition` waits on the element's own CSS transitions from `getAnimations()`, ignores descendant transitions, and resolves on completion, on cancellation, at its bound of the first computed duration plus delay plus 5 ms, or on abort; it resolves at once when the element runs no transition (Bootstrap's sheet removes transitions under reduced motion), has no reduced-motion branch, and it dispatches no synthetic `transitionend`. When your own code awaits it, check your abort signal before the next write, because an aborted wait still resolves. `Backdrop` owns a backdrop node and its transitions. `Trap` wraps focus through the visible enabled descendants of a container. `Lock` shares Bootstrap's body and fixed-content scrollbar compensation across overlapping owners: the first acquisition measures, and the last release restores. `renderTip(document, options)` returns a detached tip root with sanitized template and content, moves element content under HTML mode, reads it as text otherwise, and removes falsy slots. `Tip` supplies the tooltip and popover profiles. See the [input and transition proofs](../tests/src/browser/helpers.test.ts), [backdrop proofs](../tests/src/browser/Backdrop.test.ts), [focus trap proofs](../tests/src/browser/Trap.test.ts), [scroll-lock proofs](../tests/src/browser/Lock.test.ts), and [template proofs](../tests/src/browser/helpers.test.ts).

`Placement` replaces Popper for the dropdown's dynamic menu, the tooltip, and the popover, and positions in the ordinary layer without a `popover` attribute. It pairs a unique `anchor-name` with `position-anchor`, maps the requested placement to a logical `position-area`, compiles same-axis fallbacks to `position-try-fallbacks` keywords, and writes the offset as a margin. A perpendicular keyword fallback swaps a 120 × 80 px box to 80 × 120 px, as the `measures the perpendicular keyword dimension swap warrant for constructed rules` case measures, so a perpendicular fallback compiles to a named rule in a constructed stylesheet that keeps the box's dimensions. After layout, `Placement` reads the resolved side back, writes it to `data-popper-placement`, positions the arrow at an edge-clamped anchor-relative coordinate, and runs a bounded correction for the boundary, tether, and clipping shifts that anchor positioning does not supply. `update` requests one correction after the next frame; captured scroll, resize, and observed size changes request it as well, and a scroll burst rewrites no unchanged placement. `destroy` restores the inline declarations and the placement attribute it replaced, cancels a correction task pending after its requested frame, and leaves the placement idle. The static dropdown path, `display: 'static'` or a menu in a `.navbar`, keeps `data-bs-popper="static"` and the sheet's positioning. The population cases measure every floating and arrow box within 1 px of Popper's under Bootstrap 5.3.8, across dropdown parents and alignments in both directions, tooltip and popover sides and edges, and scroll, resize, and transform motion; see the [placement proofs](../tests/src/browser/Placement.test.ts) and the [placement helper proofs](../tests/src/browser/helpers.test.ts).

Every family proof runs Bootstrap 5.3.8's own engine as the oracle. `bootstrap.bundle.js` loads with Bootstrap's sheet and the fixture markup in a same-origin child frame, so its document listeners and registry never see the test document, and the engine runs on identical markup in the test document. One scenario drives both through the same steps: clicks, keys, focus, hover, Tab traversal, scroll, resize, and method calls. At each checkpoint the recorder drains pending mutations and records every class and attribute write with its before and after values, every added and removed node with its parent, each element's tag, classes, attributes, and scroll position, the settled focus, and each event in the fixed `ORACLE_EVENTS` list in `tests/setupBrowser.ts` with its host, `cancelable`, `defaultPrevented`, and legacy payload. A generated ID compares by the relationship that references it, and a style attribute compares by property. That fixed event list bounds the instrument. The floating cases add rendered boxes. The tooltip and popover proofs compare placement through the placement departure rows rather than style readings. The harness proves the comparison with Bootstrap against a second Bootstrap frame, and an extra transient class write, a dropped event, an orphan row, and a row with a wrong value each fail it; see the [oracle harness proofs](../tests/setupBrowser.test.ts). The browser composition proofs then drive every plugin on one page through one document scope without an oracle. The browser proofs run in Chromium 153.0.8010.12 through Playwright 1.63.0.

The alert proofs compare data API dismissal with and without fade, programmatic close, a prevented close, a delegated anchor dismissing its `href` target, reduced motion, and destruction during close. Reduced motion is emulated with a `transition: none` rule on the alert. The delegated-anchor case names its completion host by selector, so the recorder keeps the completion listener after the alert leaves the document. The alert's error and synthetic-transition counts are supplemental readings from native event recorders, compared through the same departure matcher. The button proofs compare button, nested child, anchor, repeated, and method toggles, each against the `button-toggle` rows for its host tag; a missing event observation and an emitted event field whose value is absent remain distinct transcript entries. The toast proofs compare show and hide with and without animation, automatic dismissal after a 30 ms delay, the hover and focus holds, repeated show, a prevented hide, data API dismissal, and disposal during a scheduled hide. See the [alert proofs](../tests/src/browser/Alert.test.ts), [button proofs](../tests/src/browser/Button.test.ts), and [toast proofs](../tests/src/browser/Toast.test.ts).

The collapse proofs compare creation with `toggle: false`, nested accordion selection with and without a vetoed sibling hide, a prevented show through the data API, two clicks before the transition completes, and destruction during a pending expansion; a planted transient dimension write fails the comparison even when the final state agrees. The tab proofs compare tab, pill, and list toggles with disabled anchors and `AREA` default prevention, construction with absent roles, disabled neighbours with wrapped arrow, Home, and End keys, dropdown tab coupling in both directions, each veto on its dispatch host, boot initialization of an active toggle without selection events, fading panes, and destruction before a fading pane completes. See the [collapse proofs](../tests/src/browser/Collapse.test.ts) and [tab proofs](../tests/src/browser/Tab.test.ts).

The modal proofs compare show and hide through the data API and methods, disabled focus, a static backdrop, a refused Escape, a drag out of the dialog, overflow compensation through `update`, each veto, `transition: none`, overlapping modals, a saved body overflow, fixed and sticky content, destruction while opening, and the focus trap. The offcanvas proofs compare the data API, methods, scrolling with and without a backdrop, the lock without a backdrop, a static backdrop, Escape and a refused Escape, a backdrop click, each veto, overlapping panels, a responsive panel crossing its breakpoint, a panel open at load, `transition: none`, and destruction while closing. The overlay cases emulate reduced motion with a `transition: none` rule on both realms and leave the operating system preference unchanged. The load-open case delivers Bootstrap's `load` event after installing the recorder and boots the engine on identical `.offcanvas.show` markup. The recorder reads focus after the step runner drains its checkpoint. Scrollbar compensation uses the width each realm measures, and the lock proofs log that width as the `scrollbar-compensation` measurement. The `modal:overlap` rows expand the shared-lock departure into ordered transcript readings: the overlap case runs without transitions, so the shared lock skips repeated saves and the hide and show writes settle in one order. See the [modal proofs](../tests/src/browser/Modal.test.ts) and [offcanvas proofs](../tests/src/browser/Offcanvas.test.ts).

The dropdown proofs compare dynamic writes for every parent and alignment at both widths, the offset, boundary, reference, and flip inputs through the data API, and static interactions under each `autoClose` mode, forms, Tab, menu keys, the navbar, a disabled toggle, each veto, and destruction; a scoped dropdown also closes on a document click outside its boot root. The tooltip proofs compare hover, focus, simultaneous hover and focus, click, manual, and delegated triggers, a cancelled delay, re-entry, title restoration, an empty trigger, sanitized HTML content, a `sanitize.transform` replacement against Bootstrap's `sanitizeFn`, a container, a modal, a detached trigger, the show, hide, and insert vetoes, reduced motion, a missing title, and `display: none`, with manual insertion and its generated relationships. The popover proofs compare an absent header, an absent body, both, empty, text, and HTML content, the default click trigger, custom triggers, `write`, flip, destruction, and each veto. See the [dropdown proofs](../tests/src/browser/Dropdown.test.ts), [tooltip proofs](../tests/src/browser/Tip.test.ts), [popover proofs](../tests/src/browser/Tip.test.ts), and [shared tip proofs](../tests/src/browser/Tip.test.ts).

The carousel proofs compare controls, methods, queued selection, keyboard direction, wrapping, cycling, interaction holds, load-time ride initialization, and teardown against Bootstrap. CDP (the Chrome DevTools Protocol) touch emulation enables pointer gestures in both realms, and CDP emulates `prefers-reduced-motion: reduce` for the reduced-motion case. The timer and queued-selection cases use `transition: none` in both realms so that no transition deadline competes. The hidden-document case sets an own `document.hidden` value on both documents through CDP `Runtime.evaluate` and removes it afterward; the case proves the visibility gate, not the operating system's background scheduling. `pause` finishes a native transition without a synthetic host event. `destroy` restores the first owned class and attribute values and aborts pending completion, where Bootstrap leaves its pending callback live. See the [carousel proofs](../tests/src/browser/Carousel.test.ts) and the [gesture proofs](../tests/src/browser/Swipe.test.ts).

The scrollspy keeps Bootstrap's intersection algorithm for scroll direction, its `active` writes on links and their parents, and its activation events. The observer uses the element as its root when the element's computed overflow is not `visible`, and the viewport otherwise. `refresh` rereads the eligible links and visible sections; `destroy` disconnects the observer and removes the smooth-scroll listeners; `current` reads the active link. The oracle cases compare element and viewport scrolling in both directions, encoded hashes, hidden and disabled sections, nested navigation, list groups, dropdowns, observer options, smooth clicks, refresh, load initialization, and disposal; see the [section observation proofs](../tests/src/browser/Scrollspy.test.ts).

### Compose browser plugins

Compose individual plugins or replace one entry in the default collection. The replacement retains the button's toggle and emits a page-owned notification.

```ts
import {
	Button,
	buildPlugin,
	createBootstrapPlugins,
	createButtonPlugin,
	createEngine,
	createModalPlugin,
} from '@orkestrel/veneer/browser'

const root = document.createElement('section')
const selected = createEngine(root, { plugins: [createButtonPlugin(), createModalPlugin()] })
selected.destroy()
const replacement = buildPlugin({
	name: 'button',
	is: createButtonPlugin().is,
	create: (element, context) => new Button(element, context),
	routes: [
		{
			event: 'click',
			selector: '[data-bs-toggle="button"]',
			prevent: true,
			execute: (component) => {
				component.toggle()
				component.element.dispatchEvent(new Event('selection-change'))
			},
		},
	],
})
const engine = createEngine(root, { plugins: [...createBootstrapPlugins(), replacement] })
engine.destroy()
```

The browser factory proofs execute this composition and verify that a click reaches the replacement once.

### Engine departures

The following table records every deliberate difference between Bootstrap's JavaScript and the engine on identical markup; every other Bootstrap behavior a family proof exercises is the engine's contract. Read a row as: in the case the Scenario cell names, at the reading the Path cell names, Bootstrap records the Bootstrap value and the engine records the Engine value, for the reason given, as the case in the Proof cell consumes through `compareTranscripts`. The Proof cell names the test file and the case title. A family row names the checkpoint label its proof records. A label from the step runner joins the plugin, the case, the step number, and the step action, so `modal:overlap:2:click` is the overlap case's second step, a click. The Path cell joins an element path from the observed root `$` and a property after `::`, and `<absent>` marks a reading that one side does not record. A family row can also carry a supplemental reading from a native recorder, such as `$::errors` under `alert-destroy`, which the proof compares through the same matcher. A shared-mechanics row, such as `mistyped-input` or `anchor-placement`, names its subject and reading. Its Proof case consumes a supplemental comparison using the oracle's reading, or a source reading cited in Reason when the oracle exposes no reading.

| Scenario                         | Path                                                       | Bootstrap                                                                                                            | Engine                                                                                                               | Reason                                                                                                                                                                                                          | Proof                                                                                                                                                      |
| -------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lock-priority                    | body::padding-right.priority                               | normal                                                                                                               | important                                                                                                            | Lock restores the inline priority Bootstrap js/src/util/scrollbar.js:96 drops.                                                                                                                                  | Lock.test.ts: preserves inline priority that Bootstrap drops on release                                                                                    |
| dropdown:focus-destroy           | $::errors                                                  | a TypeError thrown from the disposed instance's nulled element, no event, no write                                   | returns after destroy(), no event, no write                                                                          | The engine's destroy() aborts a show in flight where Bootstrap's dispose() leaves the resumed show to throw from a nulled element.                                                                              | Dropdown.test.ts: P5 measures destruction from focus against the Bootstrap oracle                                                                          |
| scrollspy:detail                 | $::detail.related                                          | <absent>                                                                                                             | second-link                                                                                                          | Typed activation detail accompanies the unchanged legacy relatedTarget property.                                                                                                                                | Scrollspy.test.ts: proves typed detail departures in both directions                                                                                       |
| mistyped-input                   | toast::dismiss.delay                                       | TypeError                                                                                                            | 5000                                                                                                                 | A mistyped input leaf resolves to its default.                                                                                                                                                                  | helpers.test.ts: projects defaults and explicit leaves independently                                                                                       |
| input-functions                  | tip::input-callbacks                                       | Callback evaluated                                                                                                   | Default leaf                                                                                                         | Function-valued input offset, placement, title, content, customClass, and popperConfig are JavaScript API; typed sanitize.transform and on callbacks remain supported.                                          | helpers.test.ts: refuses input functions while preserving typed functions and grouped leaves                                                               |
| popper-callbacks                 | position.config::callbacks                                 | Callback retained                                                                                                    | Callback omitted                                                                                                     | onFirstUpdate and modifier fn and effect are outside the serializable input contract.                                                                                                                           | helpers.test.ts: copies serializable Popper leaves and refuses callbacks, cycles, and accessors                                                            |
| event-detail                     | event::detail                                              | Absent                                                                                                               | Typed payload                                                                                                        | One CustomEvent carries typed detail beside Bootstrap's legacy own properties.                                                                                                                                  | helpers.test.ts: hydrates legacy properties, bubbles, and carries cancellation                                                                             |
| transition-wait                  | element::synthetic-transitionend                           | Fallback event                                                                                                       | No synthetic event                                                                                                   | Native CSS transition completion is bounded by the first computed duration plus delay plus 5 ms.                                                                                                                | helpers.test.ts: observes CSS transitions synchronously after the write and bounds completion                                                              |
| transition-abort                 | element::pending-wait                                      | Pending callback                                                                                                     | Resolved without writes                                                                                              | Teardown aborts stale transition work; Bootstrap js/src/util/index.js:229-257 retains its private callback until transition completion and exposes no abort signal.                                             | helpers.test.ts: resolves the transition-none control and aborts before and during a wait                                                                  |
| registry-plugins                 | element::registered-plugins                                | One plugin                                                                                                           | Several plugins                                                                                                      | Registry identity includes the plugin namespace.                                                                                                                                                                | Engine.test.ts: keys by host and plugin across scopes and destroys only owned instances                                                                    |
| tip-boot                         | scope::tip-initialization                                  | Page script required                                                                                                 | Boot route                                                                                                           | A markup-only page can initialize tooltip and popover triggers.                                                                                                                                                 | Engine.test.ts: boots configured hosts and releases stale registrations safely                                                                             |
| overlapping-locks                | body::compensation                                         | Independent helpers                                                                                                  | Shared acquisition                                                                                                   | The first owner measures; the last release restores.                                                                                                                                                            | Lock.test.ts: shares measurement across owners and restores only on final release                                                                          |
| alert-destroy                    | $::errors                                                  | 1                                                                                                                    | 0                                                                                                                    | Destroy aborts the pending callback that dereferences Bootstrap's disposed host.                                                                                                                                | Alert.test.ts: compares destruction during close against Bootstrap disposal with a bounded no-error window                                                 |
| alert-reduced                    | $::synthetic-transitionend                                 | 1                                                                                                                    | 0                                                                                                                    | The native wait dispatches no synthetic completion event.                                                                                                                                                       | Alert.test.ts: measures the reduced-motion synthetic transition departure in both directions                                                               |
| button-toggle                    | $/button[1]::events[0].name                                | <absent>                                                                                                             | toggle.vn.button                                                                                                     | Notifies observers after the pressed-state write.                                                                                                                                                               | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].cancelable                          | <absent>                                                                                                             | true                                                                                                                 | Uses the component dispatcher; cancellation cannot undo the write.                                                                                                                                              | Button.test.ts: binds typed hooks after writes and tears them down                                                                                         |
| button-toggle                    | $/button[1]::events[0].defaultPrevented                    | <absent>                                                                                                             | false                                                                                                                | Records the notification's cancellation state.                                                                                                                                                                  | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].relatedTarget                       | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without a related target.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].clickEvent                          | <absent>                                                                                                             | false                                                                                                                | Records the notification without a closing click.                                                                                                                                                               | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].direction                           | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].from                                | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/button[1]::events[0].to                                  | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].name                                     | <absent>                                                                                                             | toggle.vn.button                                                                                                     | Notifies observers after the pressed-state write.                                                                                                                                                               | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].cancelable                               | <absent>                                                                                                             | true                                                                                                                 | Uses the component dispatcher; cancellation cannot undo the write.                                                                                                                                              | Button.test.ts: binds typed hooks after writes and tears them down                                                                                         |
| button-toggle                    | $/a[1]::events[0].defaultPrevented                         | <absent>                                                                                                             | false                                                                                                                | Records the notification's cancellation state.                                                                                                                                                                  | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].relatedTarget                            | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without a related target.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].clickEvent                               | <absent>                                                                                                             | false                                                                                                                | Records the notification without a closing click.                                                                                                                                                               | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].direction                                | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].from                                     | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| button-toggle                    | $/a[1]::events[0].to                                       | <absent>                                                                                                             | <absent>                                                                                                             | Records the notification without slide properties.                                                                                                                                                              | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles                                                                           |
| saved-attributes                 | body::data-bs-overflow                                     | Saved attribute removed                                                                                              | Original attribute restored                                                                                          | A lock restores the attribute it replaced.                                                                                                                                                                      | Lock.test.ts: keeps an unrelated document unlocked and preserves existing save attributes                                                                  |
| modal:overlap:2:click            | $::writes[1].data-bs-overflow.before                       | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[1].data-bs-overflow.after                        | hidden                                                                                                               | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[2].data-bs-padding-right.before                  | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[2].data-bs-padding-right.after                   | 0px                                                                                                                  | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[3].class.before                                  | ["modal-open"]                                                                                                       | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[3].class.after                                   | ["modal-open"]                                                                                                       | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[4].added[0]                               | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]}                                                | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[5].class.before                           | ["fade","modal-backdrop"]                                                                                            | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[5].class.after                            | ["fade","modal-backdrop","show"]                                                                                     | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[6].style.before                           | [["display","block",""]]                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[6].style.after                            | [["display","none",""]]                                                                                              | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[7].aria-hidden.before                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[7].aria-hidden.after                      | true                                                                                                                 | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[8].aria-modal.before                      | true                                                                                                                 | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[8].aria-modal.after                       | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[9].role.before                            | dialog                                                                                                               | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[9].role.after                             | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[10].class.before                          | ["fade","modal-backdrop","show"]                                                                                     | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[10].class.after                           | ["fade","modal-backdrop"]                                                                                            | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[11].style.before                          | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[11].style.after                           | [["display","block",""]]                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[12].aria-hidden.before                    | true                                                                                                                 | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[12].aria-hidden.after                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[13].aria-modal.before                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[13].aria-modal.after                      | true                                                                                                                 | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[14].role.before                           | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[14].role.after                            | dialog                                                                                                               | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[15].class.before                          | ["fade","modal"]                                                                                                     | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[15].class.after                           | ["fade","modal","show"]                                                                                              | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[16].removed[0]                            | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]}                                                       | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[17].class.before                                 | ["modal-open"]                                                                                                       | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[17].class.after                                  | []                                                                                                                   | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[18].data-bs-overflow.before                      | hidden                                                                                                               | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[18].data-bs-overflow.after                       | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[19].data-bs-padding-right.before                 | 0px                                                                                                                  | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[19].data-bs-padding-right.after                  | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[1].class.before                                  | <absent>                                                                                                             | ["modal-open"]                                                                                                       | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[1].class.after                                   | <absent>                                                                                                             | ["modal-open"]                                                                                                       | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[2].added[0]                               | <absent>                                                                                                             | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]}                                                | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[3].class.before                           | <absent>                                                                                                             | ["fade","modal-backdrop"]                                                                                            | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[4]::writes[3].class.after                            | <absent>                                                                                                             | ["fade","modal-backdrop","show"]                                                                                     | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[4].style.before                           | <absent>                                                                                                             | [["display","block",""]]                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[4].style.after                            | <absent>                                                                                                             | [["display","none",""]]                                                                                              | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[5].aria-hidden.before                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[5].aria-hidden.after                      | <absent>                                                                                                             | true                                                                                                                 | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[6].aria-modal.before                      | <absent>                                                                                                             | true                                                                                                                 | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[6].aria-modal.after                       | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[7].role.before                            | <absent>                                                                                                             | dialog                                                                                                               | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[1]::writes[7].role.after                             | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[8].class.before                           | <absent>                                                                                                             | ["fade","modal-backdrop","show"]                                                                                     | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[8].class.after                            | <absent>                                                                                                             | ["fade","modal-backdrop"]                                                                                            | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[3]::writes[9].removed[0]                             | <absent>                                                                                                             | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]}                                                       | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[10].style.before                          | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[10].style.after                           | <absent>                                                                                                             | [["display","block",""]]                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[11].aria-hidden.before                    | <absent>                                                                                                             | true                                                                                                                 | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[11].aria-hidden.after                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[12].aria-modal.before                     | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[12].aria-modal.after                      | <absent>                                                                                                             | true                                                                                                                 | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[13].role.before                           | <absent>                                                                                                             | <absent>                                                                                                             | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[13].role.after                            | <absent>                                                                                                             | dialog                                                                                                               | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[14].class.before                          | <absent>                                                                                                             | ["fade","modal"]                                                                                                     | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $/div[2]::writes[14].class.after                           | <absent>                                                                                                             | ["fade","modal","show"]                                                                                              | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[15].class.before                                 | <absent>                                                                                                             | ["modal-open"]                                                                                                       | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:overlap:2:click            | $::writes[15].class.after                                  | <absent>                                                                                                             | []                                                                                                                   | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order.                                                                                          | Modal.test.ts: matches Bootstrap for overlap                                                                                                               |
| modal:destroy opening:2:call     | $::class                                                   | ["modal-open"]                                                                                                       | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::style                                                   | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[1].style.before                                  | <absent>                                                                                                             | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[1].style.after                                   | <absent>                                                                                                             | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[2].style.before                                  | <absent>                                                                                                             | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[2].style.after                                   | <absent>                                                                                                             | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[3].class.before                           | <absent>                                                                                                             | ["fade","modal"]                                                                                                     | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[3].class.after                            | <absent>                                                                                                             | ["fade","modal"]                                                                                                     | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[4].style.before                           | <absent>                                                                                                             | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[4].style.after                            | <absent>                                                                                                             | [["display","none",""]]                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[5].aria-hidden.before                     | <absent>                                                                                                             | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::writes[5].aria-hidden.after                      | <absent>                                                                                                             | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[6].class.before                                  | <absent>                                                                                                             | ["modal-open"]                                                                                                       | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $::writes[6].class.after                                   | <absent>                                                                                                             | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| modal:destroy opening:2:call     | $/div[1]::style                                            | <absent>                                                                                                             | [["display","none",""]]                                                                                              | Teardown aborts completion and releases owned state.                                                                                                                                                            | Modal.test.ts: matches Bootstrap for destroy opening                                                                                                       |
| offcanvas:destroy closing:3:call | $::style                                                   | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::class                                 | ["hiding","offcanvas","offcanvas-start","show"]                                                                      | ["offcanvas","offcanvas-start"]                                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::aria-modal                            | true                                                                                                                 | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::role                                  | dialog                                                                                                               | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $::writes[1].style.before                                  | <absent>                                                                                                             | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]]                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $::writes[1].style.after                                   | <absent>                                                                                                             | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $::writes[2].style.before                                  | <absent>                                                                                                             | [["padding-right","0px",""]]                                                                                         | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $::writes[2].style.after                                   | <absent>                                                                                                             | []                                                                                                                   | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[3].class.before                | <absent>                                                                                                             | ["hiding","offcanvas","offcanvas-start","show"]                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[3].class.after                 | <absent>                                                                                                             | ["offcanvas","offcanvas-start"]                                                                                      | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[4].aria-modal.before           | <absent>                                                                                                             | true                                                                                                                 | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[4].aria-modal.after            | <absent>                                                                                                             | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[5].role.before                 | <absent>                                                                                                             | dialog                                                                                                               | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| offcanvas:destroy closing:3:call | $/section[1]/div[1]::writes[5].role.after                  | <absent>                                                                                                             | <absent>                                                                                                             | Teardown aborts completion and releases owned state.                                                                                                                                                            | Offcanvas.test.ts: matches Bootstrap for destroy closing                                                                                                   |
| collapse-destroy                 | $/a[1]::class                                              | []                                                                                                                   | <absent>                                                                                                             | Teardown restores the trigger.                                                                                                                                                                                  | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/a[1]::aria-expanded                                      | true                                                                                                                 | <absent>                                                                                                             | Teardown restores the trigger.                                                                                                                                                                                  | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::class                                     | ["collapsing"]                                                                                                       | ["collapse"]                                                                                                         | Teardown restores the panel.                                                                                                                                                                                    | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::style                                     | [["height","48px",""]]                                                                                               | <absent>                                                                                                             | Teardown restores the panel.                                                                                                                                                                                    | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::writes[0].class.before                    | <absent>                                                                                                             | ["collapsing"]                                                                                                       | Teardown restores the panel.                                                                                                                                                                                    | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::writes[0].class.after                     | <absent>                                                                                                             | ["collapse"]                                                                                                         | Teardown restores the panel.                                                                                                                                                                                    | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::writes[1].style.before                    | <absent>                                                                                                             | [["height","48px",""]]                                                                                               | Teardown restores the panel.                                                                                                                                                                                    | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/div[1]/div[1]::writes[1].style.after                     | <absent>                                                                                                             | <absent>                                                                                                             | Teardown records removal of the inline dimension.                                                                                                                                                               | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/a[1]::writes[2].class.before                             | <absent>                                                                                                             | []                                                                                                                   | Teardown restores the trigger.                                                                                                                                                                                  | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/a[1]::writes[2].class.after                              | <absent>                                                                                                             | <absent>                                                                                                             | Teardown records removal of the trigger class attribute.                                                                                                                                                        | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/a[1]::writes[3].aria-expanded.before                     | <absent>                                                                                                             | true                                                                                                                 | Teardown restores the trigger.                                                                                                                                                                                  | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroy                 | $/a[1]::writes[3].aria-expanded.after                      | <absent>                                                                                                             | <absent>                                                                                                             | Teardown records removal of the trigger ARIA attribute.                                                                                                                                                         | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroyed               | $/a[1]::class                                              | []                                                                                                                   | <absent>                                                                                                             | Aborted completion preserves the restored trigger.                                                                                                                                                              | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroyed               | $/a[1]::aria-expanded                                      | true                                                                                                                 | <absent>                                                                                                             | Aborted completion preserves the restored trigger.                                                                                                                                                              | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroyed               | $/div[1]/div[1]::class                                     | ["collapsing"]                                                                                                       | ["collapse"]                                                                                                         | Aborted completion preserves the restored panel.                                                                                                                                                                | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| collapse-destroyed               | $/div[1]/div[1]::style                                     | [["height","48px",""]]                                                                                               | <absent>                                                                                                             | Aborted completion preserves the restored panel.                                                                                                                                                                | Collapse.test.ts: compares destruction during a pending expansion with a bounded no-write window                                                           |
| tab-destroy                      | $/div[1]/button[1]::class                                  | ["active","nav-link"]                                                                                                | ["nav-link"]                                                                                                         | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::aria-selected                          | true                                                                                                                 | false                                                                                                                | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[2]::class                                            | ["active","fade","tab-pane"]                                                                                         | ["fade","tab-pane"]                                                                                                  | Teardown restores the pane.                                                                                                                                                                                     | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[0].aria-selected.before         | <absent>                                                                                                             | true                                                                                                                 | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[0].aria-selected.after          | <absent>                                                                                                             | false                                                                                                                | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[1].tabindex.before              | <absent>                                                                                                             | <absent>                                                                                                             | Teardown records restoration of the toggle's tabindex.                                                                                                                                                          | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[1].tabindex.after               | <absent>                                                                                                             | -1                                                                                                                   | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[2].class.before                 | <absent>                                                                                                             | ["active","nav-link"]                                                                                                | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::writes[2].class.after                  | <absent>                                                                                                             | ["nav-link"]                                                                                                         | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[2]::writes[3].class.before                           | <absent>                                                                                                             | ["active","fade","tab-pane"]                                                                                         | Teardown restores the pane.                                                                                                                                                                                     | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[2]::writes[3].class.after                            | <absent>                                                                                                             | ["fade","tab-pane"]                                                                                                  | Teardown restores the pane.                                                                                                                                                                                     | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroy                      | $/div[1]/button[1]::tabindex                               | <absent>                                                                                                             | -1                                                                                                                   | Teardown restores the toggle.                                                                                                                                                                                   | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[2]::writes[0].class.before                           | ["active","fade","tab-pane"]                                                                                         | <absent>                                                                                                             | Teardown aborts the stale completion write.                                                                                                                                                                     | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[2]::writes[0].class.after                            | ["active","fade","show","tab-pane"]                                                                                  | <absent>                                                                                                             | Teardown aborts the stale completion write.                                                                                                                                                                     | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[1]/button[1]::class                                  | ["active","nav-link"]                                                                                                | ["nav-link"]                                                                                                         | Aborted completion preserves the restored toggle.                                                                                                                                                               | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[1]/button[1]::aria-selected                          | true                                                                                                                 | false                                                                                                                | Aborted completion preserves the restored toggle.                                                                                                                                                               | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[2]::class                                            | ["active","fade","show","tab-pane"]                                                                                  | ["fade","tab-pane"]                                                                                                  | Aborted completion preserves the restored pane.                                                                                                                                                                 | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| tab-destroyed                    | $/div[1]/button[1]::tabindex                               | <absent>                                                                                                             | -1                                                                                                                   | Aborted completion preserves the restored toggle.                                                                                                                                                               | Tab.test.ts: compares destruction before a fading pane completes with a bounded no-write window                                                            |
| anchor-placement                 | floating::style                                            | Popper position/inset/margin/transform writes                                                                        | Fixed ordinary-layer anchor pair, logical position-area, fallbacks, margin, measured width, and translate correction | Anchor areas replace Popper positioning; preserving pre-area width prevents shrink-wrapping.                                                                                                                    | Placement.test.ts: proves the anchor-placement and inline-arrow style departures in both implementations                                                   |
| inline-arrow                     | arrow::style                                               | Absolute positioning with transform coordinates                                                                      | Absolute positioning with physical left or top coordinates                                                           | The anchor-relative coordinate is edge-clamped after the resolved placement attribute is written.                                                                                                               | Placement.test.ts: proves the anchor-placement and inline-arrow style departures in both implementations                                                   |
| config-popover-flip              | floating::box                                              | Initial (401,269,155.984375,107.1875,556.984375,376.1875); settled (401,265,155.984375,107.1875,556.984375,372.1875) | Settled (401.03125,265.40625,155.96875,107.1875,557,372.59375)                                                       | A popperConfig modifier list replaces Bootstrap's early-placement and arrow modifiers; equality uses the oracle after one update, and the engine omits the transient. Box order: x,y,width,height,right,bottom. | Placement.test.ts: records the config-popover-flip transient departure and compares the settled box                                                        |
| popper-visibility-attributes     | floating::data-popper-reference-hidden,data-popper-escaped | Popper hide modifier attributes present for a clipped reference and escaped box                                      | Absent                                                                                                               | Bootstrap's sheet targets neither metadata attribute.                                                                                                                                                           | Placement.test.ts: proves Popper visibility metadata is absent from the Bootstrap sheet and engine                                                         |
| placement-restore                | floating::teardown                                         | Popper clears owned properties and the placement attribute                                                           | Original inline values, priorities, and placement attribute restored                                                 | The anchor lifetime owns reversible writes and cancels its pending frame and correction task.                                                                                                                   | Placement.test.ts: proves placement-restore preserves declarations that Popper clears; restores every owned property and placement attribute, populated=%s |
| carousel-pause                   | $::synthetic-transitionend                                 | 1                                                                                                                    | 0                                                                                                                    | Pause finishes the native transition without a synthetic event; Bootstrap emits on the carousel host.                                                                                                           | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-pause                   | $::typed-detail                                            | false                                                                                                                | true                                                                                                                 | Typed detail accompanies the legacy own properties.                                                                                                                                                             | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::class                           | []                                                                                                                   | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::class                           | ["active"]                                                                                                           | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::aria-current                    | true                                                                                                                 | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[1]::class                              | ["carousel-item"]                                                                                                    | ["active","carousel-item"]                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[2]::class                              | ["active","carousel-item","carousel-item-start"]                                                                     | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[3]::class                              | ["carousel-item","carousel-item-next","carousel-item-start"]                                                         | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::writes[0].class.before          | <absent>                                                                                                             | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::writes[0].class.after           | <absent>                                                                                                             | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::writes[1].aria-current.before   | <absent>                                                                                                             | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::writes[1].aria-current.after    | <absent>                                                                                                             | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[2]::writes[2].class.before          | <absent>                                                                                                             | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[2]::writes[2].class.after           | <absent>                                                                                                             | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[2]::writes[3].class.before             | <absent>                                                                                                             | ["active","carousel-item","carousel-item-start"]                                                                     | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[2]::writes[3].class.after              | <absent>                                                                                                             | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[1]::writes[4].class.before             | <absent>                                                                                                             | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[1]::writes[4].class.after              | <absent>                                                                                                             | ["active","carousel-item"]                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::writes[5].class.before          | <absent>                                                                                                             | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::writes[5].class.after           | <absent>                                                                                                             | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::writes[6].aria-current.before   | <absent>                                                                                                             | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[3]::writes[6].aria-current.after    | <absent>                                                                                                             | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[3]::writes[7].class.before             | <absent>                                                                                                             | ["carousel-item","carousel-item-next","carousel-item-start"]                                                         | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[2]/div[3]::writes[7].class.after              | <absent>                                                                                                             | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroy                 | $/div[1]/div[1]/button[1]::aria-current                    | <absent>                                                                                                             | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[3]::writes[0].class.before             | ["carousel-item","carousel-item-next","carousel-item-start"]                                                         | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[3]::writes[0].class.after              | ["carousel-item"]                                                                                                    | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[3]::writes[1].class.before             | ["carousel-item"]                                                                                                    | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[3]::writes[1].class.after              | ["active","carousel-item"]                                                                                           | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[2]::writes[2].class.before             | ["active","carousel-item","carousel-item-start"]                                                                     | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[2]::writes[2].class.after              | ["carousel-item"]                                                                                                    | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[1]/button[1]::class                           | []                                                                                                                   | ["active"]                                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[1]/button[3]::class                           | ["active"]                                                                                                           | []                                                                                                                   | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[1]/button[3]::aria-current                    | true                                                                                                                 | <absent>                                                                                                             | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[1]::class                              | ["carousel-item"]                                                                                                    | ["active","carousel-item"]                                                                                           | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[2]/div[3]::class                              | ["active","carousel-item"]                                                                                           | ["carousel-item"]                                                                                                    | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| carousel-destroyed               | $/div[1]/div[1]/button[1]::aria-current                    | <absent>                                                                                                             | true                                                                                                                 | Destruction restores owned classes and attributes and aborts late completion.                                                                                                                                   | Carousel.test.ts: records pause, typed detail, and destruction departures with a bounded no-event window                                                   |
| dropdown:placement               | reference::anchor                                          | false                                                                                                                | true                                                                                                                 | Inherits anchor-placement: the reference owns an anchor name.                                                                                                                                                   | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:placement               | floating::position                                         | absolute                                                                                                             | fixed                                                                                                                | Inherits anchor-placement: the menu uses ordinary-layer fixed anchors.                                                                                                                                          | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:placement               | floating::transform                                        | true                                                                                                                 | false                                                                                                                | Inherits anchor-placement: correction uses translate instead of Popper transform.                                                                                                                               | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:placement               | floating::area                                             | false                                                                                                                | true                                                                                                                 | Inherits anchor-placement: the menu resolves a logical anchor area.                                                                                                                                             | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:detail                  | $::typed-detail                                            | false                                                                                                                | true                                                                                                                 | Typed detail accompanies the unchanged legacy relatedTarget.                                                                                                                                                    | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:restore                 | floating::position                                         | <absent>                                                                                                             | relative                                                                                                             | Inherits placement-restore: destruction restores the menu's original declarations.                                                                                                                              | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:restore                 | floating::top                                              | <absent>                                                                                                             | 11px                                                                                                                 | Inherits placement-restore: destruction restores the menu's original declarations.                                                                                                                              | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| dropdown:restore                 | floating::placement                                        | <absent>                                                                                                             | original                                                                                                             | Inherits placement-restore: destruction restores the menu's original attribute.                                                                                                                                 | Dropdown.test.ts: proves placement and typed detail departures in both directions                                                                          |
| tooltip:show                     | $/div[1]::writes[2].class.before                           | ["bs-tooltip-auto","tooltip"]                                                                                        | <absent>                                                                                                             | Synchronous placement precedes show; Popper places after show in a microtask. Write indices omit inherited placement styles.                                                                                    | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[2].class.after                            | ["bs-tooltip-auto","show","tooltip"]                                                                                 | <absent>                                                                                                             | Synchronous placement precedes show.                                                                                                                                                                            | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[3].data-popper-placement.before           | <absent>                                                                                                             | <absent>                                                                                                             | Bootstrap has this write; the engine has no reading at this index.                                                                                                                                              | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[3].data-popper-placement.after            | top                                                                                                                  | <absent>                                                                                                             | Popper's preSetPlacement runs after show.                                                                                                                                                                       | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[4].data-popper-placement.before           | top                                                                                                                  | <absent>                                                                                                             | Popper's applyStyles repeats the attribute; Placement writes only a changed side.                                                                                                                               | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[4].data-popper-placement.after            | top                                                                                                                  | <absent>                                                                                                             | Popper's applyStyles repeats the attribute.                                                                                                                                                                     | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[2].data-popper-placement.before           | <absent>                                                                                                             | <absent>                                                                                                             | The engine has this write; Bootstrap has no reading at this index.                                                                                                                                              | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[2].data-popper-placement.after            | <absent>                                                                                                             | top                                                                                                                  | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[3].class.before                           | <absent>                                                                                                             | ["bs-tooltip-auto","tooltip"]                                                                                        | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| tooltip:show                     | $/div[1]::writes[3].class.after                            | <absent>                                                                                                             | ["bs-tooltip-auto","show","tooltip"]                                                                                 | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[2].class.before                           | ["bs-popover-auto","popover"]                                                                                        | <absent>                                                                                                             | Synchronous placement precedes show; Popper places after show in a microtask. Write indices omit inherited placement styles.                                                                                    | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[2].class.after                            | ["bs-popover-auto","popover","show"]                                                                                 | <absent>                                                                                                             | Synchronous placement precedes show.                                                                                                                                                                            | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[3].data-popper-placement.before           | <absent>                                                                                                             | <absent>                                                                                                             | Bootstrap has this write; the engine has no reading at this index.                                                                                                                                              | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[3].data-popper-placement.after            | right                                                                                                                | <absent>                                                                                                             | Popper's preSetPlacement runs after show.                                                                                                                                                                       | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[4].data-popper-placement.before           | right                                                                                                                | <absent>                                                                                                             | Popper's applyStyles repeats the attribute; Placement writes only a changed side.                                                                                                                               | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[4].data-popper-placement.after            | right                                                                                                                | <absent>                                                                                                             | Popper's applyStyles repeats the attribute.                                                                                                                                                                     | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[2].data-popper-placement.before           | <absent>                                                                                                             | <absent>                                                                                                             | The engine has this write; Bootstrap has no reading at this index.                                                                                                                                              | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[2].data-popper-placement.after            | <absent>                                                                                                             | right                                                                                                                | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[3].class.before                           | <absent>                                                                                                             | ["bs-popover-auto","popover"]                                                                                        | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |
| popover:show                     | $/div[1]::writes[3].class.after                            | <absent>                                                                                                             | ["bs-popover-auto","popover","show"]                                                                                 | Placement resolves synchronously before show.                                                                                                                                                                   | Tip.test.ts: matches manual insertion, generated relationships, and removal                                                                                |

Each family proof selects its rows by scenario prefix and reads the table in both directions: a difference that no row declares fails the comparison, and a row that no difference uses fails it as unused. The family proofs add controls that delete a row, alter its value, or plant an extra write or row, and each control fails the comparison. The destruction rows compare immediate disposal, and separate unit cases prove that no completion event fires late.

The entry ships stage A of the engine: every plugin on Bootstrap's own markup, classes, and data attributes, proven equal to the oracle for the cases the family proofs drive, subject to this table. Stage B is a later chunk implemented as same-named plugin replacements. Tip boot initialization stays in the default tooltip and popover plugins under the `tip-boot` departure; omit those plugins or replace them with plugins without `boot` to disable it. The boot scope retains the `Engine` name.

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
`$layered: false` from the packed install, and the result equals `bootstrap.css` after one round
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
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

In Chromium, that statement is the built sheet's first rule and its only layer statement, and no
layer block sits outside `bootstrap`, including no `base` block. The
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

## Tailwind compatibility sheet

The `./tailwindcss` sheet ships only the compatibility changes that keep real Tailwind's styles
aligned with Bootstrap instead of fighting it. It recreates no Tailwind rule and re-exports no
Tailwind: you supply Tailwind, and the later Load real Tailwind section gives the recipe. The sheet
carries the order statement, one exclusion statement, and the preflight mirror in the `base` layer,
and no other rule. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the
order statement as the first rule, the `base` layer as the only layer block and the home of every
declaration, and no `--bs-*` declaration; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

Import the built sheet from CSS:

```css
@import '@orkestrel/veneer/tailwindcss';
```

The exclusion takes effect only when Tailwind compiles the Veneer sheet inside your Tailwind
entry. A built sheet you link beside a separately compiled Tailwind sheet, or compile through
Sass, carries an `@source` statement the browser drops, so Tailwind's `collapse` rule hides
`.collapse.show` there.

Compile it from Sass:

```scss
@use '@orkestrel/veneer/tailwindcss/scss';
```

The sheet opens with the shared order statement:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

Directly after the order statement, one `@source not inline(...)` statement names every Bootstrap
class name, the 2025 members of the `CLASS_NAMES.bootstrap` group sorted by code unit. Real
Tailwind reads the statement and generates none of those names, so a Bootstrap class keeps
Bootstrap's rule. The
`excludes every Bootstrap name in one directive and exposes no source rule in CSSOM` case reads the
statement's names equal to the registry, with a dropped and an appended name as controls, and finds
no `@source` rule in the adopted sheet; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts). The
`pins the exclusion statement byte for byte directly after the order statement` case pins the same
25082-byte statement in the `_tokens.scss` partial and in the built sheet; see the
[conformance proofs](../tests/conformance.test.ts).

The statement names every Bootstrap class name, not only the names Tailwind generates by default,
because your `@theme` block or `@utility` rule can make Tailwind generate another Bootstrap name.
With a `--color-primary` token in an `@theme` block and an `@utility btn` rule, the recipe still
emits neither the `bg-primary` class nor the `btn` class and keeps the `px-8` class, as the
`excludes theme-generated and user-defined Bootstrap names` case pins; see the
[conformance proofs](../tests/conformance.test.ts).

The sheet declares no class name in a style-rule selector; the exclusion statement names classes
and is not a style rule. The `declares no class name` case reads an empty CSSOM class census, with a
planted `.btn` rule and a planted `.collapse` rule as controls; see the
[Tailwind compatibility proofs](../tests/src/tailwindcss/index.test.ts).

The preflight mirror in the `_reset.scss` partial repeats every normal declaration of Tailwind's
compiled preflight inside the `base` layer, in preflight's order, with every value replaced by
`revert-layer`. An important declaration is never mirrored because a layered important
declaration outranks every unlayered one. The exemption table names preflight's `[hidden]` rule
and its departure: a `.d-*` utility on a hidden element shows nothing under the recipe. Under the
recipe the mirror follows preflight in the same layer and wins by source order. Its normal
declarations lose to every `bootstrap` layer rule and to every unlayered rule of yours. The
`pins the complete mirror after one Sass round trip with exemptions read both ways` case pins the
mirror to the record's preflight, with a dropped rule, a changed value, and an unnamed omission as
controls; see the [conformance proofs](../tests/conformance.test.ts). The
`keeps the thumbnail max-width beside a counter and lets an unlayered consumer win` case reads an
`.img-thumbnail` image keeping `max-width: 100%` beside a `revert-layer` declaration in the `base`
layer, and an unlayered `img` rule winning with `50%`; see the
[composition proofs](../tests/integration.test.ts).

A `revert-layer` value rolls the cascade back to the layers before `base`, so a value from the
`reset` layer and the presentational hint of an HTML attribute survive the mirror, where a `revert`
value rolls back to the user origin and discards both. The
`keeps a reset layer value under the recipe and rejects a revert mirror` case reads an `img`
element's `display: block` and a `ul` element's `list-style-type: square` from the `reset` layer
under the recipe. The
`keeps the height attribute of a sized image under the recipe and rejects a revert mirror` case
reads `24px` from an image's `height` attribute beside a `96px` width rule. A `revert` declaration
in the `base` layer is the control of each and reads `inline`, `disc`, and `48px`; see the
[composition proofs](../tests/integration.test.ts). Where no earlier layer and no attribute sets a
value, the rollback reaches the user origin, so a user style sheet, where the browser applies one,
supplies the value instead of the user-agent sheet. Every proof in this section runs without a user
style sheet.

The mirror omits only a declaration that the following exemption table names, and each row keeps
that preflight declaration in force. The table records the departure for Tailwind 4.3.3:

| Selector                                     | Property  | Condition | Reason                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------- | --------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[hidden]:where(:not([hidden=until-found]))` | `display` |           | preflight's important declaration outranks Bootstrap's unlayered `[hidden]` and `.d-*` important rules whatever a mirrored value says, and an important `revert` in its place unhides every hidden element (Chromium reads `block`); kept, so a hidden element stays hidden under the recipe and a `.d-*` utility on a hidden element shows nothing where Bootstrap alone shows it |

The `pins the complete mirror after one Sass round trip with exemptions read both ways` case reads
the table in both directions: a planted `small` `font-size` row changes the expected mirror, and a
built mirror missing a declaration that no row names fails. Removing the `[hidden]` exemption
row makes the mirror collector refuse the important declaration. The
`keeps hidden elements hidden and records the display utility departure` case reads `none` on a
hidden element under the recipe and Bootstrap alone, `none` under the recipe against `flex` alone
on a hidden `.d-flex` element, and `block` with the important mirror restored; see the
[composition proofs](../tests/integration.test.ts). The
`reads only the unique preflight table and refuses malformed rows` case reads the cells as the
Departures table reads them and refuses a second table in this section; see the
[setup proofs](../tests/setup.test.ts).

A Tailwind utility or markup that relies on a preflight declaration does not receive it under the
recipe, because the mirror reverts that declaration. A bare `img` element computes
`display: inline` rather than preflight's `block`, and a bare `ul` element computes
`list-style-type: disc` rather than `none`, as lifted Bootstrap alone computes them. The
`restores bare images and lists to lifted Bootstrap and rejects a removed mirror` case pins both
readings, with the mirror removed as the control; see the
[composition proofs](../tests/integration.test.ts). Restore a declaration you rely on with your own
unlayered rule, which wins over the mirror. Veneer keeps a preflight declaration only through a row
in the exemption table, never by omitting preflight.

Your overrides over the sheet resolve as the following table states:

| Override                                    | Result                                        | Proof                                                                                                                                                    |
| ------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An unlayered normal rule at any specificity | Wins over every rule the sheet writes         | `lets an unlayered rule beat both faces (consumer position: %s)` and `keeps the thumbnail max-width beside a counter and lets an unlayered consumer win` |
| A rule in a layer later in the order        | Wins over an earlier layer at any specificity | `resolves the same cascade in all 24 sheet permutations`                                                                                                 |

## Styles sheet

The `./styles` sheet is Veneer's own layer: it records additions against the Bootstrap pin and
copies neither the Bootstrap cascade nor the Tailwind map. It can declare a Bootstrap class name to
record an addition, and that rule wins over Bootstrap's rule by layer order. The built sheet
carries no theme pack; import the `./styles/themes` sheet for packs. The sheet carries the order
statement, as the `ships its declared order and writes no foreign layer or Bootstrap declarations`
case pins; see the [styles proofs](../tests/src/styles/index.test.ts).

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
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme`, `reset`, `elements`, `components`, `surfaces`, `composables`,
`modifiers`, and `utilities` layers, and it never writes the `base` or `bootstrap` layer. The
`ships its declared order and writes no foreign layer or Bootstrap declarations` case pins the order
and the owned layers; see the [styles proofs](../tests/src/styles/index.test.ts). The
`ships the shared order with only theme blocks and no fabricated defaults` case pins that the built
`./styles` sheet carries no `data-vn-theme` selector; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts). The
`resolves the same cascade in all 24 sheet permutations` case pins that a `surfaces` rule wins over
a `bootstrap` rule on the same class in every load order.

Your overrides over the sheet resolve as the following table states:

| Override                                    | Result                                        | Proof                                                            |
| ------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| An unlayered normal rule at any specificity | Wins over every rule the sheet writes         | `lets an unlayered rule beat both faces (consumer position: %s)` |
| A rule in a layer later in the order        | Wins over an earlier layer at any specificity | `resolves the same cascade in all 24 sheet permutations`         |

## Theme packs

The `./styles/themes` sheet ships the theme packs, compiled apart from the `./styles` sheet. The
default pack answers the `data-vn-theme="default"` attribute and emits no declaration from its empty
light and dark maps, as the `ships the shared order with only theme blocks and no fabricated defaults`
case pins; see the [theme pack proofs](../tests/src/styles/themes/index.test.ts). Every pack is opt-in: set the
`data-vn-theme` attribute to a pack's name on an element to apply that pack to the element and its
subtree.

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
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
```

The sheet writes the `theme` layer alone. The `theme` layer follows the `bootstrap` layer, so a
pack's `--bs-*` value wins over Bootstrap's declaration on the same element by layer alone. The
`ships the shared order with only theme blocks and no fabricated defaults` case pins the order, the
single layer, and the empty default pack. The
`beats Bootstrap on a dark pack root by layer (pack first: %s)` case pins the layer win, and the
`loses to Bootstrap when the pack uses reset (pack first: %s)` case is its control; see the
[theme pack proofs](../tests/src/styles/themes/index.test.ts).

Inside a pack root, the pack follows the nearest `data-bs-theme` attribute, as the following list
states:

- A pack root takes the pack's light values, and a pack root that carries `data-bs-theme="dark"`
  takes its dark values. The `beats Bootstrap on a dark pack root by layer (pack first: %s)` case
  pins the dark root.
- A descendant with `data-bs-theme="dark"` takes the dark values, and a `data-bs-theme="light"`
  descendant inside it returns to the light values. The
  `resolves light, dark, and nested light islands (pack first: %s)` case pins both islands.
- A nested `data-vn-theme` element stops the outer pack's selectors. The boundary stops selectors,
  not inheritance: a token the inner pack omits inherits the outer pack's value, so every pack
  declares its complete defaults. The
  `stops selectors at a nested pack but keeps inheritance (pack first: %s)` case pins the limit.
- A pack root inside a dark ancestor carries its own `data-bs-theme="dark"` attribute, or it
  renders light, because the pack's light values sit on the pack root itself. The
  `requires dark on the pack root inside a dark ancestor (pack first: %s)` case pins the rule.
- An element that carries `data-bs-theme` outside every pack root receives Bootstrap's modes and no
  pack value. The `requires a pack opt-in (pack first: %s)` case pins the opt-in.

Your overrides over a pack resolve as the following table states:

| Override                                         | Result                                                   | Proof                                                                     |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| An unlayered token declaration                   | Wins over the pack value at any specificity              | `resolves consumer overrides (consumer first: %s)`                        |
| A nested `data-vn-theme` root                    | Stops the outer pack's selectors; omitted tokens inherit | `stops selectors at a nested pack but keeps inheritance (pack first: %s)` |
| A `data-bs-theme` attribute inside the pack root | Switches between the pack's light and dark values        | `resolves light, dark, and nested light islands (pack first: %s)`         |

A custom property is a normal declaration, so the unlayered row follows the unlayered normal row
the consumer case pins against the `bootstrap` layer; see the
[composition proofs](../tests/integration.test.ts).

## Composition

Every Veneer sheet opens with the same order statement. The first statement a page reads fixes the
order, and a later statement cannot move an existing layer, so whichever Veneer sheet loads first
fixes the order and the others add nothing. The
`resolves the same cascade in all 24 sheet permutations` case loads the Bootstrap, Tailwind
compatibility, styles, and theme pack sheets in every order and reads one layer order and one
resolved style; see the [composition proofs](../tests/integration.test.ts).

The order places each layer for a reason, as the following list states:

- The `theme` layer follows the `bootstrap` layer, so a theme pack retunes a `--bs-*` token on the
  element where Bootstrap declares it by layer alone.
- The `bootstrap` layer follows the `base` layer, so Bootstrap's reboot beats Tailwind's preflight.
- The `surfaces`, `composables`, and `modifiers` layers precede the `utilities` layer, so a
  single-property class still wins over state chrome.

A `@layer` statement can precede `@import` rules, so your entry sheet can open with the full order
statement before it imports anything; see
[CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/#at-import).

### Load real Tailwind

When you load real Tailwind, write these three lines in your Tailwind entry, in this order:

```css
@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;
@import 'tailwindcss';
@import '@orkestrel/veneer/tailwindcss';
```

Each line keeps its place for the following reasons:

1. The literal order statement comes first, so Veneer's order fixes every layer before Tailwind's
   own `@layer theme, base, components, utilities;` statement, which then names existing layers
   and adds nothing.
2. The Tailwind import comes second, so preflight lands in the `base` layer ahead of the mirror.
3. The Veneer import comes last. Tailwind inlines it, applies its exclusion statement, and places
   its mirror after preflight inside the `base` layer, so the mirror wins by source order.

The compiled recipe places your order statement after Tailwind's `@layer properties;` prelude and
before Tailwind's statement, and its preflight precedes the mirror, as the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

Under the recipe Tailwind generates no Bootstrap class name as an exact candidate: a variant form
such as `md:mt-3` and an arbitrary form such as `mt-[1rem]` are other names and compile, and a
selector you author inside an `@utility` rule is kept as you wrote it, as the
`excludes exact candidates while preserving authored selectors and variant and arbitrary names`
case pins; see the [conformance proofs](../tests/conformance.test.ts). Tailwind still generates its
other utilities: the `px-8` class is emitted and the `mt-3` class is not, and stripping the exclusion
statement brings the `mt-3` class back, as the
`excludes Bootstrap candidates while retaining px-8 and rejects a stripped exclusion` case pins;
see the [conformance proofs](../tests/conformance.test.ts). In
Chromium, every shared name computes under lifted Bootstrap and the compiled recipe what lifted
Bootstrap alone computes, at every measured width, so the `mt-3` class keeps Bootstrap's 16 px top
margin instead of Tailwind's 12 px. The
`partitions every shared name, pins incompatible rows both ways, and restores every carrier under the recipe`
case pins these readings; see the [composition proofs](../tests/integration.test.ts).

An `@apply` rule of the exact excluded name (`@apply md:mt-3` compiles), such as `@apply mt-3`,
fails the compile with
Tailwind's error that the utility class has been explicitly disabled, and the same input compiles
without the Veneer import, as the `refuses apply of an explicitly excluded Bootstrap utility` case
pins; see the [conformance proofs](../tests/conformance.test.ts).

Tailwind prepends its `@layer properties;` prelude when a generated utility registers a custom
property: the recipe's compile opens with the prelude, and the same compile without the `ring` and
`translate-x-1` candidates opens without it, as the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case pins. The `properties` layer, which carries the `@property` fallback for engines without
`@property` support, must stay first. Your literal statement follows the prelude, so the
`properties` layer stays first: in Chromium a `reset` rule's `2px` text indent beats a `properties`
rule's `1px` under the compiled recipe. Never link a separate Veneer sheet ahead of the compiled
Tailwind sheet: its order statement then precedes the prelude, the `properties` layer lands last,
and the same page reads `1px`, as the
`places properties below reset and rejects a separate Veneer sheet loaded first` case pins; see the
[composition proofs](../tests/integration.test.ts). Link the Bootstrap and styles sheets after the
compiled Tailwind sheet; their order statements then name existing layers and add nothing, as the
`resolves the same cascade in all 24 sheet permutations` case pins.

When you omit the literal order statement, Tailwind's statement follows the prelude instead, and
every Veneer layer Tailwind does not name, the `bootstrap` layer among them, lands after the
`utilities` layer. The omitted-line control of the
`places properties before the literal order and Tailwind order and preflight before the mirror`
case reads Tailwind's statement in that position, and the following Tailwind-first limit section
states the cascade that results.

### Tailwind-first limit

When Tailwind's own order statement loads before any Veneer statement, Tailwind's `theme`, `base`,
`components`, and `utilities` layers come first. The layers Tailwind does not name, `reset`,
`bootstrap`, `elements`, `surfaces`, `composables`, and `modifiers`, then land after the
`utilities` layer, so a Bootstrap or Veneer normal declaration beats a Tailwind utility. The
`reads 3px when a Tailwind order statement precedes every Veneer sheet` case pins the limit: a
`surfaces` rule's `3px` margin beats the `4px` margin of the `utilities` rule that the full order
resolves; see the [composition proofs](../tests/integration.test.ts).

## Compare Bootstrap and Tailwind

Veneer maps Tailwind 4.3.3 beside Bootstrap 5.3.8 so the two maps compare deterministically, and
nothing of the map or the comparison is exported. Both live in the `tests/fixtures/tailwindcss/`
folder, internal to the Tailwind surface and outside every package export, and the `src/core`
folder holds no Tailwind group: the `.` entry exports only the Bootstrap registries, as the
`exports only the Bootstrap registries with names keyed by their segments` case pins; see the
[core proofs](../tests/src/core/index.test.ts). Read the comparison in this section and in those
fixtures.

The map is the committed `oracle.min.json` record of what the installed `tailwindcss` package
generates: every listed class name with its generated CSS, the theme, the variants, Tailwind's
compiled preflight, and the compile result of every Bootstrap class name. Every read recomputes a
digest over the installed package tree and refuses a changed digest, version, or lockfile
integrity, as the `refuses a changed digest`, `refuses a changed version`, and
`refuses a changed integrity` cases pin; see the [server setup proofs](../tests/setupServer.test.ts).
The record equals a live projection of the installed package, and a fresh whole build matches its
stored digest, as the
`pins the complete record and rejects renamed, appended, and changed-css classes` and
`pins a fresh whole build and rejects a dropped name` cases pin. It lists 23286 class names, 88
variants, and 419 theme entries, measured 2026-10-01, as the
`includes the listed population and beyond-list Bootstrap acceptances and rejects dropped collapse`
case pins; see the [conformance proofs](../tests/conformance.test.ts).

A shared name is a class name both maps declare: Bootstrap declares it, and Tailwind generates CSS
for it whose selector declares that name. The `comparison.json` fixture stores the shared set, 209
names measured 2026-10-01, among them the `mt-3`, `border`, `collapse`, and `text-center` classes.
The
`agrees on the shared set through record acceptance, projection intersection, and fresh build selectors`
case derives the set three ways and finds them equal, and the
`detects a planted record acceptance` case is its control; see the
[conformance proofs](../tests/conformance.test.ts). A Bootstrap name outside the shared set can
still be generated through your `@theme` block or `@utility` rule, which is why the compatibility
sheet excludes every Bootstrap class name.

A correspondence is a Tailwind name that Tailwind's own canonicalizer produces from a Bootstrap
rule whose selector is exactly `.NAME`: one class, no pseudo-class, combinator, or selector list.
Each such Bootstrap rule outside any context, or inside one `min-width` media query, becomes
arbitrary-property candidates with importance dropped; a rule that declares a custom property
yields none, and a value that reads one is dropped. A canonical result without brackets is a
correspondence: the `d-flex` class corresponds to `flex`, and the `mt-3` class, a `1rem` top
margin, corresponds to `mt-4`. The `comparison.json` fixture stores correspondences for 295
Bootstrap names, measured 2026-10-01. The `pins the correspondence rows to the live canonicalizer`
case derives them from the installed package, and the
`joins ten correspondence witnesses by their independently declared longhand names` case checks ten
of them by their declared properties; see the [conformance proofs](../tests/conformance.test.ts).

A similar pair is a Bootstrap name and a Tailwind name alike in purpose that the canonicalizer does
not produce, distilled by reading both sides, such as the `visually-hidden` and `sr-only` classes,
the `rounded-pill` and `rounded-full` classes, and the `--bs-blue` and `--color-blue-500` tokens.
The `similar.json` fixture stores 139 pairs, 84 class pairs and 55 token pairs, measured 2026-10-01,
each with its reason and a digest over the ordered declaring rules for classes or the token's own
declaration. A token's Tailwind side is the theme entry. The digest appends each side's directly
referenced custom property values from Bootstrap's root declarations and Tailwind's theme entries,
one level deep. The
`pins the committed similar table and accepts a current nonmechanical class pair` case pins those
counts and checks every digest, and the `refuses $label in isolation` case refuses a
stale digest, a mechanical pair, a shared name paired with itself, an unknown name, and an unsorted
or duplicate row; see the [conformance proofs](../tests/conformance.test.ts).

Repeated, drift, and overlap are derived in Chromium from computed longhands and never stored. The
delta of a class is the set of computed longhands, with their values, where a bare element carrying
the class differs from one without it, read at 19 widths: 0 and each breakpoint of both packages
with the pixel before it. A shared name is repeated when its delta under lifted Bootstrap alone
equals its delta under Tailwind alone, compiled without the Veneer import, at every width, and it
drifts otherwise; its overlap is the longhands both deltas touch. Measured 2026-10-01, 113 shared
names are repeated, 96 drift, and 145 have a nonempty overlap. The `text-center` class is repeated
with the `text-align` longhand in its overlap; the `mt-3` class drifts with the `margin-top`
longhand in its overlap, 16 px under Bootstrap and 12 px under Tailwind at 640 px; and the
`collapse` class drifts with an empty overlap. The
`partitions every shared name, pins incompatible rows both ways, and restores every carrier under the recipe`
case derives the partition and pins these readings; see the
[composition proofs](../tests/integration.test.ts). The
`isolates class deltas from sheet-wide changes and neighboring floats` and
`reads adopted sheets at exact widths and derives repeated, drift, and overlap` cases prove the
instruments; see the [browser setup proofs](../tests/setupStyles.test.ts).

An incompatible row names a shared name, a longhand, and a width where Tailwind's rule, compiled
without the exclusion and loaded beside lifted Bootstrap and the compatibility sheet, moves the
computed value away from what lifted Bootstrap alone computes. Rows are read on a bare `div` and
include derived longhands; a composed use can differ (`border border-2` reads `solid` on both
sides). The `incompatible.json` fixture stores 2326 rows over 20 names, measured
2026-10-01, among them the `border-1`, `container`, `table`, and `collapse` classes; Tailwind's
`collapse` rule sets `visibility: collapse`. Every incompatible name drifts. The partition case
that the preceding paragraph names pins the stored rows to the live reading in both directions,
with a planted row, a removed row, and an extra rule as controls, and reads no moved longhand under
the recipe. The
`keeps collapse show visible under the recipe and reads collapse visibility with the rule exposed`
case reads a `.collapse.show` element visible under the recipe and `visibility: collapse` with
Tailwind's rule exposed; see the [composition proofs](../tests/integration.test.ts).

The reset drift is every computed longhand that Tailwind's preflight, placed in the `base` layer,
moves away from what lifted Bootstrap alone computes on a bare element. The readings cover each
element a preflight or reboot selector names, the `div` and `span` elements for the universal
selector, and the `::before`, `::after`, and `::backdrop` pseudo-elements, which Chromium exposes
independently. The `preflight.json` fixture stores 2598 rows, 674 on bare elements and 1924 on
those pseudo-elements, measured in Chromium 153 on 2026-10-01; a bare `button` element, for
example, loses its `2px` bottom border width to preflight's `0px`. The
`pins the live moved rows in both directions with planted and removed controls` case pins the rows,
and under the compiled recipe every row reads the value lifted Bootstrap alone computes, as the
`restores every preflight row under the compiled recipe and exposes the row when its mirror is stripped`
case pins; see the [composition proofs](../tests/integration.test.ts). The other pseudo-elements
that preflight names, such as `::placeholder` and `::file-selector-button`, have no independent
reading in Chromium, so their drift is not measured. The attribute-only `[hidden]` rule, the
Firefox-only pseudo-classes, `::marker`, `li`, and `dialog` are outside these measured rows; the
`requires an independent pseudo reading and restores the probe state` case refuses the
`::placeholder` pseudo-element on a bare element; see the
[browser setup proofs](../tests/setupStyles.test.ts).

## Showcase

The `showcase/browser.html` page shows every Bootstrap class name on Bootstrap's own markup under
two stylesheet sets, the faces. The `app/browser` application builds it, and the
[browser journeys](../tests/app/browser/integration.test.ts) prove it. The page uses Bootstrap's
classes alone: it carries no stylesheet of its own and no `style` attribute, as the
`%s shows every class it owns and only admitted classes` case pins for each section; see the
[section proofs](../tests/app/browser/sections/integration.test.ts). The Contents index reaches
every section through a native hash link, as the `J3 browses every section through the contents`
case pins.

Paired specimen cards in one grid row share one height, because each figure carries `card h-100`.
Each caption lists its classes as separate `code` tokens in a wrapping row, so a line breaks between
two classes and never inside one, as the
`lists each caption class as its own unbreakable token in every figure` case pins; see the
[factory proofs](../tests/app/browser/factories.test.ts). Value tokens in matrices and in the engine
table take the caption's `text-body-secondary` tone. A white, light, black, or dark color token
renders on a fixed frame of the opposite tone, so it shows in both color modes, as the
`keeps every fixed text color readable in the %s color mode` case measures. In every variant, the
J3 case requires each table that scrolls sideways inside a specimen to show a visible scroll hint
above it. The matrix hints hide from the `xl` breakpoint, so no matrix scrolls at 1280 px. The
`contents-index` and `group-rhythm` captures show the Contents index and the Helpers group in each
variant when you run the journeys with `CAPTURE=1`.

Build the package before the page, because the page reads the built Bootstrap sheet:

```sh
npm run build
npm run build:showcase
```

The `build:showcase` script writes one self-contained file. Its `build-id` stamp is the SHA-256 of
the page with the stamp line omitted, so you can recompute it from the page alone.

### Faces

The Stylesheets buttons in the page header select the face. Both faces render the same markup and
differ only in the `style` elements the document holds, as the following table states:

| Face                    | Sheets in the document                                                                                                        | What the face proves                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Bootstrap only          | `style#veneer-bootstrap`, the built `./bootstrap` sheet                                                                       | Every Bootstrap class renders under the lifted sheet alone, in both color modes                             |
| Bootstrap with Tailwind | `style#veneer-tailwindcss`, the committed compile of the three-line recipe, directly before the same `style#veneer-bootstrap` | Bootstrap markup renders as it does under Bootstrap alone, and only the Tailwind group's classes gain rules |

The compiled Tailwind sheet loads first, as the Load real Tailwind section requires, so its
`properties` layer stays first and the Bootstrap sheet's order statement adds nothing. The
`inserts the Tailwind compile directly before the Bootstrap sheet under the Tailwind face` case pins
that order; see the [Showcase proofs](../tests/app/browser/Showcase.test.ts). The Color mode
buttons set the `data-bs-theme` attribute of the root element to `light` or `dark`, as the
`writes the selected color mode to data-bs-theme on the root element` case pins. The
`drives the stylesheet-set and color-mode tables through the header buttons` case drives both
switches as statecharts through the header buttons; see the
[browser journeys](../tests/app/browser/integration.test.ts).

The `reads the resolved values under every declared variant and both stylesheet sets` case proves
that the faces agree on Bootstrap markup. In the `light-1280`, `dark-1280`, `light-390`, and
`dark-390` variants, it reads under each face the computed longhands of every element that precedes
the Bootstrap with Tailwind group, those of its `::before`, `::after`, `::marker`, `::placeholder`,
and `::file-selector-button` pseudo-elements, and each box's size and position inside its section.
Both faces must read the same, with no departure in any section. Adding the compile without the
Veneer import is the control: it reports `visibility: collapse` on the `collapse show` specimen.

Under the recipe, an `img` element that carries a `height` attribute beside a width rule keeps the
attribute's height, as it does under Bootstrap alone, because the mirror's `height: revert-layer`
declaration keeps the attribute's presentational hint. The same case adds a `height: revert`
declaration in the `base` layer under the Bootstrap with Tailwind face as the control: the image
boxes of the Object fit and Stretched link sections then depart in height.

The Bootstrap with Tailwind group places Tailwind utilities beside Bootstrap classes. Each specimen
caption states its readings, and the `J4 compares the two stylesheet sets through the Stylesheets buttons`
case reads them through the buttons in every variant, as the following table states:

| Specimen                                | Reading                                                 | Bootstrap only     | Bootstrap with Tailwind |
| --------------------------------------- | ------------------------------------------------------- | ------------------ | ----------------------- |
| Tailwind padding on a Bootstrap button  | `padding-left` of `btn btn-primary px-8`                | `12px`             | `32px`                  |
| Bootstrap spacing keeps its scale       | `margin-top` of `mt-3`, `column-gap` of `gap-4`         | `16px`, `24px`     | `16px`, `24px`          |
| Collapse stays visible                  | `display` and `visibility` of `collapse show`           | `block`, `visible` | `block`, `visible`      |
| Container keeps Bootstrap's widths      | `max-width` of `container` at 1280 px and 390 px        | `1140px`, `none`   | `1140px`, `none`        |
| Pill radius beside rounded-full         | `border-top-left-radius` of `rounded-pill rounded-full` | `800px`            | `800px`                 |
| Tailwind grid in a card body            | `display` of `card-body grid grid-cols-3`               | `block`            | `grid`                  |
| Tailwind variant at the md breakpoint   | `display` of `md:flex` at 1280 px and 390 px            | `block`, `block`   | `flex`, `block`         |
| Arbitrary margin value                  | `margin-top` of `mt-[1rem]`                             | `0px`              | `16px`                  |
| Bare image and list                     | `display` of `img`, `list-style-type` of `ul`           | `inline`, `disc`   | `inline`, `disc`        |
| Hidden attribute with a display utility | `display` of `<div hidden class="d-flex">`              | `flex`             | `none`                  |

The last row is the `[hidden]` departure that the Tailwind compatibility sheet section names, and
its specimen sets the `hidden` attribute.

### Class coverage

The `OWNERSHIP` table in `app/browser/constants.ts` routes each `CLASS_NAMES.bootstrap` name to
one section. A row matches a name equal to its prefix or followed by a hyphen, and a row with
`values` only the names whose value it lists. The first matching row owns the name, so a narrower
row such as `btn-check` precedes `btn`. A row with a template generates its family as a matrix
titled for one concept, such as Border widths, Border sides, or Text alignment: one figure holding
a table whose columns are the base column and each infix the family ships among `sm`, `md`, `lg`,
`xl`, `xxl`, and `print`, with one specimen per cell. The
`splits borders, corners, text, and flex into one concept per matrix` case pins those concepts; see
the [constant proofs](../tests/app/browser/constants.test.ts). A row without a template leaves its names to the section's hand-written fragment,
`app/browser/sections/ID.html`. Every general engine-set name, such as `show` or `fade`, belongs to
the Engine-set states section.

The following cases pin the coverage at three levels:

- The `routes every registry leaf to a first-matching row` case reads 2025 registry names, each
  with an owner, and a planted unknown name without one. The
  `gives every row at least one leaf it wins` case refuses a dead prefix and a row that a broader
  row shadows; see the [constant proofs](../tests/app/browser/constants.test.ts).
- The `%s shows every class it owns and only admitted classes` case renders each section and finds
  every name it owns, no class outside the registry, the icon tokens, and the Tailwind group's
  classes, no `style` attribute, and a `hidden` attribute only on the departure specimen. The
  `reports a removed owned class, a planted class, a style attribute, and a hidden element` case is
  its control; see the [section proofs](../tests/app/browser/sections/integration.test.ts).
- The `reads the resolved values under every declared variant and both stylesheet sets` case reads
  the class tokens of the whole rendered page equal to the registry, the `TAILWIND_CLASSES`
  constant, and the icon tokens, with a planted census fixture as the control; see the
  [browser journeys](../tests/app/browser/integration.test.ts).

The page places Bootstrap Icons where Bootstrap's documentation shows them in components: icon
links, alerts, buttons, nav and list group items, input group text, toasts, breadcrumbs, and cards.
The `bootstrap-icons` package is pinned at exactly `1.13.1` as a development dependency, like
`bootstrap` and `tailwindcss`. The `ICONS` constant in `app/browser/templates.ts` inlines each
`icons/NAME.svg` file the page uses as an `svg.bi` element sized `1em` and hidden from the
accessibility tree, so Bootstrap's `.bi` selectors, such as `.icon-link > .bi`, match without the
icon font's stylesheet. No loaded sheet declares a `bi-NAME` class, so the page census lists every
`bi-NAME` token as undeclared under both faces.

### Tailwind record

The Bootstrap with Tailwind face loads a committed compile, never the `tailwindcss` package: app
code imports neither `tailwindcss` nor `bootstrap`. The `app/browser/recipe.json` record holds the
following fields:

- `tailwindcss`: the installed package's version, lockfile integrity, and tree digest.
- `sheet`: the SHA-256 of the built `./tailwindcss` sheet.
- `candidates`: the sorted union of the `CLASS_NAMES.bootstrap` names and the `TAILWIND_CLASSES`
  constant.
- `recipe`: the three-line recipe compiled over those candidates.
- `unexcluded`: the same compile without the Veneer import, which the face-invariance control
  reads.

The page imports the `recipe` field alone. The
`pins the showcase recipe record to live compiles over the registry and the Tailwind specimens`
case reads the record equal to the installed package, the built sheet, the computed candidates,
and two live compiles. It reads the `recipe` field's classes equal to the `TAILWIND_CLASSES`
constant and none of the registry, and the `unexcluded` field's classes including `collapse`,
`container`, and `mt-3`; a planted rule appended to either compile is its control; see the
[conformance proofs](../tests/conformance.test.ts). When the `TAILWIND_CLASSES` constant, the
`tailwindcss` version, or the built `./tailwindcss` sheet changes, that case fails; regenerate
the record from the same two compiles and rebuild the page.

### Census limit

Under Bootstrap with Tailwind, the page census reads the `md:flex` and `mt-[1rem]` classes as
undeclared, although the compile declares both and the face readings show both rules applying. The
`readCascade` function of `@orkestrel/test` 0.0.24 collects a class from a selector with the
pattern `\.([a-zA-Z][\w-]*)`, which stops at an escaped character, so the `.md\:flex` selector
yields `md` and the `.mt-\[1rem\]` selector yields `mt-`. The
`reads the resolved values under every declared variant and both stylesheet sets` case asserts that
exact list: under Bootstrap only, the undeclared tokens are the `TAILWIND_CLASSES` constant and the
icon tokens; under Bootstrap with Tailwind, they are `md:flex`, `mt-[1rem]`, and the icon tokens.
A `readCascade` function that parses escaped selectors fails that case, and the expected list then
drops both names.

### Color mode limit

Under the exact three-line recipe, Tailwind 4.3.3 compiles a `dark:` utility inside
`@media (prefers-color-scheme: dark)`, so the utility follows the operating system's color scheme,
not the `data-bs-theme` attribute that the Color mode buttons set. The recipe stays exact, so the
page uses no `dark:` utility: the `TAILWIND_CLASSES` constant holds none, and the page census pins
the page's class tokens to that constant. The Color mode buttons switch Bootstrap's color modes
alone. See [dark mode](https://tailwindcss.com/docs/dark-mode) in Tailwind's documentation for the
variant.

### Interaction

Every specimen is interactive the way the same markup is on a page of your own. Fields take typing,
floating labels float, selects, checkboxes, radios, switches, `btn-check` toggles, and ranges
change, links and buttons show their hover, active, and focus states, scrolling frames scroll, and
text selects, with no script involved. The
`J7 fills, checks, picks, slides, follows, and submits specimen controls with no engine` case drives
those controls through the interface, and the
`J2 reaches the skip link, the four header buttons, the contents, and a specimen field by keyboard`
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
boots `createEngine` over the whole document, so the alerts dismiss, the toggle buttons press, the
carousels slide, the collapses and accordions open, every dropdown opens and closes, the modal and
offcanvas triggers open real dialogs and panels, the tooltips and popovers show, the tabs, pills,
and list group tabs switch, and the toast buttons show their toasts. The
`J8 drives the engine through the component sections and opens nothing on arrival` case drives each
family through the interface and reads that no window-wide backdrop and no dialog exists on
arrival. Every id on the page is unique, and every `aria-controls`, `data-bs-target`, and
`data-bs-parent` reference resolves, as the
`carries only registry, icon, and Tailwind class tokens, no style attribute, and unique ids` case
pins; see the [factory proofs](../tests/app/browser/factories.test.ts).

A specimen that shows a frozen engine state stays static: a dialog drawn open in flow, a panel drawn
open in its frame, the `showing`, `hiding`, and `collapsing` transition states, the slide
transition classes, and the positioned tooltips and popovers, `bs-tooltip-auto` and
`bs-popover-auto` included. Its controls carry no `data-bs-*` attribute, a frozen panel carries
`showing` rather than `show` because the engine opens every `.offcanvas.show` on load, and its
caption says it shows a frozen state while the specimen above or beside it is live. The
`leaves every frozen-state specimen where it was drawn when the engine runs` case presses the frozen
buttons with the engine running and reads their announced states unchanged.

The Engine-set states section opens with a table whose columns are Module, What it toggles, Shown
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

### Live components

The Live components section of the Interactions group gathers one example of each plugin in a
scrolling frame. The `app/browser/main.ts` entry starts the `Showcase` entity and then boots
`createEngine` over the same document; a `pagehide` event destroys the engine scope and the mount.
The section's fragment, `app/browser/sections/live-components.html`, carries Bootstrap's markup and
`data-bs-*` attributes for a dismissible alert, a toggle button, a toast, tabs, a collapse, a modal
holding a dropdown and a tooltip, an offcanvas, a popover, and a carousel. A scrollspy observes the
frame, so the Examples navigation above the frame marks the example in view. The `Showcase` entity
shows the toast from the Show notification button and writes the dialog status sentence when the
dialog opens or closes.

The section owns no `OWNERSHIP` row, because each class it shows belongs to a static specimen, and
the section census reads every class it carries as a registry name. The
`boots the showcase and the engine, drives every plugin in the live components, and tears both down on page departure`
case drives each plugin through the section's controls by role and name, then reads every component
destroyed after the page departs and the controls unanswered; see the
[entry proof](../tests/app/browser/main.test.ts).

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
[Tailwind proofs](../tests/src/tailwindcss), [styles proofs](../tests/src/styles),
[composition proofs](../tests/integration.test.ts),
[conformance proofs](../tests/conformance.test.ts),
[browser journeys](../tests/app/browser/integration.test.ts),
[showcase proofs](../tests/app/browser), and
[Vue journeys](../tests/app/vue/integration.test.ts).
