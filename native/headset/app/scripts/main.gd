extends Node3D
## Boat Walk for headsets that run OpenXR (Meta Quest, Steam Frame): go aboard a boat at true scale, and sail her on the web
## simulator's own physics. Without a headset it opens in a window, to be tried with the mouse and keys.
##
##   Main
##    ├ world        everything the physics places, in its coordinates less `_base` (a long sail never runs out of precision)
##    │  ├ pose      the boat where the physics has her (still, when moored): her model, sails and sheets
##    │  ├ sea       round you, at y = 0, with the physics' waves on it
##    │  └ regatta   other boats, marks, islands, ground tackle
##    ├ origin       where you stand aboard; it goes with her, heel and all, or keeps the horizon level
##    │  ├ camera, the two controllers
##    │  └ panel, numbers
##    └ sky and sun

const BASE := 1024.0                 # the world is moved by whole steps of this, metres
const SEAS := [["flat", "Flat"], ["sheltered", "Sheltered"], ["bay", "Bay"], ["open", "Open sea"]]
const POINTS := ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
const PREFS := "user://prefs.json"
## Rows of the Vision Pro app's menu that mean nothing with controllers, by how their label begins.
const NOT_HERE := ["Steering bar", "Sound"]
## The menu's pages this app can show. The menu is shared with the Vision Pro app, which gains pages this one can't draw yet.
const PAGES := ["sail", "trim", "shape", "race", "weather", "anchor", "storm", "place", "boat", "view"]

var sim: Sim
var prefs := { "boat": "cruisingcat51", "knots": 14.0, "sea": "bay", "from": 0.0, "gust": 0.5, "kn": 0.0, "to": 90.0, "mix": "regular", "tide": 0.0, "tidal": false,
	"islands": false, "heel": true, "readout": true, "others": 0, "mixed": false, "loaded": {}, "group": "" }
var boats: Array = []                # [{ id, name }], every boat the app was built with
var groups: Array = []               # [[id, name, [boat ids]]], as on the web page

var world := Node3D.new()
var pose := Node3D.new()
var sea: Sea
var regatta := Regatta.new()
var origin: Node3D
var camera: Camera3D
var hands: Array = []                # the controllers, left then right
var lasers: Array = []
var panel := Panel3D.new()
var numbers := Label3D.new()
var sun := DirectionalLight3D.new()

var in_xr := false
var xr: XRInterface
var model: BoatModel
var sails: Sails
var ropes: Ropes
var about: Variant = null            # her figures, and how much deeper she floats loaded
var boat_id := ""
var place_id := ""
var spot := Vector3(0, 1, 0)         # where you stand, boat space, on the floor
var facing := 0.0                    # the way you face aboard: radians clockwise from the bow
var foot := Vector3.ZERO             # where your head was over the floor of the room when you took that spot
var sailing := false
var v := PackedFloat64Array()        # the physics' last step
var wheel := 0.0
var hand_helm := false
var idle := 0.0                      # seconds since the helm was last moved by hand
var rigged := -2
var gear: Variant = null
var page := "sail"
var menu_now := {}
var said := ""
var said_for := 0.0
var status := ""
var _base := Vector2.ZERO
var _actions: Array = []             # for a page of the app's own: what each button does
var _since := { "menu": 9.0, "numbers": 9.0, "keep": 0.0, "heard": 0.0 }
var _loading := {}
var _snap := false
var _menu_down := false
var _look := Vector2.ZERO            # in a window: the way you look, yaw and pitch
var _frame_ms := 0.0
var _test := {}
var _poke: Array = []              # a test's press on the panel: [where, pressed]
var _last_button := ["", ""]      # the last button each controller sent, for the readout

func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	for i in args.size():
		if args[i].begins_with("--"): _test[args[i].substr(2)] = args[i + 1] if i + 1 < args.size() and not args[i + 1].begins_with("--") else "1"
	sim = Sim.new()
	if _test.has("check"): return _check()
	_read_prefs()
	var list: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://boats/index.json"))
	boats = list if list is Array else []
	var g: Variant = sim.ask("groups")
	groups = g if g is Array else []
	_scenery()
	_start_xr()
	_people()
	add_child(world)
	pose.name = "pose"
	world.add_child(pose)
	sea = Sea.new()
	world.add_child(sea)
	regatta.sim = sim
	regatta.load_boat = load_boat
	world.add_child(regatta)
	panel.side_pressed.connect(_side)
	panel.row_pressed.connect(_press)
	if not sim.error.is_empty(): status = sim.error
	if _test.has("wind"): prefs.knots = float(_test.wind)
	if _test.has("sea"): prefs.sea = _test.sea
	if _test.has("others"): prefs.others = int(_test.others)
	if _test.has("islands"): prefs.islands = true
	var first: String = _test.get("boat", prefs.boat)
	if not _named(first): first = boats[0].id if not boats.is_empty() else ""
	choose(first, _test.has("sail"))
	if _test.has("shot"): _shoot()

## Run the Vision Pro app's checks of the bundled physics in this engine, and stop: `-- --check` (or `--check quick` for the menus alone).
func _check() -> void:
	for n in [world, pose, regatta, panel, numbers, sun]: n.free()
	var bad := not sim.error.is_empty()
	if bad: print("error: ", sim.error)
	for f in ["menu.check.js"] if _test.check == "quick" else ["check.js", "menu.check.js"]:
		if bad: break
		var t0 := Time.get_ticks_msec()
		var heard := Sim.new().check("res://boats/" + f)
		print("%s (%.1f s)" % [heard, (Time.get_ticks_msec() - t0) / 1000.0])
		if not heard.contains("checked"): bad = true
	sim = null
	get_tree().quit.call_deferred(1 if bad else 0)

func _exit_tree() -> void:
	if sim != null and camera != null: _keep_prefs()
	regatta = null
	sim = null
	BoatModel.forget()

# ------------------------------------------------------------------ what is kept between launches

func _read_prefs() -> void:
	var kept: Variant = JSON.parse_string(FileAccess.get_file_as_string(PREFS)) if FileAccess.file_exists(PREFS) else null
	if kept is Dictionary:
		for k in prefs:
			if kept.has(k) and typeof(kept[k]) == typeof(prefs[k]): prefs[k] = kept[k]

func _keep_prefs() -> void:
	var f := FileAccess.open(PREFS, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify(prefs))
	sim.keep()

# ------------------------------------------------------------------ the scene

func _scenery() -> void:
	var sky_look := ProceduralSkyMaterial.new()
	sky_look.sky_top_color = Color(0.22, 0.42, 0.74)
	sky_look.sky_horizon_color = Color(0.78, 0.86, 0.92)
	sky_look.sky_curve = 0.09
	sky_look.ground_horizon_color = Color(0.78, 0.86, 0.92)
	sky_look.ground_bottom_color = Color(0.1, 0.2, 0.27)
	sky_look.sun_angle_max = 12.0
	var sky := Sky.new()
	sky.sky_material = sky_look
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.84, 0.88, 0.94)
	env.ambient_light_energy = 0.62
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.fog_enabled = true
	env.fog_light_color = Color(0.78, 0.86, 0.92)
	env.fog_density = 0.00035
	env.fog_sky_affect = 0.0
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	sun.light_color = Color(1, 0.96, 0.9)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL if OS.has_feature("mobile") else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 45.0
	sun.shadow_bias = 0.05
	add_child(sun)
	sun.look_at_from_position(Vector3(6, 9, 4), Vector3.ZERO)      # high on the starboard quarter, when she heads north

## As Godot's documentation has it ("A better XR start script"): the headset draws when it is ready, at the fastest rate it offers up to 90.
func _start_xr() -> void:
	xr = XRServer.find_interface("OpenXR")
	in_xr = xr != null and xr.is_initialized()
	if not in_xr: return
	var vp := get_viewport()
	vp.use_xr = true
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	if RenderingServer.get_rendering_device(): vp.vrs_mode = Viewport.VRS_XR
	xr.session_begun.connect(func() -> void:
		var rate: float = xr.get_display_refresh_rate()
		var best := rate
		for r in xr.get_available_display_refresh_rates():
			if r > best and r <= 90.0: best = r
		if best != rate and best > 0: xr.set_display_refresh_rate(best))
	xr.pose_recentered.connect(func() -> void: stand(false))

func _people() -> void:
	if in_xr:
		origin = XROrigin3D.new()
		camera = XRCamera3D.new()
	else:
		origin = Node3D.new()
		camera = Camera3D.new()
		camera.position.y = 1.62
	origin.name = "origin"
	camera.near = 0.06
	camera.far = 6000.0
	add_child(origin)
	origin.add_child(camera)
	camera.current = true
	for side in ["left_hand", "right_hand"] if in_xr else []:
		var hand := XRController3D.new()
		hand.tracker = side
		hand.pose = "aim"
		origin.add_child(hand)
		hands.append(hand)
		var n := hands.size() - 1
		hand.button_pressed.connect(func(button: String) -> void: _last_button[n] = button)
		var grip := MeshInstance3D.new()
		var body := BoxMesh.new()
		body.size = Vector3(0.03, 0.03, 0.1)
		grip.mesh = body
		grip.material_override = Ropes.paint(Color(0.15, 0.17, 0.2), 0.6)
		grip.position.z = 0.05
		hand.add_child(grip)
		var beam := MeshInstance3D.new()
		beam.mesh = Ropes.unit()
		var glow := StandardMaterial3D.new()
		glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		glow.albedo_color = Color(0.22, 0.84, 0.77)
		beam.material_override = glow
		beam.visible = false
		hand.add_child(beam)
		lasers.append(beam)
	origin.add_child(panel)
	numbers.font_size = 40
	numbers.pixel_size = 0.0011
	numbers.outline_size = 10
	numbers.no_depth_test = true
	numbers.render_priority = 5
	numbers.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	numbers.visible = false
	origin.add_child(numbers)
	summon()

## Bring the panel in front of you, a little below your eyes, and her numbers under it.
func summon() -> void:
	var head := camera.transform
	var fwd := -head.basis.z
	fwd.y = 0
	fwd = fwd.normalized() if fwd.length() > 0.01 else Vector3.FORWARD
	var turn := Basis.looking_at(fwd)
	panel.transform = Transform3D(turn * Basis(Vector3.RIGHT, -0.18), head.origin + fwd * 1.05 + Vector3(0, -0.12, 0))
	numbers.transform = Transform3D(turn * Basis(Vector3.RIGHT, -0.5), head.origin + fwd * 0.75 + Vector3(0, -0.62, 0))

# ------------------------------------------------------------------ boats

func _named(id: String) -> bool:
	return boats.any(func(b: Dictionary) -> bool: return b.id == id)

func _name_of(id: String) -> String:
	for b in boats:
		if b.id == id: return b.name
	return id

## Read a boat's model on another thread, then call `then` here.
func load_boat(id: String, then: Callable) -> void:
	if BoatModel.is_read(id): return then.call()
	if _loading.has(id):
		_loading[id].append(then)
		return
	_loading[id] = [then]
	WorkerThreadPool.add_task(func() -> void:
		BoatModel.read(id)
		_loaded.call_deferred(id))

func _loaded(id: String) -> void:
	var waiting: Array = _loading.get(id, [])
	_loading.erase(id)
	for f in waiting: f.call()

func choose(id: String, sail := false) -> void:
	if id.is_empty(): return
	var was := sailing or sail
	if sailing: stop_sailing()
	boat_id = id
	prefs.boat = id
	status = "Loading the %s…" % _name_of(id)
	var t0 := Time.get_ticks_msec()
	load_boat(id, func() -> void:
		if boat_id != id: return        # another was chosen meanwhile
		if model: model.queue_free()
		model = BoatModel.make(id)
		if model == null:
			status = "Could not load the %s." % _name_of(id)
			return
		pose.add_child(model)
		sea.keep_out(model.surface, model.box)
		_look_up()
		place_id = _test.get("place", model.places()[0].id if not model.places().is_empty() else "")
		status = "%s loaded in %.1f s." % [_name_of(id), (Time.get_ticks_msec() - t0) / 1000.0]
		stand()
		if was and sim.can_sail(id): start_sailing()
		_since.menu = 9.0)

## Her figures and polars, as she is loaded.
func _look_up() -> void:
	var hull: Dictionary = model.info.get("hull", {}) if model and model.info.get("hull") is Dictionary else {}
	about = sim.ask("about", [boat_id, bool(prefs.loaded.get(boat_id, false)), float(hull.get("loa", 0.0) if hull.get("loa") != null else 0.0), float(hull.get("beam", 0.0) if hull.get("beam") != null else 0.0)])

## Stand at the place chosen; again: where you are in the room now is where that place is.
func stand(again := true) -> void:
	if model == null: return
	var p := model.place(place_id)
	if sailing:
		var helm := model.steer()
		if not helm.is_empty() and (p.is_empty() or helm.id == p.id): p = helm
	if p.is_empty():
		var c := model.box.get_center()
		var y: Variant = model.deck(Vector3(c.x, model.box.end.y, c.z), model.box.size.y + 1.0)
		spot = Vector3(c.x, y if y != null else 1.0, c.z)
		facing = 0.0
	else:
		spot = Vector3(p.t, model.ground(p), -p.s)
		facing = deg_to_rad(p.heading)
	if again or true:
		foot = Vector3(camera.position.x, 0, camera.position.z) if in_xr else Vector3.ZERO
	_look = Vector2.ZERO
	_place()
	summon()

func start_sailing() -> void:
	var more := { "from": prefs.from, "gust": prefs.gust, "kn": prefs.kn, "to": prefs.to, "loaded": bool(prefs.loaded.get(boat_id, false)), "mix": prefs.mix,
		"tide": prefs.tide, "tidal": prefs.tidal, "islands": prefs.islands }
	if sim.ask("start", [boat_id, prefs.knots, 60, prefs.sea, more]) != true:
		status = sim.error if not sim.error.is_empty() else "The simulator has no physics for this boat."
		return
	sailing = true
	hand_helm = false
	wheel = 0.0
	gear = sim.ask("gear")
	v = sim.step(0.0, null)
	_muster()
	page = "sail"
	var helm := model.steer()
	if not helm.is_empty(): place_id = helm.id
	_rig()
	stand()
	_since.menu = 9.0

func stop_sailing() -> void:
	sim.ask("stop")
	sailing = false
	v = PackedFloat64Array()
	menu_now = {}
	said = ""
	regatta.clear()
	_rig()
	_base = Vector2.ZERO
	stand()
	_since.menu = 9.0

func _muster() -> void:
	var ids := []
	for b in boats:
		if sim.can_sail(b.id): ids.append(b.id)
	sim.ask("muster", [int(prefs.others), bool(prefs.mixed), ids])
	regatta.muster()

## Make her sails and sheets for the headsail set now, or take them away when she's back on the mooring.
func _rig() -> void:
	if sails: sails.queue_free()
	if ropes: ropes.queue_free()
	sails = null
	ropes = null
	rigged = -2
	if model == null: return
	var plan: Variant = sim.ask("rig") if sailing else null
	if not (plan is Dictionary):
		model.rigged(null, null)
		return
	sails = Sails.new(plan)
	pose.add_child(sails)
	var sheets: Variant = sim.ask("sheets")
	if sheets is Dictionary:
		ropes = Ropes.new(sheets, plan, model)
		pose.add_child(ropes)
	model.rigged(plan, gear)
	rigged = int(v[Sim.HEADSAIL]) if not v.is_empty() else -2

# ------------------------------------------------------------------ each frame

func _process(dt: float) -> void:
	if sim == null or camera == null: return
	var t0 := Time.get_ticks_usec()
	_hands(dt)
	if sailing:
		var now := sim.step(dt, wheel if hand_helm else null)
		if not now.is_empty():
			v = now
			# the menu, the race's rules or the pilot may have given you the helm, or taken it
			if hand_helm != (v[Sim.HAND_HELM] > 0.5):
				hand_helm = v[Sim.HAND_HELM] > 0.5
				wheel = v[Sim.WHEEL]
			if int(v[Sim.HEADSAIL]) != rigged: _rig()      # the crew has changed headsails
	_place()
	if sailing and not v.is_empty():
		var eye := world.to_local(camera.global_position)
		regatta.update(v, dt, _base, eye, bool(menu_now.get("shore", false)), float(menu_now.get("level", 0.0)), bool(menu_now.get("aids", true)))
		var own := model.piece("anchor") if model else null
		if own and own.visible == regatta.anchor_off: own.visible = not regatta.anchor_off
	for k in _since: _since[k] += dt
	if _since.heard > 0.2 and sailing: _hear()
	if said_for > 0:
		said_for -= dt
		if said_for <= 0: said = ""
	if _since.menu > 0.5: _refresh()
	if _since.numbers > 0.2: _numbers()
	if _since.keep > 5.0:
		_since.keep = 0.0
		_keep_prefs()
	_frame_ms = lerpf(_frame_ms, (Time.get_ticks_usec() - t0) / 1000.0, 0.05)

## Put the boat, her sails, you and the sea where they are now.
func _place() -> void:
	var on := sailing and not v.is_empty()
	if on:
		# keep the numbers small: the world is moved by whole steps as she sails away
		if absf(v[Sim.X] - _base.x) > BASE or absf(v[Sim.Z] - _base.y) > BASE: _base = Vector2(roundf(v[Sim.X] / BASE) * BASE, roundf(v[Sim.Z] / BASE) * BASE)
		pose.transform = Transform3D(Basis(Quaternion(v[Sim.QX], v[Sim.QY], v[Sim.QZ], v[Sim.QW])), Vector3(v[Sim.X] - _base.x, v[Sim.Y], v[Sim.Z] - _base.y))
	else:
		# on the mooring she lies level, deeper when she's loaded
		pose.transform = Transform3D(Basis.IDENTITY, Vector3(0, -float(about.get("sink", 0.0)) if about is Dictionary else 0.0, 0))
	if model: model.update(v, on, sails.jib_clew if sails else null)
	if on and sails:
		sails.update(v, get_process_delta_time())
		if ropes: ropes.update(v, sails.jib_clew, sails.trysail_clew)
	# you: with her as she heels and pitches, so that she keeps still round you and the horizon tilts; or with the horizon kept
	# level, where it is your head that keeps its place in the boat, not your feet
	var look := Basis(Vector3.UP, -facing)
	if bool(prefs.heel) or not on:
		origin.transform = pose.transform * Transform3D(look, spot - look * foot)
	else:
		var up := Vector3(0, 1.5, 0)
		var turn := Basis(Vector3.UP, -(facing + deg_to_rad(v[Sim.HEADING])))
		origin.transform = Transform3D(turn, pose.transform * (spot + up) - up - turn * foot)
	if not in_xr: camera.basis = Basis(Vector3.UP, _look.x) * Basis(Vector3.RIGHT, _look.y)
	# the sea goes with you; its waves are the physics' own about its centre
	var at := camera.global_position
	sea.position = Vector3(at.x, 0, at.z)
	var cx := at.x + _base.x
	var cz := at.z + _base.y
	var waves: Variant = sim.ask("waves", [cx, cz]) if on else null
	var carried := Vector2(v[Sim.CARRIED_X], v[Sim.CARRIED_Z]) if on else Vector2.ZERO
	sea.update(waves if waves is PackedFloat64Array else PackedFloat64Array(), pose.global_transform, Vector2(cx, cz) - carried, v[Sim.TWS] if on else 0.0)

func _hear() -> void:
	_since.heard = 0.0
	var list: Variant = sim.ask("heard")
	for e in list if list is Array else []:
		if e is Dictionary and e.get("text") is String:
			said = e.text
			said_for = maxf(float(e.get("secs", 6.0)), 2.0)

func _numbers() -> void:
	_since.numbers = 0.0
	numbers.visible = sailing and bool(prefs.readout) and not v.is_empty()
	if not numbers.visible: return
	var hint: Variant = sim.ask("hint") if said.is_empty() else said
	numbers.text = "%.1f kn   %d° %s   %03d°   heel %d°%s" % [v[Sim.BSP], absi(roundi(v[Sim.TWA])), "port" if v[Sim.TWA] < 0 else "stbd", posmod(roundi(v[Sim.HEADING]), 360), absi(roundi(v[Sim.HEEL])),
		"\n" + hint if hint is String and not hint.is_empty() else ""]

# ------------------------------------------------------------------ hands, mouse and keys

func _hands(dt: float) -> void:
	var steer := 0.0
	var turn := 0.0
	var slide := 0.0
	var menu := false
	var ray: Array = []                  # the ray that points at the panel, and whether it presses
	if in_xr:
		var best := -1
		for i in hands.size():
			var hand: XRController3D = hands[i]
			lasers[i].visible = false
			if not hand.get_has_tracking_data(): continue
			var stick := hand.get_vector2("primary")
			if i == 0: steer = stick.x
			else: turn = stick.x
			menu = menu or hand.is_button_pressed("by_button") or hand.is_button_pressed("menu_button")
			var far := panel.reach(hand.global_position, -hand.global_basis.z)
			if far < 0: continue
			var pressing := hand.is_button_pressed("trigger_click") or hand.get_float("trigger") > 0.6
			if best < 0 or pressing:
				best = i
				ray = [hand.global_position, -hand.global_basis.z, pressing]
				slide = stick.y
		if best >= 0:
			var far := panel.reach(ray[0], ray[1])
			lasers[best].visible = true
			lasers[best].transform = Transform3D(Basis(Vector3.RIGHT, -PI / 2) * Basis.from_scale(Vector3(0.0015, far, 0.0015)), Vector3(0, 0, -far / 2))
			if absf(slide) > 0.3: steer = 0.0      # that stick is sliding the page
	else:
		steer = Input.get_axis("ui_left", "ui_right") if not Input.is_key_pressed(KEY_SHIFT) else 0.0
		turn = Input.get_axis("ui_left", "ui_right") if Input.is_key_pressed(KEY_SHIFT) else 0.0
		slide = Input.get_axis("ui_down", "ui_up")
		menu = Input.is_key_pressed(KEY_M)
		var mouse := get_viewport().get_mouse_position()
		ray = [camera.project_ray_origin(mouse), camera.project_ray_normal(mouse), Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)]
		if not _poke.is_empty(): ray = [camera.global_position, (panel.spot(_poke[0]) - camera.global_position).normalized(), _poke[1]]
		if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			var d := Input.get_last_mouse_velocity() * dt * 0.003
			_look = Vector2(_look.x - d.x, clampf(_look.y - d.y, -1.4, 1.4))
	if ray.is_empty(): panel.point(Vector3.ZERO, Vector3.ZERO, false)
	else: panel.point(ray[0], ray[1], ray[2])
	if absf(slide) > 0.3 and (not in_xr or not ray.is_empty()): panel.scroll(-slide * 900.0 * dt)
	if menu and not _menu_down:
		panel.visible = not panel.visible
		if panel.visible:
			summon()
			_since.menu = 9.0
	_menu_down = menu
	# turn yourself a step at a time, as the web page's headset view does
	if absf(turn) > 0.6 and not _snap:
		facing += deg_to_rad(30.0) * signf(turn)
		_snap = true
	elif absf(turn) < 0.3: _snap = false
	# the helm: push the stick over and she is yours; let it go, and after a moment the pilot holds her on the wind she's on
	if not sailing: return
	if absf(steer) > 0.15:
		if not hand_helm:
			hand_helm = true
			wheel = v[Sim.WHEEL] if not v.is_empty() else 0.0
			sim.ask("steerByHand")
		wheel = clampf(wheel + (steer - signf(steer) * 0.15) * 1.4 * dt, -1.0, 1.0)
		idle = 0.0
	elif hand_helm:
		idle += dt
		if idle > 1.2 and bool(menu_now.get("mate", true)):
			hand_helm = false
			sim.ask("holdWind")

# ------------------------------------------------------------------ the panel

func _compass(deg: float) -> String:
	var d := fposmod(deg, 360.0)
	return "%03d° %s" % [roundi(d), POINTS[roundi(d / 45.0) % 8]]

func _refresh() -> void:
	_since.menu = 0.0
	if sailing:
		var now: Variant = sim.ask("menuNow")
		if now is Dictionary:
			menu_now = now
			# what the menu has set of the weather and the place is kept for the next time she casts off
			for k in ["knots", "from", "gust", "sea", "mix", "tide", "tidal", "islands"]:
				if now.has(k): prefs[k] = roundf(now[k]) if k == "knots" else now[k]
			if not bool(now.get("tidal", false)):
				prefs.kn = now.get("kn", 0.0)
				prefs.to = now.get("to", 90.0)
	if not panel.visible: return
	if sailing: _sailing_page()
	else: _mooring_page()

func _choice(label: String, list: Array, now: Variant, act: Callable) -> Array:
	var items := []
	var does := []
	for c in list:
		items.append([c[1], typeof(c[0]) == typeof(now) and c[0] == now, false, false])
		does.append(act.bind(c[0]))
	return [[label, items], does]

func _places_row() -> Array:
	var items := []
	var does := []
	for p in model.places() if model else []:
		items.append([p.label, p.id == place_id, false, false])
		does.append(func() -> void:
			place_id = p.id
			stand())
	return [["Go to", items], does]

## On the mooring: choose a boat, go about her, set the wind, and cast off.
func _mooring_page() -> void:
	var rows := []
	_actions = []
	var add := func(pair: Array) -> void:
		rows.append(pair[0])
		_actions.append(pair[1])
	var open: String = prefs.group
	if not groups.any(func(g: Array) -> bool: return g[0] == open):
		open = ""
		for g in groups:
			if g[2].has(boat_id): open = g[0]
	var side := []
	for g in groups:
		if not g[2].is_empty(): side.append([g[0], g[1], g[0] == open])
	if sim.can_sail(boat_id):
		rows.append(["", [["Cast off and sail", false, true, model == null]]])
		_actions.append([start_sailing])
	var mine := []
	for g in groups:
		if g[0] == open: mine = g[2]
	var list := []
	for b in boats:
		if mine.has(b.id) or groups.is_empty(): list.append([b.id, b.name])
	add.call(_choice("Boats", list, boat_id, func(id: String) -> void: choose(id)))
	add.call(_places_row())
	add.call(_choice("Wind, knots", [[6.0, "6"], [10.0, "10"], [14.0, "14"], [18.0, "18"], [24.0, "24"], [32.0, "32"]], float(prefs.knots), func(k: float) -> void: prefs.knots = k))
	add.call(_choice("Sea", SEAS.map(func(s: Array) -> Array: return [s[0], s[1]]), prefs.sea, func(s: String) -> void: prefs.sea = s))
	add.call(_choice("Where", [[false, "The open sea"], [true, "Made-up islands"]], bool(prefs.islands), func(on: bool) -> void: prefs.islands = on))
	if about is Dictionary and bool(about.get("loads", false)):
		add.call(_choice("Load. Loaded for a passage she floats deeper and sails by polars of her own", [[false, "Light ship"], [true, "Loaded"]], bool(prefs.loaded.get(boat_id, false)), func(on: bool) -> void:
			prefs.loaded[boat_id] = on
			_look_up()))
	if about is Dictionary and about.get("figures") is Array:
		var text := ""
		for f in about.figures: text += "%s: %s    " % [f[0], f[1]]
		rows.append([text, []])
		_actions.append([])
	rows.append([_app_line(), []])
	_actions.append([])
	panel.show_page(_name_of(boat_id), status + ("\n" + _controllers() if in_xr else ""), side, rows)

## What the headset says of each controller, since nobody at a desk can see it: whether it is tracked, what kind the runtime
## says it is, and what its stick, trigger and buttons send. If a hand reads "not found", the app is getting nothing from it.
func _controllers() -> String:
	if not in_xr: return ""
	var out := PackedStringArray()
	for i in hands.size():
		var hand: XRController3D = hands[i]
		var name := "Left" if i == 0 else "Right"
		var tracker := XRServer.get_tracker(hand.tracker) as XRPositionalTracker
		if tracker == null:
			out.append("%s controller: not found" % name)
			continue
		var stick := hand.get_vector2("primary")
		out.append("%s controller: %s, %s, stick %+.1f %+.1f, trigger %.1f, last button %s" % [name, "tracked" if hand.get_has_tracking_data() else "NOT tracked",
			tracker.profile.get_file() if not tracker.profile.is_empty() else "no profile", stick.x, stick.y, hand.get_float("trigger"), _last_button[i] if not _last_button[i].is_empty() else "none"])
	return "\n".join(out)

func _app_line() -> String:
	return "%d frames a second. This app's own work takes %.1f ms a frame, the physics %.2f ms of it. %s" % [roundi(Engine.get_frames_per_second()), _frame_ms, sim.step_ms,
		"B, Y or the menu button hides this panel and brings it back. Left stick steers, right stick turns you." if in_xr else "M hides this panel. Arrows steer, shift and arrows turn you, the right mouse button looks round."]

## Under way: the web page's own menu, a page at a time (native/visionos/sim/menu.js), and a page of this app's own.
func _sailing_page() -> void:
	var side := []
	var pages: Variant = sim.ask("menuPages")
	for p in pages if pages is Array else []:
		if PAGES.has(p[0]): side.append([p[0], p[1], p[0] == page])
	side.append(["app", "App", page == "app"])
	var head := "%.1f kn  ·  %d° to the wind (%s)  ·  %03d°  ·  heel %d°" % [v[Sim.BSP], absi(roundi(v[Sim.TWA])), "port" if v[Sim.TWA] < 0 else "starboard", posmod(roundi(v[Sim.HEADING]), 360), absi(roundi(v[Sim.HEEL]))] if not v.is_empty() else ""
	var hint: Variant = sim.ask("hint")
	var sub := "Wind %d kn from %s, over the ground %.1f kn towards %s\n%s" % [roundi(v[Sim.TWS]), _compass(float(menu_now.get("from", 0.0))), v[Sim.SOG], _compass(v[Sim.COG]), said if not said.is_empty() else hint if hint is String and not hint.is_empty() else "All's well"] if not v.is_empty() else ""
	var rows := []
	_actions = []
	if page == "app":
		rows.append(["", [["Back to the mooring", false, true, false]]])
		_actions.append([stop_sailing])
		var where := _places_row()
		rows.append(where[0])
		_actions.append(where[1])
		rows.append([_app_line(), []])
		_actions.append([])
		if in_xr:
			rows.append([_controllers(), []])
			_actions.append([])
	else:
		var know := { "boats": boats.filter(func(b: Dictionary) -> bool: return sim.can_sail(b.id)), "places": [], "place": place_id, "loaded": bool(prefs.loaded.get(boat_id, false)),
			"heel": bool(prefs.heel), "sound": false, "readout": bool(prefs.readout), "bar": false }
		for p in model.places() if model else []: know.places.append({ "id": p.id, "label": p.label })
		var made: Variant = sim.ask("menuPage", [page, know])
		for r in made if made is Array else []:
			var label := String(r[0])
			if NOT_HERE.any(func(t: String) -> bool: return label.begins_with(t)): rows.append(["", []])
			else: rows.append([label, r[1]])
	panel.show_page(head, sub, side, rows)

func _side(id: String) -> void:
	if sailing: page = id
	else: prefs.group = id
	_refresh()

func _press(r: int, i: int, text: String) -> void:
	if r < _actions.size():
		if i < _actions[r].size(): _actions[r][i].call()
	elif sailing:
		var asks: Variant = sim.ask("menuPress", [r, i, text])
		for a in asks if asks is Array else []: _carry_out(a[0], a[1] if a.size() > 1 else null)
	_refresh()

## What the menu asks of the app itself (sim/menu.js ask).
func _carry_out(what: String, value: Variant) -> void:
	match what:
		"stand":
			place_id = str(value)
			stand()
		"heel": prefs.heel = bool(value)
		"readout": prefs.readout = bool(value)
		"boat": choose(str(value), true)
		"load":
			prefs.loaded[boat_id] = bool(value)
			_look_up()
			var at := place_id
			stop_sailing()
			start_sailing()
			place_id = at
			stand()
		"others":
			prefs.others = int(value)
			_muster()
		"mixed":
			prefs.mixed = bool(value)
			_muster()
		"muster": _muster()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if sim != null and camera != null: _keep_prefs()

# ------------------------------------------------------------------ trying it without a headset

## `-- --shot out.png [--after 6] [--look yaw,pitch] [--page trim] [--panel 0]`: take a picture after so many seconds, and stop.
func _shoot() -> void:
	panel.visible = _test.get("panel", "1") != "0"
	await get_tree().create_timer(float(_test.get("after", "6"))).timeout
	if _test.has("page"):
		page = _test.page
		_refresh()
	if _test.has("look"):
		var l: PackedStringArray = _test.look.split(",")
		_look = Vector2(deg_to_rad(float(l[0])), deg_to_rad(float(l[1]) if l.size() > 1 else 0.0))
	if _test.has("poke"):          # press a button of the panel as a pointer would: the whole path from a ray to the button
		var at := panel.find(_test.poke)
		print("poke %s at %s" % [_test.poke, at])
		if at.x >= 0:
			_poke = [at, false]
			await get_tree().create_timer(0.4).timeout
			_poke = [at, true]
			await get_tree().create_timer(0.4).timeout
			_poke = [at, false]
			await get_tree().create_timer(0.4).timeout
			_poke = []
	if _test.has("press") and sailing:
		var made: Variant = sim.ask("menuPage", [page, {}])
		for r in made.size() if made is Array else 0:
			for i in made[r][1].size():
				if String(made[r][1][i][0]).begins_with(_test.press): sim.ask("menuPress", [r, i, made[r][1][i][0]])
	await get_tree().create_timer(float(_test.get("then", "1"))).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(_test.shot)
	if in_xr: print(_controllers())
	camera = null
	print("shot %s: %s, %.1f kn, %d frames a second, frame %.1f ms, physics %.2f ms" % [_test.shot, status, v[Sim.BSP] if not v.is_empty() else 0.0, roundi(Engine.get_frames_per_second()), _frame_ms, sim.step_ms])
	get_tree().quit()
