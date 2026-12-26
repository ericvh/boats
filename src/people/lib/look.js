// How skin, hair and cloth take the light. Three shaders, each a MeshStandardMaterial with a few lines changed,
// so they work with any lights, shadows, fog and environment a scene already has.
import { CanvasTexture, Color, DoubleSide, MeshStandardMaterial, RepeatWrapping, ShaderChunk, Vector2, Vector3 } from 'three';

const PHYS = ShaderChunk.lights_physical_pars_fragment;
const IRR = 'vec3 irradiance = dotNL * directLight.color;', DIFF = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
/** Light that wraps past the edge of the shadow, a different amount for red, green and blue: what makes skin look like flesh and not plastic. */
const wrapped = (r, g, b) => PHYS.replace(IRR, `${IRR}\n\tvec3 wrapK = vec3( ${r}, ${g}, ${b} ); vec3 soft = clamp( ( dot( geometryNormal, directLight.direction ) + wrapK ) / ( 1.0 + wrapK ), 0.0, 1.0 ); soft = soft * soft * ( 3.0 - 2.0 * soft ) * 0.35 + soft * 0.65;`)
  .replace(DIFF, 'reflectedLight.directDiffuse += soft * directLight.color * BRDF_Lambert( material.diffuseColor );');
const FRAME = `vec3 dp0 = dFdx( - vViewPosition ), dp1 = dFdy( - vViewPosition ); vec2 du0 = dFdx( vMapUv ), du1 = dFdy( vMapUv );
	vec3 c1 = cross( dp1, normal ), c0 = cross( normal, dp0 );`;

let pores;
/** Tiling skin grain: pores and fine creases as a normal map, drawn once in the page. */
function poreMap() {
  if (pores) return pores;
  const N = 256, h = new Float32Array(N * N), rnd = ((s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296))(7);
  const dot = (x, y, r, d) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const q = Math.hypot(i, j) / r; if (q < 1) h[((y + j + N) % N) * N + ((x + i + N) % N)] -= d * (1 - q * q); } };
  for (let i = 0; i < 1500; i++) dot((rnd() * N) | 0, (rnd() * N) | 0, 1.5 + rnd() * 1.8, 0.5 + rnd() * 0.6);
  for (let i = 0; i < 260; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.28; for (let k = 0; k < 16; k++) { dot(x | 0, y | 0, 1.2, 0.18); x += Math.cos(a); y += Math.sin(a); a += (rnd() - 0.5) * 0.7; x = (x + N) % N; y = (y + N) % N; } }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], o = (y * N + x) * 4;
    im.data[o] = 127.5 - dx * 60; im.data[o + 1] = 127.5 - dy * 60; im.data[o + 2] = 128 + h[y * N + x] * 60; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); pores = new CanvasTexture(c); pores.wrapS = pores.wrapT = RepeatWrapping; pores.anisotropy = 4;
  return pores;
}

const canvasMap = (N, M, paint) => { const c = document.createElement('canvas'); c.width = N; c.height = M; const g = c.getContext('2d'), im = g.createImageData(N, M); paint(im.data); g.putImageData(im, 0, 0); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; };
const chance = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
/** A height field that repeats, as a normal map with the height in blue. */
const relief = (N, h, k) => canvasMap(N, N, (D) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, at = (i, j) => h[((j + N) % N) * N + ((i + N) % N)]; D[o] = 127.5 - (at(x + 1, y) - at(x - 1, y)) * k; D[o + 1] = 127.5 - (at(x, y + 1) - at(x, y - 1)) * k; D[o + 2] = 255 * at(x, y); D[o + 3] = 255; } });
let fineSkin, threads, weaves;
/** Skin seen from very near: small pores of uneven size joined by the fine net of creases. */
function fineSkinMap() {
  if (fineSkin) return fineSkin; const N = 512, C = 26, rnd = chance(11), pts = [], h = new Float32Array(N * N); for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) pts.push([(i + 0.15 + rnd() * 0.7) * N / C, (j + 0.15 + rnd() * 0.7) * N / C, rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ci = Math.floor(x * C / N), cj = Math.floor(y * C / N); let a = 1e9, b = 1e9, s = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = pts[((cj + j + C) % C) * C + ((ci + i + C) % C)], dx = Math.abs(x - q[0]), dy = Math.abs(y - q[1]), d = Math.hypot(Math.min(dx, N - dx), Math.min(dy, N - dy)); if (d < a) { b = a; a = d; s = q[2]; } else if (d < b) b = d; }
    const crease = Math.max(0, 1 - (b - a) / 3.2), pore = Math.max(0, 1 - (a / (1.8 + s * 3.4)) ** 2); h[y * N + x] = 0.72 + 0.1 * s - 0.2 * crease * crease - 0.6 * pore * (0.3 + 0.7 * s);
  }
  return (fineSkin = relief(N, h, 190));
}
/** Single hairs side by side: how light each is, and which way it leans. */
function threadMap() {
  if (threads) return threads; const N = 256, M = 128, rnd = chance(5), v = new Float32Array(N * M); for (let x = 0; x < N; x++) { const a = rnd(), p = rnd() * 6.28, q = rnd() * 6.28; for (let y = 0; y < M; y++) v[y * N + x] = Math.min(1, Math.max(0, a * 0.8 + 0.1 + 0.13 * Math.sin(y / M * 6.283 + p) + 0.07 * Math.sin(y / M * 25.13 + q))); }
  return (threads = canvasMap(N, M, (D) => { for (let i = 0; i < N * M; i++) { const y = (i / N) | 0, x = i % N; D[i * 4] = v[i] * 255; D[i * 4 + 1] = 127.5 + (v[y * N + (x + 1) % N] - v[y * N + (x + N - 1) % N]) * 110; D[i * 4 + 2] = 0; D[i * 4 + 3] = 255; } }));
}
/** Cloth from very near: jersey knit, twill (denim, suiting) and canvas. Eight threads to a tile. */
function weaveMaps() {
  if (weaves) return weaves; const N = 128, T = 8, make = (f, k) => { const h = new Float32Array(N * N), rnd = chance(3), fluff = Array.from({ length: T * T }, () => 0.88 + rnd() * 0.12); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = Math.min(1, Math.max(0, f(x / N * T, y / N * T) * fluff[Math.floor(y / N * T) * T + Math.floor(x / N * T)])); return relief(N, h, k); }, up = (t) => Math.sqrt(Math.max(0, 1 - (2 * (t - Math.floor(t)) - 1) ** 2));
  weaves = { knit: make((x, y) => { const s = x - Math.floor(x), side = s < 0.5 ? s * 2 : (1 - s) * 2; return up(s * 2) * 0.55 * up(y + side * 0.75) + 0.45 * up(y + side * 0.75) * up(s * 2); }, 120), twill: make((x, y) => 0.25 + 0.75 * up((x + y) / 2) * (0.75 + 0.25 * up(x * 2)), 110), canvas: make((x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? up(x) * (0.6 + 0.4 * up(y)) : up(y) * (0.6 + 0.4 * up(x))), 110) }; return weaves;
}
/** Switch a material's very-near look on or off. */
export function fineLook(m, on) { if (!m.userData.near || !!m.defines?.FINE === on) return; if (on) { m.userData.near(); (m.defines ??= {}).FINE = 1; } else delete m.defines.FINE; m.needsUpdate = true; }

/** Skin. uniforms: lip colour and amount, hair colour on the scalp, stubble. masks: R lips, G beard, B scalp. */
export function skinMaterial(masks) {
  const m = new MeshStandardMaterial({ roughness: 0.56, metalness: 0 });
  const u = m.userData.u = { masks: { value: masks }, pores: { value: poreMap() }, lip: { value: new Color('#a8433f') }, lipK: { value: 0 }, fur: { value: new Color('#2a1d14') }, stubble: { value: 0 }, scalp: { value: 0 }, grain: { value: 0.35 }, warm: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D masks, pores; uniform vec3 lip, fur; uniform float lipK, stubble, scalp, grain;\n#ifdef FINE\nuniform sampler2D pores2;\n#endif')
      .replace('#include <lights_physical_pars_fragment>', wrapped('0.38', '0.15', '0.09'))
      .replace('#include <map_fragment>', `#include <map_fragment>
	vec3 zone = texture2D( masks, vMapUv ).rgb; vec4 gr = texture2D( pores, vMapUv * 15.0 ); float speck = texture2D( pores, vMapUv * 7.3 ).b;
	float lum = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, lip * ( 0.45 + lum * 1.3 ), zone.r * lipK );
	diffuseColor.rgb = mix( diffuseColor.rgb, fur, clamp( zone.g * stubble + zone.b * scalp, 0.0, 0.94 ) * ( 0.72 + 0.5 * ( 0.5 - speck ) * 2.0 ) );
	#ifdef FINE
	vec4 near = texture2D( pores2, vMapUv * 34.0 ); float blot = texture2D( pores, vMapUv * 1.9 ).b - 0.5, rough = smoothstep( 0.25, 0.62, texture2D( pores, vMapUv * 3.1 + 0.37 ).b ) * 0.8 + 0.3;
	diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.86, 0.80, 0.77 ), vec3( 1.04 ), smoothstep( 0.1, 0.85, near.b ) ), rough * 0.6 ) * ( vec3( 1.0 ) + blot * vec3( 0.06, -0.12, -0.10 ) );
	#endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	roughnessFactor = mix( roughnessFactor + ( 0.5 - gr.b ) * 0.12, 0.36, zone.r * 0.8 );
	#ifdef FINE
	roughnessFactor = clamp( roughnessFactor - 0.07 + ( 0.62 - near.b ) * 0.35, 0.2, 1.0 ); roughnessFactor = mix( roughnessFactor, 0.95, clamp( zone.g * stubble + zone.b * scalp, 0.0, 1.0 ) );
	#endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{ ${FRAME} vec3 T = c1 * du0.x + c0 * du1.x, B = c1 * du0.y + c0 * du1.y; float k = max( dot( T, T ), dot( B, B ) ); float inv = k == 0.0 ? 0.0 : inversesqrt( k );
	vec2 g = ( gr.xy * 2.0 - 1.0 ) * grain * ( 1.0 - zone.r * 0.5 ); normal = normalize( normal + ( T * g.x + B * g.y ) * inv * faceDirection );
	#ifdef FINE
	g = ( near.xy * 2.0 - 1.0 ) * rough * 0.24 - g * 0.6; normal = normalize( normal + ( T * g.x + B * g.y ) * inv * faceDirection );
	#endif
	}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	#ifdef FINE
	{ float rim = 1.0 - saturate( dot( normalize( vNormal ), geometryViewDir ) ); reflectedLight.directDiffuse *= 1.0 + 0.3 * pow( rim, 4.0 ); reflectedLight.indirectDiffuse *= 1.0 + 0.4 * pow( rim, 4.0 ); }   // the down on a cheek catches the light at its edge
	#endif`);
  };
  Object.assign(u, { pores2: { value: null } }); m.userData.near = () => { u.pores2.value = fineSkinMap(); };
  m.customProgramCacheKey = () => 'avatar-skin';
  return m;
}

/** Lighter meshes are looser, so skin can come through what covers it. This draws a material as if it were a little nearer (metres), without moving it. */
function lifted(m) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey, lift = m.userData.lift = { value: 0 };
  m.onBeforeCompile = (s, r) => { first?.call(m, s, r); s.uniforms.lift = lift; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float lift;').replace('#include <project_vertex>', '#include <project_vertex>\n\tif ( lift > 0.0 ) { vec4 q = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, lift, 0.0 ) ); gl_Position.z = q.z * gl_Position.w / q.w; }'); };
  m.customProgramCacheKey = () => `${key.call(m)}-lift`; return m;
}

/** Hair on cards. Two highlights that run across the strands (Kajiya and Kay), darker at the roots, soft at the tips. */
export function hairMaterial(map, normalMap, tips) {
  const m = new MeshStandardMaterial({ map, normalMap, metalness: 0, roughness: 0.62, side: DoubleSide });
  if (normalMap) m.normalScale = new Vector2(0.5, 0.5);
  if (tips) { m.alphaTest = 0.04; m.transparent = true; m.depthWrite = false; } else { m.alphaTest = 0.5; m.alphaToCoverage = true; }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 strand; varying vec3 vStrand;')
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n\tvStrand = normalMatrix * mat3( skinMatrix ) * strand;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStrand; vec3 strand; float vary = 0.5;\n#ifdef FINE\nuniform sampler2D threads;\n#endif')
      .replace('#include <lights_physical_pars_fragment>', wrapped('0.45', '0.42', '0.40').replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX\([^;]*;/, `
	vec3 Hh = normalize( directLight.direction + geometryViewDir ), t1 = normalize( strand + geometryNormal * ( ( vary - 0.5 ) * 0.55 - 0.08 ) ), t2 = normalize( strand + geometryNormal * ( ( vary - 0.5 ) * 0.55 + 0.14 ) );
	float d1 = dot( t1, Hh ), d2 = dot( t2, Hh ), lit = smoothstep( -0.15, 0.5, dot( geometryNormal, directLight.direction ) );
	reflectedLight.directSpecular += lit * directLight.color * ( vec3( 0.03 ) * pow( max( 1.0 - d1 * d1, 0.0 ), 60.0 ) + material.diffuseColor * 0.42 * pow( max( 1.0 - d2 * d2, 0.0 ), 12.0 ) );`))
      .replace('#include <map_fragment>', `#include <map_fragment>
	vary = dot( sampledDiffuseColor.rgb, vec3( 0.333 ) ); diffuseColor.rgb = diffuse * 0.62 * ( 0.42 + 0.72 * smoothstep( 0.0, 0.75, vary ) ) * mix( 0.45, 1.0, smoothstep( 0.05, 0.85, diffuseColor.a ) );
	#ifdef FINE
	vec4 hair1 = texture2D( threads, vMapUv * vec2( 5.0, 1.3 ) ), hair2 = texture2D( threads, vMapUv * vec2( 1.7, 0.6 ) + 0.31 ); float each = hair1.r * 0.65 + hair2.r * 0.35;
	diffuseColor.rgb *= 0.55 + 0.9 * each; diffuseColor.a -= ( 1.0 - each ) * 0.5 * ( 1.0 - smoothstep( 0.9, 1.0, diffuseColor.a ) ); vary = mix( vary, each, 0.75 );
	#endif`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\tnormal = normalize( vNormal ); strand = normalize( vStrand );');
  };
  const u = m.userData.u = { threads: { value: null } }; m.userData.near = () => { u.threads.value = threadMap(); };
  m.customProgramCacheKey = () => 'avatar-hair';
  return lifted(m);
}

/** Cloth that can be dyed: a mask says which part is the top and which the trousers, and each keeps its folds, seams and wear. */
export function clothMaterial(params, mask, lum) {
  const { eyes, ...rest } = params, m = new MeshStandardMaterial(rest);
  if (eyes) return eyeMaterial(m);
  const w = { weaveA: { value: null }, weaveB: { value: null }, weaveK: { value: new Vector3(80, 80, 0) } }; m.userData.w = w;
  m.userData.near = () => { const q = weaveMaps(), size = { knit: 0.0104, canvas: 0.0085, twill: 0.0088 }, { top, bottom, scale, depth } = m.userData.threads || { top: 'twill', bottom: 'twill', scale: 1, depth: 0 }; w.weaveA.value = q[top]; w.weaveB.value = q[bottom]; w.weaveK.value.set(scale / size[top], scale / size[bottom], depth); };
  const threaded = (s) => { Object.assign(s.uniforms, w); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef FINE\nuniform sampler2D weaveA, weaveB; uniform vec3 weaveK;\n#endif')
    .replace('#include <color_fragment>', `#include <color_fragment>
	#ifdef FINE
	float low = 0.0;
	#ifdef TWO_CLOTHS
	low = step( texture2D( region, vMapUv ).r, texture2D( region, vMapUv ).g );
	#endif
	vec4 thread = low > 0.5 ? texture2D( weaveB, vMapUv * weaveK.y ) : texture2D( weaveA, vMapUv * weaveK.x ); diffuseColor.rgb *= mix( 1.0, 0.62 + 0.62 * thread.b, min( weaveK.z, 1.0 ) );
	#endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	#ifdef FINE
	{ ${FRAME} vec3 T = c1 * du0.x + c0 * du1.x, B = c1 * du0.y + c0 * du1.y; float k = max( dot( T, T ), dot( B, B ) ); vec2 g = ( thread.xy * 2.0 - 1.0 ) * weaveK.z * 0.9; normal = normalize( normal + ( T * g.x + B * g.y ) * ( k == 0.0 ? 0.0 : inversesqrt( k ) ) * faceDirection ); }
	#endif`); };
  if (!mask) { m.onBeforeCompile = threaded; m.customProgramCacheKey = () => 'avatar-cloth-plain'; return lifted(m); }
  m.defines.TWO_CLOTHS = 1;
  const u = m.userData.u = { region: { value: mask }, dyeA: { value: new Color() }, dyeB: { value: new Color() }, dyeK: { value: new Vector2() }, regionLum: { value: new Vector2(lum[0] || 1, lum[1] || 1) } };
  m.onBeforeCompile = (s) => {
    threaded(s); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D region; uniform vec3 dyeA, dyeB; uniform vec2 dyeK, regionLum;')
      .replace('#include <map_fragment>', `#include <map_fragment>
	{ vec2 z = texture2D( region, vMapUv ).rg * dyeK; float l = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, dyeA * pow( l / regionLum.x, 0.8 ), z.x ); diffuseColor.rgb = mix( diffuseColor.rgb, dyeB * pow( l / regionLum.y, 0.8 ), z.y ); }`);
  };
  m.customProgramCacheKey = () => 'avatar-cloth';
  return lifted(m);
}
/** Eyes. Very near, the iris sits a little way behind a clear, wet front, and the lids shade the ball. */
function eyeMaterial(m) {
  m.userData.near = () => {};
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
	#ifdef FINE
	vec2 mid = vMapUv.x + 1.0 - vMapUv.y > 1.0 ? vec2( 0.707, 0.297 ) : vec2( 0.293, 0.703 ), at = vMapUv - mid; float r = length( at ) / 0.113, isEye = step( vMapUv.x + vMapUv.y, 1.7 ), inIris = isEye * ( 1.0 - smoothstep( 0.92, 1.04, r ) );
	vec3 e1 = dFdx( - vViewPosition ), e2 = dFdy( - vViewPosition ), n0 = normalize( vNormal ); vec2 t1 = dFdx( vMapUv ), t2 = dFdy( vMapUv ); vec3 x1 = cross( e2, n0 ), x0 = cross( n0, e1 ), Tu = x1 * t1.x + x0 * t2.x, Tv = x1 * t1.y + x0 * t2.y;
	float tk = max( dot( Tu, Tu ), dot( Tv, Tv ) ); vec3 toEye = normalize( vViewPosition ); vec2 lean = vec2( dot( toEye, Tu ), dot( toEye, Tv ) ) * ( tk == 0.0 ? 0.0 : inversesqrt( tk ) );
	vec4 ball = texture2D( map, vMapUv - lean * 0.030 * ( 1.0 - min( r * r, 1.0 ) ) * inIris ); diffuseColor *= ball;
	float ring = smoothstep( 0.72, 1.0, r ) * ( 1.0 - smoothstep( 1.0, 1.16, r ) ); diffuseColor.rgb *= mix( 1.0, 0.42, ring * isEye );
	float lid = smoothstep( -0.135, -0.03, at.y ) * mix( 0.75, 1.0, smoothstep( 0.13, 0.06, at.y ) ) * mix( 1.0, 0.6, smoothstep( 0.10, 0.21, abs( at.x ) ) ); vec3 shade = mix( vec3( 0.42, 0.30, 0.27 ), vec3( 1.0 ), lid ); diffuseColor.rgb *= mix( vec3( 1.0 ), shade, isEye );
	#else
	#include <map_fragment>
	#endif`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
	#ifdef FINE
	roughnessFactor = 0.055;
	#endif`);
  };
  m.customProgramCacheKey = () => 'avatar-eye'; return m;
}
/** Dye the top and the trousers. null keeps the cloth's own colour. */
export function dye(m, top, bottom) {
  const u = m.userData.u; if (!u) return;
  u.dyeK.value.set(top ? 1 : 0, bottom ? 1 : 0); if (top) u.dyeA.value.set(top); if (bottom) u.dyeB.value.set(bottom);
}
