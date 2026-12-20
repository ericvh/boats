# Building a boat

A boat can also live in a git repository of its own and be imported from the
site's settings; start from `boat-template/` and its `AGENTS.md`. This file is for
boats built into this repository.

Each boat is a folder `src/boats/<id>/` whose `index.js` exports `build(M)`.
The viewer loads it through `src/boats/registry.js` (`?boat=<id>` in the URL,
or the boat picker). Its place in that list is its berth in the row of boats
(`src/fleet.js`); berths are 14 m apart. The Cruising cat 51 in `src/boats/cruisingcat51/` is the worked example:
read `lines.js`, `hull.js`, `exterior.js`, `interior.js` and `index.js` there,
and `src/kit.js`, before starting.

## Contract

```js
export function build(M) {            // M = shared materials from src/materials.js
  const K = new Kit();                // src/kit.js
  // ... add geometry ...
  const out = K.build();              // { group, navMesh, tris, draws }
  return { ...out, places: PLACES, spec: SPEC };
}
```

- `spec`: `{ name, short, loa, beam, draft, layout }` (metres; `short` is the
  menu title, `layout` a one-line description of the version modelled).
  Add `stoop: true` for a boat too low to stand up in: on the desktop the
  visitor's eyes then stay 0.2 m under any walkable deck 1.2 m or more above
  the floor they stand on (`STOOP` in `src/nav.js`). Headsets are not changed.
- `places`: 8 to 16 entries `{ id, label, t, s, y, heading }`. The first is
  where a visitor starts (make it the cockpit). `y` is the rough floor height
  there; the viewer snaps to the walk mesh. `heading` is degrees clockwise from
  the bow.
- Mark every surface a visitor may stand on with `{ walk: true }` (floors,
  decks, stair treads). Only upward-facing triangles of those parts are used.
- Optional `options`: parts a visitor may turn on and off, or choose between
  (`src/options.js`). `{ id, label, on, group }` is one part, built with a Kit of
  its own and added to the boat's group (the Monohull 48's windscreen).
  `{ id, label, on: 'swing', choices: [{ id, label, note, group }, ...] }` is a
  choice between versions of a part, one of which is shown (the Monohull 25's
  keels); `note` goes in the line under her name. If a choice changes how she
  sails, list what it changes under `variants` in her entry in
  `src/sail/specs.js`, with a `polar` name for that version's own polars, and
  make them: `tests/run.sh make-polars.js <that name>` prints the line to put in
  `src/sail/polars.js`.
  A choice that changes no part of the model (a cruiser's *Load*) is not the
  model's to offer: `src/options.js` gives it to every boat with that `variants`
  entry (`CRUISING` in `src/sail/specs.js` for the loads).
- Optional `dry`: if any cabin sole lies below the waterline, return
  `dry: [polygon, ...]`, each polygon a list of `[t, s]` points just inside
  the hull at the waterline. The viewer then keeps the sea from showing inside
  those hulls (`src/seamask.js`). A boat that already does this itself can
  leave `dry` out.

- The sailing simulator (`sail.html`) moves the boom, the stowed sails and the
  wheel, so build them inside `K.as(name, () => { ... }, data)`. In the
  walkthrough that changes nothing. Names: `boom` (swings about the gooseneck);
  `mainStow` (stowed mainsail, lazy jacks, mainsheet: hidden under sail);
  `car_main` (mainsheet traveller car), `car_self` (self-tacking jib car, with
  `at`), `car_p` and `car_s` (headsail cars): they slide with the trim;
  `jibStow`, or `jibStow_<sail id>` if there are several furled sails;
  `board0` and `board1` (port and starboard daggerboards, with `{ at: [t, deck y, s],
  top }`, plus `tip` if the whole board is modelled and not just the part above
  deck); `keel` for a swing keel, with `{ root }`; `wheel`, `wheel2`, with data `{ at: [t, y, s], r, tilt }`; `rudder` for a transom-hung
  rudder and tiller, with `{ at }`. A boat also needs an entry in
  `src/sail/specs.js`; after adding one, run
  `tests/run.sh make-polars.js` and save its output as `src/sail/polars.js`.

- Displays: give a panel's `K.quad` the option `screen: 'chart'` (or `'wind'`,
  `'data'`, or `'num'` for a small one-number display), or call
  `K.screen(kind, [four corners], face)` for a display let into a box or a larger
  panel. `face` must point at the viewer. The simulator puts a live page there;
  the walkthrough shows the plain panel.

## Coordinates

Boat coordinates, metres: `t` to starboard of the centreline (port negative),
`y` above the waterline, `s` forward of the stern. The kit converts to three.js
(x, y, z) = (t, y, -s). Stern at s = 0, bow at s = LOA.

## Rules that keep it working

- Shared files are off limits: `src/fleet.js`, `src/kit.js`, `src/materials.js`, `src/nav.js`,
  `src/main.js`, `src/panel.js`, `src/env.js`, `src/boats/registry.js`,
  `index.html`, the root `README.md`, `.claude/launch.json`, and other boats'
  folders. If a boat needs another material or helper, define it inside its
  own folder (extra materials: plain `THREE.MeshStandardMaterial`, with
  `shadowSide = THREE.DoubleSide`, and a `name`).
- Reuse the shared materials in `M` wherever they fit: geometry is merged per
  material, so every new material is another draw call. Stay under about 40
  materials and 150k triangles.
- Closed boxes show their undersides and backs to anyone standing inside or
  beneath them. Where a room passes under furniture (berths under cockpit
  seats, passages under counters) use `K.faces(...)` with only the visible
  faces, or single-sided `quad`/`band` panels. Every room needs its own floor,
  ceiling and walls facing inward.
- Nothing may poke through the outer skin: shape bulkheads and furniture to the
  hull section (see `tools().bulk` in `cruisingcat51/interior.js`).
- Build what is below inside `K.below(() => buildInterior(K, M), Y.sole)` (the
  saloon's sole, on a catamaran). From outside, and from a helm on deck, the
  simulator leaves all of it out and draws the boat shut up, so she also needs
  her closed door (`K.shut`), the leaves that slide back (`K.ajar`) and her cabin
  windows (`K.window`) marked. In a catamaran's cockpit it leaves out only the
  small things down in the hulls. See "Shutting her up" in
  `boat-template/AGENTS.md`. Glass a helmsman looks through is not a cabin window.
- Avoid two surfaces in the same plane facing the same way (z-fighting).
- No builder artwork, renders or 3D assets in the repo. Trace dimensions from
  published plans; keep materials procedural.

## Method that worked for the Cruising cat 51

1. Collect published numbers (LOA, beam, draft, air draft, berth sizes,
   headroom, bridgedeck clearance) from the builder's spec sheet and at least
   one independent review. Note disagreements.
2. Find the builder's plan drawings (deck plan, main-deck plan, hull/cabin
   plans, side profile). Open each image by its direct URL in the browser pane
   and overlay a metric grid, calibrated on a known dimension (the beam), then
   read positions off it:

   ```js
   // run in the page showing the image; cal = { py0: pixel row of the stern, cx: pixel column of the centreline, ppm: pixels per metre }
   const i = document.images[0], c = document.createElement('canvas');
   c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0);
   const v = document.createElement('canvas'); v.width = innerWidth * 2; v.height = innerHeight * 2;
   v.style = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99;background:#fff'; document.body.appendChild(v);
   window.show = (cal, sMax, tMin, widthM) => {      // view starting at s = sMax (top) and t = tMin (left), widthM metres wide
     const g = v.getContext('2d'), W = v.width, H = v.height, k = W / widthM, sw = widthM * cal.ppm;
     g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
     g.drawImage(c, cal.cx + tMin * cal.ppm, cal.py0 - sMax * cal.ppm, sw, sw * H / W, 0, 0, W, H);
     g.font = 'bold 30px sans-serif';
     for (let t = Math.ceil(tMin * 2) / 2; t < tMin + widthM; t += 0.5) { const X = (t - tMin) * k, M = t % 1 === 0;
       g.strokeStyle = M ? 'rgba(255,0,0,.65)' : 'rgba(255,0,0,.25)'; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, H); g.stroke();
       if (M) { g.fillStyle = '#d00'; g.fillText(t, X + 4, 30); } }
     for (let s = Math.floor(sMax * 2) / 2; s > sMax - widthM * H / W; s -= 0.5) { const Y = (sMax - s) * k, M = s % 1 === 0;
       g.strokeStyle = M ? 'rgba(0,90,255,.65)' : 'rgba(0,90,255,.25)'; g.beginPath(); g.moveTo(0, Y); g.lineTo(W, Y); g.stroke();
       if (M) { g.fillStyle = '#04c'; g.fillText(s, 4, Y - 4); } }
   };
   ```

   Find `py0`, `cx` and `ppm` by scanning the image for its non-transparent or
   non-background extent. Screenshot each region and note every bulkhead,
   berth, counter, stair and seat as `t`/`s` ranges.
3. Heights come from the side profile the same way, tied to published
   headroom and clearance figures.
4. Work out a consistent vertical stack before modelling (hull sole, bridgedeck
   underside, saloon/cockpit sole, side deck, coachroof, hardtop) and write it
   down in `lines.js` with the sources.
5. Model hull → decks → superstructure → cockpit → saloon → cabins. Load the
   page often and look: stand in every room (`app.nav.standAt(t, y, -s,
   heading)` from the console) and screenshot it. Probe odd pixels with a
   raycast to find which part is in the way.
6. Compare with photos (builder gallery, reviews, 360 tours) and correct what
   differs: arrangement first, then proportions, then colours.
7. Record in `NOTES.md` in the boat's folder: sources, the dimensions used,
   what is traced, what is estimated, what is left out.
