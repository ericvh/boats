# Windelo 54, U-shaped galley: sources, dimensions and known inaccuracies

**Layout modelled:** the builder's current *Yachting* version with the **U-shaped galley**
and the **owner's hull to port** (three cabins, two toilets, two showers):

- Port hull: owner's cabin aft (berth athwartships), office and dressing amidships, bathroom forward.
- Starboard hull: guest cabin aft, laundry, separate WC, shower room, guest cabin forward.
- Bridgedeck: aft cockpit, saloon with table, pilot berth and chart table, U-shaped galley, and
  the enclosed forward cockpit with both wheels and the winches, all on one level.

The builder also offers a table in the aft cockpit. Not modelled.

### Two boats, one set of hulls

The builder's other galley is modelled as a second boat, `windelo54l`: see
[../windelo54l/NOTES.md](../windelo54l/NOTES.md). The two share the hulls, decks, rig, owner's hull,
forward part of the starboard hull, forward cockpit and finishes, all in this folder. What depends on
the galley is in `saloon.js` and `aftcabin.js`, once here and once in `../windelo54l/`; `index.js` holds
each version's cockpit doors, stairs and places, and `assemble.js` puts a version together. A change to
any other file here changes both boats. Small parts (winches, cleats, taps, lamps, cushions) are in
`bits.js`, joinery and berths in `furniture.js`, and every small printed or coloured thing draws from one
generated texture, `atlas.js`, so they cost a single material.

## Detail added from photos (December 2026)

Two passes, the second finishing the first. Triangles went from 61,871 to **117,246**; materials stayed at **38**.

- **Deck and hull:** mooring cleats, rubbing strake on the transoms, a dark line under the sheer; stanchion bases, gates with pelican hooks and black rail
  pieces; flush hatches with frames, smoked panes and catches; trampoline webbing and lacing; self-tacking track;
  life-raft canister; sunbathing cushions; cockpit floor lids with ring-pulls; lifting arms and tackles of the
  after platform; folding swim ladder; rubber pads on the transom; nav and stern lights; non-skid panels with margins.
- **Rig:** halyards and reefs in coloured braid, mast winches, blocks at the foot, radar and steaming light,
  masthead wind wand and VHF whip, spreaders with tips, chainplates and rigging screws, furler drum and cage,
  mainsail bag with zip and lazy jacks, mainsheet tackle. The furled gennaker shows mostly its dark UV strip,
  as on *ZIG-ZIG*.
- **Superstructure and cockpits:** solar film panels with margins, mainsheet beam and grab rails, door tracks,
  handles and lock, drains, lamps, speakers and floodlights under the overhang; in the forward cockpit seamed
  cushions, five-spoke wheels, instrument pods, plotter arm, throttles, four winches with clutches, coloured
  lines and a rope bag, push-buttons, rolled clear blinds.
- **Saloon, chart table and galley:** cushions with piping, striped backs on flip-over brackets, loose cushions,
  pedestal table legs, place mats; chart desk with leather inset and raised lip, switch panels, handset, screen;
  cabinet fronts with dark reveals and the slanted finger slots of the real doors, quartz tops with rounded
  edges, recessed sinks, mixer, induction hob, oven, fridge, sockets, things on the worktop.
- **Cabins and bathrooms:** mattresses with seams, sheets, quilted throws, pillows, lit walnut ledges, reading
  lamps, fans, sockets, hatches seen from below, blinds, portlights, books and shelves, washing machine;
  vanity with black bowl and wall mixer, mirror cabinet, shower with rain head, hand shower, seat and a round
  mirror on its glass door, toilets with flush panels, towels and bottles.
- **Finishes:** mirrors carry a soft painted impression of a white room with a diagonal sheen (bright, as in
  the bathroom photo) instead of plain grey; throws are stitched in squares; extinguishers have their label.

**Photos used** (the first pass did not record which photo each part came from; these are the pages it and
the second pass opened): the Blue Wave photos on the builder's page (saloon and galley, forward cockpit,
nacelle, chart table, owner's cabin, both guest cabins, bathroom, drone view), the builder's guided-tour and
owner-interview posts, the *Svag & Co* listing on the builder's site, the 360-degree tour, the Cruising World,
Boatnews and Yacht Insider reviews, and the *Apollo* and *ZIG-ZIG* photos on justcatamarans.net (URLs below).

**Estimated, not seen in a photo:** what stands on worktops and shelves, the books, the bottles; the laundry and
the guest shower's fittings; positions of the deck lights, speakers and push-buttons; the colours of the lines.

## Status

Checked on 16 December 2026 with the offline renderer (same lighting as the viewer): all 15 places and the
outside views, console clean, five walking routes (cockpit to both hulls, through both hulls, saloon to the
forward cockpit) without holes or steps. **Not tried in a headset.** The table below is from the first check,
before the detail was added; the walkable area has not changed since.

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: 117,246 triangles, 38 materials (was about 62,000) |
| Places | All 15 stood at and looked at; nine screenshots in `docs/windelo54/`. After restoring: the saloon, galley, cockpit doors and starboard after cabin looked at again, and all 15 still reachable on foot from the cockpit (tested on the walk mesh with the viewer's step rule) |
| Walking | 12 routes walked with the viewer's own movement code: from the aft cockpit to the galley, every cabin, the toilets and showers, the wheels, the foredeck and trampoline, along the side deck to the bow, and down both transoms. Done before the finishes were changed; the walkable area has not changed since |
| Walls | Six attempts to walk through walls, glass, furniture or off the deck were all stopped |
| Holes and outside surfaces showing indoors | None left in the hulls, looking five ways at two heights from 95 points (offline renderer). What still shows is the view up the stairs and out of the open doors. The bridgedeck was checked by eye, and less closely |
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
- Deck hatch positions, rigging details, size of the aft cabin windows.
- Stair risers (four of 29 cm, from the estimated floor heights).

## Finishes

The model wears the builder's **"Blue Wave"** Yachting scheme, because the builder's page has photos
of that scheme in the same layout. The same brochure offers two others, "Nordic Zen" and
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

- **Matched to photos:** saloon, galley, chart table, forward cockpit, owner's cabin and bathroom, both
  guest cabins, deck panels, dark trampolines.
- **Estimated, no photo found:** finishes of the office, laundry, guest WC, guest shower, passages and
  stairs. They continue the same materials. Grain, weave and plank sizes are also estimated.
- The walls, ceilings, showers and worktops are white or off-white on the real boat too.
- Indoor materials give off a little light of their own colour. The viewer lights closed rooms with
  open sky, which otherwise turns white walls blue and ceilings dark.

## Known inaccuracies and what was left out

- Cabin doors are left out: every doorway stands open. The saloon doors, the bulkhead door, one
  roof panel and one windscreen pane are fixed open so the routes can be walked.
- The way from the forward cockpit to the foredeck (steps through the winch console, then the open
  roof and windscreen) follows photos and the brochure text. The step sizes are estimated.
- A tall cupboard in the owner's bathroom stands where the plan shows an unlabelled square.
- Left out: dinghy, propellers and drives, engine rooms, sail locker and crash compartment
  interiors, loose canvas, and access to the roof.
- Mirrors do not reflect the room: they show a fixed, painted impression of one. A true mirror here
  reflects only the sky, which looks like a hole in the wall.
- Hull windows are dark from outside and lightly tinted from inside. The real tint is not known.
- On deck, the walking route ducks under the roof edge and passes close to the shrouds.

## Sources

- Builder's page: https://windelo-catamaran.com/en/windelo-54
- Brochure, September 2025, English: https://justcatamarans.net/wp-content/uploads/2025/09/brochure-windelo-en-2025-september-2025.pdf
  (side view p10, specifications p19, plans p20-21, forward cockpit p64)
- Photos of the Blue Wave scheme, on the builder's page above: saloon and galley, chart table, forward
  cockpit, bathroom, owner's cabin, guest cabins. Material board: brochure p44. Exterior: p8 and p23
- Brochure, French: https://doc.windelo-catamaran.com/hubfs/PDF/BROCHURE%20GAMME%20WINDELO%20-%20FR%20-%20092025_compressed.pdf
- Bridgedeck plan: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-CUISINE-U-1.png
- Hull plan: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-FLOTEEUR-U-5.png
- 360-degree tour: https://pro.boat-staging.fr/360/83c96dad-c908-4e0b-afa8-995ea4ebad9f/index.htm
- https://katamarans.com/windelo-54
- https://www.cruisingworld.com/sailboats/windelo-54-boat-review/
- https://www.multihulls-world.com/technical-specifications/windelo-catamaran/new-windelo-54 (introduction only, paywalled)
- https://www.sail-world.com/news/256759/Introducing-the-Windelo-54-Adventure-B-Cube
- https://sailwiki.com/?p=13103
- https://justcatamarans.net/catamaran-listing/windelo-54-apollo/ (and its *ZIG-ZIG* photo: https://justcatamarans.net/wp-content/uploads/2024/01/2021-Windelo-54-ZIG-ZIG-15.jpg)
- https://windelo-catamaran.com/en/windelo-blog/guided-tour-of-the-new-windelo-54-yachting
- https://windelo-catamaran.com/en/2024-windelo-54-for-sale-svag-co-eco-conscious-performance-catamaran
- https://www.boatnews.com/story/40852/windelo-54-a-cruising-catamaran-that-does-nothing-like-the-others
- https://www.theyachtinsider.com/post/windelo-54-yachting-sustainable-sophistication-of-the-new-windelo-54-sailing-catamaran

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
