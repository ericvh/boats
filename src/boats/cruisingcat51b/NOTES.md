# Cruising cat 51, B

A 51-foot cruising catamaran from another builder than the Cruising cat 51 and its flybridge version: 15.35 m long and
8.10 m wide, 19.9 t, with a flybridge as standard, tall upright saloon windows and plumb bows. The builder has since
brought out a successor; this is the first version, launched in 2022. Owner's version: the owner's suite fills the starboard
hull, three guest cabins to port, 4 cabins and 3 heads. Loads at `?boat=cruisingcat51b`. About 90,000 triangles and
23 materials.

**Measured from the builder's drawings.** The three layout plans (cabins, saloon, flybridge) and the profile drawing were
scaled from the published length and checked against the beam, waterline and air draft. Positions in plan are good to about
5 cm and heights in the profile to about 3 cm. The brochure's photographs settled what the drawings leave open. None of that
artwork is in this repository.

## Published

| Item | Figure |
|---|---|
| Length overall, waterline | 15.35 m, 14.31 m |
| Beam, draft, air draft | 8.10 m, 1.40 m, 23.53 m |
| Light displacement | 19,914 kg |
| Mainsail, genoa, code 0 | 95 m² (square-topped: 98 m², optional), 53 m², 101 m² (optional) |
| Fuel, water | 2 × 520 l, 830 l |
| Engines | 2 × 80 hp |
| Wheel | 0.90 m |
| Double berths | 2.00 × 1.60 m |
| Saloon table | 1.20 × 0.70 m |
| Bimini | about 4 × 4 m |

## Measured from the drawings

- **Hulls:** outer and inner deck edges, sheer, plumb stems raked back a little at the foot, the raised transom, the three
  windows a side in their shallow recess, the thin dark line low on the topsides.
- **Sterns:** long teak platforms 0.56 m above the water, two steps to the cockpit, a teak step to each side deck with the aft cabin's
  window under it, and the slatted platform between the hulls.
- **Cockpit:** couch in the after beam, settee and folding table to port, settee and wet bar to starboard, glass doors.
- **Stairs:** four steps from the cockpit to port up to side-deck level, then winding treads to the flybridge; to starboard the winding
  treads start from the side deck.
- **Flybridge:** U of seating whose forward leg is the helm seat, gangway behind the wheel, three winches, sun pads and genoa
  tracks on the domed coachroof, solar panels in the sloping sides, traveller aft.
- **Saloon:** galley either side of the door, U of sofas with a third facing forward over the wine locker, long sideboard
  with the instruments to starboard, the stairs down on each side.
- **Cabins:** fore-and-aft berths aft and forward, the port mid cabin's berth under the saloon sofa, both port heads; the owner's
  desk, chaise, dressing room, toilet, two basins and full-width shower.
- **Forward cockpit** let into the foredeck, deck hatches, crossbeam, bowsprit.
- **Rig:** mast, boom, stays, sail corners, and shrouds that run far aft to plates on the topsides.

## Estimated

- Hull sections, everything under water, keels and rudders. The model floats on 14.3 m of waterline, as published.
- Heights inside, fitted between the measured decks and windows: hull soles 0.2 m below the water, saloon and cockpit at
  0.95 m, flybridge at 2.96 m, berths. Bridgedeck clearance 0.72 m.
- The bimini's size (published as about 4 × 4 m) and height, by eye from photographs; the spreaders' height likewise.
- In the profile, the shape of the moulding round the winding stairs is simplified.
- Upholstery, joinery details and deck hardware are the Cruising cat 51's, in the colours of the brochure.

## Sailing

Areas, weight and tanks are published. Centre of gravity, windage and appendages are estimates. Against four speeds from
reviews (`TRIALS` in `src/sail/specs.js`) she is 12% fast close-hauled in 11 knots, inside the range in 12, and 7 and 17% slow
with the code 0 at 112 and 120 degrees. The measured shrouds stop the boom at 41 degrees (`boomMax` 40), and the simulator does
not let the head of the mainsail twist open beyond the boom as a real one does, which costs her most off the wind. The lines under
water are assumed; full ends and a deep forefoot were chosen because they suit the plumb stems and agree best with those four speeds.

## Files

`lines.js` dimensions and hull lines · `hull.js` hulls, decks, sterns, trampolines · `exterior.js` coachroof, cockpit,
foredeck, rig · `flybridge.js` flybridge, bimini, stairs · `interior.js` saloon and hull rooms · `index.js` places and assembly

Shared from `../cruisingcat51/`: `fittings.js`, `finishes.js`, `soft.js`, `paint.js`. **Changing those changes both boats.**

## Checks

- All 15 places viewed at standing height; each stands on a floor with at least 1.95 m of headroom.
- `tests/clearance.js`: sheets, boom, mainsail and headsails run clear. The trysail touches the spreader wires and a shroud
  at some angles.
- Not checked: on a headset, in the Vision Pro app, or the shape under water.

## Sources

The builder's layout plans, profile drawing, brochure, web page, press file (2022) and standard specification (November 2023); reviews in Yachting World, Cruising
World and YACHT; Multihulls World's data sheet.
