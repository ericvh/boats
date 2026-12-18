# Melges 15: sources, choices and accuracy

## Version modelled

The Melges 15 (Reichel/Pugh design 289, 2020): two-person planing dinghy with a deep,
self-draining cockpit behind a closed transom (two scuppers with rubber flaps, two
stainless bailers in the floor), side tanks to sit on and hike from, a centreline
backbone that carries the daggerboard trunk and tapers down aft to the mainsheet's swivel
ratchet block, an aluminium daggerboard, a kick-up rudder in an aluminium cassette with
tiller and extension, a deck-stepped mast with swept adjustable spreaders and no
backstay, a high boom with the Gnav vang (strut from the mast down to a car on the boom),
and an asymmetric spinnaker on a retracting bowsprit (shown run out through its deck
guides), launched from a bag at the front of the cockpit by a single line that hoists
the sail and runs the sprit out.

Deck gear: hiking straps for crew and helm, pin-stop jib tracks on the tanks with the
sheets crossing to ratchet blocks on stand-up boots, spinnaker sheet ratchet blocks aft,
cunningham and outhaul cams on the backbone, turning blocks at the mast foot and the
single line's block at the transom.

## Sources

| Figure | Value | Source |
|---|---|---|
| LOA, beam | 4.57 m (15 ft), 1.68 m (5 ft 6 in) | Melges; Wikipedia "Melges 15"; US Sailing one-design profile |
| Draft, board down | 0.79 m (2 ft 7 in) | Melges, Wikipedia |
| Weight, rigged without sails | 104 kg (230 lb) | US Sailing, Wikipedia |
| Sail areas | main 8.7 m², jib 3.7 m², asymmetric spinnaker 14.5 m² | Melges, Wikipedia |
| Crew | two; ideal combined weight 275 to 350 lb (125 to 159 kg) | US Sailing |
| Deck layout (closed transom, backbone, Gnav, single-line kite, bag, cross-sheeted jib) | as above | Sailing World Boat of the Year review (2022); Melges product pages |

No mast height, I, J, P, E or LWL was found.

## Traced, estimated, left out

- Nothing was traced: no scaled drawing was available. The hull is shaped to the
  published LOA, beam and the look of the boat in photos (plumb bow, vertical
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
- Earlier versions of this model had an open transom; photos and the review show it
  closed, with scuppers. The jib lead (`fit.lead` 0.6, `leadAft` 2.38 in
  `src/sail/specs.js`) is on the tank-top tracks.
- Fitting positions and sizes are estimated from photos.
- Left out: the douser line's run inside the bag, the jib's furler (if fitted), the
  spinnaker sheets when the kite is stowed, sail numbers (the simulator draws those).
- An open boat: no interior, no `saloon` place and no `dry` outline (the floor is above
  the waterline and closed beneath). Eight places, all on deck.

## Checks

- Polars: 5.2 kn at 45° true in 12 kn; 8.1 kn at 105° and 8.7 kn at 120° in 16 kn, and
  over 10 kn reaching in 20 kn under the spinnaker. Planes from about 14 to 16 kn of wind.
- `tests/run.sh`: floats on her marks, needs weather helm (board well forward), tacks,
  gybes, slips sideways with the board up and is no slower downwind with it up, dries out
  on her side.
