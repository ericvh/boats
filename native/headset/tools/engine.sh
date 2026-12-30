#!/bin/sh
# Build the app's extension (jsengine/: QuickJS and the boat's shape) into app/bin/, after tools/get.py.
#
#   tools/engine.sh              for this computer, to try the app in a window
#   tools/engine.sh quest        Android arm64: Meta Quest, and the Steam Frame's Android build (needs ANDROID_HOME with an NDK)
#   tools/engine.sh frame        Linux arm64: Steam Frame (on a PC this needs g++-aarch64-linux-gnu)
#
# Needs scons (pip install scons) and a C++ compiler.
set -e
cd "$(dirname "$0")/../jsengine"
jobs=$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)
for what in "${@:-here}"; do
	case "$what" in
	here) scons target=template_release -j"$jobs" ;;
	quest)
		: "${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
		# godot-cpp asks for one NDK by its full version: use the newest installed unless one is named
		ndk=${ANDROID_NDK_VERSION:-$(ls "$ANDROID_HOME/ndk" | sort -V | tail -1)}
		scons platform=android arch=arm64 target=template_release ndk_version="$ndk" -j"$jobs" ;;
	frame)
		if [ "$(uname -m)" = aarch64 ]; then scons platform=linux arch=arm64 target=template_release -j"$jobs"
		else CC=aarch64-linux-gnu-gcc CXX=aarch64-linux-gnu-g++ AR=aarch64-linux-gnu-ar RANLIB=aarch64-linux-gnu-ranlib scons platform=linux arch=arm64 target=template_release -j"$jobs"; fi ;;
	*) echo "engine.sh: here, quest or frame, not $what" >&2; exit 2 ;;
	esac
done
