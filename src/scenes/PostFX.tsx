// Post-processing pipeline — bloom + vignette only. Film grain, chromatic
// aberration and DOF were cut: they read as color flicker while scrolling
// and cost frames on weak GPUs. Crisp beats noisy.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { KernelSize, Effect } from 'postprocessing';
import { Uniform } from 'three';
import { sampleScenes, lerp, sceneBlend } from './timeline';
import { SCROLL } from './ScrollTimeline';

// Heat shimmer — wavy refraction in a band around the horizon, like hot air
// rising off the sand. Distorts the sampling UVs only; no color flicker.
const shimmerFrag = /* glsl */`
  uniform float uTime;
  uniform float uAmount;
  void mainUv(inout vec2 uv) {
    float band = smoothstep(0.28, 0.5, uv.y) * (1.0 - smoothstep(0.5, 0.76, uv.y));
    float w = sin(uv.x * 130.0 + uTime * 2.6) * sin(uv.y * 90.0 - uTime * 2.1);
    uv.y += w * 0.0016 * band * uAmount;
    uv.x += sin(uv.y * 160.0 + uTime * 2.3) * 0.0008 * band * uAmount;
  }
`;
class HeatShimmerEffect extends Effect {
  constructor() {
    super('HeatShimmer', shimmerFrag, {
      uniforms: new Map<string, Uniform>([
        ['uTime', new Uniform(0)],
        ['uAmount', new Uniform(0)],
      ]),
    });
  }
}

// Midday chapters shimmer hard; dawn/dusk barely; night not at all.
const shimmerAmt = (id: string) => {
  if (id === 'dunes') return 0.7;
  if (id === 'road') return 0.8;
  if (id === 'sunrise') return 0.35;
  if (id === 'canyon') return 0.3;
  if (id === 'overlook') return 0.6;
  if (id === 'golden') return 0.45;
  return 0; // night
};

// Vignette per mood: open over bright sand seas, tight around the night
// camp and inside the gate — the frame breathes with the story.
const vigAmt = (id: string) => {
  if (id === 'dunes') return 0.34;
  if (id === 'overlook') return 0.36;
  if (id === 'canyon') return 0.5;
  if (id === 'golden') return 0.46;
  if (id === 'night') return 0.54;
  return 0.42;
};

export function PostFX() {
  const bloomRef = useRef<any>(null);
  const vigRef = useRef<any>(null);
  const shimmer = useMemo(() => new HeatShimmerEffect(), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    if (bloomRef.current) bloomRef.current.intensity = lerp(cur.bloom, next.bloom, k);
    if (vigRef.current) vigRef.current.darkness = lerp(vigAmt(cur.id), vigAmt(next.id), k);
    shimmer.uniforms.get('uTime')!.value = state.clock.elapsedTime;
    shimmer.uniforms.get('uAmount')!.value = lerp(shimmerAmt(cur.id), shimmerAmt(next.id), k);
  });

  return (
    <EffectComposer multisampling={0}>
      <Bloom ref={bloomRef} intensity={0.7} luminanceThreshold={0.8} luminanceSmoothing={0.25} mipmapBlur kernelSize={KernelSize.MEDIUM} />
      <primitive object={shimmer} />
      <Vignette ref={vigRef} eskil={false} offset={0.15} darkness={0.42} />
    </EffectComposer>
  );
}
