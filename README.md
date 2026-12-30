# Veldwatch

Veldwatch is an offline Android logic game set in South African caracal country. Find a caracal in each habitat, row and column. Two caracals cannot touch at a corner. Each map has exactly one solution.

**Play on Android 8.0 or later.** Open the APK on your phone, allow installation from the app that opened the download if Android prompts, then tap **Install**. GitHub hosts this personal test build. The game runs entirely on the device. [Download the signed Veldwatch APK](https://github.com/RapidRiseAi/meowdoku-game-rebuild/raw/refs/heads/main/downloads/Veldwatch-1.0.0.apk)

## Choose a challenge

Choose any preset or adjust the controls before starting. All sizes, difficulty settings and field assists are available on the first launch.

| Preset | Grid | Deduction difficulty | Mistake limit | Hints | Automatic markings |
| --- | --- | --- | --- | --- | --- |
| Scout | 5 × 5 | Direct | 5 | 3 | On |
| Tracker | 7 × 7 | Layered | 3 | 1 | On |
| Ranger | 9 × 9 | Lookahead | 1 | 0 | Off |

- **Grid size** ranges from 5 × 5 to 10 × 10 in single-cell steps.
- **Direct** boards can be solved by finding a row, column or habitat with a single candidate and repeating.
- **Layered** boards also require deductions such as ruling out cells that conflict with every possible sighting in a habitat.
- **Lookahead** boards resist those two techniques. Try a candidate in your head and follow its consequences. Other advanced strategies may work too.
- **Field assists** set the mistake limit to 1, 3, 5 or unlimited and the hint allowance to 0, 1, 3 or unlimited. Automatic markings can be switched independently.

There are 216 original base maps, 12 for each size and deduction setting. Each pool shuffles without replacement and can rotate or reflect its maps. When you open Setup or leave the app, your current sightings, marks, remaining allowances and active play time are saved locally.

Use **Sight** to log a caracal and **Rule out** to toggle a pencil mark. A dot indicates an automatic exclusion and an exclamation mark records a miss. Each habitat also has a letter. Pinch to enlarge dense boards if your WebView supports zoom.

## Build or adjust the game

The project uses a native Android Activity and locally bundled HTML, CSS and JavaScript. The game requests zero Android permissions. It needs no web host, server account or API key.

1. Install JDK 17 or newer, Python 3.9 or newer, Node.js 18 or newer, and the Android SDK with platform 35 and Build Tools 35.0.0. The build script uses Bash and zip.
2. Set `ANDROID_HOME` to the SDK directory.
3. From the repository root, run the following commands.

```sh
python3 tests/verify_maps.py
node --test tests/play.test.js
bash tools/build_android.sh
```

The build produces `build/Veldwatch.apk`. With a phone connected through USB debugging, run `adb install -r build/Veldwatch.apk` to install a matching update.

The first local build creates a personal test key in `~/.android/veldwatch-test.p12`. Android requires the same key to update an existing installation in place. To build an update for this repository's downloadable APK, use the private Veldwatch signing backup supplied to the owner and point `VELDWATCH_KEYSTORE` at that file. The test key uses the usual Android debug password, `android`. A custom keystore can supply its password in `VELDWATCH_KEY_PASSWORD`. Keep the signing file outside Git. Increment the version in `app/src/main/AndroidManifest.xml` for a new release.

| To change | Start in |
| --- | --- |
| Presets, valid limits, hints, and placement rules | `app/src/main/assets/engine.js` |
| Setup controls, labels, and persistence | `app/src/main/assets/app.js` and `index.html` |
| Colours, typography, and layout | `app/src/main/assets/style.css` |
| Map generation and difficulty grading | `tools/generate_boards.py` |
| Android lifecycle, viewport and offline asset loading | `app/src/main/java/za/rapidrise/veldwatch/SurveyActivity.java` |

To generate a different catalogue, change the generator seed or run `python3 tools/generate_boards.py --count 16` and adjust the generation limit if necessary. Run both verification commands before packaging. A separate row-by-row solver checks the shipped answers and uniqueness. The gameplay tests also complete all eight orientations of every base map.

## Research behind the rules

Oakever describes one cat per region, row and column, with diagonal neighbours excluded. Its Android game uses a three-error budget and offers daily puzzles. An independent review of its numbered campaign found that board sizes fluctuate, with documented boards as large as 10 × 10. Veldwatch uses independently generated maps, original art and player-selected difficulty. [Oakever's Android listing](https://play.google.com/store/apps/details?id=com.oakever.meowdoku) · [Independent progression notes](https://meowdoku.run/levels)

The app includes an original generated caracal illustration and locally bundled subsets of DM Sans and Fraunces. Their SIL Open Font License notices are included in `app/src/main/assets/type/`.
