# Beneteau Oceanis Yacht 54: notes

## Version modelled

The standard owner's three-cabin boat: **3 cabins, 2 heads**. The owner's suite is forward,
with its head to starboard and a separate shower to port; two double cabins aft, under the
cockpit, share a head on the starboard side aft. The galley runs along the port side of the
saloon, with a short settee aft of it; to starboard a settee runs along the hull round the saloon
table, and the chart table faces forward against the owner's bulkhead, with its instrument panel on
the bulkhead (SAIL). Outside: the composite arch over the companionway carrying the mainsheet, the
canvas bimini rigged aft of it and the sprayhood up forward of it (an option, on by default; see *Over
the cockpit* below); twin teak cockpit tables with folding leaves; the bathing
platform lowered (folded up in the simulator) with the garage open and a jet tender inside. Rig: the
standard in-mast furling mast (24.0 m air draft) with a self-tacking jib. Keel: the standard deep
cast-iron fin with a bulb (2.50 m).

Not modelled: the 3-cabin / 3-head plan (a third head aft to port, which shortens the galley),
the crew cabin that can replace the forward sail locker, the shoal keel (1.85 to 1.95 m), the
performance (classic) rig, the twin rudders (one is modelled; Yachting World mentions two).

## Sources

| Figure | Value used | Source |
|---|---|---|
| Length overall (with bowsprit) | 17.12 m | itBoat; Cruising World and SAIL give 56 ft 2 in (17.12 m) |
| Hull length | 15.98 m | YACHT (yacht.de test) |
| Waterline length | 15.4 m | Cruising World (50 ft 6 in) |
| Beam | 5.00 m | builder, YACHT, Cruising World (16 ft 5 in) |
| Draft | 2.50 m deep keel (1.85 to 1.95 m shoal) | YACHT 2.50 / 1.95; Cruising World 2.49 / 1.85 |
| Displacement | 16,600 kg | YACHT (16.6 t), Cruising World (36,586 lb) |
| Ballast | 4,500 kg | YACHT, Cruising World (9,918 lb) |
| Mainsail, in-mast furling | 63 m2 | YACHT; Murray Yacht Sales (678 sq ft) |
| Self-tacking jib | 51 m2 | YACHT, itBoat |
| Genoa (option) | 65 m2 | itBoat |
| Code 0 (option) | 123 m2 | itBoat |
| Air draft, standard rig | 24.0 m | Cruising World, Murray Yacht Sales (78 ft 9 in) |
| Engine | Yanmar 80 hp (110 hp option) | YACHT, Cruising World |
| Layout | owner forward; galley to port; nav to starboard; two aft doubles; 2 or 3 heads | Cruising World, Murray Yacht Sales, YACHT |
| Berths | owner's island berth 1.60 m wide at the shoulders; aft doubles over 2 m by 1.40 m | YACHT |
| Cockpit | twin wheels, two tables that drop electrically, straight path from the companionway to the transom, mainsheet arch over the companionway | Cruising World, Murray Yacht Sales |

For the detail pass (fit-out and deck gear) three boat tests were read: Yachting World (the arch
carries the mainsheet and a large sprayhood, a bimini over the cockpit, twin tables that lower to
sunbeds, a liferaft locker in the cockpit sole, a high bulwark, a push-button bathing platform and a
garage for a 2.4 m tender; light-oak or walnut Alpi joinery, soft-close drawers, a teak seat in the
owner's shower), Cruising World (a trio of long horizontal hull windows each side, "no hull chines",
a double-ended mainsheet on the arch with the bimini aft of it and the dodger forward, a large
bulwark, the running rigging led under the deck, four sun pads) and SAIL (a C-shaped galley with tall
fiddles, flush doors, overhead grab rails). They disagree on which side the galley and the chart
table are; the existing arrangement (galley to port) was kept.

The builder's own pages (beneteau.com) refused automated fetches, so no builder drawing was
traced. Published reviews disagree slightly on the draft (2.49 or 2.50 m) and on the shoal draft
(1.85 or 1.95 m).

## What is traced, what is estimated

Nothing is traced from a drawing. Everything below is estimated so that the published numbers come
out right, and checked by eye against published photographs (reviews and dealers' galleries):

- **Hull lines** (`lines.js`): deck-edge half-breadth, sheer, the keel line of the canoe body and the
  two section exponents are estimated: plumb bow, beam carried well aft, broad transom just clear
  of the water. The canoe body displaces 15.2 m3 against about 15.6 m3 wanted (16.6 t, less the keel);
  the physics scales the sections to float her on her marks.
- **Heights**: cockpit sole 0.95 m above the waterline, sheer 1.38 m aft to 1.76 m at the stem,
  coachroof crown 2.18 m, saloon sole -0.05 m (about 2.15 m headroom under the coachroof), aft cabins'
  sole -0.30 m (a step down from the lobby, `SOLEA`), owner's cabin sole +0.12 m.
- **Stations**: cockpit and coachroof aft face at 5.4 m from the transom, companionway 1.0 m long,
  aft cabins from 1.5 m to 7.0 m (berths under the cockpit sole: with the cabin sole stepped down the
  mattress top is at 0.18 m, about 0.71 m below the cockpit's underside and 1.13 m below the bench,
  where the deckhead steps up under the cockpit seats and the side deck),
  saloon 7.0 to 10.25 m, owner's suite 10.25 to 13.9 m, sail locker forward. Mast at 10.0 m.
- **Rig**: mast position, spreaders, boom height (3.35 m) and the sail corners are placed so the
  published sail areas fit the published air draft.
- **Keel and rudder outlines**, saildrive position: estimated. The keel's centre (8.6 m from the
  transom, 1.4 m aft of the mast) was placed so that she carries a little weather helm close-hauled
  in the simulator (`tests/physics.test.js`).
- **Colours**: white gelcoat, grey non-skid, teak cockpit sole; walnut joinery (the standard wood,
  Cruising World), white lacquer partitions, pale oak sole, oatmeal upholstery with navy and striped
  scatter cushions.
- **Detail** (sizes from photographs, by eye): three long hull ports each side in dark surrounds
  (blinds and rails inside, curtains in the cabins); a gelcoat bulwark with an aluminium cap; halyard
  winches and clutches on the side decks beside the forward end of the cockpit, just aft of the arch (where
  the builder's photographs show them; they were on the coachroof, where the arch's feet and the sprayhood
  now are), turning blocks at the mast foot, Flemish-coiled tails, cleats, genoa tracks and
  cars, a windlass and anchor, navigation lights; helm consoles with plotters, the throttle to
  starboard; overhead lockers with LED strips along both sides of the saloon, flush fronts with
  recessed pulls, downlights; a galley with a double sink, a gimballed three-burner hob, oven, fridge
  drawers and tall fiddles; settees with seat and back cushions; hung doors (shown open); mattresses
  with duvets and pillows on every berth, upholstered headboards and reading lights; heads with a
  vessel basin, mirror, WC, and a shower with a glass screen (the owner's in its own stall, with a teak
  seat).

## Over the cockpit: arch, bimini, sprayhood

Studied from the builder's gallery (<https://www.beneteau.com/en-us/oceanis-yacht/oceanis-yacht-54>),
photographs cropped and scaled against the hull length, the freeboard at the transom, the wheels and the
people aboard. Every photograph there shows the same thing, so it is taken as the boat as delivered:

- side, under sail: <https://www.beneteau.com/sites/default/files/gmr_ocy54_1077.jpg-1900px.jpg>
- from aft and above: <https://www.beneteau.com/sites/default/files/ocy54-exterior1.jpg>,
  <https://www.beneteau.com/sites/default/files/gmr_ocy54_0069.jpg-1900px.jpg>
- from overhead (drone): <https://www.beneteau.com/sites/default/files/ocy54-exterior3.jpg>
- under the arch, looking forward: <https://www.beneteau.com/sites/default/files/ocy54_deplacement.jpg>

What they show, and what is modelled (`top.js`; the numbers are in `lines.js`: `arch`, `top`, `hood`):

- **Arch**: white composite, a thick round-to-oval section, its legs standing on the coachroof sides and
  raking aft as they rise (about 30 degrees from upright), leaning inboard a little; the top is broad fore
  and aft (about 0.55 m) and nearly flat. The mainsheet comes down to two blocks on its top. Modelled with
  its top at 2.92 m above the waterline over s = 5.75 m (the mainsheet point the simulator uses), the feet
  0.5 m further forward on the coachroof edges; section about 0.2 m across and 0.34 m fore and aft in the
  legs, flaring at the feet.
- **Bimini**: grey canvas on a stainless frame, from the after edge of the arch's top aft over the wheels to
  about 1 m from the transom; **not tapered**: in plan it is close to a rectangle (the drone photograph
  suggests it is a little wider aft than forward) with well-rounded after corners; its edges curve down,
  so it reads as a thin wing in the stern-on view; its top is nearly level, a slight sag between the arch and
  the after bow. Two clear windows in its after half, one each side. Two vertical stainless posts stand on
  the cockpit sole just forward of the helm consoles, inboard of the wheels; the after part cantilevers about
  1.4 m aft of them. Modelled 3.1 m wide aft, 2.9 m forward, from s = 1.0 to 5.55 m, 2.89 to 2.95 m above
  the waterline (1.9 m above the cockpit sole where you stand under it, 0.2 m or more under the boom and its blocks); posts at
  t = +-0.75, s = 2.45 m; windows 0.6 x 0.42 m at s = 2.1 m, t = +-0.7 m.
- **Sprayhood**: up in every photograph: grey canvas from the front of the arch's top down to the coachroof,
  a raked face with clear windows and windows in the sides. It is an option here (*Options* in the menu), on
  by default. On the real boat it runs about 2.4 m forward of the arch; here it stops at s = 7.5 m (1.5 m),
  short of the sun pads, because this model's coachroof is laid out differently.
- **Estimated**: every dimension above, by eye from the photographs (plus or minus 0.1 to 0.2 m). The
  photographs put the arch, the posts and the wheels about 0.5 to 1 m further aft relative to the transom
  than this model's cockpit has them (the real cockpit is shorter, or the coachroof longer); the arch was
  kept at the model's companionway and the bimini's after end measured from the transom.

## Built with

`shape.js` (hull and cabin shape from the numbers), `hull.js`, `deck.js`, `top.js` (arch, bimini or
composite top, sprayhood), `interior.js`, `rig.js`, `mats.js`, `assemble.js` build both this boat and the
Oceanis Yacht 60 (`src/boats/beneteau60`),
which supplies its own `lines.js`. `L.plan` picks the interior arrangement.

`hullcheck.js` is a development check, run from the browser console, that no vertex of the model
lies outside the hull skin (both boats pass with none).

Options (src/options.js): `sprayhood`, on by default.

Simulator parts: `boom`, `mainStow` (mainsheet and topping lift; the mainsail itself rolls into the
mast), `jibStow` (the self-tacking jib rolled on the forestay), `wheel` (starboard) and `wheel2`
(port). The chart plotters on the helm consoles and the instrument panel over the chart table are
marked as displays.

## Known shortcomings

- The aft cabins' arrangement was not checked against a plan; about 0.7 m over the mattress at the
  foot (1.1 m at the head, under the bench) is a guess at what the real boat gives.
- Hull windows and coachroof glazing are placed from photographs by eye.
- Doors are hung but fixed open; cabinet doors and drawers are fronts only.
- The owner's berth is 1.80 m long between the head compartment and the forward bulkhead; the
  real one is longer.
- No hull chine (Cruising World says there is none, though photographs show a crease aft).
- Mirrors are plain dark panels; nothing reflects.

## Interior pass from the builder's photographs (both boats)

Photos studied (beneteau.com, Oceanis Yacht 54 page, files under `https://www.beneteau.com/sites/default/files/`):
`ocy54-interior1.jpg` (saloon looking aft: stairs, galley, deckhead), `ocy54-interior2.jpg` … `ocy54-interior7_.jpg`
(saloon, galley, owner's cabin), `dsc06039-hdr.jpg-1900px.jpg`, `dsc06067…`, `dsc06074-hdr…`, `dsc06079…` (the darker
wood option), and the 3-cabin/2-head plan `ocy54-3cab2t.jpg`.

Published figures: saloon headroom **2.00 m** (54; 1.97–2.00 m) and **2.02 m** (60), companionway 2.00 / 2.05 m, from the
builder's provisional North American spec sheets (via web search; not seen first-hand). SAIL: "well over 6 ft".

What changed:
- **Headroom**: the deckhead lining now hangs flat at sole + `head` (lines.js; 2.00 m on the 54, 2.02 m on the 60), curving up
  in a 0.32 m white cove to the coachroof sides, where the side windows sit (`roofIn` in shape.js). Before: 2.16 m (54) and
  2.26 m (60) — the bare underside of the coachroof. The exterior is unchanged.
- Forward of TRF the owner's cabin deckhead follows the coachroof's sloping front down to the foredeck instead of a 0.4 m step
  at eye height across the cabin (`ceilY`, `section`).
- Deckhead: an oak spine down the middle between two black anodised grab rails (were stainless, hung lower), as photographed.
- **Finishes** (mats.js): light oak joinery with visible straight grain and flame figure (was walnut; every builder photo shows
  light oak); a greyer limed-oak plank sole with dark seams, so floor and furniture separate; white lacquer with a faint sheen;
  a bright white matt headlining (the boat's own, `C.liner`, used for deck and interior in place of the shared liner); glossy
  white solid-surface worktops (`C.counter`); mid-grey woven upholstery with a basket weave (was beige, close to the wood);
  grey curtains. The hull sides inside are oak panelling round the ports, as photographed.
- Companionway: thick oak treads over white lacquer risers with the step lights (were teak on walnut).

Still estimated / not done: the coachroof windows are the exterior's single tall band, where the photos show a slimmer strip
with a small opening port; galley and saloon layouts were left as they were (they match the plan in broad terms); bed,
heads and aft cabins only took the new finishes.

### Second interior pass: windows and rooms

More photos: the 60's page (<https://www.beneteau.com/en-us/oceanis-yacht/oceanis-yacht-60>), files
`https://www.beneteau.com/sites/default/files/2022-09/ocy60-int{1-v5,2,3,4,7,8,9,10,11,12,13,14}-v2.jpg` (int2: saloon and galley
looking forward, the key view) and the plan `ocy60-plan-int.jpg`; for the 54 `ocy54-interior3_.jpg` (galley), `-interior4`
(chart table and L settee), `-interior5` (looking aft: oven column, peninsula, stairs) and `gmr_ocy54_1077.jpg-1900px.jpg` (side).

- **Coachroof side windows** (deck.js, exterior and interior, both boats): the single tall glazed band became slim strips
  0.20 m deep set 0.09 m under the roof edge, each with a black-framed opening port at its forward end (`roofWin`, `roofWinH` in
  lines.js; 54: 6.1–8.55, 8.85–10.1, 10.45–11.75 m; 60: 6.9–9.55, 9.85–10.75, 11.2–12.6, 12.9–14.2 m). Inside they sit in the
  white cove of the deckhead lining. Positions by eye from the interior photos.
- **Deckhead**: the oak centre panel is now `spine` wide (54: 0.72 m, 60: 1.4 m as in ocy60-int2), cut round the hatches in it;
  rails at its edges, downlights outboard of them.
- **54 galley**: a tall oak column at the after end beside the stairs with the oven at eye level and a microwave under it, the
  counter (hob, sink) along the hull, and a peninsula with a white top at the forward end facing the saloon (photos).
- **54 saloon**: the starboard settee is L-shaped, with a return across its after end against the head's wall; the table moved
  into its corner. Hull ports show the white mullion between their two panes.
- **60 galley**: a tall stainless fridge-freezer to port at the after end, an island across the galley's after end joined to the
  starboard counter (white top, drawers facing forward), lockers on the forward bulkhead with an open lit niche and a cream
  splashback (ocy60-int2).
- **60 owner's cabin**: grey fabric hull panels (ocy60-int8/9; `C.wallFabric`). Aft cabins' forward walls are oak (int13/14).
- **LED kick strips** under every settee, galley plinth, peninsula, island and berth (all the photos).

Not done: heads are as before apart from the finishes; the 60's starboard sofa is not yet L-shaped; the owner's cabins have no
TV or vanity; the 60's owner's door is still on the centreline (the photos put it a little to port).

### Third pass: heads and owner's cabins

Photos: ocy60-int7 (owner's head: white moulded shower with a teak seat, square integrated basin, wide mirror over an oak
vanity, oak panels), ocy60-int8/9/10 (owner's cabin: grey fabric walls, upholstered bench along the hull, TV), ocy54-interior6
and dsc06079 (54 owner's cabin: oak plinth berth, low headboard, oak shelves along the hull, LED cove).

- **Heads** (all of them): square integrated white basin let into the top instead of a vessel bowl; a wider, taller mirror in an
  oak surround, a light grey-blue mirror material (`C.mirror`) instead of the dark one; a long oak locker high along the hull
  over the vanity and WC with an LED under it, reaching up to the coachroof's strip window where there is one. That locker
  closes off the bare inner coachroof side that the 54's aft head looked onto. Showers get a teak seat.
- **Owner's cabins** (`ownerFit`): an oak plinth berth with two drawers in its foot and an LED under it; one low upholstered
  headboard across the forward bulkhead with an LED strip over it and reading lights; a bench along the hull either side while
  there is room beside the berth (oak on the 54, upholstered on the 60); further forward, where the hull closes in, oak bedside
  shelves with a drawer and an LED under them; an LED cove along the top of the hull sides.
- **60 owner's cabin**: dressing table to port aft of the berth with drawers and a mirror; TV on the head's forward wall facing the
  bed; the door moved to port, t = -0.55 to +0.05 (`ownerDoor` in lines.js).
- **60 saloon**: the starboard sofa is an L, its return across the forward end towards the galley island, with an oak arm; the
  low table sits in its corner.

Doubts: the bow is too narrow at the berth's head for real bedside tables, so they are shelves on the hull; the TV position and
the dressing table are from the photos' hints, not from a plan; heads' WC and shower positions are unchanged from before.
