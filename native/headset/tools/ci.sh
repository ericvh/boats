#!/bin/bash
# The stages of .github/workflows/headset.yml, one per step: ci.sh <stage>. Each can be run by hand too, in this order, on Linux.
# When a stage fails under GitHub Actions the end of its output is posted as an annotation on the run, readable without the log.
set -o pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(dirname "$HERE")                    # native/headset
REPO=$(cd "$ROOT/../.." && pwd)
WORK=${RUNNER_TEMP:-/tmp}/headset
GODOT_VERSION=4.8-stable
GODOT=${GODOT:-$WORK/godot/Godot_v${GODOT_VERSION}_linux.x86_64}
OUT=$ROOT/build/out
mkdir -p "$WORK" "$OUT"

# Godot's editor, for an import or an export. On the Actions runner it aborts as it closes, after the work is done (it has
# no adb daemon to talk to), so that one exit is let by, with a warning, and each stage judges by the files it should have made.
editor() {
	"$GODOT" --headless --path "$ROOT/app" "$@"; local status=$?
	[ $status = 134 ] || return $status
	echo "::warning title=Headset app::Godot aborted as it closed (exit 134) after: $*"
}

boats() {       # every boat, exported as for the Vision Pro app by a headless browser, then put where this app bundles them
	python3 -I "$REPO/native/visionos/tools/export.py" & server=$!
	sleep 2
	node "$HERE/export.mjs"; ok=$?
	kill $server
	[ $ok = 0 ] && python3 -I "$HERE/boats.py"
}

engine() {      # the extension, for this machine (to run the checks), the Quest and the Steam Frame
	python3 -I "$HERE/get.py" && "$HERE/engine.sh" here quest frame
}

godot() {       # the editor, and the export templates the builds are made from
	local base=https://github.com/godotengine/godot/releases/download/$GODOT_VERSION
	local to=$HOME/.local/share/godot/export_templates/${GODOT_VERSION/-/.}
	mkdir -p "$WORK/godot" "$to"
	[ -x "$GODOT" ] || { curl -fsSL -o "$WORK/editor.zip" "$base/Godot_v${GODOT_VERSION}_linux.x86_64.zip" && unzip -q -o "$WORK/editor.zip" -d "$WORK/godot"; } || return 1
	[ -f "$to/android_source.zip" ] || { curl -fsSL -o "$WORK/templates.tpz" "$base/Godot_v${GODOT_VERSION}_export_templates.tpz" &&
		unzip -q -o -j "$WORK/templates.tpz" 'templates/version.txt' 'templates/android_*' 'templates/linux_*64' -d "$to" && rm "$WORK/templates.tpz"; } || return 1
	editor --import && [ -s "$ROOT/app/.godot/global_script_class_cache.cfg" ]
}

check() {       # the Vision Pro app's checks of the bundled physics, run in this app's engine: every boat sails, every menu button works
	"$GODOT" --headless --xr-mode off --path "$ROOT/app" -- --check | tee "$WORK/check.txt"; ok=$?
	grep checked "$WORK/check.txt" | while read -r line; do echo "::notice title=Physics in the headset app::$line"; done
	return $ok
}

frame() {       # Steam Frame: SteamOS on arm64
	mkdir -p "$OUT/frame" && editor --export-release "Steam Frame" "$OUT/frame/boatwalk.arm64" &&
		[ -s "$OUT/frame/boatwalk.arm64" ] && [ -s "$OUT/frame/boatwalk.pck" ] && ls "$OUT"/frame/libjsengine*.arm64.so
}

android_setup() {
	local settings=$HOME/.config/godot key=$WORK/debug.keystore
	mkdir -p "$settings"
	[ -f "$key" ] || keytool -genkeypair -keystore "$key" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" || return 1
	cat > "$settings/editor_settings-4.8.tres" <<-END
	[gd_resource type="EditorSettings" format=3]

	[resource]
	export/android/java_sdk_path = "${JAVA_HOME:?JDK 17}"
	export/android/android_sdk_path = "${ANDROID_HOME:?the Android SDK}"
	export/android/debug_keystore = "$key"
	export/android/debug_keystore_user = "androiddebugkey"
	export/android/debug_keystore_pass = "android"
	END
}

# An APK has what the app can't start without: this app's extension, and an OpenXR loader. Says what else is in it.
inside() {
	local list; list=$(unzip -Z1 "$1") || return 1
	echo "::notice title=In $(basename "$1")::$(echo "$list" | grep -c '\.boat$') boats, physics.js $(echo "$list" | grep -c 'boats/physics.js$'), libraries: $(echo "$list" | grep '^lib/.*\.so$' | xargs -n1 basename | tr '\n' ' ')"
	echo "$list" | grep -q '^lib/arm64-v8a/libjsengine.*\.so$' && echo "$list" | grep -q '^lib/arm64-v8a/libopenxr_loader\.so$'
}

quest() {       # Meta Quest: an Android app, signed with a throwaway debug key for sideloading
	android_setup && editor --install-android-build-template --export-debug "Meta Quest" "$OUT/boatwalk-quest.apk" && inside "$OUT/boatwalk-quest.apk"
}

frame_android() {       # Steam Frame's other way in: the same Android app on the Khronos loader
	android_setup && editor --export-debug "Steam Frame (Android)" "$OUT/boatwalk-frame.apk" && inside "$OUT/boatwalk-frame.apk"
}

sizes() {
	cd "$OUT" && for f in boatwalk-quest.apk boatwalk-frame.apk frame/boatwalk.arm64 frame/boatwalk.pck; do
		[ -s "$f" ] && echo "::notice title=Built::$f, $(( $(stat -c %s "$f") / 1048576 )) MB"
	done; true
}

stage=${1:?a stage: boats engine godot check frame quest frame_android sizes}
declare -F "$stage" > /dev/null || { echo "ci.sh: no stage $stage" >&2; exit 2; }
"$stage" 2>&1 | tee "$WORK/$stage.log"; ok=${PIPESTATUS[0]}
if [ $ok != 0 ] && [ -n "$GITHUB_ACTIONS" ]; then
	# the last lines that say something, joined as one annotation (%0A is its line break)
	tail=$(grep -av '^\s*$' "$WORK/$stage.log" | sed 's/\x1b\[[0-9;]*m//g' | grep -av '^Compiling \|^Linking ' | grep -a -B2 -A3 'error:\|Error\|ERROR\|\*\*\*\|FAILED\|fatal\|Exception\|not found\|No such\|cannot\|denied' | head -14 | cut -c1-300)
	[ -n "$tail" ] || tail=$(grep -av '^\s*$' "$WORK/$stage.log" | sed 's/\x1b\[[0-9;]*m//g' | tail -12 | cut -c1-300)
	tail=${tail//'%'/'%25'}; tail=${tail//$'\r'/}; tail=${tail//$'\n'/'%0A'}
	echo "::error title=Headset app, $stage::$tail"
fi
exit $ok
