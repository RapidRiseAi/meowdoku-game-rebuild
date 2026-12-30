"""Smoke-test an installed APK on a disposable Android emulator with adb."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

ACTIVITY = "za.rapidrise.veldwatch/.SurveyActivity"
PACKAGE = ACTIVITY.split("/")[0]


def adb(*args, check=True):
    return subprocess.run(["adb", *args], check=check, capture_output=True, timeout=45).stdout


def visible(control):
    # WebView populates Android's accessibility tree asynchronously on launch.
    seen = []
    for _ in range(5):
        adb("shell", "uiautomator", "dump", "/sdcard/veldwatch-ui.xml", check=False)
        try:
            tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/veldwatch-ui.xml"))
        except (ET.ParseError, subprocess.SubprocessError):
            time.sleep(1)
            continue
        seen = []
        for node in tree.iter("node"):
            name = (node.get("text", "") + " " + node.get("content-desc", "")).strip()
            if name:
                seen.append(name)
            if control.casefold() not in name.casefold():
                continue
            bounds = list(map(int, re.findall(r"\d+", node.get("bounds", ""))))
            if len(bounds) == 4:
                left, top, right, bottom = bounds
                if right > left and bottom > top:
                    return (left + right) // 2, (top + bottom) // 2
        time.sleep(1)
    raise AssertionError(f"Missing control {control!r}. Visible labels: {seen[:45]}")


def tap(control):
    x, y = visible(control)
    adb("shell", "input", "tap", str(x), str(y))


def launch():
    adb("shell", "am", "start", "-W", "-n", ACTIVITY)


if __name__ == "__main__":
    launch()
    visible("Plan your survey")
    tap("Ranger")
    tap("Start survey")
    visible("Caracal survey")
    visible("9 × 9")
    tap("Rule out")
    tap("A1, habitat")
    visible("A1 ruled out")
    adb("shell", "input", "keyevent", "4")
    visible("Resume survey")
    adb("shell", "am", "force-stop", PACKAGE)
    launch()
    tap("Resume survey")
    visible("A1, habitat A, ruled out by you")
    print("Passed offline Android launch, expert selection, map rendering, marking and process-death recovery.")
