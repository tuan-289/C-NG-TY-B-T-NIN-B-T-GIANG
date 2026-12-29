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
import { QualityLevel } from './campusLayout';

interface SurroundingCity3DProps {
  night: boolean;
  quality?: QualityLevel;
}

interface CityBuildingSpec {
  id: string;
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
  balconies?: boolean;
  awning?: string;
}

// === SHARED LIGHTWEIGHT MATERIALS (huge draw-call savings!) ===
const _asphaltMat = new THREE.MeshStandardMaterial({ color: '#27303F', roughness: 0.88 });
const _sidewalkMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.8 });
const _yellowLineMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });
const _whiteLineMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
const _darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.72, roughness: 0.28 });
const _curbMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.72 });

// === 95+ COLLISION-FREE SURROUNDING CITY BUILDINGS (ALL 4 DIRECTIONS!) ===
// Strictly respects:
//  - Zone A HQ: X[-142..-4], Z[-34..+90] + front sightline X[-112..-44], Z[88..152]
//  - Zone B Factory + Test Track: X[+32..+298], Z[-178..-22]
const CITY_BUILDINGS: CityBuildingSpec[] = [
  // --- WEST FINANCIAL & CORPORATE DISTRICT (X = -244..-176) ---
  { id: 'w-f1', x: -210, z: -136, w: 30, h: 64, d: 24, base: '#1E293B', glass: '#38BDF8', mullion: '#0F172A', accent: '#38BDF8', cols: 8, rows: 20, crown: true, spire: true },
  { id: 'w-f2', x: -212, z: -78, w: 28, h: 52, d: 22, base: '#0F2942', glass: '#93C5FD', mullion: '#082F49', accent: '#D4AF37', cols: 8, rows: 17, crown: true },
  { id: 'w-f3', x: -206, z: -18, w: 32, h: 46, d: 24, base: '#172554', glass: '#BAE6FD', mullion: '#0B1730', accent: '#38BDF8', cols: 8, rows: 15, crown: true },
  { id: 'w-f4', x: -210, z: 42, w: 30, h: 38, d: 22, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 7, rows: 13, crown: true },
  { id: 'w-f5', x: -292, z: -120, w: 28, h: 48, d: 22, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 7, rows: 16, crown: true },
  { id: 'w-f6', x: -296, z: -50, w: 26, h: 36, d: 22, base: '#334155', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 7, rows: 12, balconies: true },
  { id: 'w-f7', x: -294, z: 24, w: 28, h: 32, d: 22, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#38BDF8', cols: 7, rows: 11, balconies: true },
  { id: 'w-f8', x: -296, z: 128, w: 30, h: 28, d: 24, base: '#475569', glass: '#BAE6FD', mullion: '#1E293B', accent: '#F59E0B', cols: 7, rows: 9, awning: '#0F766E' },
  { id: 'w-f9', x: -296, z: 204, w: 28, h: 26, d: 22, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 9, balconies: true },

  // --- NORTH-WEST DISTRICT BEHIND HQ CLEARED (open green park backdrop matching Factory side!) ---

  // --- OUTER NORTH METROPOLITAN SKYLINE WALL (Z = -234..-224) ---
  { id: 'on-1', x: -260, z: -232, w: 30, h: 56, d: 24, base: '#0F172A', glass: '#38BDF8', mullion: '#082F49', accent: '#38BDF8', cols: 8, rows: 18, crown: true },
  { id: 'on-2', x: -204, z: -236, w: 32, h: 74, d: 26, base: '#172554', glass: '#93C5FD', mullion: '#0F172A', accent: '#D4AF37', cols: 9, rows: 24, crown: true, spire: true },
  { id: 'on-3', x: -144, z: -234, w: 30, h: 66, d: 24, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 8, rows: 21, crown: true },
  { id: 'on-4', x: -84, z: -238, w: 34, h: 86, d: 26, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 9, rows: 26, crown: true, spire: true },
  { id: 'on-5', x: -22, z: -234, w: 32, h: 72, d: 24, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 8, rows: 22, crown: true },
  { id: 'on-6', x: 38, z: -236, w: 30, h: 64, d: 24, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 8, rows: 20, crown: true },
  { id: 'on-7', x: 96, z: -238, w: 32, h: 76, d: 26, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#F59E0B', cols: 8, rows: 24, crown: true, spire: true },
  { id: 'on-8', x: 158, z: -234, w: 30, h: 58, d: 24, base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#38BDF8', cols: 8, rows: 18, crown: true },
  { id: 'on-9', x: 218, z: -236, w: 32, h: 68, d: 24, base: '#065F46', glass: '#6EE7B7', mullion: '#064E3B', accent: '#34D399', cols: 8, rows: 22, crown: true },
  { id: 'on-10', x: 280, z: -232, w: 30, h: 54, d: 24, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 8, rows: 18, crown: true },

  // --- SOUTH COMMERCIAL SHOPHOUSE & RETAIL ROW (Z = +134, KEEPS X[-112..-44] WIDE OPEN!) ---
  { id: 'sr-1', x: -136, z: 134, w: 20, h: 14, d: 18, base: '#475569', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 6, rows: 5, awning: '#0F766E' },
  { id: 'sr-2', x: -24, z: 134, w: 18, h: 12, d: 16, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#38BDF8', cols: 5, rows: 4, awning: '#B91C1C' },
  { id: 'sr-3', x: -2, z: 134, w: 18, h: 15, d: 16, base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#D4AF37', cols: 5, rows: 5, awning: '#0284C7' },
  { id: 'sr-4', x: 40, z: 134, w: 20, h: 13, d: 16, base: '#7C2D12', glass: '#FED7AA', mullion: '#431407', accent: '#F97316', cols: 6, rows: 4, awning: '#D4AF37' },
  { id: 'sr-5', x: 64, z: 134, w: 20, h: 16, d: 16, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 6, rows: 5, awning: '#0F172A' },
  { id: 'sr-6', x: 88, z: 134, w: 20, h: 14, d: 16, base: '#312E81', glass: '#C4B5FD', mullion: '#1E1B4B', accent: '#38BDF8', cols: 6, rows: 4, awning: '#F59E0B' },
  { id: 'sr-7', x: 112, z: 134, w: 18, h: 18, d: 16, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 5, rows: 6, crown: true },

  // --- SOUTH-EAST COMMERCIAL & HOTEL ROW (X = +260..+368) ---
  { id: 'se-1', x: 282, z: 134, w: 28, h: 36, d: 22, base: '#172554', glass: '#FDE68A', mullion: '#0B1730', accent: '#D4AF37', cols: 8, rows: 12, crown: true },
  { id: 'se-2', x: 282, z: 52, w: 26, h: 28, d: 22, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#38BDF8', cols: 7, rows: 10, crown: true },
  { id: 'se-3', x: 356, z: -130, w: 28, h: 42, d: 22, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#22D3EE', cols: 8, rows: 14, crown: true },
  { id: 'se-4', x: 358, z: -60, w: 26, h: 32, d: 22, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#F59E0B', cols: 7, rows: 11 },
  { id: 'se-5', x: 356, z: 16, w: 28, h: 28, d: 22, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 7, rows: 10, balconies: true },
  { id: 'se-6', x: 356, z: 128, w: 28, h: 34, d: 22, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 8, rows: 12, crown: true },
  { id: 'se-7', x: 356, z: 206, w: 28, h: 26, d: 22, base: '#475569', glass: '#FDE68A', mullion: '#1E293B', accent: '#F97316', cols: 7, rows: 9, balconies: true },

  // --- SOUTH MODERN APARTMENT TOWERS (Z = +206) ---
  { id: 'ap-1', x: -124, z: 206, w: 26, h: 38, d: 20, base: '#334155', glass: '#BAE6FD', mullion: '#1E293B', accent: '#38BDF8', cols: 7, rows: 13, balconies: true, crown: true },
  { id: 'ap-2', x: -84, z: 206, w: 24, h: 30, d: 20, base: '#475569', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 7, rows: 10, balconies: true },
  { id: 'ap-3', x: -46, z: 206, w: 26, h: 42, d: 20, base: '#0F2942', glass: '#93C5FD', mullion: '#082F49', accent: '#38BDF8', cols: 7, rows: 14, balconies: true, crown: true },
  { id: 'ap-4', x: -12, z: 206, w: 22, h: 26, d: 18, base: '#0F766E', glass: '#99F6E4', mullion: '#115E59', accent: '#2DD4BF', cols: 6, rows: 9, balconies: true },
  { id: 'ap-5', x: 280, z: 206, w: 26, h: 34, d: 20, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 7, rows: 11, balconies: true, crown: true },

  // --- OUTER SOUTH RESIDENTIAL & MIXED SKYLINE (Z = +288) ---
  { id: 'os-1', x: -214, z: 288, w: 28, h: 36, d: 22, base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#38BDF8', cols: 7, rows: 12, crown: true },
  { id: 'os-2', x: -148, z: 288, w: 30, h: 48, d: 22, base: '#1E293B', glass: '#FDE68A', mullion: '#0F172A', accent: '#D4AF37', cols: 8, rows: 16, crown: true },
  { id: 'os-3', x: -82, z: 288, w: 28, h: 40, d: 22, base: '#0C4A6E', glass: '#7DD3FC', mullion: '#082F49', accent: '#22D3EE', cols: 7, rows: 14, crown: true },
  { id: 'os-4', x: -18, z: 288, w: 28, h: 46, d: 22, base: '#312E81', glass: '#A5B4FC', mullion: '#1E1B4B', accent: '#38BDF8', cols: 8, rows: 15, crown: true },
  { id: 'os-5', x: 52, z: 288, w: 30, h: 54, d: 24, base: '#115E59', glass: '#5EEAD4', mullion: '#042F2E', accent: '#2DD4BF', cols: 8, rows: 18, crown: true, spire: true },
  { id: 'os-6', x: 120, z: 288, w: 28, h: 44, d: 22, base: '#7C2D12', glass: '#FDBA74', mullion: '#431407', accent: '#F59E0B', cols: 7, rows: 15, crown: true },
  { id: 'os-7', x: 188, z: 288, w: 30, h: 50, d: 22, base: '#1E293B', glass: '#67E8F9', mullion: '#0F172A', accent: '#38BDF8', cols: 8, rows: 17, crown: true },
  { id: 'os-8', x: 256, z: 288, w: 28, h: 42, d: 22, base: '#0F2942', glass: '#93C5FD', mullion: '#082F49', accent: '#D4AF37', cols: 7, rows: 14, crown: true }
];

const DetailedBuilding: React.FC<{ spec: CityBuildingSpec; night: boolean; quality: QualityLevel }> = React.memo(({ spec, night, quality }) => {
  const tex = useMemo(
    () => getBuildingFacadeTexture(spec.id, spec.base, spec.glass, spec.mullion, night, spec.cols, spec.rows),
    [spec, night]
  );
  const maxBalconies = quality === 'performance' ? 0 : quality === 'balanced' ? 2 : 6;
  const balconyCount = spec.balconies ? Math.min(maxBalconies, Math.floor(spec.h / 6)) : 0;

  return (
    <group position={[spec.x, 0, spec.z]}>
      <mesh position={[0, spec.h / 2, 0]}>
        <boxGeometry args={[spec.w, spec.h, spec.d]} />
        <meshStandardMaterial
          map={tex}
          emissive={night ? '#FFFFFF' : '#000000'}
          emissiveMap={night ? tex : undefined}
          emissiveIntensity={night ? 0.58 : 0}
          roughness={0.36}
          metalness={0.3}
        />
      </mesh>
      {/* Roofline trim */}
      <mesh position={[0, spec.h + 0.16, 0]}>
        <boxGeometry args={[spec.w + 0.4, 0.32, spec.d + 0.4]} />
        <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={night ? 1.8 : 0.35} />
      </mesh>
      {spec.crown && quality !== 'performance' && (
        <mesh position={[0, spec.h + 1.15, 0]} material={_darkMetalMat}>
          <boxGeometry args={[spec.w * 0.68, 2.0, spec.d * 0.68]} />
        </mesh>
      )}
      {spec.spire && (
        <mesh position={[0, spec.h + 5.6, 0]}>
          <cylinderGeometry args={[0.12, 0.24, 7.6, 8]} />
          <meshStandardMaterial color="#E2E8F0" emissive={night ? '#EF4444' : '#000000'} emissiveIntensity={night ? 1.2 : 0} metalness={0.8} />
        </mesh>
      )}
      {balconyCount > 0 &&
        Array.from({ length: balconyCount }).map((_, i) => (
          <mesh key={i} position={[0, 4.5 + i * (quality === 'balanced' ? 10.4 : 5.2), spec.d / 2 + 0.45]} material={_curbMat}>
            <boxGeometry args={[spec.w * 0.86, 0.26, 0.9]} />
          </mesh>
        ))}
      {spec.awning && (
        <mesh position={[0, 3.2, -spec.d / 2 - 1.0]}>
          <boxGeometry args={[spec.w * 0.92, 0.26, 2.0]} />
          <meshStandardMaterial color={spec.awning} emissive={spec.awning} emissiveIntensity={night ? 0.9 : 0.1} />
        </mesh>
      )}
    </group>
  );
});

// === CIVIC LANDMARKS: SHOPPING MALL, HOTEL, BANK, HOSPITAL, SCHOOL & LUXURY VILLAS ===
const CityLandmarks: React.FC<{ night: boolean }> = ({ night }) => {
  const mallTex = useMemo(() => getBillboardTexture('AT GRAND MALL', 'SHOPPING · CINEMA · DINING', '#0B1F3A', '#1E3A8A', '#FDE68A'), []);
  const hotelTex = useMemo(() => getBillboardTexture('SKY PLAZA HOTEL', '5★ BUSINESS SUITES', '#172554', '#0F172A', '#FDE68A'), []);

  return (
    <group name="city-civic-landmarks">
      {/* 1. Grand Shopping Mall (West South Boulevard) */}
      <group position={[-208, 0, 134]}>
        <mesh position={[0, 8.5, 0]}>
          <boxGeometry args={[52, 17, 28]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#162D4C' : '#000000'} emissiveIntensity={night ? 0.42 : 0} metalness={0.45} roughness={0.3} />
        </mesh>
        <mesh position={[0, 6.2, -14.12]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[38, 10]} />
          <meshStandardMaterial color="#BAE6FD" emissive="#FFF4DC" emissiveIntensity={night ? 0.62 : 0.14} />
        </mesh>
        <mesh position={[0, 17.2, 0]}>
          <boxGeometry args={[53, 0.4, 29]} />
          <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={night ? 2.4 : 0.5} />
        </mesh>
        <mesh position={[0, 13.5, -14.22]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[20, 5]} />
          <meshStandardMaterial map={mallTex} emissive="#FFFFFF" emissiveMap={mallTex} emissiveIntensity={night ? 1.5 : 0.65} />
        </mesh>
      </group>

      {/* 2. Sky Plaza 5-Star Hotel (East side of HQ Boulevard) */}
      <group position={[182, 0, 134]}>
        <mesh position={[0, 19, 0]}>
          <boxGeometry args={[34, 38, 22]} />
          <meshStandardMaterial color="#172554" emissive={night ? '#1E3A5F' : '#000000'} emissiveIntensity={night ? 0.48 : 0} metalness={0.42} roughness={0.28} />
        </mesh>
        <mesh position={[0, 4.5, -13]}>
          <boxGeometry args={[18, 0.5, 6]} />
          <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 1.4 : 0.2} metalness={0.85} />
        </mesh>
        <mesh position={[0, 32, -11.2]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[18, 5]} />
          <meshStandardMaterial map={hotelTex} emissive="#FFFFFF" emissiveMap={hotelTex} emissiveIntensity={night ? 1.5 : 0.65} />
        </mesh>
      </group>

      {/* 3. City General Hospital (South Central) */}
      <group position={[72, 0, 206]}>
        <mesh position={[0, 10, 0]}>
          <boxGeometry args={[42, 20, 22]} />
          <meshStandardMaterial color="#F1F5F9" emissive={night ? '#DCEAF5' : '#000000'} emissiveIntensity={night ? 0.35 : 0} roughness={0.45} />
        </mesh>
        {/* Ambulance Canopy & Red Cross */}
        <mesh position={[0, 3.8, -12.6]}>
          <boxGeometry args={[14, 0.5, 5]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={night ? 1.4 : 0.2} />
        </mesh>
        <mesh position={[0, 15.5, -11.15]}>
          <boxGeometry args={[5.5, 1.4, 0.2]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={night ? 2.4 : 0.5} />
        </mesh>
        <mesh position={[0, 15.5, -11.15]}>
          <boxGeometry args={[1.4, 5.5, 0.2]} />
          <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={night ? 2.4 : 0.5} />
        </mesh>
        <Text position={[0, 11.2, -11.18]} rotation={[0, Math.PI, 0]} fontSize={1.5} color="#0F172A" anchorX="center" anchorY="middle" fontWeight="bold">
          CITY HOSPITAL
        </Text>
      </group>

      {/* 4. International School & Sports Pitch */}
      <group position={[182, 0, 206]}>
        <mesh position={[-12, 6, 0]}>
          <boxGeometry args={[32, 12, 18]} />
          <meshStandardMaterial color="#E2E8F0" emissive={night ? '#FFF3D6' : '#000000'} emissiveIntensity={night ? 0.3 : 0} roughness={0.5} />
        </mesh>
        <mesh position={[-12, 12.2, 0]}>
          <boxGeometry args={[33, 0.6, 19]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.6} />
        </mesh>
        <mesh position={[16, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 28]} />
          <meshStandardMaterial color={night ? '#165532' : '#16A34A'} roughness={0.85} />
        </mesh>
        <mesh position={[16, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.05, 24]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>

      {/* 5. Luxury Villa & Townhouse Enclave (South-West Quadrant) */}
      {[-234, -210, -186].map((vx) =>
        [192, 222].map((vz) => (
          <group key={`vl-${vx}-${vz}`} position={[vx, 0, vz]}>
            <mesh position={[0, 3.2, 0]}>
              <boxGeometry args={[12, 6.4, 11]} />
              <meshStandardMaterial color="#F1F5F9" emissive={night ? '#FFECC2' : '#000000'} emissiveIntensity={night ? 0.32 : 0} roughness={0.5} />
            </mesh>
            <mesh position={[0, 7.6, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[9.2, 3.2, 4]} />
              <meshStandardMaterial color="#7C2D12" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[18, 18]} />
              <meshStandardMaterial color={night ? '#143322' : '#2E7D46'} roughness={0.95} />
            </mesh>
          </group>
        ))
      )}

      {/* 6. Central Corporate Reflecting Park cleanly centered between PARALLEL HQ (X=-86) & Factory (X=+136)! */}
      <group position={[-4, 0.02, 2]} name="central-corporate-park">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[58, 66]} />
          <meshStandardMaterial color={night ? '#123120' : '#2E7D46'} roughness={0.95} />
        </mesh>
        {/* Geometric granite cross walkways */}
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[56, 3.8]} />
          <meshStandardMaterial color="#475569" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 64]} />
          <meshStandardMaterial color="#475569" roughness={0.62} />
        </mesh>
        {/* Rectangular architectural reflecting mirror pool */}
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[28, 0.24, 18]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[25.8, 15.8]} />
          <meshPhysicalMaterial color="#0A4F78" roughness={0.05} metalness={0.22} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.2, 3.6, 32]} />
          <meshStandardMaterial color="#38BDF8" emissive="#00C8FF" emissiveIntensity={night ? 1.8 : 0.4} />
        </mesh>
      </group>

      {/* Low Scenic Civic Fountain Plaza directly opposite HQ Main Gate (X = -86, Z = 134) */}
      <group position={[-86, 0.03, 134]} name="hq-opposite-civic-plaza">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[62, 42]} />
          <meshStandardMaterial color={night ? '#1F2F42' : '#CBD5E1'} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[7.5, 8.0, 0.35, 32]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[6.9, 32]} />
          <meshPhysicalMaterial color="#0284C7" roughness={0.05} clearcoat={1} />
        </mesh>
      </group>
    </group>
  );
};

// === INSTANCED MULTI-SPECIES CITY TREES (6 draw calls total for ~300 trees!) ===
const InstancedCityTrees: React.FC<{ night: boolean }> = ({ night }) => {
  const bTrunk = useRef<THREE.InstancedMesh>(null);
  const bCrown = useRef<THREE.InstancedMesh>(null);
  const pTrunk = useRef<THREE.InstancedMesh>(null);
  const pCrown = useRef<THREE.InstancedMesh>(null);

  const { broad, pines } = useMemo(() => {
    const b: Array<[number, number, number]> = [];
    const p: Array<[number, number, number]> = [];
    // Avenues trees along Z=97, Z=168, Z=248, Z=-194 (skip ALL N-S cross-avenue junctions including new North District!)
    for (let x = -280; x <= 340; x += 28) {
      if (Math.abs(x + 158) < 13 || Math.abs(x - 16) < 13 || Math.abs(x - 128) < 13 || Math.abs(x - 246) < 13) continue;
      if (!(x > -112 && x < -44)) {
        b.push([x, 0, 108]);
      }
      b.push([x, 0, 158], [x, 0, 178]);
      p.push([x, 0, 238], [x, 0, 258], [x, 0, -206]);
      if (Math.abs(x + 96) >= 14) {
        p.push([x, 0, -184]);
      }
    }
    // Symmetrical corporate park groves cleanly around [-4, 2] (ZERO overlap with HQ or Factory!)
    for (const [tx, tz] of [
      [-26, -24], [-14, -24], [6, -24], [18, -24],
      [-26, 28], [-14, 28], [6, 28], [18, 28],
      [-28, 2], [20, 2]
    ]) {
      b.push([tx, 0, tz]);
    }
    // Outer ring framing skyline & Factory greenbelt
    for (let z = -220; z <= 260; z += 36) {
      p.push([-322, 0, z], [388, 0, z]);
    }
    return { broad: b, pines: p };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    broad.forEach(([x, y, z], i) => {
      const s = 0.92 + (i % 4) * 0.16;
      dummy.position.set(x, y + 1.5 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.updateMatrix();
      bTrunk.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 3.9 * s, z);
      dummy.scale.set(s * 1.25, s * 1.05, s * 1.25);
      dummy.updateMatrix();
      bCrown.current?.setMatrixAt(i, dummy.matrix);
    });
    pines.forEach(([x, y, z], i) => {
      const s = 0.95 + (i % 4) * 0.18;
      dummy.position.set(x, y + 1.3 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      pTrunk.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 4.2 * s, z);
      dummy.scale.set(s, s * 1.25, s);
      dummy.updateMatrix();
      pCrown.current?.setMatrixAt(i, dummy.matrix);
    });
    [bTrunk, bCrown, pTrunk, pCrown].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [broad, pines]);

  return (
    <group name="city-instanced-trees">
      <instancedMesh ref={bTrunk} args={[undefined, undefined, broad.length]}>
        <cylinderGeometry args={[0.16, 0.28, 3.0, 6]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={bCrown} args={[undefined, undefined, broad.length]}>
        <dodecahedronGeometry args={[1.6, 0]} />
        <meshStandardMaterial color={night ? '#123A24' : '#1E6B3E'} roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={pTrunk} args={[undefined, undefined, pines.length]}>
        <cylinderGeometry args={[0.14, 0.24, 2.6, 6]} />
        <meshStandardMaterial color="#4A2E1B" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={pCrown} args={[undefined, undefined, pines.length]}>
        <coneGeometry args={[1.55, 4.8, 7]} />
        <meshStandardMaterial color={night ? '#0E2E20' : '#0F5132'} roughness={0.84} />
      </instancedMesh>
    </group>
  );
};

// === INSTANCED STREET LAMPS (2 draw calls, ZERO pointLight cost!) ===
const InstancedCityLamps: React.FC<{ night: boolean }> = ({ night }) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  const positions = useMemo<Array<[number, number, number]>>(() => {
    const arr: Array<[number, number, number]> = [];
    for (const az of [97, 168, 248, -194]) {
      for (let x = -280; x <= 340; x += 36) {
        arr.push([x, 0, az - 9.2], [x, 0, az + 9.2]);
      }
    }
    return arr;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 3.0, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 6.1, z);
      dummy.scale.set(1.2, 0.7, 1.2);
      dummy.updateMatrix();
      bulbRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (bulbRef.current) bulbRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group name="city-instanced-lamps">
      <instancedMesh ref={poleRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.08, 0.14, 6.0, 6]} />
        <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[0.34, 8, 8]} />
        <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={night ? 3.2 : 0.3} />
      </instancedMesh>
    </group>
  );
};

// === COLLISION-FREE CITY TRAFFIC (Cars, Taxis, Transit Buses & Factory Trucks!) ===
const MovingVehicle: React.FC<{
  axis: 'x' | 'z';
  fixed: number;
  dir: 1 | -1;
  start: number;
  min: number;
  max: number;
  speed: number;
  color: string;
  variant: ProceduralCarVariant;
  night: boolean;
}> = ({ axis, fixed, dir, start, min, max, speed, color, variant, night }) => {
  const ref = useRef<THREE.Group>(null);
  const p = useRef(start);
  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    p.current += dir * speed * Math.min(delta, 0.05);
    if (dir === 1 && p.current > max) p.current = min;
    if (dir === -1 && p.current < min) p.current = max;
    if (axis === 'x') ref.current.position.x = p.current;
    else ref.current.position.z = p.current;
  });
  return (
    <group
      ref={ref}
      position={axis === 'x' ? [start, 0.06, fixed] : [fixed, 0.06, start]}
      rotation={[0, axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI, 0]}
    >
      <CarModel3D color={color} variant={variant} detail="low" scale={0.95} headlightsOn={night} />
    </group>
  );
};

const MovingBusOrTruck: React.FC<{
  z: number;
  dir: 1 | -1;
  startX: number;
  color: string;
  isTruck?: boolean;
  night: boolean;
}> = ({ z, dir, startX, color, isTruck = false, night }) => {
  const ref = useRef<THREE.Group>(null);
  const x = useRef(startX);
  useFrame((_, delta) => {
    if (!ref.current || document.hidden) return;
    x.current += dir * (isTruck ? 7.4 : 8.2) * Math.min(delta, 0.05);
    if (dir === 1 && x.current > 350) x.current = -310;
    if (dir === -1 && x.current < -310) x.current = 350;
    ref.current.position.x = x.current;
  });

  return (
    <group ref={ref} position={[startX, 0.1, z]} rotation={[0, dir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <mesh position={[0, isTruck ? 1.85 : 1.4, isTruck ? -1.4 : 0]}>
        <boxGeometry args={[2.5, isTruck ? 2.8 : 2.35, isTruck ? 8.2 : 9.6]} />
        <meshStandardMaterial color={color} metalness={0.32} roughness={0.36} />
      </mesh>
      {isTruck && (
        <mesh position={[0, 1.35, 3.8]} material={_darkMetalMat}>
          <boxGeometry args={[2.4, 2.2, 2.4]} />
        </mesh>
      )}
      {!isTruck && (
        <mesh position={[0, 1.75, 0]}>
          <boxGeometry args={[2.54, 0.9, 8.6]} />
          <meshStandardMaterial color="#0A1424" emissive={night ? '#FEF08A' : '#000000'} emissiveIntensity={night ? 0.5 : 0} />
        </mesh>
      )}
    </group>
  );
};

export const SurroundingCity3D: React.FC<SurroundingCity3DProps> = React.memo(({ night, quality = 'balanced' }) => {
  const asphaltTex = useMemo(() => getAsphaltTexture(30, 2), []);
  const stoneTex = useMemo(() => getStonePavingTexture(16, 16), []);

  return (
    <group name="surrounding-modern-city">
      {/* === 1. MULTI-TIER EAST-WEST AVENUES === */}
      {[168, 248, -194, -270].map((az) => (
        <group key={`ew-${az}`} position={[30, 0.02, az]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[760, az === -194 ? 16 : 14]} />
            <meshStandardMaterial
              map={asphaltTex}
              color={night ? '#1E2735' : '#28313E'}
              roughness={night ? 0.46 : 0.86}
              metalness={night ? 0.15 : 0.02}
            />
          </mesh>
          <mesh position={[0, 0.04, -9.2]} material={_sidewalkMat}>
            <boxGeometry args={[760, 0.08, 4.4]} />
          </mesh>
          <mesh position={[0, 0.04, 9.2]} material={_sidewalkMat}>
            <boxGeometry args={[760, 0.08, 4.4]} />
          </mesh>
          {[-0.24, 0.24].map((dz) => (
            <mesh key={dz} position={[0, 0.025, dz]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowLineMat}>
              <planeGeometry args={[740, 0.18]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === 2. NORTH-SOUTH CROSS AVENUES (collision-free around BOTH HQ & Factory, joined to North Urban District!) === */}
      {[
        { x: -260, zc: 0, len: 620 },
        { x: -158, zc: 0, len: 620 },
        { x: 16, zc: 185, len: 210 },
        { x: 128, zc: 185, len: 210 },
        { x: 246, zc: 45, len: 490 },
        { x: 322, zc: 0, len: 620 }
      ].map((r) => (
        <group key={`ns-${r.x}`} position={[r.x, 0.019, r.zc]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={_asphaltMat}>
            <planeGeometry args={[14, r.len]} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowLineMat}>
            <planeGeometry args={[0.2, r.len - 10]} />
          </mesh>
        </group>
      ))}

      {/* Roundabouts at major East–West / North–South junctions */}
      {[
        [-158, 97], [16, 97], [128, 97], [16, 168], [128, 168]
      ].map(([rx, rz]) => (
        <group key={`rb-${rx}-${rz}`} position={[rx, 0.04, rz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={_asphaltMat}>
            <circleGeometry args={[12.5, 28]} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[5.2, 5.6, 0.36, 24]} />
            <meshStandardMaterial color={night ? '#123120' : '#2E7D46'} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.3, 5.7, 24]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={night ? 1.8 : 0.4} />
          </mesh>
        </group>
      ))}

      {/* Pedestrian Crosswalks along Corporate Boulevard Z = 97 */}
      {[-130, -24, 96, 168].map((cx) => (
        <group key={`cw-${cx}`} position={[cx, 0.04, 97]}>
          {[-6.5, -4, -1.5, 1, 3.5, 6].map((dz) => (
            <mesh key={dz} position={[0, 0, dz]} rotation={[-Math.PI / 2, 0, 0]} material={_whiteLineMat}>
              <planeGeometry args={[3.2, 0.7]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Paved Commercial Plaza Base Pads (no raw dirt gaps under shops/mall!) */}
      <mesh position={[-208, -0.02, 134]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[86, 54]} />
        <meshStandardMaterial map={stoneTex} color="#475569" roughness={0.75} />
      </mesh>
      <mesh position={[72, -0.02, 134]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[102, 48]} />
        <meshStandardMaterial map={stoneTex} color="#475569" roughness={0.75} />
      </mesh>

      {/* === 3. ALL 56+ VARIED SURROUNDING BUILDINGS === */}
      {CITY_BUILDINGS.map((spec) => (
        <DetailedBuilding key={spec.id} spec={spec} night={night} quality={quality} />
      ))}

      {/* === 4. CIVIC LANDMARKS, HOSPITAL, SCHOOL, MALL, HOTEL, VILLAS & CENTRAL PARK === */}
      <CityLandmarks night={night} />

      {/* === 5. INSTANCED MULTI-SPECIES CITY TREES === */}
      <InstancedCityTrees night={night} />
      {/* Note: Old un-lit InstancedCityLamps & un-synced vehicles replaced by CityLightingAndTraffic3D (5 lamp styles + road light pools + synced traffic lights + 28 smart stopping vehicles)! */}
    </group>
  );
});
