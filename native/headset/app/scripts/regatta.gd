class_name Regatta
extends Node3D
## What else is on the water, drawn from what the physics says (native/visionos/sim): the other boats, sailed by computer skippers;
## the marks, the pin and the signal boat of a race, with her flags and course board, as src/sail/committee.js draws them; the made-up
## islands (src/sail/isles.js); and what holds her: an anchor's chain, a mooring, a drogue (src/sail/tackle.js).
## Everything here is in the physics' own coordinates, less `base` (main.gd), which is taken off as each thing is placed.

const FLAGS := ["orange", "blue", "black", "P", "I", "U", "X", "N", "AP", "class"]
const PENNANTS := ["AP", "class"]
## Which halyard: 0 the masthead, 1 the port yardarm, 2 the starboard one.
const HALYARD := { "orange": 0, "blue": 0, "class": 1, "X": 1, "AP": 1, "N": 1, "P": 2, "I": 2, "U": 2, "black": 2 }

var sim: Sim
var load_boat: Callable              # (id, then) -> void: read a boat's model on another thread, then call `then`
var _others: Array = []              # { info, pose, model, sails, rigged, label }
var _marks := Node3D.new()
var _buoys: Array[Node3D] = []
var _beam: MeshInstance3D
var _band: MeshInstance3D
var _launch: Node3D
var _flags: Array = []               # [id, node]
var _pin_flag: Node3D
var _boards: Array[Label3D] = []
var _isles := Node3D.new()
var _land: Array = []                # [isle, node]
var _tackle := Node3D.new()
var _lines: Array = [[], []]
var _floats: Array = [[], [], []]
var _frame := 0
## Her anchor is off the bow: the model's own is hidden meanwhile.
var anchor_off := false

func _init() -> void:
	name = "regatta"
	_marks.visible = false
	_isles.visible = false
	add_child(_marks)
	add_child(_isles)
	add_child(_tackle)
	var shape := lathe([Vector2(0, -0.5), Vector2(0.75, -0.45), Vector2(0.95, 0), Vector2(0.85, 1.5), Vector2(0.6, 2.3), Vector2(0, 2.4)])
	# the numbered marks alternate, as sail/coursecard.js markColour(): even red, odd green
	var red := Ropes.paint(Color(0.847, 0.125, 0.173), 0.6)
	var green := Ropes.paint(Color(0.059, 0.616, 0.31), 0.6)
	var orange := Ropes.paint(Color(1, 0.416, 0.122), 0.6)
	for number in range(1, 4):
		var b := Node3D.new()
		b.add_child(_mesh(shape, red if number % 2 == 0 else green))
		_buoys.append(b)
	# the pin: a smaller buoy with a staff and an orange flag
	var pin := Node3D.new()
	var can := _mesh(shape, orange)
	can.scale = Vector3(0.62, 0.45, 0.62)
	pin.add_child(can)
	pin.add_child(_pole(0.03, 3.4, Vector3(0, 2.4, 0), Ropes.paint(Color(0.91, 0.91, 0.894), 0.6)))
	_pin_flag = _flag("orange")
	_pin_flag.position.y = 3.4
	_pin_flag.scale = Vector3.ONE * 0.75
	pin.add_child(_pin_flag)
	_buoys.append(pin)
	var light := CylinderMesh.new()
	light.top_radius = 0.9; light.bottom_radius = 0.9; light.height = 70.0; light.radial_segments = 12; light.rings = 1
	_beam = _mesh(light, _glow(Color(1, 0.627, 0.302, 0.28)))
	var strip := QuadMesh.new()
	strip.size = Vector2(1, 1.3)
	_band = _mesh(strip, _glow(Color(1, 0.541, 0.227, 0.4)))
	for e in _buoys: _marks.add_child(e)
	_marks.add_child(_beam)
	_marks.add_child(_band)

static func _mesh(mesh: Mesh, mat: Material) -> MeshInstance3D:
	var e := MeshInstance3D.new()
	e.mesh = mesh; e.material_override = mat
	return e

static func _glow(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = c
	return m

static func _pole(r: float, length: float, at: Vector3, mat: Material, lying := Vector3.ZERO) -> MeshInstance3D:
	var c := CylinderMesh.new()
	c.top_radius = r; c.bottom_radius = r; c.height = length; c.radial_segments = 8; c.rings = 1
	var e := _mesh(c, mat)
	e.position = at
	if lying != Vector3.ZERO: e.basis = Basis(lying, PI / 2)
	return e

static func _box(size: Vector3, at: Vector3, mat: Material) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	var e := _mesh(b, mat)
	e.position = at
	return e

## A round shape from its outline, [radius, height] from the bottom up.
static func lathe(outline: Array, around := 20) -> ArrayMesh:
	var rows := []
	for i in around + 1:
		var a := -float(i) / around * TAU
		var row := []
		for p in outline: row.append(Vector3(p.x * sin(a), p.y, p.x * cos(a)))
		rows.append(row)
	return strip(rows)

## A surface through rows of points, smooth across them; colours: one for each point, or none.
static func strip(rows: Array, colours := PackedColorArray()) -> ArrayMesh:
	var n: int = rows[0].size()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var k := 0
	for row in rows:
		for p in row:
			if not colours.is_empty(): st.set_color(colours[k])
			st.set_smooth_group(0)
			st.add_vertex(p)
			k += 1
	for j in rows.size() - 1:
		for i in n - 1:
			var a := j * n + i
			for t in [a, a + n, a + 1, a + 1, a + n, a + n + 1]: st.add_index(t)
	st.generate_normals()
	return st.commit()

# ------------------------------------------------------------------ flags

## One of the committee's flags, as the rule book prints it (sail/committee.js DRAW); a pennant is longer. It streams from its hoist along +x.
static func _flag(id: String) -> Node3D:
	var im := Image.create(96, 72, false, Image.FORMAT_RGB8)
	var red := Color(0.878, 0.125, 0.173)
	var blue := Color(0.184, 0.333, 0.659)
	var yellow := Color(1, 0.945, 0)
	var black := Color(0.067, 0.067, 0.067)
	match id:
		"orange": im.fill(Color(1, 0.322, 0))
		"blue": im.fill(blue)
		"black": im.fill(black)
		"P":
			im.fill(blue); im.fill_rect(Rect2i(32, 24, 32, 24), Color.WHITE)
		"I":
			im.fill(yellow)
			for y in 72:
				for x in 96:
					if Vector2(x - 48, y - 36).length() < 18: im.set_pixel(x, y, black)
		"U":
			im.fill(Color.WHITE); im.fill_rect(Rect2i(0, 0, 48, 36), red); im.fill_rect(Rect2i(48, 36, 48, 36), red)
		"X":
			im.fill(Color.WHITE); im.fill_rect(Rect2i(39, 0, 18, 72), blue); im.fill_rect(Rect2i(0, 28, 96, 16), blue)
		"N":
			for i in 4:
				for j in 4: im.fill_rect(Rect2i(i * 24, j * 18, 24, 18), Color.WHITE if (i + j) % 2 == 1 else blue)
		"AP":
			for i in 5: im.fill_rect(Rect2i(int(i * 19.2), 0, 20, 72), Color.WHITE if i % 2 == 1 else red)
		_:      # the class flag: numeral pennant 1
			im.fill(Color.WHITE)
			for y in 72:
				for x in 96:
					if Vector2((x - 22) / 11.0, (y - 36) / 15.0).length() < 1.0: im.set_pixel(x, y, red)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = ImageTexture.create_from_image(im)
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.roughness = 0.9
	var long := 2.3 if PENNANTS.has(id) else 1.75
	var q := QuadMesh.new()
	q.size = Vector2(long, 1.3)
	q.center_offset = Vector3(long / 2, 0, 0)
	var e := Node3D.new()
	e.name = "flag-" + id
	e.add_child(_mesh(q, mat))
	return e

## Stream at an angle about y, drooping in a light wind (knots).
static func _fly(flag: Node3D, angle: float, wind: float) -> void:
	var limp := exp(-pow(wind * 0.514 / 4.5, 2))
	flag.basis = Basis(Vector3.UP, angle) * Basis(Vector3.BACK, -limp * 1.2) * Basis.from_scale(flag.scale)

# ------------------------------------------------------------------ the signal boat

## A plain motor launch, her mast at the origin on the waterline and her bow towards -z (race.js SIGNAL_BOAT). Nobody's design.
func _build_launch() -> void:
	var g := Node3D.new()
	var white := Ropes.paint(Color(0.933, 0.941, 0.933), 0.45)
	var navy := Ropes.paint(Color(0.114, 0.208, 0.341), 0.5)
	var glass := Ropes.paint(Color(0.094, 0.141, 0.173), 0.15, 0.2)
	var steel := Ropes.paint(Color(0.682, 0.706, 0.722), 0.35, 0.7)
	var grey := Ropes.paint(Color(0.725, 0.741, 0.722), 0.9)
	for m in [white, navy, grey]: m.cull_mode = BaseMaterial3D.CULL_DISABLED
	var length := 10.5
	var h := 1.8
	var ahead := 5.0
	var st := [Vector3(0, 0.88, 1.0), Vector3(0.15, 0.97, 1.0), Vector3(0.35, 1, 1.03), Vector3(0.55, 0.97, 1.12), Vector3(0.72, 0.8, 1.28), Vector3(0.87, 0.47, 1.48), Vector3(0.96, 0.18, 1.62), Vector3(1, 0.02, 1.68)]
	var z := func(f: float) -> float: return length - ahead - f * length
	for s in [-1.0, 1.0]:
		var at := func(q: Vector3, y: float, k: float) -> Vector3: return Vector3(s * h * q.y * k, y, z.call(q.x))
		var top := []
		var low := []
		for q in st:
			top.append([at.call(q, q.z, 1.0), at.call(q, q.z * 0.55, 0.97), at.call(q, 0.16, 0.9 - 0.25 * q.x)])
			low.append([at.call(q, 0.16, 0.9 - 0.25 * q.x), at.call(q, -0.12, 0.84 - 0.35 * q.x), at.call(q, -0.5, 0.2)])
		g.add_child(_mesh(strip(top), white))
		g.add_child(_mesh(strip(low), navy))
	var deck := []
	for q in st: deck.append([Vector3(-h * q.y, q.z - 0.02, z.call(q.x)), Vector3(h * q.y, q.z - 0.02, z.call(q.x))])
	g.add_child(_mesh(strip(deck), grey))
	g.add_child(_mesh(strip([[Vector3(-h * 0.75, -0.4, z.call(0.0)), Vector3(h * 0.75, -0.4, z.call(0.0))], [Vector3(-h * 0.88, 1, z.call(0.0)), Vector3(h * 0.88, 1, z.call(0.0))]]), white))
	g.add_child(_box(Vector3(2.5, 0.75, 4), Vector3(0, 1.4, 0.1), white))
	g.add_child(_box(Vector3(2.44, 0.62, 3.9), Vector3(0, 2.08, 0.1), glass))
	for x in [-1.2, 0.0, 1.2]:
		for zz in [-1.85, 0.1, 2.05]: g.add_child(_box(Vector3(0.1, 0.64, 0.1), Vector3(x, 2.08, zz), white))
	g.add_child(_box(Vector3(2.8, 0.1, 4.6), Vector3(0, 2.44, 0.2), white))
	g.add_child(_box(Vector3(1.9, 0.4, 0.5), Vector3(0, 2.7, -1.5), white))
	g.add_child(_pole(0.06, 6.2, Vector3(0, 5.5, 0), steel))
	g.add_child(_pole(0.035, 3.8, Vector3(0, 7, 0), steel, Vector3.BACK))
	for x in [-1.8, 1.8]: g.add_child(_pole(0.012, 4.6, Vector3(x, 4.75, 0), steel))
	for s in [-1.0, 1.0]:
		g.add_child(_pole(0.02, 4.4, Vector3(s * 1.36, 3.3, 0.3), steel, Vector3.RIGHT))
		for zz in [-1.8, 0.2, 2.3]: g.add_child(_pole(0.02, 0.85, Vector3(s * 1.36, 2.9, zz), steel))
	# the course board, three of them: the course on one line, where mark 1 bears and how far on the other
	for spot in [[-1.5, 1.2, -PI / 2], [1.5, 1.2, PI / 2], [0.0, 2.6, 0.0]]:
		var back := _box(Vector3(2, 1, 0.04), Vector3(spot[0], 3.05, spot[1]), Ropes.paint(Color(0.063, 0.078, 0.094), 0.8))
		back.rotation.y = spot[2]
		var text := Label3D.new()
		text.font_size = 96; text.pixel_size = 0.0042; text.outline_size = 0; text.line_spacing = -18
		text.position = Vector3(0, 0, 0.03)
		back.add_child(text)
		g.add_child(back)
		_boards.append(text)
	for id in FLAGS:
		var f := _flag(id)
		g.add_child(f)
		_flags.append([id, f])
	_marks.add_child(g)
	_launch = g

# ------------------------------------------------------------------ each frame

## v: yours, as step() gave it. base: what to take off the physics' x and z. eye: where your eyes are, in this node's space.
## shore, level: the islands are there, and the tide over the middle of its range. aids: the beam over the next mark and the band along the line.
func update(v: PackedFloat64Array, dt: float, base: Vector2, eye: Vector3, shore: bool, level: float, aids: bool) -> void:
	_frame += 1
	_show_others(dt, base, eye)
	_show_marks(v, base, aids)
	_show_isles(shore, level, base)
	_show_tackle(base)

func clear() -> void:
	for o in _others:
		o.pose.queue_free()
	_others = []
	_marks.visible = false
	_isles.visible = false
	for list in _lines + _floats:
		for e in list: e.visible = false

## Other boats have come out or gone in: draw them afresh.
func muster() -> void:
	for o in _others: o.pose.queue_free()
	_others = []
	var list: Variant = sim.ask("others")
	for info in list if list is Array else []:
		var pose := Node3D.new()
		pose.visible = false
		add_child(pose)
		var label := Label3D.new()
		label.text = info.name
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.fixed_size = true
		label.pixel_size = 0.0011
		label.font_size = 40; label.outline_size = 10
		label.no_depth_test = true
		label.position = Vector3(0, float(info.get("top", 12.0)) + 2.5, 0)
		pose.add_child(label)
		var o := { "info": info, "pose": pose, "model": null, "sails": null, "rigged": -2 }
		_others.append(o)
		load_boat.call(info.boat, func() -> void:
			if not is_instance_valid(pose) or o.model != null: return
			o.model = BoatModel.make(info.boat, false)
			if o.model: pose.add_child(o.model))

func _show_others(dt: float, base: Vector2, eye: Vector3) -> void:
	if _others.is_empty(): return
	var now: Variant = sim.ask("othersNow")
	if not (now is PackedFloat64Array) or now.size() < _others.size() * Sim.COUNT: return
	var each: int = now.size() / _others.size()
	for i in _others.size():
		var o: Dictionary = _others[i]
		var s: PackedFloat64Array = now.slice(i * each, (i + 1) * each)
		var at := Vector3(s[Sim.X] - base.x, s[Sim.Y], s[Sim.Z] - base.y)
		o.pose.transform = Transform3D(Basis(Quaternion(s[Sim.QX], s[Sim.QY], s[Sim.QZ], s[Sim.QW])), at)
		o.pose.visible = true
		var model: BoatModel = o.model
		if model == null: continue
		if o.rigged != int(s[Sim.HEADSAIL]) or o.sails == null:
			if o.sails: o.sails.queue_free()
			var rig: Variant = sim.ask("otherRig", [i])
			if not (rig is Dictionary): continue
			o.sails = Sails.new(rig)
			o.pose.add_child(o.sails)
			model.rigged(rig, null)
			o.rigged = int(s[Sim.HEADSAIL])
		if eye.distance_to(at) < 150.0 or (_frame + i) % 6 == 0:      # far off, her cloth needn't move every frame
			o.sails.update(s, dt * (1.0 if eye.distance_to(at) < 150.0 else 6.0))
			model.update(s, true, o.sails.jib_clew)

func _show_marks(v: PackedFloat64Array, base: Vector2, aids: bool) -> void:
	var view: Variant = sim.ask("raceView")
	_marks.visible = view is PackedFloat64Array and view.size() >= 49
	if not _marks.visible: return
	if _launch == null: _build_launch()
	var wind := v[Sim.TWS]
	for i in 4:
		var k := i * 6
		_buoys[i].visible = view[k] > 0.5
		_buoys[i].transform = Transform3D(Basis(Vector3.RIGHT, view[k + 4]) * Basis(Vector3.BACK, view[k + 5]), Vector3(view[k + 1] - base.x, view[k + 2], view[k + 3] - base.y))
	var stream: float = view[48]
	_fly(_pin_flag, stream, wind)
	_launch.transform = Transform3D(Basis(Vector3.UP, view[28]) * Basis(Vector3.RIGHT, view[27]) * Basis(Vector3.BACK, view[29]), Vector3(view[24] - base.x, view[25], view[26] - base.y))
	for i in _flags.size():
		var id: String = _flags[i][0]
		var f: Node3D = _flags[i][1]
		var up: float = view[38 + i]
		f.visible = up > 0.02
		var H: int = HALYARD.get(id, 1)
		f.position = Vector3([0.06, -1.8, 1.8][H], 3.4 + 2.8 * up if H > 0 else 5.4 + 2.5 * up, 0)
		_fly(f, stream - view[28], wind)
	_beam.visible = aids and view[30] > 0.5
	if _beam.visible: _beam.position = Vector3(view[31] - base.x, 37, view[32] - base.y)
	_band.visible = aids and view[33] > 0.5
	if _band.visible: _band.transform = Transform3D(Basis(Vector3.UP, view[37]) * Basis.from_scale(Vector3(view[36] * 2.0, 1, 1)), Vector3(view[34] - base.x, 0.35, view[35] - base.y))
	if _frame % 30 == 0:
		var status: Variant = sim.ask("raceStatus")
		var face: Variant = status.get("face") if status is Dictionary else null
		var text := "%s\n%s" % [face[0], face[1]] if face is Array and face.size() == 2 else ""
		for b in _boards:
			if b.text != text: b.text = text

func _show_isles(shore: bool, level: float, base: Vector2) -> void:
	_isles.visible = shore
	if not shore: return
	if _land.is_empty():
		var list: Variant = sim.ask("isles")
		for isle in list if list is Array else []:
			var w := int(isle.round) + 1
			var h := int(isle.rings)
			var p: Variant = isle.get("points")
			var c: Variant = isle.get("colours")
			if not (p is PackedFloat64Array) or not (c is PackedFloat64Array) or p.size() != w * h * 3 or c.size() != w * h * 3: continue
			var rows := []
			var colours := PackedColorArray()
			for j in h:
				var row := []
				for i in w:
					var k := (j * w + i) * 3
					row.append(Vector3(p[k], p[k + 1], p[k + 2]))
					colours.append(Color(c[k] / 255.0, c[k + 1] / 255.0, c[k + 2] / 255.0).srgb_to_linear())
				rows.append(row)
			var mat := StandardMaterial3D.new()
			mat.vertex_color_use_as_albedo = true
			mat.cull_mode = BaseMaterial3D.CULL_DISABLED
			mat.roughness = 1.0
			var e := _mesh(strip(rows, colours), mat)
			_isles.add_child(e)
			_land.append([isle, e])
	# the sea is always at 0 here, so the tide lifts and lowers the land
	for l in _land: l[1].position = Vector3(l[0].x - base.x, -level, l[0].z - base.y)

func _show_tackle(base: Vector2) -> void:
	var t: Variant = sim.ask("tackle")
	var used := [0, 0]
	var shown := [0, 0, 0]
	anchor_off = t is Array and t.size() == 3 and bool(t[2])
	if t is Array and t.size() == 3:
		for line in t[0]:
			if not (line is PackedFloat64Array) or line.size() < 8: continue
			var k := 1 if line[0] > 0.5 else 0
			var points := []
			for i in range(2, line.size() - 2, 3): points.append(Vector3(line[i] - base.x, line[i + 1], line[i + 2] - base.y))
			var n := points.size() - 1
			while _lines[k].size() < used[k] + n:
				var e := _mesh(Ropes.unit(), Ropes.paint(Color(0.6, 0.63, 0.64), 0.5, 1.0) if k == 0 else Ropes.paint(Color(0.91, 0.9, 0.86), 0.85))
				_tackle.add_child(e)
				_lines[k].append(e)
			Ropes.lay(_lines[k].slice(used[k], used[k] + n), points, line[1])
			used[k] += n
		for f in t[1]:
			if not (f is PackedFloat64Array) or f.size() != 5: continue
			var kind := int(f[0])
			if kind < 0 or kind > 2: continue
			if _floats[kind].size() == shown[kind]:
				var paint: Color = [Color(0.95, 0.95, 0.93), Color(0.95, 0.42, 0.11), Color(0.05, 0.05, 0.055)][kind]
				var e := _mesh(Ropes.ball(), Ropes.paint(paint, 0.5))
				if kind == 0:      # the blue band round a mooring ball
					var ring := CylinderMesh.new()
					ring.top_radius = 1.005; ring.bottom_radius = 1.005; ring.height = 0.34; ring.radial_segments = 16; ring.rings = 1
					e.add_child(_mesh(ring, Ropes.paint(Color(0.12, 0.37, 0.68), 0.5)))
				_tackle.add_child(e)
				_floats[kind].append(e)
			var e: MeshInstance3D = _floats[kind][shown[kind]]
			e.visible = true
			e.position = Vector3(f[2] - base.x, f[3], f[4] - base.y)
			e.scale = Vector3.ONE * f[1]
			shown[kind] += 1
	for k in 2:
		for i in range(used[k], _lines[k].size()): _lines[k][i].visible = false
	for k in 3:
		for i in range(shown[k], _floats[k].size()): _floats[k][i].visible = false
