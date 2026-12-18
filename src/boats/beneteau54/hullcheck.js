// Development check, not loaded by the walkthrough: does anything poke out through the hull skin?
// In the browser console on index.html?boat=beneteau54 (or beneteau60):
//   const { hullCheck } = await import('/src/boats/beneteau54/hullcheck.js'); await hullCheck(app)
// Every vertex of the built boat between the transom and the bow, above the keel line and below the
// sheer, must lie inside the hull's half-breadth at its height, hb(s, y). The swim platform, garage
// and tender (aft of s = 0.3) and the stem fittings are left out. Returns the count of vertices
// outside by more than `tol` metres, the worst overshoot, and a few examples per mesh.

export async function hullCheck(app, { tol = 0.003, show = 4 } = {}) {
  const { L } = await import(`../${app.boat.id}/lines.js`);
  const out = {};
  let n = 0, worst = 0;
  app.boat.group.updateMatrixWorld(true);
  app.boat.group.traverse((m) => {
    if (!m.isMesh || m.name === 'nav') return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i), y = p.getY(i), s = -p.getZ(i);
      if (s < 0.3 || s > L.hull - 0.3 || y <= L.keel(s) + 0.02 || y >= L.sheer(s) - 0.02) continue;
      const d = Math.abs(t) - L.hb(s, y);
      if (d <= tol) continue;
      n++; worst = Math.max(worst, d);
      const k = m.name || m.material?.name || 'mesh';
      (out[k] ||= []).length < show && out[k].push([t, y, s, d].map((x) => +x.toFixed(3)));
    }
  });
  return { n, worst: +worst.toFixed(3), out };
}
