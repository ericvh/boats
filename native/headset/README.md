# Boat Walk for Meta Quest and Steam Frame (native prototype)

A native headset app to compare with the WebXR walkthrough, as the [Vision Pro app](../visionos/README.md) is for
visionOS. One project builds for both headsets: it is written for [Godot](https://godotengine.org) 4.8 on OpenXR, which
both run.

**Nobody has run it on a headset yet.** It has been run in a window on a PC and against a simulated headset
(Monado), and GitHub Actions compiles the headset builds. What that leaves unknown is [below](#not-yet-tried).

- **Go aboard:** every boat of the walkthrough, and the Austin Yacht Club fleet's, at true scale on the sea. They are
  the Vision Pro app's own exports (`native/visionos/tools/export.py`: each boat built by the web app's code with her
  moving parts kept apart), read as they are.
- **Sail:** *Cast off and sail*. She sails on the web simulator's own physics, unchanged: `src/sail` rolled into one
  script by the Vision Pro app's `tools/bundle.py`, and run here in [QuickJS](https://github.com/quickjs-ng/quickjs).
  The app calls the same small interface (`native/visionos/sim/sim.js`). Sails take their shape from her trim, the boom,
  traveller, wheels, tiller, rudders and boards move, and the sea carries the physics' own waves.
- **The menu** under way is the web simulator's own, page for page (*Sail*, *Trim*, *Shape*, *Race*, *Weather*,
  *Anchor*, *Storm*, *Place*, *Boat*, *View*): `src/sail/controls.js` makes the rows and buttons, so a control added
  to the web page is here at the next build. *App* is this app's own page.
- **Racing against the simulator's boats**, with the marks, line, signal boat and its flags, made-up islands, and
  ground tackle, as the simulator places them.

## Controls

| | Headset | Window on a PC |
|---|---|---|
| Point at the panel and press | either controller's trigger | mouse |
| Steer | left stick, sideways | left and right arrows |
| Turn yourself | right stick, sideways, 30° a step | shift and the arrows; right mouse button looks round |
| Slide a long page | stick up and down while pointing at the panel | up and down arrows |
| Hide the panel, or bring it in front of you | B, Y or the menu button | M |

Push the stick over and the helm is yours; let it go for a moment and the pilot holds her on the wind she is on, as
when you let go of the wheel in the Vision Pro app. Go about the boat with the *Go to* buttons, and by walking.

## Build it

The builds are made by GitHub Actions (`.github/workflows/headset.yml`) whenever this folder changes. Open the run and
download **boatwalk-quest** or **boatwalk-steam-frame** from its artifacts; they are kept a week.

- **Quest:** `adb install boatwalk-quest.apk` with the headset in developer mode, or SideQuest. It is under *Unknown
  sources*. The build is signed with a throwaway debug key made by that run, so uninstall it before installing a build
  from another run.
- **Steam Frame:** `frame/` is the SteamOS (Linux arm64) build: upload the folder with the Steam Frame's DevKit Tool
  and start `boatwalk.arm64`. `boatwalk-frame.apk` is the same app as an Android build on the Khronos OpenXR loader,
  the other way Valve's [notes for Godot](https://partner.steamgames.com/doc/steamhardware/steamframe/engines/godot)
  give, installed with `adb` as on the Quest.

To build by hand on Linux (a Mac or Windows PC can do the same from Godot's editor once the first four lines have run):

    python3 -I native/visionos/tools/export.py &        # serves the page that exports the boats
    node native/headset/tools/export.mjs                # ... and drives it in a headless browser (needs Playwright)
    python3 -I native/headset/tools/boats.py            # boats and physics into app/boats/
    python3 -I native/headset/tools/get.py              # godot-cpp, QuickJS, the OpenXR Vendors plugin, pinned
    native/headset/tools/engine.sh                      # the extension for this computer (needs scons)
    godot --path native/headset/app                     # opens in a window, or in a headset if SteamVR or Monado is running

`engine.sh quest` and `engine.sh frame` build the extension for the headsets, and Godot's *Project > Export* (or
`tools/ci.sh quest`, `tools/ci.sh frame`) makes the apps: the presets are *Meta Quest*, *Steam Frame* and *Steam Frame
(Android)*. Android needs JDK 17 and the Android SDK set in Godot's editor settings.

To check without a headset:

    godot --headless --path native/headset/app -- --check                 # every boat sails, every menu button works (minutes)
    godot --path native/headset/app -- --shot out.png --sail 1 --boat j24 --wind 18 --page trim --look 30,10

If the controllers do nothing in a headset, read the lines under the boat's name on the panel before casting off (they are on the
*App* page too): for each controller, whether it is tracked, what kind the headset says it is, and what its stick, trigger and
last button sent. *NOT tracked* with *none* for its kind means the headset took none of the bindings in
`app/openxr_action_map.tres` (`tools/actionmap.gd` writes that file).

## How it is made

- `jsengine/` is a small C++ extension: `JsEngine` (QuickJS, to run `physics.js` and call into it) and `BoatSurface`
  (where the deck is under a point, and the map that keeps the sea out of the hull).
- `app/scripts/sim.gd` is the physics as the app sees it: `Sim.step` returns the same 63 numbers the Vision Pro app reads.
- `boat.gd` reads a boat and moves her parts; `sails.gd` and `shaders/sail.gdshader` shape the cloth (a port of the
  Vision Pro app's `Sails.swift`, itself `src/sail/rig.js`); `ropes.gd` the sheets; `sea.gd` and `shaders/sea.gdshader`
  the water; `regatta.gd` the other boats, marks, islands and anchors; `panel.gd` the panel; `main.gd` the rest.
- You stand in the boat and the world is drawn round her, moved in whole kilometres as she sails so numbers stay small.
- Quest uses Godot's Compatibility (OpenGL) renderer, as Godot's documentation advises for it; the Steam Frame's
  SteamOS build and a PC use the Mobile (Vulkan) one.

## Choices made, easily changed

- **Godot rather than Unity, Unreal or two separate native apps**, because one free, open project reaches both headsets
  and builds on a free CI runner with no account. The cost is that the JavaScript physics runs in QuickJS, which has no
  just-in-time compiler: about 0.5 ms a step for your own boat on a PC, more on a headset, and more again for each of the
  simulator's boats in a race. If a headset can't keep up, that is the first thing to look at (fewer boats, or V8).
- **Controller sticks rather than hands** for the helm and the panel. Hand tracking, and holding the wheel, tiller or a
  winch handle in your hand as in the Vision Pro app, are not done.
- **All 63 boats are in the build**, which makes it about 400 MB. `boats.py mono25 perfcat52` bundles only some.
- The Android package is `io.github.ericvh.boats.walk`, the Vision Pro app's identifier.

## Not in it yet

Wakes, telltales on the sails, sound, the instrument screens' live pages, sailing together and voice, my harbor, boats
of your own, sea life and hazards, the model on a table, lifting keels' own movement, and other boats' hulls keeping
the water out of their cockpits. *Steering bar* and *Sound* on the *View* page are left out since they do nothing here.

## Not yet tried

- Any headset. So: frame rate, comfort, whether the panel sits well, the scale of text, and how the sea and sails look
  on the Quest's renderer (seen only on a PC's software OpenGL here) are all unknown.
- The Quest and Steam Frame Android builds have only been compiled. The SteamOS build has been exported, and the same
  project runs on a PC, but the arm64 build itself has not been started anywhere.
- Controllers: Monado's simulated ones are tracked and take the simple controller's bindings, and a simulated pointer presses
  the panel's buttons, but no stick or real trigger has been tried. The Steam Frame's controllers have no bindings of their
  own in `openxr_action_map.tres`; Valve says they then answer as Touch controllers.
- Store rules (Meta asks new store apps to target Android 14; the presets do). Nothing has been submitted anywhere.
