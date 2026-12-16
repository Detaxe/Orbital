import * as THREE from 'three'
import type { BodyClass } from '../../data/types'
import { CLASS_INDEX } from '../../data/types'

const NOISE = /* glsl */ `
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  v += a * vnoise(p); p *= 2.03; a *= 0.5;
  v += a * vnoise(p); p *= 2.03; a *= 0.5;
  v += a * vnoise(p); p *= 2.03; a *= 0.5;
  if (uOctaves > 3.5) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
  if (uOctaves > 4.5) { v += a * vnoise(p); }
  return v;
}
float craterField(vec3 p, float scale) {
  vec3 q = p * scale;
  vec3 cell = floor(q);
  float d = 1.4;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      for (int z = -1; z <= 1; z++) {
        vec3 id = cell + vec3(float(x), float(y), float(z));
        vec3 center = id + hash13(id + vec3(uSeed)) * 0.85;
        d = min(d, length(q - center));
      }
    }
  }
  float bowl = 1.0 - smoothstep(0.0, 0.34, d);
  float rim = smoothstep(0.3, 0.38, d) - smoothstep(0.38, 0.52, d);
  return bowl * 0.85 - rim * 0.22;
}
`

const TERRAIN = /* glsl */ `
float terrain(vec3 p) {
  vec3 sp = p + vec3(uSeed * 0.017, uSeed * 0.011, uSeed * 0.023);
  if (uClass > 1.5 && uClass < 3.5) return 0.0;
  if (uClass > 8.5) return 0.0;
  float base = fbm(sp * 2.1);
  if (uClass > 4.5 && uClass < 5.5) base = fbm(sp * 2.4 + fbm(sp * 1.2) * 0.55);
  if (uClass < 0.5 || (uClass > 7.5 && uClass < 8.5)) {
    float c = craterField(sp, 2.5);
    if (uOctaves > 4.0 && uDetail > 0.5) c += craterField(sp, 5.2) * 0.55;
    base = base * 0.65 - c;
  }
  if (uClass > 6.5 && uClass < 7.5) base = 1.0 - abs(fbm(sp * 3.0) * 2.0 - 1.0);
  return base;
}
`

export interface PlanetUniformSet {
  uClass: { value: number }
  uPalA: { value: THREE.Color }
  uPalB: { value: THREE.Color }
  uPalC: { value: THREE.Color }
  uPalD: { value: THREE.Color }
  uSeed: { value: number }
  uRelief: { value: number }
  uOcean: { value: number }
  uIce: { value: number }
  uClouds: { value: number }
  uRoughness: { value: number }
  uEmissive: { value: number }
  uTime: { value: number }
  uOctaves: { value: number }
  uDetail: { value: number }
  uLight: { value: THREE.Vector3 }
  uPlanetCenter: { value: THREE.Vector3 }
  uTilt: { value: number }
  uHasRing: { value: number }
  uRingInner: { value: number }
  uRingOuter: { value: number }
  uRingSeed: { value: number }
}

function planetUniforms(): PlanetUniformSet {
  return {
    uClass: { value: 0 },
    uPalA: { value: new THREE.Color('#888888') },
    uPalB: { value: new THREE.Color('#666666') },
    uPalC: { value: new THREE.Color('#aaaaaa') },
    uPalD: { value: new THREE.Color('#ffffff') },
    uSeed: { value: 1 },
    uRelief: { value: 0.4 },
    uOcean: { value: 0 },
    uIce: { value: 0 },
    uClouds: { value: 0 },
    uRoughness: { value: 0.7 },
    uEmissive: { value: 0 },
    uTime: { value: 0 },
    uOctaves: { value: 4 },
    uDetail: { value: 1 },
    uLight: { value: new THREE.Vector3(0, 0, 0) },
    uPlanetCenter: { value: new THREE.Vector3() },
    uTilt: { value: 0 },
    uHasRing: { value: 0 },
    uRingInner: { value: 1.4 },
    uRingOuter: { value: 2.3 },
    uRingSeed: { value: 1 },
  }
}

const PLANET_VERTEX = /* glsl */ `
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform float uSeed;
uniform float uRelief;
uniform float uOctaves;
uniform float uDetail;
uniform float uClass;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;
${NOISE}
${TERRAIN}
void main() {
  vec3 np = normalize(position);
  float h = terrain(np);
  float displace = (uClass == 2.0 || uClass == 3.0 || uClass == 9.0) ? 0.0 : h * uRelief * 0.05;
  vec3 displaced = position + normal * displace;
  vec4 world = modelMatrix * vec4(displaced, 1.0);
  vWorld = world.xyz;
  vObj = np;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
}
`

const PLANET_FRAGMENT = /* glsl */ `
precision highp float;
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform float uClass;
uniform vec3 uPalA;
uniform vec3 uPalB;
uniform vec3 uPalC;
uniform vec3 uPalD;
uniform float uSeed;
uniform float uRelief;
uniform float uOcean;
uniform float uIce;
uniform float uClouds;
uniform float uRoughness;
uniform float uEmissive;
uniform float uTime;
uniform float uOctaves;
uniform float uDetail;
uniform vec3 uLight;
uniform vec3 uPlanetCenter;
uniform float uTilt;
uniform float uHasRing;
uniform float uRingInner;
uniform float uRingOuter;
uniform float uRingSeed;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;
${NOISE}
${TERRAIN}
float ringDens(float r) {
  float t = (r - uRingInner) / max(uRingOuter - uRingInner, 0.001);
  float bands = sin(r * (46.0 + mod(uRingSeed, 9.0)) + uRingSeed);
  float gaps = smoothstep(0.08, 0.16, abs(fract(t * 7.0) - 0.5));
  float dust = fbm(vec3(r * 3.0, uRingSeed, t * 2.0));
  float edge = smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.82, t);
  return edge * gaps * mix(0.35, 1.0, dust) * (0.55 + 0.45 * bands);
}
void main() {
  vec3 p = vObj;
  vec3 sp = p + vec3(uSeed * 0.017, uSeed * 0.011, uSeed * 0.023);
  vec3 N = normalize(vNormalW);
  if (uDetail > 0.5 && uClass != 2.0 && uClass != 3.0 && uClass != 9.0) {
    float e = 0.018;
    float h = terrain(p);
    float hx = terrain(normalize(p + vec3(e, 0.0, 0.0)));
    float hy = terrain(normalize(p + vec3(0.0, e, 0.0)));
    float hz = terrain(normalize(p + vec3(0.0, 0.0, e)));
    vec3 grad = vec3(hx - h, hy - h, hz - h) / e;
    N = normalize(N - grad * uRelief * 0.55);
  }
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(uLight - vWorld);
  float ndl = dot(N, L);
  float lit = smoothstep(-0.15, 0.35, ndl);
  float wrap = clamp(ndl * 0.42 + 0.58, 0.0, 1.0);
  int kind = int(uClass + 0.5);

  if (kind == 9) {
    float g = fbm(sp * 6.0 + vec3(uTime * 0.015, 0.0, 0.0));
    float limb = pow(clamp(dot(N, V), 0.0, 1.0), 0.5);
    vec3 fire = mix(uPalD, mix(uPalB, uPalA, g), 0.25 + 0.75 * g);
    fire *= mix(0.42, 1.2, limb);
    gl_FragColor = vec4(fire, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
    return;
  }

  float specMask = 0.08;
  float rough = uRoughness;
  float glow = 0.0;
  vec3 albedo = uPalB;
  float h = terrain(p);

  if (kind == 2 || kind == 3) {
    float flow = uTime * (kind == 2 ? 0.035 : 0.012);
    float freq = kind == 2 ? (12.0 + mod(uSeed, 6.0)) : 6.0;
    float warp = fbm(vec3(sp.x * 1.6 + flow, sp.y * 0.35, sp.z) + vec3(uSeed, 0.0, 0.0));
    float band = 0.5 + 0.5 * sin(sp.y * freq + warp * (kind == 2 ? 1.8 : 0.7));
    albedo = mix(uPalB, uPalA, smoothstep(0.2, 0.85, band));
    albedo = mix(albedo, uPalC, smoothstep(0.55, 0.9, fbm(sp * 2.4 + vec3(flow, 0.0, uSeed))));
    vec2 stormP = vec2(sp.x - 0.38, sp.z);
    float storm = exp(-dot(stormP, vec2(stormP.x * 7.0, stormP.y * 16.0)) - pow(sp.y + 0.08, 2.0) * 26.0);
    if (kind == 3) storm *= 0.25;
    albedo = mix(albedo, uPalD, clamp(storm, 0.0, 1.0));
    albedo *= 0.78 + 0.34 * band;
    specMask = 0.06;
    rough = 0.72;
  } else if (kind == 1 || kind == 6) {
    float cont = fbm(sp * 1.8);
    float shore = kind == 6 ? uOcean : uOcean;
    float sea = 1.0 - smoothstep(shore - 0.05, shore + 0.07, cont);
    float iceCap = smoothstep(0.72, 0.92, abs(sp.y));
    float snow = smoothstep(0.62, 0.86, h) * (1.0 - sea);
    float ice = clamp((iceCap + snow) * uIce, 0.0, 1.0);
    vec3 land = mix(uPalB, uPalC, smoothstep(0.35, 0.8, h));
    albedo = mix(land, uPalA, sea);
    albedo = mix(albedo, uPalD, ice);
    specMask = mix(0.04, 0.28, max(sea, ice * 0.4));
    rough = mix(uRoughness, 0.34, max(sea, ice * 0.35));
  } else if (kind == 5) {
    float dune = fbm(sp * 2.6 + fbm(sp) * 0.7);
    albedo = mix(uPalB, uPalA, dune);
    albedo = mix(albedo, uPalC, smoothstep(0.62, 0.92, dune));
    specMask = smoothstep(0.8, 0.95, dune) * 0.35;
    rough = 0.78;
  } else if (kind == 4) {
    float crack = smoothstep(0.46, 0.58, fbm(sp * 4.2));
    albedo = mix(uPalA, uPalC, fbm(sp * 1.8));
    albedo = mix(albedo, uPalB, crack);
    specMask = 0.22;
    rough = 0.38;
  } else if (kind == 7) {
    float ridge = 1.0 - abs(fbm(sp * 3.2) * 2.0 - 1.0);
    albedo = mix(uPalB, uPalA, fbm(sp * 2.0));
    glow = smoothstep(0.58, 0.86, ridge) * uEmissive;
    albedo = mix(albedo, uPalD, glow);
    specMask = 0.2;
    rough = 0.64;
  } else {
    albedo = mix(uPalB, uPalA, smoothstep(0.3, 0.75, fbm(sp * 3.0)));
    albedo = mix(albedo, uPalC, smoothstep(0.15, 0.55, h));
    float dust = fbm(sp * 8.0);
    albedo *= 0.86 + dust * 0.22;
    specMask = 0.07;
    rough = 0.88;
  }

  if (uClouds > 0.02 && kind != 2 && kind != 3) {
    float cloud = fbm(sp * 3.2 + vec3(uTime * 0.01, uSeed, 0.0));
    float cover = smoothstep(1.0 - uClouds, 1.05 - uClouds * 0.35, cloud);
    albedo *= mix(1.0, 0.84, cover);
  }

  if (uHasRing > 0.5) {
    float c = cos(-uTilt);
    float s = sin(-uTilt);
    vec3 rel = vWorld - uPlanetCenter;
    vec3 q = vec3(rel.x, rel.y * c - rel.z * s, rel.y * s + rel.z * c);
    vec3 lw = uLight - uPlanetCenter;
    vec3 lq = vec3(lw.x, lw.y * c - lw.z * s, lw.y * s + lw.z * c);
    vec3 ld = normalize(lq - q);
    if (abs(ld.y) > 0.0008) {
      float t = -q.y / ld.y;
      if (t > 0.0) {
        vec3 hit = q + ld * t;
        float r = length(hit.xz);
        if (r > uRingInner && r < uRingOuter) {
          lit *= 1.0 - ringDens(r) * 0.82;
        }
      }
    }
  }

  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
  float shininess = mix(8.0, 64.0, clamp(1.0 - rough, 0.0, 1.0));
  float spec = pow(ndh, shininess) * specMask * lit;
  vec3 color = albedo * wrap * (0.08 + 0.92 * lit);
  color += vec3(1.0, 0.97, 0.92) * spec * 0.22;
  color += uPalD * glow * (0.25 + 0.9 * (1.0 - lit));
  color += albedo * 0.015;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
}
`

export function createPlanetMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: planetUniforms() as unknown as Record<string, THREE.IUniform>,
    vertexShader: PLANET_VERTEX,
    fragmentShader: PLANET_FRAGMENT,
  })
}

export function applyBodyToMaterial(
  material: THREE.ShaderMaterial,
  body: {
    class: BodyClass
    visual: {
      seed: number
      palette: [string, string, string, string]
      relief: number
      ocean: number
      ice: number
      clouds: number
      roughness: number
      emissive: number
    }
    rings: { inner: number; outer: number; seed: number } | null
    radius: number
  },
  octaves: number,
): void {
  const u = material.uniforms as unknown as PlanetUniformSet
  u.uClass.value = CLASS_INDEX[body.class]
  u.uPalA.value.set(body.visual.palette[0])
  u.uPalB.value.set(body.visual.palette[1])
  u.uPalC.value.set(body.visual.palette[2])
  u.uPalD.value.set(body.visual.palette[3])
  u.uSeed.value = body.visual.seed
  u.uRelief.value = body.visual.relief
  u.uOcean.value = body.visual.ocean
  u.uIce.value = body.visual.ice
  u.uClouds.value = body.visual.clouds
  u.uRoughness.value = body.visual.roughness
  u.uEmissive.value = body.visual.emissive
  u.uOctaves.value = octaves
  u.uHasRing.value = body.rings ? 1 : 0
  u.uRingInner.value = body.rings ? body.rings.inner * body.radius : 1
  u.uRingOuter.value = body.rings ? body.rings.outer * body.radius : 2
  u.uRingSeed.value = body.rings?.seed ?? 1
  if (body.class === 'star') material.toneMapped = false
}

const CLOUD_VERTEX = /* glsl */ `
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vObj = normalize(position);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
}
`

const CLOUD_FRAGMENT = /* glsl */ `
precision highp float;
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform float uSeed;
uniform float uCover;
uniform float uTime;
uniform float uOctaves;
uniform vec3 uLight;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;
${NOISE}
void main() {
  vec3 sp = vObj + vec3(uTime * 0.012, uSeed * 0.01, 0.0);
  float n = fbm(sp * 3.1);
  float alpha = smoothstep(1.0 - uCover, 1.08 - uCover * 0.45, n);
  if (alpha < 0.02) discard;
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uLight - vWorld);
  float lit = smoothstep(-0.2, 0.45, dot(N, L));
  vec3 col = vec3(0.78, 0.8, 0.82) * (0.18 + 0.82 * lit);
  gl_FragColor = vec4(col, alpha * 0.55);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
}
`

export function createCloudMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSeed: { value: 1 },
      uCover: { value: 0.4 },
      uTime: { value: 0 },
      uOctaves: { value: 4 },
      uLight: { value: new THREE.Vector3() },
    },
    vertexShader: CLOUD_VERTEX,
    fragmentShader: CLOUD_FRAGMENT,
    transparent: true,
    depthWrite: false,
  })
}

const ATMO_VERTEX = /* glsl */ `
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
}
`

const ATMO_FRAGMENT = /* glsl */ `
precision highp float;
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform vec3 uLight;
uniform vec3 uColor;
uniform float uStrength;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(uLight - vWorld);
  float fres = pow(1.0 - abs(dot(normalize(N), V)), 2.35);
  float day = smoothstep(-0.35, 0.4, dot(N, L));
  float sunset = pow(1.0 - abs(dot(N, L)), 2.8) * fres;
  vec3 col = uColor * (0.22 + 0.95 * day);
  col += vec3(1.0, 0.46, 0.28) * sunset * 0.65;
  float alpha = clamp(fres * uStrength * (0.25 + 0.85 * day), 0.0, 0.92);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
}
`

export function createAtmosphereMaterial(color: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLight: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Color(color) },
      uStrength: { value: 1 },
    },
    vertexShader: ATMO_VERTEX,
    fragmentShader: ATMO_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  })
}

const CORONA_FRAGMENT = /* glsl */ `
precision highp float;
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform vec3 uColor;
uniform float uStrength;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - abs(dot(N, V)), 4.4);
  float alpha = fres * uStrength;
  if (alpha < 0.03) discard;
  gl_FragColor = vec4(uColor, alpha);
  #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
}
`

export function createCoronaMaterial(color: string): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uStrength: { value: 0.85 },
    },
    vertexShader: ATMO_VERTEX,
    fragmentShader: CORONA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    toneMapped: false,
  })
  return material
}

const RING_VERTEX = /* glsl */ `
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
varying float vRadius;
varying vec3 vWorld;
void main() {
  vRadius = length(position.xy);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
}
`

const RING_FRAGMENT = /* glsl */ `
precision highp float;
#if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
uniform float uInner;
uniform float uOuter;
uniform float uSeed;
uniform float uOpacity;
uniform vec3 uColor;
uniform vec3 uLight;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
uniform float uOctaves;
varying float vRadius;
varying vec3 vWorld;
${NOISE}
void main() {
  float dens = 0.0;
  float t = (vRadius - uInner) / max(uOuter - uInner, 0.001);
  float bands = 0.5 + 0.5 * sin(vRadius * (42.0 + mod(uSeed, 11.0)));
  float gaps = smoothstep(0.05, 0.14, abs(fract(t * 8.0) - 0.5));
  float dust = fbm(vec3(vRadius * 2.4, uSeed, t * 3.0));
  float edge = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.78, t);
  dens = edge * gaps * mix(0.25, 1.0, dust) * (0.4 + 0.6 * bands);
  if (dens < 0.03) discard;
  vec3 lightDir = normalize(uLight - uPlanetCenter);
  vec3 rel = vWorld - uPlanetCenter;
  float along = dot(rel, lightDir);
  float radial = length(rel - lightDir * along);
  float shadow = along < 0.0 ? smoothstep(uPlanetRadius * 1.05, uPlanetRadius * 0.82, radial) : 0.0;
  vec3 col = uColor * (0.35 + 0.65 * dens) * (1.0 - shadow * 0.82);
  gl_FragColor = vec4(col, dens * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
}
`

export function createRingMaterial(color: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInner: { value: 1 },
      uOuter: { value: 2 },
      uSeed: { value: 1 },
      uOpacity: { value: 0.8 },
      uColor: { value: new THREE.Color(color) },
      uLight: { value: new THREE.Vector3() },
      uPlanetCenter: { value: new THREE.Vector3() },
      uPlanetRadius: { value: 1 },
      uOctaves: { value: 4 },
    },
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uEffects: { value: 1 } },
    vertexShader: /* glsl */ `
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
      uniform float uEffects;
      varying vec3 vColor;
      varying vec2 vUv;
      void main() {
        vColor = instanceColor;
        vUv = uv;
        vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float size = length(instanceMatrix[0].xyz);
        vec4 mv = viewMatrix * vec4(center, 1.0);
        mv.xy += position.xy * size * (1.15 + uEffects);
        gl_Position = projectionMatrix * mv;
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
      varying vec3 vColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        float a = pow(smoothstep(1.0, 0.05, d), 1.35);
        gl_FragColor = vec4(vColor, a);
        #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
}

export function createNebulaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEffects: { value: 1 },
      uTime: { value: 0 },
      uOctaves: { value: 4 },
    },
    vertexShader: /* glsl */ `
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
varying float vFragDepth;
varying float vIsPerspective;
#endif
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + gl_Position.w;
vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
      uniform float uEffects;
      uniform float uTime;
      uniform float uOctaves;
      varying vec3 vDir;
      ${NOISE}
      void main() {
        vec3 p = vDir * 2.4 + vec3(uTime * 0.004, 0.0, 0.2);
        float dust = fbm(p);
        float veil = smoothstep(0.45, 0.82, dust);
        vec3 warm = vec3(0.32, 0.2, 0.12);
        vec3 cool = vec3(0.1, 0.14, 0.18);
        vec3 col = mix(warm, cool, fbm(p * 1.7 + 4.0));
        float alpha = veil * 0.11 * uEffects;
        gl_FragColor = vec4(col, alpha);
        #if defined(USE_LOGARITHMIC_DEPTH_BUFFER)
gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    toneMapped: false,
  })
}
