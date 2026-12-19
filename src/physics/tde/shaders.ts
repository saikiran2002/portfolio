/**
 * GLSL for drawing the debris of a disrupted star (WebGL2).
 *
 * Every particle is a small blob of glowing gas. Where it appears on screen is decided by the
 * Kerr lens map (lensmap.ts): a 3D texture that says, for a point anywhere near the hole, from
 * which direction its light reaches the camera, along the direct path (layer 0) and along the
 * path that swings round the far side of the hole (layer 1, the second image). The vertex shader
 * looks the particle up in that map, exactly as lensImage() does on the CPU.
 *
 * The map's slope also says how the blob's image is stretched, so each blob is drawn as the
 * ellipse a small sphere is really imaged into. Lensing keeps surface brightness and changes
 * apparent size, so magnified images come out brighter by the right amount without further ado.
 *
 * Colour and brightness: a blackbody at the gas temperature, shifted by the redshift factor
 * g = ν_seen/ν_emitted and brightened by g⁴, the same law the disk follows. g comes from the
 * photon's momentum at the particle (stored in the map) and the particle's own 4-velocity.
 *
 * Stellar gas is opaque: what you see of it is its surface, as bright as its temperature makes
 * it, however much or little gas lies behind. So the blobs are not simply added up. They are
 * first drawn into a buffer of their own that sums their optical depth τ (and their colours
 * weighted by τ); a second step turns that into light, colour × (1 − e^(−τ)). A star then shows
 * as an evenly bright disc, a stretched stream as an evenly bright thread, and gas that has
 * thinned out enough becomes see-through and fades.
 *
 * Light that has to pass through the disk on its way to the camera is dimmed by the gas, and
 * debris in front of the disk hides the disk behind it (a planet crossing the disk shows as a
 * dark dot).
 *
 * Each simulated piece stands for a stretch of gas, not a point: it is drawn as several smaller
 * blobs ("children"). The children are spread in space, before the lens-map lookup, along the
 * line to the piece's neighbour in the stream when that neighbour is close, otherwise round the
 * piece itself, so the stream shows as one continuous body. A few are tiny, brighter and more
 * scattered: the fine spray seen where gas is thin. Their optical depth and brightness are
 * modulated by a fixed 3D noise pattern that belongs to each piece of gas (so the pattern travels
 * with the flow and changes slowly): turbulent, smoky edges. The light of a piece is shared
 * among its children. Where the gas is thick, the light step averages the summed optical depth
 * and colour over a few texels, so it reads as one body of smoke rather than overlapping blobs.
 */

export const DEBRIS_VERT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler3D;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPos;      // r, θ, φ, p_r
layout(location = 2) in vec4 aMom;      // p_θ, E, L, light (area in M² × weight)
layout(location = 3) in vec3 aLook;     // temperature in K, blob radius in M, time gap to the next piece of stream
layout(location = 4) in vec4 aNb;       // the stream neighbour's r, θ, φ (r < 0: none), and the piece's own number
uniform sampler3D uLens;
uniform sampler3D uNoise;
uniform float uChildren;    // blobs drawn per piece
uniform float uTime;        // M, for the slow change of the turbulence pattern
uniform sampler2D uRecord;
uniform sampler2D uRecordB;
uniform vec3 uLensDim;      // nodes per chart side, nodes along ln r, layers
uniform vec2 uLensLn;       // ln r of the first and last node
uniform float uLayer;
uniform float uA;
uniform float uRcam;
uniform float uThcam;
uniform float uTanHalfFov;
uniform float uPhiCam;
uniform float uDoppler;
uniform float uRin;
uniform float uRout;
uniform float uTpeak;
uniform float uGain;
uniform float uOpacity;     // optical depth of the intact star, averaged over its disc
uniform float uFade;
uniform vec2 uRes;          // size of the picture being drawn into, pixels
out vec2 vLocal;
out vec4 vColor;            // colour (scaled down to fit the buffer) and peak optical depth
out float vFront;           // how much of the blob is in front of the disk's gas (1 = all of it)

const float PI = 3.14159265;
const float REACH = 1.7107963;   // CHART_REACH of lensmap.ts
const float CUT = 2.6;           // blobs are drawn out to this many standard deviations

vec3 blackbody(float T) {
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047), 0.0, 1.0);
  c.g = T <= 66.0 ? clamp(0.3900816 * log(T) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(T - 60.0, -0.0755148), 0.0, 1.0);
  c.b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.5432068 * log(T - 10.0) - 1.1962541, 0.0, 1.0));
  return c;
}

// how much light gets through the disk where a ray crosses it at radius r
float through(float r) {
  float profile = smoothstep(uRin, uRin * 1.12, r) * (1.0 - smoothstep(0.62 * uRout, uRout, r));
  return exp(-0.7 * profile);
}

vec3 hash3(float x) {
  vec3 p = fract(vec3(x * 0.1031, x * 0.1030, x * 0.0973));
  p += dot(p, p.yxz + 33.33);
  return 2.0 * fract((p.xxy + p.yxx) * p.zyx) - 1.0;
}

vec3 cartesian(float r, float th, float ph) {
  return r * vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
}

void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // off screen unless everything below works out
  vLocal = vec2(0.0);
  vColor = vec4(0.0);
  float light = aMom.w;
  if (light <= 0.0 || uLayer >= uLensDim.z) return;

  // ---- which child of its piece this blob is, and where in space it sits ----
  float C = max(uChildren, 1.0);
  float child = float(gl_InstanceID) - C * floor(float(gl_InstanceID) / C + 1e-4);
  float seed = aNb.w;
  vec3 h = hash3(seed * 1.618 + child * 7.31 + 3.7);
  bool spray = child > 0.5 && fract(seed * 0.7548 + child * 0.5698) < 0.18;
  vec3 Pw = cartesian(aPos.x, aPos.y, aPos.z);
  float s = aLook.y;
  if (child > 0.5) {
    if (aNb.x > 0.0) Pw = mix(Pw, cartesian(aNb.x, aNb.y, aNb.z), clamp((child + 0.5 * h.x) / C, 0.0, 1.0));
    Pw += h * s * (spray ? 2.2 : aNb.x > 0.0 ? 0.6 : 0.4);
  }
  float r = length(Pw);
  if (!(r > 0.0)) return;
  // gas fades out as it reaches the horizon (its light is redshifted away there)
  light *= smoothstep(1.1, 1.6, r / (1.0 + sqrt(max(1.0 - uA * uA, 0.0))));
  if (light <= 0.0) return;
  float th = acos(clamp(Pw.z / r, -1.0, 1.0));
  float phW = atan(Pw.y, Pw.x);
  // the turbulence pattern this piece of gas carries with it
  vec3 nc = fract(vec3(seed * 0.0731, seed * 0.01937, seed * 0.00513) + h * 0.015) + vec3(0.0, 0.0, uTime * 0.0015);
  vec4 nz = texture(uNoise, nc);
  float smoke = 0.25 + 1.5 * smoothstep(0.2, 0.8, nz.x);
  float flick = 0.88 + 0.24 * nz.y;
  s *= spray ? 0.3 : 1.0;
  light *= (spray ? 0.1 : 1.0) * smoke / C;
  float n = uLensDim.x;
  float nr = uLensDim.y;
  float a = uA;
  float D = uRcam;

  // ---- where is the point, seen from the hole, relative to the camera direction ----
  float ph = phW - uPhiCam;
  float sc = sin(uThcam), cc = cos(uThcam);
  float sn = max(sin(th), 1e-4), cs = cos(th);
  vec3 p = vec3(sn * cos(ph), sn * sin(ph), cs);
  float cpsi = clamp(p.x * sc + p.z * cc, -1.0, 1.0);
  float psi = acos(cpsi);
  vec2 e = vec2(p.y, -cc * p.x + sc * p.z);
  float el = length(e);
  e = el > 1e-5 ? e / el : vec2(1.0, 0.0);
  vec2 et = vec2(-e.y, e.x);
  float chart = psi < 0.5 * PI ? 0.0 : 1.0;
  float rho = chart > 0.5 ? PI - psi : psi;

  // ---- look it up in the lens map (trilinear, by hand: empty nodes must not be blended in) ----
  float half_ = 0.5 * (n - 1.0);
  float kq = half_ / REACH;
  vec2 f = half_ + rho * e * kq;
  float kr = (nr - 1.0) / (uLensLn.y - uLensLn.x);
  float fu = (log(r) - uLensLn.x) * kr;
  if (fu < 0.0 || fu > nr - 1.0) return;
  float iu = min(floor(fu), nr - 2.0);
  vec2 i2 = clamp(floor(f), 0.0, n - 2.0);
  vec3 w = vec3(f - i2, fu - iu);
  ivec3 o = ivec3(int(i2.x), int(i2.y), int((uLayer * 2.0 + chart) * nr + iu));
  vec4 c000 = texelFetch(uLens, o, 0);
  vec4 c100 = texelFetch(uLens, o + ivec3(1, 0, 0), 0);
  vec4 c010 = texelFetch(uLens, o + ivec3(0, 1, 0), 0);
  vec4 c110 = texelFetch(uLens, o + ivec3(1, 1, 0), 0);
  vec4 c001 = texelFetch(uLens, o + ivec3(0, 0, 1), 0);
  vec4 c101 = texelFetch(uLens, o + ivec3(1, 0, 1), 0);
  vec4 c011 = texelFetch(uLens, o + ivec3(0, 1, 1), 0);
  vec4 c111 = texelFetch(uLens, o + ivec3(1, 1, 1), 0);
  float lowest = min(min(min(c000.x, c100.x), min(c010.x, c110.x)), min(min(c001.x, c101.x), min(c011.x, c111.x)));
  if (lowest < -5000.0) return;                 // no light path from here to the camera
  vec4 x00 = mix(c000, c100, w.x), x10 = mix(c010, c110, w.x);
  vec4 x01 = mix(c001, c101, w.x), x11 = mix(c011, c111, w.x);
  vec4 y0 = mix(x00, x10, w.y), y1 = mix(x01, x11, w.y);
  vec4 v = mix(y0, y1, w.z);
  // slopes of the image position along the map's three axes
  vec2 dfx = mix(mix(c100.xy - c000.xy, c110.xy - c010.xy, w.y), mix(c101.xy - c001.xy, c111.xy - c011.xy, w.y), w.z);
  vec2 dfy = mix(x10.xy - x00.xy, x11.xy - x01.xy, w.z);
  vec2 dfu = y1.xy - y0.xy;

  // image offset from the screen centre as an impact parameter, b = D sin α (cos β, sin β), and
  // how far it moves per unit of length the point is moved: towards the chart's rim, round the
  // chart's centre, and outward in r
  vec2 b = v.xy;
  // straight-line distance from the camera: gas about to brush past the lens is faded out, as a
  // camera's near limit would do, instead of filling the picture with a few giant blobs
  float d2 = D * D + r * r - 2.0 * D * r * cpsi;
  float d = sqrt(d2);
  // (begun well before the camera: a lone blob a few M away would otherwise show as a large soft disc)
  float near = smoothstep(0.45 * D, 0.75 * D, d);
  if (near <= 0.0) return;
  float sinRho = max(sin(rho), 1e-3);
  vec2 Jp = (dfx * e.x + dfy * e.y) * kq / r;
  vec2 Jt = (dfx * et.x + dfy * et.y) * kq * rho / (r * sinRho);
  vec2 Jr = dfu * kr / r;
  if (uLayer < 0.5) {
    // the direct image is stored as its difference from the straight-line image: add that back
    if (r * cpsi > D - 2.0) return;             // beside or behind the camera
    float sp = sin(psi);
    b += (D * r * sp / d) * e;
    Jp += (chart > 0.5 ? -1.0 : 1.0) * (D * (cpsi * d2 - D * r * sp * sp) / (d2 * d)) * e;
    Jt += (D / d) * et;
    Jr += (D * D * sp * (D - r * cpsi) / (d2 * d)) * e;
  }
  float sinA = length(b) / D;
  if (sinA > 0.9) return;
  float cosA = sqrt(1.0 - sinA * sinA);
  float kS = 1.0 / (D * cosA * uTanHalfFov);     // impact parameter → screen (half-heights)
  vec2 centre = b * kS;
  float aspect = uRes.x / uRes.y;
  if (abs(centre.y) > 1.25 || abs(centre.x) > 1.25 * aspect) return;

  // ---- redshift: photon momentum at the point (E = 1) against the gas's 4-velocity ----
  float r2a = r * r + a * a;
  float Dl = r * r - 2.0 * r + a * a;
  float sig = r * r + a * a * cs * cs;
  // the photon's angular momentum is fixed by the direction it arrives from
  float sigC = D * D + a * a * cc * cc;
  float DlC = D * D - 2.0 * D + a * a;
  float AC = (D * D + a * a) * (D * D + a * a) - a * a * DlC * sc * sc;
  float pph = -sqrt(AC / sigC) * sc * b.x / D;
  float Lph = pph / (sqrt(sigC * DlC / AC) + (2.0 * a * D / AC) * pph);
  float kr_ = v.z * r2a / Dl;
  float kth = v.w;
  float E = aMom.y, L = aMom.z;
  float P = E * r2a - a * L;
  float T = L / sn - a * E * sn;
  float ut = (r2a * P / Dl + a * T * sn) / sig;
  float ur = Dl * aPos.w / sig;
  float uth = aMom.x / sig;
  float uph = (a * P / Dl + T / sn) / sig;
  float ginv = ut - kr_ * ur - kth * uth - Lph * uph;
  float g = ginv > 1e-3 ? min(1.0 / ginv, 4.0) : 0.0;
  g = mix(1.0, g, uDoppler);

  // ---- the blob's image: an ellipse with the covariance s² J Jᵀ ----
  float sxx = s * s * (Jp.x * Jp.x + Jt.x * Jt.x + Jr.x * Jr.x);
  float sxy = s * s * (Jp.x * Jp.y + Jt.x * Jt.y + Jr.x * Jr.y);
  float syy = s * s * (Jp.y * Jp.y + Jt.y * Jt.y + Jr.y * Jr.y);
  float area = sqrt(max(sxx * syy - sxy * sxy, 1e-24));
  // A piece of the returning stream stands for the whole stretch of stream up to the next piece:
  // draw it out along its motion by the distance it covers in that time, so the stream shows as
  // a thread instead of a row of beads. The light it carries stays the same.
  // (Not needed where the gap to the next piece is already filled by blobs along the stream.)
  float len = 0.0;
  if (aLook.z > 0.0 && aNb.x <= 0.0) {
    vec3 thHat = vec3(cs * cos(ph), cs * sin(ph), -sn);
    vec3 phHat = vec3(-sin(ph), cos(ph), 0.0);
    vec3 vel = (ur * p + r * uth * thHat + r * sn * uph * phHat) / ut;
    float speed = length(vel);
    len = min(aLook.z * speed, 0.6);
    if (len > s) {
      vec3 j1 = vec3(0.0, 1.0, 0.0), j2 = vec3(-cc, 0.0, sc);
      vec3 vh = vel / speed;
      float vRho = (chart > 0.5 ? -1.0 : 1.0) * dot(vh, cpsi * (e.x * j1 + e.y * j2) - sin(psi) * vec3(sc, 0.0, cc));
      vec2 wv = Jp * vRho + Jt * dot(vh, et.x * j1 + et.y * j2) + Jr * dot(vh, p);
      float extra = len * len - s * s;
      sxx += extra * wv.x * wv.x;
      sxy += extra * wv.x * wv.y;
      syy += extra * wv.y * wv.y;
    }
  }
  float mean = 0.5 * (sxx + syy), diff = 0.5 * (sxx - syy);
  float rad = sqrt(diff * diff + sxy * sxy);
  float s1 = sqrt(max(mean + rad, 1e-12));
  float s2 = sqrt(max(mean - rad, 1e-12));
  float ang = rad > 1e-12 ? 0.5 * atan(2.0 * sxy, sxx - syy) : 0.0;
  // never thinner than a pixel can show, never absurdly large; keep the total light when clamped
  float px = 0.5 * uRes.y * kS;                  // pixels per unit of impact parameter
  // The stretch is the map's slope at the blob's centre, which stops being a fair description
  // once a blob is stretched across a large part of the picture: limit it to a few times the
  // blob's plain size along the stretch (lensing draws things out into arcs), and across it to
  // less than that for blobs that are large to begin with.
  float zoom = uLayer < 0.5 ? max(1.0, D / d) : 1.0;
  float limit = 0.022 * uRes.y / px;
  float most = min(limit, min(4.0 * s, max(1.4 * s, 0.15)) * zoom);
  float least = min(0.8 / px, most);
  float t1 = clamp(s1, least, min(limit, max(4.0 * s, 1.5 * len) * zoom));
  float t2 = clamp(s2, least, most);
  float amp = min(area / (t1 * t2), 3.0);

  // ---- gas of the disk in the way ----
  float seen = 1.0;
  ivec2 size = textureSize(uRecord, 0);
  vec2 uv = clamp(vec2(centre.x / aspect, centre.y) * 0.5 + 0.5, 0.0, 0.9999);
  ivec2 pix = ivec2(uv * vec2(size));
  vec4 ra = texelFetch(uRecord, pix, 0);
  if (ra.x > 0.0) {
    // angle from the camera direction to where the ray crosses the disk, against the point's own
    float psiA = acos(clamp(sc * cos(ra.y), -1.0, 1.0));
    if (uLayer > 0.5 || psiA < psi) seen *= through(ra.x);
    vec4 rb = texelFetch(uRecordB, pix, 0);
    if (rb.x > 0.0) {
      float psiB = acos(clamp(sc * cos(rb.y), -1.0, 1.0));
      if (uLayer > 0.5 ? psiB > psi : (psiB < psi && psiB > psiA)) seen *= through(rb.x);
    }
  }

  // ---- colour ----
  float Tk = aLook.x;
  vec3 bb = pow(blackbody(Tk * g), vec3(2.2));
  // cool gas is pushed toward a deeper red than a display's white balance would leave it, so that
  // the range from white-hot to cool, thinned-out gas reads on screen
  bb = mix(vec3(dot(bb, vec3(0.2126, 0.7152, 0.0722))), bb, mix(1.6, 1.25, smoothstep(2500.0, 5000.0, Tk * g)));
  // σT⁴ g⁴, compressed for display; the very hottest gas is held below a ceiling so that a few
  // pieces cannot outshine the whole stream
  float I = uGain * pow(pow(Tk / uTpeak, 4.0) * pow(g, 4.0), 0.85);
  I = I / (1.0 + I / 5.0) * flick * (spray ? 1.4 : 1.0);
  // light = the blob's share of the star's disc area: over the intact star τ averages uOpacity
  // Gas stretched so thin that it has cooled to the floor (STREAM_FLOOR in engine.ts) has also
  // recombined and lost most of its opacity: it shows as a faint red haze, not a dark curtain.
  float thin = mix(0.12, 1.0, smoothstep(2000.0, 2800.0, Tk));
  float tau = uOpacity * uFade * near * amp * thin * light / (6.2831853 * s * s);
  vColor = vec4(max(bb, 0.0) * I * seen * 0.125, tau);
  vFront = seen;

  vec2 ax1 = vec2(cos(ang), sin(ang));
  vec2 ax2 = vec2(-ax1.y, ax1.x);
  vec2 ndc = centre + (ax1 * t1 * aCorner.x + ax2 * t2 * aCorner.y) * CUT * kS;
  gl_Position = vec4(ndc.x / aspect, ndc.y, 0.0, 1.0);
  vLocal = aCorner * CUT;
}
`

export const DEBRIS_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vLocal;
in vec4 vColor;
in float vFront;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outBlock;
void main() {
  // a Gaussian blob of optical depth, taken smoothly to zero at the edge of its quad
  float tau = vColor.a * (exp(-0.5 * dot(vLocal, vLocal)) - 0.034);
  if (tau <= 0.0) discard;
  outColor = vec4(vColor.rgb * tau, tau);
  // the part of it that stands in front of the disk hides what is behind it
  outBlock = vec4(tau * vFront, 0.0, 0.0, 0.0);
}
`

/** Turns the summed optical depth and τ-weighted colour of the debris into light */
export const DEBRIS_LIGHT_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uBlock;
uniform float uFlare;       // 0 … 1: how much orbital energy the gas is turning into heat right now
uniform float uSmooth;      // radius of the smoothing of thick gas, in texels (0: off)
in vec2 vUv;
out vec4 outColor;

// twelve points spread over a disc (two rings, turned against each other)
const vec2 TAPS[12] = vec2[12](
  vec2(0.5, 0.0), vec2(0.25, 0.433), vec2(-0.25, 0.433), vec2(-0.5, 0.0), vec2(-0.25, -0.433), vec2(0.25, -0.433),
  vec2(0.866, 0.5), vec2(0.0, 1.0), vec2(-0.866, 0.5), vec2(-0.866, -0.5), vec2(0.0, -1.0), vec2(0.866, -0.5));

void main() {
  vec4 d = texture(uTex, vUv);
  // Where the gas is thick, the individual blobs it is drawn with would show as overlapping
  // streaks. Gas is not made of blobs: there the summed optical depth and colour are averaged
  // over a few texels, so it reads as one body of smoke. Thin gas (the spray, faint wisps) is
  // left sharp.
  if (uSmooth > 0.0) {
    vec2 px = uSmooth / vec2(textureSize(uTex, 0));
    // a different turn of the pattern at every pixel, so the average has no ring structure
    float t = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    mat2 rot = mat2(cos(t), sin(t), -sin(t), cos(t));
    vec4 sum = d;
    for (int k = 0; k < 12; k++) sum += texture(uTex, vUv + rot * TAPS[k] * px);
    sum /= 13.0;
    d = mix(d, sum, 0.85 * smoothstep(0.3, 3.0, max(d.a, sum.a)));
  }
  // Limb darkening: where the gas is thick you look straight into its hotter, deeper layers;
  // near its edge you see only the cooler outer ones. Centre to edge about 2 to 1, as on the Sun.
  float limb = 0.62 + 0.76 * clamp(log(1.0 + d.a) / 3.7, 0.0, 1.0);
  // alpha = how much of the picture behind shows through (the scene is multiplied by it)
  vec3 c = d.a > 1e-6 ? d.rgb / d.a * (1.0 - exp(-d.a)) * limb * 8.0 : vec3(0.0);
  // never let a bad value into the picture: the bloom would spread it over everything
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  // while the gas is giving up orbital energy fast, its hottest parts shine far above the rest
  // (well past 1 in this buffer, so the bloom spreads them into a flare)
  float peak = max(c.r, max(c.g, c.b));
  c *= 1.0 + uFlare * 1.5 * smoothstep(0.6, 2.5, peak);
  float block = texture(uBlock, vUv).r;
  outColor = vec4(c, isnan(block) ? 1.0 : exp(-block));
}
`
