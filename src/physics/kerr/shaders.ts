/**
 * GLSL for the Kerr ray tracer (WebGL2).
 *
 * Pass 1, TRACE: one photon per pixel, integrated backward from the camera through Kerr
 * spacetime with RK4 in Mino time (the same equations as kerr.ts). The disk is a layer of
 * glowing gas, not a solid sheet, so a ray does not stop at it: the pass records the first TWO
 * things the photon's path meets (records A and B), each a passage through the disk (radius,
 * angle, redshift g, and how the path leans as it goes through), the horizon, or the sky
 * (direction). This is the expensive part, so it only runs when the camera or the hole changes.
 *
 * Pass 2, SHADE: cheap, every frame. Turns the records into linear-light colour. The gas is a
 * turbulent layer with some thickness: each passage is sampled at three heights along the
 * photon's leaning path, so sheets of gas at different depths slide over one another as the view
 * changes. Differential rotation winds the turbulence into streaks; brighter knots ride in it.
 * Its thermal glow (thin-disk temperature, shifted by g, brightness ∝ g⁴) is laid over whatever
 * lies behind it: the far side of the disk, the stars or the hole.
 *
 * Passes 3+, POST: what a camera does to that light. Bloom (the glow a lens spreads round
 * anything bright: a chain of ever-wider blurs added back), a filmic tone curve with correct
 * sRGB encoding, and an edge-smoothing pass (FXAA) with a little dither against banding.
 */

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

/** Shared by both passes */
const DISK_CONSTS = /* glsl */ `
const float DISK_HR = 0.024;      // half-thickness of the gas layer as a fraction of its radius
`

const TRACE_CORE = /* glsl */ `
uniform vec2 uRes;
uniform float uA;
uniform float uRcam;
uniform float uThcam;
uniform float uTanHalfFov;
uniform float uRin;
uniform float uRout;
uniform float uRh;
uniform float uEps;
uniform float uResEscape;

// Mino-time derivatives of (r, θ, p_r, p_θ) and φ for a photon with E = 1, p_φ = L
void rhs(vec4 s, float L, out vec4 ds, out float dphi) {
  float a = uA;
  float r = s.x;
  // keep the sign of sin θ: the equations then continue smoothly through the poles
  float sn = sin(s.y);
  sn = sn >= 0.0 ? max(sn, 1e-5) : min(sn, -1e-5);
  float cs = cos(s.y);
  float D = r * r - 2.0 * r + a * a;
  float dD = 2.0 * r - 2.0;
  float P = r * r + a * a - a * L;
  float T = L / sn - a * sn;
  float dT = -L * cs / (sn * sn) - a * cs;
  ds = vec4(
    D * s.z,
    s.w,
    -0.5 * (dD * s.z * s.z - 4.0 * r * P / D + P * P * dD / (D * D)),
    -T * dT
  );
  dphi = a * P / D + T / sn;
}

// Redshift g = ν_obs/ν_emit for gas on a prograde Keplerian orbit in the equatorial plane
float diskRedshift(float r, float L) {
  float a = uA;
  float om = 1.0 / (pow(r, 1.5) + a);
  float gtt = -(1.0 - 2.0 / r);
  float gtp = -2.0 * a / r;
  float gpp = r * r + a * a + 2.0 * a * a / r;
  float norm = -(gtt + 2.0 * gtp * om + gpp * om * om);
  if (norm <= 0.0) return 0.0;
  return sqrt(norm) / (1.0 - om * L);
}

// A record: x = disk radius (> 0), -1 horizon, -2 sky.   disk: y = φ, z = ±g, w = lean
//                                                       sky:  y = θ, z = φ
// The sign of z says which face of the disk the path enters by (+ = the northern one). The lean
// is how far the path moves sideways per unit of height while inside the gas: the tangents of
// its radial and azimuthal slopes, each mapped by atan to 0…1 and packed 12 bits apiece.
// recA is the first thing the ray meets, recB the next (it only matters when recA is disk gas).
void trace(vec2 frag, out vec4 recA, out vec4 recB) {
  vec2 uv = (frag / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;
  // view direction in the camera's ZAMO frame: forward = −e_r, up = −e_θ, right = +e_φ
  vec3 n = normalize(vec3(-1.0, -uv.y * uTanHalfFov, uv.x * uTanHalfFov));

  float a = uA;
  float r = uRcam;
  float th = uThcam;
  float sn = sin(th), cs = cos(th);
  float sig = r * r + a * a * cs * cs;
  float D = r * r - 2.0 * r + a * a;
  float A = (r * r + a * a) * (r * r + a * a) - a * a * D * sn * sn;
  float lapse = sqrt(sig * D / A);
  float omega = 2.0 * a * r / A;
  // the photon reaching us travels along −n; build its covariant momentum, then trace it back
  float pr = sqrt(sig / D) * -n.x;
  float pth = sqrt(sig) * -n.y;
  float pph = sqrt(A / sig) * sn * -n.z;
  float E = lapse + omega * pph;
  float L = pph / E;
  vec4 s = vec4(r, th, pr / E, pth / E);
  float phi = 0.0;
  bool first = true;
  recA = vec4(-1.0, 0.0, 0.0, 0.0);
  recB = vec4(-1.0, 0.0, 0.0, 0.0);

  for (int i = 0; i < 800; i++) {
    vec4 k1, k2, k3, k4;
    float f1, f2, f3, f4;
    rhs(s, L, k1, f1);
    // Step so that r changes by a small fraction and the direction moves through a small angle.
    // Near the spin axis the (θ, φ) coordinates are singular: a ray passing the pole swings
    // through Δφ ≈ π within a tiny arc, so there the step also shrinks in proportion to the
    // distance from the axis (it takes only a few dozen steps, since the shrinkage is geometric).
    float sth = max(abs(sin(s.y)), 1e-4);
    float speed = abs(k1.x) / s.x + (abs(k1.y) + abs(f1) * sth) * max(1.0, 0.3 / sth);
    float h = -uEps / max(speed, 1e-6);
    rhs(s + 0.5 * h * k1, L, k2, f2);
    rhs(s + 0.5 * h * k2, L, k3, f3);
    rhs(s + h * k3, L, k4, f4);
    vec4 ns = s + (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
    float nphi = phi + (h / 6.0) * (f1 + 2.0 * f2 + 2.0 * f3 + f4);

    float c0 = cos(s.y);
    float c1 = cos(ns.y);
    if (c0 * c1 <= 0.0 && c0 != c1) {
      float f = c0 / (c0 - c1);
      float rr = mix(s.x, ns.x, f);
      float dz = -rr * (ns.y - s.y);                   // change of height z = r cos θ over the step
      vec2 lean = vec2(ns.x - s.x, rr * (nphi - phi)) / dz;
      // The gas layer has some thickness, so a path that crosses the mid-plane just outside the
      // disk's edges can still pass through gas above or below it. "reach" is how far in ln r
      // the leaning path gets from the crossing while inside the layer (as the shading samples it).
      float reach = 1.15 * DISK_HR * abs(lean.x) * min(1.0, 4.0 / max(length(lean), 1e-4));
      if (rr > uRin * exp(-reach) && rr < uRout * exp(reach)) {
        float ph = mod(mix(phi, nphi, f), 6.2831853);
        vec2 pk = atan(lean) / 3.14159265 + 0.5;
        float packed = min(floor(pk.x * 4096.0), 4095.0) + clamp(pk.y, 0.0, 0.9997);
        vec4 hit = vec4(rr, ph, max(diskRedshift(rr, L), 1e-4) * (dz < 0.0 ? 1.0 : -1.0), packed);
        if (first) { recA = hit; first = false; }
        else { recB = hit; return; }
      }
    }
    // a ray passing over a pole leaves (0, π) in θ: continue it on the other side of the axis
    if (ns.y < 0.0) { ns.y = -ns.y; ns.w = -ns.w; nphi += 3.14159265; }
    else if (ns.y > 3.14159265) { ns.y = 6.2831853 - ns.y; ns.w = -ns.w; nphi += 3.14159265; }
    if (ns.x < uRh * 1.01 + 0.005) return; // fell in: the pending record stays "horizon"
    if (ns.x > uResEscape && ns.x > s.x) {
      vec4 far = vec4(-2.0, ns.y, mod(nphi, 6.2831853), 0.0);
      if (first) recA = far; else recB = far;
      return;
    }
    s = ns;
    phi = nphi;
  }
}
`

export const TRACE_FRAG = /* glsl */ `#version 300 es
precision highp float;
${DISK_CONSTS}
${TRACE_CORE}
layout(location = 0) out vec4 outA;
layout(location = 1) out vec4 outB;
void main() {
  trace(gl_FragCoord.xy, outA, outB);
}
`

const SHADE_CORE = /* glsl */ `
const float DISK_GAIN = 0.75;
const float DISK_POWER = 0.85;
const float SKY_GAIN = 1.8;
const float DISK_OPACITY = 1.1;   // optical depth of average gas seen face-on
uniform highp sampler3D uNoise;
uniform float uTime;
uniform float uA;
uniform float uRin;
uniform float uRout;
uniform float uPhiCam;
uniform float uDoppler;     // 1 = apply g, 0 = pretend g = 1 to show what it does
uniform float uTpeak;       // display colour temperature of the hottest gas, K
// Heat dumped into the disk by the debris of a disrupted star (see physics/tde/engine.ts): a
// grid in (φ, ln r), each ring of it turning with the gas at its radius.
uniform sampler2D uHeat;
uniform float uHeatPhase[40];
uniform float uHeatOn;
const float HEAT_RINGS = 40.0;
const float HEAT_LN0 = 0.1397619;   // ln 1.15
const float HEAT_LN1 = 3.2580965;   // ln 26
const float HEAT_GAIN = 1.5;        // emitted flux per unit of stored heat, relative to the disk's peak

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
// Smooth random field with four independent channels, read from a small repeating 3D texture
// of random numbers (one lookup instead of eight hashes; the cubic step hides the lattice).
vec4 noise4(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / 32.0);
}
float noise3(vec3 p) { return noise4(p).r; }
float fbm(vec3 p) {
  float v = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) { v += amp * noise3(p); p = p.yzx * 2.03 + 3.1; amp *= 0.5; }
  return v;
}

// Approximate sRGB colour of a blackbody at temperature T (K)
vec3 blackbody(float T) {
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047), 0.0, 1.0);
  c.g = T <= 66.0 ? clamp(0.3900816 * log(T) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(T - 60.0, -0.0755148), 0.0, 1.0);
  c.b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.5432068 * log(T - 10.0) - 1.1962541, 0.0, 1.0));
  return c;
}

// Thin-disk emitted flux shape (Newtonian limit of Novikov–Thorne): F ∝ r⁻³ (1 − √(r_in/r))
float diskFlux(float r) {
  return max(0.0, (1.0 - sqrt(uRin / r))) / (r * r * r);
}

// Turbulent gas density at (ln r, φ, height in scale heights). Returns about 0…1, mean near 0.4.
//
// The turbulence is carried round at the Keplerian rate Ω(r). Inner gas orbits faster, so the
// pattern is sheared into trailing spiral streaks. Left alone it would wind ever tighter and
// dissolve into pixel noise, so two patterns each wind for one cycle and are cross-faded half a
// cycle apart, each fading in and out afresh: the streaks stay resolved however long it runs.
//
// foot is the pixel's size in (ln r, φ). Each octave of detail fades to its average once it is
// finer than a pixel, which is what a detector pixel would see, and keeps it from shimmering.
float gas(float lr, float phi, float zeta, float t, vec2 foot) {
  const float CYCLE = 44.0;   // in units of M
  const float KA = 2.6;       // noise cells per radian
  const float KR = 5.0;       // noise cells per e-fold of radius
  float r = exp(lr);
  float om = 1.0 / (pow(r, 1.5) + uA);
  float shear = 1.5 * om * pow(r, 1.5) / (pow(r, 1.5) + uA);   // −dΩ/d ln r
  float v = 0.0;
  for (int k = 0; k < 2; k++) {
    float tt = t / CYCLE + 0.5 * float(k);
    float cyc = floor(tt);
    float ph = fract(tt);
    float w = 1.0 - abs(2.0 * ph - 1.0);
    float wind = (ph - 0.5) * CYCLE;
    float ang = phi - om * wind;
    vec3 q = vec3(cos(ang) * KA, sin(ang) * KA, lr * KR)
           + (cyc * 17.3 + float(k) * 5.1) * vec3(0.37, 0.11, 1.0)
           + zeta * vec3(0.19, -0.23, 0.31);
    // pixel size in noise cells, allowing for the winding (it turns radial steps into phase)
    float fq = foot.x * (KR + KA * abs(shear * wind)) + foot.y * KA;
    // swirl: bend the coordinates by a slow random field
    q += 0.45 * (noise4(q * 0.6 + 11.7).rgb - 0.5);
    float n = 0.0, amp = 0.5, f = 1.0;
    for (int o = 0; o < 5; o++) {
      float x = noise4(q * f).r;
      if (o >= 2) x = 1.0 - abs(2.0 * x - 1.0);          // fine octaves as thin ridges: filaments
      n += amp * mix(0.5, x, 1.0 - smoothstep(0.3, 0.9, fq * f));
      q = q.yzx + 1.7;
      amp *= 0.55;
      f *= 2.15;
    }
    v += w * n;
  }
  // push the contrast: dark lanes between bright streams
  return smoothstep(0.26, 0.74, v) * (0.35 + 0.9 * v);
}

vec3 sky(float th, float ph) {
  vec3 d = vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
  vec3 col = vec3(0.0);
  // two layers of stars: at most one per cell of a 3D grid cut by the celestial sphere. Each
  // star sits well inside its cell, so its round glow is never clipped by the cell walls.
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 70.0 : 150.0;
    vec3 p = d * sc;
    vec3 cell = floor(p);
    float h = hash13(cell);
    if (h > (l == 0 ? 0.9 : 0.93)) {
      vec3 c = cell + 0.25 + 0.5 * vec3(hash13(cell + 7.1), hash13(cell + 3.3), hash13(cell + 1.7));
      float dist = length(p - c);
      float rad = l == 0 ? 0.2 : 0.24;
      float b = smoothstep(rad, 0.0, dist);
      b = b * b * (l == 0 ? 1.6 : 0.8);
      vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash13(cell + 11.0));
      col += tint * b * (0.35 + 0.65 * hash13(cell + 5.0));
    }
  }
  // a faint galactic band along a tilted great circle
  vec3 axis = normalize(vec3(0.3, 0.8, 0.5));
  float band = exp(-pow(dot(d, axis) / 0.18, 2.0));
  col += band * (0.05 + 0.06 * fbm(d * 6.0)) * vec3(0.55, 0.6, 0.85);
  // the values above were chosen by eye as display values: convert to linear light
  return pow(col, vec3(2.2)) * SKY_GAIN;
}

// The gas as particles. Space is cut into thin rings, each turning rigidly at the Keplerian rate
// of its own radius, so inner rings overtake outer ones exactly as orbiting matter does (and
// nothing winds up, because a ring never shears inside itself). Each ring is cut into cells
// that are square in (ln r, φ); a cell holds at most one clump, placed and sized by a hash of
// its ring and cell numbers. Three layers of different grain give fine sparks, mid-sized knots
// and soft clouds, sparse enough to read as bright knots riding in the gas rather than a pattern.
// Returns the summed density of the clumps covering this point.
//
// fp is the size of this pixel measured in (ln r, φ). Where gravity squeezes the image (the far
// side arching over the hole, the higher-order rings) a pixel covers many clumps, and sampling
// one point of them would sparkle and crawl. So each clump is widened by the pixel's footprint
// with its total light kept the same, and once a pixel spans most of a cell the layer fades to
// its average density: what a real detector pixel would collect.
float particles(float r, float phi, float t, vec2 fp) {
  float lr = log(r);
  float d = 0.0;
  for (int l = 0; l < 3; l++) {
    float dl = l == 0 ? 0.05 : (l == 1 ? 0.1 : 0.22); // ring thickness in ln r = cell size in rad
    float n = floor(6.2831853 / dl);                  // cells round each ring
    float shift = 0.37 * float(l);
    float x = lr / dl + shift;
    float ring = floor(x);
    float rc = exp((ring + 0.5 - shift) * dl);
    float om = 1.0 / (pow(rc, 1.5) + uA);
    float y = fract((phi - om * t) / 6.2831853) * n;
    vec3 id = vec3(ring, floor(y), 19.0 * float(l) + 3.0);
    vec2 foot = fp / dl;                              // pixel footprint in cells
    float keep = 1.0 - smoothstep(0.25, 0.6, max(foot.x, foot.y));
    float w = l == 0 ? 1.0 : (l == 1 ? 0.9 : 0.55);
    if (keep > 0.0 && hash13(id) < (l == 0 ? 0.3 : 0.22)) {
      vec2 c = 0.3 + 0.4 * vec2(hash13(id + 5.7), hash13(id + 11.3));
      float size = (l == 2 ? 0.12 : 0.085) * (0.6 + 0.6 * hash13(id + 2.9));
      // a little longer along the orbit than across it
      vec2 sz = vec2(size, size * (l == 2 ? 1.4 : 1.7));
      vec2 wide = sqrt(sz * sz + 0.25 * foot * foot);
      vec2 q = (vec2(fract(x), fract(y)) - c) / wide;
      d += keep * w * (0.35 + 0.65 * hash13(id + 7.1)) * (sz.x * sz.y) / (wide.x * wide.y) * exp(-dot(q, q));
    }
    d += (1.0 - keep) * (l == 0 ? 0.0065 : 0.0044);   // the layer's mean density
  }
  return d;
}

// Extra heat in the gas at (ln r, φ), from the grid of patches the debris has shocked
float diskHeat(float lr, float ang) {
  float fu = (lr - HEAT_LN0) / (HEAT_LN1 - HEAT_LN0) * (HEAT_RINGS - 1.0);
  if (fu < 0.0 || fu > HEAT_RINGS - 1.0) return 0.0;
  float i0 = min(floor(fu), HEAT_RINGS - 2.0);
  int k = int(i0);
  float h0 = texture(uHeat, vec2((ang - uHeatPhase[k]) / 6.2831853, (i0 + 0.5) / HEAT_RINGS)).r;
  float h1 = texture(uHeat, vec2((ang - uHeatPhase[k + 1]) / 6.2831853, (i0 + 1.5) / HEAT_RINGS)).r;
  return mix(h0, h1, fu - i0);
}

// Thermal glow of the gas at radius r, seen with redshift factor g; heat = extra energy being
// radiated there on top of the disk's own
vec3 diskGlow(float r, float g, float heat) {
  float F = diskFlux(r) / diskFlux(uRin * 49.0 / 36.0); // normalised at the flux peak
  F += HEAT_GAIN * heat;                                // shock heat is radiated on top of the disk's own
  float T = uTpeak * pow(max(F, 0.0), 0.25) * g;
  // bolometric intensity ∝ g⁴ F, gently compressed so the faint side of the disk stays in range
  float I = DISK_GAIN * pow(F * pow(g, 4.0), DISK_POWER);
  vec3 bb = pow(blackbody(T), vec3(2.2));          // blackbody() gives display values: linearise
  bb = mix(vec3(dot(bb, vec3(0.2126, 0.7152, 0.0722))), bb, 1.25); // a little extra saturation
  return max(bb, 0.0) * I;
}

// One record → premultiplied linear-light colour and opacity. Sky and horizon are opaque backdrops.
vec4 shadeLayer(vec4 rec, vec2 fp) {
  if (rec.x > 0.0) {
    float g = mix(1.0, abs(rec.z), uDoppler);
    float lr0 = log(rec.x);
    float ang0 = rec.y + uPhiCam;
    // how the photon's path leans while it is inside the gas layer
    vec2 lean = tan((vec2((floor(rec.w) + 0.5) / 4096.0, fract(rec.w)) - 0.5) * 3.14159265);
    float tilt = length(lean);
    lean *= min(1.0, 4.0 / max(tilt, 1e-4));       // very grazing paths: don't smear without limit
    float path = sqrt(1.0 + min(tilt * tilt, 6.0)); // length inside the layer, relative to face-on
    float side = rec.z < 0.0 ? -1.0 : 1.0;
    float knots = particles(rec.x, ang0, uTime, fp);
    float heat = uHeatOn > 0.5 ? diskHeat(lr0, ang0) : 0.0;
    vec3 col = vec3(0.0);
    float through = 1.0;                            // fraction of light from behind still getting through
    // three sheets of the layer, nearest the camera first: above, in and below the mid-plane
    for (int k = 0; k < 3; k++) {
      float zeta = side * (1.0 - float(k)) * 1.15;
      float lr = lr0 + zeta * DISK_HR * lean.x;
      float ang = ang0 + zeta * DISK_HR * lean.y;
      float r = exp(lr);
      // the gas thins out toward the outer edge and stops at the ISCO, where it plunges
      float profile = smoothstep(uRin, uRin * 1.12, r) * (1.0 - smoothstep(0.62 * uRout, uRout, r));
      float rho = gas(lr, ang, zeta, uTime, fp);
      if (k == 1) rho += 0.9 * knots;               // the knots sit in the mid-plane
      float tau = DISK_OPACITY * path * (k == 1 ? 0.44 : 0.28) * rho * profile;
      float a = 1.0 - exp(-tau);
      col += through * a * diskGlow(r, g, heat) * (0.55 + 1.1 * min(rho, 1.8));
      through *= 1.0 - a;
    }
    return vec4(col, 1.0 - through);
  }
  if (rec.x < -1.5) return vec4(sky(rec.y, rec.z + uPhiCam), 1.0);
  return vec4(0.0, 0.0, 0.0, 1.0);
}

// Lay the nearer record over the one behind it. fa and fb are the size of this pixel in each
// record's disk coordinates (ln r, φ).
vec3 composite(vec4 a, vec4 b, vec2 fa, vec2 fb) {
  vec4 front = shadeLayer(a, fa);
  if (front.a > 0.995) return front.rgb;
  return front.rgb + (1.0 - front.a) * shadeLayer(b, fb).rgb;
}
`

/** Camera response: exposure, a filmic curve (Narkowicz's fit to ACES) and sRGB encoding */
const TONEMAP = /* glsl */ `
uniform float uExposure;
vec3 tonemap(vec3 c) {
  c *= uExposure;
  // hold the hue of very bright gas a little longer before the curve bleaches it to white
  float peak = max(max(c.r, c.g), c.b);
  if (peak > 1.0) c = mix(c, c / peak * (1.0 + log(peak)), 0.6);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`

export const SHADE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uRecord;
uniform sampler2D uRecordB;
in vec2 vUv;
out vec4 outColor;
${DISK_CONSTS}
${SHADE_CORE}
// Size of one pixel in a record's disk coordinates, from the neighbouring pixels' records. Along
// each screen axis it takes the smaller of the two one-sided steps, so at the edge of an image
// of the disk (where the pixel on one side holds something else) it uses the side that continues.
vec2 footprint(sampler2D tex, ivec2 p, vec4 c) {
  if (c.x <= 0.0) return vec2(0.0);
  ivec2 hi = textureSize(tex, 0) - 1;
  float lc = log(c.x);
  vec2 f = vec2(0.0);
  for (int axis = 0; axis < 2; axis++) {
    ivec2 d = axis == 0 ? ivec2(1, 0) : ivec2(0, 1);
    vec2 best = vec2(1e3);
    for (int sgn = -1; sgn <= 1; sgn += 2) {
      vec4 n = texelFetch(tex, clamp(p + d * sgn, ivec2(0), hi), 0);
      if (n.x <= 0.0) continue;
      float da = abs(n.y - c.y);
      vec2 step = vec2(abs(log(n.x) - lc), min(da, 6.2831853 - da));
      if (step.x + step.y < best.x + best.y) best = step;
    }
    if (best.x < 1e2) f += best;
  }
  return f;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uRecord, p, 0);
  vec4 b = texelFetch(uRecordB, p, 0);
  outColor = vec4(composite(a, b, footprint(uRecord, p, a), footprint(uRecordB, p, b)), 1.0);
}
`

/** Plain copy, used to stretch a coarse preview smoothly over the full-size image */
export const COPY_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = texture(uTex, vUv);
}
`

/**
 * Bloom, step down: halve the image with a wide 13-tap filter (Jimenez, "Next generation post
 * processing in Call of Duty: Advanced Warfare"), which keeps small bright clumps from flickering.
 */
export const BLOOM_DOWN_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;        // 1 / size of the source
in vec2 vUv;
out vec4 outColor;
vec3 tap(float x, float y) { return texture(uTex, vUv + uTexel * vec2(x, y)).rgb; }
void main() {
  vec3 c = tap(0.0, 0.0) * 0.125;
  c += (tap(-2.0, 2.0) + tap(2.0, 2.0) + tap(-2.0, -2.0) + tap(2.0, -2.0)) * 0.03125;
  c += (tap(0.0, 2.0) + tap(-2.0, 0.0) + tap(2.0, 0.0) + tap(0.0, -2.0)) * 0.0625;
  c += (tap(-1.0, 1.0) + tap(1.0, 1.0) + tap(-1.0, -1.0) + tap(1.0, -1.0)) * 0.125;
  outColor = vec4(c, 1.0);
}
`

/** Bloom, step up: this level's blur plus the wider blurs below it, enlarged with a tent filter */
export const BLOOM_UP_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uBase;    // this level
uniform sampler2D uWide;    // the accumulated wider levels, half this size
uniform vec2 uTexel;        // 1 / size of uWide
in vec2 vUv;
out vec4 outColor;
vec3 tap(float x, float y) { return texture(uWide, vUv + uTexel * vec2(x, y)).rgb; }
void main() {
  vec3 w = tap(0.0, 0.0) * 4.0;
  w += (tap(-1.0, 0.0) + tap(1.0, 0.0) + tap(0.0, -1.0) + tap(0.0, 1.0)) * 2.0;
  w += tap(-1.0, -1.0) + tap(1.0, -1.0) + tap(-1.0, 1.0) + tap(1.0, 1.0);
  outColor = vec4(texture(uBase, vUv).rgb + w / 16.0, 1.0);
}
`

/** Sharp image + glow → display colour */
export const FINAL_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomNorm;   // 1 / number of blur levels summed in uBloom
uniform float uBloomAmount;
in vec2 vUv;
out vec4 outColor;
${TONEMAP}
void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 glow = texture(uBloom, vUv).rgb * uBloomNorm;
  outColor = vec4(tonemap(mix(scene, glow, uBloomAmount)), 1.0);
}
`

/**
 * Edge smoothing (FXAA, after Timothy Lottes' fast approximate anti-aliasing): where neighbouring
 * pixels differ sharply, blend along the edge. Also adds half a level of dither, so the smooth
 * dark glow doesn't show bands on an 8-bit screen.
 */
export const FXAA_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 m = texture(uTex, vUv).rgb;
  float lNW = luma(texture(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb);
  float lNE = luma(texture(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb);
  float lSW = luma(texture(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
  float lSE = luma(texture(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb);
  float lM = luma(m);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec3 col = m;
  if (lMax - lMin > max(0.03, lMax * 0.125)) {
    vec2 dir = vec2((lSW + lSE) - (lNW + lNE), (lNW + lSW) - (lNE + lSE));
    float reduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), -6.0, 6.0) * uTexel;
    vec3 a = 0.5 * (texture(uTex, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture(uTex, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 b = 0.5 * a + 0.25 * (texture(uTex, vUv - dir * 0.5).rgb + texture(uTex, vUv + dir * 0.5).rgb);
    float lB = luma(b);
    col = (lB < lMin || lB > lMax) ? a : b;
  }
  vec3 p = vec3(gl_FragCoord.xy, 1.0);
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  col += (fract((p.x + p.y) * p.z) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}
`

/** Fallback for GPUs that can't render to float textures: trace and shade in one pass, no glow */
export const COMBINED_FRAG = /* glsl */ `#version 300 es
precision highp float;
${DISK_CONSTS}
${TRACE_CORE}
${SHADE_CORE.replace('uniform float uA;', '').replace('uniform float uRin;', '').replace('uniform float uRout;', '')}
${TONEMAP}
out vec4 outColor;
// pixel size in a record's disk coordinates, from screen-space derivatives
vec2 footprint(vec4 rec) {
  float lr = log(max(rec.x, 1e-3));
  return vec2(fwidth(lr), length(vec2(fwidth(cos(rec.y)), fwidth(sin(rec.y)))));
}
void main() {
  vec4 a, b;
  trace(gl_FragCoord.xy, a, b);
  outColor = vec4(tonemap(composite(a, b, footprint(a), footprint(b))), 1.0);
}
`
