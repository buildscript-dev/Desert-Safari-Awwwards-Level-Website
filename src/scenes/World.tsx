// Master scene — composes all systems. Three.js Canvas root.
'use client';
import { Canvas } from '@react-three/fiber';
import { Preload, PerformanceMonitor } from '@react-three/drei';
import { Suspense, useState } from 'react';
import { ACESFilmicToneMapping, SRGBColorSpace, Fog, Color } from 'three';
import { useThree, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CameraController } from './CameraController';
import { DynamicLighting } from './Lighting';
import { Terrain } from './Terrain';
import { Sky } from './Sky';
import { Particles } from './Particles';
import { Birds } from './Birds';
import { MountainArch } from './MountainArch';
import { Vegetation } from './Vegetation';
import { Camels } from './Camels';
import { Campfire } from './Campfire';
import { Tumbleweeds } from './Tumbleweeds';
import { Spindrift } from './Spindrift';
import { GodRays } from './GodRays';
import { NightFx } from './NightFx';
import { PostFX } from './PostFX';
import { sampleScenes, sceneBlend, lerp } from './timeline';
import { SCROLL } from './ScrollTimeline';

const _fogA = new Color();
const _fogB = new Color();

function SceneRig() {
  const { scene } = useThree();
  useFrame(() => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    _fogA.set(cur.fogColor).lerp(_fogB.set(next.fogColor), k);
    if (scene.fog) {
      scene.fog.color.copy(_fogA);
      (scene.fog as any).near = lerp(cur.fogNear, next.fogNear, k);
      (scene.fog as any).far = lerp(cur.fogFar, next.fogFar, k);
    } else {
      scene.fog = new Fog(_fogA.getHex(), cur.fogNear, cur.fogFar);
    }
  });
  return null;
}

// Shown when WebGL context creation fails (ancient GPU, blocked, crashed) —
// a black screen with no explanation is the worst possible fallback.
function WebGLFallback() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#14100b] text-center px-8">
      <div className="font-display italic text-3xl text-white mb-2">Sirocco</div>
      <p className="text-white/60 text-sm max-w-sm">
        This journey needs WebGL, which your browser or device has disabled.
        Try a modern browser with hardware acceleration turned on.
      </p>
    </div>
  );
}

export function World() {
  // Resolution scales with the GPU: weak cards drop to 1× and keep the
  // frame rate; strong ones climb back to 1.5×.
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.5]);
  return (
    <Canvas
      fallback={<WebGLFallback />}
      shadows="soft"
      dpr={dpr}
      // MSAA is wasted under EffectComposer (it renders offscreen) — skip it.
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ position: [0, 8, 60], fov: 55, near: 0.1, far: 1000 }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.outputColorSpace = SRGBColorSpace;
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr([1, 1.5])} />
      <Suspense fallback={null}>
        <SceneRig />
        <CameraController />
        <DynamicLighting />
        <Sky />
        <Terrain />
        <MountainArch />
        <Vegetation />
        <Camels />
        <Campfire />
        <Tumbleweeds />
        <Spindrift />
        <GodRays />
        <Particles />
        <Birds />
        <NightFx />
        <PostFX />
        <Preload all />
      </Suspense>
    </Canvas>
  );
}
