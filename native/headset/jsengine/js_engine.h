// The web simulator's physics in a Godot app: a small JavaScript engine (QuickJS), with values passed to and fro as Godot's own.
#pragma once
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/variant/array.hpp>
#include <godot_cpp/variant/dictionary.hpp>

struct JSRuntime;
struct JSContext;

namespace godot {

/// One JavaScript world. run() a script in it, then call() the functions of an object the script leaves in globalThis.
/// Use it from one thread at a time.
class JsEngine : public RefCounted {
    GDCLASS(JsEngine, RefCounted)

    JSRuntime *runtime = nullptr;
    JSContext *context = nullptr;
    String error;
    void take_error(const String &where);

protected:
    static void _bind_methods();

public:
    JsEngine();
    ~JsEngine();

    /// Run a script. False if it threw: see get_error().
    bool run(const String &source, const String &name);
    /// Call globalThis[object][function](...args). A list of numbers comes back as a PackedFloat64Array, a Float32Array as a
    /// PackedFloat32Array, any other list as an Array, an object as a Dictionary, and undefined, null or a throw as null.
    Variant call_js(const String &object, const String &function, const Array &args);
    /// What was thrown since this was last asked, or "".
    String take_last_error();
};

} // namespace godot
