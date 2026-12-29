# Claims of vue.md

Which case proves each statement of `references/vue.md` in the `enterprise-veneer` skill?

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

## Install

| id          | statement     | lead                                                                       | kind | home | proof | rows | evidence | why              | state      | today |
| ----------- | ------------- | -------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-1 | s6207d5afa74a | "Install vue 3.5.48 or later beside @orkestrel/veneer"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-2 | s5d0f783f0707 | "Import useEngine and useEngineValue from @orkestrel/veneer/vue, and each" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-3 | s18941e2c70c8 | "Take the markup, the options, the members, and"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-4 | sbef4a4586f7c | "This file holds what differs in a Vue"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-5 | se473ef81df93 | "Refuse a component, a directive, or a composable"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-6 | s54babde014cb | "call useEngine with the factory of its card"                              |      |      |       |      |          | Await the audit. | owed audit |       |

## Construct an engine

| id           | statement     | lead                                                     | kind | home | proof | rows | evidence | why              | state      | today |
| ------------ | ------------- | -------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-7  | sdf8089c098d1 | "Call useEngine and useEngineValue in setup, before the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-8  | sd4a990eddc9c | "Pass the host as a template ref, a"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-9  | s801a849b7740 | "Pass every option in create"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-10 | s452c5150c4cb | "it runs one time for each element, and"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-11 | sb6f4742c56c6 | "To change an option, change the :key of"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-12 | s34fd81712812 | "In create, never unmount the component and never"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-13 | s5cd538be6e83 | "neither its ref nor a value that its"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-14 | s890c5eda05aa | "Read modal.value in the script and modal in"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-15 | s7c5614564be6 | "Expect undefined until Vue renders the host, while"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-16 | s8a641a3a0342 | "call a member as modal.value?.show()"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-17 | s0c0f3bc49bc7 | "Refuse a write to either ref"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-18 | sb564bef7e5af | "both are readonly at run time"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-19 | s680a79239170 | "Call useEngine one time for each host, and"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-20 | s55c323b4f876 | "Refuse a second call for that host"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-21 | s59d27c4dc87e | "both refs hold one engine, and the first"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-22 | s53e8a79f1438 | "While a Suspense waits for another branch, expect"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-23 | s68e5378dcde7 | "Expect another engine after the host returns"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-24 | s3aca9ef98491 | "Put KeepAlive around the Suspense, never inside it"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-25 | sb3fa6c7e17e8 | "inside a Suspense that waits, a component that"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-26 | sedb833ba55d5 | "End an engine by removing its host"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-27 | seae0d2f07a0f | "by v-if, by another :key, or by the"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-28 | s2aa4f595e84f | "Refuse destroy() and dispose() on it"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-29 | s3661e1fbc376 | "an engine that other code ends dispatches no"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-30 | s8a864a24d93d | "To close a shown Modal, Offcanvas, or Toast"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-31 | s88b9e3a25d09 | "an engine that ends while shown fires no"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-32 | s322bfedd8714 | "Name each event of useEngineValue from the _EVENTS"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-33 | scb983d70fb08 | "Expect the value to change after a hook"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-34 | sc94836fccc56 | "Call hide() again in the shown hook, as"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-35 | s716c73ef29f2 | "hide() of a Modal does nothing while the"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-36 | s06acce09d518 | "Where an element that hides opens the Modal,"           |      |      |       |      |          | Await the audit. | owed audit |       |

## Build a scope

| id           | statement     | lead                                               | kind | home | proof | rows | evidence | why              | state      | today |
| ------------ | ------------- | -------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-37 | s7a8f27f51724 | "Build one scope on the root element of"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-38 | s1c57284f4f99 | "Construct it as new Veneer(element, { plugins })" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-39 | s6474363fc779 | "Refuse createVeneer in create"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-40 | s21e08435419f | "on a root with a live scope it"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-41 | s61d4a1f1bf9b | "The constructor throws VENEER_ROOT there"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-42 | s2c75c50fd162 | "After Vue renders a component that arrives later" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-43 | sed84b8392f06 | "useEngine builds one engine and starts no scope"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-44 | sf3d300c53afe | "Leave to the scope each host that markup"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-45 | sb15d4efb7330 | "Call useEngine for each engine that the script"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-46 | s29e2e4d5833b | "Expect a factory that takes no options in"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-47 | s5a45a3e1a7e4 | "useEngine ends it with the host, and the"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-48 | sf68e55b08186 | "Expect a factory that takes options in create"    |      |      |       |      |          | Await the audit. | owed audit |       |

## Bind a model

| id           | statement     | lead                                                        | kind | home | proof | rows | evidence | why              | state      | today |
| ------------ | ------------- | ----------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-49 | sfefd8a2aaab6 | "Write the markup of engines-lists.md § VeneerCombobox and" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-50 | s947bcf736d48 | "Put v-model on the select of a Combobox"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-51 | s63f8a5187c46 | "From the engine to the model, write no"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-52 | s5388869049eb | "Vue hears the choice and the edit"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-53 | sde54dfbd823c | "From the model to the engine, call refresh()"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-54 | s504deaebd8a3 | "Refuse a watcher with flush: 'post' for it"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-55 | sdc6bfdc24f89 | "that watcher runs before Vue writes the select"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-56 | s4fea8c88503e | "Render the options of the select with v-for"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-57 | s510286f4fedd | "Leave the listbox and the region empty in"                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Keep what the engine writes

| id            | statement     | lead                                                           | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | -------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-58  | s43a97f6c25ac | "Hold each binding of the following table off"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-59  | s2f8b96155b4a | "Inside a Teleport, write one element around the"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-60  | s4e796e3fa973 | "VeneerDrag, VeneerTagger, VeneerTree, and BootstrapOffcanvas" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-61  | s066ff71d5d68 | "Refuse a Teleport that moves a Modal to"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-62  | sa4dedbad3c22 | "its backdrop stays in the first document"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-63  | s87350ced0b99 | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-64  | s77167dbc8b18 | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-65  | s9dcf93ae59be | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-66  | s755bb1c8515c | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-67  | sa4cd5797a2e3 | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-68  | se2f6c233833f | "show and each class of the engine are"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-69  | sa7415b470250 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-70  | s6499749da633 | "bind it on a wrapper or on a"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-71  | s6a3798595123 | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-72  | s675031336399 | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-73  | sfe95070d6c43 | "never empty it"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-74  | s82ad076f25d5 | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-75  | s87817a3c17eb | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-76  | s52a85c6feb21 | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-77  | s90d0e593066b | "it owns display"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-78  | s0666027c38e3 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-79  | sb38e2d266236 | "put it on a wrapper, or take v-if"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-80  | s5b4defe48b6d | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-81  | sa848430c6a6b | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-82  | s27cbc8e33f6a | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-83  | sbcb2bb83de06 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-84  | s6f651529097f | "Vue alone, at each render"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-85  | s13afc973db14 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-86  | sd09fecc36d27 | "Vue alone, at each render"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-87  | s4003d969755d | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-88  | s5996d481b991 | "any other compiled template keeps both"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-89  | sbc4432275576 | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-90  | s586e0051277d | "the element stays through the transition, after its"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-91  | s3ebd994ef45b | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-92  | sc50763fb1114 | "§ Construct an engine"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-93  | sb28f4c465bab | "Vue alone, after the value of the memo"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-94  | s43975ae881d9 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-95  | sa37b5f1d05d2 | "Vue alone"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-96  | s0d995a6827af | "Leave the part empty"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-97  | sfde6846a2d21 | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-98  | s23a5385d412c | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-99  | s9ddddfd95b34 | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-100 | s3628bff8097f | "Write it, with the key of the row"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-101 | sa8784a33047d | "Through the array, add, move, or remove a"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-102 | s19e5ed497c28 | "the grid gives a row that Vue inserts"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-103 | s4a1fd5328f85 | "Vue alone, and the document takes it at"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-104 | s6ef96c725107 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-105 | s46f3545da3fc | "§ Bind a form"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-106 | sa8aaf0a975ac | "The engine alone, and Vue places a later"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-107 | s35f1249c1371 | "Prevent move of a VeneerDrag, or close of"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-108 | s8dd9de9fe942 | "§ Reorder a list"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-109 | s3ef1b66e4a0f | "The engine alone"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-110 | sb43a133fe231 | "with the event prevented, Vue alone"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-111 | s254cd6f293b1 | "an item that leaves stays in the host"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-112 | s8c3dd23f32c0 | "Refuse"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-113 | sa9c5d7c6c912 | "§ Reorder a list"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-114 | s4f9af1061fe5 | "Both"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-115 | sbd18e4c6573c | "Write it"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |

## Bind a form

| id            | statement     | lead                                                | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | --------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-116 | sc048f7734a93 | "Hold the document of createForm in setup, and"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-117 | sa6bfcaae09a5 | "Pass the first values in values of createForm"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-118 | s080be042e137 | "Refuse :value and v-model on a control of"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-119 | se980d6c9b30f | "a render overwrites the text of the person,"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-120 | s66d11c1cf982 | "Write a value from script with fill on"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-121 | s88960510186a | "Read dirty, a value, and each refusal from"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-122 | s980c05f516b2 | "End the document with destroy() in onScopeDispose" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-123 | sa7281493a965 | "useEngine ends the engine alone"                   |      |      |       |      |          | Await the audit. | owed audit |       |

## Reorder a list

| id            | statement     | lead                                                       | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | ---------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-124 | sb943c6b447cf | "Add the buttons of engines-components.md § VeneerDrag to" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-125 | sab0190f492a8 | "Pass on: { move }, call preventDefault() there,"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-126 | s169ab42b85dc | "Vue moves the rows"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-127 | sc8610a8210e7 | "Refuse the default move under v-for"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-128 | s6344eb8d50be | "Take move, never commit"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-129 | sf2053a09cc3d | "commit must return after the rows rendered, and"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-130 | s996d9accde3c | "After the move, write the sentence of the"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-131 | s9bf5254e6289 | "the engine speaks no move that you prevent,"              |      |      |       |      |          | Await the audit. | owed audit |       |

## Fill a toast template

| id            | statement     | lead                                                     | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | -------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-132 | s43208370eb93 | "Hold the markup of each toast of engines-components.md" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-133 | sfdb2f260ac2b | "Vue puts the children of a native template"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-134 | sba29fc3bbedb | "Pass the words of a toast in text"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-135 | s7bdf3041e3ec | "Refuse text of a reader in the constant"                |      |      |       |      |          | Await the audit. | owed audit |       |

## Keep a screen alive

| id            | statement     | lead                                           | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | ---------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-136 | s116770aa90a6 | "Under KeepAlive, expect the engine to end at" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-137 | s216d5505c1ca | "Hold in setup what must outlive the engine"   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-138 | s6a4eb17a30a0 | "a form document, a grid, or a shallowRef"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-139 | s38f6e827ced8 | "Pass it or fill it in create"                 |      |      |       |      |          | Await the audit. | owed audit |       |

## Catch errors

| id            | statement     | lead                                                                               | kind | home | proof | rows | evidence | why              | state      | today |
| ------------- | ------------- | ---------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsVue-140 | sf5dd1d7e9c1c | "Expect an error of create, and of the"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-141 | sda75f1497548 | "onErrorCaptured of a parent, then app.config.errorHandler unless onErrorCaptured" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-142 | s1836c1d36d68 | "The ref stays undefined"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsVue-143 | sf5b592d015cb | "Expect an error of a later read as"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
