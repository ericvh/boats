# Boat Walk for Apple Vision Pro (native prototype)

A small native visionOS app (SwiftUI and RealityKit) to compare with the WebXR walkthrough.
It shows the same boats, all 17, exported from the web app's own code with their moving parts kept
apart (`tools/export.py`, below), in two ways:

- **Go aboard:** a full immersive space at true scale, with a sky, the sea and a sun that casts
  shadows. The place buttons are the walkthrough's own places, read from each boat's `PLACES`.
  Pinch while looking at any deck or floor, and a line and a ring show where you'd go;
  pinch the ring, or *Go here* over it, to go. While she sails that is off, and only the place buttons move you. The panel's button at its top right hides it
  while you're aboard; pinch the bar low in front of you to bring it back, and again to hide it.
- **Sail:** once aboard, *Cast off and sail*. She sails on the web simulator's own physics: the
  Boat, Weather and Crew from `src/sail`, unchanged, run in JavaScriptCore (`tools/bundle.py` rolls
  them into one script, `sim/sim.js` is the small interface the app calls). Pick the wind; let the
  pilot hold the angle to the wind (come up, bear away, tack or gybe) or take the wheel yourself:
  pinch her wheel or tiller and move your hand sideways, as on the web page, and when you let go
  the pilot holds her on the wind she's on. Flick it hard over the way she turns to tack (or, off the
  wind, to gybe) and let go, and the pilot takes her through onto the same angle on the other side,
  as the web page's *A* button does. The wheels spin and the tiller swings with the rudder.
  The headset follows a hand only while it can see it, so a tiller behind you can't be held: *Steering bar* on the panel, on by
  itself aboard a boat with a tiller, puts a helm in front of you to slide instead. If a hand is lost from sight at the wheel, the pilot takes her.
  Let the crew trim, or trim yourself: a winch handle sits in each winch the sheets come to
  (`sail/sheeting.js`), found on the model by looking down for the winch's top; crank it clockwise
  to sheet in, the other way to ease. The panel has *Ease* and *Trim* for each sheet too, says
  whether the sail is drawing, luffing or stalled, and shows the crew's advice.
  The traveller is the web page's too: how far the boom sits off the centreline with the sheet hard
  in. Its car slides to the boom's side of the track as `sail/rig.js` slides it; pinch the car and
  slide it to leeward to let it down, to the middle to pull it up, or use the panel's *Down* and *Up*.
  The headsail cars too: on a genoa track the leeward car slides forward or aft with the lead, as
  `sail/rig.js` slides it (forward deepens the headsail and closes its leech, aft flattens it and
  opens the leech); pinch it and slide it, or use the panel's *Aft* and *Forward*. A self-tacker's car
  slides across its track under the clew as she tacks.
  The sheets are drawn as ropes, as `sail/rig.js` draws them from `sail/sheeting.js`: the mainsheet from
  its block under the boom down to its ends, sliding with the traveller; the headsail's working sheet from
  the clew to its car and on through its blocks to the winch (the slack one is left out), with a block
  drawn at the lead where the model has no car of its own.
  The sails are shaped every frame as `sail/rig.js` shapes them from the physics: each one's camber,
  fullest about 40% back from the luff and flattened by the outhaul, backstay and cunningham (or
  deepened by the headsail cars); its twist, the head falling off more than the foot as the sheet is
  eased against the traveller and the vang; the cloth shaking from the luff back when it luffs,
  except where the battens hold it; and a main's full battens left curved the old way after a tack in
  light air. Reefing, furling and hoisting show as they happen: the main comes down the mast and
  gathers on the boom, and the headsail rolls up from the clew. A spinnaker isn't flown from its
  pole yet; it sets like the other headsails.
  The panel's *Weather* has the rest of the web page's: where the wind blows from, its gusts, and a current, which carries
  the water, its waves and ripples, and her with it; with one running, the panel shows her speed and course over the ground.
  *Engines and boards* runs her engines, and lowers or raises her daggerboards or swing keel, which move as `sail/rig.js`
  moves them (`Boards.swift`). *Load* sails a cruising boat loaded for a passage: she floats deeper, moored or sailing, and
  changing it under way starts her again. *Polars and figures* opens the Model view's two panes, as she is loaded; slide a
  pinch over the diagram to read her speed at a point.
  It remembers the boat and how each is loaded, the wind, current and sea, and the sound and readout switches between launches.
  *Headsail* on the panel sets the sail you choose, as the web page's Sails page does, or leaves it to
  the crew. A symmetric spinnaker flies as `sail/rig.js` flies it: its tack held out to windward on the
  pole, with the guy, lift and downhaul in blue, or on a catamaran between her bows on two tack lines;
  its clew out on the sheet; the two corners crossing over when she gybes. Nearly dead before the wind a
  monohull's crew holds a jib or genoa out to windward, as on the web page, but the whisker pole itself is not drawn yet.
  Her own instrument screens are on, where her model puts them, as the web page's `sail/screens.js`
  puts them: number displays, the wind dial and a data page, live (the chart plotters show data, since
  the app has no chart yet), and a compass card that turns with her heading. Pinch a number display for the next reading, or a big screen for the
  other page. Her numbers are on the bar low in front of you while she sails (*Readout* on the
  panel turns it off), an arrow at the masthead points into the apparent wind, and wool on the
  shrouds streams away from it. Screens come with the boats `tools/export.py` exports.
  She sounds as the web page's `sail/sound.js` makes her sound, from filtered noise with nothing
  downloaded, but each sound comes from where it belongs, through RealityKit's spatial audio. The wind
  in the rig comes from the mast, rising and howling as the apparent wind grows. The water comes from
  either side of the hull, louder and brighter with speed. A luffing sail flogs where it is. A winch's
  pawls click while a sheet comes in, faster as it comes in faster. *Sound* on the panel turns it off.
  The sails show their shape: the seams of their panels, double-stitched; the main's battens; draft
  stripes at a quarter, half and three quarters of the height, which bend with the camber; and the
  web page's telltales: wool near each luff, red to windward and green to leeward, and orange ribbons
  off the leeches. They stream aft while the air flows cleanly. The leeward wool lifts when the sail
  stalls and the windward wool when it luffs; a leech ribbon curls behind the sail when it stalls.
  Pick the sea as the web page's `?sea=` does: how far the wind has blown over open water
  (*Sheltered*, *Bay*, *Open sea*) sets the waves, or *Flat*. The waves are the physics' own, so
  she heaves, pitches and rolls on exactly the water you see: `Sea.swift` sums them over a disc
  round you on the GPU, as `sail/sea.js`'s shader does, and keeps the water out of her hull by a
  map of her underside, made by casting rays up through her when she loads.
  *Other boats* puts up to five more on the water, like yours or a mixture near her size. Each is
  sailed on the same physics, in the same wind and waves, by a computer skipper (`sim/skipper.js`)
  who beats, runs, keeps clear by the racing rules and does her penalty turns; the skippers aren't
  perfect, and in a crowd they do sometimes touch. Her name floats over her.
  *Race* lays the web page's course (`src/sail/race.js`): marks, a pin and a signal boat with her
  board, flags and horn, the starting sequence, recalls, postponement, who was in the wrong when two
  boats touch, penalty turns, and the finish and standings. The countdown or the next mark floats
  above her numbers, and *Aids* adds a beam over the next mark and a band along the line.
  *Sailing together* opens a room, or joins one by its code or link, with people in this app or in a
  browser. It uses the web page's own relay, clock, shared wind and races (`src/sail/net.js`,
  `world.js`, `meet.js`, through `sim/together.js`), so what the main README says of rooms holds here
  too. In a room you sail among the web page's made-up islands, and can run aground on them; with a
  host who is at a real place you aren't in sight of each other. The others see your boat without her
  options or paint, and you see theirs so. The published relay has to have been published since
  `boatwalk://app` was added to `relay/worker.js`, or it turns the app away, and the panel says so.
  *Voice* in a room is the web page's (`src/sail/voice.js`, through `sim/voice.js`), so the app talks with browsers
  and other headsets. Pinch *Radio* beside *Menu*, or *Turn voice on* on the panel, and boats nearby hear you from
  where you lie, fainter with distance; hold *Radio* and everyone hears you loud and clear. The connections and the
  sound are `Voice.swift`, with Google's WebRTC as [LiveKit builds it](https://github.com/livekit/webrtc-xcframework),
  which Xcode fetches the first time it opens the project (about 700 MB, nearly all of it debugging symbols that don't go
  into the app). That build doesn't know the authority that signs our TURN server's certificate, so the app doesn't check
  it; the voices are encrypted from end to end regardless.
  You go with her as she heels and pitches, so she keeps still round you and the horizon tilts. *Heel with the
  boat* on the panel turns that off, for the web app's *steady horizon*: you turn with her heading only.
  Casting off puts you square behind the wheel nearest her helm (or by the tiller), as the web page does, and so does that
  place's button. A place comes to where you are in the room when you pick it, not to where you were when you came aboard. The panel shows boat speed, wind angle, heel and how long the physics took for the frame.
  Your boat and the others leave wakes: the web page's own waves (`src/sail/wake.js`, drawn by `Wake.swift`), seen out to about 100 m, and their foam to 60 m. They rock the other boats, and yours.
- **Model on the table:** the boat small, in a volume in your room, lit by the room. Drag to spin and tilt her; pinch with
  both hands and pull apart to zoom in on the spot you're looking at, or turn your hands to roll her. The buttons under her
  zoom, roll and put her back. The panel's button for her
  puts her away again while she's out. *Menu* brings the panel back,
  and it comes by itself whenever the app opens on the model.

What it doesn't have yet: crossing seas and swell (`mix`), spray, whitecaps, weather,
night, the engines' sound, real places, or the marina; the roadmap is the *Apple Vision Pro* milestone in
the repo's issues.
The boom swings with the main, and the stowed main and furled headsail show only while they're down;
the boat's other moving parts (wheels, rudders, boards, cars) are kept apart too, and move while she sails.

An app on the headset gets no JIT for JavaScriptCore, so the physics runs interpreted: on this Mac
that takes about 0.25 ms a frame in open water (0.18 ms on flat water), against 0.04 ms with the
JIT. The sea's kernel is compiled from source when the app starts, so building needs no Metal toolchain.

## Build it

```sh
python3 -I tools/export.py    # then open http://localhost:8795/native/visionos/tools/export.html
python3 -I tools/convert.py   # build/glb/*.glb → BoatWalk/Boats/*.usdz + places, and the physics → physics.js
xcodegen                      # project.yml → BoatWalk.xcodeproj (brew install xcodegen)
open BoatWalk.xcodeproj
```

The export page builds each boat as the sailing simulator does (`Kit.split`: the boom, wheels,
boards and so on as named pieces, with her options as she comes from the yard) and saves her to
`build/glb/<id>.glb`; it takes a few seconds for all 17, and `?boats=mono25,perfcat52` does just
those. Stop the server when it says *Done*. `convert.py` prefers those exports, and falls back to
the walkthrough's merged snapshots in `../../models` (where the boom can't swing). The exports, the
converted boats and the Xcode project are all generated, so git ignores them. After changing a
boat's code, export and convert again.

**Boats from other repositories.** A checkout of [ayc-boats](https://github.com/ericvh/ayc-boats) beside this
repository (`boats` and `ayc-boats` in one folder) is built in as well: the export page, `convert.py` and
`bundle.py` all take its boats with the site's own (`tools/fleet.py`). Another fleet can be named with
`FLEET=/path/to/fleet` in front of the command, several with `:` between them, and `FLEET=` leaves them all out.
Export and convert again after getting or updating a fleet. Every boat adds a few megabytes to the app.

The physics needs nothing by hand: every Xcode build runs `tools/bundle.py` first, which rolls
`src/sail` into `physics.js` as it is now (rewriting it only when it has changed) and sails every
boat on it in JavaScriptCore (`tools/check.js`). If the bundler can't read a module, or a boat
won't put to sea on the bundle, the build stops with the reason, so the app never carries stale or
broken physics. `python3 -I tools/bundle.py` does the same from the command line. Two longer checks need
only node: `node native/visionos/tools/fleet.check.js` sails whole races with computer skippers (about
20 s), and `node native/visionos/tools/together.check.js` puts two boats in a room through `relay/worker.js`,
and has them call each other.

**Simulator:** choose the *Apple Vision Pro* simulator and press Run.

**On your headset:** [HEADSET.md](HEADSET.md) has the steps, how to keep your signing team through
`xcodegen`, and the comparison with the web pages to fill in. In short: in Xcode, select the BoatWalk target → *Signing & Capabilities* and pick
your team. On the Vision Pro, turn on Developer Mode (Settings → Privacy & Security), pair it with
Xcode (Settings → General → Remote Devices), choose it as the run destination, and press Run.
