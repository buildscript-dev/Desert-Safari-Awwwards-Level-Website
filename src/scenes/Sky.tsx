// Sky dome — gradient + sun disc + drifting clouds + stars.
'use client';
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { ShaderMaterial, Color, BackSide, SphereGeometry, Vector3 } from 'three';
import { sampleScenes, sceneBlend } from './timeline';
import { SCROLL } from './ScrollTimeline';

const vertex = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragment = /* glsl */`
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBottom;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunSize;
  uniform float uStars;
  uniform float uClouds;
  uniform float uDawn;
  uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise2(p); a *= 0.5; p *= 2.15; }
    return s;
  }
  void main() {
    float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uTop, smoothstep(0.5, 0.92, h));
    // Below the horizon fade softly into a lit ground-haze, never to black.
    sky = mix(uBottom, sky, smoothstep(0.42, 0.54, h));

    // Sun: soft disc + wide warm halo hugging the horizon. At night the sun
    // (and its light) sit behind the camera — kill the wide glow so the sky
    // stays black, and draw an independent moon ahead instead.
    float sd = max(dot(vDir, normalize(uSunDir)), 0.0);
    float disc = smoothstep(0.9985 - uSunSize, 0.9985, sd);
    float halo = pow(sd, 24.0) * 0.5 + pow(sd, 6.0) * 0.18;
    halo *= mix(1.0, 0.06, uStars);
    sky += uSunColor * (disc * mix(1.4, 0.55, uStars) + halo);
    // Dawn sun — "First Light" opens with the lighting sun behind the lens,
    // so the visible sunrise is drawn independently (the moon trick): a low
    // molten disc ahead-left with a wide warm bloom hugging the horizon.
    if (uDawn > 0.001) {
      float dd = max(dot(vDir, normalize(vec3(-0.35, 0.12, -1.0))), 0.0);
      float ddisc = smoothstep(0.9992, 0.9998, dd);
      float dglow = pow(dd, 40.0) * 0.5 + pow(dd, 8.0) * 0.2;
      sky += vec3(1.0, 0.55, 0.28) * (ddisc * 0.9 + dglow) * uDawn;
    }

    if (uStars > 0.0) {
      // Moon: fixed low in the north-east of the night camera's view, with
      // maria mottling and a tight glow kept under the bloom threshold.
      float md = max(dot(vDir, normalize(vec3(0.36, 0.42, -1.0))), 0.0);
      float mdisc = smoothstep(0.99955, 0.99985, md);
      float mottle = 1.0 - 0.45 * fbm(vDir.xy * 60.0 + vDir.z * 30.0);
      float mglow = pow(md, 300.0) * 0.35;
      sky += vec3(0.82, 0.86, 0.95) * (mdisc * 0.6 * mottle + mglow) * uStars;
    }

    // Drifting cloud banks — planar-projected FBM above the horizon,
    // lit warm on the sun side.
    if (uClouds > 0.01 && vDir.y > 0.015) {
      vec2 cp = vDir.xz / (vDir.y + 0.12);
      float cl = fbm(cp * 0.55 + vec2(uTime * 0.006, 0.0));
      float mask = smoothstep(0.48, 0.78, cl) * smoothstep(0.015, 0.16, vDir.y) * uClouds;
      vec3 cloudCol = mix(uHorizon * 1.12, uSunColor * 1.05, pow(sd, 3.0) * 0.7 + 0.15);
      sky = mix(sky, cloudCol, mask * 0.5);
    }

    if (uStars > 0.0) {
      vec2 g = floor(vDir.xy * 200.0);
      vec2 f = fract(vDir.xy * 200.0);
      float s = hash(g);
      vec2 sp = vec2(hash(g + 7.0), hash(g + 13.0)) * 0.8 + 0.1;
      float d = length(f - sp);
      float star = step(0.994, s) * smoothstep(0.18, 0.0, d) * (0.4 + 0.6 * hash(g + 3.0));
      sky += vec3(0.9, 0.95, 1.0) * star * uStars;

      // Milky Way — a tilted luminous band with FBM structure and dust lanes.
      float band = pow(max(0.0, 1.0 - abs(dot(vDir, normalize(vec3(0.55, 0.2, -0.8)))) * 2.1), 2.0);
      float mw = fbm(vDir.xy * 6.0 + vDir.z * 3.0);
      float lanes = smoothstep(0.3, 0.7, fbm(vDir.xy * 11.0 - vDir.z * 5.0));
      sky += vec3(0.5, 0.56, 0.72) * band * (0.25 + 0.75 * mw) * (1.0 - lanes * 0.6) * 0.22 * uStars;
    }
    gl_FragColor = vec4(sky, 1.0);
  }
`;

const skyTop = (id: string) => {
  if (id === 'sunrise') return new Color('#8aa8dd');
  if (id === 'dunes') return new Color('#6f9ed0');
  if (id === 'road') return new Color('#9a8058');
  if (id === 'canyon') return new Color('#4a5a88');
  if (id === 'overlook') return new Color('#b09a68');
  if (id === 'golden') return new Color('#c2543a');
  return new Color('#0a0e1e');
};
const skyHorz = (id: string) => {
  if (id === 'sunrise') return new Color('#ffc78a');
  if (id === 'dunes') return new Color('#e6b07a');
  if (id === 'road') return new Color('#c98c52');
  if (id === 'canyon') return new Color('#7a5a30');
  if (id === 'overlook') return new Color('#e0b878');
  if (id === 'golden') return new Color('#ff7a3a');
  return new Color('#1a1a2a');
};
// Below-horizon haze: a dimmed version of the horizon color, NOT near-black —
// kills the dark band where dunes meet sky.
const skyBot = (id: string) => {
  if (id === 'night') return new Color('#0a0d18');
  return skyHorz(id).multiplyScalar(0.62);
};
export const skyClouds = (id: string) => {
  if (id === 'sunrise') return 0.75;
  if (id === 'dunes') return 0.5;
  if (id === 'road') return 0.35;
  if (id === 'canyon') return 0.3;
  if (id === 'overlook') return 0.55;
  if (id === 'golden') return 0.65;
  return 0.12;
};

// Palettes are static per scene — build them ONCE, not 60×/sec.
const PAL: Record<string, { top: Color; horz: Color; bot: Color; clouds: number }> = {};
for (const id of ['sunrise', 'dunes', 'road', 'canyon', 'overlook', 'golden', 'night']) {
  PAL[id] = { top: skyTop(id), horz: skyHorz(id), bot: skyBot(id), clouds: skyClouds(id) };
}
const _sun = new Color();

export function Sky() {
  const mat = useMemo(() => new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new Color('#8aa8dd') },
      uHorizon: { value: new Color('#ffc78a') },
      uBottom: { value: new Color('#9c7a54') },
      uSunDir: { value: new Vector3(0.5, 0.2, 0.4) },
      uSunColor: { value: new Color('#ffd9a0') },
      uSunSize: { value: 0.055 },
      uStars: { value: 0 },
      uClouds: { value: 0.6 },
      uDawn: { value: 0 },
    },
  }), []);
  const geo = useMemo(() => new SphereGeometry(500, 32, 16), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    const a = PAL[cur.id], b = PAL[next.id];
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uTop.value.copy(a.top).lerp(b.top, k);
    mat.uniforms.uHorizon.value.copy(a.horz).lerp(b.horz, k);
    mat.uniforms.uBottom.value.copy(a.bot).lerp(b.bot, k);
    mat.uniforms.uSunDir.value.set(
      cur.sunPos[0] + (next.sunPos[0] - cur.sunPos[0]) * k,
      cur.sunPos[1] + (next.sunPos[1] - cur.sunPos[1]) * k,
      cur.sunPos[2] + (next.sunPos[2] - cur.sunPos[2]) * k,
    );
    mat.uniforms.uSunColor.value.copy(_sun.set(cur.sunColor)).lerp(_sun.set(next.sunColor), k);
    const stars = (cur.id === 'night' ? 1 : 0) * (1 - k) + (next.id === 'night' ? 1 : 0) * k;
    mat.uniforms.uStars.value = stars;
    mat.uniforms.uDawn.value = (cur.id === 'sunrise' ? 1 : 0) * (1 - k) + (next.id === 'sunrise' ? 1 : 0) * k;
    // The disc shrinks into a crisp moon as night falls.
    mat.uniforms.uSunSize.value = 0.055 - 0.032 * stars;
    mat.uniforms.uClouds.value = a.clouds * (1 - k) + b.clouds * k;
  });

  return <mesh geometry={geo} material={mat} renderOrder={-1} />;
}
