# Monohull 25: sources, choices and accuracy

Open with `?boat=mono25`, or `?boat=mono25&layout=dinette` for the other
common interior. The screenshots in `docs/mono25/` show the model before the
detail pass described below.
All geometry is procedural; no builder artwork is stored here.

## Version modelled

| Choice | Modelled | Why |
|---|---|---|
| Keel | Swing keel, shown lowered; the fixed fin and the wing keel are options | Practical Sailor says well over half of production had the swing keel. See "Keels" below |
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

## Keels

She was sold with three keels, and the model has all three: choose one under
Options in the walkthrough, or on the simulator menu's Boat page (where it also
changes how she sails, and starts her again). The choice is kept in the
browser, so both pages show the same boat.

| Keel | Draft | Ballast | Displacement |
|---|---|---|---|
| Swing (the default) | 2 ft 8 in up, 5 ft 0 in down (0.81 to 1.52 m) | 1,500 lb (680 kg) | 4,150 lb (1,882 kg) |
| Fin | 4 ft 0 in (1.22 m) | 1,900 lb (862 kg) | 4,550 lb (2,064 kg) |
| Wing | 2 ft 10 in (0.86 m) | 1,750 lb (794 kg) | 4,400 lb (1,996 kg) |

Drafts, ballast and displacements are published (the builder's figures, as
repeated by the usual specification listings; one listing gives 2 ft 0 in for
the swing keel up). The swing keel and the fin are taken to be cast iron and the
wing keel lead, and the wing keel to date from 1987: that is how they are usually
described, but it was not checked against a builder's document, and it only
sets how thick the model's keels are. Hull, rig and interior are the
same for all three: each boat's weight less her ballast comes to the same
2,650 lb.

**The shapes of the fin and the wing keel are drawn, not traced.** No dimensioned
drawing of either was found. Each is drawn to its published draft, as a foil
section with a raked leading edge and a level foot, placed so that its centre
lies where the swing keel's does, and made as thick as its published ballast
needs (0.12 m3 of iron, 0.07 m3 of lead). The wing keel's wings are 0.76 m
across: an estimate. Check them against a photo of a boat on her trailer before
relying on either outline.

The wing keel belongs with the deck redesigned in 1987, which is not the deck
modelled here; the model shows it under the earlier deck all the same. The keel
winch behind the companionway steps is shown only with the swing keel.

Under sail (`variants` in `src/sail/specs.js`): the fin-keel boat is 180 kg
heavier with her weight lower, so she heels less (about 13 degrees against 16
close-hauled in 8 knots) but is a little slower in light air; the wing-keel boat
makes the most leeway (about 4 degrees against 2.5) and draws 0.86 m. Centres of
gravity and the wings' end-plate effect are estimates.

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
| Galley counter | golden woodgrain laminate `#b3935c` | 106895, 113942, 92013, by eye (97344 is browner) |
| Cabin sides and deckhead | cream `#dfcca9` | 91064, 2 patches |
| Sole and seat fronts | bare off-white moulding `#e6decf` | 91064 and 106895 |
| Cushions | woven stripe: rust `#8e5133`, tan `#a58a68`, light `#cdbb9a`, dark `#3a2a22` | 106895 V-berth and quarter berth, by eye |
| Teak strips in the sole | `#6a4b44` | 106895 |
| Non-skid panels | tan `#e3d9c6` | 106895, 105854; nearly white on other boats |
| Window curtains | `#e3dccc` | 113942 |
| Exterior teak | weathered `#867265` | between oiled 93667 and greyed 113942 |
| Sail cover | royal blue `#0c5eb8` | 113942 and 91064 |
| Boot stripe | faded blue `#7a90a6` | 113942 |

- **This is a composite of several boats**, not one particular boat.
- **Cushions vary most.** Brown plaid or stripe is on four of these boats (1983 to
  1985) and in the brochure, so it is probably original. Many others have been
  re-covered: navy, royal blue, maroon, white. 91064 itself has a blue-grey plaid.
  The cloth now follows the brown woven stripe still on 106895's V-berth and
  quarter berth (an earlier version used a plaid averaged from 96060). Its colours
  and 0.36 m repeat are by eye.
- **Hull and smooth deck are nearly white** in the photos; the viewer's standard
  off-whites are used. The non-skid panels are a pale tan on 106895 and 105854 and
  nearly white on others; the tan is used.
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

## Detail pass (December 2026)

Added from owners' photos (listing numbers as below; each part's comment in the
code names its photos):

- **Hull and deck:** double boot and sheer stripes (106895, 113942); aluminium rub
  rail with a dark insert over a moulded toe rail (93667, 113948); perforated genoa
  tracks with sheet blocks on cars (93667, 113185); tan non-skid panels with white
  margins (106895, 92013, 105854); mooring cleats, deck fills, side lights;
  stemhead fitting; anchor-well lid with hinges and hasp (106895, 92013); transom
  drains, gudgeons and the rail across the tiller cut-out (94826); folded boarding
  ladder (94826, 91064, 113942); stainless traveller bar (94826, 113942).
- **Cabin top and cockpit:** framed windows screwed on outside and in (113185,
  113948, 91064); seven-bay teak handrails (93667, 113185); cambered sliding hatch
  with ribs, teak runners and grab handle (93667, 105854); teak trim on the aft
  face and companionway jambs (93667, 94826); forehatch with gasket, hinges and
  latches (106895, 113948); oval seat-back lockers with teak rings (106895,
  113942); sheet winches on pads with cam cleats (113942, 113948); blue cockpit
  cushions (106895; an owner's item); bilge-pump socket (105854).
- **Rig:** hinged mast step (94826); halyard winch, cleats and coiled halyards
  (94826, 90407); spreader brackets, turnbuckles, vang (90407); sail cover laced
  under the boom with a collar at the mast (90407, 94826, 113942); furler drum,
  furling line, genoa sheets to the winches; stern and masthead lights.
- **Below:** striped cushions with piping, back cushions piped top and bottom
  (106895, 113948, 91064); spindle rails (106895); companionway steps with ribbed
  treads and the keel winch behind them (106895, 91064, 96060); raised-panel
  locker and drawer fronts (106895, 113942); galley sink, hand pump, icebox lid,
  black stove front (94826, 106895); breaker panel, battery switch and outlet
  (97344, 113942, 91064); louvred seat-front vents (113948); compression-post
  plinth (106895, 113948); grooved sole with screwed teak strips (106895, 113948);
  cap nuts and lamps under the batten (113948); deckhead rib and pop-top legs,
  dog and studs (91064, 97344); forepeak hatch with catch (106895); head locker
  door and bin (91064); vanity tap and door (97344); brass clock and barometer
  (93667).

**Instruments.** One bulkhead compass, to starboard of the companionway, where
92013 has one (94826 shows its back from inside). An earlier draft of this pass
put two round digital instruments to starboard, copied from 97344; 92013 has a
similar pair to port. Both pairs are LCD units of a much later type, fitted by
owners, so they were removed: they do not belong on a boat of the early 1980s.
In the simulator a turning card lies over the painted one, and a small chart
plotter to port (a retrofit too) is the only `screen`.

**Estimated, not seen in any photo:** masthead wind vane, steaming light, stern
light position, furling-line lead, sizes of most small fittings. The outboard
shape follows 93667; its size is estimated.

## Left out

Pop-top raised position and its canvas, hatchboards, the folding table set up
for use, inside of lockers and cockpit lazarettes, plumbing, batteries and fuel
tank, lifeline gate, anchor, electronic instruments (see above).
The swing keel cannot be raised in the walkthrough (it can under sail). The keel winch is simplified.

## Checks run on the finished model

- Loads with no console errors: 64,822 triangles, 36 materials, no screens
  (dinette option: 63,340 and 36). Before the detail pass: 30,980 and 34.
- Detail pass: rays from 8 points below decks in all directions (19,200, both
  interiors) found sky only through the companionway and the open hatch slot; walk
  routes cockpit to V-berth (both interiors) and cockpit to foredeck by both side
  decks pass; eye-level clearance at every place is unchanged.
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

## Suggestions for the shared viewer (the first is done)

1. **Desktop eye height.** Done: headroom here is 1.52 to 1.62 m outside the
   pop-top, and the Head and V-berth places used to put a desktop visitor's
   eyes above the deck. The boat now sets `spec.stoop`, so on the desktop the
   eyes stay 0.2 m under the deck overhead: for a visitor 1.76 m tall, 1.55 m
   by the port settee, 1.52 m at *Cabin, looking aft*, 1.43 m in the head and
   1.39 m in the V-berth, about 15 cm under the lining. Under the open companionway hatch they stay
   at full height. The sailing simulator already lowered the eyes in this
   cabin and is unchanged.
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
- Second brochure scan and specification sheet, same folder:
  builder's pictures
- Builder's specification table, 1979 brochure:
- Owner's manuals and
- Deck drawing
- Parts catalogue

Owners' association and reviews:
- Specifications
- Hatchboard sizes

Owners' photos, for arrangement, proportions and colour measurement (none are
stored here). All are at `https://www.sailboatlistings.com/photographs/` followed
by the listing number:
- Main interior reference: 91064 (1983, tall rig, swing keel).
- Colours and detail also from 92013 (1984), 93667 (1985), 94826 (1984), 96060
  (1985, swing keel), 97344 (1984), 105854, 106895 (1983), 113185, 113942 (1983),
  113948 (1983).
- Exterior check: 90407 (1980, fixed keel). Layout count: the table above.
