import React, { useEffect, useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { Room } from '../../types';
import { QualityLevel } from './campusLayout';
import {
  HQ_BLDG_D,
  HQ_BLDG_W,
  HQ_T2_ROOMS,
  T2_FLOOR_Y,
  T2_WALL_H_CUTAWAY,
  T2_WALL_H_FULL,
  T2RoomDef
} from './hqFloor2Layout';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D } from './CarModel3D';
import { getBillboardTexture, getGraniteFloorTexture } from './proceduralTextures';

interface HQFloor2Offices3DProps {
  rooms: Room[];
  selectedRoomId?: string;
  isCutaway: boolean;
  night: boolean;
  quality?: QualityLevel;
  meetingActive?: boolean;
  showLabels: boolean;
  onSelectRoom?: (room: Room) => void;
}

// === LUXURY DARK-GRAPHITE, WALNUT & TITANIUM EXECUTIVE MATERIALS ===
const _graphiteWall = new THREE.MeshStandardMaterial({ color: '#1F2632', roughness: 0.44, metalness: 0.38 });
const _matteBlack = new THREE.MeshStandardMaterial({ color: '#0E121A', roughness: 0.34, metalness: 0.68 });
const _titaniumMetal = new THREE.MeshStandardMaterial({ color: '#647185', roughness: 0.24, metalness: 0.82 });
const _chromeMetal = new THREE.MeshStandardMaterial({ color: '#AEB8C7', roughness: 0.18, metalness: 0.92 });
const _darkWalnut = new THREE.MeshStandardMaterial({ color: '#3F2D21', roughness: 0.42, metalness: 0.12 });
const _richTeak = new THREE.MeshStandardMaterial({ color: '#563F2D', roughness: 0.46, metalness: 0.08 });
const _graphiteDeskTop = new THREE.MeshStandardMaterial({ color: '#272F3C', roughness: 0.36, metalness: 0.34 });
const _chairLeather = new THREE.MeshStandardMaterial({ color: '#181D26', roughness: 0.45, metalness: 0.18 });
const _sofaLeather = new THREE.MeshStandardMaterial({ color: '#1D232E', roughness: 0.48, metalness: 0.14 });
const _sofaBackLeather = new THREE.MeshStandardMaterial({ color: '#262E3C', roughness: 0.52, metalness: 0.10 });
const _marbleCoffee = new THREE.MeshPhysicalMaterial({ color: '#1A2029', roughness: 0.16, metalness: 0.25, clearcoat: 0.92 });
const _cabinetMat = new THREE.MeshStandardMaterial({ color: '#2B3340', roughness: 0.42, metalness: 0.44 });
const _dividerFabric = new THREE.MeshStandardMaterial({ color: '#323C4C', roughness: 0.86, metalness: 0.06 });
const _rugMat = new THREE.MeshStandardMaterial({ color: '#2B323E', roughness: 0.94 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', roughness: 0.22, metalness: 0.88 });
const _stoneCounter = new THREE.MeshStandardMaterial({ color: '#3B4454', roughness: 0.30, metalness: 0.24 });
const _ceramicMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.12 });
const _plantPot = new THREE.MeshStandardMaterial({ color: '#191E28', roughness: 0.52, metalness: 0.25 });
const _plantLeaf = new THREE.MeshStandardMaterial({ color: '#265E44', roughness: 0.72 });
const _plantLeafBright = new THREE.MeshStandardMaterial({ color: '#3A825F', roughness: 0.68 });
const _batteryMat = new THREE.MeshStandardMaterial({ color: '#0E7490', roughness: 0.32, metalness: 0.68 });
const _motorMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.24, metalness: 0.86 });
const _warmCoveLed = new THREE.MeshBasicMaterial({ color: '#FFD9A0', toneMapped: false });
const _electricBlueBar = new THREE.MeshStandardMaterial({
  color: '#00C8FF',
  emissive: '#00C8FF',
  emissiveIntensity: 1.6
});
const _glassCarafeMat = new THREE.MeshPhysicalMaterial({
  color: '#DCEFFB',
  transparent: true,
  opacity: 0.52,
  roughness: 0.06,
  metalness: 0.1
});
const _partitionGlass = new THREE.MeshPhysicalMaterial({
  color: '#BBD8F0',
  transparent: true,
  opacity: 0.11,
  roughness: 0.05,
  metalness: 0.05,
  depthWrite: false,
  side: THREE.DoubleSide
});
const _monitorScreenPrimary = new THREE.MeshStandardMaterial({
  color: '#38BDF8',
  emissive: '#0EA5E9',
  emissiveIntensity: 1.08
});
const _monitorScreenSecondary = new THREE.MeshStandardMaterial({
  color: '#7DD3FC',
  emissive: '#0284C7',
  emissiveIntensity: 1.02
});
const _ceilingLedPanelMat = new THREE.MeshBasicMaterial({ color: '#FFF6E6', toneMapped: false });

// Shared module-level furniture geometries (cuts ~1,200 redundant GPU BufferGeometry allocations across 17 rooms!)
const _chairBaseGeo = new THREE.CylinderGeometry(0.055, 0.28, 0.42, 8);
const _chairSeatStdGeo = new THREE.BoxGeometry(0.56, 0.09, 0.54);
const _chairSeatExecGeo = new THREE.BoxGeometry(0.62, 0.09, 0.54);
const _chairBackStdGeo = new THREE.BoxGeometry(0.52, 0.60, 0.095);
const _chairBackExecGeo = new THREE.BoxGeometry(0.58, 0.72, 0.095);
const _chairHeadrestGeo = new THREE.BoxGeometry(0.42, 0.14, 0.10);
const _deskTopStdGeo = new THREE.BoxGeometry(2.15, 0.075, 0.98);
const _deskTopWideGeo = new THREE.BoxGeometry(3.2, 0.075, 0.98);
const _deskPedestalGeo = new THREE.BoxGeometry(0.48, 0.68, 0.84);
const _deskLegGeo = new THREE.BoxGeometry(0.09, 0.68, 0.84);
const _monStandGeo = new THREE.BoxGeometry(0.075, 0.26, 0.04);
const _monDualFrameGeo = new THREE.BoxGeometry(0.82, 0.46, 0.035);
const _monDualScreenGeo = new THREE.PlaneGeometry(0.76, 0.40);
const _monSingleFrameGeo = new THREE.BoxGeometry(0.92, 0.48, 0.035);
const _monSingleScreenGeo = new THREE.PlaneGeometry(0.86, 0.42);
const _keyboardPadGeo = new THREE.BoxGeometry(0.86, 0.016, 0.34);

/** 1-Draw-Call Instanced Architectural Office Ceiling LED Panel Grid (makes all 17 Floor 2 rooms glow crisply through glass Day & Night!) */
const Floor2CeilingLedPanels: React.FC<{ night: boolean }> = React.memo(({ night }) => {
  const panelRef = useRef<THREE.InstancedMesh>(null);
  const coords = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    // South panoramic front-row offices (Z = +17.2) + South perimeter sky gallery (Z = +24.8)
    for (let x = -38; x <= 38; x += 12.6) {
      pts.push([x, 7.22, 17.2]);
      pts.push([x, 7.22, 24.4]);
    }
    // Middle office row (Z = +6.6)
    for (let x = -38; x <= 38; x += 12.6) {
      pts.push([x, 7.22, 6.6]);
    }
    // Central grand corridor (Z = 0)
    for (let x = -36; x <= 36; x += 14.4) {
      pts.push([x, 7.22, 0.0]);
    }
    // North executive row (Chairman, Vice Chairman, Boardroom, R&D, Design: Z = -12.0)
    for (let x = -38; x <= 38; x += 12.6) {
      pts.push([x, 7.22, -12.0]);
    }
    return pts;
  }, []);

  useEffect(() => {
    const d = new THREE.Object3D();
    coords.forEach(([x, y, z], i) => {
      d.position.set(x, y, z);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      panelRef.current?.setMatrixAt(i, d.matrix);
    });
    if (panelRef.current) panelRef.current.instanceMatrix.needsUpdate = true;
  }, [coords]);

  return (
    <instancedMesh
      ref={panelRef}
      args={[undefined, undefined, coords.length]}
      material={_ceilingLedPanelMat}
      name="t2-instanced-ceiling-led-panels"
    >
      <boxGeometry args={[night ? 5.8 : 5.2, 0.06, 1.35]} />
    </instancedMesh>
  );
});

/** Streamlined Luxury Ergonomic Swivel Chair (3-4 draw calls vs 13 before — saves ~630 draw calls!) */
const SwivelChair: React.FC<{ pos: [number, number, number]; rotY?: number; executive?: boolean }> = ({
  pos,
  rotY = 0,
  executive = false
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.21, 0]} geometry={_chairBaseGeo} material={_chromeMetal} />
    <mesh position={[0, 0.44, 0]} geometry={executive ? _chairSeatExecGeo : _chairSeatStdGeo} material={_chairLeather} />
    <mesh
      position={[0, executive ? 0.84 : 0.78, 0.25]}
      rotation={[0.08, 0, 0]}
      geometry={executive ? _chairBackExecGeo : _chairBackStdGeo}
      material={_chairLeather}
    />
    {executive && <mesh position={[0, 1.22, 0.26]} geometry={_chairHeadrestGeo} material={_sofaBackLeather} />}
  </group>
);

const Floor2RichDetailsContext = React.createContext<boolean>(false);

/**
 * Luxury Corporate Workstation — Chair sits at EXACT local [0, 0, +0.72] facing -Z
 * to align 100% mathematically with EXACT_41_SEAT_MAP!
 */
const DeskUnit: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  wide?: boolean;
  style?: 'walnut' | 'graphite' | 'teak';
  dualScreen?: boolean;
  hasDivider?: boolean;
  hasPhone?: boolean;
  executiveChair?: boolean;
  richDetails?: boolean;
}> = ({
  pos,
  rotY = 0,
  wide = false,
  style = 'graphite',
  dualScreen = false,
  hasDivider = false,
  hasPhone = false,
  executiveChair = false,
  richDetails
}) => {
  const ctxRich = React.useContext(Floor2RichDetailsContext);
  const showRich = richDetails ?? ctxRich;
  const dw = wide ? 3.2 : 2.15;
  const topMat = style === 'walnut' ? _darkWalnut : style === 'teak' ? _richTeak : _graphiteDeskTop;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Desktop slab + left 3-drawer pedestal + right steel frame (shared geometries, 0 indoor shadow overhead!) */}
      <mesh position={[0, 0.72, 0]} geometry={wide ? _deskTopWideGeo : _deskTopStdGeo} material={topMat} />
      <mesh position={[-dw / 2 + 0.28, 0.34, 0]} geometry={_deskPedestalGeo} material={_cabinetMat} />
      <mesh position={[dw / 2 - 0.14, 0.34, 0]} geometry={_deskLegGeo} material={_matteBlack} />

      {/* Optional Acoustic Privacy Divider */}
      {hasDivider && (
        <mesh position={[0, 0.96, -0.47]} material={_dividerFabric}>
          <boxGeometry args={[dw - 0.08, 0.42, 0.04]} />
        </mesh>
      )}

      {/* Bright Glowing Slim-Bezel Monitors (clearly visible through Floor 2 glass from outside!) */}
      {dualScreen ? (
        <>
          {[-0.46, 0.46].map((mx, idx) => (
            <group key={mx} position={[mx, 0.76, -0.22]} rotation={[0, idx === 0 ? 0.09 : -0.09, 0]}>
              <mesh position={[0, 0.14, -0.03]} geometry={_monStandGeo} material={_titaniumMetal} />
              <mesh position={[0, 0.31, 0]} geometry={_monDualFrameGeo} material={_matteBlack} />
              <mesh
                position={[0, 0.31, 0.022]}
                geometry={_monDualScreenGeo}
                material={idx === 0 ? _monitorScreenPrimary : _monitorScreenSecondary}
              />
            </group>
          ))}
        </>
      ) : (
        <group position={[0, 0.76, -0.22]}>
          <mesh position={[0, 0.14, -0.03]} geometry={_monStandGeo} material={_titaniumMetal} />
          <mesh position={[0, 0.31, 0]} geometry={_monSingleFrameGeo} material={_matteBlack} />
          <mesh position={[0, 0.31, 0.022]} geometry={_monSingleScreenGeo} material={_monitorScreenPrimary} />
        </group>
      )}

      {/* Desk Mat + Keyboard (right under seated NPC hands at z = +0.18!) */}
      <mesh position={[0, 0.765, 0.18]} geometry={_keyboardPadGeo} material={_matteBlack} />

      {/* Fine Close-Up / Cutaway Micro-Props (drawer pulls, architect lamp, IP phone, wastebasket) */}
      {showRich && (
        <>
          <mesh position={[0, 0.44, -0.36]} material={_graphiteWall}>
            <boxGeometry args={[dw - 0.55, 0.48, 0.04]} />
          </mesh>
          <group position={[dw / 2 - 0.32, 0.76, -0.20]}>
            <mesh position={[-0.04, 0.22, 0.02]} rotation={[0, 0, 0.18]} material={_matteBlack}>
              <cylinderGeometry args={[0.014, 0.016, 0.42, 6]} />
            </mesh>
            <mesh position={[-0.17, 0.37, 0.05]} material={_warmCoveLed}>
              <sphereGeometry args={[0.036, 8, 8]} />
            </mesh>
          </group>
          {hasPhone && (
            <mesh position={[-dw / 2 + 0.34, 0.81, -0.06]} material={_matteBlack}>
              <boxGeometry args={[0.20, 0.11, 0.22]} />
            </mesh>
          )}
          <mesh position={[dw / 2 - 0.32, 0.17, 0.12]} material={_matteBlack}>
            <cylinderGeometry args={[0.13, 0.10, 0.34, 8]} />
          </mesh>
        </>
      )}

      {/* Ergonomic Swivel Chair at EXACT local [0, 0, +0.72] */}
      <SwivelChair pos={[0, 0, 0.72]} executive={executiveChair} />
    </group>
  );
};

/**
 * Sculptural Curved Walnut & Matte-Black Executive Desk (Inspired by Reference Photo 2!)
 * Chair sits at EXACT local [0, 0, +0.72] facing -Z!
 */
const SculpturalExecutiveDesk: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  showVisitors?: boolean;
  nameplate?: string;
  accent?: string;
}> = ({
  pos,
  rotY = 0,
  showVisitors = true,
  nameplate,
  accent = '#D4AF37'
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    {/* Sculpted Dark-Walnut Top Slab */}
    <mesh position={[0, 0.74, 0]} material={_darkWalnut} castShadow>
      <boxGeometry args={[3.75, 0.095, 1.16]} />
    </mesh>
    {/* Curved Matte-Black Left Loop & Sculpted Right Pedestal */}
    <mesh position={[-1.78, 0.39, 0]} rotation={[Math.PI / 2, 0, 0]} material={_matteBlack} castShadow>
      <cylinderGeometry args={[0.40, 0.40, 1.14, 14]} />
    </mesh>
    <mesh position={[0, 0.04, 0]} material={_darkWalnut}>
      <boxGeometry args={[3.35, 0.07, 1.06]} />
    </mesh>
    <mesh position={[1.25, 0.39, 0]} material={_matteBlack} castShadow>
      <boxGeometry args={[1.02, 0.68, 1.08]} />
    </mesh>
    {/* Warm Champagne Recessed Accent Curve LED */}
    <mesh position={[0.72, 0.40, 0.55]} rotation={[0, 0, -0.32]} material={_warmCoveLed}>
      <boxGeometry args={[0.045, 0.62, 0.04]} />
    </mesh>
    <mesh position={[0, 0.68, -0.59]} material={_warmCoveLed}>
      <boxGeometry args={[3.3, 0.035, 0.03]} />
    </mesh>
    {/* Ultra-Wide Silver Executive Monitor + Keyboard + Architect Lamp */}
    <mesh position={[0, 0.90, -0.22]} material={_chromeMetal}>
      <boxGeometry args={[0.10, 0.28, 0.05]} />
    </mesh>
    <mesh position={[0, 1.10, -0.20]} material={_matteBlack}>
      <boxGeometry args={[1.24, 0.54, 0.04]} />
    </mesh>
    <mesh position={[0, 1.10, -0.175]}>
      <planeGeometry args={[1.18, 0.48]} />
      <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.85} />
    </mesh>
    <mesh position={[0, 0.795, 0.20]} material={_matteBlack}>
      <boxGeometry args={[0.92, 0.012, 0.36]} />
    </mesh>
    <mesh position={[-0.08, 0.805, 0.20]} material={_cabinetMat}>
      <boxGeometry args={[0.44, 0.016, 0.14]} />
    </mesh>
    {/* Executive Brass/Titanium Desk Nameplate */}
    <group position={[-1.02, 0.85, -0.44]}>
      <mesh material={_matteBlack}>
        <boxGeometry args={[1.15, 0.16, 0.07]} />
      </mesh>
      <mesh position={[0, -0.075, 0]}>
        <boxGeometry args={[1.18, 0.025, 0.09]} />
        <meshStandardMaterial color={accent} metalness={0.88} roughness={0.22} />
      </mesh>
      {nameplate && (
        <Text position={[0, 0.01, -0.042]} rotation={[0, Math.PI, 0]} fontSize={0.072} color="#FDE68A" anchorX="center" anchorY="middle" fontWeight="bold">
          {nameplate}
        </Text>
      )}
    </group>
    {/* Executive High-Back Leather Chair at EXACT [0, 0, +0.72] */}
    <SwivelChair pos={[0, 0, 0.72]} executive />
    {/* 2 Opposite Visitor Armchairs (Inspired by Ref Photo 3!) */}
    {showVisitors &&
      [-0.86, 0.86].map((vx) => (
        <SwivelChair key={vx} pos={[vx, 0, -1.12]} rotY={Math.PI} />
      ))}
  </group>
);

/** Backlit Dark Fluted Wood Feature Wall (Inspired by Reference Photos 1 & 2!) */
const FlutedWoodWall: React.FC<{ pos: [number, number, number]; w: number; h?: number; rotY?: number; richDetails?: boolean }> = ({
  pos,
  w,
  h = 2.45,
  rotY = 0,
  richDetails = false
}) => {
  const slatCount = Math.max(6, Math.floor(w / 0.55));
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, h / 2, 0]} material={richDetails ? _graphiteWall : _darkWalnut}>
        <boxGeometry args={[w, h, 0.14]} />
      </mesh>
      {richDetails &&
        Array.from({ length: slatCount }).map((_, i) => {
          const sx = -w / 2 + 0.28 + (i / (slatCount - 1)) * (w - 0.56);
          return (
            <mesh key={i} position={[sx, h / 2, 0.08]} material={_darkWalnut}>
              <boxGeometry args={[0.18, h - 0.16, 0.07]} />
            </mesh>
          );
        })}
      {/* Recessed warm LED cove glow along top & bottom */}
      <mesh position={[0, h - 0.05, 0.10]} material={_warmCoveLed}>
        <boxGeometry args={[w - 0.2, 0.05, 0.05]} />
      </mesh>
      <mesh position={[0, 0.06, 0.10]} material={_warmCoveLed}>
        <boxGeometry args={[w - 0.2, 0.04, 0.04]} />
      </mesh>
    </group>
  );
};

/** Executive Dark Leather Sofa Lounge + Dark Veined Marble Coffee Table (Ref Photo 3!) */
const LuxurySofaLounge: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.015, 0.15]} rotation={[-Math.PI / 2, 0, 0]} material={_rugMat}>
      <planeGeometry args={[4.4, 3.3]} />
    </mesh>
    {/* Tufted 3-Seat Dark Leather Sofa */}
    <mesh position={[0, 0.34, -0.78]} material={_sofaLeather}>
      <boxGeometry args={[3.4, 0.44, 0.98]} />
    </mesh>
    <mesh position={[0, 0.68, -1.16]} material={_sofaBackLeather}>
      <boxGeometry args={[3.4, 0.52, 0.24]} />
    </mesh>
    <mesh position={[-1.6, 0.50, -0.78]} material={_sofaLeather}>
      <boxGeometry args={[0.22, 0.40, 0.98]} />
    </mesh>
    <mesh position={[1.6, 0.50, -0.78]} material={_sofaLeather}>
      <boxGeometry args={[0.22, 0.40, 0.98]} />
    </mesh>
    {/* Dark Veined Marble Coffee Table + Art Books */}
    <mesh position={[0, 0.24, 0.55]} material={_marbleCoffee}>
      <boxGeometry args={[1.9, 0.32, 1.05]} />
    </mesh>
    <mesh position={[0, 0.06, 0.55]} material={_champagneMat}>
      <boxGeometry args={[1.6, 0.10, 0.80]} />
    </mesh>
    <mesh position={[-0.25, 0.43, 0.55]} material={_ceramicMat}>
      <boxGeometry args={[0.42, 0.05, 0.30]} />
    </mesh>
  </group>
);

const OfficePlant: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.34, 0]} material={_plantPot}>
      <cylinderGeometry args={[0.28, 0.21, 0.68, 10]} />
    </mesh>
    <mesh position={[0, 0.68, 0]} material={_champagneMat}>
      <cylinderGeometry args={[0.29, 0.29, 0.03, 10]} />
    </mesh>
    <mesh position={[0, 1.04, 0]} material={_plantLeaf}>
      <dodecahedronGeometry args={[0.44, 0]} />
    </mesh>
    <mesh position={[0.22, 0.92, 0.14]} material={_plantLeafBright}>
      <dodecahedronGeometry args={[0.28, 0]} />
    </mesh>
  </group>
);

const FilingCabinet: React.FC<{ pos: [number, number, number]; rotY?: number; w?: number }> = ({
  pos,
  rotY = 0,
  w = 2.2
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.74, 0]} material={_cabinetMat} castShadow>
      <boxGeometry args={[w, 1.48, 0.54]} />
    </mesh>
    <mesh position={[0, 1.49, 0]} material={_darkWalnut}>
      <boxGeometry args={[w + 0.04, 0.05, 0.58]} />
    </mesh>
    <mesh position={[0, 1.05, 0.28]} material={_chromeMetal}>
      <boxGeometry args={[w - 0.35, 0.025, 0.02]} />
    </mesh>
    <mesh position={[0, 0.52, 0.28]} material={_chromeMetal}>
      <boxGeometry args={[w - 0.35, 0.025, 0.02]} />
    </mesh>
  </group>
);

const WallClock: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={_matteBlack}>
      <cylinderGeometry args={[0.32, 0.32, 0.06, 20]} />
    </mesh>
    <mesh position={[0, 0, 0.035]}>
      <circleGeometry args={[0.27, 20]} />
      <meshStandardMaterial color="#1B2330" roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.07, 0.042]} material={_champagneMat}>
      <boxGeometry args={[0.02, 0.16, 0.01]} />
    </mesh>
    <mesh position={[0.06, 0, 0.042]} material={_chromeMetal}>
      <boxGeometry args={[0.13, 0.016, 0.01]} />
    </mesh>
  </group>
);

const FramedArt: React.FC<{ pos: [number, number, number]; rotY?: number; w?: number; h?: number }> = ({
  pos,
  rotY = 0,
  w = 1.6,
  h = 1.25
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh material={_matteBlack}>
      <boxGeometry args={[w + 0.12, h + 0.12, 0.06]} />
    </mesh>
    <mesh position={[0, 0, 0.035]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial color="#2D3542" roughness={0.6} />
    </mesh>
    <mesh position={[-w * 0.14, h * 0.06, 0.042]} rotation={[0, 0, 0.35]} material={_champagneMat}>
      <planeGeometry args={[w * 0.42, h * 0.18]} />
    </mesh>
    <mesh position={[w * 0.16, -h * 0.12, 0.04]} rotation={[0, 0, -0.25]} material={_electricBlueBar}>
      <planeGeometry args={[w * 0.34, h * 0.10]} />
    </mesh>
  </group>
);

const VendingMachine: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.0, 0]} material={_matteBlack} castShadow>
      <boxGeometry args={[1.18, 2.0, 0.86]} />
    </mesh>
    <mesh position={[-0.14, 1.15, 0.44]}>
      <planeGeometry args={[0.72, 1.22]} />
      <meshStandardMaterial color="#0F1D30" emissive="#38BDF8" emissiveIntensity={0.48} />
    </mesh>
    {[1.52, 1.24, 0.96, 0.68].map((ry, idx) => (
      <mesh key={ry} position={[-0.14, ry, 0.45]}>
        <boxGeometry args={[0.64, 0.12, 0.03]} />
        <meshStandardMaterial
          color={idx % 2 === 0 ? '#0EA5E9' : '#F59E0B'}
          emissive={idx % 2 === 0 ? '#0EA5E9' : '#F59E0B'}
          emissiveIntensity={0.45}
        />
      </mesh>
    ))}
    <mesh position={[0.38, 1.12, 0.44]} material={_titaniumMetal}>
      <boxGeometry args={[0.20, 0.45, 0.04]} />
    </mesh>
    <mesh position={[-0.14, 0.30, 0.44]} material={_graphiteWall}>
      <boxGeometry args={[0.72, 0.24, 0.05]} />
    </mesh>
  </group>
);

const WallScreen: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  w?: number;
  h?: number;
  tex: THREE.Texture;
}> = ({ pos, rotY = 0, w = 4.6, h = 2.1, tex }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh material={_matteBlack}>
      <boxGeometry args={[w + 0.2, h + 0.2, 0.1]} />
    </mesh>
    <mesh position={[0, 0, 0.06]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={0.85} />
    </mesh>
  </group>
);

/** Renders luxury bespoke interior furniture tailored to ALL 17 Floor 2 rooms! */
const RoomFurniture: React.FC<{
  def: T2RoomDef;
  night: boolean;
  richDetails: boolean;
  screens: Record<string, THREE.Texture>;
}> = ({ def, night, richDetails, screens }) => {
  const cx = (def.x1 + def.x2) / 2;

  switch (def.kind) {
    case 'chairman':
      return (
        <group>
          {/* Backlit Dark Fluted Walnut Feature Wall (Ref Photos 1 & 2!) */}
          <FlutedWoodWall pos={[cx, 0, -21.25]} w={14.8} h={2.5} richDetails={richDetails} />
          {/* Sculptural Curved Chairman Desk (Nguyễn Anh Tuấn at -36.0, -16.08) + VIP Visitor Chairs */}
          <SculpturalExecutiveDesk
            pos={[cx, 0, -16.8]}
            showVisitors
            nameplate="CHỦ TỊCH · NGUYỄN ANH TUẤN"
            accent="#D4AF37"
          />
          <ATLogo3D position={[cx, 1.78, -20.9]} scale={0.56} night={night} />
          <WallScreen pos={[cx - 4.7, 1.38, -21.0]} w={4.2} h={1.65} tex={screens.chairman} />
          <WallClock pos={[cx + 5.8, 1.9, -21.05]} />
          {/* VIP Dark Leather Sofa Lounge + Dark Marble Coffee Table (Ref Photo 3!) */}
          <LuxurySofaLounge pos={[cx - 3.4, 0, -7.2]} rotY={0.14} />
          {/* Private Round Executive Discussion Table */}
          <group position={[cx + 4.1, 0, -7.8]}>
            <mesh position={[0, 0.72, 0]} material={_darkWalnut}>
              <cylinderGeometry args={[1.55, 1.55, 0.09, 24]} />
            </mesh>
            <mesh position={[0, 0.36, 0]} material={_matteBlack}>
              <cylinderGeometry args={[0.16, 0.52, 0.72, 12]} />
            </mesh>
            <SwivelChair pos={[-1.95, 0, 0]} rotY={-Math.PI / 2} />
            <SwivelChair pos={[1.95, 0, 0]} rotY={Math.PI / 2} />
          </group>
          {/* Illuminated AT EV Scale Model Showcase Credenza */}
          <group position={[cx + 5.5, 0, -17.2]}>
            <mesh position={[0, 0.45, 0]} material={_cabinetMat}>
              <boxGeometry args={[3.4, 0.9, 1.2]} />
            </mesh>
            <mesh position={[0, 0.91, 0]} material={_champagneMat}>
              <boxGeometry args={[3.44, 0.04, 1.24]} />
            </mesh>
            <CarModel3D position={[-0.85, 0.94, 0]} variant="coupe" color="#00C8FF" detail="low" scale={0.28} />
            <CarModel3D position={[0.85, 0.94, 0]} variant="sedan" color="#E2E8F0" detail="low" scale={0.28} />
          </group>
          <OfficePlant pos={[cx - 6.8, 0, -19.8]} scale={1.15} />
          <OfficePlant pos={[cx + 6.8, 0, -4.0]} scale={1.08} />
        </group>
      );

    case 'vice_chairman':
      return (
        <group>
          {/* Dedicated Private Executive Suite for PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU */}
          <FlutedWoodWall pos={[cx, 0, -21.25]} w={12.8} h={2.45} richDetails={richDetails} />
          {/* Sculptural Curved Vice Chairman Desk (Đỗ Chí Hiếu at -21.0, -16.08) */}
          <SculpturalExecutiveDesk
            pos={[cx, 0, -16.8]}
            showVisitors
            nameplate="PHÓ CHỦ TỊCH · ĐỖ CHÍ HIẾU"
            accent="#00C8FF"
          />
          <ATLogo3D position={[cx + 4.4, 1.72, -20.9]} scale={0.46} night={night} />
          <WallScreen pos={[cx - 1.2, 1.45, -20.95]} w={5.2} h={1.85} tex={screens.vice} />
          <WallClock pos={[cx + 5.4, 1.9, -21.0]} />
          {/* VIP Executive Reception Sofa & Marble Table */}
          <LuxurySofaLounge pos={[cx, 0, -7.8]} rotY={0} />
          <FilingCabinet pos={[cx - 5.9, 0, -14.8]} rotY={Math.PI / 2} w={3.8} />
          <FramedArt pos={[cx - 6.75, 1.55, -8.5]} rotY={Math.PI / 2} />
          <OfficePlant pos={[cx - 5.6, 0, -4.2]} scale={1.08} />
          <OfficePlant pos={[cx + 5.6, 0, -4.2]} scale={1.05} />
        </group>
      );

    case 'boardroom':
      return (
        <group name="t2-company-meeting-boardroom">
          {/* Dark Fluted Timber & Warm Cove Lighting Walls (Directly inspired by Ref Photo 1!) */}
          <FlutedWoodWall pos={[cx, 0, -21.25]} w={26.4} h={2.5} richDetails={richDetails} />
          <FlutedWoodWall pos={[cx - 13.75, 0, -12.0]} w={17.5} h={2.4} rotY={Math.PI / 2} richDetails={richDetails} />
          <FlutedWoodWall pos={[cx + 13.75, 0, -12.0]} w={17.5} h={2.4} rotY={-Math.PI / 2} richDetails={richDetails} />

          {/* Dark Textured Boardroom Carpet */}
          <mesh position={[cx, 0.042, -12.0]} rotation={[-Math.PI / 2, 0, 0]} material={_rugMat}>
            <planeGeometry args={[24.5, 14.5]} />
          </mesh>

          {/* Giant 19.2m Dark Walnut Corporate Conference Table + Metallic Center Inlay */}
          <mesh position={[cx, 0.72, -12.0]} material={_darkWalnut}>
            <boxGeometry args={[19.2, 0.14, 4.4]} />
          </mesh>
          <mesh position={[cx, 0.795, -12.0]} material={_matteBlack}>
            <boxGeometry args={[17.2, 0.015, 0.85]} />
          </mesh>
          <mesh position={[cx - 6.4, 0.36, -12.0]} material={_matteBlack}>
            <boxGeometry args={[1.4, 0.72, 2.8]} />
          </mesh>
          <mesh position={[cx + 6.4, 0.36, -12.0]} material={_matteBlack}>
            <boxGeometry args={[1.4, 0.72, 2.8]} />
          </mesh>

          {/* Water Carafe Trays & Glassware along the Walnut Table (Cutaway/Meeting/Ultra!) */}
          {richDetails &&
            [-6.2, -2.0, 2.0, 6.2].map((tx) => (
              <group key={`tray-${tx}`} position={[cx + tx, 0.81, -12.0]}>
                <mesh material={_matteBlack}>
                  <boxGeometry args={[0.85, 0.03, 0.42]} />
                </mesh>
                <mesh position={[0, 0.14, 0]} material={_glassCarafeMat}>
                  <cylinderGeometry args={[0.055, 0.075, 0.26, 10]} />
                </mesh>
                <mesh position={[-0.22, 0.08, 0.05]} material={_glassCarafeMat}>
                  <cylinderGeometry args={[0.04, 0.036, 0.12, 8]} />
                </mesh>
                <mesh position={[0.22, 0.08, -0.05]} material={_glassCarafeMat}>
                  <cylinderGeometry args={[0.04, 0.036, 0.12, 8]} />
                </mesh>
              </group>
            ))}

          {/* 20 Executive Leather Swivel Chairs surrounding table (10 North + 10 South) + Chairman Head Chair */}
          {Array.from({ length: 10 }).map((_, i) => {
            const x = cx - 8.1 + i * 1.8;
            return (
              <React.Fragment key={`bc-${i}`}>
                {/* North chair sits at z=-14.8 facing South (+Z => rotY = Math.PI!) */}
                <SwivelChair pos={[x, 0, -14.8]} rotY={Math.PI} executive />
                {/* South chair sits at z=-9.2 facing North (-Z => rotY = 0!) */}
                <SwivelChair pos={[x, 0, -9.2]} rotY={0} executive />
              </React.Fragment>
            );
          })}
          {/* Chairman Head Chair at West end (x=-10.4 facing East +X => rotY = -Math.PI/2!) */}
          <SwivelChair pos={[cx - 10.4, 0, -12.0]} rotY={-Math.PI / 2} executive />

          {/* Giant 12m LED Presentation Wall + Interactive Smartboard + ATLogo3D + Wall Clock */}
          <WallScreen pos={[cx, 1.48, -20.95]} w={11.8} h={2.05} tex={screens.board} />
          <ATLogo3D position={[cx - 8.8, 1.62, -20.85]} scale={0.54} night={night} />
          <WallClock pos={[cx + 9.2, 1.82, -20.98]} />
          {/* Table conference mic / telemetry LED bar */}
          <mesh position={[cx, 0.805, -12.0]} material={_electricBlueBar}>
            <boxGeometry args={[14.6, 0.025, 0.06]} />
          </mesh>
          <OfficePlant pos={[cx - 12.2, 0, -19.8]} scale={1.15} />
          <OfficePlant pos={[cx + 12.2, 0, -19.8]} scale={1.15} />
          <OfficePlant pos={[cx - 12.2, 0, -4.4]} />
          <OfficePlant pos={[cx + 12.2, 0, -4.4]} />
        </group>
      );

    case 'rd':
      return (
        <group>
          <DeskUnit pos={[18.0, 0, -16.4]} wide style="graphite" dualScreen />
          <DeskUnit pos={[24.5, 0, -16.4]} wide style="graphite" dualScreen />
          <DeskUnit pos={[21.5, 0, -6.8]} rotY={Math.PI} wide style="graphite" dualScreen />
          {/* 800V Solid-State Battery & EV Inverter Lab Bench */}
          <group position={[21.5, 0, -11.5]}>
            <mesh position={[0, 0.48, 0]} material={_cabinetMat} castShadow>
              <boxGeometry args={[6.4, 0.96, 2.2]} />
            </mesh>
            <mesh position={[0, 0.98, 0]} material={_titaniumMetal}>
              <boxGeometry args={[6.5, 0.06, 2.3]} />
            </mesh>
            <mesh position={[-1.0, 1.18, 0]} material={_batteryMat}>
              <boxGeometry args={[3.6, 0.34, 1.35]} />
            </mesh>
            <mesh position={[1.95, 1.24, 0]} rotation={[0, 0, Math.PI / 2]} material={_motorMat}>
              <cylinderGeometry args={[0.32, 0.32, 0.95, 14]} />
            </mesh>
            <mesh position={[-1.0, 1.38, 0]} material={_electricBlueBar}>
              <boxGeometry args={[3.2, 0.04, 0.08]} />
            </mesh>
          </group>
          <WallScreen pos={[cx, 1.45, -20.95]} w={6.2} h={1.9} tex={screens.rd} />
          <OfficePlant pos={[15.5, 0, -4.0]} />
        </group>
      );

    case 'design':
      return (
        <group>
          <DeskUnit pos={[33.0, 0, -16.5]} wide style="graphite" dualScreen />
          <DeskUnit pos={[39.8, 0, -16.5]} wide style="graphite" dualScreen />
          {/* 2 Sculpted EV Clay/Concept Scale Models on Dark Titanium Display Plinths */}
          <group position={[33.2, 0, -9.8]}>
            <mesh position={[0, 0.36, 0]} material={_marbleCoffee} castShadow>
              <boxGeometry args={[3.4, 0.72, 1.85]} />
            </mesh>
            <mesh position={[0, 0.73, 0]} material={_electricBlueBar}>
              <boxGeometry args={[3.44, 0.025, 1.89]} />
            </mesh>
            <CarModel3D position={[0, 0.75, 0]} variant="coupe" color="#E2E8F0" detail="low" scale={0.44} />
          </group>
          <group position={[39.6, 0, -9.8]}>
            <mesh position={[0, 0.36, 0]} material={_marbleCoffee} castShadow>
              <boxGeometry args={[3.4, 0.72, 1.85]} />
            </mesh>
            <mesh position={[0, 0.73, 0]} material={_electricBlueBar}>
              <boxGeometry args={[3.44, 0.025, 1.89]} />
            </mesh>
            <CarModel3D position={[0, 0.75, 0]} variant="sedan" color="#0284C7" detail="low" scale={0.44} />
          </group>
          <WallScreen pos={[cx, 1.45, -20.95]} w={6.4} h={1.9} tex={screens.design} />
          <FramedArt pos={[43.65, 1.5, -11.5]} rotY={-Math.PI / 2} w={2.4} h={1.4} />
        </group>
      );

    case 'hr':
      return (
        <group>
          <DeskUnit pos={[-40.0, 0, 5.8]} style="teak" hasPhone />
          <DeskUnit pos={[-34.0, 0, 7.9]} rotY={Math.PI} style="teak" hasPhone />
          <FilingCabinet pos={[-42.8, 0, 6.8]} rotY={Math.PI / 2} w={4.2} />
          <WallClock pos={[-37.0, 1.85, 10.6]} rotY={Math.PI} />
          <OfficePlant pos={[-31.5, 0, 9.5]} />
        </group>
      );

    case 'finance':
      return (
        <group>
          <DeskUnit pos={[-26.8, 0, 5.8]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[-23.0, 0, 5.8]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[-19.2, 0, 5.8]} style="graphite" dualScreen hasDivider />
          <FilingCabinet pos={[-23.5, 0, 9.95]} w={6.2} />
          {/* Multifunction Corporate Laser Printer & Safe */}
          <group position={[-17.4, 0, 9.6]}>
            <mesh position={[0, 0.56, 0]} material={_cabinetMat}>
              <boxGeometry args={[1.05, 1.12, 0.80]} />
            </mesh>
            <mesh position={[0, 1.15, 0]} material={_ceramicMat}>
              <boxGeometry args={[0.96, 0.14, 0.72]} />
            </mesh>
          </group>
        </group>
      );

    case 'it':
      return (
        <group>
          <DeskUnit pos={[-12.6, 0, 5.9]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[-9.0, 0, 5.9]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[-5.4, 0, 5.9]} style="graphite" dualScreen hasDivider />
          {/* 3 Enterprise Server Racks with Glowing Cyan & Green Telemetry Strips */}
          {[-13.5, -11.4, -9.3].map((rx) => (
            <group key={`srv-${rx}`} position={[rx, 0, 9.85]}>
              <mesh position={[0, 1.05, 0]} material={_matteBlack} castShadow>
                <boxGeometry args={[1.15, 2.1, 0.9]} />
              </mesh>
              <mesh position={[0, 1.65, -0.46]}>
                <boxGeometry args={[0.78, 0.08, 0.04]} />
                <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={1.65} />
              </mesh>
              <mesh position={[0, 1.32, -0.46]}>
                <boxGeometry args={[0.78, 0.08, 0.04]} />
                <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={1.45} />
              </mesh>
              <mesh position={[0, 0.98, -0.46]}>
                <boxGeometry args={[0.78, 0.08, 0.04]} />
                <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.35} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case 'pantry':
      return (
        <group>
          {/* Dark Stone Espresso & Pantry Bar + Coffee Machine */}
          <mesh position={[3.2, 0.48, 9.6]} material={_stoneCounter} castShadow>
            <boxGeometry args={[6.6, 0.96, 1.05]} />
          </mesh>
          <mesh position={[3.2, 0.98, 9.6]} material={_marbleCoffee}>
            <boxGeometry args={[6.75, 0.06, 1.15]} />
          </mesh>
          <mesh position={[1.2, 1.24, 9.6]} material={_matteBlack}>
            <boxGeometry args={[0.82, 0.46, 0.56]} />
          </mesh>
          {/* Beverage & Snack Vending Machine */}
          <VendingMachine pos={[8.2, 0, 9.6]} rotY={Math.PI} />
          {/* 2 Bistro Café Tables + Chairs + Relax Sofa */}
          {[0.6, 5.2].map((tx) => (
            <group key={`cafe-${tx}`} position={[tx, 0, 5.6]}>
              <mesh position={[0, 0.72, 0]} material={_richTeak}>
                <cylinderGeometry args={[0.86, 0.86, 0.07, 16]} />
              </mesh>
              <mesh position={[0, 0.36, 0]} material={_matteBlack}>
                <cylinderGeometry args={[0.07, 0.30, 0.72, 8]} />
              </mesh>
              <SwivelChair pos={[-1.08, 0, 0]} rotY={-Math.PI / 2} />
              <SwivelChair pos={[1.08, 0, 0]} rotY={Math.PI / 2} />
            </group>
          ))}
          <OfficePlant pos={[8.8, 0, 4.0]} />
        </group>
      );

    case 'wc':
      return (
        <group>
          {/* Dark Slate Restroom Stalls + Ceramic Vanity Counter + Mirrors */}
          {[11.6, 14.0, 16.4].map((sx) => (
            <group key={`wc-${sx}`} position={[sx, 0, 9.1]}>
              <mesh position={[0, 0.92, 0]} material={_cabinetMat}>
                <boxGeometry args={[1.95, 1.84, 2.2]} />
              </mesh>
              <mesh position={[0, 0.92, -1.11]} material={_titaniumMetal}>
                <boxGeometry args={[0.06, 0.34, 0.04]} />
              </mesh>
            </group>
          ))}
          <mesh position={[14.0, 0.46, 5.1]} material={_marbleCoffee}>
            <boxGeometry args={[5.0, 0.92, 0.82]} />
          </mesh>
          {[12.6, 14.0, 15.4].map((bx) => (
            <mesh key={`sink-${bx}`} position={[bx, 0.94, 5.1]} material={_ceramicMat}>
              <cylinderGeometry args={[0.26, 0.22, 0.08, 12]} />
            </mesh>
          ))}
          {/* Illuminated Vietnamese Emergency Exit Sign: LỐI THOÁT HIỂM */}
          <group position={[14.0, 2.24, 2.75]}>
            <mesh>
              <boxGeometry args={[2.1, 0.44, 0.08]} />
              <meshStandardMaterial color="#15803D" emissive="#22C55E" emissiveIntensity={1.5} />
            </mesh>
            <Text position={[0, 0, 0.05]} fontSize={0.21} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
              LỐI THOÁT HIỂM
            </Text>
          </group>
        </group>
      );

    case 'qc':
      return (
        <group>
          <DeskUnit pos={[21.0, 0, 5.9]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[24.5, 0, 5.9]} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[28.0, 0, 5.9]} style="graphite" hasDivider />
          <WallScreen pos={[cx, 1.38, 10.45]} rotY={Math.PI} w={5.2} h={1.55} tex={screens.qc} />
          <FilingCabinet pos={[19.2, 0, 9.7]} rotY={Math.PI / 2} w={1.8} />
        </group>
      );

    case 'ev_eng':
      return (
        <group>
          <DeskUnit pos={[34.0, 0, 5.8]} style="graphite" dualScreen />
          <DeskUnit pos={[37.8, 0, 5.8]} style="graphite" dualScreen />
          <DeskUnit pos={[41.2, 0, 7.8]} rotY={Math.PI} style="graphite" dualScreen />
          {/* EV High-Voltage Battery Pack & Electric Traction Motor Cutaway Bench */}
          <group position={[36.2, 0, 9.5]}>
            <mesh position={[0, 0.32, 0]} material={_cabinetMat}>
              <boxGeometry args={[6.4, 0.64, 1.35]} />
            </mesh>
            <mesh position={[-1.4, 0.80, 0]} material={_batteryMat}>
              <boxGeometry args={[3.1, 0.36, 1.05]} />
            </mesh>
            <mesh position={[1.8, 0.88, 0]} rotation={[0, 0, Math.PI / 2]} material={_motorMat}>
              <cylinderGeometry args={[0.34, 0.34, 1.25, 14]} />
            </mesh>
          </group>
        </group>
      );

    case 'sales':
      return (
        <group>
          <DeskUnit pos={[-35.0, 0, 18.6]} rotY={Math.PI} wide style="walnut" dualScreen hasPhone executiveChair />
          <WallScreen pos={[-35.0, 1.42, 13.3]} w={5.6} h={1.65} tex={screens.sales} />
          <LuxurySofaLounge pos={[-40.5, 0, 16.5]} rotY={Math.PI / 2} />
          <WallClock pos={[-29.0, 1.85, 13.3]} />
          <OfficePlant pos={[-28.0, 0, 19.6]} />
        </group>
      );

    case 'marketing':
      return (
        <group>
          <DeskUnit pos={[-21.8, 0, 18.6]} rotY={Math.PI} style="teak" dualScreen />
          <DeskUnit pos={[-16.2, 0, 18.6]} rotY={Math.PI} style="teak" dualScreen />
          <WallScreen pos={[-19.0, 1.42, 13.3]} w={5.8} h={1.65} tex={screens.mkt} />
          <FramedArt pos={[-25.55, 1.48, 17.0]} rotY={Math.PI / 2} w={2.1} h={1.2} />
          <OfficePlant pos={[-13.4, 0, 14.5]} />
        </group>
      );

    case 'open_office':
      return (
        <group>
          {/* North-row workstations for emp-01 (Trần Đức Anh) & emp-02 (Vũ Tuấn Minh) — chairs at z=15.52! */}
          <DeskUnit pos={[-7.5, 0, 14.8]} rotY={0} style="graphite" dualScreen hasDivider />
          <DeskUnit pos={[8.5, 0, 14.8]} rotY={0} style="graphite" dualScreen hasDivider />
          {/* South-row luxury Open-Office workstations (chairs at z=17.88) */}
          {[-8.0, -3.5, 1.0, 5.5, 10.0].map((ox) => (
            <DeskUnit key={`oo-${ox}`} pos={[ox, 0, 18.6]} rotY={Math.PI} style="graphite" dualScreen hasDivider />
          ))}
          <FilingCabinet pos={[-11.35, 0, 17.2]} rotY={Math.PI / 2} w={4.4} />
          <WallClock pos={[-3.0, 1.85, 13.3]} />
          <FramedArt pos={[4.5, 1.48, 13.3]} w={2.4} h={1.25} />
          <OfficePlant pos={[-11.0, 0, 13.9]} />
          <OfficePlant pos={[13.0, 0, 13.9]} />
        </group>
      );

    case 'cs':
      return (
        <group>
          <DeskUnit pos={[18.2, 0, 18.6]} rotY={Math.PI} style="graphite" dualScreen hasPhone hasDivider />
          <DeskUnit pos={[23.8, 0, 18.6]} rotY={Math.PI} style="graphite" dualScreen hasPhone hasDivider />
          <WallScreen pos={[21.0, 1.42, 13.3]} w={5.4} h={1.65} tex={screens.cs} />
          <OfficePlant pos={[26.6, 0, 14.5]} />
        </group>
      );

    case 'production':
      return (
        <group>
          {[31.2, 34.4, 37.6, 40.8].map((px) => (
            <DeskUnit key={`pd-${px}`} pos={[px, 0, 18.6]} rotY={Math.PI} style="graphite" dualScreen hasDivider />
          ))}
          <WallScreen pos={[36.0, 1.42, 13.3]} w={6.6} h={1.7} tex={screens.prod} />
          <OfficePlant pos={[29.2, 0, 14.5]} />
        </group>
      );

    default:
      return null;
  }
};

export const HQFloor2Offices3D: React.FC<HQFloor2Offices3DProps> = React.memo(({
  rooms,
  selectedRoomId,
  isCutaway,
  night,
  quality = 'balanced',
  meetingActive = false,
  showLabels,
  onSelectRoom
}) => {
  const wallH = isCutaway ? T2_WALL_H_CUTAWAY : T2_WALL_H_FULL;
  const richDetails = isCutaway || meetingActive || quality === 'ultra';
  const corridorGraniteTex = useMemo(() => getGraniteFloorTexture(16, 4), []);

  // 100% Pure Vietnamese Unicode Digital Telemetry & Presentation Wall Screens!
  const screens = useMemo(
    () => ({
      chairman: getBillboardTexture('CHỦ TỊCH · NGUYỄN ANH TUẤN', 'NGUYỄN ANH TUẤN MOTORS · LÃNH ĐẠO TỐI CAO', '#0E172A', '#1E293B', '#D4AF37'),
      vice: getBillboardTexture('PHÓ CHỦ TỊCH · ĐỖ CHÍ HIẾU', 'ĐIỀU HÀNH VẬN HÀNH & NHÀ MÁY EV', '#09182C', '#162844', '#00C8FF'),
      board: getBillboardTexture('HỌP TOÀN TẬP ĐOÀN', 'CHỦ TỊCH NGUYỄN ANH TUẤN · PHÓ CHỦ TỊCH ĐỖ CHÍ HIẾU', '#071426', '#162844', '#00C8FF'),
      rd: getBillboardTexture('NGHIÊN CỨU & PHÁT TRIỂN', 'CÔNG NGHỆ PIN THỂ RẮN · NỀN TẢNG 800V', '#052E16', '#14532D', '#10B981'),
      design: getBillboardTexture('THIẾT KẾ Ô TÔ ĐIỆN', 'AT R1 · AT S1 · AT X1 · AT M1 · AT T1', '#0C1F38', '#172554', '#38BDF8'),
      qc: getBillboardTexture('KIỂM SOÁT CHẤT LƯỢNG', 'CHUẨN KIỂM ĐỊNH PIN & AN TOÀN XE ĐIỆN', '#0F2929', '#134E4A', '#22C55E'),
      sales: getBillboardTexture('KINH DOANH Ô TÔ ĐIỆN', 'DOANH SỐ SHOWROOM & ĐƠN ĐẶT XE AT', '#1E1B18', '#422006', '#D4AF37'),
      mkt: getBillboardTexture('CHIẾN DỊCH MARKETING', 'DRIVE THE FUTURE · THƯƠNG HIỆU TOÀN CẦU', '#0E1A35', '#1E1B4B', '#00D4FF'),
      cs: getBillboardTexture('CHĂM SÓC KHÁCH HÀNG', 'BẢO HÀNH PIN EV & HỖ TRỢ KHÁCH VIP 24/7', '#042F2E', '#115E59', '#14B8A6'),
      prod: getBillboardTexture('ĐIỀU HÀNH SẢN XUẤT', 'DÂY CHUYỀN NHÀ MÁY EV · 120 XE / NGÀY', '#0A1E34', '#0C4A6E', '#0EA5E9')
    }),
    []
  );

  const handleRoomClick = (def: T2RoomDef) => {
    if (!onSelectRoom) return;
    const match = rooms.find((r) => r.id === def.id);
    if (match) {
      onSelectRoom(match);
    } else {
      onSelectRoom({
        id: def.id,
        roomNumber: def.roomNumber,
        name: def.labelVi,
        departmentId: def.departmentId || 'dept-exec',
        floor: 2,
        roomType: def.kind === 'boardroom' ? 'boardroom' : 'office',
        description: `Không gian tầng 2 · ${def.labelVi}`,
        posX: (def.x1 + def.x2) / 2,
        posY: T2_FLOOR_Y,
        posZ: (def.z1 + def.z2) / 2,
        width: def.x2 - def.x1,
        depth: def.z2 - def.z1,
        accentColor: def.accent
      });
    }
  };

  return (
    <Floor2RichDetailsContext.Provider value={richDetails}>
    <group position={[0, T2_FLOOR_Y, 0]} name="hq-floor2-complete-offices">
      {/* 1-Draw-Call Instanced Warm-White Office Ceiling LED Panels (hidden in top-down Cutaway, bright through glass Day & Night!) */}
      {!isCutaway && <Floor2CeilingLedPanels night={night} />}

      {/* Main Central Dark-Granite Illuminated Corridor + Electric-Blue Guide Strips */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[HQ_BLDG_W - 4, 0.03, 5.0]} />
        <meshStandardMaterial
          map={corridorGraniteTex}
          color="#3A4456"
          emissive="#3A4860"
          emissiveIntensity={night ? 0.30 : 0.18}
          roughness={0.32}
          metalness={0.28}
        />
      </mesh>
      <mesh position={[0, 0.034, -2.25]} material={_electricBlueBar}>
        <boxGeometry args={[HQ_BLDG_W - 6, 0.01, 0.06]} />
      </mesh>
      <mesh position={[0, 0.034, 2.25]} material={_electricBlueBar}>
        <boxGeometry args={[HQ_BLDG_W - 6, 0.01, 0.06]} />
      </mesh>

      {/* South connecting aisle strip */}
      <mesh position={[0, 0.015, 11.9]} receiveShadow>
        <boxGeometry args={[HQ_BLDG_W - 4, 0.03, 2.2]} />
        <meshStandardMaterial map={corridorGraniteTex} color="#2C3442" roughness={0.32} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.034, 11.9]} material={_warmCoveLed}>
        <boxGeometry args={[HQ_BLDG_W - 8, 0.01, 0.05]} />
      </mesh>

      {/* T2 Central Sảnh & Thang Máy Core (100% Vietnamese Signs: SẢNH TẦNG 2 & THANG MÁY!) */}
      <group position={[0, 0, 0]} name="t2-elevator-stair-lobby">
        {/* Floor 2 Concierge / Check-in Desk */}
        <mesh position={[-3.4, 0.54, 0.75]} material={_marbleCoffee} castShadow>
          <boxGeometry args={[3.4, 1.08, 0.92]} />
        </mesh>
        <mesh position={[-3.4, 1.10, 0.75]} material={_champagneMat}>
          <boxGeometry args={[3.5, 0.06, 0.98]} />
        </mesh>
        <mesh position={[-3.4, 0.14, 1.23]} material={_electricBlueBar}>
          <boxGeometry args={[3.2, 0.04, 0.03]} />
        </mesh>
        <Text position={[-3.4, 0.66, 1.24]} fontSize={0.20} color="#E2E8F0" anchorX="center" anchorY="middle" fontWeight="bold">
          SẢNH TẦNG 2
        </Text>

        {/* Brushed-Gunmetal Elevator Core + Glowing Vietnamese THANG MÁY Signage */}
        <mesh position={[3.4, 1.25, 0]} material={_graphiteWall} castShadow>
          <boxGeometry args={[2.7, 2.5, 2.7]} />
        </mesh>
        <mesh position={[3.4, 1.02, 1.37]} material={_titaniumMetal}>
          <boxGeometry args={[1.55, 2.04, 0.04]} />
        </mesh>
        <mesh position={[3.4, 1.02, 1.40]} material={_matteBlack}>
          <boxGeometry args={[0.05, 2.04, 0.02]} />
        </mesh>
        <mesh position={[3.4, 2.52, 0]} material={_electricBlueBar}>
          <boxGeometry args={[2.8, 0.08, 2.8]} />
        </mesh>
        {/* Crisp Vietnamese THANG MÁY plaque facing South & North corridors */}
        <group position={[3.4, 2.26, 1.40]}>
          <mesh>
            <boxGeometry args={[1.85, 0.34, 0.05]} />
            <meshStandardMaterial color="#0A111C" roughness={0.3} />
          </mesh>
          <Text position={[0, 0, 0.035]} fontSize={0.18} color="#38BDF8" anchorX="center" anchorY="middle" fontWeight="bold">
            THANG MÁY
          </Text>
        </group>
        <group position={[3.4, 2.26, -1.40]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <boxGeometry args={[1.85, 0.34, 0.05]} />
            <meshStandardMaterial color="#0A111C" roughness={0.3} />
          </mesh>
          <Text position={[0, 0, 0.035]} fontSize={0.18} color="#38BDF8" anchorX="center" anchorY="middle" fontWeight="bold">
            THANG MÁY
          </Text>
        </group>
      </group>

      {/* Render ALL 17 Non-Overlapping Floor 2 Rooms */}
      {HQ_T2_ROOMS.map((def) => {
        const w = def.x2 - def.x1;
        const d = def.z2 - def.z1;
        const cx = (def.x1 + def.x2) / 2;
        const cz = (def.z1 + def.z2) / 2;
        const isSel = selectedRoomId === def.id;

        return (
          <group
            key={def.id}
            name={`t2-${def.id}`}
            onClick={(e) => {
              e.stopPropagation();
              handleRoomClick(def);
            }}
          >
            {/* Room Floor Tile (rich executive palette with warm architectural ambient bounce so interiors read crisply through glass!) */}
            <mesh position={[cx, 0.02, cz]} receiveShadow>
              <boxGeometry args={[w - 0.16, 0.04, d - 0.16]} />
              <meshStandardMaterial
                color={def.floorColor}
                emissive={isSel ? def.accent : def.floorColor}
                emissiveIntensity={isSel ? 0.34 : night ? 0.36 : 0.24}
                roughness={0.48}
                metalness={0.16}
              />
            </mesh>

            {/* Accent Threshold Border */}
            <mesh position={[cx, 0.045, def.doorSide === 'south' ? def.z2 - 0.12 : def.z1 + 0.12]}>
              <boxGeometry args={[w - 0.6, 0.02, 0.16]} />
              <meshStandardMaterial color={def.accent} emissive={def.accent} emissiveIntensity={isSel || night ? 0.78 : 0.28} />
            </mesh>

            {/* Side Divider Walls (solid dark graphite knee wall + properly Z-aligned crystal glass + matte-black rail) */}
            {[def.x1, def.x2].map((wx, wi) => (
              <group key={wi} position={[wx, 0, cz]}>
                <mesh position={[0, 0.45, 0]} material={_graphiteWall}>
                  <boxGeometry args={[0.14, 0.9, d]} />
                </mesh>
                <mesh
                  position={[0, 0.9 + (wallH - 0.9) / 2, 0]}
                  rotation={[0, Math.PI / 2, 0]}
                  material={_partitionGlass}
                  renderOrder={7}
                >
                  <planeGeometry args={[d, wallH - 0.9]} />
                </mesh>
                <mesh position={[0, wallH, 0]} material={_matteBlack}>
                  <boxGeometry args={[0.14, 0.08, d]} />
                </mesh>
              </group>
            ))}

            {/* Corridor Front Glass Wall with Real Door Opening + Doorway Vietnamese Plaque */}
            {(() => {
              const wz = def.doorSide === 'south' ? def.z2 : def.z1;
              const dx = def.doorX ?? cx;
              const leftLen = Math.max(0.4, dx - 1.2 - def.x1);
              const rightLen = Math.max(0.4, def.x2 - (dx + 1.2));
              const faceRotY = def.doorSide === 'south' ? 0 : Math.PI;
              const signOffsetZ = def.doorSide === 'south' ? 0.10 : -0.10;
              const plaqueW = Math.min(w - 1.2, Math.max(3.4, def.label.length * 0.165));

              return (
                <group position={[0, 0, wz]}>
                  <mesh position={[def.x1 + leftLen / 2, wallH / 2, 0]} material={_partitionGlass} renderOrder={7}>
                    <planeGeometry args={[leftLen, wallH]} />
                  </mesh>
                  <mesh position={[def.x2 - rightLen / 2, wallH / 2, 0]} material={_partitionGlass} renderOrder={7}>
                    <planeGeometry args={[rightLen, wallH]} />
                  </mesh>
                  <mesh position={[cx, wallH, 0]} material={_matteBlack}>
                    <boxGeometry args={[w, 0.09, 0.14]} />
                  </mesh>
                  {/* Titanium door jambs */}
                  <mesh position={[dx - 1.2, wallH * 0.45, 0]} material={_matteBlack}>
                    <boxGeometry args={[0.12, wallH * 0.9, 0.16]} />
                  </mesh>
                  <mesh position={[dx + 1.2, wallH * 0.45, 0]} material={_matteBlack}>
                    <boxGeometry args={[0.12, wallH * 0.9, 0.16]} />
                  </mesh>
                  {/* Crisp Doorway Vietnamese Room Sign */}
                  <group position={[dx, wallH - 0.22, signOffsetZ]} rotation={[0, faceRotY, 0]}>
                    <mesh>
                      <boxGeometry args={[plaqueW, 0.36, 0.04]} />
                      <meshStandardMaterial color="#0C1320" roughness={0.32} metalness={0.55} />
                    </mesh>
                    <mesh position={[0, -0.19, 0.01]}>
                      <boxGeometry args={[plaqueW, 0.025, 0.02]} />
                      <meshStandardMaterial color={def.accent} emissive={def.accent} emissiveIntensity={0.85} />
                    </mesh>
                    {richDetails && (
                      <Text
                        position={[0, 0, 0.03]}
                        fontSize={0.18}
                        color="#F8FAFC"
                        anchorX="center"
                        anchorY="middle"
                        fontWeight="bold"
                        maxWidth={plaqueW - 0.25}
                      >
                        {def.label}
                      </Text>
                    )}
                  </group>
                </group>
              );
            })()}

            {/* Room-Specific Luxury Executive & Corporate Furniture */}
            <RoomFurniture def={def} night={night} richDetails={richDetails} screens={screens} />

            {/* Crisp Overhead Vietnamese Room Nameplate in Floor 2 Cutaway Mode */}
            {showLabels && isCutaway && (
              <group position={[cx, wallH + 0.62, cz]}>
                <mesh position={[0, 0, -0.04]}>
                  <planeGeometry args={[Math.min(w - 0.8, Math.max(5.6, def.label.length * 0.34)), 1.02]} />
                  <meshBasicMaterial color="#0A1019" transparent opacity={0.88} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.52, -0.03]}>
                  <planeGeometry args={[Math.min(w - 0.8, Math.max(5.6, def.label.length * 0.34)), 0.07]} />
                  <meshBasicMaterial color={isSel ? '#FDE68A' : def.accent} side={THREE.DoubleSide} />
                </mesh>
                <Text
                  fontSize={0.46}
                  color={isSel ? '#FDE68A' : '#F8FAFC'}
                  anchorX="center"
                  anchorY="middle"
                  fontWeight="bold"
                  maxWidth={w - 1.2}
                >
                  {def.label}
                </Text>
              </group>
            )}
          </group>
        );
      })}
    </group>
    </Floor2RichDetailsContext.Provider>
  );
});
