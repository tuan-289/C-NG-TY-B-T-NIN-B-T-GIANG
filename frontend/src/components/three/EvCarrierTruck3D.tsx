import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { CONNECTOR_ROAD_Z } from './campusLayout';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';

export interface ActiveShipment3D {
  id: string;
  shipmentCode: string;
  status: 'loading' | 'in_transit' | 'unloading' | 'interrupted' | 'delivered';
  units: Array<{ id: string; modelName: string; colorHex: string }>;
}

export interface FactoryTourTrackState {
  active: boolean;
  stage: number; // 0 = inactive, 1..10
  stageElapsed: number;
  truckPos: THREE.Vector3;
  truckRotY: number;
  rampOpen: number; // 0 = stowed upright, 1 = lowered flush to road
  loadingProgress: number; // 0..1 during Stage 9
  transitProgress: number; // 0..1 during Stage 10 driving
  unloadProgress: number; // 0..1 during Stage 10 unloading at Showroom
  subPhase: string;
}

export function createInitialFactoryTourTrackState(): FactoryTourTrackState {
  return {
    active: false,
    stage: 0,
    stageElapsed: 0,
    truckPos: new THREE.Vector3(64, 0.06, CONNECTOR_ROAD_Z - 3.6),
    truckRotY: -Math.PI / 2,
    rampOpen: 0,
    loadingProgress: 0,
    transitProgress: 0,
    unloadProgress: 0,
    subPhase: 'idle'
  };
}

interface EvCarrierTruck3DProps {
  shipment: ActiveShipment3D | null;
  night: boolean;
  tourStage?: number; // 0 = inactive, 1..10
  tourPaused?: boolean;
  tourTrackRef?: React.MutableRefObject<FactoryTourTrackState>;
  onTourStageComplete?: (stage: number) => void;
  onShipmentAnimFinished?: (phase: 'arrived' | 'unloaded') => void;
  onTruckPosition?: (x: number, y: number, z: number) => void;
}

function variantFor(model: string): ProceduralCarVariant {
  const s = (model || '').toUpperCase();
  if (s.includes('X1')) return 'suv';
  if (s.includes('R1')) return 'coupe';
  if (s.includes('M1')) return 'mpv';
  if (s.includes('T1')) return 'pickup';
  return 'sedan';
}

// === FLAGSHIP GRAPHITE / TITANIUM / ELECTRIC-BLUE CAR CARRIER MATERIALS ===
const _cabGraphite = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.78, roughness: 0.24 });
const _cabTitanium = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.86, roughness: 0.20 });
const _trailerDeck = new THREE.MeshStandardMaterial({ color: '#263142', metalness: 0.68, roughness: 0.32 });
const _trussSteel = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.76, roughness: 0.28 });
const _chockYellow = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45, metalness: 0.15 });
const _tireMat = new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.86 });
const _rimMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.16 });
const _cyanLed = new THREE.MeshStandardMaterial({ color: '#38E8FF', emissive: '#00D4FF', emissiveIntensity: 2.2, toneMapped: false });
const _amberLed = new THREE.MeshBasicMaterial({ color: '#FBBF24', toneMapped: false });
const _redTail = new THREE.MeshBasicMaterial({ color: '#EF4444', toneMapped: false });
const _glassWind = new THREE.MeshPhysicalMaterial({ color: '#0C1E38', metalness: 0.42, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.72 });

const DEMO_CARGO_FLEET: Array<{ id: string; modelName: string; colorHex: string }> = [
  { id: 'demo-ev-1', modelName: 'AT S1', colorHex: '#00C8FF' },
  { id: 'demo-ev-2', modelName: 'AT X1', colorHex: '#F8FAFC' },
  { id: 'demo-ev-3', modelName: 'AT R1', colorHex: '#DC2626' },
  { id: 'demo-ev-4', modelName: 'AT M1', colorHex: '#CBD5E1' }
];

const FACTORY_DOCK_X = 64;   // Inside Factory West Export Loading Bay (world X = 64, Z = 46.4)
const SHOWROOM_BAY_X = -38;  // HQ Showroom East Receiving Apron (world X = -38, Z = 46.4)
const TRUCK_Z = CONNECTOR_ROAD_Z - 3.6; // 46.4 (clean Westbound lane on Straight Connector Avenue!)

// Exact deck slot local Z positions & heights (ZERO overlap: lower top 2.00m < upper bottom 2.68m!)
const DECK_SLOTS: Array<{ y: number; z: number; upper: boolean }> = [
  { y: 0.90, z: 1.9, upper: false },  // Slot 0: Lower Front
  { y: 0.90, z: -4.7, upper: false }, // Slot 1: Lower Rear
  { y: 2.88, z: 1.9, upper: true },   // Slot 2: Upper Front
  { y: 2.88, z: -4.7, upper: true }   // Slot 3: Upper Rear
];

/** Animated Rotating Semi-Truck Wheel Pair */
const SemiAxle: React.FC<{ z: number; wheelSpinRef: React.MutableRefObject<number> }> = ({ z, wheelSpinRef }) => {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (leftRef.current) leftRef.current.rotation.x = wheelSpinRef.current;
    if (rightRef.current) rightRef.current.rotation.x = wheelSpinRef.current;
  });
  return (
    <group position={[0, 0.52, z]}>
      {[-1.34, 1.34].map((x, idx) => (
        <group key={x} ref={idx === 0 ? leftRef : rightRef} position={[x, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={_tireMat} castShadow>
            <cylinderGeometry args={[0.52, 0.52, 0.38, 16]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={_rimMat}>
            <cylinderGeometry args={[0.30, 0.30, 0.40, 10]} />
          </mesh>
          {/* Spoke hub bar so rotation is visibly crisp! */}
          <mesh position={[idx === 0 ? -0.21 : 0.21, 0, 0]} material={_cabGraphite}>
            <boxGeometry args={[0.02, 0.48, 0.08]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Uniformed Logistics Dispatcher / Showroom Receiver Inspecting Cargo */
const DockCoordinator: React.FC<{ pos: [number, number, number]; rotY: number; visible: boolean }> = ({ pos, rotY, visible }) => {
  const armRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!armRef.current || !visible || document.hidden) return;
    armRef.current.rotation.x = -0.85 + Math.sin(clock.elapsedTime * 3.2) * 0.16;
  });
  if (!visible) return null;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[-0.09, 0.42, 0]}>
        <capsuleGeometry args={[0.068, 0.52, 5, 8]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0.09, 0.42, 0]}>
        <capsuleGeometry args={[0.068, 0.52, 5, 8]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <cylinderGeometry args={[0.21, 0.17, 0.54, 10]} />
        <meshStandardMaterial color="#0284C7" />
      </mesh>
      <mesh ref={armRef} position={[0.25, 1.15, 0.08]}>
        <capsuleGeometry args={[0.055, 0.38, 4, 6]} />
        <meshStandardMaterial color="#0284C7" />
      </mesh>
      <mesh position={[0, 1.48, 0]}>
        <sphereGeometry args={[0.145, 10, 10]} />
        <meshStandardMaterial color="#F1C59F" />
      </mesh>
      <mesh position={[0, 1.56, 0]}>
        <sphereGeometry args={[0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#FACC15" />
      </mesh>
    </group>
  );
};

/**
 * Flagship NGUYỄN ANH TUẤN MOTORS Multi-Deck Electric Auto-Carrier Semi-Truck!
 * - Drives smoothly along Straight Horizontal Connector Avenue (Z = 46.4)
 * - Rotating wheels, animated hinged hydraulic rear loading ramp, animated car drive-on/drive-off!
 * - Seamlessly powers BOTH Real SQLite Shipments AND Interactive 10-Stage Factory Tour (Stages 9 & 10)!
 */
export const EvCarrierTruck3D: React.FC<EvCarrierTruck3DProps> = ({
  shipment,
  night,
  tourStage = 0,
  tourPaused = false,
  tourTrackRef,
  onTourStageComplete,
  onShipmentAnimFinished,
  onTruckPosition
}) => {
  const truckRef = useRef<THREE.Group>(null);
  const rampPivotRef = useRef<THREE.Group>(null);
  const wheelSpinRef = useRef(0);
  const carGroupRefs = useRef<Array<THREE.Group | null>>([]);

  const liveProgressRef = useRef(0);
  const tourStageClockRef = useRef(0);
  const lastTourStageRef = useRef(0);
  const completedSignaledRef = useRef(0);
  const prevXRef = useRef(FACTORY_DOCK_X);
  const arrivedNotifiedRef = useRef('');

  const cargoFleet = useMemo(() => {
    if (shipment && shipment.units.length > 0) {
      return shipment.units.slice(0, 4);
    }
    return DEMO_CARGO_FLEET;
  }, [shipment]);

  useFrame((_, rawDelta) => {
    if (!truckRef.current || document.hidden) return;
    const dt = tourPaused ? 0 : Math.min(rawDelta, 0.05);

    // Track stage transitions cleanly
    if (lastTourStageRef.current !== tourStage) {
      lastTourStageRef.current = tourStage;
      tourStageClockRef.current = 0;
      completedSignaledRef.current = 0;
    }
    tourStageClockRef.current += dt;
    const stT = tourStageClockRef.current;

    let targetX = FACTORY_DOCK_X;
    let rampOpen = 0; // 0 = vertical stowed, 1 = lowered flush to road!
    let loadProg = 1; // 0..1 across all 4 cars driving ONTO trailer
    let transitProg = 0;
    let unloadProg = 0; // 0..1 across all 4 cars driving OFF trailer onto Showroom Apron
    let subPhase = 'idle';

    // =========================================================================
    // MODE A: INTERACTIVE 10-STAGE FACTORY TOUR (STAGES 9 & 10!)
    // =========================================================================
    if (tourStage === 9) {
      // Stage 9: Truck pulls into dock -> lowers hydraulic ramp -> 4 EVs climb ramp -> ramp closes!
      if (stT < 2.2) {
        const u = stT / 2.2;
        targetX = THREE.MathUtils.lerp(FACTORY_DOCK_X + 12, FACTORY_DOCK_X, u);
        rampOpen = 0;
        loadProg = 0;
        subPhase = 'docking';
      } else if (stT < 3.6) {
        targetX = FACTORY_DOCK_X;
        rampOpen = (stT - 2.2) / 1.4;
        loadProg = 0;
        subPhase = 'lowering_ramp';
      } else if (stT < 11.2) {
        targetX = FACTORY_DOCK_X;
        rampOpen = 1;
        loadProg = (stT - 3.6) / 7.6; // 4 cars smoothly climb ramp one after another!
        subPhase = 'loading_cars';
      } else if (stT < 12.8) {
        targetX = FACTORY_DOCK_X;
        rampOpen = 1 - (stT - 11.2) / 1.6;
        loadProg = 1;
        subPhase = 'raising_ramp';
      } else {
        targetX = FACTORY_DOCK_X;
        rampOpen = 0;
        loadProg = 1;
        subPhase = 'ready_to_depart';
      }
    } else if (tourStage === 10) {
      // Stage 10: Truck drives West along Connector Avenue -> arrives HQ Showroom -> lowers ramp -> unloads EVs -> Showroom finale!
      const driveDur = 12.5;
      const rampDur = 1.4;
      const unloadDur = 6.2;

      if (stT < driveDur) {
        const u = stT / driveDur;
        // Smooth ease-in / ease-out departure & braking at HQ Showroom!
        const eased = u < 0.12 ? (u * u) / 0.12 : u > 0.88 ? 1 - ((1 - u) * (1 - u)) / 0.12 : u;
        transitProg = eased;
        targetX = THREE.MathUtils.lerp(FACTORY_DOCK_X, SHOWROOM_BAY_X, eased);
        rampOpen = 0;
        loadProg = 1;
        unloadProg = 0;
        subPhase =
          u < 0.2
            ? 'transit_aerial'
            : u < 0.42
            ? 'transit_rear'
            : u < 0.64
            ? 'transit_side'
            : u < 0.82
            ? 'transit_low'
            : 'transit_front';
      } else if (stT < driveDur + rampDur) {
        transitProg = 1;
        targetX = SHOWROOM_BAY_X;
        rampOpen = (stT - driveDur) / rampDur;
        loadProg = 1;
        unloadProg = 0;
        subPhase = 'showroom_ramp_down';
      } else if (stT < driveDur + rampDur + unloadDur) {
        transitProg = 1;
        targetX = SHOWROOM_BAY_X;
        rampOpen = 1;
        loadProg = 1;
        unloadProg = (stT - driveDur - rampDur) / unloadDur;
        subPhase = 'showroom_unloading';
      } else {
        transitProg = 1;
        targetX = SHOWROOM_BAY_X;
        rampOpen = Math.max(0, 1 - (stT - (driveDur + rampDur + unloadDur)) / 1.4);
        loadProg = 1;
        unloadProg = 1;
        subPhase = 'showroom_finale';
        if (completedSignaledRef.current !== 10 && stT > driveDur + rampDur + unloadDur + 1.5) {
          completedSignaledRef.current = 10;
          onTourStageComplete?.(10);
        }
      }
    }

    // =========================================================================
    // MODE B: NORMAL REAL SQLITE SHIPMENT OPERATION (FROM FACTORY MODAL)
    // =========================================================================
    else {
      const status = shipment?.status ?? 'idle';
      if (status === 'loading') {
        liveProgressRef.current = 0;
        targetX = FACTORY_DOCK_X;
        rampOpen = 1;
        loadProg = 1;
        subPhase = 'loading';
      } else if (status === 'in_transit') {
        liveProgressRef.current = Math.min(1, liveProgressRef.current + dt * 0.1);
        targetX = THREE.MathUtils.lerp(FACTORY_DOCK_X, SHOWROOM_BAY_X, liveProgressRef.current);
        rampOpen = 0;
        loadProg = 1;
        transitProg = liveProgressRef.current;
        subPhase = 'in_transit';
        if (liveProgressRef.current >= 1 && shipment && arrivedNotifiedRef.current !== shipment.id) {
          arrivedNotifiedRef.current = shipment.id;
          onShipmentAnimFinished?.('arrived');
        }
      } else if (status === 'interrupted') {
        targetX = THREE.MathUtils.lerp(FACTORY_DOCK_X, SHOWROOM_BAY_X, liveProgressRef.current);
        rampOpen = 0;
        loadProg = 1;
        subPhase = 'interrupted';
      } else if (status === 'unloading') {
        liveProgressRef.current = 1;
        targetX = SHOWROOM_BAY_X;
        rampOpen = 1;
        loadProg = 1;
        unloadProg = 0.65;
        subPhase = 'unloading';
      } else if (status === 'delivered') {
        liveProgressRef.current = 1;
        targetX = SHOWROOM_BAY_X;
        rampOpen = 0;
        loadProg = 1;
        unloadProg = 1;
        subPhase = 'delivered';
      } else {
        liveProgressRef.current = 0;
        targetX = FACTORY_DOCK_X;
        rampOpen = 0;
        loadProg = shipment ? 1 : 0.75; // Keep showcase carrier looking ready with vehicles at dock
        subPhase = 'idle';
      }
    }

    // Apply truck position & realistic angular wheel rotation synced strictly to actual distance!
    const dx = targetX - prevXRef.current;
    prevXRef.current = targetX;
    wheelSpinRef.current -= dx / 0.52; // radius = 0.52m, moving -X = forward!
    truckRef.current.position.set(targetX, 0.06, TRUCK_Z);

    // Animate hinged hydraulic rear ramp (0 = upright 1.46 rad; 1 = lowered flush 0.21 rad)
    if (rampPivotRef.current) {
      rampPivotRef.current.rotation.x = THREE.MathUtils.lerp(1.46, 0.21, rampOpen);
    }

    // Animate each of the 4 EVs climbing UP the rear ramp onto its exact slot (Stage 9)
    // or rolling DOWN the rear ramp onto the Showroom apron (Stage 10)!
    const count = cargoFleet.length;
    for (let i = 0; i < 4; i++) {
      const cg = carGroupRefs.current[i];
      if (!cg) continue;
      if (i >= count && tourStage < 9) {
        cg.visible = false;
        continue;
      }
      const slot = DECK_SLOTS[i];
      cg.visible = true;

      if (tourStage === 9) {
        // Sequential drive-on: car 0..3 each takes 1/4 of loadProg!
        const startU = i * 0.25;
        const localU = Math.max(0, Math.min(1, (loadProg - startU) / 0.25));
        if (localU <= 0.001) {
          // Waiting cleanly in Factory Staging Lane behind ramp!
          cg.position.set(0, 0.04, -15.5 - i * 5.2);
          cg.rotation.set(0, 0, 0);
        } else if (localU < 0.45) {
          // Driving smoothly UP the inclined hydraulic ramp (z: -14.8 -> -8.8, y: 0.04 -> 0.90)
          const rU = localU / 0.45;
          cg.position.set(0, THREE.MathUtils.lerp(0.04, 0.90, rU), THREE.MathUtils.lerp(-14.8, -8.8, rU));
          cg.rotation.set(-0.21, 0, 0);
        } else {
          // Gliding forward into exact lower or upper deck parking chocks!
          const dU = (localU - 0.45) / 0.55;
          cg.position.set(0, THREE.MathUtils.lerp(0.90, slot.y, dU), THREE.MathUtils.lerp(-8.8, slot.z, dU));
          cg.rotation.set(slot.upper && dU < 0.65 ? -0.18 : 0, 0, 0);
        }
      } else if (unloadProg > 0.001) {
        // Sequential drive-off onto HQ Showroom Receiving Apron (reversing gently down ramp & lining up cleanly!)
        const startU = i * 0.24;
        const localU = Math.max(0, Math.min(1, (unloadProg - startU) / 0.26));
        if (localU <= 0.001) {
          cg.position.set(0, slot.y, slot.z);
          cg.rotation.set(0, 0, 0);
        } else if (localU < 0.45) {
          const dU = localU / 0.45;
          cg.position.set(0, THREE.MathUtils.lerp(slot.y, 0.90, dU), THREE.MathUtils.lerp(slot.z, -8.8, dU));
          cg.rotation.set(slot.upper ? 0.16 : 0, 0, 0);
        } else if (localU < 0.78) {
          const rU = (localU - 0.45) / 0.33;
          cg.position.set(0, THREE.MathUtils.lerp(0.90, 0.04, rU), THREE.MathUtils.lerp(-8.8, -14.6, rU));
          cg.rotation.set(-0.21, 0, 0);
        } else {
          // Parked neatly side-by-side on HQ Showroom East Apron ready for display!
          const pU = (localU - 0.78) / 0.22;
          const targetLatX = (i - 1.5) * 3.1;
          const targetParkZ = -17.8;
          cg.position.set(
            THREE.MathUtils.lerp(0, targetLatX, pU),
            0.04,
            THREE.MathUtils.lerp(-14.6, targetParkZ, pU)
          );
          cg.rotation.set(0, THREE.MathUtils.lerp(0, Math.PI / 2, pU), 0);
        }
      } else {
        // Firmly parked & locked inside trailer decks
        cg.position.set(0, slot.y, slot.z);
        cg.rotation.set(0, 0, 0);
      }
    }

    onTruckPosition?.(targetX, 2.5, TRUCK_Z);

    // Publish 60 FPS live tracking state to CameraRig
    if (tourTrackRef) {
      const tr = tourTrackRef.current;
      tr.truckPos.set(targetX, 0.06, TRUCK_Z);
      tr.truckRotY = -Math.PI / 2;
      tr.rampOpen = rampOpen;
      tr.loadingProgress = loadProg;
      tr.transitProgress = transitProg;
      tr.unloadProgress = unloadProg;
      tr.subPhase = subPhase;
    }
  });

  const displayCars = tourStage >= 9 ? DEMO_CARGO_FLEET : cargoFleet;
  const showCoordinator = tourStage === 9 || tourStage === 10 || shipment?.status === 'loading' || shipment?.status === 'unloading';

  return (
    <group
      ref={truckRef}
      position={[FACTORY_DOCK_X, 0.06, TRUCK_Z]}
      rotation={[0, -Math.PI / 2, 0]}
      name="at-flagship-double-deck-ev-carrier-truck"
    >
      {/* ================================================================= */}
      {/* 1. AERODYNAMIC ELECTRIC SEMI TRACTOR CAB (GRAPHITE + TITANIUM)    */}
      {/* ================================================================= */}
      <group position={[0, 0, 7.6]}>
        {/* Lower Chassis & Bumper Skirt */}
        <mesh position={[0, 0.72, 0.2]} material={_cabGraphite} castShadow>
          <boxGeometry args={[2.76, 0.72, 3.8]} />
        </mesh>
        {/* Sculpted Upper Cab Body */}
        <mesh position={[0, 2.02, -0.05]} material={_cabGraphite} castShadow>
          <boxGeometry args={[2.68, 2.05, 3.15]} />
        </mesh>
        {/* Brushed Titanium Silver Aero Side Fairings & Roof Wind Deflector */}
        <mesh position={[0, 3.22, -0.35]} rotation={[0.24, 0, 0]} material={_cabTitanium} castShadow>
          <boxGeometry args={[2.56, 0.56, 2.65]} />
        </mesh>
        {[-1.36, 1.36].map((sx) => (
          <mesh key={sx} position={[sx, 1.45, -0.15]} material={_cabTitanium}>
            <boxGeometry args={[0.08, 1.15, 2.8]} />
          </mesh>
        ))}
        {/* Sloped Panoramic Windshield & Side Windows */}
        <mesh position={[0, 2.28, 1.56]} rotation={[-0.18, 0, 0]} material={_glassWind}>
          <boxGeometry args={[2.42, 1.12, 0.12]} />
        </mesh>
        {/* Side Rearview Aero Mirrors */}
        {[-1.56, 1.56].map((mx) => (
          <mesh key={mx} position={[mx, 2.22, 1.15]} material={_cabTitanium}>
            <boxGeometry args={[0.18, 0.62, 0.14]} />
          </mesh>
        ))}
        {/* Exclusive 3D Metallic AT Emblem on Front Grille + Electric Cyan LED DRL Bar */}
        <ATLogo3D position={[0, 1.28, 2.15]} scale={0.28} night={night} />
        <mesh position={[0, 0.92, 2.12]} material={_cyanLed}>
          <boxGeometry args={[2.46, 0.12, 0.08]} />
        </mesh>
        {/* Dual High-Intensity LED Headlights & Amber Roof Clearance Lamps */}
        {[-0.98, 0.98].map((hx) => (
          <mesh key={hx} position={[hx, 0.68, 2.12]}>
            <boxGeometry args={[0.48, 0.24, 0.08]} />
            <meshBasicMaterial color={night || tourStage >= 9 ? '#FFFBEB' : '#E2E8F0'} toneMapped={false} />
          </mesh>
        ))}
        {[-0.8, 0, 0.8].map((ax) => (
          <mesh key={ax} position={[ax, 3.18, 1.12]} material={_amberLed}>
            <boxGeometry args={[0.22, 0.09, 0.08]} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 2. MULTI-DECK HYDRAULIC AUTO-CARRIER TRAILER (CARRIES 4 EVs!)     */}
      {/* ================================================================= */}
      {/* Heavy Lower Steel Deck (y top = 0.88m) */}
      <mesh position={[0, 0.74, -1.6]} material={_trailerDeck} castShadow receiveShadow>
        <boxGeometry args={[2.86, 0.28, 14.6]} />
      </mesh>
      {/* Cantilevered Upper Steel Deck (y bottom = 2.68m, top = 2.86m -> 0.68m clear above lower cars!) */}
      <mesh position={[0, 2.77, -1.5]} material={_trailerDeck} castShadow receiveShadow>
        <boxGeometry args={[2.82, 0.18, 14.2]} />
      </mesh>
      {/* Structural Diagonal Truss Pillars & Side Safety Rails */}
      {[-1.38, 1.38].map((px) => (
        <React.Fragment key={px}>
          {[-8.4, -4.4, -0.4, 3.6, 5.4].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, 1.82, pz]} material={_trussSteel} castShadow>
              <boxGeometry args={[0.16, 2.1, 0.18]} />
            </mesh>
          ))}
          {/* Upper & Lower Longitudinal Side Guardrails */}
          <mesh position={[px, 3.22, -1.5]} material={_cabTitanium}>
            <boxGeometry args={[0.1, 0.18, 14.2]} />
          </mesh>
          {/* Sleek Electric-Blue LED Accent Ribbon Along Entire Trailer Flank */}
          <mesh position={[px * 1.03, 0.74, -1.6]} material={_cyanLed}>
            <boxGeometry args={[0.06, 0.1, 14.2]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Yellow Wheel-Lock Chock Strips on Both Decks */}
      {DECK_SLOTS.map((sl, idx) => (
        <mesh key={idx} position={[0, sl.y - 0.01, sl.z + 1.4]} material={_chockYellow}>
          <boxGeometry args={[2.3, 0.08, 0.22]} />
        </mesh>
      ))}
      {/* Branded Corporate Flank Signboards (BOTH SIDES — crisp & legible during side camera tracking!) */}
      {([1.46, -1.46] as const).map((sx) => (
        <group key={sx} position={[sx, 2.88, -1.5]} rotation={[0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <mesh material={_cabGraphite}>
            <boxGeometry args={[12.8, 0.88, 0.08]} />
          </mesh>
          <ATLogo3D position={[-5.4, 0, 0.14]} scale={0.18} night={night} />
          <Text position={[0.45, 0.02, 0.09]} fontSize={0.54} color="#38E8FF" anchorX="center" anchorY="middle" fontWeight="bold">
            NGUYỄN ANH TUẤN MOTORS · EV LOGISTICS
          </Text>
        </group>
      ))}
      {/* Rear LED Brake / Tail Light Bar */}
      {[-1.05, 1.05].map((rx) => (
        <mesh key={rx} position={[rx, 0.72, -8.94]} material={_redTail}>
          <boxGeometry args={[0.52, 0.18, 0.08]} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 3. SIX ROTATING SEMI-TRUCK AXLES (12 HEAVY WHEELS!)               */}
      {/* ================================================================= */}
      <SemiAxle z={8.8} wheelSpinRef={wheelSpinRef} />
      <SemiAxle z={6.4} wheelSpinRef={wheelSpinRef} />
      <SemiAxle z={5.1} wheelSpinRef={wheelSpinRef} />
      <SemiAxle z={-5.8} wheelSpinRef={wheelSpinRef} />
      <SemiAxle z={-7.1} wheelSpinRef={wheelSpinRef} />
      <SemiAxle z={-8.3} wheelSpinRef={wheelSpinRef} />

      {/* ================================================================= */}
      {/* 4. ANIMATED HINGED HYDRAULIC REAR LOADING RAMP                    */}
      {/* ================================================================= */}
      <group ref={rampPivotRef} position={[0, 0.86, -8.85]} rotation={[1.46, 0, 0]}>
        <mesh position={[0, -0.06, -2.15]} material={_trailerDeck} castShadow>
          <boxGeometry args={[2.68, 0.14, 4.3]} />
        </mesh>
        {[-1.28, 1.28].map((rx) => (
          <mesh key={rx} position={[rx, 0.06, -2.15]} material={_chockYellow}>
            <boxGeometry args={[0.12, 0.16, 4.3]} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 5. ANIMATED EV CARGO CARS (DRIVE UP RAMP, LOCK ON DECKS, UNLOAD!) */}
      {/* ================================================================= */}
      {[0, 1, 2, 3].map((idx) => {
        const unit = displayCars[idx] || DEMO_CARGO_FLEET[idx];
        return (
          <group
            key={`cargo-${idx}`}
            ref={(el) => {
              carGroupRefs.current[idx] = el;
            }}
            position={[0, DECK_SLOTS[idx].y, DECK_SLOTS[idx].z]}
          >
            <CarModel3D
              color={unit.colorHex}
              variant={variantFor(unit.modelName)}
              scale={0.78}
              headlightsOn={night || tourStage >= 9}
              showInterior={true}
            />
          </group>
        );
      })}

      {/* Uniformed Logistics Dispatcher / Showroom Receiver Inspecting Ramp & Wheel Chocks */}
      <DockCoordinator pos={[2.45, 0, -9.8]} rotY={-Math.PI / 2} visible={showCoordinator} />
      <DockCoordinator pos={[-2.45, 0, -11.5]} rotY={Math.PI / 2} visible={showCoordinator} />
    </group>
  );
};
