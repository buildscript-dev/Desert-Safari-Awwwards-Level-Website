// Tumbleweeds — dry brush balls blown by the scene wind, rolling and
// bouncing over the real dune surface. Physics: wind force, gravity, drag,
// slope force (they accelerate downhill and stall climbing a crest),
// ground collision with damped bounce, and rolling about the correct axis
// (perpendicular to travel, not a fixed euler spin).
'use client';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3, Quaternion } from 'three';
import { terrainHeight, currentDune } from '@/lib/terrain';
import { sampleScenes, sceneBlend, lerp, gust } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 3;
const RADIUS = 0.7;
const UP = new Vector3(0, 1, 0);
const _axis = new Vector3();
const _q = new Quaternion();

interface Weed {
  pos: Vector3;
  vel: Vector3;
  scale: number;
}

export function Tumbleweeds() {
  const refs = useRef<(Group | null)[]>([]);
  const weeds = useRef<Weed[]>(
    Array.from({ length: COUNT }, (_, i) => ({
      pos: new Vector3(-40 - i * 15, 8, 30 - i * 45),
      vel: new Vector3(2, 0, 0),
      scale: 0.85 + (i % 3) * 0.18,
    })),
  );

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.05);
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const baseWind = lerp(cur.windSpeed, next.windSpeed, k);
    const windSpeed = baseWind * gust(state.clock.elapsedTime);
    const wx = lerp(cur.windDir[0], next.windDir[0], k);
    const wz = lerp(cur.windDir[2], next.windDir[2], k);
    const cam = state.camera.position;
    const dune = currentDune(SCROLL.progress);
    // Visibility from the un-gusted wind — a lull shouldn't blink them out.
    const show = baseWind > 0.15;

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
      const r = RADIUS * w.scale;
      const h = terrainHeight(w.pos.x, w.pos.z, dune);
      const ground = h + r;
      if (w.pos.y < ground) {
        w.pos.y = ground;
        if (w.vel.y < -1.5) w.vel.y = -w.vel.y * 0.42;  // bounce
        else w.vel.y = 0;                               // roll

        // Slope force — terrain gradient via finite differences. Downhill
        // pull makes them chase dune bellies and stall on crests instead of
        // ghosting straight through ridges at constant speed.
        const e = 1.0;
        const gx = (terrainHeight(w.pos.x + e, w.pos.z, dune) - h) / e;
        const gz = (terrainHeight(w.pos.x, w.pos.z + e, dune) - h) / e;
        w.vel.x -= gx * 9 * step;
        w.vel.z -= gz * 9 * step;
        // Rolling friction, only while grounded.
        w.vel.x *= 1 - 0.4 * step;
        w.vel.z *= 1 - 0.4 * step;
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

      // Roll about the axis perpendicular to travel — like a real ball,
      // angular speed = linear speed / radius.
      const speed = Math.hypot(w.vel.x, w.vel.z);
      if (speed > 0.01) {
        _axis.set(w.vel.x, 0, w.vel.z).normalize().cross(UP).negate();
        _q.setFromAxisAngle(_axis, (speed / r) * step);
        mesh.quaternion.premultiply(_q);
      }
      mesh.position.copy(w.pos);
    });
  });

  return (
    <>
      {weeds.current.map((w, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} scale={w.scale}>
          {/* two offset wireframe shells read as a twiggy brush ball */}
          <mesh castShadow>
            <icosahedronGeometry args={[RADIUS, 1]} />
            <meshStandardMaterial color="#8a6c42" roughness={1} wireframe />
          </mesh>
          <mesh rotation={[0.7, 1.3, 0.4]}>
            <icosahedronGeometry args={[RADIUS * 0.72, 1]} />
            <meshStandardMaterial color="#75582f" roughness={1} wireframe />
          </mesh>
        </group>
      ))}
    </>
  );
}
