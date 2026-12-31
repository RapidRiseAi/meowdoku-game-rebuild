#!/usr/bin/env bash
# Build with the Android SDK directly. All gameplay and assets ship in the APK.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$sdk" ]]; then
  echo "Set ANDROID_HOME to an Android SDK with platform 35 and build-tools 35.0.0." >&2
  exit 1
fi
bt="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
main="$root/app/src/main"
out="$root/build"
mkdir -p "$out"
work="$(mktemp -d "$out/build.XXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex"
"$bt/aapt2" compile --dir "$main/res" -o "$work/resources.zip"
"$bt/aapt2" link -I "$platform" --manifest "$main/AndroidManifest.xml" -A "$main/assets" \
  -o "$work/unsigned.apk" "$work/resources.zip"
if command -v javac >/dev/null; then
  compiler=(javac)
else
  compiler=(java com.sun.tools.javac.Main)
fi
mapfile -t sources < <(find "$main/java" -name '*.java' | sort)
"${compiler[@]}" -source 8 -target 8 -Xlint:-options -bootclasspath "$platform" -d "$work/classes" "${sources[@]}"
mapfile -t classes < <(find "$work/classes" -name '*.class' | sort)
"$bt/d8" --min-api 26 --lib "$platform" --output "$work/dex" "${classes[@]}"
(cd "$work/dex" && zip -q -0 "$work/unsigned.apk" classes.dex)
"$bt/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
specified_key="${DOG_DOKU_KEYSTORE:-${VELDWATCH_KEYSTORE:-}}"
keystore="${specified_key:-$HOME/.android/veldwatch-test.p12}"
export DOG_DOKU_KEY_PASSWORD="${DOG_DOKU_KEY_PASSWORD:-${VELDWATCH_KEY_PASSWORD:-android}}"
if [[ ! -f "$keystore" ]]; then
  if [[ -n "$specified_key" ]]; then
    echo "The specified signing file does not exist." >&2
    exit 1
  fi
  mkdir -p "$(dirname "$keystore")"
  (umask 077
   keytool -genkeypair -storetype PKCS12 -keystore "$keystore" -alias veldwatch \
     -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Dog Doku Personal Test" \
     -storepass:env DOG_DOKU_KEY_PASSWORD -keypass:env DOG_DOKU_KEY_PASSWORD)
fi
"$bt/apksigner" sign --ks "$keystore" --ks-key-alias veldwatch --ks-pass env:DOG_DOKU_KEY_PASSWORD \
  --key-pass env:DOG_DOKU_KEY_PASSWORD --v4-signing-enabled false --out "$work/DogDoku.apk" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$work/DogDoku.apk"
"$bt/zipalign" -c 4 "$work/DogDoku.apk"
mv "$work/DogDoku.apk" "$out/DogDoku.apk"
echo "Built $out/DogDoku.apk"
