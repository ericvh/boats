// One of the people aboard: a body from people/lib (the Avatar workshop's library), and what sailors wear over it.
import * as THREE from 'three';
import { Avatar, cleanLook } from '../people/lib/avatar.js';
import { Fine } from '../people/lib/fine.js';
import { HAIR, cleanKit } from './crew-list.js';
import { swimwear } from './swim.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), M = THREE.MathUtils, TAU = Math.PI * 2;
/** Adds to a material the place each bit of it has on the body at rest, and what is drawn or left out by that place. */
function tailor(m, kind, head, body, uniforms) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest, vRestN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRest = position; vRestN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest, vRestN;${head}`).replace('#include <color_fragment>', `#include <color_fragment>${body}`);
  };
  m.customProgramCacheKey = () => `${key}-${kind}`; m.needsUpdate = true;
}
const OPEN = 'float ax = abs( vRest.x ); if ( ax > arm.x + max( 0.0, arm.y - 0.1 - vRest.y ) * 0.6 || ( vRest.y > arm.y && ax > arm.x - 0.028 ) || length( vec2( ax - arm.x - 0.045, vRest.y - arm.y + 0.02 ) ) < 0.09 || ( vRestN.z > 0.0 && length( vec2( vRest.x, vRest.y - arm.y - 0.075 ) ) < 0.098 ) ) discard;';
/** Swim shorts: a stripe down each side, and a drawstring. */
const TRUNKS = `
	if ( abs( vRestN.z ) < 0.22 && abs( vRestN.x ) > 0.5 && abs( vRest.x ) > seat.x ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.75 ), 0.85 );
	if ( vRestN.z > 0.0 && vRest.y < hem.y && vRest.y > hem.y - 0.085 && abs( abs( vRest.x ) - 0.004 - ( hem.y - vRest.y ) * 0.12 ) < 0.0022 ) diffuseColor.rgb = vec3( 0.75 );`;
const CLOTH = ['\nuniform vec4 arm; uniform vec2 hem;', `\n\tif ( vRest.y < hem.x || vRest.y > hem.y ) discard;\n\tif ( arm.w > 0.0 ) { ${OPEN} }`];
/** A buoyancy aid: the shirt's own shape, a little larger, cut at the armholes and waist, with webbing round it and a zip. */
const VEST = ['\nuniform vec4 arm; uniform vec3 web;', `\n\t{ ${OPEN} } if ( vRest.y < web.x || vRest.y > arm.y + 0.075 ) discard;
	{ float strap = min( abs( vRest.y - web.y ), abs( vRest.y - web.z ) ); if ( strap < 0.014 ) diffuseColor.rgb = vec3( 0.02 ); if ( vRestN.z > 0.0 && abs( vRest.x ) < 0.006 ) diffuseColor.rgb = vec3( 0.015 );
	if ( strap < 0.018 && vRestN.z > 0.0 && abs( vRest.x ) < 0.026 ) diffuseColor.rgb = vec3( 0.05 ); float seam = min( abs( vRest.y - web.x - 0.012 ), abs( abs( vRest.x ) - 0.092 ) ); diffuseColor.rgb *= 0.72 + 0.28 * smoothstep( 0.0, 0.005, seam ); }`];
const SKIN = ['\nuniform vec4 arm; uniform vec3 brim; uniform vec2 thigh;', `
	if ( vRest.y > thigh.x && vRest.y < thigh.y ) discard;
	if ( vRest.y > brim.x + ( vRest.z - brim.y ) * brim.z ) discard;
	if ( arm.w > 1.5 && vRest.y > arm.y - 0.42 && vRest.y < arm.y + ( abs( vRest.x ) > 0.1 ? 0.16 : 0.06 ) && abs( vRest.x ) < arm.x + 0.02 && ( abs( vRest.x ) > 0.078 || vRest.y < arm.y - 0.012 ) ) discard;
	if ( arm.w == 1.0 && vRest.y > arm.y - 0.42 && abs( vRest.x ) < arm.x - 0.014 && length( vec2( abs( vRest.x ) - arm.x - 0.045, vRest.y - arm.y + 0.02 ) ) > 0.096 && ( vRestN.z < 0.0 ? vRest.y < arm.y + 0.02 : length( vec2( vRest.x, vRest.y - arm.y - 0.075 ) ) > 0.103 && vRest.y < arm.y + 0.05 ) ) discard;`];

/** A sheet from rows of points. */
function sheet(rows, closed) {
  const n = rows[0].length, g = new THREE.BufferGeometry(), I = [], uv = [];
  rows.forEach((r, i) => r.forEach((_, j) => { uv.push(j / (n - 1), i / (rows.length - 1)); if (i && j) { const a = (i - 1) * n + j - 1, b = a + 1, c = i * n + j - 1, d = c + 1; I.push(a, c, b, b, c, d); } }));
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat().flatMap((p) => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  if (closed) { const N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const a = i * n, b = a + n - 1, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
const arc = (from, to, n, f) => Array.from({ length: n }, (_, i) => f(from + ((to - from) * i) / (n - 1)));

export class Person {
  /** who: { look, wear } (crew-list.js); heavier: their weight against what the look comes to; shadow: whether they throw one. */
  constructor(pkg, who, { heavier = 1, shadow = true } = {}) {
    Object.assign(this, { who, heavier, shadow, own: [], over: [], root: new THREE.Group(), av: new Avatar(pkg, { light: true }) }); this.av.human.textureSize = '1k'; this.av.human.anisotropy = 4; this.root.add(this.av.group); this.root.name = 'person';
  }
  async build() {
    const av = this.av, w = (this.wear = cleanKit(this.who.wear, this.who.look?.sex)), L = cleanLook({ ...this.who.look, shoes: w.shoes, outfit: w.legs !== 'jeans' ? 'female_casualsuit02' : '' }), f = L.sex === 'f' ? 'f' : 'm';      // the outfit's name only says whether the shins are bare
    if (!Object.hasOwn(HAIR[f], L.hair) && !av.pkg.manifest.proxies.some((p) => p.kind === 'hair' && p.id === L.hair)) L.hair = Object.keys(HAIR[f])[0]; if (w.hat !== 'none' && /^(afro01|buzz)$/.test(L.hair)) L.volume = 80;
    const swim = /^(bikini|swimsuit|bare)$/.test(w.top), legs = { shorts: swim ? 'shorts_m' : `shorts_${f}`, trunks: 'shorts_m', jeans: `jeans_${f}` }[w.legs];      // a life jacket over swimwear is cut from a shirt that is not shown
    av.garments = [swim ? w.vest && `tank_${f}` : { tee: `tee_${f}`, tank: `tank_${f}`, long: 'long', jacket: 'jacket' }[w.top], legs, w.shoes !== 'bare' && w.shoes].filter(Boolean); av.human.over = new Set([swim && `tank_${f}`, swim && legs !== `jeans_${f}` && legs, w.legs === 'trunks' && legs]); if (this.heavier !== 1) av.mass = av.buildFor(L, av.kgFor(L) * this.heavier);
    this.look = L; await av.wear(L); if (!av.garments.every((id) => av.human.proxies.has(`clothes:${id}`)) || !av.human.skinMat.map) throw new Error('part of a person did not load');
    av.mood('smiling', 0.25); av.human.proxies.get('eyes').mesh.material.color.set('#b5b1ad'); this._measure(); this._dress(); this._hat(); if (w.glasses) this._glasses();
    this.tips = []; av.group.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = this.shadow && !/tips$|^eye/.test(o.name) && o.renderOrder !== 1; o.receiveShadow = this.shadow; if (/tips$|eyebrows/.test(o.name) || o.renderOrder === 1) this.tips.push(o); });
    this.k = av.group.scale.y; this.P = av.poser; return this;
  }
  /** Sizes of the head with the body at rest. */
  _measure() {
    const h = this.av.human, P = h.positions, e = h.proxies.get('eyes').mesh.geometry.getAttribute('position'), eye = V(0, 0, 0); let n = 0, top = 0;
    for (let i = 0; i < e.count; i++) if (e.getX(i) > 0) { eye.x += e.getX(i); eye.y += e.getY(i); eye.z = Math.max(eye.z, e.getZ(i)); n++; } eye.x /= n; eye.y /= n;
    const b = { x: 0, z0: 9, z1: -9 }; for (let i = 0; i < 13380 * 3; i += 3) { top = Math.max(top, P[i + 1]); if (Math.abs(P[i + 1] - eye.y - 0.062) < 0.012) { b.x = Math.max(b.x, Math.abs(P[i])); b.z0 = Math.min(b.z0, P[i + 2]); b.z1 = Math.max(b.z1, P[i + 2]); } }
    this.m = { eye, top, brow: b, arm: h.joint('LeftArm'), knee: h.joint('LeftLeg') };
  }
  _dress() {
    const { m, wear: w } = this, h = this.av.human, armAt = (k) => ({ value: new THREE.Vector4(m.arm.x, m.arm.y, 0, k) });
    const swim = /^(bikini|swimsuit|bare)$/.test(w.top), man = this.look.sex === 'm', short = M.lerp(m.knee.y, h.joint('LeftUpLeg').y, 0.42), hip = h.joint('LeftUpLeg'), loose = w.legs === 'trunks' || (swim && !man && w.legs === 'shorts'); let waist = 9; if (!swim) for (const p of h.proxies.values()) if (p.meta.cloth === 'top') { const Y = p.mesh.geometry.getAttribute('position'); for (let i = 0; i < Y.count; i++) waist = Math.min(waist, Y.getY(i) + 0.045); }       // the trousers end just above the shirt's hem
    for (const p of [...h.proxies.values()]) {
      const c = p.meta.cloth; if (!c) continue; const swimming = w.legs === 'trunks' && c !== 'top', cut = loose && c !== 'top'; tailor(p.mesh.material, swimming ? 'trunks' : 'cut', swimming ? CLOTH[0] + '\nuniform vec2 seat;' : CLOTH[0], swimming ? CLOTH[1] + TRUNKS : CLOTH[1], { seat: { value: new THREE.Vector2(hip.x + 0.04, 0) }, arm: armAt(c === 'top' && w.top === 'tank' ? 1 : 0), hem: { value: new THREE.Vector2(cut ? short : p.meta.id === 'shorts_m' ? m.knee.y + 0.045 : -9, c === 'top' ? 9 : waist) } });
      if (c === 'top' && w.vest) {
        const g = p.mesh.geometry.clone(), P = g.getAttribute('position'), N = g.getAttribute('normal'), out = w.top === 'jacket' ? 0.014 : 0.022; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * out, P.getY(i) + N.getY(i) * out, P.getZ(i) + N.getZ(i) * out);
        const mat = new THREE.MeshStandardMaterial({ color: w.vestColor, roughness: 0.85, side: THREE.DoubleSide }), v = new THREE.SkinnedMesh(g, mat); tailor(mat, 'vest', ...VEST, { arm: armAt(1), web: { value: V(m.arm.y - 0.36, m.arm.y - 0.14, m.arm.y - 0.27) } });
        v.name = 'vest'; v.bind(h.skeleton, p.mesh.bindMatrix); p.mesh.parent.add(v); this.own.push(g, mat); this.over.push({ mesh: v, coarse: g });
      }
      if (c === 'top' && swim) p.mesh.visible = false;
    }
    const under = loose ? [short + 0.002, hip.y + 0.03] : [9, 9], top = /^(bikini|swimsuit)$/.test(w.top) ? w.top : null, low = w.legs === 'swim' || top === 'swimsuit'; if (top || low) { const s = swimwear(h, { top, low, man, topColor: this.look.top || '#22304a', lowColor: this.look.bottom || '#22304a', arm: m.arm, under }); h.body.parent.add(s); this.own.push(s.geometry, s.material); this.over.push({ mesh: s, coarse: s.geometry }); }
    const capped = w.hat !== 'none', y = m.eye.y + (w.hat === 'sun' ? 0.057 : 0.052), brim = (up) => ({ value: capped ? V(y + up, m.brow.z1, 0.3) : V(9, 0, 0) });
    tailor(h.skinMat, 'under', ...SKIN, { arm: armAt(w.top === 'tank' ? 1 : swim || w.top === 'jacket' ? 0 : 2), thigh: { value: new THREE.Vector2(...under) }, brim: brim(w.hat === 'sun' ? 0.016 : 0.012) });      // nor the crown of the head, which could come through the hat
    if (capped) { const hair = h.proxies.get('hair'); if (hair) for (const q of [hair.mesh, hair.soft]) if (q) tailor(q.material, 'capped', '\nuniform vec3 brim;', '\n\tif ( vRest.y > brim.x + ( vRest.z - brim.y ) * brim.z ) discard;', { brim: brim(0) }); }
  }
  _anchor(bone) { const h = this.av.human, k = h.bones.findIndex((b) => b.name.replace(/^mixamorig:?/, '') === bone), g = new THREE.Group(); h.restWorld[k].clone().invert().decompose(g.position, g.quaternion, g.scale); h.bones[k].add(g); return g; }
  _fabric(color, o) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide, ...o }); this.own.push(m); return m; }
  _hang(to, geo, mat) { const m = new THREE.Mesh(geo, mat); to.add(m); this.own.push(geo); return m; }
  _hat() {
    const { hat, hatColor } = this.wear; if (hat === 'none') return; const { eye, top, brow } = this.m, zc = (brow.z0 + brow.z1) / 2, zr = (brow.z1 - brow.z0) / 2, g = this._anchor('Head'), cloth = this._fabric(hatColor);
    const y0 = eye.y + (hat === 'sun' ? 0.054 : 0.044), rx = brow.x + 0.009, rz = zr + 0.011, high = top - y0 + 0.02, tilt = (p) => p.add(V(0, (p.z - zc - zr) * 0.27, 0)), at = (a, r, y) => tilt(V(Math.sin(a) * (rx + r), y0 + y, zc + Math.cos(a) * (rz + r)));
    const dome = []; for (let i = 0; i <= 12; i++) { const a = ((i / 12) * Math.PI) / 2, k = Math.cos(a) ** 0.55, y = Math.sin(a) ** 1.15; dome.push(arc(0, TAU, 33, (q) => tilt(V(Math.sin(q) * rx * k, y0 + y * high, zc + Math.cos(q) * rz * k)))); } this._hang(g, sheet(dome.reverse(), true), cloth);
    if (hat === 'beanie') this._hang(g, sheet([[-0.006, 0.0005], [-0.004, 0.0045], [0.012, 0.0062], [0.03, 0.0058], [0.036, 0.003], [0.036, -0.002]].map(([y, r]) => arc(0, TAU, 33, (a) => at(a, r, y))).reverse(), true), cloth);
    if (hat === 'sun') this._hang(g, sheet([at, at].flatMap((_, k) => arc(0, 1, 6, (t) => arc(0, TAU, 41, (a) => at(a, (k ? 1 - t : t) * 0.075, 0.004 - 0.022 * (k ? 1 - t : t) ** 1.6 - k * 0.003 + 0.004 * Math.sin(a * 3) * t)))), true), cloth);
    if (hat === 'cap') { const peak = (k) => arc(0, 1, 7, (t) => arc(-1.02, 1.02, 21, (a) => { const f = Math.cos(a * 1.5) ** 0.6 || 0, out = 0.072 * t * f; return at(a, -0.001, 0.002).add(V(Math.sin(a) * out * 0.35, -0.016 * t * t * f - 0.010 * t * a * a - k * 0.003, out)); })); this._hang(g, sheet(peak(0)), cloth); this._hang(g, sheet(peak(1)), cloth); const b = this._hang(g, new THREE.SphereGeometry(0.0055, 8, 6), cloth); b.position.copy(tilt(V(0, y0 + high, zc))); }
  }
  _glasses() {
    const { eye, brow } = this.m, zc = (brow.z0 + brow.z1) / 2, g = this._anchor('Head'), frame = this._fabric('#111114', { roughness: 0.3 }), lens = this._fabric('#0b0d10', { roughness: 0.08, metalness: 0.4 }), z = eye.z + 0.013, r = 0.0225;
    for (const s of [-1, 1]) {
      for (const [geo, mat] of [[new THREE.TorusGeometry(r, 0.0017, 6, 24), frame], [new THREE.CircleGeometry(r, 24), lens]]) { const o = this._hang(g, geo, mat); o.position.set(s * (eye.x + 0.001), eye.y - 0.002, z); o.scale.set(1.12, 0.86, 1); o.rotation.y = s * 0.16; }
      const from = V(s * (eye.x + r * 1.08), eye.y + 0.004, z - 0.004), to = V(s * (brow.x + 0.004), eye.y + 0.006, zc - 0.005), arm = this._hang(g, new THREE.BoxGeometry(0.0022, 0.0045, from.distanceTo(to)), frame); arm.position.copy(from).lerp(to, 0.5); arm.quaternion.setFromUnitVectors(V(0, 0, 1), to.clone().sub(from).normalize());
    }
    const br = this._hang(g, new THREE.CapsuleGeometry(0.0015, Math.max(0.004, 2 * (eye.x - r)), 3, 6), frame); br.rotation.z = Math.PI / 2; br.position.set(0, eye.y + 0.004, z + 0.001);
  }
  /** Ease from the pose they were in to the one just set, over about half a second. key: what they are doing. */
  blend(key, dt, over = 0.45) {
    const B = this.P.a.bones; if (key !== this.key) { if (this.last) { this.from = this.last.map((q) => q.clone()); this.from0 = this.last0.clone(); this.fade = 1; } this.key = key; }
    if (this.fade > 0) { this.fade = Math.max(0, this.fade - dt / over); const k = M.smoothstep(1 - this.fade, 0, 1); B.forEach((b, i) => b.quaternion.copy(this.from[i].clone().slerp(b.quaternion, k))); B[0].position.lerpVectors(this.from0, B[0].position.clone(), k); }
    this.last ||= B.map((b) => b.quaternion.clone()); B.forEach((b, i) => this.last[i].copy(b.quaternion)); (this.last0 ||= new THREE.Vector3()).copy(B[0].position);
  }
  blink(b) { if (b === this.lid) return; this.lid = b; const h = this.av.human; h.setExpression('eyeBlinkLeft', b); h.setExpression('eyeBlinkRight', b); }
  /** Lashes, brows and the soft ends of hair are too small to see from far off. */
  fine(on) { if (on !== this.detail) { this.detail = on; for (const o of this.tips) o.visible = on; } }
  /**
   * The headset level, for whoever is within a few steps in VR: a rounder body, clothes and hair, pores, threads, lashes and a sharper skin.
   * It takes a moment to make the first time, a piece at a time between frames, and is kept; after that it is only swapped in and out.
   */
  async ready() {
    const h = this.av.human, rest = () => new Promise((r) => { setTimeout(r, 20); }); h.textureSize = '2k'; const skin = await h.texture(`skins/${h.config.skin}`, h.pkg.manifest.textureSizes.skin2k).catch(() => null); if (this.gone) return;
    if (skin) h.skinMat.map = skin; await h.readyFine(rest); if (this.gone) return; const lash = h.proxies.get('eyelashes')?.mesh; if (lash) lash.receiveShadow = this.shadow;
    for (const o of this.over) { await rest(); if (this.gone) return; this.own.push(o.fine = new Fine(o.coarse, o.coarse.index)); } this.made = true;
  }
  /** Swap the headset level in or out; it has to have been made. */
  finest(on) {
    if (!this.made || on === !!this.best) return; this.best = on; this.av.setDetail(on ? -1 : 0).catch((e) => console.warn(`people: ${e?.message}`)); for (const o of this.over) Fine.show(o.mesh, on ? o.fine : null, o.coarse);
    for (const o of this.tips) o.visible = this.detail !== false;
  }
  dispose() { this.gone = true; this.root.removeFromParent(); for (const o of this.own) o.dispose(); this.av.dispose(); }
}
