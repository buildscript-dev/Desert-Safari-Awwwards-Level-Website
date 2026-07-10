// Camels — a caravan crossing the dunes close to the traveller's path.
// Dromedary proportions: tall thin legs, deep chest, single hump, long
// S-curved neck, small head, hanging tail. Walk cycle swings diagonal leg
// pairs; each camel pitches with the dune slope and hooves track the real
// sand height.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { sampleScenes } from './timeline';
import { SCROLL } from './ScrollTimeline';

const CAMEL_COUNT = 5;
// Close enough to feel the caravan from the first chapters.
const TRAIL_Z = -48;
// Stride-matched: leg length × swing amplitude gives ~2.2 units per 2.42s
// gait cycle — ground speed above stride/period makes hooves skate.
const SPEED = 0.9;
const SPACING = 8;

// Slight herd variety.
const COATS = ['#a97e50', '#b58a5a', '#9c744a', '#c09668', '#a3794e'];
const VISIBLE_IN = ['sunrise', 'dunes', 'road'];

function Camel({ index }: { index: number }) {
  const root = useRef<Group>(null!);
  const legs = useRef<Group[]>([]);
  const knees = useRef<Group[]>([]);
  const neck = useRef<Group>(null!);
  const tail = useRef<Mesh>(null!);
  const phase = index * 1.7;
  const size = 1.35 + (index % 3) * 0.12;

  const mat = useMemo(() => new MeshStandardMaterial({ color: COATS[index % COATS.length], roughness: 0.9 }), [index]);
  const darkMat = useMemo(() => new MeshStandardMaterial({ color: '#6e5233', roughness: 0.95 }), []);

  useFrame((state) => {
    // Herd only walks the open-desert chapters — skip all the terrain math
    // (5 camels × 3 height samples) when the parent group is hidden.
    const { cur } = sampleScenes(SCROLL.progress);
    if (!VISIBLE_IN.includes(cur.id)) return;
    const t = state.clock.elapsedTime;
    const dune = currentDune(SCROLL.progress);
    const x = ((t * SPEED + index * SPACING) % 120) - 60;
    const z = TRAIL_Z + Math.sin(x * 0.05 + index) * 6; // gentle meander
    const h = terrainHeight(x, z, dune);
    if (root.current) {
      const bob = Math.abs(Math.sin(t * 2.6 + phase)) * 0.05;
      root.current.position.set(x, h + bob, z);
      // Face a point two steps ahead ON the dune — pitch with the slope.
      const ax = x + 2;
      const az = TRAIL_Z + Math.sin(ax * 0.05 + index) * 6;
      root.current.lookAt(ax, terrainHeight(ax, az, dune) + bob, az);
    }
    // Walk cycle: diagonal pairs in opposition, unhurried camel pace.
    legs.current.forEach((leg, i) => {
      if (!leg) return;
      const side = i % 2 === 0 ? 1 : -1;
      const pair = i < 2 ? 1 : -1;
      const swing = Math.sin(t * 2.6 + phase + (side * pair > 0 ? 0 : Math.PI));
      leg.rotation.x = swing * 0.38;
      // Knee folds as the leg swings forward, straightens planted — the
      // stiff-stilt walk was the biggest "toy" tell.
      const knee = knees.current[i];
      if (knee) knee.rotation.x = Math.max(0, swing) * 0.55;
    });
    // Neck nods with the stride, head scans the horizon now and then;
    // tail swats lazily off-beat. Rigid necks read as toys.
    if (neck.current) {
      neck.current.rotation.x = Math.sin(t * 2.6 + phase + 0.8) * 0.05;
      neck.current.rotation.y = Math.sin(t * 0.23 + phase * 2.1) * 0.18;
    }
    if (tail.current) tail.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.22;
  });

  return (
    <group ref={root} scale={size}>
      {/* barrel body — deep chest, tapering rear */}
      <mesh material={mat} position={[0, 2.5, 0]} scale={[0.5, 0.55, 1.15]} castShadow>
        <sphereGeometry args={[1, 14, 12]} />
      </mesh>
      {/* single hump */}
      <mesh material={mat} position={[0, 3.15, -0.1]} scale={[0.32, 0.3, 0.45]}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      {/* neck + head pivot together from the chest so the whole assembly nods */}
      <group ref={neck} position={[0, 2.5, 0.9]}>
      <mesh material={mat} position={[0, 0.35, 0.15]} rotation={[0.85, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.2, 1.1, 8]} />
      </mesh>
      <mesh material={mat} position={[0, 1.05, 0.55]} rotation={[0.12, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.14, 1.15, 8]} />
      </mesh>
      {/* small head, forward-pointing muzzle, tiny ears */}
      <group position={[0, 1.65, 0.65]}>
        <mesh material={mat} scale={[0.14, 0.15, 0.3]}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
        <mesh material={darkMat} position={[0, -0.04, 0.28]} scale={[0.09, 0.08, 0.12]}>
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
        <mesh material={mat} position={[-0.09, 0.13, -0.05]} rotation={[0, 0, 0.3]}>
          <coneGeometry args={[0.035, 0.12, 5]} />
        </mesh>
        <mesh material={mat} position={[0.09, 0.13, -0.05]} rotation={[0, 0, -0.3]}>
          <coneGeometry args={[0.035, 0.12, 5]} />
        </mesh>
      </group>
      </group>
      {/* tail hanging off the rear */}
      <mesh ref={tail} material={darkMat} position={[0, 2.35, -1.15]} rotation={[0.25, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 0.9, 6]} />
      </mesh>
      {/* legs: tall and thin with knee taper, dark socks */}
      {[[-0.28, 0.7], [0.28, 0.7], [-0.28, -0.7], [0.28, -0.7]].map(([lx, lz], i) => (
        <group
          key={i}
          position={[lx, 2.2, lz]}
          ref={(el) => { if (el) legs.current[i] = el; }}
        >
          <mesh material={mat} position={[0, -0.7, 0]}>
            <cylinderGeometry args={[0.085, 0.06, 1.4, 6]} />
          </mesh>
          {/* lower leg pivots at the knee, not its own center */}
          <group position={[0, -1.4, 0]} ref={(el) => { if (el) knees.current[i] = el; }}>
            <mesh material={darkMat} position={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.06, 0.075, 0.75, 6]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

export function Camels() {
  const wrap = useRef<Group>(null!);
  useFrame(() => {
    // Caravan lives in the open-desert chapters; hidden by visibility,
    // never opacity (no transparency flicker).
    const { cur } = sampleScenes(SCROLL.progress);
    const show = VISIBLE_IN.includes(cur.id);
    if (wrap.current) wrap.current.visible = show;
  });
  return (
    <group ref={wrap}>
      {Array.from({ length: CAMEL_COUNT }, (_, i) => <Camel key={i} index={i} />)}
    </group>
  );
}
