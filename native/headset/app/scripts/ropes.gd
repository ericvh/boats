class_name Ropes
extends Node3D
## The sheets, drawn as ropes the way src/sail/rig.js draws them from src/sail/sheeting.js: straight between the points they pass.
## The mainsheet from its block under the boom to its tails' ends, moving with the traveller; the headsail's working sheet from
## the clew to its car and aft to the winch; a spinnaker's pole, guy, lift and downhaul, or a catamaran's two tack lines; the
## trysail's sheet; and the whisker pole that holds a headsail out to windward.

var _k: Dictionary                   # Sim.sheets()
var _plan: Dictionary
var _main: Array = []                # the mainsheet's two parts, two lengths each
var _jib: Array = []
var _fittings: Array = []
var _car: MeshInstance3D
var _leads: Array = []
var _own_car := false
var _pole: MeshInstance3D
var _guy: Array = []
var _lift: Array = []
var _down: Array = []
var _tack_lines: Array = []
var _pole_foot := Vector3.ZERO
var _lift_at := Vector3.ZERO
var _down_at := Vector3.ZERO
var _rails: Array = []
var _bows: Array = []
var _try: Array = []
var _quarters: Array = []
var _whisker: MeshInstance3D
var _whisker_lift: MeshInstance3D
var _lift_height := 0.0

static var _unit: CylinderMesh
static var _ball: SphereMesh

static func unit() -> CylinderMesh:
	if _unit == null:
		_unit = CylinderMesh.new()
		_unit.top_radius = 1.0; _unit.bottom_radius = 1.0; _unit.height = 1.0; _unit.radial_segments = 6; _unit.rings = 1
	return _unit

static func ball() -> SphereMesh:
	if _ball == null:
		_ball = SphereMesh.new()
		_ball.radius = 1.0; _ball.height = 2.0; _ball.radial_segments = 12; _ball.rings = 6
	return _ball

static func paint(c: Color, rough := 0.9, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough; m.metallic = metal
	return m

## Lay a rope's lengths along its points; the lengths it doesn't need are hidden.
static func lay(parts: Array, points: Array, r: float) -> void:
	for k in parts.size():
		var e: MeshInstance3D = parts[k]
		if k + 1 >= points.size():
			e.visible = false
			continue
		var a: Vector3 = points[k]
		var d: Vector3 = points[k + 1] - a
		var L := d.length()
		if L < 1e-4:
			e.visible = false
			continue
		var u := d / L
		if u.y < 0: u = -u               # a cylinder is the same either way up
		e.visible = true
		e.transform = Transform3D(Basis(Quaternion(Vector3.UP, u)) * Basis.from_scale(Vector3(r, L, r)), a + d / 2.0)

## Where the line from p to q would pass below an edge of the boat, the point on that edge; else null (sail/rig.js bend).
static func bend(p: Vector3, q: Vector3, e: Variant) -> Variant:
	if not (e is Dictionary) or e.get("y") == null: return null
	var t: Variant = e.get("t")
	if t != null and t < 0:
		if p.x > 0: return null
		t = -t
	var f := 0.0
	if e.get("s") != null: f = (-e.s - p.z) / (q.z - p.z) if absf(q.z - p.z) > 1e-6 else -1.0
	elif t != null: f = (signf(p.x) * t - p.x) / (q.x - p.x) if absf(q.x - p.x) > 1e-6 else -1.0
	else: return null
	if f <= 0.01 or f >= 0.99: return null
	var at := p + (q - p) * f
	if at.y >= e.y: return null
	at.y = e.y
	return at

func _length(mat: Material) -> MeshInstance3D:
	var e := MeshInstance3D.new()
	e.mesh = unit(); e.material_override = mat; e.visible = false
	e.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(e)
	return e

func _lengths(n: int, mat: Material) -> Array:
	var out := []
	for i in n: out.append(_length(mat))
	return out

## sheets: Sim.sheets(); rig: Sim.rig(); boat: her model, for her parts and where a line dropped from a point meets her deck.
func _init(sheets: Dictionary, rig: Dictionary, boat: BoatModel) -> void:
	_k = sheets
	_plan = rig
	name = "ropes"
	var rope := paint(Color(0.91, 0.894, 0.847))
	var red := paint(Color(0.71, 0.282, 0.227))
	var black := paint(Color(0.09, 0.098, 0.106), 0.5)
	var alloy := paint(Color(0.79, 0.8, 0.82), 0.35, 1.0)
	var J: Variant = rig.get("jib")
	var at := func(t: float, s: float, from: float, low: float) -> Vector3:
		var y: Variant = boat.deck(Vector3(t, from, -s), from + 1.0)
		return Vector3(t, maxf(y, low) if y != null else low, -s)
	var lead := func(side: Dictionary) -> Vector3:
		if side.get("lead") != null: return BoatModel.point(side.lead)
		var d: Variant = side.get("deck")
		return at.call(d.t, d.s, d.from, d.low) if d is Dictionary else Vector3.ZERO
	_whisker = _length(alloy)
	_whisker_lift = _length(rope)
	_lift_height = J.tack[0] + (J.head[0] - J.tack[0]) * 0.45 if J is Dictionary else 0.0
	var T: Variant = sheets.get("trysail")
	if T is Dictionary:
		_try = _lengths(2, rope)
		_quarters = [lead.call(T.port), lead.call(T.stbd)]
	if sheets.get("main") is Dictionary: _main = [_lengths(2, rope), _lengths(2, rope)]
	var H: Variant = sheets.get("jib")
	if H is Dictionary:
		_jib = _lengths(maxi(H.port.tails.size(), H.stbd.tails.size()) + 3, red)
		_leads = [lead.call(H.port), lead.call(H.stbd)]
	var size := float(sheets.get("block", 0.042))
	_car = MeshInstance3D.new()
	_car.mesh = ball(); _car.material_override = black; _car.scale = Vector3.ONE * size * 0.7; _car.visible = false
	add_child(_car)
	for i in 6:
		var f := MeshInstance3D.new()
		f.mesh = ball(); f.material_override = black; f.scale = Vector3.ONE * size * 0.45; f.visible = false
		add_child(f)
		_fittings.append(f)
	var self_tacker: bool = J is Dictionary and J.get("self") is Dictionary
	_own_car = boat.parts.has("car_self") if self_tacker else (H is Dictionary and H.get("fitted", false))
	if J is Dictionary and J.get("pole", false) and J.get("kite") is Dictionary:
		var K: Dictionary = J.kite
		var blue := paint(Color(0.184, 0.373, 0.659))
		if float(K.get("beam", 0.0)) > 0:
			for sd in [-1.0, 1.0]: _bows.append(at.call(sd * K.beam, J.tack[1] - 0.45, J.tack[0] + 0.5, K.deck - 0.4))
			_tack_lines = [_lengths(1, blue), _lengths(1, blue)]
		else:
			_pole = _length(alloy)
			_pole.set_meta("r", clampf(K.len * 0.009, 0.028, 0.055))
			_pole_foot = Vector3(0, J.tack[0], -K.s)
			_lift_at = Vector3(0, J.tack[0] + (J.head[0] - J.tack[0]) * 0.4, -K.s - 0.3)
			_down_at = at.call(0.0, K.s + K.len * 0.55, J.tack[0] - 0.2, K.deck - 0.2)
			var rail: Variant = K.get("rail")
			if rail != null:
				for sd in [-1.0, 1.0]: _rails.append(at.call(sd * rail[0], rail[1], K.deck + 1.2, K.deck - 0.1) + Vector3(0, 0.12, 0))
			_guy = _lengths(8, blue)
			_lift = _lengths(1, blue)
			_down = _lengths(1, blue)

func _hide(list: Array) -> void:
	for e in list: e.visible = false

func _tails(side: Dictionary) -> Array:
	var out := []
	for p in side.get("tails", []): out.append(BoatModel.point(p))
	return out

## The spinnaker's pole and lines, from where the physics holds its tack (sail/rig.js _pole).
func _kite(v: PackedFloat64Array) -> void:
	var T := Vector3(v[Sim.HOLD_T], v[Sim.HOLD_Y], -v[Sim.HOLD_S])
	var r := float(_k.get("r", 0.005))
	if v[Sim.HEADSAIL] < 0 or v[Sim.UNFURLED] <= 0.03 or T.length() <= 0.01:
		_hide(_guy + _lift + _down)
		for l in _tack_lines: _hide(l)
		if _pole: _pole.visible = false
		return
	var win := 0 if v[Sim.JIB_SIDE] > 0 else 1      # the windward side, 0 port
	if not _bows.is_empty():
		for i in _tack_lines.size(): lay(_tack_lines[i], [T, _bows[i]], r)
		return
	if _pole: lay([_pole], [_pole_foot, T], _pole.get_meta("r"))
	var H: Variant = _k.get("jib")
	if absf(v[Sim.POLE_SIDE]) > 0.9 and _rails.size() == 2 and _leads.size() == 2 and H is Dictionary:
		lay(_guy, [T, _rails[win], _leads[win]] + _tails(H.port if win == 0 else H.stbd), r)
	else: _hide(_guy)
	lay(_lift, [T, _lift_at], r)
	lay(_down, [T, _down_at], r)

## clew, trysail: where the headsail's clew is, and the trysail's, when they're set (boat space), or null.
func update(v: PackedFloat64Array, clew: Variant, trysail: Variant) -> void:
	var r := float(_k.get("r", 0.005))
	# the whisker pole, from its foot on the mast to the clew it holds out (sail/rig.js _whisker)
	if v[Sim.POLE_OUT] > 0.02 and v[Sim.HEADSAIL] >= 0:
		var foot := Vector3(v[Sim.FOOT_T], v[Sim.FOOT_Y], -v[Sim.FOOT_S])
		var end := Vector3(v[Sim.END_T], v[Sim.END_Y], -v[Sim.END_S])
		if v[Sim.POLE_OUT] > 0.6 and clew != null and clew.x * end.x > 0: end = clew
		lay([_whisker], [foot, end], r * 5.0)
		lay([_whisker_lift], [foot + (end - foot) * 0.9, Vector3(0, _lift_height, foot.z)], r)
	else:
		_whisker.visible = false
		_whisker_lift.visible = false
	if trysail != null and _quarters.size() == 2:
		var q: Vector3 = _quarters[1 if v[Sim.MAIN_SIDE] > 0 else 0]
		var over: Variant = bend(trysail, q, _k.trysail.get("over"))
		lay(_try, [trysail] + ([over] if over != null else []) + [q], r * 1.2)
	else: _hide(_try)
	if _pole != null or not _bows.is_empty(): _kite(v)
	var angle := BoatModel.boom_angle(v, true)
	# the mainsheet, from its block under the boom down to its ends, which slide with the traveller
	var M: Variant = _k.get("main")
	var P: Dictionary = _plan.main
	if M is Dictionary and M.get("ends", []).size() > 0 and (v[Sim.HOISTED] > 0.04 or absf(angle) >= 0.5):
		var a := deg_to_rad(angle)
		var E: float = P.neck[1] - P.clew[1]
		var d: float = E * M.block
		var block := Vector3(sin(a) * d, P.neck[0] + (P.clew[0] - P.neck[0]) * d / E - float(M.get("drop", 0.1)), -P.neck[1] + cos(a) * d)
		var slide := signf(angle) * float(P.get("track", 0.0)) * clampf(v[Sim.CAR] / maxf(float(P.get("carMax", 1.0)), 0.01), 0.0, 1.0)
		for i in _main.size():
			var end := BoatModel.point(M.ends[i % M.ends.size()])
			if M.ends.size() < 2: end.x += 0.03 if i == 1 else -0.03
			end.x += slide
			var over: Variant = bend(block, end, M.get("over"))
			lay(_main[i], [block] + ([over] if over != null else []) + [end], r)
	else:
		for part in _main: _hide(part)
	# the headsail's working sheet: clew, car, then its blocks aft to the winch
	var H: Variant = _k.get("jib")
	if not (H is Dictionary) or v[Sim.HEADSAIL] < 0 or clew == null or _leads.size() != 2:
		_hide(_jib + _fittings + [_car])
		return
	var side: Dictionary = H.stbd if v[Sim.JIB_SIDE] > 0 else H.port
	var q: Vector3 = _leads[1 if v[Sim.JIB_SIDE] > 0 else 0]
	var J: Dictionary = _plan.jib
	var own: Variant = J.get("self")
	if own is Dictionary:
		q.x = clampf(clew.x * 0.9, -own.half, own.half)
		q.z = -(own.s + float(own.get("bow", 0.0)) * q.x * q.x)
	else: q.z -= v[Sim.LEAD] * float(J.get("lead", 0.0))
	var over: Variant = bend(clew, q, H.get("over"))
	var route: Array = [clew] + ([over] if over != null else []) + [q] + _tails(side)
	lay(_jib, route, r)
	_car.visible = not _own_car
	_car.position = q
	var first := (3 if over != null else 2)
	for k in _fittings.size():
		var f: MeshInstance3D = _fittings[k]
		f.visible = first + k < route.size() - 1
		if f.visible: f.position = route[first + k]
