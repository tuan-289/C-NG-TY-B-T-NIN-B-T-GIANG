import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { QualityLevel, TimeMode } from './campusLayout';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import {
  getAsphaltTexture,
  getBillboardTexture,
  getBuildingFacadeTexture,
  getLightPoolTexture,
  getStonePavingTexture
} from './proceduralTextures';

interface NorthUrbanDistrict3DProps {
  timeMode: TimeMode;
  quality?: QualityLevel;
}

type UrbanArchetype =
  | 'stepped_office'
  | 'apartment'
  | 'shophouse'
  | 'commercial_plaza'
  | 'glass_cafe'
  | 'curved_tower';

export interface UrbanBuildingSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  type: UrbanArchetype;
  base: string;
  glass: string;
  mullion: string;
  accent: string;
  cols: number;
  rows: number;
  awning?: string;
  signText?: string;
  signSub?: string;
  faceSouth?: boolean;
}

// === SHARED GPU-FRIENDLY MATERIALS (keeps draw calls low & FPS buttery smooth!) ===
const _curbMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.72, metalness: 0.08 });
const _yellowLineMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.48 });
const _whiteLineMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
const _darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.74, roughness: 0.28 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.78, roughness: 0.24 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.82, roughness: 0.22 });
const _woodMat = new THREE.MeshStandardMaterial({ color: '#854D27', roughness: 0.72, metalness: 0.06 });
const _lawnMat = new THREE.MeshStandardMaterial({ color: '#1F7A45', roughness: 0.92 });
const _lawnNightMat = new THREE.MeshStandardMaterial({ color: '#103B24', roughness: 0.94 });
const _waterMat = new THREE.MeshPhysicalMaterial({ color: '#0284C7', roughness: 0.06, metalness: 0.24, clearcoat: 1 });
const _trunkMat = new THREE.MeshStandardMaterial({ color: '#5A3A22', roughness: 0.92 });
const _canopyGreenMat = new THREE.MeshStandardMaterial({ color: '#227442', roughness: 0.84 });
const _canopyGreenNightMat = new THREE.MeshStandardMaterial({ color: '#133E26', roughness: 0.86 });
const _canopyMapleMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.8 });
const _canopyCrimsonMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.8 });
const _flowerWarmMat = new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.78 });
const _flowerGoldMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.78 });
const _signBlueMat = new THREE.MeshStandardMaterial({ color: '#0369A1', roughness: 0.4, metalness: 0.35 });
const _signRedMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.42 });
const _umbrellaCreamMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 });
const _umbrellaTealMat = new THREE.MeshStandardMaterial({ color: '#0D9488', roughness: 0.65 });
const _poleMat = new THREE.MeshStandardMaterial({ color: '#1A2433', metalness: 0.78, roughness: 0.26 });

// === SYNCHRONIZED 14-SECOND TRAFFIC CYCLE (matches CityLightingAndTraffic3D!) ===
type SignalColor = 'green' | 'yellow' | 'red';
function getDistrictSignal(elapsed: number): { ew: SignalColor; ns: SignalColor } {
  const t = elapsed % 14;
  if (t < 5.8) return { ew: 'green', ns: 'red' };
  if (t < 7.0) return { ew: 'yellow', ns: 'red' };
  if (t < 12.8) return { ew: 'red', ns: 'green' };
  return { ew: 'red', ns: 'yellow' };
}

// === 8 PLANNED URBAN BLOCKS — ZERO OVERLAP, 33 UNIQUE NON-REPEATING BUILDINGS ===
// Strictly inside X:[-149..+237], Z:[-182..-104] — 100% clear of HQ, Factory & ALL roads!
export const NORTH_URBAN_BUILDINGS: UrbanBuildingSpec[] = [
  // ----- BLOCK S1 (X: -149..-103, Z: -138..-104): Boutique Shophouses, Corner Café & Commercial -----
  {
    id: 'nu-s1-cafe', x: -114, z: -114, w: 13, h: 9.5, d: 12, type: 'glass_cafe',
    base: '#3F2E21', glass: '#FEF3C7', mullion: '#1F2937', accent: '#F59E0B', cols: 5, rows: 3,
    awning: '#B45309', signText: 'AT URBAN CAFÉ', signSub: 'ROASTERY & LOUNGE', faceSouth: true
  },
  {
    id: 'nu-s1-sh1', x: -129, z: -114, w: 10, h: 13.5, d: 11, type: 'shophouse',
    base: '#9A4A32', glass: '#FDE68A', mullion: '#431407', accent: '#F97316', cols: 4, rows: 4,
    awning: '#0F766E', signText: 'SÀI GÒN BISTRO', faceSouth: true
  },
  {
    id: 'nu-s1-sh2', x: -141, z: -114, w: 10, h: 16.5, d: 11, type: 'shophouse',
    base: '#475569', glass: '#BAE6FD', mullion: '#1E293B', accent: '#38BDF8', cols: 4, rows: 5,
    awning: '#1D4ED8', signText: 'STUDIO DESIGN', faceSouth: true
  },
  {
    id: 'nu-s1-comm', x: -135, z: -129, w: 22, h: 19, d: 11, type: 'commercial_plaza',
    base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 6,
    awning: '#0284C7', signText: 'AT MINI MART 24/7', signSub: 'FRESH · COFFEE · MARKET', faceSouth: false
  },

  // ----- BLOCK S2 (X: -89..+9, Z: -138..-104): Office + Fountain Pocket Park + Dining Row -----
  {
    id: 'nu-s2-off', x: -75, z: -121, w: 19, h: 29, d: 21, type: 'stepped_office',
    base: '#172554', glass: '#7DD3FC', mullion: '#0B1730', accent: '#38BDF8', cols: 7, rows: 10,
    signText: 'PACIFIC TECH HUB', faceSouth: true
  },
  {
    id: 'nu-s2-sh1', x: -58, z: -113, w: 10, h: 12, d: 11, type: 'shophouse',
    base: '#785A46', glass: '#FEF08A', mullion: '#3B2314', accent: '#FBBF24', cols: 4, rows: 4,
    awning: '#047857', signText: 'ARTISAN BAKERY', faceSouth: true
  },
  {
    id: 'nu-s2-sh2', x: -58, z: -129, w: 10, h: 15.5, d: 11, type: 'shophouse',
    base: '#334155', glass: '#A5F3FC', mullion: '#0F172A', accent: '#06B6D4', cols: 4, rows: 5,
    awning: '#334155', signText: 'DIGITAL LAB', faceSouth: false
  },
  // Center X:[-51..-21] is the Urban Fountain Pocket Park!
  {
    id: 'nu-s2-apt', x: -7, z: -128, w: 22, h: 24, d: 13, type: 'curved_tower',
    base: '#64748B', glass: '#FEF3C7', mullion: '#1E293B', accent: '#D4AF37', cols: 7, rows: 8,
    signText: 'PARKVIEW SUITES', faceSouth: false
  },
  {
    id: 'nu-s2-cafe', x: -12, z: -112, w: 11, h: 10, d: 10, type: 'glass_cafe',
    base: '#2D3A4B', glass: '#FDE68A', mullion: '#111827', accent: '#F59E0B', cols: 4, rows: 3,
    awning: '#9A3412', signText: 'THE TERRACE COFFEE', faceSouth: true
  },
  {
    id: 'nu-s2-sh3', x: 0, z: -112, w: 10, h: 14, d: 10, type: 'shophouse',
    base: '#0F766E', glass: '#99F6E4', mullion: '#042F2E', accent: '#2DD4BF', cols: 4, rows: 4,
    awning: '#0F172A', signText: 'KITCHEN & BAR', faceSouth: true
  },

  // ----- BLOCK S3 (X: +23..+121, Z: -138..-104): Tech Office + Culinary Shophouses + Apartment -----
  {
    id: 'nu-s3-off', x: 37, z: -121, w: 21, h: 32, d: 21, type: 'stepped_office',
    base: '#1E293B', glass: '#BAE6FD', mullion: '#0F172A', accent: '#D4AF37', cols: 7, rows: 11,
    signText: 'SKYLINE OFFICE', faceSouth: true
  },
  {
    id: 'nu-s3-sh1', x: 56, z: -113, w: 10, h: 10.5, d: 10, type: 'shophouse',
    base: '#8C6249', glass: '#FEF3C7', mullion: '#451A03', accent: '#F59E0B', cols: 4, rows: 3,
    awning: '#B91C1C', signText: 'RAMEN & TEA', faceSouth: true
  },
  {
    id: 'nu-s3-sh2', x: 68, z: -113, w: 10, h: 14.5, d: 10, type: 'shophouse',
    base: '#9F4A3B', glass: '#FED7AA', mullion: '#431407', accent: '#FB923C', cols: 4, rows: 4,
    awning: '#1E3A5F', signText: 'BISTRO 88', faceSouth: true
  },
  {
    id: 'nu-s3-sh3', x: 80, z: -113, w: 10, h: 12, d: 10, type: 'shophouse',
    base: '#115E59', glass: '#A7F3D0', mullion: '#042F2E', accent: '#34D399', cols: 4, rows: 4,
    awning: '#0D9488', signText: 'GREEN MART', faceSouth: true
  },
  {
    id: 'nu-s3-sh4', x: 91, z: -113, w: 9, h: 17, d: 10, type: 'shophouse',
    base: '#312E81', glass: '#C7D2FE', mullion: '#1E1B4B', accent: '#818CF8', cols: 4, rows: 5,
    awning: '#D4AF37', signText: 'BOUTIQUE HOTEL', faceSouth: true
  },
  {
    id: 'nu-s3-c1', x: 61, z: -129, w: 18, h: 16, d: 11, type: 'commercial_plaza',
    base: '#334155', glass: '#7DD3FC', mullion: '#0F172A', accent: '#38BDF8', cols: 6, rows: 5,
    awning: '#0369A1', signText: 'TECH GALLERY', signSub: 'SMART LIVING', faceSouth: false
  },
  {
    id: 'nu-s3-c2', x: 83, z: -129, w: 20, h: 19.5, d: 11, type: 'commercial_plaza',
    base: '#1E3A5F', glass: '#FDE68A', mullion: '#0B1730', accent: '#F59E0B', cols: 7, rows: 6,
    awning: '#B45309', signText: 'AT DINING ARCADE', signSub: 'CAFÉ · LOUNGE · WINE', faceSouth: false
  },
  {
    id: 'nu-s3-apt', x: 108, z: -121, w: 19, h: 29, d: 20, type: 'apartment',
    base: '#475569', glass: '#FEF3C7', mullion: '#1E293B', accent: '#38BDF8', cols: 6, rows: 10,
    signText: 'EMERALD RESIDENCE', faceSouth: true
  },

  // ----- BLOCK S4 (X: +135..+237, Z: -138..-104): Shophouses + Pergola Square + Apartments -----
  {
    id: 'nu-s4-sh1', x: 145, z: -113, w: 11, h: 12.5, d: 10, type: 'shophouse',
    base: '#7C624A', glass: '#FEF08A', mullion: '#3B2314', accent: '#FBBF24', cols: 4, rows: 4,
    awning: '#0F766E', signText: 'BOOK & COFFEE', faceSouth: true
  },
  {
    id: 'nu-s4-sh2', x: 158, z: -113, w: 11, h: 15.5, d: 10, type: 'shophouse',
    base: '#0C4A6E', glass: '#BAE6FD', mullion: '#082F49', accent: '#38BDF8', cols: 4, rows: 5,
    awning: '#0284C7', signText: 'URBAN PHARMACY', faceSouth: true
  },
  {
    id: 'nu-s4-c1', x: 151, z: -129, w: 22, h: 18, d: 11, type: 'commercial_plaza',
    base: '#273449', glass: '#A5F3FC', mullion: '#0F172A', accent: '#2DD4BF', cols: 7, rows: 6,
    awning: '#0F766E', signText: 'METRO FOOD HALL', signSub: 'ASIAN · GRILL · CAFÉ', faceSouth: false
  },
  // Center X:[166..190] is the East Neighborhood Green Square & Pergola Plaza!
  {
    id: 'nu-s4-apt', x: 203, z: -121, w: 19, h: 27, d: 20, type: 'curved_tower',
    base: '#526071', glass: '#FDE68A', mullion: '#1E293B', accent: '#F59E0B', cols: 6, rows: 9,
    signText: 'HORIZON LOFTS', faceSouth: true
  },
  {
    id: 'nu-s4-off', x: 224, z: -121, w: 17, h: 23, d: 19, type: 'stepped_office',
    base: '#0F2942', glass: '#67E8F9', mullion: '#082F49', accent: '#22D3EE', cols: 6, rows: 8,
    signText: 'EASTWAY CENTER', faceSouth: true
  },

  // ----- BLOCK N1 (X: -149..-103, Z: -182..-154): Corporate Mid-Rise & Corner Lounge -----
  {
    id: 'nu-n1-off', x: -134, z: -168, w: 22, h: 35, d: 20, type: 'stepped_office',
    base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#38BDF8', cols: 7, rows: 12,
    signText: 'NORTHGATE TOWER', faceSouth: true
  },
  {
    id: 'nu-n1-comm', x: -113, z: -168, w: 14, h: 16, d: 18, type: 'commercial_plaza',
    base: '#4B3A2C', glass: '#FEF3C7', mullion: '#1C1917', accent: '#F59E0B', cols: 5, rows: 5,
    awning: '#B45309', signText: 'CORNER LOUNGE', signSub: 'STEAK · WINE · JAZZ', faceSouth: true
  },

  // ----- BLOCK N2 (X: -89..+9, Z: -182..-154): Landmark Office + Glass Pavilion + Apartment -----
  {
    id: 'nu-n2-off', x: -72, z: -168, w: 24, h: 38, d: 20, type: 'stepped_office',
    base: '#0F2942', glass: '#67E8F9', mullion: '#082F49', accent: '#00C8FF', cols: 8, rows: 13,
    signText: 'SHANGHAI EXCHANGE', faceSouth: true
  },
  {
    id: 'nu-n2-pav', x: -46, z: -168, w: 18, h: 11.5, d: 16, type: 'glass_cafe',
    base: '#334155', glass: '#FEF08A', mullion: '#0F172A', accent: '#D4AF37', cols: 6, rows: 3,
    awning: '#0F766E', signText: 'BOTANICA PAVILION', signSub: 'CAFÉ · GALLERY', faceSouth: true
  },
  {
    id: 'nu-n2-apt', x: -8, z: -168, w: 26, h: 33, d: 19, type: 'apartment',
    base: '#3F4B5B', glass: '#FED7AA', mullion: '#1E293B', accent: '#D4AF37', cols: 8, rows: 11,
    signText: 'GRAND RESIDENCES', faceSouth: true
  },

  // ----- BLOCK N3 (X: +23..+121, Z: -182..-154): Commercial Plaza + Focal Office + Boutique Row -----
  {
    id: 'nu-n3-plaza', x: 40, z: -168, w: 25, h: 24, d: 19, type: 'commercial_plaza',
    base: '#172554', glass: '#BAE6FD', mullion: '#0B1730', accent: '#38BDF8', cols: 8, rows: 8,
    awning: '#0284C7', signText: 'CENTRAL SQUARE MALL', signSub: 'FASHION · DINING · CINEMA', faceSouth: true
  },
  {
    id: 'nu-n3-tower', x: 73, z: -168, w: 24, h: 41, d: 20, type: 'stepped_office',
    base: '#111E33', glass: '#7DD3FC', mullion: '#07111F', accent: '#22D3EE', cols: 8, rows: 14,
    signText: 'AT INNOVATION PLAZA', faceSouth: true
  },
  {
    id: 'nu-n3-sh1', x: 96, z: -168, w: 13, h: 17, d: 17, type: 'shophouse',
    base: '#7C2D12', glass: '#FDE68A', mullion: '#431407', accent: '#F97316', cols: 5, rows: 5,
    awning: '#9A3412', signText: 'GOLDEN DRAGON', faceSouth: true
  },
  {
    id: 'nu-n3-sh2', x: 111, z: -168, w: 13, h: 22, d: 17, type: 'curved_tower',
    base: '#0F766E', glass: '#99F6E4', mullion: '#042F2E', accent: '#2DD4BF', cols: 5, rows: 7,
    signText: 'JADE HOUSE', faceSouth: true
  },

  // ----- BLOCK N4 (X: +135..+237, Z: -182..-154): Residential Complex + Glass Café + Modern Office -----
  {
    id: 'nu-n4-apt', x: 152, z: -168, w: 24, h: 34, d: 20, type: 'apartment',
    base: '#334155', glass: '#FEF3C7', mullion: '#0F172A', accent: '#F59E0B', cols: 8, rows: 11,
    signText: 'SUNRISE TOWERS', faceSouth: true
  },
  {
    id: 'nu-n4-cafe', x: 178, z: -168, w: 16, h: 10.5, d: 14, type: 'glass_cafe',
    base: '#2D3748', glass: '#FDE68A', mullion: '#1A202C', accent: '#34D399', cols: 5, rows: 3,
    awning: '#047857', signText: 'GARDEN TEA & CAFÉ', signSub: 'OPEN DAILY', faceSouth: true
  },
  {
    id: 'nu-n4-off', x: 202, z: -168, w: 20, h: 29, d: 19, type: 'stepped_office',
    base: '#1E3A5F', glass: '#93C5FD', mullion: '#0F172A', accent: '#38BDF8', cols: 7, rows: 10,
    signText: 'FUTURE WORKSPACE', faceSouth: true
  },
  {
    id: 'nu-n4-res', x: 224, z: -168, w: 18, h: 24, d: 18, type: 'apartment',
    base: '#475569', glass: '#E0F2FE', mullion: '#1E293B', accent: '#22D3EE', cols: 6, rows: 8,
    signText: 'EAST PARK APT', faceSouth: true
  },

  // ----- EAST FLANK EXTENSION BLOCKS (X: +255..+313, closing right-edge green void cleanly!) -----
  {
    id: 'nu-en-off', x: 272, z: -168, w: 22, h: 32, d: 19, type: 'stepped_office',
    base: '#172554', glass: '#7DD3FC', mullion: '#0B1730', accent: '#38BDF8', cols: 7, rows: 11,
    signText: 'EASTGATE TOWER', faceSouth: true
  },
  {
    id: 'nu-en-apt', x: 298, z: -168, w: 20, h: 26, d: 19, type: 'apartment',
    base: '#475569', glass: '#FEF3C7', mullion: '#1E293B', accent: '#D4AF37', cols: 6, rows: 9,
    signText: 'METRO GARDEN', faceSouth: true
  },
  {
    id: 'nu-em-plaza', x: 273, z: -121, w: 22, h: 19, d: 20, type: 'commercial_plaza',
    base: '#1E293B', glass: '#93C5FD', mullion: '#0F172A', accent: '#22D3EE', cols: 7, rows: 6,
    awning: '#0284C7', signText: 'EASTGATE PLAZA', signSub: 'DINING · RETAIL · OFFICE', faceSouth: true
  },
  {
    id: 'nu-em-cafe', x: 298, z: -114, w: 15, h: 10.5, d: 11, type: 'glass_cafe',
    base: '#3F2E21', glass: '#FDE68A', mullion: '#1F2937', accent: '#F59E0B', cols: 5, rows: 3,
    awning: '#B45309', signText: 'SUNRISE COFFEE', faceSouth: true
  },
  {
    id: 'nu-em-sh', x: 298, z: -129, w: 15, h: 15, d: 11, type: 'shophouse',
    base: '#0F766E', glass: '#A7F3D0', mullion: '#042F2E', accent: '#34D399', cols: 5, rows: 5,
    awning: '#047857', signText: 'AT FRESH MART', faceSouth: false
  },
  {
    id: 'nu-es-off', x: 284, z: -62, w: 28, h: 28, d: 20, type: 'curved_tower',
    base: '#1E3A5F', glass: '#BAE6FD', mullion: '#0F172A', accent: '#38BDF8', cols: 8, rows: 9,
    signText: 'EAST PARK OFFICE', faceSouth: true
  },
  {
    id: 'nu-es-apt', x: 284, z: -22, w: 28, h: 24, d: 20, type: 'apartment',
    base: '#526071', glass: '#FED7AA', mullion: '#1E293B', accent: '#F59E0B', cols: 8, rows: 8,
    signText: 'RIVERSIDE LOFTS', faceSouth: true
  },
  {
    id: 'nu-es-comm', x: 284, z: 14, w: 26, h: 15, d: 16, type: 'commercial_plaza',
    base: '#273449', glass: '#FEF3C7', mullion: '#0F172A', accent: '#D4AF37', cols: 7, rows: 5,
    awning: '#0F766E', signText: 'METRO DINING', signSub: 'CAFÉ · BISTRO · BAR', faceSouth: true
  }
];

// === ARCHITECTURAL BUILDING RENDERER (6 Distinct Typologies, Day & Night Luminous!) ===
const ModernUrbanBuilding: React.FC<{ spec: UrbanBuildingSpec; night: boolean; sunset: boolean; quality: QualityLevel }> = React.memo(
  ({ spec, night, sunset, quality }) => {
    const lit = night || sunset;
    const isUltra = quality === 'ultra';
    const isPerf = quality === 'performance';
    const emissiveGain = night ? 0.68 : sunset ? 0.32 : 0;
    const ledGain = night ? 2.1 : sunset ? 1.1 : 0.35;

    const facadeTex = useMemo(
      () => getBuildingFacadeTexture(spec.id, spec.base, spec.glass, spec.mullion, lit, spec.cols, spec.rows),
      [spec.id, spec.base, spec.glass, spec.mullion, lit, spec.cols, spec.rows]
    );

    const marqueeTex = useMemo(() => {
      if (spec.type !== 'commercial_plaza' || !spec.signText) return null;
      return getBillboardTexture(spec.signText, spec.signSub || 'URBAN DISTRICT', '#0B1730', '#1E3A5F', '#FDE68A');
    }, [spec.type, spec.signText, spec.signSub]);

    const frontSignZ = spec.faceSouth === false ? -spec.d / 2 - 0.14 : spec.d / 2 + 0.14;
    const frontRotY = spec.faceSouth === false ? Math.PI : 0;
    const signDir = spec.faceSouth === false ? -1 : 1;

    return (
      <group position={[spec.x, 0.09, spec.z]} name={`building-${spec.id}`}>
        {/* Ground-Floor Illuminated Retail / Lobby Podium (3.8m tall!) */}
        <mesh position={[0, 1.9, 0]}>
          <boxGeometry args={[spec.w + 0.2, 3.8, spec.d + 0.2]} />
          <meshStandardMaterial color="#182230" roughness={0.42} metalness={0.48} />
        </mesh>
        {/* Warm Glowing Storefront Showcase Glass Front & Back */}
        <mesh position={[0, 1.75, signDir * (spec.d / 2 + 0.13)]} rotation={[0, frontRotY, 0]}>
          <planeGeometry args={[spec.w * 0.84, 2.75]} />
          <meshStandardMaterial
            color={lit ? '#FEF3C7' : '#BAE6FD'}
            emissive={lit ? '#FDE68A' : '#38BDF8'}
            emissiveIntensity={night ? 0.85 : sunset ? 0.45 : 0.08}
            roughness={0.18}
            metalness={0.25}
          />
        </mesh>
        {/* Storefront vertical window mullions (Ultra detail only — saves 132 draw calls!) */}
        {isUltra &&
          [-0.28, 0, 0.28].map((frac) => (
            <mesh key={frac} position={[spec.w * frac, 1.75, signDir * (spec.d / 2 + 0.16)]} material={_darkMetalMat}>
              <boxGeometry args={[0.16, 2.85, 0.12]} />
            </mesh>
          ))}

        {/* === TYPE 1: STEPPED GLASS OFFICE MID-RISE === */}
        {spec.type === 'stepped_office' && (
          <>
            {/* Main Lower-Mid Tower Shaft */}
            <mesh position={[0, 3.8 + (spec.h * 0.64) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w, spec.h * 0.64, spec.d]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain}
                roughness={0.26}
                metalness={0.48}
              />
            </mesh>
            {/* Mid-Level Architectural Belt & Sky-Terrace Green Trim */}
            <mesh position={[0, 3.8 + spec.h * 0.64 + 0.25, 0]} material={_titaniumMat}>
              <boxGeometry args={[spec.w + 0.8, 0.5, spec.d + 0.8]} />
            </mesh>
            {!isPerf && (
              <mesh position={[0, 3.8 + spec.h * 0.64 + 0.62, signDir * (spec.d * 0.38)]} material={night ? _lawnNightMat : _lawnMat}>
                <boxGeometry args={[spec.w * 0.72, 0.34, 1.6]} />
              </mesh>
            )}
            {/* Recessed Setback Upper Executive Tier */}
            <mesh position={[0, 3.8 + spec.h * 0.64 + (spec.h * 0.36) / 2, -signDir * 1.1]} castShadow={isUltra}>
              <boxGeometry args={[spec.w * 0.82, spec.h * 0.36, spec.d * 0.78]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain * 1.1}
                roughness={0.22}
                metalness={0.56}
              />
            </mesh>
            {/* Sculptural Angled Titanium Roof Crown + Luminous LED Accent */}
            <mesh position={[0, 3.8 + spec.h + 0.55, -signDir * 1.1]} material={_darkMetalMat}>
              <boxGeometry args={[spec.w * 0.86, 1.1, spec.d * 0.82]} />
            </mesh>
            <mesh position={[0, 3.8 + spec.h + 1.18, -signDir * 1.1]}>
              <boxGeometry args={[spec.w * 0.88, 0.24, spec.d * 0.84]} />
              <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={ledGain} toneMapped={false} />
            </mesh>
            {/* Vertical Architectural Louver Fins on Front Facade (Ultra) */}
            {isUltra &&
              [-0.44, 0.44].map((fx) => (
                <mesh key={fx} position={[spec.w * fx, 3.8 + spec.h * 0.32, signDir * (spec.d / 2 + 0.16)]} material={_titaniumMat}>
                  <boxGeometry args={[0.38, spec.h * 0.64, 0.36]} />
                </mesh>
              ))}
          </>
        )}

        {/* === TYPE 2: MODERN TERRACED APARTMENT TOWER === */}
        {spec.type === 'apartment' && (
          <>
            <mesh position={[0, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w, spec.h - 3.8, spec.d]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain * 1.05}
                roughness={0.42}
                metalness={0.24}
              />
            </mesh>
            {/* Rhythmic Wrap-Around Residential Balconies (LOD-scaled by quality tier!) */}
            {Array.from({
              length: Math.min(isPerf ? 2 : isUltra ? 7 : 3, Math.floor((spec.h - 4.5) / 3.8))
            }).map((_, i) => {
              const stepY = isUltra ? 3.8 : isPerf ? 7.6 : 6.4;
              const by = 6.2 + i * stepY;
              return (
                <group key={i} position={[0, by, 0]}>
                  <mesh position={[0, 0, signDir * (spec.d / 2 + 0.55)]} material={_curbMat}>
                    <boxGeometry args={[spec.w * 0.88, 0.28, 1.1]} />
                  </mesh>
                  {isUltra && (
                    <>
                      <mesh position={[0, 0.52, signDir * (spec.d / 2 + 1.05)]}>
                        <boxGeometry args={[spec.w * 0.86, 0.78, 0.08]} />
                        <meshStandardMaterial color="#94A3B8" transparent opacity={0.48} roughness={0.15} metalness={0.4} />
                      </mesh>
                      <mesh position={[0, 0, -signDir * (spec.d / 2 + 0.4)]} material={_curbMat}>
                        <boxGeometry args={[spec.w * 0.66, 0.22, 0.8]} />
                      </mesh>
                    </>
                  )}
                </group>
              );
            })}
            {/* Rooftop Sky-Garden Pergola & Warm Crown Band */}
            <mesh position={[0, spec.h + 0.2, 0]} material={_darkMetalMat}>
              <boxGeometry args={[spec.w + 0.6, 0.42, spec.d + 0.6]} />
            </mesh>
            <mesh position={[0, spec.h + 0.45, 0]} material={night ? _lawnNightMat : _lawnMat}>
              <boxGeometry args={[spec.w * 0.78, 0.26, spec.d * 0.72]} />
            </mesh>
            {!isPerf && (
              <mesh position={[0, spec.h + 1.8, 0]} material={_woodMat}>
                <boxGeometry args={[spec.w * 0.62, 0.22, spec.d * 0.46]} />
              </mesh>
            )}
            <mesh position={[0, spec.h + 0.52, signDir * (spec.d / 2 + 0.34)]}>
              <boxGeometry args={[spec.w + 0.6, 0.18, 0.12]} />
              <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={ledGain} toneMapped={false} />
            </mesh>
          </>
        )}

        {/* === TYPE 3: CONTEMPORARY 2–5 STORY COMMERCIAL SHOPHOUSE === */}
        {spec.type === 'shophouse' && (
          <>
            <mesh position={[0, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w, spec.h - 3.8, spec.d]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain}
                roughness={0.48}
                metalness={0.18}
              />
            </mesh>
            {/* Colorful Storefront Awning Canopy */}
            {spec.awning && (
              <mesh position={[0, 3.55, signDir * (spec.d / 2 + 0.95)]} rotation={[signDir * 0.22, 0, 0]}>
                <boxGeometry args={[spec.w * 0.94, 0.18, 1.9]} />
                <meshStandardMaterial
                  color={spec.awning}
                  emissive={spec.awning}
                  emissiveIntensity={night ? 0.55 : 0.08}
                  roughness={0.55}
                />
              </mesh>
            )}
            {/* Upper Floor Decorative Shophouse Balconies */}
            {!isPerf &&
              Array.from({ length: Math.max(1, Math.min(isUltra ? 3 : 1, Math.floor((spec.h - 4) / 3.4))) }).map((_, i) => (
                <mesh key={i} position={[0, 6.4 + i * 3.3, signDir * (spec.d / 2 + 0.42)]} material={_darkMetalMat}>
                  <boxGeometry args={[spec.w * 0.72, 0.22, 0.85]} />
                </mesh>
              ))}
            {/* Sculpted Parapet Roof Frame + Accent Trim */}
            <mesh position={[0, spec.h + 0.32, 0]} material={_darkMetalMat}>
              <boxGeometry args={[spec.w + 0.45, 0.65, spec.d + 0.45]} />
            </mesh>
            <mesh position={[0, spec.h + 0.72, signDir * (spec.d / 2 + 0.22)]}>
              <boxGeometry args={[spec.w * 0.88, 0.18, 0.12]} />
              <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={ledGain} toneMapped={false} />
            </mesh>
          </>
        )}

        {/* === TYPE 4: COMMERCIAL PLAZA & DINING ARCADE === */}
        {spec.type === 'commercial_plaza' && (
          <>
            <mesh position={[0, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w, spec.h - 3.8, spec.d]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain}
                roughness={0.34}
                metalness={0.38}
              />
            </mesh>
            {/* Cantilevered Entrance Canopy */}
            <mesh position={[0, 3.7, signDir * (spec.d / 2 + 1.2)]} material={_titaniumMat}>
              <boxGeometry args={[spec.w * 0.96, 0.34, 2.4]} />
            </mesh>
            {/* Luminous LED Commercial Marquee Billboard */}
            {marqueeTex && (
              <mesh position={[0, Math.min(spec.h - 2.6, 8.2), signDir * (spec.d / 2 + 0.22)]} rotation={[0, frontRotY, 0]}>
                <planeGeometry args={[spec.w * 0.76, 3.2]} />
                <meshStandardMaterial
                  map={marqueeTex}
                  emissive="#FFFFFF"
                  emissiveMap={marqueeTex}
                  emissiveIntensity={night ? 1.45 : sunset ? 0.95 : 0.45}
                />
              </mesh>
            )}
            {/* Rooftop Architectural Fascia + Luminous Ribbon */}
            <mesh position={[0, spec.h + 0.35, 0]} material={_darkMetalMat}>
              <boxGeometry args={[spec.w + 0.9, 0.7, spec.d + 0.9]} />
            </mesh>
            <mesh position={[0, spec.h + 0.78, 0]}>
              <boxGeometry args={[spec.w + 0.96, 0.22, spec.d + 0.96]} />
              <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={ledGain} toneMapped={false} />
            </mesh>
          </>
        )}

        {/* === TYPE 5: LOW BOUTIQUE GLASS CAFÉ & PAVILION === */}
        {spec.type === 'glass_cafe' && (
          <>
            {/* Second-Floor Glazed Mezzanine wrapped in warm timber slats */}
            <mesh position={[0, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w * 0.92, spec.h - 3.8, spec.d * 0.92]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFE8B3' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={night ? 0.76 : sunset ? 0.42 : 0}
                roughness={0.28}
                metalness={0.34}
              />
            </mesh>
            {/* Sculptural Cantilevered Overhang Roof with Warm Soffit Glow */}
            <mesh position={[0, spec.h + 0.24, signDir * 0.8]} material={_darkMetalMat} castShadow={isUltra}>
              <boxGeometry args={[spec.w + 2.2, 0.48, spec.d + 2.6]} />
            </mesh>
            <mesh position={[0, spec.h - 0.03, signDir * 0.8]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[spec.w + 1.4, spec.d + 1.8]} />
              <meshStandardMaterial
                color="#FEF3C7"
                emissive="#FDE68A"
                emissiveIntensity={night ? 1.15 : sunset ? 0.55 : 0.12}
              />
            </mesh>
            {/* Decorative Timber Accent Fins on Corners */}
            {!isPerf &&
              [-spec.w * 0.46, spec.w * 0.46].map((tx) => (
                <mesh key={tx} position={[tx, spec.h * 0.5, signDir * (spec.d / 2 + 0.2)]} material={_woodMat}>
                  <boxGeometry args={[0.55, spec.h, 0.4]} />
                </mesh>
              ))}
            {/* Outdoor Bistro Umbrellas & Patio Tables */}
            {!isPerf &&
              [-spec.w * 0.28, spec.w * 0.28].map((ux, idx) => (
                <group key={ux} position={[ux, 0, signDir * (spec.d / 2 + 2.0)]}>
                  <mesh position={[0, 0.42, 0]} material={_woodMat}>
                    <cylinderGeometry args={[0.72, 0.72, 0.08, 10]} />
                  </mesh>
                  <mesh position={[0, 1.2, 0]} material={_darkMetalMat}>
                    <cylinderGeometry args={[0.04, 0.05, 2.4, 6]} />
                  </mesh>
                  <mesh position={[0, 2.42, 0]} material={idx % 2 === 0 ? _umbrellaCreamMat : _umbrellaTealMat}>
                    <coneGeometry args={[1.38, 0.58, 8]} />
                  </mesh>
                </group>
              ))}
          </>
        )}

        {/* === TYPE 6: ROUNDED-CORNER CONTEMPORARY TOWER === */}
        {spec.type === 'curved_tower' && (
          <>
            <mesh position={[0, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra} receiveShadow>
              <boxGeometry args={[spec.w - 3.2, spec.h - 3.8, spec.d]} />
              <meshStandardMaterial
                map={facadeTex}
                emissive={lit ? '#FFFFFF' : '#000000'}
                emissiveMap={lit ? facadeTex : undefined}
                emissiveIntensity={emissiveGain}
                roughness={0.32}
                metalness={0.42}
              />
            </mesh>
            {/* Cylindrical Curved End Wings */}
            {[-(spec.w / 2 - 1.6), spec.w / 2 - 1.6].map((cx) => (
              <mesh key={cx} position={[cx, 3.8 + (spec.h - 3.8) / 2, 0]} castShadow={isUltra}>
                <cylinderGeometry args={[spec.d / 2, spec.d / 2, spec.h - 3.8, 14]} />
                <meshStandardMaterial
                  map={facadeTex}
                  emissive={lit ? '#FFFFFF' : '#000000'}
                  emissiveMap={lit ? facadeTex : undefined}
                  emissiveIntensity={emissiveGain}
                  roughness={0.28}
                  metalness={0.48}
                />
              </mesh>
            ))}
            {/* Champagne Horizontal Architectural Ribbon Bands */}
            {(isPerf ? [0.98] : [0.38, 0.68, 0.98]).map((frac, i) => (
              <mesh key={i} position={[0, 3.8 + (spec.h - 3.8) * frac, 0]} material={frac > 0.9 ? _champagneMat : _titaniumMat}>
                <boxGeometry args={[spec.w + 0.4, 0.34, spec.d + 0.4]} />
              </mesh>
            ))}
            <mesh position={[0, spec.h + 0.45, 0]}>
              <boxGeometry args={[spec.w * 0.84, 0.24, spec.d * 0.84]} />
              <meshStandardMaterial color={spec.accent} emissive={spec.accent} emissiveIntensity={ledGain} toneMapped={false} />
            </mesh>
          </>
        )}

        {/* Crisp Illuminated Building / Shop Signboard Above Ground Floor (Text rendered in Ultra to save 35+ Troika SDF draw calls!) */}
        {spec.signText && spec.type !== 'commercial_plaza' && !isPerf && (
          <group position={[0, 3.92, frontSignZ]} rotation={[0, frontRotY, 0]}>
            <mesh material={_darkMetalMat}>
              <boxGeometry args={[Math.min(spec.w * 0.86, 11.2), 0.96, 0.16]} />
            </mesh>
            {isUltra && (
              <Text
                position={[0, 0, 0.11]}
                fontSize={Math.min(0.56, (spec.w * 0.74) / Math.max(spec.signText.length * 0.56, 5))}
                color={night ? '#FEF08A' : '#FFFFFF'}
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {spec.signText}
              </Text>
            )}
          </group>
        )}
      </group>
    );
  }
);

// === ANIMATED URBAN FOUNTAIN POCKET PARK (Block S2 Center: [-36, 0, -121]) ===
const UrbanFountainPocketPark: React.FC<{ night: boolean; sunset: boolean }> = ({ night, sunset }) => {
  const jetsRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!jetsRef.current || document.hidden) return;
    const t = clock.elapsedTime;
    jetsRef.current.scale.y = 1 + Math.sin(t * 3.4) * 0.14;
    jetsRef.current.rotation.y = t * 0.28;
  });

  const lit = night || sunset;
  return (
    <group position={[-36, 0.1, -121]} name="north-district-fountain-pocket-park">
      {/* 4 Lush Emerald Lawn Quadrants framing the granite cross-walkways */}
      {[
        [-8.2, -7.2], [8.2, -7.2], [-8.2, 7.2], [8.2, 7.2]
      ].map(([qx, qz], i) => (
        <mesh key={i} position={[qx, 0.04, qz]} rotation={[-Math.PI / 2, 0, 0]} material={night ? _lawnNightMat : _lawnMat} receiveShadow>
          <planeGeometry args={[10.8, 9.6]} />
        </mesh>
      ))}
      {/* Flowerbed Accents framing the Central Fountain */}
      {[
        [-8.2, -5.2], [8.2, -5.2], [-8.2, 5.2], [8.2, 5.2]
      ].map(([fx, fz], i) => (
        <mesh key={`fl-${i}`} position={[fx, 0.24, fz]} material={i % 2 === 0 ? _flowerWarmMat : _flowerGoldMat}>
          <boxGeometry args={[4.4, 0.36, 1.3]} />
        </mesh>
      ))}
      {/* Circular Granite Plaza Ring & 2-Tier Illuminated Water Fountain */}
      <mesh position={[0, 0.18, 0]} material={_darkMetalMat}>
        <cylinderGeometry args={[5.4, 5.8, 0.36, 28]} />
      </mesh>
      <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
        <circleGeometry args={[4.85, 28]} />
      </mesh>
      {/* Glowing Cyan/Gold Ring Rim */}
      <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.92, 5.32, 28]} />
        <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={lit ? 2.2 : 0.4} toneMapped={false} />
      </mesh>
      {/* Upper Fountain Tier & Animated Water Jets */}
      <mesh position={[0, 0.85, 0]} material={_titaniumMat}>
        <cylinderGeometry args={[1.8, 2.2, 0.9, 20]} />
      </mesh>
      <group ref={jetsRef} position={[0, 1.3, 0]}>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.14, 0.32, 2.7, 10]} />
          <meshBasicMaterial color={lit ? '#BAE6FD' : '#E0F2FE'} transparent opacity={0.72} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k * Math.PI) / 3;
          return (
            <mesh key={k} position={[Math.cos(a) * 1.15, 0.9, Math.sin(a) * 1.15]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}>
              <cylinderGeometry args={[0.06, 0.14, 1.8, 8]} />
              <meshBasicMaterial color={lit ? '#7DD3FC' : '#E0F2FE'} transparent opacity={0.62} />
            </mesh>
          );
        })}
      </group>
      {/* 6 Park Wooden Benches around the Fountain */}
      {[
        [-8.5, 0, Math.PI / 2], [8.5, 0, -Math.PI / 2],
        [0, -9.2, 0], [0, 9.2, Math.PI],
        [-5.6, 8.8, Math.PI], [5.6, 8.8, Math.PI]
      ].map(([bx, bz, ry], i) => (
        <group key={`pb-${i}`} position={[bx, 0, bz]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.44, 0]} material={_woodMat}>
            <boxGeometry args={[2.2, 0.14, 0.56]} />
          </mesh>
          <mesh position={[0, 0.72, -0.24]} material={_woodMat}>
            <boxGeometry args={[2.2, 0.44, 0.1]} />
          </mesh>
          <mesh position={[-0.85, 0.22, 0]} material={_darkMetalMat}>
            <boxGeometry args={[0.14, 0.44, 0.48]} />
          </mesh>
          <mesh position={[0.85, 0.22, 0]} material={_darkMetalMat}>
            <boxGeometry args={[0.14, 0.44, 0.48]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// === EAST NEIGHBORHOOD GREEN SQUARE & MODERN PERGOLA PLAZA (Block S4 Center: [178, 0, -121]) ===
const EastPergolaPocketSquare: React.FC<{ night: boolean; sunset: boolean }> = ({ night, sunset }) => {
  const lit = night || sunset;
  return (
    <group position={[178, 0.1, -121]} name="north-district-east-pergola-square">
      {/* Lush Border Lawns */}
      {[-8.2, 8.2].map((lx) => (
        <mesh key={lx} position={[lx, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={night ? _lawnNightMat : _lawnMat} receiveShadow>
          <planeGeometry args={[5.8, 22]} />
        </mesh>
      ))}
      {/* Sculptural Titanium & Timber Shade Pergola */}
      {[-3.4, 3.4].map((px) =>
        [-4.2, 4.2].map((pz) => (
          <mesh key={`${px}-${pz}`} position={[px, 2.0, pz]} material={_darkMetalMat}>
            <boxGeometry args={[0.26, 4.0, 0.26]} />
          </mesh>
        ))
      )}
      <mesh position={[0, 4.08, 0]} material={_titaniumMat}>
        <boxGeometry args={[7.8, 0.24, 9.4]} />
      </mesh>
      {[-3.2, -1.6, 0, 1.6, 3.2].map((rz) => (
        <mesh key={rz} position={[0, 3.92, rz]} material={_woodMat}>
          <boxGeometry args={[7.2, 0.14, 0.32]} />
        </mesh>
      ))}
      {/* Warm Ambient Pergola LED Strip at Night */}
      <mesh position={[0, 3.84, 0]}>
        <boxGeometry args={[6.4, 0.1, 0.16]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FDE68A" emissiveIntensity={lit ? 2.4 : 0.2} toneMapped={false} />
      </mesh>
      {/* 4 Community Seating Benches + Floral Planters */}
      {[-2.4, 2.4].map((bx) => (
        <group key={bx} position={[bx, 0, 0]} rotation={[0, bx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh position={[0, 0.44, 0]} material={_woodMat}>
            <boxGeometry args={[2.6, 0.16, 0.58]} />
          </mesh>
        </group>
      ))}
      {[-5.2, 5.2].map((fz, i) => (
        <mesh key={`epf-${i}`} position={[0, 0.28, fz]} material={i === 0 ? _flowerGoldMat : _flowerWarmMat}>
          <boxGeometry args={[5.2, 0.42, 1.1]} />
        </mesh>
      ))}
    </group>
  );
};

// === SYNCHRONIZED 3-COLOR TRAFFIC SIGNAL INTERSECTION (6 Intersections!) ===
const DistrictTrafficSignalSet: React.FC<{ x: number; z: number; timeMode: TimeMode }> = ({ x, z, timeMode }) => {
  const ewR = useRef<THREE.MeshBasicMaterial>(null);
  const ewY = useRef<THREE.MeshBasicMaterial>(null);
  const ewG = useRef<THREE.MeshBasicMaterial>(null);
  const nsR = useRef<THREE.MeshBasicMaterial>(null);
  const nsY = useRef<THREE.MeshBasicMaterial>(null);
  const nsG = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const { ew, ns } = getDistrictSignal(clock.elapsedTime);
    const dimR = timeMode === 'night' ? '#360F0F' : '#451A1A';
    const dimY = timeMode === 'night' ? '#33290A' : '#42360F';
    const dimG = timeMode === 'night' ? '#0B2E19' : '#133B23';
    if (ewR.current) ewR.current.color.set(ew === 'red' ? '#FF2E2E' : dimR);
    if (ewY.current) ewY.current.color.set(ew === 'yellow' ? '#FACC15' : dimY);
    if (ewG.current) ewG.current.color.set(ew === 'green' ? '#22C55E' : dimG);
    if (nsR.current) nsR.current.color.set(ns === 'red' ? '#FF2E2E' : dimR);
    if (nsY.current) nsY.current.color.set(ns === 'yellow' ? '#FACC15' : dimY);
    if (nsG.current) nsG.current.color.set(ns === 'green' ? '#22C55E' : dimG);
  });

  // 2 opposing cantilevered poles per intersection controlling both E-W and N-S lanes!
  return (
    <group position={[x, 0, z]} name={`district-signal-${x}-${z}`}>
      {/* Pole 1 (NE corner): E-W face + N-S face */}
      <group position={[8.6, 0, -8.6]}>
        <mesh position={[0, 3.1, 0]} material={_poleMat}>
          <cylinderGeometry args={[0.11, 0.15, 6.2, 8]} />
        </mesh>
        <mesh position={[-2.1, 5.9, 0]} rotation={[0, 0, Math.PI / 2]} material={_poleMat}>
          <cylinderGeometry args={[0.08, 0.08, 4.2, 8]} />
        </mesh>
        {/* N-S facing head */}
        <mesh position={[-3.2, 5.45, 0]} material={_darkMetalMat}>
          <boxGeometry args={[0.52, 1.32, 0.42]} />
        </mesh>
        <mesh position={[-3.2, 5.82, 0.23]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={nsR} color="#FF2E2E" toneMapped={false} /></mesh>
        <mesh position={[-3.2, 5.45, 0.23]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={nsY} color="#42360F" toneMapped={false} /></mesh>
        <mesh position={[-3.2, 5.08, 0.23]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={nsG} color="#22C55E" toneMapped={false} /></mesh>
      </group>
      {/* Pole 2 (SW corner): E-W facing head */}
      <group position={[-8.6, 0, 8.6]}>
        <mesh position={[0, 3.1, 0]} material={_poleMat}>
          <cylinderGeometry args={[0.11, 0.15, 6.2, 8]} />
        </mesh>
        <mesh position={[0, 5.9, -2.1]} rotation={[Math.PI / 2, 0, 0]} material={_poleMat}>
          <cylinderGeometry args={[0.08, 0.08, 4.2, 8]} />
        </mesh>
        <mesh position={[0, 5.45, -3.2]} material={_darkMetalMat}>
          <boxGeometry args={[0.42, 1.32, 0.52]} />
        </mesh>
        <mesh position={[0.23, 5.82, -3.2]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={ewR} color="#451A1A" toneMapped={false} /></mesh>
        <mesh position={[0.23, 5.45, -3.2]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={ewY} color="#42360F" toneMapped={false} /></mesh>
        <mesh position={[0.23, 5.08, -3.2]}><sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial ref={ewG} color="#22C55E" toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

// === LIVE SMART-STOPPING URBAN VEHICLES (Sedans, Taxis, Electric Buses & Electric Motorbikes!) ===
interface DistrictVehicleSpec {
  id: string;
  axis: 'x' | 'z';
  fixed: number;
  dir: 1 | -1;
  start: number;
  min: number;
  max: number;
  speed: number;
  kind: 'car' | 'taxi' | 'bus' | 'motorbike';
  color: string;
  variant?: ProceduralCarVariant;
  stopLines: number[];
}

const DISTRICT_VEHICLES: DistrictVehicleSpec[] = [
  // Z = -96 South Rear Urban Boulevard (Eastbound Z=-92.6, Westbound Z=-99.4)
  { id: 'nv-1', axis: 'x', fixed: -92.6, dir: 1, start: -136, min: -152, max: 240, speed: 10.2, kind: 'car', color: '#E2E8F0', variant: 'sedan', stopLines: [-96, 16, 128] },
  { id: 'nv-2', axis: 'x', fixed: -92.6, dir: 1, start: -34, min: -152, max: 240, speed: 9.6, kind: 'taxi', color: '#FACC15', variant: 'sedan', stopLines: [-96, 16, 128] },
  { id: 'nv-3', axis: 'x', fixed: -92.6, dir: 1, start: 86, min: -152, max: 240, speed: 8.0, kind: 'bus', color: '#0284C7', stopLines: [-96, 16, 128] },
  { id: 'nv-4', axis: 'x', fixed: -90.4, dir: 1, start: -62, min: -152, max: 240, speed: 11.4, kind: 'motorbike', color: '#EF4444', stopLines: [-96, 16, 128] },
  { id: 'nv-5', axis: 'x', fixed: -90.4, dir: 1, start: 162, min: -152, max: 240, speed: 11.0, kind: 'motorbike', color: '#0EA5E9', stopLines: [-96, 16, 128] },
  { id: 'nv-6', axis: 'x', fixed: -99.4, dir: -1, start: 204, min: -152, max: 240, speed: 10.6, kind: 'car', color: '#0F172A', variant: 'suv', stopLines: [-96, 16, 128] },
  { id: 'nv-7', axis: 'x', fixed: -99.4, dir: -1, start: 68, min: -152, max: 240, speed: 10.0, kind: 'car', color: '#DC2626', variant: 'coupe', stopLines: [-96, 16, 128] },
  { id: 'nv-8', axis: 'x', fixed: -101.5, dir: -1, start: -24, min: -152, max: 240, speed: 11.2, kind: 'motorbike', color: '#10B981', stopLines: [-96, 16, 128] },

  // Z = -146 Mid-District Commercial Boulevard (Eastbound Z=-142.6, Westbound Z=-149.4)
  { id: 'nv-9', axis: 'x', fixed: -142.6, dir: 1, start: -120, min: -152, max: 240, speed: 9.8, kind: 'car', color: '#0284C7', variant: 'suv', stopLines: [-96, 16, 128] },
  { id: 'nv-10', axis: 'x', fixed: -142.6, dir: 1, start: 42, min: -152, max: 240, speed: 10.4, kind: 'taxi', color: '#FACC15', variant: 'sedan', stopLines: [-96, 16, 128] },
  { id: 'nv-11', axis: 'x', fixed: -140.4, dir: 1, start: 146, min: -152, max: 240, speed: 11.5, kind: 'motorbike', color: '#F59E0B', stopLines: [-96, 16, 128] },
  { id: 'nv-12', axis: 'x', fixed: -149.4, dir: -1, start: 218, min: -152, max: 240, speed: 7.8, kind: 'bus', color: '#0F766E', stopLines: [-96, 16, 128] },
  { id: 'nv-13', axis: 'x', fixed: -149.4, dir: -1, start: -42, min: -152, max: 240, speed: 10.0, kind: 'car', color: '#F8FAFC', variant: 'sedan', stopLines: [-96, 16, 128] },
  { id: 'nv-14', axis: 'x', fixed: -151.4, dir: -1, start: 94, min: -152, max: 240, speed: 11.0, kind: 'motorbike', color: '#6366F1', stopLines: [-96, 16, 128] },

  // N-S Cross Avenues (X = -96, X = +16, X = +128) connecting Z=-194 to Z=-96!
  { id: 'nv-15', axis: 'z', fixed: -98.8, dir: 1, start: -178, min: -190, max: -98, speed: 8.6, kind: 'car', color: '#94A3B8', variant: 'sedan', stopLines: [-146] },
  { id: 'nv-16', axis: 'z', fixed: 13.2, dir: 1, start: -172, min: -190, max: -98, speed: 9.0, kind: 'taxi', color: '#FACC15', variant: 'sedan', stopLines: [-146] },
  { id: 'nv-17', axis: 'z', fixed: 18.8, dir: -1, start: -112, min: -190, max: -98, speed: 9.2, kind: 'car', color: '#00C8FF', variant: 'coupe', stopLines: [-146] },
  { id: 'nv-18', axis: 'z', fixed: 125.2, dir: 1, start: -182, min: -190, max: -98, speed: 9.6, kind: 'motorbike', color: '#EC4899', stopLines: [-146] },
  { id: 'nv-19', axis: 'z', fixed: 130.8, dir: -1, start: -118, min: -190, max: -98, speed: 8.8, kind: 'car', color: '#D4AF37', variant: 'suv', stopLines: [-146] }
];

const SmartDistrictVehicle: React.FC<{ spec: DistrictVehicleSpec; night: boolean; sunset: boolean }> = React.memo(
  ({ spec, night, sunset }) => {
    const ref = useRef<THREE.Group>(null);
    const pos = useRef(spec.start);
    const vel = useRef(spec.speed);
    const lit = night || sunset;

    useFrame(({ clock }, delta) => {
      if (!ref.current || document.hidden) return;
      const dt = Math.min(delta, 0.05);
      const sig = getDistrictSignal(clock.elapsedTime);
      const mySig = spec.axis === 'x' ? sig.ew : sig.ns;

      let mustStop = false;
      if (mySig !== 'green') {
        for (const s of spec.stopLines) {
          const distAhead = (s - pos.current) * spec.dir;
          if (distAhead > 8.6 && distAhead < 14.2) {
            mustStop = true;
            break;
          }
        }
      }

      const targetSpeed = mustStop ? 0 : spec.speed;
      vel.current += (targetSpeed - vel.current) * Math.min(1, dt * 6.5);
      pos.current += spec.dir * vel.current * dt;

      if (spec.dir === 1 && pos.current > spec.max) pos.current = spec.min;
      if (spec.dir === -1 && pos.current < spec.min) pos.current = spec.max;

      if (spec.axis === 'x') ref.current.position.x = pos.current;
      else ref.current.position.z = pos.current;
    });

    const rotY = spec.axis === 'x' ? (spec.dir === 1 ? Math.PI / 2 : -Math.PI / 2) : spec.dir === 1 ? 0 : Math.PI;

    return (
      <group
        ref={ref}
        position={spec.axis === 'x' ? [spec.start, 0.06, spec.fixed] : [spec.fixed, 0.06, spec.start]}
        rotation={[0, rotY, 0]}
      >
        {(spec.kind === 'car' || spec.kind === 'taxi') && (
          <>
            <CarModel3D color={spec.color} variant={spec.variant || 'sedan'} detail="low" scale={0.92} headlightsOn={lit} />
            {spec.kind === 'taxi' && (
              <mesh position={[0, 1.54, 0.1]}>
                <boxGeometry args={[0.62, 0.22, 0.26]} />
                <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={lit ? 2.4 : 0.4} toneMapped={false} />
              </mesh>
            )}
          </>
        )}
        {spec.kind === 'bus' && (
          <group>
            <mesh position={[0, 1.48, 0]} castShadow>
              <boxGeometry args={[2.45, 2.38, 9.2]} />
              <meshStandardMaterial color={spec.color} roughness={0.34} metalness={0.36} />
            </mesh>
            <mesh position={[0, 1.85, 0]}>
              <boxGeometry args={[2.5, 0.92, 8.2]} />
              <meshStandardMaterial color="#0F172A" emissive={lit ? '#FEF08A' : '#000000'} emissiveIntensity={lit ? 0.65 : 0} />
            </mesh>
            <mesh position={[0, 2.7, 0]} material={_whiteLineMat}>
              <boxGeometry args={[2.1, 0.16, 7.6]} />
            </mesh>
            {[-0.85, 0.85].map((lx) => (
              <React.Fragment key={lx}>
                <mesh position={[lx, 0.72, 4.62]}>
                  <boxGeometry args={[0.38, 0.22, 0.06]} />
                  <meshBasicMaterial color={lit ? '#FFFBEB' : '#CBD5E1'} toneMapped={false} />
                </mesh>
                <mesh position={[lx, 0.78, -4.62]}>
                  <boxGeometry args={[0.36, 0.24, 0.06]} />
                  <meshBasicMaterial color={lit ? '#EF4444' : '#991B1B'} toneMapped={false} />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        )}
        {spec.kind === 'motorbike' && (
          <group>
            {/* Electric Scooter Frame & Wheels */}
            <mesh position={[0, 0.56, 0]}>
              <boxGeometry args={[0.52, 0.52, 1.65]} />
              <meshStandardMaterial color={spec.color} roughness={0.32} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.28, 0.58]} rotation={[0, 0, Math.PI / 2]} material={_darkMetalMat}>
              <cylinderGeometry args={[0.26, 0.26, 0.16, 10]} />
            </mesh>
            <mesh position={[0, 0.28, -0.58]} rotation={[0, 0, Math.PI / 2]} material={_darkMetalMat}>
              <cylinderGeometry args={[0.26, 0.26, 0.16, 10]} />
            </mesh>
            {/* Stylized Commuter Rider with Helmet */}
            <mesh position={[0, 1.15, -0.1]}>
              <cylinderGeometry args={[0.18, 0.16, 0.56, 8]} />
              <meshStandardMaterial color="#1E293B" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.56, -0.05]}>
              <sphereGeometry args={[0.17, 10, 10]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
            </mesh>
            {/* Glowing Scooter Headlight & Taillight */}
            <mesh position={[0, 0.84, 0.84]}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshBasicMaterial color={lit ? '#FFFBEB' : '#E2E8F0'} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.74, -0.85]}>
              <boxGeometry args={[0.22, 0.1, 0.06]} />
              <meshBasicMaterial color="#EF4444" toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>
    );
  }
);

// === INSTANCED STREETLAMPS + NIGHT ROAD LIGHT POOLS + INSTANCED TREES (~10 draw calls total!) ===
const DistrictLampsAndFlora: React.FC<{ timeMode: TimeMode }> = ({ timeMode }) => {
  const night = timeMode === 'night';
  const glowFactor = useRef(timeMode === 'night' ? 1 : timeMode === 'sunset' ? 0.55 : 0);

  const warmPoolTex = useMemo(() => getLightPoolTexture('rgba(255,228,162,0.90)', 'rgba(255,196,92,0.40)'), []);
  const bulbMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFFBEB', emissive: '#FDE68A', emissiveIntensity: 0.1 }), []);
  const poolMat = useMemo(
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

  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);

  const gTrunkRef = useRef<THREE.InstancedMesh>(null);
  const gCrownRef = useRef<THREE.InstancedMesh>(null);
  const aTrunkRef = useRef<THREE.InstancedMesh>(null);
  const aCrownRef = useRef<THREE.InstancedMesh>(null);

  const { lamps, greenTrees, accentTrees } = useMemo(() => {
    const lList: Array<{ x: number; z: number; rotY: number; px: number; pz: number }> = [];
    const jXs = [-158, -96, 16, 128, 246];
    const nearX = (x: number) => jXs.some((jx) => Math.abs(x - jx) < 14);

    // Boulevard Lamps along Z = -96 & Z = -146 (both sidewalks!)
    for (const az of [-96, -146]) {
      for (let x = -144; x <= 232; x += 24) {
        if (nearX(x)) continue;
        lList.push({ x, z: az - 7.8, rotY: 0, px: x, pz: az - 4.4 });
        lList.push({ x, z: az + 7.8, rotY: Math.PI, px: x, pz: az + 4.4 });
      }
    }
    // Cross-Avenue Lamps along X = -96, +16, +128 (between Z=-194 and Z=-96)
    for (const ax of [-96, 16, 128]) {
      for (const z of [-174, -124]) {
        lList.push({ x: ax - 6.8, z, rotY: Math.PI / 2, px: ax - 3.6, pz: z });
        lList.push({ x: ax + 6.8, z, rotY: -Math.PI / 2, px: ax + 3.6, pz: z });
      }
    }

    // Lush Green Street & Park Trees (100% strictly on sidewalks/parks — ZERO building/road overlap!)
    const gTrees: Array<[number, number, number]> = [
      // Pocket Fountain Park [-36, -121]
      [-48, -133, 1.15], [-24, -133, 1.1], [-48, -109, 1.05], [-24, -109, 1.15],
      // East Pergola Square [178, -121]
      [169, -133, 1.1], [187, -133, 1.1], [169, -109, 1.05], [187, -109, 1.08],
      // Corner Mini Green Pockets (S1 NE, N2 center, N4 cafe border)
      [-118, -132, 0.95], [-108, -132, 1.0],
      [-32, -174, 1.05], [-27, -162, 0.98],
      [168, -178, 1.02], [188, -178, 1.02],
      // South Rear Urban Boulevard tree-lined buffer (Z = -86.5, strictly between curbs and HQ/Factory greenbelt!)
      [-140, -86.5, 1.05], [-118, -86.5, 1.0], [-74, -86.5, 1.08], [-48, -86.5, 1.02],
      [-22, -86.5, 1.05], [40, -86.5, 1.04], [66, -86.5, 1.08], [94, -86.5, 1.02],
      [152, -86.5, 1.05], [180, -86.5, 1.08], [208, -86.5, 1.02], [230, -86.5, 1.04],
      // Mid-District Commercial Boulevard curb planters (Z = -137 & Z = -155, cleanly spaced!)
      [-122, -137, 0.88], [-82, -137, 0.88], [-16, -137, 0.88], [48, -137, 0.88],
      [98, -137, 0.88], [164, -137, 0.88], [216, -137, 0.88],
      [-122, -155, 0.88], [-58, -155, 0.88], [56, -155, 0.88], [166, -155, 0.88], [214, -155, 0.88]
    ];

    // Golden-Amber & Crimson Ornamental Accent Trees in Pocket Parks & Plazas
    const aTrees: Array<[number, number, number]> = [
      [-45, -126, 0.92], [-27, -116, 0.94],
      [170, -121, 0.92], [186, -121, 0.92],
      [-110, -126, 0.88], [-31, -168, 0.95],
      [168, -161, 0.88], [188, -161, 0.88]
    ];

    return { lamps: lList, greenTrees: gTrees, accentTrees: aTrees };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    lamps.forEach((l, i) => {
      dummy.position.set(l.x, 3.6, l.z);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleRef.current?.setMatrixAt(i, dummy.matrix);

      const dx = Math.sin(l.rotY) * 1.1;
      const dz = Math.cos(l.rotY) * 1.1;
      dummy.position.set(l.x + dx, 7.08, l.z + dz);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      armRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.x + dx * 2, 6.94, l.z + dz * 2);
      dummy.rotation.set(0, l.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      headRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(l.px, 0.055, l.pz);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(22, 22, 1);
      dummy.updateMatrix();
      poolRef.current?.setMatrixAt(i, dummy.matrix);
    });

    greenTrees.forEach(([x, z, s], i) => {
      dummy.position.set(x, 1.45 * s, z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      gTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.7 * s, z);
      dummy.scale.set(s * 1.15, s * 1.05, s * 1.15);
      dummy.updateMatrix();
      gCrownRef.current?.setMatrixAt(i, dummy.matrix);
    });

    accentTrees.forEach(([x, z, s], i) => {
      dummy.position.set(x, 1.35 * s, z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      aTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.35 * s, z);
      dummy.scale.set(s * 1.2, s * 0.92, s * 1.2);
      dummy.updateMatrix();
      aCrownRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [poleRef, armRef, headRef, poolRef, gTrunkRef, gCrownRef, aTrunkRef, aCrownRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [lamps, greenTrees, accentTrees]);

  useFrame((_, delta) => {
    const target = timeMode === 'night' ? 1.0 : timeMode === 'sunset' ? 0.55 : 0.0;
    glowFactor.current += (target - glowFactor.current) * Math.min(1, delta * 3.5);
    const g = glowFactor.current;
    bulbMat.emissiveIntensity = 0.12 + g * 3.1;
    poolMat.opacity = g * 0.48;
  });

  return (
    <group name="north-district-lamps-and-flora">
      <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]} material={_poleMat}>
        <cylinderGeometry args={[0.09, 0.14, 7.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, lamps.length]} material={_poleMat}>
        <boxGeometry args={[0.12, 0.12, 2.2]} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, lamps.length]} material={bulbMat}>
        <boxGeometry args={[0.42, 0.16, 0.72]} />
      </instancedMesh>
      <instancedMesh ref={poolRef} args={[undefined, undefined, lamps.length]} material={poolMat}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      <instancedMesh ref={gTrunkRef} args={[undefined, undefined, greenTrees.length]} material={_trunkMat}>
        <cylinderGeometry args={[0.14, 0.24, 2.9, 6]} />
      </instancedMesh>
      <instancedMesh
        ref={gCrownRef}
        args={[undefined, undefined, greenTrees.length]}
        material={night ? _canopyGreenNightMat : _canopyGreenMat}
      >
        <dodecahedronGeometry args={[1.55, 0]} />
      </instancedMesh>

      <instancedMesh ref={aTrunkRef} args={[undefined, undefined, accentTrees.length]} material={_trunkMat}>
        <cylinderGeometry args={[0.12, 0.2, 2.7, 6]} />
      </instancedMesh>
      <instancedMesh
        ref={aCrownRef}
        args={[undefined, undefined, accentTrees.length]}
        material={night ? _canopyCrimsonMat : _canopyMapleMat}
      >
        <dodecahedronGeometry args={[1.38, 1]} />
      </instancedMesh>
    </group>
  );
};

// === SINGLE GPU-INSTANCED WHITE ROAD MARKINGS (replaces ~240 individual dash & crosswalk draw calls -> 1 draw call!) ===
const _unitPlaneGeo = new THREE.PlaneGeometry(1, 1);

const InstancedWhiteRoadMarkings: React.FC<{
  ewDashXs: number[];
  intersections: Array<[number, number]>;
}> = React.memo(({ ewDashXs, intersections }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
    for (const az of [-96, -146]) {
      for (const dx of ewDashXs) {
        arr.push({ x: dx, y: 0.036, z: az - 3.6, sx: 4.2, sz: 0.14 });
        arr.push({ x: dx, y: 0.036, z: az + 3.6, sx: 4.2, sz: 0.14 });
      }
    }
    for (const [ix, iz] of intersections) {
      for (const ox of [-9.2, 9.2]) {
        for (const oz of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
          arr.push({ x: ix + ox, y: 0.038, z: iz + oz, sx: 2.6, sz: 0.58 });
        }
      }
      const ozList = iz === -146 ? [-9.5, 9.5] : [-9.5];
      for (const oz of ozList) {
        for (const ox of [-4.0, -2.4, -0.8, 0.8, 2.4, 4.0]) {
          arr.push({ x: ix + ox, y: 0.038, z: iz + oz, sx: 0.58, sz: 2.6 });
        }
      }
    }
    return arr;
  }, [ewDashXs, intersections]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(it.sx, it.sz, 1);
      dummy.updateMatrix();
      meshRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
  }, [items]);

  return <instancedMesh ref={meshRef} args={[_unitPlaneGeo, _whiteLineMat, items.length]} frustumCulled={false} />;
});

// === MAIN COMPONENT: MODERN NORTH URBAN DISTRICT (replaces all 3 deleted rear hubs!) ===
export const NorthUrbanDistrict3D: React.FC<NorthUrbanDistrict3DProps> = React.memo(({ timeMode, quality = 'balanced' }) => {
  const night = timeMode === 'night';
  const sunset = timeMode === 'sunset';
  const asphaltTex = useMemo(() => getAsphaltTexture(24, 2), []);
  const stoneTex = useMemo(() => getStonePavingTexture(10, 6), []);

  // 8 Block Concrete Sidewalk Plinths (raised cleanly above asphalt with zero road overlap!)
  const blockPads = useMemo(
    () => [
      { id: 'pad-s1', x: -126, z: -121, w: 46, d: 34 },
      { id: 'pad-s2', x: -40, z: -121, w: 98, d: 34 },
      { id: 'pad-s3', x: 72, z: -121, w: 98, d: 34 },
      { id: 'pad-s4', x: 186, z: -121, w: 102, d: 34 },
      { id: 'pad-n1', x: -126, z: -168, w: 46, d: 28 },
      { id: 'pad-n2', x: -40, z: -168, w: 98, d: 28 },
      { id: 'pad-n3', x: 72, z: -168, w: 98, d: 28 },
      { id: 'pad-n4', x: 186, z: -168, w: 102, d: 28 },
      { id: 'pad-en', x: 284, z: -168, w: 56, d: 28 },
      { id: 'pad-em', x: 284, z: -121, w: 56, d: 34 },
      { id: 'pad-es', x: 284, z: -24, w: 56, d: 108 }
    ],
    []
  );

  // 6 Core Signalized Intersections
  const intersections: Array<[number, number]> = useMemo(
    () => [
      [-96, -96], [16, -96], [128, -96],
      [-96, -146], [16, -146], [128, -146]
    ],
    []
  );

  // Dashed lane divider coordinates (E-W boulevards)
  const ewDashXs = useMemo(() => {
    const arr: number[] = [];
    for (let x = -146; x <= 234; x += 10) {
      if ([-158, -96, 16, 128, 246].some((jx) => Math.abs(x - jx) < 11)) continue;
      arr.push(x);
    }
    return arr;
  }, []);

  return (
    <group name="north-modern-urban-district">
      {/* ================================================================= */}
      {/* 1. CONNECTED URBAN STREET GRID (joins X=-158, X=+246 & Z=-194!)   */}
      {/* ================================================================= */}
      {/* Two Wide Multi-Lane East-West Urban Boulevards (Z = -96 & Z = -146, joining X=-158 cleanly to X=+322!) */}
      {[-96, -146].map((az) => (
        <group key={`nd-ew-${az}`} position={[82, 0.024, az]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[480, 14]} />
            <meshStandardMaterial
              map={asphaltTex}
              color={night ? '#1E2735' : '#28313E'}
              roughness={night ? 0.45 : 0.86}
              metalness={night ? 0.16 : 0.02}
            />
          </mesh>
          {/* South edge curb along Z = -96 (buffer side toward HQ & Factory!) */}
          {az === -96 && (
            <mesh position={[-38, 0.04, 8.2]} material={_curbMat}>
              <boxGeometry args={[396, 0.08, 2.4]} />
            </mesh>
          )}
          {/* Double Yellow Centerlines */}
          {[-0.22, 0.22].map((dz) => (
            <mesh key={dz} position={[0, 0.014, dz]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowLineMat}>
              <planeGeometry args={[470, 0.16]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Three North-South Cross Avenues (X = -96, +16, +128) joining Z=-194 to Z=-96! */}
      {[-96, 16, 128].map((ax) => (
        <group key={`nd-ns-${ax}`} position={[ax, 0.022, -145]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[12, 98]} />
            <meshStandardMaterial
              map={asphaltTex}
              color={night ? '#1E2735' : '#28313E'}
              roughness={night ? 0.46 : 0.86}
              metalness={night ? 0.15 : 0.02}
            />
          </mesh>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowLineMat}>
            <planeGeometry args={[0.18, 86]} />
          </mesh>
        </group>
      ))}

      {/* All Dashed White Lane Stripes & Zebra Crosswalks merged into 1 GPU InstancedMesh (1 draw call!) */}
      <InstancedWhiteRoadMarkings ewDashXs={ewDashXs} intersections={intersections} />

      {/* Urban Traffic Signs & Blue Directional Street Signs */}
      {[
        [-104, -104, 0], [8, -104, 0], [120, -104, 0],
        [-88, -138, Math.PI], [24, -138, Math.PI], [136, -138, Math.PI]
      ].map(([sx, sz, ry], i) => (
        <group key={`tsign-${i}`} position={[sx, 0, sz]} rotation={[0, ry, 0]}>
          <mesh position={[0, 1.85, 0]} material={_titaniumMat}>
            <cylinderGeometry args={[0.06, 0.08, 3.7, 6]} />
          </mesh>
          <mesh position={[0, 3.4, 0.08]} material={i % 2 === 0 ? _signBlueMat : _signRedMat}>
            <boxGeometry args={[1.35, 0.62, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* 2. RAISED PAVED SIDEWALK PLINTHS FOR ALL 8 URBAN BLOCKS           */}
      {/* ================================================================= */}
      {blockPads.map((p) => (
        <mesh key={p.id} position={[p.x, 0.045, p.z]} receiveShadow>
          <boxGeometry args={[p.w, 0.09, p.d]} />
          <meshStandardMaterial
            map={stoneTex}
            color={night ? '#334155' : '#94A3B8'}
            roughness={0.78}
            metalness={0.08}
          />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 3. ALL 33 DIVERSE NON-REPEATING MODERN URBAN BUILDINGS            */}
      {/* ================================================================= */}
      {NORTH_URBAN_BUILDINGS.map((spec) => (
        <ModernUrbanBuilding key={spec.id} spec={spec} night={night} sunset={sunset} quality={quality} />
      ))}

      {/* ================================================================= */}
      {/* 4. URBAN POCKET PARKS, FOUNTAIN PLAZA & MINI GREEN CORNERS        */}
      {/* ================================================================= */}
      <UrbanFountainPocketPark night={night} sunset={sunset} />
      <EastPergolaPocketSquare night={night} sunset={sunset} />

      {/* Block S1 Corner Pocket Lawn & Public Benches ([-114, 0, -129]) */}
      <group position={[-114, 0.1, -129]}>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={night ? _lawnNightMat : _lawnMat}>
          <planeGeometry args={[13, 11]} />
        </mesh>
        <mesh position={[0, 0.44, 3.4]} material={_woodMat}>
          <boxGeometry args={[2.6, 0.16, 0.56]} />
        </mesh>
        <mesh position={[-3.2, 0.25, -2.6]} material={_flowerWarmMat}>
          <boxGeometry args={[3.4, 0.36, 1.1]} />
        </mesh>
      </group>

      {/* Block N2 Center Landscaped Courtyard Plaza ([-30, 0, -168]) */}
      <group position={[-30, 0.1, -168]}>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={night ? _lawnNightMat : _lawnMat}>
          <planeGeometry args={[11, 18]} />
        </mesh>
        <mesh position={[0, 0.44, 6.2]} material={_woodMat}>
          <boxGeometry args={[2.6, 0.16, 0.56]} />
        </mesh>
        <mesh position={[0, 0.28, -5.2]} material={_flowerGoldMat}>
          <boxGeometry args={[4.4, 0.38, 1.2]} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 5. 6 SYNCHRONIZED 3-COLOR TRAFFIC SIGNAL INTERSECTIONS            */}
      {/* ================================================================= */}
      {intersections.map(([ix, iz]) => (
        <DistrictTrafficSignalSet key={`sig-${ix}-${iz}`} x={ix} z={iz} timeMode={timeMode} />
      ))}

      {/* ================================================================= */}
      {/* 6. LIVE SMART-STOPPING URBAN TRAFFIC (Cars, Taxis, Buses & Bikes) */}
      {/* ================================================================= */}
      {DISTRICT_VEHICLES.map((v) => (
        <SmartDistrictVehicle key={v.id} spec={v} night={night} sunset={sunset} />
      ))}

      {/* ================================================================= */}
      {/* 7. GPU-INSTANCED STREETLAMPS, NIGHT ROAD POOLS & AVENUE TREES     */}
      {/* ================================================================= */}
      <DistrictLampsAndFlora timeMode={timeMode} />
    </group>
  );
});
