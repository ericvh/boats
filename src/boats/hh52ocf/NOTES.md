# HH52-OCF (HH Catamarans)

Standard three-cabin layout: the owner's suite fills the port hull; two guest cabins share a head to starboard.
Loads at `?boat=hh52ocf`. 113,218 triangles and 40 materials (before the detail pass: 90,820 and 41). 16 places.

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
- **Aft cockpit beam:** the drawing shows a sofa there; the model follows "Taboo II", which has a grill and sink counter.
- **No solar panels:** the builder's table says they are not included on OC boats.
- **Mast and boom** are dark grey. The OC is described as having an alloy rig; its finish was not found.
- **Forward doors** beside the wheel are drawn folded back. How they really stow was not established.
- **Underside beside the stairs:** the stairwells need room below the bridgedeck, so the underside is faired down around
  them. This is an assumption, not something seen in a photo.
- Spreader, furler and shroud positions are estimated from photos.

## Left out or simplified

- Interior doors are open doorways. Only the saloon's sliding door, the galley windows, the forward doors and the two
  shower doors (drawn swung open into the shower) are drawn.
- Not modelled: engine rooms, forepeaks, lazarettes, dinghy, curtains, the pullman bunks that "Taboo II" has.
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
- After the detail pass: loads with no console messages; six routes walked again (both stairs to every cabin, head
  and shower; cockpit to forward cockpit); every place viewed; vanity fronts kept 25 cm from the head standing spots.
  The gap test was not repeated.
- **Not checked:** on a headset, the `.glb` export, or by anyone who has been aboard.

## Detail from photographs

A second pass added fittings, joinery and soft goods from the photographs listed under Sources. All of it is drawn
procedurally; small coloured parts, dials and cloth prints come from two texture atlases (`atlas.js`).

Outside, deck, rig and saloon (first part of the pass):

- Hull: the pale sweep under the window band (a ledge facing the sky), stern lights, grab rails, transom lockers with
  fillers, drains and courtesy lights in the steps, swim-platform hatch.
- Deck: toe bulwarks, stanchions with three wires, horn cleats, flush smoked hatches, self-tacking track, longeron,
  sprit with its struts, anchor, laced trampolines.
- Forward cockpit (`pit.js`): console under the mast with winches, clutches, sheave banks, rope bags and winch handles.
- Aft cockpit (`cockpit.js`): grill and sink counter on the aft beam, davits, piped settee cushions, folding table on
  two pedestals, steps to the side decks, quarter glass, tiller seats with their control pods.
- Rig: gooseneck and sheaves, rigid vang, boom cover with zip and webbing, lazy jacks, turnbuckle covers, furling
  drums, gennaker stay.
- Inside helm and saloon (`helm.js`): carbon wheel with forked spokes, overhead pod with radios, leaning seat, chart
  desk with breakers, downlights with steel rings, deckhead joints, blind cords, galley oven, hob, steel refrigerator
  drawers, spring tap, stone tops.

Cabins and heads (second part, `fittings.js` and `cabins.js`):

- Padded hull-side panels in a grid with sunk seams, beside every berth, on both sides (photos 2564, 2572).
- An opening port with its catches in every hull window and in the aft windows; cream pilasters between the windows
  of the cabins; black sash frames and catches in the deck hatches (2564, 2572; Denison no. 38).
- Reading lights either side of the forward berth's headboard, as at the aft berths; a panel joint in the white
  lining beside it (tour, forward cabin).
- Warm strip lights under the berth fronts, the owner's sideboard and the starboard dresser (Denison no. 31, 37).
- Floor hatches with ring pulls in the cabin soles (Denison no. 31).
- Deckheads in the hulls are a little self-lit, so that they read as white as in the photographs.
- Both heads (tour, starboard head and owner's head): white moulded top bowed out at the front with the basin let
  into it, single-lever mixer, soap bottle; toilet with oval pan, seat, lid, housing and flush plate; frameless shower
  door with clamp hinges and bar handle; rail shower with mixer, hand set, hose and overhead rose; floor drain; towel
  on a bar; drawer joints; bottles on the owner's shelf.

Versions: the tour is a render of the **SCF** with an older, light-oak finish. Only the arrangement of shared parts
was taken from it (heads, forward cabin); finishes stay those of "Taboo II". The Denison photographs are of "Taboo II"
(a forward-helm HH52, listed as a 56-footer) and were used only inside the hulls.

Estimated, not seen: shower fittings' heights, toilet size, port sizes (about 0.44 by 0.18 m), which windows have
ports, the curve of the vanity fronts. The galley vent flap the first part meant to remove was not identified.
Colour changes: cockpit upholstery set a little warmer and the tables a little more honey-brown, against photo 2478.

## Files

`lines.js` dimensions and hull lines · `hull.js` hulls, decks, transoms, trampolines · `deckhouse.js` coachroof, glass ·
`deck.js` deck gear · `pit.js` forward cockpit · `cockpit.js` aft cockpit · `gear.js` deck hardware · `rig.js` mast,
boom, sails · `saloon.js` saloon, galley, stairs · `helm.js` inside helm, chart desk · `cabins.js` hull interiors ·
`fittings.js` heads, ports, padded panels · `finishes.js` own materials · `atlas.js` small parts and prints ·
`util.js` curved panels and cushions · `index.js` places and assembly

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
- Virtual tour (a render of the SCF, not a real boat): https://kuula.co/share/5NzSv/collection/7FV0S (panoramas
  "Starboard Head", "Master Cabin", "Starboard Forward Cabin" used for the heads and forward cabin)
- Broker's set of "Taboo II", 46 photographs (numbered in page order): https://www.denisonyachtsales.com/yachts-for-sale/taboo-ii-56-hh-catamarans

Independent:

- https://sailmagazine.com/boats/boat-reviews/boat-review-hh52/
- https://www.cruisingworld.com/sailboats/hh52-catamaran-review/
- https://www.multihulls-world.com/technical-specifications/hh-catamarans/hh52
- https://www.multihulls-world.com/news-catamaran-trimaran/hh52-switching-to-hybrid-power-and-even-greater-performance
- https://boatseekr.com/boat-builders/hh-catamarans/hh52

Could not be opened: Boatsonline, YachtWorld, Multihull Central; the full Multihulls World test is behind a paywall.

No builder or magazine image is stored in this project.
