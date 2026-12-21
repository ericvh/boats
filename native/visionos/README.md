# Boat Walk for Apple Vision Pro (native prototype)

A small native visionOS app (SwiftUI and RealityKit) to compare with the WebXR walkthrough.
It shows the same boats, from the `.glb` snapshots in `../../models`, in two ways:

- **Go aboard:** a full immersive space at true scale, with a sky, a flat sea and a sun that casts
  shadows. The place buttons are the walkthrough's own places, read from each boat's `PLACES`.
  Pinch while looking at any deck or floor to stand there.
- **Model on the table:** the boat small, in a volume in your room, lit by the room. Drag to turn her.

What it doesn't have yet: waves, spray, weather, night, sailing, the marina, or the boats you can
only build in the web app (any without a snapshot in `models/`).

## Build it

```sh
python3 -I tools/convert.py   # models/*.glb → BoatWalk/Boats/*.usdz + places (macOS's own USD tools)
xcodegen                      # project.yml → BoatWalk.xcodeproj (brew install xcodegen)
open BoatWalk.xcodeproj
```

The converted boats and the Xcode project are generated, so git ignores them. To refresh a boat,
save a new `.glb` from the web app's desktop panel (**Download model**) into `models/`, then run
`convert.py` again.

**Simulator:** choose the *Apple Vision Pro* simulator and press Run.

**On your headset:** in Xcode, select the BoatWalk target → *Signing & Capabilities* and pick
your team. On the Vision Pro, turn on Developer Mode (Settings → Privacy & Security), pair it with
Xcode (Settings → General → Remote Devices), choose it as the run destination, and press Run.
