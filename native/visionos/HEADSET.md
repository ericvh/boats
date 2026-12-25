# On the headset, against WebXR

Issue [#38](https://github.com/ericvh/boats/issues/38): put the native app on a Vision Pro and compare it with the
walkthrough and the sailing page on the same boat. What comes out decides how much of the rest of the milestone is
worth doing natively.

## Once, to set up

1. **Team.** Make `native/visionos/Team.xcconfig` with one line, `DEVELOPMENT_TEAM = ` and your team's ten characters
   (Xcode → Settings → Accounts, or the Membership page at developer.apple.com). Git ignores it, and `xcodegen` keeps it;
   a team picked in Xcode is lost each time the project is written again.
2. **Headset.** Pair it from Xcode → Window → Devices and Simulators, with Settings → General → Remote Devices open on
   the headset. Turn on Developer Mode in its Settings → Privacy & Security, and let it restart.
3. **Boats.** Export and convert them if `BoatWalk/Boats` is empty or a boat has changed ([README](README.md#build-it)).
4. **Safari on the headset**, for the web's figures: turn on Web Inspector in Safari's advanced settings.

## Build and run

`xcodegen`, open the project, choose the headset, and pick a scheme:

- **BoatWalk:** the ordinary debug build.
- **BoatWalk Measure:** optimised, with no debugger. Use it for every figure below.

The physics runs without a JIT on the headset, so its time there is the figure the simulator can't give.

## Does it work?

- [ ] Go aboard: the floor is at your feet, sizes feel right, and on the mooring the horizon is level.
- [ ] Every place button puts you on a floor, not in it or above it.
- [ ] On the mooring, pinch a deck: a line and a ring show the spot, and a second pinch on the ring, or *Go here*, takes you.
      Under way, a pinch on the deck does nothing. Lean and take a step: nothing swims. (Walk about 1.5 m and visionOS fades the
      scene out by itself.)
- [ ] Hide the panel, and bring it back with a pinch on the bar low in front of you; another pinch hides it. Her numbers
      can be read there without being in the way, standing and sitting.
- [ ] In a tight cabin (Monohull 25, the V-berth), moored and under way, the bar can still be seen and pinched.
- [ ] The helm button puts you behind the wheel, also after you've sat down or stepped away from where you came aboard.
- [ ] Cast off: you're behind the wheel. She keeps still round you as she heels, and the horizon tilts; with *Steady* on
      the *View* page, the horizon stays level.
- [ ] Hold the Digital Crown to recentre: you stay on your spot aboard.
- [ ] Close the panel, then the model, and open the app again: the panel is there. *Menu* under the model brings it too.
- [ ] *Model on the table*: spin, tilt, zoom and roll her, by hand and with the buttons. The panel's button then puts her away, and brings her back.
- [ ] Pinch the wheel and steer, let go, then flick it over to tack.
- [ ] On the Monohull 25, steer by the bar in front of you; let go, and the pilot holds her. Take a hand off the wheel out of
      sight while you're steering: the pilot takes her then too.
- [ ] The menu under way: every page fits without a strain, a button is easy to pinch, and the row under the panel (degrees, tack, helm,
      trim) can be reached from the wheel. Pages stay put while their numbers change.
- [ ] *Storm*: the trysail goes up orange in the main's place. *Trim*: pole out a genoa on a run, and the pole holds its clew.
- [ ] *Anchor*: *Take me to the moorings*, pick one up, let go, and anchor. The line runs from the bow into the water.
- [ ] *View*: *Wheel stays put*, and letting go of the wheel leaves it where it is.
- [ ] Crank a winch, slide the traveller, slide a headsail car.
- [ ] Pinch an instrument screen: its page turns. (The simulator never hit one, #46.)
- [ ] Sound: wind from the mast, water from each side, flogging from the sail, winch clicks. (Never heard yet, #45.)
- [ ] Voice, with somebody in a browser or another headset: in a room, *Turn voice on* on the *Together* page and allow the microphone. They hear you and
      you hear them, from where their boat is; hold *Radio* there and it is loud and clear, tap it and it
      stays on until you tap again, with the menu put away too, and *Menu* says you are on. Listen for echo, and whether the wind and
      water sound any different with voice on. (Never tried in a headset.)
- [ ] No water shows inside the cabin, below or at the companionway.
- [ ] Ten minutes under way without feeling unwell.

## Figures

On the native app: *Frame timing* on the panel → *Measure 30 seconds*, then look forward. *Copy* takes all the results.
It times the app's updates. For the frames the system draws, and the GPU, record with Instruments' *RealityKit Trace*.

On the web: enter VR, connect Safari's Web Inspector from the Mac (Develop → the headset), and paste
`tools/webtiming.js` into the console.

Moored is the walkthrough, <https://ericvh.github.io/boats/?boat=cruisingcat51&place=helm>; sailing is the sailing page,
<https://ericvh.github.io/boats/sail.html?boat=cruisingcat51&wind=14&sea=bay> (`cruisingcat54`; `mono25` with
`wind=24&sea=open`). The web draws more: other boats at the marina, shore and spray. Bear that in mind if it is slower.

*Late* counts the gaps longer than one and a half times the usual one. Do the same run on both, looking the same way:

| Boat | Doing | Native: gap median / 95% / late | Native: app, step, waves ms | Web: gap median / 95% / late |
|---|---|---|---|---|
| Cruising cat 51 | moored, helm | | | |
| Cruising cat 51 | sailing, 14 kn, Bay | | | |
| Cruising cat 54 | sailing, 14 kn, Bay | | | |
| Monohull 25 | sailing, 24 kn, Open sea | | | |
| Cruising cat 51 | sailing, 14 kn, Bay, after 10 minutes | | | |

The Cruising cat 54 is the most triangles of the 17 (about 140,000), and the Monohull 25 the most separate meshes (70).
Also note the load time the panel gives for each: it includes keeping the sea out of her, which holds the app up while it runs.

## Side by side

Say which is better, and by how much it matters:

| | Native | Web | Better |
|---|---|---|---|
| Sharpness: rigging, deck edges, text on the screens | | | |
| Horizon and distant water: shimmer, stair-steps | | | |
| Sea and sky | | | |
| Light and shadow, on deck and below | | | |
| Smoothness when you turn your head | | | |
| Steering and trimming by hand | | | |
| Moving about | | | |
| Sound | | | |
| Getting in: time from the button to standing aboard | | | |

## Then decide

- **Native clearly better** in sharpness, smoothness or hands: carry on with the milestone, #44, #47 and #48 first.
- **About the same:** keep the native app as it is and put the work into the web pages, which every headset gets.
- **Better but not smooth:** settle the frame time before adding anything. If *step* and *waves* are most of *app*, the
  physics is the thing to move to compiled code ([the pilot](../pilot/README.md)); if *app* is small and frames are still
  late, it is the drawing.
