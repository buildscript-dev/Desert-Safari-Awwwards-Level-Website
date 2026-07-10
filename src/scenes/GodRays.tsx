// Crepuscular shafts inside the gate — the canyon sun sits high over a
// dusty slot, so beams through the gap are what the air would really do.
// Three additive planes slanted along the sun direction, soft-edged, with
// slow drifting density so dust appears to move through the light.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, PlaneGeometry, ShaderMaterial, AdditiveBlending, DoubleSide } from 'three';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

const SHAFTS: { x: number; z: number; w: number; tilt: number }[] = [
  { x: -3, z: -198, w: 7, tilt: 0.16 },
  { x: 4, z: -206, w: 10, tilt: 0.2 },
  { x: -1, z: -215, w: 6, tilt: 0.13 },
];

export function GodRays() {
  const root = useRef<Group>(null!);

  const mat = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        // soft at both side edges, brightest core; fades toward the ground
        float core = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float fall = smoothstep(0.0, 0.25, vUv.y) * (0.35 + 0.65 * vUv.y);
        // dust drifting through the beam
        float drift = 0.75 + 0.25 * sin(vUv.y * 9.0 - uTime * 0.5 + vUv.x * 4.0);
        float a = core * fall * drift * uOpacity * 0.16;
        gl_FragColor = vec4(1.0, 0.87, 0.62, a);
      }`,
  }), []);

  const geo = useMemo(() => new PlaneGeometry(1, 42), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const on = lerp(cur.id === 'canyon' ? 1 : 0, next.id === 'canyon' ? 1 : 0, k);
    if (root.current) root.current.visible = on > 0.02;
    mat.uniforms.uOpacity.value = on;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group ref={root}>
      {SHAFTS.map((s, i) => (
        <mesh
          key={i}
          geometry={geo}
          material={mat}
          position={[s.x, 24, s.z]}
          rotation={[0, 0, s.tilt]}
          scale={[s.w, 1, 1]}
        />
      ))}
    </group>
  );
}
