# Dog Doku

An offline Android puzzle game with colourful rounded tiles and an original floppy-eared pup. Your first game can be any size or difficulty.

**[Download Dog Doku for Android](https://github.com/RapidRiseAi/meowdoku-game-rebuild/raw/refs/heads/main/downloads/DogDoku-1.2.0.apk)**

Open the signed APK on a phone running Android 8.0 or later. If Android asks, allow installation from the browser or file manager that opened it. Choose **Update** if an earlier Dog Doku or Veldwatch test build is installed. This version uses the same Android package and signer and imports your active puzzle, settings, marks, elapsed time and remaining allowances. A fresh installation starts at puzzle setup.

## Play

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

The board saves locally after each move. Return to setup to continue it later or build a fresh puzzle. The timer pauses while you read the rules, change settings or leave the app.

## Practice

Open **Practice → Basics → One per row** for a first lesson. A dog is already on the board. Mark any other tile in its row to finish. All 13 short lessons are available from the start. They cover rows, columns, colours, touching corners, the last open tile, intersecting groups, shared exclusions, reserved pairs and triples, and following an assumption to a contradiction.

For a reason on demand, tap **Why this tile?** and then any tile. Read the explanation, see which tiles it refers to, and expand **See the steps** when a deduction has multiple parts. Inspecting leaves the board untouched. Switch on **Explain moves** to see the reasoning after each tap. The switch starts off. Lessons wait for you to replay, choose another or go back.

**Practise a full board** opens an untimed puzzle with unlimited tries and hints. Choose its size and deduction difficulty separately. Your regular puzzle, full practice board and latest short lesson each save on this device.

## Choose the difficulty

Pick a preset, or change the grid, deduction difficulty, mistake allowance, hints and automatic marks separately.

| Preset | Grid | Deduction | Mistakes | Hints | Auto marks |
| --- | --- | --- | --- | --- | --- |
| Easy | 5 × 5 | Direct | 5 | 3 | On |
| Medium | 7 × 7 | Layered | 3 | 1 | On |
| Expert | 9 × 9 | Lookahead | 1 | 0 | Off |

Sizes run from 5 × 5 to 10 × 10. **Direct** puzzles yield to single remaining choices. **Layered** puzzles also need deductions across rows, columns or colours. **Lookahead** puzzles resist both techniques and reward following the consequences of a possible placement. The 216 original base boards have one solution each, with 12 boards for every size and difficulty combination. Each pool shuffles before repeating and can rotate or reflect its boards.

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
| Board generation and deduction grades | `tools/generate_boards.py` |

The map verifier uses a separate row-by-row solver. The gameplay tests solve all eight orientations of every base board and check single taps, double taps and undo history. GitHub Actions also installs the previous signed APK on an Android 11 emulator, upgrades it, and exercises the new controls offline.

## Rules research and artwork

Oakever describes one cat per row, column and coloured region, with diagonal contact forbidden. Its Android game uses a numbered campaign, and independent walkthroughs document different board sizes across that campaign. Dog Doku uses the underlying placement rules with independently generated boards and freely chosen difficulty. [Publisher's Android listing](https://play.google.com/store/apps/details?id=com.oakever.meowdoku) · [Campaign progression notes](https://meowdoku.run/levels)

The puppy is original generated artwork. The bundled DM Sans and Nunito font subsets include their SIL Open Font License notices in `app/src/main/assets/type/`.
