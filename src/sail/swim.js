// Swimwear: a thin layer made from the body's own shape, so that it fits every build and moves with the skin, cut to a pattern
// drawn on the body at rest. A bikini, a swimsuit, or briefs.
import * as THREE from 'three';

const HEAD = `
varying vec3 vRest; uniform vec3 bust, cut, dyeTop, dyeLow; uniform vec4 loin, mid; uniform float kind;
/** How far inside the briefs (metres, below 0 outside): loin is the crotch's height, half the hips' width, how high the leg is cut, and half the width between the legs. */
float briefs( vec3 p, float front ) {
	float t = clamp( ( abs( p.x ) - loin.w ) / ( loin.y - loin.w ), 0.0, 1.0 ), leg = p.y - loin.x - loin.z * mix( t * t * 0.95, pow( t, 0.8 ), front );
	return min( leg * 0.75, cut.x - p.y - 0.012 * ( 1.0 - t ) * front );
}
/** How far inside the top: bust is the place of the bust, cut.y the height of the band under it, cut.z the top of the shoulder. */
float top( vec3 p, float front, bool whole ) {
	float ax = abs( p.x ), off = ax - bust.x, rise = whole ? mix( 0.03, 0.105, front ) : 0.082;
	float cup = bust.y + rise - ( off < 0.0 ? - off * ( whole ? 0.65 : 1.15 ) : off * ( whole ? 1.05 : 1.1 ) ) - p.y;
	float strap = min( ( whole ? 0.013 : 0.007 ) - abs( off * 0.9 ), min( p.y - cut.y, cut.z - p.y ) );
	if ( whole ) return max( strap, min( cup * 0.75, p.y - cut.x + 0.05 ) );
	float band = 0.0095 - abs( p.y - cut.y );
	return max( max( strap, band ), min( min( cup * 0.65, p.y - cut.y ), ( front - 0.35 ) * 0.05 ) );
}`;
const BODY = `
	{ if ( vRest.y > mid.z && vRest.y < mid.w ) discard; float front = smoothstep( -0.045, 0.045, vRest.z - mix( mid.x, mid.y, smoothstep( loin.x + 0.1, cut.y, vRest.y ) ) ); float low = kind == 1.0 ? -1.0 : briefs( vRest, front ), up = kind == 0.0 ? -1.0 : top( vRest, front, kind == 2.0 );
	if ( kind == 2.0 ) { up = vRest.y < cut.x - 0.04 ? min( low, 1.0 ) : up; low = -1.0; }
	float d = max( low, up ); if ( d < 0.0 ) discard;
	diffuseColor.rgb = ( up > low ? dyeTop : dyeLow ) * ( 1.0 - 0.22 * ( 1.0 - smoothstep( 0.0028, 0.0042, d ) ) ); }`;

/**
 * human: the figure (people/lib/runtime.js), dressed and shaped. what: { top: 'bikini' | 'swimsuit' | null, low: whether there are briefs }.
 * under: heights between which other clothes hide it. man: cut as a man's briefs. Gives a mesh to add beside the body.
 */
export function swimwear(human, { top, low, man, topColor, lowColor, arm, under }) {
  const P = human.positions, map = human.mh, body = human.body.geometry, hip = human.joint('LeftUpLeg'), knee = human.joint('LeftLeg'), at = body.getAttribute('position'), N = body.getAttribute('normal'), n = at.count;
  // the measures of this body
  let crotch = 9, wide = 0; const bust = new THREE.Vector3(0.08, arm.y - 0.13, -9);
  for (let i = 0; i < n; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), ax = Math.abs(x);
    if (ax < 0.006 && y > knee.y && y < crotch) crotch = y;
    if (Math.abs(y - hip.y) < 0.02 && ax < arm.x + 0.09) wide = Math.max(wide, ax);
    if (x > 0.045 && x < arm.x - 0.02 && y < arm.y - 0.06 && y > arm.y - 0.26 && z > bust.z) bust.set(x, y, z);
  }
  // only the part of the body it can be on
  const I = [], full = human.fullIndex, keep = (i) => at.getY(i) > crotch - 0.06 && at.getY(i) < arm.y + 0.12 && Math.abs(at.getX(i)) < arm.x + (at.getY(i) < hip.y + 0.08 ? 0.12 : 0.03);
  for (let i = 0; i < full.length; i += 3) if (keep(full[i]) || keep(full[i + 1]) || keep(full[i + 2])) I.push(full[i], full[i + 1], full[i + 2]);
  // cloth lies across hollows and does not follow every detail: hollows are filled a little, by the points around each
  const near = new Map(), join = (a, b) => { let s = near.get(a); if (!s) near.set(a, (s = new Set())); s.add(b); }; for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = map[I[i + k]]; join(a, map[I[i + ((k + 1) % 3)]]); join(a, map[I[i + ((k + 2) % 3)]]); }
  const normal = new Map(); for (let i = 0; i < n; i++) if (near.has(map[i])) normal.set(map[i], [N.getX(i), N.getY(i), N.getZ(i)]);
  const Q = Float32Array.from(P), up = new Map();
  for (let pass = 0; pass < 40; pass++) {
    const next = []; for (const [a, s] of near) { const v = normal.get(a); let d = 0; for (const b of s) d += (Q[b * 3] - Q[a * 3]) * v[0] + (Q[b * 3 + 1] - Q[a * 3 + 1]) * v[1] + (Q[b * 3 + 2] - Q[a * 3 + 2]) * v[2]; d /= s.size; next.push([a, Math.min(0.028, Math.max(0, (up.get(a) || 0) + d * 0.6))]); }
    for (const [a, h] of next) { const v = normal.get(a); up.set(a, h); for (let k = 0; k < 3; k++) Q[a * 3 + k] = P[a * 3 + k] + v[k] * h; }
  }
  const pos = new Float32Array(n * 3), rest = new Float32Array(n * 3), used = new Map(), J = []; let c = 0;
  const g = new THREE.BufferGeometry(), sI = body.getAttribute('skinIndex'), sW = body.getAttribute('skinWeight'), bi = [], bw = [], nn = [];
  for (const i of I) { if (!used.has(i)) { used.set(i, c); const m = map[i], v = normal.get(m); for (let k = 0; k < 3; k++) { pos[c * 3 + k] = Q[m * 3 + k] + v[k] * 0.0028; rest[c * 3 + k] = P[m * 3 + k]; } nn.push(...v); for (let k = 0; k < 4; k++) { bi.push(sI.array[i * 4 + k]); bw.push(sW.getComponent(i, k)); } c++; } J.push(used.get(i)); }
  g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, c * 3), 3)); g.setAttribute('rest', new THREE.BufferAttribute(rest.slice(0, c * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(bw, 4)); g.setIndex(J);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), waist = hip.y + (man ? 0.1 : 0.062);
  const u = { bust: { value: bust }, cut: { value: new THREE.Vector3(top === 'swimsuit' ? hip.y + 0.2 : waist, bust.y - (top === 'swimsuit' ? 0.02 : 0.062), arm.y + 0.1) }, loin: { value: new THREE.Vector4(crotch - 0.012, wide, man ? 0.02 : 0.105, man ? 0.08 : 0.036) }, mid: { value: new THREE.Vector4(hip.z, arm.z, ...under) }, kind: { value: top === 'swimsuit' ? 2 : top ? (low ? 3 : 1) : 0 }, dyeTop: { value: new THREE.Color(topColor) }, dyeLow: { value: new THREE.Color(lowColor) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <color_fragment>', `#include <color_fragment>${BODY}`);
  };
  m.customProgramCacheKey = () => 'swimwear';
  const mesh = new THREE.SkinnedMesh(g, m); mesh.name = 'swimwear'; mesh.bind(human.skeleton, human.body.bindMatrix); return mesh;
}
