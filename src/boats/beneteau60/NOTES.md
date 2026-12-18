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
shallow keel (2.20 m), the classic-mast performance rig, the hardtop (a canvas bimini is rigged
instead) and the twin-single option in the starboard aft cabin. The garage is open with a jet tender
in it, the bathing platform lowered (folded up in the simulator).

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

## Built with

This folder holds only the 60's numbers (`lines.js`), its places (`index.js`) and these notes;
the model is built by the shared code in `src/boats/beneteau54/` (`assemble.js` and the files it
calls), with `L.plan = '60'` choosing this boat's interior.

## Detail

The fit-out, deck gear and outside details are the 54's (see `../beneteau54/NOTES.md`): two long hull
ports each side here (saloon and owner's cabin), overhead lockers, the C-shaped galley with a hood over
the hob, the curved chart table with its plotter and switch panel, settees and the dinette with
cushions, hung doors, dressed berths, the three heads with WC, basin, mirror and shower. The port aft
head is entered from its cabin through a door in its after wall, so its WC faces outboard against the
inboard wall and the door opens into the cabin.

## Known shortcomings

The same as the 54's: the aft cabins not checked against a plan, windows placed by eye, doors fixed
open, plain mirrors. The port aft head is tight between its door, WC and shower.
