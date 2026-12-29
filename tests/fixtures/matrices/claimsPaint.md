# Claims of paint.md

Which case proves each statement of `references/paint.md` in the `enterprise-veneer` skill?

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
| kind      | outcome   | `claim` where the statement says what Veneer, Bootstrap, or the browser does; `direction` where it only tells the reader what to do or refuse |
| home      | outcome   | the test file under `tests/` that holds the proof of a claim                                                                                  |
| proof     | outcome   | the title of one case of that file                                                                                                            |
| rows      | outcome   | the ids of the rows of an engine matrix that state the claim, with a space between them                                                       |
| evidence  | outcome   | the digest of the body of the case and of each cited row, from `computeEvidenceDigest`                                                        |

## Pick a pack and a mode

| id             | statement     | lead                                                                | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-1  | s9a5d80aa9133 | "Bootstrap's look"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-2  | sc725cfc674d6 | "None"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-3  | s06419071bfe7 | "The One Half palette, light and dark"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-4  | s273a26d3e823 | "@orkestrel/veneer/onehalf"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-5  | sa9c96dade538 | "Words at 7:1 and edges at 3:1 on"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-6  | s39264cfa4f80 | "@orkestrel/veneer/highcontrast"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-7  | sd225c896f885 | "Bootstrap's look again, on a part of a"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-8  | sbe2d274b8d9b | "@orkestrel/veneer/styles/themes"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-9  | sad6efa5e6bc4 | "Import the sheet of each value that the"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-10 | s54f49718f28b | "Take highcontrast where the task asks for words"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-11 | sfd79695889cd | "Take onehalf where the task names that palette"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-12 | s4c55de395300 | "Where the task asks for neither, take no"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-13 | s69f359fbb4d8 | "Under highcontrast, refuse text-body-tertiary for words that must" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-14 | saa21e94893ce | "the pack holds each at 4.5:1"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-15 | s0a26ddfa70bc | "Refuse two names in one data-vn-theme"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-16 | sbcef5c88ba00 | "each sheet matches the whole value"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-17 | sd0ebcf2cd130 | "Pick the pack and the mode apart"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-18 | s29e8a60676f6 | "data-vn-theme holds the pack, and data-bs-theme holds light"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-19 | s603b18b319f9 | "Write the pack on html"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-20 | sf9487e3e5330 | "To change it at a press, set or"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-21 | sc9632ba72fac | "On a part, write data-bs-theme beside data-vn-theme"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-22 | sd11b6893d162 | "without it, the part shows the light map"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-23 | sf6bcf636398f | "On a part that carries either attribute, write"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-24 | sbec0ba3288fc | "the attribute alone paints nothing"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-25 | s6a1805e4f5a2 | "Let the reader choose the mode by engines-platform.md"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-26 | sc2017058ca7e | "Refuse a data-vn-theme value of your own, and"                     |      |      |       |      |          | Await the audit. | owed audit |       |

## Set a token

| id             | statement     | lead                                                               | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-27 | s1cf11899b238 | "Write the rule in your application's own stylesheet,"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-28 | s549648bcd78c | "Name the scope by a data- attribute of"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-29 | s19f0934a4de9 | "Point a color at another token of the"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-30 | sd7537df8b537 | "For a value that differs by mode, write"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-31 | s19e7532a35a0 | "For a part of the scope with a"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-32 | s8863ce8aef6a | "the part takes the colors of its mode"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-33 | s5616e3248b9d | "For the fill and the buttons of a"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-34 | s9909b92a598e | "Pick a fill that holds the ink of"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-35 | s1c7e5e70c010 | "Refuse a write of a token that classes.md"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-36 | s0a68aed10fa2 | "--bs-border-radius, --bs-border-radius-sm, --bs-border-radius-lg" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-37 | s8823a75484bd | "The scope"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-38 | sa076077935e7 | "Its token, from classes.md § Tokens a class"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-39 | s267cad3ff394 | "The scope that the Set on cell of"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-40 | s11ca289c080d | "Its own tokens, as --bs-card-bg and --bs-btn-padding-x"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-41 | sca4cbe09e0d7 | "The element that wears the class"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-42 | s4b4391483811 | "a value on its parent does not reach"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-43 | s48d880ebe320 | "The token and its -rgb twin, as --bs-tertiary-bg"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-44 | s2ab782478261 | "bg-, text-, and links read the twin"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-45 | s001811b3ff10 | "The scope"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-46 | s1bccb92c0e54 | "Write a token from a script only for"                             |      |      |       |      |          | Await the audit. | owed audit |       |

## Hold the contrast bars

| id             | statement     | lead                                                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-47 | sd2701ac21f5b | "Take the bars from enterprise-bootstrap § Contrast bars"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-48 | s18da029f6446 | "The edge of a check box, a radio,"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-49 | sfcb5ec4b2cc1 | "The edge of form-control, form-select, input-group-text, and btn-body,"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-50 | sa463aa0da5a0 | "The ink and the edge of btn-outline-primary, btn-outline-secondary,"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-51 | s5213cdba6fc9 | "The words of a disabled button, check label,"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-52 | s70684840dda9 | "The fill of a progress-bar and of a"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-53 | s427ba87d801d | "Nothing"                                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-54 | sf08714560382 | "it keeps a part out of every class"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-55 | s5128907a9e05 | "To hold the bars on each control of"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-56 | scb3d70fcd809 | "To hold them on one part alone, write"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-57 | s03dc35b7cd34 | "Where the reader's device asks for more contrast,"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-58 | s2e5f5c2c718b | "Refuse a prefers-contrast rule of your own"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-59 | s01f0dd6a226e | "Refuse the --bs-btn-color repair of btn-outline-secondary that enterprise-bootstrap" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-60 | s05936eb1ebfa | "take btn-body, or contrast-outline"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-61 | s2e7ab68994ff | "Write a word that tells a state in"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-62 | sd557a028168a | "Refuse text-KEY for a word"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-63 | s45b9c7cb3388 | "On a link or a btn-link that stands"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-64 | scccd66841bd3 | "On a blockquote-footer, write text-body-secondary"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-65 | s01a8fe8e443d | "Put a validated field on a card, not"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-66 | sade21e145561 | "On a carousel whose slides wear bg-body or"                                          |      |      |       |      |          | Await the audit. | owed audit |       |

## Ink a mark

| id             | statement     | lead                                                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| -------------- | ------------- | ------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-67 | s1ea672ba69f3 | "Keep the status-dot and its word in one"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-68 | s3f704780601f | "in a d-flex row, a dot that is"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-69 | sfea1dccda0c7 | "A disc with no sign"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-70 | sb4b5516bb90e | "A disc with a dash"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-71 | s35c14c53a499 | "A disc with a check"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-72 | s6dba708effc8 | "A disc with an i"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-73 | s61dbb652e158 | "A triangle with an exclamation mark"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-74 | s18c59649d1a9 | "An octagon with an exclamation mark"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-75 | s9acd9442a7d5 | "A ring"                                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-76 | s991f89f9bd78 | "A disc with a pause sign"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-77 | s9bb03f0301e9 | "A disc in a ring that pulses"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-78 | s51a4a6ce27f5 | "A plain disc of half the size"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-79 | s812f58e8dfd2 | "Write status-dot-live or status-dot-sm beside status-dot and status-dot-KEY"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-80 | s13bd568527fa | "Neither draws the sign of the key, so"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-81 | sbc2d54722d9c | "Refuse a spinner-grow for a thing that stays"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-82 | s59962a258130 | "take status-dot-live, whose ring stops within 5 seconds"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-83 | s672f9059c44f | "Refuse status-dot-sm with info or warning on a"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-84 | s738e89776427 | "take a key that reads over 3:1"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-85 | sba8597155d55 | "status-dot status-dot-KEY, which wears the bright fill and"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-86 | s43516cb14716 | "The same classes, which take the ink of"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-87 | sa2b7c12ead81 | "The same classes"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-88 | s6b9153dca580 | "status-dot alone in the place of primary, light,"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-89 | sb2af3e76f273 | "badge text-bg-KEY around it"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-90 | s5b68f98d6472 | "text-KEY-emphasis on the words"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-91 | s255dd15694bd | "the mark beside them stays bright"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-92 | sbf76ae5ca0be | "text-KEY on a plain surface, no class on"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-93 | sb40e9a4ad3d7 | "the word or the figure beside it tells"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-94 | s956fbab4ffe9 | "bg-purple-subtle text-purple-emphasis, with border border-purple-subtle for an edge" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-95 | sefbc33ac5099 | "Beside each mark, write a word, and aria-hidden=true"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-96 | s5d895c765869 | "On a mark that stands alone, write role=img"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-97 | sc89cddcc4c41 | "Change a state by its status-dot-KEY class and"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-98 | s8e1a3c0699b8 | "Refuse text-KEY-emphasis on a mark that stands on"                                   |      |      |       |      |          | Await the audit. | owed audit |       |

## Paint focus and selection

| id              | statement     | lead                                                                  | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | --------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-99  | sd3218c080642 | "Leave the focus ring to the pack"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-100 | sb2dad7f3ca05 | "it draws one on every element that the"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-101 | s503cb8ed49f3 | "Refuse outline: none and a ring of your"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-102 | s58310e0a9495 | "Give each btn a variant class, btn-body for"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-103 | s8c2351e6d47e | "a bare btn draws no ring"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-104 | s41b5e2c1a69c | "Refuse shadow, shadow-sm, shadow-lg, and shadow-none on a"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-105 | s8fa9fd5e7038 | "each one hides its ring"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-106 | s75fe4631e30f | "To change every ring together, set --bs-focus-ring-width on"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-107 | sd86cebffe9df | "Leave its color to the pack"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-108 | sea5dfd265a32 | "Mark the one current item by the current"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-109 | s601bfcfe9dee | "Refuse a tint, an edge mark, and a"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-110 | se07249173384 | "Take text-body-secondary and text-KEY-emphasis off the words inside" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-111 | s80b9e0a5dec6 | "Mark a checked item among many by the"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-112 | scd8767fd45b7 | "Where the whole item answers the press, add"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-113 | sd994379c51d7 | "Mark a selected table row by table-active beside"                    |      |      |       |      |          | Await the audit. | owed audit |       |

## Paint a floating surface

| id              | statement     | lead                                                       | kind | home | proof | rows | evidence | why              | state      | today |
| --------------- | ------------- | ---------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsPaint-114 | s7214f663000a | "On a toast, write bg-body"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-115 | s8052285f2f77 | "Bootstrap's own fill lets the page show through"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-116 | s4e680a91735a | "Leave it off the template of an alert,"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-117 | s8daa98a67f87 | "On a fixed-top bar, write bg-body border-bottom, and"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-118 | sf2d1dc28bcf2 | "a navbar has no fill"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-119 | sabc194ab75ba | "On a modal-content, and on an offcanvas that"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-120 | sc6f9756fb05f | "Refuse it on offcanvas-BREAKPOINT, which stands in the"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-121 | s0f73db76e17a | "Leave dropdown-menu, popover, and tooltip their own fill" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-122 | s4cacfe2074e0 | "Tell a state by popover-KEY or tooltip-KEY in"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-123 | s2168734840c9 | "refuse bg- and text- on the panel"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-124 | sa3a3d03f3e7f | "In a part that carries data-bs-theme or data-vn-theme,"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsPaint-125 | s38b625ea948b | "without it, the panel stands in the body"                 |      |      |       |      |          | Await the audit. | owed audit |       |
