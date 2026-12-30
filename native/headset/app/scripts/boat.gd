class_name BoatModel
extends Node3D
## One boat's model, as tools/boats.py bundles her: the web walkthrough's own boat, with her moving pieces kept apart
## (native/visionos/tools/export.html), which this moves as src/sail/rig.js does: the boom swings with the main, the wheels
## spin, a tiller swings with the rudder, the cars slide, the boards go up and down, and the stowed sails show only while they're down.
## Boat space is the model's: x to starboard, y up, -z forward, the origin at the stern on the waterline.

const WHEEL_TURNS := 1.25          # turns of the wheel from amidships to hard over (sail/rig.js)
## Pieces that move, or that aren't part of her shape: no floor to stand on, and no hull to keep the sea out of.
const LOOSE := ["boom", "mainStow", "wheel", "wheel2", "rudder", "rudder0", "rudder1", "tillerbar", "board0", "board1", "keel", "anchor", "staysail"]

var info := {}
var parts := {}
var surface: BoatSurface             # her shape, for floors and the sea
var box := AABB()

var _boom: Node3D
var _main_stow: Node3D
var _jib_stows: Array[Node3D] = []
var _wheels: Array = []              # [node, centre, tilt]
var _rudders: Array = []             # [node, stock]
var _tiller_bar: Array = []          # [node, length]
var _car: Node3D
var _lead_cars: Array = [null, null]
var _self_car: Array = []            # [node, at]
var _boards: Array = []              # [which, node, deck, top, tip or null, blade or null]
var _mast := Vector3.ZERO
var _track := 0.0
var _car_max := 1.0
var _jib_lead := 0.0
var _jib_self: Variant = null
var _gear: Variant = null

static var _kept := {}               # id -> { scene, surface, box }: each boat is read once
static var _lock := Mutex.new()

## A part's own point [t, y, s] in boat space.
static func point(a: Variant) -> Vector3:
	return Vector3(a[0], a[1], -a[2]) if a != null and a.size() >= 3 else Vector3.ZERO

static func read_info(id: String) -> Dictionary:
	var d: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://boats/%s.json" % id))
	return d if d is Dictionary else {}

## Read a boat's model. Slow (a second or so on a headset), so it is called on another thread; nothing here touches the scene.
static func read(id: String) -> Dictionary:
	_lock.lock()
	var had: Variant = _kept.get(id)
	_lock.unlock()
	if had != null: return had
	var bytes := FileAccess.get_file_as_bytes("res://boats/%s.boat" % id)
	if bytes.is_empty(): return {}
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_buffer(bytes, "", state) != OK: return {}
	var scene := doc.generate_scene(state)
	if scene == null: return {}
	var shape := BoatSurface.new()
	_survey(scene, Transform3D.IDENTITY, shape, false)
	var out := { "scene": scene, "surface": shape, "box": shape.bounds() }
	_lock.lock()
	_kept[id] = out
	_lock.unlock()
	return out

static func _survey(node: Node, above: Transform3D, shape: BoatSurface, loose: bool) -> void:
	var here := above * (node as Node3D).transform if node is Node3D else above
	var name := String(node.name)
	loose = loose or LOOSE.has(name) or name.begins_with("jibStow") or name.begins_with("keel_")
	if node is MeshInstance3D and not loose:
		var mesh: Mesh = node.mesh
		for i in mesh.get_surface_count() if mesh else 0:
			var arrays := mesh.surface_get_arrays(i)
			var mat := mesh.surface_get_material(i) as BaseMaterial3D
			var glass := mat != null and mat.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED
			var index: Variant = arrays[Mesh.ARRAY_INDEX]
			shape.add_indexed(arrays[Mesh.ARRAY_VERTEX], index if index != null else PackedInt32Array(), here, glass)
	for child in node.get_children(): _survey(child, here, shape, loose)

## Before the app closes: let go of every boat read (their shapes are the extension's objects, which must go before it does).
static func forget() -> void:
	_lock.lock()
	for id in _kept:
		if _kept[id].get("scene") is Node: _kept[id].scene.free()
	_kept.clear()
	_lock.unlock()

static func is_read(id: String) -> bool:
	_lock.lock()
	var had := _kept.has(id)
	_lock.unlock()
	return had

## A boat ready to put in the scene: `read` first (on a thread), then this.
static func make(id: String, cast_shadows := true) -> BoatModel:
	var got: Dictionary = read(id)
	if got.is_empty(): return null
	var b := BoatModel.new()
	b.name = id
	b.info = read_info(id)
	b.parts = b.info.get("parts", {})
	b.surface = got.surface
	b.box = got.box
	var copy: Node3D = got.scene.duplicate()
	copy.name = "model"
	b.add_child(copy)
	if not cast_shadows:
		for m in copy.find_children("*", "MeshInstance3D", true, false): m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	b._find()
	return b

func piece(name: String) -> Node3D:
	return find_child(name, true, false) as Node3D

func _find() -> void:
	_boom = piece("boom")
	_main_stow = piece("mainStow")
	_car = piece("car_main")
	_lead_cars = [piece("car_p"), piece("car_s")]
	var own: Variant = parts.get("car_self")
	var car_self := piece("car_self")
	if car_self and own is Dictionary and own.get("at") is Array: _self_car = [car_self, Vector3(own.at[0], own.at[1], own.at[2])]
	for key in parts:
		var p: Dictionary = parts[key]
		var node := piece(key)
		if node == null or not (p.get("at") is Array): continue
		if key.begins_with("wheel"): _wheels.append([node, point(p.at), float(p.get("tilt", 0.0))])
		elif key in ["rudder", "rudder0", "rudder1"]: _rudders.append([node, point(p.at)])
		elif key == "tillerbar": _tiller_bar = [node, float(p.get("length", 0.8))]

## The places to stand, as the walkthrough lists them: { id, label, t, s, y, heading }.
func places() -> Array:
	return info.get("places", [])

func place(id: String) -> Dictionary:
	for p in places():
		if p.id == id: return p
	return {}

## Where she is steered from, as the web simulator has it (src/sail/app.js): square behind the wheel nearest her helm, 58 cm aft
## of it, facing forward; by the tiller of a boat with one.
func steer() -> Dictionary:
	var at := {}
	for want in ["wheel", "helm", "cockpit"]:
		for p in places():
			if p.id == want and (want != "helm" or absf(p.heading) < 90.0):
				at = p
				break
		if not at.is_empty(): break
	if at.is_empty(): return {}
	var best: Variant = null
	for w in _wheels:
		if best == null or absf(w[1].x - at.t) < absf(best.x - at.t): best = w[1]
	return { "id": at.id, "label": at.label, "t": best.x if best != null else at.t, "s": -best.z - 0.58 if best != null else at.s, "y": at.y, "heading": 0.0 }

func has_tiller() -> bool:
	return parts.has("rudder") and _wheels.is_empty()

## The height of the floor at a listed place: the surface nearest the height it gives, within 30 cm, or that height.
func ground(p: Dictionary) -> float:
	var y := surface.below(Vector3(p.t, p.y + 0.35, -p.s), 0.65)
	return y if not is_nan(y) and absf(y - p.y) < 0.3 else float(p.y)

## Where a line dropped from `from` (boat space) meets her, or null.
func deck(from: Vector3, depth: float) -> Variant:
	var y := surface.below(from, depth)
	return null if is_nan(y) else y

## Her sails are set, or she is back on the mooring: rig from Sim.rig(), gear from Sim.gear(), or null for both.
func rigged(rig: Variant, gear: Variant) -> void:
	for j in _jib_stows: j.visible = true
	_jib_stows = []
	_unboard()
	_gear = null
	if rig == null:
		update(PackedFloat64Array(), false, null)
		return
	var main: Dictionary = rig.main
	_mast = Vector3(0, 0, -float(main.get("pivot", main.neck[1])))
	_track = float(main.get("track", 0.0))
	_car_max = float(main.get("carMax", 1.0))
	var jib: Variant = rig.get("jib")
	_jib_lead = float(jib.get("lead", 0.0)) if jib is Dictionary else 0.0
	_jib_self = jib.get("self") if jib is Dictionary else null
	if jib is Dictionary:
		for name in jib.get("stows", []):
			var n := piece(name)
			if n: _jib_stows.append(n)
	if gear is Dictionary and gear.get("boards") is Dictionary:
		_gear = gear.boards
		_board()

static func boom_angle(v: PackedFloat64Array, sailing: bool) -> float:
	return v[Sim.BOOM] * clampf(v[Sim.HOISTED] * 4.0, 0.0, 1.0) if sailing and not v.is_empty() else 0.0

## Move her pieces to where the physics has them. clew: the headsail's clew now (boat space), or null.
func update(v: PackedFloat64Array, sailing: bool, clew: Variant) -> void:
	sailing = sailing and not v.is_empty()
	var angle := boom_angle(v, sailing)
	if _boom:
		var turn := Basis(Vector3.UP, deg_to_rad(angle))
		_boom.transform = Transform3D(turn, _mast - turn * _mast)
	if _car:
		_car.position.x = signf(angle) * _track * clampf(v[Sim.CAR] / _car_max, 0.0, 1.0) if sailing else 0.0
	var set := sailing and v[Sim.HEADSAIL] >= 0
	for i in 2:
		var c: Node3D = _lead_cars[i]
		if c == null: continue
		var lee := (i == 0) == (v[Sim.JIB_SIDE] < 0) if sailing else false
		c.position.z = -v[Sim.LEAD] * _jib_lead if set and lee and _jib_self == null else 0.0
	if not _self_car.is_empty():
		var e: Node3D = _self_car[0]
		var at: Vector3 = _self_car[1]
		if set and _jib_self is Dictionary and clew != null:
			var x := clampf(clew.x * 0.9, -_jib_self.half, _jib_self.half)
			e.position = Vector3(x - at.x, 0, -(_jib_self.s + float(_jib_self.get("bow", 0.0)) * x * x) + at.z)
		else: e.position = Vector3.ZERO
	var spin := -v[Sim.WHEEL] * WHEEL_TURNS * TAU if sailing else 0.0
	for w in _wheels:
		var tilt := Basis(Vector3.RIGHT, w[2])
		var about := tilt * Basis(Vector3.BACK, spin) * tilt.inverse()
		(w[0] as Node3D).transform = Transform3D(about, w[1] - about * w[1])
	var helm := v[Sim.RUDDER] if sailing else 0.0
	for r in _rudders:
		var about := Basis(Vector3.UP, helm)
		var stock := Vector3(r[1].x, 0, r[1].z)
		(r[0] as Node3D).transform = Transform3D(about, stock - about * stock)
	if not _tiller_bar.is_empty():
		(_tiller_bar[0] as Node3D).position = Vector3(-sin(helm) * _tiller_bar[1], 0, (1.0 - cos(helm)) * _tiller_bar[1])
	if _main_stow: _main_stow.visible = not sailing or (v[Sim.HOISTED] < 0.04 and absf(angle) < 0.5)
	for j in _jib_stows: j.visible = not sailing or v[Sim.UNFURLED] < 0.05
	if sailing and _gear != null: _move_boards(v)

# ---- her daggerboards, as sail/rig.js moves them: a board the model has whole slides in its case; where the model has only the
# head above the deck, that gets shorter as the board goes down, and a blade drawn here grows under the hull

func _board() -> void:
	for i in 2:
		var key := "board%d" % i
		var node := piece(key)
		var p: Variant = parts.get(key)
		if node == null or not (p is Dictionary) or not (p.get("at") is Array) or p.get("top") == null: continue
		var at := point(p.at)
		var blade: MeshInstance3D = null
		if p.get("tip") == null:
			blade = MeshInstance3D.new()
			var mesh := CylinderMesh.new()
			mesh.top_radius = 1.0; mesh.bottom_radius = 1.0; mesh.height = 1.0; mesh.radial_segments = 10; mesh.rings = 1
			blade.mesh = mesh
			var gel := StandardMaterial3D.new()
			gel.albedo_color = Color(0.93, 0.93, 0.93); gel.roughness = 0.3
			blade.material_override = gel
			blade.position = Vector3(-_gear.c if at.x < 0 else _gear.c, 0, -_gear.s)
			add_child(blade)
		_boards.append([i, node, at.y, float(p.top), p.get("tip"), blade])

func _unboard() -> void:
	for b in _boards:
		var node: Node3D = b[1]
		node.visible = true; node.scale.y = 1.0; node.position.y = 0.0
		if b[5]: b[5].queue_free()
	_boards = []

func _move_boards(v: PackedFloat64Array) -> void:
	for b in _boards:
		var deep: float = _gear.up + (_gear.down - _gear.up) * v[Sim.BOARD_P + b[0]]
		var node: Node3D = b[1]
		if b[4] != null:
			node.position.y = -float(b[4]) - deep
			continue
		var k: float = (b[3] - (deep - _gear.up) - b[2]) / (b[3] - b[2])
		var s := maxf(0.01, k)
		node.visible = k > 0.01
		node.scale.y = s
		node.position.y = b[2] * (1.0 - s)
		var length: float = deep - _gear.root
		var blade: MeshInstance3D = b[5]
		blade.visible = length > 0.02
		blade.scale = Vector3(0.045, maxf(0.02, length), _gear.chord / 2.0)
		blade.position.y = -_gear.root - maxf(0.02, length) / 2.0
