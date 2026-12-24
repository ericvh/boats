# Cruising cat 46, B: sources, dimensions and known inaccuracies

**Version modelled:** the boat of 2024 on, **owner's version**, not the older boat of the
same length from another designer. "B" only tells her from the other 46 ft cruising catamaran here.

- Starboard hull: owner's cabin aft with its own stairs, berth fore and aft; bathroom with a separate shower amidships;
  double forward, berth athwartships and high under the foredeck, with a narrow head in the bow and stairs of its own.
- Port hull: double aft, its head outboard of the passage, washing machine, utility room forward.
- Bridgedeck, one level: L-shaped settee round a table to port, chart table ahead of it facing forward, galley to
  starboard and forward with the mast's post through the end of its counter, a watertight door to the forward cockpit.
- Above: helm raised to starboard, lounge on the roof to port, reached by steps from the port side deck.

## Status

Checked on 23 December 2026 in a headless browser. **Not tried in a headset, nor in the native app.**

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: about 107,000 triangles, 30 materials |
| Places | All 16 looked from; about 30 further views, from outside, below and in every room. Pictures in `docs/cruisingcat46b/` |
| Walking | All 16 places can be reached on foot from the cockpit (steps up to 0.5 m) |
| Sheets and sails | `tests/clearance.js`: sheets and tack lines clear, but the Code 0's sheet touches the rail of the port steps when pinched in; the trysail brushes the spreaders when far out, as on the other boats. Boom stops at 57 degrees, set to 55 |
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

### Traced

From the builder's three-cabin layout plan, scaled on the hull length (about 40 pixels to the metre, so good to about 5 cm):
bulkheads, stairs, berths, heads, galley, settee, chart table, both cockpits, the helm's steps, deck edges.

From the builder's side profile (about 10 cm): sheer, window strip, deckhouse, roof, keel, rudder, mast and its rake, boom,
forestay, chainplates. From the builder's photographs, by eye: what the furniture looks like, and the colours.

The plan, the profile and the photographs are the builder's and are not in this repository.

### Where she differs from what was traced

| Item | Traced | Model | Why |
| --- | --- | --- | --- |
| After bulkhead of the hull cabins | s 2.03 | s 2.20 | clears the transom steps |
| Roof ahead of the mast | slopes down to about 3.0 m at its forward edge | level, 3.5 m | the ceiling below it is one level |
| Bathroom to forward cabin, starboard | a door | closed | the passage is 0.5 m wide |

### Estimated

The underwater sections (drawn to float the published weight), the levels inside the hulls, all furniture heights, the
spreaders, and the lounge on the roof, which the plan does not show (Cruising World and photographs describe it).

## Sailing

| Test | Published | Model |
| --- | --- | --- |
| 11.5 kn, 90 degrees, Code 0 (Multihulls World) | about 7.8 kn | 7.9 |
| 14 kn, Code 0, angle assumed 90 (Multihulls World) | about 8.5 kn | 8.6 |
| 20 to 25 kn, about 55 degrees (YACHT) | over 8 kn | 8.8 |
| 14 kn, beam reach, sail not stated (SAIL) | low 7s | 8.3 on the genoa |

The keels' place in `src/sail/specs.js` is a third of the way aft of their raked leading edge, where such a fin lifts. The other
catamarans here have the middle of theirs; with that she carries two degrees of lee helm close-hauled, which no review mentions.

The hull rooms' building blocks and most finishes come from the Cruising cat 48 (`../cruisingcat48/`), whose folder is not changed.
