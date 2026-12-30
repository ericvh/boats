// The sea round you: the same waves the physics floats the boats on (src/sail/weather.js), summed at each point of a disc whose
// rings widen with distance, as src/sail/sea.js's shader does; and no water inside the boat you are aboard.
shader_type spatial;
render_mode cull_disabled;

const int N = 22;                    // src/sail/weather.js WAVES
uniform vec4 waves[N];               // kx, kz, amplitude, and the phase at the disc's centre now
uniform int count = 0;
uniform float spacing = 0.033;       // the rings' gap is this times the radius
uniform float sigma = 0.1;           // the waves' standard deviation, metres
uniform float caps = 0.0;            // whitecaps: 0 none .. 1 a gale
uniform vec2 drift = vec2(0.0);      // where the disc's centre is on the drifting water, modulo the ripples' tile
uniform sampler2D ripples : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D lace : filter_linear_mipmap, repeat_enable;
uniform vec3 deep : source_color = vec3(0.012, 0.075, 0.115);
uniform vec3 crest : source_color = vec3(0.03, 0.2, 0.22);
// the boat you are aboard: the disc's space to hers, and her lowest surface over each spot of her plan
uniform mat4 to_boat;
uniform sampler2D hull : filter_nearest, repeat_disable;
uniform vec4 hull_box = vec4(0.0, 0.0, 1.0, 1.0);      // its corner (t, s) and its size, metres
uniform float deck = 0.0;            // 0: no boat

varying vec3 wave;                   // height, slope x, slope z
varying vec3 in_boat;
varying vec2 flat_at;

void vertex() {
	vec2 p = VERTEX.xz;
	float gap = max(0.3, length(p) * spacing), h = 0.0;
	vec2 g = vec2(0.0);
	for (int i = 0; i < N; i++) {
		if (i >= count) break;
		vec4 c = waves[i];
		if (c.z < 0.0001) continue;
		float f = smoothstep(2.2, 4.5, 6.2832 / length(c.xy) / gap);      // drop the waves too short for the mesh here
		float ph = dot(c.xy, p) + c.w, a = c.z * f;
		h += a * cos(ph);
		g -= c.xy * (a * sin(ph));
	}
	VERTEX.y = h;
	NORMAL = normalize(vec3(-g.x, 1.0, -g.y));
	wave = vec3(h, g);
	in_boat = (to_boat * vec4(VERTEX, 1.0)).xyz;
	flat_at = p;
}

void fragment() {
	if (deck > 0.0) {
		vec2 m = (vec2(in_boat.x, -in_boat.z) - hull_box.xy) / hull_box.zw;
		if (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0) {
			float low = texture(hull, m).r;
			if (in_boat.y > low && in_boat.y < deck) discard;
		}
	}
	float far = length(flat_at);
	vec2 at = flat_at + drift;
	vec3 r0 = texture(ripples, at / 5.3).xyz * 2.0 - 1.0, r1 = texture(ripples, at.yx / 17.9 + 0.37).xyz * 2.0 - 1.0, r2 = texture(ripples, at / 61.0 + 0.71).xyz * 2.0 - 1.0;
	float near = 1.0 / (1.0 + far * 0.02);
	vec2 rip = (r0.xy * 0.5 * near + r1.xy * 0.45 + r2.xy * 0.4) * 0.55;
	vec2 g = wave.yz + rip;
	vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float net = texture(lace, at / 7.0).r * 0.6 + texture(lace, at.yx / 2.3).r * 0.4;
	float top = wave.x / max(sigma, 0.02) + r2.x * 1.6 + r1.y * 1.2;
	float white = caps * smoothstep(2.9 - caps * 1.2, 4.0 - caps * 1.2, top) / (1.0 + far * 0.0015);
	float foam = white * smoothstep(0.72 - white * 0.75, 1.02 - white * 0.6, net + white * 0.12);
	float thin = clamp(0.5 + wave.x * 0.6 / max(sigma * 2.0, 0.15), 0.0, 1.0);
	ALBEDO = mix(mix(deep, crest, thin * 0.6), vec3(0.86, 0.9, 0.92), foam * 0.92);
	ROUGHNESS = mix(0.06 + 0.3 * smoothstep(60.0, 900.0, far), 0.9, foam);
	SPECULAR = 0.55;
	METALLIC = 0.0;
}
