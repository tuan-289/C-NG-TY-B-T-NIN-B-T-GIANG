import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { Room } from '../../types';
import { HQ_CENTER, QualityLevel } from './campusLayout';
import { HQ_BLDG_D, HQ_BLDG_W } from './hqFloor2Layout';
import { HQFloor2Offices3D } from './HQFloor2Offices3D';
import { HQFloor2AndRoofArchitecture3D } from './HQFloor2AndRoofArchitecture3D';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getBillboardTexture, getGraniteFloorTexture, getStonePavingTexture } from './proceduralTextures';

interface HeadquartersCampus3DProps {
  rooms: Room[];
  selectedRoomId?: string;
  activeFloor: number | null;
  facadeVisible: boolean;
  showLabels: boolean;
  night: boolean;
  quality?: QualityLevel;
  meetingActive?: boolean;
  vipDoorOpen?: boolean;
  vipCupHeld?: boolean;
  onSelectShowroom?: () => void;
  onSelectRoom?: (room: Room) => void;
}

// === STRICTLY 2-FLOOR GRAPHITE TITANIUM LUXURY AUTOMOTIVE HQ ===
// NO Floor 3! NO rooftop cars! ZERO RoundedBox inflation bugs!
const _graphiteMat = new THREE.MeshStandardMaterial({ color: '#1F2530', metalness: 0.44, roughness: 0.38 });
const _graphiteDeepMat = new THREE.MeshStandardMaterial({ color: '#141922', metalness: 0.50, roughness: 0.34 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#4B5668', metalness: 0.72, roughness: 0.26 });
const _titaniumBrightMat = new THREE.MeshStandardMaterial({ color: '#8A96A8', metalness: 0.80, roughness: 0.22 });
const _gunmetalMat = new THREE.MeshStandardMaterial({ color: '#2B3442', metalness: 0.64, roughness: 0.30 });
const _matteBlackMat = new THREE.MeshStandardMaterial({ color: '#0E1218', metalness: 0.70, roughness: 0.30 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.88, roughness: 0.22 });
const _darkColumnMat = new THREE.MeshStandardMaterial({ color: '#2F3847', metalness: 0.68, roughness: 0.28 });
const _darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#3E2C20', metalness: 0.12, roughness: 0.44 });
const _darkMarbleTopMat = new THREE.MeshPhysicalMaterial({ color: '#1B212B', metalness: 0.26, roughness: 0.18, clearcoat: 0.9 });
const _sofaLeatherMat = new THREE.MeshStandardMaterial({ color: '#1E232C', roughness: 0.46, metalness: 0.14 });
const _sofaCushionMat = new THREE.MeshStandardMaterial({ color: '#272E3A', roughness: 0.52, metalness: 0.10 });
const _rugDarkMat = new THREE.MeshStandardMaterial({ color: '#2D3440', roughness: 0.92, metalness: 0.0 });
const _lawnMat = new THREE.MeshStandardMaterial({ color: '#1F633B', roughness: 0.92 });
const _darkAsphaltMat = new THREE.MeshStandardMaterial({ color: '#232A35', roughness: 0.86 });
const _solarMat = new THREE.MeshStandardMaterial({ color: '#0B2545', metalness: 0.82, roughness: 0.22 });
const _planterPotMat = new THREE.MeshStandardMaterial({ color: '#191F28', roughness: 0.48, metalness: 0.28 });
const _plantLeafMat = new THREE.MeshStandardMaterial({ color: '#255C43', roughness: 0.72 });
const _plantLeafBrightMat = new THREE.MeshStandardMaterial({ color: '#388561', roughness: 0.68 });
const _trunkMat = new THREE.MeshStandardMaterial({ color: '#4A311E', roughness: 0.92 });
const _leafMat1 = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.84 });
const _leafMat2 = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.80 });

const _coolWhiteLedMat = new THREE.MeshBasicMaterial({ color: '#F2F8FF', toneMapped: false });
const _warmCoveLedMat = new THREE.MeshBasicMaterial({ color: '#FFDCA8', toneMapped: false });
const _electricBlueEdgeMat = new THREE.MeshStandardMaterial({
  color: '#00C8FF',
  emissive: '#00C8FF',
  emissiveIntensity: 1.85
});
const _plinthBaseMat = new THREE.MeshPhysicalMaterial({
  color: '#19202B',
  roughness: 0.22,
  metalness: 0.52,
  clearcoat: 0.85
});

const _spotConeGeo = new THREE.ConeGeometry(2.55, 6.8, 14, 1, true);
const _spotConeMat = new THREE.MeshBasicMaterial({
  color: '#EAF6FF',
  transparent: true,
  opacity: 0.055,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});

const _hqWorldAnchor = new THREE.Vector3(HQ_CENTER[0], 3.5, HQ_CENTER[2] + 4);

/** Distance-LOD visibility wrapper for sub-pixel Showroom interior props at far citywide/overview distance! */
const ShowroomFineDetailLOD: React.FC<{
  forceVisible: boolean;
  maxDist: number;
  children: React.ReactNode;
}> = ({ forceVisible, maxDist, children }) => {
  const ref = useRef<THREE.Group>(null);
  const tickRef = useRef(0);
  const initRef = useRef(false);
  const maxDistSq = maxDist * maxDist;

  useEffect(() => {
    initRef.current = false;
    if (ref.current && forceVisible) {
      ref.current.visible = true;
    }
  }, [forceVisible, maxDist]);

  useFrame(({ camera }) => {
    if (!ref.current) return;
    if (forceVisible) {
      if (!ref.current.visible) ref.current.visible = true;
      return;
    }
    if (initRef.current) {
      tickRef.current = (tickRef.current + 1) % 8;
      if (tickRef.current !== 0) return;
    } else {
      initRef.current = true;
    }
    const show = camera.position.distanceToSquared(_hqWorldAnchor) <= maxDistSq;
    if (ref.current.visible !== show) ref.current.visible = show;
  });

  return <group ref={ref} visible={forceVisible}>{children}</group>;
};

const LandscapeTree: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 1.6, 0]} material={_trunkMat}>
      <cylinderGeometry args={[0.16, 0.28, 3.2, 8]} />
    </mesh>
    <mesh position={[0, 3.8, 0]} material={_leafMat1}>
      <dodecahedronGeometry args={[1.55, 1]} />
    </mesh>
    <mesh position={[0.75, 3.35, 0.35]} material={_leafMat2}>
      <dodecahedronGeometry args={[0.92, 0]} />
    </mesh>
  </group>
);

const IndoorPlanter: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh position={[0, 0.42, 0]} material={_planterPotMat}>
      <cylinderGeometry args={[0.38, 0.28, 0.84, 12]} />
    </mesh>
    <mesh position={[0, 0.84, 0]} material={_champagneMat}>
      <cylinderGeometry args={[0.39, 0.39, 0.04, 12]} />
    </mesh>
    <mesh position={[0, 1.25, 0]} material={_trunkMat}>
      <cylinderGeometry args={[0.04, 0.07, 1.15, 6]} />
    </mesh>
    <mesh position={[0, 1.95, 0]} material={_plantLeafMat}>
      <dodecahedronGeometry args={[0.58, 0]} />
    </mesh>
    <mesh position={[0.32, 1.72, 0.22]} material={_plantLeafBrightMat}>
      <dodecahedronGeometry args={[0.38, 0]} />
    </mesh>
    <mesh position={[-0.28, 1.68, -0.18]} material={_plantLeafBrightMat}>
      <dodecahedronGeometry args={[0.34, 0]} />
    </mesh>
  </group>
);

/** Showroom visitor browsing EVs */
const ShowroomCustomer: React.FC<{ pos: [number, number, number]; rotY: number; coat: string; hair: string }> = ({
  pos,
  rotY,
  coat,
  hair
}) => (
  <group position={pos} rotation={[0, rotY, 0]} scale={0.96}>
    <mesh position={[-0.08, 0.42, 0]}>
      <capsuleGeometry args={[0.068, 0.56, 6, 8]} />
      <meshStandardMaterial color="#1E293B" roughness={0.65} />
    </mesh>
    <mesh position={[0.08, 0.42, 0]}>
      <capsuleGeometry args={[0.068, 0.56, 6, 8]} />
      <meshStandardMaterial color="#1E293B" roughness={0.65} />
    </mesh>
    <mesh position={[0, 1.06, 0]}>
      <cylinderGeometry args={[0.2, 0.16, 0.54, 10]} />
      <meshStandardMaterial color={coat} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.54, 0]}>
      <sphereGeometry args={[0.15, 12, 12]} />
      <meshStandardMaterial color="#F1C27D" roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.6, -0.02]}>
      <sphereGeometry args={[0.155, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      <meshStandardMaterial color={hair} roughness={0.65} />
    </mesh>
  </group>
);

/** Dedicated Sales Consultation Bay — consultant chair at local z = +0.72, VIP client chair at local z = -0.88! */
const SalesConsultationBay: React.FC<{
  pos: [number, number, number];
  label: string;
  night: boolean;
  isVipBay?: boolean;
  vipCupHeld?: boolean;
}> = ({
  pos,
  label,
  night,
  isVipBay = false,
  vipCupHeld = false
}) => (
  <group position={pos}>
    {/* Subtle charcoal zone carpet under bay */}
    <mesh position={[0, 0.008, -0.15]} rotation={[-Math.PI / 2, 0, 0]} material={_rugDarkMat}>
      <planeGeometry args={[4.6, 4.0]} />
    </mesh>
    {/* Dark Walnut & Titanium Consultation Table */}
    <mesh position={[0, 0.72, 0]} material={_darkWalnutMat} castShadow>
      <boxGeometry args={[2.9, 0.08, 1.12]} />
    </mesh>
    <mesh position={[0, 0.69, 0.57]} material={_electricBlueEdgeMat}>
      <boxGeometry args={[2.7, 0.02, 0.02]} />
    </mesh>
    <mesh position={[-1.2, 0.36, 0]} material={_matteBlackMat}>
      <boxGeometry args={[0.16, 0.72, 0.88]} />
    </mesh>
    <mesh position={[1.2, 0.36, 0]} material={_matteBlackMat}>
      <boxGeometry args={[0.16, 0.72, 0.88]} />
    </mesh>
    {/* EV Configurator Monitor + Stand + Keyboard + Brochure Holder */}
    <mesh position={[-0.78, 0.86, 0.04]} rotation={[0, 0.28, 0]} material={_titaniumBrightMat}>
      <boxGeometry args={[0.07, 0.24, 0.06]} />
    </mesh>
    <mesh position={[-0.78, 1.04, 0.04]} rotation={[0, 0.28, 0]}>
      <boxGeometry args={[0.84, 0.44, 0.04]} />
      <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={night ? 0.95 : 0.7} />
    </mesh>
    <mesh position={[-0.45, 0.77, 0.30]} material={_matteBlackMat}>
      <boxGeometry args={[0.42, 0.02, 0.15]} />
    </mesh>
    <mesh position={[-0.14, 0.77, 0.30]} material={_titaniumMat}>
      <boxGeometry args={[0.065, 0.022, 0.105]} />
    </mesh>
    {/* Printed Contract Folder + Pen + Glass Water Pitcher & 2 Cups on Tabletop! */}
    <mesh position={[0.05, 0.772, -0.08]}>
      <boxGeometry args={[0.40, 0.015, 0.52]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
    </mesh>
    <mesh position={[0.26, 0.785, -0.14]} rotation={[0, 0.35, Math.PI / 2]} material={_champagneMat}>
      <cylinderGeometry args={[0.01, 0.01, 0.18, 6]} />
    </mesh>
    {/* Glass Water Pitcher (Bình nước) */}
    <mesh position={[0.86, 0.91, -0.02]}>
      <cylinderGeometry args={[0.075, 0.095, 0.28, 12]} />
      <meshPhysicalMaterial color="#CBEAFE" transparent opacity={0.58} roughness={0.08} metalness={0.08} />
    </mesh>
    <mesh position={[0.86, 0.84, -0.02]}>
      <cylinderGeometry args={[0.068, 0.085, 0.16, 12]} />
      <meshStandardMaterial color="#38BDF8" transparent opacity={0.45} />
    </mesh>
    {/* Consultant Water Cup */}
    <mesh position={[0.64, 0.82, 0.22]}>
      <cylinderGeometry args={[0.042, 0.036, 0.11, 10]} />
      <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.62} roughness={0.08} />
    </mesh>
    {/* VIP Customer Water Cup (hides on table only during the exact frames Lê Trung Hiếu lifts cup to drink!) */}
    {!(isVipBay && vipCupHeld) && (
      <mesh position={[0.56, 0.82, -0.26]}>
        <cylinderGeometry args={[0.042, 0.036, 0.11, 10]} />
        <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.68} roughness={0.08} />
      </mesh>
    )}
    {/* EV Product Catalog / Brochure Display */}
    <mesh position={[1.12, 0.88, 0.18]} rotation={[-0.25, -0.2, 0]} material={_titaniumMat}>
      <boxGeometry args={[0.32, 0.30, 0.04]} />
    </mesh>
    {/* Consultant Ergonomic Swivel Chair at EXACT local [0, 0, +0.72] facing -Z */}
    <group position={[0, 0, 0.72]}>
      <mesh position={[0, 0.44, 0]} material={_sofaLeatherMat}>
        <boxGeometry args={[0.56, 0.08, 0.52]} />
      </mesh>
      <mesh position={[0, 0.78, 0.25]} material={_sofaLeatherMat}>
        <boxGeometry args={[0.52, 0.62, 0.09]} />
      </mesh>
      <mesh position={[-0.29, 0.6, 0.02]} material={_matteBlackMat}>
        <boxGeometry args={[0.06, 0.05, 0.38]} />
      </mesh>
      <mesh position={[0.29, 0.6, 0.02]} material={_matteBlackMat}>
        <boxGeometry args={[0.06, 0.05, 0.38]} />
      </mesh>
      <mesh position={[0, 0.22, 0]} material={_titaniumBrightMat}>
        <cylinderGeometry args={[0.045, 0.28, 0.42, 8]} />
      </mesh>
    </group>
    {/* VIP Customer Chair centered at EXACT local [0, 0, -0.88] (facing +Z across from consultant!) */}
    {isVipBay ? (
      <group position={[0, 0, -0.88]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.44, 0]} material={_sofaCushionMat}>
          <boxGeometry args={[0.58, 0.09, 0.54]} />
        </mesh>
        <mesh position={[0, 0.78, 0.25]} material={_sofaCushionMat}>
          <boxGeometry args={[0.54, 0.60, 0.09]} />
        </mesh>
        <mesh position={[-0.30, 0.6, 0.02]} material={_matteBlackMat}>
          <boxGeometry args={[0.06, 0.05, 0.38]} />
        </mesh>
        <mesh position={[0.30, 0.6, 0.02]} material={_matteBlackMat}>
          <boxGeometry args={[0.06, 0.05, 0.38]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={_champagneMat}>
          <cylinderGeometry args={[0.045, 0.26, 0.42, 8]} />
        </mesh>
      </group>
    ) : (
      [-0.64, 0.64].map((cx) => (
        <group key={`cli-${cx}`} position={[cx, 0, -0.92]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 0.43, 0]} material={_sofaCushionMat}>
            <boxGeometry args={[0.54, 0.09, 0.5]} />
          </mesh>
          <mesh position={[0, 0.74, 0.23]} material={_sofaCushionMat}>
            <boxGeometry args={[0.52, 0.54, 0.09]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={_matteBlackMat}>
            <cylinderGeometry args={[0.04, 0.24, 0.42, 8]} />
          </mesh>
        </group>
      ))
    )}
    {/* Subtle desk sign */}
    <Text position={[0, 0.54, 0.58]} fontSize={0.11} color="#CBD5E1" anchorX="center" anchorY="middle" fontWeight="bold">
      {label}
    </Text>
  </group>
);

const ShowroomFloorEV: React.FC<{
  pos: [number, number, number];
  rotY: number;
  color: string;
  variant: ProceduralCarVariant;
  label: string;
  specLine: string;
  hero?: boolean;
  night: boolean;
}> = ({ pos, rotY, color, variant, label, specLine, hero = false, night }) => (
  <group position={pos}>
    {/* Low Dark-Titanium Architectural Display Plinth */}
    <mesh position={[0, 0.055, 0]} rotation={[0, rotY, 0]} material={_plinthBaseMat} receiveShadow>
      <boxGeometry args={[hero ? 3.55 : 3.15, 0.11, hero ? 6.75 : 6.1]} />
    </mesh>
    {/* Glowing Electric-Blue / Champagne Plinth Trim Ring */}
    <mesh position={[0, 0.025, 0]} rotation={[0, rotY, 0]}>
      <boxGeometry args={[hero ? 3.64 : 3.24, 0.03, hero ? 6.84 : 6.18]} />
      <meshStandardMaterial
        color={hero ? '#00C8FF' : '#38BDF8'}
        emissive={hero ? '#00C8FF' : '#0284C7'}
        emissiveIntensity={night ? (hero ? 1.85 : 1.15) : hero ? 0.9 : 0.45}
      />
    </mesh>
    {hero && (
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.72, 3.84, 48]} />
        <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={night ? 1.9 : 0.85} />
      </mesh>
    )}
    <CarModel3D
      position={[0, 0.11, 0]}
      rotation={[0, rotY, 0]}
      color={color}
      variant={variant}
      scale={hero ? 1.04 : 0.96}
      headlightsOn={night}
      rotateSlowly={hero}
    />
    {/* Luxury Graphite & Titanium EV Specification Totem */}
    <group position={[hero ? 2.95 : 2.55, 0.62, hero ? 3.35 : 2.85]} rotation={[0, -0.24, 0]}>
      <mesh material={_matteBlackMat}>
        <boxGeometry args={[0.56, 1.22, 0.06]} />
      </mesh>
      <mesh position={[0, 0.56, 0.035]} material={_electricBlueEdgeMat}>
        <boxGeometry args={[0.48, 0.025, 0.01]} />
      </mesh>
      <Text position={[0, 0.36, 0.04]} fontSize={0.115} color="#38BDF8" anchorX="center" anchorY="middle" fontWeight="bold">
        {label}
      </Text>
      <Text position={[0, 0.16, 0.04]} fontSize={0.072} color="#CBD5E1" anchorX="center" anchorY="middle">
        {specLine}
      </Text>
    </group>
    {/* Subtle Architectural Ceiling Spotlight Cone on every showcase EV */}
    <mesh geometry={_spotConeGeo} material={_spotConeMat} position={[0, 3.65, 0]} scale={hero ? 1.18 : 0.92} />
  </group>
);

const TripleLedBank: React.FC<{ pos: [number, number, number]; length?: number }> = ({ pos, length = 11.5 }) => (
  <group position={pos}>
    <mesh position={[0, 0.08, 0]} material={_gunmetalMat}>
      <boxGeometry args={[1.65, 0.07, length + 0.3]} />
    </mesh>
    {[-0.52, 0, 0.52].map((ox) => (
      <mesh key={ox} position={[ox, 0, 0]} material={_coolWhiteLedMat}>
        <boxGeometry args={[0.16, 0.08, length]} />
      </mesh>
    ))}
  </group>
);

const ShowroomCeilingDetails: React.FC<{ width: number; depth: number; y: number }> = ({ width, depth, y }) => {
  const slatRef = useRef<THREE.InstancedMesh>(null);
  const spotRef = useRef<THREE.InstancedMesh>(null);

  const slatCount = 34;
  const spotCoords = useMemo<Array<[number, number]>>(() => {
    const pts: Array<[number, number]> = [];
    for (const rx of [-32, -20, -8, 8, 20, 32]) {
      for (const rz of [-12, -7, -2, 3, 8, 13, 17]) {
        pts.push([rx, rz]);
      }
    }
    return pts;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (slatRef.current) {
      for (let i = 0; i < slatCount; i++) {
        const z = -depth / 2 + 2.4 + (i / (slatCount - 1)) * (depth - 4.4);
        dummy.position.set(0, y - 0.06, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        slatRef.current.setMatrixAt(i, dummy.matrix);
      }
      slatRef.current.instanceMatrix.needsUpdate = true;
    }
    if (spotRef.current) {
      spotCoords.forEach(([sx, sz], i) => {
        dummy.position.set(sx, y - 0.24, sz);
        dummy.rotation.set(0.18, sx > 0 ? -0.25 : 0.25, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spotRef.current!.setMatrixAt(i, dummy.matrix);
      });
      spotRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [depth, y, spotCoords]);

  return (
    <group name="showroom-slat-ceiling-details">
      {/* Dark Titanium Architectural Acoustic Baffles */}
      <instancedMesh ref={slatRef} args={[undefined, undefined, slatCount]}>
        <boxGeometry args={[width - 14, 0.14, 0.18]} />
        <meshStandardMaterial color="#2C3544" metalness={0.58} roughness={0.34} />
      </instancedMesh>
      {[-32, -20, -8, 8, 20, 32].map((rx) => (
        <mesh key={`rail-${rx}`} position={[rx, y - 0.12, 2.5]} material={_matteBlackMat}>
          <boxGeometry args={[0.14, 0.08, depth - 8]} />
        </mesh>
      ))}
      <instancedMesh ref={spotRef} args={[undefined, undefined, spotCoords.length]}>
        <cylinderGeometry args={[0.09, 0.12, 0.24, 8]} />
        <meshStandardMaterial color="#121720" metalness={0.78} roughness={0.28} />
      </instancedMesh>
      {/* Perimeter Recessed Champagne Ceiling Cove Strip */}
      <mesh position={[0, y - 0.04, depth / 2 - 2.6]} material={_warmCoveLedMat}>
        <boxGeometry args={[width - 14, 0.06, 0.12]} />
      </mesh>
      <mesh position={[0, y - 0.04, -depth / 2 + 2.2]} material={_warmCoveLedMat}>
        <boxGeometry args={[width - 14, 0.06, 0.12]} />
      </mesh>
    </group>
  );
};

const OutdoorEvPortal: React.FC<{ pos: [number, number, number]; color: string; variant: ProceduralCarVariant; night: boolean }> = ({
  pos,
  color,
  variant,
  night
}) => (
  <group position={pos}>
    <mesh position={[-2.9, 1.9, 0]} rotation={[0.14, 0, 0]} material={_gunmetalMat}>
      <boxGeometry args={[0.2, 3.8, 0.24]} />
    </mesh>
    <mesh position={[2.9, 1.9, 0]} rotation={[0.14, 0, 0]} material={_gunmetalMat}>
      <boxGeometry args={[0.2, 3.8, 0.24]} />
    </mesh>
    <mesh position={[0, 3.74, 0.28]} material={_titaniumMat}>
      <boxGeometry args={[6.0, 0.22, 0.28]} />
    </mesh>
    <mesh position={[0, 3.6, 0.32]} material={_coolWhiteLedMat}>
      <boxGeometry args={[5.2, 0.06, 0.08]} />
    </mesh>
    <CarModel3D position={[0, 0.06, 0.2]} rotation={[0, 0.28, 0]} color={color} variant={variant} scale={0.96} headlightsOn={night} />
  </group>
);

/** Animated Automatic Sliding Glass Entrance Doors */
const SlidingShowroomDoors: React.FC<{ open: boolean }> = ({ open }) => {
  const leftDoor = useRef<THREE.Group>(null);
  const rightDoor = useRef<THREE.Group>(null);
  const slideRef = useRef(0);

  useFrame((_, delta) => {
    const target = open ? 2.55 : 0;
    slideRef.current = THREE.MathUtils.lerp(slideRef.current, target, Math.min(1, delta * 3.8));
    if (leftDoor.current) leftDoor.current.position.x = -1.8 - slideRef.current;
    if (rightDoor.current) rightDoor.current.position.x = 1.8 + slideRef.current;
  });

  return (
    <group position={[0, 0, -2.72]}>
      <group ref={leftDoor} position={[-1.8, 2.2, 0]}>
        <mesh renderOrder={11}>
          <planeGeometry args={[3.5, 4.3]} />
          <meshPhysicalMaterial color="#CBEAFE" transparent opacity={0.22} roughness={0.04} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[1.72, 0, 0.03]} material={_matteBlackMat}>
          <boxGeometry args={[0.07, 4.3, 0.09]} />
        </mesh>
        <mesh position={[1.42, -0.82, 0.07]} material={_champagneMat}>
          <boxGeometry args={[0.05, 0.9, 0.05]} />
        </mesh>
      </group>
      <group ref={rightDoor} position={[1.8, 2.2, 0]}>
        <mesh renderOrder={11}>
          <planeGeometry args={[3.5, 4.3]} />
          <meshPhysicalMaterial color="#CBEAFE" transparent opacity={0.22} roughness={0.04} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-1.72, 0, 0.03]} material={_matteBlackMat}>
          <boxGeometry args={[0.07, 4.3, 0.09]} />
        </mesh>
        <mesh position={[-1.42, -0.82, 0.07]} material={_champagneMat}>
          <boxGeometry args={[0.05, 0.9, 0.05]} />
        </mesh>
      </group>
    </group>
  );
};

export const HeadquartersCampus3D: React.FC<HeadquartersCampus3DProps> = React.memo(({
  rooms,
  selectedRoomId,
  activeFloor,
  facadeVisible,
  showLabels,
  night,
  quality = 'balanced',
  meetingActive = false,
  vipDoorOpen = false,
  vipCupHeld = false,
  onSelectShowroom,
  onSelectRoom
}) => {
  const graniteFloorTex = useMemo(() => getGraniteFloorTexture(14, 7), []);
  const darkStoneTex = useMemo(() => getStonePavingTexture(16, 12), []);
  const brandWallTex = useMemo(
    () =>
      getBillboardTexture(
        'NGUYỄN ANH TUẤN MOTORS',
        'TẬP ĐOÀN Ô TÔ ĐIỆN · DRIVE THE FUTURE',
        '#0A1018',
        '#162133',
        '#00C8FF'
      ),
    []
  );

  // Unified dark graphite-granite floor material (zero mismatch, satin reflections, natural stone veins)
  const showroomGraniteMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: graniteFloorTex,
        color: '#2F3847',
        emissive: '#7AA6CE',
        emissiveIntensity: night ? 0.095 : 0.05,
        roughness: 0.20,
        metalness: 0.24,
        clearcoat: 0.90,
        clearcoatRoughness: 0.12
      }),
    [graniteFloorTex, night]
  );

  useEffect(() => {
    return () => {
      showroomGraniteMat.dispose();
    };
  }, [showroomGraniteMat]);

  // === STRICT 2-FLOOR VISIBILITY & CUTAWAY ISOLATION ===
  const isTotalView = activeFloor === null;
  const isFloor1View = activeFloor === 1;
  const isFloor2Cutaway = activeFloor === 2;

  const showT1 = isTotalView || isFloor1View || isFloor2Cutaway;
  const showT2 = isTotalView || isFloor2Cutaway;
  const showT1Ceiling = isTotalView;
  const showRoof = isTotalView;
  const showOuterGlass = facadeVisible && !isFloor2Cutaway;
  // ALWAYS render Floor 2's 17 offices so they are clearly visible through the Floor 2 glass facade from outside!
  // Performance is preserved via lightweight Chair/Desk/Avatar LOD inside HQFloor2Offices3D & EmployeeAvatar3D.
  const showFloor2Interior = showT2;
  const forceShowroomFineDetail = isFloor1View || !facadeVisible || vipDoorOpen || quality === 'ultra';
  const showroomDetailMaxDist = quality === 'performance' ? 115 : 165;

  const t1GlassOpacity = night ? 0.075 : 0.105;

  const W = HQ_BLDG_W; // 92m wide
  const D = HQ_BLDG_D; // 46m deep
  const cornerR = 6.6;
  const flatFrontW = W - cornerR * 2; // 78.8m
  const flatSideD = D - cornerR; // 39.4m

  const curvedMullions = useMemo(() => {
    const items: Array<{ x: number; z: number; key: string }> = [];
    const steps = 4;
    for (let i = 1; i < steps; i++) {
      const a = (i / steps) * (Math.PI / 2);
      items.push({ x: W / 2 - cornerR + Math.sin(a) * cornerR, z: D / 2 - cornerR + Math.cos(a) * cornerR, key: `rc-${i}` });
      items.push({ x: -(W / 2 - cornerR) - Math.sin(a) * cornerR, z: D / 2 - cornerR + Math.cos(a) * cornerR, key: `lc-${i}` });
    }
    return items;
  }, [W, D, cornerR]);

  return (
    <group name="zone-a-graphite-titanium-hq-2floors">
      {/* === 1. CLEAN OPEN GRAPHITE & SLATE HQ GROUNDS (centered on HQ_CENTER = [-86, 0, 0]!) === */}
      <mesh position={[HQ_CENTER[0], -0.09, 26]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[142, 138]} />
        <meshStandardMaterial color={night ? '#0E1F16' : '#244D34'} roughness={0.95} />
      </mesh>
      <mesh position={[HQ_CENTER[0], 0.005, 18]} rotation={[-Math.PI / 2, 0, 0]} material={_darkAsphaltMat} receiveShadow>
        <planeGeometry args={[122, 114]} />
      </mesh>
      <mesh position={[HQ_CENTER[0], 0.025, 44]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[94, 42]} />
        <meshStandardMaterial
          map={darkStoneTex}
          color={night ? '#2A313D' : '#404A5A'}
          roughness={0.56}
          metalness={0.16}
        />
      </mesh>

      {/* === 2. STRICTLY 2-FLOOR UNIFIED FLAGSHIP BUILDING (92m × 46m × 13.8m) === */}
      <group
        position={HQ_CENTER}
        name="at-motors-graphite-hq-2f"
        onClick={(e) => {
          if (onSelectShowroom && isFloor1View) {
            e.stopPropagation();
            onSelectShowroom();
          }
        }}
      >
        {/* Quality-tiered Luxury Gallery & Floor 2 Office Lighting (keeps BOTH Floor 1 Showroom AND Floor 2 Offices bright & legible through glass Day & Night!) */}
        {quality === 'ultra' ? (
          <>
            <pointLight position={[-28, 6.2, 11.5]} intensity={night ? 102 : 74} distance={64} decay={0.76} color="#F7FAFF" />
            <pointLight position={[28, 6.2, 11.5]} intensity={night ? 102 : 74} distance={64} decay={0.76} color="#F7FAFF" />
            <pointLight position={[0, 6.5, 11.5]} intensity={night ? 116 : 82} distance={62} decay={0.74} color="#FFFBF0" />
            <pointLight position={[-26, 13.6, 12.0]} intensity={night ? 122 : 96} distance={84} decay={0.62} color="#FFF5E2" />
            <pointLight position={[26, 13.6, 12.0]} intensity={night ? 122 : 96} distance={84} decay={0.62} color="#FFF5E2" />
            <pointLight position={[0, 13.6, -8.0]} intensity={isFloor2Cutaway ? 86 : night ? 112 : 84} distance={92} decay={0.62} color="#FFF7EA" />
          </>
        ) : quality === 'balanced' ? (
          <>
            <pointLight position={[-22, 6.3, 11.5]} intensity={night ? 112 : 78} distance={72} decay={0.74} color="#F7FAFF" />
            <pointLight position={[22, 6.3, 11.5]} intensity={night ? 112 : 78} distance={72} decay={0.74} color="#FFFBF0" />
            {showT2 && (
              <>
                <pointLight position={[-24, 13.8, 10.5]} intensity={night ? 122 : 92} distance={94} decay={0.58} color="#FFF5E2" />
                <pointLight position={[24, 13.8, 10.5]} intensity={night ? 122 : 92} distance={94} decay={0.58} color="#FFF5E2" />
              </>
            )}
          </>
        ) : (
          <>
            {night && <pointLight position={[0, 6.5, 11.5]} intensity={118} distance={86} decay={0.72} color="#FFFBF0" />}
            {showT2 && (
              <pointLight position={[0, 13.8, 10.0]} intensity={night ? 132 : 98} distance={118} decay={0.52} color="#FFF5E4" />
            )}
          </>
        )}

        {/* === TẦNG 1: LUXURY DARK-GRAPHITE GRANITE FLAGSHIP EV SHOWROOM (Y = 0..7.4m) === */}
        {showT1 && (
          <group name="hq-floor1-ev-showroom">
            {/* Uniform Honed Dark-Graphite Granite Showroom Floor (Zero mismatch across main, wings & corners!) */}
            <mesh position={[0, 0.14, 0]} material={showroomGraniteMat} receiveShadow>
              <boxGeometry args={[flatFrontW, 0.28, D]} />
            </mesh>
            <mesh position={[-(W / 2 - cornerR / 2), 0.14, -cornerR / 2]} material={showroomGraniteMat} receiveShadow>
              <boxGeometry args={[cornerR, 0.28, flatSideD]} />
            </mesh>
            <mesh position={[+(W / 2 - cornerR / 2), 0.14, -cornerR / 2]} material={showroomGraniteMat} receiveShadow>
              <boxGeometry args={[cornerR, 0.28, flatSideD]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={`cf-${side}`}
                position={[side * (W / 2 - cornerR), 0.14, D / 2 - cornerR]}
                material={showroomGraniteMat}
                receiveShadow
              >
                <cylinderGeometry args={[cornerR, cornerR, 0.28, 22, 1, false, side === 1 ? 0 : -Math.PI / 2, Math.PI / 2]} />
              </mesh>
            ))}

            {/* Inlaid Brushed-Titanium & Electric-Blue Architectural Floor Trim Lines (y = 0.286 — zero z-fighting!) */}
            <group position={[0, 0.286, 0]} name="showroom-floor-inlays">
              {/* Grand main showcase runway perimeter */}
              <mesh position={[0, 0, 18.2]} material={_electricBlueEdgeMat}>
                <boxGeometry args={[68, 0.012, 0.09]} />
              </mesh>
              <mesh position={[0, 0, 6.2]} material={_titaniumMat}>
                <boxGeometry args={[72, 0.012, 0.14]} />
              </mesh>
              <mesh position={[0, 0, -1.8]} material={_titaniumMat}>
                <boxGeometry args={[64, 0.012, 0.12]} />
              </mesh>
              {/* Entrance red-carpet-style titanium guiding rails into hero AT R1 */}
              <mesh position={[-4.8, 0, 17.8]} material={_electricBlueEdgeMat}>
                <boxGeometry args={[0.08, 0.012, 9.5]} />
              </mesh>
              <mesh position={[4.8, 0, 17.8]} material={_electricBlueEdgeMat}>
                <boxGeometry args={[0.08, 0.012, 9.5]} />
              </mesh>
              {/* Transverse bay divider accents */}
              {[-21.6, -7.4, 7.4, 21.6].map((bx) => (
                <mesh key={`fline-${bx}`} position={[bx, 0, 12.2]} material={_titaniumMat}>
                  <boxGeometry args={[0.09, 0.012, 11.4]} />
                </mesh>
              ))}
            </group>

            {/* Dark Luxury Architectural Ceiling + Linear LED Channels + Spotlights (hidden in top-down isolation!) */}
            {showT1Ceiling && (
              <>
                <mesh position={[0, 7.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[W - 1.5, D - 1.5]} />
                  <meshStandardMaterial color="#1E2531" emissive="#48607E" emissiveIntensity={night ? 0.22 : 0.12} roughness={0.55} metalness={0.3} />
                </mesh>
                <ShowroomFineDetailLOD forceVisible={forceShowroomFineDetail} maxDist={showroomDetailMaxDist}>
                  <ShowroomCeilingDetails width={W} depth={D} y={7.28} />
                  <TripleLedBank pos={[-26, 7.16, 7.5]} length={13} />
                  <TripleLedBank pos={[-14, 7.16, 9.5]} length={11} />
                  <TripleLedBank pos={[0, 7.16, 11.8]} length={9.5} />
                  <TripleLedBank pos={[14, 7.16, 9.5]} length={11} />
                  <TripleLedBank pos={[26, 7.16, 7.5]} length={13} />
                  <TripleLedBank pos={[-14, 7.16, -5.2]} length={8.5} />
                  <TripleLedBank pos={[16, 7.16, -5.2]} length={8.5} />
                </ShowroomFineDetailLOD>
              </>
            )}

            {/* Dark Graphite & Fluted Walnut Rear Feature Wall + Giant EV LED Wall + AT Logo */}
            <mesh position={[0, 3.7, -D / 2 + 0.3]} material={_graphiteMat}>
              <boxGeometry args={[W - 1, 7.2, 0.6]} />
            </mesh>
            {/* Warm Champagne Cove LED running across rear wall */}
            <mesh position={[0, 6.95, -D / 2 + 0.64]} material={_warmCoveLedMat}>
              <boxGeometry args={[W - 6, 0.08, 0.08]} />
            </mesh>
            {/* Fluted dark walnut accent wings left & right of rear media wall */}
            {[-34, 34].map((wx) => (
              <group key={`flute-${wx}`} position={[wx, 3.6, -D / 2 + 0.66]}>
                <mesh material={_darkWalnutMat}>
                  <boxGeometry args={[14, 6.4, 0.14]} />
                </mesh>
                {quality === 'ultra' &&
                  Array.from({ length: 12 }).map((_, i) => (
                    <mesh key={i} position={[-6.2 + i * 1.12, 0, 0.09]} material={_matteBlackMat}>
                      <boxGeometry args={[0.16, 6.3, 0.08]} />
                    </mesh>
                  ))}
              </group>
            ))}
            <mesh position={[-10, 3.9, -D / 2 + 0.64]} material={_matteBlackMat}>
              <boxGeometry args={[24.8, 5.4, 0.14]} />
            </mesh>
            <mesh position={[-10, 3.9, -D / 2 + 0.74]}>
              <planeGeometry args={[24, 4.9]} />
              <meshStandardMaterial map={brandWallTex} emissive="#FFFFFF" emissiveMap={brandWallTex} emissiveIntensity={night ? 1.25 : 0.85} />
            </mesh>
            <ATLogo3D position={[12, 4.2, -D / 2 + 0.84]} scale={0.92} night={night} />

            {/* Dark Brushed-Titanium Structural Columns with Champagne Collar Rings */}
            {[-36, -24, -12, 12, 24, 36].map((cx) => (
              <group key={`col-${cx}`} position={[cx, 0.28, D / 2 - 3.6]}>
                <mesh position={[0, 3.55, 0]} material={_darkColumnMat} castShadow>
                  <cylinderGeometry args={[0.31, 0.31, 7.05, 16]} />
                </mesh>
                <mesh position={[0, 0.12, 0]} material={_champagneMat}>
                  <cylinderGeometry args={[0.36, 0.38, 0.24, 16]} />
                </mesh>
                <mesh position={[0, 6.95, 0]} material={_champagneMat}>
                  <cylinderGeometry args={[0.35, 0.35, 0.14, 16]} />
                </mesh>
              </group>
            ))}

            {/* Right Wing: Luxury Dark-Granite & Walnut Reception Counter + Glowing AT Logo + Receptionist Desk Setup */}
            <group position={[28, 0.28, -2.5]} name="showroom-luxury-reception">
              {/* Main sculpted dark granite & walnut counter */}
              <mesh position={[0, 0.56, 0]} material={_darkMarbleTopMat} castShadow>
                <boxGeometry args={[10.8, 1.12, 1.55]} />
              </mesh>
              {/* Front fluted walnut inlay panel */}
              <mesh position={[0, 0.52, 0.79]} material={_darkWalnutMat}>
                <boxGeometry args={[9.6, 0.78, 0.05]} />
              </mesh>
              {/* Brushed titanium + champagne counter cap */}
              <mesh position={[0, 1.15, 0]} material={_titaniumMat}>
                <boxGeometry args={[11.1, 0.08, 1.72]} />
              </mesh>
              {/* Electric-blue floating plinth LED strip */}
              <mesh position={[0, 0.09, 0.82]} material={_electricBlueEdgeMat}>
                <boxGeometry args={[10.4, 0.06, 0.05]} />
              </mesh>
              {/* Warm champagne under-lip glow */}
              <mesh position={[0, 1.07, 0.83]} material={_warmCoveLedMat}>
                <boxGeometry args={[10.4, 0.04, 0.04]} />
              </mesh>
              {/* Receptionist Computer Monitors, Keyboard & Desk Phone (facing emp-35 at local z = -1.05!) */}
              <mesh position={[-0.45, 1.42, -0.32]}>
                <boxGeometry args={[0.72, 0.40, 0.04]} />
                <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.85} />
              </mesh>
              <mesh position={[0.45, 1.42, -0.32]}>
                <boxGeometry args={[0.72, 0.40, 0.04]} />
                <meshStandardMaterial color="#7DD3FC" emissive="#0284C7" emissiveIntensity={0.75} />
              </mesh>
              <mesh position={[0, 1.21, -0.58]} material={_matteBlackMat}>
                <boxGeometry args={[0.46, 0.025, 0.16]} />
              </mesh>
              <mesh position={[1.35, 1.25, -0.45]} material={_matteBlackMat}>
                <boxGeometry args={[0.24, 0.14, 0.22]} />
              </mesh>
              {/* Receptionist Ergonomic Swivel Chair at EXACT [0, 0, -1.05] (world [28, 0.28, -3.55] facing +Z!) */}
              <group position={[0, 0, -1.05]} rotation={[0, Math.PI, 0]}>
                <mesh position={[0, 0.44, 0]} material={_sofaLeatherMat}>
                  <boxGeometry args={[0.56, 0.08, 0.52]} />
                </mesh>
                <mesh position={[0, 0.78, 0.25]} material={_sofaLeatherMat}>
                  <boxGeometry args={[0.52, 0.62, 0.09]} />
                </mesh>
                <mesh position={[0, 0.22, 0]} material={_titaniumBrightMat}>
                  <cylinderGeometry args={[0.045, 0.26, 0.42, 8]} />
                </mesh>
              </group>
              {/* Fluted Dark-Wood & Graphite Feature Backdrop Wall */}
              <mesh position={[0, 2.05, -2.35]} material={_graphiteDeepMat}>
                <boxGeometry args={[9.4, 4.1, 0.28]} />
              </mesh>
              <mesh position={[0, 3.96, -2.18]} material={_warmCoveLedMat}>
                <boxGeometry args={[8.8, 0.06, 0.06]} />
              </mesh>
              <ATLogo3D position={[0, 2.68, -2.08]} scale={0.74} night={night} />
              <Text position={[0, 1.56, -2.18]} fontSize={0.26} color="#E2E8F0" anchorX="center" anchorY="middle" fontWeight="bold" letterSpacing={0.08}>
                QUẦY LỄ TÂN · SHOWROOM Ô TÔ ĐIỆN
              </Text>
            </group>

            {/* Sub-pixel Close-Up Showroom Interior Furnishings & Depth Row (ALWAYS visible up close, in Floor 1, VIP, or Ultra!) */}
            <ShowroomFineDetailLOD forceVisible={forceShowroomFineDetail} maxDist={showroomDetailMaxDist}>
              {/* 2 Dedicated Sales Consultation Bays (Right bay is equipped as the VIP Contract & Water Table!) */}
              <SalesConsultationBay pos={[-21.2, 0.28, -5.12]} label="TƯ VẤN BÁN HÀNG 01" night={night} />
              <SalesConsultationBay pos={[16.4, 0.28, -5.12]} label="BÀN GIAO DỊCH VIP" night={night} isVipBay vipCupHeld={vipCupHeld} />

              {/* Left Wing: Luxury VIP Client Lounge (Tufted Dark Leather Sofas + Veined Marble Table + Floor Lamp) */}
              <group position={[-33.5, 0.28, 2.0]} name="showroom-vip-client-lounge">
                {/* Textured Graphite-Slate Area Rug */}
                <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_rugDarkMat}>
                  <planeGeometry args={[10.0, 6.8]} />
                </mesh>
                <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[3.1, 3.16, 4]} />
                  <meshStandardMaterial color="#D4AF37" roughness={0.4} metalness={0.7} />
                </mesh>
                {/* Main 3-Seat Dark Leather Sofa (backrest + seat + armrests) */}
                <group position={[0, 0, -1.75]}>
                  <mesh position={[0, 0.32, 0]} material={_sofaLeatherMat}>
                    <boxGeometry args={[5.8, 0.44, 1.32]} />
                  </mesh>
                  <mesh position={[0, 0.72, -0.52]} material={_sofaCushionMat}>
                    <boxGeometry args={[5.8, 0.56, 0.28]} />
                  </mesh>
                  <mesh position={[-2.78, 0.54, 0]} material={_sofaLeatherMat}>
                    <boxGeometry args={[0.26, 0.46, 1.32]} />
                  </mesh>
                  <mesh position={[2.78, 0.54, 0]} material={_sofaLeatherMat}>
                    <boxGeometry args={[0.26, 0.46, 1.32]} />
                  </mesh>
                </group>
                {/* Side 2-Seat Leather Sofa */}
                <group position={[-2.95, 0, 0.85]}>
                  <mesh position={[0, 0.32, 0]} material={_sofaLeatherMat}>
                    <boxGeometry args={[1.32, 0.44, 3.6]} />
                  </mesh>
                  <mesh position={[-0.52, 0.72, 0]} material={_sofaCushionMat}>
                    <boxGeometry args={[0.28, 0.56, 3.6]} />
                  </mesh>
                </group>
                {/* Single Lounge Armchair */}
                <group position={[2.85, 0, 0.85]} rotation={[0, -Math.PI / 2, 0]}>
                  <mesh position={[0, 0.32, 0]} material={_sofaLeatherMat}>
                    <boxGeometry args={[1.35, 0.42, 1.18]} />
                  </mesh>
                  <mesh position={[0, 0.68, -0.46]} material={_sofaCushionMat}>
                    <boxGeometry args={[1.35, 0.52, 0.24]} />
                  </mesh>
                </group>
                {/* Dark Veined Marble Low Coffee Table + Decorative Tray */}
                <mesh position={[0.1, 0.26, 0.75]} material={_darkMarbleTopMat}>
                  <boxGeometry args={[2.6, 0.34, 1.4]} />
                </mesh>
                <mesh position={[0.1, 0.08, 0.75]} material={_champagneMat}>
                  <boxGeometry args={[2.2, 0.14, 1.05]} />
                </mesh>
                <mesh position={[0.1, 0.46, 0.75]} material={_matteBlackMat}>
                  <cylinderGeometry args={[0.24, 0.16, 0.09, 14]} />
                </mesh>
                {/* Warm Architectural Brass Floor Lamp */}
                <group position={[-3.95, 0, -2.05]}>
                  <mesh position={[0, 0.04, 0]} material={_matteBlackMat}>
                    <cylinderGeometry args={[0.28, 0.32, 0.08, 12]} />
                  </mesh>
                  <mesh position={[0, 1.05, 0]} material={_champagneMat}>
                    <cylinderGeometry args={[0.03, 0.035, 2.0, 8]} />
                  </mesh>
                  <mesh position={[0.28, 1.98, 0.22]} material={_warmCoveLedMat}>
                    <cylinderGeometry args={[0.22, 0.28, 0.34, 12]} />
                  </mesh>
                </group>
              </group>

              {/* Indoor Sculptural Plants */}
              <IndoorPlanter pos={[-7.8, 0.28, D / 2 - 1.8]} scale={1.15} />
              <IndoorPlanter pos={[7.8, 0.28, D / 2 - 1.8]} scale={1.15} />
              <IndoorPlanter pos={[-28.5, 0.28, D / 2 - 2.4]} scale={1.0} />
              <IndoorPlanter pos={[22.5, 0.28, D / 2 - 2.4]} scale={1.0} />
              <IndoorPlanter pos={[-24.2, 0.28, -5.2]} scale={0.92} />
              <IndoorPlanter pos={[19.4, 0.28, -5.2]} scale={0.92} />

              {/* Showroom Browsing Customers */}
              <ShowroomCustomer pos={[-12.2, 0.28, 13.8]} rotY={-0.6} coat="#0F766E" hair="#1C1917" />
              <ShowroomCustomer pos={[4.8, 0.28, 10.6]} rotY={-2.1} coat="#334155" hair="#27272A" />
              <ShowroomCustomer pos={[-31.2, 0.28, 3.8]} rotY={0.4} coat="#B45309" hair="#18181B" />

              {/* Depth showcase row (spaced cleanly from all desks & walkways!) */}
              <CarModel3D position={[-19.5, 0.28, 1.2]} color="#E2E8F0" variant="sedan" detail={quality === 'ultra' ? 'high' : 'low'} scale={0.96} rotation={[0, 0.35, 0]} headlightsOn={night} />
              <CarModel3D position={[-7.5, 0.28, 1.2]} color="#0284C7" variant="suv" detail={quality === 'ultra' ? 'high' : 'low'} scale={0.96} rotation={[0, 0.18, 0]} headlightsOn={night} />
              <CarModel3D position={[10.5, 0.28, 1.2]} color="#475569" variant="coupe" detail={quality === 'ultra' ? 'high' : 'low'} scale={0.96} rotation={[0, -0.28, 0]} headlightsOn={night} />
              <CarModel3D position={[-8.5, 0.28, -9.8]} color="#D4AF37" variant="suv" detail={quality === 'ultra' ? 'high' : 'low'} scale={0.95} rotation={[0, 0.25, 0]} headlightsOn={night} />
            </ShowroomFineDetailLOD>

            {/* === 5 FLAGSHIP PURE BEV MODELS WITH DEDICATED PLINTHS & SPOTLIGHTS (ALWAYS VISIBLE!) === */}
            <ShowroomFloorEV
              pos={[0, 0.28, 12.2]}
              rotY={0.22}
              color="#F8FAFC"
              variant="coupe"
              label="AT R1"
              specLine="SIÊU XE ĐIỆN · 885 HP"
              hero
              night={night}
            />
            <ShowroomFloorEV
              pos={[-14.8, 0.28, 12.0]}
              rotY={0.44}
              color="#7C8798"
              variant="sedan"
              label="AT S1"
              specLine="SEDAN HẠNG SANG · 720 KM"
              night={night}
            />
            <ShowroomFloorEV
              pos={[-28.4, 0.28, 11.0]}
              rotY={0.52}
              color="#CBD5E1"
              variant="suv"
              label="AT X1"
              specLine="SUV ĐIỆN 7 CHỖ · AWD"
              night={night}
            />
            <ShowroomFloorEV
              pos={[14.8, 0.28, 12.0]}
              rotY={-0.38}
              color="#0284C7"
              variant="mpv"
              label="AT M1"
              specLine="MPV DOANH NHÂN VIP"
              night={night}
            />
            <ShowroomFloorEV
              pos={[28.4, 0.28, 11.0]}
              rotY={-0.46}
              color="#DC2626"
              variant="pickup"
              label="AT T1"
              specLine="BÁN TẢI ĐIỆN ĐA DỤNG"
              night={night}
            />

            {/* Matte-Black Steel Curtain Wall Grid + Curved Corner Fins */}
            {!isFloor2Cutaway && (
              <>
                {[-38.4, -30.8, -23.2, -15.6, -8.0, 8.0, 15.6, 23.2, 30.8, 38.4].map((mx) => (
                  <mesh key={`mul-${mx}`} position={[mx, 3.72, D / 2 + 0.04]} material={_matteBlackMat}>
                    <boxGeometry args={[0.14, 7.25, 0.22]} />
                  </mesh>
                ))}
                {[4.35, 5.85].map((ty) => (
                  <mesh key={`transom-${ty}`} position={[0, ty, D / 2 + 0.04]} material={_matteBlackMat}>
                    <boxGeometry args={[flatFrontW, 0.09, 0.18]} />
                  </mesh>
                ))}
                {curvedMullions.map((m) => (
                  <mesh key={m.key} position={[m.x, 3.72, m.z]} material={_matteBlackMat}>
                    <boxGeometry args={[0.12, 7.25, 0.12]} />
                  </mesh>
                ))}
                <mesh position={[0, 0.16, D / 2 + 0.04]} material={_matteBlackMat}>
                  <boxGeometry args={[flatFrontW, 0.14, 0.22]} />
                </mesh>
                <mesh position={[0, 7.28, D / 2 + 0.04]} material={_matteBlackMat}>
                  <boxGeometry args={[flatFrontW, 0.18, 0.24]} />
                </mesh>
              </>
            )}

            {/* Ultra-Clear Low-Iron Glass Panels + Swept Curved Corners */}
            {showOuterGlass && (
              <group name="t1-true-clear-glass-panels">
                <mesh position={[0, 3.72, D / 2]} renderOrder={10}>
                  <planeGeometry args={[flatFrontW, 7.15]} />
                  <meshPhysicalMaterial color="#D8EDF8" transparent opacity={t1GlassOpacity} roughness={0.04} metalness={0.04} ior={1.5} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
                {[-1, 1].map((side) => (
                  <mesh key={`cg-${side}`} position={[side * (W / 2 - cornerR), 3.72, D / 2 - cornerR]} renderOrder={10}>
                    <cylinderGeometry args={[cornerR, cornerR, 7.15, 18, 1, true, side === 1 ? 0 : -Math.PI / 2, Math.PI / 2]} />
                    <meshPhysicalMaterial color="#C8E6F5" transparent opacity={t1GlassOpacity + 0.02} roughness={0.04} metalness={0.05} ior={1.5} depthWrite={false} side={THREE.DoubleSide} />
                  </mesh>
                ))}
                <mesh position={[-W / 2, 3.72, -cornerR / 2]} rotation={[0, Math.PI / 2, 0]} renderOrder={10}>
                  <planeGeometry args={[flatSideD, 7.15]} />
                  <meshPhysicalMaterial color="#D8EDF8" transparent opacity={t1GlassOpacity} roughness={0.04} metalness={0.04} ior={1.5} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[W / 2, 3.72, -cornerR / 2]} rotation={[0, Math.PI / 2, 0]} renderOrder={10}>
                  <planeGeometry args={[flatSideD, 7.15]} />
                  <meshPhysicalMaterial color="#D8EDF8" transparent opacity={t1GlassOpacity} roughness={0.04} metalness={0.04} ior={1.5} depthWrite={false} side={THREE.DoubleSide} />
                </mesh>
              </group>
            )}

            {/* Entrance Canopy + Double Automatic Sliding Glass Doors */}
            {!isFloor2Cutaway && (
              <group position={[0, 0, D / 2 + 2.8]}>
                <mesh position={[0, 4.92, 0]} material={_graphiteDeepMat} castShadow>
                  <boxGeometry args={[20.5, 0.34, 5.4]} />
                </mesh>
                <mesh position={[0, 4.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[19.4, 4.8]} />
                  <meshStandardMaterial color="#252C38" emissive="#FFE8C2" emissiveIntensity={night ? 0.52 : 0.22} />
                </mesh>
                <mesh position={[0, 4.76, 2.72]} material={_coolWhiteLedMat}>
                  <boxGeometry args={[19.8, 0.08, 0.08]} />
                </mesh>
                {[-8.0, -3.6, 3.6, 8.0].map((dx) => (
                  <mesh key={`df-${dx}`} position={[dx, 2.25, -2.72]} material={_matteBlackMat}>
                    <boxGeometry args={[0.16, 4.5, 0.22]} />
                  </mesh>
                ))}
                <SlidingShowroomDoors open={vipDoorOpen} />
                <mesh position={[0, 4.44, -2.72]} material={_matteBlackMat}>
                  <boxGeometry args={[16.2, 0.22, 0.24]} />
                </mesh>
                <ATLogo3D position={[0, 5.75, 2.75]} scale={0.44} night={night} />
              </group>
            )}
          </group>
        )}

        {/* === TẦNG 2: EXPANDED MULTI-LAYERED SMOKED-GRAPHITE GLASS HQ + 17 INTACT OFFICES & SCULPTURAL ROOF === */}
        {showT2 && (
          <group name="hq-floor2-office-shell">
            {/* COMPLETE FLOOR 2 INTERIOR: ALL 17 VIETNAMESE LUXURY OFFICES & BOARDROOM (ALWAYS VISIBLE THROUGH GLASS!) */}
            {showFloor2Interior && (
              <HQFloor2Offices3D
                rooms={rooms}
                selectedRoomId={selectedRoomId}
                isCutaway={isFloor2Cutaway}
                night={night}
                quality={quality}
                meetingActive={meetingActive}
                showLabels={showLabels}
                onSelectRoom={onSelectRoom}
              />
            )}

            {/* EXPANDED FLOOR 2 SUPERSTRUCTURE (104m × 55.5m), STRUCTURAL PIERS, PERIMETER SKY GALLERIES,
                MULTI-LAYERED SMOKED-GRAPHITE GLASS FACADE & 3-TIER SCULPTURAL ROOF (ZERO ROOFTOP CARS!) */}
            <HQFloor2AndRoofArchitecture3D
              night={night}
              facadeVisible={facadeVisible}
              isFloor2Cutaway={isFloor2Cutaway}
              showRoof={showRoof}
              quality={quality}
            />
          </group>
        )}
      </group>

      {/* === 3. WIDE-OPEN GRAPHITE FORECOURT (aligned cleanly to HQ_CENTER = [-86, 0, 0]!) === */}
      <group position={HQ_CENTER} name="hq-open-graphite-forecourt">
        <group position={[-34, 0, 38]}>
          <mesh position={[0, 0.12, 0]} material={_matteBlackMat}>
            <boxGeometry args={[24, 0.24, 10]} />
          </mesh>
          <mesh position={[0, 0.26, 0]} material={_lawnMat} receiveShadow>
            <boxGeometry args={[23.2, 0.08, 9.2]} />
          </mesh>
        </group>

        <group position={[34, 0, 38]}>
          <mesh position={[0, 0.12, 0]} material={_matteBlackMat}>
            <boxGeometry args={[24, 0.24, 10]} />
          </mesh>
          <mesh position={[0, 0.26, 0]} material={_lawnMat} receiveShadow>
            <boxGeometry args={[23.2, 0.08, 9.2]} />
          </mesh>
          {[-4, 0, 4].map((fx) => (
            <group key={`fp-${fx}`} position={[fx, 0, 2]}>
              <mesh position={[0, 4.8, 0]} material={_titaniumBrightMat}>
                <cylinderGeometry args={[0.06, 0.09, 9.6, 8]} />
              </mesh>
              <mesh position={[0.55, 6.6, 0]}>
                <planeGeometry args={[1.0, 3.4]} />
                <meshStandardMaterial color="#1D222B" emissive={night ? '#0EA5E9' : '#000000'} emissiveIntensity={night ? 0.3 : 0} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>

        <OutdoorEvPortal pos={[-22, 0, 34]} color="#CBD5E1" variant="sedan" night={night} />
        <OutdoorEvPortal pos={[22, 0, 34]} color="#00B4D8" variant="coupe" night={night} />

        {[-58, 58].map((tx) =>
          [-16, 4, 24, 48, 70].map((tz) => (
            <LandscapeTree key={`ht-${tx}-${tz}`} pos={[tx, 0, tz]} scale={1.1} />
          ))
        )}
      </group>
    </group>
  );
});
