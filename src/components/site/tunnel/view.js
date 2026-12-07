// The live layer of the camera view.
//
// The picture of the empty tunnel is a still. This draws what moves over it,
// from the same camera: the traffic with its shadows and lamps, and the faces
// of the signs. Vehicles are lit by the two rows of luminaires as the picture
// was, and are developed as the picture was, so that they sit in it.
//
// World, in metres: the camera is at (0, CAMERA.y, 0) and looks along z, x is
// to its right, y is up.

import { BORE, CAMERA, FLEET, GANTRY_Z, LIGHTS, LOOK, SIGNS, across, ahead, project } from "./scene";
import { MARKS, MAT, MOST_MARKS, PLATE, PLATE_HALF, REAR_LAMPS, STRIDE, buildFleet } from "./vehicles";

const n = (v) => v.toFixed(6);
const v3 = (a) => `vec3(${a.map(n).join(", ")})`;

const NEAR = 2;
const FAR = 600;
const ROW_FROM = LIGHTS.first * LIGHTS.pitch;
const ROW_TO = LIGHTS.last * LIGHTS.pitch + LIGHTS.length;
// A row of luminaires taken as one unbroken line of light: its radiance, thinned by the gaps, times its width.
const ROW_POWER = LIGHTS.radiance * (LIGHTS.length / LIGHTS.pitch) * (2 * LIGHTS.halfWidth);
/** Vehicles fade out over this stretch, far down the road beyond the portal. */
const FADE = [230, 300];
const CELLS = 36; // LEDs across the face of a sign
const HAZARD_HZ = 1.5;

const SCENE = `
const float PI = 3.14159265;
const float FOCAL = ${n(CAMERA.focal)};
const float HORIZON = ${n(CAMERA.horizon)};
const float ASPECT = ${n(CAMERA.aspect)};
const float EYE_Y = ${n(CAMERA.y)};
const float PORTAL = ${n(BORE.portalZ)};
const float WALL = ${n(BORE.half)};
const float ROW_X = ${n(LIGHTS.x)};
const float ROW_Y = ${n(LIGHTS.y)};
const float ROW_HALF = ${n(LIGHTS.halfWidth)};
const float ROW_FROM = ${n(ROW_FROM)};
const float ROW_TO = ${n(ROW_TO)};
const float ROW_POWER = ${n(ROW_POWER)};
const float PITCH = ${n(LIGHTS.pitch)};
const float BAR = ${n(LIGHTS.length)};
const float RADIANCE = ${n(LIGHTS.radiance)};
const vec3 TINT = ${v3(LIGHTS.tint)};
const float ROAD = 0.127; // what the lit road sends back, measured on the picture
`;

// The camera of the still picture: a shifted lens with no tilt.
const LENS = `
vec4 lens(vec3 p) {
  return vec4(2.0 * FOCAL * p.x, (1.0 - 2.0 * HORIZON) * p.z + 2.0 * FOCAL * ASPECT * (p.y - EYE_Y), ${n((FAR + NEAR) / (FAR - NEAR))} * p.z - ${n((2 * FAR * NEAR) / (FAR - NEAR))}, p.z);
}
`;

// Light to the colour on screen, step for step as the picture was developed:
// haze, exposure, vignette, tone curve, grade.
const DEVELOP = `
uniform vec2 uSize;
vec3 develop(vec3 light, float dist) {
  vec2 f = vec2(gl_FragCoord.x / uSize.x, 1.0 - gl_FragCoord.y / uSize.y);
  vec2 u = vec2((f.x - 0.5) / FOCAL, (f.y - HORIZON) / (ASPECT * FOCAL));
  float clear = exp(-${n(LOOK.fog)} * min(dist, PORTAL * sqrt(1.0 + dot(u, u))));
  vec3 c = (light * clear + ${v3(LOOK.fogColor)} * (1.0 - clear)) * ${n(LOOK.exposure)};
  vec2 v = vec2((f.x - 0.5) * 2.0, (f.y - 0.5) * 2.0 / ASPECT);
  c *= 1.0 - ${n(LOOK.vignette)} * dot(v, v);
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = l + (c - l) * ${n(LOOK.saturation)};
  float dark = 1.0 - l;
  c += ${v3(LOOK.shadow)} * dark * dark * dark;
  float hi = l * l * ${n(LOOK.warm)};
  c = clamp(c * vec3(1.0 + hi, 1.0, 1.0 - hi), 0.0, 1.0);
  c += ${n(LOOK.contrast)} * (c * c * (3.0 - 2.0 * c) - c);
  c = max(c, 0.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
`;

// The grain of the picture, the same from frame to frame as it is there.
const GRAIN = `
float speck(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float grain() {
  return (speck(gl_FragCoord.xy) + speck(gl_FragCoord.xy + 37.0) - 1.0) * ${n(LOOK.grain)};
}
`;

const BODY_VERTEX = `#version 300 es
${SCENE}${LENS}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aMaterial;
uniform vec4 uPlace; // the middle of the vehicle: x, height off the road, z, and how far along the model that middle is
uniform vec2 uTurn; // sine and cosine of its heading
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
flat out float vMaterial;
void main() {
  vec3 p = aPosition - vec3(0.0, 0.0, uPlace.w);
  vWorld = vec3(uPlace.x + p.x * uTurn.y + p.z * uTurn.x, uPlace.y + p.y, uPlace.z - p.x * uTurn.x + p.z * uTurn.y);
  vNormal = vec3(aNormal.x * uTurn.y + aNormal.z * uTurn.x, aNormal.y, aNormal.z * uTurn.y - aNormal.x * uTurn.x);
  vLocal = aPosition;
  vMaterial = aMaterial;
  gl_Position = lens(vWorld);
}`;

const BODY_FRAGMENT = `#version 300 es
precision highp float;
${SCENE}${DEVELOP}${GRAIN}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
flat in float vMaterial;
uniform vec3 uPaint;
uniform vec3 uPanel;
uniform float uGloss; // 1 for a lacquered body, 0 for a matt one
uniform vec3 uLamps; // tail lamps, brake lamps, indicators: 0 to 1
uniform vec2 uPlate; // the number plate, from and to, in the height of the model
uniform vec4 uMarkAt[${MOST_MARKS}]; // what is marked on the bodywork: the middle of each box and the rounding of its corners
uniform vec4 uMarkSize[${MOST_MARKS}]; // half its size, and what it is
uniform int uMarks;
uniform float uFade;
uniform int uShow;
out vec4 colour;

// Light from one row of luminaires on a surface at P facing N, the row taken
// as a line of light that shines downwards.
float row(vec3 P, vec3 N, float x) {
  vec2 D = vec2(x - P.x, ROW_Y - P.y);
  float d = length(D);
  vec2 u = D / d;
  float a = dot(N.xy, u);
  float b = N.z;
  float lo = atan((ROW_FROM - P.z) / d);
  float hi = atan((ROW_TO - P.z) / d);
  // only the part of the row in front of the surface counts
  if (abs(b) > 1e-4) {
    float edge = atan(-a / b);
    if (b > 0.0) lo = max(lo, edge);
    else hi = min(hi, edge);
  } else if (a <= 0.0) return 0.0;
  if (hi <= lo) return 0.0;
  float sl = sin(lo);
  float sh = sin(hi);
  float g = 0.5 * a * ((hi - lo) + 0.5 * (sin(2.0 * hi) - sin(2.0 * lo))) + 0.5 * b * (sh * sh - sl * sl);
  return ROW_POWER * max(u.y, 0.0) / d * max(g, 0.0);
}

// Length of luminaire between the start of a row and z.
float lit(float z) {
  z = clamp(z, ROW_FROM, ROW_TO);
  float k = floor(z / PITCH);
  return k * BAR + min(z - k * PITCH, BAR);
}

float overlap(float a0, float a1, float b0, float b1) {
  return max(0.0, min(a1, b1) - max(a0, b0));
}

// What a mirror at P shows along R: the road, the walls, the vault with its
// two rows of luminaires, the evening beyond the portal. \`rough\` is how far
// the surface scatters what it mirrors, and \`reach\` how far that draws the
// reflection out along the tunnel when the surface is seen at a low angle.
vec3 surroundings(vec3 P, vec3 R, float rough, float reach) {
  float road = R.y < -1e-4 ? -P.y / R.y : 1e6;
  float roof = R.y > 1e-4 ? (ROW_Y - P.y) / R.y : 1e6;
  float wall = abs(R.x) > 1e-4 ? (sign(R.x) * WALL - P.x) / R.x : 1e6;
  float t = min(road, min(roof, wall));
  vec3 H = P + R * t;
  // what one pixel takes in of the vault: the luminaires are thin, and would flicker otherwise
  vec2 foot = min(0.5 * fwidth(H.xz), vec2(4.0));
  if (H.z > PORTAL) {
    float up = R.y / max(R.z, 1e-3);
    return up > 0.0 ? mix(vec3(0.3, 0.17, 0.12), vec3(0.07, 0.08, 0.16), clamp(up * 5.0, 0.0, 1.0)) : vec3(0.004, 0.007, 0.016);
  }
  if (t == roof) {
    vec2 heading = abs(R.xz) / max(length(R.xz), 1e-4);
    vec2 b = foot + 2.0 * rough * (ROW_Y - P.y) + heading * min(t * reach / max(R.y, 0.02), 80.0);
    b = max(b, vec2(0.004));
    float wide = (overlap(H.x - b.x, H.x + b.x, ROW_X - ROW_HALF, ROW_X + ROW_HALF) + overlap(H.x - b.x, H.x + b.x, -ROW_X - ROW_HALF, -ROW_X + ROW_HALF)) / (2.0 * b.x);
    float along = (lit(H.z + b.y) - lit(H.z - b.y)) / (2.0 * b.y);
    return mix(vec3(0.035), RADIANCE * TINT, wide * along);
  }
  if (t == wall) {
    float panel = 1.0 - smoothstep(3.9, 4.3, H.y); // the white panels stop at about 4 m
    return mix(vec3(0.04), (0.158 + 0.097 * H.y) * vec3(1.0, 0.935, 0.82), panel);
  }
  // the road, darker close in where the vehicle stands over it
  return ROAD * TINT * mix(0.4, 1.0, smoothstep(0.2, 2.5, t));
}

// A lacquered surface seen at a low angle does not mirror one direction: the
// reflection is drawn out towards the eye. Three samples across that spread.
// rgb: what is mirrored. a: the share of the light that is mirrored.
vec4 mirrored(vec3 P, vec3 N, vec3 V, float f0, float rough) {
  vec3 T = V - N * dot(N, V);
  float tl = length(T);
  T = tl > 1e-4 ? T / tl : vec3(0.0);
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int k = 0; k < 3; k += 1) {
    float tilt = k == 0 ? 0.0 : k == 1 ? 0.9 : 2.2;
    float share = k == 0 ? 0.5 : k == 1 ? 0.36 : 0.14;
    float width = k == 2 ? 0.85 : 0.45;
    vec3 n = normalize(N + T * (rough * tilt));
    float nv = max(dot(n, V), 0.0);
    float w = share * (nv + 0.02);
    float fresnel = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
    sum += w * fresnel * vec4(surroundings(P, reflect(-V, n), rough, 2.0 * rough * width), 1.0);
    total += w;
  }
  return sum / total;
}

struct Surface {
  vec3 albedo;
  vec3 glow;
  float f0;
  float gloss;
  float rough;
};

// What a surface is made of. \`at\` is where the point is on a lamp or a plate,
// from -1 to 1 each way, and \`px\` the size of a pixel there, in metres.
Surface made(int m, vec2 at, float px) {
  Surface s = Surface(vec3(0.03), vec3(0.0), 0.04, 0.0, 0.3);
  if (m == ${MAT.paint}) {
    s.albedo = uPaint;
    s.f0 = 0.05;
    s.gloss = uGloss;
    s.rough = 0.05;
  } else if (m == ${MAT.glass}) {
    s.albedo = vec3(0.012, 0.014, 0.016);
    s.f0 = 0.07;
    s.gloss = 1.0;
    s.rough = 0.02;
  } else if (m == ${MAT.trim}) {
    s.gloss = 0.35;
  } else if (m == ${MAT.tyre}) {
    s.albedo = vec3(0.022);
  } else if (m == ${MAT.rim}) {
    s.albedo = vec3(0.17, 0.175, 0.18);
    s.f0 = 0.3;
    s.gloss = 0.5;
    s.rough = 0.25;
  } else if (m == ${MAT.tail}) {
    // a red lens with a blade of light along it; braking lights the whole of it
    float blade = 1.0 - smoothstep(0.15, 0.5, abs(at.y - 0.3));
    s.albedo = vec3(0.2, 0.01, 0.008);
    s.f0 = 0.05;
    s.gloss = 1.0;
    s.rough = 0.05;
    s.glow = mix(vec3(0.9, 0.012, 0.008) * uLamps.x * (0.2 + 0.8 * blade), vec3(8.0, 0.085, 0.045), uLamps.y);
  } else if (m == ${MAT.turn}) {
    s.albedo = vec3(0.24, 0.07, 0.012);
    s.f0 = 0.05;
    s.gloss = 1.0;
    s.rough = 0.05;
    s.glow = vec3(6.0, 0.17, 0.012) * uLamps.z;
  } else if (m == ${MAT.stop}) {
    s.albedo = vec3(0.1, 0.006, 0.005);
    s.gloss = 1.0;
    s.rough = 0.05;
    s.glow = vec3(8.0, 0.085, 0.045) * uLamps.y;
  } else if (m == ${MAT.plate}) {
    // a pale plate under its own lamp, its characters blocked out as on footage that is published
    float along = at.x * 0.5 + 0.5;
    float up = at.y * 0.5 + 0.5;
    float cell = (along - 0.1) / 0.8 * 6.0;
    float tall = smoothstep(0.2, 0.3, up) * (1.0 - smoothstep(0.7, 0.8, up));
    float blocks = step(0.0, cell) * step(cell, 6.0) * smoothstep(0.08, 0.2, fract(cell)) * (1.0 - smoothstep(0.8, 0.92, fract(cell))) * tall;
    float smudge = (1.0 - smoothstep(0.7, 0.85, abs(at.x))) * tall * 0.7;
    float ink = mix(smudge, blocks, clamp(2.0 - px / 0.008, 0.0, 1.0));
    s.albedo = mix(vec3(0.74, 0.73, 0.68), vec3(0.06), ink * 0.85);
    s.glow = s.albedo * 0.3 * uLamps.x;
  } else if (m == ${MAT.under}) {
    s.albedo = vec3(0.012);
  } else if (m == ${MAT.panel}) {
    s.albedo = uPanel;
    s.gloss = 0.2;
  } else if (m == ${MAT.marker}) {
    s.albedo = vec3(0.35, 0.02, 0.015);
    s.glow = vec3(0.45, 0.01, 0.006) * uLamps.x;
  } else if (m == ${MAT.chrome}) {
    s.albedo = vec3(0.12);
    s.f0 = 0.6;
    s.gloss = 0.9;
    s.rough = 0.12;
  } else if (m == ${MAT.mirror}) {
    s.albedo = vec3(0.01);
    s.f0 = 0.8;
    s.gloss = 1.0;
    s.rough = 0.03;
  } else if (m == ${MAT.reflex}) {
    s.albedo = vec3(0.3, 0.016, 0.012);
    s.gloss = 0.4;
  }
  return s;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 P = vWorld;
  vec3 eye = vec3(0.0, EYE_Y, 0.0) - P;
  float dist = length(eye);
  vec3 V = eye / dist;
  int m = int(vMaterial + 0.5);
  float px = 0.7 * length(fwidth(vLocal)) + 1e-5;

  // The light that falls on the surface: the two rows, and what the tunnel
  // sends back from all round. Beyond the portal there is only the evening sky.
  float inside = 1.0 - smoothstep(PORTAL - 2.0, PORTAL + 8.0, P.z);
  float around = 0.3 * N.z * N.z + 0.47 * N.x * N.x + (N.y > 0.0 ? 0.4 : 0.12) * N.y * N.y;
  float low = mix(0.55, 1.0, smoothstep(0.1, 0.9, P.y));
  vec3 E = TINT * (row(P, N, ROW_X) + row(P, N, -ROW_X) + around * low * inside);
  E += (vec3(0.14, 0.2, 0.38) * (0.6 + 0.4 * N.y) + vec3(0.22, 0.14, 0.06) * (0.3 + 0.7 * max(N.y, 0.0))) * (1.0 - inside);

  vec2 at = m == ${MAT.plate} ? vec2(vLocal.x / ${n(PLATE_HALF)}, (2.0 * vLocal.y - uPlate.x - uPlate.y) / (uPlate.y - uPlate.x)) : vec2(0.0, 0.3);
  Surface s = made(m, at, px);
  // What is marked on the bodywork: lamps, the plate, trim.
  if (m == ${MAT.paint}) {
    vec3 q = vec3(abs(vLocal.x), vLocal.yz);
    for (int i = 0; i < ${MOST_MARKS}; i += 1) {
      if (i >= uMarks) break;
      float r = uMarkAt[i].w;
      vec3 d = abs(q - uMarkAt[i].xyz) - uMarkSize[i].xyz + r;
      float edge = length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r;
      float cover = clamp(0.5 - edge / px, 0.0, 1.0);
      if (cover > 0.0) {
        Surface t = made(int(uMarkSize[i].w + 0.5), (q.xy - uMarkAt[i].xy) / uMarkSize[i].xy, px);
        s.albedo = mix(s.albedo, t.albedo, cover);
        s.glow = mix(s.glow, t.glow, cover);
        s.f0 = mix(s.f0, t.f0, cover);
        s.gloss = mix(s.gloss, t.gloss, cover);
        s.rough = mix(s.rough, t.rough, cover);
      }
    }
  }
  // The roof of a box body: bare sheet with a rib every so often, and never clean.
  if (m == ${MAT.panel} && N.y > 0.7) {
    float rib = 1.0 - smoothstep(0.012, 0.03, abs(fract(vLocal.z / 0.62) - 0.5) * 0.62);
    s.albedo = uPanel * mix(0.29, 0.2, rib);
    s.gloss = 0.0;
  }
  vec3 albedo = s.albedo;
  vec3 glow = s.glow;
  float f0 = s.f0;
  float gloss = s.gloss;
  float rough = s.rough;

  vec3 light = albedo * E / PI;
  vec4 mirror = mirrored(P, N, V, f0, rough) * gloss;
  light = light * (1.0 - mirror.a) + mirror.rgb + glow;

  if (uShow == 1) {
    colour = vec4(N * 0.5 + 0.5, 1.0);
    return;
  }
  if (uShow == 2) {
    colour = vec4(fract(vec3(0.37, 0.71, 0.13) * float(m + 1)), 1.0);
    return;
  }
  if (uShow == 3) light = vec3(0.8) * E / PI;
  colour = vec4((develop(light, dist) + grain()) * uFade, uFade);
}`;

// What a vehicle takes away from the road, taking the vehicle as a box. The
// road is worn smooth: more than half of what the camera sees of it is the
// luminaires mirrored in it, from a few metres to some thirty beyond each
// point. A vehicle hides that reflection on the side of the camera, and under
// and beside itself it keeps the light of the rows off the road. Neither has
// an edge, the rows being long: each is the share of a row that the box hides.
const SHADOW_VERTEX = `#version 300 es
${SCENE}${LENS}
layout(location = 0) in vec2 aCorner;
uniform vec4 uReach; // the patch of road to draw: x from and to, z from and to
out vec2 vRoad;
void main() {
  vRoad = mix(uReach.xz, uReach.yw, aCorner);
  gl_Position = lens(vec3(vRoad.x, 0.0, vRoad.y));
}`;

const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
${SCENE}${DEVELOP}
in vec2 vRoad;
uniform vec4 uBox; // the vehicle: x from and to, z from and to
uniform vec2 uTall; // its underside and its top
uniform float uShine; // how much of the reflection it hides the vehicle gives back with its own
uniform float uFade;
out vec4 colour;

// Of the light a row gives a point of the road, the share that comes from before the angle p along the row.
float matt(float p) {
  return 0.5 * (p + 0.5 * sin(2.0 * p));
}
// Of a row's reflection in the road, the share that comes from before s metres beyond the point. Fitted to the road of the picture.
float mirror(float s, float dx) {
  float u = max(s + 1.2 + 1.15 * dx, 0.0);
  float c = 11.0 + 1.3 * dx;
  return 1.0 - c * c / (u * u + c * c);
}

// x: what one row sends to the camera by way of this point of the road. y: what is left of it with the vehicle there.
vec2 row(vec2 Q, float x) {
  float dx = abs(x - Q.x);
  float d = sqrt(dx * dx + ROW_Y * ROW_Y);
  float from = ROW_FROM - Q.y;
  float to = ROW_TO - Q.y;
  float m0 = matt(atan(from / d));
  float m1 = matt(atan(to / d));
  float g0 = mirror(from, dx);
  float g1 = mirror(to, dx);
  float body = 0.2155 * ROW_Y * ROW_Y / (d * d * d) * (m1 - m0) / (0.5 * PI);
  float gloss = 0.085 * pow(10.43 / (10.43 + dx * dx), 1.5) * (g1 - g0);
  vec2 all = vec2(body + gloss);
  // Seen along the tunnel, the line from the road to the row is inside the outline of the box from ta to tb.
  float ta = uTall.x / ROW_Y;
  float tb = uTall.y / ROW_Y;
  float D = x - Q.x;
  if (abs(D) > 1e-4) {
    float t0 = (uBox.x - Q.x) / D;
    float t1 = (uBox.y - Q.x) / D;
    ta = max(ta, min(t0, t1));
    tb = min(tb, max(t0, t1));
  } else if (Q.x < uBox.x || Q.x > uBox.y) return all;
  if (tb <= ta) return all;
  // A body is rounder than its box, and a luminaire has some width: no hard edge where the line only just meets the box.
  float soft = smoothstep(0.0, 0.14, tb - ta);
  // Along the tunnel, that puts this stretch of the row behind the box.
  float a = uBox.z - Q.y;
  float b = uBox.w - Q.y;
  float lo = max(a / (a >= 0.0 ? tb : ta), from);
  float hi = min(b / (b >= 0.0 ? ta : tb), to);
  if (hi <= lo) return all;
  float hidden = soft * (matt(atan(hi / d)) - matt(atan(lo / d))) / max(m1 - m0, 1e-5);
  float lost = soft * (mirror(hi, dx) - mirror(lo, dx)) / max(g1 - g0, 1e-5);
  return vec2(all.x, body * (1.0 - hidden) + gloss * (1.0 - lost * (1.0 - uShine)));
}

void main() {
  vec2 road = vec2(0.003) + row(vRoad, -ROW_X) + row(vRoad, ROW_X);
  float dist = length(vec3(vRoad.x, EYE_Y, vRoad.y));
  float full = develop(road.x * TINT, dist).g;
  float less = develop(road.y * TINT, dist).g;
  float outside = smoothstep(PORTAL - 8.0, PORTAL, vRoad.y);
  colour = vec4(0.0, 0.0, 0.0, (1.0 - less / full) * uFade * (1.0 - outside));
}`;

// Light that spills round a lamp, as through a lens, and the light a lamp throws on the road.
const GLOW_VERTEX = `#version 300 es
${SCENE}${LENS}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aCorner;
layout(location = 2) in vec4 aColour;
out vec2 vCorner;
out vec4 vColour;
void main() {
  vCorner = aCorner;
  vColour = aColour;
  gl_Position = lens(aPosition);
}`;

const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vCorner;
in vec4 vColour;
out vec4 colour;
void main() {
  float g = max(0.0, exp(-4.5 * dot(vCorner, vCorner)) - 0.0111);
  colour = vec4(vColour.rgb * vColour.a * g, 0.0);
}`;

const SIGN_VERTEX = `#version 300 es
${SCENE}${LENS}
layout(location = 0) in vec2 aCorner;
uniform vec4 uFace; // the middle of the face and half its side
out vec2 vAt;
void main() {
  vAt = vec2(aCorner.x, 1.0 - aCorner.y);
  gl_Position = lens(vec3(uFace.xy + (aCorner * 2.0 - 1.0) * uFace.w, uFace.z));
}`;

const SIGN_FRAGMENT = `#version 300 es
precision highp float;
precision mediump sampler2DArray;
in vec2 vAt;
uniform sampler2DArray uSigns;
uniform vec3 uShown; // the face before, the face now, how far the change has got
uniform float uDim;
out vec4 colour;
void main() {
  vec2 cell = vAt * ${n(CELLS)};
  ivec2 at = ivec2(clamp(floor(cell), 0.0, ${n(CELLS - 1)}));
  vec4 each = mix(texelFetch(uSigns, ivec3(at, int(uShown.x + 0.5)), 0), texelFetch(uSigns, ivec3(at, int(uShown.y + 0.5)), 0), uShown.z);
  vec4 merged = mix(texture(uSigns, vec3(vAt, uShown.x)), texture(uSigns, vec3(vAt, uShown.y)), uShown.z);
  // Close to, each LED is a dot. From far off they run together.
  float fine = clamp(2.2 - fwidth(cell.x) * 2.2, 0.0, 1.0);
  float led = 1.0 - smoothstep(0.26, 0.47, length(fract(cell) - 0.5));
  colour = mix(merged * 0.7, each * led, fine) * uDim;
}`;

// The faces a sign can show, as LEDs lit or not: 0 blank, 1 lane open, 2 lane closed, then the speed limits.
const FACES = { blank: 0, open: 1, closed: 2, 80: 3, 60: 4, 40: 5 };
const DIGITS = {
  0: ["..######..", ".########.", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", "##......##", ".########.", "..######.."],
  4: ["......###.", ".....####.", "....##.##.", "...##..##.", "..##...##.", ".##....##.", "##.....##.", "##.....##.", "##########", "##########", ".......##.", ".......##.", ".......##.", ".......##."],
  6: ["..######..", ".########.", "##......##", "##........", "##........", "##.#####..", "#########.", "###.....##", "##......##", "##......##", "##......##", "##......##", ".########.", "..######.."],
  8: ["..######..", ".########.", "##......##", "##......##", "##......##", ".########.", ".########.", "##......##", "##......##", "##......##", "##......##", "##......##", ".########.", "..######.."],
};
const GREEN = [52, 255, 110];
const RED = [255, 40, 30];
const WHITE = [255, 244, 214];

function faces() {
  const count = Object.keys(FACES).length;
  const data = new Uint8Array(count * CELLS * CELLS * 4);
  const mean = [];
  const set = (face, x, y, c) => data.set([c[0], c[1], c[2], 255], ((face * CELLS + y) * CELLS + x) * 4);
  const mid = (CELLS - 1) / 2;
  for (let y = 0; y < CELLS; y += 1)
    for (let x = 0; x < CELLS; x += 1) {
      const dx = x - mid;
      const dy = y - mid;
      // lane open: an arrow pointing down at the lane
      if ((Math.abs(dx) <= 2.5 && y >= 5 && y <= 22) || (y >= 18 && y <= 31 && Math.abs(dx) <= (31 - y) * 0.85 + 0.5)) set(FACES.open, x, y, GREEN);
      // lane closed: a cross
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 13 && (Math.abs(dx - dy) <= 3 || Math.abs(dx + dy) <= 3)) set(FACES.closed, x, y, RED);
      // a speed limit: a red ring, the figures inside it
      const r = Math.hypot(dx, dy);
      if (r >= 13.6 && r <= 17.2) for (const limit of [80, 60, 40]) set(FACES[limit], x, y, RED);
    }
  for (const limit of [80, 60, 40]) {
    const text = String(limit);
    for (let i = 0; i < 2; i += 1) {
      const rows = DIGITS[text[i]];
      for (let y = 0; y < rows.length; y += 1) for (let x = 0; x < 10; x += 1) if (rows[y][x] === "#") set(FACES[limit], 7 + i * 12 + x, 11 + y, WHITE);
    }
  }
  for (let f = 0; f < count; f += 1) {
    const sum = [0, 0, 0];
    for (let i = 0; i < CELLS * CELLS; i += 1) for (let c = 0; c < 3; c += 1) sum[c] += data[(f * CELLS * CELLS + i) * 4 + c] / 255;
    mean.push(sum.map((s) => s / (CELLS * CELLS)));
  }
  return { data, count, mean };
}

/** Paints, as the share of light each sends back. */
const PAINT = [
  [0.8, 0.8, 0.79],
  [0.42, 0.43, 0.44],
  [0.1, 0.105, 0.11],
  [0.02, 0.02, 0.022],
  [0.03, 0.07, 0.2],
  [0.35, 0.03, 0.03],
];
const PANEL = [0.7, 0.7, 0.68];
const CLEARANCE = 0.18;
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// What each lamp adds round itself: colour, how far it reaches in metres, how strong.
const SPILL = {
  tail: { colour: [1, 0.1, 0.05], reach: 0.26, strength: 0.2 },
  brake: { colour: [1, 0.1, 0.05], reach: 0.8, strength: 0.55 },
  stop: { colour: [1, 0.12, 0.06], reach: 0.5, strength: 0.5 },
  turn: { colour: [1, 0.55, 0.08], reach: 0.65, strength: 0.65 },
  marker: { colour: [1, 0.1, 0.05], reach: 0.2, strength: 0.22 },
};

/** Sizes a drawing to the space its canvas takes on the page, in CSS pixels. */
function fit(canvas, width, ratio = 1) {
  const w = Math.max(2, Math.min(1920, Math.round(width * Math.min(ratio, 2))));
  const h = Math.round(w / CAMERA.aspect);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function compile(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "shader");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "program");
  const at = {};
  return { program, at: (name) => (name in at ? at[name] : (at[name] = gl.getUniformLocation(program, name))) };
}

/**
 * Starts the live view on a canvas laid over the picture of the tunnel.
 * Returns null where WebGL 2 is missing: the picture then stands on its own.
 * @param {HTMLCanvasElement} canvas
 * @param {{ still?: boolean, onLost?: () => void }} [options] `still`: nothing blinks or fades
 */
export function createView(canvas, { still = false, onLost } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: "low-power" });
  if (!gl) return null;
  let lost = false;
  const whenLost = (event) => {
    event.preventDefault();
    lost = true;
    if (onLost) onLost();
  };
  canvas.addEventListener("webglcontextlost", whenLost);
  // Without a graphics card the browser draws all of this on the processor, many times slower. The page is told, to ask less of it.
  let renderer = String(gl.getParameter(gl.RENDERER) || "");
  if (/webkit webgl/i.test(renderer)) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || "");
  }
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);

  let body;
  let shadow;
  let glow;
  let sign;
  try {
    body = compile(gl, BODY_VERTEX, BODY_FRAGMENT);
    shadow = compile(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    glow = compile(gl, GLOW_VERTEX, GLOW_FRAGMENT);
    sign = compile(gl, SIGN_VERTEX, SIGN_FRAGMENT);
  } catch (error) {
    canvas.removeEventListener("webglcontextlost", whenLost);
    if (typeof console !== "undefined") console.warn("Camera view: falling back to the still picture.", error);
    return null;
  }

  // The meshes of the fleet, one buffer each.
  const meshes = new Map();
  function upload(data) {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const bytes = STRIDE * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, bytes, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, bytes, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, bytes, 24);
    return { vao, buffer, count: data.length / STRIDE };
  }
  for (const [kind, levels] of Object.entries(buildFleet())) meshes.set(kind, levels.map(upload));
  // What is marked on each body, laid out as the shader takes it.
  const marks = {};
  for (const [kind, list] of Object.entries(MARKS)) {
    const count = Math.min(MOST_MARKS, list.length / 8);
    const at = new Float32Array(MOST_MARKS * 4);
    const size = new Float32Array(MOST_MARKS * 4);
    for (let i = 0; i < count; i += 1) {
      at.set(list.slice(i * 8, i * 8 + 4), i * 4);
      size.set(list.slice(i * 8 + 4, i * 8 + 8), i * 4);
    }
    marks[kind] = { at, size, count };
  }

  // A square, for the shadows and the faces of the signs.
  const square = { vao: gl.createVertexArray(), buffer: gl.createBuffer() };
  gl.bindVertexArray(square.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, square.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

  // The spill of the lamps, written afresh every frame.
  const SPRITE = 9 * 6;
  let sprites = new Float32Array(SPRITE * 256);
  let spriteCount = 0;
  const spill = { vao: gl.createVertexArray(), buffer: gl.createBuffer() };
  gl.bindVertexArray(spill.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, spill.buffer);
  gl.bufferData(gl.ARRAY_BUFFER, sprites.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);
  gl.bindVertexArray(null);

  const CORNERS = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
  /** A patch of light at p, spreading along the axes a and b. */
  function sprite(p, a, b, colour, strength) {
    if (strength <= 0.002) return;
    if ((spriteCount + 1) * SPRITE > sprites.length) {
      const more = new Float32Array(sprites.length * 2);
      more.set(sprites);
      sprites = more;
    }
    let o = spriteCount * SPRITE;
    for (let i = 0; i < 6; i += 1) {
      const cx = CORNERS[i * 2];
      const cy = CORNERS[i * 2 + 1];
      sprites[o] = p[0] + a[0] * cx + b[0] * cy;
      sprites[o + 1] = p[1] + a[1] * cx + b[1] * cy;
      sprites[o + 2] = p[2] + a[2] * cx + b[2] * cy;
      sprites[o + 3] = cx;
      sprites[o + 4] = cy;
      sprites[o + 5] = colour[0];
      sprites[o + 6] = colour[1];
      sprites[o + 7] = colour[2];
      sprites[o + 8] = strength;
      o += 9;
    }
    spriteCount += 1;
  }
  function drawSprites() {
    if (!spriteCount) return;
    gl.useProgram(glow.program);
    gl.bindVertexArray(spill.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, spill.buffer);
    const used = sprites.subarray(0, spriteCount * SPRITE);
    if (gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) < used.byteLength) gl.bufferData(gl.ARRAY_BUFFER, sprites.byteLength, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, used);
    gl.drawArrays(gl.TRIANGLES, 0, spriteCount * 6);
    spriteCount = 0;
  }

  // The faces of the signs, one layer of a texture each.
  const led = faces();
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, CELLS, CELLS, led.count, 0, gl.RGBA, gl.UNSIGNED_BYTE, led.data);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Every sign in view: over lane 1, the speed limit, over lane 2, at each gantry ahead.
  const signs = [];
  for (const z of GANTRY_Z) for (let slot = 0; slot < 3; slot += 1) signs.push({ x: SIGNS.x[slot], y: (SIGNS.bottom + SIGNS.top) / 2, z: z - 0.01, slot, now: -1, was: 0, since: -1e9 });

  gl.disable(gl.CULL_FACE);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  const hazy = (z) => Math.exp(-LOOK.fog * Math.min(z, BORE.portalZ));

  /**
   * Draws one frame.
   * @param {object} state
   * @param {Array} state.cars the vehicles of the traffic simulation
   * @param {number} state.speed the limit shown on the signs
   * @param {boolean} state.closed whether lane 2 is closed
   * @param {number} state.now seconds, for what blinks and what fades
   * @param {number} [state.show] 1 the way surfaces face, 2 what they are made of, 3 the light alone
   * @param {Array} [state.props] other things to stand in the tunnel, for checking the view against the picture
   */
  function draw({ cars = [], speed = 80, closed = false, now = 0, show = 0, props = [] }) {
    if (lost) return;
    const w = canvas.width;
    const h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // indicators are on for half of each beat, and take a moment to come on and go off
    const flash = still ? 1 : Math.min(1, Math.max(0, (0.25 - Math.abs(((now * HAZARD_HZ) % 1) - 0.5)) * 12 + 0.5));

    // What there is to draw, the farthest first.
    const list = [];
    for (const c of cars) {
      const size = FLEET[c.kind];
      const tail = ahead(c.x);
      if (tail + size.length < NEAR || tail > FADE[1]) continue;
      const fade = still ? (tail > FADE[0] ? 0 : 1) : 1 - Math.min(1, Math.max(0, (tail - FADE[0]) / (FADE[1] - FADE[0])));
      if (fade <= 0) continue;
      const paint = PAINT[c.paint] || PAINT[0];
      // the full body close to, lighter ones as it shrinks: by how many pixels wide it is drawn
      const wide = (CAMERA.focal * w * size.width) / Math.max(tail, NEAR);
      const detail = wide > 100 ? 0 : wide > 38 ? 1 : 2;
      list.push({ mesh: meshes.get(c.kind)[detail], kind: c.kind, x: across(c.y), y: 0, z: tail + size.length / 2, half: size.length / 2, wide: size.width, tall: size.height, sin: Math.sin(c.yaw), cos: Math.cos(c.yaw), paint, shine: 0.4 * luma(c.kind === "truck" ? PANEL : paint), gloss: 1, tail: 1, brake: c.brake || 0, turn: c.hazard ? flash : 0, fade });
    }
    for (const p of props) {
      if (!meshes.has(p.mesh)) meshes.set(p.mesh, upload(p.mesh));
      list.push({ mesh: meshes.get(p.mesh), kind: null, x: p.x || 0, y: p.y || 0, z: p.z || 0, half: p.half || 0, wide: p.wide || 0, tall: p.tall || 0, sin: Math.sin(p.yaw || 0), cos: Math.cos(p.yaw || 0), paint: p.paint || PAINT[0], shine: 0.4 * luma(p.paint || PAINT[0]), gloss: p.gloss === undefined ? 1 : p.gloss, tail: p.tail || 0, brake: p.brake || 0, turn: p.turn || 0, fade: 1, lamps: p.lamps, plate: p.plate });
    }
    list.sort((a, b) => b.z - a.z);

    // Shadows on the road.
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(shadow.program);
    gl.uniform2f(shadow.at("uSize"), w, h);
    gl.bindVertexArray(square.vao);
    const edge = BORE.kerbX;
    for (const v of list) {
      if (!v.tall || v.y > 0.01) continue;
      // a vehicle that is turning throws the shadow of the box that holds it
      const hx = (v.wide / 2) * Math.abs(v.cos) + v.half * Math.abs(v.sin);
      const hz = v.half * Math.abs(v.cos) + (v.wide / 2) * Math.abs(v.sin);
      const reach = 2 + v.tall * 2.2;
      const x0 = Math.max(-edge, v.x - hx - reach);
      const x1 = Math.min(edge, v.x + hx + reach);
      // the reflection it hides reaches a long way towards the camera, the shadow only a little way beyond it
      const z0 = Math.max(NEAR, v.z - hz - 6 - v.tall * 6);
      const z1 = v.z + hz + 6;
      if (x1 <= x0 || z1 <= z0) continue;
      gl.uniform4f(shadow.at("uReach"), x0, x1, z0, z1);
      gl.uniform4f(shadow.at("uBox"), v.x - hx, v.x + hx, v.z - hz, v.z + hz);
      gl.uniform2f(shadow.at("uTall"), v.kind ? CLEARANCE : 0, v.tall);
      gl.uniform1f(shadow.at("uShine"), v.shine);
      gl.uniform1f(shadow.at("uFade"), v.fade);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // The light of brake lamps and indicators on the road behind.
    gl.blendFunc(gl.ONE, gl.ONE);
    for (const v of list) {
      if (!v.kind) continue;
      const clear = hazy(v.z) * v.fade;
      const p = [v.x - v.sin * (v.half + 1.7), 0.01, v.z - v.cos * (v.half + 1.7)];
      if (v.brake > 0.02) sprite(p, [1.7, 0, 0], [0, 0, 2.6], SPILL.brake.colour, 0.11 * v.brake * clear);
      if (v.turn > 0.02) sprite(p, [2.1, 0, 0], [0, 0, 2.8], SPILL.turn.colour, 0.1 * v.turn * clear);
    }
    drawSprites();

    // The vehicles.
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(body.program);
    gl.uniform2f(body.at("uSize"), w, h);
    gl.uniform1i(body.at("uShow"), show);
    gl.uniform3fv(body.at("uPanel"), PANEL);
    for (const v of list) {
      gl.bindVertexArray(v.mesh.vao);
      gl.uniform4f(body.at("uPlace"), v.x, v.y, v.z, v.half);
      gl.uniform2f(body.at("uTurn"), v.sin, v.cos);
      gl.uniform3fv(body.at("uPaint"), v.paint);
      gl.uniform1f(body.at("uGloss"), v.gloss);
      gl.uniform3f(body.at("uLamps"), v.tail, v.brake, v.turn);
      gl.uniform2fv(body.at("uPlate"), (v.kind && PLATE[v.kind]) || v.plate || [0, 1]);
      gl.uniform1f(body.at("uFade"), v.fade);
      const marked = v.kind && marks[v.kind];
      gl.uniform1i(body.at("uMarks"), marked ? marked.count : 0);
      if (marked) {
        gl.uniform4fv(body.at("uMarkAt"), marked.at);
        gl.uniform4fv(body.at("uMarkSize"), marked.size);
      }
      gl.drawArrays(gl.TRIANGLES, 0, v.mesh.count);
    }

    // The spill of their lamps: hidden behind a nearer vehicle, never by the lamp's own.
    gl.depthMask(false);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (!show)
      for (const v of list) {
        const lamps = v.kind ? REAR_LAMPS[v.kind] : v.lamps;
        if (!lamps) continue;
        const clear = hazy(v.z) * v.fade;
        for (const [lx, ly, lz, which] of lamps) {
          const s = SPILL[which];
          const level = which === "turn" ? v.turn : which === "stop" ? v.brake : v.tail;
          for (const side of lx > 0 ? [1, -1] : [1]) {
            const px = side * lx;
            const pz = lz - 0.08 - v.half;
            const p = [v.x + px * v.cos + pz * v.sin, v.y + ly, v.z - px * v.sin + pz * v.cos];
            sprite(p, [s.reach, 0, 0], [0, s.reach, 0], s.colour, s.strength * level * clear);
            if (which === "tail" && v.brake > 0.02) sprite(p, [SPILL.brake.reach, 0, 0], [0, SPILL.brake.reach, 0], SPILL.brake.colour, SPILL.brake.strength * v.brake * clear);
          }
        }
      }
    drawSprites();

    // The signs.
    const wanted = [FACES.open, FACES[speed] || FACES.blank, closed ? FACES.closed : FACES.open];
    for (const s of signs) {
      const face = wanted[s.slot];
      if (face !== s.now) {
        s.was = s.now < 0 ? face : s.now;
        s.now = face;
        s.since = s.was === face ? -1e9 : now;
      }
      const through = still ? 1 : Math.min(1, Math.max(0, (now - s.since) / 0.18));
      const dim = 0.55 + 0.45 * hazy(s.z);
      const half = SIGNS.face;
      const mean = led.mean[s.now].map((c, i) => c * through + led.mean[s.was][i] * (1 - through));
      sprite([s.x, s.y, s.z - 0.02], [half * 2.3, 0, 0], [0, half * 2.3, 0], mean, 1.5 * dim);
      s.through = through;
      s.dim = dim;
    }
    drawSprites();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(sign.program);
    gl.bindVertexArray(square.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.uniform1i(sign.at("uSigns"), 0);
    for (const s of signs) {
      gl.uniform4f(sign.at("uFace"), s.x, s.y, s.z, SIGNS.face);
      gl.uniform3f(sign.at("uShown"), s.was, s.now, s.through);
      gl.uniform1f(sign.at("uDim"), s.dim);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.bindVertexArray(null);
  }

  const resize = (width, ratio) => fit(canvas, width, ratio);

  function dispose() {
    canvas.removeEventListener("webglcontextlost", whenLost);
    if (lost) return;
    lost = true;
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
  }

  return { draw, resize, dispose, software };
}

/**
 * The signs alone, for a browser that cannot run the live view: the same
 * faces in the same places over the picture, drawn on a plain canvas. The
 * traffic is left to the plan.
 * Returns null where there is no canvas to draw on either.
 * @param {HTMLCanvasElement} canvas a canvas of its own: one that WebGL has had will not do
 */
export function createSigns(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const led = faces();
  const size = CELLS * CELLS * 4;
  const shown = [];
  for (let f = 0; f < led.count; f += 1) {
    // From far off the LEDs run together: the face as a small picture, a pixel to the LED.
    const merged = document.createElement("canvas");
    merged.width = CELLS;
    merged.height = CELLS;
    const into = merged.getContext("2d");
    const picture = into.createImageData(CELLS, CELLS);
    picture.data.set(led.data.subarray(f * size, (f + 1) * size));
    into.putImageData(picture, 0, 0);
    // Close to, each LED is a dot: where they are, colour by colour.
    const dots = new Map();
    for (let i = 0; i < CELLS * CELLS; i += 1) {
      const at = f * size + i * 4;
      if (!led.data[at + 3]) continue;
      const colour = `rgb(${led.data[at]}, ${led.data[at + 1]}, ${led.data[at + 2]})`;
      if (!dots.has(colour)) dots.set(colour, []);
      dots.get(colour).push(i % CELLS, Math.floor(i / CELLS));
    }
    // The light a lit face throws round itself.
    const most = Math.max(...led.mean[f], 1e-6);
    shown.push({ merged, dots, glow: led.mean[f].map((c) => Math.round((255 * c) / most)).join(", "), strength: Math.min(1, most * 1.5) });
  }
  const hazy = (z) => Math.exp(-LOOK.fog * Math.min(z, BORE.portalZ));

  /** @param {{ speed?: number, closed?: boolean }} state what the signs show */
  function draw({ speed = 80, closed = false }) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    const wanted = [FACES.open, FACES[speed] || FACES.blank, closed ? FACES.closed : FACES.open];
    for (const z of GANTRY_Z) {
      const half = (CAMERA.focal * w * SIGNS.face) / z;
      const pitch = (2 * half) / CELLS;
      const fine = Math.min(1, Math.max(0, 2.2 - 2.2 / pitch));
      const dim = 0.55 + 0.45 * hazy(z);
      for (let slot = 0; slot < 3; slot += 1) {
        const face = shown[wanted[slot]];
        const [x, y] = project(SIGNS.x[slot], (SIGNS.bottom + SIGNS.top) / 2, z, w, h);
        const reach = half * 2.3;
        const light = ctx.createRadialGradient(x, y, 0, x, y, reach);
        for (const [stop, share] of [[0, 1], [0.25, 0.75], [0.5, 0.32], [0.75, 0.07], [1, 0]]) light.addColorStop(stop, `rgba(${face.glow}, ${(face.strength * dim * share).toFixed(4)})`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = light;
        ctx.fillRect(x - reach, y - reach, 2 * reach, 2 * reach);
        if (fine < 1) {
          ctx.globalAlpha = 0.7 * (1 - fine) * dim;
          ctx.drawImage(face.merged, x - half, y - half, 2 * half, 2 * half);
        }
        if (fine > 0) {
          ctx.globalAlpha = fine * dim;
          for (const [colour, cells] of face.dots) {
            ctx.fillStyle = colour;
            ctx.beginPath();
            for (let i = 0; i < cells.length; i += 2) {
              const px = x - half + (cells[i] + 0.5) * pitch;
              const py = y - half + (cells[i + 1] + 0.5) * pitch;
              ctx.moveTo(px + pitch * 0.37, py);
              ctx.arc(px, py, pitch * 0.37, 0, 2 * Math.PI);
            }
            ctx.fill();
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  return { draw, resize: (width, ratio) => fit(canvas, width, ratio), dispose() {}, software: true, flat: true };
}
