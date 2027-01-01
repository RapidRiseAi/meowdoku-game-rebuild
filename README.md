# Dog Doku

An offline Android puzzle game with colourful rounded tiles and an original floppy-eared pup. Your first game can be any size or difficulty.

**[Download Dog Doku for Android](https://github.com/RapidRiseAi/meowdoku-game-rebuild/raw/refs/heads/main/downloads/DogDoku-1.5.0.apk)**

Open the signed APK on a phone running Android 8.0 or later. If Android asks, allow installation from the browser or file manager that opened it. Choose **Update** if an earlier Dog Doku or Veldwatch test build is installed. This version uses the same Android package and signer and imports your active puzzle, settings, marks, elapsed time and remaining allowances. A fresh installation starts at puzzle setup.

## Play

Use the bottom navigation to switch between **Play**, **Practice** and **Stats**. Play opens with **Continue puzzle** when a board is in progress. Tap **New puzzle** to choose another. The current board stays saved until you confirm its replacement.

Find exactly one dog per colour, per row and per column. Dogs cannot touch, including diagonally.

| Gesture or tool | What it does |
| --- | --- |
| Tap a tile once | Immediately adds or clears a pencil mark. |
| Double-tap the same tile | Places a dog, including on a tile you marked earlier. A wrong guess uses one try. |
| Quickly tap two different tiles | Marks each tile independently. |
| Undo mark | Reverses the most recent pencil mark. |
| Hint | Highlights a correct tile and explains a single-choice clue when available. |
| Letters | Labels every tile with its colour group. Useful when two colours look similar. |
| Keyboard | Tab to a tile, use Space to mark, or press D to place a dog. |

Manual marks, automatic exclusions and starting exclusions in lessons all use the same X. **Undo mark** reverses your own pencil marks.

The board saves locally after each move. Return to setup to continue it later or build a fresh puzzle. The timer pauses while you read the rules, change settings or leave the app.

## Practice

Open **Practice → Short lessons → Basics → One per row** for a first lesson. A dog is already on the board. Mark any other tile in its row to finish. All 13 short lessons are available from the start. They cover rows, columns, colours, touching corners, the last open tile, intersecting groups, shared exclusions, reserved pairs and triples, and following an assumption to a contradiction.

For a reason on demand, tap **Why this tile?** and then any tile. Read the explanation, see which tiles it refers to, and expand **See the steps** when a deduction has multiple parts. Inspecting leaves the board untouched. Switch on **Explain moves** to see the reasoning after each tap. The switch starts off. Lessons wait for you to replay, choose another or go back.

**Practice → Free practice → Practise a full board** opens an untimed puzzle with unlimited tries and hints. Choose its size and deduction difficulty separately. Your regular puzzle, full practice board and latest short lesson each save on this device.

## Levels

Open **Practice → Levels** or **Play → Levels**. **Learning path** holds eleven fixed teaching boards. **Skill packs** adds 36 graded levels across half-turn warm-ups, diagonal deductions, shared exclusions, reserved pairs, reserved triples and lookahead. The main button starts the next level or resumes your current one. Expand a chapter to pick a specific level. Each stage saves independently. Start with the warm-up, jump ahead, or replay a completed level. The path is untimed by default. The clock selector also offers three paces and a personal time limit for a new attempt.

| Levels | New deduction |
| --- | --- |
| 1–2 | Find the last dog, then follow linked placements using diagonal exclusions. |
| 3–4 | Use a row confined to one colour, then cross out an outside tile blocked by every candidate in a group. |
| 5–6 | Reserve two spaces for two groups, then three spaces for three groups. |
| 7–9 | Test a possible dog. Follow one forced reply, a two- or three-reply chain, then a longer chain. |
| 10–11 | Test every branch of a choice, then work through nested choices. |

**Hint** explains a specific mark or placement that advances the current position. **See the steps** opens the supporting deductions or branches. The player makes the move. Pencil marks are used as evidence only after their exclusions have been independently proved. **Why this tile?** also works on any tile.

Every stage has exactly one solution. Tests solve it with the advertised techniques and check where a solver restricted to the earlier techniques gets stuck. The first warm-up takes one placement. The second takes three and needs the corner rule. The final board needs deeper reasoning in this model than any of the twelve original 9 × 9 Expert boards.

## Choose the difficulty

Pick a preset, or open **Customise puzzle** to change the grid, deduction difficulty, symmetry, number of one-tile colours, mistake allowance, hints and automatic marks separately.

| Preset | Grid | Deduction | Mistakes | Hints | Auto marks |
| --- | --- | --- | --- | --- | --- |
| Easy | 5 × 5 | Direct | 5 | 3 | On |
| Medium | 7 × 7 | Layered | 3 | 1 | On |
| Medium+ | 8 × 8 | Linked clues | 3 | 2 | On |
| Tricky | 8 × 8 | Reserved sets | 3 | 2 | On |
| Expert | 9 × 9 | Lookahead | 1 | 0 | Off |

Sizes run from 5 × 5 to 12 × 12. Direct boards start with singles. Layered boards require one round of shared exclusions. Linked clues require at least two successive rounds. Reserved sets require a pair or triple after those deductions stall. Lookahead boards still have unresolved choices after all four techniques. Each new board is drawn from its verified tier.

**Free dogs** controls how many colours consist of exactly one tile. The default is **At most 2**. Pick **Exactly 0** for a board without a giveaway, **Exactly 1** for one starting clue, or another available count. On an empty Direct board the first single must come from a one-tile colour, so zero is available on the higher deduction tiers. Some symmetry and size combinations also restrict the available counts.

Choose **Classic**, **Half-turn** or **Diagonal** for the region shapes. Half-turn layouts match after a 180° turn. Diagonal layouts match across a diagonal. There are 1,950 selectable numbered boards, including 474 half-turn and 533 diagonal layouts. **Generate a fresh layout** reshapes a board on the phone, preserves the selected symmetry and one-tile count, and checks its deductions and unique solution. Generated games have their own saved layout, retry and statistics.

The twelve swatches differ in hue and lightness. Adjacent regions favour more widely separated colours, and contrasting region letters start on. Use **Letters** to toggle them. On a 10 × 10 or larger board, **Enlarge board** gives you bigger tap targets and lets you pan sideways. **Fit board** restores the overview.

## Timed levels and stats

Choose a numbered board, shuffle, or generate within your settings. Choosing a numbered board opens its standard orientation. Shuffle exhausts the matching pool before repeating. After a win, **Next board** follows the same filters and clock.

Choose **Untimed** or **Countdown**. Relaxed, Brisk and Sprint adjust to the size and logic of the puzzle. Custom accepts 1 to 120 minutes. For example, a 5 × 5 Direct board offers 8, 4 or 2 minutes. At zero the attempt ends and you can retry the same board with the same limit. The clock counts only active play. It pauses on the setup, Stats and help screens, when the app loses focus, when the phone locks, and between sessions.

**Stats** shows games played, wins, placement accuracy, mistakes, mistake-free wins and active time. Pick an activity, then open **Filters** to narrow Play by difficulty or clock. The breakdown lists attempts, wins, mistakes, active time and fastest win by difficulty and by board within its grid size and deduction tier. Rotations share the same board record. **Stats → Levels** breaks down the guided path by chapter and named level, including active time per level and timed attempts. Each newly started game or retry is one attempt. Returning to a saved board continues its existing attempt. Replacing an unfinished game keeps the time and moves already spent on it. Accuracy uses correct dog placements divided by all dog guesses.

Full practice boards and short lessons have their own stats. Learning attempts do not affect Play accuracy. All totals stay on the device. An upgrade includes the saved boards and any elapsed time the previous build recorded. Earlier games that were already replaced have no stored history.

## Build and adjust

The Android Activity loads all game resources from the APK. The game requests zero Android permissions and plays offline. GitHub can host the APK directly.

Install a JDK (17 or newer), Python 3.9+, Node.js 18+, Bash, zip, and the Android SDK with platform 35 and Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK directory, then run these commands from the repository root.

```sh
python3 tests/verify_maps.py
node --test tests/*.test.js
bash tools/build_android.sh
```

The result is `build/DogDoku.apk`. To update the published testing build in place, point `DOG_DOKU_KEYSTORE` at the owner's private test signing backup before building. It uses the Android debug password `android`. For another keystore, set `DOG_DOKU_KEY_PASSWORD` and use alias `veldwatch`. A new local build with no existing key creates a separate personal test key in `~/.android/veldwatch-test.p12`. Keep signing files private. Version and package metadata live in `app/src/main/AndroidManifest.xml`.

| Change | File |
| --- | --- |
| Presets, tap window, allowances, hints and game rules | `app/src/main/assets/engine.js` |
| Actions, accessible controls and saved-game import | `app/src/main/assets/app.js` |
| Layout, colour palette and graphics | `app/src/main/assets/style.css`, `app.js` and `puppy*.webp` |
| Lesson checkpoints and per-tile explanations | `tools/make_lessons.js`, `app/src/main/assets/coach.js` and `practice.js` |
| Fixed progression boards, difficulty boundaries and live reasoning hints | `app/src/main/assets/course.js`, `path.js` and `tests/course.test.js` |
| Countdown pacing, active-time totals and stats views | `app/src/main/assets/progress.js`, `stats.js` and `SurveyActivity.java` |
| Board generation and deduction grades | `tools/generate_layouts.js`, `tools/pack_layouts.js` and `app/src/main/assets/layouts.js` |

To rebuild the catalogue, run `node tools/generate_layouts.js SIZE OUTPUT/SIZE.json 60000` for each size from 5 to 12, then run `node tools/pack_layouts.js OUTPUT` and `node tools/make_packs.js`. The map verifier uses an independent colour-by-colour solver. The gameplay tests solve all eight orientations of every base board and check single taps, double taps and undo history. GitHub Actions also installs the previous signed APK on an Android 11 emulator, upgrades it, and exercises the new controls offline.

## Rules research and artwork

Oakever describes one cat per row, column and coloured region, with diagonal contact forbidden. Its Android game uses a numbered campaign, and independent walkthroughs document different board sizes across that campaign. Dog Doku uses the underlying placement rules with independently generated boards and freely chosen difficulty. [Publisher's Android listing](https://play.google.com/store/apps/details?id=com.oakever.meowdoku) · [Campaign progression notes](https://meowdoku.run/levels)

The puppy is original generated artwork. The bundled DM Sans and Nunito font subsets include their SIL Open Font License notices in `app/src/main/assets/type/`.
