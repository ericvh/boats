#include "surface.h"

#include <algorithm>
#include <cmath>
#include <godot_cpp/core/class_db.hpp>

using namespace godot;

namespace {
constexpr float DRY = 4.0f;

/// The height of triangle a, b, c over (x, z), if that point is under or over it.
inline bool over(const Vector3 &a, const Vector3 &b, const Vector3 &c, float x, float z, float &y) {
    float d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (std::fabs(d) < 1e-12f) return false;
    float u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d, w = 1 - u - v;
    if (u < -1e-4f || v < -1e-4f || w < -1e-4f) return false;
    y = u * a.y + v * b.y + w * c.y;
    return true;
}
} // namespace

void BoatSurface::add(const PackedVector3Array &faces, const Transform3D &to_boat, bool see_through) {
    std::vector<Vector3> &to = see_through ? clear : solid;
    int64_t n = faces.size() - faces.size() % 3;
    to.reserve(to.size() + size_t(n));
    const Vector3 *p = faces.ptr();
    for (int64_t i = 0; i < n; i++) to.push_back(to_boat.xform(p[i]));
}

void BoatSurface::add_indexed(const PackedVector3Array &points, const PackedInt32Array &indices, const Transform3D &to_boat, bool see_through) {
    if (indices.is_empty()) return add(points, to_boat, see_through);
    std::vector<Vector3> &to = see_through ? clear : solid;
    int64_t n = indices.size() - indices.size() % 3, count = points.size();
    to.reserve(to.size() + size_t(n));
    const Vector3 *p = points.ptr();
    const int32_t *at = indices.ptr();
    for (int64_t i = 0; i < n; i += 3) {
        if (at[i] < 0 || at[i + 1] < 0 || at[i + 2] < 0 || at[i] >= count || at[i + 1] >= count || at[i + 2] >= count) continue;
        for (int k = 0; k < 3; k++) to.push_back(to_boat.xform(p[at[i + k]]));
    }
}

AABB BoatSurface::bounds() const {
    AABB box;
    bool first = true;
    for (const std::vector<Vector3> *list : { &solid, &clear }) {
        for (const Vector3 &p : *list) {
            if (first) { box = AABB(p, Vector3()); first = false; } else box.expand_to(p);
        }
    }
    return box;
}

PackedFloat32Array BoatSurface::lowest(const Vector2 &corner, float cell, int nx, int ny) const {
    PackedFloat32Array out;
    if (nx <= 0 || ny <= 0 || cell <= 0 || int64_t(nx) * ny > 4000000) return out;
    out.resize(int64_t(nx) * ny);
    float *low = out.ptrw();
    std::fill(low, low + int64_t(nx) * ny, DRY);
    for (size_t t = 0; t + 2 < solid.size(); t += 3) {
        const Vector3 &a = solid[t], &b = solid[t + 1], &c = solid[t + 2];
        // a cell's s runs forward, which is -z
        float x0 = std::min({ a.x, b.x, c.x }), x1 = std::max({ a.x, b.x, c.x }), s0 = -std::max({ a.z, b.z, c.z }), s1 = -std::min({ a.z, b.z, c.z });
        int i0 = std::max(0, int(std::floor((x0 - corner.x) / cell))), i1 = std::min(nx - 1, int(std::floor((x1 - corner.x) / cell)));
        int j0 = std::max(0, int(std::floor((s0 - corner.y) / cell))), j1 = std::min(ny - 1, int(std::floor((s1 - corner.y) / cell)));
        for (int j = j0; j <= j1; j++) {
            for (int i = i0; i <= i1; i++) {
                float y, x = corner.x + (i + 0.5f) * cell, s = corner.y + (j + 0.5f) * cell;
                if (over(a, b, c, x, -s, y) && y < low[j * nx + i]) low[j * nx + i] = y;
            }
        }
        // a triangle smaller than a cell may hold no cell's middle: its corners count for the cells they are in
        for (const Vector3 *p : { &a, &b, &c }) {
            int i = int(std::floor((p->x - corner.x) / cell)), j = int(std::floor((-p->z - corner.y) / cell));
            if (i >= 0 && j >= 0 && i < nx && j < ny && p->y < low[j * nx + i]) low[j * nx + i] = p->y;
        }
    }
    return out;
}

float BoatSurface::below(const Vector3 &from, float depth) const {
    float best = NAN;
    for (const std::vector<Vector3> *list : { &solid, &clear }) {
        const std::vector<Vector3> &tri = *list;
        for (size_t t = 0; t + 2 < tri.size(); t += 3) {
            const Vector3 &a = tri[t], &b = tri[t + 1], &c = tri[t + 2];
            if (from.x < std::min({ a.x, b.x, c.x }) || from.x > std::max({ a.x, b.x, c.x }) || from.z < std::min({ a.z, b.z, c.z }) || from.z > std::max({ a.z, b.z, c.z })) continue;
            float y;
            if (over(a, b, c, from.x, from.z, y) && y <= from.y && y >= from.y - depth && !(y <= best)) best = y;
        }
    }
    return best;
}

void BoatSurface::_bind_methods() {
    ClassDB::bind_method(D_METHOD("add", "faces", "to_boat", "see_through"), &BoatSurface::add);
    ClassDB::bind_method(D_METHOD("add_indexed", "points", "indices", "to_boat", "see_through"), &BoatSurface::add_indexed);
    ClassDB::bind_method(D_METHOD("bounds"), &BoatSurface::bounds);
    ClassDB::bind_method(D_METHOD("lowest", "corner", "cell", "nx", "ny"), &BoatSurface::lowest);
    ClassDB::bind_method(D_METHOD("below", "from", "depth"), &BoatSurface::below);
}
