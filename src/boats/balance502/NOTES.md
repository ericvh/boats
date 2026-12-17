# Balance 502: sources, accuracy and omissions

Layout modelled: the three-cabin, two-head **owner's version**. The owner's suite fills the
starboard hull (berth forward, walk-in locker in the bow, desk and lockers amidships, WC,
vanity and shower aft). The port hull has a double forward, separate WC and shower rooms
amidships, and a double aft. The VersaHelm wheel is shown **raised**, at the upper helm.
Lowered, it would sit at about t 1.05, s 4.82, in front of the lower helm seat.

## What you can trust

| Part | Basis | Expected error |
|---|---|---|
| Length, beam, draft, air draft | Published | as published |
| Saloon and cockpit headroom (2.08 m) | Brochure says "6'10" of headroom" but not where; applied to the saloon | unknown elsewhere |
| Owner's shower headroom (1.96 m) | SAIL, 6'5" | as published |
| Bridgedeck clearance (0.88 m) | Published range 0.827-0.932 m | about 5 cm |
| Plan position of bulkheads, berths, counters, stairs, seats | Traced from the 502 general arrangement | about 3 cm |
| Deck hatches, winches, deck gear positions | Traced from the **482** deck plan, shifted 0.6 m | about 10 cm |
| Sheer, window band, cabin and hardtop heights | Read from the **482** side profile | about 10 cm |
| **Headroom in the hulls (1.89-1.96 m)** | **Estimated** from the two rows above | **could be 10 cm or more out** |
| Hull sections between deck edge and waterline | Estimated | shape only |
| Berth, counter, seat and step heights | Estimated from photos and normal practice | about 5-10 cm |

Anyone for whom hull headroom, berth length or step height matters should measure the real
boat. None of those figures is published.

## Sources

Builder:
- Model page: https://balancecatamarans.com/502-2/
- General arrangement, three cabins (traced): https://balancecatamarans.com/wp-content/uploads/2024/10/Balance-502-Illustarted-GA.png
- Same with storage volumes: https://balancecatamarans.com/wp-content/uploads/2024/12/Balance-502-Illustarted-GA-volume-scaled.jpg
- Four-cabin version (not modelled): https://balancecatamarans.com/wp-content/uploads/2026/09/Screenshot-2026-09-02-at-12.33.47-PM.png
- Deck plan, drawn for the 482 and reused on the 502 page: https://balancecatamarans.com/wp-content/uploads/2022/12/482-Deck-Plan-C-1.png
- Side profile, 482: https://balancecatamarans.com/wp-content/uploads/2022/10/Balance_482_Drawing.svg
- Brochure 2025 (6'10" headroom): https://www.balancecatamarans.fr/medias/files/b502-digital-brochure-2025.pdf
- Brochure 2026 (looked at in part only): https://balancecatamarans.com/wp-content/uploads/2026/08/B502-Online-Brochure.pdf
- Walkthrough: https://balancecatamarans.com/balance-502-walkthrough/
- Hull no. 1, Tiger Lily, photos: https://balancecatamarans.com/balance-502-tiger-lily-interior-video-photos/
- Factory article (recessed shower pan): https://balancecatamarans.com/inside-the-build-a-walk-through-the-cape-town-factory-with-the-new-464-and-502/

Designer: https://dutoityachtdesign.co.za/Projects/balance-502-sailing-catamaran/

Independent:
- https://sailmagazine.com/boats/best-boats/balance-502/
- https://www.multihulls-world.com/videos-catamaran-trimaran/balance-502-elegance-performance-and-environmental-responsibility
- https://sysyachtsales.com/yacht-search/2027/balance-502/10033721/

No 360-degree tour was found, so the interior was checked against still photos only.

## For anyone modelling another Balance

Which boat each published drawing really shows. File names and page titles are not a safe guide.

| File (under balancecatamarans.com/wp-content/uploads/) | Shows | Used here for |
|---|---|---|
| `2024/10/Balance-502-Illustarted-GA.png`, `2024/12/Balance-502-Illustarted-GA-volume-scaled.jpg` | 502, three cabins | all plan positions |
| `2026/09/Screenshot-2026-09-02-at-12.33.47-PM.png` | 502, four cabins | not used |
| `2022/12/482-Deck-Plan-C-1.png` | **482**, though the 502 page shows it | deck gear, shifted 0.6 m |
| `2022/12/482-Deck-Plan-LC-1.png` | 482 by its name | not used |
| `2022/10/Balance_482_Drawing.svg` | 482 side profile (vector) | all heights |

No side profile or section of the 502 itself was found. The brochures mix in older models and renders.

464 material seen while researching the 502. The links are on Balance's own site, most of them in the
factory article (see Builder above). They were **not opened or traced**, so what they show is only what the file names say:
- Likely drawings or renders: `2024/10/BC-Conf-02-Mod-01-464-Marketing-01-scaled.jpg`, the same with
  `-02-`, and `2025/01/464-salon-base.png`
- Carbon structure: `2024/10/Balance-464-Carbon-V3-1024x970.jpg` and
  `2024/10/Balance-464-Carbon-ISO-View-of-Internal-Structure-Looking-Aft-to-Port_-V2-1024x970.jpg`
- Factory photos: `2026/09/Balance-Catamarans-Cape-Town-Balance-464.png`, and the same name ending
  `-2`, `-3`, `-4`, `-6`, `-8`

Do not assume 502 figures carry over to the 464. The heights here come from the 482, and hull headroom
is an estimate even for the 502.

## Dimensions used

- LOA = LWL 15.25 m, beam 7.90 m, draft 1.16 m boards up / 2.27 m down, air draft 22.40 m.
- Plan scale 239.4 px/m; length (3648 px) and beam (1893 px) agree on it.
- The 482 is 14.7 m long. The extra length of the 502 is at the stern, so 482 positions move
  0.6 m forward; they then line up with the 502 arrangement.
- Vertical stack, metres above the waterline (`lines.js`): hull sole -0.12, shower pan -0.20,
  bridgedeck underside 0.88, saloon and cockpit sole 1.00, worktops 1.90, window sill 2.15,
  window top 2.86, foredeck 2.02, upper helm floor 2.00, hardtop 3.17 at its highest.

Figures on which the sources disagree:
- Displacement: 11,800-13,000 kg (model page), 12,800-14,000 kg (brochure, designer). `SPEC` uses 12,800.
- Mainsail 99 or 95.63 m²; jib 44 or 39.31 m².
- Draft, boards down: 2.27 m (builder), 7'7" = 2.31 m (SAIL).

## Departures from the drawings, made on purpose

- The knuckle where the hull side meets the bridgedeck is up to 4 cm inboard of the traced line
  beside the stairs, and the hull side above the waterline is drawn full, so that the stair
  treads shown on the plan fit inside the hull.
- The saloon table is sized from photos and is smaller than on the plan.
- The nav chair is tucked under its desk; the way to the owner's stairs runs behind it.
- The port aft berth is a double. The builder also offers it as twins.
- Mirrors are pale panels with soft diagonal bands of light (`X.mirror`). A true mirror material
  reflects the outdoor sky map, not the room, and looks like a hole in the wall.
- The window band along the hulls ends square; on the real boat the ends are slanted.
- The port aft berth is dressed as two singles with a walnut board between them, as photographed (no. 34).
- The forward berths have flat pillows behind the patterned ones. The pictures on the cabin walls are
  generic sunsets, hills, rocks and a tree drawn in `parts.js`, in the sizes and places of the photos,
  not copies of the real prints.

## Colours

Finishes follow hull no. 1, *Tiger Lily*. They are one owner's choices: another 502 may have other
upholstery, textiles and canvas. Source: the designer's gallery,
https://dutoityachtdesign.co.za/wp-content/uploads/2026/02/du-toit-yacht-design-balance-502-N.jpg
(N = 1 to 38). The builder's brochure mixes in older models and renders, so it was not measured.

The builder's own photo captions name the materials: walnut joinery, Italian oak floors, Sunbrella
cockpit cushions and Chilewich woven flooring in the cockpit.

Method: median colour of a patch of each surface, corrected against a white surface in the same
photo, then a value picked by eye within the spread. The spread is wide because most of the interior
was shot under warm LED light, so treat these as close, not as paint references. The values are at the
top of `mats.js`; every texture is drawn procedurally and no photograph is in the model.

| Surface | Photos | Corrected readings | Used |
|---|---|---|---|
| Walnut joinery | 3, 23, 24, 34, 37 | `#59270f` to `#c18a4d` | `#985f36` |
| Oak soles and steps | 3, 37 | `#a7804d` to `#dec69e` | `#caa173` |
| Saloon platform | 24, 38 | `#9b795b`, `#a56c3c` | `#96765a` |
| Saloon floor covering | 23, 24 | `#af8053`; 24 is washed out by the plinth lights | `#bb9e78` |
| Saloon upholstery | 24, 38 | `#d8cabc`, `#dbc2a9`, `#e3d1be` | `#d9c5ad` |
| Deck cushions | 20, 26 | `#929996` to `#b5c0c4` | `#a8a7a2` |
| Cockpit floor covering | 20, 26 | `#9ba09c`, `#beccd7` | `#aaa598` |
| Plain orange cushions | 24, 26, 38 | `#c43c01` to `#ff7701` | `#d2500f` |
| Sail bag, daggerboard covers, jib | 18 | `#d85b14` | `#d8600f` |
| Band round the forward berths | 3 | `#959e96` | `#929c99` |
| Trampoline | 19 | `#131b0e` | `#23282a` |

- By eye only, not measured: the orange waterline stripe (photo 1), most colours inside the patterned
  fabrics, the sand cushion and the baskets.
- The patterned textiles (`soft.js`) are generic stripes, checks and zigzags in similar colours, not
  copies of the real fabrics. Cushions and throws are placed about where the photos show them.
- Walls, ceilings, worktops, cockpit table and hull are white on the real boat and stay white here.
- The viewer's daylight is cooler than the photos and lights ceilings from below, so whites look
  slightly blue and ceilings slightly grey. That comes from the shared lighting, not from these values.

## Left out

Keels, rudders and the boards below the water; interior doors (openings left clear for walking);
screecher; washer/dryer; thermostats, towel rails and most small fittings in the heads; opening
ports in the bridgedeck front. Solar panels and the upper helm pod are placed from aerial photos.

## Detail pass

Added in two stages after the first build. Shapes and sizes of fittings are scaled from photos, about
+/- 5 cm, unless a drawing above gives them.

Outside and saloon (first stage): both helm positions and the swinging wheel arm (`helm.js`), mast,
boom, bag and rigging (`rig.js`), saloon, galley and nav station fittings (`saloon.js`), deck gear,
winches, clutches and coloured lines, cockpit furniture, grill, dinghy on the davits, hardtop edges,
lights and solar panels. Small shared shapes and the picture atlas are in `parts.js`.

Hull cabins and heads (second stage, `cabins.js` and `interior.js`): blind boxes over every hull
window; round downlights; pictures, vents, switch plates, reading lights and wall fans where the photos
show them; drawers and walnut bedside boxes in the forward cabins; the board between the aft twins and
louvred locker doors; floor-standing toilets, vanities with moulded basins and single-lever mixers in
all three heads, flush plates, shelves, glass shower door hinges and handle; floor hatch seams in the
passages and owner's dressing area. Also a darker console top and black strip along the after edge of
the helm opening, and a softer walnut figure.

Photos used (all checked to show a 502, hull no. 1 *Tiger Lily* or the review boat):
- Designer's gallery, https://dutoityachtdesign.co.za/Projects/balance-502-sailing-catamaran/ (files as
  under Colours): nos. 1, 3, 4, 6, 8-27, 29, 31-38.
- BoatMart review, https://www.boatmart.com/blog/2026/09/11/balance-502-review/: lower helm, helm dash,
  upper helm and winches, nav desk, mast winches, owner's head.
- Builder's walkthrough and launch photos (Sources above).

Estimated, not seen: the inside of the port shower room (no photo found), the exact pictures and
fabrics, the fan and reading-light shapes, the lowered wheel's exact stop.

Size: 115,546 triangles and 38 materials (first build 68,290 and 36; after the first stage 109,398 and 38).

## Checks

Detail pass, with the shot renderer rather than the viewer: builds with no errors or bad geometry; all
places and the before shots looked at again; 10 walking routes through every hull room and both helms
pass with no holes or steps over 0.36 m. New solids stay at least 0.3 m from every standing place.

First build, done in the viewer at http://localhost:8790/?boat=balance502, on desktop only:

- Loads with no console errors: about 68,000 triangles and 36 materials by the viewer's own
  count, after the colour pass.
- All 15 places stand on a floor at the intended height and were looked at from standing height.
- 14 walking routes, each tried in both directions with the viewer's own glide step, all pass with
  nothing in the way at 0.65, 1.2 or 1.6 m: cockpit to saloon, to both hulls and every cabin, head
  and shower, to both helm positions, along the side decks to the foredeck, trampoline and
  starboard bow, and down both transoms.
- Leak test: 1,500 rays in all directions from 17 spots inside. None reaches open air except
  through the open cockpit door and window. Four spots and two routes were repeated after the last
  small edits (helm cutout edge, lining overlap in the forward cabins); the rest were not.
- Headroom measured in the model: saloon and cockpit 2.08 m, nav station 2.02, owner's shower 1.96,
  hull cabins and passages 1.89-1.96.

Not checked: an actual headset (Vision Pro or Quest), comfort or frame rate in VR, the table-top
model, and the .glb export.

After the colour pass: no console errors; all 15 places still stand at the intended height; all
were looked at again (the transom steps from astern), and the rooms compared by eye with the gallery photos for colour
and soft furnishings, not measured for shape. The leak test was repeated from 7 places (1,200 rays
each) and the six in the hulls are clean. The throws leave 0.30 m either side of the middle of the
passage beside the forward berths. The 14 walking routes were then run again in both directions (28
runs, same route points and test): all arrive, with nothing in the way at 0.65, 1.2 or 1.6 m. An added
ray at 0.3 m met only stair risers (helm, owner's stairs, transoms). Two deliberate runs into walls were
both picked up, so the test does notice obstructions. It follows one line down the middle of each route
and does not test shoulder width. Two faults
found and fixed on the way: a slit under the cockpit daybed that showed the port aft cabin, and the
waterline stripe missing from the inner sides of the hulls.

## Suggestions for the shared viewer

Nothing here was changed; these are for whoever owns the shared files.

- `M.mirror` is fully metallic and picks up only the outdoor environment map, so mirrors in any
  cabin show a horizon. A rougher, less metallic version would suit every boat.
- Walking has no collision: only the floor is tested, so a visitor can glide through walls and
  furniture wherever there is floor on both sides.
- A place cannot set a starting look-down angle. Small rooms (heads, helm) would benefit from an
  optional `pitch` in `places`.
