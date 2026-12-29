import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { FACTORY_CENTER, QualityLevel } from './campusLayout';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getAsphaltTexture } from './proceduralTextures';
import {
  BatteryWorkshopInterior,
  ElectricMotorWorkshopInterior,
  FinishedWarehouseInterior,
  GeneralAssemblyWorkshopInterior,
  LiveFactoryUnit,
  PaintWorkshopInterior,
  QualityControlWorkshopInterior,
  StampingWorkshopInterior,
  WeldingWorkshopInterior
} from './FactoryWorkshops3D';

export type { LiveFactoryUnit };

interface GigafactoryCampus3DProps {
  facadeVisible: boolean;
  night: boolean;
  quality?: QualityLevel;
  warehouseUnits?: LiveFactoryUnit[];
  activeTourStage?: number; // 0 = inactive, 1..10 = active 10-stage production tour
  onOpenFactory?: () => void;
}

// === HIGH-TECH INDUSTRIAL ARCHITECTURE MATERIALS ===
const _graphiteWall = new THREE.MeshStandardMaterial({ color: '#1A2230', metalness: 0.56, roughness: 0.34 });
const _titaniumClad = new THREE.MeshStandardMaterial({ color: '#8A9BB0', metalness: 0.78, roughness: 0.24 });
const _gunmetalTrim = new THREE.MeshStandardMaterial({ color: '#293445', metalness: 0.68, roughness: 0.28 });
const _cobaltPanel = new THREE.MeshStandardMaterial({ color: '#1E40AF', metalness: 0.52, roughness: 0.30 });
const _solarPanel = new THREE.MeshStandardMaterial({ color: '#0B2545', metalness: 0.82, roughness: 0.20 });
const _safetyYellow = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });
const _pipeSilver = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.88, roughness: 0.18 });
const _pipeBlue = new THREE.MeshStandardMaterial({ color: '#0284C7', metalness: 0.64, roughness: 0.28 });
const _trunkMat = new THREE.MeshStandardMaterial({ color: '#4A311E', roughness: 0.92 });
const _foliageMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.84 });
const _flowerMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.76 });

/** Working 3-Color Internal Factory Intersection Traffic Signal */
const FactoryTrafficLight: React.FC<{ pos: [number, number, number]; rotY?: number; phaseOffset?: number }> = ({
  pos,
  rotY = 0,
  phaseOffset = 0
}) => {
  const redRef = useRef<THREE.Mesh>(null);
  const yelRef = useRef<THREE.Mesh>(null);
  const grnRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const cycle = (clock.elapsedTime + phaseOffset) % 10;
    const isGreen = cycle < 5.5;
    const isYellow = cycle >= 5.5 && cycle < 7.0;
    const isRed = cycle >= 7.0;
    if (grnRef.current) grnRef.current.visible = isGreen;
    if (yelRef.current) yelRef.current.visible = isYellow;
    if (redRef.current) redRef.current.visible = isRed;
  });

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 2.4, 0]} material={_gunmetalTrim}>
        <cylinderGeometry args={[0.11, 0.15, 4.8, 8]} />
      </mesh>
      <mesh position={[0.75, 4.55, 0]} rotation={[0, 0, Math.PI / 2]} material={_gunmetalTrim}>
        <cylinderGeometry args={[0.08, 0.08, 1.6, 8]} />
      </mesh>
      <mesh position={[1.4, 4.15, 0]} material={_graphiteWall}>
        <boxGeometry args={[0.42, 1.15, 0.36]} />
      </mesh>
      <mesh ref={redRef} position={[1.4, 4.48, 0.2]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#EF4444" toneMapped={false} />
      </mesh>
      <mesh ref={yelRef} position={[1.4, 4.15, 0.2]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#FACC15" toneMapped={false} />
      </mesh>
      <mesh ref={grnRef} position={[1.4, 3.82, 0.2]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#22C55E" toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Moving Electric Logistics Forklift patrolling Central Factory Spine */
const AnimatedFactoryForklift: React.FC<{ z: number; minX: number; maxX: number; phase?: number }> = ({
  z,
  minX,
  maxX,
  phase = 0
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || document.hidden) return;
    const u = (clock.elapsedTime * 0.11 + phase) % 2;
    const fwd = u <= 1;
    const p = fwd ? u : 2 - u;
    ref.current.position.x = minX + (maxX - minX) * p;
    ref.current.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2;
  });
  return (
    <group ref={ref} position={[minX, 0.08, z]}>
      <mesh position={[0, 0.68, 0]} material={_safetyYellow}>
        <boxGeometry args={[1.28, 0.88, 2.05]} />
      </mesh>
      <mesh position={[0, 1.52, -0.25]} material={_graphiteWall}>
        <boxGeometry args={[1.15, 0.92, 1.15]} />
      </mesh>
      <mesh position={[0, 1.2, 1.25]} material={_gunmetalTrim}>
        <boxGeometry args={[0.92, 2.2, 0.18]} />
      </mesh>
      <mesh position={[0, 0.34, 1.85]} material={_pipeBlue}>
        <boxGeometry args={[1.0, 0.42, 0.95]} />
      </mesh>
    </group>
  );
};

/** Instanced Modern Dual-Arm LED Factory Yard Streetlamps (including night ground light pools!) */
const FactoryYardLamps: React.FC<{ night: boolean }> = ({ night }) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const poolRef = useRef<THREE.InstancedMesh>(null);

  const positions = useMemo<Array<[number, number, number]>>(
    () => [
      // Central East-West Factory Logistics Boulevard (Z = 0)
      [-86, 0, -4.5], [-46, 0, -4.5], [-6, 0, -4.5], [34, 0, -4.5], [74, 0, -4.5],
      [-86, 0, 5.5], [-46, 0, 5.5], [-6, 0, 5.5], [34, 0, 5.5], [74, 0, 5.5],
      // South Truck Export Highway & Showcase Plaza
      [-84, 0, 42], [-50, 0, 42], [-18, 0, 42], [18, 0, 42], [52, 0, 42], [84, 0, 42],
      [-34, 0, 62], [36, 0, 62]
    ],
    []
  );

  useEffect(() => {
    const d = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      d.position.set(x, y + 3.6, z);
      d.scale.set(1, 1, 1);
      d.rotation.set(0, 0, 0);
      d.updateMatrix();
      poleRef.current?.setMatrixAt(i, d.matrix);

      d.position.set(x, y + 7.25, z);
      d.scale.set(1.4, 0.25, 0.6);
      d.updateMatrix();
      headRef.current?.setMatrixAt(i, d.matrix);

      d.position.set(x, y + 0.09, z);
      d.rotation.set(-Math.PI / 2, 0, 0);
      d.scale.set(night ? 1 : 0.001, night ? 1 : 0.001, 1);
      d.updateMatrix();
      poolRef.current?.setMatrixAt(i, d.matrix);
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (headRef.current) headRef.current.instanceMatrix.needsUpdate = true;
    if (poolRef.current) poolRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, night]);

  return (
    <group name="factory-yard-led-lamps">
      <instancedMesh ref={poleRef} args={[undefined, undefined, positions.length]} material={_gunmetalTrim}>
        <cylinderGeometry args={[0.1, 0.16, 7.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[undefined, undefined, positions.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#E0F2FE" emissive="#7DD3FC" emissiveIntensity={night ? 3.4 : 0.5} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={poolRef} args={[undefined, undefined, positions.length]}>
        <circleGeometry args={[5.8, 16]} />
        <meshBasicMaterial color="#BAE6FD" transparent opacity={0.14} depthWrite={false} blending={THREE.AdditiveBlending} />
      </instancedMesh>
    </group>
  );
};

const _hallWorldPos = new THREE.Vector3();

/** Distance-based LOD visibility gate for enclosed factory hall interiors (always visible close up, in Cutaway, in Ultra, or during Factory Tour!) */
const FactoryInteriorLOD: React.FC<{
  worldX: number;
  worldZ: number;
  forceVisible: boolean;
  maxDist: number;
  children?: React.ReactNode;
}> = ({ worldX, worldZ, forceVisible, maxDist, children }) => {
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
    _hallWorldPos.set(worldX, 4, worldZ);
    const shouldShow = camera.position.distanceToSquared(_hallWorldPos) <= maxDistSq;
    if (ref.current.visible !== shouldShow) {
      ref.current.visible = shouldShow;
    }
  });

  return <group ref={ref} visible={forceVisible}>{children}</group>;
};

/** High-Tech Glass-Fronted EV Factory Hall with Exoskeleton Ribs, Multi-Color LEDs & Tour Cutaway! */
const HighTechFactoryHall: React.FC<{
  pos: [number, number, number];
  size: [number, number, number];
  title: string;
  subtitle: string;
  accent: string;
  night: boolean;
  facadeVisible: boolean;
  cutawayActive: boolean;
  interiorMaxDist: number;
  forceInteriorVisible: boolean;
  sawtooth?: boolean;
  solar?: boolean;
  children?: React.ReactNode;
}> = ({
  pos,
  size,
  title,
  subtitle,
  accent,
  night,
  facadeVisible,
  cutawayActive,
  interiorMaxDist,
  forceInteriorVisible,
  sawtooth = false,
  solar = false,
  children
}) => {
  const [w, h, d] = size;
  const openView = !facadeVisible || cutawayActive;

  return (
    <group position={pos}>
      {/* Polished Epoxy Industrial Floor Slab + Yellow Safety Border */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#2A3342" roughness={0.46} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.21, d / 2 - 0.5]} rotation={[-Math.PI / 2, 0, 0]} material={_safetyYellow}>
        <planeGeometry args={[w - 1.2, 0.35]} />
      </mesh>

      {/* Rear Architectural Wall with Cobalt/Titanium Ribbing */}
      <mesh position={[0, h / 2, -d / 2 + 0.22]} material={_graphiteWall} receiveShadow>
        <boxGeometry args={[w, h, 0.44]} />
      </mesh>
      {/* Left & Right Walls with Large Panoramic Observation Windows */}
      {[-w / 2 + 0.22, w / 2 - 0.22].map((wx) => (
        <group key={wx} position={[wx, h / 2, 0]}>
          <mesh position={[0, -h * 0.34, 0]} material={_graphiteWall}>
            <boxGeometry args={[0.44, h * 0.32, d]} />
          </mesh>
          <mesh position={[0, h * 0.38, 0]} material={_titaniumClad}>
            <boxGeometry args={[0.48, h * 0.24, d]} />
          </mesh>
          <mesh position={[0, 0.04 * h, 0]}>
            <boxGeometry args={[0.12, h * 0.44, d - 2.4]} />
            <meshPhysicalMaterial color="#CBE6F8" transparent opacity={openView ? 0.04 : 0.15} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Sculpted External Titanium Exoskeleton Columns + Vertical LED Light Ribs */}
      {[-w * 0.48, -w * 0.18, w * 0.18, w * 0.48].map((cx) => (
        <group key={cx} position={[cx, h / 2, d / 2 + 0.15]}>
          <mesh material={_titaniumClad} castShadow>
            <boxGeometry args={[0.62, h + 0.4, 0.7]} />
          </mesh>
          <mesh position={[0, 0, 0.38]}>
            <boxGeometry args={[0.12, h - 0.8, 0.08]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={night ? 2.8 : 0.9} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Crystal-Clear Front Panoramic Glass Curtain (completely clear in Tour Cutaway!) */}
      {!openView && (
        <mesh position={[0, h / 2, d / 2 - 0.06]} renderOrder={8}>
          <planeGeometry args={[w - 1.4, h - 1.8]} />
          <meshPhysicalMaterial
            color="#BAE6FD"
            transparent
            opacity={0.11}
            roughness={0.06}
            metalness={0.18}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Cantilevered Futuristic Roofline Fascia (partially lifted/hidden ONLY on active cutaway hall!) */}
      {!cutawayActive && (
        <group>
          <mesh position={[0, h + 0.38, 0]} material={_graphiteWall} castShadow>
            <boxGeometry args={[w + 1.4, 0.78, d + 1.4]} />
          </mesh>
          <mesh position={[0, h + 0.78, 0]} material={_titaniumClad}>
            <boxGeometry args={[w + 1.6, 0.14, d + 1.6]} />
          </mesh>
          {/* Sawtooth Architectural Skylights */}
          {sawtooth &&
            Array.from({ length: Math.max(2, Math.floor(w / 14)) }).map((_, i, arr) => {
              const sx = -w / 2 + (w / arr.length) * (i + 0.5);
              return (
                <group key={i} position={[sx, h + 1.5, 0]}>
                  <mesh rotation={[0, 0, 0.24]} material={_gunmetalTrim}>
                    <boxGeometry args={[6.4, 1.5, d - 3.6]} />
                  </mesh>
                  <mesh position={[1.4, 0.1, 0]} rotation={[0, 0, 0.24]}>
                    <boxGeometry args={[0.16, 1.2, d - 4.4]} />
                    <meshBasicMaterial color="#BAE6FD" transparent opacity={0.45} />
                  </mesh>
                </group>
              );
            })}
          {/* Rooftop High-Efficiency Solar Photovoltaic Panels */}
          {solar && (
            <group position={[0, h + 0.92, 0]}>
              {[-w * 0.28, 0, w * 0.28].map((sx) => (
                <mesh key={sx} position={[sx, 0, 0]} rotation={[0.16, 0, 0]} material={_solarPanel}>
                  <boxGeometry args={[w * 0.24, 0.12, d * 0.66]} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* Multi-Color Luminous Architectural Header Beam & Vietnamese Workshop Signage */}
      <mesh position={[0, h + 0.02, d / 2 + 0.74]}>
        <boxGeometry args={[w + 1.2, 0.26, 0.14]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={night ? 3.2 : 1.0} toneMapped={false} />
      </mesh>
      <mesh position={[0, h - 0.72, d / 2 + 0.52]} material={_cobaltPanel}>
        <boxGeometry args={[Math.min(w - 2.4, 29), 1.45, 0.24]} />
      </mesh>
      <Text position={[0, h - 0.54, d / 2 + 0.68]} fontSize={1.08} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
        {title}
      </Text>
      <Text position={[0, h - 1.15, d / 2 + 0.68]} fontSize={0.46} color="#7DD3FC" anchorX="center" anchorY="middle" fontWeight="bold">
        {subtitle}
      </Text>

      {/* Live Interior Machinery, Conveyors, Robots & Uniformed Workers (Distance-LOD gated at far overview!) */}
      <FactoryInteriorLOD
        worldX={FACTORY_CENTER[0] + pos[0]}
        worldZ={FACTORY_CENTER[2] + pos[2]}
        forceVisible={openView || forceInteriorVisible}
        maxDist={interiorMaxDist}
      >
        {children}
      </FactoryInteriorLOD>
    </group>
  );
};

const IndustrialTree: React.FC<{ pos: [number, number, number]; s?: number }> = ({ pos, s = 1 }) => (
  <group position={pos} scale={s}>
    <mesh position={[0, 1.5, 0]} material={_trunkMat}>
      <cylinderGeometry args={[0.16, 0.28, 3.0, 6]} />
    </mesh>
    <mesh position={[0, 3.7, 0]} material={_foliageMat}>
      <dodecahedronGeometry args={[1.65, 0]} />
    </mesh>
  </group>
);

export const GigafactoryCampus3D: React.FC<GigafactoryCampus3DProps> = React.memo(({
  facadeVisible,
  night,
  quality = 'balanced',
  warehouseUnits = [],
  activeTourStage = 0,
  onOpenFactory
}) => {
  const asphaltTex = useMemo(() => getAsphaltTexture(20, 14), []);

  // Automatically lift the roof & glass on whichever workshop the 10-stage tour camera is currently inspecting!
  const cutaway = (stageNum: number) => activeTourStage === stageNum;
  const forceInteriorVisible = activeTourStage > 0 || quality === 'ultra';
  const interiorMaxDist = quality === 'performance' ? 165 : 245;

  return (
    <group
      position={FACTORY_CENTER}
      name="zone-b-gigafactory-campus-8workshops"
      onClick={(e) => {
        if (onOpenFactory) {
          e.stopPropagation();
          onOpenFactory();
        }
      }}
    >
      {/* Fenced 220 × 162m High-Tech Industrial Green Campus Base */}
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[220, 162]} />
        <meshStandardMaterial color={night ? '#0C2218' : '#245939'} roughness={0.95} />
      </mesh>
      {/* Main Paved Concrete/Asphalt Factory Apron */}
      <mesh position={[0, 0.01, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[198, 144]} />
        <meshStandardMaterial map={asphaltTex} color={night ? '#1F2937' : '#2E3848'} roughness={night ? 0.56 : 0.84} />
      </mesh>

      {/* ================================================================= */}
      {/* INTERNAL STRIPED ROAD NETWORK & EXPORT TRUCK HIGHWAY (Z = +50)    */}
      {/* ================================================================= */}
      {/* Central East-West Main Logistics Spine (Z = 0) */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[186, 11.5]} />
        <meshStandardMaterial color="#1F2632" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_safetyYellow}>
        <planeGeometry args={[182, 0.24]} />
      </mesh>

      {/* Straight Truck Export Highway Connecting Factory Dock Straight to Connector Avenue (Z = 46..54!) */}
      <mesh position={[-42, 0.035, 50]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[112, 13.5]} />
        <meshStandardMaterial color="#1B222E" roughness={0.76} />
      </mesh>
      {[-6.2, 6.2].map((dz) => (
        <mesh key={dz} position={[-42, 0.05, 50 + dz]} rotation={[-Math.PI / 2, 0, 0]} material={_safetyYellow}>
          <planeGeometry args={[108, 0.22]} />
        </mesh>
      ))}
      <Text position={[-66, 0.07, 50]} rotation={[-Math.PI / 2, 0, 0]} fontSize={1.35} color="#38E8FF" anchorX="center" fontWeight="bold">
        KHU XUẤT XƯỞNG & XE TẢI CHUYÊN DỤNG AT CARRIER
      </Text>

      {/* Working 3-Color Internal Factory Traffic Signals */}
      <FactoryTrafficLight pos={[-38, 0, 42]} rotY={0} phaseOffset={0} />
      <FactoryTrafficLight pos={[24, 0, 42]} rotY={Math.PI} phaseOffset={5} />
      <FactoryTrafficLight pos={[-40, 0, 6.5]} rotY={Math.PI / 2} phaseOffset={2.5} />

      {/* ================================================================= */}
      {/* GRAND CORPORATE BRANDING MONUMENT + OVERHEAD INDUSTRIAL PIPES     */}
      {/* ================================================================= */}
      {/* Giant Crown Signage & 3D AT Emblem Towering Above Central Mega-Hall */}
      <group position={[-10, 14.5, 35.8]}>
        <mesh material={_graphiteWall} castShadow>
          <boxGeometry args={[48, 3.8, 1.1]} />
        </mesh>
        <mesh position={[0, 1.95, 0.56]}>
          <boxGeometry args={[47.2, 0.22, 0.12]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.5 : 1.2} toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.95, 0.56]}>
          <boxGeometry args={[47.2, 0.22, 0.12]} />
          <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={night ? 2.6 : 0.8} toneMapped={false} />
        </mesh>
        <ATLogo3D position={[-19.5, 0, 0.85]} scale={0.78} night={night} />
        <Text position={[2.8, 0.52, 0.68]} fontSize={1.72} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
          NGUYỄN ANH TUẤN MOTORS
        </Text>
        <Text position={[2.8, -0.92, 0.68]} fontSize={0.78} color="#38E8FF" anchorX="center" anchorY="middle" fontWeight="bold">
          TỔ HỢP NHÀ MÁY SẢN XUẤT Ô TÔ ĐIỆN CÔNG NGHỆ CAO · DRIVE THE FUTURE
        </Text>
      </group>

      {/* Overhead Industrial Pipe Bridges & Utility Silos (High-Tech EV Plant Aesthetics!) */}
      {[-38, 22].map((px) => (
        <group key={`pipe-${px}`} position={[px, 8.2, 0]}>
          <mesh material={_pipeSilver} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 22, 10]} />
          </mesh>
          <mesh position={[0.9, 0.2, 0]} material={_pipeBlue} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 22, 10]} />
          </mesh>
          <mesh position={[-0.9, 0.2, 0]} material={_safetyYellow} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 22, 10]} />
          </mesh>
        </group>
      ))}
      {/* Industrial Clean-Air & Chiller Silo Utility Park (North-West Corner) */}
      <group position={[-76, 0, -56]}>
        {[-6, 0, 6].map((sx, idx) => (
          <group key={sx} position={[sx, 0, 0]}>
            <mesh position={[0, 4.5, 0]} material={idx === 1 ? _pipeBlue : _pipeSilver} castShadow>
              <cylinderGeometry args={[1.9, 1.9, 9.0, 16]} />
            </mesh>
            <mesh position={[0, 9.1, 0]} material={_graphiteWall}>
              <sphereGeometry args={[1.9, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>
        ))}
        <Text position={[0, 1.4, 3.2]} fontSize={0.72} color="#38E8FF" anchorX="center" fontWeight="bold">
          TRẠM NĂNG LƯỢNG & LÀM MÁT EV
        </Text>
      </group>

      {/* ================================================================= */}
      {/* OUTDOOR FINISHED-EV SHOWCASE PLAZA (ALL 5 FLAGSHIP MODELS!)       */}
      {/* ================================================================= */}
      <group position={[4, 0.05, 57]} name="factory-outdoor-ev-showcase-plaza">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[44, 14]} />
          <meshStandardMaterial color="#182232" roughness={0.42} metalness={0.28} />
        </mesh>
        <Text position={[0, 0.06, 5.8]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.95} color="#FDE68A" anchorX="center" fontWeight="bold">
          KHU TRƯNG BÀY XE ĐIỆN THÀNH PHẨM · AT S1 · AT X1 · AT R1 · AT M1 · AT T1
        </Text>
        {(
          [
            [-16, '#64748B', 'sedan'],
            [-8, '#00C8FF', 'suv'],
            [0, '#DC2626', 'coupe'],
            [8, '#CBD5E1', 'mpv'],
            [16, '#141923', 'pickup']
          ] as Array<[number, string, ProceduralCarVariant]>
        ).map(([cx, col, variant]) => (
          <group key={cx} position={[cx, 0.04, -0.6]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.5, 2.72, 32]} />
              <meshBasicMaterial color="#00D4FF" toneMapped={false} />
            </mesh>
            <CarModel3D
              position={[0, 0.06, 0]}
              color={col}
              variant={variant}
              detail={quality === 'ultra' ? 'high' : 'low'}
              scale={0.88}
              headlightsOn={night}
            />
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* FACTORY EXPORT DISPATCH KIOSK (Stage 9 Truck Loading Control!)    */}
      {/* ================================================================= */}
      <group position={[-68, 0.05, 39.2]} name="factory-dispatch-kiosk">
        <mesh position={[0, 1.65, 0]} material={_graphiteWall} castShadow>
          <boxGeometry args={[5.8, 3.3, 3.2]} />
        </mesh>
        <mesh position={[0, 3.38, 0]} material={_titaniumClad}>
          <boxGeometry args={[6.4, 0.28, 3.8]} />
        </mesh>
        <mesh position={[0, 1.85, 1.64]}>
          <planeGeometry args={[4.4, 1.6]} />
          <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.42} />
        </mesh>
        <Text position={[0, 3.05, 1.68]} fontSize={0.42} color="#38E8FF" anchorX="center" fontWeight="bold">
          ĐIỀU PHỐI XUẤT XƯỞNG
        </Text>
      </group>

      {/* High-Security Industrial Perimeter Fence, CCTV, Safety Signs & Wide Truck/Staff Gates rendered by CampusPerimeterFences3D! */}

      {/* Real Balanced Industrial Lighting Rig (quality-tiered to keep Night bright & GPU fast!) */}
      {quality === 'ultra' ? (
        <>
          <pointLight position={[-42, 24, 26]} intensity={night ? 78 : 26} distance={120} decay={0.85} color="#E0F2FE" />
          <pointLight position={[42, 24, 26]} intensity={night ? 78 : 26} distance={120} decay={0.85} color="#FFF7E6" />
          <pointLight position={[0, 24, -34]} intensity={night ? 72 : 24} distance={135} decay={0.85} color="#DBEAFE" />
        </>
      ) : quality === 'balanced' && night ? (
        <>
          <pointLight position={[-36, 24, 20]} intensity={78} distance={135} decay={0.85} color="#E0F2FE" />
          <pointLight position={[36, 24, -10]} intensity={76} distance={145} decay={0.85} color="#FFF7E6" />
        </>
      ) : null}

      <FactoryYardLamps night={night} />

      {/* ================================================================= */}
      {/* ALL 8 SUPER-DETAILED EV PRODUCTION WORKSHOPS (ZERO OVERLAPS!)     */}
      {/* ================================================================= */}

      {/* 1. XƯỞNG DẬP THÂN XE */}
      <HighTechFactoryHall
        pos={[-66, 0, 26]}
        size={[38, 11.4, 24]}
        title="1. XƯỞNG DẬP THÂN XE"
        subtitle="MÁY ÉP THỦY LỰC 3600T & ROBOT GẮP THÉP"
        accent="#38BDF8"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(2)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        sawtooth
      >
        <StampingWorkshopInterior />
      </HighTechFactoryHall>

      {/* 2. XƯỞNG HÀN THÂN XE */}
      <HighTechFactoryHall
        pos={[-10, 0, 22]}
        size={[54, 13.6, 26]}
        title="2. XƯỞNG HÀN THÂN XE"
        subtitle="8 ROBOT HÀN LASER 6 TRỤC TỰ ĐỘNG (BIW)"
        accent="#00D4FF"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(3)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        sawtooth
      >
        <WeldingWorkshopInterior />
      </HighTechFactoryHall>

      {/* 3. XƯỞNG SƠN VÀ HOÀN THIỆN */}
      <HighTechFactoryHall
        pos={[54, 0, 22]}
        size={[52, 12.6, 26]}
        title="3. XƯỞNG SƠN VÀ HOÀN THIỆN"
        subtitle="BUỒNG SƠN ROBOT 6 LỚP & HẦM SẤY HỒNG NGOẠI"
        accent="#F97316"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(4)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
      >
        <PaintWorkshopInterior />
      </HighTechFactoryHall>

      {/* 4. XƯỞNG LẮP RÁP ĐỘNG CƠ ĐIỆN */}
      <HighTechFactoryHall
        pos={[-62, 0, -24]}
        size={[42, 11.8, 26]}
        title="4. XƯỞNG LẮP RÁP ĐỘNG CƠ ĐIỆN"
        subtitle="100% TRUYỀN ĐỘNG THUẦN ĐIỆN BEV · E-AXLE & INVERTER"
        accent="#38BDF8"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(5)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        solar
      >
        <ElectricMotorWorkshopInterior />
      </HighTechFactoryHall>

      {/* 5. XƯỞNG SẢN XUẤT VÀ LẮP RÁP PIN */}
      <HighTechFactoryHall
        pos={[-8, 0, -26]}
        size={[48, 12.4, 28]}
        title="5. XƯỞNG SẢN XUẤT & LẮP RÁP PIN"
        subtitle="PHÒNG SẠCH GIGAPACK 800V · KIỂM ĐỊNH BMS & NHIỆT ĐỘ"
        accent="#10B981"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(5)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        solar
      >
        <BatteryWorkshopInterior />
      </HighTechFactoryHall>

      {/* 6. XƯỞNG LẮP RÁP TỔNG THỂ */}
      <HighTechFactoryHall
        pos={[52, 0, -24]}
        size={[56, 13.6, 28]}
        title="6. XƯỞNG LẮP RÁP TỔNG THỂ"
        subtitle="4 TRẠM HỢP NHẤT THÂN – PIN – ĐỘNG CƠ – NỘI THẤT – BÁNH XE"
        accent="#00D4FF"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(6)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        sawtooth
      >
        <GeneralAssemblyWorkshopInterior />
      </HighTechFactoryHall>

      {/* 7. XƯỞNG KIỂM TRA CHẤT LƯỢNG */}
      <HighTechFactoryHall
        pos={[-12, 0, -56]}
        size={[46, 11.2, 20]}
        title="7. XƯỞNG KIỂM TRA CHẤT LƯỢNG (QC)"
        subtitle="QUÉT LASER 3D · DYNO CHẠY THỬ · KIỂM ĐỊNH ĐẠT / KHÔNG ĐẠT"
        accent="#22C55E"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(7)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
      >
        <QualityControlWorkshopInterior night={night} />
      </HighTechFactoryHall>

      {/* 8. KHO THÀNH PHẨM VÀ KHU XUẤT XƯỞNG */}
      <HighTechFactoryHall
        pos={[56, 0, -56]}
        size={[56, 11.4, 22]}
        title="8. KHO THÀNH PHẨM & KHU XUẤT XƯỞNG"
        subtitle="PHÂN LOẠI XE ĐIỆN ĐẠT CHUẨN · ĐIỀU PHỐI XE TẢI SHOWROOM"
        accent="#F59E0B"
        night={night}
        facadeVisible={facadeVisible}
        cutawayActive={cutaway(8)}
        interiorMaxDist={interiorMaxDist}
        forceInteriorVisible={forceInteriorVisible}
        solar
      >
        <FinishedWarehouseInterior warehouseUnits={warehouseUnits} night={night} />
      </HighTechFactoryHall>

      {/* Animated Electric Forklift Patrolling Central Logistics Spine */}
      <AnimatedFactoryForklift z={0} minX={-78} maxX={74} phase={0.2} />

      {/* Ornamental Flower Planters & Greenbelt Shelter Trees Framing Perimeter */}
      {[-26, 34].map((fx) => (
        <group key={`fl-${fx}`} position={[fx, 0.25, 58]}>
          <mesh material={_gunmetalTrim}>
            <boxGeometry args={[4.6, 0.5, 2.2]} />
          </mesh>
          <mesh position={[0, 0.42, 0]} material={_flowerMat}>
            <dodecahedronGeometry args={[0.7, 0]} />
          </mesh>
        </group>
      ))}
      {[-92, -68, -44, -20, 4, 28, 52, 76, 92].map((tx) => (
        <React.Fragment key={`ft-${tx}`}>
          <IndustrialTree pos={[tx, 0, -74]} s={1.15} />
          <IndustrialTree pos={[tx, 0, 76]} s={1.0} />
        </React.Fragment>
      ))}
    </group>
  );
});
