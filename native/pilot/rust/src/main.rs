use std::time::Instant;
fn main() {
    for (mode, name, frames) in [(0u32, "base", 600), (1, "spectral", 60), (2, "vlm", 60)] { for n in [1usize, 10, 20] {
        let mut w = pilot::World::new(mode, n); for _ in 0..10 { w.frame(); }
        let mut w = pilot::World::new(mode, n); let t0 = Instant::now(); for _ in 0..frames { w.frame(); }
        let ms = t0.elapsed().as_secs_f64() * 1000.0 / frames as f64;
        println!("rust {} {} {:.4} {}", name, n, ms, fmt(w.checksum()));
    } }
}
fn fmt(v: f64) -> String { let s = format!("{:.*e}", 11, v); let (m, e) = s.split_once('e').unwrap(); let e: i32 = e.parse().unwrap();
    let digits = (11 - e).max(0) as usize; let x = format!("{:.*}", digits, v); if x.contains('.') { x.trim_end_matches('0').trim_end_matches('.').to_string() } else { let _ = m; x } }
