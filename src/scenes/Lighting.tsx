// Lighting — sun + ambient + dynamic tint per scene.
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Object3D } from 'three';
import { sampleScenes, lerp, sceneBlend } from './timeline';
import { SCROLL } from './ScrollTimeline';

const _c1 = new Color();
const _c2 = new Color();

export function DynamicLighting() {
  const sun = useRef<any>(null);
  const amb = useRef<any>(null);
  const fill = useRef<any>(null);
  // The sun's shadow box is only ~200 units wide — ride it along with the
  // camera so cacti, camels and rocks cast shadows in EVERY chapter.
  const sunTarget = useMemo(() => new Object3D(), []);

  useFrame((state) => {
    const { cur, next, local } = sampleScenes(SCROLL.progress);
    const k = sceneBlend(local);
    _c1.set(cur.sunColor).lerp(_c2.set(next.sunColor), k);
    const sunI = lerp(cur.sunIntensity, next.sunIntensity, k);
    const ambI = lerp(cur.ambient, next.ambient, k);

    const cam = state.camera.position;
    if (sun.current) {
      sun.current.color.copy(_c1);
      sun.current.intensity = sunI;
      sun.current.position.set(cam.x + cur.sunPos[0], cur.sunPos[1], cam.z + cur.sunPos[2]);
      sunTarget.position.set(cam.x, 0, cam.z - 40);
      sunTarget.updateMatrixWorld();
    }
    if (amb.current) amb.current.intensity = ambI;
    if (fill.current) {
      fill.current.position.set(-cur.sunPos[0] * 0.4, cur.sunPos[1] * 0.3, -cur.sunPos[2] * 0.4);
      fill.current.intensity = ambI * 0.5;
    }
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.4} color="#d6c2a0" />
      <primitive object={sunTarget} />
      <directionalLight
        ref={sun}
        intensity={1.5}
        color="#ffb37a"
        position={[-30, 14, 40]}
        target={sunTarget}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-normalBias={2.5}
        shadow-camera-far={500}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
      />
      <directionalLight ref={fill} intensity={0.3} color="#7a8db0" />
      <hemisphereLight intensity={0.2} color="#ffd9a8" groundColor="#3a2818" />
    </>
  );
}
