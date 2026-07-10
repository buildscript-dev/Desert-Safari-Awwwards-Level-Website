// Scene definitions + timeline config. One source of truth.
import { Vector3 } from 'three';

export type SceneId = 'sunrise' | 'dunes' | 'road' | 'canyon' | 'overlook' | 'golden' | 'night';

export interface CameraKey {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll: number;
}

export interface SceneConfig {
  id: SceneId;
  title: string;
  subtitle: string;
  start: number;
  end: number;
  camera: CameraKey[];
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambient: number;
  bloom: number;
  dof: number;
  windDir: [number, number, number];
  windSpeed: number;
  dust: number;
  text: { heading: string; sub: string; body: string; serif?: boolean };
  audio: string;
}

export const SCENES: SceneConfig[] = [
  {
    id: 'sunrise', title: 'Sunrise', subtitle: 'Chapter I — First Light', start: 0.0, end: 0.16,
    camera: [
      { pos: [0, 11, 60], look: [0, 7, 0], fov: 55, roll: 0 },
      { pos: [6, 13, 30], look: [0, 8, -10], fov: 48, roll: 0.02 },
    ],
    sunColor: '#ffb37a', sunIntensity: 1.7, sunPos: [-30, 14, 40],
    fogColor: '#f3c98a', fogNear: 40, fogFar: 280, ambient: 0.5,
    bloom: 0.8, dof: 60,
    windDir: [1, 0, 0.2], windSpeed: 0.25, dust: 0.25,
    text: {
      heading: 'First Light',
      sub: 'The desert opens its eyes',
      body: 'Dawn spills gold across a sleeping ocean of sand. Somewhere past the horizon, the day is already waiting.',
      serif: true,
    },
    audio: 'dawn_chorus',
  },
  {
    id: 'dunes', title: 'Dunes', subtitle: 'Chapter II — Sea of Sand', start: 0.16, end: 0.32,
    camera: [
      { pos: [6, 13, 30], look: [0, 8, -10], fov: 48, roll: 0.02 },
      { pos: [12, 12, -20], look: [0, 8, -80], fov: 60, roll: -0.04 },
    ],
    sunColor: '#ffd29a', sunIntensity: 2.0, sunPos: [40, 22, -20],
    fogColor: '#e6b07a', fogNear: 55, fogFar: 320, ambient: 0.55,
    bloom: 0.6, dof: 40,
    windDir: [1, 0, -0.3], windSpeed: 0.7, dust: 0.55,
    text: {
      heading: 'Sea of Gold',
      sub: 'Ridges written by the wind',
      body: 'Every dune is a wave caught mid-motion, redrawn each night by the wind. There is no path out here. Only direction.',
    },
    audio: 'wind_open',
  },
  {
    id: 'road', title: 'Ancient Road', subtitle: 'Chapter III — The Old Way', start: 0.32, end: 0.48,
    camera: [
      { pos: [12, 12, -20], look: [0, 8, -80], fov: 60, roll: -0.04 },
      { pos: [0, 13, -150], look: [0, 12, -200], fov: 52, roll: 0.0 },
    ],
    sunColor: '#ffbf7a', sunIntensity: 2.1, sunPos: [50, 30, -80],
    fogColor: '#c98c52', fogNear: 80, fogFar: 480, ambient: 0.5,
    bloom: 0.5, dof: 50,
    windDir: [0.5, 0, -0.8], windSpeed: 0.9, dust: 0.5,
    text: {
      heading: 'The Old Way',
      sub: 'Stone remembers every step',
      body: 'A road older than maps runs straight for the mountain. Ahead, the rock splits open — just wide enough for light.',
    },
    audio: 'wind_dust_storm',
  },
  {
    id: 'canyon', title: 'The Gate', subtitle: 'Chapter IV — Through the Mountain', start: 0.48, end: 0.64,
    camera: [
      { pos: [0, 13, -175], look: [0, 12, -215], fov: 48, roll: 0.0 },
      { pos: [0, 12, -228], look: [0, 8, -270], fov: 64, roll: 0.03 },
    ],
    sunColor: '#ffe0a8', sunIntensity: 1.6, sunPos: [10, 50, -180],
    fogColor: '#a78660', fogNear: 60, fogFar: 420, ambient: 0.42,
    bloom: 0.75, dof: 30,
    windDir: [0, 0, -1], windSpeed: 0.3, dust: 0.3,
    text: {
      heading: 'Through the Gate',
      sub: 'Pass through the heart of stone',
      body: 'The mountain parts and the sun pours through the seam. Walk into the light. Come out the other side changed.',
    },
    audio: 'waterfall_drip',
  },
  {
    id: 'overlook', title: 'Overlook', subtitle: 'Chapter V — The Vast View', start: 0.64, end: 0.78,
    camera: [
      { pos: [0, 22, -250], look: [0, 16, -320], fov: 58, roll: 0 },
      { pos: [0, 42, -260], look: [0, 10, -380], fov: 65, roll: 0 },
    ],
    sunColor: '#fff0c4', sunIntensity: 1.9, sunPos: [60, 60, -200],
    fogColor: '#c4a578', fogNear: 90, fogFar: 520, ambient: 0.58,
    bloom: 0.55, dof: 100,
    windDir: [1, 0, 0], windSpeed: 0.6, dust: 0.22,
    text: {
      heading: 'The Vast',
      sub: 'Ranges folding into haze',
      body: 'Climb out of the shadow and the world unfolds — ridge after ridge dissolving into gold, the road behind you a thin thread.',
    },
    audio: 'wind_high_airy',
  },
  {
    id: 'golden', title: 'Golden Hour', subtitle: 'Chapter VI — The Last Light', start: 0.78, end: 0.9,
    camera: [
      { pos: [0, 42, -260], look: [0, 10, -380], fov: 65, roll: 0 },
      { pos: [20, 20, -310], look: [0, 12, -360], fov: 42, roll: 0.05 },
    ],
    sunColor: '#ff7a3a', sunIntensity: 2.4, sunPos: [80, 8, -300],
    fogColor: '#d97843', fogNear: 50, fogFar: 420, ambient: 0.42,
    bloom: 1.1, dof: 45,
    windDir: [0.3, 0, -0.5], windSpeed: 0.45, dust: 0.35,
    text: {
      heading: 'Last Light',
      sub: 'Amber. Copper. Flame.',
      body: 'The sun leans low and sets the desert burning. Long shadows stretch the dunes into ridges of gold. Hold this hour — it never lasts.',
    },
    audio: 'golden_drone',
  },
  {
    id: 'night', title: 'Night', subtitle: 'Chapter VII — Under the Stars', start: 0.9, end: 1.0,
    camera: [
      { pos: [20, 20, -310], look: [0, 12, -360], fov: 42, roll: 0.05 },
      { pos: [0, 11, -330], look: [0, 7, -360], fov: 50, roll: 0 },
    ],
    // Moonlight stays BEHIND the camera — front-lighting washes the distant
    // ridge scans pale. The visible moon is drawn separately by the Sky.
    sunColor: '#9fb2e0', sunIntensity: 0.7, sunPos: [50, 90, -60],
    fogColor: '#0b0e1a', fogNear: 25, fogFar: 260, ambient: 0.22,
    bloom: 0.35, dof: 30,
    windDir: [0, 0, 0], windSpeed: 0.05, dust: 0.05,
    text: {
      heading: 'Under the Stars',
      sub: 'The desert finally rests',
      body: 'Cold air, a crackling fire, a sky impossibly deep with stars. The journey ends where the silence begins.',
    },
    audio: 'crickets_fire',
  },
];

export const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// ~12 systems call this every frame with the same progress — memoize on p.
let _sampleP = NaN;
let _sample: { cur: SceneConfig; next: SceneConfig; local: number; idx: number };
export function sampleScenes(p: number) {
  if (p === _sampleP) return _sample;
  const cur = SCENES.find(s => p >= s.start && p < s.end) ?? SCENES[SCENES.length - 1];
  const idx = SCENES.indexOf(cur);
  const next = SCENES[Math.min(idx + 1, SCENES.length - 1)];
  const local = (p - cur.start) / (cur.end - cur.start);
  _sampleP = p;
  _sample = { cur, next, local, idx };
  return _sample;
}

// How much of the NEXT scene to blend in — long soft ramp over the back half
// of each chapter so light/fog/color drift gradually instead of snapping.
export const sceneBlend = (local: number) => smoothstep(0.5, 1, local);

export const lerpV3 = (a: [number, number, number], b: [number, number, number], t: number, out = new Vector3()) =>
  out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Wind gusts — two incommensurate sines so the breeze breathes and surges
// instead of blowing at constant force. Shared by dust, tumbleweeds, embers.
export const gust = (t: number) =>
  0.72 + 0.28 * (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.23 + 2.0) * 0.4);

// Jump the page scroll to a given scene's start (used by chapter navigation).
export function jumpToScene(id: SceneId) {
  if (typeof window === 'undefined') return;
  const s = SCENES.find(x => x.id === id);
  if (!s) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo({ top: Math.max(0, s.start * max), behavior: 'smooth' });
}
