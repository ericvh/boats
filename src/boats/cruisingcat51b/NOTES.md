# Cruising cat 51, B

A 51-foot cruising catamaran from another builder than the Cruising cat 51 and its flybridge version: 15.35 m long and
8.10 m wide, 19.9 t, with a flybridge as standard, tall upright saloon windows and plumb bows. The builder has since
brought out a successor; this is the first version, launched in 2022. Owner's version: the owner's suite fills the starboard
hull, three guest cabins to port, 4 cabins and 3 heads. Loads at `?boat=cruisingcat51b`. About 91,000 triangles and
27 materials.

**No drawing has been traced for this boat.** The builder's plans and profile could not be opened when she was modelled
(December 2026), so she is built from published figures and from what the builder and four reviews say in words. The
arrangement can be relied on; positions, shapes and heights cannot.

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

Arrangement, as described:

- **Flybridge:** one wheel at the middle with a wide helm seat, three winches within reach, U-shaped seating with a table
  aft, sun pads on the cabin top ahead of the helm, a bimini with a window for watching the mainsail, stairs on both sides.
- **Cockpit:** table to port, sun lounge opposite, a couch across the stern between the transom stairs, sink, fridge and ice maker.
- **Saloon:** galley aft, in L-shaped counters either side of the sliding door (stove, oven and sinks to port, fridges and
  freezer to starboard); dining sofa and a third, forward-facing one; side-facing nav desk in the forward starboard corner;
  an opening window forward.
- **Owner's hull:** berth aft beside a rectangular window, desk and sofa amidships, lockers, bathroom forward with two basins,
  a large shower and a separate toilet.
- **Port hull:** aft cabin with its own head; the mid and forward cabins share the other. The forward one has the most stowage.
- **Foredeck:** U-shaped seating against the saloon windows.
- **Rig:** mast further forward and boom shorter than on the builder's earlier boats, boom about 7 m above the water.

## Estimated

- Every position in plan (to about 0.3 m) and every height (to about 0.2 m): the saloon and cockpit sole at 1.35 m, the
  flybridge at 3.66 m, the bimini at 5.72 m, the boom at 6.35 to 6.6 m, bridgedeck clearance 1.05 m.
- The hull lines, keels and rudders. The model floats on 15.3 m of waterline, against 14.31 m published; the physics
  uses the published length for hull speed.
- Size, number and place of the hull windows, and the shape of the coachroof.
- The way into the port aft cabin, from the cockpit through a hatch: carried over from the Cruising cat 51, not described anywhere found.
- Cabin furniture, joinery, deck hardware and colours: the Cruising cat 51's. The reviews' pale oak, dark oak sole
  and white worktops match them.

## Sailing

Areas, weight and tanks are published. Centre of gravity, windage and appendages are estimates. Against four speeds from
reviews (`TRIALS` in `src/sail/specs.js`) she is 1 inside the range and slower by 3 to 17% in the others, most with the
code 0. The reviews disagree with each other: 5.2 knots close-hauled in 10 to 12 knots, and "low 6s" in 10 to 14.

## Files

`lines.js` dimensions and hull lines · `hull.js` hulls, decks, sterns, trampolines · `exterior.js` coachroof, cockpit,
foredeck, rig · `flybridge.js` flybridge, bimini, stairs · `interior.js` saloon and hull rooms · `index.js` places and assembly

Shared from `../cruisingcat51/`: `fittings.js`, `finishes.js`, `soft.js`, `paint.js`. **Changing those changes both boats.**

## Checks

- All 15 places viewed at standing height; each stands on a floor with at least 1.95 m of headroom.
- `tests/clearance.js`: the sheets run clear. The mainsail touches the shroud at one sheeting angle and the trysail a spreader.
- Not checked: on a headset, in the Vision Pro app, or against photographs.

## Sources

The builder's web page, press file (2022) and standard specification (November 2023); reviews in Yachting World, Cruising
World and YACHT; Multihulls World's data sheet.
