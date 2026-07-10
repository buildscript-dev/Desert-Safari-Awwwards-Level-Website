// Birds — instanced gliders.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedMesh, Object3D } from 'three';
import { sampleScenes } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 40;
const FLOCKS = 3;

export function Birds() {
  const ref = useRef<InstancedMesh>(null!);
  const dummy = useMemo(() => new Object3D(), []);

  const flocks = useMemo(() => {
    // Keep flocks high and wide of the camera corridor — a flock crossing
    // the path reads as giant triangles filling the screen.
    const homes: [number, number, number][] = [[-50, 32, -110], [45, 36, -190], [-55, 30, -290]];
    return Array.from({ length: FLOCKS }, (_, i) => ({
      origin: homes[i],
      radius: 12 + i * 4,
      speed: 0.3 + i * 0.1,
      phase: i * 1.7,
    }));
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const { cur } = sampleScenes(SCROLL.progress);
    const vis = cur.id !== 'night' ? 1 : 0;
    let i = 0;
    for (const f of flocks) {
      for (let k = 0; k < COUNT / FLOCKS; k++) {
        const a = t * f.speed + f.phase + (k / (COUNT / FLOCKS)) * Math.PI * 2;
        const px = f.origin[0] + Math.cos(a) * f.radius;
        const py = f.origin[1] + Math.sin(a * 0.7) * 1.5;
        const pz = f.origin[2] + Math.sin(a) * f.radius;
        dummy.position.set(px, py, pz);
        dummy.scale.setScalar(0.6 * vis);
        const a2 = a + 0.1;
        dummy.lookAt(
          f.origin[0] + Math.cos(a2) * f.radius,
          f.origin[1] + Math.sin(a2 * 0.7) * 1.5,
          f.origin[2] + Math.sin(a2) * f.radius,
        );
        dummy.updateMatrix();
        ref.current.setMatrixAt(i++, dummy.matrix);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} castShadow>
      <coneGeometry args={[0.3, 1, 4]} />
      <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
    </instancedMesh>
  );
}
