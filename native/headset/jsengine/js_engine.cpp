#include "js_engine.h"

#include <cmath>
#include <vector>

#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/variant/packed_byte_array.hpp>
#include <godot_cpp/variant/packed_float32_array.hpp>
#include <godot_cpp/variant/packed_float64_array.hpp>
#include <godot_cpp/variant/packed_string_array.hpp>
#include <godot_cpp/variant/utility_functions.hpp>

#include "quickjs.h"

using namespace godot;

namespace {

constexpr int DEEPEST = 32;        // lists in lists: more than this is a loop, not data

String text_of(JSContext *c, JSValueConst v) {
    size_t n = 0;
    const char *s = JS_ToCStringLen(c, &n, v);
    if (!s) return String();
    String out = String::utf8(s, int64_t(n));
    JS_FreeCString(c, s);
    return out;
}

JSValue to_js(JSContext *c, const Variant &v, int depth = 0) {
    if (depth > DEEPEST) return JS_ThrowRangeError(c, "too deep");
    switch (v.get_type()) {
        case Variant::NIL: return JS_NULL;
        case Variant::BOOL: return JS_NewBool(c, bool(v));
        case Variant::INT: return JS_NewInt64(c, int64_t(v));
        case Variant::FLOAT: return JS_NewFloat64(c, double(v));
        case Variant::STRING:
        case Variant::STRING_NAME: {
            CharString s = String(v).utf8();
            return JS_NewStringLen(c, s.get_data(), size_t(s.length()));
        }
        case Variant::PACKED_BYTE_ARRAY: {
            PackedByteArray b = v;
            return JS_NewUint8ArrayCopy(c, b.ptr(), size_t(b.size()));
        }
        case Variant::ARRAY:
        case Variant::PACKED_FLOAT32_ARRAY:
        case Variant::PACKED_FLOAT64_ARRAY:
        case Variant::PACKED_INT32_ARRAY:
        case Variant::PACKED_INT64_ARRAY:
        case Variant::PACKED_STRING_ARRAY: {
            Array a = v;
            JSValue out = JS_NewArray(c);
            for (int64_t i = 0; i < a.size(); i++) JS_SetPropertyUint32(c, out, uint32_t(i), to_js(c, a[i], depth + 1));
            return out;
        }
        case Variant::DICTIONARY: {
            Dictionary d = v;
            Array keys = d.keys();
            JSValue out = JS_NewObject(c);
            for (int64_t i = 0; i < keys.size(); i++) {
                CharString k = String(keys[i]).utf8();
                JS_SetPropertyStr(c, out, k.get_data(), to_js(c, d[keys[i]], depth + 1));
            }
            return out;
        }
        default: return JS_ThrowTypeError(c, "a %s cannot go into JavaScript", Variant::get_type_name(v.get_type()).utf8().get_data());
    }
}

Variant from_js(JSContext *c, JSValueConst v, int depth = 0) {
    if (depth > DEEPEST) return Variant();
    if (JS_IsBool(v)) return JS_ToBool(c, v) != 0;
    if (JS_IsNumber(v)) {
        double d = 0;
        JS_ToFloat64(c, &d, v);
        return d;
    }
    if (JS_IsString(v)) return text_of(c, v);
    if (!JS_IsObject(v) || JS_IsFunction(c, v)) return Variant();

    int kind = JS_GetTypedArrayType(v);
    if (kind >= 0) {
        size_t offset = 0, bytes = 0, each = 0, room = 0;
        JSValue buffer = JS_GetTypedArrayBuffer(c, v, &offset, &bytes, &each);
        if (JS_IsException(buffer)) return Variant();
        const uint8_t *data = JS_GetArrayBuffer(c, &room, buffer);
        Variant out;
        if (kind == JS_TYPED_ARRAY_FLOAT32) {
            PackedFloat32Array a;
            a.resize(int64_t(bytes / 4));
            if (data && bytes) memcpy(a.ptrw(), data + offset, bytes);
            out = a;
        } else if (kind == JS_TYPED_ARRAY_FLOAT64) {
            PackedFloat64Array a;
            a.resize(int64_t(bytes / 8));
            if (data && bytes) memcpy(a.ptrw(), data + offset, bytes);
            out = a;
        } else {
            PackedByteArray a;
            a.resize(int64_t(bytes));
            if (data && bytes) memcpy(a.ptrw(), data + offset, bytes);
            out = a;
        }
        JS_FreeValue(c, buffer);
        return out;
    }

    if (JS_IsArray(v)) {
        int64_t n = 0;
        JS_GetLength(c, v, &n);
        // most lists are of numbers, and one comes back every frame: straight into a packed array, unless something else turns up
        PackedFloat64Array numbers;
        numbers.resize(n);
        double *to = numbers.ptrw();
        int64_t i = 0;
        for (; i < n; i++) {
            JSValue e = JS_GetPropertyUint32(c, v, uint32_t(i));
            bool number = JS_IsNumber(e);
            if (number) JS_ToFloat64(c, &to[i], e);
            JS_FreeValue(c, e);
            if (!number) break;
        }
        if (n > 0 && i == n) return numbers;
        Array out;
        out.resize(n);
        for (i = 0; i < n; i++) {
            JSValue e = JS_GetPropertyUint32(c, v, uint32_t(i));
            out[i] = from_js(c, e, depth + 1);
            JS_FreeValue(c, e);
        }
        return out;
    }

    Dictionary out;
    JSPropertyEnum *names = nullptr;
    uint32_t count = 0;
    if (JS_GetOwnPropertyNames(c, &names, &count, v, JS_GPN_STRING_MASK | JS_GPN_ENUM_ONLY) == 0) {
        for (uint32_t i = 0; i < count; i++) {
            const char *k = JS_AtomToCString(c, names[i].atom);
            JSValue e = JS_GetProperty(c, v, names[i].atom);
            if (k && !JS_IsException(e)) out[String::utf8(k)] = from_js(c, e, depth + 1);
            JS_FreeValue(c, e);
            if (k) JS_FreeCString(c, k);
        }
        JS_FreePropertyEnum(c, names, count);
    }
    return out;
}

JSValue print_js(JSContext *c, JSValueConst, int argc, JSValueConst *argv) {
    String line;
    for (int i = 0; i < argc; i++) line += String(i ? " " : "") + text_of(c, argv[i]);
    UtilityFunctions::print(line);
    return JS_UNDEFINED;
}

} // namespace

JsEngine::JsEngine() {
    runtime = JS_NewRuntime();
    JS_SetMaxStackSize(runtime, 512 * 1024);        // less than any thread it may be called on has
    context = JS_NewContext(runtime);
    JSValue global = JS_GetGlobalObject(context);
    JS_SetPropertyStr(context, global, "print", JS_NewCFunction(context, print_js, "print", 1));
    JS_FreeValue(context, global);
}

JsEngine::~JsEngine() {
    JS_FreeContext(context);
    JS_FreeRuntime(runtime);
}

void JsEngine::take_error(const String &where) {
    JSValue e = JS_GetException(context);
    error = where + String(": ") + text_of(context, e);
    if (JS_IsError(e)) {
        JSValue stack = JS_GetPropertyStr(context, e, "stack");
        if (JS_IsString(stack)) error += String("\n") + text_of(context, stack);
        JS_FreeValue(context, stack);
    }
    JS_FreeValue(context, e);
}

bool JsEngine::run(const String &source, const String &name) {
    JS_UpdateStackTop(runtime);                     // it may be another thread than last time
    CharString s = source.utf8(), n = name.utf8();
    JSValue v = JS_Eval(context, s.get_data(), size_t(s.length()), n.get_data(), JS_EVAL_TYPE_GLOBAL);
    bool ok = !JS_IsException(v);
    if (!ok) take_error(name);
    JS_FreeValue(context, v);
    return ok;
}

Variant JsEngine::call_js(const String &object, const String &function, const Array &args) {
    JS_UpdateStackTop(runtime);
    CharString o = object.utf8(), f = function.utf8();
    JSValue global = JS_GetGlobalObject(context), on = JS_GetPropertyStr(context, global, o.get_data());
    JSValue fn = JS_IsObject(on) ? JS_GetPropertyStr(context, on, f.get_data()) : JS_UNDEFINED;
    Variant out;
    if (!JS_IsFunction(context, fn)) {
        error = object + String(".") + function + String(" is not a function");
    } else {
        std::vector<JSValue> list;
        bool ok = true;
        for (int64_t i = 0; i < args.size(); i++) {
            list.push_back(to_js(context, args[i]));
            ok = ok && !JS_IsException(list.back());
        }
        JSValue v = ok ? JS_Call(context, fn, on, int(list.size()), list.data()) : JS_EXCEPTION;
        if (JS_IsException(v)) take_error(object + String(".") + function);
        else out = from_js(context, v);
        JS_FreeValue(context, v);
        for (JSValue a : list) JS_FreeValue(context, a);
    }
    JS_FreeValue(context, fn);
    JS_FreeValue(context, on);
    JS_FreeValue(context, global);
    // promises (the bundle makes few): run what is ready now
    JSContext *c = nullptr;
    while (JS_ExecutePendingJob(runtime, &c) > 0) {}
    return out;
}

String JsEngine::take_last_error() {
    String e = error;
    error = String();
    return e;
}

void JsEngine::_bind_methods() {
    ClassDB::bind_method(D_METHOD("run", "source", "name"), &JsEngine::run);
    ClassDB::bind_method(D_METHOD("call_js", "object", "function", "args"), &JsEngine::call_js);
    ClassDB::bind_method(D_METHOD("take_last_error"), &JsEngine::take_last_error);
}
