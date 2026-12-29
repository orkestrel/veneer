# Claims of engines-content.md

Which case proves each statement of `references/engines-content.md` in the `enterprise-veneer` skill?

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

## Before a card

| id                     | statement     | lead                                   | role | home | proof | rows | evidence | why              | state      | today |
| ---------------------- | ------------- | -------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-1 | s9e11531cd473 | "Write what the reader must hear on a" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-2 | sa758d9189eca | "no engine of this file adds one"      |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerFollow

| id                      | statement     | lead                                                           | role | home | proof | rows | evidence | why              | state      | today |
| ----------------------- | ------------- | -------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-3  | s2306febd0d4e | "A scrollTop write on each line"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-4  | s6d261a137fbe | "a jump to the end while the reader"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-5  | sc2023ce57447 | "data-vn-follow on the element that scrolls"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-6  | s38e5663119f8 | "An empty div, the last child of the"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-7  | sbc55f2fbc098 | "You"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-8  | s0e17bfb7428d | "The end that stays in view"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-9  | sf9558341f5da | "The host"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-10 | s26fa04ed952e | "Engine"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-11 | sbd89dc907bc7 | "The log rests at its end"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-12 | s7482251b2f7f | "A host with no tabindex"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-13 | sb5410b3071b3 | "Engine"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-14 | s235c517a72de | "Lets jump() focus the host"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-15 | sa6eca7dd1024 | "Each --follow button outside the host"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-16 | s009b630d99ef | "Engine"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-17 | sdca5064a3529 | "The log rests at its end"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-18 | s90cda155a6fa | "Listeners follow, leave"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-19 | se3e1e5f82551 | "The log rests at its end"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-20 | s99019613fc3a | "Scrolls to the end and moves the focus"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-21 | s6a1b82309690 | "Owns what the engine wrote"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-22 | sc0821eb46d10 | "Runs jump()"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-23 | se082f6670eae | "After a scroll came to the end"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-24 | s37655f7090f7 | "after one went from it"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-25 | sfec2d23fe37b | "The host lacks data-vn-follow, or its last child"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-26 | sb3001f2551e8 | "An option stands in no Option row, or"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-27 | s8af1f017d5f7 | "destroy()"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-28 | s8ed097e84fcf | "the buttons that the engine hid show, the"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-29 | s150053ab4078 | "Insert each entry before the data-vn-follow-end element, the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-30 | s42764d9ec7bf | "the log follows with no call of yours"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-31 | s0eeef94b8ab1 | "Put the --follow button outside the host"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-32 | sc7c859059b7a | "the engine hides no button inside it"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-33 | s61df342a79b1 | "Write role=log where each entry must be spoken,"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-34 | s9d0d945cf0d8 | "the engine writes no role and no aria-live"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-35 | s855ca8cf0277 | "After the reader sends a message, call host.scrollTo({"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-36 | scbe5d41e2477 | "jump() takes the focus from the field"                        |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerPlayer

| id                       | statement     | lead                                                                         | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ---------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-37  | s25da30f3a565 | "A play() or keydown handler of your own"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-38  | s66dde2ffc004 | "a video with no captions"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-39  | sfe1774bb5644 | "a file that starts by itself"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-40  | s5f2dd42a1259 | "one file that the browser's controls serve"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-41  | s3bc250e83efc | "write controls, with no engine"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-42  | s1b7eceec4d8f | "data-vn-player on an element that wraps one audio"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-43  | s973b3a0c5fe3 | "An element that holds links"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-44  | sdd50f6b854d7 | "You"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-45  | s3df00ec4c19c | "The track list"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-46  | sb43f7937265c | "a press on a link plays its file"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-47  | sb328c0647993 | "An input with type=range"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-48  | s7d110afc368e | "You"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-49  | s14fd405a8f07 | "Shows and moves the time"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-50  | sf46d0b6dfca7 | "An input with type=range"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-51  | s87cbd88153ed | "You"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-52  | s01792761c25b | "Shows and sets the volume"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-53  | saaaf53991be3 | "write value=100"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-54  | s491a47c6cc93 | "An element for each"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-55  | sc656d9c0d4df | "You"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-56  | s2b8f51ce0c72 | "Receives the time, as 1:05"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-57  | s45b598d51f77 | "receives the length, or -:-- while it is"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-58  | s3091da316f88 | "An element"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-59  | sc3f6ad9114e2 | "You"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-60  | sf839c66276f6 | "Receives the lines of the captions or subtitles"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-61  | s5547e4a08be3 | "--captions turns the first such track on where"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-62  | s461cacc47bd9 | "Without the part, and in a picture-in-picture window,"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-63  | scb5b97a4c57d | "The data-vn-player-captions part"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-64  | sd49d5bdf484e | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-65  | sf31511f4756b | "No line shows"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-66  | s1fca13758fe6 | "The link of the loaded track"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-67  | saa8a7fc5329d | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-68  | s8bc1d19ebade | "The file that the media holds"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-69  | sf2bde2879246 | "The --play, --mute, and --captions buttons"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-70  | sad6f2ac85a8c | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-71  | sd5bf715c9aec | "The media plays"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-72  | s534b82f9d281 | "the sound is off"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-73  | s396e3d433ff0 | "the captions are on"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-74  | sf5f39a09f6d6 | "The --previous, --next, and --captions buttons"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-75  | s03b773ea5ce4 | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-76  | s9cad42d3cbb8 | "No track stands on that side"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-77  | sf7128aeede06 | "the media has no caption track"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-78  | s264aa5aa163f | "The seek range and the volume range"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-79  | saba2a76348ca | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-80  | sdb6b330c6b92 | "The time and the volume"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-81  | s7e201e7302f2 | "the seek range is disabled while the length"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-82  | s2139c461e337 | "The media"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-83  | sead4b9f64d5e | "Engine"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-84  | s7c1b39c37b5a | "Removed while the engine lives"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-85  | sdc8da3a276da | "Pauses this player when another sound or video"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-86  | sdb084b5c8642 | "write it on each player of the page"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-87  | s5c526d68f073 | "Listeners play, change, end, track, error"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-88  | s7cd2bc9decda | "The audio or the video"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-89  | se3ee5191136c | "set the speed by its playbackRate"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-90  | s7d7d5e6f298a | "The media plays"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-91  | sf8f329be4ee0 | "Asks for a start"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-92  | sba55f2bd5afb | "never rejects"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-93  | s944e86f9e752 | "a refusal fires error.vn.player"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-94  | s3eb77a3bafad | "Pauses and keeps the time"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-95  | s510af0be67f9 | "Owns what the engine wrote"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-96  | s3899537cf789 | "Plays or pauses"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-97  | s10e2510ae715 | "Turns the sound off or on"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-98  | s0a0760fb832b | "Turns the captions on or off"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-99  | s8377461dc2e0 | "Loads the track before or after"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-100 | s082ce1556e2d | "Before a start"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-101 | sac898be6efe3 | "prevented, the media stays paused"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-102 | s1ab5ad56e529 | "After the media started or paused, whatever caused"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-103 | s9b24ad9c6903 | "After another file began to load"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-104 | s66a93b3d093c | "track is its link"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-105 | sf92036083a2f | "After the media reached its end"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-106 | s6d969f909c5b | "After the browser refused a start, or play()"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-107 | s6757647328d5 | "The host holds no audio and no video,"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-108 | s696bca628678 | "An option stands in no Option row, or"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-109 | s045667f373d8 | "destroy()"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-110 | s6df9d5f1c1fc | "the browser's controls and the parts as you"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-111 | sfc34db6d91e5 | "Keep controls on the media"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-112 | s99690aa1a7af | "it serves until the engine starts"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-113 | s4e8e0132b668 | "Write its src as the href of one"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-114 | sf91f771db402 | "On change.vn.player, move active to the tab-pane of"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-115 | sbf502dd89a44 | "Give a video playsinline, an aria-label, and track"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-116 | sfee6a0f2de7e | "Stand it and div class=video-captionp data-vn-player-captions/p/div in one" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-117 | sed4adef549f8 | "Name these keys in the help of the"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-118 | sa505dfd9948a | "k or Space plays or pauses, Left and"                                       |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerPopout

| id                       | statement     | lead                                                 | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ---------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-119 | s178e4a30d386 | "window.open()"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-120 | s9709b726660f | "The video, or any other element, whose id"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-121 | sc53376fe77e6 | "no attribute of its own"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-122 | sbb35c07913d1 | "Each --popout button"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-123 | sf444a92a11ed | "Engine"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-124 | s04dcf217037e | "The host stands in the small window"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-125 | s5f6e49fa6158 | "Each --popout button"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-126 | sd7479cd0f848 | "Engine"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-127 | sd4137d92d894 | "The browser offers no small window"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-128 | s02985d9f7a36 | "Listeners enter, exit, change, error"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-129 | s3bf51619a075 | "The host stands in the small window"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-130 | s4dda4a202531 | "Moves the host out"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-131 | s52f3bfa1d8fd | "moves it back"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-132 | s04984a979b45 | "neither rejects"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-133 | sa6df931b20d6 | "Runs enter() or exit() by active"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-134 | sc1ebf37d7ad5 | "Owns what the engine wrote"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-135 | se5b23aed414f | "Runs toggle()"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-136 | s9acf481efc62 | "Before a move out"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-137 | s72c679df2b9c | "before a move back"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-138 | s90bc8f39db3a | "prevented, the host stays"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-139 | sc9110584430e | "A window that the reader closes fires no"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-140 | s98cc871f9c1d | "After a move, a window that the reader"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-141 | s83abe56f3a77 | "After the browser refused a move, or offers"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-142 | sb1c570c004f9 | "An option stands in no Option row, or"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-143 | sc233b0c79439 | "destroy()"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-144 | se50b6fd2830d | "a moved element returns to its place, and"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-145 | s39eb8141726b | "Write the button in the markup before load"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-146 | s24852b90e4d2 | "the plugin starts the host of each --popout"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-147 | s2914177970e1 | "For a button that you insert later, call"           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-148 | s8f82ff1605ee | "Put the button in a host that moves"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-149 | s7b944ba78480 | "Call enter() in the handler of a press"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-150 | saa8271fac63a | "the browser refuses it anywhere else"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-151 | s32090698152d | "Offer a host other than a video only"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-152 | sf172ccaa62ed | "Reach a part of the host by host.querySelector(),"  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-153 | s8954a7bb2db0 | "the host leaves the page's document"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-154 | sa47650a82956 | "Leave a data-bs-toggle part and a --copy button"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-155 | s3470f9c4578c | "the scope hears no press in the small"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-156 | sa738d2121931 | "For a data-vn-confirm button that you render after" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-157 | s403073d1c7a5 | "without it, the first press acts"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-158 | s4eb9a35bc1c9 | "The plugin gates every earlier one inside the"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-159 | s72d3a837f7cd | "In a scope whose root stands inside the"            |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerResizer

| id                       | statement     | lead                                                             | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ---------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-160 | s863d578d591a | "A pointer handler of your own"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-161 | s295ace3ad385 | "a separator in the last column"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-162 | s9525f0aa0a59 | "colspan in the last header row"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-163 | s57a12a89ae48 | "a rowspan cell of an earlier header row"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-164 | scc75e629de8d | "data-vn-resizer on a table with a thead"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-165 | s4dd4e6c441ba | "An empty span, a direct child of a"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-166 | s86727fb3ac39 | "You"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-167 | s89637bd797ba | "The edge between this column and the next"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-168 | s9e44c76fb0a2 | "needs aria-label"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-169 | sf9ed0badfbf4 | "aria-disabled=true, here or on the table, refuses each"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-170 | sedd173053ff9 | "The table and the separator"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-171 | s01394bb14edd | "Engine"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-172 | s6a97a28ac5bb | "A drag runs"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-173 | sd57422a43669 | "A header cell that holds a separator and"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-174 | s56c46aa3f0ae | "Engine"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-175 | sac4937d4e51a | "The text of the cell"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-176 | s59216cb7e445 | "Narrowest column in pixels"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-177 | sa0a37f171a1e | "no column narrows past its content"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-178 | s23f69da1785e | "Percent of the row that Left or Right"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-179 | s0cd423ea076c | "Home and End go to the ends"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-180 | s956c026d001a | "Listeners start, resize, change, end"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-181 | sd8909bb416e7 | "Sets the column at an index from 0"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-182 | sdead07565150 | "the next column that shows gives the rest"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-183 | s117dd63e31c4 | "false where none shows, while a drag runs,"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-184 | s3696002b01c2 | "Returns the authored widths, as Enter and a"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-185 | s683495dc454d | "The percent of each column"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-186 | s8e68c6d2cb21 | "undefined for the authored widths"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-187 | sb3e2de7cb50a | "A drag runs"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-188 | sd19b8931a43a | "Before a drag by pointer"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-189 | sb2e8604489b8 | "prevented, none starts"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-190 | sf3b73048f3d4 | "Before each change"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-191 | s2991c3b89227 | "from and to read as sizes, and by"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-192 | sf04dd3fd3c4c | "prevented, the widths stay"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-193 | s8e66310c6954 | "After each change"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-194 | sc030b93e92ce | "After a drag"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-195 | s4381c72886d9 | "aborted reads true where the widths went back"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-196 | s0b515b7fa8b0 | "The host is no table with data-vn-resizer and"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-197 | sff9d30a70777 | "the last header row holds no separator"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-198 | s9e2f20f5c082 | "one stands in the last cell, twice in"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-199 | s3dad5b1be4f2 | "a rowspan cell of an earlier header row"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-200 | s366b98d63424 | "A separator lacks aria-label and aria-labelledby"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-201 | scf46916f0b8a | "min is under 0, step is not over"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-202 | s9899907922fc | "resize() names a column with no separator"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-203 | s646dfd6cbd0f | "resize() receives no finite number"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-204 | s3dbe512163fe | "destroy()"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-205 | s715f4a48cc92 | "the authored widths return"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-206 | s85e2bfaf8aa5 | "Write the separator after the text or the"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-207 | s7970194fe3a8 | "Write data-vn-resizer beside data-vn-table where the rows also" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-208 | sed8c85a10d94 | "Store event.detail.to of change.vn.resizer"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-209 | sb80eaaba6f8c | "Restore it by one resize(column, size) for each"                |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerSplitter

| id                       | statement     | lead                                                          | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-210 | sccd43b667824 | "The CSS resize property"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-211 | s5cdd8d734551 | "a pointer handler of your own"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-212 | s4b9e26382f58 | "a padding or a border on a pane"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-213 | s7a1ac80cefea | "write them on an element in it"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-214 | s48491346b5f1 | "data-vn-splitter on a div that holds a pane,"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-215 | s3a566613055c | "Two direct children of the host"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-216 | sef185f0ddd80 | "You"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-217 | s10af8762462c | "primary, with an id, takes the size and"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-218 | se3536322f470 | "secondary takes the rest"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-219 | s792421aed9b3 | "An empty div, a direct child between"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-220 | s2ae6b481d504 | "You"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-221 | s3db9ad1174e3 | "The grip"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-222 | s6034667e2734 | "needs aria-label"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-223 | s4b723aa472ff | "aria-disabled=true, here or on the host, refuses each"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-224 | s31fd433ac4c4 | "The separator"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-225 | s68d6b5058f0f | "Engine"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-226 | sfb0d1c04b637 | "The role, the Tab stop, and the value"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-227 | s106f362f051a | "The host"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-228 | s4f3e5ebd4ff6 | "Engine"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-229 | s6dea240c1ec2 | "The percent of the primary pane"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-230 | sa175e3c38d80 | "A closed primary pane"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-231 | sc959aeb3ab6b | "Engine"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-232 | s38873f940939 | "The pane is closed"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-233 | s62ad93855621 | "The host"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-234 | s923f63bbc3dc | "Engine"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-235 | sc982df5e2fe5 | "A drag runs"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-236 | s56b1e7ddce23 | "Percent of the primary pane at first"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-237 | s04da6cee40d4 | "Least percent, over 0"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-238 | s66eec8d5f27f | "most percent, under 100"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-239 | s6831ba334ed5 | "Percent that an arrow key moves"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-240 | s2e87d2937d40 | "Home and End go to min and max"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-241 | s2c2a02443d6f | "Stacks the panes"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-242 | s3665a80359d5 | "give the host a height, such as svh-50"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-243 | s5b8da01cfeb2 | "Lets Enter and collapse() close the primary pane"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-244 | s406e284ca866 | "Words of aria-valuetext, from (size)"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-245 | sf2bd42bd49cd | "by default the rounded percent, or Collapsed"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-246 | s9845934a8989 | "Listeners start, resize, change, end"                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-247 | s7a3cbe7c2ce3 | "Sets the percent, held between min and max"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-248 | s3508917a0d39 | "false while a drag runs"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-249 | sdfebbe661c3b | "Closes the primary pane, with collapsible"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-250 | sd8414fa79613 | "opens it at its last percent"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-251 | s634fabbe6ea8 | "The percent of the primary pane"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-252 | sa45c59600ccb | "0 while it is closed"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-253 | s6fc708ff5d3f | "The primary pane is closed"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-254 | sb6d75e75ffa8 | "a drag runs"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-255 | s8bf997bf565c | "Before a drag"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-256 | sa280b10b2a13 | "prevented, none starts"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-257 | s9f64fc9e66cb | "Before each change of the percent"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-258 | sf3e1c3420d6a | "prevented, the panes stay"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-259 | sc0e8787fa24d | "by reads pointer, keyboard, api, or restore"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-260 | s65a9e406958b | "a drag that Escape or a lost window"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-261 | sf442ec5e7c68 | "After each change"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-262 | s53e523b45cca | "After a drag"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-263 | s4d1dbe46e7c2 | "aborted reads true where the panes went back"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-264 | s9c69587b9fb9 | "The host lacks data-vn-splitter, or its direct children"     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-265 | s7aa8ec7aa2d0 | "Another element carries the id of the primary"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-266 | se719d8b7f97c | "The separator lacks aria-label and aria-labelledby"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-267 | s910cd65125bd | "min is not over 0 and under max,"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-268 | s225640fcdd08 | "resize() receives no finite number"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-269 | s78aad53a087d | "destroy()"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-270 | s37a6e839fa72 | "the percent leaves, and a closed pane opens"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-271 | sdd9dd83557c0 | "Give a collapsible pane a button outside the"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-272 | s96ef30db0230 | "a closed pane leaves the pointer no grip"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-273 | sd55e7918b5e0 | "Store event.detail.to of change.vn.splitter, and pass it as" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-274 | s8c0d8d2f07b4 | "Restore a stored 0 by collapse()"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-275 | s72fab6b96348 | "size refuses it"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-276 | s193db4fdb2a4 | "Phone"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-277 | sbfc158ba2604 | "leave data-vn-splitter out of the markup, and start"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-278 | s08eff19e1cf7 | "The engine never stacks the panes by itself,"                |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerFloater

| id                       | statement     | lead                                                                    | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ----------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-279 | saa2dc1ecd595 | "A pointer handler of your own"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-280 | s1962af4d5e6b | "top-0, bottom-0, start-0, end-0, and translate-middle on the"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-281 | s7827afd620c5 | "a part that never moves"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-282 | sc407d7b730a2 | "take position-fixed bottom-0 end-0"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-283 | s25aa4584b5da | "a part that opens and closes"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-284 | s36e52bf35875 | "take modal, offcanvas, or toast"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-285 | s59b7011a605f | "data-vn-floater on a position-absolute element in a position-relative" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-286 | sf169815115a5 | "One button in the host"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-287 | s6c1290aa6b95 | "You"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-288 | s7df39d3ead45 | "The control that moves the host"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-289 | s532d602801aa | "needs aria-label, aria-labelledby, or text"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-290 | s1fe6c7e0490f | "disabled, or aria-disabled=true here or on the host,"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-291 | s62e902461f10 | "A direct child of the host"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-292 | s8af6b558029d | "You"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-293 | sab4309c112ec | "The bar that stands upright at start and"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-294 | s2c628d4944d5 | "The host"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-295 | sd650873013bd | "You"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-296 | s6ff8c15d6ac4 | "Distance from each edge of the bounds"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-297 | s100f218b2f28 | "1rem by default"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-298 | s4a56e7dd38a6 | "The host"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-299 | s0db05e52df56 | "You"                                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-300 | s85b2760a9c93 | "Room to keep clear at one edge beyond"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-301 | se1d411a17749 | "0px by default"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-302 | s1510f2df5820 | "The host"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-303 | scf5e60d78ad1 | "Engine"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-304 | s15f8a9fef6cd | "The rest"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-305 | see514abf1c19 | "one of the two, never both"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-306 | sd6678834b230 | "In a drag the pair holds the pointer,"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-307 | s730c71686772 | "The host"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-308 | s69c684730bfe | "Engine"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-309 | s6e90dc84f75e | "A drag runs"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-310 | s54b2da33ce29 | "The toolbar"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-311 | s4a4a142f27e7 | "Engine"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-312 | s9d63edc927b0 | "The host rests at start or end"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-313 | s90b664e50915 | "Each btn-group that is a direct child of"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-314 | s57f8f0a175cf | "Engine"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-315 | s991cd56ef856 | "Takes the place of btn-group while the host"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-316 | s227d27b379ff | "Rest at first"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-317 | sd08028f0e14f | "top-start, top, top-end, start, center, end, bottom-start, bottom,"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-318 | s63a4c74ce466 | "must stand in places"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-319 | s3334d47a99a7 | "Rest at first as two fractions from 0"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-320 | s29a79984696b | "needs free, and no place"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-321 | s7596a065b1da | "the option takes { inline, block }"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-322 | sce7a3166f8aa | "Places that a release, a press, and an"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-323 | sd8a5530ce180 | "the option takes a list"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-324 | s8d2b5bbd6a54 | "A release keeps its point"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-325 | s1db556a02386 | "without it, a quick release goes to the"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-326 | s97f1ce6d1cb3 | "Percent of the room that an arrow key"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-327 | sc9412917cd1f | "Listeners start, move, change, end"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-328 | sa8bea56f7f2b | "Rests the host at a place name or"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-329 | sea3c82557ee1 | "false for a place outside places, a point"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-330 | s734b907f580f | "The named rest"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-331 | s4e4cd130d5da | "undefined at a point"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-332 | sf2bb85c5d0f7 | "The fractions of the rest, of a named"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-333 | s1946540f2b51 | "A drag runs"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-334 | s91a9d48a2c57 | "Before a drag by pointer"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-335 | s3d42fbc6f46f | "prevented, none starts"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-336 | s46e1eb78d708 | "Before each change of the rest, one for"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-337 | seabd7fb116ed | "from and to read as a place name"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-338 | s0473c3923f63 | "prevented, the host stays, and a drag goes"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-339 | s6d10fd100f90 | "After each change"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-340 | s3c6b6855d772 | "After a drag"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-341 | s99b19dc57a61 | "aborted reads true where the host went back"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-342 | se1a931d690ff | "The host lacks data-vn-floater, holds no button with"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-343 | s70e7d8f41cc5 | "The grip has no aria-label, no aria-labelledby that"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-344 | s5201ffbf5fec | "place or a name of places is no"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-345 | s2d26accfac77 | "move() receives neither a place name nor {"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-346 | sea32d8dfad99 | "destroy()"                                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-347 | se8babf2ae377 | "the place, the point, the toolbar, and its"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-348 | sbd1a3fe696a4 | "Put the grip outside the toolbar, and last"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-349 | sc7e621b1ef24 | "its arrow keys then move the host, and"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-350 | s67d6ed5956a5 | "Where a page holds more than one floater,"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-351 | scbfd948278a0 | "Write bg-body border on the host"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-352 | s3290c9d61398 | "the sheet paints nothing, and forced colors drop"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-353 | sc2fec21b7ad2 | "Choose a first place that covers no control"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-354 | s9d237d875217 | "Leave data-vn-places out, so that the reader reaches"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-355 | sedf31d4d6318 | "Write it only where a place covers a"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-356 | sad2cd1c68baa | "Refuse a list that drops one side for"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-357 | sd2e1c07d4205 | "Beside a bar at an edge of the"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-358 | sfc4b286fb0c2 | "On a position-fixed host, write no --vn-floater-top for"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-359 | seba8606b0a7b | "the sheet adds the height of that banner"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-360 | safa8833b5471 | "On a position-fixed host, add no space for"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-361 | s7b83902c1078 | "the sheet adds --vn-inset- to each gap"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-362 | s1aaa5ed737c3 | "Hold the content to the width of a"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-363 | sf2a958e8fba4 | "the host is as wide as its content,"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-364 | s389ceabd7529 | "Write the tools in btn-group parts that are"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-365 | s602b54651ee0 | "the engine stands no other part upright"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-366 | s5ad999b1e0ae | "For one Tab stop on the tools, write"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-367 | s996adc537f3f | "its keys turn to Up and Down at"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-368 | s5abfa436899a | "Name these keys in the help of the"                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-369 | sd2e332832e9c | "Enter and Space go to the next place"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-370 | s9e7d2a4b0d01 | "an arrow key goes to the place that"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-371 | s3a8a26ea3a2a | "Home goes to the first rest"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-372 | s4d606f91eb5b | "Escape ends a drag where it began"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-373 | s8aaa750e8abc | "With free, list in data-vn-places the places that"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-374 | sb0e947fac1b0 | "a press with no drag takes the host"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-375 | s6781a210c8fa | "After the engine starts, change the rest by"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-376 | s983f62f03279 | "the engine reads the attributes at its start"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-377 | sda6fe1850fe1 | "Store event.detail.to of change.vn.floater, as the script does"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-378 | sb1f0eeace3b4 | "At the next visit, check it with isFloaterPlace"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-379 | s43275847e95e | "move() answers false to a rest that the"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-380 | s8f26680c4857 | "Refuse a status line for a move"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-381 | sf1e5c2fe49e7 | "the host keeps its name and its place"                                 |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerTable

| id                       | statement     | lead                                                                                   | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | -------------------------------------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-382 | s548d6998f36f | "A sort of the rows in your script"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-383 | s82100d4794c8 | "a table that the reader only reads"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-384 | s72d19c5681af | "take table"                                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-385 | sa8c75af6d3ed | "data-vn-table on a table with one tbody"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-386 | s295b0f18d4d8 | "For rows from a source, leave the tbody"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-387 | s52ec5ca9ebb9 | "The table"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-388 | s9d7ac21a97c5 | "each tr of the body"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-389 | s0c03ee2221b5 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-390 | s1bb05ddfab4f | "The column that names a row"                                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-391 | sded5883ddf15 | "the row's own value in that column"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-392 | sf65c724bcc15 | "A header cell"                                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-393 | sb4f030354c76 | "each cell of an authored row under it"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-394 | s2b5317bf073f | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-395 | s1e2e8800b3a9 | "The key of the column"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-396 | s88742919955c | "leave it out on an empty body cell"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-397 | sd3a9f8114155 | "The same header cell"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-398 | s2ac5c2d3464b | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-399 | s8a261ddae6a8 | "text, number, flag for true or false, or"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-400 | s5a212e6c92f2 | "A header cell of a choice column"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-401 | s01483ed47059 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-402 | s791b8a321455 | "A JSON list of { value, label },"                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-403 | sc0c1aba02452 | "A button in a header cell"                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-404 | se341a5f731e0 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-405 | sf9c1e086f756 | "Sorts by the column that it names"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-406 | s6b80b99d5237 | "ascending, descending, then the first order"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-407 | s89b402a724f6 | "A checkbox in a row"                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-408 | s3d47a9df42e6 | "one in the header or the scope"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-409 | se60c1204af76 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-410 | sa8bd733db9b5 | "Selects the row"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-411 | s6e24737fd7f9 | "selects each row of the page"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-412 | s0f88611586b0 | "A button in a row"                                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-413 | sc6bd35fa847f | "one in the scope"                                                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-414 | s631932ae13bb | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-415 | s8c8af1042353 | "Opens the row's detail"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-416 | s100e9270bc4e | "with the value page, the details of the"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-417 | s989828a04901 | "A button in the scope"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-418 | s62e582857136 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-419 | s876996e8c8b5 | "previous or next page"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-420 | s4c10b5300b1c | "disabled at the ends"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-421 | s4e13e84cc7ab | "An input in the scope"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-422 | s00c0f8d2669b | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-423 | sc0a236f84337 | "Filters the column that it names by the"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-424 | sf725154d1d97 | "Write no listener on it, and clear it"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-425 | s10c26d6fb93e | "A select in the scope"                                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-426 | sfa3d9cb4afe5 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-427 | sc05660ab93be | "Rows of a page, from the value of"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-428 | s42de9ef6b56d | "an empty value shows every row"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-429 | s9d64bc889291 | "An output in the scope"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-430 | s928d5ff0ed10 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-431 | s850525a5bfa5 | "Receives the rows in view, as 1 to"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-432 | sdc82ee9f9009 | "0 to 0 of 0 where none matches"                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-433 | s1ea5898e7e52 | "An element with hidden, in the table or"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-434 | s7b80368edc31 | "You"                                                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-435 | s95103682ca4d | "The empty state"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-436 | sd9e91da94f4f | "shows while no row matches"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-437 | s1ed8942aa1b5 | "A selected row"                                                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-438 | s258239c6088a | "each selection checkbox"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-439 | s2b517172c438 | "Engine"                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-440 | s9e11b0efe9e6 | "The paint of the selection"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-441 | sb78d917c7735 | "A sorted header cell"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-442 | sdbc1c4a5e92b | "a data-table-expand button"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-443 | s9286918b4136 | "Engine"                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-444 | s537ab526e136 | "The order"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-445 | sd57db3aeedc9 | "the open detail"                                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-446 | s3dfe0b20040a | "Each authored row outside the view"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-447 | s035ede99988b | "Engine"                                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-448 | s7d0b0387d362 | "The filter or the page leaves the row"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-449 | s528fce985660 | "it stays in the tbody, after the rows"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-450 | s147ec790948a | "Each data-vn-empty part"                                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-451 | s4c23c6ca2085 | "Removed while model.count reads 0"                                                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-452 | s6a937823e090 | "{ row, detail, scope, describe, on, error }"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-453 | sa9745bf86420 | "the handlers and the scope of the following"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-454 | s9cfbedd732dd | "Listeners sort, render, error"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-455 | s6f010eac6f27 | "The model"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-456 | s507e8d61ab8c | "The tie of table and model"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-457 | sc1bc2f15bf81 | "binding.refresh() draws the rows again"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-458 | s6c123bdee8ec | "The Collapse controller of each detail panel, by"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-459 | sc39b863e9d02 | "Before a press sorts"                                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-460 | s08438fe5adda | "orders lists { column, direction }, and is"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-461 | s86929745426e | "prevented, the order stays"                                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-462 | sadfdd5bad1e2 | "After each draw, the first included"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-463 | sc6e63f26a4a3 | "After a cell, a control, or a handler"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-464 | sd9130d0e1566 | "The plugin receives a host that is no"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-465 | s520ab533ee47 | "binding is no record, or an option stands"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-466 | s75b15d7b9a1f | "A listener reads binding while the factory still"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-467 | s6f0884d015f9 | "The factory meets a live table that holds"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-468 | s7d47833e568a | "destroy()"                                                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-469 | sd6add0b7788a | "the details leave, every authored row shows in"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-470 | sf7314a7722d4 | "Call model.destroy() after it"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-632 | s10467ecedf28 | "Under the plugin, return the model of each"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-471 | sada0105a724c | "Take the factory while you write the markup"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-472 | sf553021e2a18 | "the plugin leaves a table that its model"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-473 | sa64b439c010c | "Change the model alone"                                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-474 | s4d05f01214a3 | "the engine draws the rows again after each"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-475 | sbed61a0e49e9 | "Write a formatted value as data value=12801,280/data, a"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-476 | sae0ac5952363 | "the model reads the attribute, and a time"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-477 | sbc1e6b4adba9 | "Filter a text or a choice column by"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-478 | s5646b940440e | "End every filter by model.filter.remove()"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-479 | s9607229c6ce0 | "For several values of one column, join them"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-480 | s7f64417c5bda | "For one search over several columns, filter the"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-481 | sb5b7a1223be9 | "matchers: { load: (cell, filter) = filter.operator ==="                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-482 | sabc0d4683594 | "Word the range by binding: { describe: {"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-483 | sa80136ffb991 | "it runs each time the range changes"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-484 | sc7353c2bf99c | "For the empty state, write the part of"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-485 | s1906a59ac339 | "the engine shows it while model.count reads 0"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-486 | sc829b74ff3aa | "Refuse a script that shows it"                                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-487 | sc1e4d39c9b72 | "Expect the engine to leave alone a part"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-488 | s0bca98f818f4 | "Read the picked keys from model.selection.keys, and hear"                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-489 | sfdd95d037ddb | "To count, copy, or query the rows in"                                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-490 | sc8056d04c5b5 | "an authored row outside the view stays in"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-491 | s5db05ffe8af6 | "A row that binding.row fills leaves the tbody"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-492 | s5eb220ba9be3 | "On each cell that binding.row appends, write the"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-493 | s8c9dd4e8c197 | "Add a checkbox with data-table-select where the reader"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-494 | sc42f2b704c9f | "Expect the same tr for a row in"                                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-495 | s9155b054693f | "Change rows from a source by model.rows.add(row), model.rows.update(row),"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-496 | s1584b4e4f452 | "Change an authored row in its cells"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-497 | sd0128bbcb60c | "Expect the engine to sort, filter, and page"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-498 | sd883ab5ad22e | "Where a server sorts, filters, and pages, build"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-499 | s50a9904bd088 | "the rows keep the order of the server"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-500 | sd1d7f335861f | "Leave out data-table-filter, data-table-limit, data-table-range, and data-table-move" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-501 | scbe941614d45 | "Read event.detail.orders of sort.vn.table for the query"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-502 | s5fafa49e80c7 | "Replace the rows by model.rows.remove(), then model.rows.add(rows)"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-503 | s5f92332991f8 | "remove() drops the selection"                                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-504 | s941ea226fda7 | "Write the range and the pager from the"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-505 | sf40b050e5e4e | "For a detail, pass binding: { detail: (element,"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-506 | s11f5adf1b391 | "Give element.cells0 the class py-0 and one div"                                       |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerTime

| id                       | statement     | lead                                                | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | --------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-507 | sc0c4769d3ede | "A timer of your own"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-508 | s64bf01fff610 | "a count of seconds for a date weeks"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-509 | sfbb1e4f49eda | "the time of day"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-510 | sfcf2000e0af6 | "take VeneerClock"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-511 | sa8caafcf48ad | "data-vn-time on a time"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-512 | sa6a609353054 | "The host"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-513 | sa94771effe7e | "You"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-514 | sf294648e56fd | "The instant, as an ISO date-time that ends"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-515 | s94893979472d | "Listeners change, error"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-516 | se94ef69cd90e | "Reads datetime again and writes the text"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-517 | sb73531f22dea | "The engine waits for the next change"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-518 | s31b2eddc4cda | "After the age changed, the first text included"    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-519 | s8d821bf8d076 | "value is under 0 for the past"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-520 | se77b86b878b8 | "After a datetime that is missing or no"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-521 | sdfccf9591c9f | "the authored text stays"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-522 | sc256bb8f9bce | "An option stands in no Option row, or"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-523 | sc6f81ceebcb8 | "destroy()"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-524 | s6e600b87eaf4 | "the updates stop, and the last text stays"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-525 | sbb62a98c999e | "Write the date as the text of the"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-526 | sa674a66d705d | "it shows until the engine starts, and after"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-527 | s921d4a85e614 | "Call refresh() after your script changes datetime" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-528 | s4babb169873e | "Set lang on the host or a parent"                  |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerClock

| id                       | statement     | lead                                                   | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ------------------------------------------------------ | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-529 | sb38e67fcbd26 | "A timer of your own"                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-530 | saf378bb2c624 | "a datetime on the host"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-531 | sc4cc6366946e | "the engine writes it"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-532 | sa15b21f3ff2b | "aria-live on the host or around it"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-533 | sfd9ad49f9b07 | "data-vn-clock on a time"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-534 | s24d1c13f58f8 | "A part of the dial"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-535 | saeaf208273b0 | "You"                                                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-536 | sd117444902ee | "hour, minute, or second"                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-537 | se4a3a2c7b8ab | "the hand that the engine turns"                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-538 | sebcd05457d83 | "The host"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-539 | s4877b5af4474 | "Engine"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-540 | sa0578521b863 | "The time in 24 hours, as 14:32 or"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-541 | s77e3f9158bdf | "The dial"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-542 | s75b93c9bb530 | "Engine"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-543 | s18cfcb257954 | "The text of the host"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-544 | s5646a7599e57 | "Each hand"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-545 | sdcf46425f3fe | "Engine"                                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-546 | s258697b1fa17 | "A turn about the point 50 50"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-547 | sce285a606b30 | "'minute' or 'second'"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-548 | sf779eda5b950 | "the last unit that the text shows"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-549 | s2d90c2e3b051 | "The IANA time zone, as Europe/Amsterdam"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-633 | s2d971ba36d2e | "without it, the zone of the reader"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-550 | se11a35dfffac | "The dial"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-551 | scce3fa5b48a7 | "the attribute holds its id"                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-552 | s6a9375ab3f5e | "the option takes the element"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-553 | sda706f70ff52 | "Listener tick"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-554 | s1e7a0416424f | "Reads the time and lang again, and writes"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-555 | sed9f7cae8d5f | "The engine waits for the next change"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-556 | s8af52395542e | "After the text changed, the first text included"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-557 | sa67ed6087a2d | "instant holds the epoch milliseconds, and offset the" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-558 | sbcbc9b8b91cd | "unit is neither minute nor second, the browser"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-559 | s9c5895ebbc33 | "destroy()"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-560 | s661a259ced02 | "the updates stop, and the last text, datetime,"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-561 | s57d7a8a6cbd0 | "Write --:-- or --:--:-- as the text, by"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-562 | s02887f8452c9 | "the digits keep their width"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-563 | s06b4b8c0263f | "Set lang on the host or a parent"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-564 | sd1b1ddeb6ebc | "Draw the dial as an svg with an"                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-565 | s4d63237eb2ee | "Draw each hand from the point 50 50"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-566 | s67eb98d7d6b3 | "Beside a city, write the offset in words"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-567 | se76673cbf255 | "Refuse a clock update while the page is"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-568 | s32363a7625ff | "the engine stops there, and writes again as"          |      |      |       |      |          | Await the audit. | owed audit |       |

## VeneerTimer

| id                       | statement     | lead                                                    | role | home | proof | rows | evidence | why              | state      | today |
| ------------------------ | ------------- | ------------------------------------------------------- | ---- | ---- | ----- | ---- | -------- | ---------------- | ---------- | ----- |
| claimsEnginesContent-569 | s63e05d218b83 | "A live region that speaks each second"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-570 | sce91b51fd39a | "a setInterval() count of your own"                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-571 | sff3f4387d3c2 | "a visibilitychange handler"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-572 | s91465a2f6878 | "a deadline weeks away"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-573 | sd6d5f14077b0 | "take VeneerTime"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-574 | sf94d97bef22e | "data-vn-timer on an element that wraps its parts"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-575 | s9f33a16085ae | "An element"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-576 | se80da17e6aab | "You"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-577 | s1030d8774a18 | "Receives the hours, minutes, and seconds, as 00:05:00" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-578 | s9a7d9b9c904f | "a timer that counts up shows tenths while"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-579 | s614cf08a58de | "An element for each"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-580 | s70840728b58b | "You"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-581 | s158558a9c226 | "day, hour, minute, or second"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-582 | sb1972d39601b | "receives the count of that unit, and the"              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-583 | scce6af1eccfc | "receives its word, in the language of lang"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-584 | s692b15f171a3 | "A progress"                                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-585 | sb52eabc6acbe | "You"                                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-586 | s0ba90dc4ee74 | "Shows the time left"                                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-587 | s8afac70757e8 | "needs duration, a name, value=1, and max=1"            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-588 | sadc9f3961231 | "The progress"                                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-589 | sb5c6098c67c5 | "Engine"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-590 | s7295037186c8 | "duration"                                              |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-591 | sb10cca252df2 | "the time left"                                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-592 | sa5f30aa0dd87 | "The next element"                                      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-593 | s911311645cfe | "Engine"                                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-594 | s48122c6851ef | "Removed at zero alone"                                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-595 | sd79f8e7ac9f0 | "Milliseconds to count down"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-596 | sa68935e70cfe | "without it and deadline, the timer counts up"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-597 | s6ebb2eb7120b | "The instant to count down to"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-598 | scb172842676d | "the attribute holds an ISO date-time"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-599 | sec299e01acb8 | "the option takes a Date"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-600 | s836cc6e500c6 | "Milliseconds left that fire mark, each under the"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-601 | s014cafaf43a8 | "the attribute separates them by spaces"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-602 | s0d779ecf49a4 | "the option takes a list"                               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-603 | s5bef4c961b66 | "What shows at zero and hides before"                   |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-604 | se9112812e6c5 | "the attribute holds its id"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-605 | s48cdf5656006 | "the option takes the element"                          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-606 | scbe0a3a47b21 | "Listeners start, pause, resume, lap, mark, end, clear" |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-607 | sb4dabd9392c5 | "Runs from the top"                                     |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-608 | s2c552f937895 | "returns to the top and drops the laps"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-609 | sb8d0451d9a52 | "Holds the time"                                        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-610 | sb084649d4214 | "runs on from it"                                       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-611 | sfa8820cbb576 | "Records a lap of a running timer that"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-634 | s9bdddb1f921f | "The state of the count"                                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-613 | sef9269d04bf8 | "Milliseconds left, or run where the timer counts"      |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-614 | sd4810312e144 | "Milliseconds of each lap, and from the start"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-615 | s13d9a1a6a325 | "Owns what the engine wrote"                            |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-616 | se82693d6ab6e | "After the method of that name"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-617 | s05974c500cd9 | "After lap()"                                           |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-618 | s9a269bbb7900 | "After the time left reached a value of"                |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-619 | saaa61e72568e | "At zero, on a hidden page too"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-620 | s430345e09f1d | "duration or a mark is no number over"                  |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-621 | sd30c2bae4d39 | "destroy()"                                             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-622 | s5f4d96819cd6 | "the count stops, a running timer reads paused,"        |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-623 | s479b698a7db1 | "Call the methods from the click of your"               |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-624 | sb481737e5213 | "the engine answers no command"                         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-625 | se388bbe00062 | "By phase, call pause() for active, resume() for"       |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-626 | s9e2469af2074 | "On start, pause, resume, clear, and end, move"         |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-627 | sd1e7463df7ab | "Write each mark and the end in the"                    |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-628 | sc8e8bb5893fc | "Give a deadline no Start, Pause, or Reset"             |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-629 | sa3c9708d5a0b | "it runs from the first call, and each"                 |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-630 | sbb8104967a81 | "Pass duration beside it for the whole length"          |      |      |       |      |          | Await the audit. | owed audit |       |
| claimsEnginesContent-631 | s5bc01e8c41c0 | "Put a Reset that drops laps behind §"                  |      |      |       |      |          | Await the audit. | owed audit |       |
