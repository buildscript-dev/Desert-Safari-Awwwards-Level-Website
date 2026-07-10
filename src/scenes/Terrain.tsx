// Procedural ground plane with shader-driven dunes/canyon.
'use client';
import { useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Color, PlaneGeometry, ShaderMaterial, FrontSide, UniformsUtils, UniformsLib, Vector3, TextureLoader, RepeatWrapping, SRGBColorSpace, BufferAttribute } from 'three';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';
import { skyClouds } from './Sky';

// The height field is exactly linear in uDune and uCanyon:
//   H = A(p)·uDune + B(p)·uCanyon + C(p)
// so A, B, C and their finite-difference gradients are baked ONCE into
// vertex attributes at init. The GPU then does two multiply-adds per vertex
// instead of ~30 trig calls, three times, every frame. Same math as the JS
// mirror in src/lib/terrain.ts — keep them in sync.
const vertexShader = /* glsl */`
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  uniform float uDune;
  uniform float uCanyon;
  attribute vec3 aH;   // A, B, C height components
  attribute vec2 aGA;  // dA/dx, dA/dy (forward diff, e = 1.5)
  attribute vec2 aGB;
  attribute vec2 aGC;
  varying vec2 vUv;
  varying float vH;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec3 p = position;
    float h = aH.x * uDune + aH.y * uCanyon + aH.z;
    p.z += h;
    vH = h;
    vec2 grad = aGA * uDune + aGB * uCanyon + aGC;
    vec3 nLocal = normalize(vec3(-grad.x, -grad.y, 1.0));
    vNormalW = normalize(mat3(modelMatrix) * nLocal);
    // Names the three.js shadow chunk expects:
    vec3 objectNormal = nLocal;
    vec3 transformedNormal = normalMatrix * objectNormal;
    vec4 worldPosition = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }
`;
const fragmentShader = /* glsl */`
  #include <common>
  #include <packing>
  #include <fog_pars_fragment>
  #include <shadowmap_pars_fragment>
  // three injects this bool only for built-in materials; the ground always
  // receives, so pin it before the shadowmask chunk references it.
  #define receiveShadow true
  #include <shadowmask_pars_fragment>
  varying vec2 vUv;
  varying float vH;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorShadow;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTimeF;
  uniform float uCloudShadow;
  uniform vec3 uFirePos;
  uniform float uFire;
  uniform sampler2D uSandMap;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 3; i++) { s += a * noise2(p); a *= 0.5; p *= 2.15; }
    return s;
  }
  void main() {
    float t = clamp((vH + 6.0) / 26.0, 0.0, 1.0);
    vec3 base = mix(uColorShadow, uColorA, t);
    base = mix(base, uColorB, smoothstep(0.65, 1.0, t));
    // Real sand grain — two scales, second rotated 90° to break the repeat.
    vec3 g1 = texture2D(uSandMap, vUv * 22.0).rgb;
    vec3 g2 = texture2D(uSandMap, vec2(vUv.y, -vUv.x) * 5.0).rgb;
    base *= mix(vec3(1.0), g1 * g2 * 3.4 * vec3(1.08, 1.0, 0.86), 0.55);
    // Soft sun shading — smooth normals, lifted shadow floor so the dark
    // side of a dune stays sand, not mud.
    // Micro-ripple shading: the wind writes fine ripples too small for the
    // mesh — fake them by tilting the normal in ripple stripes. Reads as
    // corduroy sand up close, disappears into the diffuse term far away.
    float rip = sin(vWorldPos.x * 1.9 + vWorldPos.z * 0.7);
    vec3 n = normalize(normalize(vNormalW) + vec3(rip * 0.09, 0.0, rip * 0.035));
    float diff = max(dot(n, normalize(uSunDir)), 0.0);
    // Cast shadows from camels/cacti/rocks land on the sand — shadowed
    // texels fall to the ambient floor, never to black.
    float sMask = getShadowMask();
    base *= 0.48 + 0.65 * diff * sMask;
    base += uSunColor * pow(diff, 3.0) * 0.14 * sMask;
    // Cloud shadows crawling over the dunes — same sky, seen from below.
    float cl = fbm(vWorldPos.xz * 0.008 + vec2(uTimeF * 0.01, 0.0));
    base *= 1.0 - smoothstep(0.5, 0.78, cl) * 0.22 * uCloudShadow;
    // Sand glints: sparse micro-facets catch the sun at glancing view angles
    // and wink as the camera moves. Real sand glitters; flat albedo doesn't.
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Hv = normalize(V + normalize(uSunDir));
    float facet = step(0.9965, hash(floor(vWorldPos.xz * 9.0)));
    base += uSunColor * facet * pow(max(dot(n, Hv), 0.0), 40.0) * 1.6 * sMask;
    // Campfire pool — the custom shader ignores three's point lights, so
    // the night camp's glow is fed in directly: warm falloff, normal-aware.
    if (uFire > 0.001) {
      vec3 toFire = uFirePos - vWorldPos;
      float fd = length(toFire);
      float pool = uFire * exp(-fd * 0.16);
      float facing = 0.35 + 0.65 * max(dot(n, normalize(toFire)), 0.0);
      base += vec3(1.0, 0.52, 0.2) * pool * facing * 1.1;
    }
    gl_FragColor = vec4(base, 1.0);
    #include <fog_fragment>
  }
`;

import { duneAmt, terrainHeight, currentDune } from '@/lib/terrain';

// JS twins of the shader's height components (plane-local coords).
const warpOf = (y: number) => Math.sin(y * 0.018) * 1.8 + Math.sin(y * 0.007) * 3.0;
function compA(x: number, y: number) {
  const ridge = 1 - Math.abs(Math.sin(x * 0.042 + warpOf(y)));
  const r2 = 1 - Math.abs(Math.sin(x * 0.016 - y * 0.011 + 2.7));
  return Math.pow(ridge, 1.7) * 7.5 + Math.pow(r2, 2.0) * 4.5 + Math.sin(x * 0.6 + y * 0.22) * 0.25;
}
function compB(x: number) {
  const t = Math.max(0, Math.min(1, (Math.abs(x) - 40) / 40));
  return t * t * (3 - 2 * t) * 25;
}
function compC(x: number, y: number) {
  return Math.sin(x * 0.05) * Math.sin(y * 0.035) * 2.0;
}

export function Terrain() {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(400, 700, 220, 360);
    const pos = g.getAttribute('position');
    const n = pos.count;
    const aH = new Float32Array(n * 3);
    const aGA = new Float32Array(n * 2);
    const aGB = new Float32Array(n * 2);
    const aGC = new Float32Array(n * 2);
    const e = 1.5; // must match the old shader's finite-difference step
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const a = compA(x, y), b = compB(x), c = compC(x, y);
      aH[i * 3] = a; aH[i * 3 + 1] = b; aH[i * 3 + 2] = c;
      aGA[i * 2] = (compA(x + e, y) - a) / e;
      aGA[i * 2 + 1] = (compA(x, y + e) - a) / e;
      aGB[i * 2] = (compB(x + e) - b) / e;
      aGB[i * 2 + 1] = 0;
      aGC[i * 2] = (compC(x + e, y) - c) / e;
      aGC[i * 2 + 1] = (compC(x, y + e) - c) / e;
    }
    g.setAttribute('aH', new BufferAttribute(aH, 3));
    g.setAttribute('aGA', new BufferAttribute(aGA, 2));
    g.setAttribute('aGB', new BufferAttribute(aGB, 2));
    g.setAttribute('aGC', new BufferAttribute(aGC, 2));
    return g;
  }, []);
  const sand = useLoader(TextureLoader, '/textures/aerial_sand_diff_1k.jpg');
  useMemo(() => {
    sand.colorSpace = SRGBColorSpace;
    sand.wrapS = sand.wrapT = RepeatWrapping;
    sand.anisotropy = 8;
  }, [sand]);
  const mat = useMemo(() => new ShaderMaterial({
    vertexShader,
    fragmentShader,
    // Camera is clamped above the sand — nothing ever sees the underside.
    side: FrontSide,
    fog: true,
    // lights:true wires the shadow-map uniforms getShadowMask() reads.
    lights: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      UniformsLib.lights,
      {
        uTimeF: { value: 0 },
        uCloudShadow: { value: 0.5 },
        uFirePos: { value: new Vector3(6, 2, -352) },
        uFire: { value: 0 },
        uDune: { value: 0.8 },
        uCanyon: { value: 0 },
        uColorA: { value: new Color('#d6a065') },
        uColorB: { value: new Color('#fff0c4') },
        uColorShadow: { value: new Color('#7a5433') },
        uSunDir: { value: new Vector3(0.5, 0.6, 0.4) },
        uSunColor: { value: new Color('#ffb37a') },
        uSandMap: { value: sand },
      },
    ]),
  }), [sand]);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const u = mat.uniforms;
    u.uTimeF.value = state.clock.elapsedTime;
    const canyon = cur.id === 'canyon' || cur.id === 'overlook' ? 1 : 0;
    const nextCanyon = next.id === 'canyon' || next.id === 'overlook' ? 1 : 0;
    u.uDune.value = lerp(duneAmt(cur.id), duneAmt(next.id), k);
    u.uCanyon.value = lerp(canyon, nextCanyon, k);
    u.uCloudShadow.value = lerp(skyClouds(cur.id), skyClouds(next.id), k);
    u.uSunDir.value.set(cur.sunPos[0], Math.max(6, cur.sunPos[1]), cur.sunPos[2]).normalize();
    u.uSunColor.value.set(cur.sunColor);
    // Fire pool: same night blend + flicker recipe as the Campfire itself,
    // recomputed here (deterministic) instead of coupling the components.
    const on = lerp(cur.id === 'night' ? 1 : 0, next.id === 'night' ? 1 : 0, k);
    if (on > 0.001) {
      const t = state.clock.elapsedTime;
      const flick = 0.8 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 11.1) * 0.06 + Math.sin(t * 3.7) * 0.06;
      u.uFire.value = on * flick;
      u.uFirePos.value.y = terrainHeight(6, -352, currentDune(SCROLL.progress)) + 1.2;
    } else {
      u.uFire.value = 0;
    }
  });

  return (
    <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -180]} receiveShadow />
  );
}
