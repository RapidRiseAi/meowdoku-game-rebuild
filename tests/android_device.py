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


def launch():
    adb("shell", "am", "start", "-W", "-n", ACTIVITY)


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
    print("Passed signed upgrade, saved-game migration, single-tap marking, double-tap dog placement and offline process-death recovery.")
