class_name Sea
extends MeshInstance3D
## The sea round you: a disc whose rings widen with distance, so its triangles look the same size everywhere (as src/sail/sea.js's),
## moved on the GPU by the physics' own waves (shaders/sea.gdshader). The disc goes where you go; where it is on the water comes in
## as the waves' phases at its centre, worked out by the physics in double precision.

const REACH := 3000.0
const CELL := 0.05                   # the hull map's cells, metres

var spacing := 0.0
var _mat := ShaderMaterial.new()

func _init() -> void:
	name = "sea"
	var around := 128 if OS.has_feature("mobile") else 192
	var step := TAU / around
	var ratio := 1.0 + step * 0.95
	var points := PackedVector3Array([Vector3.ZERO])
	var index := PackedInt32Array()
	var r := 0.6
	var rings := 0
	while r < REACH:
		for i in around: points.append(Vector3(r * cos(i * step), 0, r * sin(i * step)))
		rings += 1
		r = maxf(r * ratio, r + 0.3)
	for i in around: index.append_array([0, 1 + (i + 1) % around, 1 + i])
	for k in rings - 1:
		for i in around:
			var a := 1 + k * around + i
			var b := 1 + k * around + (i + 1) % around
			index.append_array([a, b, a + around, b, b + around, a + around])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_INDEX] = index
	var disc := ArrayMesh.new()
	disc.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	mesh = disc
	custom_aabb = AABB(Vector3(-REACH, -12, -REACH), Vector3(2 * REACH, 24, 2 * REACH))
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	spacing = step
	_mat.shader = preload("res://shaders/sea.gdshader")
	_mat.set_shader_parameter("spacing", step)
	# small crossing waves to catch the light, and a net of cells for the foam: both tile
	var noise := FastNoiseLite.new()
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency = 0.035; noise.fractal_octaves = 4; noise.seed = 4
	var rip := NoiseTexture2D.new()
	rip.width = 256; rip.height = 256; rip.seamless = true; rip.as_normal_map = true; rip.bump_strength = 6.0; rip.generate_mipmaps = true; rip.noise = noise
	_mat.set_shader_parameter("ripples", rip)
	var cells := FastNoiseLite.new()
	cells.noise_type = FastNoiseLite.TYPE_CELLULAR
	cells.cellular_return_type = FastNoiseLite.RETURN_DISTANCE2_SUB
	cells.frequency = 0.06; cells.fractal_type = FastNoiseLite.FRACTAL_NONE; cells.seed = 7
	var net := NoiseTexture2D.new()
	net.width = 256; net.height = 256; net.seamless = true; net.generate_mipmaps = true; net.invert = true; net.noise = cells
	_mat.set_shader_parameter("lace", net)
	material_override = _mat

## Keep the water out of this boat: her shape and its bounds, or null for no boat.
func keep_out(surface: BoatSurface, box: AABB) -> void:
	if surface == null:
		_mat.set_shader_parameter("deck", 0.0)
		return
	var corner := Vector2(box.position.x, -box.end.z)
	var nx := ceili(box.size.x / CELL)
	var ny := ceili(box.size.z / CELL)
	var low := surface.lowest(corner, CELL, nx, ny)
	if low.is_empty():
		_mat.set_shader_parameter("deck", 0.0)
		return
	var im := Image.create_from_data(nx, ny, false, Image.FORMAT_RF, low.to_byte_array())
	_mat.set_shader_parameter("hull", ImageTexture.create_from_image(im))
	_mat.set_shader_parameter("hull_box", Vector4(corner.x, corner.y, nx * CELL, ny * CELL))
	_mat.set_shader_parameter("deck", box.end.y + 1.0)

## waves: what Sim.waves gives for the disc's centre (the significant height, then kx, kz, amplitude and phase of each), or empty
## for a flat sea. boat: the transform of the boat you are aboard. on_water: the centre's place on the drifting water. knots: the wind.
func update(waves: PackedFloat64Array, boat: Transform3D, on_water: Vector2, knots: float) -> void:
	var list := PackedVector4Array()
	var n := (waves.size() - 1) / 4 if waves.size() > 4 else 0
	for i in n: list.append(Vector4(waves[1 + i * 4], waves[2 + i * 4], waves[3 + i * 4], waves[4 + i * 4]))
	_mat.set_shader_parameter("count", n)
	if n > 0:
		list.resize(22)
		_mat.set_shader_parameter("waves", list)
		_mat.set_shader_parameter("sigma", maxf(waves[0] / 4.0, 0.02))
	_mat.set_shader_parameter("caps", clampf((knots - 9.0) / 18.0, 0.0, 1.0) if n > 0 else 0.0)
	_mat.set_shader_parameter("drift", Vector2(fposmod(on_water.x, 4096.0), fposmod(on_water.y, 4096.0)))
	_mat.set_shader_parameter("to_boat", boat.affine_inverse() * global_transform)
