# Monohull 26, sport: sources, choices and accuracy

## Version modelled

The one-design Monohull 26, sport: fixed swept fin keel of lead, fractional
sloop on a keel-stepped mast with two sets of swept spreaders (cap, intermediate and lower
shrouds), a furling jib and a split 4:1 backstay, retracting carbon bowsprit for the
asymmetric spinnaker (shown run out from its tube in the forepeak), transom-hung rudder and
laminated tiller with extension, 12 ft open cockpit with low benches and the moulded
centreline footrest, a 3-4 hp outboard tilted up in its transom recess, and a small cuddy
cabin: two settee/quarter berths, the V-berth platform, main bulkhead with arched doorway
and the mast bearing beam, compression post, battery box, and the bulkhead of the sealed
bow buoyancy compartment. Sitting headroom only, so the spec has `stoop: true`.

Deck gear follows the class's Standard Building Specification: bow pulpit, three
stanchions a side with a single lifeline and two stern pushpits; forehatch on the trunk
front; 1 m jib T-tracks with cars; vang on cam cleats on moulded bosses either side of the
coachroof; halyards turned at the mast foot and led aft to clutches and two halyard winches
on the cabin top; tack line and furler line along the side decks to the cabin's sides;
sprit launch line inside the cabin to a cam on the cabin back; GRP sea hood with
stainless cover plates and one plexiglass drop board; primary winches with cams and line
bags; traveller with in-line cams; 5:1 mainsheet to a swivel ratchet and cam aft of the
traveller; backstay cams; gennaker ratchet blocks at the mid stanchions and aft blocks at
the pushpits; two inspection ports aft; compasses either side of the mast (live displays
in the simulator).

## Sources

| Figure | Value | Source |
|---|---|---|
| LOA, LWL | 8.00 m (26.25 ft), 6.71 m (22.0 ft) | builder; Wikipedia "Monohull 26, sport"; sailboat.guide |
| Beam, draft | 2.51 m (8.25 ft), 1.49 m (4.9 ft) | same |
| Displacement, ballast | 1 315 kg (2 900 lb), 635 kg (1 400 lb) | Wikipedia, goodoldboat.com (keelindex.com lists 3 750 / 1 600 lb for one entry: not used) |
| I, J, P, E | 9.60, 2.90, 9.14, 3.81 m (31.5, 9.5, 30.0, 12.5 ft) | goodoldboat.com, sail1design.com |
| Sail areas | main 17.42 m², jib 13.90 m², asymmetric spinnaker 65 m² | Wikipedia; Key Yachting gives "about 34 m² upwind" and 65 m² spinnaker |
| Cockpit length | 3.7 m (12 ft) | Wikipedia |
| Crew weight limit | 350 kg, any number of crew | Monohull 26, sport class rules (2018 on) |
| Deck and interior fittings | as listed above | Monohull 26, sport Class Standard Building Specifications (2013); builder Monohull 26, sport spec sheet (2024); Monohull 26, sport Owner's Guide |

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
- Sailing (`src/sail/specs.js`, `mono26`): displacement includes the 350 kg crew limit.
  `kg` (-0.45 m) is an estimate that also stands for four crew sitting out on the rail.
  The jib is the published 13.9 m² sail. A lighter-than-default residuary resistance
  curve (`residuary`, est) lets her surf and plane downwind as sportboats do.
- Fitting positions are estimated from photos and the building specification's wording,
  not measured. The halyard winches and the split backstay are class options; the
  compasses stand for whatever instruments an owner fits.
- Left out: hiking straps (the class boat has a moulded footrest instead), the optional
  spinnaker launching bag in the companionway, the sprit's run inside the V-berth beyond
  its tube, sail numbers (the simulator draws those), the cushions' fabric detail,
  navigation lights other than the masthead tricolour, the second drop board option.

## Checks

- Polars: 5.8 kn at 45° and 6.0 kn at 52° true in 12 kn; 6.8 kn at 120° in 12 kn under
  the spinnaker; 9.0 kn at 135° in 20 kn. Hull speed by the usual formula is 6.3 kn;
  sailors report 6 kn or a little more upwind in 12 kn, so the model is a few per cent slow
  close-hauled.
- `tests/run.sh`: she floats on her marks, rolls upright, needs a little weather helm,
  tacks in about 5 s, gybes, and dries out on her side.
