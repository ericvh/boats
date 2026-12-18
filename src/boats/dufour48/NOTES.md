# Dufour 48: notes

Felci Yacht Design, built by Dufour Yachts (La Rochelle) since 2023.

## Version modelled

- Standard (deep, 2.35 m) iron keel with a bulb, single spade rudder, twin wheels.
- Standard rig with the 106% furling genoa (53 m²). Dufour also lists a self-tacking jib (42 m²);
  it is not modelled.
- **Three cabins, owner's version**: owner's suite forward with an island bed, its shower to port
  and WC and basin to starboard, either side of the way in from the saloon; **longitudinal
  ("long") galley** along the port side of the saloon; saloon table and L settee to starboard, a
  short settee to port; second head to starboard aft of the saloon; two double aft cabins under
  the cockpit. Dufour describes the 3-cabin version as an owner's suite with a bathroom and a
  separate shower, two double cabins, a second bathroom and a storage space; the storage /
  utility room it puts ahead of the port aft cabin is here part of the galley run.
- Bathing platform shown folded down; no hardtop (it is optional), no sprayhood or bimini.
- Mainsheet on a cockpit-floor traveller just ahead of the wheels (the "Ocean" pack; the base boat
  leads it elsewhere).

## Published numbers used

| | value | source |
|---|---|---|
| LOA | 15.29 m | builder (dufour-yachts.com), Yachting World |
| Hull length | 14.32 m | builder, Yachting World |
| LWL | 13.35 m | builder (Yachting World prints 43 ft 1 in, 13.13 m) |
| Beam | 4.85 m | builder, Yachting World |
| Draft | 2.35 m (shoal 1.75 m) | builder, Yachting World |
| Light displacement | 13,900 kg | builder, Yachting World |
| Ballast | 3,850 kg | Yachting World |
| Mainsail | 64 m² | builder, Yachting World |
| Genoa | 53 m² | builder, Yachting World |
| Engine | 57 hp (80 hp option) | builder |
| Tanks | water 530 l, fuel 250 l | builder |
| Sailing | 7.5 kn just over 50° true in 16–19 kn; about 7 kn at 130° in about 15 kn | Yachting World test (used in `TRIALS`) |

Sources:
- Dufour Yachts, Dufour 48 page: https://dufour-yachts.com/en/luxury-yachts/dufour-48
- Yachting World, "Dufour 48 review": https://www.yachtingworld.com/reviews/boat-tests/dufour-48-review-how-does-this-latest-big-cruiser-perform-in-strong-winds

## Traced, estimated, left out

No builder plans were traced: the dimensions above are published, the rest is **estimated**
from them and from the general arrangement described in the reviews.

- **Hull lines** (`lines.js`): deck-edge half-breadth, sheer, keel line and section exponents are
  estimated: plumb bow, the beam carried well aft to a wide transom, firm bilges aft (standing in
  for the chine). The section exponents were fitted so that the hull floats on its marks at the
  published displacement (the physics reports a depth scale of 1.03).
- **Vertical stack**: saloon sole 0.25 m under the waterline, about 2.0 m headroom under the
  cabin top (estimated; no headroom figure was found). Cockpit sole 0.85 m, benches 1.30 m.
- **Stations** (bulkheads, cabins, galley, cockpit, wheels): estimated to fit the published
  layout, not traced.
- **Rig**: P, E, I, J are not published. Mast position and spar lengths are estimated so that the
  sail triangles carry the published areas with the roach usual for this kind of main. The air
  draft (about 21.4 m) is estimated.
- **Keel position**: the fin is placed about 1.2 m aft of the mast. Its fore-and-aft position was
  set so that the simulator's boat carries a little weather helm close-hauled; the real fin may sit
  a little further aft.
- `kg` (centre of gravity at the waterline), windage and the gennaker (140 m²) are estimates.
- Left out: deck hardware detail (clutches, tracks, cleats beyond the winches), the outdoor galley,
  hardtop and solar panels, interior doors (doorways are open), cabinet doors and handles, the
  saloon chaise-longue option, and the chine as a crease in the hull.
- Materials are procedural (shared `M` plus six in `mats.js`); no images or 3D assets.

## Shared with the Dufour 54

`assemble.js`, `shape.js`, `hull.js`, `deck.js`, `interior.js`, `rig.js` and `mats.js` take a
boat's `lines.js` as their argument. The Dufour 54 (`../dufour54/`) has its own `lines.js` and
`index.js` and uses these builders. A change to a builder changes both boats.
