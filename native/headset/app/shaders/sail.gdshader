// A sail, shaped every frame as src/sail/rig.js shapes it (Sail.update, Kite.update), from what the physics says of it.
// The mesh is a flat grid: UV.x runs from the luff to the leech and UV.y from the foot to the head; the shape is made here.
shader_type spatial;
render_mode cull_disabled;

uniform sampler2D cloth : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec3 dye : source_color = vec3(1.0);
uniform int kind = 0;               // 0 the main, 1 a headsail, 2 a storm jib or trysail (set whole), 3 a symmetric spinnaker
uniform bool light = false;         // a gennaker or spinnaker: cut full, and it sags off to leeward
uniform vec2 tack;                  // the corners where the model has them: [height, metres forward of the stern]
uniform vec2 head;
uniform vec2 clew;
uniform float top = 0.02;           // a main's square top, as a share of the foot
uniform float leech = 0.0;          // the leech's round, made to give the sail its area
uniform vec3 throat = vec3(0.0);    // a sprit sail: 1, then where its luff turns for the peak
uniform vec2 pivot = vec2(0.0);     // a main: 1, then the mast it swings about
uniform float camber = 0.1;
uniform float twist_own = 9.0;
uniform float hold = 0.0;           // how well the battens keep the shape
uniform vec2 battens = vec2(0.0);   // how many, and how many of them run right across
// what changes
uniform float angle = 0.0;          // degrees off the centreline, + to starboard
uniform float side = 1.0;           // the side it fills to
uniform float luff = 0.0;
uniform float stall = 0.0;
uniform float set = 1.0;            // a main: the share of the luff that is hoisted and not reefed; a headsail: the share unfurled
uniform float depth = 1.0;
uniform float twist = 0.0;
uniform float aback = 0.0;
uniform float time = 0.0;
// a spinnaker: its lower corners, to windward and to leeward, and its foot
uniform vec3 corner_a;
uniform vec3 corner_b;

const float SHORT = 0.32;

float smooth01(float x) { float u = clamp(x, 0.0, 1.0); return u * u * (3.0 - 2.0 * u); }
float belly(float u) { return pow(max(u, 0.0), 0.75) * pow(max(1.0 - u, 0.0), 1.05) * 3.4; }
float luff_at(float v) {
	if (throat.x < 0.5) return tack.y + (head.y - tack.y) * v;
	float t = (throat.y - tack.x) / (head.x - tack.x);
	return v < t ? tack.y + (throat.z - tack.y) * v / t : throat.z + (head.y - throat.z) * (v - t) / (1.0 - t);
}
float chord(float v) {
	float foot = tack.y - clew.y;
	float aft = kind == 0 ? mix(clew.y, head.y - top * foot, v) : mix(clew.y, head.y, v);
	return max(0.0, luff_at(v) - aft + leech * foot * sin(PI * pow(v, 0.9)));
}

vec3 cloth_at(float u, float q) {
	bool main = kind == 0, whole = kind == 2;
	float P = head.x - tack.x, foot = tack.y - clew.y, up = whole ? max(0.03, set) : 1.0;
	float roll = (main || whole) ? 0.0 : (1.0 - sqrt(clamp(set, 0.0, 1.0))) * foot;
	float d = camber * ((main || !light) ? 0.45 + 0.55 * depth : 1.0) * (1.0 - 0.65 * luff * (1.0 - 0.6 * hold));
	float tw = twist_own * (1.0 + abs(angle) / 60.0) + twist;
	float shake = (luff * 0.085 + 0.004 + stall * 0.006) * (1.0 - 0.5 * hold);
	float nb = battens.x, gap = 1.0 / (nb + 0.6);
	float turn = aback > 0.0 ? (nb - aback + 0.5) / (nb + 0.6) : 2.0;
	float rise = clew.x - tack.x, spar = radians(angle);

	float v = main ? 1.0 - set + set * q : q;
	float yl = main ? tack.x + P * set * q : mix(tack.x, head.x, v * up);
	float sl = main ? luff_at(q * set) : mix(tack.y, head.y, v * up);
	float ch = max(0.015, chord(v) - roll);
	float a = radians(angle + side * tw * sin(v * PI / 2.0)), ca = cos(a), sa = sin(a);
	float sag = light ? side * 0.075 * P * sin(PI * v) : main ? 0.0 : side * 0.008 * P * sin(PI * v);
	float deep = d * (light ? 0.5 + 0.5 * sin(PI * min(1.0, v + 0.12)) : 1.0);
	float k = nb > 0.0 ? clamp(floor(q / gap + 0.5), 1.0, nb) : 0.0;
	float near = k > 0.0 ? exp(-pow((q - k / (nb + 0.6)) / (0.22 * gap), 2.0)) : 0.0;
	bool across = k > nb - battens.y;
	float way = 1.0 - 2.0 * smooth01((q - turn) / (0.7 * gap) + 0.5);
	float fore = pivot.x > 0.5 ? sl - pivot.y : 0.0;
	vec2 swing = vec2(-sin(spar) * fore, (1.0 - cos(spar)) * fore);

	float still = 1.0 - 0.92 * near * (across ? 1.0 : smooth01((u - 1.0 + SHORT) / 0.08 + 1.0));
	float wave = still * (shake * u * sin(time * 9.0 - u * 8.0 + v * 5.0) + shake * 0.5 * u * sin(time * 14.3 - u * 13.0 - v * 9.0));
	float out_ = (side * way * deep * belly(u) + wave) * ch, back = u * ch;
	return vec3(sag + sa * back + ca * out_ + swing.x, yl + rise * u * (1.0 - v), -sl + ca * back - sa * out_ + swing.y);
}

vec3 kite_at(float u, float v) {
	vec3 A = corner_a, B = corner_b, H = vec3(0.0, head.x, -head.y);
	vec3 c = B - A; c.y = 0.0;
	float W = length(c); c = W > 1e-4 ? c / W : vec3(0.0, 0.0, 1.0);
	vec3 n = vec3(side * c.z, 0.0, -side * c.x);
	float rise = head.x - tack.x, s = 0.12 + 0.88 * clamp(set, 0.0, 1.0);
	float full = camber * (1.0 - 0.45 * luff), shake = luff * 0.06 + 0.004 + stall * 0.006;
	float w = pow(max(0.0, 1.0 - pow(v, 1.8)), 0.8) * s;
	float fly = 0.15 * rise * sin(PI * pow(v, 0.85)) * s * (1.0 - 0.4 * luff);
	float g = 0.5 + (u - 0.5) * w;
	float curl = luff * 0.16 * max(0.0, 1.0 - u / 0.35) * sin(PI * min(1.0, v + 0.15));
	float out_ = (full * 4.0 * u * (1.0 - u) * (w / s) - curl + shake * sin(time * 9.0 - u * 8.0 + v * 5.0) * sin(PI * u)) * W * s + fly;
	vec3 low = A + (B - A) * g;
	return vec3(mix(low.x, H.x, v) + n.x * out_, mix(low.y, H.y, v) + 0.1 * W * 4.0 * u * (1.0 - u) * pow(1.0 - v, 3.0), mix(low.z, H.z, v) + n.z * out_);
}

vec3 at(vec2 p) { return kind == 3 ? kite_at(clamp(p.x, 0.0, 1.0), clamp(p.y, 0.0, 1.0)) : cloth_at(clamp(p.x, 0.0, 1.0), clamp(p.y, 0.0, 1.0)); }

void vertex() {
	const float EPS = 0.02;
	VERTEX = at(UV);
	vec3 du = at(UV + vec2(EPS, 0.0)) - at(UV - vec2(EPS, 0.0)), dv = at(UV + vec2(0.0, EPS)) - at(UV - vec2(0.0, EPS));
	vec3 n = cross(dv, du);
	NORMAL = length(n) > 1e-9 ? normalize(n) : vec3(side, 0.0, 0.0);
}

void fragment() {
	ALBEDO = texture(cloth, vec2(UV.x, 1.0 - UV.y)).rgb * dye;
	ROUGHNESS = 0.75;
	SPECULAR = 0.3;
	// a little of the light comes through the cloth
	BACKLIGHT = vec3(0.25);
}
