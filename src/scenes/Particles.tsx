// GPU particles — sand, dust, embers. Kept light so the mountains stay visible.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, BufferAttribute, ShaderMaterial } from 'three';
import { sampleScenes, lerp, sceneBlend, gust } from './timeline';
import { SCROLL } from './ScrollTimeline';

const COUNT = 1200;

const vertexShader = /* glsl */`
  attribute vec3 velocity;
  attribute float size;
  attribute float phase;
  uniform float uTime;
  uniform vec3 uWind;
  uniform float uSpeed;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p += uWind * uSpeed * (uTime + phase * 100.0);
    p.x += sin(uTime * 0.5 + phase * 6.28) * 0.6;
    p.y += cos(uTime * 0.3 + phase * 6.28) * 0.3;
    // Wrap dust between just under the dune tops and the sky — half the
    // old range was buried below the terrain, rendered and never seen.
    p.y = mod(p.y + 8.0, 52.0) - 8.0;
    p.x = mod(p.x + 80.0, 160.0) - 80.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = size * uPixelRatio * (260.0 / -mv.z);
    vAlpha = 0.3 + 0.5 * sin(uTime + phase * 6.28);
  }
`;
const fragmentShader = /* glsl */`
  varying float vAlpha;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d) * vAlpha * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }
`;

export function Particles() {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const size = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 160;
      pos[i * 3 + 1] = Math.random() * 40 - 5;
      pos[i * 3 + 2] = -Math.random() * 400;
      vel[i * 3 + 0] = (Math.random() - 0.5) * 0.1;
      vel[i * 3 + 1] = -Math.random() * 0.02;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
      size[i] = 0.4 + Math.random() * 1.0;
      phase[i] = Math.random();
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('velocity', new BufferAttribute(vel, 3));
    g.setAttribute('size', new BufferAttribute(size, 1));
    g.setAttribute('phase', new BufferAttribute(phase, 1));
    return g;
  }, []);

  const mat = useMemo(() => new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: [1, 0, 0] },
      uSpeed: { value: 0.5 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio) : 1 },
      uColor: { value: [1, 0.85, 0.6] },
      uOpacity: { value: 0.3 },
    },
  }), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uWind.value = [
      lerp(cur.windDir[0], next.windDir[0], k),
      lerp(cur.windDir[1], next.windDir[1], k),
      lerp(cur.windDir[2], next.windDir[2], k),
    ];
    u.uSpeed.value = lerp(cur.windSpeed, next.windSpeed, k) * 1.6 * gust(state.clock.elapsedTime);
    // Toned down so the storm never hides the mountains.
    const dust = lerp(cur.dust, next.dust, k);
    u.uOpacity.value = dust * 0.5;
  });

  return <points geometry={geo} material={mat} frustumCulled={false} />;
}
