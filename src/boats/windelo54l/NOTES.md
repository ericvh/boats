# Windelo 54, L-shaped galley: what differs, sources and known inaccuracies

**Layout modelled:** the builder's current *Yachting* version with the **L-shaped galley** and the
**owner's hull to port** (three cabins, two toilets, two showers).

This is the same boat as `windelo54` except for the rooms that depend on the galley. Dimensions,
finishes, sources and known inaccuracies of everything else are in
[../windelo54/NOTES.md](../windelo54/NOTES.md), and the shared code is in that folder.

The builder draws three saloon plans with this galley. This is the third: small dining table, and no
table in the aft cockpit. The others add a cockpit table or have a longer dining table.

## What the L-shaped galley changes

The builder pairs each galley with its own hull plan, so more than the galley moves:

- The **galley** stands against the forward bulkhead, with one leg running aft beside the gangway.
- The **starboard stairs are 0.96 m further aft**, between the galley and a cabinet with drawers.
- The **table and settee are to starboard**. To port there is a straight bench.
- The **cockpit door that stands open is to port of centre**, in line with the gangway.
- In the **starboard after cabin** the berth lies athwartships. Its head is in a low niche under the
  dining settee: about 0.44 m clear above the mattress for the first 0.45 m, then about 0.9 m.
- The laundry runs along the passage below the galley, forward of the stairs.
- The starboard bulkhead has no window. Wall cupboards and a splashback are there instead.

## Detail added from photos (December 2026)

Everything shared with the U-galley boat gained the detail listed in [../windelo54/NOTES.md](../windelo54/NOTES.md).
Triangles went from 68,691 to **124,452**; materials stayed at **38**. Particular to this boat:

- **Galley**, matched to the *Apollo* photo: quartz worktop with rounded edges and two recessed steel sinks,
  pull-out mixer and grooves; the raised bar on thin steel posts with place mats; gas hob with pan supports;
  oven; fridge facing the top of the stairs; steel splashback with a row of sockets; two dark shelves with jars,
  a rope basket and cups; wall cupboards with finger slots and lamps under them; drawer cabinet aft of the
  stairs with a board and a storm lantern; cabinet fronts with dark reveals and slanted finger slots.
- **Dining and bench:** seamed cushions, striped backrests that curve back and flip over on steel brackets,
  loose cushions, table on two pedestal legs, three stools, fruit bowl on the ledge, sockets.
- **After cabin:** walnut head with a lit ledge and readers in the niche under the settee, two downlights in the
  niche, quilted throw; a walnut band with a lit ledge along the after wall, where the berth's long side lies
  (estimated: no photo of this cabin; it repeats the berth sides in the other cabins' photos).
- **Fixes in the second pass:** the hanging locker's wall stood up through the settee's end cushion; it now stops
  at the niche. The bench's toe-kick sat in the plane of the owner's cabin wall and showed through it.

## Status

Checked on 16 December 2026 with the offline renderer: all 15 places and the outside views, console clean,
five walking routes (cockpit to the starboard after cabin by the new stairs, through both hulls, saloon to the
owner's cabin and to the forward cockpit) without holes or steps. **Not tried in a headset.** The table
below is from the first check, before the detail was added; the walkable area has not changed since.

| Check | Result |
| --- | --- |
| Loads, console clean | Yes: 124,452 triangles, 38 materials (was about 69,000) |
| Places | The places this galley changes were stood at and looked at; five screenshots in `docs/windelo54l/`. All 15 are reachable on foot from the cockpit (tested on the walk mesh with the viewer's step rule) |
| Walking | Seven routes walked with the viewer's own movement code: cockpit to galley, owner's cabin and wheel, galley to both guest cabins and the guest WC, and back out |
| Walls | Six attempts to walk through the table, galley, bench, closed door, laundry and berth were all stopped |
| Holes and outside surfaces showing indoors | None left in the hulls, looking five ways at two heights from 94 points (offline renderer). The bridgedeck was checked by eye from nine spots |

## Estimated (no published figure found)

- **Heights in the galley** and the headroom in the starboard berth's niche. The plans give positions only.
  The raised bar is level with the window sill and the wall cupboards start at 1.69 m above the floor,
  both judged by eye from one photo.
- Height of the laundry unit by the starboard stairs (drawn plain white on the plan).

## Finishes

The model wears the builder's "Blue Wave" scheme. The builder's photos of it show the U-shaped galley, so
**on this galley the colours are carried over, not matched to a photo**. Its form comes from a photo of
*Apollo*, a Windelo 54 with this galley: the raised bar on thin posts, wall cupboards, shelves, the fridge
facing the stairs and the drawer cabinet. That boat is white with charcoal cupboards; the model uses Blue
Wave walnut, petrol blue and quartz in the same places. Which parts are walnut and which petrol is a guess.

## Known inaccuracies

- The settee back by the cockpit doors is upright. The plan shows the doors fully open and the back
  folded flat over the track, so the seat can be used from both sides.
- The raised bar runs to the after end of the galley, as on the plan. In the *Apollo* photo it stops short.
- The jars, cups and lantern are decoration, placed as in the *Apollo* photo.

## Sources

- Bridgedeck plan, L-shaped galley, third of three: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-CUISINE-L-3.png
- Hull plan for the L-shaped galley: https://145766693.fs1.hubspotusercontent-eu1.net/hubfs/145766693/W54-FLOTTEUR-L-5.png
- https://justcatamarans.net/catamaran-listing/windelo-54-apollo/ (*Apollo*, 2022: the photo of a real L-shaped galley)
