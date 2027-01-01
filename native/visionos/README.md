# Boat Walk for Apple Vision Pro (native prototype)

A small native visionOS app (SwiftUI and RealityKit) to compare with the WebXR walkthrough.
It shows the same boats, exported from the web app's own code with their moving parts kept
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
  The headset follows a hand only while it can see it, so a tiller behind you can't be held: *Steering bar* on the *View* page, on by
  itself aboard a boat with a tiller, puts a helm in front of you to slide instead. If a hand is lost from sight at the wheel, the pilot takes her.
  Under way the panel is the web simulator's own menu, page for page: *Sail*, *Trim*, *Shape*, *Race*, *Weather*, *Anchor*,
  *Sea life*, *Hazards*, *Storm*, *Sky*, *Place*, *Boat* and *View*. The rows and buttons aren't copied: `src/sail/controls.js` makes them, run in the app by
  `sim/menu.js`, so a control added to the web page is in the app at its next build. Two pages are the app's own, *Together* and
  *App*. Below the panel, whatever page is open, are ten and two degrees either way, *Tack* or *Gybe*, the helm and the crew's trimming.
  Not offered yet, as the app can't show what they do: *Crew*, *Lights*, *Look*, real places, and the chart
  plotter with its race plan. What is left out is listed in `sim/menu.js` (`HERE`, `NOT_HERE`), and `tools/menu.check.js`, run by
  the bundler, presses every button and says when the web page has a page nobody has thought about here.
  Let the crew trim, or trim yourself: a winch handle sits in each winch the sheets come to
  (`sail/sheeting.js`), found on the model by looking down for the winch's top; crank it clockwise
  to sheet in, the other way to ease. The *Trim* page has the sheets too, and the crew's
  advice is always at the top of the panel.
  The traveller is the web page's too: how far the boom sits off the centreline with the sheet hard
  in. Its car slides to the boom's side of the track as `sail/rig.js` slides it; pinch the car and
  slide it to leeward to let it down, to the middle to pull it up or use the *Shape* page.
  The headsail cars too: on a genoa track the leeward car slides forward or aft with the lead, as
  `sail/rig.js` slides it (forward deepens the headsail and closes its leech, aft flattens it and
  opens the leech); pinch it and slide it, or use the *Shape* page. A self-tacker's car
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
  gathers on the boom, and the headsail rolls up from the clew. In a gale the storm
  jib and the trysail are orange, and the trysail goes up in the main's place, sheeted to the quarters.
  A current carries the water, its waves and ripples, and her with it, and the panel shows her speed and course over the ground.
  Her daggerboards or swing keel move as `sail/rig.js` moves them (`Boards.swift`).
  *Made-up islands*, on the *Place* page or before you cast off, puts the web page's islands round you: shallows to run aground on or
  anchor in, a tide that lifts and lowers the water, and mooring balls. The chain or line, a catamaran's bridle, the mooring, and the
  line of a drogue or sea anchor are drawn as `sail/tackle.js` draws them (`GroundTackle.swift`), without the links of the chain or
  the anchor itself on its way down. The boats the computer sails take no notice of the land.
  *Load* sails a cruising boat loaded for a passage: she floats deeper, moored or sailing, and
  changing it under way starts her again. *Polars and figures* opens the Model view's two panes, as she is loaded; slide a
  pinch over the diagram to read her speed at a point.
  It remembers the boat and how each is loaded, the weather, tide and place, and everything the web page keeps in its settings.
  A symmetric spinnaker flies as `sail/rig.js` flies it: its tack held out to windward on the
  pole, with the guy, lift and downhaul in blue, or on a catamaran between her bows on two tack lines;
  its clew out on the sheet; the two corners crossing over when she gybes. Nearly dead before the wind a
  monohull's crew holds a jib or genoa out to windward, as on the web page, on a whisker pole.
  Her own instrument screens are on, where her model puts them, as the web page's `sail/screens.js`
  puts them: number displays, the wind dial, a data page and a chart, live, and a compass card that turns with her heading. Pinch a number display
  for the next reading, or a big screen for its next page. The chart (`Chart.swift`) is north up with her in the middle: the made-up islands and
  their shallows when she sails among them, where she has been, a race's marks and line, the other boats, and under it her speed and course over
  the ground and the depth. It is plainer than the web page's plotter, which has soundings, the race plan and a range to choose. Her numbers are on the bar low in front of you while she sails (the *View* page
  turns it off), an arrow at the masthead points into the apparent wind, and wool on the
  shrouds streams away from it. Screens come with the boats `tools/export.py` exports.
  She sounds as the web page's `sail/sound.js` makes her sound, from filtered noise with nothing
  downloaded, but each sound comes from where it belongs, through RealityKit's spatial audio. The wind
  in the rig comes from the mast, rising and howling as the apparent wind grows. The water comes from
  either side of the hull, louder and brighter with speed. A luffing sail flogs where it is. A winch's
  pawls click while a sheet comes in, faster as it comes in faster. The engines hum from under the cockpit, higher
  with the throttle. *Sound* on the *View* page turns it off.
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
  *Other boats*, on the *Race* page, puts up to five more on the water, like yours or a mixture near her size. Each is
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
  *Crew on one boat* is the web page's too (`src/sail/mates.js`). *Go aboard as crew*, beside a boat on the *Together* page,
  starts you again in your friend's boat, if the app has her: she is sailed by her skipper, in a browser or a headset, and
  you steer, trim and reef her with them. *Back to my own boat* starts you again in yours. Friends may come aboard your boat
  likewise, unless you turn *Friends may come aboard as crew* off, and *Put ashore* sends one away. The app draws no people,
  so you do not see each other on deck, and a browser shows somebody in the app at their usual place aboard and not where
  they stand. As crew in the app you do not see a race the boat is in.
  *Voice* in a room is the web page's (`src/sail/voice.js`, through `sim/voice.js`), so the app talks with browsers
  and other headsets. *Turn voice on*, on the *Together* page, and boats nearby hear you from where you lie, fainter with
  distance; hold *Radio* there and everyone hears you loud and clear, or tap it to start and again to stop. The *Menu* bar
  says who is on. The connections and the
  sound are `Voice.swift`, with Google's WebRTC as [LiveKit builds it](https://github.com/livekit/webrtc-xcframework),
  which Xcode fetches the first time it opens the project (about 700 MB, nearly all of it debugging symbols that don't go
  into the app). That build doesn't know the authority that signs our TURN server's certificate, so the app doesn't check
  it; the voices are encrypted from end to end regardless.
  You go with her as she heels and pitches, so she keeps still round you and the horizon tilts. *Horizon* on
  the *View* page turns that off, for the web app's *steady horizon*: you turn with her heading only.
  *Surroundings*, on the *Place* page, puts one of the web page's pictures all round in place of the drawn sky and land (`src/sail/skyboxes.js`,
  `Scenery.surround`): the picture has its own sun, there is no land to see or to run into, and it stays when you go back to the mooring.
  The *Place* page also has the web page's real places (Sydney, San Francisco, Lake Travis and the rest): pressing one fetches its
  coast, heights, sea bed and the weather there now, and puts her in the nearest good water with the land round her, as on the web page.
  What a place is comes from the web page's own code (`src/sail/terrain.js`, which `src/sail/place.js` draws there), and so do the
  tide, the live weather, the shelter of the land, the moorings and the chart; `sim/place.js` runs it, and `Places.swift` does what
  JavaScriptCore cannot: it fetches the tiles (four at a time from a host, saying who the app is, as OpenFreeMap asks), reads the
  pictures, and draws the land. The land is 26 km square and the sky is 600 m away, so land further off than the sea's disc is drawn
  nearer than it is, along its line of sight, every frame. *Chart round the boat* fetches a new chart where she is, *Live weather*
  follows the wind and waves there, and the page's last row says whose maps these are. The eleven places that have landmarks on
  the web page have them here: the same buildings, bridges and lighthouses, laid out by the web page's own `src/sail/landmarks.js`
  (`sim/landmarks.js`), drawn as one mesh with a strip of colours, their lamps lit from dusk to dawn and the lighthouses flashing.
  Under a bridge she is told the room there is, and a mast too high for it comes down if things can break. Windows are not drawn,
  and the plotter does not show the landmarks. Not here yet: places of your
  own, searching for a town, real places when you sail together (a room is among the made-up islands), and the sky of the weather.
  The map services cannot be reached from where this was written, so `tools/place.check.js` sails a real place on a stand-in for
  them (`tools/standin.js`), and the real tiles have not been seen in the app.
  Under way you can move about without leaving the helm to chance: the *View* page turns you left or right by 30 degrees, moves you a step the
  way you look (forward, back, left, right), and has *Sit*, which brings the seat, berth or deck under your head up to where a seat would be
  under you, so that you can sit on your own chair or floor whatever its height; *Stand* puts you back. A paired game controller walks you
  about with its left stick, moored or sailing, and turns you with its right; the two PlayStation VR2 Sense controllers do the same, one stick each (`Pads.swift`; the panel's *Controllers* section shows what each controller reports). Under sail the sticks sail her instead, as on the web page in a headset: the right steers and trims the main, the left the headsail and traveller, until the left stick is pressed in to walk with them; the buttons show the menu, turn the plotters' pages, tack, and pass the helm to and from the pilot (the *Controllers* section lists which). Walking stops at anything chest high, at more than a step up,
  and at her rail. The places are on the same page, the cabins among them, so you can go below while she sails and come back to the helm.
  Casting off puts you square behind the wheel nearest her helm (or by the tiller), as the web page does, and so does that
  place's button. A place comes to where you are in the room when you pick it, not to where you were when you came aboard. The *App* page shows how long the physics took for the frame.
  Your boat and the others leave wakes: the web page's own waves (`src/sail/wake.js`, drawn by `Wake.swift`), seen out to about 100 m, and their foam to 60 m. They rock the other boats, and yours.
  The sea has the web page's life in it: fish over the shallows, turtles, jellyfish and an octopus, gulls over the wake, dolphins that ride the
  bow, manta rays, a whale shark, orcas, humpbacks and sperm whales, and once in a blue moon a giant squid. Who turns up, and what they do, is
  the page's own `src/sail/life.js`, run with the physics, and their shapes are its own too (`src/sail/creature-shapes.js`); the *Sea life* page
  says how often they come, and brings any of them now. `SeaLife.swift` draws them as `src/sail/creatures.js` does, with a Metal kernel
  (`LifeKernel.swift`) that puts every animal of a kind into one mesh and makes it swim. What is out of the water is drawn as it is. The sea
  here can't be seen into, so what is under it is laid on the surface, fainter and bluer the deeper it lies, and from close by it looks painted
  on the water rather than down in it. A whale's blow and a splash are puffs of particles; the crew says what they have seen and where.
  The *Hazards* page brings on the page's hazards, for fun: a waterspout, a great wave, a whirlpool, rapids, a volcano, the kraken, a megalodon,
  a lizard out of the sea, pirates, skiffs, orcas after the rudder, and the milder ones: wakeboard boats, windsurfers, seaweed and ice. What each
  does to the wind, the water and the hull is `src/sail/hazards.js`, in the physics, as on the page. What each looks like is the page's as well:
  its own views of them (`hazards-view.js`, `pirates-view.js`, `mild-view.js`) run in the app's simulator on three.js itself, with nothing to
  draw on, and what they have built is read off each frame (`sim/hazards.js`, `sim/props.js`) for `Hazards.swift` to mirror in RealityKit. The
  shapes they give the water are in the sea's kernel (`OddWater.swift`). Plainer than the page: colours are by the face, not the point; the
  funnel and the smoke have stand-ins for the page's shaders; rigging lines and the foam of the wave and the whirlpool aren't drawn; nothing
  makes a sound; and nothing breaks, as the app has no way to draw a torn sail or a fallen mast. *Look at it* has the crew say where it is.
  You can see the gusts coming: the water is darker where there is more wind, out to the edge of the sea. Each is a puff that lands, fans
  out and blows downwind, as on the web page, with the wind turned outward on either side of it. They are drawn from the physics' own list
  of puffs (`Gusts.swift`, `Sim.puffs`), so a dark fan is wind the sails will feel. With *Gusts* at *None* there are none.
- **My harbor**, on the panel under the boat while she lies on the mooring: tick the boats you want, one by one or a group at a time (blue water, keelboats,
  multihulls, centerboards: `src/sail/groups.js`, as on the web pages). The rest stay out of the lists of boats, here and on the *Boat* page, and out of a
  mixture of other boats, from the next time those put to sea. The boat you're on stays in the list until you choose another.
  Sailing together you still see whatever the others sail. The headset keeps its own choice, apart from a browser's.
- **Model on the table:** the boat small, in a volume in your room, lit by the room. Drag to spin and tilt her; pinch with
  both hands and pull apart to zoom in on the spot you're looking at, or turn your hands to roll her. The buttons under her
  zoom, roll and put her back. The panel's button for her
  puts her away again while she's out. *Menu* brings the panel back,
  and it comes by itself whenever the app opens on the model.

What it doesn't have yet: whitecaps, fog, the sounds of sea life and of hazards, damage, or the marina; the roadmap is the *Apple Vision Pro* milestone in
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

**The sky and spray.** The *Sky* page is the web page's own: the clock (dawn, day, dusk, night, now, an hour on or back,
and sixty times the pace), the moon, clouds, rain or snow, and thunderstorms. The sun, the moon and the stars are where they
really are at that time over the made-up islands; what the light is comes from the web page's `src/sail/daylight.js`, run in
the app, and `Heavens.swift` draws it: the dome's picture (a kernel that is `sky.js`'s dome shader), the sun's lamp, the light
from all round, and the rain. The clock and the sky are kept from one sail to the next while the app runs, and start each
launch in the afternoon, as the web page does; in a room they are the host's. Not here: fog over the water (*Seeing*), thunder,
and rain keeps falling under her roofs. Her bows and rails throw spray where the physics says they do (`src/sail/wet.js`).

**Boats of your own.** A boat made in the web page's customizer comes too: download her there (a `.boat.json`
file), put the file in `native/visionos/mine/` (git leaves that folder alone) and run the steps above. She is built from the boat she is made from, with her finish
and added parts and her hull and bottom colours, appears in the list under her own name ("Other boats" in My
harbor), and sails on her base's figures as on the web. Her name on the topsides, logos, decals and sail colours
are not brought over, and a boat kept only in the browser has to be downloaded first.

The export page builds each boat as the sailing simulator does (`Kit.split`: the boom, wheels,
boards and so on as named pieces, with her options as she comes from the yard) and saves her to
`build/glb/<id>.glb`; it takes a few seconds for all of them, and `?boats=mono25,perfcat52` does just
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
broken physics. `python3 -I tools/bundle.py` does the same from the command line (in node, where there is no Mac).
`python3 -I tools/tests.py` runs the web simulator's own checks (`tests/`) on the bundle itself, 17 of them, the 715 of
`physics.test.js` among them, so that a fault in the translation or in how the app's engine takes it shows as one in the physics would;
it takes some minutes, so the build leaves it to the *Vision Pro* workflow, which runs it, and compiles the app, on every pull request
that touches the app or `src/sail`. Two longer checks need
only node: `node native/visionos/tools/fleet.check.js` sails whole races with computer skippers (about
20 s), and `node native/visionos/tools/together.check.js` puts two boats in a room through `relay/worker.js`,
and has them call each other.

**Simulator:** choose the *Apple Vision Pro* simulator and press Run.

**On your headset:** [HEADSET.md](HEADSET.md) has the steps, how to keep your signing team through
`xcodegen`, and the comparison with the web pages to fill in. In short: in Xcode, select the BoatWalk target → *Signing & Capabilities* and pick
your team. On the Vision Pro, turn on Developer Mode (Settings → Privacy & Security), pair it with
Xcode (Settings → General → Remote Devices), choose it as the run destination, and press Run.
