var pe=Object.defineProperty;var ge=(o,e,s)=>e in o?pe(o,e,{enumerable:!0,configurable:!0,writable:!0,value:s}):o[e]=s;var x=(o,e,s)=>ge(o,typeof e!="symbol"?e+"":e,s);import{j as r,r as w,u as ve,c as xe}from"./styles-Crsl2a9R.js";const be=[[],[1/5],[3/40,9/40],[44/45,-56/15,32/9],[19372/6561,-25360/2187,64448/6561,-212/729],[9017/3168,-355/33,46732/5247,49/176,-5103/18656],[35/384,0,500/1113,125/192,-2187/6784,11/84]],Te=[0,1/5,3/10,4/5,8/9,1,1],we=[35/384,0,500/1113,125/192,-2187/6784,11/84,0],Ee=[5179/57600,0,7571/16695,393/640,-92097/339200,187/2100,1/40];function le(o,e,s,a,t={}){var T;const i=e.length,n=t.rtol??1e-8,c=t.atol??1e-10,h=t.hMax??Math.abs(a-s),p=t.maxSteps??1e5,v=Math.sign(a-s)||1;let m=Math.min(t.h0??Math.abs(a-s)/100,h)*v;const d=Array.from({length:7},()=>new Float64Array(i)),l=new Float64Array(i),f=new Float64Array(i);let g=s;o(g,e,d[0]);for(let R=0;R<p&&v*(a-g)>0;R++){v*(g+m-a)>0&&(m=a-g);for(let b=1;b<7;b++){for(let y=0;y<i;y++){let A=e[y];for(let _=0;_<b;_++)A+=m*be[b][_]*d[_][y];l[y]=A}o(g+Te[b]*m,l,d[b])}let M=0;for(let b=0;b<i;b++){let y=e[b],A=e[b];for(let j=0;j<7;j++)y+=m*we[j]*d[j][b],A+=m*Ee[j]*d[j][b];f[b]=y;const _=c+n*Math.max(Math.abs(e[b]),Math.abs(y));M=Math.max(M,Math.abs(y-A)/_)}if((M<=1||Math.abs(m)<1e-14)&&(g+=m,e.set(f),d[0].set(d[6]),(T=t.onStep)!=null&&T.call(t,g,e)))return g;const D=M===0?5:Math.min(5,Math.max(.2,.9*Math.pow(M,-.2)));m=v*Math.min(Math.abs(m*D),h)}return g}function Y(o,e=!0){const s=1+Math.cbrt(1-o*o)*(Math.cbrt(1+o)+Math.cbrt(1-o)),a=Math.sqrt(3*o*o+s*s),t=Math.sqrt((3-s)*(3+s+2*a));return e?3+a-t:3+a+t}function ee(o,e=!0){return 2*(1+Math.cos(2/3*Math.acos(e?-o:o)))}function ye(o,e){const s=Math.sqrt(o);return(1-2/o+e/(o*s))/Math.sqrt(1-3/o+2*e/(o*s))}const ce=(o,e)=>1/(Math.pow(o,1.5)+e);function G(o){const e=Math.sqrt(1-o*o),s=Y(o,!0);return{horizon:1+e,innerHorizon:1-e,ergosphere:2,iscoPrograde:s,iscoRetrograde:Y(o,!1),photonPrograde:ee(o,!0),photonRetrograde:ee(o,!1),efficiency:1-ye(s,o)}}function Re(o,e,s){const a=ce(o,e),t=-(1-2/o),i=-2*e/o,n=o*o+e*e+2*e*e/o,c=-(t+2*i*a+n*a*a);return c<=0?0:1/(1/Math.sqrt(c)*(1-a*s))}function he(o,e){return(s,a,t)=>{const i=a[0],n=a[1],c=a[3],h=a[4];let p=Math.sin(n);Math.abs(p)<1e-9&&(p=p<0?-1e-9:1e-9);const v=Math.cos(n),m=i*i-2*i+o*o,d=2*i-2,l=i*i+o*o-o*e,f=e/p-o*p,g=-e*v/(p*p)-o*v;t[0]=m*c,t[1]=h,t[2]=o*l/m+f/p,t[3]=-.5*(d*c*c-4*i*l/m+l*l*d/(m*m)),t[4]=-f*g}}function ke(o,e,s,a,t,i){const n=Math.sin(s),c=Math.cos(s),h=e*e+o*o*c*c,p=e*e-2*e+o*o,v=(e*e+o*o)**2-o*o*p*n*n,m=Math.sqrt(h*p/v),d=2*o*e/v,l=Math.sqrt(h/p)*a,f=Math.sqrt(h)*t,g=Math.sqrt(v/h)*n*i,T=m+d*g;return{L:g/T,state:Float64Array.from([e,s,0,l/T,f/T])}}function Me(o,e,s=30,a=40){const t=Math.hypot(s,e),i=Math.atan2(e,s),n=e,c=t*t-2*t+o*o,h=t*t+o*o-o*n,p=n-o,v=h*h/c-p*p;if(v<0)return{fate:"escape",path:[]};const m=Float64Array.from([t,Math.PI/2,i,-Math.sqrt(v/c),0]),d=1+Math.sqrt(1-o*o),l=[[s,e]];let f="escape";return le(he(o,n),m,0,50,{rtol:1e-9,atol:1e-11,h0:1e-4,hMax:.05,maxSteps:2e4,onStep:(g,T)=>{if(l.push([T[0]*Math.cos(T[2]),T[0]*Math.sin(T[2])]),T[0]<d*1.01)return f="horizon",!0;if(T[0]>a&&T[3]>0)return!0}}),{fate:f,path:l}}function K(o,e,s){const a=o.spin,t=Math.tan(o.fov*Math.PI/360),i=[-1,-s*t,e*o.aspect*t],n=Math.hypot(i[0],i[1],i[2]),{L:c,state:h}=ke(a,o.distance,o.inclination*Math.PI/180,1/n,-i[1]/n,-i[2]/n),p=Y(a,!0),v=1+Math.sqrt(1-a*a),m=Math.max(o.distance*1.6,50),d={kind:"horizon",r:0,cosPhi:0,g:0,order:0};let l=h[0],f=h[1],g=h[2];return le(he(a,c),h,0,-200,{rtol:1e-7,atol:1e-9,h0:1e-4,hMax:.002,maxSteps:4e4,onStep:(T,R)=>{const M=Math.cos(f),D=Math.cos(R[1]);if(M*D<=0&&M!==D){const b=M/(M-D),y=l+(R[0]-l)*b;if(y>p&&y<o.diskOuter){const A=g+(R[2]-g)*b,_=f+(R[1]-f)*b;return d.kind="disk",d.r=y,d.cosPhi=Math.cos(A)*Math.sign(Math.sin(_)),d.g=Re(y,a,c),!0}d.order++}if(R[0]<v*1.01+.005)return!0;if(R[0]>m&&R[0]>l)return d.kind="sky",!0;l=R[0],f=R[1],g=R[2]}}),d}const Ae=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Z=`
const float DISK_HR = 0.024;      // half-thickness of the gas layer as a fraction of its radius
`,de=`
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
`,Se=`#version 300 es
precision highp float;
${Z}
${de}
layout(location = 0) out vec4 outA;
layout(location = 1) out vec4 outB;
void main() {
  trace(gl_FragCoord.xy, outA, outB);
}
`,ue=`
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

// Thermal glow of the gas at radius r, seen with redshift factor g
vec3 diskGlow(float r, float g) {
  float F = diskFlux(r) / diskFlux(uRin * 49.0 / 36.0); // normalised at the flux peak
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
      col += through * a * diskGlow(r, g) * (0.55 + 1.1 * min(rho, 1.8));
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
`,fe=`
uniform float uExposure;
vec3 tonemap(vec3 c) {
  c *= uExposure;
  // hold the hue of very bright gas a little longer before the curve bleaches it to white
  float peak = max(max(c.r, c.g), c.b);
  if (peak > 1.0) c = mix(c, c / peak * (1.0 + log(peak)), 0.6);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`,_e=`#version 300 es
precision highp float;
uniform sampler2D uRecord;
uniform sampler2D uRecordB;
in vec2 vUv;
out vec4 outColor;
${Z}
${ue}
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
`,Fe=`#version 300 es
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = texture(uTex, vUv);
}
`,Pe=`#version 300 es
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
`,De=`#version 300 es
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
`,je=`#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomNorm;   // 1 / number of blur levels summed in uBloom
uniform float uBloomAmount;
in vec2 vUv;
out vec4 outColor;
${fe}
void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 glow = texture(uBloom, vUv).rgb * uBloomNorm;
  outColor = vec4(tonemap(mix(scene, glow, uBloomAmount)), 1.0);
}
`,Ce=`#version 300 es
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
`,Ne=`#version 300 es
precision highp float;
${Z}
${de}
${ue.replace("uniform float uA;","").replace("uniform float uRin;","").replace("uniform float uRout;","")}
${fe}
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
`,me={spin:.9,inclination:82,azimuth:0,distance:28,diskOuter:14,fov:42,doppler:!0,exposure:2.4,speed:6},Ue=4600,Le=.14,te=42e5,H=class H{constructor(e){x(this,"gl");x(this,"progressive");x(this,"params",{...me});x(this,"progress",0);x(this,"trace");x(this,"shade");x(this,"combined");x(this,"copy");x(this,"bloomDown");x(this,"bloomUp");x(this,"final");x(this,"fxaa");x(this,"low",null);x(this,"mid",null);x(this,"high",null);x(this,"scene",null);x(this,"lowHdr",null);x(this,"midHdr",null);x(this,"ldr",null);x(this,"down",[]);x(this,"up",[]);x(this,"noise");x(this,"economy",!1);x(this,"autoEconomy",!0);x(this,"slowFrames",0);x(this,"lastFrame",0);x(this,"lowDirty",!0);x(this,"midCursor",0);x(this,"cursor",0);x(this,"interacting",!1);x(this,"combinedDirty",!0);x(this,"simTime",0);x(this,"quality",1);this.canvas=e;const s=e.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance"});if(!s)throw new Error("WebGL2 is not available");this.gl=s,this.progressive=!!s.getExtension("EXT_color_buffer_float");const a=s.createVertexArray();s.bindVertexArray(a);const t=s.createBuffer();s.bindBuffer(s.ARRAY_BUFFER,t),s.bufferData(s.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),s.STATIC_DRAW),this.progressive?(this.trace=this.program(Se),this.shade=this.program(_e),this.copy=this.program(Fe),this.bloomDown=this.program(Pe),this.bloomUp=this.program(De),this.final=this.program(je),this.fxaa=this.program(Ce)):this.combined=this.program(Ne),this.noise=this.makeNoise(),this.quality=matchMedia("(max-width: 700px), (pointer: coarse)").matches?.75:1}program(e){const s=this.gl,a=(c,h)=>{const p=s.createShader(c);if(s.shaderSource(p,h),s.compileShader(p),!s.getShaderParameter(p,s.COMPILE_STATUS))throw new Error(s.getShaderInfoLog(p)??"shader error");return p},t=s.createProgram();if(s.attachShader(t,a(s.VERTEX_SHADER,Ae)),s.attachShader(t,a(s.FRAGMENT_SHADER,e)),s.bindAttribLocation(t,0,"aPos"),s.linkProgram(t),!s.getProgramParameter(t,s.LINK_STATUS))throw new Error(s.getProgramInfoLog(t)??"link error");s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,0,0);const i={},n=s.getProgramParameter(t,s.ACTIVE_UNIFORMS);for(let c=0;c<n;c++){const h=s.getActiveUniform(t,c).name;i[h]=s.getUniformLocation(t,h)}return{prog:t,u:i}}makeNoise(){const e=this.gl,s=32,a=new Float32Array(s*s*s*4);let t=2654435769;for(let n=0;n<a.length;n++){t=t+1831565813|0;let c=Math.imul(t^t>>>15,1|t);c=c+Math.imul(c^c>>>7,61|c)^c,a[n]=((c^c>>>14)>>>0)/4294967296}const i=e.createTexture();return e.bindTexture(e.TEXTURE_3D,i),e.texImage3D(e.TEXTURE_3D,0,e.RGBA16F,s,s,s,0,e.RGBA,e.FLOAT,a),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_T,e.REPEAT),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_R,e.REPEAT),i}makeTarget(e,s){const a=this.gl,t=()=>{const h=a.createTexture();return a.bindTexture(a.TEXTURE_2D,h),a.texImage2D(a.TEXTURE_2D,0,a.RGBA32F,e,s,0,a.RGBA,a.FLOAT,null),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),h},i=t(),n=t(),c=a.createFramebuffer();return a.bindFramebuffer(a.FRAMEBUFFER,c),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT0,a.TEXTURE_2D,i,0),a.framebufferTexture2D(a.FRAMEBUFFER,a.COLOR_ATTACHMENT1,a.TEXTURE_2D,n,0),a.drawBuffers([a.COLOR_ATTACHMENT0,a.COLOR_ATTACHMENT1]),a.bindFramebuffer(a.FRAMEBUFFER,null),{tex:i,texB:n,fbo:c,w:e,h:s}}freeTarget(e){e&&(this.gl.deleteTexture(e.tex),this.gl.deleteTexture(e.texB),this.gl.deleteFramebuffer(e.fbo))}makeColor(e,s,a){const t=this.gl,i=t.createTexture();t.bindTexture(t.TEXTURE_2D,i),a?t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,e,s,0,t.RGBA,t.HALF_FLOAT,null):t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,e,s,0,t.RGBA,t.UNSIGNED_BYTE,null),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);const n=t.createFramebuffer();return t.bindFramebuffer(t.FRAMEBUFFER,n),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,i,0),t.clearColor(0,0,0,1),t.clear(t.COLOR_BUFFER_BIT),t.bindFramebuffer(t.FRAMEBUFFER,null),{tex:i,fbo:n,w:e,h:s}}freeColor(e){e&&(this.gl.deleteTexture(e.tex),this.gl.deleteFramebuffer(e.fbo))}freeAll(){this.freeTarget(this.low),this.freeTarget(this.mid),this.freeTarget(this.high);for(const e of[this.scene,this.lowHdr,this.midHdr,this.ldr,...this.down,...this.up])this.freeColor(e);this.low=this.mid=this.high=null,this.scene=this.lowHdr=this.midHdr=this.ldr=null,this.down=[],this.up=[]}resize(e,s){const a=Math.min(window.devicePixelRatio||1,2),t=Math.max(64,Math.round(e*a*this.quality)),i=Math.max(64,Math.round(s*a*this.quality));if(!(t===this.canvas.width&&i===this.canvas.height&&(this.high||!this.progressive))){if(this.canvas.width=t,this.canvas.height=i,this.progressive){let n=Math.max(1,2/a);t*i*n*n>te&&(n=Math.max(1,Math.sqrt(te/(t*i))));const c=Math.round(t*n),h=Math.round(i*n);this.freeAll(),this.low=this.makeTarget(Math.ceil(c/4),Math.ceil(h/4)),this.mid=this.makeTarget(Math.ceil(c/2),Math.ceil(h/2)),this.high=this.makeTarget(c,h),this.scene=this.makeColor(c,h,!0),this.lowHdr=this.makeColor(this.low.w,this.low.h,!0),this.midHdr=this.makeColor(this.mid.w,this.mid.h,!0),this.ldr=this.makeColor(c,h,!1);let p=c,v=h;for(let m=0;m<7&&(p=Math.max(1,p>>1),v=Math.max(1,v>>1),!(Math.min(p,v)<6));m++)this.down.push(this.makeColor(p,v,!0));for(let m=0;m<this.down.length-1;m++)this.up.push(this.makeColor(this.down[m].w,this.down[m].h,!0))}this.invalidate()}}setParams(e){const s=this.params;this.params={...s,...e},["spin","inclination","distance","diskOuter","fov"].some(t=>e[t]!==void 0&&e[t]!==s[t])?this.invalidate():this.progressive||(this.combinedDirty=!0)}setInteracting(e){this.interacting=e}invalidate(){this.lowDirty=!0,this.midCursor=0,this.cursor=0,this.progress=0,this.combinedDirty=!0}setTraceUniforms(e,s,a){const t=this.gl,i=this.params,n=G(i.spin);t.uniform2f(e.uRes,s,a),t.uniform1f(e.uA,i.spin),t.uniform1f(e.uRcam,i.distance),t.uniform1f(e.uThcam,i.inclination*Math.PI/180),t.uniform1f(e.uTanHalfFov,Math.tan(i.fov/2*Math.PI/180)),t.uniform1f(e.uRin,n.iscoPrograde),t.uniform1f(e.uRout,i.diskOuter),t.uniform1f(e.uRh,n.horizon),t.uniform1f(e.uEps,.045),t.uniform1f(e.uResEscape,Math.max(i.distance*1.6,50))}setShadeUniforms(e){const s=this.gl,a=this.params;s.uniform1f(e.uTime,this.simTime),s.uniform1f(e.uA,a.spin),s.uniform1f(e.uRin,G(a.spin).iscoPrograde),s.uniform1f(e.uRout,a.diskOuter),s.uniform1f(e.uPhiCam,a.azimuth*Math.PI/180),s.uniform1f(e.uDoppler,a.doppler?1:0),e.uExposure&&s.uniform1f(e.uExposure,a.exposure),s.uniform1f(e.uTpeak,Ue),s.activeTexture(s.TEXTURE2),s.bindTexture(s.TEXTURE_3D,this.noise),s.uniform1i(e.uNoise,2)}traceInto(e,s,a){const t=this.gl,{prog:i,u:n}=this.trace;t.useProgram(i),this.setTraceUniforms(n,e.w,e.h),t.bindFramebuffer(t.FRAMEBUFFER,e.fbo),t.viewport(0,0,e.w,e.h),t.enable(t.SCISSOR_TEST),t.scissor(0,s,e.w,a),t.drawArrays(t.TRIANGLES,0,3),t.disable(t.SCISSOR_TEST),t.bindFramebuffer(t.FRAMEBUFFER,null)}frame(e){const s=this.gl;if(this.simTime+=e*this.params.speed,!this.progressive){if(!this.combinedDirty)return;const{prog:m,u:d}=this.combined;s.useProgram(m),this.setTraceUniforms(d,this.canvas.width,this.canvas.height),this.setShadeUniforms(d),s.viewport(0,0,this.canvas.width,this.canvas.height),s.drawArrays(s.TRIANGLES,0,3),this.combinedDirty=!1,this.progress=1;return}const a=this.low,t=this.mid,i=this.high,n=m=>Math.max(2,Math.ceil(H.PIXELS_PER_FRAME/m.w));if(this.lowDirty)this.traceInto(a,0,a.h),this.lowDirty=!1;else if(!this.interacting&&this.midCursor<t.h){const m=Math.min(n(t),t.h-this.midCursor);this.traceInto(t,this.midCursor,m),this.midCursor+=m}else if(!this.interacting&&!this.economy&&this.cursor<i.h){const m=Math.min(n(i),i.h-this.cursor);this.traceInto(i,this.cursor,m),this.cursor+=m}const c=this.midCursor>=t.h,h=!this.economy&&this.cursor>=i.h;this.progress=this.economy?Math.min(1,this.midCursor/t.h):Math.min(1,this.midCursor/t.h*.2+this.cursor/i.h*.8);const p=performance.now();h&&this.lastFrame&&p-this.lastFrame<500&&(this.slowFrames=p-this.lastFrame>45?this.slowFrames+1:Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.autoEconomy&&(this.economy=!0)),this.lastFrame=p;const v=h?i:c?t:a;this.shadeLevel(v,v.h),!h&&!(this.economy&&c)&&(c&&this.cursor>0?this.shadeLevel(i,this.cursor):!c&&this.midCursor>0&&this.shadeLevel(t,this.midCursor)),this.post()}draw(e,s){const a=this.gl,t=e?e.w:this.canvas.width,i=e?e.h:this.canvas.height;a.bindFramebuffer(a.FRAMEBUFFER,e?e.fbo:null),a.viewport(0,0,t,i);const n=s!==void 0&&s<i;n&&(a.enable(a.SCISSOR_TEST),a.scissor(0,0,t,Math.max(0,s))),a.drawArrays(a.TRIANGLES,0,3),n&&a.disable(a.SCISSOR_TEST)}bind(e,s,a){const t=this.gl;t.activeTexture(t.TEXTURE0+e),t.bindTexture(t.TEXTURE_2D,s),t.uniform1i(a,e)}shadeLevel(e,s){const a=this.gl,t=this.scene,i=e===this.high?t:e===this.mid?this.midHdr:this.lowHdr,{prog:n,u:c}=this.shade;a.useProgram(n),this.setShadeUniforms(c),this.bind(0,e.tex,c.uRecord),this.bind(1,e.texB,c.uRecordB),this.draw(i,s),i!==t&&(a.useProgram(this.copy.prog),this.bind(0,i.tex,this.copy.u.uTex),this.draw(t,s>=e.h?t.h:Math.floor((s-1)/e.h*t.h)))}post(){const e=this.gl,s=this.scene,a=this.ldr;let t=s;e.useProgram(this.bloomDown.prog);for(const h of this.down)this.bind(0,t.tex,this.bloomDown.u.uTex),e.uniform2f(this.bloomDown.u.uTexel,1/t.w,1/t.h),this.draw(h),t=h;let i=this.down[this.down.length-1];e.useProgram(this.bloomUp.prog);for(let h=this.up.length-1;h>=0;h--)this.bind(0,this.down[h].tex,this.bloomUp.u.uBase),this.bind(1,i.tex,this.bloomUp.u.uWide),e.uniform2f(this.bloomUp.u.uTexel,1/i.w,1/i.h),this.draw(this.up[h]),i=this.up[h];const n=this.final;e.useProgram(n.prog),this.bind(0,s.tex,n.u.uScene),this.bind(1,i.tex,n.u.uBloom),e.uniform1f(n.u.uBloomNorm,1/this.down.length),e.uniform1f(n.u.uBloomAmount,Le),e.uniform1f(n.u.uExposure,this.params.exposure),this.draw(a);const c=this.fxaa;e.useProgram(c.prog),this.bind(0,a.tex,c.u.uTex),e.uniform2f(c.u.uTexel,1/a.w,1/a.h),this.draw(null)}dispose(){const e=this.gl;if(!e.isContextLost()){this.freeAll(),e.deleteTexture(this.noise);for(const s of[this.trace,this.shade,this.combined,this.copy,this.bloomDown,this.bloomUp,this.final,this.fxaa])s&&e.deleteProgram(s.prog)}}};x(H,"PIXELS_PER_FRAME",4e4);let V=H;const Ie=1.476625,ze=4925491e-12,se=[{id:"geometric",label:"Any mass (units of M)",solarMasses:null},{id:"stellar",label:"Stellar: 10 Suns",solarMasses:10},{id:"sgra",label:"Sagittarius A*: 4.3 million Suns",solarMasses:43e5},{id:"m87",label:"M87*: 6.5 billion Suns",solarMasses:65e8}],W=1495978707e-1,Oe=259020683712e-1,P=o=>o>=100?o.toFixed(0):o>=10?o.toFixed(1):o.toFixed(2);function Be(o){return o<1e4?`${P(o)} km`:o<1e6?`${Math.round(o).toLocaleString("en-US")} km`:o<.5*W?`${P(o/1e6)} million km`:o<2e3*W?`${P(o/W)} AU`:`${P(o/Oe)} light-days`}function qe(o){return o<.001?`${P(o*1e6)} µs`:o<1?`${P(o*1e3)} ms`:o<120?`${P(o)} s`:o<7200?`${P(o/60)} min`:o<172800?`${P(o/3600)} hours`:o<2*365.25*86400?`${P(o/86400)} days`:`${P(o/(365.25*86400))} years`}const Xe=(o,e)=>Be(o*e*Ie),oe=(o,e)=>qe(o*e*ze),Ge=o=>{if(!Number.isFinite(o.value))return"—";if(o.format==="date")return He(o.value);const e=o.format==="sci"?o.value.toExponential(o.digits??2):o.value.toFixed(o.digits??3);return o.unit?`${e} ${o.unit}`:e},He=o=>{const e=(o-24405875e-1)*864e5,s=new Date(e);return Number.isNaN(s.getTime())?"—":s.toISOString().slice(0,10)};function z({label:o,value:e,min:s,max:a,step:t,onChange:i,format:n,hint:c}){return r.jsxs("label",{className:"lab-control",title:c,children:[r.jsxs("span",{className:"lab-control-row",children:[r.jsx("span",{children:o}),r.jsx("output",{children:n?n(e):e})]}),r.jsx("input",{type:"range",min:s,max:a,step:t,value:e,onChange:h=>i(+h.target.value)})]})}function ae({label:o,checked:e,onChange:s,hint:a}){return r.jsxs("label",{className:"lab-toggle",title:a,children:[r.jsx("input",{type:"checkbox",checked:e,onChange:t=>s(t.target.checked)}),r.jsx("span",{className:"lab-switch","aria-hidden":"true"}),r.jsx("span",{children:o})]})}function Ke({label:o,value:e,options:s,onChange:a}){return r.jsxs("label",{className:"lab-control",children:[r.jsx("span",{className:"lab-control-row",children:r.jsx("span",{children:o})}),r.jsx("select",{value:e,onChange:t=>a(t.target.value),children:s.map(t=>r.jsx("option",{value:t.value,children:t.label},t.value))})]})}function We({items:o}){return r.jsx("dl",{className:"lab-readouts",children:o.map(e=>r.jsxs("div",{title:e.hint,children:[r.jsxs("dt",{children:[e.label,e.hint&&r.jsx("i",{className:"fa-regular fa-circle-question","aria-hidden":"true"})]}),r.jsxs("dd",{children:[Ge(e),e.note&&r.jsx("small",{children:e.note})]})]},e.label))})}function $({title:o,children:e}){return r.jsxs("section",{className:"lab-panel",children:[r.jsx("h3",{children:o}),e]})}const $e=o=>o.kind!=="disk"?o.kind:o.order>0?"second":o.cosPhi<0?"far":"near",X=140,re=90;function Ye(o){const e={},s=d=>(d+1)/2,a=d=>(1-d)/2,t=Array.from({length:X},(d,l)=>1-2*(l+.5)/X),i=t.map(d=>$e(K(o,0,d))),n={};for(let d=0;d<X;){let l=d;for(;l+1<X&&i[l+1]===i[d];)l++;const f=n[i[d]];(!f||l-d>f.to-f.from)&&(n[i[d]]={from:d,to:l}),d=l+1}const c=(d,l)=>{const f=n[d];if(!(!f||f.to-f.from+1<l))return(t[f.from]+t[f.to])/2},h=c("horizon",3),p=c("far",3),v=c("second",3);if(h!==void 0&&(e.shadow={x:.5,y:a(h)}),p!==void 0&&(e.far={x:.5,y:a(p)}),v!==void 0&&(e.second={x:.5,y:a(v)}),h!==void 0){const d=g=>K(o,g,h).kind==="horizon";let l=0,f=0;for(;f<1&&d(f);)l=f,f+=.03;if(f<1){for(let g=0;g<7;g++){const T=(l+f)/2;d(T)?l=T:f=T}e.ring={x:s(f),y:a(h)}}}const m=[{us:[],g:0},{us:[],g:0}];for(let d=0;d<re;d++){const l=-1+2*(d+.5)/re,f=K(o,l,0);if(f.kind!=="disk"||f.order>0)continue;const g=m[l<0?0:1];g.us.push(l),g.g+=f.g}if(m[0].us.length>2&&m[1].us.length>2){const[d,l]=m.map(f=>({g:f.g/f.us.length,u:f.us[Math.floor(f.us.length/2)]}));if(Math.abs(d.g-l.g)>.08){const[f,g]=d.g>l.g?[d,l]:[l,d];e.bright={x:s(f.u),y:.5},e.dim={x:s(g.u),y:.5}}}return e}const ie={shadow:{title:"SHADOW",dx:0,dy:0},far:{title:"Far side of the disk",sub:"its light bends around the hole",dx:.2,dy:-.12},ring:{title:"Photon ring",sub:"light that circled the hole",dx:.21,dy:-.04},second:{title:"Second image",sub:"the far disk's other face",dx:-.23,dy:.09},bright:{title:"Gas moving toward you",sub:"brighter and bluer",dx:0,dy:-.2},dim:{title:"Gas moving away",sub:"dimmer and redder",dx:.02,dy:.19}},ne=(o,e,s)=>Math.max(e,Math.min(s,o));function Ve({spin:o,inclination:e,distance:s,fov:a,diskOuter:t,doppler:i}){const n=w.useRef(null),[c,h]=w.useState(1.6),[p,v]=w.useState(null),m=[o,e,s,a,t,c.toFixed(3)].join("|");w.useEffect(()=>{const l=n.current,f=()=>l.clientHeight>0&&h(l.clientWidth/l.clientHeight),g=new ResizeObserver(f);return g.observe(l),f(),()=>g.disconnect()},[]),w.useEffect(()=>{const l=setTimeout(()=>{v({key:m,features:Ye({spin:o,inclination:e,distance:s,fov:a,diskOuter:t,aspect:c})})},180);return()=>clearTimeout(l)},[m]);const d=Object.keys(ie).filter(l=>(p==null?void 0:p.features[l])&&(i||l!=="bright"&&l!=="dim")).map(l=>{const f=p.features[l],g=ie[l];return{id:l,a:f,l:g,tx:ne(f.x+g.dx,.14,.86),ty:ne(f.y+g.dy,.07,.84)}});return r.jsxs("div",{ref:n,className:`kerr-labels${(p==null?void 0:p.key)===m?"":" stale"}`,"aria-hidden":"true",children:[r.jsx("svg",{viewBox:"0 0 100 100",preserveAspectRatio:"none",children:d.filter(l=>l.id!=="shadow").map(l=>r.jsx("line",{x1:l.a.x*100,y1:l.a.y*100,x2:l.tx*100,y2:l.ty*100},l.id))}),d.map(l=>l.id==="shadow"?r.jsx("span",{className:"kerr-label bare",style:{left:`${l.tx*100}%`,top:`${l.ty*100}%`},children:l.l.title},l.id):r.jsxs("span",{children:[r.jsx("span",{className:"kerr-dot",style:{left:`${l.a.x*100}%`,top:`${l.a.y*100}%`}}),r.jsxs("span",{className:"kerr-label",style:{left:`${l.tx*100}%`,top:`${l.ty*100}%`},children:[l.l.title,l.l.sub&&r.jsx("small",{children:l.l.sub})]})]},l.id))]})}function Ze(){var Q;const o=w.useRef(null),e=w.useRef(null),[s,a]=w.useState(me),[t,i]=w.useState(null),[n,c]=w.useState(0),[h,p]=w.useState(""),[v,m]=w.useState(!0),[d,l]=w.useState("sgra"),[f,g]=w.useState(!1),T=w.useRef(null);w.useEffect(()=>{if(!f)return;const u=E=>{var N;E.key==="Escape"&&(g(!1),(N=T.current)==null||N.focus())};return window.addEventListener("keydown",u),()=>window.removeEventListener("keydown",u)},[f]);const[R,M]=w.useState(0),D=w.useRef(s);D.current=s,w.useEffect(()=>{const u=o.current;if(!u)return;let E;try{E=new V(u)}catch(S){i(S instanceof Error?S.message:String(S));return}i(null),e.current=E,new URLSearchParams(location.search).get("quality")==="full"&&(E.autoEconomy=!1),E.setParams(D.current),p(E.progressive?"GPU ray tracing, progressive":"GPU ray tracing, static (no float render targets)");const N=new ResizeObserver(()=>E.resize(u.clientWidth,u.clientHeight));N.observe(u),E.resize(u.clientWidth,u.clientHeight);const q=matchMedia("(prefers-reduced-motion: reduce)").matches;let U=0,L=performance.now(),O=-1;const k=S=>{const B=q?0:Math.min(.05,(S-L)/1e3);L=S,E.frame(B),E.progress!==O&&(O=E.progress,c(O)),U=requestAnimationFrame(k)};U=requestAnimationFrame(k);const I=S=>{S.preventDefault(),cancelAnimationFrame(U),c(0)},F=()=>M(S=>S+1);return u.addEventListener("webglcontextlost",I),u.addEventListener("webglcontextrestored",F),()=>{cancelAnimationFrame(U),N.disconnect(),u.removeEventListener("webglcontextlost",I),u.removeEventListener("webglcontextrestored",F),E.dispose(),e.current=null}},[R]),w.useEffect(()=>{var u;(u=e.current)==null||u.setParams(s)},[s]),w.useEffect(()=>{const u=o.current;let E=null,N=0;const q=k=>{E={x:k.clientX,y:k.clientY,id:k.pointerId},u.setPointerCapture(k.pointerId)},U=k=>{var S;if(!E||k.pointerId!==E.id)return;const I=k.clientX-E.x,F=k.clientY-E.y;E.x=k.clientX,E.y=k.clientY,Math.abs(F)>0&&((S=e.current)==null||S.setInteracting(!0)),a(B=>({...B,azimuth:B.azimuth-I*.3,inclination:Math.max(3,Math.min(177,B.inclination+F*.25))}))},L=()=>{var k;E=null,(k=e.current)==null||k.setInteracting(!1)},O=k=>{var I;k.preventDefault(),(I=e.current)==null||I.setInteracting(!0),clearTimeout(N),N=window.setTimeout(()=>{var F;return(F=e.current)==null?void 0:F.setInteracting(!1)},200),a(F=>({...F,distance:Math.max(8,Math.min(60,F.distance*Math.exp(k.deltaY*.001)))}))};return u.addEventListener("pointerdown",q),u.addEventListener("pointermove",U),u.addEventListener("pointerup",L),u.addEventListener("pointercancel",L),u.addEventListener("wheel",O,{passive:!1}),()=>{u.removeEventListener("pointerdown",q),u.removeEventListener("pointermove",U),u.removeEventListener("pointerup",L),u.removeEventListener("pointercancel",L),u.removeEventListener("wheel",O)}},[]);const b=G(s.spin),y=((Q=se.find(u=>u.id===d))==null?void 0:Q.solarMasses)??null,A=u=>y?Xe(u,y):void 0,_=2*Math.PI/ce(b.iscoPrograde,s.spin),j=[{label:"Event horizon r₊",value:b.horizon,unit:"M",digits:3,note:A(b.horizon),hint:"r₊ = M + √(M² − a²). Nothing, not even light, gets back out from inside."},{label:"Ergosphere (equator)",value:b.ergosphere,unit:"M",digits:1,note:A(b.ergosphere),hint:"Inside the static limit, frame dragging forces everything to co-rotate with the hole."},{label:"Photon orbit, prograde",value:b.photonPrograde,unit:"M",digits:3,note:A(b.photonPrograde),hint:"Light can circle the hole here; it outlines the edge of the shadow on the co-rotating side."},{label:"Photon orbit, retrograde",value:b.photonRetrograde,unit:"M",digits:3,note:A(b.photonRetrograde)},{label:"ISCO (disk inner edge)",value:b.iscoPrograde,unit:"M",digits:3,note:A(b.iscoPrograde),hint:"Innermost stable circular orbit. Gas inside it plunges, so the disk ends here."},{label:"Orbit time at the ISCO",value:_,unit:"M",digits:1,note:y?oe(_,y):void 0,hint:"How long gas at the inner edge takes to circle the hole, as timed by a distant observer: T = 2π(r^1.5 + a) GM/c³."},{label:"Radiative efficiency",value:b.efficiency*100,unit:"%",digits:1,hint:"Fraction of rest-mass energy radiated by gas spiralling down to the ISCO: 5.7% at a = 0, 32% at a = 0.998."}],C=u=>a(E=>({...E,...u})),J=u=>`${Math.round(u)}°`;return r.jsxs("div",{className:`lab-layout${f?" panel-open":""}`,children:[r.jsxs("div",{className:"lab-stage",children:[r.jsx("canvas",{ref:o,className:"lab-canvas","aria-label":"Ray-traced Kerr black hole. Drag to orbit, scroll to zoom."}),v&&!t&&r.jsx(Ve,{spin:s.spin,inclination:s.inclination,distance:s.distance,fov:s.fov,diskOuter:s.diskOuter,doppler:s.doppler}),t&&r.jsxs("div",{className:"lab-error",children:[r.jsx("i",{className:"fa-solid fa-triangle-exclamation"})," This simulation needs WebGL2, which isn't available here: ",t]}),r.jsxs("button",{ref:T,type:"button",className:"lab-btn lab-side-toggle","aria-expanded":f,"aria-controls":"kerr-side",onClick:()=>g(u=>!u),children:[r.jsx("i",{className:f?"fa-solid fa-xmark":"fa-solid fa-sliders","aria-hidden":"true"}),f?"Hide controls":"Controls and readouts"]}),r.jsxs("div",{className:"lab-stage-bar",children:[n<1&&!t&&r.jsxs("span",{className:"lab-progress",children:[r.jsx("i",{className:"fa-solid fa-spinner fa-spin"})," Tracing photons… ",Math.round(n*100),"%"]}),r.jsx("span",{className:"lab-stage-hint",children:"Drag to orbit · scroll to zoom"})]})]}),f&&r.jsxs("aside",{className:"lab-side",id:"kerr-side","aria-label":"Black hole readouts and controls",children:[r.jsxs("div",{className:"lab-side-head",children:[r.jsx("span",{children:"Controls and readouts"}),r.jsx("button",{type:"button",className:"lab-side-close","aria-label":"Hide controls",onClick:()=>g(!1),children:r.jsx("i",{className:"fa-solid fa-xmark","aria-hidden":"true"})})]}),r.jsxs($,{title:"Black hole",children:[r.jsx(Ke,{label:"Mass",value:d,options:se.map(u=>({value:u.id,label:u.label})),onChange:l}),r.jsx(We,{items:j}),h&&r.jsx("p",{className:"lab-note",children:h})]}),r.jsxs($,{title:"Controls",children:[r.jsx(ae,{label:"Labels",checked:v,onChange:m,hint:"Callouts placed by tracing photons for the current view, so they follow the image as you change it."}),r.jsx(z,{label:"Spin a/M",value:s.spin,min:0,max:.998,step:.001,onChange:u=>C({spin:u}),format:u=>u.toFixed(3),hint:"0 is a Schwarzschild (non-rotating) hole; 0.998 is Thorne's limit for holes spun up by a disk."}),r.jsx(z,{label:"Inclination",value:s.inclination,min:3,max:177,step:1,onChange:u=>C({inclination:u}),format:J,hint:"Angle between the line of sight and the spin axis. 90° is edge-on."}),r.jsx(z,{label:"Camera distance",value:s.distance,min:8,max:60,step:.5,onChange:u=>C({distance:u}),format:u=>`${u.toFixed(1)} M`}),r.jsx(z,{label:"Disk outer edge",value:s.diskOuter,min:6,max:24,step:.5,onChange:u=>C({diskOuter:u}),format:u=>`${u.toFixed(1)} M`}),r.jsx(z,{label:"Field of view",value:s.fov,min:15,max:80,step:1,onChange:u=>C({fov:u}),format:J}),r.jsx(z,{label:"Exposure",value:s.exposure,min:.5,max:8,step:.1,onChange:u=>C({exposure:u}),format:u=>u.toFixed(1)}),r.jsx(z,{label:"Disk time scale",value:s.speed,min:0,max:30,step:1,onChange:u=>C({speed:u}),format:u=>`${u} M/s`,hint:`How many units of GM/c³ pass per real second.${y?` For this hole, 1 M = ${oe(1,y)}.`:" For a 10-solar-mass hole, 1 M ≈ 49 µs."}`}),r.jsx(ae,{label:"Doppler beaming and redshift",checked:s.doppler,onChange:u=>C({doppler:u}),hint:"Switch off to see the disk as if every part emitted at its rest frequency: the lopsided brightness disappears."})]}),r.jsx($,{title:"Equatorial light paths",children:r.jsx(Je,{spin:s.spin})})]})]})}function Je({spin:o}){const e=w.useRef(null),[s,a]=w.useState(o);w.useEffect(()=>{const i=setTimeout(()=>a(o),120);return()=>clearTimeout(i)},[o]);const t=w.useMemo(()=>{const i=[];for(let n=-9;n<=9.001;n+=.6)i.push({...Me(s,n,22,26),b:n});return i},[s]);return w.useEffect(()=>{const i=e.current,n=i.getContext("2d"),c=Math.min(window.devicePixelRatio||1,2),h=i.clientWidth;i.width=h*c,i.height=h*c,n.setTransform(c,0,0,c,0,0);const p=h/2/13,v=g=>h/2-g*p,m=g=>h/2+g*p;n.fillStyle="#04060f",n.fillRect(0,0,h,h);const d=G(s),l=(g,T,R=[],M)=>{n.beginPath(),n.setLineDash(R),n.arc(h/2,h/2,g*p,0,Math.PI*2),M&&(n.fillStyle=M,n.fill()),n.strokeStyle=T,n.stroke(),n.setLineDash([])};n.lineWidth=1,l(d.iscoPrograde,"rgba(255,190,110,.6)",[3,3]),l(d.photonPrograde,"rgba(160,190,255,.55)",[2,3]),l(d.photonRetrograde,"rgba(160,190,255,.55)",[2,3]),l(d.ergosphere,"rgba(200,140,255,.6)",[4,2],"rgba(120,70,200,.12)"),l(d.horizon,"rgba(0,0,0,1)",[],"#000");for(const g of t)n.strokeStyle=g.fate==="horizon"?"rgba(255,120,90,.8)":"rgba(140,200,255,.75)",n.beginPath(),g.path.forEach(([T,R],M)=>M?n.lineTo(v(T),m(R)):n.moveTo(v(T),m(R))),n.stroke();n.strokeStyle="rgba(255,255,255,.6)",n.beginPath();const f=(d.horizon+.2)*p;n.arc(h/2,h/2,f*.6,-.6,.6),n.stroke()},[t,s]),r.jsxs("figure",{className:"lab-diagram",children:[r.jsx("canvas",{ref:e}),r.jsxs("figcaption",{children:["Photons arrive from the left with different impact parameters."," ",r.jsx("span",{style:{color:"#ff8a6a"},children:"Red"})," ones cross the horizon; ",r.jsx("span",{style:{color:"#8cc8ff"},children:"blue"})," ones escape. Rings: horizon (black), ergosphere (violet), photon orbits (blue), ISCO (orange). Spin makes it lopsided: co-rotating light can skim much closer."]})]})}const Qe=[{id:"blackhole",title:"Spinning black hole",icon:"fa-solid fa-circle-dot",tagline:"Every pixel is a photon traced backward through Kerr spacetime on your GPU.",physics:r.jsxs(r.Fragment,{children:[r.jsxs("p",{children:["A rotating black hole of mass M and spin a is described by the ",r.jsx("strong",{children:"Kerr metric"}),". In Boyer–Lindquist coordinates, with G = c = M = 1, light obeys H = ½ g",r.jsx("sup",{children:"μν"}),"p",r.jsx("sub",{children:"μ"}),"p",r.jsx("sub",{children:"ν"})," = 0. The metric doesn't depend on t or φ, so each photon keeps its energy E and angular momentum L. That leaves four coupled equations:"]}),r.jsx("pre",{className:"lab-eq",children:`dr/dλ   = Δ p_r                     dθ/dλ   = p_θ
dφ/dλ   = aP/Δ + T/sin θ            dp_θ/dλ = −T ∂T/∂θ
dp_r/dλ = −½ ∂/∂r ( Δ p_r² − P²/Δ )

Δ = r² − 2r + a²    P = r² + a² − aL    T = L/sin θ − a sin θ`}),r.jsx("p",{children:"For each pixel, the shader sets up the photon in the local frame of a camera that co-rotates with the space around it (a zero-angular-momentum observer). It then integrates backward with 4th-order Runge–Kutta, using adaptive steps, until the photon hits the disk, falls through the horizon, or escapes to the stars. The same equations run on the CPU for the side diagram and the unit tests. Those tests check the Schwarzschild capture radius 3√3 M, the spin asymmetry, and that the null constraint is conserved."}),r.jsxs("p",{children:["The disk is a thin layer of gas that ends at the ",r.jsx("strong",{children:"innermost stable circular orbit"}),". Its temperature follows a thin-disk profile, T ∝ [r⁻³(1 − √(r",r.jsx("sub",{children:"in"}),"/r))]",r.jsx("sup",{children:"¼"}),". What you see is shifted by g = 1 / [u",r.jsx("sup",{children:"t"}),"(1 − ΩL)], which combines gravitational redshift, time dilation and Doppler shift. Brightness scales as g⁴, which makes the approaching side blaze. Light from the far side is bent over the top of the shadow. The thin ring hugging the shadow is light that circled the hole before reaching you."]}),r.jsxs("p",{children:["The gas is a turbulent layer with some thickness, not a painted sheet. Each time a photon's path passes through it, the shader samples the gas at three heights along that leaning path, so sheets of gas at different depths slide over one another as you change the view. The turbulence is carried round at the Keplerian rate, Ω = 1/(r",r.jsx("sup",{children:"3/2"})," + a). Inner gas laps outer gas, which winds the turbulence into trailing streaks, with brighter knots riding in it. The gas is partly see-through: each ray records the first two times it passes through the disk, so the far side, the stars and the shadow show through the thinner parts."]}),r.jsx("p",{children:"The last step treats that light as a camera would. Bright gas spills a soft glow into its surroundings, as it does in any real lens. A film-like response curve fits the huge range of brightness onto a screen. Detail finer than a pixel is averaged, and edges are smoothed, so thin features such as the photon ring don't flicker."}),r.jsx("p",{className:"lab-note",children:"Simplifications: light is bent as if the gas lay exactly in the equatorial plane, and its thickness is added when the picture is coloured; each ray sees at most two passages through the disk; the turbulence is a random pattern that is sheared by the rotation, not a fluid simulation; light travel-time differences across the disk are ignored; and the picture is adjusted for display: the hottest gas is shown at about 4,600 K so the blue and red shifts stay visible, and brightness is gently compressed so the faint side of the disk doesn't vanish next to the bright one."})]})}];function et(){const{theme:o,toggle:e}=ve(),s=Qe[0];return r.jsxs(r.Fragment,{children:[r.jsx("nav",{children:r.jsxs("div",{className:"nav-inner lab-nav",children:[r.jsx("a",{className:"brand",href:"../",children:"Naga Datha Saikiran"}),r.jsx("button",{id:"theme-toggle","aria-label":"Toggle dark mode",onClick:e,children:r.jsx("i",{className:o==="dark"?"fa-solid fa-moon":"fa-solid fa-sun"})})]})}),r.jsx("main",{className:"lab",children:r.jsxs("div",{className:"container wide",children:[r.jsxs("a",{className:"back-link",href:"../#about",children:[r.jsx("i",{className:"fa-solid fa-arrow-left"})," Back to portfolio"]}),r.jsxs("header",{className:"lab-header",children:[r.jsx("h1",{children:"Simulation"}),r.jsx("p",{children:"The real simulation behind the black hole theme on my homepage. It runs live in your browser, and the equations are below."})]}),r.jsxs("h2",{className:"lab-sim-title",children:[r.jsx("i",{className:s.icon})," ",s.title]}),r.jsx("p",{className:"lab-tagline",children:s.tagline}),r.jsx(Ze,{}),r.jsxs("section",{className:"lab-physics",children:[r.jsx("h2",{className:"section-title",children:"The physics"}),s.physics]})]})})]})}xe(document.getElementById("root")).render(r.jsx(w.StrictMode,{children:r.jsx(et,{})}));
