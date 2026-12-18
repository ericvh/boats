# Beneteau Oceanis Yacht 54: notes

## Version modelled

The standard owner's three-cabin boat: **3 cabins, 2 heads**. The owner's suite is forward,
with its head to starboard and a separate shower to port; two double cabins aft, under the
cockpit, share a head on the starboard side aft. The galley runs along the port side of the
saloon; the chart table and an L settee round the saloon table are to starboard. Rig: the
standard in-mast furling mast (24.0 m air draft) with a self-tacking jib. Keel: the standard deep
cast-iron fin with a bulb (2.50 m).

Not modelled: the 3-cabin / 3-head plan (a third head aft to port, which shortens the galley),
the crew cabin that can replace the forward sail locker, the shoal keel (1.85 to 1.95 m), the
performance (classic) rig, the bimini and hardtop, the tender garage's inside.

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
  coachroof crown 2.18 m, saloon sole -0.05 m (about 2.15 m headroom under the coachroof), owner's
  cabin sole +0.12 m.
- **Stations**: cockpit and coachroof aft face at 5.4 m from the transom, companionway 1.0 m long,
  aft cabins from 1.5 m to 7.0 m (berths under the cockpit sole, about 0.5 m clear above the mattress),
  saloon 7.0 to 10.25 m, owner's suite 10.25 to 13.9 m, sail locker forward. Mast at 10.0 m.
- **Rig**: mast position, spreaders, boom height (3.35 m) and the sail corners are placed so the
  published sail areas fit the published air draft.
- **Keel and rudder outlines**, saildrive position: estimated. The keel's centre (8.6 m from the
  transom, 1.4 m aft of the mast) was placed so that she carries a little weather helm close-hauled
  in the simulator (`tests/physics.test.js`).
- **Colours**: white gelcoat, grey non-skid, teak cockpit sole; walnut joinery (the standard wood,
  Cruising World), white lacquer partitions, pale oak sole.

## Built with

`shape.js` (hull and cabin shape from the numbers), `hull.js`, `deck.js`, `interior.js`, `rig.js`,
`mats.js`, `assemble.js` build both this boat and the Oceanis Yacht 60 (`src/boats/beneteau60`),
which supplies its own `lines.js`. `L.plan` picks the interior arrangement.

Simulator parts: `boom`, `mainStow` (mainsheet and topping lift; the mainsail itself rolls into the
mast), `jibStow` (the self-tacking jib rolled on the forestay), `wheel` (starboard) and `wheel2`
(port). The chart plotters on the helm consoles and the instrument panel over the chart table are
marked as displays.

## Known shortcomings

- The aft cabins' berths lie under the cockpit with little room above them; real boats have more,
  and the real aft cabins' arrangement was not checked against a plan.
- Hull windows and coachroof glazing are placed from photographs by eye.
- No doors are hung; doorways are open.
- The head compartments are simplified (basin, toilet, mirror, shower), and there are no
  overhead lockers in the saloon.
