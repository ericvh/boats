# Beneteau Oceanis Yacht 60: notes

## Version modelled

The standard boat: **3 cabins, 3 heads**. The owner's suite is forward, with its head and shower
to starboard at the entrance, a wardrobe to port and a big forward-facing berth. The galley spans
the full beam forward of the saloon: refrigeration and storage to port, sink, hob, oven and
dishwasher to starboard. The saloon has the dining table (seats six) with a U settee to port, and
a sofa with a low table to starboard; the curved chart table is to starboard aft. Aft, two mirror-image
double cabins: the port one has its own head and shower, the starboard one shares the day head,
whose door opens near the foot of the companionway. Rig: standard in-mast furling mast (24.5 m air
draft), self-tacking jib. Keel: standard deep keel (2.65 m).

Not modelled: the optional skipper's cabin forward (the sail locker is closed off instead), the
shallow keel (2.20 m), the classic-mast performance rig and the twin-single option in the starboard aft
cabin. The garage is open with a jet tender in it, the bathing platform lowered (folded up in the
simulator). Over the cockpit she has the composite top with its canvas sliding roof, and the sprayhood up
(an option, on by default): see *Over the cockpit* below.

## Sources

| Figure | Value used | Source |
|---|---|---|
| Length overall | 18.80 m | builder press release (SAIL-WORLD), Yachting World |
| Hull length | 17.64 m | same |
| Waterline length | 16.9 m | **est**: not published; about 96% of the hull length, as on the 54 |
| Beam | 5.30 m | same |
| Draft | 2.65 m standard, 2.20 m shallow | same |
| Light displacement | 21,500 kg | same |
| Ballast | 5,000 kg standard (5,650 kg shallow) | SAIL-WORLD |
| Mainsail, in-mast furling | 77 m2 (98 m2 classic mast) | SAIL-WORLD |
| Self-tacking jib | 62 m2 | SAIL-WORLD |
| Genoa 109% | 82 m2 (classic-mast boat) | SAIL-WORLD |
| Code 0 | 125 m2 (in-furling mast boat) | SAIL-WORLD |
| Air draft | 24.5 m standard | SAIL-WORLD |
| Engine | 150 hp, shaft drive | SAIL-WORLD |
| Layout | as above | Yachting World test, SAIL-WORLD |
| Cockpit | twin helms, two identical tables and sunbathing areas, arch carrying the mainsheet and bimini, tender garage for a 2.8 m jet tender | SAIL-WORLD, Yachting World |
| Sailing | about 7.5 kn at 50 deg in 12 kn; 8.3 kn at 45 deg in 15 kn | Yachting World |

The builder's own pages (beneteau.com) refused automated fetches, so no builder drawing was traced.
Sources disagree on displacement (sailwiki 22,000 kg; keelindex about 30,000 kg, which looks like a
loaded figure); 21,500 kg from the builder's release is used.

## What is traced, what is estimated

Nothing is traced from a drawing. The hull lines are the 54's, stretched to the 60's hull length
and beam and deepened about 10% so that the canoe body displaces about the published weight
(19.8 m3 against about 20.2 m3 wanted). Heights: cockpit sole 1.0 m, sheer 1.46 m aft to 1.87 m at
the stem, coachroof crown 2.28 m, saloon sole -0.05 m, owner's cabin +0.12 m. Stations: cockpit and
coachroof aft face at 6.0 m, aft cabins 1.6 to 7.7 m (sole at -0.30 m, a step down from the lobby;
the mattress top is about 0.76 m below the cockpit's underside, 1.18 m below the benches), heads aft
7.7 to about 9.2 m, saloon to 11.55 m, galley 11.55 to 12.95 m, owner's suite 12.95 to 16.45 m (the
forward bulkhead was moved 0.4 m forward in the detail pass so that the island berth is 1.80 m long). Mast at 11.0 m; keel centre at 9.6 m (placed for a little weather helm close-hauled). Keel, rudder,
rig geometry, windows and colours: estimated as for the 54 (see `../beneteau54/NOTES.md`).

## Over the cockpit: the composite top

Studied from the builder's gallery (<https://www.beneteau.com/en-us/oceanis-yacht/oceanis-yacht-60>),
photographs cropped and scaled against the hull length (17.64 m), the freeboard at the transom, the wheels
and the people aboard. Every photograph there shows the same top, on boats with both rigs, so it is taken
as the boat as delivered (the earlier model's canvas bimini was a guess):

- side, at anchor (the clearest for heights and stations): <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext13.jpg>
- side, under sail: <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext1.jpg>
- from forward and above: <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext6.jpg>,
  <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext5.jpg>
- from aft and above: <https://www.beneteau.com/sites/default/files/2023-02/oceanis-yacht-60-ext05.jpg>,
  <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext2.jpg>
- from overhead (drone, the canvas roof slid open): <https://www.beneteau.com/sites/default/files/2024-03/DJI_0190.jpg>
- the arch's leg close to: <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext10.jpg>,
  <https://www.beneteau.com/sites/default/files/2022-12/oceanis-yacht60-ext811.jpg>

What they show, and what is modelled (`../beneteau54/top.js`; the numbers are in `lines.js`: `arch`, `top`, `hood`):

- **A rigid composite top, one piece with the arch.** Flat, about 3.25 m above the waterline (photo: 3.27);
  a white frame with a deep fascia all round (about 0.28 m; photo 0.29), a dark slot along each side of the
  fascia, the fascia thinning to a wedge over the last metre aft. The middle is a grey canvas sliding roof
  with transverse seams (the drone photograph shows it slid open, leaving the frame's side rails). Modelled
  with the frame's rails 0.25 m wide.
- **Plan**: **not tapered** like the Dufours' tops: close to a rectangle, about 3.3 m wide (photo: 3.1 to
  3.3 m, 0.62 of the beam), the after corners well rounded. Modelled 3.44 m wide forward and 3.32 m aft
  (the legs stand on this model's coachroof, which is wider than the real one there).
- **Length**: from the arch aft over the wheels and the helm seats to about 0.9 m from the transom (photo:
  0.93 m). Modelled from s = 0.95 m to the front of the arch at 6.61 m.
- **Supports**: forward, the arch's legs: vertical white blades about 0.4 m fore and aft, flush with the
  fascia, a grab handle on the outboard face; aft of each leg a triangle of tinted glass in a white frame
  (photo: 0.6 m along the base, 0.86 m tall, its base on the cockpit coaming). Aft, two vertical stainless
  posts on the cockpit sole at the after ends of the cockpit tables (photo: 2.4 to 2.9 m from the transom),
  the top cantilevering about 2 m beyond them. Modelled: legs at |t| = 1.66 m, s = 6.15 to 6.55 m, on the
  coachroof's after end; posts at t = +-0.85, s = 2.95 m, with a stainless bar across under the canvas.
- **Mainsheet**: down to the front of the top (two blocks either side of the middle, at s = 6.35 m).
- **Clearances**: 1.96 m above the cockpit sole under the fascia, 2.2 m under the canvas; the boom's
  underside is about 0.17 m above the top (0.11 m to its mainsheet block).
- **Sprayhood**: up in every photograph, grey canvas from under the front of the top down to the coachroof,
  a large raked face of four windows, windows in the sides. An option here, on by default; it stops at
  s = 8.15 m, short of the sun pads (the real one is longer).
- **Estimated**: every dimension above, by eye from the photographs (plus or minus 0.1 to 0.2 m). As on the
  54, the photographs put the arch, the posts and the wheels about 1 to 1.5 m further aft relative to the
  transom than this model's cockpit has them, and the real coachroof's after end is lower (about 1.85 m
  above the waterline against 2.17 m here), so the real legs are taller. The arch was kept at this model's
  companionway; the triangle of glass therefore starts at the coachroof's height and overhangs the forward
  end of the bench instead of standing on the coaming.

## Built with

This folder holds only the 60's numbers (`lines.js`), its places (`index.js`) and these notes;
the model is built by the shared code in `src/boats/beneteau54/` (`assemble.js` and the files it
calls), with `L.plan = '60'` choosing this boat's interior.

## Detail

The fit-out, deck gear and outside details (bar the top over the cockpit, above) are the 54's (see
`../beneteau54/NOTES.md`): two long hull
ports each side here (saloon and owner's cabin), overhead lockers, the C-shaped galley with a hood over
the hob, the curved chart table with its plotter and switch panel, settees and the dinette with
cushions, hung doors, dressed berths, the three heads with WC, basin, mirror and shower. The port aft
head is entered from its cabin through a door in its after wall, so its WC faces outboard against the
inboard wall and the door opens into the cabin.

## Known shortcomings

The same as the 54's: the aft cabins not checked against a plan, windows placed by eye, doors fixed
open, plain mirrors. The port aft head is tight between its door, WC and shower.

## Interior pass (see ../beneteau54/NOTES.md, *Interior pass*)

Saloon headroom 2.02 m (companionway 2.05 m) from the builder's provisional spec sheet; the deckhead lining now hangs at
sole + 2.02 m (was 2.26 m to the bare coachroof underside). Same oak, sole, lacquer, headlining, worktop and fabric finishes,
oak deckhead spine and black rails as the 54.

Third pass (heads, owner's cabin, L sofa, owner's door at t -0.55..+0.05): see ../beneteau54/NOTES.md, *Third pass*.
