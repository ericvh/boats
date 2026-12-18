# Dufour 48: notes

Felci Yacht Design, built by Dufour Yachts (La Rochelle) since 2023.

## Version modelled

- Standard (deep, 2.35 m) iron keel with a bulb, single spade rudder, twin wheels.
- Standard rig with the 106% furling genoa (53 m²). Dufour also lists a self-tacking jib (42 m²);
  it is not modelled.
- **Three cabins, owner's version**: owner's suite forward with an island bed, its shower to port
  and WC and basin to starboard, either side of the way in from the saloon; **longitudinal
  ("long") galley** along the port side of the saloon; saloon table and L settee to starboard, a
  short settee to port; second head to starboard aft of the saloon; two double aft cabins under
  the cockpit. Dufour describes the 3-cabin version as an owner's suite with a bathroom and a
  separate shower, two double cabins, a second bathroom and a storage space; the storage /
  utility room it puts ahead of the port aft cabin is here part of the galley run.
- **Hardtop with solar panels, built in** (an option on the real boat, standard here): a GRP roof
  over the cockpit, shaped as in Dufour's photos - narrow aft over the helm stations, stepping out
  at a raked notch ahead of the wheels to its full width over the cockpit, its front corners cut
  back at a slant to a short front edge over the companionway. Solar panels cover nearly all of
  it inside a white margin; two skylights over the wheels for watching the main. It stands on a
  stainless frame on the helm benches (rising through the after edge into a grab rail), stainless
  "ladder" legs on the coamings and, forward, a raked stainless tube each side from under the
  slanted front corners down and forward to the coachroof inside the windscreen's corners (the
  side header photo shows them leaning forward; est ±15 cm). The mainsheet traveller is on its
  top under the boom end. Dimensions below.
- **Windscreen: an option, on by default** (it is in every Dufour photo of the 48). It replaces the
  folding canvas sprayhood modelled before: the photos show no canvas, but a fixed screen of
  tinted glass in a black frame across the front of the cockpit - an arched top bar with two
  mullions in a rounded, raked front, standing on the coachroof just ahead of the closed sliding
  hatch, and sides that sweep aft and down along the coachroof edge and the coamings to just ahead
  of the ladder legs; open aft, with about 0.3 m of air between its top and the hardtop's front edge
  (which stops just aft of it). Measured off the side header and the starboard-quarter photo
  (est ±15 cm): sides from s 3.35 m (|t| 1.72) to the top at s 5.3 m, 0.52 m over the coachroof on
  the centreline, the front's foot at s 5.72-5.82 m; 3.1 m wide. The coachroof winches and
  clutches are inside it. The halyards run forward under its front sill. Shown or hidden with the
  *Windscreen* toggle (panel, headset menu, the simulator's *Boat* page); YACHT prices the 48's
  "sprayhood" at €6,425, taken to be this.
- Bathing platform shown folded down, with a swim ladder; no bimini or davits.

## Published numbers used

| | value | source |
|---|---|---|
| LOA | 15.29 m | builder (dufour-yachts.com), Yachting World |
| Hull length | 14.32 m | builder, Yachting World |
| LWL | 13.35 m | builder (Yachting World prints 43 ft 1 in, 13.13 m) |
| Beam | 4.85 m | builder, Yachting World |
| Draft | 2.35 m (shoal 1.75 m) | builder, Yachting World |
| Light displacement | 13,900 kg | builder, Yachting World |
| Ballast | 3,850 kg | Yachting World |
| Mainsail | 64 m² | builder, Yachting World |
| Genoa | 53 m² | builder, Yachting World |
| Engine | 57 hp (80 hp option) | builder |
| Tanks | water 530 l, fuel 250 l | builder |
| Sailing | 7.5 kn just over 50° true in 16–19 kn; about 7 kn at 130° in about 15 kn | Yachting World test (used in `TRIALS`) |

Sources:
- Dufour Yachts, Dufour 48 page: https://dufour-yachts.com/en/luxury-yachts/dufour-48
- Yachting World, "Dufour 48 review": https://www.yachtingworld.com/reviews/boat-tests/dufour-48-review-how-does-this-latest-big-cruiser-perform-in-strong-winds

## Traced, estimated, left out

No builder plans were traced: the dimensions above are published, the rest is **estimated**
from them and from the general arrangement described in the reviews.

- **Hull lines** (`lines.js`): deck-edge half-breadth, sheer, keel line and section exponents are
  estimated: plumb bow, the beam carried well aft to a wide transom, firm bilges aft, with
  the chine added as a small step on the topsides (it does not change the hull's shape). The section exponents were fitted so that the hull floats on its marks at the
  published displacement (the physics reports a depth scale of 1.03).
- **Vertical stack**: saloon sole 0.25 m under the waterline, about 2.0 m headroom under the
  cabin top (estimated; no headroom figure was found). Cockpit sole 0.85 m, benches 1.30 m.
- **Stations** (bulkheads, cabins, galley, cockpit, wheels): estimated to fit the published
  layout, not traced.
- **Rig**: P, E, I, J are not published. Mast position and spar lengths are estimated so that the
  sail triangles carry the published areas with the roach usual for this kind of main. The air
  draft (about 21.4 m) is estimated.
- **Keel position**: the fin is placed about 1.2 m aft of the mast. Its fore-and-aft position was
  set so that the simulator's boat carries a little weather helm close-hauled; the real fin may sit
  a little further aft.
- `kg` (centre of gravity at the waterline), windage and the gennaker (140 m²) are estimates.
- Left out: the outdoor galley, davits on the hardtop, the saloon chaise-longue option, and
  separate meshes for opening doors (doors are modelled standing open).
- Materials are procedural (shared `M` plus those in `mats.js`: oak, smoked oak and grey lacquer
  veneers, woven cushion fabrics, nav-light lenses); no images or 3D assets.

## Hardtop (estimated)

Dufour shows the 48 "without its hardtop" at launch and then offers it with about 1,300 W of
solar (some listings say up to 1,500 W), two openings to watch the sails and a frame that can
carry davits; Yachting Monthly notes the low gooseneck. No drawing gives its dimensions, so
they are estimated from photos against the published beam and cockpit length:

| | value |
|---|---|
| Length | 4.68 m (s 0.3 to 4.98 m, from just inside the transom to over the companionway) |
| Plan | 2.34 m wide over the helm stations (to s 1.6), stepping out over 0.58 m to 3.42 m over the cockpit, the front corners cut back from s 3.95 to a 1.84 m front edge; outer corners rounded |
| Underside | 1.97 m over the cockpit sole (2.82 m above the waterline), flat |
| Roof | 9 cm thick; solar panels on top, about 2.93 m above the waterline |
| Solar | panels over nearly the whole top inside a 10 cm margin, about 10 m² after the skylights and the traveller's strip |
| Supports | a stainless frame on the helm benches at |t| 0.95 m; stainless ladder legs from the coamings to the corners of the wide part (s 2.55 m); two stainless posts on the coachroof |

The plan is measured off Dufour's photo from straight above (Exterior-03), scaled by the 4.85 m
beam; the side photo (the page's header) and the three-quarter view from the starboard quarter
(Exterior-05) give the legs and the thickness. The earlier version had this the wrong way round:
a near-rectangle, wider aft than forward.

**Rig change for it**: the gooseneck is raised 0.3 m (2.98 to 3.28 m above the waterline, in
`lines.js` and the simulator's `specs.js`), leaving about 0.25 m between the boom and the
panels. P becomes about 16.5 m (from 16.8); the main keeps its published 64 m². The real boat's
boom is low, so this is a compromise: without it the boom would hit the roof.

**Windage** in the simulator rises from 9 / 26 m² (head-on / abeam) at 1.5 m to 10.2 / 27.3 m²
at 1.6 m: the hardtop's edge, legs and posts add about 1.2 m² head-on and 1.3 m² abeam at
about 2.6 m. The windscreen adds about 1.5 m² head-on and 0.5 m² abeam at about 2.0 m; it is counted, since it
comes on by default.

Sources:
- Dufour Yachts, Dufour 48 page and its photos (hardtop from above, from the side and from the quarter): https://www.dufour-yachts.com/en/sailboats/dufour-48/
- Windscreen and the hardtop's front tubes: https://www.dufour-yachts.com/wp-content/uploads/sites/4/2025/11/Header-Desktop-Dufour-48-2.jpg (side) and .../2025/11/Dufour-48-Sailboat-Exterior-05.jpg (starboard quarter)
- Dufour Yachts, "the Dufour 48 presented without its hardtop": https://www.dufour-yachts.com/en/breaking-news/le-dufour-48-la-nouveaute-2025-presentee-sans-son-hardtop
- Yachting Monthly, "Dufour 48 review": https://www.yachtingmonthly.com/reviews/yacht-reviews/dufour-48-review-pushing-the-cruising-concept-to-the-extreme
- YACHT, "Dufour 48 on test": https://www.yacht.de/en/yachts/cruising-yachts/dufour-48-cruising-boat-with-edges-and-plenty-of-space-on-test/
- Sail Magazine, Dufour 48: https://sailmagazine.com/?p=87505

## Detail (modelled, estimated)

- **Hull**: rectangular raked hull windows in a dark surround, the chine aft (a small step
  running from the transom to about two-thirds of the way forward), a swim ladder, transom
  shower and grab handles, a stern light.
- **Deck**: two primary, two secondary and two halyard winches (with rope turns), four clutches
  a side with lines led from the mast through organisers, genoa tracks with cars, coachroof
  handrails, mooring cleats, stanchions, a bow bicolour, masthead and steaming lights, a
  mast collar; the cockpit table with folding leaves, fiddles, a fridge lid and a grab rail; a
  teak cockpit sole.
- **Interior**: oak veneer furniture with drawer and locker fronts and handles; the galley's
  worktop with two sinks and a mixer, a three-burner hob with pan rails, an oven, a top-loading
  fridge, fiddles and lockers above; settees with seat cushions, backrests and scatter cushions;
  an octagonal saloon table on a pedestal; downlights and LED strips; blinds on the hull
  windows and the deck hatches; doors (standing open) to each cabin and head; mattresses,
  pillows and throws on every berth; WC, basin, mirror and shower (tray and glass screen in the
  owner's suite) in both heads.
- Detail is kept to about 69k triangles (the 48) and 71k (the 54), 38 materials.

## Shared with the Dufour 54

`assemble.js`, `shape.js`, `hull.js`, `deck.js`, `topside.js` (hardtop, windscreen, deck
hardware), `interior.js`, `furnish.js` (furniture and fittings), `parts.js`, `rig.js` and
`mats.js` take a boat's `lines.js` as their argument. The Dufour 54 (`../dufour54/`) has its own `lines.js` and
`index.js` and uses these builders. A change to a builder changes both boats.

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

## The 48's stern (Dec 2026, from a photo from astern)
- Yachting Monthly's test photo with the platform down (Joe McCarthy; no hardtop on that boat):
  https://keyassets.timeincuk.net/inspirewp/live/wp-content/uploads/sites/20/2025/12/YAM322.test_dufour_48_8pg.07_Joe_McCarthy_3051.jpg
  and Dufour's beam-on photo with the platform down (Dufour-48-Sailboat-Exterior-07.jpg). YACHT's test notes wide
  ways down to the water both sides, a plancha and outdoor galley at the stern and an enclosed liferaft space;
  Yachting Monthly: the full-beam platform lowers on an electric winch.
- Confirmed as already modelled: full-beam platform on wire stays from the quarters, a stepped walk-through each side
  under each wheel (three teak treads from platform to sole), helm seats on the quarters, swim ladder to starboard.
- Changed (COCKPIT.galley, 48 only; the 54 keeps its lounge cushion): the central block is an **outdoor galley**, not
  a lounge — a plancha under a closed clear lid (0.72 × 0.52 m, 0.27 m tall, est) and a mixer tap on its top; on its
  after face a locker door to port (t -0.62 to -0.1) and an open **liferaft recess** to starboard (t 0.06–0.64, 0.42 m
  high, 0.42 m deep, est) holding a red valise; the shower box moved up to the starboard corner.
- Doubts: where the hardtop's aft legs land on a hardtop boat (kept on the block's corners); the ladder sits nearer the
  starboard edge in the photo than modelled; the platform's winch and the block's vents are not modelled.

## Swim ladder and interior finishes (Dec 2026)
- Swim ladder moved to the starboard end of the bathing platform (`LADDER.edge` 0.3 m in from its edge, 48 only), from
  Yachting Monthly's photo from astern (keyassets.timeincuk.net/.../YAM322.test_dufour_48_8pg.07_Joe_McCarthy_3051.jpg).
  The 54 keeps its ladder 45% of the way out to starboard (not re-checked against its photo).
- Finishes, from Dufour's Dufour-48-Sailboat-Interior-01.jpg (dufour-yachts.com/wp-content/uploads/sites/4/2025/11/):
  dark smoked-oak sole, pale oak joinery and bulkheads, white deckhead panels (mats.js `head`), a light fabric hull
  lining (`hullLiner`), light grey speckled solid-surface worktops (`worktop`), warm light-grey woven upholstery,
  mid-grey lacquered galley fronts. Shared by the 54 (same builders).
- Headroom unchanged (about 2.0 m saloon sole to deckhead): YACHT, Yachting Monthly, Yachting World and SAIL tests give
  no figure in their text. Layout (galley to port etc.) not rebuilt: the photo shows the galley on the right looking
  forward, which may be the other galley option or a mirrored hull; still a doubt.

## Interior pass from Dufour's photos and YACHT's plan (Dec 2026, second commit)
- Sources: Dufour-48-Sailboat-Interior-01..13.jpg and the layout D48-3-cabines-cuisine-en-long-scaled.png
  (dufour-yachts.com/wp-content/uploads/sites/4/2025/11/); YACHT's test layout with measured headroom
  (media.delius-klasing.de/.../yacht/dufour48_61181c982ff7409775094fe72a57092b/, on the yacht.de test page).
- **Galley side settled**: Dufour's plan of the 3-cabin long-galley version has the galley along the **port** side; photo
  01 looks aft (the stairs are at the far end), so its galley on the right is port too. The model was right.
- **YACHT's measured headroom** (read off a low-resolution image, ±2 cm): saloon 1.98-2.08 m, aft cabins 2.02-2.03 m
  by the doors, heads 1.91-1.94 m, forward cabin 1.91-1.95 m. Aft berths 2.06 x 1.60/1.43 m, owner's bed 2.20 x 1.65 m.
- Headroom before -> after: saloon 2.00 m (unchanged, inside YACHT's range); aft cabins and second head by the doors
  1.87 -> 1.95 m (aftSole -0.12 -> -0.20); owner's suite 1.81 m unchanged. Lowering that sole would put the ensuite WC
  and shower tray through the hull (tried); the 1.91-1.95 m figure is probably measured under the hatch.
- Changed from the photos: white gloss overhead lockers with one lit oak niche over the galley, over the starboard
  settee and along the owner's cabin (photos 01, 02, 05, 08); galley base fronts in oak; pale oak table; two pouffes
  inboard of the table; port short settee replaced by a sideboard with smoked-oak drawers (plan, photo 02); white
  grooved compression post instead of a steel pillar (photo 04); no deckhead grab rails (YACHT: there are none); long
  recessed LED panels down each side of the saloon deckhead; white stair risers; mid-grey fabric hull lining (photo 08);
  wide oak surrounds on the hull windows, no blinds (photo 10); island bed unchanged in height; the aft cabins' view
  aft onto the trunk's after face is lined. New place: "Saloon, looking aft" (matches photo 01).
- A vertex check of the interior against the hull shows only what was already there before (a WC cistern corner,
  a shower tray edge and a settee backrest corner by 1-2 cm).
