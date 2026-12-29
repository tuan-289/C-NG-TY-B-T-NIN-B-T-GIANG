import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getBuildingFacadeTexture } from './proceduralTextures';

interface MetropolisDistrictProps {
  night: boolean;
}

interface DistrictBuildingSpec {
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
  key: string;
}

// 28 additional outer-city residential apartments, townhouses, hotels & retail plazas
const OUTER_BUILDINGS: DistrictBuildingSpec[] = [
  // Far West Residential & Commercial District
  { key: 'ow1', x: -136, z: -64, w: 18, h: 24, d: 14, base: '#334155', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 6, rows: 9 },
  { key: 'ow2', x: -156, z: -38, w: 20, h: 32, d: 16, base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 12 },
  { key: 'ow3', x: -148, z: 0, w: 18, h: 18, d: 14, base: '#475569', glass: '#BAE6FD', mullion: '#1E293B', accent: '#38BDF8', cols: 6, rows: 6 },
  { key: 'ow4', x: -146, z: 46, w: 22, h: 16, d: 16, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#FBBF24', cols: 7, rows: 6 },
  { key: 'ow5', x: -130, z: 102, w: 22, h: 26, d: 16, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 10 },
  { key: 'ow6', x: -104, z: 118, w: 18, h: 19, d: 14, base: '#065F46', glass: '#6EE7B7', mullion: '#064E3B', accent: '#34D399', cols: 6, rows: 7 },
  // Far East Commercial & Hotel District
  { key: 'oe1', x: 142, z: -60, w: 20, h: 34, d: 16, base: '#312E81', glass: '#C4B5FD', mullion: '#1E1B4B', accent: '#38BDF8', cols: 7, rows: 12 },
  { key: 'oe2', x: 158, z: -28, w: 18, h: 26, d: 15, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 6, rows: 10 },
  { key: 'oe3', x: 152, z: 14, w: 20, h: 20, d: 15, base: '#3F3F46', glass: '#FDE68A', mullion: '#27272A', accent: '#F59E0B', cols: 7, rows: 7 },
  { key: 'oe4', x: 146, z: 54, w: 22, h: 18, d: 16, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 6 },
  { key: 'oe5', x: 132, z: 104, w: 22, h: 28, d: 16, base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#D4AF37', cols: 7, rows: 10 },
  { key: 'oe6', x: 104, z: 118, w: 18, h: 22, d: 14, base: '#4C1D95', glass: '#DDD6FE', mullion: '#2E1065', accent: '#F43F5E', cols: 6, rows: 8 },
  // Outer North High-Rise Backdrop (Dramatic skyline depth)
  { key: 'on1', x: -148, z: -136, w: 24, h: 66, d: 18, base: '#0F172A', glass: '#38BDF8', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 22 },
  { key: 'on2', x: -102, z: -144, w: 22, h: 74, d: 18, base: '#172554', glass: '#93C5FD', mullion: '#0F172A', accent: '#FBBF24', cols: 8, rows: 24 },
  { key: 'on3', x: -56, z: -148, w: 26, h: 84, d: 20, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 9, rows: 26 },
  { key: 'on4', x: -6, z: -150, w: 24, h: 78, d: 18, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 8, rows: 24 },
  { key: 'on5', x: 46, z: -146, w: 24, h: 72, d: 18, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 8, rows: 22 },
  { key: 'on6', x: 96, z: -142, w: 22, h: 64, d: 18, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#FBBF24', cols: 8, rows: 20 },
  { key: 'on7', x: 146, z: -134, w: 22, h: 58, d: 18, base: '#0C4A6E', glass: '#67E8F9', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 18 },
  // Low-Rise Townhouses & Shops along South Promenade (kept low so camera stays wide open!)
  { key: 'os1', x: -52, z: 96, w: 14, h: 9, d: 10, base: '#475569', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 5, rows: 3 },
  { key: 'os2', x: -32, z: 96, w: 14, h: 11, d: 10, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 5, rows: 4 },
  { key: 'os3', x: -12, z: 96, w: 14, h: 8, d: 10, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#38BDF8', cols: 5, rows: 3 },
  { key: 'os4', x: 10, z: 96, w: 14, h: 10, d: 10, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#FBBF24', cols: 5, rows: 3 },
  { key: 'os5', x: 30, z: 96, w: 14, h: 9, d: 10, base: '#1E3A5F', glass: '#93C5FD', mullion: '#172554', accent: '#22D3EE', cols: 5, rows: 3 },
  { key: 'os6', x: 50, z: 96, w: 14, h: 12, d: 10, base: '#3F3F46', glass: '#E4E4E7', mullion: '#27272A', accent: '#F43F5E', cols: 5, rows: 4 }
];

const OuterBuilding: React.FC<{ spec: DistrictBuildingSpec; night: boolean }> = React.memo(({ spec, night }) => {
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
          roughness={0.36}
          metalness={0.32}
        />
      </mesh>
      <mesh position={[0, spec.h + 0.14, 0]}>
        <boxGeometry args={[spec.w + 0.35, 0.28, spec.d + 0.35]} />
        <meshStandardMaterial
          color={spec.accent}
          emissive={spec.accent}
          emissiveIntensity={night ? 2.1 : 0.45}
        />
      </mesh>
    </group>
  );
});

const InstancedLampBulbs: React.FC<{ positions: Array<[number, number, number]>; night: boolean }> = ({
  positions,
  night
}) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 2.4, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 4.9, z);
      dummy.updateMatrix();
      bulbRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (bulbRef.current) bulbRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={poleRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.06, 0.1, 4.8, 6]} />
        <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[0.26, 8, 8]} />
        <meshStandardMaterial
          color="#FFFBEB"
          emissive="#FDE68A"
          emissiveIntensity={night ? 3.8 : 0.45}
        />
      </instancedMesh>
    </group>
  );
};

const InstancedExtraTrees: React.FC<{ positions: Array<[number, number, number]> }> = ({ positions }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      const s = 0.85 + (i % 5) * 0.14;
      dummy.position.set(x, y + 1.3 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 3.25 * s, z);
      dummy.scale.set(s * 1.18, s * 1.05, s * 1.18);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.16, 0.28, 2.6, 6]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, positions.length]}>
        <dodecahedronGeometry args={[1.38, 0]} />
        <meshStandardMaterial color="#166534" roughness={0.86} />
      </instancedMesh>
    </group>
  );
};

const CityBus: React.FC<{ z: number; dir: 1 | -1; color: string; startX: number; night: boolean }> = ({
  z,
  dir,
  color,
  startX,
  night
}) => {
  const ref = useRef<THREE.Group>(null);
  const x = useRef(startX);

  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    x.current += dir * 6.8 * Math.min(delta, 0.05);
    if (dir === 1 && x.current > 140) x.current = -140;
    if (dir === -1 && x.current < -140) x.current = 140;
    ref.current.position.x = x.current;
  });

  return (
    <group ref={ref} position={[startX, 0.1, z]} rotation={[0, dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <mesh position={[0, 1.35, 0]}>
        <boxGeometry args={[2.5, 2.35, 9.2]} />
        <meshStandardMaterial color={color} metalness={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[2.54, 0.95, 8.2]} />
        <meshStandardMaterial color="#0A1424" emissive={night ? '#FEF08A' : '#000000'} emissiveIntensity={night ? 0.5 : 0} />
      </mesh>
      {[-0.8, 0.8].map((hx) => (
        <mesh key={hx} position={[hx, 0.72, 4.65]}>
          <boxGeometry args={[0.4, 0.22, 0.08]} />
          <meshBasicMaterial color="#FEF9C3" />
        </mesh>
      ))}
    </group>
  );
};

export const MetropolisDistrict3D: React.FC<MetropolisDistrictProps> = ({ night }) => {
  const lampPositions = useMemo<Array<[number, number, number]>>(() => {
    const arr: Array<[number, number, number]> = [];
    for (let x = -120; x <= 120; x += 24) {
      arr.push([x, 0, 70]);
      arr.push([x, 0, 82]);
      arr.push([x, 0, -68]);
    }
    arr.push([-102, 0, 20], [-102, 0, 34], [102, 0, 20], [102, 0, 34]);
    return arr;
  }, []);

  const extraTreePositions = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    // South Promenade tree-lined boulevard
    for (let x = -96; x <= 96; x += 16) {
      pts.push([x, 0, 64]);
    }
    // Outer ring avenue greenery
    for (let x = -120; x <= 120; x += 22) {
      pts.push([x, 0, -84]);
    }
    // West & East extended city park groves
    pts.push(
      [-118, 0, 22], [-116, 0, 36], [-126, 0, 28], [-110, 0, 44],
      [118, 0, 22], [116, 0, 36], [126, 0, 28], [110, 0, 44],
      [-92, 0, 60], [-84, 0, 56], [92, 0, 60], [84, 0, 56]
    );
    return pts;
  }, []);

  return (
    <group name="metropolis-extension">
      {/* Massive Extended City Concrete Horizon Base */}
      <mesh position={[0, -0.22, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[760, 720]} />
        <meshStandardMaterial color={night ? '#091426' : '#64748B'} roughness={0.95} />
      </mesh>

      {/* Landscaped Roundabouts at West & East Campus Intersections */}
      {[-78, 76].map((rx) => (
        <group key={`rb-${rx}`} position={[rx, 0.04, 30.2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[9.2, 32]} />
            <meshStandardMaterial color="#1F2937" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[3.4, 3.8, 0.28, 24]} />
            <meshStandardMaterial color={night ? '#143322' : '#2E7D46'} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[3.5, 3.8, 24]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 2.2 : 0.4} />
          </mesh>
        </group>
      ))}

      {/* South Park Promenade Grass Strip & Bus Shelter */}
      <mesh position={[0, -0.05, 65]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[180, 12]} />
        <meshStandardMaterial color={night ? '#0E281B' : '#2D6A43'} roughness={0.95} />
      </mesh>
      <group position={[-22, 0, 39.5]}>
        <mesh position={[0, 1.35, 0]}>
          <boxGeometry args={[4.6, 2.7, 0.14]} />
          <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.28} depthWrite={false} />
        </mesh>
        <mesh position={[0, 2.75, 0.6]}>
          <boxGeometry args={[5.0, 0.16, 1.8]} />
          <meshStandardMaterial color="#0F172A" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* Instanced Glowing Street & Park Lamps (ZERO pointLight cost!) */}
      <InstancedLampBulbs positions={lampPositions} night={night} />

      {/* Instanced Outer Urban Tree Forest (2 draw calls total!) */}
      <InstancedExtraTrees positions={extraTreePositions} />

      {/* 28 Diverse Outer Residential, Commercial, Hotel & Skyline Towers */}
      {OUTER_BUILDINGS.map((spec) => (
        <OuterBuilding key={spec.key} spec={spec} night={night} />
      ))}

      {/* Live Public Transit Buses cruising Outer Ring Avenue */}
      <CityBus z={73.5} dir={1} color="#0284C7" startX={-48} night={night} />
      <CityBus z={78.5} dir={-1} color="#0F766E" startX={64} night={night} />
    </group>
  );
};
