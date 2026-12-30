class_name Panel3D
extends Node3D
## The panel: a flat page of buttons that floats in front of you, pointed at with a controller (or the mouse) and pressed with its
## trigger. What is on it is handed to show(): buttons down the side, a few lines at the top, and rows of buttons, each under a line
## of text, which is how the web page's own menu comes (src/sail/controls.js, through sim/menu.js), so the same code shows any page.

signal side_pressed(id: String)
signal row_pressed(row: int, item: int, text: String)

const SIZE := Vector2i(1100, 760)    # the page, in its own pixels
const WIDE := 1.1                    # and in the world, metres

var _view := SubViewport.new()
var _quad := MeshInstance3D.new()
var _side := VBoxContainer.new()
var _head := Label.new()
var _sub := Label.new()
var _rows := VBoxContainer.new()
var _scroll := ScrollContainer.new()
var _dot := MeshInstance3D.new()
var _shown := 0                      # a hash of what is on the page
var _down := false
var _last := Vector2(-1, -1)
var _fresh := 0.0

func _init() -> void:
	name = "panel"
	_view.size = SIZE
	_view.disable_3d = true
	_view.transparent_bg = false
	_view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_view.gui_embed_subwindows = true
	add_child(_view)
	var theme := Theme.new()
	theme.default_font_size = 25
	var back := ColorRect.new()
	back.color = Color(0.07, 0.1, 0.13)
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	back.theme = theme
	_view.add_child(back)
	var all := HBoxContainer.new()
	all.set_anchors_preset(Control.PRESET_FULL_RECT)
	all.add_theme_constant_override("separation", 14)
	back.add_child(all)
	var left := ScrollContainer.new()
	left.custom_minimum_size = Vector2(230, 0)
	left.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_side.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_side.add_theme_constant_override("separation", 6)
	left.add_child(_side)
	all.add_child(_pad(left, 12))
	var right := VBoxContainer.new()
	right.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right.add_theme_constant_override("separation", 8)
	_head.add_theme_font_size_override("font_size", 28)
	_head.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_sub.modulate = Color(0.75, 0.82, 0.88)
	_sub.custom_minimum_size = Vector2(0, 64)
	right.add_child(_head)
	right.add_child(_sub)
	_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_rows.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_rows.add_theme_constant_override("separation", 16)
	_scroll.add_child(_rows)
	right.add_child(_scroll)
	all.add_child(_pad(right, 12))

	var mesh := QuadMesh.new()
	mesh.size = Vector2(WIDE, WIDE * SIZE.y / SIZE.x)
	_quad.mesh = mesh
	_quad.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_quad)
	var dot := SphereMesh.new()
	dot.radius = 0.008; dot.height = 0.016
	_dot.mesh = dot
	var glow := StandardMaterial3D.new()
	glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	glow.albedo_color = Color(0.22, 0.84, 0.77)
	_dot.material_override = glow
	_dot.visible = false
	add_child(_dot)

func _ready() -> void:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_texture = _view.get_texture()
	mat.no_depth_test = true          # the boat never hides it
	mat.render_priority = 4
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	_quad.material_override = mat

func _pad(inside: Control, by: int) -> MarginContainer:
	var m := MarginContainer.new()
	for edge in ["left", "right", "top", "bottom"]: m.add_theme_constant_override("margin_" + edge, by)
	m.size_flags_horizontal = inside.size_flags_horizontal
	m.size_flags_vertical = Control.SIZE_EXPAND_FILL
	m.custom_minimum_size = inside.custom_minimum_size
	m.add_child(inside)
	return m

func _button(text: String, on: bool, big: bool, off: bool) -> Button:
	var b := Button.new()
	b.text = text
	b.disabled = off
	b.focus_mode = Control.FOCUS_NONE
	b.custom_minimum_size = Vector2(76, 60 if big else 52)
	var box := StyleBoxFlat.new()
	box.bg_color = Color(0.16, 0.55, 0.78) if on else Color(0.14, 0.36, 0.5) if big else Color(0.2, 0.24, 0.29)
	box.set_corner_radius_all(12)
	box.content_margin_left = 16; box.content_margin_right = 16
	var over := box.duplicate()
	over.bg_color = box.bg_color.lightened(0.18)
	b.add_theme_stylebox_override("normal", box)
	b.add_theme_stylebox_override("hover", over)
	b.add_theme_stylebox_override("pressed", over)
	b.add_theme_stylebox_override("disabled", box)
	return b

## head, sub: the lines at the top. side: [[id, name, open], ...]. rows: [[label, [[text, on, big, off], ...]], ...].
func show_page(head: String, sub: String, side: Array, rows: Array) -> void:
	if _head.text != head: _head.text = head
	if _sub.text != sub: _sub.text = sub
	var now := [side, rows].hash()
	if now == _shown: return
	_shown = now
	for c in _side.get_children(): c.queue_free()
	for s in side:
		var b := _button(s[1], s[2], false, false)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(side_pressed.emit.bind(s[0]))
		_side.add_child(b)
	for c in _rows.get_children(): c.queue_free()
	for r in rows.size():
		var row: Array = rows[r]
		if String(row[0]).is_empty() and row[1].is_empty(): continue      # left out, and it keeps its number
		var box := VBoxContainer.new()
		box.add_theme_constant_override("separation", 6)
		if not String(row[0]).is_empty():
			var label := Label.new()
			label.text = row[0]
			label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			label.modulate = Color(0.72, 0.78, 0.84)
			label.add_theme_font_size_override("font_size", 22)
			box.add_child(label)
		if row[1].size() > 0:
			var flow := HFlowContainer.new()
			flow.add_theme_constant_override("h_separation", 10)
			flow.add_theme_constant_override("v_separation", 10)
			for i in row[1].size():
				var item: Array = row[1][i]
				var b := _button(item[0], item[1], item[2], item[3])
				b.pressed.connect(row_pressed.emit.bind(r, i, item[0]))
				flow.add_child(b)
			box.add_child(flow)
		_rows.add_child(box)

## How far along a ray the panel is, or -1 if the ray misses it.
func reach(from: Vector3, dir: Vector3) -> float:
	if not visible: return -1.0
	var t := global_transform
	var normal := t.basis.z.normalized()
	var facing := normal.dot(dir)
	if facing > -1e-5: return -1.0
	var far := (t.origin - from).dot(normal) / facing
	var size: Vector2 = (_quad.mesh as QuadMesh).size
	var hit := t.affine_inverse() * (from + dir * far)
	return far if far > 0.02 and absf(hit.x) <= size.x / 2 and absf(hit.y) <= size.y / 2 else -1.0

## A ray, in the world, points this way: move the pointer there, and press or let go. Returns how far along the ray the panel is, or -1.
func point(from: Vector3, dir: Vector3, press: bool) -> float:
	if not visible:
		_dot.visible = false
		return -1.0
	var t := global_transform
	var normal := t.basis.z.normalized()
	var facing := normal.dot(dir)
	var far := (t.origin - from).dot(normal) / facing if absf(facing) > 1e-5 else -1.0
	var size: Vector2 = (_quad.mesh as QuadMesh).size
	var hit := t.affine_inverse() * (from + dir * far)
	var inside := far > 0.02 and facing < 0 and absf(hit.x) <= size.x / 2 and absf(hit.y) <= size.y / 2
	if not inside:
		_dot.visible = false
		if _down: _mouse(_last, false, true)
		return -1.0
	var at := Vector2((hit.x / size.x + 0.5) * SIZE.x, (0.5 - hit.y / size.y) * SIZE.y)
	_dot.visible = true
	_dot.position = Vector3(hit.x, hit.y, 0.004)
	var move := InputEventMouseMotion.new()
	move.position = at; move.global_position = at; move.relative = at - _last if _last.x >= 0 else Vector2.ZERO
	move.button_mask = MOUSE_BUTTON_MASK_LEFT if _down else 0
	_view.push_input(move, true)
	if press != _down: _mouse(at, press, false)
	_last = at
	return far

func _mouse(at: Vector2, press: bool, away: bool) -> void:
	_down = press
	var e := InputEventMouseButton.new()
	e.button_index = MOUSE_BUTTON_LEFT
	e.pressed = press
	e.position = Vector2(-10, -10) if away else at      # let go off the page: nothing is pressed
	e.global_position = e.position
	_view.push_input(e, true)

## Where a button that says this is, as fractions across and down the panel; (-1, -1) if there is none. For tests.
func find(text: String) -> Vector2:
	for b in _view.find_children("*", "Button", true, false):
		if (b as Button).text == text and (b as Button).is_visible_in_tree():
			var c := (b as Button).get_global_rect().get_center()
			return Vector2(c.x / SIZE.x, c.y / SIZE.y)
	return Vector2(-1, -1)

## The point of the panel, in the world, that is these fractions across and down it.
func spot(at: Vector2) -> Vector3:
	var size: Vector2 = (_quad.mesh as QuadMesh).size
	return global_transform * Vector3((at.x - 0.5) * size.x, (0.5 - at.y) * size.y, 0)

## Slide the rows up or down.
func scroll(by: float) -> void:
	_scroll.scroll_vertical += int(by)
