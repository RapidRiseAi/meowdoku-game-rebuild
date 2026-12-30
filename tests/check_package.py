"""Ensure the installable download has the exact game assets checked into Git."""
from pathlib import Path
import sys
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
assets = root / "app/src/main/assets"
with ZipFile(sys.argv[1]) as apk:
    expected = {p.relative_to(assets).as_posix(): p for p in assets.rglob("*") if p.is_file()}
    packaged = {path[len("assets/"):] for path in apk.namelist() if path.startswith("assets/")}
    assert packaged == expected.keys(), "APK asset list differs from the project"
    for name, source in expected.items():
        assert apk.read("assets/" + name) == source.read_bytes(), f"Outdated asset: {name}"
    for required in ("AndroidManifest.xml", "resources.arsc", "classes.dex"):
        assert required in apk.namelist(), f"Missing {required}"
    print(f"APK has the Android launcher payload and all {len(expected)} current game assets.")
