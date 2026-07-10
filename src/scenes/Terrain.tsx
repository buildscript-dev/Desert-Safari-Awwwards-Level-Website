// Procedural ground plane with shader-driven dunes/canyon.
'use client';
import { useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Color, PlaneGeometry, ShaderMaterial, FrontSide, UniformsUtils, UniformsLib, Vector3, TextureLoader, RepeatWrapping, SRGBColorSpace } from 'three';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';
import { skyClouds } from './Sky';

// Height function shared by position + analytic normal (finite differences).
const heightGLSL = /* glsl */`
  uniform float uTime;
  uniform float uDune;
  uniform float uCanyon;
  float H(vec2 p) {
    float h = 0.0;
    // Primary seif ridges — sharp crests, soft bellies (1-|sin| profile),
    // meandering via a domain warp so rows never read as stripes. STATIC:
    // real dunes don't slide, and props ground-snap against this exact shape.
    float warp = sin(p.y * 0.018) * 1.8 + sin(p.y * 0.007) * 3.0;
    float ridge = 1.0 - abs(sin(p.x * 0.042 + warp));
    h += pow(ridge, 1.7) * 7.5 * uDune;
    // Secondary crossing dunes, different direction + frequency.
    float r2 = 1.0 - abs(sin(p.x * 0.016 - p.y * 0.011 + 2.7));
    h += pow(r2, 2.0) * 4.5 * uDune;
    // Canyon walls rise at the flanks when active.
    h += smoothstep(40.0, 80.0, abs(p.x)) * 25.0 * uCanyon;
    // Gentle base undulation everywhere.
    h += sin(p.x * 0.05) * sin(p.y * 0.035) * 2.0;
    // Fine wind ripples.
    h += sin(p.x * 0.6 + p.y * 0.22) * 0.25 * uDune;
    return h;
  }
`;

const vertexShader = /* glsl */`
  #include <fog_pars_vertex>
  ${'' /* height uniforms come from heightGLSL below */}
  __HEIGHT__
  varying vec2 vUv;
  varying float vH;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec3 p = position;
    float h = H(p.xy);
    p.z += h;
    vH = h;
    // Analytic normal via finite differences — smooth shading, no faceting.
    float e = 1.5;
    float hx = H(p.xy + vec2(e, 0.0));
    float hy = H(p.xy + vec2(0.0, e));
    vec3 nLocal = normalize(vec3(-(hx - h) / e, -(hy - h) / e, 1.0));
    vNormalW = normalize(mat3(modelMatrix) * nLocal);
    vec4 worldPos = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const fragmentShader = /* glsl */`
  #include <fog_pars_fragment>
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
    vec3 n = normalize(vNormalW);
    float diff = max(dot(n, normalize(uSunDir)), 0.0);
    base *= 0.48 + 0.65 * diff;
    base += uSunColor * pow(diff, 3.0) * 0.14;
    // Cloud shadows crawling over the dunes — same sky, seen from below.
    float cl = fbm(vWorldPos.xz * 0.008 + vec2(uTimeF * 0.01, 0.0));
    base *= 1.0 - smoothstep(0.5, 0.78, cl) * 0.22 * uCloudShadow;
    // Sand glints: sparse micro-facets catch the sun at glancing view angles
    // and wink as the camera moves. Real sand glitters; flat albedo doesn't.
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Hv = normalize(V + normalize(uSunDir));
    float facet = step(0.9965, hash(floor(vWorldPos.xz * 9.0)));
    base += uSunColor * facet * pow(max(dot(n, Hv), 0.0), 40.0) * 1.6;
    gl_FragColor = vec4(base, 1.0);
    #include <fog_fragment>
  }
`;

import { duneAmt } from '@/lib/terrain';

export function Terrain() {
  const geo = useMemo(() => new PlaneGeometry(400, 700, 220, 360), []);
  const sand = useLoader(TextureLoader, '/textures/aerial_sand_diff_1k.jpg');
  useMemo(() => {
    sand.colorSpace = SRGBColorSpace;
    sand.wrapS = sand.wrapT = RepeatWrapping;
    sand.anisotropy = 8;
  }, [sand]);
  const mat = useMemo(() => new ShaderMaterial({
    vertexShader: vertexShader.replace('__HEIGHT__', heightGLSL),
    fragmentShader,
    // Camera is clamped above the sand — nothing ever sees the underside.
    side: FrontSide,
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uTimeF: { value: 0 },
        uCloudShadow: { value: 0.5 },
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
    u.uTime.value = state.clock.elapsedTime;
    u.uTimeF.value = state.clock.elapsedTime;
    const canyon = cur.id === 'canyon' || cur.id === 'overlook' ? 1 : 0;
    const nextCanyon = next.id === 'canyon' || next.id === 'overlook' ? 1 : 0;
    u.uDune.value = lerp(duneAmt(cur.id), duneAmt(next.id), k);
    u.uCanyon.value = lerp(canyon, nextCanyon, k);
    u.uCloudShadow.value = lerp(skyClouds(cur.id), skyClouds(next.id), k);
    u.uSunDir.value.set(cur.sunPos[0], Math.max(6, cur.sunPos[1]), cur.sunPos[2]).normalize();
    u.uSunColor.value.set(cur.sunColor);
  });

  return (
    <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -180]} receiveShadow />
  );
}
