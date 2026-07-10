// Spindrift — wind tearing plumes of sand off dune crests, the signature of
// every real desert in a blow. Anchors are found once by scanning for local
// ridge maxima near the camera corridor; particles stream downwind from each
// crest, rising briefly then sinking, fading with the gust cycle.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, BufferAttribute, ShaderMaterial, Vector3 } from 'three';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { sampleScenes, sceneBlend, lerp, gust } from './timeline';
import { SCROLL } from './ScrollTimeline';

const ANCHORS = 32;
const PER_ANCHOR = 6;
const COUNT = ANCHORS * PER_ANCHOR;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Crest score: how much higher a point sits than its cross-wind neighbours.
function crestScore(x: number, z: number) {
  const h = terrainHeight(x, z, 1);
  return h - 0.5 * (terrainHeight(x + 2.5, z, 1) + terrainHeight(x - 2.5, z, 1));
}

export function Spindrift() {
  const anchors = useMemo(() => {
    const r = rng(7331);
    const candidates: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 600; i++) {
      const x = (r() - 0.5) * 150;
      const z = 50 - r() * 440;
      if (z < -160 && z > -250 && Math.abs(x) < 55) continue; // keep the gate clear
      candidates.push({ x, z, s: crestScore(x, z) });
    }
    candidates.sort((a, b) => b.s - a.s);
    return candidates.slice(0, ANCHORS);
  }, []);

  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(COUNT * 3); // placeholder, real pos from uniform
    const aAnchor = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);
    const r = rng(911);
    for (let i = 0; i < COUNT; i++) {
      aAnchor[i] = Math.floor(i / PER_ANCHOR);
      phase[i] = r();
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aAnchor', new BufferAttribute(aAnchor, 1));
    g.setAttribute('phase', new BufferAttribute(phase, 1));
    return g;
  }, []);

  const mat = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: new Vector3(1, 0, 0) },
      uStrength: { value: 0 },
      uAnchors: { value: anchors.map(a => new Vector3(a.x, 0, a.z)) },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio) : 1 },
    },
    vertexShader: /* glsl */`
      attribute float aAnchor;
      attribute float phase;
      uniform float uTime;
      uniform vec3 uWind;
      uniform float uStrength;
      uniform vec3 uAnchors[${ANCHORS}];
      uniform float uPixelRatio;
      varying float vA;
      void main() {
        vec3 a = uAnchors[int(aAnchor)];
        float life = fract(uTime * (0.35 + phase * 0.2) + phase * 7.0);
        vec3 p = a;
        // stream downwind, briefly lofted off the crest, then sinking
        p += uWind * life * (6.0 + phase * 5.0);
        p.y += sin(life * 3.14159) * (0.8 + phase * 0.8) - life * 0.6;
        p.x += sin(uTime * 1.3 + phase * 6.28) * 0.4 * life;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (3.0 + life * 9.0) * uPixelRatio * (120.0 / -mv.z);
        // born at the crest, dissolving as it travels
        vA = smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life) * uStrength;
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float al = smoothstep(0.5, 0.08, length(c)) * vA * 0.34;
        gl_FragColor = vec4(0.91, 0.78, 0.58, al);
      }`,
  }), [anchors]);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const t = state.clock.elapsedTime;
    const wind = lerp(cur.windSpeed, next.windSpeed, k) * gust(t);
    const dune = currentDune(SCROLL.progress);
    // Only blows when the wind is actually up, and only where dunes are.
    const strength = Math.max(0, Math.min(1, (wind - 0.28) * 2.2)) * dune;
    const u = mat.uniforms;
    u.uTime.value = t;
    u.uStrength.value = strength;
    u.uWind.value.set(
      lerp(cur.windDir[0], next.windDir[0], k),
      0,
      lerp(cur.windDir[2], next.windDir[2], k),
    );
    if (strength > 0.01) {
      const arr = u.uAnchors.value as Vector3[];
      for (let i = 0; i < ANCHORS; i++) {
        arr[i].y = terrainHeight(arr[i].x, arr[i].z, dune) + 0.4;
      }
    }
  });

  return <points geometry={geo} material={mat} frustumCulled={false} />;
}
