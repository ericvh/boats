# Windelo 54: sources, dimensions and known inaccuracies

**Layout modelled:** the builder's current *Yachting* version with the **L-shaped galley**
and the **owner's hull to port** (three cabins, two toilets, two showers):

- Port hull: owner's cabin aft (berth athwartships), office and dressing amidships, bathroom forward.
- Starboard hull: guest cabin aft, laundry, separate WC, shower room, guest cabin forward.
- Bridgedeck: aft cockpit, dining table with an L-shaped settee to starboard, bench, pilot berth and
  chart table to port, L-shaped galley against the forward bulkhead, and the enclosed forward
  cockpit with both wheels and the winches, all on one level.

The builder draws three saloon plans with this galley. This is the third: small dining table, and no
table in the aft cockpit. The others add a cockpit table or have a longer dining table.

### What the L-shaped galley changes

An earlier version of this model had the U-shaped galley. The builder pairs each galley with its own
hull plan, so more than the galley moved:

- The **starboard stairs are 0.96 m further aft**, between the galley and a cabinet with drawers.
- The **table and settee moved to starboard**. To port there is now a straight bench.
- The **cockpit door that stands open moved to port of centre**, in line with the new gangway.
- In the **starboard after cabin** the berth now lies athwartships. Its head is in a low niche under the
  dining settee: about 0.44 m clear above the mattress for the first 0.45 m, then about 0.9 m.
- The starboard bulkhead lost its window. Wall cupboards and a splashback are there instead.

The owner's hull, the rest of the starboard hull, the forward cockpit and the decks did not change.

## Status

Checked on 16 December 2026 in the viewer, in a desktop browser. **Not tried in a headset.**

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: about 69,000 triangles, 38 materials |
| Places | The places the new galley changed were stood at and looked at again; the rest were looked at before the change. Nine screenshots in `docs/windelo54/` |
| Walking | Seven routes walked with the viewer's own movement code after the change: cockpit to galley, owner's cabin and wheel, galley to both guest cabins and the guest WC, and back out. All other places are still reachable by the viewer's step rule (offline check) |
| Walls | Six attempts to walk through the table, galley, bench, closed door, laundry and berth were all stopped |
| Holes and outside surfaces showing indoors | None left in the hulls, looking five ways at two heights from 94 points (offline renderer). What still shows is the view up the stairs and out of the open doors. The bridgedeck was checked by eye from nine spots |
| Interior parts inside the hull skin | Nothing outside it |
| Colours against the builder's photos | Measured on the main surfaces; see Finishes |

The cabin floors are level with the sea, so `build()` returns `dry` outlines. Without them the
waves show as a blue floor in the hulls.

## Dimensions

### Published

| Item | Value | Source |
| --- | --- | --- |
| Length overall | 16.24 m | builder (katamarans.com gives 16.46 m) |
| Beam | 7.98 m | builder |
| Draft, boards up / down | 1.05 / 2.35 m | builder |
| Light displacement | 12.8 t | builder (sailwiki gives 13.0 t) |
| Bridgedeck clearance | 0.90 m | katamarans.com only |
| Owner's berth width | 1.60 m | katamarans.com; matches the plan |
| Pilot berth | 1.15 x 2.00 m | katamarans.com; matches the plan |

Sources also disagree on sail areas and fuel (500 or 550 l). The model uses neither.

### Traced from the builder's drawings

- **Plan positions, about ±3 cm.** The bridgedeck plan measures 67.17 px/m on the beam and
  67.15 px/m on the length, so it is drawn true to scale. Walls, furniture, wheels, steps, mast,
  daggerboards, trampolines and deck edge come from it.
- **Hull plans, about ±3 cm along the boat, ±5 cm across.** Scaled on the length (74.75 px/m). The
  two hulls are drawn closer together than they are, so each was placed using the companionway
  and the berth width, which agree with the bridgedeck plan.
- **Heights, about ±8 cm.** From the small side view in the brochure (about 16 px/m): sheer, roof,
  window foot and head, mast, boom, forestay, rudders, hull windows.

### Estimated (no published figure found)

- **All headrooms.** Modelled: saloon about 2.15 to 2.19 m, at the wheels about 2.0 m, aft cabins
  1.90 m, hulls amidships 2.0 m, forward cabin and bathroom 2.1 m. Do not rely on these.
- Cockpit and saloon floor 1.17 m above the water; cabin floors at the waterline.
- **Underwater and topside hull shape.** A fair shape through the traced deck edge, keel line and
  cabin floor width. No lines plan is published.
- Air draft 23.9 m, scaled from the side view.
- Berth platform heights, counter and seat heights, cupboard fronts, taps and lights.
- **Heights in the galley** and the headroom in the starboard berth's niche. The plans give positions only.
  The raised bar is level with the window sill and the wall cupboards start at 1.69 m above the floor,
  both judged by eye from one photo.
- Height of the laundry unit by the starboard stairs (drawn plain white on the plan).
- Deck hatch positions, rigging details, size of the aft cabin windows.
- Stair risers (four of 29 cm, from the estimated floor heights).

## Finishes

The model wears the builder's **"Blue Wave"** Yachting scheme. The builder's photos of it show the
U-shaped galley, so **on the L-shaped galley these colours are carried over, not matched to a photo**. The same brochure offers two others, "Nordic Zen" and
"Dolce Vela". It calls its material boards non-contractual, so a real boat may differ.

Colours were measured on the photos and on the brochure's material board (page 44), then compared
with the same surfaces in the viewer. All textures are generated; nothing is copied from a photo.

| Surface | Photo (sRGB) | Model in the viewer |
| --- | --- | --- |
| Walnut table and galley | 96-149, 67-107, 57-101 | 110-116, 80-87, 60-72 |
| Pale plank floor | 147-175, 128-158, 119-144 | 172, 162, 152 |
| Galley fronts, petrol blue | 34-44, 67-81, 81-99 | 34, 63, 81 |
| Forward cockpit cushions, blue | 57-77, 114-137, 137-163 | 59, 106, 139 |
| Saloon walls | 216, 210, 207 | 201, 200, 196 |
| Ceiling | 203-235, 199-225, 196-226 | 201, 200, 196 |
| Cream upholstery | 213-227, 208-216, 206-215 | 190, 187, 180 (darker than the photo) |

Photos depend on their lighting, so treat these as a close match, not a paint code.

- **Matched to photos:** saloon, chart table, forward cockpit, owner's cabin and bathroom, guest cabins,
  deck panels, dark trampolines.
- **Form from a photo, colours carried over:** the galley. A photo of *Apollo*, a Windelo 54 with this
  galley, shows the raised bar on thin posts, wall cupboards, shelves, the fridge facing the stairs and
  the drawer cabinet. That boat is white with charcoal cupboards; the model uses Blue Wave walnut,
  petrol blue and quartz in the same places.
- **Estimated, no photo found:** finishes of the office, laundry, guest WC, guest shower, passages and
  stairs, and which parts of the galley are walnut or petrol. They continue the same materials. Grain, weave and plank sizes are also estimated.
- The walls, ceilings, showers and worktops are white or off-white on the real boat too.
- Indoor materials give off a little light of their own colour. The viewer lights closed rooms with
  open sky, which otherwise turns white walls blue and ceilings dark.

## Known inaccuracies and what was left out

- Cabin doors are left out: every doorway stands open. The saloon doors, the bulkhead door, one
  roof panel and one windscreen pane are fixed open so the routes can be walked.
- The way from the forward cockpit to the foredeck (steps through the winch console, then the open
  roof and windscreen) follows photos and the brochure text. The step sizes are estimated.
- The settee back by the cockpit doors is upright. The plan shows the doors fully open and the back
  folded flat over the track, so the seat can be used from both sides.
- The raised bar runs to the after end of the galley, as on the plan. In the *Apollo* photo it stops short.
- The galley sinks are flat dark panels, not recessed. The jars on the shelves are decoration.
- A tall cupboard in the owner's bathroom stands where the plan shows an unlabelled square.
- Left out: dinghy, propellers and drives, engine rooms, sail locker and crash compartment
  interiors, round portholes on the inner hull sides, loose canvas, electronics detail, and
  access to the roof.
- Mirrors have a soft sheen and do not reflect the room. A true mirror here reflects only the sky,
  which looks like a hole in the wall.
- Hull windows are dark from outside and lightly tinted from inside. The real tint is not known.
- On deck, the walking route ducks under the roof edge and passes close to the shrouds.

## Sources

- Builder's page: https://windelo-catamaran.com/en/windelo-54
- Brochure, September 2025, English: https://justcatamarans.net/wp-content/uploads/2025/09/brochure-windelo-en-2025-september-2025.pdf
  (side view p10, specifications p19, plans p20-21, forward cockpit p64)
- Photos of the Blue Wave scheme, on the builder's page above: saloon and U-shaped galley, chart table, forward
  cockpit, bathroom, owner's cabin, guest cabins. Material board: brochure p44. Exterior: p8 and p23
- Brochure, French: https://doc.windelo-catamaran.com/hubfs/PDF/BROCHURE%20GAMME%20WINDELO%20-%20FR%20-%20092025_compressed.pdf
- Bridgedeck plan, L-shaped galley, third of three: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-CUISINE-L-3.png
- Hull plan for the L-shaped galley: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-FLOTTEUR-L-5.png
- Plans used for the earlier U-shaped version, and still for the parts that are the same:
  https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-CUISINE-U-1.png and
  https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-FLOTEEUR-U-5.png
- 360-degree tour: https://pro.boat-staging.fr/360/83c96dad-c908-4e0b-afa8-995ea4ebad9f/index.htm
- https://katamarans.com/windelo-54
- https://www.cruisingworld.com/sailboats/windelo-54-boat-review/
- https://www.multihulls-world.com/technical-specifications/windelo-catamaran/new-windelo-54 (introduction only, paywalled)
- https://www.sail-world.com/news/256759/Introducing-the-Windelo-54-Adventure-B-Cube
- https://sailwiki.com/?p=13103
- https://justcatamarans.net/catamaran-listing/windelo-54-apollo/ (*Apollo*, 2022: the photo of a real L-shaped galley)

No builder drawings, photos or 3D assets are stored in this project.

## Suggestions for the shared viewer (nothing shared was changed)

- `kit.js` has no official way to add a walk-only surface. This boat adds polygons to `K.nav`
  directly, so walkers stay out of walls and furniture. A `K.walk(poly, y)` would be safer.
- Walking has no collision: the edge of the walk mesh is the only thing that stops a visitor. Any
  boat that marks whole floors as walkable lets people walk through bulkheads.
- `M.mirror` reflects the outdoor sky and horizon inside closed cabins. A duller shared mirror would
  help every boat.
- `M.hullGlass` is nearly opaque from inside, more so if a boat fits it in both skin and lining. A
  one-sided pair (dark outside, light inside) works better; see `paneOut` and `paneIn` in `finishes.js`.
- The `dry` guidance says "below the waterline". Floors level with the water need it too.
- Closed rooms are lit by the open sky. In this version of three.js `envMapIntensity` has no effect on
  `scene.environment`, so a boat cannot turn that down for indoor materials. A shared indoor light
  setting would help every boat.
