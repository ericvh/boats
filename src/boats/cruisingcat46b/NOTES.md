# Cruising cat 46, B: sources, dimensions and known inaccuracies

**Version modelled:** the boat of 2024 on, **owner's version**, not the older boat of the
same length from another designer. "B" only tells her from the other 46 ft cruising catamaran here.

- Starboard hull: owner's cabin aft with its own stairs, berth fore and aft; bathroom with a separate shower amidships;
  double forward, berth athwartships and high under a sunbed, with a narrow head in the bow and stairs of its own.
- Port hull: double aft, its head outboard of the passage, washing machine, utility room forward.
- Bridgedeck, one level: U-shaped settee with a folding table to port, chart table ahead of it facing forward, galley to
  starboard and forward, a watertight door to the forward cockpit.
- Above: helm raised to starboard, lounge on the roof to port, reached by steps from the port side deck.

## Status

Checked on 23 December 2026 in a headless browser. **Not tried in a headset, nor in the native app.**

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: about 104,000 triangles, 30 materials |
| Places | All 16 looked from; about 30 further views, from outside, below and in every room. Pictures in `docs/cruisingcat46b/` |
| Walking | All 16 places can be reached on foot from the cockpit (steps up to 0.5 m) |
| Sheets and sails | `tests/clearance.js`: sheets and tack lines clear, but the Code 0's sheet touches the port steps when pinched in; cloth brushes spreaders and mast at a few extreme angles, as on the other boats. Boom stops at 66 degrees, set to 60 |
| Export for the native app | `tools/export.html` builds her; converting needs a Mac |

## Dimensions

### Published

| Item | Value | Source |
| --- | --- | --- |
| Hull length | 13.87 m | Yachting World (YACHT: 13.90) |
| Length overall, with bowsprit | 14.48 m | YACHT |
| Waterline | 13.42 m | Yachting World |
| Beam | 7.35 m | Yachting World |
| Draft | 1.65 m | YACHT (Yachting World: 1.59) |
| Mast height above water | 22.90 m | YACHT |
| Light displacement | 17,672 kg | Yachting World (YACHT: 17.2 t) |
| Bridgedeck clearance | 1.02 m (3 ft 4 in) | SAIL |
| Mainsail, genoa, Code 0, gennaker | 86.5, 57.9, 79.0, 198.1 m2 | YACHT (square-top mainsail 94.2 m2, not modelled) |
| Water, fuel | 700 l, 690 l | Yachting World |
| Engines | 2 x 45 hp | Yachting World |

### From words only

Which room lies where, the step along the hulls with one long window over it, stub keels, the mast far aft, genoa leads on
the roof, traveller at the after end, three winches by the helm, foot switches, four solar panels, sunbeds and lockers in the forward cockpit,
the bench across the stern, the steps to port. From the four above, Multihulls World, Cruising World and
Southern Trades.

### Estimated

**Every position and size within that outline**, all heights but the bridgedeck's and the mast's, the underwater shape
(drawn to float the published weight), all colours, and all furniture sizes. No plan or photograph could be opened when this was made; tracing one
is the first thing to do to improve her. Expect bulkheads and furniture to be out by some tens of centimetres.

## Sailing

| Test | Published | Model |
| --- | --- | --- |
| 11.5 kn, 90 degrees, Code 0 (Multihulls World) | about 7.8 kn | 7.9 |
| 14 kn, Code 0, angle assumed 90 (Multihulls World) | about 8.5 kn | 8.6 |
| 20 to 25 kn, about 55 degrees (YACHT) | over 8 kn | 8.8 |
| 14 kn, beam reach, sail not stated (SAIL) | low 7s | 8.3 on the genoa |

The hull rooms' building blocks and most finishes come from the Cruising cat 48 (`../cruisingcat48/`), whose folder is not changed.
