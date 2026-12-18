# Melges 15: sources, choices and accuracy

## Version modelled

The Melges 15 (Reichel/Pugh design 289, 2020): two-person planing dinghy with a deep,
self-draining open cockpit and open transom, side tanks to sit on and hike from, an
aluminium daggerboard, a kick-up rudder with tiller and extension, a deck-stepped mast
with swept spreaders and no backstay, a high boom, and an asymmetric spinnaker on a
retracting bowsprit (shown run out).

## Sources

| Figure | Value | Source |
|---|---|---|
| LOA, beam | 4.57 m (15 ft), 1.68 m (5 ft 6 in) | Melges; Wikipedia "Melges 15"; US Sailing one-design profile |
| Draft, board down | 0.79 m (2 ft 7 in) | Melges, Wikipedia |
| Weight, rigged without sails | 104 kg (230 lb) | US Sailing, Wikipedia |
| Sail areas | main 8.7 m², jib 3.7 m², asymmetric spinnaker 14.5 m² | Melges, Wikipedia |
| Crew | two; ideal combined weight 275 to 350 lb (125 to 159 kg) | US Sailing |

No mast height, I, J, P, E or LWL was found.

## Traced, estimated, left out

- Nothing was traced: no scaled drawing was available. The hull is shaped to the
  published LOA, beam and the look of the boat in photos (plumb bow, vertical open
  transom, beam carried well aft, flat run), and fitted so that the simulator floats her
  at her weight plus crew (depth scale 1.01).
- Estimated: LWL (4.4 m), freeboard, the side-tank width, floor height, the daggerboard
  position (case just aft of the mast), the rudder (0.72 m deep), every spar dimension
  (gooseneck 1.38 m above the waterline, masthead 6.6 m, sprit 1 m beyond the bow).
- Sailing (`src/sail/specs.js`, `melges15`): displacement is the rigged hull, about 6 kg
  of sails and a crew of two of 141 kg (310 lb, the middle of the class's range). A
  dinghy's stability comes from her crew hiking out, which the simulator cannot move;
  `kg` (-0.65 m) stands for it. It cannot go lower: with the centre of gravity below
  the board's tip she would stand upright on it when she dries out. Even so she heels
  more than a well-sailed dinghy (16 to 19° close-hauled in 12 kn, where a crew would
  keep her nearly flat).
- The board's "up" (`draftUp` 0.3 m) is how far a crew raises it while sailing, not out
  of the case: pulled right up, the hull alone cannot hold her downwind.
- `residuary` (est) is a planing dinghy's resistance curve: a hump near Froude number
  0.55, then flat as she rises on to the plane.
- There is no engine; the `engine` entry (0.6 kW) stands for a paddle.
- Left out: the spinnaker chute and its sock, control lines, ratchet block detail,
  the bailer, the boom's Gnav vang strut (drawn as a plain vang), sail numbers.
- An open boat: no interior, no `saloon` place and no `dry` outline (the floor is above
  the waterline and closed beneath). Eight places, all on deck.

## Checks

- Polars: 5.2 kn at 45° true in 12 kn; 8.1 kn at 105° and 8.7 kn at 120° in 16 kn, and
  over 10 kn reaching in 20 kn under the spinnaker. Planes from about 14 to 16 kn of wind.
- `tests/run.sh`: floats on her marks, needs weather helm (board well forward), tacks,
  gybes, slips sideways with the board up and is no slower downwind with it up, dries out
  on her side.
