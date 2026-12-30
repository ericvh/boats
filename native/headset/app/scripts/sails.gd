class_name Sails
extends Node3D
## A boat's sails, shaped as src/sail/rig.js shapes them from the physics: each one's camber, twist and shaking, the main coming
## down the mast as it is reefed or lowered and gathering on the boom, a headsail rolling up from the clew, a symmetric spinnaker
## flying from its pole. The cloth is laid out on the GPU (shaders/sail.gdshader), so it costs the same however fine its mesh is.
## Also the arrow at the masthead, into the apparent wind, and wool on the shrouds.

const CAMBER := { "storm": 0.08, "trysail": 0.09, "main": 0.1, "jib": 0.11, "genoa": 0.14, "code0": 0.15, "gennaker": 0.23, "spinnaker": 0.3, "symmetric": 0.24 }
const TWIST := { "storm": 8.0, "trysail": 8.0, "main": 9.0, "jib": 10.0, "genoa": 12.0, "code0": 12.0, "gennaker": 14.0, "spinnaker": 10.0, "symmetric": 0.0 }
const SHADER := preload("res://shaders/sail.gdshader")

var plan: Dictionary
## Where the headsail's clew is now, boat space, or null when none is set; and the trysail's.
var jib_clew: Variant = null
var trysail_clew: Variant = null

var _main: Dictionary
var _jib: Dictionary
var _try: Dictionary
var _stack: MeshInstance3D
var _vane := Node3D.new()
var _yarns: Array[Node3D] = []
var _ends: Variant = null            # a spinnaker's lower corners, port and starboard, easing across in a gybe
var _clock := 0.0

static var _grids := {}
static var _cloths := {}

func _init(rig: Dictionary) -> void:
	plan = rig
	name = "sails"
	var M: Dictionary = rig.main
	_main = _sail("main", M.neck, M.head, M.clew, float(M.get("area", 0.0)), M.get("battens", {}), 14, 26, 0.0, M.get("pivot", M.neck[1]), M.get("throat"))
	var J: Variant = rig.get("jib")
	if J is Dictionary:
		var kite := float(J.kite.get("foot", 0.0)) if J.get("pole", false) and J.get("kite") is Dictionary else 0.0
		_jib = _sail(J.get("kind", "jib"), J.tack, J.head, J.clew, float(J.get("area", 0.0)), {}, 18 if kite > 0 else 14, 24, kite)
	var T: Variant = rig.get("trysail")
	if T is Dictionary:
		_try = _sail("trysail", T.tack, T.head, T.clew, float(T.get("area", 0.0)), {}, 12, 16)
		_try.node.visible = false
	var mono: bool = rig.get("mono", true)
	# the masthead arrow, as sail/rig.js makes it: a shaft, a head forward and a fin aft, in orange
	var orange := _plain(Color(1, 0.353, 0.212), true)
	_vane.add_child(_box(Vector3(0.024, 0.024, 1), Vector3.ZERO, orange))
	_vane.add_child(_box(Vector3(0.012, 0.16, 0.24), Vector3(0, 0, 0.42), orange))
	var cone := MeshInstance3D.new()
	var tip := CylinderMesh.new()
	tip.top_radius = 0.0; tip.bottom_radius = 0.06; tip.height = 0.2; tip.radial_segments = 8; tip.rings = 1
	cone.mesh = tip; cone.material_override = orange
	cone.position = Vector3(0, 0, -0.55); cone.rotation.x = -PI / 2
	_vane.add_child(cone)
	var k := 0.45 if mono else 1.1
	var mast: Variant = M.get("mast", M.head)
	_vane.scale = Vector3.ONE * k
	_vane.position = Vector3(0, mast[0] + (0.35 if mono else 1.1), -mast[1])
	add_child(_vane)
	var red := _plain(Color(0.85, 0.2, 0.17), true)
	var shroud: Variant = rig.get("shroud", [1.0, 2.3, 4.0])
	var long := 0.22 if mono else 0.4
	for sd in [-1.0, 1.0]:
		var pivot := Node3D.new()
		pivot.add_child(_box(Vector3(0.012, 0.012, long), Vector3(0, 0, long / 2), red))
		pivot.position = Vector3(sd * shroud[0], shroud[1], -shroud[2])
		add_child(pivot)
		_yarns.append(pivot)
	# the main lying on the boom, reefed or lowered
	_stack = MeshInstance3D.new()
	var lump := SphereMesh.new()
	lump.radius = 1.0; lump.height = 2.0; lump.radial_segments = 12; lump.rings = 6
	_stack.mesh = lump
	_stack.material_override = _plain(Color(0.545, 0.565, 0.584), false)
	add_child(_stack)

static func _plain(c: Color, unlit: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = 0.9
	if unlit: m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return m

static func _box(size: Vector3, at: Vector3, mat: Material) -> MeshInstance3D:
	var e := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = size
	e.mesh = b; e.material_override = mat; e.position = at
	return e

## A flat grid, nu by nv squares: the shader puts each point where the cloth is.
static func _grid(nu: int, nv: int) -> ArrayMesh:
	var key := Vector2i(nu, nv)
	if _grids.has(key): return _grids[key]
	var points := PackedVector3Array()
	var uv := PackedVector2Array()
	var index := PackedInt32Array()
	for j in nv + 1:
		for i in nu + 1:
			uv.append(Vector2(float(i) / nu, float(j) / nv))
			points.append(Vector3(float(i) / nu, float(j) / nv, 0))
	var w := nu + 1
	for r in nv:
		for c in nu:
			var a := r * w + c
			index.append_array([a, a + w, a + 1, a + 1, a + w, a + w + 1])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_NORMAL] = points      # made in the shader
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_INDEX] = index
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	_grids[key] = mesh
	return mesh

## The sailcloth, as sail/rig.js's drawCloth draws Dacron: the seams of its panels, the main's battens, the tape round the edges,
## and draft stripes at a quarter, half and three quarters of the height, which bend with the camber.
static func _cloth(battens: int) -> Texture2D:
	if _cloths.has(battens): return _cloths[battens]
	var W := 256
	var H := 512
	var im := Image.create(W, H, true, Image.FORMAT_RGB8)
	im.fill(Color(0.945, 0.937, 0.91))
	var seam := Color(0.74, 0.75, 0.74)
	for i in range(1, 16):
		var y := int(float(i) / 16 * H)
		im.fill_rect(Rect2i(0, y, W, 1), seam)
		im.fill_rect(Rect2i(0, y + 3, W, 1), seam)
	for i in range(1, battens + 1):      # from the foot up, and the picture's top is the head
		var y := int((1.0 - float(i) / (battens + 0.6)) * H)
		im.fill_rect(Rect2i(0, y - 3, W, 6), Color(0.65, 0.65, 0.645))
		im.fill_rect(Rect2i(W - 17, y - 5, 17, 10), Color(0.5, 0.51, 0.51))
	for f in [0.25, 0.5, 0.75]:
		im.fill_rect(Rect2i(0, int((1.0 - f) * H) - 12, W, 4), Color(0.05, 0.12, 0.26))
	var tape := Color(0.78, 0.78, 0.76)
	im.fill_rect(Rect2i(0, 0, W, 4), tape); im.fill_rect(Rect2i(0, H - 4, W, 4), tape)
	im.fill_rect(Rect2i(0, 0, 4, H), tape); im.fill_rect(Rect2i(W - 4, 0, 4, H), tape)
	im.generate_mipmaps()
	var tex := ImageTexture.create_from_image(im)
	_cloths[battens] = tex
	return tex

## The flat sail's shape, as the shader has it.
static func _luff_at(S: Dictionary, v: float) -> float:
	if S.throat == null: return S.f[1] + (S.h[1] - S.f[1]) * v
	var t: float = (S.throat[0] - S.f[0]) / (S.h[0] - S.f[0])
	return S.f[1] + (S.throat[1] - S.f[1]) * v / t if v < t else S.throat[1] + (S.h[1] - S.throat[1]) * (v - t) / (1.0 - t)

static func _chord(S: Dictionary, v: float, b: float) -> float:
	var aft: float = lerpf(S.clew[1], S.h[1] - S.top * S.foot, v) if S.kind == "main" else lerpf(S.clew[1], S.h[1], v)
	return maxf(0.0, _luff_at(S, v) - aft + b * S.foot * sin(PI * pow(v, 0.9)))

## Its area with a leech round of b.
static func _base(S: Dictionary, b: float) -> float:
	var n := 60
	var A := 0.0
	if S.kind != "main":
		for i in n: A += sin(PI * pow((i + 0.5) / n, 0.9)) / n
		return 0.5 * absf((S.h[0] - S.f[0]) * (S.clew[1] - S.f[1]) - (S.h[1] - S.f[1]) * (S.clew[0] - S.f[0])) + b * S.foot * A * (S.h[0] - S.clew[0])
	for i in n: A += _chord(S, (i + 0.5) / n, b) * (S.P / n)
	return A

func _sail(kind: String, f: Variant, h: Variant, clew: Variant, area: float, battens: Dictionary, nu: int, nv: int, kite := 0.0, pivot: Variant = null, throat: Variant = null) -> Dictionary:
	var S := { "kind": kind, "f": f, "h": h, "clew": clew, "P": h[0] - f[0], "foot": f[1] - clew[1], "top": 0.02, "round": 0.0, "throat": throat, "kite": kite, "t": randf() * 9.0, "hold": float(battens.get("hold", 0.0)) }
	if kind == "main" and throat == null and S.P > 0 and S.foot > 0: S.top = clampf(2.0 * (area / (S.P * S.foot) - 0.075) - 1.0, 0.03, 0.45)
	var a0 := _base(S, 0.0)
	var a1 := _base(S, 1.0)
	if area > 0 and absf(a1 - a0) > 1e-4: S.round = clampf((area - a0) / (a1 - a0), -0.12, 0.9)
	var storm := kind == "storm" or kind == "trysail"
	var nb := int(battens.get("n", 0)) if kind == "main" else 0
	var mat := ShaderMaterial.new()
	mat.shader = SHADER
	mat.set_shader_parameter("cloth", _cloth(nb))
	mat.set_shader_parameter("dye", Color(1, 0.44, 0.12) if storm else Color.WHITE)      # storm sails are orange, to be seen
	mat.set_shader_parameter("kind", 3 if kite > 0 else 0 if kind == "main" else 2 if storm else 1)
	mat.set_shader_parameter("light", kind in ["gennaker", "spinnaker", "symmetric"])
	mat.set_shader_parameter("tack", Vector2(f[0], f[1]))
	mat.set_shader_parameter("head", Vector2(h[0], h[1]))
	mat.set_shader_parameter("clew", Vector2(clew[0], clew[1]))
	mat.set_shader_parameter("top", S.top)
	mat.set_shader_parameter("leech", S.round)
	mat.set_shader_parameter("throat", Vector3(1, throat[0], throat[1]) if throat != null else Vector3.ZERO)
	mat.set_shader_parameter("pivot", Vector2(1, pivot) if pivot != null else Vector2.ZERO)
	mat.set_shader_parameter("camber", CAMBER.get("symmetric" if kite > 0 else kind, 0.11))
	mat.set_shader_parameter("twist_own", TWIST.get(kind, 10.0))
	mat.set_shader_parameter("hold", S.hold)
	mat.set_shader_parameter("battens", Vector2(nb, int(battens.get("full", 0)) if kind == "main" else 0))
	var node := MeshInstance3D.new()
	node.name = kind
	node.mesh = _grid(nu, nv)
	node.material_override = mat
	# room for the sail swung right out either way, and its belly
	var reach: float = maxf(absf(S.foot), maxf(S.P * 0.35, kite * 1.6)) + 1.5
	var fwd: float = maxf(f[1], maxf(h[1], clew[1])) + kite
	node.custom_aabb = AABB(Vector3(-reach, minf(f[0], clew[0]) - 1.0, -fwd - reach), Vector3(2 * reach, h[0] - minf(f[0], clew[0]) + 2.0, fwd + 2 * reach - minf(f[1], minf(h[1], clew[1]))))
	add_child(node)
	S.node = node
	S.mat = mat
	return S

func _blow(S: Dictionary, dt: float, wind: float, angle: float, side: float, luff: float, stall: float, set: float, depth: float, twist: float, aback: float) -> void:
	S.t += dt * clampf(0.5 + wind * 0.22, 1.0, 5.0)
	var m: ShaderMaterial = S.mat
	m.set_shader_parameter("angle", angle); m.set_shader_parameter("side", side)
	m.set_shader_parameter("luff", luff); m.set_shader_parameter("stall", stall)
	m.set_shader_parameter("set", set); m.set_shader_parameter("depth", depth)
	m.set_shader_parameter("twist", twist); m.set_shader_parameter("aback", aback)
	m.set_shader_parameter("time", fmod(S.t, 1000.0))

## Where a sail's clew is, as the shader puts it: the leech's end of the foot.
func _clew(S: Dictionary, angle: float, set: float) -> Vector3:
	var whole: bool = S.kind in ["storm", "trysail", "main"]
	var roll: float = 0.0 if whole else (1.0 - sqrt(clampf(set, 0.0, 1.0))) * S.foot
	var a := deg_to_rad(angle)
	var ch := maxf(0.015, S.foot - roll)
	return Vector3(sin(a) * ch, S.clew[0], -S.f[1] + cos(a) * ch)

func update(v: PackedFloat64Array, dt: float) -> void:
	_clock += dt
	var up := v[Sim.HOISTED]
	var keep := v[Sim.KEEP]
	var angle := BoatModel.boom_angle(v, true)
	var main_side := -1.0 if v[Sim.MAIN_SIDE] < 0 else 1.0
	var jib_side := -1.0 if v[Sim.JIB_SIDE] < 0 else 1.0
	_main.node.visible = up > 0.04
	if _main.node.visible:
		_blow(_main, dt, v[Sim.MAIN_WIND], angle, main_side, v[Sim.MAIN_LUFF], v[Sim.MAIN_STALL], maxf(0.03, up * keep), v[Sim.MAIN_DEPTH], v[Sim.MAIN_TWIST], v[Sim.ABACK])
	trysail_clew = null
	if not _try.is_empty():
		_try.node.visible = v[Sim.TRY_UP] > 0.04
		if _try.node.visible:
			_blow(_try, dt, v[Sim.MAIN_WIND], v[Sim.TRY_ANGLE], main_side, v[Sim.MAIN_LUFF], v[Sim.MAIN_STALL], v[Sim.TRY_UP], 1.0, 0.0, 0.0)
			trysail_clew = _clew(_try, v[Sim.TRY_ANGLE], v[Sim.TRY_UP])
	# the main gathered on the boom: more of it as it is reefed or lowered (sail/rig.js)
	var M: Dictionary = plan.main
	var mono: bool = plan.get("mono", true)
	var stowed := up < 0.04 and absf(angle) < 0.5
	_stack.visible = not stowed
	if _stack.visible:
		var pivot := float(M.get("pivot", M.neck[1]))
		var E: float = pivot - M.clew[1]
		var a := deg_to_rad(angle)
		var bulk := (minf(0.085, 0.03 * E) if mono else minf(0.2, 0.04 * E)) * (0.35 + 0.65 * sqrt(clampf(1.0 - up * keep, 0.0, 1.0)))
		var d := E * 0.5
		var lift := (0.06 if mono else 0.13) + bulk * 0.75
		_stack.position = Vector3(sin(a) * d, M.neck[0] + (M.clew[0] - M.neck[0]) * d / E + lift, -pivot + cos(a) * d)
		_stack.basis = Basis(Vector3.UP, a) * Basis(Vector3.RIGHT, -atan2(M.clew[0] - M.neck[0], E)) * Basis.from_scale(Vector3(bulk, bulk * 1.15, E * 0.46))
	jib_clew = null
	if not _jib.is_empty():
		_jib.node.visible = v[Sim.UNFURLED] > 0.03 and v[Sim.HEADSAIL] >= 0
		if _jib.node.visible and _jib.kite > 0:
			# a symmetric spinnaker: its tack held out at the end of the pole (or a catamaran's tack line), its clew out along the sail's angle
			var a := deg_to_rad(v[Sim.JIB])
			var T := Vector3(v[Sim.HOLD_T], v[Sim.HOLD_Y], -v[Sim.HOLD_S])
			var C := Vector3(T.x + sin(a) * _jib.kite, _jib.clew[0] - v[Sim.JIB_LUFF] * 0.1 * _jib.kite, T.z + cos(a) * _jib.kite)
			var port := T if jib_side > 0 else C
			var stbd := C if jib_side > 0 else T
			var k := 1.0 - exp(-dt * 1.6) if _ends != null and dt > 0 else 1.0
			_ends = [port, stbd] if _ends == null else [_ends[0].lerp(port, k), _ends[1].lerp(stbd, k)]
			_blow(_jib, dt, v[Sim.JIB_WIND], v[Sim.JIB], jib_side, v[Sim.JIB_LUFF], v[Sim.JIB_STALL], v[Sim.UNFURLED], 1.0, 0.0, 0.0)
			_jib.mat.set_shader_parameter("corner_a", _ends[0] if jib_side > 0 else _ends[1])
			_jib.mat.set_shader_parameter("corner_b", _ends[1] if jib_side > 0 else _ends[0])
			jib_clew = _ends[1] if jib_side > 0 else _ends[0]
		elif _jib.node.visible:
			_blow(_jib, dt, v[Sim.JIB_WIND], v[Sim.JIB], jib_side, v[Sim.JIB_LUFF], v[Sim.JIB_STALL], v[Sim.UNFURLED], v[Sim.JIB_DEPTH], v[Sim.JIB_TWIST], 0.0)
			jib_clew = _clew(_jib, v[Sim.JIB], v[Sim.UNFURLED])
	# the masthead arrow turns into the apparent wind; the shrouds' wool streams away from it, limp in light air
	var awa := deg_to_rad(v[Sim.AWA])
	var V := v[Sim.AWS]
	_vane.rotation.y = -awa
	for i in _yarns.size():
		var calm := clampf(1.1 - V / 9.0, 0.0, 0.95)
		var flap := clampf(V / 60.0, 0.03, 0.35) * sin(_clock * 9.0 + i * 2.0)
		var d := Vector3(-sin(awa) + flap, -calm * 2.0, cos(awa) + flap * 0.5).normalized()
		_yarns[i].quaternion = Quaternion(Vector3.BACK, d)
