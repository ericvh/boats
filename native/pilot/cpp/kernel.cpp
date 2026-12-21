// Physics pilot, C++: the same kernels as ../js/kernel.js, line for line.   clang++ -O3 -std=c++17 kernel.cpp
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <chrono>
#include <vector>
#include <string>
#include <algorithm>
#include <array>

static const double PI = M_PI, TAU = 2 * M_PI;
struct Rng { uint32_t s; double operator()() { s = s * 1664525u + 1013904223u; return s / 4294967296.0; } };
struct Sea { int n; std::vector<double> a, cx, cz, w, p; };
static Sea makeSea(int n, uint32_t seed) {
    Rng r{seed}; Sea sea{n, std::vector<double>(n), std::vector<double>(n), std::vector<double>(n), std::vector<double>(n), std::vector<double>(n)};
    for (int i = 0; i < n; i++) {
        double th = (r() - 0.5) * 2, wv = 0.4 + r() * 1.6, k = wv * wv / 9.81;
        sea.a[i] = 0.6 / std::sqrt((double)n) * (0.5 + r()); sea.cx[i] = std::cos(th) * k; sea.cz[i] = std::sin(th) * k; sea.w[i] = wv; sea.p[i] = r() * TAU;
    }
    return sea;
}
static double CL[37], CD[37];
static const int NC = 12, NS = 8, NP = NC * NS;
static double A[NP * NP], rhs[NP], G[NP], qa[NP * 3], qb[NP * 3], cp[NP * 3], nrm[NP * 3];

static inline void seg(double px, double py, double pz, double ax, double ay, double az, double bx, double by, double bz, double* o) {
    double r1x = px - ax, r1y = py - ay, r1z = pz - az, r2x = px - bx, r2y = py - by, r2z = pz - bz;
    double cx = r1y * r2z - r1z * r2y, cy = r1z * r2x - r1x * r2z, cz = r1x * r2y - r1y * r2x, c2 = cx * cx + cy * cy + cz * cz;
    double r1 = std::sqrt(r1x * r1x + r1y * r1y + r1z * r1z), r2 = std::sqrt(r2x * r2x + r2y * r2y + r2z * r2z);
    if (c2 < 1e-10 || r1 < 1e-6 || r2 < 1e-6) return;
    double r0x = bx - ax, r0y = by - ay, r0z = bz - az;
    double k = ((r0x * r1x + r0y * r1y + r0z * r1z) / r1 - (r0x * r2x + r0y * r2y + r0z * r2z) / r2) / (4 * PI * c2);
    o[0] += k * cx; o[1] += k * cy; o[2] += k * cz;
}
static double vlm(double aws, double t) {
    double c = 3, H = 10, camb = 0.1 * c * (1 + 0.05 * std::sin(t)), alpha = 0.2, vx = aws * std::cos(alpha), vz = aws * std::sin(alpha);
    auto zAt = [&](double x) { return camb * std::sin(PI * x / c); };
    auto dz = [&](double x) { return camb * PI / c * std::cos(PI * x / c); };
    for (int s = 0; s < NS; s++) for (int q = 0; q < NC; q++) {
        int i = s * NC + q; double x0 = q * c / NC, h = c / NC, y0 = s * H / NS, y1 = (s + 1) * H / NS, xq = x0 + 0.25 * h, xc = x0 + 0.75 * h;
        qa[i * 3] = xq; qa[i * 3 + 1] = y0; qa[i * 3 + 2] = zAt(xq); qb[i * 3] = xq; qb[i * 3 + 1] = y1; qb[i * 3 + 2] = zAt(xq);
        cp[i * 3] = xc; cp[i * 3 + 1] = (y0 + y1) / 2; cp[i * 3 + 2] = zAt(xc);
        double nx = -dz(xc), l = std::sqrt(nx * nx + 1); nrm[i * 3] = nx / l; nrm[i * 3 + 1] = 0; nrm[i * 3 + 2] = 1 / l;
    }
    const double far = 1000;
    for (int j = 0; j < NP; j++) {
        double px = cp[j * 3], py = cp[j * 3 + 1], pz = cp[j * 3 + 2];
        for (int i = 0; i < NP; i++) {
            double ax = qa[i * 3], ay = qa[i * 3 + 1], az = qa[i * 3 + 2], bx = qb[i * 3], by = qb[i * 3 + 1], bz = qb[i * 3 + 2], o[3] = {0, 0, 0};
            seg(px, py, pz, ax + far, ay, az, ax, ay, az, o); seg(px, py, pz, ax, ay, az, bx, by, bz, o); seg(px, py, pz, bx, by, bz, bx + far, by, bz, o);
            A[j * NP + i] = o[0] * nrm[j * 3] + o[1] * nrm[j * 3 + 1] + o[2] * nrm[j * 3 + 2];
        }
        rhs[j] = -(vx * nrm[j * 3] + vz * nrm[j * 3 + 2]);
    }
    for (int k = 0; k < NP; k++) {
        int m = k; for (int i = k + 1; i < NP; i++) if (std::fabs(A[i * NP + k]) > std::fabs(A[m * NP + k])) m = i;
        if (m != k) { for (int j = 0; j < NP; j++) std::swap(A[k * NP + j], A[m * NP + j]); std::swap(rhs[k], rhs[m]); }
        double d = A[k * NP + k];
        for (int i = k + 1; i < NP; i++) { double f = A[i * NP + k] / d; if (f == 0) continue; for (int j = k; j < NP; j++) A[i * NP + j] -= f * A[k * NP + j]; rhs[i] -= f * rhs[k]; }
    }
    for (int k = NP - 1; k >= 0; k--) { double s = rhs[k]; for (int j = k + 1; j < NP; j++) s -= A[k * NP + j] * G[j]; G[k] = s / A[k * NP + k]; }
    double lift = 0; for (int i = 0; i < NP; i++) lift += 1.2 * aws * G[i] * (H / NS);
    return lift;
}
using Boat = std::array<double, 12>;
static void step(double* b, const Sea& sea, int M, double t, double dt, bool sail) {
    double ch = std::cos(b[2]), sh = std::sin(b[2]), L = 8, F = 0, Mp = 0, Mr = 0;
    for (int j = 0; j < M; j++) {
        double lx = ((double)j / (M - 1) - 0.5) * L, lz = j % 2 ? 1.2 : -1.2, wx = b[0] + lx * ch - lz * sh, wz = b[1] + lx * sh + lz * ch, eta = 0;
        for (int i = 0; i < sea.n; i++) eta += sea.a[i] * std::cos(sea.cx[i] * wx + sea.cz[i] * wz - sea.w[i] * t + sea.p[i]);
        double d = eta - b[6] - lx * b[7] - lz * b[8]; F += d; Mp += d * lx; Mr += d * lz;
    }
    F /= M; Mp /= M; Mr /= M;
    double twa = 0.8 - b[2] * 0.1, awx = 7 * std::cos(twa) + b[3], awy = 7 * std::sin(twa), aws = std::hypot(awx, awy), awa = std::atan2(awy, awx);
    double fi = std::min(std::fabs(awa) / PI * 36, 35.999); int i0 = (int)std::floor(fi); double f = fi - i0;
    double cl = CL[i0] + (CL[i0 + 1] - CL[i0]) * f, cd = CD[i0] + (CD[i0 + 1] - CD[i0]) * f, q = 0.5 * 1.2 * aws * aws * 30;
    double lift = q * cl; if (sail) lift = 0.5 * lift + 0.5 * vlm(aws, t);
    double drag = q * cd, drive = lift * std::sin(awa) - drag * std::cos(awa), side = lift * std::cos(awa) + drag * std::sin(awa);
    double u = b[3], du = (drive - 20 * u * u - 0.4 * u * u * u * u) / 2000, dv = (side * 0.2 - 400 * b[4]) / 2000, dr = (-b[5] * 300 + side * 0.001) / 8000;
    double ddh = 9.81 * F * 3 - 2 * b[9], ddp = Mp * 0.5 - 1.5 * b[10] - 4 * b[7], ddr = Mr * 0.8 - b[11] - 3 * b[8] + side * 1e-5;
    b[3] += du * dt; b[4] += dv * dt; b[5] += dr * dt; b[9] += ddh * dt; b[10] += ddp * dt; b[11] += ddr * dt;
    b[2] += b[5] * dt; b[0] += (b[3] * ch - b[4] * sh) * dt; b[1] += (b[3] * sh + b[4] * ch) * dt;
    b[6] += b[9] * dt; b[7] += b[10] * dt; b[8] += b[11] * dt;
}
int main() {
    for (int k = 0; k <= 36; k++) { double f = k / 36.0; CL[k] = 1.3 * std::sin(PI * std::min(f * 1.8, 1.0)); CD[k] = 0.08 + 1.1 * f * f; }
    const char* modes[] = {"base", "spectral", "vlm"}; int frames[] = {600, 60, 60};
    for (int mi = 0; mi < 3; mi++) for (int n : {1, 10, 20}) {
        std::string mode = modes[mi]; bool sail = mode == "vlm";
        Sea sea = makeSea(mode == "spectral" ? 1024 : 12, 7); int M = mode == "spectral" ? 64 : 8;
        auto run = [&](int count, std::vector<double>& bs) {
            bs.assign(n * 12, 0); for (int i = 0; i < n; i++) { bs[i * 12] = i * 30; bs[i * 12 + 2] = 0.3 + i * 0.01; bs[i * 12 + 3] = 3; }
            double t = 0; for (int fr = 0; fr < count; fr++) { for (int i = 0; i < n; i++) step(&bs[i * 12], sea, M, t, 1.0 / 60, sail); t += 1.0 / 60; }
        };
        std::vector<double> bs; run(10, bs);
        auto t0 = std::chrono::steady_clock::now(); run(frames[mi], bs);
        double ms = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0).count() / frames[mi];
        double sum = 0; for (double v : bs) sum += v;
        std::printf("c++ %s %d %.4f %.12g\n", modes[mi], n, ms, sum);
    }
}
