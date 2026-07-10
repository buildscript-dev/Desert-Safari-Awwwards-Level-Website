// Night-only: stars + fireflies + shooting stars.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, BufferAttribute, AdditiveBlending, ShaderMaterial, Points, Mesh, MeshBasicMaterial, Vector3, DoubleSide } from 'three';
import { sampleScenes, lerp, sceneBlend } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 600;
const METEORS = 3;

interface MeteorState {
  next: number;       // clock time of next launch
  t0: number;         // launch time, -1 = idle
  dur: number;
  from: Vector3;
  dir: Vector3;       // velocity (units/sec)
}

export function NightFx() {
  const starsRef = useRef<Points>(null!);
  const ffRef = useRef<Points>(null!);
  const meteorRefs = useRef<(Mesh | null)[]>([]);
  const meteors = useRef<MeteorState[]>(
    Array.from({ length: METEORS }, (_, i) => ({
      next: 4 + i * 9, t0: -1, dur: 1, from: new Vector3(), dir: new Vector3(),
    })),
  );

  const starGeo = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const r = 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      p[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 10;
      p[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    return g;
  }, []);

  const ffGeo = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(200 * 3);
    const phase = new Float32Array(200);
    for (let i = 0; i < 200; i++) {
      p[i * 3] = (Math.random() - 0.5) * 60;
      p[i * 3 + 1] = 1 + Math.random() * 6;
      p[i * 3 + 2] = -300 + Math.random() * 30;
      phase[i] = Math.random();
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('phase', new BufferAttribute(phase, 1));
    return g;
  }, []);

  const starMat = useMemo(() => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */`
      uniform float uTime;
      varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 2.5 * (200.0/-mv.z);
        vA = 0.65 + 0.35*sin(uTime*2.0 + position.x*13.7 + position.y*7.3);
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord-0.5; float d=length(c);
        float a = smoothstep(0.5,0.0,d)*vA*uOpacity;
        gl_FragColor = vec4(0.9,0.95,1.0,a);
      }`,
  }), []);

  const fireflyMat = useMemo(() => new ShaderMaterial({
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
        p.x += sin(uTime*1.5 + phase*6.28)*1.5;
        p.y += cos(uTime*1.2 + phase*6.28)*0.8;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 6.0 * (60.0/-mv.z);
        vA = 0.3 + 0.7*pow(0.5+0.5*sin(uTime*3.0+phase*6.28), 4.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity;
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord-0.5; float d=length(c);
        float a = smoothstep(0.5,0.0,d)*vA*uOpacity;
        gl_FragColor = vec4(1.0,0.85,0.4,a);
      }`,
  }), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const blendNight = lerp(cur.id === 'night' ? 1 : 0, next.id === 'night' ? 1 : 0, k);
    // Fully hide (not just alpha-0) during the day — no draw calls, no
    // meteor bookkeeping for ~90% of the journey.
    const on = blendNight > 0.001;
    if (starsRef.current) starsRef.current.visible = on;
    if (ffRef.current) ffRef.current.visible = on;
    meteorRefs.current.forEach(m => { if (m) m.visible = on; });
    if (!on) return;
    starMat.uniforms.uTime.value = state.clock.elapsedTime;
    fireflyMat.uniforms.uTime.value = state.clock.elapsedTime;
    fireflyMat.uniforms.uOpacity.value = blendNight;
    starMat.uniforms.uOpacity.value = blendNight;

    // Shooting stars — each meteor waits, streaks ~1s across the sky, fades.
    const t = state.clock.elapsedTime;
    meteors.current.forEach((m, i) => {
      const mesh = meteorRefs.current[i];
      if (!mesh) return;
      const mat = mesh.material as MeshBasicMaterial;
      if (m.t0 < 0) {
        if (t >= m.next && blendNight > 0.3) {
          m.t0 = t;
          m.dur = 0.7 + Math.random() * 0.5;
          // Spawn out in front of the night camera (~z -330 looking to -360)
          // and low enough to sit inside its ~50° field of view.
          m.from.set((Math.random() - 0.5) * 200, 38 + Math.random() * 28, -440 - Math.random() * 60);
          m.dir.set((Math.random() - 0.5) * 1.4, -(0.35 + Math.random() * 0.3), (Math.random() - 0.5) * 0.5)
            .normalize().multiplyScalar(80);
          mesh.position.copy(m.from);
          mesh.lookAt(m.from.clone().add(m.dir));
          mesh.rotateY(Math.PI / 2); // plane's long axis onto the flight path
        } else {
          mat.opacity = 0;
          return;
        }
      }
      const k = (t - m.t0) / m.dur;
      if (k >= 1) {
        m.t0 = -1;
        // A meteor every ~8s across the pool — rare enough to feel lucky,
        // not an arcade background effect.
        m.next = t + 12 + Math.random() * 25;
        mat.opacity = 0;
        return;
      }
      mesh.position.copy(m.from).addScaledVector(m.dir, k * m.dur);
      mat.opacity = Math.sin(k * Math.PI) * 0.9 * blendNight;
    });
  });

  return (
    <>
      <points ref={starsRef} geometry={starGeo} material={starMat} />
      <points ref={ffRef} geometry={ffGeo} material={fireflyMat} />
      {Array.from({ length: METEORS }, (_, i) => (
        <mesh key={i} ref={(el) => { meteorRefs.current[i] = el; }}>
          <planeGeometry args={[8, 0.1]} />
          <meshBasicMaterial color="#dfe9ff" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </>
  );
}
