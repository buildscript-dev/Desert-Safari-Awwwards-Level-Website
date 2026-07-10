// Tumbleweeds — dry brush balls blown by the scene wind, rolling and
// bouncing over the real dune surface. Simple physics: wind force, gravity,
// ground collision with damped bounce, spin proportional to speed.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, Vector3 } from 'three';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 3;
const RADIUS = 0.7;

interface Weed {
  pos: Vector3;
  vel: Vector3;
  spin: number;
}

export function Tumbleweeds() {
  const refs = useRef<(Mesh | null)[]>([]);
  const weeds = useRef<Weed[]>(
    Array.from({ length: COUNT }, (_, i) => ({
      pos: new Vector3(-40 - i * 15, 8, 30 - i * 45),
      vel: new Vector3(2, 0, 0),
      spin: 0,
    })),
  );

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05);
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const windSpeed = lerp(cur.windSpeed, next.windSpeed, k);
    const wx = lerp(cur.windDir[0], next.windDir[0], k);
    const wz = lerp(cur.windDir[2], next.windDir[2], k);
    const cam = state.camera.position;
    const show = windSpeed > 0.15;

    weeds.current.forEach((w, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      mesh.visible = show;
      if (!show) return;

      // Wind pushes, gravity pulls, air drags.
      w.vel.x += wx * windSpeed * 14 * step;
      w.vel.z += wz * windSpeed * 14 * step;
      w.vel.y -= 22 * step;
      w.vel.multiplyScalar(1 - 0.35 * step);
      w.pos.addScaledVector(w.vel, step);

      // Ground contact: settle onto the dune, bounce off downhill momentum.
      const ground = terrainHeight(w.pos.x, w.pos.z, currentDune(SCROLL.progress)) + RADIUS;
      if (w.pos.y < ground) {
        w.pos.y = ground;
        if (w.vel.y < -1.5) w.vel.y = -w.vel.y * 0.42;  // bounce
        else w.vel.y = 0;                               // roll
      }

      // Keep them in the camera's neighbourhood — respawn upwind when lost.
      const dx = w.pos.x - cam.x, dz = w.pos.z - cam.z;
      if (Math.abs(dx) > 90 || dz > 40 || dz < -160) {
        w.pos.set(
          cam.x - Math.sign(wx || 1) * (50 + Math.random() * 25),
          12,
          cam.z - 30 - Math.random() * 70,
        );
        w.vel.set(wx * 4, 0, wz * 4);
      }

      // Spin with travel speed.
      const speed = Math.hypot(w.vel.x, w.vel.z);
      w.spin += (speed / RADIUS) * step;
      mesh.position.copy(w.pos);
      mesh.rotation.set(w.spin, 0, w.spin * 0.7);
    });
  });

  return (
    <>
      {Array.from({ length: COUNT }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el; }} castShadow>
          <icosahedronGeometry args={[RADIUS, 1]} />
          <meshStandardMaterial color="#8a6c42" roughness={1} wireframe />
        </mesh>
      ))}
    </>
  );
}
