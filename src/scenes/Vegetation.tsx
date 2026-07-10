// Vegetation — instanced saguaro cacti + dry desert shrubs scattered along
// the journey. Deterministic layout; fog fades them with distance.
'use client';
import { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedMesh, Object3D, CylinderGeometry, SphereGeometry, IcosahedronGeometry, Color } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { SCROLL } from './ScrollTimeline';

const CACTI = 70;
const SHRUBS = 140;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// One stylized saguaro: trunk + two raised arms with elbows, sphere caps.
function saguaroGeometry() {
  const parts = [];
  const trunk = new CylinderGeometry(0.26, 0.38, 4.2, 8);
  trunk.translate(0, 2.1, 0);
  parts.push(trunk);
  const cap = new SphereGeometry(0.26, 8, 6);
  cap.translate(0, 4.2, 0);
  parts.push(cap);
  for (const side of [-1, 1]) {
    const elbow = new CylinderGeometry(0.16, 0.18, 0.9, 7);
    elbow.rotateZ(side * Math.PI / 2);
    elbow.translate(side * 0.6, 1.6 + (side < 0 ? 0.5 : 0), 0);
    parts.push(elbow);
    const arm = new CylinderGeometry(0.15, 0.17, 1.7, 7);
    arm.translate(side * 1.0, 2.4 + (side < 0 ? 0.5 : 0), 0);
    parts.push(arm);
    const armCap = new SphereGeometry(0.15, 7, 5);
    armCap.translate(side * 1.0, 3.25 + (side < 0 ? 0.5 : 0), 0);
    parts.push(armCap);
  }
  return mergeGeometries(parts)!;
}

// Scatter spots: hug the camera corridor, keep the road itself clear,
// keep the gate throat clear.
function scatter(count: number, seed: number, spread: number) {
  const r = rng(seed);
  const out: { p: [number, number, number]; s: number; ry: number }[] = [];
  let tries = 0;
  while (out.length < count && tries < count * 8) {
    tries++;
    const z = 70 - r() * 450;                       // 70 .. -380
    const side = r() < 0.5 ? -1 : 1;
    const x = side * (12 + r() * spread);
    if (z < -150 && z > -250 && Math.abs(x) < 55) continue; // gate rocks
    out.push({ p: [x, 0, z], s: 0.6 + r() * 1.2, ry: r() * Math.PI * 2 });
  }
  return out;
}

function useInstances(
  ref: React.MutableRefObject<InstancedMesh>,
  items: { p: [number, number, number]; s: number; ry: number }[],
  yOf: (s: number) => number,
) {
  useEffect(() => {
    if (!ref.current) return;
    const d = new Object3D();
    items.forEach((it, i) => {
      d.position.set(it.p[0], yOf(it.s), it.p[2]);
      d.scale.setScalar(it.s);
      d.rotation.set(0, it.ry, 0);
      d.updateMatrix();
      ref.current.setMatrixAt(i, d.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Vegetation() {
  const cactusRef = useRef<InstancedMesh>(null!);
  const shrubRef = useRef<InstancedMesh>(null!);

  const cactusGeo = useMemo(saguaroGeometry, []);
  const shrubGeo = useMemo(() => {
    const g = new IcosahedronGeometry(0.55, 1);
    g.scale(1, 0.5, 1);
    return g;
  }, []);

  const cacti = useMemo(() => scatter(CACTI, 4242, 55), []);
  const shrubs = useMemo(() => scatter(SHRUBS, 1717, 75), []);

  useInstances(cactusRef, cacti, () => 0);
  useInstances(shrubRef, shrubs, (s) => s * 0.25);

  // Snap every plant onto the actual dune surface — feet in the sand,
  // never floating, never buried. Re-snapped each frame because dune
  // strength blends between chapters and the surface moves with it.
  const snapDummy = useMemo(() => new Object3D(), []);
  const lastDune = useRef(-1);
  useFrame(() => {
    const dune = currentDune(SCROLL.progress);
    // Dune strength only moves while chapters blend — skip the 210-matrix
    // recompute + GPU upload on every other frame.
    if (Math.abs(dune - lastDune.current) < 0.0015) return;
    lastDune.current = dune;
    const snap = (ref: InstancedMesh | null, items: typeof cacti, sink: number) => {
      if (!ref) return;
      items.forEach((it, i) => {
        const h = terrainHeight(it.p[0], it.p[2], dune);
        snapDummy.position.set(it.p[0], h - sink * it.s, it.p[2]);
        snapDummy.scale.setScalar(it.s);
        snapDummy.rotation.set(0, it.ry, 0);
        snapDummy.updateMatrix();
        ref.setMatrixAt(i, snapDummy.matrix);
      });
      ref.instanceMatrix.needsUpdate = true;
    };
    snap(cactusRef.current, cacti, 0.15);
    snap(shrubRef.current, shrubs, -0.15);
  });

  // Slight per-instance green variation so the field doesn't look cloned.
  useEffect(() => {
    const r = rng(99);
    const c = new Color();
    cacti.forEach((_, i) => {
      c.setHSL(0.28 - r() * 0.06, 0.25 + r() * 0.15, 0.28 + r() * 0.08);
      cactusRef.current?.setColorAt(i, c);
    });
    if (cactusRef.current?.instanceColor) cactusRef.current.instanceColor.needsUpdate = true;
    shrubs.forEach((_, i) => {
      c.setHSL(0.14 + r() * 0.08, 0.3 + r() * 0.2, 0.24 + r() * 0.1);
      shrubRef.current?.setColorAt(i, c);
    });
    if (shrubRef.current?.instanceColor) shrubRef.current.instanceColor.needsUpdate = true;
  }, [cacti, shrubs]);

  return (
    <>
      <instancedMesh ref={cactusRef} args={[cactusGeo, undefined, CACTI]} castShadow>
        <meshStandardMaterial color="#6a7a4a" roughness={0.9} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={shrubRef} args={[shrubGeo, undefined, SHRUBS]} castShadow>
        <meshStandardMaterial color="#a08a56" roughness={1} metalness={0} flatShading />
      </instancedMesh>
    </>
  );
}
