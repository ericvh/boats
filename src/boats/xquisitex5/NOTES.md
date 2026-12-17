# Xquisite X5 Plus

Owner's version: owner's suite in the starboard hull, two guest cabins to port, 3 cabins and 3 heads.
Loads at `?boat=xquisitex5`. About 133,000 triangles and 36 materials (53,000 and 39 before the detail pass of
December 2026).

The builder lists the X5 Plus as retired and offers it pre-owned only. Its successor, the X54′ E-PLUS, is a
separate model in `../xquisitex54/`.

## How far to trust it

| What | Basis | Likely error |
|---|---|---|
| Length, beam, mast height, bridgedeck clearance | Published by the builder | Exact |
| Position of bulkheads, stairs, berths, heads, galley, seating, deck edge | Traced from the builder's plan (73.6 px/m) | About ±5 cm |
| Deck, coachroof, hardtop and window heights | Traced from the builder's sail plan (33.45 px/m) | About ±8 cm |
| Headroom | Set to match the published averages | A few cm, room by room |
| Floor heights, hull shape below the deck, furniture heights, wall thicknesses | **Estimated** from photos and the figures above | Could be 10 cm or more |

Scale check: with the plan scaled on the 8.00 m beam, the hull reads 15.4 m against 15.44 m published.
With the side view scaled on the 24 m mast, the rails read about 0.72 m against 720 mm published.

## Dimensions used

Published (builder):

- Length overall 16.63 m, hull length 15.44 m, beam 8.00 m, draft 1.35 m, mast 24 m above the water, 16,500 kg
- Bridgedeck clearance 1.00 m (light craft), rail height 720 mm, wheel 800 mm
- Headroom averages 2.05 m in the galley, 75 mm more in the saloon, 2 m in the hull cabins
- 14 hull windows, 3 opening saloon hatches, 120 mm mattresses

Headroom measured in the model:

| Place | Headroom |
|---|---|
| Saloon / galley | 2.12 m / 2.10 m |
| Cockpit | 2.23 m |
| Owner's cabin / dressing / walk-in wardrobe / bath | 2.00 / 1.99 / 1.96 / 1.94 m |
| Port corridor / aft head / forward head / forward cabin | 1.99 / 1.99 / 1.96 / 1.94 m |

Mattresses in the model:

| Berth | Size | Note |
|---|---|---|
| Both aft cabins | 1.83 × 1.46 m | The plan shows the berth about 1.93 m long |
| Port forward | 2.03 m long, up to 1.43 m wide | Narrows towards the bow |

Sources disagree on one figure: SAIL gives a length of 53 ft, the builder 54′7″ (16.63 m). The builder's figure is used.

## Estimated, not published

- Cabin floor in the hulls, 0.25 m below the waterline (deckhead height less the published 2 m)
- Saloon, aft deck and cockpit floor, 1.20 m above the waterline, all on one level
- Hull cross-section, waterline width, the inner faces of the hulls, keels and rudders
- Berth height, counters, seats, tables, cupboards
- Saloon door height (top 1.92 m above the floor) and the slope of the saloon side walls
- Interior door openings: 0.60 m wide and about 1.85 m high in most places
- Patterns: wood grain, plank layout, quilting and the leaf print on two cushions are drawn to look similar
- Sizes and positions of the fittings added in December 2026 (taps, basins, mirror cabinets, steps, fans, vents,
  winches, clutches, furlers): by eye from the photos, not measured

## Colours

Measured from the builder's photos of *Aurelia*, a 2024 X5 Plus: the middle value of a patch of each surface,
corrected against a white surface in the same photo. Expect them to be close, not exact: the photos were taken with a
phone in mixed light, and where several photos of one surface disagreed, a value between them was used. The values are
at the top of `finishes.js`.

- Measured: oak veneer, cabin sole, synthetic teak and its caulking, cockpit table, galley worktops, saloon settee,
  dark trim above the windows, padding in the cabins, cockpit cushions, quilt, port pillows, plain scatter cushions
- By eye: helm canopy, davit arms, mast, boom, mirrors, brushed steel, hull windows
- Owner's pillows take the settee colour, and the seat in the owner's bath takes the table colour; both are close in
  the photos
- Hull, deck mouldings, ceilings and bathrooms are white because they are white on the boat
- *Aurelia* has turquoise arches. The X5 Plus beside her in the same photo has plain ones, so they are white here.
- Colours are specific to that boat. Another X5 Plus may have other fabrics.

`paint()` lifts dark colours and warms all of them slightly, because the viewer's tone curve and sky light would
otherwise make them darker and bluer than in the photos.

## Moved from the drawing

- The step from the aft deck up to the side deck is at 3.5 m from the stern; it traces at about 3.66 m.
- The aft berths run from 3.50 to 5.36 m; they trace at 3.42 to 5.35 m.

Both moves let the low ceiling over the pillows agree with photos, which show about 0.8 m of clearance.
The model therefore **understates** the aft berths by roughly 10 cm in length. Measure the real ones.

## Choices where sources differ

- The bimini over the helm follows the sail plan and the 2024 boat. The builder's renders show none.
- The solar panels on the coachroof follow the 2024 boat.

## Left out or simplified

- Doors are open doorways; none are drawn except the saloon's sliding door and window frame.
- Not modelled: dinghy, boarding gate, canvas enclosure, curtains, TV and its lift, washing machine
  (closed cupboard door only), world-map pattern on the escape hatch and table.
- Not modelled inside: engine rooms, forepeaks, technical spaces. Hatches over them are dark lids.
- Some cabinet corners are squarer than on the real boat. Doors and drawers are drawn shut.
- Not drawn in the heads: waste bin, soap and the like.
- Sails are furled; running rigging is mostly left out.

## Detail from photos (December 2026)

From the builder's photos of *Aurelia* (page below; numbers are those in the picture file names):

- Outside: helm console with screen, switch panels, throttles and electric winches with rope clutches and coloured
  lines; mainsail head, headboard and slides at the mast; in-boom furling boom; genoa and staysail furlers with drums;
  bow tripod, windlass and chain; window frames, vents, hatch hinges and latches, guard rails, step rails.
- Saloon, galley and nav station: fittings, blinds, step lights.
- Port heads (26): oak vanity with two doors and an open shelf, cream top, square white basin with a tall tap,
  mirror cabinet of three doors lit underneath, toilet with flush plate, towel rail, roll holder, vent, ribbed white
  floor, curved frosted shower screen, rain head and hand shower.
- Owner's bath (22): long white basin on a three-door vanity with a spout from the wall, mirror cabinet, toilet,
  teak-topped seat locker with a steel rail, shower door on hinges, floor hatch.
- Cabins (24, 27): quarter-round oak steps at both corners of each berth, two drawers in the berth front,
  rounded quilted mattress, socket and switch by the pillows, lip under the lockers, caged fans on the door trims.
- Ceilings: downlights, panel joints, air outlets, trimmed hatches with pleated blinds.
- Dressing room and wardrobe (19 to 21): settee cushions, drawers, books on a railed shelf, baskets, vents.

## Checks made

- Loads in a fresh browser tab with no console messages.
- All 16 places viewed from standing eye height.
- 900 sight lines from each of 12 spots in the hulls: none reach the sky or the outside of the hull
  except through glass. From 6 spots in the saloon and stairs, the only ones that do go out through the open saloon door.
- No interior surface lies outside the hull skin or below the bridgedeck.
- Floor sampled every 10 cm along 12 routes: cockpit, saloon, galley, every cabin and head, helm, both side
  decks, foredeck, both transoms. No holes; the highest step on them is 0.32 m. The step into the forward lounge is 0.35 m.
- Helm, side decks and stern steps swept with sight lines for gaps and for cabin parts showing on the outside: none.
- The `.glb` exporter runs on the model (5.4 MB).
- December 2026, after the detail pass: loads with no console messages; all 16 places and close views of every
  hull room checked; floor sampled along 7 routes through all hull cabins, heads and the owner's suite, no holes.
  The sight-line and `.glb` checks above were not repeated.
- **Not checked:** on a Vision Pro or Quest headset, or by someone who has been aboard.

## Files

`lines.js` dimensions and hull lines · `hull.js` hulls and decks · `exterior.js` coachroof, cockpit, deck gear ·
`helm.js` helm console, winches, canvas · `rigging.js` mast, boom, stays, furlers · `interior.js` saloon, galley, nav,
stairs · `cabins.js` hull cabins, heads, owner's suite · `parts.js` fittings (tube, soft mouldings, taps, toilets,
fans...) · `atlas.js` one texture for small prints and colours · `finishes.js` own materials · `util.js` curved panels ·
`index.js` places and assembly

`../xquisitex54/` builds on these modules and swaps in its own parts, so **a change here can change both boats**.

## For the shared viewer

The four points raised here earlier (sea inside the hulls, silent fallback to another boat, `holes` not mirrored,
the boat's label) have been dealt with in the shared files. This boat still uses its own `keepSeaOut()` in `index.js`
instead of the viewer's newer `dry` field; both do the same job.

## Sources

Builder:

- Specifications: https://x5.xquisiteyachts.com/technical-specs/ (also `/layouts/`, `/interior/`, `/exterior/`)
- Plan traced: https://x5.xquisiteyachts.com/wp-content/uploads/sites/3/2024/07/vertical_X5-3_cabin-version.png
- Side view traced: https://x5.xquisiteyachts.com/wp-content/uploads/sites/3/2024/04/X5_plus_sail_plan.png
- Renders: https://x5.xquisiteyachts.com/wp-content/uploads/sites/3/2022/02/X5plus_exterior_01.jpg (to `_08`) and `x5plus_interior_00.jpg` (to `_10`)
- Photos of a 2024 X5 Plus: https://xquisiteyachts.com/certified-pre-owned-2024-x5-plus-aurelia-for-sale/

Independent:

- https://sailmagazine.com/boats/boat-review-xquisite-x5-plus/
- https://www.cruisingworld.com/xquisite-x5/ (original X5)
- https://catamaranguru.com/yacht-sales/new-yachts/xquisite-yachts/x5-sail-catamaran/ (original X5, 1.5 m draft)

Compared but not used:

- X54′ E‑PLUS: https://xquisiteyachts.com/xquisite-yachts-x5-54-e-plus-sustainable-sailing-catamaran/
- https://www.multihulls-world.com/technical-specifications/xquisite-yachts/xquisite-x54-e-plus

No 360° or Matterport tour was found.
