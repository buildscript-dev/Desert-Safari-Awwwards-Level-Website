// Birds — instanced gliders. Each is a shallow "V" chevron; flapping is a
// per-bird vertical squash of the wing tips, circling paths are ellipses
// with soaring bob, and the body banks into the turn like a real glider.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedMesh, Object3D, BufferGeometry, BufferAttribute, DoubleSide } from 'three';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 40;
const FLOCKS = 3;

// Two triangles forming a swept-back V, nose at +z, tips raised so a y-squash
// animates a wingbeat.
function birdGeometry() {
  const g = new BufferGeometry();
  const v = new Float32Array([
    // left wing
    0, 0, 0.55, -1.15, 0.35, -0.4, 0, 0, -0.15,
    // right wing
    0, 0, 0.55, 0, 0, -0.15, 1.15, 0.35, -0.4,
  ]);
  g.setAttribute('position', new BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export function Birds() {
  const ref = useRef<InstancedMesh>(null!);
  const dummy = useMemo(() => new Object3D(), []);
  const geo = useMemo(birdGeometry, []);

  const flocks = useMemo(() => {
    // Keep flocks high and wide of the camera corridor — a flock crossing
    // the path reads as giant triangles filling the screen.
    const homes: [number, number, number][] = [[-50, 32, -110], [45, 36, -190], [-55, 30, -290]];
    return Array.from({ length: FLOCKS }, (_, i) => ({
      origin: homes[i],
      radius: 12 + i * 4,
      squash: 0.75 + (i % 2) * 0.35,   // elliptical, not perfect circles
      speed: 0.3 + i * 0.1,
      phase: i * 1.7,
    }));
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    // Fade out into the night instead of blinking off at the boundary.
    const vis = lerp(cur.id !== 'night' ? 1 : 0, next.id !== 'night' ? 1 : 0, k);
    ref.current.visible = vis > 0.02;
    if (!ref.current.visible) return; // no matrix churn for invisible birds
    let i = 0;
    for (const f of flocks) {
      const perFlock = COUNT / FLOCKS;
      for (let n = 0; n < perFlock; n++) {
        const a = t * f.speed + f.phase + (n / perFlock) * Math.PI * 2;
        // Thermal soaring: the whole flock slowly rises and sinks.
        const soar = Math.sin(t * 0.11 + f.phase) * 4;
        const px = f.origin[0] + Math.cos(a) * f.radius;
        const py = f.origin[1] + soar + Math.sin(a * 0.7) * 1.5;
        const pz = f.origin[2] + Math.sin(a) * f.radius * f.squash;
        dummy.position.set(px, py, pz);
        const a2 = a + 0.1;
        dummy.lookAt(
          f.origin[0] + Math.cos(a2) * f.radius,
          f.origin[1] + soar + Math.sin(a2 * 0.7) * 1.5,
          f.origin[2] + Math.sin(a2) * f.radius * f.squash,
        );
        // Bank into the turn — tighter circle = steeper roll.
        dummy.rotateZ(0.55 * (14 / f.radius));
        // Wingbeat: glide mostly, flap in bursts (per-bird phase offset).
        const beat = Math.sin(t * 6 + n * 2.1 + f.phase);
        const burst = 0.5 + 0.5 * Math.sin(t * 0.7 + n * 1.3);
        const flap = 1 - Math.max(0, beat) * 0.85 * burst;
        dummy.scale.set(0.7 * vis, 0.7 * flap * vis, 0.7 * vis);
        dummy.updateMatrix();
        ref.current.setMatrixAt(i++, dummy.matrix);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geo, undefined, COUNT]}>
      <meshStandardMaterial color="#1a1a1a" roughness={0.8} side={DoubleSide} />
    </instancedMesh>
  );
}
