// Campfire — the night chapter's bonfire. Log tepee, layered flame cones,
// rising embers, and a warm light whose flicker is a sum of slow sines
// (organic breathing, never a random strobe).
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Group, PointLight, Points, BufferGeometry, BufferAttribute,
  AdditiveBlending, ShaderMaterial, Mesh,
} from 'three';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

// Just right of the final camera's gaze ([0,11,-330] → [0,7,-360]).
const FIRE = { x: 6, z: -352 };
const EMBERS = 50;
const SMOKE = 36;

export function Campfire() {
  const root = useRef<Group>(null!);
  const light = useRef<PointLight>(null!);
  const flameOuter = useRef<Mesh>(null!);
  const flameInner = useRef<Mesh>(null!);
  const foxHead = useRef<Group>(null!);
  const earL = useRef<Mesh>(null!);
  const earR = useRef<Mesh>(null!);

  // Ground contact tracks the live dune strength so the camp never floats.
  const baseY = useRef(terrainHeight(FIRE.x, FIRE.z, 0.8));

  const emberGeo = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(EMBERS * 3);
    const phase = new Float32Array(EMBERS);
    for (let i = 0; i < EMBERS; i++) {
      p[i * 3] = (Math.random() - 0.5) * 0.6;
      p[i * 3 + 1] = Math.random() * 4;
      p[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
      phase[i] = Math.random();
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('phase', new BufferAttribute(phase, 1));
    return g;
  }, []);

  const emberMat = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */`
      attribute float phase;
      uniform float uTime;
      varying float vA;
      void main(){
        vec3 p = position;
        float life = fract(uTime * 0.22 + phase);      // 0 birth .. 1 death
        p.y = life * 4.5;
        p.x += sin(uTime * 1.7 + phase * 6.28) * (0.15 + life * 0.55);
        p.z += cos(uTime * 1.3 + phase * 6.28) * (0.15 + life * 0.45);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (3.0 - life * 2.2) * (46.0 / -mv.z);
        vA = (1.0 - life) * (0.4 + 0.6 * fract(phase * 7.13));
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.0, length(c)) * vA * uOpacity;
        gl_FragColor = vec4(1.0, 0.55, 0.18, a);
      }`,
  }), []);

  // Smoke — a fire without smoke reads instantly as fake. Soft grey puffs
  // rise, widen, thin out, and lean downwind as they age.
  const smokeGeo = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(SMOKE * 3);
    const phase = new Float32Array(SMOKE);
    for (let i = 0; i < SMOKE; i++) {
      p[i * 3] = (Math.random() - 0.5) * 0.3;
      p[i * 3 + 1] = 0;
      p[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      phase[i] = Math.random();
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('phase', new BufferAttribute(phase, 1));
    return g;
  }, []);

  const smokeMat = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */`
      attribute float phase;
      uniform float uTime;
      varying float vA;
      void main(){
        vec3 p = position;
        float life = fract(uTime * 0.09 + phase);       // slow rise
        p.y = life * 10.0;
        // widen + lean downwind + gentle turbulence as it ages
        p.x += life * life * 2.2 + sin(uTime * 0.9 + phase * 6.28) * (0.1 + life * 0.8);
        p.z += cos(uTime * 0.7 + phase * 6.28) * (0.1 + life * 0.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + life * 11.0) * (46.0 / -mv.z);
        // born thin, thickens, dissolves
        vA = smoothstep(0.0, 0.15, life) * (1.0 - life) * (1.0 - life) * 0.32;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.05, length(c)) * vA * uOpacity;
        gl_FragColor = vec4(0.42, 0.43, 0.5, a);
      }`,
  }), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const on = lerp(cur.id === 'night' ? 1 : 0, next.id === 'night' ? 1 : 0, k);
    if (root.current) {
      root.current.visible = on > 0.05;
      if (!root.current.visible) return; // camp is day-hidden most of the journey
      baseY.current = terrainHeight(FIRE.x, FIRE.z, currentDune(SCROLL.progress));
      root.current.position.y = baseY.current;
    }
    const t = state.clock.elapsedTime;
    // Organic flicker: three incommensurate sines, never a strobe.
    const flick = 0.8 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 11.1) * 0.06 + Math.sin(t * 3.7) * 0.06;
    if (light.current) light.current.intensity = 9 * on * flick;
    if (flameOuter.current) flameOuter.current.scale.set(1 + (flick - 0.8) * 0.8, flick * 1.25, 1 + (flick - 0.8) * 0.8);
    if (flameInner.current) flameInner.current.scale.setScalar(0.55 + (flick - 0.8) * 0.5);
    emberMat.uniforms.uTime.value = t;
    emberMat.uniforms.uOpacity.value = on;
    smokeMat.uniforms.uTime.value = t;
    smokeMat.uniforms.uOpacity.value = on;
    // Fox is alive: slow head turns, occasional ear flicks.
    if (foxHead.current) {
      foxHead.current.rotation.y = Math.sin(t * 0.31) * 0.5 + Math.sin(t * 0.13) * 0.3;
      foxHead.current.rotation.x = Math.sin(t * 0.21) * 0.1;
    }
    const flickL = Math.sin(t * 1.1) > 0.985 ? 0.35 : 0;
    const flickR = Math.sin(t * 0.9 + 2) > 0.985 ? 0.35 : 0;
    if (earL.current) earL.current.rotation.z = 0.25 + flickL;
    if (earR.current) earR.current.rotation.z = -0.25 - flickR;
  });

  return (
    <group ref={root} position={[FIRE.x, baseY.current, FIRE.z]}>
      {/* Log tepee */}
      {[0, 1, 2, 3, 4].map(i => (
        <mesh
          key={i}
          position={[Math.cos(i * 1.257) * 0.45, 0.35, Math.sin(i * 1.257) * 0.45]}
          rotation={[Math.sin(i * 1.257) * 0.6, 0, -Math.cos(i * 1.257) * 0.6]}
        >
          <cylinderGeometry args={[0.06, 0.08, 1.3, 6]} />
          <meshStandardMaterial color="#3a2a1a" roughness={1} />
        </mesh>
      ))}
      {/* Flames — two additive cones, inner hotter */}
      <mesh ref={flameOuter} position={[0, 0.75, 0]}>
        <coneGeometry args={[0.42, 1.3, 8]} />
        <meshBasicMaterial color="#ff7a1a" transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={flameInner} position={[0, 0.6, 0]}>
        <coneGeometry args={[0.3, 1.0, 8]} />
        <meshBasicMaterial color="#ffd96a" transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Warm breathing light */}
      <pointLight ref={light} position={[0, 1.4, 0]} distance={40} color="#ff9a3a" castShadow={false} />
      {/* Rising embers */}
      <points geometry={emberGeo} material={emberMat} position={[0, 0.7, 0]} />
      {/* Smoke column above the flames */}
      <points geometry={smokeGeo} material={smokeMat} position={[0, 1.6, 0]} />

      {/* Fennec fox — sits across the fire, firelit, watching the flames */}
      <group position={[-2.6, 0, 1.2]} rotation={[0, 1.1, 0]}>
        {/* haunches */}
        <mesh position={[0, 0.38, -0.1]} scale={[0.32, 0.38, 0.45]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#c9a678" roughness={0.95} />
        </mesh>
        {/* chest — sitting upright */}
        <mesh position={[0, 0.68, 0.18]} scale={[0.22, 0.34, 0.24]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#d9b88c" roughness={0.95} />
        </mesh>
        {/* head + oversized fennec ears */}
        <group ref={foxHead} position={[0, 1.05, 0.26]}>
          <mesh scale={[0.16, 0.15, 0.19]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#d9b88c" roughness={0.95} />
          </mesh>
          {/* snout */}
          <mesh position={[0, -0.03, 0.17]} scale={[0.07, 0.06, 0.1]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#e8d2ac" roughness={0.95} />
          </mesh>
          <mesh ref={earL} position={[-0.1, 0.17, 0]} rotation={[0, 0, 0.25]}>
            <coneGeometry args={[0.07, 0.26, 6]} />
            <meshStandardMaterial color="#c9a678" roughness={0.95} />
          </mesh>
          <mesh ref={earR} position={[0.1, 0.17, 0]} rotation={[0, 0, -0.25]}>
            <coneGeometry args={[0.07, 0.26, 6]} />
            <meshStandardMaterial color="#c9a678" roughness={0.95} />
          </mesh>
        </group>
        {/* tail curled around the paws */}
        <mesh position={[0.28, 0.18, -0.25]} rotation={[0, 0, 1.2]} scale={[0.12, 0.3, 0.12]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#b8956a" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}
