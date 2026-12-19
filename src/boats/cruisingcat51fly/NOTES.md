# Cruising cat 51, flybridge

The flybridge version of the Cruising cat 51. The builder announced it in 2026, with the premiere planned for 2027. The interior is the Cruising cat 51's, so
the model is the Cruising cat 51 (`src/boats/cruisingcat51/`) built with a different deck over
the cockpit: `buildCat51(M, variant)` swaps in the parts in `flybridge.js`.

## Sources

- The builder's Cruising cat 51 renders (22 images).
  Slider-4, a clean starboard profile, sets the heights. Slider-7, an aerial
  view, sets the layout.
- yacht.de's first look (27 October 2026): central helm and sail controls at
  the forward end of the flybridge, a seating area with a table behind it, a
  sun lounge opposite, stairs to port and starboard, an optional hardtop, and
  the Cruising cat 51's interior. Hull 15.91 m, beam 8.08 m, draft 1.58 m, main 95 m²,
  genoa 59 m².

## What changes from the Cruising cat 51

- **Flybridge.** The Cruising cat 51's lounge deck on the cockpit roof goes. In its place
  is a teak floor in a well let into the roof (floor 3.22 m above the water), so
  that a hardtop as low as the render's still gives standing headroom. It holds
  an aft sofa, a port settee round a table, and a sun lounge to starboard.
- **Helm.** The helm stands one step up (3.37 m) on the after end of the
  coachroof. The console is rebuilt from Slider-11/-12: a slim white pedestal
  (0.5 m wide, 0.32 m deep, centred 0.3 m to port), chest high, its head raked
  steeply and faced in black glass (top 1.12 m above the platform) with a large
  plotter over two small instruments and a compass on the crown. The wheel
  (0.76 m) is on its after face. Two throttles and the thruster joystick sit in a
  small pod on its starboard flank.
  It has a helm bench behind it and a coaming in front carrying five winches,
  with the clutches on the coachroof forward of it.
- **Hardtop.** Rebuilt from Slider-4 (starboard profile, scaled on the 15.5 m
  hull), Slider-7 (aerial) and Slider-11/-12 (close starboard views). It is a
  teardrop in plan: square and 5.1 m wide across the after end over the lounge
  (s 2.85 m), tapering from about s 4.3 m to a rounded nose over the helm
  (s 7.05 m), 4.2 m long. In section it is a wing: a bellied underside (5.15 m,
  unchanged, for 1.93 m of headroom) thinning to a fine outer edge, crown at
  about 5.37 m, two strips of solar panels and a hatch on top. It stands on raked
  black tubes: a pair aft leaning forward, a pair on the helm coaming leaning
  aft, and amidships on each side a pylon of two tubes converging upwards; the
  starboard one has rungs and is the ladder to the roof.
- **Boom.** The gooseneck is raised to 5.65 m and the clew to 5.8 m, to clear
  the hardtop. The sail area is the published 95 m². `src/sail/specs.js` has
  the matching rig, a little more weight and more windage.
- **Cockpit.** The Cruising cat 51's helm station and the bar unit go. Steep stairs rise
  athwartships on each side, just aft of the saloon bulkhead.
- **Cockpit roof.** It is the same shape, with the solar panels moved: along
  the after overhang and on the hardtop. The port coachroof panel starts
  further forward to make room for the helm.

## Known differences

- Helm athwartships: Slider-12 shows the teak stair landing to starboard of the
  pedestal, and yacht.de calls the helm central. It stays just to port of the
  centreline, which fits both. The renders show no throttle detail; the pod is a guess.

- Hardtop plan width, nose shape and post positions are read from renders in
  perspective: treat them as good to about 0.2 m. Whether the port pylon also
  has rungs is not shown; only starboard has them here.

- The hull is the Cruising cat 51's (15.54 m modelled). The Cruising cat 51 is published at
  15.91 m with a 1.58 m draft, against the Cruising cat 51's 1.3 m. The lines were not
  redrawn.
- The port stair stands in front of the galley's pass-through window to the
  cockpit. The renders don't show that corner, so this is a guess.
- The flybridge furniture is read from renders, not from a plan. Treat seat
  sizes and the table position as estimates to within about 0.2 m.
- Displacement (18.1 t) and the engines (2 × 57 hp, the Cruising cat 51's) are
  estimates. The sailing figures (polars) come from the model, not from
  The builder.
