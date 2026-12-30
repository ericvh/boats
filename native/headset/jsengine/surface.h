// A boat's surfaces, for what the app asks of her shape: the water to keep out of her, and the floor under a place to stand.
#pragma once
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/variant/packed_float32_array.hpp>
#include <godot_cpp/variant/packed_vector3_array.hpp>
#include <godot_cpp/variant/packed_int32_array.hpp>
#include <godot_cpp/variant/transform3d.hpp>
#include <godot_cpp/variant/aabb.hpp>
#include <vector>

namespace godot {

class BoatSurface : public RefCounted {
    GDCLASS(BoatSurface, RefCounted)

    std::vector<Vector3> solid, clear;        // triangles, three points each, in the boat's space; clear: glass

protected:
    static void _bind_methods();

public:
    /// Triangles (three points each, as Mesh.get_faces gives them), moved by `to_boat`. see_through: glass, which is no floor of the hull's.
    void add(const PackedVector3Array &faces, const Transform3D &to_boat, bool see_through);
    /// The same, from a mesh surface's own points and the indices of its triangles (none: every three points are one).
    void add_indexed(const PackedVector3Array &points, const PackedInt32Array &indices, const Transform3D &to_boat, bool see_through);
    AABB bounds() const;
    /// Her lowest solid surface over each cell of a grid on her plan (x across from `corner.x`, -z along from `corner.y`), or 4 where
    /// there is nothing overhead: water above it is inside her (src/sail/sea.js hullMap).
    PackedFloat32Array lowest(const Vector2 &corner, float cell, int nx, int ny) const;
    /// The height of the first surface straight down from `from`, no more than `depth` below it; NAN if there is none.
    float below(const Vector3 &from, float depth) const;
};

} // namespace godot
