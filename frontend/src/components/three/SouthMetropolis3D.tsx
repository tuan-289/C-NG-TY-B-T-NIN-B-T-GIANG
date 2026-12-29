import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  getAsphaltTexture,
  getBillboardTexture,
  getBuildingFacadeTexture,
  getStonePavingTexture
} from './proceduralTextures';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';

interface SouthMetropolisProps {
  night: boolean;
}

interface BuildingSpec {
  key: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  base: string;
  glass: string;
  mullion: string;
  accent: string;
  cols: number;
  rows: number;
  crown?: boolean;
  spire?: boolean;
  awning?: string;
}

// === PLANNED SOUTH METROPOLIS BUILDINGS (ZERO collisions with roads or overview sightline!) ===
const SOUTH_BUILDINGS: BuildingSpec[] = [
  // --- Band 2 West Outer (X = -228..-122, Z = 152..192) — Residential & Commercial ---
  { key: 'sb-w1', x: -206, z: 168, w: 22, h: 36, d: 18, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 13, crown: true },
  { key: 'sb-w2', x: -146, z: 166, w: 20, h: 28, d: 16, base: '#0F2942', glass: '#93C5FD', mullion: '#082F49', accent: '#F59E0B', cols: 6, rows: 10, crown: true },
  { key: 'sb-w3', x: -128, z: 184, w: 16, h: 18, d: 14, base: '#334155', glass: '#FDE68A', mullion: '#1E293B', accent: '#FBBF24', cols: 5, rows: 6, awning: '#0EA5E9' },

  // --- Band 2 East Outer (X = 122..228, Z = 152..192) — 5-Star Hotel & Business Hub ---
  { key: 'sb-e1', x: 142, z: 168, w: 24, h: 42, d: 18, base: '#172554', glass: '#FDE68A', mullion: '#0B1730', accent: '#D4AF37', cols: 8, rows: 15, crown: true, spire: true },
  { key: 'sb-e2', x: 206, z: 166, w: 22, h: 34, d: 18, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 7, rows: 12, crown: true },
  { key: 'sb-e3', x: 206, z: 186, w: 20, h: 22, d: 12, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#F97316', cols: 6, rows: 8, awning: '#F59E0B' },

  // --- Band 3 Center-West (X = -68..-10, Z = 220..264) — Townhouse & Boutique Retail Row ---
  { key: 'sb-cw1', x: -58, z: 226, w: 14, h: 12, d: 12, base: '#475569', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 5, rows: 4, awning: '#0F766E' },
  { key: 'sb-cw2', x: -40, z: 226, w: 14, h: 15, d: 12, base: '#1E3A5F', glass: '#BAE6FD', mullion: '#0F172A', accent: '#22D3EE', cols: 5, rows: 5, awning: '#B91C1C' },
  { key: 'sb-cw3', x: -22, z: 226, w: 14, h: 11, d: 12, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#FBBF24', cols: 5, rows: 4, awning: '#0284C7' },
  { key: 'sb-cw4', x: -52, z: 254, w: 20, h: 24, d: 15, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 9, crown: true },
  { key: 'sb-cw5', x: -24, z: 254, w: 18, h: 19, d: 15, base: '#312E81', glass: '#C4B5FD', mullion: '#1E1B4B', accent: '#38BDF8', cols: 6, rows: 7, crown: true },

  // --- Band 3 Center-East (X = 10..68, Z = 220..264) — Luxury Apartments & Plaza ---
  { key: 'sb-ce1', x: 24, z: 228, w: 18, h: 28, d: 15, base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#22D3EE', cols: 6, rows: 10, crown: true },
  { key: 'sb-ce2', x: 50, z: 228, w: 20, h: 32, d: 16, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#D4AF37', cols: 7, rows: 12, crown: true },
  { key: 'sb-ce3', x: 26, z: 256, w: 18, h: 16, d: 13, base: '#3F3F46', glass: '#FDE68A', mullion: '#27272A', accent: '#F43F5E', cols: 6, rows: 6, awning: '#D4AF37' },
  { key: 'sb-ce4', x: 52, z: 256, w: 16, h: 22, d: 14, base: '#065F46', glass: '#6EE7B7', mullion: '#064E3B', accent: '#34D399', cols: 6, rows: 8, crown: true },

  // --- Band 3 West Outer (X = -228..-92, Z = 220..264) ---
  { key: 'sb-wo1', x: -206, z: 230, w: 22, h: 44, d: 18, base: '#172554', glass: '#93C5FD', mullion: '#0F172A', accent: '#38BDF8', cols: 7, rows: 16, crown: true, spire: true },
  { key: 'sb-wo2', x: -146, z: 228, w: 22, h: 34, d: 16, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#F59E0B', cols: 7, rows: 12, crown: true },
  { key: 'sb-wo3', x: -116, z: 248, w: 24, h: 26, d: 18, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#22D3EE', cols: 8, rows: 9, crown: true },
  { key: 'sb-wo4', x: -206, z: 258, w: 20, h: 22, d: 16, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#FBBF24', cols: 6, rows: 8 },

  // --- Band 3 East Outer (X = 92..228, Z = 220..264) ---
  { key: 'sb-eo1', x: 118, z: 228, w: 24, h: 30, d: 18, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 8, rows: 11, crown: true },
  { key: 'sb-eo2', x: 148, z: 256, w: 22, h: 24, d: 16, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 9, crown: true },
  { key: 'sb-eo3', x: 206, z: 234, w: 24, h: 46, d: 18, base: '#0F172A', glass: '#67E8F9', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 17, crown: true, spire: true },
  { key: 'sb-eo4', x: 206, z: 260, w: 20, h: 28, d: 16, base: '#1E3A5F', glass: '#FDE68A', mullion: '#0B1730', accent: '#D4AF37', cols: 7, rows: 10 },

  // --- Band 4 South Horizon Skyline Wall (Z = 304..326, dramatic depth!) ---
  { key: 'sb-h1', x: -204, z: 312, w: 24, h: 52, d: 18, base: '#0F172A', glass: '#38BDF8', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 18, crown: true, spire: true },
  { key: 'sb-h2', x: -152, z: 316, w: 24, h: 64, d: 18, base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#FBBF24', cols: 8, rows: 22, crown: true },
  { key: 'sb-h3', x: -102, z: 314, w: 22, h: 48, d: 18, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 7, rows: 17, crown: true },
  { key: 'sb-h4', x: -48, z: 318, w: 26, h: 72, d: 20, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 9, rows: 24, crown: true, spire: true },
  { key: 'sb-h5', x: 0, z: 322, w: 24, h: 58, d: 18, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 20, crown: true, spire: true },
  { key: 'sb-h6', x: 52, z: 318, w: 26, h: 68, d: 20, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 9, rows: 22, crown: true },
  { key: 'sb-h7', x: 106, z: 314, w: 22, h: 50, d: 18, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#F97316', cols: 7, rows: 17, crown: true },
  { key: 'sb-h8', x: 156, z: 316, w: 24, h: 62, d: 18, base: '#065F46', glass: '#6EE7B7', mullion: '#064E3B', accent: '#34D399', cols: 8, rows: 21, crown: true, spire: true },
  { key: 'sb-h9', x: 206, z: 312, w: 24, h: 54, d: 18, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 8, rows: 18, crown: true },

  // --- Far West & East Flank Skyline Depth (X = ±212, Z = -60..118) ---
  { key: 'sb-fw1', x: -208, z: -48, w: 22, h: 48, d: 18, base: '#1E293B', glass: '#38BDF8', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 16, crown: true },
  { key: 'sb-fw2', x: -210, z: 6, w: 20, h: 38, d: 18, base: '#0F2942', glass: '#93C5FD', mullion: '#082F49', accent: '#F59E0B', cols: 7, rows: 13, crown: true },
  { key: 'sb-fw3', x: -208, z: 54, w: 22, h: 44, d: 18, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 7, rows: 15, crown: true },
  { key: 'sb-fw4', x: -206, z: 108, w: 22, h: 32, d: 16, base: '#334155', glass: '#FDE68A', mullion: '#1E293B', accent: '#FBBF24', cols: 7, rows: 11, crown: true },
  { key: 'sb-fe1', x: 208, z: -44, w: 22, h: 52, d: 18, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 7, rows: 18, crown: true, spire: true },
  { key: 'sb-fe2', x: 210, z: 12, w: 20, h: 36, d: 18, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 7, rows: 13, crown: true },
  { key: 'sb-fe3', x: 208, z: 58, w: 22, h: 42, d: 18, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#F97316', cols: 7, rows: 15, crown: true },
  { key: 'sb-fe4', x: 206, z: 108, w: 22, h: 34, d: 16, base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#D4AF37', cols: 7, rows: 12, crown: true }
];

const SouthBuilding: React.FC<{ spec: BuildingSpec; night: boolean }> = React.memo(({ spec, night }) => {
  const tex = useMemo(
    () =>
      getBuildingFacadeTexture(
        spec.key,
        spec.base,
        spec.glass,
        spec.mullion,
        night,
        spec.cols,
        spec.rows
      ),
    [spec, night]
  );

  return (
    <group position={[spec.x, 0, spec.z]}>
      <mesh position={[0, spec.h / 2, 0]}>
        <boxGeometry args={[spec.w, spec.h, spec.d]} />
        <meshStandardMaterial
          map={tex}
          emissive={night ? '#FFFFFF' : '#000000'}
          emissiveMap={night ? tex : undefined}
          emissiveIntensity={night ? 0.65 : 0}
          roughness={0.34}
          metalness={0.32}
        />
      </mesh>
      {/* Roofline LED accent band */}
      <mesh position={[0, spec.h + 0.14, 0]}>
        <boxGeometry args={[spec.w + 0.36, 0.28, spec.d + 0.36]} />
        <meshStandardMaterial
          color={spec.accent}
          emissive={spec.accent}
          emissiveIntensity={night ? 2.4 : 0.45}
        />
      </mesh>
      {spec.crown && (
        <mesh position={[0, spec.h + 1.05, 0]}>
          <boxGeometry args={[spec.w * 0.68, 1.85, spec.d * 0.68]} />
          <meshStandardMaterial color={spec.mullion} metalness={0.72} roughness={0.28} />
        </mesh>
      )}
      {spec.spire && (
        <mesh position={[0, spec.h + 5.2, 0]}>
          <cylinderGeometry args={[0.1, 0.2, 6.8, 8]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive={night ? '#F43F5E' : '#000000'}
            emissiveIntensity={night ? 1.2 : 0}
            metalness={0.82}
            roughness={0.2}
          />
        </mesh>
      )}
      {spec.awning && (
        <mesh position={[0, 3.2, -spec.d / 2 - 0.9]}>
          <boxGeometry args={[spec.w * 0.9, 0.24, 1.8]} />
          <meshStandardMaterial
            color={spec.awning}
            emissive={spec.awning}
            emissiveIntensity={night ? 1.1 : 0.15}
          />
        </mesh>
      )}
    </group>
  );
});

// === DIVERSE MULTI-SPECIES INSTANCED TREE FOREST (only 6 draw calls for ~180 trees!) ===
const DiverseTreeForest: React.FC<{
  broadleaf: Array<[number, number, number]>;
  pines: Array<[number, number, number]>;
  accents: Array<[number, number, number]>;
}> = ({ broadleaf, pines, accents }) => {
  const bTrunk = useRef<THREE.InstancedMesh>(null);
  const bCrown = useRef<THREE.InstancedMesh>(null);
  const pTrunk = useRef<THREE.InstancedMesh>(null);
  const pCrown = useRef<THREE.InstancedMesh>(null);
  const aTrunk = useRef<THREE.InstancedMesh>(null);
  const aCrown = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    broadleaf.forEach(([x, y, z], i) => {
      const s = 0.88 + (i % 5) * 0.15;
      dummy.position.set(x, y + 1.35 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.updateMatrix();
      bTrunk.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 3.4 * s, z);
      dummy.scale.set(s * 1.22, s * 1.05, s * 1.22);
      dummy.updateMatrix();
      bCrown.current?.setMatrixAt(i, dummy.matrix);
    });

    pines.forEach(([x, y, z], i) => {
      const s = 0.9 + (i % 4) * 0.18;
      dummy.position.set(x, y + 1.2 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.updateMatrix();
      pTrunk.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 3.8 * s, z);
      dummy.scale.set(s, s * 1.25, s);
      dummy.updateMatrix();
      pCrown.current?.setMatrixAt(i, dummy.matrix);
    });

    accents.forEach(([x, y, z], i) => {
      const s = 0.82 + (i % 4) * 0.14;
      dummy.position.set(x, y + 1.25 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.updateMatrix();
      aTrunk.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 3.1 * s, z);
      dummy.scale.set(s * 1.15, s * 1.0, s * 1.15);
      dummy.updateMatrix();
      aCrown.current?.setMatrixAt(i, dummy.matrix);
    });

    [bTrunk, bCrown, pTrunk, pCrown, aTrunk, aCrown].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [broadleaf, pines, accents]);

  return (
    <group name="south-diverse-trees">
      <instancedMesh ref={bTrunk} args={[undefined, undefined, broadleaf.length]}>
        <cylinderGeometry args={[0.16, 0.28, 2.7, 6]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={bCrown} args={[undefined, undefined, broadleaf.length]}>
        <dodecahedronGeometry args={[1.45, 0]} />
        <meshStandardMaterial color="#15803D" roughness={0.86} />
      </instancedMesh>

      <instancedMesh ref={pTrunk} args={[undefined, undefined, pines.length]}>
        <cylinderGeometry args={[0.14, 0.24, 2.4, 6]} />
        <meshStandardMaterial color="#4A2E1B" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={pCrown} args={[undefined, undefined, pines.length]}>
        <coneGeometry args={[1.45, 4.4, 7]} />
        <meshStandardMaterial color="#0F5132" roughness={0.84} />
      </instancedMesh>

      <instancedMesh ref={aTrunk} args={[undefined, undefined, accents.length]}>
        <cylinderGeometry args={[0.14, 0.24, 2.5, 6]} />
        <meshStandardMaterial color="#6B442A" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={aCrown} args={[undefined, undefined, accents.length]}>
        <icosahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial color="#65A30D" roughness={0.84} />
      </instancedMesh>
    </group>
  );
};

// === INSTANCED MODERN STREET & PARK LAMPS (2 draw calls, ZERO pointLight cost!) ===
const SouthStreetLamps: React.FC<{ positions: Array<[number, number, number]>; night: boolean }> = ({
  positions,
  night
}) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 2.7, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 5.5, z);
      dummy.scale.set(1.2, 0.65, 1.2);
      dummy.updateMatrix();
      headRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (headRef.current) headRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group name="south-street-lamps">
      <instancedMesh ref={poleRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.06, 0.11, 5.4, 6]} />
        <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[0.3, 8, 8]} />
        <meshStandardMaterial
          color="#FFFBEB"
          emissive="#FDE68A"
          emissiveIntensity={night ? 3.8 : 0.4}
        />
      </instancedMesh>
    </group>
  );
};

// === ANIMATED CRUISING TRAFFIC CAR (shared CarModel3D buffers!) ===
const CruisingVehicle: React.FC<{
  axis: 'x' | 'z';
  fixedPos: number;
  dir: 1 | -1;
  start: number;
  min: number;
  max: number;
  speed: number;
  color: string;
  variant: ProceduralCarVariant;
  night: boolean;
}> = ({ axis, fixedPos, dir, start, min, max, speed, color, variant, night }) => {
  const ref = useRef<THREE.Group>(null);
  const pos = useRef(start);

  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    pos.current += dir * speed * Math.min(delta, 0.05);
    if (dir === 1 && pos.current > max) pos.current = min;
    if (dir === -1 && pos.current < min) pos.current = max;
    if (axis === 'x') {
      ref.current.position.x = pos.current;
    } else {
      ref.current.position.z = pos.current;
    }
  });

  const initPos: [number, number, number] =
    axis === 'x' ? [start, 0.06, fixedPos] : [fixedPos, 0.06, start];
  const rotY =
    axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI;

  return (
    <group ref={ref} position={initPos} rotation={[0, rotY, 0]}>
      <CarModel3D color={color} variant={variant} scale={0.95} headlightsOn={night} />
    </group>
  );
};

// === ANIMATED SOUTH CITY BUS ===
const SouthTransitBus: React.FC<{
  z: number;
  dir: 1 | -1;
  color: string;
  startX: number;
  night: boolean;
}> = ({ z, dir, color, startX, night }) => {
  const ref = useRef<THREE.Group>(null);
  const x = useRef(startX);

  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    x.current += dir * 7.5 * Math.min(delta, 0.05);
    if (dir === 1 && x.current > 210) x.current = -210;
    if (dir === -1 && x.current < -210) x.current = 210;
    ref.current.position.x = x.current;
  });

  return (
    <group ref={ref} position={[startX, 0.1, z]} rotation={[0, dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[2.5, 2.35, 9.4]} />
        <meshStandardMaterial color={color} metalness={0.35} roughness={0.34} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[2.54, 0.95, 8.2]} />
        <meshStandardMaterial color="#0A1424" emissive={night ? '#FEF08A' : '#000000'} emissiveIntensity={night ? 0.55 : 0} />
      </mesh>
      {[-0.8, 0.8].map((hx) => (
        <mesh key={hx} position={[hx, 0.72, 4.75]}>
          <boxGeometry args={[0.42, 0.22, 0.08]} />
          <meshBasicMaterial color="#FEF9C3" />
        </mesh>
      ))}
    </group>
  );
};

// === LANDMARK 1: GRAND SOUTH CENTRAL PARK (with animated fountain, gazebo, lake & flower beds!) ===
const GrandSouthCentralPark: React.FC<{ night: boolean }> = ({ night }) => {
  const jetRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!jetRef.current || document.hidden) return;
    jetRef.current.scale.y = 1 + Math.sin(clock.elapsedTime * 3.4) * 0.16;
  });

  return (
    <group position={[-39, 0, 170]} name="grand-south-central-park">
      {/* Lush emerald lawn */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 46]} />
        <meshStandardMaterial color={night ? '#123120' : '#2D7A47'} roughness={0.95} />
      </mesh>
      {/* Stone perimeter curb & cross walking paths */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[52, 3.6]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.6, 42]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.78} />
      </mesh>
      {/* Central circular stone plaza */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[10.5, 32]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.68} />
      </mesh>
      {/* Crystal reflecting pond */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[7.4, 7.8, 0.3, 32]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6.9, 32]} />
        <meshPhysicalMaterial color="#0EA5E9" roughness={0.06} metalness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.2, 6.6, 32]} />
        <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.6 : 0.6} />
      </mesh>
      {/* Center fountain sculpture & animated water jets */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.5, 0.8, 1.6, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
      </mesh>
      <group ref={jetRef} position={[0, 1.8, 0]}>
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.12, 0.28, 2.8, 10]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.78} />
        </mesh>
      </group>
      {/* Ornamental Garden Gazebo (NW quadrant) */}
      <group position={[-17, 0, -13]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[4.2, 4.5, 0.4, 8]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 3.4, 1.9, Math.sin(a) * 3.4]}>
              <cylinderGeometry args={[0.14, 0.16, 3.4, 8]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
            </mesh>
          );
        })}
        <mesh position={[0, 4.1, 0]}>
          <coneGeometry args={[4.6, 1.8, 8]} />
          <meshStandardMaterial
            color="#0F766E"
            emissive={night ? '#0D9488' : '#000000'}
            emissiveIntensity={night ? 0.35 : 0}
            roughness={0.4}
          />
        </mesh>
      </group>
      {/* Colorful flower beds */}
      {[
        [15, -13], [-15, 13], [15, 13]
      ].map(([fx, fz], i) => (
        <group key={i} position={[fx, 0.14, fz]}>
          <mesh>
            <boxGeometry args={[7.5, 0.28, 3.6]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[6.8, 0.18, 2.9]} />
            <meshStandardMaterial color={i === 0 ? '#F43F5E' : i === 1 ? '#FBBF24' : '#A855F7'} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Park wooden benches around central circle */}
      {[-12.5, 12.5].map((bx) => (
        <mesh key={bx} position={[bx, 0.45, 0]}>
          <boxGeometry args={[1.0, 0.5, 3.2]} />
          <meshStandardMaterial color="#92400E" roughness={0.78} />
        </mesh>
      ))}
    </group>
  );
};

// === LANDMARK 2: SPORTS & RECREATION COMPLEX ===
const SportsComplex: React.FC<{ night: boolean }> = ({ night }) => (
  <group position={[39, 0, 170]} name="south-sports-complex">
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[56, 46]} />
      <meshStandardMaterial color={night ? '#12291E' : '#336B48'} roughness={0.94} />
    </mesh>
    {/* Mini soccer pitch with white lines */}
    <group position={[-12, 0.04, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 38]} />
        <meshStandardMaterial color={night ? '#165532' : '#16A34A'} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.65, 24]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[25, 0.25]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* Goalposts */}
      {[-18.6, 18.6].map((gz) => (
        <mesh key={gz} position={[0, 1.1, gz]}>
          <boxGeometry args={[5.4, 2.2, 0.2]} />
          <meshStandardMaterial color="#F8FAFC" wireframe />
        </mesh>
      ))}
    </group>
    {/* Twin blue/cyan tennis & basketball courts */}
    {[-10.5, 10.5].map((cz) => (
      <group key={cz} position={[14, 0.04, cz]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 16]} />
          <meshStandardMaterial color="#0369A1" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[17, 13]} />
          <meshStandardMaterial color="#0284C7" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.2, 13]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
    ))}
    {/* Stadium floodlight masts glowing brightly at night */}
    {[-25, 25].map((mx) =>
      [-20, 20].map((mz) => (
        <group key={`mast-${mx}-${mz}`} position={[mx, 0, mz]}>
          <mesh position={[0, 5.5, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 11.0, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
          <mesh position={[0, 11.1, 0]}>
            <boxGeometry args={[2.2, 0.8, 0.45]} />
            <meshStandardMaterial color="#FFFBEB" emissive="#FFF3C4" emissiveIntensity={night ? 3.8 : 0.4} />
          </mesh>
        </group>
      ))
    )}
  </group>
);

// === LANDMARK 3: EV SUPERCHARGER HUB & GAS STATION (Opposite Company Campus!) ===
const EvSuperchargerHub: React.FC<{ night: boolean }> = ({ night }) => (
  <group position={[-42, 0, 116]} name="ev-supercharger-hub">
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[32, 18]} />
      <meshStandardMaterial color="#27303F" roughness={0.86} />
    </mesh>
    {/* Sleek glowing white/emerald solar canopy */}
    <mesh position={[0, 4.9, 0]}>
      <boxGeometry args={[26, 0.45, 9.5]} />
      <meshStandardMaterial color="#E2E8F0" metalness={0.4} roughness={0.28} />
    </mesh>
    <mesh position={[0, 4.65, 4.82]}>
      <boxGeometry args={[26.2, 0.18, 0.14]} />
      <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 3.6 : 0.7} />
    </mesh>
    <mesh position={[0, 4.65, -4.82]}>
      <boxGeometry args={[26.2, 0.18, 0.14]} />
      <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.6 : 0.7} />
    </mesh>
    <mesh position={[0, 4.64, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[24.5, 8.2]} />
      <meshStandardMaterial color="#F8FAFC" emissive="#ECFDF5" emissiveIntensity={night ? 0.6 : 0.15} />
    </mesh>
    {[-10, -3.3, 3.3, 10].map((cx) => (
      <group key={cx} position={[cx, 0, 0]}>
        <mesh position={[0, 2.4, -3.2]}>
          <boxGeometry args={[0.38, 4.8, 0.38]} />
          <meshStandardMaterial color="#334155" metalness={0.75} />
        </mesh>
        {/* EV Charger pedestal */}
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[0.6, 2.0, 0.45]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.35, 0.25]}>
          <boxGeometry args={[0.42, 0.75, 0.04]} />
          <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 2.8 : 0.8} />
        </mesh>
      </group>
    ))}
    <Text position={[0, 5.65, -4.8]} rotation={[0, Math.PI, 0]} fontSize={1.15} color="#34D399" anchorX="center" anchorY="middle" fontWeight="bold">
      EV SUPERCHARGER HUB
    </Text>
    <Text position={[0, 5.65, 4.8]} fontSize={1.15} color="#34D399" anchorX="center" anchorY="middle" fontWeight="bold">
      EV SUPERCHARGER HUB
    </Text>
    {/* Parked EVs charging */}
    <CarModel3D position={[-6.6, 0.08, 1.4]} color="#F8FAFC" variant="coupe" scale={0.92} headlightsOn={night} />
    <CarModel3D position={[6.6, 0.08, 1.4]} color="#0284C7" variant="suv" scale={0.92} headlightsOn={night} />
  </group>
);

// === LANDMARK 4: GRAND GAS & EXPRESS CAFE STATION ===
const ServiceFuelStation: React.FC<{ night: boolean }> = ({ night }) => (
  <group position={[42, 0, 116]} name="south-fuel-station">
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[32, 18]} />
      <meshStandardMaterial color="#27303F" roughness={0.86} />
    </mesh>
    {/* Modern fuel canopy */}
    <mesh position={[-4, 4.8, 0]}>
      <boxGeometry args={[18, 0.45, 9.5]} />
      <meshStandardMaterial color="#1E293B" metalness={0.55} roughness={0.3} />
    </mesh>
    <mesh position={[-4, 4.55, 4.82]}>
      <boxGeometry args={[18.2, 0.2, 0.14]} />
      <meshStandardMaterial color="#F97316" emissive="#FB923C" emissiveIntensity={night ? 3.6 : 0.6} />
    </mesh>
    <mesh position={[-4, 4.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[17.2, 8.6]} />
      <meshStandardMaterial color="#F8FAFC" emissive="#FFF5E1" emissiveIntensity={night ? 0.62 : 0.15} />
    </mesh>
    {/* Express glass café kiosk */}
    <mesh position={[9.5, 2.2, 0]}>
      <boxGeometry args={[9.5, 4.4, 8.2]} />
      <meshStandardMaterial color="#E2E8F0" emissive={night ? '#FFF3D6' : '#000000'} emissiveIntensity={night ? 0.45 : 0} roughness={0.3} />
    </mesh>
    <mesh position={[9.5, 4.5, 0]}>
      <boxGeometry args={[9.8, 0.24, 8.5]} />
      <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 2.4 : 0.4} />
    </mesh>
    <Text position={[9.5, 3.6, -4.18]} rotation={[0, Math.PI, 0]} fontSize={0.72} color="#0B1F3A" anchorX="center" anchorY="middle" fontWeight="bold">
      EXPRESS CAFÉ
    </Text>
    <CarModel3D position={[-8.5, 0.08, 1.4]} color="#DC2626" variant="sedan" scale={0.92} headlightsOn={night} />
    <CarModel3D position={[0.2, 0.08, -1.4]} color="#CBD5E1" variant="suv" scale={0.92} headlightsOn={night} />
  </group>
);

// === LANDMARK 5: GRAND SHOPPING MALL (West Commercial Anchor) ===
const GrandShoppingMall: React.FC<{ night: boolean }> = ({ night }) => {
  const mallTex = useMemo(
    () => getBillboardTexture('AT GRAND MALL', 'SHOPPING · DINING · CINEMA', '#0B1F3A', '#1E3A8A', '#FDE68A'),
    []
  );
  return (
    <group position={[-152, 0, 256]} name="grand-shopping-mall">
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[36, 12.4, 20]} />
        <meshStandardMaterial
          color="#1E293B"
          emissive={night ? '#162D4C' : '#000000'}
          emissiveIntensity={night ? 0.45 : 0}
          metalness={0.45}
          roughness={0.3}
        />
      </mesh>
      {/* Glowing glass atrium strip */}
      <mesh position={[0, 5.2, -10.12]}>
        <planeGeometry args={[28, 8.2]} />
        <meshStandardMaterial color="#BAE6FD" emissive="#FFF5E1" emissiveIntensity={night ? 0.72 : 0.18} />
      </mesh>
      <mesh position={[0, 12.55, 0]}>
        <boxGeometry args={[36.6, 0.36, 20.6]} />
        <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.2 : 0.6} />
      </mesh>
      <mesh position={[0, 9.6, -10.22]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[18, 4.6]} />
        <meshStandardMaterial map={mallTex} emissive="#FFFFFF" emissiveMap={mallTex} emissiveIntensity={night ? 1.6 : 0.65} />
      </mesh>
    </group>
  );
};

// === LANDSCAPED ROUNDABOUT ===
const CivicRoundabout: React.FC<{ z: number; night: boolean }> = ({ z, night }) => (
  <group position={[0, 0.04, z]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[12.5, 32]} />
      <meshStandardMaterial color="#1F2937" roughness={0.86} />
    </mesh>
    <mesh position={[0, 0.16, 0]}>
      <cylinderGeometry args={[5.2, 5.6, 0.32, 24]} />
      <meshStandardMaterial color={night ? '#143322' : '#2E7D46'} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[5.3, 5.7, 24]} />
      <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.6 : 0.4} />
    </mesh>
    {/* Sculptural glowing golden ring monument */}
    <mesh position={[0, 2.2, 0]}>
      <torusGeometry args={[1.6, 0.22, 12, 28]} />
      <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 1.8 : 0.35} metalness={0.88} roughness={0.18} />
    </mesh>
  </group>
);

export const SouthMetropolis3D: React.FC<SouthMetropolisProps> = ({ night }) => {
  const asphaltTex = useMemo(() => getAsphaltTexture(22, 2), []);
  const pavingTex = useMemo(() => getStonePavingTexture(16, 16), []);
  const bbHotel = useMemo(() => getBillboardTexture('GRAND HOTEL', '5★ MANHATTAN SUITES', '#172554', '#0F172A', '#FDE68A'), []);
  const bbWelcome = useMemo(() => getBillboardTexture('ANH TUẤN AUTO', 'LUXURY AUTOMOTIVE CITY', '#042F2E', '#0B1F3A', '#22D3EE'), []);

  // Build massive diverse urban tree list (~180 trees, zero road collisions!)
  const { broadleaf, pines, accents } = useMemo(() => {
    const bl: Array<[number, number, number]> = [];
    const pn: Array<[number, number, number]> = [];
    const ac: Array<[number, number, number]> = [];

    // Along Grand Central Avenue (Z=136) & South Commercial Ave (Z=204)
    for (let x = -196; x <= 196; x += 22) {
      if (Math.abs(x) < 16 || Math.abs(x + 78) < 10 || Math.abs(x - 76) < 10 || Math.abs(x + 174) < 10 || Math.abs(x - 174) < 10) continue;
      bl.push([x, 0, 127], [x, 0, 145], [x, 0, 195], [x, 0, 213]);
      if (Math.abs(x) % 44 === 0) ac.push([x, 0, 267], [x, 0, 285]);
    }
    // Linear greenway medians along X = -93 and X = +91
    for (let z = 148; z <= 264; z += 18) {
      if (Math.abs(z - 204) < 12) continue;
      pn.push([-92, 0, z], [91, 0, z]);
      ac.push([-96, 0, z + 7], [95, 0, z + 7]);
    }
    // Central Park perimeter & lush inner groves (centered at [-39, 170])
    for (const [tx, tz] of [
      [-62, 152], [-56, 158], [-62, 186], [-52, 188], [-18, 152], [-16, 186],
      [-26, 188], [-44, 150], [-32, 150], [-56, 172], [-22, 172]
    ]) {
      bl.push([tx, 0, tz]);
    }
    for (const [tx, tz] of [
      [-60, 166], [-48, 184], [-24, 156], [-18, 166], [-34, 188]
    ]) {
      pn.push([tx, 0, tz]);
    }
    // Outer avenue pines & vibrant autumn/golden accents
    for (let z = 110; z <= 296; z += 26) {
      pn.push([-186, 0, z], [186, 0, z]);
      ac.push([-162, 0, z + 8], [162, 0, z + 8]);
    }
    // Plaza ornamental trees along ANH TUẤN Civic Blvd (X = 0)
    for (const z of [112, 122, 154, 166, 182, 224, 240, 256, 294]) {
      ac.push([-9.5, 0, z], [9.5, 0, z]);
    }
    // Far horizon green buffer behind skyline
    for (let x = -210; x <= 210; x += 28) {
      pn.push([x, 0, 296]);
    }

    return { broadleaf: bl, pines: pn, accents: ac };
  }, []);

  // Instanced modern street & park lamps along every new avenue & park path (~110 lamps, ZERO pointLights!)
  const lampPositions = useMemo<Array<[number, number, number]>>(() => {
    const arr: Array<[number, number, number]> = [];
    for (const az of [136, 204, 276]) {
      for (let x = -196; x <= 196; x += 28) {
        if (Math.abs(x) < 15) continue;
        arr.push([x, 0, az - 8.2], [x, 0, az + 8.2]);
      }
    }
    for (const z of [114, 152, 170, 188, 222, 240, 258, 292]) {
      arr.push([-8.2, 0, z], [8.2, 0, z]);
    }
    // Central park pathway lamps
    arr.push([-52, 0, 170], [-26, 0, 170], [-39, 0, 158], [-39, 0, 182]);
    return arr;
  }, []);

  return (
    <group name="south-metropolis-extension">
      {/* Massive Seamless Expanded Urban Ground Base covering out to Z=+380 and X=±480 */}
      <mesh position={[0, -0.24, 80]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[960, 880]} />
        <meshStandardMaterial color={night ? '#081224' : '#64748B'} roughness={0.96} />
      </mesh>

      {/* === 3 NEW GRAND EAST-WEST AVENUES === */}
      {[136, 204, 276].map((az) => (
        <group key={`ew-${az}`} position={[0, 0, az]}>
          {/* Dark asphalt roadway */}
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[460, 14]} />
            <meshStandardMaterial map={asphaltTex} roughness={0.85} />
          </mesh>
          {/* Sidewalks on both sides */}
          <mesh position={[0, 0.05, -9.2]} receiveShadow>
            <boxGeometry args={[460, 0.1, 4.4]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.05, 9.2]} receiveShadow>
            <boxGeometry args={[460, 0.1, 4.4]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.8} />
          </mesh>
          {/* Double yellow center lines */}
          {[-0.22, 0.22].map((dz) => (
            <mesh key={dz} position={[0, 0.032, dz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[440, 0.16]} />
              <meshStandardMaterial color="#FACC15" roughness={0.5} />
            </mesh>
          ))}
          {/* Dashed white lane markers */}
          {Array.from({ length: 28 }).map((_, i) => (
            <React.Fragment key={i}>
              <mesh position={[-210 + i * 15.5, 0.03, -3.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[4.4, 0.16]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
              </mesh>
              <mesh position={[-210 + i * 15.5, 0.03, 3.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[4.4, 0.16]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      ))}

      {/* === 5 GRAND NORTH-SOUTH AVENUES (collision-free!) === */}
      {[
        { x: -174, zCenter: 120, len: 420 },
        { x: -78, zCenter: 214, len: 214 },
        { x: 0, zCenter: 214, len: 214 },
        { x: 76, zCenter: 214, len: 214 },
        { x: 174, zCenter: 120, len: 420 }
      ].map((r) => (
        <group key={`ns-${r.x}`} position={[r.x, 0, r.zCenter]}>
          <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[12.5, r.len]} />
            <meshStandardMaterial color="#1F2937" roughness={0.87} />
          </mesh>
          {[-0.2, 0.2].map((dx) => (
            <mesh key={dx} position={[dx, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.14, r.len - 8]} />
              <meshStandardMaterial color="#FACC15" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Zebra pedestrian crosswalks at major South intersections */}
      {[-78, 0, 76].map((ix) =>
        [136, 204].map((iz) => (
          <group key={`xw-${ix}-${iz}`} position={[ix, 0.034, iz]}>
            {[-4.2, -2.5, -0.8, 0.9, 2.6, 4.3].map((dz) => (
              <mesh key={dz} position={[7.4, 0, dz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.8, 0.6]} />
                <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
              </mesh>
            ))}
          </group>
        ))
      )}

      {/* === 3 GRAND LANDSCAPED ROUNDABOUTS === */}
      <CivicRoundabout z={136} night={night} />
      <CivicRoundabout z={204} night={night} />
      <CivicRoundabout z={276} night={night} />

      {/* Linear Greenway Park Strips separating West & East Outer Blocks */}
      {[-93, 92].map((gx) => (
        <mesh key={`gw-${gx}`} position={[gx, -0.02, 208]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 134]} />
          <meshStandardMaterial color={night ? '#112E1F' : '#2E7D46'} roughness={0.95} />
        </mesh>
      ))}

      {/* Granite Commercial Plaza Pads underneath South retail & townhouse blocks */}
      <mesh position={[-39, -0.01, 240]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 54]} />
        <meshStandardMaterial map={pavingTex} color={night ? '#334155' : '#475569'} roughness={0.7} />
      </mesh>
      <mesh position={[39, -0.01, 240]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[56, 54]} />
        <meshStandardMaterial map={pavingTex} color={night ? '#334155' : '#475569'} roughness={0.7} />
      </mesh>

      {/* === ICONIC SOUTH URBAN LANDMARKS === */}
      <EvSuperchargerHub night={night} />
      <ServiceFuelStation night={night} />
      <GrandSouthCentralPark night={night} />
      <SportsComplex night={night} />
      <GrandShoppingMall night={night} />

      {/* Bus Shelters on Grand Central Ave (Z = 136) */}
      {[-28, 28].map((bx) => (
        <group key={`bs-${bx}`} position={[bx, 0, 145.6]}>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[4.8, 2.7, 0.14]} />
            <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.28} depthWrite={false} />
          </mesh>
          <mesh position={[0, 2.75, -0.6]}>
            <boxGeometry args={[5.2, 0.18, 1.9]} />
            <meshStandardMaterial color="#1E293B" metalness={0.78} roughness={0.24} />
          </mesh>
        </group>
      ))}

      {/* South Commercial LED Billboards facing north toward ANH TUẤN AUTO */}
      <mesh position={[142, 32, 158.8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[16, 7.5]} />
        <meshStandardMaterial map={bbHotel} emissive="#FFFFFF" emissiveMap={bbHotel} emissiveIntensity={night ? 1.8 : 0.7} />
      </mesh>
      <mesh position={[0, 44, 312.8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[18, 8.5]} />
        <meshStandardMaterial map={bbWelcome} emissive="#FFFFFF" emissiveMap={bbWelcome} emissiveIntensity={night ? 1.9 : 0.75} />
      </mesh>

      {/* === 40 NEW DIVERSE BUILDINGS (Retail, Hotels, Apartments, Skyline Towers) === */}
      {SOUTH_BUILDINGS.map((spec) => (
        <SouthBuilding key={spec.key} spec={spec} night={night} />
      ))}

      {/* === INSTANCED MULTI-SPECIES TREES & STREET LAMPS (8 draw calls total!) === */}
      <DiverseTreeForest broadleaf={broadleaf} pines={pines} accents={accents} />
      <SouthStreetLamps positions={lampPositions} night={night} />

      {/* === ANIMATED SOUTH METROPOLIS TRAFFIC & BUSES === */}
      <SouthTransitBus z={132.5} dir={1} color="#0284C7" startX={-120} night={night} />
      <SouthTransitBus z={207.5} dir={-1} color="#0F766E" startX={140} night={night} />

      <CruisingVehicle axis="x" fixedPos={139.5} dir={-1} start={95} min={-205} max={205} speed={11.5} color="#FACC15" variant="taxi" night={night} />
      <CruisingVehicle axis="x" fixedPos={139.5} dir={-1} start={-45} min={-205} max={205} speed={10.2} color="#E2E8F0" variant="suv" night={night} />
      <CruisingVehicle axis="x" fixedPos={132.5} dir={1} start={35} min={-205} max={205} speed={12.4} color="#DC2626" variant="coupe" night={night} />
      <CruisingVehicle axis="x" fixedPos={200.5} dir={1} start={-85} min={-205} max={205} speed={11.8} color="#1D4ED8" variant="sedan" night={night} />
      <CruisingVehicle axis="x" fixedPos={207.5} dir={-1} start={25} min={-205} max={205} speed={12.2} color="#FACC15" variant="taxi" night={night} />
      <CruisingVehicle axis="x" fixedPos={272.5} dir={1} start={-130} min={-205} max={205} speed={13.0} color="#0F766E" variant="suv" night={night} />
      <CruisingVehicle axis="x" fixedPos={279.5} dir={-1} start={115} min={-205} max={205} speed={12.6} color="#F8FAFC" variant="sedan" night={night} />

      <CruisingVehicle axis="z" fixedPos={3.2} dir={-1} start={250} min={112} max={290} speed={10.5} color="#FACC15" variant="taxi" night={night} />
      <CruisingVehicle axis="z" fixedPos={-3.2} dir={1} start={150} min={112} max={290} speed={10.8} color="#0B1F3A" variant="suv" night={night} />
      <CruisingVehicle axis="z" fixedPos={79.2} dir={-1} start={230} min={110} max={290} speed={11.4} color="#991B1B" variant="sedan" night={night} />
    </group>
  );
};
