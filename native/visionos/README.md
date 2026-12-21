# Boat Walk for Apple Vision Pro (native prototype)

A small native visionOS app (SwiftUI and RealityKit) to compare with the WebXR walkthrough.
It shows the same boats, from the `.glb` snapshots in `../../models`, in two ways:

- **Go aboard:** a full immersive space at true scale, with a sky, a flat sea and a sun that casts
  shadows. The place buttons are the walkthrough's own places, read from each boat's `PLACES`.
  Pinch while looking at any deck or floor to stand there.
- **Sail:** once aboard, *Cast off and sail*. She sails on the web simulator's own physics: the
  Boat, Weather and Crew from `src/sail`, unchanged, run in JavaScriptCore (`tools/bundle.py` rolls
  them into one script, `sim/sim.js` is the small interface the app calls). Pick the wind; let the
  pilot hold the angle to the wind (come up, bear away, tack or gybe) or take the wheel yourself.
  As in the web app's *steady horizon*, you turn with her heading but she heels and pitches round
  you. The panel shows boat speed, wind angle, heel and how long the physics took for the frame.
- **Model on the table:** the boat small, in a volume in your room, lit by the room. Drag to turn her.

What it doesn't have yet: waves (the water is flat, as the web simulator's is with `flat`), spray,
weather, night, sail trim by hand, the marina, or the boats you can only build in the web app (any
without a snapshot in `models/`). The sails are simple cambered surfaces swung by the physics' boom
and jib angles; the boom in the snapshot is part of the model, so it stays on the centreline while
the mainsail swings.

An app on the headset gets no JIT for JavaScriptCore, so the physics runs interpreted: on this Mac
that takes about 0.2 ms a frame, against 0.04 ms with the JIT.

## Build it

```sh
python3 -I tools/convert.py   # models/*.glb → BoatWalk/Boats/*.usdz + places, and the physics → physics.js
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
