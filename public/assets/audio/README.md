# Audio sources

Original assets downloaded 2026-10-29; biome music and ambience added 2026-10-31. Most assets are CC0 1.0; birds and fire are CC BY 3.0. See [full biome credits](Biome-Audio-LICENSES.md) and [source/processing manifest](biome-audio-sources.json).

## Kenney — Interface Sounds

- Author: Kenney (Kenney.nl)
- Official page: https://kenney.nl/assets/interface-sounds
- Author's mirror: https://opengameart.org/content/interface-sounds
- Original archive: https://opengameart.org/sites/default/files/kenney_interfaceSounds.zip
- License: included original `Kenney-License.txt`.
- Used: click_003.ogg (UI). error_005.ogg, glass_001.ogg, confirmation_002.ogg, maximize_001.ogg and close_001.ogg are retained legacy cues; hurt, fish and multiplier feedback now use the [user-selected files](user-selected/README.md).
- Runtime only: fish gain .38, with playback rate rising from 1 to 1.385 over eight pickups; multiplier upgrades add the distinct 1UP cue at gain .32. Normal frames and pickups at the capped multiplier do not replay the upgrade sound. Original OGG files remain unchanged.

## drakzlin — music loops (Action)

- Author: drakzlin
- Source and CC0 declaration: https://opengameart.org/content/music-loops-0
- Original archive: https://opengameart.org/sites/default/files/action.zip
- License: CC0 1.0 https://creativecommons.org/publicdomain/zero/1.0/
- Retained legacy files (no longer played): Action_A.mp3, Action_B.mp3. These are two variants of the Action loop, not five separate biome compositions.
- Superseded by the five independent biome compositions below.

Playback starts only after user interaction. M / the canvas sound button toggles all audio and persists locally. Pausing stops gameplay sounds; the settings confirmation may finish while paused. Backgrounding, mute, and loss of focus stop all sound.

## Kenney — Music Jingles

- Official source and CC0 declaration: https://kenney.nl/assets/music-jingles
- Official download returned HTTP 403 in this session. Retrieved the selected files from public mirror https://github.com/npmiaman/game-forge/tree/2b25427358dbfb6badd47f658ba71a6de748e548/assets/sounds/music-jingles
- Files: `jingles_pizzi04.ogg` (entry), `jingles_hit15.ogg` (death), unchanged from the pinned mirror; verified Git blob SHA-1 against its tree. This does not independently prove byte identity to the inaccessible original archive.
- Mirror licensing inventory retained verbatim as `Music-Jingles-Mirror-LICENSES.md`; this is the mirror's inventory, not an original pack license file. Official page independently identifies the pack as CC0.
- Runtime gains: entry .28, death .35. Death cue survives stopping BGM, then normal pause/mute/background rules apply.

### Legacy loudness matching (2026-10-30)
EBU R128 measurement of the unchanged Action loops: A −20.8 LUFS, B −17.1 LUFS. Runtime music B gain is multiplied by 10^(−3.7/20), including menu/state changes and region crossfades. Measurement with the same −3.7dB gain gives B −20.8 LUFS and −2.2dBFS true peak before the existing music volume. No trimming, re-encoding or replacement of the licensed originals.

## Ylmir — Rain (loopable)
- Source and CC0 declaration: https://opengameart.org/content/rain-loopable
- Original archive: https://opengameart.org/sites/default/files/Rain%20OGG.zip
- Original `2.ogg` retained unchanged as `rain-loop.ogg` (529,890 bytes, 26 seconds). SHA-256: `204bbdba67bd69f744bbb07d81155d0ee775960b979abd0a9b662b23dbc124fd`. License record: Rain-License.txt.
- EBU R128: −13.2 LUFS, true peak −2.1 dBFS. Runtime maximum gain .04 (about −41.2 LUFS for the rain alone), with .2 s smoothing and existing 120 m city-weather blend. One loop, playing/entry only; no rain in menu, pause, death, background, mute or microphone mode. Physical-speaker listening not performed.

## Five biome soundscapes (2026-10-31)

| Map | Music | Environment |
| --- | --- | --- |
| Forest | Happy Beat — burabotti | Birds + gentle wind |
| City | Where was I? — yd | Existing light rain |
| Temple | Ancient Temple — Umplix | Stronger dry wind |
| Heaven | Happy theme — gilzoide | Soft wind |
| Hell | Joyfully — MintoDog | Fire + wind |

Music plays at original tempo, with constant gain normalization to approximately −20 LUFS; new ambience targets −24 LUFS. Encoded files use Ogg Opus, 96 kbps. Source duration is preserved (codec pre-skip is handled by the decoder). New files, author links, licenses, changes, hashes and measurements are recorded in `biome-audio-sources.json` and `Biome-Audio-LICENSES.md`.

Music follows the 120 m biome transition with equal-power gains; ambience blends linearly and shared wind loops stay alive. Game music gain .24; menu uses forest music at .12 without ambience. Pickup ducks backgrounds to 78% for .2 s; damage to 45% for .5 s, with smoothed gain changes. Pause stops gameplay voices; mute/background stop every voice. Death stops loops while preserving the death cue. The former Kenney pickup/upgrade files remain available as legacy assets.

## User-selected death cue

- Active file: `sekiro-death.wav`, from the user-selected video “Sekiro Death Sound Effect” by Youtube Sound Effects: https://www.youtube.com/watch?v=xWmHXsiVZAU
- Retrieved 2026-10-31; Stereo 48 kHz PCM WAV decoded from the supplied video's Opus audio stream, without time stretching, pitch changes or additional lossy compression. The decoded PCM SHA-256 matches the source (see below). Runtime gain .35.
- Decoded 16-bit PCM SHA-256 (source and shipped WAV): `a7730635d2b1b58b1a79e6599eaeffd42a75308d52eb2a21376061cc10ae5b87`.
- Source-game audio, not a Kenney/CC0 asset; the video does not establish a redistribution license. The Kenney `jingles_hit15.ogg` is retained as the previous cue.
- The sound starts at death, approximately 104 ms before the first audible attack; the large glyph starts revealing at 120 ms. Its tail continues through the HUD handoff and is stopped when restarting/leaving the active run.

## User-selected perilous / low-life cue

- Active file: `sekiro-danger.wav`, from the corrected user-selected video “Sekiro Perilous Attack Sound Effect” by Youtube Sound Effects: https://www.youtube.com/watch?v=nBrTqGjGpMg
- File SHA-256: `63954b4e921cd92e5465cdbc6ede6629b8409649a9ab15542682af437add0a1e`.
- Retrieved 2026-10-31; stereo 48 kHz PCM WAV decoded from the supplied Opus stream. Removed the first 0.5 seconds of leading silence (original audible attack approx. 0.6285 seconds); retained the entire remaining tail. No pitch, tempo, or gain changes in the file; runtime gain .42. Duration 4.527125 seconds.
- Plays once when life crosses below 35%; healing to at least 35% rearms it. A later warning replaces its previous tail; death stops the warning and plays the separate `sekiro-death.wav`. Pause/mute/background stop it too.
- Source-game audio, not a Kenney/CC0 asset; the video does not establish a redistribution license. The former shared death/warning cue is no longer used for the warning.


## User-authorized David Tao BGM

Three complete tracks are stored unchanged under `david-tao/`, following the user’s explicit authorization confirmation on 2026-10-31. See `david-tao/README.md` and `sources.json` for source links, file hashes, durations, and playback gain measurements. These are not CC0 assets. The built-in menu/pause/results playlist can optionally continue during gameplay using the persisted menu toggle; by default gameplay uses the five biome tracks. The override retains ambient sounds and effects, with no manual track switching during gameplay.
