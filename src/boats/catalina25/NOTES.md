# Catalina 25: sources, choices and accuracy

Open with `?boat=catalina25`, or `?boat=catalina25&layout=dinette` for the other
common interior. Screenshots (default interior) are in `docs/catalina25/`.
All geometry is procedural; no builder artwork is stored here.

## Version modelled

| Choice | Modelled | Why |
|---|---|---|
| Keel | Swing keel, shown lowered | Practical Sailor says well over half of production had it |
| Rig | Standard rig | The builder's base rig (a tall rig was also sold) |
| Interior | Two facing settees with a folding table, quarter berth to starboard | Much the more common in owners' photos: see below |
| Deck | Moulding used before the 1987 redesign | Matches the brochure plans and the 1980 to 1985 owner photos |
| Top | Pop-top, shown **closed** | Optional until 1987, then standard. Closed in the owner photos checked; the manual advises against sailing with it up |
| Companionway | Sliding hatch open, hatchboards out | So a visitor can walk below |

### Which interior

The first version of this model had the port dinette, because the builder's
brochure draws it. Owners' photos say otherwise. Of 23 boats for sale
(1978 to 1987) whose cabin photos show the port side clearly:

| Interior | Boats | Listing numbers |
|---|---|---|
| Two settees, folding table | 18 | 91064, 92013, 93276, 96060, 97344, 98106, 101351, 101818, 102162, 103653, 104253, 105854, 106593, 106642, 106895, 113185, 113942, 113948 |
| Port dinette | 5 | 93183, 93667, 109083, 109655, 113818 |

This is a count of adverts, read by eye, not a production figure. The default is
now the two-settee interior; the dinette is kept as an option.

## Headroom

| Where | Modelled | Published |
|---|---|---|
| Fixed deckhead, on the centreline | 1.625 m (5 ft 4 in) | 5 ft 4 in (owners' association); 5 ft 6 in (Good Old Boat) |
| Under the closed pop-top | 1.70 m (5 ft 7 in) | none found; follows from the traced profile |
| Pop-top raised (not modelled) | about 1.95 m | 6 ft 6 in = 1.98 m (association, brochure); 6 ft 4 in = 1.93 m (Good Old Boat) |
| Head compartment, off centre | 1.56 m | none found |
| Standing well at the V-berth | 1.52 m | none found |

Most adults have to stoop everywhere below except under the pop-top. That is
how the boat is; nothing has been enlarged.

## Published dimensions used

- LOA 25 ft 0 in (7.62 m), LWL 22 ft 2 in (6.76 m), beam 8 ft 0 in (2.44 m).
- Draft 5 ft 0 in (1.52 m) keel down, 2 ft 8 in (0.81 m) keel up.
- Displacement 4,150 lb (1,882 kg), ballast 1,500 lb (680 kg).
- Masthead 33 ft (10.06 m) above the water. I 29 ft 0 in, J 10 ft 6 in,
  P 24 ft 8 in, E 9 ft 7 in. Boom 10 ft 4 in. Standing-rigging lengths were
  used to check the stay and shroud positions.
- Parts-book lengths for handrails, pop-top rails, seats, berth and bulkhead
  trim; stanchions 22 in; hatchboard sizes as measured by owners.

Measured back from the finished mesh: length 7.62 m, beam 2.44 m over the rub
rail, draft 1.52 m, masthead fitting 10.08 m.

## How far to trust it

**Traced from the builder's brochure** (about 2 to 5 cm): deck outline, sheer,
side profile, cabin trunk, windows, cockpit, companionway, mast position,
bulkheads, berths, starboard settee, dinette and its table, galley, head, rudder
and swing-keel outline.
The deck edge from two separate plans agreed to about 2 cm.

**One conflict, resolved by judgement.** The accommodation plan puts the
compression post about 15 cm further forward than the mast on the side profile
and deck drawing. The post must stand under the mast, so the whole accommodation
plan is moved 15 cm aft. Winches, windows and the published 22 in head trim then
line up. Fore-and-aft interior positions could still be out by several cm.

**Port settee: not traced.** No builder's plan of the two-settee interior was
found. It is the traced starboard settee mirrored, stopping at the galley
partition. Photos show the two as a matching pair, but its width could be out by
several cm. The partition's inboard edge is placed by eye from photos.

**Folding table: scaled from one photo** (91064), using the 0.43 m head doorway as
the ruler: 0.355 x 0.94 m folded, so about 0.71 x 0.94 m open. Shown stowed
against the bulkhead, as in most of the photos.

**Estimated:**
- Hull sections. No lines plan was found. The section shape was fitted so that
  beam, displacement and the drawn interior widths all agree (canoe body
  1,822 kg against a target near 1,785 kg). Sole width forward, and how quickly
  the hull side closes in at foot level, depend on this.
- Heights of furniture: seats, table, counter, shelves, V-berth and ladder treads.
- Spreader height and length, wire and tube sizes, cleat and winch sizes.
- Sizes of the vanity basin, sink, stove and portable toilet.
- Lower bulkhead and locker-door detail, wiring panel, lights, curtains.
- Outboard: a generic 8 to 10 hp long-shaft on a bracket, starboard side as in
  the owner photos. It was never part of the boat as built.

**Small disagreement left in:** the boom uses the published 10 ft 4 in
(3.15 m). The brochure drawing shows it nearer 3.5 m.

**Adjusted to fit:** the galley counter as traced would cut about 8 cm into the
cockpit footwell, so its aft inboard corner is notched round it.

**Options shown:** furled headsail (a factory option; hanked-on sails were
standard) and sail covers.

## Colours and soft furnishings

The colours were measured from owners' photos, replacing a first set chosen by
eye. For each surface: take a patch showing only that surface, read its median
colour, and correct for the lighting against a white object in the same frame
(a fire extinguisher, a sheet of paper, white gelcoat). Values and their source
boats are listed at the top of `mats.js`. Textures are drawn in code; no
photograph is used in the model.

| Surface | Colour | Boat |
|---|---|---|
| Bulkheads and locker doors | red-brown teak `#aa6645` | 91064, 3 patches |
| Post, table leg, trim | lighter teak `#cc8d6f` | 91064 |
| Folding table | yellow-oak laminate `#c79b6b` | 91064, 2 frames |
| Galley counter | brown woodgrain laminate `#79623d` | 97344 |
| Cabin sides and deckhead | cream `#dfcca9` | 91064, 2 patches |
| Sole and seat fronts | bare off-white moulding `#e6decf` | 91064 and 106895 |
| Cushions | brown plaid, average `#8e796e` | 96060; 92013 gives nearly the same |
| Exterior teak | weathered `#867265` | between oiled 93667 and greyed 113942 |
| Sail cover | royal blue `#0c5eb8` | 113942 and 91064 |
| Boot stripe | faded blue `#7a90a6` | 113942 |

- **This is a composite of several boats**, not one particular boat.
- **Cushions vary most.** Brown plaid or stripe is on four of these boats (1983 to
  1985) and in the brochure, so it is probably original. Many others have been
  re-covered: navy, royal blue, maroon, white. 91064 itself has a blue-grey plaid.
- **The hull and deck really are nearly white** in the photos, with the non-skid
  about the same off-white as the smooth gelcoat. That is judged by eye: the
  patches differed by only a few percent, but the gelcoat patch was not clean
  enough to quote. The viewer's standard off-whites are used for both.
- **Weaker correction for the plaid:** 96060 has no white object beside the seat, so
  its white-painted cabin side was used, which is lit a little differently.
- **Not light-corrected:** pillows, stowed bags, folded blue cloth. The sheer stripe is
  too thin in the photos to measure, so its navy was darkened by eye.
- Pattern size of the plaid, and all wood grain, are estimates.

Added because the photos show them: spindle rails along the settee backs, teak on
the seat fronts, gathered curtain at the head doorway, two teak strips in the
sole, navy pillows, folded bedding on the V-berth, gear stowed in the quarter
berth, books, fire extinguisher, black stove front, teak-fronted head vanity with
a steel basin. They come from different boats; loose items are set dressing.

Corrected against the photos: the galley counter was white and is now woodgrain;
teak edging on the cockpit seats, not seen on any of these boats, is gone. Brown
carpet was replaced by the bare moulded sole most of them show; three (92013,
101351, 113942) do have carpet.

## Left out

Pop-top raised position and its canvas, hatchboards, the folding table set up
for use, inside of lockers and cockpit lazarettes, plumbing, batteries and fuel
tank, running rigging other than the mainsheet and topping lift, lifeline gate,
boarding ladder, anchor, instruments.
The swing keel cannot be raised in the model. The keel winch is simplified.

## Checks run on the finished model

- Loads with no console errors: 30,980 triangles, 34 materials (dinette option:
  30,862 and 34).
- See-through test: 5,000 rays in all directions from each of 11 points below
  decks (55,000). 503 got out, every one through the companionway or the open
  sliding hatch. With the liner hidden as a control, 320 of 1,500 got out.
  Dinette option: 9,000 rays from 3 points, none out except by those openings.
- Poke-through test: 11,280 rays at the hull from both sides; none met an
  interior part. (A stowed bag did show through the hull at first and was moved.)
- Walking, using the viewer's own movement code in 2.5 cm steps: cockpit to
  V-berth and back (both interiors); cockpit to foredeck by both side decks;
  along the port settee, which correctly stops you.
- The cabin top can be walked. Beam (2.44 m), draft (1.52 m) and masthead fitting
  (10.07 m) were measured again from the mesh and have not changed.
- Viewed on a desktop screen. **Not tested in a headset.**

## Suggestions for the shared viewer (nothing changed)

1. **Desktop eye height.** `EYE` in `src/nav.js` is fixed at 1.65 m. Headroom
   here is 1.52 to 1.62 m outside the pop-top, so the Head and V-berth places
   put a desktop visitor's eyes above the deck. An optional `eye` per place
   (about 1.35 for `head`, 1.2 for `vberth`), or limiting eye height to just
   below the ceiling overhead, would fix it. The main cabin places work because
   they stand under the pop-top.
2. **Sitting.** On a boat this size people mostly sit. A seated eye height
   (about 0.75 m above the seat) would show the cockpit and dinette properly.
3. **Headset users** taller than the headroom will put their heads through the
   deckhead and see outside. Fading to black there, or a "mind your head" cue,
   would also tell a buyer something true about the boat.

4. **Light below decks is bluish.** In shade, white bedding and the off-white sole
   render cool and the brown plaid looks greyer than in the photos, because the
   ambient light is open sky. The measured colours were left alone. A warmer
   ambient light when the visitor is below would suit every boat.

## Sources

Builder's documents and parts data:
- Early brochure, page 3 (dinette plan and side profile that were traced):
  https://sailrite-saildata.nyc3.digitaloceanspaces.com/media/boat_documents/Catalina_25_Brochure_1.pdf
- Second brochure scan and specification sheet, same folder:
  `Catalina_25_Brochure_2.pdf`, `Catalina_25_Specifcation_Sheet.pdf`
- Builder's specification table, 1979 brochure:
  https://www.catalina-capri-25s.org/manbro/pictures/bro79-5.jpg
- Owner's manuals: https://www.catalina-capri-25s.org/manbro/om79.asp and
  https://www.catalina-capri-25s.org/manbro/om88.asp
- Deck drawing: https://www.catalina-capri-25s.org/manbro/pictures/4-1-12.gif
- Parts catalogue: https://www.catalina-capri-25s.org/manbro/partscat.asp

Owners' association and reviews:
- Specifications: https://www.catalina-capri-25s.org/tech/c25spec.asp
- Hatchboard sizes: https://www.catalina-capri-25s.org/forum/topic.asp?ARCHIVE=true&TOPIC_ID=5803
- https://goodoldboat.com/catalina-25/
- https://www.practical-sailor.com/sailboat-reviews/the-catalina-25
- https://en.wikipedia.org/wiki/Catalina_25

Owners' photos, for arrangement, proportions and colour measurement (none are
stored here). All are at `https://www.sailboatlistings.com/photographs/` followed
by the listing number:
- Main interior reference: 91064 (1983, tall rig, swing keel).
- Colours also from 92013 (1984), 93667 (1985), 94826 (1984), 96060 (1985, swing
  keel), 97344 (1984), 106895 (1983), 113942 (1983).
- Exterior check: 90407 (1980, fixed keel). Layout count: the table above.
