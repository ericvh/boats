# Dufour 54: notes

Felci Yacht Design (interior by Luca Ardizio), Dufour Yachts' flagship, unveiled in 2025.

## Version modelled

- Deep (2.40 m) iron keel with a bulb, single spade rudder, twin wheels.
- Standard rig with the **self-tacking jib** (56 m²). The larger 107% genoa is an option and is
  not modelled. The furling mast option is not modelled either (the main is a slab-reefed main in
  a lazy bag).
- **Three cabins, owner's version**: owner's suite forward with the forward-facing island bed
  (the first of the two forecabin options), its WC and basin to port and shower to starboard
  either side of the way in; **L galley** forward to starboard; saloon
  table and U settee to starboard with a sofa to port; second head to starboard aft of the
  saloon; two double aft cabins. The athwartships "peninsula" master bed is the other forecabin
  option, not modelled.
- **Hardtop with solar panels, built in** (YACHT describes the optional arch carrying a large,
  well-supported hardtop with solar on top): shaped as in Dufour's photos of the 54 - narrow aft
  (2.28 m) over the helm stations, stepping out ahead of the wheels to 3.72 m over the cockpit,
  the front corners cut back at a slant to a 2.0 m front edge; 5.18 m long (s 0.32 to 5.5 m), its
  underside 1.97 m over the cockpit sole. Solar panels over nearly all of it, two skylights over
  the wheels, the traveller on top. Aft it stands on a stainless frame on the helm benches that
  rises into a grab rail over the after edge (the photo from astern), in the middle on tapered
  white composite legs on the coamings (the side photo), and forward on a white composite fairing
  each side, raked forward from under the slanted front corners (s about 4.95 m) down onto the
  windscreen's side rail (s 5.8 m), with a black frame post under it in the plane of the side glass
  to the coachroof (the side header photo; est ±15 cm). With the windscreen hidden the post stays.
  Sources: https://www.dufour-yachts.com/en/sailboats/dufour-54/ (header, astern and from-above photos;
  for the windscreen and fairings .../wp-content/uploads/sites/4/2025/10/Header-Desktop-Dufour-54-1.jpg,
  .../2025/10/Dufour-54-Sailboat-Exterior-04.jpg and -05.jpg).
- **Windscreen: an option, on by default** (in every Dufour photo of the 54), in place of the
  canvas sprayhood modelled before: tinted glass in a black frame across the front of the cockpit,
  as on the 48 but taller and squarer in front, with a diagonal brace in each side. Its sides start
  on the coamings just ahead of the composite legs (s 3.0 m, |t| 1.86) and rise in a straight line
  to the top bar at s 5.95 m, 0.64 m over the coachroof on the centreline (about 0.4 m under the
  hardtop's front edge, which stops 0.45 m aft of it); the raked front comes down to the roof at
  s 6.36-6.48 m, ahead of the closed hatch; 3.4 m wide. Measured off the side header (crop x
  830-1660, y 520-1000), the photo from the cockpit (Exterior-04) and the one from above
  (Exterior-05), est ±15 cm. *Windscreen* toggle.
- Bathing platform folded down, with a swim ladder.

## Published numbers used

| | value | source |
|---|---|---|
| LOA | 16.84 m | builder, YACHT, Yachting World |
| Hull length | 15.90 m | YACHT, Yachting World |
| LWL | 14.85 m | YACHT, Yachting World |
| Beam | 5.25 m | builder, YACHT, Yachting World |
| Draft | 2.40 m (short keel 2.00 m) | builder, YACHT, Yachting World |
| Displacement | 16.6 t | YACHT (another listing gives 16.95 t) |
| Ballast | 4,900 kg | YACHT, Yachting World |
| Mast height above water | 24.0 m | YACHT |
| Mainsail | 77 m² | YACHT |
| Self-tacking jib | 56 m² | YACHT |
| Engine | 80 hp Yanmar (110 hp option) | YACHT, builder |
| Sailing | up to 6.8 kn at about 45° true in 8–10 kn (test boat: short keel, furling main, optional genoa) | YACHT test (used in `TRIALS`) |

Sources:
- YACHT, "Dufour 54 review": https://www.yacht.de/en/yachts/cruising-yachts/dufour-54-review-a-comfort-package-with-surprisingly-good-performance/
- Yachting World, "Dufour 54 first look": https://www.yachtingworld.com/yachts-and-gear/dufour-54-first-look-trademark-dufour-features-with-innovative-cabin-options-159706
- Dufour Yachts, Dufour 54 page: https://dufour-yachts.com/en/luxury-yachts/dufour-54

## Traced, estimated, left out

No builder plans were traced. The model is the Dufour 48's, built by the same code
(`../dufour48/assemble.js`) from this boat's own `lines.js`: published dimensions, the rest
**estimated**.

- **Hull lines**: the Dufour 48's shape stretched to the 54's hull length, beam and freeboard,
  with the section exponents kept; it floats on its marks at the published displacement (depth
  scale 0.98 in the physics).
- **Vertical stack**: saloon sole 0.30 m under the waterline, about 2.05 m headroom (estimated).
- **Stations**: estimated, scaled from the 48 and fitted to the 54's length and beam.
- **Rig**: P, E, I, J are not published. The mast is placed so that the self-tacking jib's
  triangle carries about the published area; P and E are set for the published main with a
  square-topped roach, inside the published 24 m air draft.
- **Keel position**: about 1.1 m aft of the mast, set so that the simulator's boat carries a
  little weather helm close-hauled.
- `kg`, windage and the gennaker (170 m²) are estimates.
- **Rig change for the hardtop**: the gooseneck is raised 0.3 m (3.1 to 3.4 m above the
  waterline, here and in the simulator's `specs.js`), leaving about 0.3 m over the panels; P
  becomes about 19.0 m (from 19.3), the main keeps its published 77 m².
- **Windage** in the simulator rises from 11 / 31 m² at 1.6 m to 12.4 / 32.5 m² at 1.7 m for the
  hardtop (about 1.4 m² head-on and 1.5 m² abeam at about 2.7 m). The windscreen (about 2.0 m² head-on and 0.6 m² abeam at about 2.1 m) is counted.
- Detail (hull windows and chine, deck hardware, the self-tacking jib track on the coachroof,
  cabinetry, galley, heads, soft furnishings, blinds, open doors): the Dufour 48's, from the same
  builders; see its NOTES. About 71k triangles, 38 materials.
- Left out: the outdoor galley and barbecue at the transom, the targa arch as a separate
  structure (the hardtop has legs instead), the peninsula-bed forecabin option.

Source for the hardtop: YACHT, "Dufour 54: plenty of volume":
https://www.yacht.de/en/yachts/cruising-yachts/dufour-54-plenty-of-volume-a-substantial-boat-and-plenty-of-variety/

## Stern, helm consoles, windscreen-to-hardtop (Dec 2026, from Dufour's photos)
- Stern (IMG-1-Dufour-54.jpg from astern; Dufour-48-Sailboat-Exterior-05.jpg): a raised lounge block with a cushion
  across the middle of the stern (|t| < COCKPIT.walk[0] = 1.0; the hardtop's aft frame stands on its corners), and a
  walk-through each side under the wheel (COCKPIT.walk: 48 1.0–1.62, 54 1.0–1.76, est) down to the platform: a step
  outside the transom and one just inside it, three equal risers from the platform to the sole. Grab handles either
  side of each walk-through; shower and stern light on the block's after face. Previously one central walk-through.
- Helm consoles: each wheel on a raked black pedestal under a wide moulded console (white on the 54, black on the
  48 – COCKPIT.console) with its top sloped toward the helmsman holding the display, a hood forward, throttle on the
  starboard console's outboard side. Sizes est (console about 0.54 m wide).
- 54 only (Header-Desktop-Dufour-54-1.jpg): windscreen taller (h 0.64 → 0.8, h0 0.14 → 0.24) so its arched top
  bar stands about two-thirds of the way to the hardtop; the front struts now run from the roof's front corners down
  and forward onto the top bar (the black post under them dropped); the mid blades are wider (0.42 m) and near upright.

## Interior finishes (Dec 2026)
- Shares the 48's new finishes (see ../dufour48/NOTES.md): smoked-oak sole, pale oak, white deckhead, grey worktops and
  upholstery. Ladder position unchanged. Headroom unchanged (no published figure found, YACHT's test gives none).
- Second pass (Dec 2026): Dufour-54-Sailboat-Interior-01..13.jpg, D54-Classic-Master-scaled.png (galley to port, as
  modelled), IMG-1-Dufour-54.jpg: the swim ladder is at the starboard end of the platform, so the 54 now has
  `LADDER = { edge: 0.3 }` like the 48. Aft soles lowered 8 cm (aft cabins ~2.0 m at the doors, scaled from YACHT's 48
  figures; no 54 figures published). Shares the 48's furniture changes (overhead lockers, sideboard, pouffes,
  compression post, LED panels, window surrounds). Owner's bed 0.58 m over its sole.

## Photo pass on the 54's interior (Dec 2026, third pass)
Sources: Dufour-54-Sailboat-Interior-01..13.jpg (full size) and D54-Classic-Master-scaled.png, under
https://www.dufour-yachts.com/wp-content/uploads/sites/4/2025/10/. Unlike the 48, the 54's saloon is laid out
differently, so it gets its own `SALOON` block in lines.js (the 48 keeps its long galley):
- 01 (looking aft from the galley) and the plan: no compression post in the saloon (`post: false`); a port room (storage or
  office) opposite the second head; a light grey-beige oak sole (`MAT.sole`). Place: "Saloon, looking aft (photo 01)".
- 02, 03 (starboard): U settee with returns at both ends, a square pale-oak table with a centre seam on a chrome pedestal,
  a pouffe, LED under the plinth, white overhead lockers with a lit niche over hull windows; taupe upholstery and a warm
  grey-beige lining (`MAT.cushion`, `MAT.hullLiner`). Place: "Saloon settee (photo 03)".
- 04, 05 (port): a long sofa along the hull, a chart counter with the switch panel and VHF on the port room's forward wall,
  a sideboard at worktop height forward of the sofa, a desk and stool in the port room. Places: "Port sofa", "Port room".
- 06, 07, 08 (galley): an L galley forward to starboard: a run along the hull with the hob and oven, a peninsula across
  its after end with the double sink, white overhead lockers. Place: "Galley (photo 08)".
- 09, 10, 11 (owner's cabin): those photos show the athwartships "peninsula" bed option with a vanity and round mirror;
  the model keeps the Classic Master plan's forward-facing island bed. Headroom: owner's sole lowered 8 cm (-0.08 ->
  -0.16), 1.87 -> 1.95 m at the way in. The WC now moves inboard as far as the hull needs and stands on a 1-2 cm plinth,
  the cistern narrows, and the shower tray follows the hull at its foot, so nothing pokes through the hull.
- 12 (aft cabin), 13 (head): finishes already match closely enough (oak, white solid-surface basin, mirror over it).
- Bug fixed for both Dufours (hull.js): each band of the hull skin above the antifouling joined port to starboard
  across the boat, which drew a sheet across the saloon at sheer - 0.12 m. On the 54 that sheet sat just above eye level.
  Now only the band that reaches the keel joins the two sides.
- The vertex check (every interior vertex inside the hull skin) passes clean on both boats. That needed: galley and
  sideboard fronts and the chart door starting where the hull leaves room, settee returns clamped to the hull, the
  aft berth mattresses measured at their foot, and on the 48 its sideboard drawers and the L settee's foot cushion.
- Doubts: everything is placed off the plan, ±15 cm. The ensuite still has the 48's sides (shower to port, WC to
  starboard), but the plan puts the WC to port and the shower to starboard. The aft-cabin places look aft at the
  trunk's lined face, because the berth lies under the cockpit, below eye level. The photo boat's owner's cabin is the
  other bed option.
- Ensuite sides swapped (Dec 2026): `ENSUITE = { mirror: true }`. The WC, basin unit and mirror are now to port and the
  shower to starboard, as in D54-Classic-Master-scaled.png. The doors, glass screen and lights are mirrored with them.
  furnish.js builds the ensuite as the 48 has it and then mirrors that geometry across the centreline. The hull is
  symmetric, so the vertex hull check still passes clean on both boats. The ensuite place now looks to port, at the
  WC and basin. The 48 is unchanged.

## Saloon rebuilt on straight linings (Dec 2026, fourth pass)
- Photos 01, 02, 03, 05, 07: the real saloon has upright linings inside the hull, from the seat backs up to the lockers,
  with window openings in them. furnish.js now builds those (`lining`, `lockers`, `kick`; numbers in `SALOON`), so the
  curved hull no longer cuts into the furniture. Two windows a side are openings in front of the one long hull window.
- The starboard settee started at s 7.55, inside the second head (its bulkhead is at 7.85): it now starts at 7.87.
- Seats and backs are one straight line each, in full-depth cushions; sofa, sideboard and galley fronts moved inboard.
- Windows and hatches seen from below show daylight (`C.day`; the simulator dims it at night, src/sail/lights.js).
- Foredeck hatch: the windlass stood on it. The hatch is now 0.68 x 0.52 m at s 14.1 on the deck's slope, and is drawn from
  below too; the windlass is in the anchor locker's lid (both Dufours).
- `HARDTOP.front` is 'tubes', as on the 48 (asked for by the user), in place of the white composite struts.
- In the simulator (Kit.split) the bathing platform is folded up with its ladder and lower steps stowed (both Dufours).

## Companionway moved aft to the plan (Dec 2026)
- Off D54-Classic-Master-scaled.png (15.9 m of hull over 643 px): the stairs run from s 4.3 to 5.35; they stood 0.8 m
  further forward. `S.trunkAft` 5.1 -> 4.3, with the cockpit benches and table, aft cabins, second head and port room.
  The hardtop and windscreen agree with the aerial photo (Dufour-54-Sailboat-Exterior-05.jpg) and did not move.
- The saloon is 1 m longer: settee 2.3 m (2.4 on the plan), galley 1.8 m (2.1), second head 1.35 m (1.4), sofa 1.9 m.
- The aft cabins reach s 1.75 (1.56 on the plan). There the hull is shallower than the aft sole, so the cabins' walls and
  sole stop at the hull under the berths.

## Head and port room beside the stairs (Dec 2026)
- Off D54-Classic-Master-scaled.png (137 px/m; s 0 at y 2356) and photo 01: an open portal from the saloon either side of the
  stairs into a small lobby, the aft cabin's door at its after end, and outboard of it the second head (starboard, s 4.34-5.6)
  and the port room (s 4.34-6.25), inboard wall at |t| 1.16. `LOBBY` in lines.js; interior.js and furnish.js build it.
  The aft cabins now reach in to |t| 0.48, so their berths are wider. The chart cabinet stands against the port room.
- Settee s 5.62-8.03 and peninsula s 8.05-8.65, both as drawn (within 10 cm).
- Doubts:
  - The aft cabins' doors are at s 4.92, about 0.4 m forward of the plan: the cockpit sole is overhead aft of s 4.3. In
    Exterior-04 the real cockpit's benches turn inboard beside the companionway, which gives the headroom there; not modelled.
  - The settee's after return stops at t 0.85 (0.55 on the plan) to leave the way into the lobby clear.
  - Only one window opens through the settee's lining: the hull window starts at s 7.2.

## Main bulkhead moved aft to the plan (Dec 2026)
- Off D54-Classic-Master-scaled.png (137 px/m; s 0 at y 2356). The bulkhead is stepped, `FORWARD` in lines.js: its middle part,
  with the door to port of the centreline, at s 9.55 (was 11.05); to port the WC reaches aft to s 8.96 beside the saloon; to
  starboard the galley reaches forward to s 10.08, where the shower (s 10.08-11.0) stands against it.
- Saloon: galley s 8.05-10.07, sofa 6.27-7.55, sideboard 7.57-8.25, cabinet 8.25-8.95, all within about 10 cm of the plan.
- Owner's cabin: bed s 11.5-13.66 narrowing to its foot, forward bulkhead 13.78 (was 14.65: the sail locker or skipper's cabin is
  forward of it, with the foredeck hatch), a cupboard by the door, wardrobe and vanity to port, locker and seat to starboard,
  cabinets up to the bed's sides. `ENSUITE.mirror` is gone: the 54's WC and shower are now built on their own (furnish.js, `forward`).
- Doubts:
  - The plan's slanted walls are drawn square.
  - The plan shows a square fitting on the centreline just aft of the bulkhead (s 9.35), perhaps the mast's post; the mast is at
    s 9.9 in the model, forward of the bulkhead, with no post. Moving it would change the rig and the simulator.
  - Inside heights, locker fronts and the port WC's window are estimates: no photos of the Classic Master cabin.
