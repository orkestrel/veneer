# Claims of scope.md

Which case proves each statement of `references/scope.md` in the `enterprise-veneer` skill?

## Reading

- Each row rules one statement, as `readSkillStatements` reads it. A changed statement leaves its row idle and needs a row of its own.
- A `claim` cites the case that proves it. A `direction` cites none, and its `why` reads `Advice.`
- The `evidence` changes with the case and with each cited row. Read the statement against them, then write the digest that the check prints.
- `holds` rows are ruled. `owed audit` rows await their ruling. No row is `out`: a statement that no test can observe leaves the skill.

## Axes

| column    | part      | from                                                                                                                                          |
| --------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| statement | condition | the digest of the file, the heading, the subject, and the words of one statement, from `computeClaimDigest`                                   |
| lead      | outcome   | the first words of the statement, without marks                                                                                               |
| role      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Load the sheets

| id             | statement     | lead                                                                               | role | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ---------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-1  | sa8d6a4be67b9 | "Load the two sheets of every page by"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-2  | sdd4417f4b261 | "Link the stylesheet from the page"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-3  | scd78066d825e | "Import it from the entry module only where"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-4  | s0e13b1258713 | "Refuse a sheet route in a TypeScript import,"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-5  | sf41b16cbf58c | "the compiler fails with TS2882"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-6  | sd824d171f9e0 | "Refuse Bootstrap's own sheet beside these routes"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-7  | s1987295b5020 | "On a page with no bundler, map these"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-8  | s53ea3a4a8518 | "@orkestrel/veneer, @orkestrel/form, and @orkestrel/table, each with its /browser" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-9  | s8f8082f8fade | "Map a name to dist/src/core/index.js of its package"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-10 | saed7b04cda33 | "In a Sass file under Vite, write @use"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-11 | s4ff35773bbff | "Each sheet route takes /scss"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |

## Boot a scope

| id             | statement     | lead                                               | role | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | -------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-12 | s8a053521fce1 | "Call createVeneer one time for a page, in"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-13 | sf00f5e1d1c9b | "a scope with no plugin serves nothing"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-14 | s063c6809c829 | "A later call on the same root returns"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-15 | s410e796c2fc9 | "To change the plugins of a root, call"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-16 | sde7315758d7f | "Spread createBootstrapPlugins() first"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-17 | s6edfa6caebbc | "A later plugin of the same family replaces"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-18 | s4db5c471275c | "On a page that calls factories alone, boot"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-19 | safd836b76872 | "without the Dropdown plugin, no press outside a"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-20 | s128348d457e5 | "For the marked hosts and the commands of"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-21 | s96580e3b80ff | "The scope starts each marked host as it"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-22 | s0585adea917a | "After you add markup to a booted page,"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-23 | sd3d29bdba2a4 | "Before you remove markup, call stop(element)"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-24 | s8177b0740a92 | "the scope ends the engines that it started"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-25 | sec3a3770ac97 | "Refuse a host in a plugin factory, as"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-26 | s1d36914dbe6f | "it takes options"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-27 | s412ace2e7b45 | "Give a scope on an element, createVeneer(host, {" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-28 | sab90faba6be1 | "the nearest scope alone serves an element, and"   |      |      |       |      |          | Await the audit. | owed audit |       |

## Construct one engine

| id             | statement     | lead                                                                                                 | role | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ---------------------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-29 | s7ea785f39c0b | "For one host, or for a controller to"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-30 | s4db5c1520fa7 | "For every marked host of the page, take"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-31 | s2ad6d10511eb | "Copy the call from the Create cell of"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-32 | sc29bc03b4395 | "Pass the factory the element that carries the"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-33 | s92025a605196 | "Refuse a selector, a list, and document"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-34 | s1a254baca2e6 | "Narrow the element with isHTMLElement, isHTMLButtonElement, isHTMLFormElement, isHTMLTableElement," |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-35 | s329d6200c61d | "To reach the live engine of a host"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-36 | sc120e3e6cad7 | "Where the scope starts that engine, wait for"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-37 | se86da61b5e7f | "To reach a Bootstrap replacement without making one,"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-38 | s8ea4b26358c9 | "it returns null where none lives"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-39 | s84d6efa2bf64 | "getOrCreateInstance(host, options) makes a missing one"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-40 | s179cd4756ef9 | "A Veneer engine has neither"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |

## Resolve options

| id             | statement     | lead                                                         | role | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-41 | sa0697fb78c19 | "Read the sources of an option in this"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-42 | s73db6ac33d69 | "the last source that sets it wins"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-43 | s0a60ff15564f | "The engine's default"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-44 | s0b2c5f6c5f5a | "The options of the plugin, for a Veneer"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-45 | s377a573fc712 | "a Bootstrap plugin takes none beside boot"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-46 | s40d399af72ec | "The attribute of the host"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-47 | s4ac2c7e30fb8 | "data-vn- for a Veneer engine"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-48 | s49d80feff7e6 | "data-bs-config, then data-bs-, for a Bootstrap replacement" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-49 | s1aea2c93de91 | "data-bs- alone for a Popover and a Tooltip"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-50 | s6b8385622ebf | "The options of the factory call"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-51 | sdbfbba1004bb | "In a factory call that passes options, repeat"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-52 | s39a6c60832d5 | "that call reads sources 1, 3, and 4"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-53 | s1f0817a36d17 | "Pass options in the first factory call for"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-54 | s5839e11f0b0f | "that call replaces an engine that the scope"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-55 | sdd3a2798ab20 | "To change them, end the engine by §"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-56 | s66d0885d1ae5 | "Write a number attribute as digits, as in"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-57 | s67e1ebbfa786 | "To keep off an attribute that a card"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-58 | s08a7540626e4 | "data-vn-overlay=false turns it on"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-59 | s0d28fc028716 | "To turn a data-bs- attribute off, write false"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-60 | s21802ec991a6 | "Pass a function, allowList, sanitize, and sanitizeFn in"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-61 | sa0108ea77beb | "markup carries none of them"                                |      |      |       |      |          | Await the audit. | owed audit |       |

## Listen to events

| id              | statement     | lead                                                                 | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | -------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-62  | s138bc1cf97d3 | "Key a hook of the on option by"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-63  | s5543219d1c00 | "on: { change } hears change.vn.splitter"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-64  | s2de4d4d43add | "In TypeScript, take on first"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-65  | s3b95650fb50d | "it types event.detail"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-66  | s5098f63c8975 | "Pass on in the first factory call for"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-67  | s617243651b83 | "the engine binds its hooks at construction alone,"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-68  | sb715ea9036af | "For many hosts, listen on an ancestor"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-69  | s110c0c32d425 | "NAME.vn.ENGINE fires on the host and bubbles, as"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-70  | s3eeace002ddf | "Where hosts nest, compare event.target with the host"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-71  | sc86b8e93d415 | "Call preventDefault() only on an event whose card"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-72  | s11b046f7c613 | "Read the first state from the controller, as"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-73  | sd5bb434184aa | "To hear an event that fires as the"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-74  | s348e39168adb | "Key a hook of a Bootstrap replacement by"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-75  | sd5a420a91d08 | "show.bs.FAMILY, hide.bs.FAMILY"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-76  | sc96716adf4ee | "Collapse, Dropdown, Modal, Offcanvas, Popover, Tab, Toast, Tooltip" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-77  | s0cbb9e8102d8 | "Yes"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-78  | s40e98270f042 | "shown.bs.FAMILY, hidden.bs.FAMILY"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-79  | s83c3a40fb645 | "The same"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-80  | s670e1e4dd33b | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-81  | s7632d9bb25fe | "hidePrevented.bs.FAMILY"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-339 | s0c28738c462b | "Modal"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-340 | s1eebc1b0a6c2 | "Yes"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-341 | sa64c20eccfdc | "Offcanvas"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-342 | s3f1d2face936 | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-84  | se489f7eb0a39 | "inserted.bs.FAMILY"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-85  | sc85cf99ca42d | "Popover, Tooltip"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-86  | s45cc2b203d93 | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-87  | s0302fcb4106c | "close.bs.alert"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-88  | s14f43801218b | "Alert"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-89  | s91fa65bcd8fb | "Yes"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-90  | s2c0f652df0fe | "closed.bs.alert"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-91  | s635770b73896 | "Alert"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-92  | sc2a1c5009e74 | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-93  | s1b0dcbea433b | "slide.bs.carousel"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-94  | s4a2d6feba4af | "Carousel"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-95  | safc5be6f67e2 | "Yes"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-96  | s8c61a260be83 | "slid.bs.carousel"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-97  | sb7677674de16 | "Carousel"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-98  | s207615573143 | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-99  | s33cb267571e9 | "activate.bs.scrollspy"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-100 | sab668eb6f179 | "Scrollspy"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-101 | s6cf1035de09a | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-102 | sfbcf342bc91c | "toggle.vn.button"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-103 | s234fb2ca9e21 | "Button"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-104 | s630b08a6776f | "No"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-105 | s106248318c06 | "Read the properties of a .bs. event itself"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-106 | s3a788f53d20a | "it carries no detail"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-107 | sedc912a7f37f | "relatedTarget names the opener on show and shown"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-108 | sb0faa46dd744 | "clickEvent holds the press on the page that"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-109 | s2225a6260bc6 | "direction, from, and to tell a Carousel slide"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-110 | s24c1fd531262 | "On a Button, read event.detail.active"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-111 | s08b7f55d100d | "Listen for a Dropdown event on the toggle,"                         |      |      |       |      |          | Await the audit. | owed audit |       |

## Invoke commands

| id              | statement     | lead                                              | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-112 | s8c0c499324f6 | "On a button with type=button, name the target's" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-113 | s46a1ebb6816f | "Meet the Needs cell of the command"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-114 | s32f51d642fee | "without it, the press does nothing"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-115 | sf1e874eadbab | "To refuse the press and keep the focus,"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-116 | s5d8b5c22b310 | "From a script, call the controller's method"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-117 | seb7bc2a7728c | "command serves a press alone"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-118 | s83c927acfb1b | "The element that holds the text"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-119 | s558a45097c2a | "createVeneerCopierPlugin()"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-120 | s071db79045ab | "The input"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-121 | sc796e9833782 | "createVeneerAutocompletePlugin()"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-122 | s7ed6a64c3f43 | "createVeneerComboboxPlugin() for a combobox"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-123 | sd005482e6c0e | "The data-vn-follow host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-124 | s8eb80b19ab96 | "createVeneerFollowPlugin()"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-125 | sc99e2d0a2059 | "The element to enlarge"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-126 | s918f3fcaef22 | "createVeneerFullscreenPlugin()"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-127 | s9277221e9edf | "The element to move out"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-128 | sa4ebb7ff4aaa | "createVeneerPopoutPlugin()"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-129 | s6b563b0c378c | "The element that keeps the screen on"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-130 | s5977f654644a | "createVeneerWakePlugin()"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-131 | s1911baca8e67 | "The element whose mode the press sets"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-132 | s4bb586e1480a | "the button carries the choice in value"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-133 | s7bee024173a2 | "createVeneerModePlugin()"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-134 | sf3c3542d014f | "The data-vn-drag host"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-135 | s142731eb1108 | "the button stands in the item"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-136 | s23d6b097a99b | "createVeneerDragPlugin()"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-137 | sb14ed4a0b081 | "The data-vn-tree host with data-vn-reorder"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-138 | sd08cfc13adcf | "A live VeneerTree"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-139 | s1de4bdf1f39b | "The data-vn-calendar host"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-140 | s784c1cd79682 | "A live VeneerCalendar"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-141 | sf0f76f2f319b | "The data-vn-wizard form"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-142 | s5d99c1ae3d2c | "A live VeneerWizard"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-143 | s5fc9f90c31c4 | "The data-vn-player host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-144 | s8ad121264d75 | "A live VeneerPlayer"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-145 | s1ff139e93ab5 | "The data-vn-password host"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-146 | s5c3afe158aaa | "A live VeneerPassword"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-147 | s0a64ebf4267d | "The data-vn-intake host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-148 | s01e58d4d0d9b | "A live VeneerIntake"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-149 | s045bf96bf9de | "The data-vn-editor host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-150 | sfb4b07c7d70e | "A live VeneerEditor"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-151 | seb923f7c6b88 | "The data-vn-editor host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-152 | s3edc0667ff2c | "A live VeneerEditor"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-153 | s159cdb1ccf0d | "The data-vn-editor host"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-154 | s413f1b12b8b3 | "A live VeneerEditor"                             |      |      |       |      |          | Await the audit. | owed audit |       |

## Catch errors

| id              | statement     | lead                                                      | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-155 | sa3ab9e2b0ca3 | "Expect a throw from a factory call and"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-156 | sfb1a1e26b262 | "Expect a window error event from a boot"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-157 | s86ee6fdb1863 | "Read code, then correct the markup or the"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-158 | s5b5d0c05495e | "Refuse a catch that hides it"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-159 | se3d8895a1a61 | "Find a code that the following table lacks"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-160 | se9bf28384f29 | "getOrCreateInstance finds no element for its host or"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-161 | sb1c56949a590 | "new Veneer() meets a live scope on its"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-162 | s5d4b6c768e02 | "call createVeneer"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-163 | sd31bd7de14dd | "start(element) runs on a destroyed scope, or an"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-164 | safe0bb5a8cf7 | "An engine failed as its scope ran stop(element)"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-165 | s38f0622ee8a1 | "context.errors holds each failure"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-166 | sa70c9b42217c | "create() or new meets a live engine of"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-167 | s89ebb61f9eca | "The host belongs to another document, or the"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-168 | s01b6f98bb185 | "show() on a Dropdown toggle with no dropdown-menu"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-169 | s4f0abe93aaf3 | "show() on a Tooltip or a Popover whose"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-170 | s3eeb7a9ae980 | "data-vn-popover names no template that holds an element" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-171 | s0c0b67bc25d7 | "trusted-types of the page leaves out veneer"             |      |      |       |      |          | Await the audit. | owed audit |       |

## Tear down

| id              | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-172 | s8999ac14a9bf | "destroy()"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-173 | sdc874de6908c | "destroyed"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-174 | s5394432b5d1e | "dispose()"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-175 | s6dce7f3af89d | "isDisposed()"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-176 | s34db7290d74f | "Before its host leaves the page, end each"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-177 | s81e565d0bd54 | "Then call destroy() on the scope that createVeneer" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-178 | sc009dbe0757f | "the scope ends only the engines that it"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-179 | s14430d4fce13 | "For markup that leaves a live page, call"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-180 | sca479828486b | "In a Vue component, follow vue.md"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-181 | s26b8560e8529 | "In a component of another framework, construct in"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-182 | sf9a402e0f379 | "Keep its bindings off each attribute, class, and"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-183 | s7488ab72bfaf | "When the framework swaps the element, end the"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-184 | s26e7e54e2f0f | "Leave the cleanup to the teardown"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-185 | sdb455d4ae671 | "it removes what the engine drew and restores"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-186 | sb7b3494a5008 | "The values, the text, and the order that"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-187 | s2e874f3d650f | "On a Modal, an Offcanvas, or a Toast"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-188 | sb02182f4a36a | "dispose() alone hides it at once, with no"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-189 | sef8228e673a0 | "Before you destroy a scope, call dispose() on"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-190 | s6cab7563be9e | "the scope hides the panel with no event,"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-191 | s8ac6ba9faf8c | "To learn that an engine ended, read destroyed"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-192 | s7ca344219618 | "no teardown fires an event"                         |      |      |       |      |          | Await the audit. | owed audit |       |

## Bootstrap families

| id              | statement     | lead                                                                                   | role      | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | -------------------------------------------------------------------------------------- | --------- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsScope-193 | sd17c36a44d41 | "Refuse Bootstrap's own script and Popper on the"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-194 | sd23d0eb0a68e | "In the place of new bootstrap.Modal(host, options), call"                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-195 | s9be6307fc491 | "Refuse Bootstrap's class statics, as VERSION and Default,"                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-196 | sb22c6003e606 | "the entry has none"                                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-197 | see53eaafc6b7 | "Take the whole markup and the data-bs- options"                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-198 | sa1bd96e641bf | "the plugins read them"                                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-199 | se0546117b8cd | "Start a Popover or a Tooltip by its"                                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-200 | s0c67a2f57266 | "Show a Toast by createBootstrapToast(host).show()"                                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-201 | sfa9956ce9f46 | "Any other family starts at boot or at"                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-202 | s568e88245474 | "createBootstrapPlugins() starts a Scrollspy at boot, on each"                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-203 | s5ba5e82a3fb5 | "data-bs-dismiss=alert on a button in the alert"                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-204 | sed4bd1b825a4 | "data-bs-toggle=button on a button that holds a pressed"                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-205 | s2c976730e4e7 | "the plugin writes active and aria-pressed"                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-206 | s11af66fbfa5d | "carousel-item parts in the carousel"                                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-207 | s620cf6834925 | "data-bs-target=#ID with data-bs-slide=next or data-bs-slide-to=N on a button"         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-208 | s697521685246 | "data-bs-ride=carousel on the host to move from the"                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-209 | s1e9d3bdffd1d | "data-bs-toggle=collapse and data-bs-target=#ID on a button"                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-210 | s4334e8ffd184 | "the id on the collapse"                                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-211 | s5b72b7271964 | "data-bs-toggle=dropdown on a button beside its dropdown-menu"                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-212 | sbe7623af3525 | "data-bs-toggle=modal and data-bs-target=#ID on the opener"                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-213 | s666333602cb8 | "a modal-dialog in the modal"                                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-214 | sd1ac2a7bade3 | "data-bs-dismiss=modal on a button in it"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-215 | sacb27c896bb1 | "fade on the modal for the motion"                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-216 | s577ac783d32f | "data-bs-toggle=offcanvas and data-bs-target=#ID on the opener"                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-217 | se51b5ac2d5e3 | "data-bs-dismiss=offcanvas on a button in the offcanvas"                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-218 | s9086d3973ab5 | "data-bs-toggle=popover, data-bs-title, and data-bs-content on the trigger"            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-219 | s463d207be505 | "data-bs-spy=scroll and data-bs-target=#NAV_ID on the part that scrolls,"              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-220 | s0294b6aee3b5 | "href=#SECTION_ID on each link of the navigation"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-221 | s596f99ef1e8d | "data-bs-toggle=tab, pill, or list with data-bs-target=#PANE_ID on each"               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-222 | s91a50734b2a9 | "the id on each tab-pane"                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-223 | sa685dc63a44e | "data-bs-dismiss=toast on a button in the toast"                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-224 | s9d9559edfaa4 | "data-bs-toggle=tooltip and title on the trigger"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-225 | s391dc90fc7da | "Leave to the engine what it writes"                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-226 | s464685f9a360 | "aria-expanded on each trigger of a Collapse and"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-227 | s32549706b53f | "hidden=until-found on a searchable collapse"                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-228 | sc94f2c792114 | "aria-modal on a Modal, and role=dialog where its"                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-229 | sf3d97b3d8e1f | "aria-describedby on the trigger of a shown Popover"                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-230 | s99bd3d7f1889 | "aria-label on a Tooltip trigger with no name"                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-231 | s6738fbc42cf3 | "aria-haspopup, aria-expanded, and aria-controls on the trigger of"                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-232 | s1d870b8c9309 | "Add an attribute of the following table to"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-233 | s5410978037f6 | "In a factory call, pass the same name"                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-234 | sd2ed913ce8ec | "Collapse"                                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-235 | s66285f6270d3 | "The browser's search finds the text of the"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-236 | sd0d6e2bfbdcd | "Dropdown"                                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-237 | s399b4ad97416 | "The focus returns to the toggle after a"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-238 | s455acab1ecee | "Modal, Offcanvas, Popover"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-239 | s9ee7ccf64795 | "The focus returns to the opener after a"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-240 | sfb8a4fa69968 | "Scrollspy"                                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-241 | s1ad6d2774b36 | "Marks the first link at the start of"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-242 | s229b84aa3b43 | "Toast"                                                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-243 | sdd3b87ebf61f | "Hides the toast when a Modal or an"                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-244 | s8c2000a95cc0 | "Popover"                                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-245 | s7c614dd45384 | "Shows a clone of the popover in template"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-246 | s8266d82b9f9d | "Popover"                                                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-247 | s27f755df88ee | "Makes the panel a dialog that takes the"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-248 | s7dfd9052da72 | "Popover, Tooltip"                                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-249 | sa44402b79091 | "Escape closes it, and the pointer over the"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-250 | s6e0e80e28c88 | "Popover, Tooltip"                                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-251 | s98a9802b6983 | "A press outside closes it"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-252 | sd7bc57514bb3 | "Popover, Tooltip"                                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-253 | s32db66d4ecf2 | "Keeps N pixels, 8 by default, between the"                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-254 | se3f6853584bb | "Put every space beside a collapse panel inside"                                       |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-255 | s6291d5812803 | "div class=collapse, then div class=pt-3, then the content"                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-256 | s24428dd9506b | "Refuse a gap of the parent, a margin"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-257 | sc081fbc7a67c | "each makes the page jump at an end"                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-258 | s134fb144bae0 | "Put a collapse-horizontal panel in a d-flex row"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-259 | s3e4736cc0912 | "Refuse flex-wrap"                                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-260 | s4dc60a6535fc | "the panel drops under the button as it"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-261 | s64880e8e2182 | "In a factory call for a Collapse, pass"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-262 | se636b96a2d4f | "without it, the call opens or closes the"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-263 | s80302b11bed8 | "Expect a Collapse to ignore show(), hide(), and"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-264 | s7ca31159873c | "read phase, or wait for shown.bs.collapse or hidden.bs.collapse"                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-265 | s3cefda71a651 | "Refuse dispose() as a way to turn it"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-266 | s77bce02572f2 | "After a press on a data-bs-toggle opener, expect"                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-267 | sb90ad5a0a7e9 | "For show(opener) in a script, pass returnFocus: true,"                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-268 | s6eddb6d8948a | "the focus then returns to opener, or, with"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-269 | s003b2d4d26fe | "Expect the modal of a Palette to return"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-270 | s059b8022dd9f | "Where an item of a menu opens the"                                                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-271 | s74249048dd32 | "write no fallback for that"                                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-272 | sa1e024f630e3 | "Where the opener can leave the page, write"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-273 | secb80a80833e | "after the opener, the engine tries each entry"                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-274 | sf32a0623427a | "Where an act inside the surface chooses the"                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-275 | s699dcee37e0c | "the engine calls the function at the return,"                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-276 | s7e0554039e6d | "Refuse a hidden listener that moves the focus"                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-346 | s59686f1d1522 | "For one panel that is a menu from"                                                    | direction |      |       |      |          | Advice.          | holds      |       |
| claimsScope-347 | sb1751fc26546 | "Where matchMedia('(min-width: 768px)') matches, move the panel into"                  | direction |      |       |      |          | Advice.          | holds      |       |
| claimsScope-348 | s7c2d91b8a0da | "Where it does not match, call preventDefault() on"                                    | direction |      |       |      |          | Advice.          | holds      |       |
| claimsScope-277 | sb8abb0bc9c57 | "For a target that the page draws after"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-278 | sd4bfd347d3b7 | "the engine resolves a selector as it starts,"                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-279 | sb77985ed0228 | "To return the focus with no scroll, add"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-280 | sa2452d5841e8 | "On an Alert that can hold the focus"                                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-281 | sdf059fe8a7fc | "after closed.bs.alert, where the alert held the focus,"                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-282 | s20d29d38cf86 | "An Alert has no opener, reads no attribute"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-283 | sfde7568982b4 | "Give a Popover that holds controls a named"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-284 | s42dff89755d6 | "In the template, write one whole popover with"                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-285 | sbd1b4b90e414 | "Close it by a button of the template"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-286 | s1a96887370e7 | "the sanitizer removes a button from a string"                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-287 | s970706c21650 | "Refuse untrusted text in a named template"                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-288 | s17d20be36ae6 | "the engine does not sanitize it"                                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-289 | s799e916cb876 | "Refuse sanitize: false and a sanitizeFn of your"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-290 | s0ace50f712bb | "For a Popover or a Tooltip with controls"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-291 | s3907a5843ae9 | "the focus reaches no control outside it"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-292 | sf37c6fe7a42b | "At the hide.bs.offcanvas event, call hide() on each"                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-293 | s657744d5dbdc | "a closed Offcanvas keeps the box of each"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-294 | sc82982716c8e | "Open a submenu by a dropdown-item dropdown-toggle with"                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-295 | s005dc845f2d4 | "On a Modal, write aria-labelledby, and aria-describedby where"                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-296 | s6b526497ce7e | "To refuse both Escape and a press on"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-297 | s54f6767d7acb | "a static backdrop alone refuses no Escape"                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-298 | scb2ba1dbc4b2 | "Expect hidePrevented at each refused close, and a"                                    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-299 | se37ba39fbc2d | "After the content of a shown Modal changes"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-300 | s6a3387cebed7 | "Where the page requires Trusted Types, name the"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-301 | s08e854d6ab47 | "Pass a factory the options of the following"                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-302 | sc5939e5f7062 | "Expect the default of Bootstrap 5.3.8 for each,"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-303 | s1497f14a2ba0 | "returnFocus"                                                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-304 | s97e7dc3312e7 | "None"                                                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-305 | sbaeb2ddae5e1 | "interval, keyboard, pause, ride, touch, wrap"                                         |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-306 | sd2a4e065572d | "parent, toggle, searchable"                                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-307 | s7ca5203a497b | "autoClose, boundary, display, offset, popperConfig, reference, returnFocus"           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-308 | sbd0072a0ad53 | "backdrop, focus, keyboard, returnFocus"                                               |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-309 | s416e5b9d66a6 | "backdrop, keyboard, scroll, returnFocus"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-310 | sf2320ecb6385 | "offset, rootMargin, smoothScroll, target, threshold, edges"                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-311 | s437dc9fcff4e | "animation, autohide, delay, overlay"                                                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-312 | s852352bc057e | "title, html, template, customClass, sanitize, sanitizeFn, allowList"                  |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-313 | sd6e0f3d4184b | "placement, fallbackPlacements, offset, padding, boundary, container, popperConfig"    |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-314 | se357fd9e2455 | "trigger, delay, animation, selector, autoClose, persistent"                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-315 | s6a4c9482a8db | "Those of Tooltip, with content, returnFocus, and role"                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-316 | s86d73128c078 | "Call the members of the following table"                                              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-317 | sd6b0e3c702eb | "Bootstrap's own methods, and the reads that Veneer"                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-318 | sec5232f8e56c | "isShown(), phase, close()"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-319 | sed4e8336e41e | "isActive(), toggle(force)"                                                            |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-320 | sba0b8a022d9f | "index, isCycling(), isSliding(), next(), prev(), to(index), cycle(), pause(),"        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-321 | s75c0256330c8 | "isShown(), phase, show(), hide(), toggle()"                                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-322 | s9fc974b53675 | "isShown(), menu, placement, show(reference), hide(), toggle(), update()"              |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-323 | sa3b4d095e535 | "isShown(), phase, show(relatedTarget), hide(), toggle(relatedTarget), handleUpdate()" |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-324 | s9ca97f44e55d | "isShown(), phase, isFixed(), show(relatedTarget), hide(), toggle(relatedTarget)"      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-325 | sbe96f90a1f5f | "isShown(), phase, isEnabled(), tip, placement, show(), hide(), toggle(),"             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-326 | s736966b6818b | "current, refresh()"                                                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-327 | sa87d6b99ff9c | "isActive(), pane, show()"                                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-328 | sb1c6ac9cb330 | "isShown(), phase, show(), hide()"                                                     |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-329 | s268fa484bcae | "On a Button, call toggle(true) or toggle(false) to"                                   |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-330 | s6a3057910820 | "a call that changes no state fires no"                                                |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-331 | s0e5f138dfbfe | "Call toggle() to turn it over"                                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-332 | s749becb844a9 | "Read phase as hidden, showing, shown, or hiding"                                      |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-333 | see9f8d4276c4 | "Read isShown() as true from the start of"                                             |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-334 | s062c8855e70e | "on a Toast, to the end of the"                                                        |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-335 | sc1b64239542b | "On a Popover or a Tooltip, also call"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-336 | s2a149029851a | "To change its words, call setContent with a"                                          |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-337 | sdafd82b63947 | "'.tooltip-inner', or '.popover-header' and '.popover-body'"                           |           |      |       |      |          | Await the audit. | owed audit |       |
| claimsScope-338 | sc8e838c4f52a | "On a shown panel, the call fills the"                                                 |           |      |       |      |          | Await the audit. | owed audit |       |
