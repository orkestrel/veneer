# Selection

## Read a row

- Search this file for the verb or the noun of the task. Rows of one task stand together, cheapest layer first: take the first that does the task.
- Open the file and the heading that `Open` names before you write markup. When `Open` names no `.md` file, open the `enterprise-bootstrap` reference of that layer name in its layer table.
- Put a value in the place of an uppercase word in a name: `KEY`, `SIDE`, `BREAKPOINT`, `N`.
- Skip the `Section` cell: it names the showcase section of the row.

## Getting started

| Task                              | Take                                                    | Layer     | Open                            | Section            |
| --------------------------------- | ------------------------------------------------------- | --------- | ------------------------------- | ------------------ |
| Load the look                     | The sheets `bootstrap` and `styles`                     | class     | `screen.md` § Load and boot     | `stylesheets`      |
| Build the frame of an application | `offcanvas-lg`, `nav-body`                              | class     | `screen.md` § Build the frame   | `sidebars`         |
| Run Bootstrap's behaviors         | `createVeneer`, `createBootstrapPlugins`                | engine    | `scope.md` § Boot a scope       | `javascript`       |
| Set an option                     | The attribute of a card, the options of a plugin        | engine    | `scope.md` § Resolve options    | `options`          |
| Act after a part changes          | An event, such as `shown.bs.tab`                        | engine    | `scope.md` § Listen to events   | `events`           |
| Hold a part from changing         | `preventDefault()` on an event, such as `hide.bs.modal` | engine    | `scope.md` § Listen to events   | `events`           |
| Act on another part from a button | `commandfor`, `command`                                 | engine    | `scope.md` § Invoke commands    | `commands`         |
| Show the state of a part          | `active`, `disabled`, `show`                            | bootstrap | `classes.md` § Composables      | `state-classes`    |
| Return focus after a part closes  | `data-bs-return-focus`                                  | bootstrap | `scope.md` § Bootstrap families | `focus-management` |
| Tab in the order the eye reads    | `reading-flow-visual`                                   | class     | `classes.md` § Utilities        | `focus-management` |
| Serve a right-to-left language    | `dir="rtl"`; `ms-N`, `me-N`, `text-start`, `text-end`   | element   | Bootstrap deep § RTL            | `environments`     |

## Customize

| Task                                         | Take                            | Layer     | Open                                | Section       |
| -------------------------------------------- | ------------------------------- | --------- | ----------------------------------- | ------------- |
| Change a color, a radius, or a space         | A `--bs-*` or `--vn-*` token    | class     | `paint.md` § Set a token            | `tokens`      |
| Hold a part in one color mode                | `data-bs-theme`                 | bootstrap | Color modes § Scope the mode        | `color-modes` |
| Let the reader choose light, dark, or system | `createVeneerMode`              | engine    | `engines-platform.md` § VeneerMode  | `color-modes` |
| Change the whole palette                     | `data-vn-theme`                 | class     | `paint.md` § Pick a pack and a mode | `themes`      |
| Raise the contrast of controls               | `contrast-KEY`, `contrast-none` | class     | `paint.md` § Hold the contrast bars | `contrast`    |

## Layout

| Task                                    | Take                                                     | Layer     | Open                                        | Section           |
| --------------------------------------- | -------------------------------------------------------- | --------- | ------------------------------------------- | ----------------- |
| Change the layout with the screen width | `col-BREAKPOINT-N`, `d-BREAKPOINT-none`                  | bootstrap | Responsive § Bootstrap's responsive surface | `breakpoints`     |
| Hold the page to a readable width       | `container`, `container-BREAKPOINT`, `container-fluid`   | bootstrap | Utilities § Composition habits              | `containers`      |
| Fit cards to a pane                     | `pane`, `row-cols-pane-md-3`, `row-cols-fit`             | class     | `classes.md` § Components                   | `containers`      |
| Lay parts side by side                  | `row`, `col`, `col-auto`, `col-N`, `order-N`, `offset-N` | bootstrap | Responsive § Expand by available space      | `grid`, `columns` |
| Set the space between columns           | `g-N`, `gx-N`, `gy-N`                                    | bootstrap | Responsive § Expand by available space      | `gutters`         |
| Let the reader resize two panes         | `createVeneerSplitter`                                   | engine    | `engines-content.md` § VeneerSplitter       | `splitter`        |

## Content

| Task                                                | Take                                                          | Layer     | Open                                         | Section           |
| --------------------------------------------------- | ------------------------------------------------------------- | --------- | -------------------------------------------- | ----------------- |
| Write running text                                  | `h2`, `p`, `ul`, `code`, `del`, `ins`, `address`              | element   | Design craft § Typography that fits the task | `reboot`          |
| Size a heading or a lead                            | `h1` to `h6`, `display-N`, `lead`                             | bootstrap | Design craft § Typography that fits the task | `typography`      |
| Tune how text breaks and lines up                   | `text-balance`, `text-pretty`, `hyphens-auto`, `font-tabular` | class     | `classes.md` § Utilities                     | `typography`      |
| Run items in columns                                | `columns-N`, `columns-BREAKPOINT-N`, `break-inside-avoid`     | class     | `classes.md` § Utilities                     | `typography`      |
| Show or edit a whole document                       | `prose`                                                       | class     | `classes.md` § Components                    | `rich-text`       |
| Name a key to press                                 | `keycap`                                                      | class     | `classes.md` § Components                    | `keycaps`         |
| Color the tokens of code                            | `syntax`, `syntax-FAMILY`                                     | class     | `classes.md` § Components                    | `syntax`          |
| Show a picture                                      | `img-fluid`, `img-thumbnail`                                  | bootstrap | Design craft § Images at their intended size | `images`          |
| Open a picture large from a set                     | `modal`, `carousel`                                           | bootstrap | Components § Modal                           | `gallery`         |
| Compare two pictures in one frame                   | `image-compare`                                               | class     | `classes.md` § Components                    | `image-compare`   |
| Mark points on a map                                | `svg`, a `button` for each point, `list-group`                | bootstrap | Components § List Group                      | `map-pins`        |
| Show rows and columns                               | `table`, `table-sm`, `table-hover`, `table-responsive`        | bootstrap | Components § Tables                          | `tables`          |
| Keep a table's head in view                         | `table-sticky`, `table-sticky-start`                          | class     | `classes.md` § Components                    | `tables`          |
| Sort, filter, select, or page rows                  | `createVeneerTable`                                           | engine    | `engines-content.md` § VeneerTable           | `data-tables`     |
| Let the reader set column widths                    | `createVeneerResizer`                                         | engine    | `engines-content.md` § VeneerResizer         | `data-tables`     |
| Draw a chart                                        | `chart`, `chart-bar`                                          | class     | `classes.md` § Components                    | `charts`          |
| Show a log that grows                               | `createVeneerFollow`                                          | engine    | `engines-content.md` § VeneerFollow          | `log-tail`        |
| Show the date of an event                           | `time` with `datetime`                                        | element   | `patterns.md` § Write a time                 | `relative-time`   |
| Show the age of an event                            | `createVeneerTime`                                            | engine    | `engines-content.md` § VeneerTime            | `relative-time`   |
| Show the time of day                                | `createVeneerTime`                                            | engine    | `engines-content.md` § VeneerTime            | `clock`           |
| Count down or up                                    | `createVeneerTimer`                                           | engine    | `engines-content.md` § VeneerTimer           | `clock`           |
| Play one sound or video                             | `audio` or `video` with `controls`                            | element   | `engines-content.md` § VeneerPlayer          | `media-player`    |
| Play a track list, or draw the controls of a player | `createVeneerPlayer`                                          | engine    | `engines-content.md` § VeneerPlayer          | `media-player`    |
| Keep a part over other windows                      | `createVeneerPopout`                                          | engine    | `engines-content.md` § VeneerPopout          | `media-player`    |
| Give a picture a caption                            | `figure`, `figure-img`, `figure-caption`                      | bootstrap | Design craft § Images at their intended size | `figures`         |
| Set text of another script                          | `lang`, `writing-vertical`, `text-upright`                    | class     | `classes.md` § Utilities                     | `writing-systems` |

## Forms

| Task                                                    | Take                                                       | Layer     | Open                                            | Section           |
| ------------------------------------------------------- | ---------------------------------------------------------- | --------- | ----------------------------------------------- | ----------------- |
| Take a line, a number, or a date                        | `form-control`                                             | bootstrap | Inputs § One line of text                       | `form-controls`   |
| Take text over many lines                               | `field-sizing-content`, `resize-none`                      | class     | `classes.md` § Utilities                        | `resize`          |
| Take a value in a table cell                            | `form-control-flush`                                       | class     | `classes.md` § Components                       | `flush-controls`  |
| Take files in one pick                                  | `form-control` with `type="file"`                          | bootstrap | Inputs § Files                                  | `file-drop`       |
| Post the files of several picks                         | `createVeneerAttach`                                       | engine    | `engines-forms.md` § VeneerAttach               | `file-drop`       |
| Take files by a drop, or by a type, size, or count rule | `createVeneerIntake`                                       | engine    | `engines-forms.md` § VeneerIntake               | `file-drop`       |
| Answer yes or no, or pick from a few                    | `form-check`, `form-switch`, `btn-check`                   | bootstrap | Inputs § One of a few                           | `checks-radios`   |
| Pick a number in a span                                 | `form-range` with an `output`                              | bootstrap | Inputs § A number in a bounded range            | `range`           |
| Join a unit or a button to a field                      | `input-group`, `input-group-text`                          | bootstrap | Components § Forms                              | `input-group`     |
| Put the label inside the field                          | `form-floating`                                            | bootstrap | Components § Forms                              | `floating-labels` |
| Lay out a form                                          | `col-form-label`, `form-label`, `form-text`                | bootstrap | Bootstrap deep § Layout & labels                | `form-layout`     |
| Check the fields by the browser's rules                 | `required`, `pattern`, `was-validated`, `invalid-feedback` | bootstrap | Bootstrap deep § Bootstrap validation mechanics | `validation`      |
| Check a field against another field                     | `createVeneerForm`                                         | engine    | `engines-forms.md` § VeneerForm                 | `validation`      |
| Take a password at a sign-in                            | `autocomplete="current-password"`                          | bootstrap | Inputs § A secret                               | `password-fields` |
| Set a password, or show it                              | `createVeneerPassword`                                     | engine    | `engines-forms.md` § VeneerPassword             | `password-fields` |
| Keep unsaved changes safe                               | `createVeneerForm`                                         | engine    | `patterns.md` § Save a form                     | `form-state`      |
| Ask a long set of questions                             | `details`, `btn-check` with `btn-body`                     | class     | `classes.md` § Components, § Modifiers          | `questionnaire`   |
| Take a one-time code                                    | `form-control-code`                                        | class     | `classes.md` § Components                       | `code-field`      |
| Take or show a star rating                              | `form-rating`, `rating`                                    | class     | `classes.md` § Components                       | `star-rating`     |
| Pick a color from a set                                 | `form-swatch`                                              | class     | `classes.md` § Components                       | `color-swatches`  |
| Split a form into steps                                 | `createVeneerWizard`                                       | engine    | `engines-forms.md` § VeneerWizard               | `form-wizard`     |

## Search and selection

| Task                                              | Take                                                  | Layer     | Open                                    | Section            |
| ------------------------------------------------- | ----------------------------------------------------- | --------- | --------------------------------------- | ------------------ |
| Suggest values as the reader types                | `createVeneerAutocomplete`                            | engine    | `engines-lists.md` § VeneerAutocomplete | `autocomplete`     |
| Set how a suggestion list matches and looks       | `data-vn-filter`, `data-vn-keywords`, `data-vn-empty` | engine    | `engines-lists.md` § VeneerListbox      | `suggestion-lists` |
| Choose one of a short list                        | `form-select`                                         | bootstrap | Inputs § One of many                    | `select`           |
| Choose one of a long list                         | `createVeneerCombobox`                                | engine    | `engines-lists.md` § VeneerCombobox     | `combobox`         |
| Pick many values in one field                     | `createVeneerTagger`                                  | engine    | `engines-lists.md` § VeneerTagger       | `tags-input`       |
| Empty a field in one press                        | `command="--clear"`                                   | engine    | `engines-lists.md` § VeneerAutocomplete | `clear-button`     |
| Run a command or go to a record from the keyboard | `createVeneerPalette`                                 | engine    | `engines-lists.md` § VeneerPalette      | `command-palette`  |
| Search the records of a page                      | `search`, `input-group`                               | bootstrap | Bootstrap deep § Filter & search bars   | `search-bar`       |

## Components

| Task                                                     | Take                                                    | Layer     | Open                                                                                  | Section               |
| -------------------------------------------------------- | ------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------- | --------------------- |
| Fold text under its heading                              | `details`, `summary`                                    | element   | Components § Accordion                                                                | `details`             |
| Fold text in panels                                      | `accordion`                                             | bootstrap | Components § Accordion                                                                | `accordion`           |
| Fold a block from a button                               | `collapse`                                              | bootstrap | Components § Collapse                                                                 | `collapse`            |
| Warn or inform in the page                               | `alert alert-KEY`                                       | bootstrap | Components § Alerts                                                                   | `alerts`              |
| Set a note apart in running text                         | `callout callout-KEY`                                   | class     | `classes.md` § Components                                                             | `alerts`              |
| Show who or what a row is about                          | `avatar`, `avatar-group`, `avatar-ring`                 | class     | `classes.md` § Components                                                             | `avatars`             |
| Show a count or a short label                            | `badge`                                                 | bootstrap | Components § Badge                                                                    | `badge`               |
| Show a state as a mark                                   | `status-dot status-dot-KEY`                             | class     | `paint.md` § Ink a mark                                                               | `status-dots`         |
| Show where a page stands                                 | `breadcrumb`, `breadcrumb-chevron`                      | bootstrap | Components § Breadcrumb                                                               | `breadcrumb`          |
| Offer an action                                          | `btn btn-primary`, `btn-body`, `btn-xs`, `btn-xl`       | class     | `screen.md` § Write a button; `classes.md` § Modifiers                                | `buttons`             |
| Show a button at work or unavailable                     | `aria-busy`, `aria-disabled`, `spinner-border-sm`       | bootstrap | Components § Buttons                                                                  | `button-states`       |
| Confirm an action in place                               | `createVeneerConfirm`                                   | engine    | `engines-components.md` § VeneerConfirm; `patterns.md` § Confirm a destructive action | `button-states`       |
| Join related buttons                                     | `btn-group`, `btn-toolbar`                              | bootstrap | Components § Button Group                                                             | `button-group`        |
| Move through a toolbar by arrow keys                     | `createVeneerRovePlugin`                                | engine    | `engines-components.md` § VeneerRove                                                  | `button-group`        |
| Pick one day                                             | `form-control` with `type="date"`                       | bootstrap | Inputs § A date                                                                       | `calendar`            |
| Pick a range of days, or show a month                    | `createVeneerCalendar`                                  | engine    | `engines-components.md` § VeneerCalendar                                              | `calendar`            |
| Set one record or topic apart                            | `card`, `card-body`, `card-title`                       | bootstrap | Components § Card                                                                     | `card`                |
| Step through slides                                      | `carousel`                                              | bootstrap | Components § Carousel                                                                 | `carousel`            |
| Close a part                                             | `btn-close`, `data-bs-dismiss`                          | bootstrap | Components § Close Button                                                             | `close-button`        |
| Open a menu of actions                                   | `dropdown`, `dropdown-menu`, `dropdown-item`            | bootstrap | Components § Dropdown                                                                 | `dropdowns`           |
| Open a menu by a right press or the Menu key             | `createVeneerMenuPlugin`                                | engine    | `engines-components.md` § VeneerMenu                                                  | `dropdowns`           |
| List records or links                                    | `list-group`, `list-group-item-action`                  | bootstrap | Components § List Group                                                               | `list-group`          |
| List records with their own controls                     | `list-group-rows`                                       | class     | `classes.md` § Components                                                             | `list-group`          |
| Show the steps of a process                              | `steps`                                                 | class     | `classes.md` § Components                                                             | `steps-timeline`      |
| Show a history                                           | `timeline`, `timeline-alternate`, `timeline-horizontal` | class     | `classes.md` § Components                                                             | `steps-timeline`      |
| Show the days ahead                                      | `list-group`, `svh-lg-50`                               | class     | `layout.md` § Own one scroll region                                                   | `agenda`              |
| Show work across months                                  | `table` with `chart-bar`, `table-sticky-start`          | class     | `classes.md` § Components                                                             | `gantt`               |
| Show bookings by hour                                    | `table-schedule`                                        | class     | `classes.md` § Components                                                             | `schedule`            |
| Reorder items within or across lists                     | `createVeneerDrag`                                      | engine    | `engines-components.md` § VeneerDrag                                                  | `sortable-list`       |
| Show two levels of folders                               | `details` in a `ul`                                     | element   | Components § Accordion                                                                | `tree`                |
| Show many levels of folders                              | `createVeneerTreePlugin`                                | engine    | `engines-components.md` § VeneerTree                                                  | `tree`                |
| Ask before the page goes on                              | `modal`                                                 | bootstrap | Components § Modal                                                                    | `modal`               |
| Lead through the product                                 | `navbar`, `navbar-expand-BREAKPOINT`                    | bootstrap | Components § Navbar                                                                   | `navbar`              |
| Switch between views of one thing                        | `nav-tabs`, `nav-pills`, `tab-content`                  | bootstrap | Components § Navs & Tabs                                                              | `navs-tabs`           |
| Hold one height as views switch                          | `tab-content level`                                     | class     | `layout.md` § Hold panes at one height                                                | `navs-tabs`           |
| Fit tabs that have no room                               | `createVeneerOverflowPlugin`                            | engine    | `engines-components.md` § VeneerOverflow                                              | `navs-tabs`           |
| Open a panel at an edge                                  | `offcanvas offcanvas-SIDE`                              | bootstrap | Components § Offcanvas                                                                | `offcanvas`           |
| Stand a panel at the side that a phone shows as a drawer | `offcanvas-BREAKPOINT`, `offcanvas-titled`              | class     | `layout.md` § Open a drawer under a breakpoint                                        | `sidebars`            |
| List the sections of a settings page                     | `nav nav-pills nav-body flex-lg-column`                 | class     | `layout.md` § Turn a column of links into a row                                       | `sidebars`            |
| Fold a sidebar to give the page room                     | `visually-hidden`, `createBootstrapTooltip`             | bootstrap | `layout.md` § Fold a sidebar to its icons                                             | `sidebars`            |
| Move through pages of a list                             | `pagination`, `page-item`, `page-link`                  | bootstrap | Components § Pagination                                                               | `pagination`          |
| Hold the place of content that loads                     | `placeholder`, `placeholder-glow`                       | bootstrap | Components § Placeholder (skeletons)                                                  | `placeholders`        |
| Explain a control in full                                | `createBootstrapPopover`                                | bootstrap | Components § Popover (Requires Popper.js)                                             | `popovers`            |
| Name an icon button                                      | `aria-label`, `createBootstrapTooltip`                  | bootstrap | Components § Tooltip (Requires Popper.js)                                             | `tooltips`            |
| Show how far work has come                               | `progress`, `progress-bar`                              | bootstrap | Components § Progress                                                                 | `progress`            |
| Show how far work has come in a small place              | `progress-ring`, `progress-ring-bar`                    | class     | `classes.md` § Components                                                             | `progress`            |
| Show how full something is                               | `meter`                                                 | element   | Components § Progress                                                                 | `meters`              |
| Mark the part of a page in view                          | `data-bs-spy="scroll"`                                  | bootstrap | Components § Scrollspy                                                                | `scrollspy`           |
| Show that work runs                                      | `spinner-border`, `spinner-grow`                        | bootstrap | Components § Spinners                                                                 | `spinners`            |
| Report a result beside its control                       | `role="status"`                                         | element   | `patterns.md` § Report a result                                                       | `button-states`       |
| Report a result in one notice                            | `toast`, `toast-container`                              | bootstrap | Components § Toasts                                                                   | `toasts`              |
| Report results that have no place beside a control       | `createVeneerToaster`                                   | engine    | `engines-components.md` § VeneerToaster                                               | `toast-queue`         |
| Show a chat or a thread                                  | `createVeneerFollow`                                    | engine    | `engines-content.md` § VeneerFollow                                                   | `conversation`        |
| Gather notices behind a bell                             | `dropdown`, `offcanvas-bottom`, `badge`                 | bootstrap | Components § Dropdown                                                                 | `notification-center` |
| Tick off tasks                                           | `form-check` in a `list-group`                          | bootstrap | Components § List Group                                                               | `todo-list`           |
| Head a page or a product                                 | `navbar`, `sticky-top`                                  | bootstrap | Components § Navbar                                                                   | `page-headers`        |

## Page blocks

| Task                                  | Take                                          | Layer     | Open                                         | Section           |
| ------------------------------------- | --------------------------------------------- | --------- | -------------------------------------------- | ----------------- |
| Open a page with its promise          | `display-5`, `lead`, `btn btn-primary btn-lg` | bootstrap | Design craft § Hierarchy before decoration   | `heroes`          |
| Lay out the sections of a public page | `container`, `py-5`, `row row-cols-md-3 g-4`  | bootstrap | Design craft § Space, grouping, and width    | `page-sections`   |
| Lay out unequal panels in one block   | `bento`, `bento-tall`, `bento-wide`           | class     | `classes.md` § Components                    | `bento-grid`      |
| Quote a customer                      | `figure`, `blockquote`, `blockquote-footer`   | bootstrap | Design craft § Typography that fits the task | `testimonials`    |
| Compare plans or like cards           | `card-subgrid`, `list-group-subgrid`          | class     | `classes.md` § Components                    | `pricing`, `card` |
| Take an order                         | `list-group` beside a `card`, `sticky-lg-top` | bootstrap | Components § List Group                      | `cart`            |
| Take an email address                 | `input-group` with `type="email"`             | bootstrap | Bootstrap deep § Layout & labels             | `newsletter`      |
| Say that a page opens later           | `createVeneerTime`                            | engine    | `engines-content.md` § VeneerTime            | `coming-soon`     |
| Say that a page failed                | `h1`, `btn btn-primary`, `command="--copy"`   | engine    | `patterns.md` § Write copy                   | `error-pages`     |

## Helpers

| Task                                      | Take                                                       | Layer     | Open                                                                     | Section            |
| ----------------------------------------- | ---------------------------------------------------------- | --------- | ------------------------------------------------------------------------ | ------------------ |
| Fill a block with a role color            | `text-bg-KEY`                                              | bootstrap | Utilities § Background                                                   | `color-background` |
| Color a link by role                      | `link-KEY`, `link-body-emphasis`                           | bootstrap | Utilities § Link                                                         | `colored-links`    |
| Color the focus ring                      | `focus-ring focus-ring-KEY`                                | bootstrap | Utilities § Helpers                                                      | `focus-ring`       |
| Set a glyph beside a link                 | `icon-link`, `icon-link-hover`                             | bootstrap | Utilities § Helpers                                                      | `icon-link`        |
| Pin a bar to an edge                      | `sticky-top`, `sticky-bottom`, `fixed-top`, `fixed-bottom` | bootstrap | `layout.md` § Place a bar at an edge                                     | `position-helpers` |
| Keep content clear of a fixed banner      | `createVeneerSticky`, `sticky-offset`, `sticky-target`     | engine    | `engines-platform.md` § VeneerSticky; `layout.md` § Clear a fixed banner | `sticky-offset`    |
| Hold a frame to a shape                   | `ratio ratio-16x9`                                         | bootstrap | Utilities § Helpers                                                      | `ratio`            |
| Stack parts with even space               | `vstack`, `hstack`, `gap-N`                                | bootstrap | Utilities § Helpers                                                      | `stacks`           |
| Make a whole card one link                | `stretched-link`                                           | bootstrap | Utilities § Helpers                                                      | `stretched-link`   |
| Cut text to one line                      | `text-truncate`                                            | bootstrap | Utilities § Helpers                                                      | `text-truncation`  |
| Cut text in a flex row, or to a few lines | `min-w-0`, `max-lh-2`, `max-lh-3`                          | class     | `classes.md` § Utilities                                                 | `text-truncation`  |
| Part items in a row with a rule           | `vr`                                                       | bootstrap | Utilities § Helpers                                                      | `vertical-rule`    |
| Give words to a screen reader alone       | `visually-hidden`, `visually-hidden-focusable`             | bootstrap | Utilities § Helpers                                                      | `visually-hidden`  |

## Utilities

| Task                                              | Take                                                    | Layer     | Open                                      | Section              |
| ------------------------------------------------- | ------------------------------------------------------- | --------- | ----------------------------------------- | -------------------- |
| Set a surface apart                               | `bg-body`, `bg-body-tertiary`, `bg-KEY-subtle`          | bootstrap | Utilities § Background                    | `background`         |
| Edge or round a part                              | `border`, `border-SIDE`, `rounded-N`                    | bootstrap | Utilities § Borders                       | `borders`            |
| Color words                                       | `text-body-secondary`, `text-KEY-emphasis`              | bootstrap | Utilities § Colors (Text)                 | `colors`             |
| Show a part at some widths                        | `d-none`, `d-BREAKPOINT-block`, `d-print-none`          | bootstrap | Utilities § Display                       | `display`            |
| Line up parts on one axis                         | `d-flex align-items-center gap-N`, `ms-auto`            | bootstrap | Utilities § Flexbox                       | `flex`               |
| Run text around a picture                         | `float-start`, `float-end`, `clearfix`                  | bootstrap | Utilities § Float                         | `float`, `clearfix`  |
| Select a value in one press                       | `user-select-all`                                       | bootstrap | Utilities § Interactions                  | `interactions`       |
| Set the line under a link                         | `link-underline-opacity-N`, `link-offset-N`             | bootstrap | Utilities § Link                          | `link-utilities`     |
| Fit a picture to its frame                        | `object-fit-cover`, `object-fit-contain`                | bootstrap | Utilities § Object Fit                    | `object-fit`         |
| Fade a part                                       | `opacity-N`                                             | bootstrap | Utilities § Opacity                       | `opacity`            |
| Scroll inside a part                              | `overflow-auto` with `tabindex="0"`                     | bootstrap | Utilities § Overflow                      | `overflow`           |
| Place a part on the edge of another               | `position-absolute top-0 start-100 translate-middle`    | bootstrap | Utilities § Position                      | `position-utilities` |
| Lift a part over the page                         | `shadow-sm`, `shadow`, `shadow-lg`                      | bootstrap | Utilities § Shadows                       | `shadows`            |
| Set a width or a height by its parent             | `w-N`, `h-N`, `mw-100`                                  | bootstrap | Utilities § Sizing                        | `sizing`             |
| Hold a window at one height                       | `svh-lg-75`, `max-svh-lg-50`                            | class     | `layout.md` § Hold a window at one height | `sizing`             |
| Hold text to a readable length                    | `mw-measure`                                            | class     | `classes.md` § Utilities                  | `sizing`             |
| Set the space between headings, cards, and fields | `mb-3`, `mb-4`, `row g-3`                               | bootstrap | `screen.md` § Set the space               | `spacing`            |
| Set space in and around a part                    | `p-N`, `m-N`, `mb-N`                                    | bootstrap | Utilities § Spacing                       | `spacing`            |
| Align, weigh, or wrap words                       | `text-SIDE`, `fw-semibold`, `text-nowrap`, `text-break` | bootstrap | Utilities § Text                          | `text`               |
| Line up inline parts and cells                    | `align-middle`, `align-top`, `align-baseline`           | bootstrap | Utilities § Vertical Align                | `vertical-align`     |
| Hide a part and keep its place                    | `invisible`, `visible`                                  | bootstrap | Utilities § Visibility                    | `visibility`         |
| Put a part over or under its neighbor             | `z-N`, `z-n1`                                           | bootstrap | Utilities § Z-index                       | `z-index`            |

## Platform

| Task                           | Take                                               | Layer     | Open                                     | Section          |
| ------------------------------ | -------------------------------------------------- | --------- | ---------------------------------------- | ---------------- |
| Copy a value                   | `createVeneerCopierPlugin`, `command="--copy"`     | engine    | `engines-platform.md` § VeneerCopier     | `clipboard-copy` |
| Fill the screen with one part  | `createVeneerFullscreen`, `command="--fullscreen"` | engine    | `engines-platform.md` § VeneerFullscreen | `fullscreen`     |
| Print a page                   | `d-print-none`, `d-print-block`                    | bootstrap | Bootstrap deep § Print                   | `print`          |
| Print a sheet with page breaks | `paper`, `paper-links`, `break-before-page`        | class     | `classes.md` § Components, § Utilities   | `print`          |
| Keep the screen on             | `createVeneerWake`, `command="--wake"`             | engine    | `engines-platform.md` § VeneerWake       | `wake-lock`      |

## Screens

| Task                                             | Take                                                           | Layer  | Open                                      | Section     |
| ------------------------------------------------ | -------------------------------------------------------------- | ------ | ----------------------------------------- | ----------- |
| Move cards through stages                        | `createVeneerDrag`, `modal`                                    | engine | `engines-components.md` § VeneerDrag      | `board`     |
| Change preferences                               | `createVeneerForm`, `tab-content level`                        | engine | `patterns.md` § Save a form               | `settings`  |
| Work through records                             | `createVeneerTable`, `createVeneerResizer`                     | engine | `patterns.md` § Compose a screen          | `records`   |
| Edit rows in place                               | `createVeneerTable`, `form-control-flush`                      | engine | `patterns.md` § Edit rows in place        | `prices`    |
| Browse files beside a preview                    | `createVeneerSplitter`, `createVeneerIntake`                   | engine | `patterns.md` § Compose a screen          | `files`     |
| Write and keep documents                         | `createVeneerForm`, `modal`                                    | engine | `patterns.md` § Compose a screen          | `workspace` |
| Watch work and act on it                         | `createVeneerTable`, `createVeneerTime`, `createVeneerToaster` | engine | `screen.md` § Build the frame             | `dispatch`  |
| Show a list, a reader, and folders in one window | `flex-lg-nowrap svh-lg-75`, `offcanvas-lg`                     | class  | `layout.md` § Hold a window at one height | `mail`      |
| Open a record beside its list                    | `createVeneerTable`, `offcanvas-end`, `createVeneerForm`       | engine | `patterns.md` § Compose a screen          | `accounts`  |
| Present a product                                | `navbar`, `card-subgrid`, `accordion`                          | class  | `patterns.md` § Compose a screen          | `launch`    |
| Sign in or register                              | `nav-tabs`, `tab-content level`, `createVeneerForm`            | engine | `patterns.md` § Compose a screen          | `sign-in`   |
| Read a long article                              | `mw-measure`, `data-bs-spy="scroll"`, `command="--copy"`       | engine | `patterns.md` § Compose a screen          | `article`   |
