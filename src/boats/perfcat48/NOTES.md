# Performance cat 48: sources, accuracy and omissions

Layout modelled: the three-cabin, two-head **owner's version** with daggerboards. The owner's suite fills the starboard
hull (berth forward, locker in the bow, desk and lockers amidships, bathroom aft); the port hull has a double forward, separate WC and
shower rooms amidships and a double aft. The galley is to port, the lounge to starboard and the nav station forward to port. The
swinging helm wheel is shown **raised**, at the upper helm.

## How she is built

The Performance cat 50 is the boat that replaced this one, on the same hulls and beam, 0.54 m longer. Its model already took its deck
plan and all its heights from **this** boat's drawings, and found the extra length to be at the stern
(`../perfcat50/NOTES.md`, "older sister"). So this model is made by the Performance cat 50's modules, and:

- everything forward of the first transom step moves 0.54 m aft, and the swim platforms are drawn in by as much (`lines.js`, `sister.js`);
- the rig above the spreaders is closed up to this boat's air draft;
- the saloon is built the other way round, with the stairs that belong to it: the after stairs go down to starboard, the forward ones to port;
- the later boat's own novelties are left off: the hinged stern door, the opening windscreen ports, the panels let into the hardtop. Four panels stand on the roof instead;
- joinery, canvas and cloths are her own (`finishes.js`).

A change to the Performance cat 50's modules therefore changes this boat too.

## What you can trust

| Part | Basis | Expected error |
|---|---|---|
| Length, beam, draft, air draft, tanks, sail areas | Published | as published |
| Which side the galley, lounge, nav station and cabins are on | Three independent reviews agree | as published |
| Deck gear, sheer, window band, cabin and hardtop | This boat's own deck plan and profile, by way of the Performance cat 50 | about 10 cm |
| **Furniture, bulkheads, stairs and berths** | **Carried over from the Performance cat 50's plan**, moved 0.54 m and, in the saloon, mirrored | not verifiable; no plan of this boat could be opened |
| Swim platforms, rudders | Estimated | shape only |
| Hull headroom, berth and seat heights | Estimated, as on the Performance cat 50 | 10 cm or more |

Anyone for whom headroom, berth length or step height matters should measure the real boat.

## Published figures

LOA = LWL 14.71 m, beam 7.90 m, draft 1.16 m boards up / 2.20 m down, air draft 21.76 m, fuel 2 x 400 l, water 2 x 390 l, engines 2 x 45 hp,
greatest load 15,000 kg, headroom 6'10" (2.08 m, as the saloon is modelled).

Figures on which the sources disagree:
- Displacement: 11,315 kg light (designer), 11,500 (launch release, YACHT), 13,300 (later brochure). `SPEC` uses 11,500.
- Mainsail 89.6 m² (designer, YACHT, a sail inventory) or 94.47 m² (launch release, later brochure). 89.6 is used.
- Self-tacking jib 43.5 or 36.25 m². The designer describes it as an 82% jib and counts the foretriangle in full in the total of 133.1 m²; 82% of 43.5 is about 36, so
  43.5 is taken as the foretriangle and 36.25 as the sail.
- Screecher 72.9 or 88.7 m²; 72.9 is used. Spinnaker 183.1 or 184.3 m².
- Air draft 21.76, 21.92 or 22.20 m.
- Bridgedeck clearance is given as 0.81 m; the model has 0.88 m, as on the Performance cat 50. Bow freeboard is given as 2.00 m; the model has 1.85 m at the side deck and 2.02 m on the foredeck.
- One summary of a review puts the galley to starboard; three reviews put it to port.

## Sailing

SAIL reports 8.6 kn in 12 kn of wind just aft of abeam. The physics gives 8.6 kn under main and jib at 100 degrees true.
Hull lines are the Performance cat 50's moved to these stations, and 0.10 m shallower: as drawn they hold 14.7 t, near her full
load, so at her light 11.5 t she would float that much higher. Only the physics has this; the model's hull is as drawn. `src/sail/specs.js` marks what is published.

## Colours

Zebrawood joinery is reported for the first boats, white hulls for most, and grey canvas for a later one. The shades, the cloths and their
patterns are chosen here, not measured from photographs.

## Sources

Read: designer's project page and launch release; builder's later brochure (text only); SAIL, YACHT, Cruising World, Sailing World and Sailing Magazine (Perry on Design) reviews; a broker's walkthrough of
a 2021 boat and two sales listings; Seahorse and SAIL on what the longer boat changed. Photographs and plans could not be opened from where
this was made, so nothing here has been compared with a picture of the real boat.

## Left out

As on the Performance cat 50. Also: this boat's own daggerboard line leads, the loose boards that close the transom offshore, the fixed-keel and four-cabin versions.

## Checks

`tests/run.sh`, and `tests/clearance.js` in the browser: the sails and sheets touch her where they touch the Performance cat 50 and nowhere new of note,
and the boom meets the shrouds at 59 degrees (`boomMax` 58). Every place to stand has a floor at its height, and the routes between them were walked.
She has not been looked at in a headset, or in the Vision Pro app.
