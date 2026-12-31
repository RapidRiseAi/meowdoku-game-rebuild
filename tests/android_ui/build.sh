#!/usr/bin/env bash
# Isolated self-targeted test instrumentation. Never included in the game APK.
set -euo pipefail
dir="$(cd "$(dirname "$0")" && pwd)"
out="$dir/../../build/android-ui"
bt="$ANDROID_HOME/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p "$out/classes" "$out/dex"
compiler=(javac)
if ! command -v javac >/dev/null; then compiler=(java com.sun.tools.javac.Main); fi
"${compiler[@]}" -source 8 -target 8 -Xlint:-options -bootclasspath "$platform" -d "$out/classes" "$dir/WindowTest.java"
"$bt/d8" --min-api 26 --lib "$platform" --output "$out/dex" "$out/classes/za/rapidrise/dogdoku/uitest/WindowTest.class"
"$bt/aapt2" link -I "$platform" --manifest "$dir/AndroidManifest.xml" -o "$out/base.apk"
(cd "$out/dex" && zip -q -0 "$out/base.apk" classes.dex)
"$bt/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
if [[ ! -f "$out/test.p12" ]]; then
  keytool -genkeypair -keystore "$out/test.p12" -storepass android -keypass android -alias device-test \
    -keyalg RSA -keysize 2048 -validity 30 -dname "CN=Disposable Emulator Test"
fi
"$bt/apksigner" sign --ks "$out/test.p12" --ks-pass pass:android --v4-signing-enabled false \
  --out "$out/window-test.apk" "$out/aligned.apk"
