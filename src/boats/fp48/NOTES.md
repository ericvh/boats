# Fountaine Pajot FP48: sources, dimensions and known inaccuracies

**Version modelled:** the current FP48 in the builder's **Full Maestro** layout, standard deck.

- Port hull: all the owner's. Cabin aft (berth athwartships), dressing room and desk amidships, bathroom
  forward, separate WC in the bow.
- Starboard hull: double cabin aft, two heads back to back amidships, double cabin forward. Forward of that
  cabin is a small space with a basin and toilet.
- Bridgedeck: galley to port, U-shaped sofa to starboard, cockpit on the same level.
- Above: raised helm to starboard, lounge deck on the hardtop. Forward: sunk lounging area and trampolines.

The builder's page shows no deck options for the FP48, so there was no deck version to choose.

## Status

Checked on 16 December 2026 in the viewer, in a desktop browser. **Not tried in a headset.**

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: about 95,000 triangles, 43 materials (slightly over the README's guideline of about 40) |
| Places | All 15 stood at and looked at. Six screenshots in `docs/fp48/` |
| Walking | 18 routes walked in both directions with the viewer's own movement code, none blocked |
| Walking into things | **Not stopped.** You can walk through the sofa, berths and the partitions inside a hull. Galley blocks, the fridge column, the hull sides and the deck edge do stop you, because the floor ends there |
| Interior parts outside the hull | None: every interior triangle tested against the hull surface, plus 45 outside views |
| Gaps to the outside, hull rooms | None found, looking six ways from 19 points. What shows is the view up the stairs and through windows |
| Cockpit and deck parts showing in the cabins | None found, except through windows and up the stairs. The bridgedeck was checked by eye only |
| Colours | On-screen oak and rust cushion compared with the photo measurements; other surfaces judged by eye |

## Dimensions

### Published

| Item | Value | Source |
| --- | --- | --- |
| Hull length | 14.43 m | builder |
| Length overall, with bowsprit | 14.93 m | YACHT |
| Beam | 7.90 m | builder |
| Draft | 1.64 m | builder |
| Mast height above water | 22.35 m | YACHT |
| Light displacement | 16.7 t | builder (YACHT gives 18.4 t) |
| Sliding door | 3 m wide | builder |

Not used in the model: mainsail 85 m², genoa 49 m², 2 x 45 hp, water 2 x 350 l, fuel 2 x 450 l,
solar 2300 W, and the builder's areas (cockpit 21 m², lounge deck 14.5 m², forward cockpit 11.2 m²).

### Traced, about ±5 cm

Positions and widths of bulkheads, berths, furniture, stairs, doors, decks, hatches, cockpit, helm, lounge
deck and foredeck, from the builder's three plans. Each plan was scaled on the published 14.43 m. The plans
agree with that length to within 0.5%.

### From the side profile, about ±10 cm

Deck line, coachroof, hardtop, window band, mast, boom. Check: the profile's waterline is 1.64 m above the
keel, the same as the published draft.

### From the designer's 360-degree tour, about ±5 cm

Saloon ceiling, window sill and head, counter, sofa, table and locker heights, and the galley arrangement.

### Estimated: no published figure found

| Item | Value used | Why it matters |
| --- | --- | --- |
| **Headroom in the hulls** | 1.89 to 1.98 m in the cabins, 1.94 to 1.98 m in the heads, 1.87 m where the galley and sofa are overhead | Follows from the cabin floor, set 5 cm below the waterline. **Measure this on the real boat** |
| **Headroom in the saloon** | 2.03 to 2.08 m; 1.86 m under the door frame | Solved from the tour, not published |
| Headroom in the cockpit | about 2.2 m, 2.0 m beneath the sunk floor of the lounge deck | Scaled from the profile |
| **Bridgedeck clearance** | 0.80 m | Not published |
| Space over the pillows, both aft berths | about 0.6 m for the first 0.75 m of the berth | The plans show the berth heads running in under the cockpit seats; the height is estimated |
| Berth heights | mattress top 0.80 m above the cabin floor | |
| Hull shape below the deck edge | about 18 t of water displaced | Made wide enough for the traced cabin floors |
| Foredeck seating depth | floor about 0.3 m below the deck | |
| Position of each cabin window in the dark band | | Outside, only the dark band can be seen |
| Tender platform height, helm seat moulding, bimini shape | | Judged from photos |

Berths as traced: owner 1.65 x 2.10 m, starboard aft 1.63 x 2.06 m, starboard forward 1.51 x 2.00 m.
All three have cut corners at the foot.

## Finishes

`finishes.js` holds the colours. Each is the median of a patch in one of the builder's photos, corrected for
light against a white surface in the same picture. Textures are drawn in code; no photo is used.

- Light oak joinery. YACHT says it is laminate, not veneer.
- Near-black brown cabin and saloon floors, taupe-grey sofa, beige-grey headboards, white counters.
- Silvery teak in the cockpit and on the steps, warm grey outdoor cushions, varnished tables.
- Beige ceiling panels, cream bimini and boom cover, beige curtains.
- Cushions in sage, cream, tan and rust; throws in rust (owner) and navy (guests), as in the photos.

Differences from the photos: hull walls look slightly cool, because the viewer lights them with the blue sky.
Ceilings have a little self-light to make up for missing bounced light.

## Left out or simplified

- Keels, rudders, propellers, engine rooms. The hulls stop at the canoe body.
- The stepped chine that widens the hulls forward. They are smooth here.
- The owner's private steps to the cockpit are shown, but the hatch is shut and they cannot be walked.
- Cabin doors: open doorways, no door leaves. The saloon door stands open.
- Sails are stowed. No second headstay. Running rigging is only hinted at.
- The bow space beyond the starboard forward cabin stops at s 12.2.
- Switches, sockets, handles, most deck fittings, and the contents of lockers.
- The heads' mirrors are blurred: the viewer can only reflect the sky, which looked like a window.

## Could not be verified

- Headroom, bridgedeck clearance and berth heights (see above).
- The tour's plan matches the FP48, but some of its scene labels say "FP44". It may predate production.
- Multihulls World's review is behind a paywall.

## Suggestions for the shared viewer

Nothing outside this folder and `docs/fp48/` was changed.

- Walking does not stop at furniture or partitions. Either the viewer could test for them, or the README could ask
  boats to mark only open floor as walkable, as the Windelo 54 appears to do.
- Light inside the hulls is too blue. A warmer fill light for interiors would help every boat.
- The checks used here found faults that looking did not. They could become a shared tool: interior triangles
  against the hull surface, and cockpit materials visible from cabins.

## Sources

- Builder: <https://www.catamarans-fountaine-pajot.com/en/sailing-catamarans/catamaran-fp48/>
- YACHT, first review: <https://www.yacht.de/en/yachts/catamarans/fountaine-pajot-fp48-review-a-tried-and-tested-design-in-a-well-executed-new-version/>
- YACHT, second review: <https://www.yacht.de/en/yachts/catamarans/fp48-review-the-new-fountaine-pajot-makes-a-grand-impression-both-on-and-below-deck/>
- Designer's tour (Berret-Racoupeau): <https://www.berret-racoupeau.fr/FP_48/VR.htm>
- Multihulls World (paywalled, not used): <https://www.multihulls-world.com/review/catamaran/fp48-more-comfort-and-very-discretely>
- Plans, under `https://www.catamarans-fountaine-pajot.com/wp-content/uploads/sites/3/`:
  - hulls: `2025/07/FP48-FULL-MAESTRO-RESIZED.png`
  - saloon and cockpit: `2025/07/FP48-VUE-SALON-1.png`
  - lounge deck and foredeck: `2025/07/FP48-FlY-resized.png`
  - side profile: `2025/09/FP48-final-3-e1781187659897.png`
- Photos, same site, for colours only: `2025/09/Fountaine-pajot-FP-48-sailing-catamaran-photo-interior-19` to `-35.jpg`,
  and the `photo-exterior` and `design` series

Plans and photos were viewed for reference. None of them is in this repo.
