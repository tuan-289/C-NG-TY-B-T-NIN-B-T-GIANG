import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type PedestrianMode = 'walk' | 'stand' | 'sit' | 'chat';

interface PedSpec {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  dist: number;
  angle: number;
  speed: number;
  phase: number;
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  mode: PedestrianMode;
  scale: number;
}

// === GPU-INSTANCED HUMANOID BUFFERS: ALL ~130 PEDESTRIANS IN ONLY 7 DRAW CALLS & 1 useFrame! ===
// (Replaces ~910 separate meshes, ~520 materials & ~130 useFrame hooks!)
const _legGeo = new THREE.CapsuleGeometry(0.082, 0.54, 4, 6);
const _armGeo = new THREE.CapsuleGeometry(0.062, 0.44, 4, 6);
const _torsoGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.58, 7);
const _headGeo = new THREE.SphereGeometry(0.165, 8, 8);
const _hairGeo = new THREE.SphereGeometry(0.175, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);

const _matShirt = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.65 });
const _matPants = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.72 });
const _matSkin = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.58 });
const _matHair = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.68 });

const SHIRTS_OFFICE = ['#0B1F3A', '#1E3A5F', '#334155', '#F8FAFC', '#0284C7', '#0F766E'];
const SHIRTS_CASUAL = ['#DC2626', '#2563EB', '#059669', '#D97706', '#7C3AED', '#DB2777', '#0EA5E9', '#E2E8F0'];
const PANTS = ['#0F172A', '#1E293B', '#334155', '#475569'];
const SKINS = ['#F1C27D', '#E0AC69', '#FFDBAC', '#C68642'];
const HAIRS = ['#18181B', '#27272A', '#3B2314', '#4A2C2A'];

// Reusable scratch objects (ZERO per-frame GC allocation!)
const _mat4 = new THREE.Matrix4();
const _partMat = new THREE.Matrix4();
const _rootMat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _euler = new THREE.Euler();
const _pPos = new THREE.Vector3();
const _pQuat = new THREE.Quaternion();
const _pScale = new THREE.Vector3(1, 1, 1);

export const CityPedestrians3D: React.FC = React.memo(() => {
  const pedestrians = useMemo<PedSpec[]>(() => {
    const list: PedSpec[] = [];
    let i = 0;
    const pick = <T,>(arr: T[], n: number) => arr[(i + n) % arr.length];

    const add = (
      x1: number, z1: number, x2: number, z2: number,
      mode: PedestrianMode,
      opts?: { speed?: number; office?: boolean; vest?: boolean; helmet?: boolean }
    ) => {
      const idx = i++;
      list.push({
        x1, z1, x2, z2,
        dist: Math.hypot(x2 - x1, z2 - z1),
        angle: Math.atan2(x2 - x1, z2 - z1),
        speed: opts?.speed ?? (1.6 + (idx % 4) * 0.35),
        phase: (idx * 0.173) % 1,
        shirt: opts?.vest ? '#EAB308' : opts?.office ? pick(SHIRTS_OFFICE, 0) : pick(SHIRTS_CASUAL, 1),
        pants: pick(PANTS, 2),
        skin: pick(SKINS, 3),
        hair: opts?.helmet ? '#F8FAFC' : pick(HAIRS, 1),
        mode,
        scale: 0.88 + (idx % 5) * 0.035
      });
    };

    // 1. Boulevard Sidewalk Strollers (Z = 88 north, Z = 107 south)
    for (let k = 0; k < 20; k++) {
      const z = k % 2 === 0 ? 87.5 + (k % 3) * 0.7 : 106.2 + (k % 3) * 0.7;
      const sx = -240 + k * 26;
      add(sx, z, sx + 54, z, 'walk', { office: k % 3 === 0 });
    }
    // 2. South Commercial & Shopping Avenue (Z = 158 & Z = 178)
    for (let k = 0; k < 14; k++) {
      const z = k % 2 === 0 ? 158.5 : 177.5;
      const sx = -210 + k * 34;
      add(sx, z, sx + 46, z, 'walk');
    }
    // 3. Crosswalk pedestrians on Z = 97
    for (const cx of [-130, -24, 96, 168]) {
      add(cx, 88, cx, 106, 'walk', { speed: 1.5 });
      add(cx + 0.8, 106, cx + 0.8, 88, 'walk', { speed: 1.4 });
    }
    // 4. HQ Grand Plaza, Reflecting Pools & Main Gate
    add(-90, 76, -90, 32, 'walk', { office: true });
    add(-82, 34, -82, 74, 'walk', { office: true });
    add(-86, 40, -64, 34, 'walk', { office: false });
    add(-110, 38, -90, 46, 'walk', { office: true });
    add(-94, 42, -94, 42, 'chat', { office: true });
    add(-92.8, 42.3, -92.8, 42.3, 'chat', { office: false });
    add(-78, 36, -78, 36, 'chat', { office: true });
    add(-76.8, 36.4, -76.8, 36.4, 'chat', { office: false });
    add(-104, 78, -104, 78, 'stand', { office: true });
    add(-94.2, 48, -94.2, 48, 'sit', { office: true });
    add(-77.8, 60, -77.8, 60, 'sit', { office: false });
    add(-138, 46, -118, 32, 'walk', { office: true });
    add(-138, 56, -116, 38, 'walk', { office: true });
    // 4b. Straight Horizontal Connector Avenue Sidewalks (Z = 50 ± 10.2)
    add(-36, 39.8, 36, 39.8, 'walk', { office: true, speed: 1.7 });
    add(34, 60.2, -34, 60.2, 'walk', { office: false, speed: 1.6 });
    add(-12, 60.2, 26, 60.2, 'walk', { vest: true, helmet: true, speed: 1.8 });
    // 5. Factory Workers in Hi-Vis Safety Vests & Hardhats
    add(94, 34, 94, 68, 'walk', { vest: true, helmet: true });
    add(95.5, 66, 95.5, 36, 'walk', { vest: true, helmet: true });
    add(74, 46, 198, 46, 'walk', { vest: true, helmet: true, speed: 1.9 });
    add(194, 44.5, 78, 44.5, 'walk', { vest: true, helmet: true, speed: 1.8 });
    add(118, 46, 162, 46, 'walk', { vest: true, helmet: true });
    add(116, 78, 116, 78, 'stand', { office: true });
    add(190, 58, 190, 58, 'chat', { vest: true });
    add(191.4, 58.3, 191.4, 58.3, 'chat', { vest: true });
    add(188, 54, 188, 54, 'sit', { vest: true });
    add(196, 54, 196, 54, 'sit', { vest: true });
    // 6. Central Corporate Park & HQ Rear Gardens
    add(-26, 2, -16, 2, 'walk');
    add(12, 2, 22, 2, 'walk');
    add(-4, -24, -4, -12, 'walk');
    add(-4, 16, -4, 28, 'walk');
    add(-22, -16, -8, -22, 'walk', { speed: 2.5 });
    add(8, 22, 20, 14, 'walk', { speed: 2.5 });
    add(-90, -50, -82, -50, 'chat', { office: true });
    add(-89, -49.5, -89, -49.5, 'chat', { office: false });
    add(-46, -64, -38, -64, 'walk', { office: true });
    add(-42, -62.5, -42, -62.5, 'sit', { office: false });
    add(-130, -34, -124, -46, 'walk', { office: false });
    add(-176, 128, -168, 128, 'chat', { office: false });
    add(234, 138, 244, 138, 'walk', { office: true });
    // 6c. North Urban District Sidewalks, Cafés, Crosswalks & Pocket Parks
    add(-142, -104.5, -108, -104.5, 'walk', { speed: 1.65 });
    add(-82, -104.5, -52, -104.5, 'walk', { office: true, speed: 1.75 });
    add(-18, -104.5, 4, -104.5, 'walk', { speed: 1.6 });
    add(30, -104.5, 86, -104.5, 'walk', { office: true, speed: 1.8 });
    add(92, -104.5, 116, -104.5, 'walk', { speed: 1.55 });
    add(142, -104.5, 174, -104.5, 'walk', { speed: 1.65 });
    add(196, -104.5, 228, -104.5, 'walk', { office: true, speed: 1.7 });
    add(-140, -137.5, -108, -137.5, 'walk', { speed: 1.5 });
    add(-80, -137.5, -24, -137.5, 'walk', { office: true, speed: 1.7 });
    add(32, -137.5, 96, -137.5, 'walk', { speed: 1.65 });
    add(144, -137.5, 224, -137.5, 'walk', { office: true, speed: 1.7 });
    add(-78, -154.5, -10, -154.5, 'walk', { office: true, speed: 1.65 });
    add(36, -154.5, 108, -154.5, 'walk', { speed: 1.6 });
    add(146, -154.5, 222, -154.5, 'walk', { office: true, speed: 1.6 });
    add(-46, -121, -46, -121, 'sit');
    add(-26, -121, -26, -121, 'chat', { office: true });
    add(-24.8, -120.7, -24.8, -120.7, 'chat');
    add(-44, -113, -28, -113, 'walk', { speed: 1.35 });
    add(173, -121, 183, -121, 'walk', { speed: 1.3 });
    add(178, -116, 178, -116, 'chat', { office: true });
    add(-114, -107.5, -114, -107.5, 'chat');
    add(58, -106.5, 58, -106.5, 'chat', { office: true });
    add(26, -102, 26, -90, 'walk', { speed: 1.55 });
    add(-86, -152, -86, -140, 'walk', { speed: 1.5 });
    // 7. AT Grand Mall, Shophouses, Bus Shelters, Bund, Hospital, University & Metro
    for (const mx of [-228, -214, -200, -188]) add(mx, 117, mx + 12, 117, 'walk');
    for (const rx of [-26, -4, 38, 62, 86, 110]) add(rx, 123, rx + 9, 123, 'walk');
    for (const bx of [-148, -26, 78, 198]) {
      add(bx - 1.2, 107.2, bx - 1.2, 107.2, 'stand', { office: true });
      add(bx + 1.0, 107.5, bx + 1.0, 107.5, 'stand');
    }
    for (const sx of [-136, -24, -2, 40, 64, 88, 112]) {
      add(sx - 2, 121.2, sx + 2, 124.8, 'walk', { speed: 1.3 });
      add(sx + 4.5, 122.4, sx + 4.5, 122.4, 'chat');
    }
    for (let k = 0; k < 8; k++) {
      const bx = -240 + k * 72;
      add(bx, -286, bx + 42, -286, 'walk', { office: k % 2 === 0, speed: 1.5 });
    }
    add(58, 191, 86, 191, 'walk', { office: true });
    add(74, 192, 74, 192, 'chat', { office: true });
    add(416, 48, 452, 82, 'walk', { speed: 1.7 });
    add(426, 74, 426, 74, 'chat');
    add(4, 322, 36, 322, 'walk', { office: true, speed: 1.9 });
    add(24, 323, 24, 323, 'stand', { office: true });
    add(-98, 124, -74, 124, 'walk');
    add(-86, 145, -86, 145, 'chat');

    return list;
  }, []);

  const lLegRef = useRef<THREE.InstancedMesh>(null);
  const rLegRef = useRef<THREE.InstancedMesh>(null);
  const torsoRef = useRef<THREE.InstancedMesh>(null);
  const lArmRef = useRef<THREE.InstancedMesh>(null);
  const rArmRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const hairRef = useRef<THREE.InstancedMesh>(null);
  const tickRef = useRef(0);

  // Set per-instance colors once (colorful office suits, casual outfits, hi-vis vests & hardhats!)
  useEffect(() => {
    const col = new THREE.Color();
    pedestrians.forEach((p, i) => {
      col.set(p.pants);
      lLegRef.current?.setColorAt(i, col);
      rLegRef.current?.setColorAt(i, col);
      col.set(p.shirt);
      torsoRef.current?.setColorAt(i, col);
      lArmRef.current?.setColorAt(i, col);
      rArmRef.current?.setColorAt(i, col);
      col.set(p.skin);
      headRef.current?.setColorAt(i, col);
      col.set(p.hair);
      hairRef.current?.setColorAt(i, col);
    });
    [lLegRef, rLegRef, torsoRef, lArmRef, rArmRef, headRef, hairRef].forEach((r) => {
      if (r.current?.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [pedestrians]);

  // Single ultra-fast batched update loop with camera-distance LOD throttling!
  useFrame(({ clock, camera }) => {
    if (document.hidden) return;
    if (!torsoRef.current || !lLegRef.current || !rLegRef.current || !lArmRef.current || !rArmRef.current || !headRef.current || !hairRef.current) {
      return;
    }

    const tick = tickRef.current++;
    const t = clock.elapsedTime;
    const camX = camera.position.x;
    const camZ = camera.position.z;
    const firstFrame = tick === 0;
    let dirty = false;

    const setPart = (
      mesh: THREE.InstancedMesh,
      i: number,
      lx: number,
      ly: number,
      lz: number,
      rx = 0,
      ry = 0
    ) => {
      _pPos.set(lx, ly, lz);
      _euler.set(rx, ry, 0);
      _pQuat.setFromEuler(_euler);
      _partMat.compose(_pPos, _pQuat, _pScale);
      _mat4.multiplyMatrices(_rootMat, _partMat);
      mesh.setMatrixAt(i, _mat4);
    };

    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i];
      const isWalk = p.mode === 'walk' && p.dist > 0.5;
      // Static seated/standing/chatting people only need initial matrix + slow subtle updates when near!
      if (!firstFrame && !isWalk && (tick + i) % 8 !== 0) continue;

      let px = p.x1;
      let pz = p.z1;
      let rotY = isWalk ? p.angle : p.phase * Math.PI * 2;
      let swing = 0;

      if (isWalk) {
        const cycle = ((t * p.speed) / p.dist + p.phase) % 2;
        const fwd = cycle <= 1;
        const u = fwd ? cycle : 2 - cycle;
        px = p.x1 + (p.x2 - p.x1) * u;
        pz = p.z1 + (p.z2 - p.z1) * u;
        rotY = fwd ? p.angle : p.angle + Math.PI;

        // Distance LOD: skip matrix recompute on far pedestrians (> 300m) except every 4th frame!
        if (!firstFrame) {
          const dx = px - camX;
          const dz = pz - camZ;
          const d2 = dx * dx + dz * dz;
          if (d2 > 90000 && (tick + i) % 5 !== 0) continue;
          if (d2 > 22500 && (tick + i) % 2 !== 0) continue;
        }
        swing = Math.sin(t * (3.6 + p.speed * 1.4) + p.phase * 10) * 0.42;
      } else if (!firstFrame) {
        const dx = px - camX;
        const dz = pz - camZ;
        if (dx * dx + dz * dz > 22500) continue;
      }

      const isSit = p.mode === 'sit';
      _pos.set(px, isSit ? -0.18 : 0.08, pz);
      _euler.set(0, rotY, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.set(p.scale, p.scale, p.scale);
      _rootMat.compose(_pos, _quat, _scaleVec);

      const legRxL = isSit ? Math.PI / 2 : swing;
      const legRxR = isSit ? Math.PI / 2 : -swing;
      const armRxR = p.mode === 'chat' ? -0.5 + Math.sin(t * 2.8 + p.phase * 5) * 0.25 : swing * 0.8;
      const headRy =
        p.mode === 'chat'
          ? Math.sin(t * 1.2 + p.phase * 6) * 0.25
          : p.mode === 'stand'
          ? Math.sin(t * 0.7 + p.phase * 8) * 0.4
          : 0;

      setPart(lLegRef.current, i, -0.1, isSit ? 0.46 : 0.42, isSit ? 0.2 : 0, legRxL);
      setPart(rLegRef.current, i, 0.1, isSit ? 0.46 : 0.42, isSit ? 0.2 : 0, legRxR);
      setPart(torsoRef.current, i, 0, 1.06, 0);
      setPart(lArmRef.current, i, -0.27, 1.06, 0, -swing * 0.8);
      setPart(rArmRef.current, i, 0.27, 1.06, 0, armRxR);
      setPart(headRef.current, i, 0, 1.54, 0, 0, headRy);
      setPart(hairRef.current, i, 0, 1.58, -0.01, 0, headRy);
      dirty = true;
    }

    if (dirty) {
      lLegRef.current.instanceMatrix.needsUpdate = true;
      rLegRef.current.instanceMatrix.needsUpdate = true;
      torsoRef.current.instanceMatrix.needsUpdate = true;
      lArmRef.current.instanceMatrix.needsUpdate = true;
      rArmRef.current.instanceMatrix.needsUpdate = true;
      headRef.current.instanceMatrix.needsUpdate = true;
      hairRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const count = pedestrians.length;
  return (
    <group name="city-pedestrians-instanced">
      <instancedMesh ref={lLegRef} args={[_legGeo, _matPants, count]} frustumCulled={false} />
      <instancedMesh ref={rLegRef} args={[_legGeo, _matPants, count]} frustumCulled={false} />
      <instancedMesh ref={torsoRef} args={[_torsoGeo, _matShirt, count]} frustumCulled={false} />
      <instancedMesh ref={lArmRef} args={[_armGeo, _matShirt, count]} frustumCulled={false} />
      <instancedMesh ref={rArmRef} args={[_armGeo, _matShirt, count]} frustumCulled={false} />
      <instancedMesh ref={headRef} args={[_headGeo, _matSkin, count]} frustumCulled={false} />
      <instancedMesh ref={hairRef} args={[_hairGeo, _matHair, count]} frustumCulled={false} />
    </group>
  );
});
