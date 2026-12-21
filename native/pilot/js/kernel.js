// Physics pilot: the same kernels in every language (see ../README.md). Deterministic: same seed, same answer.
//   base:     today's fidelity: a 12-component sea sampled at 8 hull points, table aero, polynomial hull, 3-DOF motion
//   spectral: the same boat on a 1024-component sea sampled at 64 hull points
//   vlm:      base, plus a 12 x 8 vortex-lattice sail solved every step (96 x 96 influence matrix, Gaussian elimination)
'use strict';
const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

function makeSea(n, seed) {
  const r = rng(seed), sea = { n, a: new Float64Array(n), cx: new Float64Array(n), cz: new Float64Array(n), w: new Float64Array(n), p: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    const th = (r() - 0.5) * 2, wv = 0.4 + r() * 1.6, k = wv * wv / 9.81;
    sea.a[i] = 0.6 / Math.sqrt(n) * (0.5 + r()); sea.cx[i] = Math.cos(th) * k; sea.cz[i] = Math.sin(th) * k; sea.w[i] = wv; sea.p[i] = r() * TAU;
  }
  return sea;
}
const CL = new Float64Array(37), CD = new Float64Array(37);
for (let k = 0; k <= 36; k++) { const f = k / 36; CL[k] = 1.3 * Math.sin(Math.PI * Math.min(f * 1.8, 1)); CD[k] = 0.08 + 1.1 * f * f; }

// a boat: x z heading u v r heave pitch roll dheave dpitch droll
function makeBoat(i) { const b = new Float64Array(12); b[0] = i * 30; b[2] = 0.3 + i * 0.01; b[3] = 3; return b; }

// ---- vortex lattice
const NC = 12, NS = 8, NP = NC * NS;
const A = new Float64Array(NP * NP), rhs = new Float64Array(NP), G = new Float64Array(NP);
const qa = new Float64Array(NP * 3), qb = new Float64Array(NP * 3), cp = new Float64Array(NP * 3), nrm = new Float64Array(NP * 3);
const out = new Float64Array(3);
function seg(px, py, pz, ax, ay, az, bx, by, bz, o) {           // induced velocity at P of a unit vortex from A to B
  const r1x = px - ax, r1y = py - ay, r1z = pz - az, r2x = px - bx, r2y = py - by, r2z = pz - bz;
  const cx = r1y * r2z - r1z * r2y, cy = r1z * r2x - r1x * r2z, cz = r1x * r2y - r1y * r2x, c2 = cx * cx + cy * cy + cz * cz;
  const r1 = Math.sqrt(r1x * r1x + r1y * r1y + r1z * r1z), r2 = Math.sqrt(r2x * r2x + r2y * r2y + r2z * r2z);
  if (c2 < 1e-10 || r1 < 1e-6 || r2 < 1e-6) return;
  const r0x = bx - ax, r0y = by - ay, r0z = bz - az;
  const k = ((r0x * r1x + r0y * r1y + r0z * r1z) / r1 - (r0x * r2x + r0y * r2y + r0z * r2z) / r2) / (4 * Math.PI * c2);
  o[0] += k * cx; o[1] += k * cy; o[2] += k * cz;
}
function vlm(aws, t) {
  const c = 3, H = 10, camb = 0.1 * c * (1 + 0.05 * Math.sin(t)), alpha = 0.2, vx = aws * Math.cos(alpha), vz = aws * Math.sin(alpha);
  const zAt = (x) => camb * Math.sin(Math.PI * x / c), dz = (x) => camb * Math.PI / c * Math.cos(Math.PI * x / c);
  for (let s = 0; s < NS; s++) for (let q = 0; q < NC; q++) {
    const i = s * NC + q, x0 = q * c / NC, h = c / NC, y0 = s * H / NS, y1 = (s + 1) * H / NS, xq = x0 + 0.25 * h, xc = x0 + 0.75 * h;
    qa[i * 3] = xq; qa[i * 3 + 1] = y0; qa[i * 3 + 2] = zAt(xq); qb[i * 3] = xq; qb[i * 3 + 1] = y1; qb[i * 3 + 2] = zAt(xq);
    cp[i * 3] = xc; cp[i * 3 + 1] = (y0 + y1) / 2; cp[i * 3 + 2] = zAt(xc);
    const nx = -dz(xc), l = Math.sqrt(nx * nx + 1); nrm[i * 3] = nx / l; nrm[i * 3 + 1] = 0; nrm[i * 3 + 2] = 1 / l;
  }
  const far = 1000;
  for (let j = 0; j < NP; j++) {
    const px = cp[j * 3], py = cp[j * 3 + 1], pz = cp[j * 3 + 2];
    for (let i = 0; i < NP; i++) {
      const ax = qa[i * 3], ay = qa[i * 3 + 1], az = qa[i * 3 + 2], bx = qb[i * 3], by = qb[i * 3 + 1], bz = qb[i * 3 + 2];
      out[0] = out[1] = out[2] = 0;
      seg(px, py, pz, ax + far, ay, az, ax, ay, az, out); seg(px, py, pz, ax, ay, az, bx, by, bz, out); seg(px, py, pz, bx, by, bz, bx + far, by, bz, out);
      A[j * NP + i] = out[0] * nrm[j * 3] + out[1] * nrm[j * 3 + 1] + out[2] * nrm[j * 3 + 2];
    }
    rhs[j] = -(vx * nrm[j * 3] + vz * nrm[j * 3 + 2]);
  }
  for (let k = 0; k < NP; k++) {                                // Gaussian elimination, partial pivoting
    let m = k; for (let i = k + 1; i < NP; i++) if (Math.abs(A[i * NP + k]) > Math.abs(A[m * NP + k])) m = i;
    if (m !== k) { for (let j = 0; j < NP; j++) { const tt = A[k * NP + j]; A[k * NP + j] = A[m * NP + j]; A[m * NP + j] = tt; } const tt = rhs[k]; rhs[k] = rhs[m]; rhs[m] = tt; }
    const d = A[k * NP + k];
    for (let i = k + 1; i < NP; i++) { const f = A[i * NP + k] / d; if (f === 0) continue; for (let j = k; j < NP; j++) A[i * NP + j] -= f * A[k * NP + j]; rhs[i] -= f * rhs[k]; }
  }
  for (let k = NP - 1; k >= 0; k--) { let s = rhs[k]; for (let j = k + 1; j < NP; j++) s -= A[k * NP + j] * G[j]; G[k] = s / A[k * NP + k]; }
  let lift = 0; for (let i = 0; i < NP; i++) lift += 1.2 * aws * G[i] * (H / NS);
  return lift;
}

// ---- one boat, one step
function step(b, sea, M, t, dt, sail) {
  const ch = Math.cos(b[2]), sh = Math.sin(b[2]), L = 8;
  let F = 0, Mp = 0, Mr = 0;
  for (let j = 0; j < M; j++) {
    const lx = (j / (M - 1) - 0.5) * L, lz = j % 2 ? 1.2 : -1.2, wx = b[0] + lx * ch - lz * sh, wz = b[1] + lx * sh + lz * ch;
    let eta = 0; for (let i = 0; i < sea.n; i++) eta += sea.a[i] * Math.cos(sea.cx[i] * wx + sea.cz[i] * wz - sea.w[i] * t + sea.p[i]);
    const d = eta - b[6] - lx * b[7] - lz * b[8]; F += d; Mp += d * lx; Mr += d * lz;
  }
  F /= M; Mp /= M; Mr /= M;
  const twa = 0.8 - b[2] * 0.1, awx = 7 * Math.cos(twa) + b[3], awy = 7 * Math.sin(twa), aws = Math.hypot(awx, awy), awa = Math.atan2(awy, awx);
  const fi = Math.min(Math.abs(awa) / Math.PI * 36, 35.999), i0 = Math.floor(fi), f = fi - i0;
  const cl = CL[i0] + (CL[i0 + 1] - CL[i0]) * f, cd = CD[i0] + (CD[i0 + 1] - CD[i0]) * f, q = 0.5 * 1.2 * aws * aws * 30;
  let lift = q * cl; if (sail) lift = 0.5 * lift + 0.5 * sail(aws, t);
  const drag = q * cd, drive = lift * Math.sin(awa) - drag * Math.cos(awa), side = lift * Math.cos(awa) + drag * Math.sin(awa);
  const u = b[3], du = (drive - 20 * u * u - 0.4 * u * u * u * u) / 2000, dv = (side * 0.2 - 400 * b[4]) / 2000, dr = (-b[5] * 300 + side * 0.001) / 8000;
  const ddh = 9.81 * F * 3 - 2 * b[9], ddp = Mp * 0.5 - 1.5 * b[10] - 4 * b[7], ddr = Mr * 0.8 - b[11] - 3 * b[8] + side * 1e-5;
  b[3] += du * dt; b[4] += dv * dt; b[5] += dr * dt; b[9] += ddh * dt; b[10] += ddp * dt; b[11] += ddr * dt;
  b[2] += b[5] * dt; b[0] += (b[3] * ch - b[4] * sh) * dt; b[1] += (b[3] * sh + b[4] * ch) * dt;
  b[6] += b[9] * dt; b[7] += b[10] * dt; b[8] += b[11] * dt;
}

// ---- the benchmark interface every language has: setup(mode, boats), frame(), checksum()
let boats = [], sea = null, M = 8, sail = null, t = 0;
function setup(mode, n) {
  sea = makeSea(mode === 'spectral' ? 1024 : 12, 7); M = mode === 'spectral' ? 64 : 8; sail = mode === 'vlm' ? vlm : null; t = 0;
  boats = []; for (let i = 0; i < n; i++) boats.push(makeBoat(i));
}
function frame() { const dt = 1 / 60; for (const b of boats) step(b, sea, M, t, dt, sail); t += dt; }
function checksum() { let s = 0; for (const b of boats) for (let k = 0; k < 12; k++) s += b[k]; return s; }
globalThis.Kernel = { setup, frame, checksum };
