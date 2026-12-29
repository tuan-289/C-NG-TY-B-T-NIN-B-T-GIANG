import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CONNECTOR_ROAD_Z, TimeMode } from './campusLayout';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getBillboardTexture, getLightPoolTexture } from './proceduralTextures';

interface CityLightingAndTraffic3DProps {
  timeMode: TimeMode;
}

// === SYNCHRONIZED 14-SECOND CITY TRAFFIC CYCLE ===
// 0.0..5.8s : E-W GREEN  / N-S RED
// 5.8..7.0s : E-W YELLOW / N-S RED
// 7.0..12.8s: E-W RED    / N-S GREEN
// 12.8..14s : E-W RED    / N-S YELLOW
type SignalColor = 'green' | 'yellow' | 'red';

function getTrafficSignal(elapsed: number): { ew: SignalColor; ns: SignalColor } {
  const t = elapsed % 14;
  if (t < 5.8) return { ew: 'green', ns: 'red' };
  if (t < 7.0) return { ew: 'yellow', ns: 'red' };
  if (t < 12.8) return { ew: 'red', ns: 'green' };
  return { ew: 'red', ns: 'yellow' };
}

// 6 Signalized Major Intersections
const SIGNAL_INTERSECTIONS: Array<[number, number]> = [
  [-158, 97],
  [16, 97],
  [128, 97],
  [246, 97],
  [16, 168],
  [128, 168]
];

const ALL_JUNCTION_XS = [-260, -158, -96, 16, 128, 246, 322];
const ALL_JUNCTION_ZS = [97, 168, 248, -96, -146, -194, -270];

function nearJunction(x: number, z: number, pad = 13.5): boolean {
  for (const jx of ALL_JUNCTION_XS) {
    if (Math.abs(x - jx) < pad) {
      for (const jz of ALL_JUNCTION_ZS) {
        if (Math.abs(z - jz) < pad) return true;
      }
    }
  }
  return false;
}

// === SHARED LIGHTWEIGHT MATERIALS ===
const _poleDarkMat = new THREE.MeshStandardMaterial({ color: '#1A2230', metalness: 0.78, roughness: 0.28 });
const _poleSilverMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.82, roughness: 0.24 });
const _signalBoxMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.65, roughness: 0.35 });

interface LampPlacement {
  x: number;
  z: number;
  rotY: number; // Direction arm points toward roadway!
  height: number;
  armLen: number;
  poolSize: number;
  poolOffsetX: number;
  poolOffsetZ: number;
}

/**
 * 5 Distinct Architectural Streetlamp Systems + Overlapping Ground Light Pools + Volumetric Cones
 * Uses GPU InstancedMesh (~14 draw calls for 420+ streetlamps & road-glow decals — ZERO real-time pointLight lag!).
 * Smoothly ramps intensity from Day (0.0) -> Sunset (0.58) -> Night (1.0) in sync with existing timeMode!
 */
const CitywideInstancedLighting: React.FC<{ timeMode: TimeMode }> = ({ timeMode }) => {
  const glowFactor = useRef(timeMode === 'night' ? 1 : timeMode === 'sunset' ? 0.58 : 0);

  // Procedural soft Gaussian radial light-pool textures
  const warmPoolTex = useMemo(() => getLightPoolTexture('rgba(255,226,158,0.92)', 'rgba(255,196,96,0.42)'), []);
  const coolPoolTex = useMemo(() => getLightPoolTexture('rgba(218,242,255,0.92)', 'rgba(110,205,255,0.40)'), []);
  const cyanPoolTex = useMemo(() => getLightPoolTexture('rgba(165,243,252,0.85)', 'rgba(14,165,233,0.34)'), []);

  // Dynamic materials smoothly ramped inside useFrame
  const warmBulbMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#FFFBEB', emissive: '#FDE68A', emissiveIntensity: 0.1 }),
    []
  );
  const coolBulbMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#F0F9FF', emissive: '#BAE6FD', emissiveIntensity: 0.1 }),
    []
  );
  const cyanBulbMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ECFEFF', emissive: '#38BDF8', emissiveIntensity: 0.1 }),
    []
  );
  const warmPoolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: warmPoolTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }),
    [warmPoolTex]
  );
  const coolPoolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: coolPoolTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }),
    [coolPoolTex]
  );
  const cyanPoolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: cyanPoolTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }),
    [cyanPoolTex]
  );
  const coneMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FFEFC2',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      }),
    []
  );

  // Compute collision-free placements across ALL 5 lamp archetypes!
  const { highwayLamps, twinIntersections, cbdColumns, residentialWarm, parkBollards } = useMemo(() => {
    const highway: LampPlacement[] = [];
    const twins: Array<[number, number]> = [];
    const cbd: LampPlacement[] = [];
    const res: LampPlacement[] = [];
    const parks: Array<[number, number, number]> = []; // [x, z, poolSize]

    // 1. Type A — Tall Cantilevered Multi-Lane Boulevard Lamps (every 24m along E-W & N-S avenues!)
    for (const az of [97, 168, 248, -194, -270]) {
      const curbOff = az === 97 ? 9.8 : 8.8;
      for (let x = -300; x <= 350; x += 24) {
        if (nearJunction(x, az, 14.5)) continue;
        // Skip directly in front of HQ Gate (X=-86) & Factory Gate (X=136) on north side of Z=97
        const skipNorth = az === 97 && ((x > -114 && x < -58) || (x > 108 && x < 164));
        if (!skipNorth) {
          highway.push({
            x, z: az - curbOff, rotY: 0, height: 8.2, armLen: 2.6,
            poolSize: 25, poolOffsetX: 0, poolOffsetZ: 3.4
          });
        }
        highway.push({
          x, z: az + curbOff, rotY: Math.PI, height: 8.2, armLen: 2.6,
          poolSize: 25, poolOffsetX: 0, poolOffsetZ: -3.4
        });
      }
    }
    // N-S cross avenues
    const nsSpecs = [
      { x: -260, zMin: -280, zMax: 290 },
      { x: -158, zMin: -280, zMax: 290 },
      { x: 16, zMin: 108, zMax: 280 },
      { x: 128, zMin: 108, zMax: 280 },
      { x: 246, zMin: -194, zMax: 280 },
      { x: 322, zMin: -280, zMax: 290 }
    ];
    for (const ns of nsSpecs) {
      for (let z = ns.zMin; z <= ns.zMax; z += 26) {
        if (nearJunction(ns.x, z, 14.5)) continue;
        highway.push({
          x: ns.x - 8.2, z, rotY: Math.PI / 2, height: 7.8, armLen: 2.3,
          poolSize: 23, poolOffsetX: 2.8, poolOffsetZ: 0
        });
        highway.push({
          x: ns.x + 8.2, z, rotY: -Math.PI / 2, height: 7.8, armLen: 2.3,
          poolSize: 23, poolOffsetX: -2.8, poolOffsetZ: 0
        });
      }
    }

    // 2. Type B — Tall Double-Arm Intersection Flood Masts (4 corners of major intersections!)
    const majorHubs: Array<[number, number]> = [
      [-158, 97], [16, 97], [128, 97], [246, 97],
      [-158, 168], [16, 168], [128, 168], [246, 168],
      [-158, -194], [246, -194], [-158, 248], [16, 248]
    ];
    for (const [ix, iz] of majorHubs) {
      twins.push([ix - 11.2, iz - 11.2], [ix + 11.2, iz + 11.2]);
    }

    // 3. Type C — Sleek Modern White-LED Columns (Financial District, Bund Waterfront & Connector Avenue!)
    for (let x = -380; x <= 460; x += 30) {
      if (Math.abs(x + 158) < 15 || Math.abs(x - 246) < 15) continue;
      cbd.push({ x, z: -287, rotY: 0, height: 6.8, armLen: 0, poolSize: 22, poolOffsetX: 0, poolOffsetZ: 0 });
    }
    for (let x = -40; x <= 40; x += 16) {
      cbd.push({ x, z: CONNECTOR_ROAD_Z - 9.8, rotY: 0, height: 6.6, armLen: 0, poolSize: 20, poolOffsetX: 0, poolOffsetZ: 2.4 });
      cbd.push({ x, z: CONNECTOR_ROAD_Z + 9.8, rotY: Math.PI, height: 6.6, armLen: 0, poolSize: 20, poolOffsetX: 0, poolOffsetZ: -2.4 });
    }
    // East CBD & Pudong Approach
    for (const [cx, cz] of [
      [410, -230], [410, -140], [410, -50], [410, 40], [410, 140],
      [-370, -220], [-370, -120], [-370, 140], [-370, 220]
    ]) {
      cbd.push({ x: cx, z: cz, rotY: 0, height: 7.2, armLen: 0, poolSize: 24, poolOffsetX: 0, poolOffsetZ: 0 });
    }

    // 4. Type D — Warm Cozy Residential, Commercial, Hospital, University & Metro Street Lanterns
    for (let x = -238; x <= -178; x += 20) {
      res.push({ x, z: 184, rotY: 0, height: 5.4, armLen: 1.4, poolSize: 18, poolOffsetX: 0, poolOffsetZ: 1.6 });
      res.push({ x, z: 234, rotY: Math.PI, height: 5.4, armLen: 1.4, poolSize: 18, poolOffsetX: 0, poolOffsetZ: -1.6 });
    }
    // South Retail & Shophouse Walkways (Z = 120)
    for (let x = -140; x <= 196; x += 24) {
      if (x > -112 && x < -56) continue; // keep Civic Fountain open
      res.push({ x, z: 121, rotY: 0, height: 5.6, armLen: 1.4, poolSize: 19, poolOffsetX: 0, poolOffsetZ: 1.8 });
    }
    // Hospital, School, University & Central Metro Station Safety Lighting
    for (const [rx, rz] of [
      [52, 190], [72, 190], [92, 190], [116, 190], // Hospital front + emergency bay
      [158, 190], [182, 190], [204, 190], // School
      [395, 50], [435, 22], [435, 114], [472, 68], // University campus
      [-10, 322], [20, 322], [50, 322], // Central Metro Hub
      [-126, 220], [-84, 220], [-46, 220], [-12, 220] // South Apartments
    ]) {
      res.push({ x: rx, z: rz, rotY: 0, height: 6.0, armLen: 1.4, poolSize: 22, poolOffsetX: 0, poolOffsetZ: 0 });
    }

    // 5. Type E — Low Park Pathway Lanterns, Plaza Accents & Campus Garden Wash Pools
    for (const [px, pz, sz] of [
      // Central Corporate Reflecting Park ([-4, 2])
      [-24, -18, 14], [-4, -18, 14], [16, -18, 14],
      [-24, 22, 14], [-4, 22, 14], [16, 22, 14],
      [-20, 2, 14], [12, 2, 14],
      // HQ Forecourt, Reflecting Pools & Rear Cascade (obsolete rear parking hub lamps removed!)
      [-106, 46, 16], [-66, 46, 16], [-86, 62, 18], [-86, 36, 18],
      [-108, -54, 16], [-64, -54, 16], [-86, -42, 18], [-86, -72, 18],
      [-132, -44, 20], [-42, -68, 18],
      // Factory Gates & Rest Pavilion (obsolete north charging / PDI yard lamps removed!)
      [136, 72, 24], [192, 56, 18], [70, 58, 22],
      // Civic Fountain Opposite HQ, Mall Plaza, Opera & Stadium
      [-86, 134, 24], [-208, 118, 24], [182, 118, 22], [-415, -112, 28], [-425, 80, 28]
    ] as Array<[number, number, number]>) {
      parks.push([px, pz, sz]);
    }

    return { highwayLamps: highway, twinIntersections: twins, cbdColumns: cbd, residentialWarm: res, parkBollards: parks };
  }, []);

  // Instanced mesh refs
  const hPole = useRef<THREE.InstancedMesh>(null);
  const hArm = useRef<THREE.InstancedMesh>(null);
  const hHead = useRef<THREE.InstancedMesh>(null);
  const hPool = useRef<THREE.InstancedMesh>(null);
  const hCone = useRef<THREE.InstancedMesh>(null);

  const tPole = useRef<THREE.InstancedMesh>(null);
  const tBar = useRef<THREE.InstancedMesh>(null);
  const tHead = useRef<THREE.InstancedMesh>(null);
  const tPool = useRef<THREE.InstancedMesh>(null);

  const cPole = useRef<THREE.InstancedMesh>(null);
  const cGlow = useRef<THREE.InstancedMesh>(null);
  const cPool = useRef<THREE.InstancedMesh>(null);

  const rPole = useRef<THREE.InstancedMesh>(null);
  const rHead = useRef<THREE.InstancedMesh>(null);
  const rPool = useRef<THREE.InstancedMesh>(null);

  const pPost = useRef<THREE.InstancedMesh>(null);
  const pHead = useRef<THREE.InstancedMesh>(null);
  const pPool = useRef<THREE.InstancedMesh>(null);

  // Populate static instance matrices once!
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // Type A: Highway Boulevard Lamps
    highwayLamps.forEach((l, i) => {
      dummy.position.set(l.x, l.height / 2, l.z);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, l.height, 1);
      dummy.updateMatrix();
      hPole.current?.setMatrixAt(i, dummy.matrix);

      const dx = Math.sin(l.rotY) * (l.armLen * 0.5);
      const dz = Math.cos(l.rotY) * (l.armLen * 0.5);
      dummy.position.set(l.x + dx, l.height - 0.15, l.z + dz);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, l.armLen);
      dummy.updateMatrix();
      hArm.current?.setMatrixAt(i, dummy.matrix);

      const hx = l.x + Math.sin(l.rotY) * l.armLen;
      const hz = l.z + Math.cos(l.rotY) * l.armLen;
      dummy.position.set(hx, l.height - 0.3, hz);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hHead.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + l.poolOffsetX, 0.08, l.z + l.poolOffsetZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(l.poolSize, l.poolSize, 1);
      dummy.updateMatrix();
      hPool.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(hx, l.height * 0.5, hz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, l.height * 0.95, 1);
      dummy.updateMatrix();
      hCone.current?.setMatrixAt(i, dummy.matrix);
    });

    // Type B: Double-Arm Intersections
    twinIntersections.forEach(([x, z], i) => {
      dummy.position.set(x, 4.8, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tPole.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 9.4, z);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tBar.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 9.15, z);
      dummy.rotation.set(0, Math.PI / 4, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tHead.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.09, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(30, 30, 1);
      dummy.updateMatrix();
      tPool.current?.setMatrixAt(i, dummy.matrix);
    });

    // Type C: CBD / Financial White-LED Columns
    cbdColumns.forEach((l, i) => {
      dummy.position.set(l.x, l.height / 2, l.z);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, l.height, 1);
      dummy.updateMatrix();
      cPole.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x, l.height * 0.72, l.z);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cGlow.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + l.poolOffsetX, 0.085, l.z + l.poolOffsetZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(l.poolSize, l.poolSize, 1);
      dummy.updateMatrix();
      cPool.current?.setMatrixAt(i, dummy.matrix);
    });

    // Type D: Residential & Commercial Warm Lanterns
    residentialWarm.forEach((l, i) => {
      dummy.position.set(l.x, l.height / 2, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, l.height, 1);
      dummy.updateMatrix();
      rPole.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x, l.height + 0.15, l.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rHead.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + l.poolOffsetX, 0.085, l.z + l.poolOffsetZ);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(l.poolSize, l.poolSize, 1);
      dummy.updateMatrix();
      rPool.current?.setMatrixAt(i, dummy.matrix);
    });

    // Type E: Park & Plaza Lanterns + Ground Light Wash
    parkBollards.forEach(([x, z, sz], i) => {
      dummy.position.set(x, 0.75, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pPost.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.55, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pHead.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.095, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(sz, sz, 1);
      dummy.updateMatrix();
      pPool.current?.setMatrixAt(i, dummy.matrix);
    });

    [hPole, hArm, hHead, hPool, hCone, tPole, tBar, tHead, tPool, cPole, cGlow, cPool, rPole, rHead, rPool, pPost, pHead, pPool].forEach((ref) => {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [highwayLamps, twinIntersections, cbdColumns, residentialWarm, parkBollards]);

  // Smooth Day / Sunset / Night Illumination Ramp (ZERO React re-renders!)
  useFrame((_, delta) => {
    const target = timeMode === 'night' ? 1.0 : timeMode === 'sunset' ? 0.56 : 0.0;
    const f = THREE.MathUtils.lerp(glowFactor.current, target, Math.min(1, delta * 2.4));
    glowFactor.current = Math.abs(f - target) < 0.002 ? target : f;

    warmBulbMat.emissiveIntensity = 0.06 + f * 3.5;
    coolBulbMat.emissiveIntensity = 0.06 + f * 3.6;
    cyanBulbMat.emissiveIntensity = 0.12 + f * 3.2;
    warmPoolMat.opacity = f * 0.54;
    coolPoolMat.opacity = f * 0.50;
    cyanPoolMat.opacity = f * 0.44;
    coneMat.opacity = f * 0.068;
  });

  return (
    <group name="citywide-instanced-streetlights-and-road-glow">
      {/* Type A: Highway Boulevard Cantilevered Lamps */}
      <instancedMesh ref={hPole} args={[undefined, undefined, highwayLamps.length]} material={_poleDarkMat}>
        <cylinderGeometry args={[0.10, 0.16, 1, 6]} />
      </instancedMesh>
      <instancedMesh ref={hArm} args={[undefined, undefined, highwayLamps.length]} material={_poleSilverMat}>
        <boxGeometry args={[0.14, 0.14, 1]} />
      </instancedMesh>
      <instancedMesh ref={hHead} args={[undefined, undefined, highwayLamps.length]} material={warmBulbMat}>
        <boxGeometry args={[0.52, 0.22, 0.95]} />
      </instancedMesh>
      <instancedMesh ref={hPool} args={[undefined, undefined, highwayLamps.length]} material={warmPoolMat} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={hCone} args={[undefined, undefined, highwayLamps.length]} material={coneMat} renderOrder={3}>
        <coneGeometry args={[3.4, 1, 8, 1, true]} />
      </instancedMesh>

      {/* Type B: Double-Arm Major Intersection Masts */}
      <instancedMesh ref={tPole} args={[undefined, undefined, twinIntersections.length]} material={_poleDarkMat}>
        <cylinderGeometry args={[0.14, 0.22, 9.6, 6]} />
      </instancedMesh>
      <instancedMesh ref={tBar} args={[undefined, undefined, twinIntersections.length]} material={_poleSilverMat}>
        <boxGeometry args={[4.4, 0.18, 0.18]} />
      </instancedMesh>
      <instancedMesh ref={tHead} args={[undefined, undefined, twinIntersections.length]} material={coolBulbMat}>
        <boxGeometry args={[4.2, 0.24, 0.52]} />
      </instancedMesh>
      <instancedMesh ref={tPool} args={[undefined, undefined, twinIntersections.length]} material={coolPoolMat} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      {/* Type C: Financial / CBD & Bund Modern LED Columns */}
      <instancedMesh ref={cPole} args={[undefined, undefined, cbdColumns.length]} material={_poleDarkMat}>
        <boxGeometry args={[0.26, 1, 0.26]} />
      </instancedMesh>
      <instancedMesh ref={cGlow} args={[undefined, undefined, cbdColumns.length]} material={cyanBulbMat}>
        <boxGeometry args={[0.32, 2.2, 0.32]} />
      </instancedMesh>
      <instancedMesh ref={cPool} args={[undefined, undefined, cbdColumns.length]} material={coolPoolMat} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      {/* Type D: Warm Residential, Retail, Hospital & University Lanterns */}
      <instancedMesh ref={rPole} args={[undefined, undefined, residentialWarm.length]} material={_poleDarkMat}>
        <cylinderGeometry args={[0.09, 0.13, 1, 6]} />
      </instancedMesh>
      <instancedMesh ref={rHead} args={[undefined, undefined, residentialWarm.length]} material={warmBulbMat}>
        <sphereGeometry args={[0.42, 8, 8]} />
      </instancedMesh>
      <instancedMesh ref={rPool} args={[undefined, undefined, residentialWarm.length]} material={warmPoolMat} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      {/* Type E: Park & Plaza Lantern Bollards + Ground Pools */}
      <instancedMesh ref={pPost} args={[undefined, undefined, parkBollards.length]} material={_poleDarkMat}>
        <cylinderGeometry args={[0.10, 0.14, 1.5, 6]} />
      </instancedMesh>
      <instancedMesh ref={pHead} args={[undefined, undefined, parkBollards.length]} material={warmBulbMat}>
        <cylinderGeometry args={[0.16, 0.14, 0.42, 8]} />
      </instancedMesh>
      <instancedMesh ref={pPool} args={[undefined, undefined, parkBollards.length]} material={cyanPoolMat} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  );
};

/**
 * Synchronized 4-Way Overhead Traffic Signals + Pedestrian Walk Beacons at 6 Major Intersections!
 * Cycles realistically every 14s (E-W Green -> Yellow -> N-S Green -> Yellow) — ZERO random flicker!
 */
const SynchronizedTrafficSignals: React.FC = () => {
  const ewRedMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#330808' }), []);
  const ewYelMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#332808' }), []);
  const ewGrnMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#083318' }), []);
  const nsRedMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#330808' }), []);
  const nsYelMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#332808' }), []);
  const nsGrnMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#083318' }), []);

  useEffect(() => {
    return () => {
      ewRedMat.dispose();
      ewYelMat.dispose();
      ewGrnMat.dispose();
      nsRedMat.dispose();
      nsYelMat.dispose();
      nsGrnMat.dispose();
    };
  }, [ewRedMat, ewYelMat, ewGrnMat, nsRedMat, nsYelMat, nsGrnMat]);

  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const boxRef = useRef<THREE.InstancedMesh>(null);
  const pedBoxRef = useRef<THREE.InstancedMesh>(null);
  const ewRedRef = useRef<THREE.InstancedMesh>(null);
  const ewYelRef = useRef<THREE.InstancedMesh>(null);
  const ewGrnRef = useRef<THREE.InstancedMesh>(null);
  const nsRedRef = useRef<THREE.InstancedMesh>(null);
  const nsYelRef = useRef<THREE.InstancedMesh>(null);
  const nsGrnRef = useRef<THREE.InstancedMesh>(null);

  const gantryCount = SIGNAL_INTERSECTIONS.length * 4;
  const ewCount = SIGNAL_INTERSECTIONS.length * 2;
  const nsCount = SIGNAL_INTERSECTIONS.length * 2;

  useEffect(() => {
    const parent = new THREE.Object3D();
    const child = new THREE.Object3D();
    const worldMat = new THREE.Matrix4();

    const setLocal = (
      mesh: THREE.InstancedMesh | null,
      idx: number,
      lx: number,
      ly: number,
      lz: number,
      rx = 0,
      ry = 0,
      rz = 0
    ) => {
      if (!mesh) return;
      child.position.set(lx, ly, lz);
      child.rotation.set(rx, ry, rz);
      child.scale.set(1, 1, 1);
      child.updateMatrix();
      worldMat.multiplyMatrices(parent.matrix, child.matrix);
      mesh.setMatrixAt(idx, worldMat);
    };

    let gIdx = 0;
    let ewIdx = 0;
    let nsIdx = 0;

    SIGNAL_INTERSECTIONS.forEach(([ix, iz]) => {
      // 2 E-W gantries
      [
        [-10.2, -10.2, Math.PI / 2],
        [10.2, 10.2, -Math.PI / 2]
      ].forEach(([ox, oz, ry]) => {
        parent.position.set(ix + ox, 0, iz + oz);
        parent.rotation.set(0, ry, 0);
        parent.updateMatrix();

        setLocal(poleRef.current, gIdx, 0, 3.6, 0);
        setLocal(armRef.current, gIdx, 0, 6.8, 2.2);
        setLocal(boxRef.current, gIdx, 0, 6.4, 3.8);
        setLocal(pedBoxRef.current, ewIdx, 0, 2.8, 0.25);

        setLocal(ewRedRef.current, ewIdx, 0.28, 6.9, 3.8, 0, Math.PI / 2, 0);
        setLocal(ewYelRef.current, ewIdx, 0.28, 6.4, 3.8, 0, Math.PI / 2, 0);
        setLocal(ewGrnRef.current, ewIdx, 0.28, 5.9, 3.8, 0, Math.PI / 2, 0);
        gIdx++;
        ewIdx++;
      });

      // 2 N-S gantries
      [
        [10.2, -10.2, 0],
        [-10.2, 10.2, Math.PI]
      ].forEach(([ox, oz, ry]) => {
        parent.position.set(ix + ox, 0, iz + oz);
        parent.rotation.set(0, ry, 0);
        parent.updateMatrix();

        setLocal(poleRef.current, gIdx, 0, 3.6, 0);
        setLocal(armRef.current, gIdx, 0, 6.8, 2.2);
        setLocal(boxRef.current, gIdx, 0, 6.4, 3.8);

        setLocal(nsRedRef.current, nsIdx, 0.28, 6.9, 3.8, 0, Math.PI / 2, 0);
        setLocal(nsYelRef.current, nsIdx, 0.28, 6.4, 3.8, 0, Math.PI / 2, 0);
        setLocal(nsGrnRef.current, nsIdx, 0.28, 5.9, 3.8, 0, Math.PI / 2, 0);
        gIdx++;
        nsIdx++;
      });
    });

    [poleRef, armRef, boxRef, pedBoxRef, ewRedRef, ewYelRef, ewGrnRef, nsRedRef, nsYelRef, nsGrnRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, []);

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const sig = getTrafficSignal(clock.elapsedTime);
    ewRedMat.color.set(sig.ew === 'red' ? '#FF2E2E' : '#2A0A0A');
    ewYelMat.color.set(sig.ew === 'yellow' ? '#FACC15' : '#2A2208');
    ewGrnMat.color.set(sig.ew === 'green' ? '#22C55E' : '#082A14');

    nsRedMat.color.set(sig.ns === 'red' ? '#FF2E2E' : '#2A0A0A');
    nsYelMat.color.set(sig.ns === 'yellow' ? '#FACC15' : '#2A2208');
    nsGrnMat.color.set(sig.ns === 'green' ? '#22C55E' : '#082A14');
  });

  return (
    <group name="synchronized-city-traffic-signals-instanced">
      <instancedMesh ref={poleRef} args={[undefined, undefined, gantryCount]} material={_poleDarkMat}>
        <cylinderGeometry args={[0.12, 0.16, 7.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, gantryCount]} material={_poleDarkMat}>
        <boxGeometry args={[0.16, 0.16, 4.4]} />
      </instancedMesh>
      <instancedMesh ref={boxRef} args={[undefined, undefined, gantryCount]} material={_signalBoxMat}>
        <boxGeometry args={[0.52, 1.85, 0.62]} />
      </instancedMesh>
      <instancedMesh ref={pedBoxRef} args={[undefined, undefined, ewCount]} material={_signalBoxMat}>
        <boxGeometry args={[0.35, 0.72, 0.26]} />
      </instancedMesh>
      <instancedMesh ref={ewRedRef} args={[undefined, undefined, ewCount]} material={ewRedMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
      <instancedMesh ref={ewYelRef} args={[undefined, undefined, ewCount]} material={ewYelMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
      <instancedMesh ref={ewGrnRef} args={[undefined, undefined, ewCount]} material={ewGrnMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
      <instancedMesh ref={nsRedRef} args={[undefined, undefined, nsCount]} material={nsRedMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
      <instancedMesh ref={nsYelRef} args={[undefined, undefined, nsCount]} material={nsYelMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
      <instancedMesh ref={nsGrnRef} args={[undefined, undefined, nsCount]} material={nsGrnMat}>
        <circleGeometry args={[0.19, 10]} />
      </instancedMesh>
    </group>
  );
};

interface SmartVehicleSpec {
  id: string;
  axis: 'x' | 'z';
  laneCoord: number; // Z for 'x' axis, X for 'z' axis
  dir: 1 | -1;
  startPos: number;
  min: number;
  max: number;
  speed: number;
  color: string;
  variant: ProceduralCarVariant | 'bus' | 'van';
  stopPoints: number[]; // Intersection coordinates where this lane must stop on RED!
}

/**
 * Bustling Smart Traffic Fleet (28 vehicles) obeying REAL Red/Yellow/Green traffic signals,
 * maintaining safe headway behind vehicles in the same lane (ZERO clipping!), and projecting
 * bright headlight & brake-light glow onto the night asphalt!
 */
const BustlingSmartTraffic: React.FC<{ timeMode: TimeMode }> = ({ timeMode }) => {
  const night = timeMode === 'night';
  const dusk = timeMode !== 'day';

  const headPoolTex = useMemo(() => getLightPoolTexture('rgba(255,252,230,0.92)', 'rgba(255,236,175,0.40)'), []);
  const tailPoolTex = useMemo(() => getLightPoolTexture('rgba(255,60,60,0.90)', 'rgba(220,38,38,0.35)'), []);

  const vehicles = useMemo<SmartVehicleSpec[]>(() => {
    const ewStops97 = [-158, 16, 128, 246];
    const ewStops168 = [16, 128];
    const nsStops97 = [97];
    const nsStopsBoth = [97, 168];

    return [
      // Boulevard Z = 97 Eastbound (+1, lane Z = 93.2) — 5 vehicles
      { id: 'v1', axis: 'x', laneCoord: 93.2, dir: 1, startPos: -275, min: -305, max: 345, speed: 14.2, color: '#00C8FF', variant: 'sedan', stopPoints: ewStops97 },
      { id: 'v2', axis: 'x', laneCoord: 93.2, dir: 1, startPos: -195, min: -305, max: 345, speed: 13.6, color: '#FACC15', variant: 'taxi', stopPoints: ewStops97 },
      { id: 'v3', axis: 'x', laneCoord: 93.2, dir: 1, startPos: -70, min: -305, max: 345, speed: 12.2, color: '#0284C7', variant: 'bus', stopPoints: ewStops97 },
      { id: 'v4', axis: 'x', laneCoord: 93.2, dir: 1, startPos: 65, min: -305, max: 345, speed: 14.5, color: '#DC2626', variant: 'coupe', stopPoints: ewStops97 },
      { id: 'v5', axis: 'x', laneCoord: 93.2, dir: 1, startPos: 195, min: -305, max: 345, speed: 13.8, color: '#F8FAFC', variant: 'suv', stopPoints: ewStops97 },

      // Boulevard Z = 97 Westbound (-1, lane Z = 100.8) — 5 vehicles
      { id: 'v6', axis: 'x', laneCoord: 100.8, dir: -1, startPos: 310, min: -305, max: 345, speed: 13.9, color: '#FACC15', variant: 'taxi', stopPoints: ewStops97 },
      { id: 'v7', axis: 'x', laneCoord: 100.8, dir: -1, startPos: 175, min: -305, max: 345, speed: 12.4, color: '#0F766E', variant: 'bus', stopPoints: ewStops97 },
      { id: 'v8', axis: 'x', laneCoord: 100.8, dir: -1, startPos: 58, min: -305, max: 345, speed: 14.4, color: '#1E293B', variant: 'sedan', stopPoints: ewStops97 },
      { id: 'v9', axis: 'x', laneCoord: 100.8, dir: -1, startPos: -42, min: -305, max: 345, speed: 13.5, color: '#D4AF37', variant: 'suv', stopPoints: ewStops97 },
      { id: 'v10', axis: 'x', laneCoord: 100.8, dir: -1, startPos: -210, min: -305, max: 345, speed: 13.0, color: '#E2E8F0', variant: 'van', stopPoints: ewStops97 },

      // South Commercial Avenue Z = 168 (Eastbound 164.6 & Westbound 171.4) — 6 vehicles
      { id: 'v11', axis: 'x', laneCoord: 164.6, dir: 1, startPos: -240, min: -300, max: 340, speed: 13.2, color: '#38BDF8', variant: 'sedan', stopPoints: ewStops168 },
      { id: 'v12', axis: 'x', laneCoord: 164.6, dir: 1, startPos: -30, min: -300, max: 340, speed: 12.8, color: '#FACC15', variant: 'taxi', stopPoints: ewStops168 },
      { id: 'v13', axis: 'x', laneCoord: 164.6, dir: 1, startPos: 190, min: -300, max: 340, speed: 11.8, color: '#1D4ED8', variant: 'bus', stopPoints: ewStops168 },
      { id: 'v14', axis: 'x', laneCoord: 171.4, dir: -1, startPos: 260, min: -300, max: 340, speed: 13.4, color: '#F8FAFC', variant: 'mpv', stopPoints: ewStops168 },
      { id: 'v15', axis: 'x', laneCoord: 171.4, dir: -1, startPos: 72, min: -300, max: 340, speed: 13.0, color: '#DC2626', variant: 'coupe', stopPoints: ewStops168 },
      { id: 'v16', axis: 'x', laneCoord: 171.4, dir: -1, startPos: -120, min: -300, max: 340, speed: 12.6, color: '#94A3B8', variant: 'pickup', stopPoints: ewStops168 },

      // Residential Avenue Z = 248 & North Financial Z = -194 — 4 vehicles
      { id: 'v17', axis: 'x', laneCoord: 244.6, dir: 1, startPos: -160, min: -290, max: 330, speed: 12.5, color: '#FACC15', variant: 'taxi', stopPoints: [] },
      { id: 'v18', axis: 'x', laneCoord: 251.4, dir: -1, startPos: 140, min: -290, max: 330, speed: 12.0, color: '#0F766E', variant: 'suv', stopPoints: [] },
      { id: 'v19', axis: 'x', laneCoord: -190.5, dir: 1, startPos: -180, min: -290, max: 330, speed: 14.0, color: '#00C8FF', variant: 'sedan', stopPoints: [] },
      { id: 'v20', axis: 'x', laneCoord: -197.5, dir: -1, startPos: 160, min: -290, max: 330, speed: 13.5, color: '#CBD5E1', variant: 'van', stopPoints: [] },

      // North-South Signalized Cross Avenues (stopping cleanly on N-S RED!) — 8 vehicles
      { id: 'v21', axis: 'z', laneCoord: -154.6, dir: 1, startPos: -140, min: -260, max: 265, speed: 13.0, color: '#E2E8F0', variant: 'sedan', stopPoints: nsStops97 },
      { id: 'v22', axis: 'z', laneCoord: -154.6, dir: 1, startPos: 30, min: -260, max: 265, speed: 12.6, color: '#FACC15', variant: 'taxi', stopPoints: nsStops97 },
      { id: 'v23', axis: 'z', laneCoord: -161.4, dir: -1, startPos: 195, min: -260, max: 265, speed: 13.2, color: '#0284C7', variant: 'suv', stopPoints: nsStops97 },
      { id: 'v24', axis: 'z', laneCoord: 19.4, dir: 1, startPos: 120, min: 92, max: 270, speed: 12.2, color: '#DC2626', variant: 'coupe', stopPoints: nsStopsBoth },
      { id: 'v25', axis: 'z', laneCoord: 12.6, dir: -1, startPos: 235, min: 92, max: 270, speed: 12.4, color: '#FACC15', variant: 'taxi', stopPoints: nsStopsBoth },
      { id: 'v26', axis: 'z', laneCoord: 131.4, dir: 1, startPos: 118, min: 92, max: 270, speed: 12.0, color: '#F8FAFC', variant: 'mpv', stopPoints: nsStopsBoth },
      { id: 'v27', axis: 'z', laneCoord: 249.4, dir: 1, startPos: 12, min: -18, max: 265, speed: 12.8, color: '#0F766E', variant: 'van', stopPoints: nsStops97 },
      { id: 'v28', axis: 'z', laneCoord: 242.6, dir: -1, startPos: 188, min: -18, max: 265, speed: 12.5, color: '#1E293B', variant: 'pickup', stopPoints: nsStops97 }
    ];
  }, []);

  // Mutable simulation state stored in refs for ZERO per-frame React allocations!
  const positions = useRef<number[]>(vehicles.map((v) => v.startPos));
  const speeds = useRef<number[]>(vehicles.map((v) => v.speed));
  const meshRefs = useRef<Array<THREE.Group | null>>([]);
  const brakeRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const sig = getTrafficSignal(clock.elapsedTime);

    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const pos = positions.current[i];
      let shouldStop = false;

      // 1. Check Red / Yellow traffic signal right before stop line (11..19m ahead of junction center)
      const axisSig = v.axis === 'x' ? sig.ew : sig.ns;
      if (axisSig !== 'green') {
        for (const sp of v.stopPoints) {
          const stopLine = sp - v.dir * 13.5;
          const distToStop = (stopLine - pos) * v.dir;
          if (distToStop >= 0 && distToStop <= 9.5) {
            shouldStop = true;
            break;
          }
        }
      }

      // 2. Check safe headway behind any lead vehicle on the EXACT same lane!
      if (!shouldStop) {
        for (let j = 0; j < vehicles.length; j++) {
          if (i === j) continue;
          const o = vehicles[j];
          if (o.axis === v.axis && o.dir === v.dir && Math.abs(o.laneCoord - v.laneCoord) < 0.8) {
            const gap = (positions.current[j] - pos) * v.dir;
            if (gap > 0 && gap < 14.5) {
              shouldStop = true;
              break;
            }
          }
        }
      }

      const targetSpeed = shouldStop ? 0 : v.speed;
      speeds.current[i] = THREE.MathUtils.lerp(speeds.current[i], targetSpeed, Math.min(1, dt * (shouldStop ? 7.5 : 3.2)));
      let nextPos = pos + v.dir * speeds.current[i] * dt;
      if (v.dir === 1 && nextPos > v.max) nextPos = v.min;
      if (v.dir === -1 && nextPos < v.min) nextPos = v.max;
      positions.current[i] = nextPos;

      const g = meshRefs.current[i];
      if (g) {
        if (v.axis === 'x') g.position.set(nextPos, 0.08, v.laneCoord);
        else g.position.set(v.laneCoord, 0.08, nextPos);
      }
      const br = brakeRefs.current[i];
      if (br) {
        const mat = br.material as THREE.MeshBasicMaterial;
        mat.opacity = dusk ? (shouldStop ? 0.85 : 0.42) : shouldStop ? 0.35 : 0.0;
      }
    }
  });

  return (
    <group name="bustling-smart-city-traffic">
      {vehicles.map((v, idx) => {
        const rotY = v.axis === 'x' ? (v.dir === 1 ? Math.PI / 2 : -Math.PI / 2) : v.dir === 1 ? 0 : Math.PI;
        const isBus = v.variant === 'bus';
        const isVan = v.variant === 'van';
        return (
          <group
            key={v.id}
            ref={(el) => { meshRefs.current[idx] = el; }}
            position={v.axis === 'x' ? [v.startPos, 0.08, v.laneCoord] : [v.laneCoord, 0.08, v.startPos]}
            rotation={[0, rotY, 0]}
          >
            {isBus || isVan ? (
              <group>
                <mesh position={[0, isBus ? 1.45 : 1.15, 0]}>
                  <boxGeometry args={[isBus ? 2.5 : 2.15, isBus ? 2.45 : 1.9, isBus ? 9.4 : 5.4]} />
                  <meshStandardMaterial color={v.color} roughness={0.38} metalness={0.3} />
                </mesh>
                <mesh position={[0, isBus ? 1.8 : 1.45, 0]}>
                  <boxGeometry args={[isBus ? 2.54 : 2.2, isBus ? 0.92 : 0.72, isBus ? 8.4 : 4.4]} />
                  <meshStandardMaterial color="#0A1424" emissive={dusk ? '#FEF08A' : '#000000'} emissiveIntensity={dusk ? 0.65 : 0} />
                </mesh>
              </group>
            ) : (
              <CarModel3D color={v.color} variant={v.variant as ProceduralCarVariant} detail="low" scale={0.96} headlightsOn={dusk} />
            )}

            {/* Projected Night Headlight Beam Pool on Asphalt */}
            {dusk && (
              <mesh position={[0, 0.06, isBus ? 8.6 : 5.8]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
                <planeGeometry args={[5.8, 9.5]} />
                <meshBasicMaterial map={headPoolTex} transparent opacity={night ? 0.56 : 0.28} depthWrite={false} blending={THREE.AdditiveBlending} />
              </mesh>
            )}
            {/* Projected Taillight / Brake-Light Pool on Asphalt (brightens when stopped at RED!) */}
            <mesh
              ref={(el) => { brakeRefs.current[idx] = el; }}
              position={[0, 0.06, isBus ? -6.2 : -3.8]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={3}
            >
              <planeGeometry args={[4.4, 5.2]} />
              <meshBasicMaterial map={tailPoolTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/**
 * Luminous Storefront Windows, Commercial LED Billboards & Public Building Entrance Glow
 * along Retail Row (Z = 134), Mall, Hotel, Hospital & Metro Station!
 */
const CommercialStorefrontLighting: React.FC<{ timeMode: TimeMode }> = ({ timeMode }) => {
  const night = timeMode === 'night';
  const dusk = timeMode !== 'day';

  const signs = useMemo(
    () => [
      getBillboardTexture('AT LUXURY PLAZA', 'CAFE · FASHION · EV LOUNGE', '#0C1A33', '#1E3A8A', '#FDE68A'),
      getBillboardTexture('SKYLINE TECH HUB', 'SMART CITY · 5G · AI', '#091B2C', '#0E7490', '#38BDF8'),
      getBillboardTexture('BUND COFFEE', 'OPEN 24/7 · ESPRESSO BAR', '#271308', '#7C2D12', '#FDBA74')
    ],
    []
  );

  return (
    <group name="commercial-storefront-night-lighting">
      {/* Glowing Ground-Floor Shopfront Windows along South Commercial Row (Z = 125.8) */}
      {[-136, -24, -2, 40, 64, 88, 112].map((sx, i) => (
        <group key={`sf-${sx}`} position={[sx, 0, 125.7]}>
          <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[14.5, 3.1]} />
            <meshStandardMaterial
              color={dusk ? '#FFF6DC' : '#BBD8F0'}
              emissive={dusk ? (i % 2 === 0 ? '#FFE2A8' : '#BAE6FD') : '#000000'}
              emissiveIntensity={night ? 1.15 : dusk ? 0.55 : 0}
              roughness={0.2}
            />
          </mesh>
          {/* Glowing Neon Fascia Sign */}
          <mesh position={[0, 4.1, -0.15]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[9.2, 1.9]} />
            <meshStandardMaterial
              map={signs[i % signs.length]}
              emissive="#FFFFFF"
              emissiveMap={signs[i % signs.length]}
              emissiveIntensity={night ? 1.35 : dusk ? 0.65 : 0.15}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const CityLightingAndTraffic3D: React.FC<CityLightingAndTraffic3DProps> = React.memo(({ timeMode }) => {
  return (
    <group name="city-lighting-and-traffic-master">
      <CitywideInstancedLighting timeMode={timeMode} />
      <SynchronizedTrafficSignals />
      <BustlingSmartTraffic timeMode={timeMode} />
      <CommercialStorefrontLighting timeMode={timeMode} />
    </group>
  );
});
