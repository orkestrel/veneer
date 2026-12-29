# Player

What `VeneerPlayer` plays, loads, draws, and reports after each command and key, when another player pauses it, and where `VeneerPopout` offers a small window.

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column    | part      | from                                                                                                                    |
| --------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| command   | condition | a press on the button of `--play`, `--mute`, `--previous`, or `--next`                                                  |
| from      | condition | playing or paused before the press                                                                                      |
| track     | condition | first, middle, or last of three links                                                                                   |
| plays     | outcome   | yes, or no where the media stands paused after the press                                                                |
| loads     | outcome   | the track that carries `aria-current` after the press: first, middle, or last                                           |
| emits     | outcome   | the events of the player in order, or nothing                                                                           |
| target    | condition | the element that holds the focus: a link, a button, a range input, or a text field of the host, or the page beside it   |
| key       | condition | Space, K, one of the four arrow keys, or K with Control                                                                 |
| does      | outcome   | toggles play from playing and from paused, seeks back or on by 5 seconds, turns the volume up or down by 5%, or nothing |
| text      | condition | the captions and subtitles tracks: absent, off, on, or second where the first is off and a later one is on              |
| part      | condition | whether the host holds the element of `data-vn-player-captions`                                                         |
| mode      | outcome   | the `mode` of the last track, or absent                                                                                 |
| button    | outcome   | `aria-pressed` of the captions button as on or off, or held where `aria-disabled` is true                               |
| exclusive | condition | whether the host carries `data-vn-player-exclusive`                                                                     |
| starts    | condition | what starts while the player plays: another player of the page, or an audio or video element of no player               |
| keeps     | outcome   | whether the player plays on: yes or no                                                                                  |
| host      | condition | what `VeneerPopout` moves: a `video`, a `video` that carries `disablepictureinpicture`, or another element              |
| page      | condition | alone where the page is the top of its window, or framed                                                                |
| offers    | outcome   | the `--popout` button: shown, or hidden                                                                                 |

## Commands

| id        | command  | from    | track  | plays | loads  | emits       | why                                                                  | state | today |
| --------- | -------- | ------- | ------ | ----- | ------ | ----------- | -------------------------------------------------------------------- | ----- | ----- |
| player-1  | play     | paused  | first  | yes   | first  | play change | A start is proposed, and then reported.                              | holds |       |
| player-2  | play     | paused  | middle | yes   | middle | play change | A start is proposed, and then reported.                              | holds |       |
| player-3  | play     | paused  | last   | yes   | last   | play change | A start is proposed, and then reported.                              | holds |       |
| player-4  | play     | playing | first  | no    | first  | change      | A pause is reported and never proposed.                              | holds |       |
| player-5  | play     | playing | middle | no    | middle | change      | A pause is reported and never proposed.                              | holds |       |
| player-6  | play     | playing | last   | no    | last   | change      | A pause is reported and never proposed.                              | holds |       |
| player-7  | mute     | paused  | first  | no    | first  | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-8  | mute     | playing | first  | yes   | first  | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-9  | mute     | paused  | middle | no    | middle | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-10 | mute     | playing | middle | yes   | middle | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-11 | mute     | paused  | last   | no    | last   | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-12 | mute     | playing | last   | yes   | last   | nothing     | The sound changes, and the play does not.                            | holds |       |
| player-13 | next     | paused  | first  | no    | middle | track       | A paused player stays paused on the track that loads.                | holds |       |
| player-14 | next     | paused  | middle | no    | last   | track       | A paused player stays paused on the track that loads.                | holds |       |
| player-15 | next     | playing | first  | yes   | middle | play track  | A player that plays goes on with the next track, and stays one play. | holds |       |
| player-16 | next     | playing | middle | yes   | last   | play track  | A player that plays goes on with the next track, and stays one play. | holds |       |
| player-17 | next     | paused  | last   | no    | last   | nothing     | No track follows the last one, and the button is held.               | holds |       |
| player-18 | next     | playing | last   | yes   | last   | nothing     | No track follows the last one, and the button is held.               | holds |       |
| player-19 | previous | paused  | middle | no    | first  | track       | A paused player stays paused on the track that loads.                | holds |       |
| player-20 | previous | paused  | last   | no    | middle | track       | A paused player stays paused on the track that loads.                | holds |       |
| player-21 | previous | playing | middle | yes   | first  | play track  | A player that plays goes on with the track before.                   | holds |       |
| player-22 | previous | playing | last   | yes   | middle | play track  | A player that plays goes on with the track before.                   | holds |       |
| player-23 | previous | paused  | first  | no    | first  | nothing     | No track stands before the first one, and the button is held.        | holds |       |
| player-24 | previous | playing | first  | yes   | first  | nothing     | No track stands before the first one, and the button is held.        | holds |       |

## Keys

| id        | target                  | key                         | does       | why                                                                       | state | today |
| --------- | ----------------------- | --------------------------- | ---------- | ------------------------------------------------------------------------- | ----- | ----- |
| player-25 | link \| range           | space                       | toggles    | Neither takes Space itself.                                               | holds |       |
| player-26 | button                  | space                       | nothing    | Space presses the button that holds the focus.                            | holds |       |
| player-27 | link \| button \| range | k                           | toggles    | K plays and pauses from every part that takes no text.                    | holds |       |
| player-28 | link \| button          | left                        | seeks back | The arrows move the time.                                                 | holds |       |
| player-29 | link \| button          | right                       | seeks on   | The arrows move the time.                                                 | holds |       |
| player-30 | link \| button          | up                          | louder     | The arrows move the volume.                                               | holds |       |
| player-31 | link \| button          | down                        | softer     | The arrows move the volume.                                               | holds |       |
| player-32 | range                   | left \| right \| up \| down | nothing    | A range input keeps its own arrows.                                       | holds |       |
| player-33 | field \| page           |                             | nothing    | A field keeps every key, and the player takes no key from outside itself. | holds |       |
| player-34 | link \| button \| range | control k                   | nothing    | A key with a modifier belongs to the browser.                             | holds |       |

## Captions

| id        | text   | part | mode     | button | why                                                                    | state | today |
| --------- | ------ | ---- | -------- | ------ | ---------------------------------------------------------------------- | ----- | ----- |
| player-35 | absent |      | absent   | held   | No track answers to the button.                                        | holds |       |
| player-36 | off    |      | disabled | off    | The state of the track is the state of the button.                     | holds |       |
| player-37 | on     | yes  | hidden   | on     | The browser reads the cues and draws none, and the player writes them. | holds |       |
| player-45 | second | yes  | hidden   | on     | The track that is on answers to the part, whatever its place.          | holds |       |
| player-46 | second | no   | showing  | on     | The track that is on answers to the button, whatever its place.        | holds |       |
| player-38 | on     | no   | showing  | on     | The browser draws the cues where the page has no place for them.       | holds |       |

## Exclusive

| id        | exclusive | starts | keeps | why                                                             | state | today |
| --------- | --------- | ------ | ----- | --------------------------------------------------------------- | ----- | ----- |
| player-39 | yes       |        | no    | One start pauses the player, whatever starts.                   | holds |       |
| player-40 | no        |        | yes   | Two players sound together where no attribute asks for another. | holds |       |

## Small windows

| id        | host    | page   | offers | why                                                                         | state | today |
| --------- | ------- | ------ | ------ | --------------------------------------------------------------------------- | ----- | ----- |
| player-41 | video   |        | shown  | The browser moves a video from a framed page too.                           | holds |       |
| player-42 | refused |        | hidden | The page keeps this video in its place.                                     | holds |       |
| player-43 | element | alone  | shown  | The browser gives a page at the top of its window a window for any element. | holds |       |
| player-44 | element | framed | hidden | The browser gives a framed page no such window, so no button promises it.   | holds |       |
