# Balance 464: sources, accuracy and omissions

**The builder has not published a layout drawing of the 464.** Its own 464 page shows the plans of
the smaller Balance 442. This model takes the 464's structure from 464 material, and the furniture
from the 442 plan moved to fit it. Read the table below before relying on any measurement.

The boat is real and the name is the builder's: **Balance 464**. Hull no. 1, *Hello World*, was
launched in November 2026. It is sold as the 464 CC ("Carbon Core") and 464 CX ("Carbon Cross"),
with an optional hybrid drive. *Hello World* is a CX hybrid.

Layout modelled: the **owner's version**, three cabins and two heads. The owner's suite fills the
starboard hull (berth forward, desk and lockers amidships, WC, vanity and shower aft). The port hull
has a double forward, a shared head amidships and an aft cabin that doubles as an office. The
VersaHelm wheel is shown **raised**, at the upper helm. Lowered, it swings inboard to the lower helm
seat, at roughly t 1.0, s 4.7; that position is estimated.

## What you can trust

| Part | Basis | Expected error |
|---|---|---|
| Length, beam, draft, air draft | Published for the 464 | as published |
| Bridgedeck clearance (0.87 m) | Published for the 464, 0.832-0.899 m | about 4 cm |
| Bulkhead positions along the boat, daggerboard cases | Traced from 464 structure views | about 5 cm |
| Sheer, roof, saloon sole, door heads, hull width at the bulkheads | Traced from 464 structure views | about 8 cm |
| Topside profile, reverse bow, window band, transom steps | Read from a side-on photo of hull no. 1 | about 20 cm |
| Which furniture is where, finishes, fittings | Checked against photos of hull no. 1 | position only |
| **Exact furniture positions, stairs, deck gear, hardtop outline, helm opening, rig base** | **Carried over from the 442**, moved 0.69 m forward | probably under 10 cm, not verifiable |
| **Hull headroom, berth sizes, seat and counter heights** | **Estimated** | **could be 10 cm or more out** |
| **Height of everything relative to the water** | **Estimated**: no source shows the waterline on the structure | about 10 cm |
| Underwater shape, sections between bulkheads | Estimated | shape only |
| Solar panels, length of each hull window | Estimated | number and size are guesses |

Headroom as modelled. None of these is published except the shower, where the builder says it suits
people up to about 6'4" (1.93 m):

| Place | Modelled |
|---|---|
| Cockpit and saloon | 2.10 m; 2.04-2.07 m at the galley and nav station |
| Hull passages, forward cabins, shared head | 1.95-1.96 m |
| Port aft cabin and owner's WC, under the cockpit coaming | 1.87 m |
| Owner's shower | 1.94 m |
| Above the forward berth decks | 1.04 m |

Forward berths are modelled 2.02 x 1.55 m. The bunk in the port aft cabin is 1.42 m across the boat
by 0.91 m, as a day bed; the builder says it converts to a double, which is not shown.

Anyone for whom headroom, berth length or step height matters should measure the real boat.

## How the 464 was placed

- The builder publishes two perspective views of the 464's internal structure. The camera position of
  each was solved separately from known dimensions. They agree, with a worst miss of 8.5 px in
  images about 2500 px wide.
- That gives these stations, in metres forward of the stern: 3.58, 4.34, 5.19 (cockpit bulkhead),
  6.97-7.70 (daggerboard), 8.64 (forward saloon bulkhead), 10.86 (bow locker bulkhead).
- The same bulkheads on the 442 plan are 0.69 m further aft. So the extra length is all in the
  transom steps, and **s464 = s442 + 0.69**.
- One difference was found: the forward cabins are 0.43 m longer on the 464 (2.21 m against 1.78 m).
- Anything else that changed between the two boats, and shows in neither the structure views nor the
  photos, will be wrong here.

Vertical stack, metres above the waterline (`lines.js`): hull sole -0.13, shower pan -0.20,
bridgedeck underside 0.87, saloon and cockpit sole 0.95, worktops 1.85, window sill 2.04, window
top 2.76, foredeck 1.98, upper helm floor 1.88, saloon ceiling 3.05 at its highest.

## Published figures

LOA = LWL 14.19 m, beam 7.60 m, draft 1.14 m boards up / 2.27 m down, air draft 21.61 m, maximum
load 17,550 kg, fuel 2 x 400 l, davits for a tender up to 3.5 m.

Figures on which the sources disagree:
- Displacement: 10,800-11,900 kg cruise equipped (builder), 11,500-12,500 kg (older and French pages). `SPEC` uses 11,900.
- Mainsail 79.76 or 76.76 m²; self-tacking jib 40 or 37.69 m²; total 119 or 123.7 m².
- Water 2 x 390 or 2 x 350 l. Engines 2 x Yanmar 3JH40 or 4JH45.

## Sources

Builder:
- Model page: https://balancecatamarans.com/464-2/
- Hull no. 1: https://balancecatamarans.com/inside-hello-world-the-first-balance-464/
- Factory article: https://balancecatamarans.com/inside-the-build-a-walk-through-the-cape-town-factory-with-the-new-464-and-502/
- Brochure: https://balancecatamarans.com/wp-content/uploads/2026/08/B464-Online-Brochure.pdf
- 442 page: https://balancecatamarans.com/442-4/

Traced or viewed, all under https://balancecatamarans.com/wp-content/uploads/ :

| File | Shows | Used for |
|---|---|---|
| `2024/09/Balance-464-Carbon-ISO-View-of-Internal-Structure-Looking-Fwd-to-Port.jpg` | **464** structure | bulkheads, heights, hull sections |
| `2024/09/Balance-464-Carbon-ISO-View-of-Internal-Structure-Looking-Aft-to-Port.jpg` | **464** structure | the same, as a cross-check |
| `2024/10/Balance-464-Carbon-V3.jpg`, `2024/09/BC-Conf-02-Mod-01-464-Marketing-03`, `-04`, `2024/10/...Marketing-01` | **464** renders | deck and cockpit arrangement |
| `2026/11/balance464{cockpit,salon,port,starboard,deck}-*.jpg` | **464** hull no. 1 | colours, fittings, checking the layout |
| `2022/12/442-3-Cabin-InteriorC-4.png` | **442** interior, though the 464 page shows it | furniture positions, +0.69 m |
| `2022/12/442-Deck-Plan-C-1.png` | **442** deck, though the 464 page shows it | deck gear, +0.69 m |
| `2022/10/Balance_442_Drawing.svg` | **442** side profile | rig |
| `2025/08/Deck-Layout-scaled.jpg` | the larger 540, going by its proportions | not used |

Independent:
- https://www.multihulls-world.com/news-catamaran-trimaran/balance-464-cc-carbon-structure
- https://www.seahorsemagazine.com/article/may-2026/significantly-faster-and-more-liveable ("The 442 became the 464")
- https://www.multihull.fr/en/pages/multihulls-for-sale/balance-464.html
- https://www.balancecatamarans.fr/pages/modeles/balance-464.html

No 360-degree tour was found, so the interior was checked against still photos only.

## Colours

Finishes follow hull no. 1, *Hello World*. They are one owner's choices; another 464 may differ.
Method: median colour of a patch of each surface, corrected against a white surface in the same
photo, then a value picked by eye within the spread. Treat them as close, not as paint references.
Values are at the top of `finishes.js`. Every texture is drawn procedurally and no photograph is in
the model; the textile patterns are generic stripes and waves.

Frames measured (`2026/11/balance464...`): cockpit-1-11, 1-12, 1-17, 1-23; salon-1-2, 1-3, 1-43,
1-52, 1-59; port-1-3, 1-8, 1-45; starboard-1-10, 1-31, 1-39; deck-1-54.

No measurement was recorded for the antifouling, sail bag, headlining and net; those are matched by eye.

## Departures made on purpose

- The top step of each companionway sits 6 cm (port) and 16 cm (starboard) further outboard than on
  the 442 plan, and the forward berth steps about 10-30 cm, so that they clear the hull side.
- The mast stands at s 8.92, not 8.82, so that it clears the windscreen.
- Mirrors are pale panels. The shared mirror material reflects the sky, not the room.
- Doors are left out of their frames so that the rooms can be walked through. The cockpit doors are
  shown folded.

## Left out

- The second saloon roof hatch: the builder's text says two, the photo shows one, one is modelled.
- The aft cabin's conversion to a double, the grill with its lid open, the pop-up transom gate.
- Anchor, windlass and chain; tender; name and logos; wet locker vent; the "skylight" in the saloon
  floor that the builder mentions.
- Whatever is behind locker fronts. The position of the washer-dryer, switchboard and systems
  cupboard is inferred from text and photos.

## Checks

- Loads with no console output: 72,000 triangles, 36 materials, 16 places.
- Every place viewed from its starting position; the hull rooms and both stairs in several directions; the
  underside of the bridgedeck from ahead and astern.
- 17 routes walked by script in both directions: cockpit, saloon, both hulls, every cabin and head,
  both bow lockers, upper helm, both side decks, trampoline, bows, both transoms.
- Every interior surface below the bridgedeck, from the aft cabins to the bow lockers, compared by script
  with the hull shape: nothing pokes through.
- Not checked in a headset.

## Suggestions for the shared viewer

- `places` could take a `pitch`: the nav station, the upper helm wheel and the berths sit below a level gaze.
- The shared `mirror` is fully metallic and reflects the sky; a plain pale panel looks better indoors.
- Walking does not stop at walls or furniture, only at the edge of the floor.
- A boat that fails to load is replaced by the Aura 51 with only a console warning. A visible message
  would stop someone judging the wrong boat.
