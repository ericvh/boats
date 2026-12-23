# Cruising cat 46, A: sources, dimensions and known inaccuracies

**Version modelled:** three cabins, flybridge, self-tacking jib, square-topped mainsail.

- Starboard hull: all the owner's. Berth aft, sofa and desk amidships, a separate toilet, then a bathroom with a washing machine
  and a shower right forward.
- Port hull: double cabin aft, two heads amidships, double cabin forward.
- Bridgedeck: galley aft to port, dinette to starboard, navigation desk forward to port.
- Above: flybridge with a central helm behind the mast, a sunbed for three and a bimini. Stairs to it from the
  cockpit (port) and from the side deck (starboard). Forward: a small cockpit ahead of the saloon windows, and trampolines.

Positions are traced from the builder's three-cabin plan and deck plan, scaled on the 13.99 m hull. The two layout files on
the builder's site carry each other's names: the one called 4-cabins shows three.

## Status

Checked on 23 December 2026 in headless Chromium. **Not tried in a headset.** Not yet exported for the native app.

| Check | Result |
| --- | --- |
| Size | 92,000 triangles, 25 materials |
| Places | All 15 stood at and looked at, and all reached on foot from the cockpit |
| Afloat | On her marks at the published light weight |
| Boom | Meets the shrouds at 63 degrees (`tests/clearance.js`); let out to 60 at most |
| Sails and sheets | Jib, Code 0, spinnaker and all sheets clear. The mainsail and trysail touch the spreaders and their wires in places, and the storm jib's loose sheet end lies on the coachroof edge |
| Published speeds | 1 of 3 inside the reported range, the others 10 and 11% slow |

## Published dimensions

| Item | Used | Source, and who disagrees |
| --- | --- | --- |
| Hull length | 13.99 m | builder |
| Length with bowsprit | 14.5 m | builder |
| Waterline | 13.72 m | SAIL (45 ft) |
| Beam | 7.96 m | builder |
| Draft | 1.37 m | builder; YACHT and boat-specs.com 1.30 m |
| Air draft | 23.21 m | builder; boat-specs.com 25.02 m |
| Light displacement | 16.3 t | builder; YACHT 16.6 t, SAIL 15.8 t, boat-specs.com 15.75 t |
| Mainsail | 80.5 m² | builder, square top (76.5 m² without); YACHT 87 m², boat-specs.com 89.6 m² |
| Self-tacking jib | 46.5 m² | builder; YACHT 50.5 m², boat-specs.com 50.4 m² |
| Code 0 | 105 m² | builder; boat-specs.com 110 m² |
| Engines | 2 x 57 hp | builder |
| Fuel, water | 1040 l, 600 l | builder |
| Sunbed | 2.25 x 2.10 m | YACHT |

## From the reviews' words

- Hard chines, sliding cockpit window, daybed opposite the cockpit table, winches to port of the helm (Cruising World).
- Table to port in the cockpit, wet bar to starboard, fridge drawers to starboard, navigation desk forward to port,
  ladders up to the bimini (SAIL).
- Mast directly ahead of the helm, both stairs, dark walnut joinery, berths about 1.60 m wide (YACHT).
- Mainsheet track behind the sunbed (Yacht Style).
- Mast at half length, its post in the middle of the saloon, stairs to the port hull just aft of the navigation desk,
  heads between the two port cabins (Multihull Group).

## Traced

- **About 5 cm, from the plans:** deck outline, saloon, its windows and door, galley, dinette, navigation desk, both stairs
  below, cockpit, foredeck seating, trampolines, deck hatches, berths, bulkheads and bathrooms.
- **About 10 cm, from the side view, a small line drawing:** hull windows, mast position, shrouds, spreaders, forestay height,
  jib track, mainsheet, ends of the roofs.

## Known differences from the drawings

| Item | Here | Drawn | Why |
| --- | --- | --- | --- |
| Deck edge above water | 1.9 m | about 1.8 m | headroom: the drawn deck may be cambered |
| Boom | 5.8 m at the mast | about 5.1 m | the bimini here is not in the drawing, and the boom must clear it |
| Lockers beside the passages | 2.30 m from the centreline | 2.06 m | the hull lines here are narrower at sole level |
| Forward toilet, port | basin forward of the toilet | toilet forward | not changed |
| Stems | 2.87 m from the centreline | about 2.7 m | the hulls here are symmetrical about one line |

## Estimated

Heights in general: soles, berths (platform 0.78 m above the sole), counters, coachroof, flybridge and bimini. Headroom is set
to agree with the reviews: 1.95 to 2.0 m in the hulls, 2.1 m in the saloon. The flybridge follows the reviews, as no plan of it
was found. Also estimated: hull sections (scaled to carry the published weight), keel and rudder shape, bridgedeck clearance,
colours.

## Left out

Propellers and engine rooms, door leaves in the hulls, locker contents, the four-cabin layout.

## Sources

Builder's page for the boat, with its deck plan, two layouts and side view; boat-specs.com; reviews in YACHT, SAIL, Cruising World and Yacht Style; a broker's
review (Multihull Group). None of their pictures or plans is in this repo.
