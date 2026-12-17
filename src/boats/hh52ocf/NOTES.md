# HH52-OCF (HH Catamarans)

Standard three-cabin layout: the owner's suite fills the port hull; two guest cabins share a head to starboard.
Loads at `?boat=hh52ocf`. About 91,000 triangles and 41 materials. 16 places.

## Which boat this is

HH sells one 52 ft hull in several versions. The builder's specification table for this one is headed
"HH52 Configuration - OCF 'Ocean Cruising Forward Helm'", and the page writes the name **HH52-OCF**.

- **OC, Ocean Cruising:** E-glass and carbon mixed 50/50, fixed mini-keels. The other version is **SC**: all carbon, with daggerboards.
- **F, Forward Helm:** one wheel inside, at the front of the saloon, opening onto a recessed forward cockpit that holds the winches.

So this model has mini-keels, no daggerboards, and the inside wheel.

This is the version with the cockpit and helm in the center of the boat. The builder offers two arrangements, "Twin
Aft-Swing Helms or a Forward Cockpit and Central Helm"; the words "center cockpit" were not found on its page. The
twin-aft-helm boats (HH52-OC and HH52-SC) have no forward cockpit and are **not** what is modelled here.

## How far to trust it

| What | Basis | Likely error |
|---|---|---|
| Length, beam, draft, air draft | Published by the builder | Exact |
| Plan position of bulkheads, stairs, berths, heads, galley, seating, deck edge, window ends | Traced from the builder's layout drawing | About ±5 cm |
| Deck edge, window, coachroof and boom heights | Measured from a broadside photo of a real boat with a fitted camera | About ±8 cm |
| Floor levels, **headroom**, **bridgedeck clearance**, berth and furniture heights | **Estimated** from photos and the virtual tour | 10 cm or more |
| Hull shape below the deck edge, keels, rudders | **Assumed** | Shape only |

Scale check: the drawing was scaled on the 7.44 m beam and then agreed with the 15.80 m hull length. Two independent
height estimates for the foot of the saloon windows (photo and tour) came out at 2.04 m and 2.06 m.

**The layout drawing covers the SC and the forward-helm SC together. No drawing specific to the OCF was found.** The
interior is assumed to be the same.

## Dimensions used

Published (builder's OCF table):

- Length overall 17.05 m including the bowsprit, hull length 15.80 m, waterline 15.11 m, beam 7.44 m, hull beam 1.64 m
- Draft 1.56 m, air draft 23.31 m, mast 20 m, lightship 13,000 kg, maximum 17,500 kg

Not published, as they come out in the model:

| | Model |
|---|---|
| Headroom: saloon / galley / cockpit | 2.01 / 2.00 / 1.97 m |
| Headroom: cabins and heads | 2.00 m (1.97 to 1.98 in the showers and starboard passage) |
| Bridgedeck above the water | 0.80 m on the centreline, about 0.55 m where it meets the hulls, lower beside the stairs |
| Saloon, cockpit and forward cockpit floor | 0.95 m above the water, all one level |
| Cabin floor | 0.17 m below the water |
| Both aft berths | 1.96 m long, about 1.55 m wide |
| Starboard forward berth | 1.95 m long, 1.45 m wide narrowing to 1.07 m |

Headroom is the figure most worth measuring on the real boat: it was set to 2.0 m because the photos suggest it, so
the model cannot tell you whether a tall person fits.

Sources disagree on weight, from 11.1 to 13 t. The builder's OCF figure is used.

## Colours

Measured from the builder's photos of **"Taboo II"**, a finished forward-helm HH52: the middle value of a patch of each
surface, corrected against something white in the same photo. The values are at the top of `finishes.js`.

- Measured: navy hull, coachroof, bottom paint, deck teak, trampolines, walnut veneer, cabin sole, saloon and cockpit
  upholstery, padded cabin panels, bedding, pillows, cockpit table, galley stone, linings
- By eye: mast and boom, stanchions, window tint, mirrors, instruments, oven and refrigerator fronts
- These are that owner's choices. Another HH52 may look quite different. Whether "Taboo II" is an OC or an SC was not established.
- Warm colours are set slightly warmer than measured and the black stone noticeably so, because the viewer's sky light
  cools everything.

## Choices and assumptions

- **Layout:** the three-cabin version on the builder's drawing. Two-cabin, workshop and pullman options exist and are not modelled.
- **Aft tiller seats:** shown on the builder's drawing, so they are modelled. They are optional equipment.
- **Aft sofa** on the cockpit beam follows the drawing. "Taboo II" has a grill and sink there.
- **No solar panels:** the builder's table says they are not included on OC boats.
- **Mast and boom** are dark grey. The OC is described as having an alloy rig; its finish was not found.
- **Forward doors** beside the wheel are drawn folded back. How they really stow was not established.
- **Underside beside the stairs:** the stairwells need room below the bridgedeck, so the underside is faired down around
  them. This is an assumption, not something seen in a photo.
- Spreader, furler and shroud positions are estimated from photos.

## Left out or simplified

- Interior doors are open doorways. Only the saloon's sliding door, the galley windows and the forward doors are drawn.
- Not modelled: engine rooms, forepeaks, lazarettes, dinghy, sail handling lines, curtains, shower doors' hardware.
- Lockers and drawers are fronts only.
- Sails are stowed: main in its bag, staysail and solent furled.

## Checks made

- Loads with no console messages.
- All 16 places viewed from standing eye height (1.62 m), most of them in several directions.
- Gap test: from 25 spots in the cabins, heads and passages, the whole surroundings were drawn with the sky and hull skin
  in warning colours, and no pixel of either showed except through windows. From the starboard stair landing and four
  spots in the saloon, they show only through open doors and windows, apart from two stray single pixels.
- The same test from outside (26 views: between the hulls, alongside, from below): no cabin surface shows through the hull.
- 12 routes walked both ways with the viewer's own walking code at three step lengths: every cabin and head, galley,
  forward cockpit on both sides, foredeck, both side decks to the bows, both transoms. All arrive.
- Compared with the builder's photos of the saloon, galley, dinette, cockpit, stern and broadside by eye.
- **Not checked:** on a headset, the `.glb` export, or by anyone who has been aboard.

## Files

`lines.js` dimensions and hull lines · `hull.js` hulls, decks, transoms, trampolines · `deckhouse.js` coachroof, glass,
cockpits, deck gear · `rig.js` mast, boom, sails · `saloon.js` saloon, galley, helm, stairs · `cabins.js` hull interiors ·
`finishes.js` own materials · `util.js` curved panels and cushions · `index.js` places and assembly

## Sources

Builder (images are under `https://images.squarespace-cdn.com/content/v1/62a5cfdfe89b7731c4844a2e/`):

- Model page: https://www.hhcatamarans.com/hh52
- OCF table: `b1c6d1da-1e30-46a2-9ee8-798486d9c858/OCF.png`; SCF table, for comparison: `cd9614d6-3eea-4e86-bcad-001f3d9334fb/SCF.PNG`
- Layout drawing traced: `84ef8eac-1a83-4c6d-8a4a-e3e96c90db8f/HH52+SC+%26+SCF+GAs.jpg`
- Broadside photo used for heights: `349565ad-7f8c-4638-834c-c6e94fd079ff/HH+52-3640+copy.jpg`
- Stern: `72d0cdd1-e862-40df-8ca1-6247684cce75/HH+52-3465+copy.jpg`; bow: `e07d02f1-9ae6-426d-b1cb-8f1323454547/HH52_CW-0333.jpg`;
  from above: `71f78455-013f-4543-b834-be67f39743d4/IMG_5262.JPG`
- Cockpit: `3224d1d3-4976-400f-bd70-96b644f588eb/HH+52-2478+copy.jpg`, `e059876f-95db-4d4e-b6a7-d513440ec9e2/HH+52-2483+copy.jpg`
- Saloon: `e696b613-3cc8-4e31-92e2-a59ddae86cfb/HH+52-2768+copy.jpg`; galley: `c7647a10-a023-4b0a-8bce-437dd06c1157/HH+52-2750+copy.jpg`;
  dinette: `e4ad4d89-9967-451c-a3de-3e3604a0a2a2/HH+52-2773+copy.jpg`; helm: `2ebd08c8-5342-4c87-a280-585dd8042959/HH+52-2754+copy.jpg`
- Aft cabins: `3b1f28b8-d7a7-4497-8c61-b4bcbbe9aafe/HH+52-2564+copy.jpg`, `315efd32-5d08-40bc-84cb-9d709df97e95/HH+52-2572+copy.jpg`
- Virtual tour (a render of the SCF, not a real boat): https://kuula.co/share/5NzSv/collection/7FV0S

Independent:

- https://sailmagazine.com/boats/boat-reviews/boat-review-hh52/
- https://www.cruisingworld.com/sailboats/hh52-catamaran-review/
- https://www.multihulls-world.com/technical-specifications/hh-catamarans/hh52
- https://www.multihulls-world.com/news-catamaran-trimaran/hh52-switching-to-hybrid-power-and-even-greater-performance
- https://boatseekr.com/boat-builders/hh-catamarans/hh52

Could not be opened: Boatsonline, YachtWorld, Multihull Central; the full Multihulls World test is behind a paywall.

No builder or magazine image is stored in this project.
