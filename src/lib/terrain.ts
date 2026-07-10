// JS mirror of the Terrain shader's height function H() — keep in sync with
// src/scenes/Terrain.tsx. Used to keep the camera, vegetation, animals and
// the campfire ON the sand, not in it.

// Dune presence per chapter — desert everywhere, stronger in the open.
// Shared by the shader (via Terrain.tsx) and every prop that stands on sand.
export const duneAmt = (id: string) => {
  if (id === 'sunrise') return 0.8;
  if (id === 'dunes') return 1.0;
  if (id === 'road') return 0.55;
  if (id === 'canyon') return 0.4;
  if (id === 'overlook') return 0.9;
  if (id === 'golden') return 1.0;
  return 0.8; // night
};

// Dune strength at the current scroll position — matches the shader blend.
import { sampleScenes, sceneBlend, lerp } from '@/scenes/timeline';
export function currentDune(progress: number) {
  const { cur, next, local } = sampleScenes(progress);
  return lerp(duneAmt(cur.id), duneAmt(next.id), sceneBlend(local));
}

export function terrainHeight(wx: number, wz: number, dune = 1) {
  const x = wx;
  const y = -wz - 180; // plane local coords (rotated -90° about X, at z=-180)
  const warp = Math.sin(y * 0.018) * 1.8 + Math.sin(y * 0.007) * 3.0;
  const ridge = 1 - Math.abs(Math.sin(x * 0.042 + warp));
  const r2 = 1 - Math.abs(Math.sin(x * 0.016 - y * 0.011 + 2.7));
  return (
    Math.pow(ridge, 1.7) * 7.5 * dune +
    Math.pow(r2, 2.0) * 4.5 * dune +
    Math.sin(x * 0.05) * Math.sin(y * 0.035) * 2.0 +
    Math.sin(x * 0.6 + y * 0.22) * 0.25 * dune
  );
}
