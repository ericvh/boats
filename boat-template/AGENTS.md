# Adding a boat: instructions for coding agents (and people)

This folder is a complete, working boat (an invented 9.2 m / 30 ft sloop, the
"Example 30"). Copy it, then change it into the boat you want. A copy can live:

- **in its own git repository**, which anyone can import from the site's
  settings: *Settings → Boats from git*, then paste `github.com/<owner>/<repo>`.
  This is the usual way, and needs no change to the main repository.
- **or in the main repository**, as `src/boats/<id>/`, listed in
  `src/boats/registry.js`, with its spec in `src/sail/specs.js`. Read
  `src/boats/README.md` there first; its rules apply.

Both pages use the boat: the walkthrough (`index.html`), where you walk around
and through it, and the sailing simulator (`sail.html`), which floats it, rigs
it and sails it on the physics in `sailing.js`.

## Files

| File | What it is | Change it? |
|---|---|---|
| `boat.json` | `id`, `name`, and `files`: every `.js` file of the boat | Yes: a new `id`, and list any file you add |
| `index.js` | Exports `build(M)`, `PLACES`, `SAILING`, `POLARS` | Places, and the parts it calls |
| `lines.js` | Dimensions, hull lines, the heights and stations of the layout. Imports nothing | Yes, first |
| `sailing.js` | The physics: displacement, hull, keel, rudder, sails, windage, engine, `fit` | Yes |
| `polars.js` | Speeds the crew sails to. Generated, never written by hand | Regenerate |
| `hull.js` | Hull skin, transom, toe rail, keel, rudder | Yes |
| `deck.js` | Decks, cockpit, cabin trunk, windows, lifelines | Yes |
| `cabin.js` | Interior, and the `dry` outline for the sea mask | Yes |
| `rig.js` | Mast, rigging, boom, stowed sails, wheel, traveller | Yes |
| `NOTES.md` | Sources, and what is traced, estimated or left out | Fill it in |

## The contract

`index.js` must export:

- `build(M)`: builds the boat with `Kit` and returns
  `{ ...K.build(), places, spec, dry }`. `M` holds the shared materials (see
  `src/materials.js` in the main repository: `gel`, `gel2`, `nonskid`,
  `antifoul`, `teak`, `glass`, `darkGlass`, `steel`, `alu`, `black`, `canvas`,
  `sail`, `rope`, `oak`, `oak2`, `sole`, `liner`, `liner2`, `counter`,
  `fabric`, `fabricDark`, `linen`, `ceramic`, `appliance`, `mirror`, `lamp`, …).
- `spec`: `{ name, short, loa, beam, draft, layout }`, and `stoop: true` if
  an adult cannot stand up below.
- `places`: 8 to 16 `{ id, label, t, s, y, heading }`. The first is where a
  visitor starts. The simulator looks for `helm` (where the helmsman
  stands) and `saloon` (or `dinette` or `galley`).
- `SAILING`: the sailing specification (below). Leave it out and the boat
  appears in the walkthrough only.
- `POLARS`: generated (below), or `null`.

## Imports

- Between the boat's own files: relative paths with the extension, written
  as a plain string: `import { hb } from './lines.js'`. Every file must be
  listed in `boat.json`. No circular imports.
- Shared code from the site: `three`, `three/addons/...`, and
  `boats/<path>` for anything under the site's `src/`, such as
  `import { Kit } from 'boats/kit.js'`. Use only `kit.js` and
  `materials.js` (its texture helpers); other files change without notice.
- Nothing else: no network fetches, no other packages, no images. Textures
  are drawn in code (see `tex` and `planks` in `src/materials.js`).

## Coordinates

Metres. `t` is to starboard of the centreline (port negative), `y` is up from
the waterline, `s` is forward of the stern (stern at 0, bow at LOA). Kit
calls take `[t, y, s]` and turn them into three.js `(x, y, z) = (t, y, -s)`.
If you build geometry yourself (as `hull.js` does with `V`), make that
conversion. **Sail points in `sailing.js` are `[y, s]`**: height first.

## Making the model

1. Put the published numbers in `lines.js`: LOA, beam, draft, LWL,
   displacement. Note the source of each in `NOTES.md`.
2. Shape the hull: `DECK_HALF` (deck-edge half-breadth), `SHEER` (deck-edge
   height), `KEEL_LINE` (bottom of the canoe body, then up the stem), and the
   section exponents `N_S` and `M_S`. `hb(s, y)` turns these into the skin.
   `WATERLINE` is where `KEEL_LINE` crosses zero, aft and forward.
   Trace them from a published profile and plan if you can (see "Method" in
   `src/boats/README.md`).
3. Set the vertical stack in `Y` and the stations in `S`: sole, berths,
   cockpit, seats, cabin top, gooseneck. Check headroom against published figures.
4. Build outside in: hull, deck, cockpit and trunk, interior, rig. Keep the
   layout's numbers in `lines.js`, not scattered through the code.
5. Mark every surface a visitor may stand on with `{ walk: true }`.
6. Inside a hull, cover the skin with an inward-facing liner (`cabin.js`
   does this). Otherwise its back faces vanish and the sea shows through.
   If any cabin floor is below the waterline, return `dry` (the waterplane
   outline just inside the hull) so the sea is not drawn inside.
7. Avoid two surfaces in the same place facing the same way (they flicker).
   Nothing may poke out through the hull: shape furniture to `hb` or `lin`.
8. Budget: under about 150 000 triangles and 40 materials. Geometry is merged
   per material, so reuse `M` where it fits.

### Parts the simulator moves

Build these inside `K.as(name, () => { ... }, data)`. The walkthrough ignores the names.

| Name | What | Data |
|---|---|---|
| `boom` | Boom and kicker; swings about the mast | none |
| `mainStow` | Mainsail flaked on the boom, its cover; hidden under sail | none |
| `jibStow`, or `jibStow_<sail id>` | Furled headsail(s); hidden when set | none |
| `wheel`, `wheel2` | Wheels; turn with the helm | `{ at: [t, y, s], r, tilt }` |
| `rudder` | Transom-hung rudder and tiller (instead of a wheel) | `{ at: [t, y, s] }` |
| `rudder0`, `rudder1` | A beach cat's two rudders, each about its own stock | `{ at: [t, y, s] }` |
| `tillerbar` | The bar between their tillers | `{ at: [t, y, s], length }`: length from the stocks forward to it |
| `keel` | Swing keel | `{ root }` |
| `board0`, `board1` | Port and starboard daggerboards | `{ at: [t, deck y, s], top, tip }` |

### Shutting her up

From outside, and from a helm on deck, the simulator draws the boat shut up: doors closed,
windows dark and nothing below. For that:

- Build the interior inside `K.below(() => { ... }, floor)`. `floor` is for a catamaran: the
  height of the saloon sole, so that the cabins in the hulls can be left out when one is
  in the cockpit.
- `K.shut(() => { ... }, [t, y, s])` builds what is only there when she is shut: the closed
  door or drop boards, the hatch drawn aft. The second argument is the middle of the
  doorway's sill. `K.leaves(s, t0, t1, y0, y1, n, frame)` makes n framed leaves of dark glass.
- `K.ajar(() => { ... })` builds what is only there when she is open: the leaves slid back.
- `K.window(() => { ... })` round see-through glass makes it go dark. Use it for cabin windows
  only, not for a windscreen the helmsman looks through.
- `K.outside(() => { ... })`, within `K.below`, keeps a piece that also shows from outside.

The walkthrough always has her open. Without `K.shut`, only the small pieces (under 1.5 m
corner to corner) are left out, while nobody is near. Look at her from outside, all round,
to see that there is no hole where the interior was.

Displays: give a panel `screen: 'chart'` (or `'wind'`, `'data'`, `'num'`) in
`K.quad`, or call `K.screen(kind, corners, face)`. `face` points at the viewer.
A compass is `K.screen('compass', corners, face)`, the corners a square round its card:
the simulator lays a card there that turns with her heading. A painted one never moves.

## The sailing specification (`sailing.js`)

The same fields as every entry in `src/sail/specs.js` of the main repository;
compare with the boat there most like yours (`mono25` is the monohull;
`cruisingcat48` a cruising catamaran; `perfcat50` one with daggerboards). Notes:

- **Hull, monohull**: `mono: true`, and `hull` holds `keelLine`, `deckHalf`,
  `nS`, `mS`, `deck`, `ends`: the same knots the model uses. The physics finds
  the draft itself from `displacement`.
- **Hull, catamaran**: leave `mono` out. `hull.c` is each hull's centreline
  distance off the boat's; `wl` the waterline half-breadth and `yk` the
  canoe-body depth of one hull, as `[s, value]` knots; `deck` the deck height.
- **Hull, trimaran**: `mono: true` with the middle hull as above, and
  `hull.amas: { x, half, keelLine, deck }` for the floats: how far off the centreline,
  their greatest half-breadth, the bottom's knots `[s, y]`, and their deck's height.
  `rail` (m) is how far out the crew can sit, and `heel` the degrees at which they ease.
- **Beach cat**: a catamaran with `unballasted: true` and `trapeze`, how far off the
  centreline (m) her crew hang when the wind is up.
- `lamps: false` (optional): a dinghy or beach cat, with no navigation lights.
- `rig` (optional): `{ upwind, seal }`, near 1 for a clean racing rig. They
  replace what a cruising catamaran's windage and gap under the boom cost.
- `kg`: centre of gravity above the waterline (negative if below; a deep
  ballast keel puts it there).
- `keel`: `kind` is `fixed`, `swing` (add `draftUp`) or `board` (daggerboards,
  add `draftUp`); `draft`, mean `chord`, and `s` of its centre.
- `main`: `area`, and `neck` (gooseneck), `clew`, `head` as `[y, s]`;
  `boomMax` in degrees: how far the boom swings before it meets the shrouds
  (`boomStop` in `tests/clearance.js` measures it).
  A lateen rig's sail starts ahead of the mast: `main.pivot` is where the mast is (its `s`).
  A sprit sail turns a corner on its way up: `main.throat` is that corner, `[y, s]`. For both,
  `main.mast` is the masthead, where that is not the sail's `head`.
- `headsails` (an empty list for a boat with a mainsail alone): each `{ id, name, kind, area, tack, head, clew }`. Kinds are
  `jib`, `genoa`, `code0`, `gennaker`, `spinnaker` (asymmetric), `symmetric`; the
  first is the working sail. A `symmetric` one goes last and also needs `foot`
  (metres between its clews when flying) and `pole`: `{ len, s, max }` on a
  monohull (length, position of the mast's front, degrees it can be squared before it meets the
  shrouds: `poleStop` in `tests/clearance.js` measures it) or
  `{ beam, max }` on a catamaran (bow off the centreline). `symmetric(spec)` in
  `src/sail/specs.js` works one out from the rig.
- Storm sails, a drogue and a sea anchor are worked out from the rest (`fitOut` in
  `src/sail/specs.js`): do not list them. An `unballasted` boat gets none.
- `poleMax`, `whiskerMax` (optional, degrees, 75 if left out): how far round from dead
  ahead a spinnaker pole and the whisker pole can go before they meet the shrouds.
  `symmetric(spec)` uses the first; the second is the first unless given. `poleStop` and
  `whiskerStop` in `tests/clearance.js` measure them. Only a monohull (`mono: true`)
  carries a whisker pole.
- `wet` (optional): `{ cabin, drain, sill, pump }`: `cabin: false` for an open boat
  with nothing to flood, seconds for the cockpit to drain, the sill's height as a
  share of the cockpit's depth, and the pump in litres a second. Estimated if left out.
- `tackle` (optional): `{ roller: [y, s], kg, chain, length, rope }`: where the chain leaves
  the bow, the anchor's weight, the chain's weight in water in newtons a metre, metres
  carried, and `rope: true` for a small boat with a line instead. Estimated if left out.
  Wrap the stowed anchor's drawing in `K.as('anchor', () => { ... })` so it leaves the
  roller when it is let go.
- `fit` (monohulls): traveller position and half-length, sheet-lead position,
  a point on the shroud, roll radius, and where "below" begins. Missing
  values fall back to the Monohull 25's. With a tiller,
  `tiller: [height, length]` and `dials: [t, y, s]`, where the instruments go.
- `residuary` (optional, monohulls): `{ fn, rr }`, residuary resistance over
  weight against Froude number, for a light boat that planes. Leave it out for
  the displacement keelboat curve.

Mark each value `pub` (and where it was published), `model` or `est`.

## Checking it

Run a static web server at the main repository's top (`python3 serve.py`
there, or `python3 -m http.server`), with this folder inside it (copy or link
it there), and open:

- `index.html`, then *Settings → Boats from git*, and import
  `./<this folder>/` (a folder of the site works as well as a repository).
- Walk every place; stand in every room; look at the hull from outside, from
  below the waterline, and from inside every cabin.
- `sail.html?boat=<id>`: does she sail? The heel, the speed upwind (compare
  published figures), the helm (a few degrees of weather helm upwind), how
  the sheets lead, whether the boom clears the helmsman's head.

From the console: `app.nav.standAt(t, y, -s, heading)` in the walkthrough;
`sim.boat.out` in the simulator.

### Polars

The crew sails to the boat's polars. Make them from the physics whenever
`sailing.js` changes, from the main repository's top:

```sh
tests/run.sh make-polars.js path/to/your-boat > path/to/your-boat/polars.js
```

It takes a few seconds and needs only macOS (JavaScriptCore) or Node.

## Publishing

Commit the folder to a public git repository with `boat.json` at the top, or
in a subfolder (then share the link to that folder:
`github.com/<owner>/<repo>/tree/<branch>/<folder>`). Anyone can then import it.
The site keeps a copy in their browser until they press *Update*.

### A fleet

Several boats that share code go in one repository with a `fleet.json` at the top instead:

```json
{ "name": "Our club", "shared": ["lib/hull.js"],
  "boats": [{ "id": "sloop", "name": "Sloop", "dir": "boats/sloop", "files": ["lines.js", "sailing.js", "polars.js"] }] }
```

`dir` holds the boat's `index.js` and the `files` (`dir` is the `id` if left out). `shared` are the
files that any of them may import, by their paths from the top (`../../lib/hull.js` from a boat). The repository's link brings in all of
them, and the link with `#sloop` after it that one alone. The Vision Pro app can be built with a fleet too
(`native/visionos/README.md`). For that each boat's `sailing.js` and `polars.js` must not import three.js,
and all their imports must be of the forms `import { a } from './x.js'` or `import d from './x.js'`.
[ayc-boats](https://github.com/ericvh/ayc-boats) is one, with 39 boats made by one shared builder.

Do not commit builder artwork, renders, photographs or 3D files you have no
right to. Trace dimensions from published drawings and write the model in code.
