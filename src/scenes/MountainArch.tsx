// MountainArch — the gate through the mountain, built from a REAL
// photogrammetry scan (Poly Haven "Mountainside", CC0, 4k PBR maps).
// Two mirrored copies of the scanned cliff lean together over the road;
// the camera flies through the gap. A far row of the same scan forms the
// hazy ranges seen from the overlook. No opacity tricks — scene fog reveals
// the rock naturally as you approach, so it never "pops in".
'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DoubleSide, Mesh, MeshStandardMaterial, Group } from 'three';

// Where the gate sits along the journey (matches the canyon camera).
export const ARCH = { x: 0, y: 12, z: -200, tunnelR: 10, halfLen: 16 };

const MODEL = '/models/mountainside/mountainside_4k.gltf';
// Scan bbox ≈ 10.2w × 10.5h × 5.2d meters, origin at its base.
const S = 5.4;

// [x, worldZ, scale, rotY] — distant ranges folding into haze.
const RIDGES: [number, number, number, number][] = [
  [-200, -520, 9, 0.4],
  [-60, -580, 11, -0.25],
  [100, -540, 9, 0.9],
  [240, -600, 12, 0.1],
  [-320, -620, 13, -0.6],
];

export function MountainArch() {
  const { scene } = useGLTF(MODEL);

  useMemo(() => {
    scene.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | undefined;
      if (m) {
        m.side = DoubleSide;             // mirrored copy flips winding
        if (m.map) m.map.anisotropy = 8;
        if (m.normalMap) m.normalMap.anisotropy = 8;
      }
    });
  }, [scene]);

  const gate = useMemo(() => {
    const g = new Group();
    const left = scene.clone(true);
    left.scale.setScalar(S);
    left.position.set(-36, -4, 0);
    left.rotation.z = -0.22;             // lean inward over the path

    const right = scene.clone(true);
    right.scale.set(-S, S, S);           // mirrored flank
    right.position.set(36, -4, 0);
    right.rotation.z = 0.22;

    g.add(left, right);
    return g;
  }, [scene]);

  const ridges = useMemo(() => {
    const g = new Group();
    for (const [x, wz, s, ry] of RIDGES) {
      const r = scene.clone(true);
      r.scale.setScalar(s);
      r.position.set(x, -8, wz - ARCH.z); // group sits at z = ARCH.z
      r.rotation.y = ry;
      g.add(r);
    }
    return g;
  }, [scene]);

  // The far ranges sit at z −520…−620. From the first chapters (camera
  // z 60…−20, fogFar ≤ 320) they are 100% inside the fog — five copies of
  // a photogrammetry scan rendered for nothing. Cull until the camera is
  // close enough for fog to actually reveal them.
  const ridgeRef = useRef<Group>(null!);
  useFrame(({ camera }) => {
    if (ridgeRef.current) ridgeRef.current.visible = camera.position.z < -80;
  });

  return (
    <group position={[ARCH.x, 0, ARCH.z]}>
      <primitive object={gate} />
      <primitive object={ridges} ref={ridgeRef} />
      {/* Warm light kissing the inner walls of the gap */}
      <pointLight position={[0, ARCH.y, 0]} intensity={6} distance={70} color="#ffb347" />
      <pointLight position={[0, ARCH.y + 2, 10]} intensity={3} distance={45} color="#ff8a3a" />
    </group>
  );
}

useGLTF.preload(MODEL);
