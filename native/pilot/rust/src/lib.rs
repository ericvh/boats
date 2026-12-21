//! Physics pilot, Rust: the same kernels as ../js/kernel.js. Built native (cargo build --release)
//! and as WebAssembly (cargo build --release --target wasm32-unknown-unknown), exporting setup/frame/checksum.
use std::f64::consts::PI;
const TAU: f64 = 2.0 * PI;
const NC: usize = 12;
const NS: usize = 8;
const NP: usize = NC * NS;

struct Rng(u32);
impl Rng { fn next(&mut self) -> f64 { self.0 = self.0.wrapping_mul(1664525).wrapping_add(1013904223); self.0 as f64 / 4294967296.0 } }

pub struct Sea { a: Vec<f64>, cx: Vec<f64>, cz: Vec<f64>, w: Vec<f64>, p: Vec<f64> }
fn make_sea(n: usize, seed: u32) -> Sea {
    let mut r = Rng(seed);
    let mut s = Sea { a: vec![0.0; n], cx: vec![0.0; n], cz: vec![0.0; n], w: vec![0.0; n], p: vec![0.0; n] };
    for i in 0..n {
        let th = (r.next() - 0.5) * 2.0; let wv = 0.4 + r.next() * 1.6; let k = wv * wv / 9.81;
        s.a[i] = 0.6 / (n as f64).sqrt() * (0.5 + r.next()); s.cx[i] = th.cos() * k; s.cz[i] = th.sin() * k; s.w[i] = wv; s.p[i] = r.next() * TAU;
    }
    s
}

pub struct World { cl: [f64; 37], cd: [f64; 37], sea: Sea, m: usize, sail: bool, t: f64, boats: Vec<[f64; 12]>,
    a: Vec<f64>, rhs: [f64; NP], g: [f64; NP], qa: [f64; NP * 3], qb: [f64; NP * 3], cp: [f64; NP * 3], nrm: [f64; NP * 3] }

#[inline(always)]
fn seg(px: f64, py: f64, pz: f64, ax: f64, ay: f64, az: f64, bx: f64, by: f64, bz: f64, o: &mut [f64; 3]) {
    let (r1x, r1y, r1z, r2x, r2y, r2z) = (px - ax, py - ay, pz - az, px - bx, py - by, pz - bz);
    let (cx, cy, cz) = (r1y * r2z - r1z * r2y, r1z * r2x - r1x * r2z, r1x * r2y - r1y * r2x);
    let c2 = cx * cx + cy * cy + cz * cz;
    let r1 = (r1x * r1x + r1y * r1y + r1z * r1z).sqrt(); let r2 = (r2x * r2x + r2y * r2y + r2z * r2z).sqrt();
    if c2 < 1e-10 || r1 < 1e-6 || r2 < 1e-6 { return; }
    let (r0x, r0y, r0z) = (bx - ax, by - ay, bz - az);
    let k = ((r0x * r1x + r0y * r1y + r0z * r1z) / r1 - (r0x * r2x + r0y * r2y + r0z * r2z) / r2) / (4.0 * PI * c2);
    o[0] += k * cx; o[1] += k * cy; o[2] += k * cz;
}

impl World {
    pub fn new(mode: u32, n: usize) -> Box<World> {           // mode 0 base, 1 spectral, 2 vlm
        let mut w = Box::new(World { cl: [0.0; 37], cd: [0.0; 37], sea: make_sea(if mode == 1 { 1024 } else { 12 }, 7), m: if mode == 1 { 64 } else { 8 },
            sail: mode == 2, t: 0.0, boats: Vec::new(), a: vec![0.0; NP * NP], rhs: [0.0; NP], g: [0.0; NP], qa: [0.0; NP * 3], qb: [0.0; NP * 3], cp: [0.0; NP * 3], nrm: [0.0; NP * 3] });
        for k in 0..=36 { let f = k as f64 / 36.0; w.cl[k] = 1.3 * (PI * (f * 1.8).min(1.0)).sin(); w.cd[k] = 0.08 + 1.1 * f * f; }
        for i in 0..n { let mut b = [0.0; 12]; b[0] = (i * 30) as f64; b[2] = 0.3 + i as f64 * 0.01; b[3] = 3.0; w.boats.push(b); }
        w
    }
    fn vlm(&mut self, aws: f64, t: f64) -> f64 {
        let (c, h_) = (3.0, 10.0); let camb = 0.1 * c * (1.0 + 0.05 * t.sin()); let alpha: f64 = 0.2; let (vx, vz) = (aws * alpha.cos(), aws * alpha.sin());
        let z_at = |x: f64| camb * (PI * x / c).sin(); let dz = |x: f64| camb * PI / c * (PI * x / c).cos();
        for s in 0..NS { for q in 0..NC {
            let i = s * NC + q; let x0 = q as f64 * c / NC as f64; let h = c / NC as f64;
            let y0 = s as f64 * h_ / NS as f64; let y1 = (s + 1) as f64 * h_ / NS as f64; let xq = x0 + 0.25 * h; let xc = x0 + 0.75 * h;
            self.qa[i * 3] = xq; self.qa[i * 3 + 1] = y0; self.qa[i * 3 + 2] = z_at(xq); self.qb[i * 3] = xq; self.qb[i * 3 + 1] = y1; self.qb[i * 3 + 2] = z_at(xq);
            self.cp[i * 3] = xc; self.cp[i * 3 + 1] = (y0 + y1) / 2.0; self.cp[i * 3 + 2] = z_at(xc);
            let nx = -dz(xc); let l = (nx * nx + 1.0).sqrt(); self.nrm[i * 3] = nx / l; self.nrm[i * 3 + 1] = 0.0; self.nrm[i * 3 + 2] = 1.0 / l;
        } }
        let far = 1000.0; let a = &mut self.a;
        for j in 0..NP {
            let (px, py, pz) = (self.cp[j * 3], self.cp[j * 3 + 1], self.cp[j * 3 + 2]);
            for i in 0..NP {
                let (ax, ay, az, bx, by, bz) = (self.qa[i * 3], self.qa[i * 3 + 1], self.qa[i * 3 + 2], self.qb[i * 3], self.qb[i * 3 + 1], self.qb[i * 3 + 2]);
                let mut o = [0.0; 3];
                seg(px, py, pz, ax + far, ay, az, ax, ay, az, &mut o); seg(px, py, pz, ax, ay, az, bx, by, bz, &mut o); seg(px, py, pz, bx, by, bz, bx + far, by, bz, &mut o);
                a[j * NP + i] = o[0] * self.nrm[j * 3] + o[1] * self.nrm[j * 3 + 1] + o[2] * self.nrm[j * 3 + 2];
            }
            self.rhs[j] = -(vx * self.nrm[j * 3] + vz * self.nrm[j * 3 + 2]);
        }
        for k in 0..NP {
            let mut m = k; for i in k + 1..NP { if a[i * NP + k].abs() > a[m * NP + k].abs() { m = i; } }
            if m != k { for j in 0..NP { a.swap(k * NP + j, m * NP + j); } self.rhs.swap(k, m); }
            let d = a[k * NP + k];
            for i in k + 1..NP { let f = a[i * NP + k] / d; if f == 0.0 { continue; } for j in k..NP { a[i * NP + j] -= f * a[k * NP + j]; } self.rhs[i] -= f * self.rhs[k]; }
        }
        for k in (0..NP).rev() { let mut s = self.rhs[k]; for j in k + 1..NP { s -= a[k * NP + j] * self.g[j]; } self.g[k] = s / a[k * NP + k]; }
        let mut lift = 0.0; for i in 0..NP { lift += 1.2 * aws * self.g[i] * (h_ / NS as f64); }
        lift
    }
    fn step(&mut self, bi: usize, t: f64, dt: f64) {
        let mut b = self.boats[bi]; let (ch, sh, l) = (b[2].cos(), b[2].sin(), 8.0); let m = self.m;
        let (mut ff, mut mp, mut mr) = (0.0, 0.0, 0.0); let s = &self.sea;
        for j in 0..m {
            let lx = (j as f64 / (m - 1) as f64 - 0.5) * l; let lz = if j % 2 == 1 { 1.2 } else { -1.2 };
            let wx = b[0] + lx * ch - lz * sh; let wz = b[1] + lx * sh + lz * ch;
            let mut eta = 0.0; for i in 0..s.a.len() { eta += s.a[i] * (s.cx[i] * wx + s.cz[i] * wz - s.w[i] * t + s.p[i]).cos(); }
            let d = eta - b[6] - lx * b[7] - lz * b[8]; ff += d; mp += d * lx; mr += d * lz;
        }
        ff /= m as f64; mp /= m as f64; mr /= m as f64;
        let twa = 0.8 - b[2] * 0.1; let awx = 7.0 * twa.cos() + b[3]; let awy = 7.0 * twa.sin(); let aws = awx.hypot(awy); let awa = awy.atan2(awx);
        let fi = (awa.abs() / PI * 36.0).min(35.999); let i0 = fi.floor() as usize; let f = fi - i0 as f64;
        let cl = self.cl[i0] + (self.cl[i0 + 1] - self.cl[i0]) * f; let cd = self.cd[i0] + (self.cd[i0 + 1] - self.cd[i0]) * f; let q = 0.5 * 1.2 * aws * aws * 30.0;
        let mut lift = q * cl; if self.sail { lift = 0.5 * lift + 0.5 * self.vlm(aws, t); }
        let drag = q * cd; let drive = lift * awa.sin() - drag * awa.cos(); let side = lift * awa.cos() + drag * awa.sin();
        let u = b[3]; let du = (drive - 20.0 * u * u - 0.4 * u * u * u * u) / 2000.0; let dv = (side * 0.2 - 400.0 * b[4]) / 2000.0; let dr = (-b[5] * 300.0 + side * 0.001) / 8000.0;
        let ddh = 9.81 * ff * 3.0 - 2.0 * b[9]; let ddp = mp * 0.5 - 1.5 * b[10] - 4.0 * b[7]; let ddr = mr * 0.8 - b[11] - 3.0 * b[8] + side * 1e-5;
        b[3] += du * dt; b[4] += dv * dt; b[5] += dr * dt; b[9] += ddh * dt; b[10] += ddp * dt; b[11] += ddr * dt;
        b[2] += b[5] * dt; b[0] += (b[3] * ch - b[4] * sh) * dt; b[1] += (b[3] * sh + b[4] * ch) * dt;
        b[6] += b[9] * dt; b[7] += b[10] * dt; b[8] += b[11] * dt;
        self.boats[bi] = b;
    }
    pub fn frame(&mut self) { let dt = 1.0 / 60.0; let t = self.t; for i in 0..self.boats.len() { self.step(i, t, dt); } self.t += dt; }
    pub fn checksum(&self) -> f64 { self.boats.iter().map(|b| b.iter().sum::<f64>()).sum() }
}

// ---- WebAssembly exports: one world at a time
static mut WORLD: Option<Box<World>> = None;
#[no_mangle] pub extern "C" fn setup(mode: u32, n: u32) { unsafe { WORLD = Some(World::new(mode, n as usize)); } }
#[no_mangle] pub extern "C" fn frame() { unsafe { if let Some(w) = (*std::ptr::addr_of_mut!(WORLD)).as_mut() { w.frame(); } } }
#[no_mangle] pub extern "C" fn checksum() -> f64 { unsafe { (*std::ptr::addr_of!(WORLD)).as_ref().map_or(0.0, |w| w.checksum()) } }
