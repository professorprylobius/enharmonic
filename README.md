# Enharmonic

Strict spelling and ear training for scales and chords. An installable web app for Safari on Mac and iPhone. No accounts, no tracking, no network use after the first load.

## Install

- **iPhone:** open the page in Safari, tap Share, then Add to Home Screen.
- **Mac:** open the page in Safari, then File > Add to Dock.

The installed app keeps its own progress, separate from the Safari tab. Use Progress > Export and Import to move it.

## Keyboard

| Side | Keys |
|---|---|
| Spelling | Type `Eb G Bb D`. A `b` right after a note is a flat, so put a space before a B note or press Shift-B. `#` or up arrow raises, `-` or down arrow lowers, `x` is a double sharp. |
| Naming chords | `Eb-7b5`, `C#maj7`, `Dm9`, `Go7` |
| Ear | Space or R replays, H switches melodic and harmonic, the number shown on a button picks it |
| Both | Enter checks, then moves on. Esc shows the answer. |

## House rules

- The note buttons are scattered and reshuffled for every question, so they cannot be used to count steps or thirds.
- Scales go up from the root; an octave on top is optional. Chord tones can come in any order.
- 13th chords may leave out the 11th. The dominant 11th may leave out the 3rd.
- The blue note is written as a flat 5 (minor blues) or flat 3 (major blues).
- Roots that need a double accidental are dropped when their enharmonic twin has an equal or simpler key. G♯ harmonic minor and F♯7♯9 stay, because their twins sit in more complicated keys.

## Working on it

- `tests/run.sh` runs the tests with the JavaScript engine built into macOS.
- `tools/stamp.sh` must run after any change and before uploading. It gives the offline copy a new version so installed apps update, which takes effect the second time they are opened.
