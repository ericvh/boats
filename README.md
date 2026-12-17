# Boat Walkthrough

True-scale virtual walkthroughs of sailboats that run in a headset's own
browser (WebXR): Safari on Apple Vision Pro, and the Meta Quest Browser.
There is nothing to install on the headset. The same page works as a desktop
preview with mouse and keyboard.

Boats (pick one in the panel, in the headset menu under *Boats*, or with
`?boat=<id>`):

| id | Boat | Version modelled | Notes |
|---|---|---|---|
| `aura51` | Fountaine Pajot Aura 51 | Full Maestro: owner's hull to port, 4 cabins | this file, below |
| `fp48` | Fountaine Pajot FP48 | Full Maestro: owner's hull to port, 2 doubles to starboard | `src/boats/fp48/NOTES.md` |
| `windelo54` | Windelo 54 | Yachting, owner's hull to port, 3 cabins | `src/boats/windelo54/NOTES.md` |
| `balance502` | Balance 502 | Owner's version, suite to starboard, 3 cabins | `src/boats/balance502/NOTES.md` |
| `balance464` | Balance 464 | Owner's version, suite to starboard, 3 cabins (furniture positions carried over from the 442 plan) | `src/boats/balance464/NOTES.md` |
| `hh52ocf` | HH52-OCF | Forward cockpit and central helm; 3 cabins, owner's suite to port | `src/boats/hh52ocf/NOTES.md` |
| `xquisitex5` | Xquisite X5 Plus | Owner's version, suite to starboard, 3 cabins | `src/boats/xquisitex5/NOTES.md` |
| `xquisitex54` | Xquisite X54′ E-PLUS | Owner's version, suite to starboard, 3 cabins | `src/boats/xquisitex54/NOTES.md` |
| `catalina25` | Catalina 25 | Swing keel, standard rig, pop-top, two-settee interior (`&layout=dinette` for the dinette) | `src/boats/catalina25/NOTES.md` |

All nine lie side by side in one row, sterns level, with about 6 m of water
between them. Choosing a boat moves the focus along the row; from outside you
can also click a boat. A boat that would block the outside view of the chosen
one is left out until you look from another angle. The *Model* view shows the
chosen boat alone. The Quest browser draws only the boats on either side of the
chosen one, to keep the frame rate up.

Each boat's notes say what is published,
what is traced from the builder's drawings and what is estimated; read them
before relying on a dimension.

## Run it

Needs only Python 3 (already on a Mac). No build step.

Desktop preview:

```bash
python3 serve.py
```

then open <http://localhost:8790/>.

For a headset on the same Wi-Fi:

```bash
python3 serve.py --https
```

It prints an address like `https://192.168.x.x:8443/`. Open that in the
headset's browser. Headsets only allow VR on secure pages, so the server makes
its own certificate on first run; the browser will warn that it is not trusted.
Choose to visit the site anyway (Safari: *Show Details* → *visit this website*;
Quest: *Advanced* → *Proceed*), then press **Enter VR**.

To avoid the warning, or to use it away from your Mac, open the published copy:
<https://ericvh.github.io/boats/>. Every push to `main` publishes it again
(`.github/workflows/publish.yml`). It is plain files (`index.html`, `src/`,
`vendor/`), so any other static web host that serves https works too.

## Getting around

| | Apple Vision Pro | Meta Quest | Desktop |
|---|---|---|---|
| Move | Look at a floor or deck and pinch. Hold the pinch to see the landing ring, release to go. | Point a controller (or hand) and pull the trigger / pinch. Left stick glides. | Click a floor, or W A S D |
| Turn | Turn your body; *Turn* buttons in the menu | Right stick snap-turns | Drag, or Q / E |
| Places | Pinch the floating **Menu** pill low in front of you | Same | Buttons in the panel |
| Boats | *Boats* in the menu | Same | The boat picker, or click another boat from *Outside* |
| Overview | *Model* in the menu: a table-top model; pinch a deck on it to go there | Same | *Outside* or *Model* |

You are at real scale, so you can also just take a step or lean to look around
a cabin. Teleport targets are any floor, deck, stair tread, the trampoline, the
coachroof and the swim platforms. Pointing through a wall at a floor beyond it
works too, which helps in tight cabins.

## How accurate is the Aura 51

A dimensionally faithful architectural model, not a photogrammetric scan and
not the builder's CAD.

- **Overall size**: published figures. LOA 15.54 m, beam 8.08 m, air draft 23.25 m.
- **Plan positions** (bulkheads, berths, heads, galley, seating, stairs, helm,
  deck hatches, lounge deck, foredeck lounge): traced from Fountaine Pajot's own
  presentation plans, including the Full Maestro hull plan, against a metric
  grid scaled on the beam. Expect about ±5 cm.
- **Heights** (sheer, saloon sole, coachroof, hardtop, boom): scaled from the
  published side profile and tied to review figures (bridgedeck clearance about
  0.9 m, saloon headroom about 2.1 m). Expect about ±10 cm.
- **Checked against photographs**: the builder's 360-degree tour of a real
  Aura 51 was used to correct the arrangement and look of the cockpit, aft
  deck, helm, lounge deck, foredeck, saloon, galley and cabins. From it came:
  the helm well with its bench, wheel pedestal and the two moulded steps up to
  the lounge deck; the lounge deck recessed into the hardtop with a white
  floor; stainless posts under the hardtop; the tender platform; smoked
  sliding hatches to the aft cabins; twin skylights; the lower, dark-mullioned
  saloon windows with curtains; the nav station in the aft-starboard corner;
  pale teak, dark cabin sole, white hull-side panels with oak rails, and the
  height of the hull windows.
  The boat in that tour is the five-cabin Maestro, so the owner's lounge, desk
  and forward bathroom of the Full Maestro are modelled from the plan alone.
- **Estimated, not published**: the hull section shape below the deck edge, and
  with it the exact floor width in the hull cabins (the modelled cabin soles are
  somewhat narrower than the plans suggest); the height of the cabin sole
  relative to the waterline; how deep the berth-head alcoves are under the
  saloon and cockpit seating; headroom in the hull passages beside the saloon.
- **Not modelled**: keels, rudders and anything below the waterline; doors
  (doorways are left open); davits, helm bimini, electronics; soft furnishings
  beyond cushions, curtains and bedding; engine rooms and forepeak lockers.
- **Finishes** use colours measured from the tour photographs (a patch of
  each surface, corrected for lighting against a white surface in the same
  frame): taupe-oak veneer, near-black sole, light grey upholstery, slate
  outdoor cushions, silvery teak, and the scatter cushions the boat was
  dressed with. The textures themselves are drawn procedurally; no
  photographs are used in the model. The values are in
  `src/boats/aura51/finishes.js`. Lighting is simple: there is no
  bounced light, so interiors look flatter than in photographs.

Dimensions and sources are recorded at the top of
[src/boats/aura51/lines.js](src/boats/aura51/lines.js).

## Tested

- Desktop preview in a Chromium-based browser: all fourteen Aura 51 places,
  and walking between cockpit, saloon, both hulls, helm, lounge deck and
  transoms.
- The headset code path (enter VR, teleport, menu, places, snap turn, glide,
  table-top model, leaving VR) with Meta's WebXR emulator driving simulated
  Quest controllers.
- **Not yet run on a physical Vision Pro or Quest.** The Vision Pro pinch input
  ("transient-pointer") follows the WebXR specification but has not been
  exercised on the device or in the visionOS simulator.

## Layout of the code

```
index.html              page shell and desktop panel
serve.py                static server (http for desktop, https for headsets)
src/main.js             renderer, scene, choosing a boat, VR button
src/fleet.js            the row of boats: berths, loading, which ones are drawn
src/env.js              sky, sea, sun and shadows
src/nav.js              desktop controls and headset locomotion
src/panel.js            the in-headset menu
src/kit.js              modelling toolkit (boxes, lofts, ribbons; merges by material)
src/seamask.js          keeps the sea out of cabins that lie below the waterline
src/materials.js        shared procedural materials
src/boats/registry.js   the list of boats
src/boats/README.md     how a boat is built: contract, rules, method
src/boats/aura51/       the worked example
  lines.js                dimensions and hull lines
  hull.js                 hulls, lining, decks, bridgedeck, scoops, trampoline
  exterior.js             coachroof, cockpit, helm, lounge deck, foredeck, rig
  interior.js             saloon, galley, hull cabins and heads
  index.js                assembly and the list of places
docs/<boat>/            screenshots
models/                 each boat exported as a .glb file
vendor/three/           three.js r170 (MIT licence)
```

Everything is authored in boat coordinates in metres: `t` to starboard of the
centreline, `y` above the waterline, `s` forward of the stern.

## Extras

- `models/<id>.glb` holds each boat as a binary glTF file, for Blender, or for
  Reality Converter if you want a USDZ for a native visionOS app later. These
  are snapshots: after changing a boat's code, use **Download model (.glb)**
  in the desktop panel to save a fresh one.
- `?boat=aura51&place=saloon` opens the desktop view at a place.
- `?emulate=1` loads Meta's Immersive Web Emulation Runtime from a CDN so the
  VR path can be tried in a desktop browser.

Boat and builder names are their owners' trademarks. These are independent
models made from published dimensions, plans and photographs for personal
evaluation; they contain none of the builders' artwork, photographs or 3D
assets.
