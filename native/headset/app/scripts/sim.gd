class_name Sim
extends RefCounted
## The web simulator's own physics: src/sail's Boat, Weather and Crew, unchanged, as native/visionos/sim/sim.js hands them to an app
## (its comments say what each call gives). It runs in a small JavaScript engine (../jsengine), without a JIT, as on the Vision Pro.

## Where step()'s numbers are (sim.js step).
enum { X, Y, Z, QX, QY, QZ, QW, BOOM, JIB, MAIN_SIDE, JIB_SIDE, BSP, HEADING, HEEL, TWS, TWA, AWS, AWA, WHEEL, HOISTED, UNFURLED,
	RUDDER, MAIN_SHEET, JIB_SHEET, CREW_TRIMS, MAIN_LUFF, MAIN_STALL, JIB_LUFF, JIB_STALL, HEADSAIL, CAR, LEAD,
	KEEP, MAIN_DEPTH, MAIN_TWIST, JIB_DEPTH, JIB_TWIST, MAIN_WIND, JIB_WIND, ABACK, HOLD_T, HOLD_Y, HOLD_S, POLE_SIDE,
	BOARD_P, BOARD_S, BOARD_WANT_P, BOARD_WANT_S, THROTTLE, CARRIED_X, CARRIED_Z, SOG, COG,
	HAND_HELM, TRY_UP, TRY_ANGLE, POLE_OUT, FOOT_T, FOOT_Y, FOOT_S, END_T, END_Y, END_S, COUNT }

const SAVED := "user://web-settings.json"
## What a web page has and a bare engine has not: somewhere to print, and the browser's store for the page's settings (src/settings.js).
const PRELUDE := """
globalThis.console = { log: print, warn: print, error: print, info: print };
globalThis.Host = { store: {}, dirty: false,
  load(text) { try { this.store = JSON.parse(text) || {}; } catch (e) { this.store = {}; } },
  save() { if (!this.dirty) return ''; this.dirty = false; return JSON.stringify(this.store); } };
globalThis.localStorage = { getItem: (k) => (k in Host.store ? Host.store[k] : null), setItem: (k, v) => { Host.store[k] = String(v); Host.dirty = true; } };
"""

var js := JsEngine.new()
var error := ""
var ids: Array = []
var step_ms := 0.0

func _init() -> void:
	js.run(PRELUDE, "prelude.js")
	if FileAccess.file_exists(SAVED): js.call_js("Host", "load", [FileAccess.get_file_as_string(SAVED)])
	var source := FileAccess.get_file_as_string("res://boats/physics.js")
	if source.is_empty():
		error = "boats/physics.js is missing: run native/headset/tools/boats.py"
		return
	if not js.run(source, "physics.js"):
		error = js.take_last_error()
		return
	var list = ask("ids")
	if list is Array: ids = list

## Sim.<what>(...args).
func ask(what: String, args: Array = []) -> Variant:
	var out: Variant = js.call_js("Sim", what, args)
	var e := js.take_last_error()
	if not e.is_empty():
		error = e
		push_error("Sim.%s: %s" % [what, e])
	return out

func can_sail(id: String) -> bool:
	return ids.has(id)

## Move on by dt seconds. wheel: -1..1 to steer by hand, or null for the pilot.
func step(dt: float, wheel: Variant) -> PackedFloat64Array:
	var t0 := Time.get_ticks_usec()
	var v: Variant = ask("step", [dt, wheel])
	step_ms = (Time.get_ticks_usec() - t0) / 1000.0
	return v if v is PackedFloat64Array and v.size() >= COUNT else PackedFloat64Array()

## Keep the page's settings, if they have changed.
func keep() -> void:
	var text: Variant = js.call_js("Host", "save", [])
	if text is String and not text.is_empty():
		var f := FileAccess.open(SAVED, FileAccess.WRITE)
		if f: f.store_string(text)

## Run one of the Vision Pro app's checks of the bundle (tools/check.js, menu.check.js) in this engine. Returns what it printed last, or the error.
func check(path: String) -> String:
	var source := FileAccess.get_file_as_string(path)
	if source.is_empty(): return "error: no " + path
	js.run("globalThis.__said = ''; { const p = print; globalThis.print = (...a) => { __said = a.join(' '); p(...a); }; }", "check-prelude.js")
	if not js.run(source, path.get_file()): return "error: " + js.take_last_error()
	js.run("globalThis.Check = { said: () => __said };", "check-end.js")
	return str(js.call_js("Check", "said", []))
