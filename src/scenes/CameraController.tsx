// Camera Controller — drone-like cinematic path through the timeline.
// Position and gaze ride ONE global centripetal Catmull-Rom spline through
// every chapter key: the old piecewise lerp braked to zero velocity at each
// key and turned corners only temporal smoothing could hide. Centripetal
// tangents never overshoot, so the path still threads the gate dead-center.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, CatmullRomCurve3 } from 'three';
import { SCENES, sampleScenes, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

import { terrainHeight } from '@/lib/terrain';

const _pos = new Vector3();
const _look = new Vector3();

// Dedupe chained keys (chapter N's last key often equals N+1's first) and
// remember which spline index each chapter starts/ends on.
function buildCurve(pick: (k: { pos: number[]; look: number[] }) => number[]) {
  const pts: Vector3[] = [];
  const idx: [number, number][] = [];
  const push = (v: number[]) => {
    const last = pts[pts.length - 1];
    if (last && last.x === v[0] && last.y === v[1] && last.z === v[2]) return pts.length - 1;
    pts.push(new Vector3(v[0], v[1], v[2]));
    return pts.length - 1;
  };
  for (const s of SCENES) {
    const ia = push(pick(s.camera[0]));
    const ib = push(pick(s.camera[1]));
    idx.push([ia, ib]);
  }
  return { curve: new CatmullRomCurve3(pts, false, 'centripetal'), idx, n: pts.length };
}

export function CameraController() {
  const { camera } = useThree();
  const lookSmoothed = useRef(new Vector3(0, 6, -10));
  const velSmoothed = useRef(0);
  const rig = useMemo(() => ({
    pos: buildCurve(k => k.pos),
    look: buildCurve(k => k.look),
  }), []);

  useFrame((state, dt) => {
    const p = SCROLL.progress;
    const { cur, next, local, idx } = sampleScenes(p);
    const a = cur.camera[0];
    const b = cur.camera[1];

    // Spline parameter: ride this chapter's segment linearly (constant speed
    // through the curve — banking, never braking), and when the next chapter
    // starts on a different key, bridge to it over the last 20%.
    const seg = (c: { idx: [number, number][]; n: number }) => {
      const [ia, ib] = c.idx[idx];
      const nextIa = idx + 1 < c.idx.length ? c.idx[idx + 1][0] : ib;
      let u: number;
      if (nextIa !== ib && local > 0.8) u = ib + (nextIa - ib) * ((local - 0.8) / 0.2);
      else if (nextIa !== ib) u = ia + (ib - ia) * (local / 0.8);
      else u = ia + (ib - ia) * local;
      return Math.max(0, Math.min(1, u / (c.n - 1)));
    };
    const pos = rig.pos.curve.getPoint(seg(rig.pos), _pos);
    const look = rig.look.curve.getPoint(seg(rig.look), _look);

    // Scalars keep the simple per-chapter blend.
    const ease = local * local * (3 - 2 * local);
    let fov: number, roll: number;
    if (local > 0.8 && next !== cur) {
      const k = (local - 0.8) / 0.2;
      fov = lerp(b.fov, next.camera[0].fov, k);
      roll = lerp(b.roll, next.camera[0].roll, k);
    } else {
      fov = lerp(a.fov, b.fov, ease);
      roll = lerp(a.roll, b.roll, ease);
    }

    // Mouse parallax — position drift plus a subtle look-around so the
    // world responds to the cursor everywhere, not just at the edges.
    // In cinematic autopilot there is no cursor: a slow autonomous gaze
    // wanders instead, like a camera operator breathing behind the lens.
    const tt = state.clock.elapsedTime;
    const autoX = Math.sin(tt * 0.10) * 0.6 + Math.sin(tt * 0.041 + 1.3) * 0.4;
    const autoY = Math.sin(tt * 0.073 + 0.7) * 0.35;
    const srcX = SCROLL.auto ? autoX : SCROLL.mouse.x;
    const srcY = SCROLL.auto ? autoY : SCROLL.mouse.y;
    const mx = srcX * 1.4;
    const my = srcY * 0.7;
    pos.x += mx;
    pos.y += my;
    look.x += srcX * 2.5;
    look.y += srcY * 1.2;

    // Deterministic handheld drift everywhere — a locked-off tripod reads
    // as a still render, two incommensurate sines read as a drone hovering.
    // Respect prefers-reduced-motion: no involuntary camera movement.
    const t = state.clock.elapsedTime;
    if (!SCROLL.reducedMotion) {
      pos.x += Math.sin(t * 0.9 + 2.0) * 0.05;
      pos.y += Math.sin(t * 1.13) * 0.04;
      look.y += Math.sin(t * 0.77 + 1.0) * 0.03;
      // Stronger sway on the road — random jitter read as flicker.
      if (cur.id === 'road') {
        pos.x += Math.sin(t * 1.8) * 0.12;
        pos.y += Math.sin(t * 2.3 + 1.7) * 0.08;
      }
    }

    // Speed kick: fast scrolling widens the FOV slightly and banks the
    // camera into the motion — a body leaning forward, not a slide rail.
    const vel = Math.max(-5, Math.min(5, SCROLL.velocity));
    velSmoothed.current += (vel - velSmoothed.current) * Math.min(1, dt * 3);
    fov += Math.abs(velSmoothed.current) * 1.2;
    roll += velSmoothed.current * 0.25;

    // Never sink into the dunes — clamp above the (worst-case) sand height.
    pos.y = Math.max(pos.y, terrainHeight(pos.x, pos.z) + 3);

    camera.position.lerp(pos, 1 - Math.exp(-dt * 4));
    lookSmoothed.current.lerp(look, 1 - Math.exp(-dt * 3));
    camera.lookAt(lookSmoothed.current);
    camera.rotation.z += roll * 0.05;
    if ('fov' in camera) (camera as any).fov = fov;
    (camera as any).updateProjectionMatrix?.();
  });

  return null;
}
