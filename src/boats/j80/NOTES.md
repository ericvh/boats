# J/80: sources, choices and accuracy

## Version modelled

The one-design J/80 (Rod Johnstone, 1992): fixed swept fin keel of lead, fractional
sloop on a keel-stepped mast with one set of swept spreaders and a backstay, retracting
bowsprit for the asymmetric spinnaker (shown run out), transom-hung rudder and tiller,
12 ft open cockpit with low benches, and a small cuddy cabin: two settee/quarter berths,
a V-berth, and the bulkhead of the sealed bow buoyancy compartment. Sitting headroom
only, so the spec has `stoop: true`.

## Sources

| Figure | Value | Source |
|---|---|---|
| LOA, LWL | 8.00 m (26.25 ft), 6.71 m (22.0 ft) | J/Boats; Wikipedia "J/80"; sailboat.guide |
| Beam, draft | 2.51 m (8.25 ft), 1.49 m (4.9 ft) | same |
| Displacement, ballast | 1 315 kg (2 900 lb), 635 kg (1 400 lb) | Wikipedia, goodoldboat.com (keelindex.com lists 3 750 / 1 600 lb for one entry: not used) |
| I, J, P, E | 9.60, 2.90, 9.14, 3.81 m (31.5, 9.5, 30.0, 12.5 ft) | goodoldboat.com, sail1design.com |
| Sail areas | main 17.42 m², jib 13.90 m², asymmetric spinnaker 65 m² | Wikipedia; Key Yachting gives "about 34 m² upwind" and 65 m² spinnaker |
| Cockpit length | 3.7 m (12 ft) | Wikipedia |
| Crew weight limit | 350 kg, any number of crew | J/80 class rules (2018 on) |

## Traced, estimated, left out

- Nothing was traced from drawings: no builder plan was available at a usable scale.
  The hull lines (`lines.js`) are shaped to the published LOA, LWL, beam, draft and
  displacement and to the look of the boat in photos (low sheer, plumb transom, raked
  stem, fine bow). The section exponents are fitted so that the simulator floats her at
  the published displacement plus crew (depth scale 1.04).
- Estimated: sheer heights, the cabin trunk outline and height, the cockpit benches,
  the interior arrangement, keel planform (root 1.0 m, tip 0.62 m, swept), rudder
  (1.12 m deep, 0.36 m mean chord), spreader height, sprit length (about 1.25 m beyond
  the stem), boom height (1.78 m above the waterline), deck fittings.
- Sailing (`src/sail/specs.js`, `j80`): displacement includes the 350 kg crew limit.
  `kg` (-0.45 m) is an estimate that also stands for four crew sitting out on the rail.
  The jib is the published 13.9 m² sail. A lighter-than-default residuary resistance
  curve (`residuary`, est) lets her surf and plane downwind as sportboats do.
- Left out: lifelines (most boats race without the full set), instruments on the mast,
  hiking straps, halyards and control lines, the outboard's own detail, sail numbers.

## Checks

- Polars: 5.8 kn at 45° and 6.0 kn at 52° true in 12 kn; 6.8 kn at 120° in 12 kn under
  the spinnaker; 9.0 kn at 135° in 20 kn. Hull speed by the usual formula is 6.3 kn;
  sailors report 6 kn or a little more upwind in 12 kn, so the model is a few per cent slow
  close-hauled.
- `tests/run.sh`: she floats on her marks, rolls upright, needs a little weather helm,
  tacks in about 5 s, gybes, and dries out on her side.
