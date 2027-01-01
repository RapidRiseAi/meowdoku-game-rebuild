"""Exercise installation over the previous signed app with a real offline Android emulator."""
import base64
import json
import re
import subprocess
import sys
import time
from pathlib import Path

ACTIVITY = "za.rapidrise.veldwatch/.SurveyActivity"
PACKAGE = ACTIVITY.split("/")[0]


def adb(*args, check=True):
    return subprocess.run(["adb", *args], check=check, capture_output=True, timeout=55).stdout


TEST_RUNNER = "za.rapidrise.dogdoku.uitest/.WindowTest"


def instrument(*options):
    output = adb("shell", "am", "instrument", "-w", *options, TEST_RUNNER).decode()
    if "INSTRUMENTATION_CODE: -1" not in output:
        raise RuntimeError("Android test instrumentation failed: " + output[-800:])
    return output


def ui():
    output = instrument()
    match = re.search(r"^INSTRUMENTATION_RESULT: tree=([A-Za-z0-9+/=]+)", output, re.M)
    if not match:
        raise RuntimeError("Android returned no accessibility tree")
    rows = json.loads(base64.b64decode(match.group(1)))
    return [(name, (x, y)) for name, x, y in rows]


def visible(label):
    seen = []
    for _ in range(10):
        try:
            seen = list(ui())
            for name, centre in seen:
                if label.casefold()==name.casefold():
                    return centre
            for name, centre in seen:
                if label.casefold() in name.casefold():
                    return centre
        except (ValueError, subprocess.SubprocessError):
            pass
        time.sleep(.8)
    Path("build/android-ui/failure.png").write_bytes(adb("exec-out", "screencap", "-p"))
    raise AssertionError(f"Missing {label!r}. Current controls and centres: {seen[:45]}")


def tap(label):
    x, y = visible(label)
    print(f"Tap {label!r} at {x}, {y}", flush=True)
    adb("shell", "input", "tap", str(x), str(y))


def double_tap(label):
    x, y = visible(label)
    instrument("-e", "action", "double", "-e", "x", str(x), "-e", "y", str(y))


def bring_into_view(label, direction):
    """Short phones may need a swipe between the board and its practice tools."""
    for _ in range(4):
        if any(label.casefold() in name.casefold() for name, _ in ui()):
            return
        width, height = map(int, re.findall(r"(\d+)x(\d+)", adb("shell", "wm", "size").decode())[-1])
        start, end = (.78, .38) if direction == "down" else (.38, .78)
        adb("shell", "input", "swipe", str(width//2), str(int(height*start)),
            str(width//2), str(int(height*end)), "300")
        time.sleep(.2)
    visible(label)


def launch():
    adb("shell", "am", "start", "-W", "-a", "android.intent.action.MAIN", "-c",
        "android.intent.category.LAUNCHER", "-f", "0x10200000", "-n", ACTIVITY)


def countdown_seconds():
    for name, _ in ui():
        stamp = re.search(r"\b(\d{2,3}):([0-5]\d)\b", name)
        if stamp:
            return int(stamp[1])*60 + int(stamp[2])
    raise AssertionError("Countdown not visible on the play screen")


def verify_pause(leave, come_back):
    before = countdown_seconds()
    leave()
    time.sleep(10)
    come_back()
    if any("Continue puzzle" in name for name, _ in ui()):
        tap("Continue puzzle")
    after = countdown_seconds()
    print(f"Countdown around a ten-second interruption: {before} -> {after}", flush=True)
    # The device needs a moment in the foreground on both sides of the interruption.
    assert 0 <= before-after <= 5, (before, after)


def dog_cell(size):
    regions = {}
    for name, _ in ui():
        cell = re.search(r"\b([A-J])(10|[1-9]), colour ([A-J]),", name)
        if cell:
            col, row, colour = cell.groups()
            regions[int(row)-1, ord(col)-65] = colour
    assert len(regions) == size*size, "The entire grid should fit on the emulator screen"

    def search(row, path, used):
        if row == size:
            return path
        for col in range(size):
            colour = regions[row,col]
            if col in path or colour in used or (path and abs(col-path[-1]) < 2):
                continue
            answer = search(row+1, path+[col], used | {colour})
            if answer is not None:
                return answer
        return None

    columns = search(0, [], set())
    assert columns
    # Use row two so that the original A1 mark is independent of the placed dog.
    col = columns[1]
    return f"{chr(65+col)}2, colour {regions[1,col]}"


if __name__ == "__main__":
    # The workflow already installed the previous release on this disposable device.
    launch()
    tap("Ranger")
    tap("Start survey")
    tap("Rule out")
    tap("A1, habitat")
    visible("A1 ruled out")
    adb("shell", "am", "force-stop", PACKAGE)
    # Also exercise the save written by the immediately preceding Dog Doku build.
    previous = Path(sys.argv[1]).with_name("DogDoku-1.4.0.apk")
    assert b"Success" in adb("install", "-r", str(previous))
    launch()
    tap("Continue puzzle")
    visible("A1, colour A, marked")
    adb("shell", "am", "force-stop", PACKAGE)
    result = adb("install", "-r", sys.argv[1])
    assert b"Success" in result, result
    launch()
    tap("Continue puzzle")
    visible("Expert puzzle")
    visible("A1, colour A, marked")
    target = dog_cell(9)
    tap(target)
    visible(target + ", marked")
    double_tap(target)
    visible(target + ", dog found")
    visible("1/9")
    adb("shell", "am", "force-stop", PACKAGE)
    launch()
    tap("Continue puzzle")
    visible(target + ", dog found")
    visible("A1, colour A, marked")
    # A second guess in the dog's row must fail. Its synthetic click must
    # never dismiss the new result dialog or press one of its buttons.
    wrong = "B2, colour" if target.startswith("A2,") else "A2, colour"
    double_tap(wrong)
    visible("Out of tries")
    tap("Retry puzzle")
    visible("0/9")
    tap("Back to puzzle setup")
    tap("Practice")
    tap("Short lessons")
    bring_into_view("One per row", "down")
    tap("One per row")
    # This lesson always starts with a dog on D1 and accepts any other tile in row 1.
    bring_into_view("Why this tile?", "down")
    tap("Why this tile?")
    bring_into_view("A1, colour A, open", "up")
    tap("A1, colour A, open")
    visible("One dog per row")
    bring_into_view("A1, colour A, open", "up")
    tap("A1, colour A, open")
    bring_into_view("Lesson complete", "up")
    visible("Lesson complete")
    tap("All lessons")
    visible("1 / 13 completed")
    bring_into_view("Guided puzzle path", "up")
    tap("Guided puzzle path")
    tap("Skill packs")
    visible("0 of 36 complete")
    tap("Learning path")
    tap("The last pup")
    bring_into_view("Hint", "down")
    tap("Hint")
    visible("One tile left")
    bring_into_view("A1, colour A, open", "up")
    double_tap("A1, colour A, open")
    visible("Level complete!")
    tap("Next level")
    visible("Corners count")
    tap("Back to levels")
    visible("1 of 11 complete")
    adb("shell", "input", "keyevent", "BACK")
    adb("shell", "input", "keyevent", "BACK")
    tap("New puzzle")
    tap("Easy")
    bring_into_view("Countdown", "down")
    tap("Countdown")
    tap("Brisk")
    tap("Play puzzle")
    tap("Start new puzzle")
    visible("Time left")
    before = countdown_seconds()
    time.sleep(3)
    assert countdown_seconds() < before, "An open board must consume time"
    verify_pause(lambda: adb("shell", "input", "keyevent", "HOME"), launch)

    def wake():
        adb("shell", "input", "keyevent", "KEYCODE_WAKEUP")
        adb("shell", "wm", "dismiss-keyguard")
        time.sleep(.4)
    verify_pause(lambda: adb("shell", "input", "keyevent", "KEYCODE_SLEEP"), wake)
    correct = dog_cell(5)
    wrong = "B2, colour" if correct.startswith("A2,") else "A2, colour"
    double_tap(wrong)
    double_tap(correct)
    visible("1/5")
    # A single tap on an automatic exclusion must not add a manual undo entry.
    auto = next(name for name, _ in ui() if ", automatically marked" in name)
    tap(auto)
    visible(auto)
    editable = next(name for name, _ in ui() if ", open" in name)
    tap(editable)
    marked = editable.split(", open")[0] + ", marked"
    visible(marked)
    tap("Undo mark")
    visible(editable)
    visible(auto)
    tap("Back to puzzle setup")
    tap("Stats")
    visible("Your stats")
    tap("Filters")
    tap("All clocks")
    tap("All countdowns")
    visible("50%")
    visible("1 in progress")
    bring_into_view("1 played · 0 won · 1 mistake", "down")
    adb("shell", "input", "keyevent", "BACK")
    tap("New puzzle")
    tap("Medium+")
    tap("Play puzzle")
    tap("Start new puzzle")
    visible("Medium+ puzzle")
    visible("0/8")
    print("Passed signed upgrade, gestures, skill packs, Medium+, active-only countdown across Home and screen lock, and filtered mistake statistics.")
