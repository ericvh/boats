# Boat Walkthrough

True-scale virtual walkthroughs of sailboats that run in a headset's own
browser (WebXR): Safari on Apple Vision Pro, and the Meta Quest Browser.
There is nothing to install on the headset. The same page works as a desktop
preview with mouse and keyboard. Try it at <https://ericvh.github.io/boats/>.

Two native apps sail the same boats on the same physics, to compare with the browser: one for
[Apple Vision Pro](native/visionos/README.md), and a prototype for [Meta Quest and Steam Frame](native/headset/README.md)
that has not been run on a headset yet.

**Walk through them**

![The boats moored in a row, the Cruising cat 51 nearest](docs/screenshots/walkthrough-row.jpg)

| ![Saloon with sofas, table and windows all round](docs/screenshots/walkthrough-saloon.jpg) | ![Walnut saloon looking forward to the wheel](docs/screenshots/walkthrough-helm.jpg) |
|---|---|
| Saloon of the Cruising cat 54 | Saloon and inside helm of the Performance cat 52 |

**Sail them** ([how](#sail-them))

![The Performance cat 52 under sail, two islands behind](docs/screenshots/sailing-outside.jpg)

| ![Behind the wheel, with chart and speed on the screens](docs/screenshots/sailing-helm.jpg) | ![Yacht heeling under sail at dusk](docs/screenshots/sailing-sunset.jpg) |
|---|---|
| At the helm of the Cruising cat 51 | Monohull 60 towards sunset |

**Meet the dolphins** ([sea life](#sea-life-and-clear-water))

| ![Dolphins leaping by the bows of a catamaran](docs/screenshots/dolphins-leaping.jpg) | ![Dolphins under the water ahead of a catamaran](docs/screenshots/dolphins-bow.jpg) |
|---|---|
| Leaping beside the Cruising cat 51 | Riding the bow |

| ![Two manta rays just under the surface](docs/screenshots/manta-rays.jpg) | ![A spotted whale shark near the surface beside a catamaran](docs/screenshots/whale-shark.jpg) |
|---|---|
| Manta rays alongside | A whale shark |

**Pick your weather** ([night, sky and weather](#night-sky-and-weather))

![Yacht burying her bow in a big sea, spray bursting over the foredeck](docs/screenshots/weather-spray.jpg)

*Spray over the bow of the Monohull 54, B, in 32 knots and an open sea ([how it works](#spray-and-water-aboard))*

| ![Catamaran reefed in driving rain and whitecaps](docs/screenshots/weather-storm.jpg) | ![Catamaran in fog with her green light lit](docs/screenshots/weather-fog.jpg) | ![Catamaran under a grey sky in light snow](docs/screenshots/weather-snow.jpg) |
|---|---|---|
| Thunderstorm, 30 knots, reefed | Fog, with the navigation lights on | Light snow |

**Sail through the night** ([lights, moon and stars](#night-sky-and-weather))

| ![Catamaran at night, windows lit, green sidelight shining on the water](docs/screenshots/night-outside.jpg) | ![Behind the wheel at night, screens glowing](docs/screenshots/night-helm.jpg) |
|---|---|
| Cabin and navigation lights on the Cruising cat 51 | At her helm after dark |

Boats (pick one in the panel, in the headset menu under *Boats*, or with
`?boat=<id>`):

| id | Boat | Version modelled | Notes |
|---|---|---|---|
| `cruisingcat51` | Cruising cat 51 | Owner's version: owner's hull to port, 4 cabins | this file, below |
| `cruisingcat51fly` | Cruising cat 51, flybridge | The Cruising cat 51 with a flybridge in place of the lounge deck: helm and sail controls forward on it, hardtop, stairs both sides | `src/boats/cruisingcat51fly/NOTES.md` |
| `cruisingcat51b` | Cruising cat 51, B | Another builder's 51 with a flybridge: owner's hull to starboard, 4 cabins, galley aft | `src/boats/cruisingcat51b/NOTES.md` |
| `cruisingcat48` | Cruising cat 48 | Owner's version: owner's hull to port, 2 doubles to starboard | `src/boats/cruisingcat48/NOTES.md` |
| `cruisingcat46a` | Cruising cat 46, A | Flybridge with a central helm; 3 cabins, owner's hull to starboard | `src/boats/cruisingcat46a/NOTES.md` |
| `cruisingcat46b` | Cruising cat 46, B | Owner's version: owner's cabin aft and a double forward to starboard, a double and a utility room to port; forward cockpit, raised helm, lounge on the roof | `src/boats/cruisingcat46b/NOTES.md` |
| `perfcat54` | Performance cat 54, U galley | Owner's hull to port, 3 cabins, U-shaped galley | `src/boats/perfcat54/NOTES.md` |
| `perfcat54l` | Performance cat 54, L galley | The same boat with the L-shaped galley, and the saloon, starboard stairs and after cabin that go with it | `src/boats/perfcat54l/NOTES.md` |
| `perfcat50` | Performance cat 50 | Owner's version, suite to starboard, 3 cabins | `src/boats/perfcat50/NOTES.md` |
| `perfcat48` | Performance cat 48 | Owner's version, suite to starboard, 3 cabins, galley to port (the boat the Performance cat 50 replaced, built from its modules) | `src/boats/perfcat48/NOTES.md` |
| `perfcat46` | Performance cat 46 | Owner's version, suite to starboard, 3 cabins (furniture positions carried over from a sister boat's plan) | `src/boats/perfcat46/NOTES.md` |
| `perfcat52` | Performance cat 52 | Forward cockpit and central helm; 3 cabins, owner's suite to port | `src/boats/perfcat52/NOTES.md` |
| `perfcat52aft` | Performance cat 52, aft helm | Another 52: wheel outside on the side deck, daggerboards, self-tacking jib; 3 cabins, owner's suite to starboard (positions estimated, no plan) | `src/boats/perfcat52aft/NOTES.md` |
| `cruisingcat50` | Cruising cat 50 | Owner's version, suite to starboard, 3 cabins | `src/boats/cruisingcat50/NOTES.md` |
| `cruisingcat54` | Cruising cat 54 | Owner's version, suite to starboard, 3 cabins | `src/boats/cruisingcat54/NOTES.md` |
| `explorercat48` | Explorer cat 48 | Aluminium long-distance cat: roof cockpit and helm among the solar panels, balcony cockpit at the stern, owner's cabin to starboard, 3 cabins and a bunk | `src/boats/explorercat48/NOTES.md` |
| `mono25` | Monohull 25 | Standard rig, pop-top, two-settee interior (`&layout=dinette` for the dinette); swing, fin or wing keel, chosen under Options | `src/boats/mono25/NOTES.md` |
| `mono26` | Monohull 26, sport | Fixed fin keel, fractional sloop, retracting bowsprit and asymmetric spinnaker, tiller, cuddy cabin | `src/boats/mono26/NOTES.md` |
| `dinghy15` | Dinghy 15 | Two-person planing dinghy: daggerboard, kick-up rudder, asymmetric spinnaker on a retracting sprit; no cabin | `src/boats/dinghy15/NOTES.md` |
| `mono48` | Monohull 48 | Deep keel, genoa; 3 cabins, owner's suite forward, longitudinal galley | `src/boats/mono48/NOTES.md` |
| `mono54a` | Monohull 54, A | Deep keel, self-tacking jib; 3 cabins, owner's suite forward, longitudinal galley | `src/boats/mono54a/NOTES.md` |
| `mono54b` | Monohull 54, B | In-mast furling, deep keel; 3 cabins, 2 heads, owner's suite forward | `src/boats/mono54b/NOTES.md` |
| `mono60` | Monohull 60 | In-mast furling, deep keel; 3 cabins, 3 heads, owner's suite forward, full-beam galley | `src/boats/mono60/NOTES.md` |

*Moored* (*Boats* in the headset menu) sets how they all lie, and is remembered in
this browser: in a *Line-up*, side by side with their sterns level; in a *Circle* with
their bows facing out; or in a *Marina*, stern to on both sides of a floating dock. There
is about 6 m of water between two catamarans (in the circle, at the sterns). In the marina
each boat is made fast with stern and bow lines and has a gangplank to the dock, and the
docks can be walked on: *Walk* (or a headset) starts you on the dock astern of the chosen
boat, *Dock* takes you back there, and walking up another boat's gangplank makes her the
chosen boat. Where a plank lands and where the lines are made fast are worked out from
each boat's decks, not taken from her drawings. Choosing a
boat takes you over to her; from outside you can also click a boat. A boat that would block the outside view of the chosen
one is left out until you look from another angle. The *Model* view shows the
chosen boat alone and out of the water: there is no sea, so on the desktop the view
turns right under her to show the bottom, the keels and the rudders. A window at the top right shows her polar diagram and her figures
(lengths, draft, displacement and what that counts, tanks, sail areas): what the
simulator sails her on, with the keel and the load chosen under *Options*. In a headset, where she is a
model on a table, the two are on a board standing to the right of it. The Quest browser draws only the boats on either side of the
chosen one, to keep the frame rate up.

Each boat's notes say what is published,
what is traced from the builder's drawings and what is estimated; read them
before relying on a dimension.

## Run it

Needs only Python 3 (already on a Mac). No build step.

Desktop preview:

```bash
python3 serve.py
```

then open <http://localhost:8790/>.

For a headset on the same Wi-Fi:

```bash
python3 serve.py --https
```

It prints an address like `https://192.168.x.x:8443/`. Open that in the
headset's browser. Headsets only allow VR on secure pages, so the server makes
its own certificate on first run; the browser will warn that it is not trusted.
Choose to visit the site anyway (Safari: *Show Details* → *visit this website*;
Quest: *Advanced* → *Proceed*), then press **Enter VR**.

To avoid the warning, or to use it away from your Mac, open the published copy:
<https://ericvh.github.io/boats/>. Every push to `main` publishes it again
(`.github/workflows/publish.yml`). It is plain files (`index.html`, `src/`,
`vendor/`), so any other static web host that serves https works too.

### Which version is this

Both pages show the version they are running at the foot of their panel, and in a
headset on the walkthrough's *Settings* page and at the foot of the simulator's
menu: a number that goes up with each publish, the commit, and the commit's date.
When a newer one is out, a button beside it loads it. The pages look when they
open, when you come back to them, and every ten minutes. Design feedback reports
carry the version too.

Browsers keep each file for a while (ten minutes, from GitHub Pages), so without
care a page can run some scripts from one version and some from the next.
`tools/stamp.py`, run as part of publishing, writes the version into the pages and
gives every script an address ending in a hash of its contents, so the version
shown is that of all of them. From `serve.py`, which lets the browser keep nothing,
the line reads *Working copy*, with the commit, whether there are changes since,
and when a file last changed.

### My harbor

Under the list of boats on both pages, *My harbor* says how many of them you have in. Open it and
tick the boats you want, one by one or a group at a time. The others stay out of the lists, the
headset menus and, in the walkthrough, the berths. The boats are grouped there and in every list:

| Group | Which boats |
|---|---|
| Blue water | 13 m or more on the waterline, with one hull or two |
| Keelboats | One hull with ballast, a swing keel included |
| Multihulls | Smaller catamarans and trimarans |
| Centerboards | One hull, no ballast, and a board |

The group comes from the boat's sailing specification (`src/sail/groups.js`), so a boat from git
gets hers without saying so; one that cannot be sailed is under *Other boats*. *Add the Austin
Yacht Club boats* imports that fleet, to choose from with the rest.

The choice is kept in the browser as the boats left out, so a new or newly imported boat is in
until you take her out. A link to a boat that is not in your harbor still opens her, and she stays
in for that visit. Sailing together, you see the others' boats whether or not they are in yours.
`tests/run.sh harbor.check.js` checks all this.

### Your own boats

*Customize this boat* in the walkthrough makes a boat of your own from the one on the page. Every
change shows on her at once, and you can go on looking at her from outside, walking on board or
turning the model over while you work:

| Tab | What it changes |
|---|---|
| Hull | Topsides, a pattern over them in a second colour, stripes, bottom paint, the name |
| Decals | Up to eight pictures, logos (clubs, builders, makers), words or a picture of your own, on the hull or a sail |
| Sails | Colours and cut of the white sails and the spinnaker, cloth, window, sail number and its size |
| Deck, Cabin | Colour and texture of each surface the boat has: planking, non-slip, covers, cushions, woodwork |
| Add-ons | Bimini (with solar panels on it if you like), sprayhood, stern arch with solar panels, German mainsheet (two tackles from the boom to a cleat on each side of the companionway, in place of the mainsheet and traveller; Monohull 25 and Catalina 25), flag, fenders, paddleboards, and a burgee of your own design: shape, pattern and colours, with a logo, letters or your own picture, flown from the starboard rigging, the masthead or the bow |

Drag a decal from the panel on to the hull or a sail, and drag it, or the painted name, to where you
want it; the wheel over it changes its size. The logos are in `src/sail/logos/`, listed in
`src/sail/logos.js`, and belong to those they name.

Save her under a name and she is in every list under *My boats*, here and in the simulator, and
moored with the others. *Change this boat* opens her again. What you have not saved waits in the
tab. The boats stay in this browser: *Download* makes a small file that *Open a boat file* reads
anywhere, and *Keep a copy* in the settings takes them all.

Only what you chose is kept (`src/boats/custom.js`), and she is built from her base boat each
time. **She sails exactly as that boat does**, on the same specification and polars: add-ons have no
weight or windage, and sheets can pass through them. The one exception is not new: racing sail
cloth gives a little more lift, as on the simulator's Look page. Sailing together, others see
her as you made her if they have the base boat, but not pictures of your own.

Surfaces are found by the names of a boat's materials (`src/dress.js`), so a new boat gets the
deck and cabin choices if hers are named like the others'. The paint covers the outboard sides
of the hulls. The Vision Pro app does not have these boats: its fleet is fixed when it is built.
`tests/run.sh custom.check.js` checks what is kept.

### The Austin Yacht Club boats alone

<https://ericvh.github.io/boats/ayc/> is the same site with the 39 boats of
[ericvh/ayc-boats](https://github.com/ericvh/ayc-boats) and none of the boats above: the
walkthrough there, and the simulator at `ayc/sail.html`. There is nothing to import, and
*Boats from git* is left out. The simulator starts on Lake Travis, in the wind there now, unless its
address says otherwise; every other place is still in the menu of places, the made-up islands too (`&at=islands`). Settings (*My harbor* among them) and looks are shared with the main site in the same
browser. `tools/club.py` makes it when publishing: the pages run the same scripts, and only
their list of boats and the place they start differ. It takes the fleet as it is on ayc-boats' `main` at that
moment, so after a change there run the *Publish* workflow by hand (or push here).

From a working copy, with `ayc-boats` checked out beside this repository, `python3 serve.py`
serves it at <http://localhost:8790/ayc/>.

### Counting visits

`src/visits.js` counts visits to the published site with Google Analytics: each
boat opened, as a page view named *Cruising cat 51: simulator* or *walkthrough*, and each
time someone enters VR (the event `enter_vr`). Analytics adds the country, the kind
of device and the site they came from. It is not told where someone sails, or the
names and addresses of boats they import. Advertising features are off.

`ID` in that file is the measurement ID (empty: no counting). It only counts at the
address in `HOST`, so not from `serve.py` or from a fork. Google's script runs in a
hidden frame of its own, `visits.html`, not in the pages: left to itself it reports
page addresses and the use of forms, and the simulator's address can hold a place.

Visitors whose device is set to European time are asked first, as the law there
wants, and nothing is loaded until they say yes. Anyone can turn it off in
*Settings*, and browsers that send Global Privacy Control are left alone.

## Sail them

`sail.html` (or **Sail this boat** in the panel) puts the same boats under sail:
<http://localhost:8790/sail.html>, in a headset or on a desktop. You start at
the helm with the sails up, an autopilot steering and a crew trimming. Take over
as much as you like.

| | Meta Quest | Apple Vision Pro | Desktop |
|---|---|---|---|
| Steer | At the helm, right stick left and right; or take hold of the wheel or tiller with the grip button; or point at it, hold the trigger and move your hand sideways | Look at the wheel, pinch and move your hand sideways | A D or the left and right arrows |
| Tack or gybe | A | Menu | Space |
| Pilot on or off | B | Menu | P |
| Mainsheet | Right stick: back eases, forward sheets in | Menu | Up and down arrows |
| Headsail sheet | At the helm, left stick: back eases, forward sheets in | Menu | Z X |
| Traveller | At the helm, left stick: towards the boom lets it down | Menu | G, Shift G |
| Reef | Menu | Menu | R, Shift R |
| Daggerboards | Take hold of the orange strap on the side deck and lift or push down; or point at it, hold the trigger and do the same; or Menu | Look at the orange strap, pinch and move your hand up or down; or Menu | B both, N port, M starboard |
| Move about | Point at the deck and pull the trigger; click a stick to turn 30° that way. Away from the helm the left stick walks and the right stick turns | Look at the deck and pinch | Click a deck; W S Q E; C goes outside and back |
| Menu | X or Y, or the **Menu** pill | Pinch the **Menu** pill | The panel |

On the desktop a gamepad (a DualSense or Xbox controller, paired with the computer) works like
the headset's controllers: at the helm or from outside, the right stick steers and works the
mainsheet and the left stick the headsail sheet and traveller; elsewhere on board the left stick
walks and the right looks about. Cross / A tacks, Circle / B turns the pilot on or off,
Triangle / Y goes outside and back, and Options / Menu shows or hides the panel. Press a button
once after the page opens: browsers hide a controller until then.

The menu also has the choice of sails, wind, gusts, waves, current, engines, boards,
racing and the horizon: *Steady* keeps you upright while the deck heels
(gentler on the stomach), *Heel with boat* tips you with it. The address takes
`?boat=<id>&wind=<knots>&from=<degrees>&sea=sheltered|bay|open`,
`&mix=regular|crossing|confused`, `&waves=<metres>&period=<seconds>` ([waves of your choosing](#waves-of-your-choosing-and-breaking-crests)), `&tide=<metres>`, and `&at=<latitude>,<longitude>&name=<name>`.

### Sail shape

*Shape* has the controls a crew uses to set the sails: outhaul, backstay,
Cunningham, vang, traveller and the headsail cars. By default the crew sets them
as the wind changes. Pull on any of them yourself and you are trimming.

- **Outhaul, backstay and Cunningham** flatten the main. The backstay also
  tightens the forestay, which flattens the headsail. The Cunningham pulls the
  draft forward, so the main fills at a smaller angle. A full sail is faster in
  light air; flatten it when overpowered and she heels less. On the catamarans the
  backstay stands for rig tension.
- **Traveller and vang.** The traveller sets where the boom sits with the sheet
  hard in. If the boom is further out than that, the sheet is eased, and unless the
  vang holds the boom down, the top of the main twists open. An open leech loses
  some lift but lowers the force, so she heels and presses her hulls less.
- **Headsail cars** forward close the leech and deepen the foot; aft opens the leech
  and flattens it.

How much each one changes the sail's lift and drag is this project's own estimate,
laid over the ORC tables. Keys: **O K U V** pull on the outhaul, backstay,
Cunningham and vang, **G** lets the traveller down, **J** moves the cars forward,
and Shift does the opposite.

### Symmetric spinnakers

Every boat but the Monohull 26, sport and the Dinghy 15, which are built round a bowsprit, can
set a symmetric spinnaker: *Trim → Symmetric spinnaker*. It is the sail for running.
It pulls well dead before the wind, where an asymmetric or gennaker hides behind
the main, and loses to them on a reach. The crew never picks it for you, and the
polars keep its speeds apart: *Of polar* counts them only while it is up.

- **Pole (the guy).** On a monohull a pole holds the windward corner out. Keep it
  square to the apparent wind: the *Trim* page shows where that is. Too far aft and
  the luff curls; too far forward and the sail hides behind the main and stalls.
  It stops short of the shrouds: at 61° on the Monohull 25, 75° on the others.
  Keys: **I** aft, Shift+I forward.
- **Pole height (the topping lift).** Keep its end level with the clew. Higher opens
  the luff, lower closes it. Keys: **Y** up, Shift+Y down.
- **Sheet.** Ease until the luff just starts to curl, then pull in a little (**Z**, **X**).
- **Catamarans** need no pole. Tack lines to both bows hold the corner, and the same
  controls move it out towards the windward bow.
- **Gybing** takes the crew about five seconds to shift the pole across; the sail
  pulls less until they have.

With *Crew trims* on, the crew does all of this. Force coefficients are ORC's for a
symmetric spinnaker on a pole. Each sail's size is the one ORC assumes when none
has been measured, not the builder's, and the cost of a badly set pole is this
project's own estimate.

### Wing on wing

Dead downwind the main hides a jib or genoa on its own side. A whisker pole holds the
headsail out on the other side, in clear wind. The monohulls carry one, between the mast
and the clew; it slides to the length needed and stops short of the shrouds. The catamarans
do not, as few do in real life: on them the main hides the headsail on a run, so head up a
little, or set a symmetric spinnaker.

- *Trim → Whisker pole*, or **I** while a jib or genoa is set: *Crew decides* (as you
  start), *Out* or *Stowed*. Left to it, the crew rigs the pole once the apparent wind
  has been aft of about 150° for five seconds, and takes it down when you come up past 140°.
- In a gybe the pole comes down, the headsail crosses, and it goes up on the other side.
- Held out too close to the wind, the sail falls in.
- Sailing together, the others see your pole too.
- It suits jibs and genoas only. Code 0s, gennakers and spinnakers are set without it.

A poled-out headsail pulls as hard as ORC's jib does in clear air. How much one loses
behind the main is taken from the gap between ORC's tables for a spinnaker tacked on
the centreline and one on a pole. The pole's length, the angles and the seconds it
takes are this project's estimates.

### Her look

The menu's *Look* page paints her: the topsides, a boot-top and cove stripe and
the antifouling; a name on the hull and a logo on the hull, the mainsail or both;
the sail cloth (Dacron, laminate, carbon membrane or tanbark), its weight, a sail
number and a window in the headsail. All of it works in a headset. On the desktop
the page also has colour pickers, boxes for the name and number, a button for a
picture of your own to use as the logo, and a box for a logo library: a folder or
git repository (`github.com/owner/repo/tree/main/logos`) holding a `library.json`
like `{ "images": [{ "name": "Club burgee", "url": "burgee.png" }] }`. Each boat
keeps her own look in this browser.

Left to themselves, the name and logo find a clear spot near their usual places
(the name aft, the logo forward), off the hull windows, portlights and anything
else set into the topsides. They shrink if no spot is big enough, and they sit
in the same place on both sides when the boat allows it. Each has buttons to move
it aft, forward, up or down, to make it smaller or larger, and *Point at the hull*:
click or pinch the topsides where it should go. *Find a clear spot* hands it back.

A look can be kept as a **design**. *Save this look* keeps it in this browser
under a name; the desktop page also lists every design, for any boat, to use
(changing boat if need be), download as a `.boat.json` file to share, or forget,
and opens such a file. A library can share designs too: add
`"designs": [{ "name": "Club colours", "boat": "mono48", "url": "club.boat.json" }]`
to its `library.json`. A logo from a library or your own picture goes inside the
design file, so it travels with it.

The racing cloths keep their shape better: laminate gives 3% more lift than
Dacron, carbon 5%. Light cloth flutters more when it luffs; that is all the
weight changes.

### Air and water that have to catch up

The sail tables are for air that has settled round the sail. It follows a change
only as fast as the wind carries it past, a few sail-widths, so:

- **A sail that flogged or stalled** does not draw fully the moment it is trimmed
  right again. In a breeze that is a second or two. In light air it is several,
  which is why a tack costs more there and why it pays to sit still.
- **Sheets worked hard in and out** shake the air off, and cost more than the bad
  trim alone. A small change of trim is free. Trim, then leave it.
- **In a left-over sea in light air** the rig swings through the wind and the sails
  never quite settle.
- **A rudder held past its stall** takes a moment to grip again once the helm is
  eased: about a second at 9 knots, four at 2. At sailing speed the water keeps
  up with any hand on the helm, so steering from side to side costs what the
  rudder's own drag and the boat's swerving cost, and no more.

The leeward telltales lift while the air is off that side of the sail, whether it
is stalled or has not come back yet. Steady conditions, and so the polars, are
unchanged. The sizes of all this are the project's own estimate.

### Battens

Each mainsail has the battens its boat would carry. On a catamaran's square-topped
main there are six, all running from the leech to the luff. A monohull's main has
four short ones in from the leech, or, on the Monohull 48, the Monohull 54, A and the
Dinghy 15, the top one or two right across. The two mains that roll into the mast
(the Monohull 54, B and the Monohull 60) have none.

- **Eased till it luffs**, a battened main keeps its shape. It goes on drawing aft
  of the luff, and flogs less, so it shakes, wears and sounds less than one without.
- **After a tack or a gybe in light air**, the battens that run right across can
  stay curved the old way. The sail above them is cambered to windward and pulls
  little. In more than about 8 knots of true wind the wind pushes them through at
  once. In about 6 knots it takes a while, and in 4 knots it never does. A sharp
  tug on the mainsheet pops them: three degrees in quickly (hold **↑** a moment,
  or *Sheet in* on the *Trim* page). The crew says when they are stuck. With *Crew
  trims* on, the crew gives the tug a couple of seconds after the boom comes
  across. Short battens always come through by themselves.

How many battens each boat has, how much shape they hold and how hard they are to
push through are the project's own estimates. Steady sailing, and so the polars, is
unchanged.

### Telltales

Wool on the luffs (red to windward, green to leeward) and orange ribbons on the
leeches show how the air leaves each sail. Leech ribbons stream straight aft
while the flow is clean; when the main is sheeted too hard, or has too little
twist, the top ones curl round behind the sail to leeward. *View → Telltales*
picks which sets are shown (headsail luff, headsail leech, main luff, main
leech, shrouds) and their size: *Large* or *Huge* are easier to see in a headset.

### Crew

The menu's *Boat* page sets who is aboard: how many (1 to 8), their average
weight, and where they sit: on the windward rail (the default; they cross over
when she tacks or gybes), hiking out, in the middle, to leeward (to heel her in
light air), or below. Their weight acts where they sit, so on the Monohull 25
two people on the rail take her from about 16° of heel to 12° close-hauled in
14 knots, and four hiking hold her nearly upright. On the big catamarans it
hardly shows. The published displacement of the Monohull 25 already counts two
people; the other boats' figures count none, so the crew adds to them.

A slider on the same page puts their weight anywhere between the stern and the bow
(a headset's menu on the web has buttons for it). Left on *Crew decides*, a cruiser's
crew sit in the cockpit, a small boat's where her published trim has them, and they
move aft when the sails press her bow down. The line above the slider says how she
trims. Too far forward, a dinghy ploughs along on her nose and loses speed. On a
heavy boat it hardly matters.

The *Crew* page dresses each person (*Clothes*): shirts, a jacket, shorts or trousers, and
for warm days a swimsuit, a bikini, swim briefs, swim shorts and bare feet. Their hair
(*Hair*) comes in natural colors and in pink, red, purple, blue, teal and green.

In a headset, the two people nearest you (within about 3 m) are drawn more finely:
rounder faces and hands, eyelashes, sharper skin with pores, single hairs and the weave
of the cloth. Each costs about 90,000 triangles instead of 24,000 to 52,000, so only two
get it, and their shadows still use the plain shape. The finer shapes are made in
the browser the first time someone comes near. On a screen nothing changes and none of it is loaded.

**Seeing them.** The *Crew* page chooses who is drawn: nobody, whoever steers (the default), or everyone, up to eight
(four in a headset). It changes nothing in how she sails. They stand at the wheel, on the windward one where there are two, or
sit to windward with the tiller; the rest sit where the *Boat* page puts them and walk across when she tacks. Take the helm
yourself, on board or in a headset, and the one who was steering makes way for you. *Where the crew are* sends
them all but the helm to one part of the deck, such as the lounge deck or the foredeck, and *Where*, under one of them, sends that one
alone; they take the seats there, or sit on the deck, and stay put when she tacks. It is kept for each boat, and is for the eye
only: their weight still acts where the *Boat* page says. The page also changes each of them:
woman or man, height, build, age, skin, hair, beard, clothes, life jacket, hat and sunglasses. *Look closely* brings the camera to them
(drag to go round, scroll to come nearer), and a code from the Avatar workshop can be pasted in. They are kept in this browser.
Sailing together, friends who come aboard as crew stand on deck among them (see *Sail together*); the people on other boats are not drawn.

### Daggerboards

The Performance cat 46, Performance cat 50 and both Performance cat 54s have a board in each hull, and
the Monohull 25 a swing keel (unless her fin or wing keel is chosen: the menu's *Boat* page) and the Dinghy 15 a daggerboard (B, or the menu). Each board has its own setting on
the menu's *Sail* page. They take 6 to 10 seconds to move, the boards on deck rise
and fall with them, and the two bars beside the wind dial show how deep they are.
Down, they hold the boat against the sideways push of the sails: raising both on
the Performance cat 54 going upwind in 12 knots takes her leeway from about 4 to 13 degrees.
Up, they save a little drag downwind (about 0.1 knot) and let her into shallow
water. The other boats have fixed keels.

### Screens on board

The boats' own displays are live: chart plotters, the instruments round each
helm and nav station, the Performance cat 54s' television and the laptop on the Performance
cat 46's desk. The Monohull 25 has a small chart plotter. Point at one and pull the trigger (or look
and pinch, or click) to use it:

- Larger screens have *Chart*, *Wind* and *Data* pages. The chart has − and + for
  range and *Head up* / *North up*. It shows the islands, the 2, 5 and 10 m
  depth contours, your track, the dashed line of where you will be in two
  minutes, and in a race the course, the line and the laylines (green on starboard
  tack, red on port). It warns when the water gets shallow.
- Small displays show one reading; each press steps to the next.

The Monohull 25's bulkhead compass and the Performance cat 52's at the helm turn with
her heading: read it at the amber line.

What each screen shows is this simulator's own layout, not a copy of any maker's.
In VR an extra instrument panel floats at helms with fewer than two screens of
their own in reach; *View* in the menu shows or hides it.

### What is drawn

To keep a headset's frame rate up, the simulator draws less of what you would
not miss. From outside, on the side decks and at a helm out on deck, the boat is
shut up: doors and hatches closed, windows dark (and lit from within at night),
and nothing below drawn. She opens as you step down into a catamaran's cockpit or
come to a monohull's companionway, and when you go below. On boats steered from
inside (the Performance cat 52 and the Performance cat 54s) the saloon stays open and furnished at the
wheel. From the cockpit and from an inside wheel, the small things in the hull
cabins, which you cannot see from there, are left out. The islands' trees are
drawn only for islands in view, and with simpler shapes from afar.

### Share a link

**Share**, at the top of the panel, copies a link to the boat you are sailing and
the place you are sailing her (on a phone or tablet it opens the share sheet). If
you have chosen a picture under *Surroundings*, the link opens with it too, as does an invitation
to sail together. It does not carry the weather, the drawn sky or sails: at a real place, whoever opens it gets
the live weather there. A boat you imported from git opens only for someone who
has imported it too; anyone else is told so and gets the Cruising cat 51.

### Sail together

The **Together** page puts up to ten boats in the same water, each sailed by its own person in
their own browser. *Sail together* opens a room and copies an invitation link. Whoever opens
the link is put in the water beside you, in the boat the link names until they choose another.

- **One wind, sky, clock and chart.** They are the host's: whoever has been in the room longest.
  The host changes the weather, the time and the place as usual and everyone else's follow, gusts
  and wind shifts included. Anyone else who tries is told whose they are. When the host leaves,
  the next longest there takes over.
- **What you see of the others.** Her hull paint, name and sail number, her options as her sailor
  has them (which keel, a windscreen or none), her sails as they are trimmed, reefed, torn or gone
  over the side with the mast, her navigation lights and her wake.
  A name floats over her masthead, the Together page lists how far off each boat is and on what
  bearing, and the chart plotters show them as blue arrows. *Go alongside* starts you again just
  to leeward of one. Boats are shut up, with nothing below and blank screens. A logo of your own
  is not sent, and a boat you imported from git is shown to others as the most like it of the
  site's boats unless they have imported it too.
- **Hulls touch.** Boats do not pass through each other. Each is pushed off the other and takes
  the knock, shared out by their weights, and you hear it. Hulls that close at more than about
  three knots are damaged, and both take water for a couple of minutes. The crew tell you who
  touched whom and who was in the wrong (see *Racing each other*).
- **One race.** A race the host or the race committee begins is everyone's: see *Racing each other*.
- **Crew on one boat.** *Go aboard as crew*, beside a boat on the Together page, takes your own boat
  out of the water and puts you on hers. You walk her decks, sit at her helm and look out from
  where you stand; her skipper and the rest of her crew see you there, with your name over your
  head, drawn as you made yourself on the Crew page, and you see them. A boat carries her skipper
  and up to seven friends. Everyone aboard has the Sail and Trim pages: sheets, reefs, sails,
  boards, engines, the pilot and the wheel. The wheel is whose hand was last on it, and the Sail
  page says who that is. The boat herself is sailed in her skipper's browser, so what a crew
  member does shows at once on their own screen and reaches the boat a moment later; if it does
  not arrive within a second and a half it is undone. The anchor and moorings, storm gear, her
  hazards, her fitting out and her paint stay with the skipper, and those pages say so to the crew.
  A race is the skipper's: the crew see her marks, her start and her place, and she is entered once.
  With voice on, shipmates are heard from where they stand on deck. *Back to my own boat* puts
  yours in the water again beside her. The skipper can *Put ashore* any of them, and *May friends
  come aboard your boat as crew?* on the Together page shuts the boat to them.
  If the skipper's line breaks the crew wait fifteen seconds for her to come back before they are
  put in their own boats. Friends add no weight to the boat: her crew weight is what her skipper's
  Boat page says. A boat the skipper imported from git must be imported by the crew too.
  The Vision Pro app crews and takes crew as well, without drawing anybody (see its README).
- **Not yet.** Each sailor's mooring balls, sea life and hazards are their own, and nobody else
  sees them. That goes for a hazard the race committee sends, too: each boat meets her own.
- **When our own server is down.** If the relay does not answer within four seconds when you open a
  room, the room is opened on a public server instead (NATS's demonstration server,
  `wss://demo.nats.io:8443`), and you are told. The invitation copied as you pressed the button is
  then no use: *Copy the invitation* gives the right one. Everything else is the same, with
  three differences. The server is not ours, so it may be gone or slow without warning, and a
  network that blocks port 8443 cannot reach it. Anyone can listen to it, so everything is sealed
  with a key made from the invitation: someone without it can see that a room is busy, and nothing
  of what is said in it. And voice has no TURN server there, so it works only between networks
  that let browsers talk straight to each other. A room stays on the server it was opened on: if
  the relay goes down in the middle, the line is lost as before, and *Sail together* opens a new
  room. The Vision Pro app cannot join a room on the public server.

**Voice.** *Turn voice on*, on the Together page, asks for your microphone. Then there are two ways to be heard:

- **Nearby.** While your microphone is open, boats around you hear you from where you lie, fainter and
  duller with distance and not at all beyond 500 m. *Nearby boats hear me* shuts and opens it.
- **Radio.** Hold *Radio* on the Together page, or the full stop key, and everyone in the room hears you loud and
  clear however far off they are, with the wind hushed under you. Or tap *Radio* to start, and again to stop,
  so that you can put the menu away while you talk. The Together page and the name over your boat show who is on,
  and in a headset so does the *Menu* pill. In a headset, turn voice on before you go in. The race committee has
  the same on its own screen.

Voice is off until you turn it on, and works only between those who have. Voices are encrypted and
go straight from browser to browser, so the others in the room could learn your internet address.
Where a network does not allow that they go through a TURN server, `relay/turn`, whose README says how
to put it up on k3s. The Vision Pro app has voice too, and talks with
browsers and other headsets alike: see its [README](native/visionos/README.md).

Each browser sails its own boat and tells the rest how she lies ten times a second; the others
draw her about 0.15 s late, between two reports, so she moves smoothly. The waves are not sent.
Every browser raises its own sea from the shared wind, sheltered by the land where its own boat
is, so each of the others is sat on the sea she is drawn in, not the one she is sailing in.

**The relay.** The boats find each other through a relay, which passes on what each says to the
rest of its room and nothing more. It keeps nothing. While a room is open it sees, and the
others in the room are sent, your name, your boat, her options and paint, and where she is. Anyone
with the link can join, so send it only to those you mean to sail with.

- From `serve.py` there is nothing to set up: it is the relay too, for browsers on the same
  computer or the same Wi-Fi (headsets with `--https`).
- The published site uses `relay/worker.js` running on Cloudflare at `wss://vyc.ageddon.com`
  (`RELAY` in `src/sail/net.js`). It answers at `wss://boats-relay.ericvh.workers.dev` too, but some
  networks block `workers.dev`. Opened in a browser, that address sends you on to the published site. The free plan is enough for
  about five hours a day of a full room. To publish a change to it, run `npx wrangler deploy` in
  `relay/` while signed in to that Cloudflare account (`npx wrangler login`, or
  `npx wrangler login --device` on a computer with no browser). A copy of the site at another
  address must be named in `ORIGINS` (`relay/wrangler.toml`) to be let in, or point `RELAY` at a
  relay of its own.
- For voices the relay also introduces two browsers to each other, and gives them the way to the TURN
  server if it has the secret for it (`TURN_HOST` in `relay/wrangler.toml` and `TURN_SECRET`). The voices
  themselves never pass through it. `node tests/voice.mjs` has two browsers talk to each other, and with
  `--turn` only by way of that server.
- The public server is in `src/sail/nats.js`, which says at the top who does there what the relay
  does. `node tests/backup.check.js` tries it without a browser through a NATS server kept in
  memory, and with `--server ws://localhost:4223` through a real one (`nats-server -c tests/nats.conf`);
  `node tests/together.mjs --backup ws://localhost:4223` sails the race through it. `?backup=ws://...`
  on the page's address names another NATS server, and is the only way a working copy uses one.
- `node tests/together.mjs` sails a whole race over a relay between two browsers (or up to four),
  from the invitation to the finish, and breaks one boat's line on the way. With `--committee` one
  more comes to run the race from the committee's screen, and with `--stars` there are bonus stars out. The *Relay* workflow
  runs it on pull requests that touch the relay, over `relay/worker.js` run on the spot, and on main
  from the published site over its own relay.

### Racing each other

Sailing together, the host runs the races from their own boat, unless somebody takes on being the
race committee (see *The race committee*). *Race* on the host's Race page lays one course
for every boat in the room and begins the start. The others are told, see the same signal boat,
line and marks, and hear the same signals at the same moment, because the sequence runs on the
clock the room shares. Only whoever runs the race can skip a signal, postpone, abandon or take the race away.
Anyone else can leave the race and join it again. Someone who comes late may still start.

- **The line** is long enough for the fleet: seven lengths of the longest boat, or one and a half
  times all their waterlines end to end, whichever is longer.
- **What the boats may have.** The host chooses, on the Race page before laying the course, which of
  *Hazards*, *Crew trims*, *Autopilot*, *Engines* and *Moving the boat* the fleet may have. None of
  them unless she does. Without them, from the moment the course is laid there are no hazards, the
  crew does not trim and there is no autopilot: you steer and trim yourself. *Tack* still works,
  and hands the helm back once she is round. Engines and moving the boat (starting again, another
  place, another boat, going alongside) are allowed until the preparatory signal, to get to the
  line, and not after. A boat that has finished, is out, or leaves the race may have it all again.
- **Judging.** Each boat is judged in her own browser, as when racing alone: her start, the marks,
  her finish, the engine (unless the host allowed engines).
- **The fleet.** The Race page lists the boats in order: those who have finished, then whoever is
  furthest round, then those yet to start, then those who are out. Boats of one kind are placed by
  their times. A mixed fleet is placed on corrected time: see *Handicaps*.
- **Handicaps.** Each boat has a PHRF rating, seconds a mile, lower for a faster boat. Her corrected time is her time
  × 650 / (550 + rating), so a 26-foot monohull can beat a 50-foot catamaran that finished ahead of her. That is time on time with
  [US Sailing's figures](https://ussailing.org/competition/offshore/phrf/) for average conditions, the same in every wind; the
  Austin Yacht Club scores its keelboats and trimarans time on time too. A rating is the one published for her design where there is one
  (`phrf` in `src/sail/specs.js`, or in an imported boat's own specification). Without one she is rated from her polars,
  by a line drawn through the club's keelboats, and the list says *est.* That line misses a published rating by 21 seconds a mile on average
  and by as much as 63. How she is loaded, her keel and her sails change nothing. Boats that sail better or worse here than their
  real sisters do keep the real rating. If a boat in the race runs an older version that sends no rating, everyone is placed by how near each came
  to what her own polars allow. `tests/run.sh phrf.check.js` prints every rating.
- **When boats touch**, whoever was in the wrong owes **two turns**, each with a tack and a gybe
  and both the same way round (rule 44), and cannot finish until they are done. If the touch did
  **damage** she is **disqualified** instead. A mark touched in the same incident costs nothing
  more (44.1(a)); touching a mark alone is still one turn (31). Before the preparatory signal
  nobody is racing and only damage counts against a boat.
- **Who was in the wrong** follows Part 2 of the Racing Rules of Sailing 2025-2028 as US Sailing
  publishes them:
  - a boat on port tack keeps clear of one on starboard (10);
  - on the same tack, the windward boat keeps clear if they overlap (11), the boat clear astern
    if they do not (12);
  - a boat that is tacking keeps clear from head to wind until she is close-hauled (13);
  - a boat that has just gained right of way by her own doing must leave the other room to keep
    clear (15), and so must a right-of-way boat that changes course (16.1);
  - at a mark both are rounding, the boat that was inside and overlapped when the first of them
    came within three lengths of it, or clear ahead, is owed room (18), except between boats on
    opposite tacks at the windward mark;
  - a boat going back to start, taking her penalty or making sternway keeps clear (21);
  - a boat that is capsized, anchored or aground is to be avoided (22);
  - a boat that is not racing must not get in the way of one that is (23.1).

One browser of the two makes the call and tells the room, so both boats hear the same thing. It
judges from how the two lay over the last few seconds, as a protest committee would from the
facts, so the rules that turn on what was reasonable are rules of thumb here. "Room to keep
clear" is three seconds after gaining right of way, and a course change of ten degrees in two
seconds is one there was no answering. Left out: rule 14 against a right-of-way boat that could
have avoided the touch, proper course (17), obstructions (19, 20) and tacking inside the zone
(18.3 only takes away the tacker's own claim to room). A boat whose sailor has gone away, her
browser in the background, stands still, and whoever runs into her is in the wrong. Not sailing
a race, the same rules say who was in the wrong, and nothing follows from it.

#### Bonus stars

For a race that is less than serious, whoever runs it can put *Bonus stars* on the course: on the Race page before *Race*, or
under *What the boats may have* on the race committee's screen. Gold stars then float in rows of three across each leg, on the water
and on the chart plotters. Sail through one and it is gone, and you hold a hazard to send to another boat.

- **What you get** is drawn by lot. Most are light ones, such as skiffs and whirlpools, and about one in eight is a waterspout or the
  orcas. The big ones that could wreck a boat (kraken, tidal wave, megalodon, giant lizard, pirate ship) are really rare: one star in 25, for the
  last boat as for the first. The front half of the fleet gets its hazards *Mild* and the back half *Bad*. Never one that needs more water than
  there is where you are. The volcano and the rapids are not among them, nor *Worst*.
- **Sending it.** The Race page has a button for each boat, in a headset too. The Enter key sends it to the next boat ahead
  that can have it, or, with none, to the nearest behind. You hold one at a time.
- **While you hold one** a gold panel over the instruments says what it is, with a button that sends it. You keep it until you do. If you are the
  only boat in the race there is nobody to send it to, and the panel says so.
- **What counts as through.** A wide box round the whole boat, turning with her: about 13 metres either side of the middle of a 25-foot
  monohull and 8 beyond her bow and stern, and more for a longer or a wider boat.
- **Stars that do not count.** Before you have started, or while you hold a hazard already, a star you sail through goes too, but gives you nothing, and a message says why.
  It goes for you alone: the others can still take it.
- **Coming back.** A star that has gone is back after 45 seconds, but not for a boat that is still within 60 metres of it.
- **How long.** From 40 seconds for the kraken to 75 for the pirate ship, and less if she beats it. Several can be out at once, each on a boat of its own.
- **Being left in peace.** A boat that is in one cannot be sent another, nor for 45 seconds after. Nor can a boat that has not started, has
  finished or is out. If she cannot have it, you keep it.
- **Capsized.** The crew right her after 20 seconds where she lies, on a reach, and she races on. Sails do not tear and masts stay up in
  these races, unless the committee says that they do.

Each boat meets what she is sent in her own browser, so the others do not see the monster: her name says what has hold of her
(*Ann (kraken)*), and a star after a name marks a boat that is holding something. The race is judged and scored as any other. The Vision Pro app
does not have the stars: a boat sailed from there can be in the race, but neither takes them nor can be sent anything.

`tests/run.sh stars.check.js` checks where the stars go, what is in them, three boats sending each other hazards, and how five boats take each of them.

#### The race committee

*Run a race for others*, on the Together page, makes you the race committee: one person in the
room, who has no boat in the water while at it, and counts as one of the ten. The screen that
opens is set out as a club's course card: a chart of the race area with the tables of courses
round it, and everything else the committee does beside it.

- **The card.** On Lake Travis it is the Austin Yacht Club's: each table under the wind it is for and
  where the signal boat goes, in order round the chart as on a compass, those for the wind there is
  picked out. Press a course to choose it. Elsewhere the tables are the simulator's own race card for
  each length of beat. *Chart only* puts the tables away; in a small window the club's courses are in
  a list instead.
- **Laying the course.** Choose a course from the card, or a club's where its buoys are, and the
  length of the beat and the line. *Square to the wind* turns it. Drag the line, either end of it
  or a mark on the chart. *My own* takes the course apart: add marks and roundings, leave them out,
  choose the side to leave each, or give it a finish line of its own. It tells you when a mark is in
  too little water, a leg crosses land, or the line is not square, and will not lay a mark aground.
- **Starting.** *Lay the course* sends it to every boat with the start postponed, and can bring the
  fleet to the line. Nothing runs until *Begin the sequence*. Then you can go on to the next signal,
  postpone, call everyone back (a general recall, after which the start is postponed again) or
  abandon. The course can be changed until the warning signal. After the start a mark can be moved
  only while no boat is sailing to it.
- **What the boats may have.** The same choices as the host's: hazards, crew trims, autopilot,
  engines, moving the boat, and whether gear may break.
- **Following the race.** Every boat is on the chart with her track, and in a list with her place,
  the leg she is on, her speed, and whether she is over early or owes turns. A mixed fleet has each
  boat's PHRF rating too, and is placed on corrected time. The log keeps each
  start, rounding, penalty and finish with its time. *Finish and keep the results* puts the race among
  the day's, to be copied as text. *Watch from the water* shows the boats in three dimensions.
- **Hazards.** Send any hazard, in any size, to one boat or to all of them, and call it off again.
  This works whether or not the boats may choose hazards for themselves, and a sailor cannot send
  the committee's away. The log says how each came out of it.

The wind, sky and place stay the host's. If the committee leaves or their line breaks, the host
runs the races, and they have it back when they return. Shortening a course under way and scoring
penalties given by the committee are not there. The Vision Pro app sails a committee's race from
the card, but cannot be the committee, show a course with marks of its own or a club's, or meet
hazards, and says so.

`tests/run.sh office.check.js` checks laying and changing courses, who is the committee as people
come, go and lose their line, recalls, hazards, the log and the results.

`tests/run.sh meet.check.js` checks each of those rules on boats set up to break it, that two
hulls on a collision course stop each other and both browsers hear one call, the penalty turns,
that a fleet given the host's race has the same marks and hears the same signals, and the
placings.

`tests/run.sh net.check.js` joins three sailors whose clocks disagree through a relay kept in
memory and checks who is host, that they agree on the time, that a boat is drawn within a few
centimetres of where she was, and that `relay/worker.js` passes on what it should.
`python3 tests/relay_check.py` does the same to the relay in `serve.py` over real connections.
`tests/run.sh mates.check.js` has a skipper and two crew on one boat, joined in memory: who may come
aboard, whose hand is on what, messages that make no sense, lines that break. `node tests/mates.mjs`
does it in three browsers (with `python3 serve.py --port 8790` running), one looking on from a boat
of her own.

### Real places and live weather

Type a town, a latitude and longitude, or paste a Google Maps link into *Sail at*
(in a headset, pick one of thirteen places under *Place*). The simulator fetches
a 26 km square of the real coast, with its hills, and puts the boat afloat in it.
It also fetches the wind, waves, swell, tide and current there now, and looks again
every 15 minutes. Change the wind or waves by hand and it stops following them;
*Live weather* starts it again. The chart plotters show the real chart. The
address bar keeps the place, so a bookmark goes straight there.

It needs the internet, but no account or key:

| What | From |
|---|---|
| Coastline, names | OpenStreetMap, through OpenFreeMap |
| Height of the land | Mapterhorn, through VersaTiles |
| Depth from 25 m down | VersaTiles sea bed contours |
| Colour of the land | Sentinel-2 cloudless 2016, by EOX |
| Wind, waves, swell, tide, current, place names | Open-Meteo (free for non-commercial use) |

**Tides.** The water rises and falls as predicted for the place, beaches cover and
uncover, and the stream turns with it. *Weather* shows the height, the next high
or low water and its time there, and can jump to it or run the clock 60 times
faster. The made-up islands can have a tide of 1, 3 or 6 m. Run aground on a
falling tide and the boat settles on the bottom until the water comes back; the
Monohull 25 lies over on her side. Heights are against mean sea level, so the depth
reading includes the tide but the chart's shading does not.

**Not for navigation.** Between the shore and 25 m the depth is a guess from the
distance to each, so rocks, banks and channels are missing. Lakes have no
depth data at all: the guess there stops at 12 m, and lakes have no tide. The weather is a model's
figure for an area kilometres across. Land shelters the water behind it from the
waves, but does not bend or block the wind.

Google's maps are not used: their terms do not allow the coast to be worked out
from them, and they have no depths, weather or currents.

### Landmarks

Eleven of the real places have their big buildings, bridges and lights: Sydney,
Seattle, San Francisco, Auckland, Cape Town, Annapolis, Newport, the Solent, Palma,
Hvar and Lake Travis. The best known are built by hand (the Opera House and the
Harbour Bridge, the Golden Gate and Bay bridges, the Space Needle, the Sky Tower,
the Spinnaker Tower, Palma's cathedral, Mansfield Dam and so on), and in the cities
every building of 28 m or more stands where the map has it, as a plain block of its
real height with lit windows at night. Lighthouses flash, and towers and bridges
carry their red lights. The chart plotters show the bridges and the names, with
the room under each bridge.

**Bridges are real to the boat.** Under one, the crew say how much room there is.
A mast taller than the room comes down, if *Damage* is on; the room changes with
the tide. Piers, bridge towers and things that stand in the water (Fort Denison,
Thomas Point Shoal Light, Mile Rocks) can be run into. *Place* lists what is there
and the lowest bridge against her mast, and *Not shown* takes it all away.

| What | From |
|---|---|
| Where the tall buildings are, and how high | OpenStreetMap, through Overture Maps (2026-12-16) |
| Bridges, lights, and the hand-built shapes | Their published places, spans and clearances |

They are likenesses, not surveys: shapes are simple, some positions are within a
few tens of metres, the Chesapeake Bay Bridge is drawn as one span where there are
two, and the east span of the Bay Bridge is simplified. The Virgin Islands and the
Whitsundays have none yet, nor has the Vision Pro app.

`src/sail/landmarks/sets.js` is the list, in latitude and longitude, and a new thing
is a line there. `python3 tools/landmarks.py FOLDER [place]` makes a city's blocks again
from Overture extracts (it needs pyarrow and shapely), and `tests/run.sh landmarks.check.js`
checks every place: spans, clearances, open water under each bridge.

### Places of your own

*Place* has a designer for places of your own (on a web page; a headset can sail them
but not draw them).

- **Add to this place.** In a real place, the chart opens with its real coast. Put
  down lighthouses, tower blocks, churches, forts, wind turbines, a big wheel and a
  dozen other things, and bridges of four kinds, by choosing one and clicking where
  it goes. Click a thing to name it and set its height and which way it faces; drag
  it to move it. A bridge is two clicks, and has the room under it you give it.
- **Change these islands** and **New sea.** The made-up sea is yours to lay out:
  islands of any size and height, dragged about, with the same things on them.
- **Where she starts** puts the boat where you want her, heading as you say.

*Sail here* keeps the place in this browser and goes there. Kept places are listed
under *Place*, come back with the address bar's link on the same browser, and are in
the copy that *Keep a copy* saves. *Save to a file* writes one place as a
`.place.json` to pass on, and *Open a file* takes one in.

What is put down is as real to the boat as the landmarks are: masts strike bridges
that are too low, and piers, turbines and lights on piles can be run into. Islands
of your own are sailed round, anchored off and raced round like the others. When
you sail together, the host's place goes to everyone (up to about 9 kB of it, which
is all eighty things with short names).

A place has 80 things and 30 islands at most. The Vision Pro app does not show
them: sailing together with one, its boats are on the plain islands and are not
drawn. `tests/run.sh designs.check.js` checks it.

### Night, sky and weather

The sun, the moon and about 1,600 stars stand where they really are for the place
and time, and the moon shows its real phase. Bright stars are in their true places;
the faint ones are scattered, thicker along the Milky Way. *Sky* jumps to dawn, day,
dusk or night, moves the clock an hour, or runs it 60 times faster. It also sets
the clouds, rain or snow, how far you can see, and thunderstorms. At a real place
all of these follow the live weather, and the clock follows the real time there.
The made-up islands start on a mid-afternoon in the Virgin Islands.

*Surroundings*, on the same page and on *Place*, swaps the drawn sky, islands and coasts for a picture all
round: *Lake hills*, *Fjord, low sun* or *Amalfi coast*. It is off (*Drawn*) unless you choose it, and
`?surroundings=hills`, `fjord` or `amalfi` in the address shows it for one visit. The water stays the
real one: it mirrors the picture, and the sun and the light on the boat stand where the picture has them.
The picture is as far off as the sky, so its shore never comes nearer. Land that is
not to be seen cannot be run into: there are at least 5 m of water everywhere, though
the chart still shows the land, and courses and moorings are still laid clear of it.
Clouds and the hour belong to the picture; rain and fog still come. Each boat sailing
together chooses its own. `tools/skybox.py` painted the pictures; the Amalfi coast is a likeness, not a
survey: its villages, headlands and heights are made up.

After dark the boats show navigation lights with the arcs the collision regulations
give them: red to port, green to starboard, white astern. A steaming light comes on
when the engines run, and under sail alone *Lights* can show a masthead tricolour
instead. The lights come on by themselves at sunset and in poor visibility, and
light up the bows and the water. Cabin lights glow through the windows, and there
are a deck floodlight and red screens for night sailing. Race marks flash yellow and the signal boat shows an anchor light,
the islands have lighthouses and a village, and real shores show lights round
their towns (the towns are real; each light's position is invented). **H** sounds
the fog signal, and **L** steps through the light settings. Thunder follows
lightning as late as the distance makes it.

### Waves of your choosing, and breaking crests

![A yacht in a steep sea, crests breaking white round her and leaving foam behind](docs/screenshots/waves-breaking.jpg)

*2 m waves every 5 seconds in 22 knots: about as steep as a sea stands*

Left alone, the waves are what the wind raises over the water chosen under *Waves* on the
*Weather* page: *Sheltered*, *Bay* or *Open sea*. Two rows below it set them yourself.
*Height* is the significant height, in metres: the average of the highest third of the waves, which
is what a forecast gives and about what a sailor would call their height. *Crest to crest* is
the time between the biggest waves, in seconds, and the row says how far apart that puts
them. Either can be left to follow: a height alone comes with the period a wind sea that
high has, and a period alone keeps the height the wind raises. *As above* and *As the wind*,
or any choice under *Waves*, give the sea back to the wind. `?waves=2&period=5` in the
address does the same.

The boat floats on the waves you choose, so she pitches, slams and slows in a short steep sea
and rides a long swell easily, as the same height at a different period really does.
The sea grows into a new choice over a minute or so, without a jump under the boat. No sea
stands steeper than about one in twenty (height to length) before its crests break and the
height is lost, so short waves cannot be made high: ask for 4 m every 3 seconds and the row
says how high they come. *Crossing swell* and *Confused* still apply, and share the height
chosen. Live weather at a real place sets the waves itself, and choosing a height or a
period turns it off. Sailing together, the waves are the host's choice, like the wind.

Crests break where the water is steep enough, not just where the wind is strong. Each wave
bends the surface by its height times the square of its wavenumber; where the sum of them
passes about a third (less in strong wind, which pushes crests over), the water at the crest
is falling away from under itself and it spills. That spot turns white, so a breaker lays
a strip of foam behind it as it runs, which thins to lace and is gone in five or six
seconds, and near the boat it throws spray that the wind carries off. So a steep chop
breaks in little wind, a gale's sea is streaked with foam, and a long swell twice as high
goes by unbroken. Beyond about 200 m the whitecaps are drawn as before, by how high the water stands.
The breakers are for the eye: one landing on the boat does not yet hit her harder than
the wave under it does. The Vision Pro app's sailing menu has the same two rows, and its
boat feels the waves chosen, but it does not draw the breaking yet. `tests/run.sh waves.check.js`
checks the heights and periods against what a buoy would measure, that the boat feels them,
how much of the sea breaks, and what is sent when sailing together.

### Gusts that land

A gust is a parcel of faster air from higher up that comes down onto the water: a puff. Each
one lands in a small patch, fans out over a minute or two to as much as 260 m from its middle,
weakens as it spreads, and is carried downwind all the while at nine tenths of the wind's
speed. Its air runs outward from the middle as well as on with the wind, so it blows hardest
along its downwind side and hardly at all at its back, and the wind is turned outward on
either side of it: about ten degrees on *Some*, twenty on *Squally*. Sail into the left side
of one and the right side of the next and you are lifted in one and headed in the other. It
runs out in fingers, like a cat's paw. In the middle the air is still coming down (half a
metre a second at 10 m on *Some*, more aloft), and it rises again round the rim.

What you see is what the sails get. The dark, rougher fans on the water are drawn from the
same list of puffs the wind is worked out from (`weather.js` `PUFF`, `puffs`), so you can read
one as it comes: which side of it you will meet, and so which way the wind will swing. The
wind between puffs is a little under the mean, so the mean stays what you set. Everyone
sailing together has the same puffs. With *Gusts* at *None* the wind is steady, as the
polars are sailed. `tests/run.sh gusts.check.js` checks all of that. The Vision Pro app
draws the same fans as a dark veil (`Gusts.swift`); the Quest and Steam Frame app's boats
feel them but its sea does not show them, as it never showed gusts.

### What the physics does

The boat is a rigid body free to move in all six directions, and every force
acts where it is made. Nothing is scripted: heel, leeway, weather helm, a
lifting windward hull and a capsize all come out of the sums.

- **Hulls**: buoyancy from sections of each hull cut by the actual wave surface;
  wave drag of the catamarans from Michell's thin-ship integral on the model's
  own hull lines, including the interference between the hulls; ITTC-57 friction.
  The water a hull carries along with her, several times her own weight when she
  heaves, is the sea's: it rises, falls and tilts with the waves and takes her with
  it, so she follows a short steep sea and is not thrown clear of it. A sea also
  pushes her by its slope, each wave by its own direction; what the ones she meets
  head on cost her is counted as drag.
- **Trim fore and aft**: the pull of the sails, high up, presses the bow down, and the crew's
  weight and the hull's buoyancy resist it. Near hull speed the stern settles into the hollow
  of the boat's own wave and the bow rises (squat). The angle is taken from the wave drag, as six
  tenths of that drag over her weight, which is this project's own estimate. Pressed
  bow-down of that, or sat down on the stern, she is slowed. The engines need no weight of
  their own here: each boat floats level on her published waterline with them in her.
- **Keels, daggerboards, rudders**: lifting foils that stall. The catamarans have a rudder under
  each hull. The Monohull 54 B and the Monohull 60 have twin rudders, splayed out on the quarters:
  heeled, the leeward one stands upright and stays under while the windward one lifts clear, so they
  keep their grip where a single rudder would be sucking air. The other monohulls have one.
- **Flow that has to catch up**: see below.
- **Broaching**: see below.
- **Sails**: the lift and drag tables of the Offshore Racing Congress velocity
  prediction program (2023), with a trim response of this project's own: ease too
  far and they luff, sheet too hard and they stall.
- **Wind and sea**: wind stronger aloft, gusts that land, fan out and show as
  dark patches (see *Gusts that land*), and waves from the JONSWAP spectrum. The sea you see is the
  sea the boat floats on. *How the seas run* adds older seas to the wind's own:
  one *crossing* from the side, or two from different directions for a
  *confused* sea, which rolls the boat about and slows her.
- **Current**: carries boat and water along together, so it shows in the speed and
  course over the ground, in the wind you feel and in the plotter's laylines. It
  slackens in the shallows.

Each boat's displacement, waterline, draft, sail areas and engines are in
`src/sail/specs.js`, every figure marked as published, read off the model or
estimated. The other constants are shared by all boats, not tuned boat by boat.

### Losing control

Carry too much sail on a reach, or let a steep sea take her quarter, and a keelboat
or dinghy can broach: she heels, rounds up towards the wind with the helm hard
against it, and lies there until the sheets are let go. It comes out of these:

- The rudder's depth is measured where the rudder is. Heel and a passing wave lift
  it out of the water, and a hard-worked rudder near the surface sucks down air and
  loses most of its lift. It grips again only once the helm is eased or the boat
  stands up.
- A well-heeled hull is lopsided and turns itself to windward, more and more
  strongly as the rail goes under.
- From the beam aft, waves push the hull down their faces, so she surges, and a
  sea on the quarter slews her round.
- The end of the boom drags if it goes in the water, and cannot swing out.

When the crew trims, they let everything go as soon as she broaches. If she does
it again within a minute, or cannot recover, they reef. If you trim,
that is your job: the status line says when the rudder is losing its grip. Catamarans
heel too little to broach this way; pressed too hard, they lift a hull and
capsize. A keelboat knocked flat comes back up; a catamaran or a dinghy does not.

How fast the rudder lets go, how much lift it loses and how hard a heeled hull turns
are this project's own estimates, not measurements. Not modelled: rolling to
windward and gybing by accident, spinnakers collapsing and refilling, and broken gear.

### Wakes

Every boat leaves the waves her own hull would make: yours, and those of people you sail with. Waves run
across her track and out along two arms, 19.5° either side of it, as behind any ship (Kelvin's
pattern). They grow longer and higher as she speeds up, bend when she turns and run on past
her when she stops. How high they are at each angle is worked out from her lines and her speed
by thin-ship theory (Michell's), then scaled to carry off as much energy as her wave drag costs her. So a heavy
monohull heaps up a bigger wake than a slim catamaran does, and a catamaran's two hulls each make a set, which add up in
some places and cancel in others. Steep crests break white. Under each stern the water is churned white, thins to lace and stays
smooth for a while after.

Cross another boat's wake and it lifts, pitches and rolls you, as the same waves would in the sea: a small boat much more than a big
catamaran. A Monohull 48 passing 25 m off at 8 knots heaves a Monohull 25 about 14 cm and pitches her through 6°. Beyond 50 m or
so there is little left to feel. Each sailor's own browser works out how the others' wakes rock them, so everyone sees it.
Marks, buoys and sea life do not feel wakes.

How fast foam fades and how wide it spreads are this project's own estimates. Not modelled: shoal water does not
bend a wake, and it is drawn out to about 300 m. `tests/run.sh wake.check.js` checks the pattern
and prints how big each boat's waves are at 3, 6, 9 and 12 knots.

### Spray and water aboard

Where the sea stands higher than the edge of the deck, it comes aboard. It slows
her and weighs her down, runs aft and to the low side, and leaves over the rail
or through the cockpit drains. A bow or side driven hard into rising water throws
up spray. You see both, and hear them; the decks stay dark and wet for a while.

- **In the cockpit**: it fills, drains in a few seconds to half a minute, and holds
  less the more she heels.
- **Below**: a little seeps through hatches and vents. More runs down the
  companionway if the cockpit fills past the sill, or if she is knocked so flat that
  the sea reaches it. The bilge pump takes it out again. It lies on the cabin sole,
  on the low side, where you can see it.
- **On the Boat page**: how many litres are where, the pump on or off, and the
  companionway open, shut, or left to the crew, who shut it once it gets rough.

Flooding is limited on purpose: at most 12% of her weight gets below, so she sits
lower and slower but never sinks. The Dinghy 15 has no cabin to flood. Flat water
keeps everyone dry, so the polars are unaffected.

The low-sided keelboats are the wettest. Beating into a steep sea, they dip the lee
rail often; the catamarans mostly throw spray. How fast water comes aboard follows the
usual formula for flow over a weir. Cockpit sizes, drains, pumps, the height of the
bow wave and what makes spray are this project's own estimates. Not modelled: seas
hitting the underside of a bridgedeck, a capsized boat filling up, and damage.

### Anchors and moorings

The **Anchor** page (in the panel and the headset menu) has the crew do it, or lets
you work the windlass yourself.

- **Anchor here**: sails down, head to wind, let go, fall back, then dig the anchor in
  with the engines. Pick 3, 5 or 7 metres of chain for each metre down to the bottom;
  the crew allow for the tide still to rise. **Weigh anchor** motors up to it and
  brings it home.
- **Mooring balls**: a few lie in the nearest water of 5 to 11 m. They are made up, not
  the real ones. *Take me there* puts you just downwind with the engine ticking over,
  or under sail if she has none; *Pick one up* takes you to it and makes fast.
- **What you see**: chain or rope from the bow roller, a catamaran's bridle, a black ball
  hoisted by day and one white light at the masthead by night. The plotter draws the
  balls, the anchor and how far you can swing, and warns if you drag.

The chain hangs in a curve and lies along the bottom until the pull lifts it. The anchor
digs in as it is dragged; it holds less when the chain pulls upwards, when she swings
round to a new side, and in weed or on rock. Past its limit it drags. So short chain
in a blow lets go, and more chain is the cure.

Curve and geometry are standard formulas; bow roller positions come from the models. The
weight of anchor and chain, how well each bottom holds, and how fast the windlass runs are
estimates. Small boats carry rope. Not modelled: boats sheering about at anchor as much as real ones
do, fouled anchors, a second anchor, other boats in the anchorage, and picking up a ball by hand.
The crew can miss a ball in 30 knots, or when wind and stream oppose; they go round
again, and say so if they give up. The Dinghy 15 has no engine, so sail up to
the ball and press *Pick one up* when you are on it.

### Heavy weather

The **Storm** page has what a boat carries for a gale, and winds up to 50 knots to try it in (the **Weather** page has them too).

- **Storm sails**: a storm jib, set on the forestay over the furled headsail, and a trysail, hoisted in place of the mainsail and sheeted
  to the quarters instead of the boom. Both are orange, so that a boat can be seen. With the sails on automatic the crew deep-reef and set
  the jib over about 36 knots and the trysail over 46, and change back when it eases. Or set either yourself, or run under bare poles.
- **A drogue**, streamed from the stern: a hundred or so small cones on a long line, with a bridle to both quarters. She runs on
  before the seas, at 2 to 4 knots instead of 6 to 9, and still steers.
- **A sea anchor**, a parachute on a long line from the bow, or from both bows of a catamaran: it stops her and holds her head
  to the seas, drifting at about a knot. An orange float marks it.

The crew take the sails down, turn her the right way and put either of them out, and get it in again: the drogue on the winches, the sea
anchor by its trip line. She cannot anchor while one is out. The Dinghy 15 has none of this: she belongs ashore.

The sails are the largest that the World Sailing Offshore Special Regulations 2026-2027 allow (4.27): the jib 5% of the
foretriangle's height squared, the trysail 17.5% of the mainsail's hoist times its foot. The number of cones follows published figures for
the Jordan series drogue, and the sea anchor is a third of the boat's length across, as US Sailing advises. Its line is
shorter than the makers ask for, so that it is set sooner. How the sails are cut, what they pull, the winds the crew change in, the stretch
of the line and what the winches can pull are estimates. Not modelled: chafe, a line that parts, and setting storm sails by hand on a wet
foredeck. `tests/run.sh storm.check.js [boat or all] [knots]` prints how each boat rides it out.

### Sea life and clear water

The **Sea life** page sets how often animals turn up (*Now and then* to start with, or
never) and brings some at once. The crew call out what they see.

- **Fish** mill about in schools over the shallows and scatter from the boat.
- **Sea birds**, gulls, wheel over the wake by day, gliding and flapping by turns, and drop to the water for a morsel. You hear them.
- **Sea turtles** row along on their own or by twos and threes, come up for a breath with their head out, and dive out of the way of the boat.
- **Jellyfish** drift with the current in a bloom of a few dozen, just down.
- **An octopus** creeps over the bottom in 10 m or less, about the color of the sand. Come close and it goes red and jets off.
- **Dolphins** ride the bow when you make a few knots, breathing and leaping.
- **Manta rays**, 4.7 m across, fly along beside you just under the surface. Now and then one leaps right out.
- **A whale shark** cruises by, so near the surface that its fin comes out.
- **Orcas** pass in a pod, coming up one after another.
- **Humpbacks** keep their distance. They blow a few times, lift their tail and go
  down; now and then one breaches.
- **Sperm whales** do much the same in 30 m or more, with a blow that goes forward and to the left, as theirs does.
- **A giant squid**, very rarely, over deep water. Live ones stay hundreds of metres down, so
  this one is for fun.

The bottom shows through the water where it is shallow enough, with light playing on it, and
coral heads grow here and there, in loose groups, in 2 to 19 m of sea (never in lakes or rivers) within 32° of the equator. *Crystal*, *Clear*, *Coastal* and *Murky*
set how far down you see, from about 35 m to 3 m; *Auto* picks clear water in the tropics and
coastal elsewhere. What the bottom is made of follows the Anchor page. *Take me to the
shallows* goes to the mooring balls, which is the place to look for fish and coral.

Manta rays, whale sharks and turtles turn up by themselves only within 35° of the equator, but come anywhere when called. The birds, the turtles,
the jellyfish and the octopus do not wait for the others to leave, so gulls may wheel over a whale.

Depths are the simulator's own. Corals, weed and where the animals are, are made up, so do not
read a real reef into them. Sizes are the animals' real ones, roughly; how clear each kind of water is, and how
they behave, are estimates. None of these animals touches the boat, and each keeps to water deep enough for it; if you
run aground they leave. You cannot go under water to look.

**Coral heads are solid.** Most stand about a metre off the bottom, one in five 2 to 3 m, so they matter in water up to
about 6 m deep. Charts and plotters do not show them: keep a lookout, raise the boards or keep off. There are none where
you start or round the mooring balls.

**Breakers.** Seas stand up as the water shoals and break where it is nearly twice as deep as they are high, then run in to the
beach as white water; small ones just lap in. The boat rides the same water: crests throw her in, and between them it sucks
back out. Off a beach the wind blows away from, they only die down. They are not bent round to face the shore, and those more
than about 500 m from the boat are not drawn.

**Touching.** Whatever touches, the bottom or a coral head, pushes back where it is touched: a keel, either daggerboard, a
rudder or a hull. Catch one daggerboard and she slows and slews round it; clip a head and it shoulders her off her
course; ride up on a bank and she stops. The crew say what touched. It does no damage, and how hard the ground holds is
an estimate.

### Hazards

City builders have disasters; the **Hazards** page has these. Bring one on, choose how bad
(*Mild*, *Bad* or *Worst*), and see how she copes. They come one at a time and only when asked.

- **Waterspout.** Comes for you with storm-force winds that turn right round as it passes over.
- **Tidal wave.** A single steep wave, 11 m high when *Bad*. At its *Worst* it is 18 m, and breaks as it reaches you.
  The sea sinks ahead of it and runs back to meet it.
  Meet it bow or stern first.
- **Whirlpool.** A hole in the sea with a current round it that draws you in.
- **Rapids.** Fast, broken water with rocks in it, and she can strike them.
- **Volcano.** Rises out of the sea, sends out waves and throws lava bombs, some of them at you.
- **Kraken.** Takes hold of the rails and heaves. It tires sooner of a boat that pulls.
- **Megalodon.** Circles, then rams the side.
- **Giant lizard.** Wades up, roars, and brings its tail down on the water beside you.
- **Pirate ship.** A black square-rigger that comes down from windward and fires broadsides. A ball through
  the side lets in water until the crew plug it; some go through a sail or the rigging instead. She cannot sail close to the wind, so you can.
- **Pirate skiffs.** Fast open boats with rifles, which try to get a grapnel over the rail and climb aboard. Weave and
  they cannot hold on. High sides help too.
- **Angry orcas.** They bite the rudder and hold it hard over, which slews her round, and they ram her sides. Each bite leaves
  less of the blade. A catamaran has a second one, a monohull does not. They give up in water less than 20 m deep.
  Orcas off Spain and Portugal have been breaking rudders since 2020; these are a simplified version.

There are lower-risk ones too:

- **Wakeboard boats.** One to three of them, on lakes above all, run up and down close by with somebody on a wakeboard or surfing the
  wake. Their wakes come out of the same sums as every other boat's, raised to what was
  measured behind a real one: about 0.6 m from trough to crest close by when wakeboarding and 0.7 m when wakesurfing, and a third
  more at the largest size. They roll a small boat hard. Take them on the bow.
- **Windsurfers.** Windsurfers and wing foilers cross ahead and astern. They keep clear if you hold your course, mostly: now and then one is
  not looking, or falls in right ahead. Nobody is hurt if you run into one. They need 8 knots of wind.
- **Seaweed.** Rafts of it, with room to steer between them. What you sail through catches on the keel or daggerboards, the rudders and a turning propeller.
  It drags, it takes some of the rudder's bite and most of the propeller's thrust, and **it stays until it is cleared**, after the rafts have gone.
  *Clear it*, at the top of the **Sail** and **Hazards** pages, sets the crew to it: they reach the rudder below 6 knots and the rest once she has all but stopped. Going
  astern washes it off too, and a daggerboard comes up clean.
- **Icebergs.** Bergs with a ledge under the water that reaches out further than the ice above, and growlers, awash and hard to see, which
  she can shoulder aside. Hit a berg at speed and she takes in water until it is plugged. When it is *Bad* a piece breaks off and sends
  out a wave; at its *Worst* there is a berg right in her way.

*Meet it*, *Run*, *Sails down* and *Full ahead* are there for when there is no time to look for
them, and *Hard on the wind*, *Weave*, *To the shallows* and *Hold her course* for those that can be beaten that way.
Afterwards you are told how far she heeled and pitched, what she shipped and what hit her, and the
last few results stay on the page to compare boats. *Send it away* ends it; *Start again*
rights a boat that has capsized.

Nothing decides beforehand who goes over. The water, wind, rocks and blows act on the hull and
sails through the same physics as the rest of the simulator. So keelboats are laid over and come back,
the dinghy capsizes readily, and the catamarans stay flat until a bad enough waterspout gets
under them, after which they stay upside down. How big and strong each hazard is, is made up to
make a good story; do not take seamanship from it. Boats are never sunk, and a bitten rudder is
mended when the orcas have gone. Sails can tear and the mast can come down: see *Damage* below.

`tests/run.sh hazards.check.js [boat or all] [hazard] [small, big or worst] [fight or damage]` prints how each boat fares;
`fight` has her do what the tip says against pirates and the tidal wave, `damage` lets sails tear and the mast come down.

### Damage

Sails tear and masts break, in a hazard or on any windy day. Each sail will stand so much apparent wind, more when it is
reefed or part rolled away. Over that, or left flogging in a blow, it wears, and the crew warn you before it goes. With them reefing
and changing sails (*Trim*, and the headsail on automatic) nothing breaks in an ordinary wind up to 45 knots.
Hold full sail up in 30 and something will.

- **A torn sail** pulls less and flogs, and goes to ribbons if it stays up. Take it down and the crew patch it in about a
  minute; they do so by themselves if the sails are theirs to handle. A patched sail is a little weaker.
- **The mast** goes after one blow too many: crash gybes, being laid flat with sail up, a breaking wave, cannonballs in the rigging, or a
  keelboat rolled right over. It falls to leeward with the sails on it. Until it is cut away it drags, in time it
  holes the hull, and the engines stay off because of the lines in the water. Then motor home, or set up a jury rig: a scrap of
  sail on the stump, which will take her across and down the wind but not up it. Without a mast she rolls more quickly.

The buttons for all this appear at the top of the **Sail** and **Hazards** pages when something is broken. *Mend everything* puts it all
right on the spot, as does *Start again*, and *Damage: Off* on the Hazards page keeps anything from breaking.
What each sail will stand (`STAND` in `src/sail/damage.js`), how fast it wears and how hard each blow is are estimates, not sailmakers' or
riggers' figures. `tests/run.sh damage.check.js [boat or all] [crew or hold]` prints what breaks in which wind, with the crew reefing or with all sail held up.

### Racing

The **Race** page lays a course to windward of you, anchors a signal boat at the starboard
end of the line and runs the start. Sounds come from her horn, flags fly from her mast, and
the crew tell you what each signal means, on the page and on the instruments in a headset.

- **Race card**: *W1*, *W2* and *W3* go up and down the wind one, two or three times, *T1* is a
  triangle and *O1* a triangle followed by one more up and down. The beat is 0.3, 0.5 or 1 nautical
  mile, shortened where land or shoals are in the way. Mark 2 is red, 1 and 3 are green. All marks are left to port and every race
  finishes back at the starting line. The codes are this simulator's own.
- **A club's course card**: on Lake Travis the Austin Yacht Club's buoys are out all the time:
  its lettered buoys in yellow, the numbered channel buoys in red (even) and green (odd), on the
  water and on the plotter. The Race page then offers the long-distance courses of the club's
  [2021 course card](https://austinyachtclub.net/wp-content/uploads/2021-Course-Card.pdf), those
  for the wind there is (or *Every wind*). The signal boat anchors on H, off the club, the line square
  to the wind. A mark written with an *s* (Y-4's *9s*) is left to starboard. Boats finish through the
  starting line coming from the last mark, so where that mark is to leeward they finish going upwind.
  The card has no positions, only a sketch, so the buoys were placed from the sketch on the real
  shoreline and moved until the courses came out at the card's lengths (`src/sail/coursecard.js`
  says how close). Not for navigation.
- **Start**: *5 minutes, flags* is rule 26 of the Racing Rules of Sailing 2025-2028 (signals at
  5, 4, 1 and 0 minutes). *3 minutes, sounds* is US Sailing's Appendix U. *1 minute* is for
  practice. You can skip on to the next signal, except in the last minute, or postpone (AP).
- **Preparatory flag**: with *P* you go back if you are over at the start. With *I*, if you are over in the
  last minute you go back round an end. With *U* or *Black* you are then out.
- **Judging**: X flag if you are over early; no start or finish unless you cross between the ends
  from the right side; each mark rounded the right way (a taut string along your track);
  a one-turn penalty, one tack and one gybe, for touching a mark or the signal boat; and
  disqualification for more than ten seconds of engine after the preparatory signal.
  Sailing together you race the other boats: see *Racing each other*.
- **Result**: your time from the starting signal, each leg, and how that compares with the best the
  boat's polars allow. That figure counts no tacks, waves, current or wind shifts, so 100% is out of reach.

A beam stands over the next mark and a band along the line; *Hide* takes both away, as at sea.
The plotter shows the course, the line and the laylines. At night the marks flash.

You race the clock: there are no other boats, so no right-of-way rules, general recall or
scoring, and the Z flag is left out. The hull is judged by its waterline, not bowsprits.
Nothing stops the boat when it hits a mark or the signal boat. The course does not move
if the wind shifts. Ten seconds of engine is this simulator's own allowance; the rule has none.

### How close is it

`tests/run.sh` sails the boats against thirty-two speeds reported in published
sailing tests: 17 of 32 fall inside the reported range, and all are within 17% of
the middle of it. The misses: the Monohull 48 is fast upwind in a breeze (8.8
against 7.2 to 7.8) and the Monohull 60 a tenth of a knot over both its upwind
figures; the Cruising cat 51 upwind in 12 knots and the Performance cat 54
reaching are about 12% fast; the Cruising cat 46, B is 15% fast on one beam reach of four
sources (8.3 against 7 to 7.4, sail not stated); the Performance cat 50 is 7% fast at 80 degrees apparent and
6% slow at 120; and the Performance cat 52 is 8% slow close reaching (but that was the
daggerboard version). The Cruising cat 51, B is 13% fast close-hauled in 11 knots, and 7 and 17% slow under her Code 0. The Performance cat 52, aft helm is 16% fast upwind. The Cruising cat 46, A is 10% slow reaching on her jib and 11% slow under her Code 0. The Cruising cat 50 is sailed here as her reviewers had her, with ten
aboard; the angle they sailed is not stated.
Review speeds are themselves rough, taken in whatever sea was running, and the
sails carried are not always stated. The fast ones have not been slowed to
suit: against the certificates and the builder's figures below, the physics comes
out slow, not fast.

`tests/run.sh calibrate.js [every nth point] [boat] [--fail]` puts it in one table, with no page:
for each boat, the published tests against the speed the physics settles to, and the stored
polars against it again, so a physics change that moves a polar shows up. The Calibrate
workflow runs it on every change to `src/sail` and fails past 20% on a published test or
0.15 kn on a polar; `tests/make-polars.js` then remakes the polars. Most misses are fast, by
5% on average, so the next step is tuning the shared constants to bring them in.

`tests/polar-tables.sh <folder>` works out every boat's whole polar again and writes a table (CSV) for each: speed, VMG,
heel and leeway at every wind speed and angle, and how far that is from the stored polar. The Calibrate workflow
does the same, fails past 0.15 kn, and keeps the tables with the run. `tests/run.sh polar-table.js <boat>` prints one,
also for a boat in a folder of her own, with or without polars.

`tests/run.sh polar-fit.js <boat> [table.json]` fits a boat's sail lift, skin friction and wave drag (and, on a
catamaran, what the rig keeps close-hauled) to a published polar, or to her published sailing tests, and reports the
error before and after. It changes nothing: it prints a `tune` to put in the boat's specification, after which her
polars have to be made again. No boat has one yet.

All of these sail the boat through `settle` in `src/sail/polar.js`, which knows the physics only by a small
interface (`setup`, `frame`, `read`), so a native force model can be put through the same runs.

Against ORC certificates (flat water, racing trim), the Monohull 26, sport comes out about 6%
slow on average (9 to 11% in 6 to 8 knots, within 4% from 16 knots up) and the
Monohull 54, A about 3% slow against a sister boat's. Against the Performance cat builder's
VPP the Performance cat 50 and 46 come out about 10% slow on average, and about 20%
slow reaching in 16 to 20 knots.

Both comparisons were made before asymmetric spinnakers were given ORC's figures for one tacked
on the centreline. That moves the Monohull 26, sport and the Performance cat 50 and 46 only
from about 150° down: 1% slower on average over all angles, but about 10% slower at 165°.

Keelboat hulls use the ORC VPP's friction line and form factor. Catamaran hulls
take their form factor from the Southampton catamaran tank series, and a
catamaran's rig is given three quarters of the ORC lift close-hauled
(`TUNE.catUpwind` in `src/sail/boat.js`): ORC's tables are measured on monohull
rigs, and without it the cruising cats beat to windward far faster than any
review reports.

Not published, so estimated: centres of gravity, windage, keel chords and
positions, rudders, and the areas of the Cruising cat 51's Code 0 and the Performance cat 52's reacher.
Two sail plans are listed for the Performance cat 52; the smaller is taken to be the forward-helm version's. No
sail areas were found for the Cruising cat 54, which carries the Cruising cat 50 sails. There were
no published test speeds to check the Performance cat 46 or the Cruising cat 54.

Left out: spray, broken gear, and what the shore does to the wind.
A game for learning and comparing, not a tool for planning a real passage.

## Getting around

| | Apple Vision Pro | Meta Quest | Desktop |
|---|---|---|---|
| Move | Look at a floor or deck and pinch. Hold the pinch to see the landing ring, release to go. | Point a controller (or hand) and pull the trigger / pinch. Left stick glides. | Click a floor, or W A S D |
| Turn | Turn your body; *Turn* buttons in the menu | Right stick snap-turns | Drag, or Q / E when walking |
| Places | Pinch the floating **Menu** pill low in front of you, or turn your left hand palm up and look at it | The **Menu** pill, X or Y on the left controller, or palm up with hand tracking | Buttons in the panel |
| Go sailing | *Sail ›* at the top of the menu: the simulator opens with the same boat | Same | *Sail this boat* |
| Boats | *Boats* in the menu | Same | The boat picker, or click another boat from *Outside* |
| Overview | *Model* in the menu: a table-top model; pinch a deck on it to go there | Same | *Outside*, or *Model* for the boat alone with no sea: drag to turn her over, scroll to zoom |
| Your height | *Settings* in the menu | Same | The gear button in the panel |
| Sit, lie down | Stand over a seat or berth, then *Sit* or *Lie down* in the menu | Same | Look at a seat or berth and press X (sit) or Z (lie down), or the buttons in the panel |
| Boat options | The toggles at the top of the menu's places page | Same | *Options* in the panel; in the simulator, *Options* on the *Boat* page |
| Holidays (13 December to 6 January) | *Christmas lights* and *Fireworks* on the menu's places page | Same | *Holidays* in the panel |

Whatever a pointer is on lights up: a menu button gets a yellow outline and the
beam turns yellow with a dot at its tip. The beams can be made thicker (or
thinner) under *Settings* in the headset menu, or *View* in the simulator, and
the palm-up gesture turned off there. Going between the walkthrough and the
simulator in a headset (*Sail ›* here, *Walk through* on the simulator's *Boat*
page) keeps you in VR where the browser allows it (the Quest Browser hands the
session over); otherwise the new page asks you to press *Enter VR* again.

You are at real scale, so you can also just take a step or lean to look around
a cabin. Teleport targets are any floor, deck, stair tread, the trampoline, the
coachroof and the swim platforms. Pointing through a wall at a floor beyond it
works too, which helps in tight cabins.

### Sitting and lying down

Look at a seat, a settee or a berth and choose *Sit* (X) or *Lie down* (Z); in a
headset, stand over it. Sitting puts your eyes where a seated person's would be,
with your back to the seat back. Lying down finds which way the berth runs, lays
a figure as tall as you along it (head to the pillows) and says how long and wide
the berth is through the spot you chose, and how much room that leaves you. Get up
by walking, or with *Stand*; the figure stays on the berth so you can look at it
from the door, until *Clear figure*.

Some boats have optional extras, such as the first two big monohulls' windscreen or the 54 B and 60 monohulls'
sprayhood, shown or hidden with their toggles (each starts as the builder's photos
show the boat); the choice is kept per boat in
the browser's settings and is the same in the walkthrough and the simulator.

The cruising boats (every catamaran, and the Monohull 48, 54 A, 54 B and 60) also have *Load*: *Light ship*, as the
builder publishes her and as she sailed here before, or *Loaded* for a passage, with full tanks, a crew of four and
stores (5% of her light ship: an estimate). Loaded she is 1.5 to 2.9 t heavier, floats 4 to 8 cm deeper at the dock
and under sail, and sails by polars of her own, a little slower in light air.

### Christmas and New Year

Within twelve days of Christmas (13 December to 6 January) the walkthrough offers
*Christmas lights*, which strings coloured lights up the mast and rigging of every boat on a
snowy night, and *Fireworks*, which go up in the direction you are looking. Both start
off, except that the lights start on from 24 to 26 December 2026 (`LIT` in `src/season.js`) for
everyone who has not turned them off. With the lights on, the fireworks come on by themselves on New Year's Eve and
New Year's Day unless you turned them off. To see them on any other day, add
`?holiday=christmas` or `?holiday=fireworks` to the address.

### Your height

The gear button opens the settings, where you set how tall you are; your eyes are
put 11 cm below that. On the desktop you stoop in the Monohull 25's cabin, where
there is not room to stand up. A headset measures your height itself, so it ignores the
setting unless you ask for it: tick *Use this height in a headset too*, or open
*Settings* in the headset menu, where − and + make you shorter or taller than you
are now and *Always* gives you the chosen height even sitting down (choose it
again after you sit down or stand up). The sailing simulator uses the same
height; there it is on the *View* page of the menu. Settings are kept in the
browser, so a headset and a desktop each have their own.

### Design feedback

For people fixing the models. Turn on *Developer: design feedback* in the
settings (the gear button in the walkthrough, *Settings* under the simulator's
panel). A *Report* page then appears in both pages' menus, in a headset too:
*Mark a spot*, click or pinch the place on the boat (light showing through, a
gap, something poking out of the hull), and say what is wrong. The report gives
the spot and where it was seen from in boat coordinates, the material there, and
how to stand at that spot from the console, so a person or a coding agent can
find it. It goes to this repository's issues, or for a boat imported from GitHub
to that boat's own repository, labelled `design-feedback` and the boat's id.

With a GitHub token in the settings (fine-grained, *Issues: read and write*;
kept in this browser only and never put in a report) each report is filed at
once. Without one, reports are kept, and the desktop panel lists them as links
that open GitHub's new-issue page already filled in.

### More boats, from git

Anyone can add a boat without changing this repository. Put it in a git
repository of its own, starting from [`boat-template/`](boat-template/): a complete,
invented 9.2 m sloop with an [`AGENTS.md`](boat-template/AGENTS.md) that walks a
coding agent (or a person) through turning it into another boat. Then, on either
page, open *Settings* (the gear in the walkthrough, *Settings* under the sailing
panel), find *Boats from git*, and paste the repository's link:
`github.com/owner/repo`, `owner/repo`, a link to a folder in one
(`github.com/owner/repo/tree/main/sloop`), GitLab and Codeberg links, or any
address that serves the raw files. `./boat-template/` imports the template from
this site, to try it.

A repository can also hold a whole fleet, with a `fleet.json`. The boats of Austin Yacht Club are one:
paste `github.com/ericvh/ayc-boats` for all 39 (Pearson 26s, Ensigns, J/24s, trimarans, Nacras, Lasers and
the rest), or `github.com/ericvh/ayc-boats#j24` for one of them.

The boat's `boat.json` lists its files. They are fetched once and kept in the
browser, so the boat stays as it was until you press *Update*; *Remove* takes it
away. A boat with a sailing specification can also be sailed; one without
appears in the walkthrough only. If it brings no polars, the crew borrows those
of the most similar boat here. Its specification can say where her sheets run
(`sheeting`, in the form described in `src/sail/sheeting.js`). **Importing runs that repository's code in the
page, so import only boats from people you trust.**

For a boat folder, `tests/run.sh make-polars.js path/to/boat > path/to/boat/polars.js`
makes its polars from the physics. `tests/run.sh fleet.check.js` checks how boats from outside are taken in.

### Keep a copy

Looks, saved designs, settings and imported boats are kept in the browser, so they do not
follow you to another browser or a headset, and go if the site's data is cleared. *Settings →
Keep a copy*, on both pages, saves them all:

- **To a file.** *Save everything to a file* and *Open a saved file*. No account needed. In
  browsers that allow it (Chrome, Edge) a second button saves straight back to the same file.
- **To a GitHub repository of your own.** Give it as `owner/repo`, with a folder after it if you
  like, and a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for
  that one repository (*Contents: read and write*). Each save is one commit. Bringing it back
  from a public repository needs no token, which spares typing one in a headset.

Both hold the same document. In a repository it is called `library.json`, so the designs in a
public one can also be opened by others from the *Look* page, and logos or designs you listed
there by hand stay. Where a saved look or design differs from yours you are asked which to
keep. Imported boats are saved as links with the commit they were fetched at, not as copies,
and are only imported again if you say so, as that runs their code.

Tokens are never part of a copy. They stay in the browser, where the code of a boat you import
could read them: give a token no more than the one repository. Anyone can read what you save to
a public repository, settings such as your height included.

### 360-degree photos

`?photos` lays 360-degree photos of the real boat over the model. Each surface takes
its colour from the photos that could see it, so there is real depth and true scale,
and you can walk between the spots where they were taken. Surfaces no photo saw
keep the model's own look. To try it without photos,
<http://localhost:8790/?boat=cruisingcat51&photos=test> uses pictures of the model itself.

Put the photos in `panos/<boat id>/`: the usual 2:1 JPEGs that 360 cameras write.
Then work out where each was taken with the alignment page,
<http://localhost:8790/align.html?boat=cruisingcat51>:

1. **Add photos**, and *Go to* the place in the model where the photo was taken.
2. Click a sharp corner in the photo, then the same corner in the model. Drag to look
   round, scroll to zoom in, W A S D and R F to move through the model.
3. After four corners it finds the camera, and both views look the same way from then on.
   Add more until there are about twelve, all round, and above and below too. It says
   how sure it is and which points look wrong. *Photo over model* shows how well it fits.
4. **Save panos.json**, and put it beside the photos.

Points are kept in the browser as you go, and in `panos.json`, so you can come back to
them. *Practice photo* makes one with a known answer, and tells you how close you got.

In trials with clicks 0.2 degrees out and a model 5 cm out, eight points put half the
cameras within about 3 cm and nine in ten within about 6; twelve points, 2 and 4 cm.
With a model 10 cm out, double that. (`tests/run.sh photopose.test.js`)

`panos.json` can also be written by hand:

```json
[{ "file": "saloon.jpg", "t": 0.2, "s": 6.7, "y": 2.7, "heading": 20, "pitch": 0, "roll": 0 }]
```

`t`, `s` and `y` say where the lens was: metres to starboard of the centreline, forward
of the stern and above the waterline. `heading` is where the middle of the photo looks,
in degrees clockwise from the bow.

Halfway between two photos, with stand-ins whose true view is known, this much of
the view is plainly wrong (off by more than about a tenth of full brightness):

| | Nearer photo on a sphere | Crossfade of two | Laid over the model |
|---|---|---|---|
| Positions exact | 16 to 47% | 38 to 54% | 1 to 3% |
| Positions 5 cm out | 17 to 47% | 38 to 54% | 6 to 14% |
| Positions 10 cm out | 17 to 47% | 38 to 54% | 10 to 24% |

Photos placed with the alignment page, ten points each with those same errors, gave 8
to 11%. The model's own errors (below) count too: where it differs from the real boat,
edges smear or show double. Reflections, and the tint of glass, end up painted on what
is behind them. `tests/photos.js` makes these figures.

`panos/` is left out of git and of the published site. Use photos you took or have
permission for. The tour on the builder's site is not usable: its
photographer, Imacis, forbids copying or changing it.

## How accurate is the Cruising cat 51

A dimensionally faithful architectural model, not a photogrammetric scan and
not the builder's CAD.

- **Overall size**: published figures. LOA 15.54 m, beam 8.08 m, air draft 23.25 m.
- **Plan positions** (bulkheads, berths, heads, galley, seating, stairs, helm,
  deck hatches, lounge deck, foredeck lounge): traced from the builder's own
  presentation plans, including the owner's hull plan, against a metric
  grid scaled on the beam. Expect about ±5 cm.
- **Heights** (sheer, saloon sole, coachroof, hardtop, boom): scaled from the
  published side profile and tied to review figures (bridgedeck clearance about
  0.9 m, saloon headroom about 2.1 m). Expect about ±10 cm.
- **Checked against photographs**: the builder's 360-degree tour of a real
  Cruising cat 51 was used to correct the arrangement and look of the cockpit, aft
  deck, helm, lounge deck, foredeck, saloon, galley and cabins. From it came:
  the helm well with its bench, wheel pedestal and the two moulded steps up to
  the lounge deck; the lounge deck recessed into the hardtop with a white
  floor; stainless posts under the hardtop; the tender platform; twin skylights; the lower, dark-mullioned
  saloon windows with curtains; the nav station in the aft-starboard corner;
  pale teak, dark cabin sole, white hull-side panels with oak rails, and the
  height of the hull windows.
  The way out to the cockpit (one opening from the galley counter to the helm
  stairs, its three panels stacked behind the stairs), the smoked one-piece
  hatches to the aft cabins, the starboard daybed, the aft beam, its bench and
  the plancha were then corrected from the saloon/cockpit plan and press
  photographs. The bench length and plancha position are measured from a stern
  photograph (about ±10 cm): the plan shows a gap between the two, the boat
  does not have one.
  The boat in that tour is the five-cabin version, so the desk, wardrobes and
  forward bathroom of the owner's version are modelled from the plan alone; the
  owner's lounge sofa follows a review photograph of an owner's hull.
- **Detail from press and review photographs** (sources in `lines.js`): helm
  wheel and instrument pod, winches, clutches and lines, cockpit cushions and
  table, hardtop lights, the masthead, spreaders, lazy bag and a radar dome,
  galley fronts and hob, cabin headboards and reading lights, saloon ceiling
  lights. The heads follow a photograph of the later Cruising cat 51. Wheel spokes, the
  masthead fittings, the anchor and how the lines are led are estimated.
- **Estimated, not published**: the hull section shape below the deck edge, and
  with it the exact floor width in the hull cabins (the modelled cabin soles are
  somewhat narrower than the plans suggest); the height of the cabin sole
  relative to the waterline; how deep the berth-head alcoves are under the
  saloon and cockpit seating; headroom in the hull passages beside the saloon.
- **Not modelled**: propellers (the stub keels reach the published draft; their shape and position, and the rudders, are estimated); inside
  doors (doorways are left open); the aft-cabin hatches are shown closed; davits, helm bimini, electronics
  other than the screens, instrument pod and radar dome; soft furnishings
  beyond cushions, curtains and bedding; engine rooms and forepeak lockers.
- **Finishes** use colours measured from the tour photographs (a patch of
  each surface, corrected for lighting against a white surface in the same
  frame): taupe-oak veneer, near-black sole, light grey upholstery, slate
  outdoor cushions, silvery teak, and the scatter cushions the boat was
  dressed with. The textures themselves are drawn procedurally; no
  photographs are used in the model. The values are in
  `src/boats/cruisingcat51/finishes.js`. Lighting is simple: there is no
  bounced light, so interiors look flatter than in photographs.

Dimensions and sources are recorded at the top of
[src/boats/cruisingcat51/lines.js](src/boats/cruisingcat51/lines.js).

## Tested

- Desktop preview in a Chromium-based browser: all fourteen Cruising cat 51 places,
  and walking between cockpit, saloon, both hulls, helm, lounge deck and
  transoms.
- The headset code path (enter VR, teleport, menu, places, snap turn, glide,
  table-top model, leaving VR) with Meta's WebXR emulator driving simulated
  Quest controllers.
- **Not yet run on a physical Vision Pro or Quest.** The Vision Pro pinch input
  ("transient-pointer") follows the WebXR specification but has not been
  exercised on the device or in the visionOS simulator.

## Layout of the code

```
index.html              page shell and desktop panel
serve.py                static server (http for desktop, https for headsets), and the relay for sailing together
src/main.js             renderer, scene, choosing a boat, VR button
src/fleet.js            the boats together: loading, which ones are drawn, moving between them
src/berths.js           how they lie: line-up, circle or marina, and the marina's docks, gangplanks and lines
src/env.js              sky, sea, sun and shadows
src/nav.js              desktop controls and headset locomotion
src/panel.js            the in-headset menu
src/settings.js         the visitor's settings (height, boat options), kept in the browser
src/options.js          a boat's optional extras (e.g. a windscreen): shown or hidden per the settings
src/season.js           when Christmas lights and fireworks are offered, and what was chosen
src/holiday.js          what they look like: the strings of lights, snow, night sky and fireworks
src/headheight.js       applies the height in a headset
src/posture.js          sitting and lying down; measures berths and lays a figure on them
src/backup.js, backup-ui.js  a copy of everything the visitor has made, to a file or their own repository
src/feedback.js         design feedback: mark a spot, file it as a GitHub issue
src/build.js            the version running, and whether a newer one is out
src/visits.js           counts visits to the published site, with the visitor's leave
visits.html             the hidden frame Google Analytics runs in
src/xrui.js             headset pointer beams, the palm-up menu gesture, carrying VR between pages
src/photos.js           lays 360-degree photos over the model (?photos)
align.html              works out where each 360-degree photo was taken
src/align.js            that page's two views, points and panos.json
src/photopose.js        the sums behind it
src/kit.js              modelling toolkit (boxes, lofts, ribbons; merges by material)
src/seamask.js          keeps the sea out of cabins that lie below the waterline
src/materials.js        shared procedural materials
src/boats/registry.js   the list of boats
src/harbor.js           which of them the visitor wants to see (My harbor)
src/boats/custom.js     the visitor's own boats: what is kept of them, and their files
src/customize.js        the customizer's panel in the walkthrough
src/sail/logos.js       the logos there are to put on a boat
src/dress.js            puts another finish on a boat's surfaces
src/extras.js           parts that can be added: bimini, sprayhood, arch, German mainsheet, flag, fenders, boards
src/sail/groups.js      blue water, keelboats, multihulls, centerboards: which is which
sail.html               the sailing simulator's page
src/sail/app.js         the simulator: boat, sea, camera and person put together
src/sail/share.js       the link to a boat in a place
src/sail/net.js         sailing together: the line to the relay, the shared clock, how each boat lies
src/sail/nats.js        sailing together when the relay is down: a room on a public NATS server
src/sail/others.js      the other boats, drawn
src/sail/voice.js       the others' voices: nearby, and by radio
src/sail/mates.js       friends as crew on one boat: who is aboard, and what they do with her controls
src/sail/world.js       one wind, sky, clock and chart for everyone in a room: the host's
relay/worker.js         the relay for the published site, on Cloudflare (serve.py is the relay for a working copy)
relay/turn/             the TURN server that carries voices where a network lets nothing straight through, on k3s
src/sail/coral.js       where coral heads stand, for the keel and the picture alike
src/sail/surf.js        what shoaling water does to the waves, likewise
  specs.js                each boat's sailing data, with where it came from
  boat.js, hydro.js, aero.js, weather.js   the physics (no graphics library)
  sheeting.js             where each boat's sheets run: travellers, cars, blocks, winches
  polars.js               target speeds, made by tests/make-polars.js
  wake.js, wake-view.js   the waves and foam boats leave: how they are worked out; how they are drawn
  wet.js, spray.js        water over the decks and below; how it and the spray look
  moor.js, jobs.js        anchors, chain, bridles and mooring balls; how the crew work them
  drag.js                 the drogue and the sea anchor
  tackle.js               how all that gear looks
  phrf.js                 handicap ratings, and corrected time for a mixed fleet
  race.js, committee.js   the course, starts and judging of a race; its signal boat, flags and marks
  office.js, office-view.js   the race committee: courses, fleet, log and hazards; its screen
  bump.js, rules.js, meet.js   boats sailing together: hulls that touch, who was in the wrong, and the call on it
  life.js, creatures.js   the sea life, from jellyfish and gulls to whales: what they do, and how they look
  damage.js, wreck.js     what tears sails and brings the mast down, and how that is mended; how the mast falls
  stars.js, stars-view.js bonus stars in a race: taking them and sending what they hold; how they look
  hazards.js, hazards-view.js, pirates-view.js   waterspouts, great waves, monsters: what they do to sea, wind and boat; how they look
  mild.js, mild-view.js       the lower-risk hazards: wakeboard boats, windsurfers, seaweed, icebergs
  weed.js                     seaweed on her keel, rudders and propellers, and clearing it
  crew.js                 autopilot commands, tacks, sail changes, advice
  sea.js, rig.js, chart.js, sound.js       what you see and hear
  isles.js                                 the shape of the made-up islands (chart.js draws them)
  people.js, stance.js    the people aboard, drawn: where each belongs, how they walk there, stand, sit and hold the wheel
  seats.js                the floors and seats of a boat, found in her own model
  person.js, crew-list.js, crew-page.js    a body and what it wears; who is aboard; the Crew page
  swim.js                 swimwear, cut from the shape of the body itself
  look.js                 her paint, name, logo and sail cloth (the Look page)
  player.js, hud.js, controls.js           hands, instruments, menus
  screens.js              the live displays and chart plotters on the boats
  place.js, live.js       real coasts and sea beds; the weather there now
  terrain.js              a real place without its graphics, shared with the Vision Pro app
  landmarks.js, structures.js, landmarks-view.js, landmarks/   buildings, bridges and lights of real places
  designs.js, designer.js   places of your own: what one is and where it is kept; the chart it is drawn on
  tide.js                 rise and fall of the water, and its streams
  heavens.js, sky.js      sun, moon and stars; sky, clouds, fog and lightning
  skybox.js, skybox/      pictures of sky and shore in place of the drawn ones (painted by tools/skybox.py)
  lights.js, rain.js      navigation, cabin, shore lights; rain and snow
src/people/             the bodies: shapes, hair, clothes, skins and poses (see its LICENSE.txt and ASSETS.txt)
tools/people/           makes src/people/data from the full-size meshes
tools/stamp.py          marks the published copy with its version
tools/club.py           makes a version of the site with one fleet's boats alone (/ayc/)
tests/run.sh            the physics checks
tests/polar-tables.sh, polar-table.js   every boat's polar from the physics, as tables
tests/polar-fit.js      fits a boat's coefficients to a published polar
tests/polar.check.js    checks those tools
tests/people.check.js   the people aboard, as they are read back from settings
tests/custom.check.js   the visitor's own boats: saving, lists, files, a saved copy
tests/harbor.check.js   the groups of boats, and choosing which are in the harbor
tests/hazards.check.js  how each boat takes each hazard
tests/landmarks.check.js  every place's landmarks: spans, clearances, open water under bridges
tests/designs.check.js  places of your own: cleaned, built, started afloat, shared
tests/wake.check.js     the waves each boat makes
tests/waves.check.js    waves of your choosing, and where crests break
tests/gusts.check.js    gusts that land and fan out: what the sails feel, and that the water shows the same
tests/net.check.js      sailing together, without a browser
tests/phrf.check.js     each boat's handicap rating, and the line that estimates one
tests/meet.check.js     boats that touch, the racing rules between them, a race for the fleet
tests/office.check.js   the race committee
tests/stars.check.js    bonus stars in a race, and three boats that send each other hazards
tests/relay_check.py    the relay in serve.py, over real connections
tests/mates.check.js    friends as crew on one boat, without a browser
tests/together.mjs      a whole race between browsers, over a relay
tests/mates.mjs         a skipper, a crew member and an onlooker, in three browsers
tests/voice.mjs         voices between browsers
tests/damage.check.js   what breaks in which wind
tests/clearance.js      do the sails and sheets cut through the boat? (run in the browser)
tests/photopose.test.js checks those sums
tests/photos.js         measures the views between 360-degree photos (run in the browser)
src/boats/README.md     how a boat is built: contract, rules, method
src/boats/cruisingcat51/       the worked example
  lines.js                dimensions and hull lines
  hull.js                 hulls, lining, decks, bridgedeck, scoops, trampoline
  exterior.js             coachroof, cockpit, helm, lounge deck, foredeck, rig
  interior.js             saloon, galley, hull cabins and heads
  index.js                assembly and the list of places
docs/<boat>/            screenshots
models/                 each boat exported as a .glb file
vendor/three/           three.js r170 (MIT licence)
```

Everything is authored in boat coordinates in metres: `t` to starboard of the
centreline, `y` above the waterline, `s` forward of the stern.

## Extras

- `models/<id>.glb` holds each boat as a binary glTF file, for Blender, or for
  Reality Converter if you want a USDZ for a native visionOS app later. These
  are snapshots: after changing a boat's code, use **Download model (.glb)**
  in the desktop panel to save a fresh one.
- `?boat=cruisingcat51&place=saloon` opens the desktop view at a place.
- `?emulate=1` loads Meta's Immersive Web Emulation Runtime from a CDN so the
  VR path can be tried in a desktop browser.
- `?full` gives a Quest (or Pico) the same detail as Vision Pro and desktops,
  on both the walkthrough and the sailing page, to see what it costs in frame
  rate: the whole fleet, soft shadows and bigger shadow maps, and on the water
  the finer sea, more spray and stars, full-resolution shore and more aerial
  photo detail. Fixed foveation stays on. `?light` does the opposite on the
  sailing page, giving any browser the Quest's lighter settings.

Boat and builder names are their owners' trademarks. These are independent
models made from published dimensions, plans and photographs for personal
evaluation; they contain none of the builders' artwork, photographs or 3D
assets.
