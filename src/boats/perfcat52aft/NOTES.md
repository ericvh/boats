# Performance cat 52, aft helm

Owner's version: three cabins and three heads, the owner's suite filling the starboard hull. Loads at
`?boat=perfcat52aft`. 98,160 triangles, 36 materials, 16 places.

## Which boat this is

Not the Performance cat 52 (`perfcat52`) in another trim, but another builder's boat of the same length:

| | `perfcat52aft` | `perfcat52` |
|---|---|---|
| Wheel | Outside, on the starboard side deck at the cockpit, on a pedestal that swings inboard | Inside, at the front of the saloon |
| Forward cockpit | None | Yes |
| Keels | Daggerboards, 1.07 to 2.30 m draft | Fixed mini-keels, 1.56 m |
| Hull length, beam | 15.73 m, 7.89 m | 15.80 m, 7.44 m |
| Light weight | 12.8 t | 13.0 t |
| Jib | Self-tacking | Solent |

## How far to trust it

| What | Basis |
|---|---|
| Length, waterline, beam, draft, air draft, light weight, sail areas, engines, tanks | Published |
| Saloon headroom (1.98 m), width of the after berths (1.60 m) | Published |
| What is where: helm, winches, galley, chart table, dinette, cabins, heads | Written descriptions in published tests |
| Shape of the bows, the three panes in each topside, side windows, helm, console, benches, saloon and cockpit finishes, white spars and beams | Published photographs, by eye |
| Every position along and across the boat, every other height, the hull sections | **Estimated** |
| Small fittings and joinery details | **Assumed**, in the manner of the Performance cat 50 |

**No drawing of her was found.** Positions come from the descriptions, the published totals and the proportions of
the Performance cat 50, a boat of the same beam whose drawings were traced. Rooms are in the right order and about the
right size; do not measure from them.

Scaled roughly from one near-broadside photo, the real boat differs from the model in ways left as they are:

- Her decks are higher: about 2.2 m above the water amidships, against 1.9 m here.
- Her helm, console and after cabins stand about a metre further aft, and the cockpit is shorter.
- Her stern steps start further aft.

Several pieces (small fittings, cushions, rudders, finishes) are shared with `perfcat50` and `cruisingcat50`.

## Dimensions used

- Hull length 15.73 m, 16.00 m with the bowsprit; waterline 15.71 m; beam 7.89 m; draft 1.07 / 2.30 m; air draft 23.05 m
- Light 12,800 kg, loaded 15,700 kg; fuel 550 l, water 430 l; two 50 hp engines
- Mainsail 95 m², self-tacking jib 44.6 m², gennaker 140 m², asymmetric spinnaker 211 m²

Sources disagree: light weight from 12.2 to 12.8 t, maximum from 15.7 to 16.7 t, jib from 40 to 44.6 m², gennaker
from 140 to 160 m². The heavier light weight and the sails that the testers list are used.

Not published, as they come out in the model: saloon and cockpit floor 1.0 m above the water, cabin floors 0.12 m
below it, bridgedeck clearance 0.88 m.

## Sailing

Three published test speeds are in `TRIALS` (`src/sail/specs.js`):

| | Simulator | Reported |
|---|---|---|
| 13.5 kn at 50°, jib | 8.9 kn | 7.4 to 8.0 |
| 15 kn at 120°, gennaker | 10.6 kn | 9 to 12 |
| 12 kn at 150°, spinnaker | 8.1 kn | 8 to 9.5 |

She is about 16% fast close-hauled; the tester had a 0.5 m sea, the simulator flat water. Another test's 6.1 kn in
10 kn and 9.2 kn in 14 kn are not used, for want of the angle.

## Left out

- The optional tiller to port, the overlapping genoa (58 to 60 m²), the four-cabin layout.
- Name and logos; the opening panel in the bimini over the helm.

## Checks

- Loads with no errors; every place and ten other views looked at, the outside, helm, cockpit and saloon beside photographs.
- All 16 places reached on foot from the cockpit by script, with the viewer's own rule for steps.
- `tests/clearance.js`: the boom stops 0.7° short of the shrouds. Sails touch spreaders, shrouds and radar at some
  angles, much as on the Performance cat 50.
- `physics.test.js`, `polars.check.js`, `harbor.check.js`, `fleet.check.js` and `moor.check.js` pass.
- Exports for the Vision Pro app; the conversion after that needs a Mac and was not run.
- Not checked in a headset.
