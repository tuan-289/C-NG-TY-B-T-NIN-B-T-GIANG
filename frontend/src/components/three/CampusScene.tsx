import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, ContactShadows, Environment, Lightformer, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Car, Employee, GarageServiceOrder, Room, VipBirthdayEffectLevel, VipBirthdayPhase, VipJourneyRecord, VipJourneyStage } from '../../types';
import { CONNECTOR_ROAD_Z, QUALITY_CONFIG, QualityLevel, TimeMode } from './campusLayout';
import { HeadquartersCampus3D } from './HeadquartersCampus3D';
import { GigafactoryCampus3D, LiveFactoryUnit } from './GigafactoryCampus3D';
import { EvCarrierTruck3D, ActiveShipment3D, FactoryTourTrackState } from './EvCarrierTruck3D';
import { SurroundingCity3D } from './SurroundingCity3D';
import { CampusGroundsOverhaul } from './CampusGroundsOverhaul';
import { CampusLandscapeEnhancements } from './CampusLandscapeEnhancements';
import { ShanghaiMegacity3D } from './ShanghaiMegacity3D';
import { CityLightingAndTraffic3D } from './CityLightingAndTraffic3D';
import { NorthUrbanDistrict3D } from './NorthUrbanDistrict3D';
import { CampusPerimeterFences3D } from './CampusPerimeterFences3D';
import {
  EvStationLiveSnapshot,
  EvStationStatus,
  UrbanEvChargingNetwork3D
} from './UrbanEvChargingNetwork3D';
import { CityPedestrians3D } from './CityPedestrians3D';
import { CampusPeople } from './CampusPeople';
import { SkyDome3D } from './SkyDome3D';
import { getAsphaltTexture } from './proceduralTextures';
import { CampusCarInfo } from './CampusCars';
import { EmployeeNavState, MeetingPhase } from './EmployeeNavigation';
import { VipDeliveryStage3D } from './VipDeliveryStage3D';
import { VipCustomerJourney3D, VipComedyPhase, VipLiveTrackState } from './VipCustomerJourney3D';
import { VipSpeakerId } from '../../utils/VipAudioEngine';

interface CampusSceneProps {
  rooms: Room[];
  employees: Employee[];
  cars: Car[];
  garageOrders: GarageServiceOrder[];
  activeFloor: number | null;
  facadeVisible: boolean;
  selectedRoom: Room | null;
  selectedEmployee: Employee | null;
  selectedCarId?: string;
  showLabels: boolean;
  timeMode: TimeMode;
  quality: QualityLevel;
  meetingPhase: MeetingPhase;
  speakingEmployeeId?: string | null;
  chairmanSpeaking?: boolean;
  warehouseUnits?: LiveFactoryUnit[];
  activeShipment?: ActiveShipment3D | null;
  factoryTourStage?: number;
  factoryTourPaused?: boolean;
  factoryTourTrackRef?: React.MutableRefObject<FactoryTourTrackState>;
  onFactoryTourStageComplete?: (stage: number) => void;
  onShipmentAnimFinished?: (phase: 'arrived' | 'unloaded') => void;
  vipJourney?: VipJourneyRecord | null;
  vipSalesEmployee?: Employee | null;
  vipFireworksActive?: boolean;
  vipSpeakingSpeaker?: VipSpeakerId | null;
  vipBirthdayPhase?: VipBirthdayPhase;
  vipBirthdayPhaseElapsed?: number;
  vipBirthdayEffectLevel?: VipBirthdayEffectLevel;
  vipComedyMode?: boolean;
  vipComedyReplayActive?: boolean;
  vipComedyReplayNonce?: number;
  vipComedySkipped?: boolean;
  vipTrackRef?: React.MutableRefObject<VipLiveTrackState>;
  onVipAutoAdvance?: (nextStage: VipJourneyStage) => void;
  onVipDriveAwayCompleted?: () => void;
  onVipTourCarFocus?: (modelCode: string) => void;
  onVipComedyPhaseChange?: (phase: VipComedyPhase) => void;
  onSelectRoom: (room: Room) => void;
  onSelectEmployee: (employee: Employee) => void;
  onSelectCar: (car: CampusCarInfo) => void;
  onOpenGarage: (orderId?: string) => void;
  onNavStateChange?: (empId: string, state: EmployeeNavState) => void;
  selectedEvStationId?: string | null;
  evStationOverrides?: Record<string, EvStationStatus>;
  evDispatchNonces?: Record<string, number>;
  onSelectEvStation?: (snap: EvStationLiveSnapshot) => void;
}

/**
 * Instanced greenbelt forest framing BOTH separate corporate territories
 * without blocking any primary architectural sightline (only 2 draw calls!).
 */
const MasterplanForest: React.FC<{ night: boolean }> = ({ night }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const positions = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    // West flank greenbelt buffer framing HQ cleanly (East flank now developed into urban blocks!)
    for (let z = -60; z <= 82; z += 22) {
      pts.push([-176, 0, z], [-200, 0, z + 10]);
    }
    // Far South roadside buffer (leaving BOTH HQ Gate X[-112..-60] & Factory Gate X[106..166] 100% clear!)
    for (let x = -180; x <= 260; x += 26) {
      if (x > -118 && x < -54) continue;
      if (x > 102 && x < 170) continue;
      pts.push([x, 0, 128]);
    }
    return pts;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      const s = 0.95 + (i % 5) * 0.16;
      dummy.position.set(x, y + 1.5 * s, z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 4.1 * s, z);
      dummy.scale.set(s * 1.25, s * 1.08, s * 1.25);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group name="masterplan-greenbelt-forest">
      <instancedMesh ref={trunkRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.18, 0.3, 3.0, 6]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, positions.length]}>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshStandardMaterial color={night ? '#123A25' : '#1E6B3E'} roughness={0.86} />
      </instancedMesh>
    </group>
  );
};

/**
 * Instanced architectural streetlamps along the HQ–Factory connector parkway & main boulevard.
 */
const ParkwayStreetLamps: React.FC<{ night: boolean }> = ({ night }) => {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  const positions = useMemo<Array<[number, number, number]>>(() => {
    const arr: Array<[number, number, number]> = [];
    // Main foreground boulevard (Z = +96)
    for (let x = -220; x <= 280; x += 28) {
      arr.push([x, 0, 86], [x, 0, 108]);
    }
    // Straight Horizontal Connector Avenue (Z = +50) dual-side modern LED lamps (ZERO diagonal lamps!)
    for (let x = -38; x <= 38; x += 19) {
      arr.push([x, 0, CONNECTOR_ROAD_Z - 9.4], [x, 0, CONNECTOR_ROAD_Z + 9.4]);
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
    <group name="parkway-street-lamps">
      <instancedMesh ref={poleRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.08, 0.14, 6.0, 6]} />
        <meshStandardMaterial color="#1E293B" metalness={0.82} roughness={0.26} />
      </instancedMesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[0.34, 8, 8]} />
        <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={night ? 3.2 : 0.3} />
      </instancedMesh>
    </group>
  );
};

/**
 * Restrained low-contrast distant skyline backdrop far outside the corporate perimeter
 * for realistic atmospheric horizon depth without stealing focus from HQ!
 */
const DistantHorizonSkyline: React.FC<{ night: boolean }> = ({ night }) => {
  const towers = useMemo(
    () => [
      [-260, -240, 28, 72, 24], [-215, -260, 32, 88, 24], [-160, -265, 28, 66, 22],
      [-110, -270, 34, 78, 26], [-50, -268, 28, 62, 22], [10, -265, 32, 74, 24],
      [70, -272, 28, 68, 22], [140, -268, 30, 56, 24], [210, -260, 32, 64, 24],
      [275, -245, 28, 52, 24], [320, -140, 26, 48, 24], [-290, -80, 26, 54, 24]
    ],
    []
  );
  return (
    <group name="distant-horizon-skyline">
      {towers.map(([x, z, w, h, d], i) => (
        <mesh key={i} position={[x, h / 2, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={night ? '#13223A' : '#94A3B8'}
            emissive={night ? '#1B3458' : '#000000'}
            emissiveIntensity={night ? 0.35 : 0}
            roughness={0.55}
            metalness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
};

export const CampusScene: React.FC<CampusSceneProps> = React.memo(({
  rooms,
  employees,
  activeFloor,
  facadeVisible,
  selectedRoom,
  selectedEmployee,
  showLabels,
  timeMode,
  quality,
  meetingPhase,
  speakingEmployeeId,
  chairmanSpeaking,
  warehouseUnits = [],
  activeShipment = null,
  factoryTourStage = 0,
  factoryTourPaused = false,
  factoryTourTrackRef,
  onFactoryTourStageComplete,
  onShipmentAnimFinished,
  vipJourney = null,
  vipSalesEmployee = null,
  vipFireworksActive = false,
  vipSpeakingSpeaker = null,
  vipBirthdayPhase = 'inactive',
  vipBirthdayPhaseElapsed = 0,
  vipBirthdayEffectLevel = 'high',
  vipComedyMode = false,
  vipComedyReplayActive = false,
  vipComedyReplayNonce = 0,
  vipComedySkipped = false,
  vipTrackRef,
  onVipAutoAdvance,
  onVipDriveAwayCompleted,
  onVipTourCarFocus,
  onVipComedyPhaseChange,
  onSelectRoom,
  onSelectEmployee,
  onOpenGarage,
  onNavStateChange,
  selectedEvStationId = null,
  evStationOverrides = {},
  evDispatchNonces = {},
  onSelectEvStation
}) => {
  const night = timeMode === 'night';
  const sunset = timeMode === 'sunset';
  const qCfg = QUALITY_CONFIG[quality];
  const shadowSize = qCfg.shadowSize;
  const asphaltTex = useMemo(() => getAsphaltTexture(24, 2), []);

  const [vipDoorOpen, setVipDoorOpen] = useState(false);
  const [vipCupHeld, setVipCupHeld] = useState(false);

  const vipStage: VipJourneyStage = vipJourney?.stage || 'idle';
  const vipBirthdayActive = vipBirthdayPhase !== 'inactive';
  const vipActive = Boolean((vipJourney && vipStage !== 'idle' && vipStage !== 'completed') || vipComedyReplayActive || vipBirthdayActive);
  const vipGateOpen = vipStage === 'arriving' || vipStage === 'driving_away' || vipComedyReplayActive;
  const vipStageVisible =
    vipStage === 'preparing_delivery' ||
    vipStage === 'ceremony_fireworks' ||
    vipStage === 'receiving_car' ||
    vipStage === 'driving_away' ||
    vipStage === 'completed' ||
    vipComedyReplayActive ||
    vipBirthdayActive;

  // Hide static clones of active VIP Sales Consultant + Chairman/Vice Chairman/MU Speaker/Cake Staff during outdoor ceremony so ZERO duplicates exist!
  const vipHiddenEmployeeIds = useMemo(() => {
    if (!vipActive) return [];
    const ids: string[] = [];
    if (vipJourney?.salesEmployeeId) ids.push(vipJourney.salesEmployeeId);
    if (
      vipStage === 'preparing_delivery' ||
      vipStage === 'ceremony_fireworks' ||
      vipStage === 'receiving_car' ||
      vipStage === 'driving_away' ||
      vipBirthdayActive
    ) {
      ids.push('emp-chairman', 'emp-vice-chairman', 'emp-11', 'emp-35');
    }
    return ids;
  }, [vipActive, vipJourney?.salesEmployeeId, vipStage, vipBirthdayActive]);

  return (
    <>
      <SkyDome3D timeMode={timeMode} />

      {timeMode === 'day' && quality !== 'performance' && (
        <>
          <Cloud position={[-85, 92, -165]} scale={9.5} segments={quality === 'ultra' ? 14 : 6} opacity={0.44} speed={0.04} color="#FFFFFF" />
          <Cloud position={[95, 86, -185]} scale={8.5} segments={quality === 'ultra' ? 14 : 6} opacity={0.40} speed={0.03} color="#F1F5F9" />
          {quality === 'ultra' && (
            <Cloud position={[0, 104, -220]} scale={11.0} segments={14} opacity={0.34} speed={0.03} color="#E2E8F0" />
          )}
        </>
      )}
      {timeMode === 'sunset' && quality !== 'performance' && (
        <Cloud position={[-65, 76, -175]} scale={9.0} segments={quality === 'ultra' ? 14 : 6} opacity={0.38} speed={0.03} color="#FCD34D" />
      )}
      {timeMode === 'night' && (
        <Stars
          radius={720}
          depth={120}
          count={quality === 'performance' ? 900 : quality === 'balanced' ? 1800 : 2800}
          factor={3.6}
          saturation={0.25}
          fade
          speed={0.16}
        />
      )}

      {/* Atmospheric depth haze revealing full Shanghai Pudong megacity skyline! */}
      <fog attach="fog" args={[night ? '#0E203C' : sunset ? '#D8A27A' : '#C6E2F5', 640, 1950]} />

      {/* NaturalHDR Environment for crisp metallic silver, titanium & low-iron glass reflections */}
      <Environment
        resolution={quality === 'performance' ? 64 : quality === 'balanced' ? 128 : 256}
        frames={1}
        environmentIntensity={night ? 0.92 : sunset ? 0.88 : 1.02}
      >
        <Lightformer form="rect" intensity={night ? 1.5 : 2.3} position={[0, 50, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[200, 200, 1]} color={night ? '#3B6CB7' : sunset ? '#FDE68A' : '#E0F2FE'} />
        <Lightformer form="ring" intensity={night ? 2.0 : 1.8} position={[60, 40, 80]} scale={45} color={night ? '#FFE4B5' : sunset ? '#FB923C' : '#FFFFFF'} />
        <Lightformer form="rect" intensity={night ? 1.6 : 1.1} position={[-80, 28, -20]} rotation={[0, Math.PI / 2, 0]} scale={[70, 36, 1]} color={night ? '#38BDF8' : '#BAE6FD'} />
      </Environment>

      {/* Restrained Luxury Lighting Rig (zero harsh neon blowouts!) */}
      <ambientLight intensity={night ? 0.62 : sunset ? 0.62 : 0.72} color={night ? '#A9C8F0' : '#FFFDF8'} />
      <hemisphereLight args={[night ? '#4E82CE' : sunset ? '#FDBA74' : '#93C5FD', night ? '#162840' : '#3F5E48', night ? 0.92 : 1.05]} />
      <directionalLight
        position={sunset ? [-95, 38, 92] : night ? [-68, 96, 110] : [96, 128, 116]}
        intensity={night ? 1.05 : sunset ? 1.72 : 1.92}
        color={sunset ? '#FFD4A3' : night ? '#CBE0FF' : '#FFFDF5'}
        castShadow={qCfg.shadows}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-220}
        shadow-camera-right={260}
        shadow-camera-top={160}
        shadow-camera-bottom={-140}
        shadow-camera-near={10}
        shadow-camera-far={440}
        shadow-bias={-0.0004}
      />

      {/* Vast Megacity Ground Plane extending to horizon */}
      <mesh position={[30, -0.25, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2800, 2600]} />
        <meshStandardMaterial color={night ? '#0B1C16' : '#3A6B49'} roughness={0.96} />
      </mesh>

      {/* Grand Foreground Corporate Boulevard (Z = +97) with realistic night asphalt sheen */}
      <group position={[30, 0.02, 97]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[760, 18]} />
          <meshStandardMaterial
            map={asphaltTex}
            color={night ? '#1E2735' : '#28313E'}
            roughness={night ? 0.44 : 0.86}
            metalness={night ? 0.16 : 0.02}
          />
        </mesh>
        {[-0.25, 0.25].map((dz) => (
          <mesh key={dz} position={[0, 0.02, dz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[740, 0.2]} />
            <meshStandardMaterial color="#FACC15" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* === 100% STRAIGHT HORIZONTAL CONNECTOR BOULEVARD (Z = +50, X = -44..+44, rotation = 0!) === */}
      {/* OLD DIAGONAL ROAD & OFF-AXIS LAKE COMPLETELY REMOVED! */}
      <group position={[0, 0.03, CONNECTOR_ROAD_Z]} name="straight-horizontal-hq-factory-avenue">
        {/* Main Asphalt Roadway (16m wide, 2 EV carrier lanes + 2 passenger lanes) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[92, 16]} />
          <meshStandardMaterial map={asphaltTex} color="#252C38" roughness={0.86} />
        </mesh>
        {/* Dual Sidewalks (Granite Stone) */}
        {[-10.2, 10.2].map((sz) => (
          <mesh key={`sw-${sz}`} position={[0, 0.05, sz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[92, 4.4]} />
            <meshStandardMaterial color="#64748B" roughness={0.68} />
          </mesh>
        ))}
        {/* Landscaped Median Green Strip */}
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[68, 1.4]} />
          <meshStandardMaterial color="#1E6B3E" roughness={0.92} />
        </mesh>
        {/* Lane Stripes (white dashed edges + amber center guides) */}
        {[-4.2, 4.2].map((lz) => (
          <mesh key={`ln-${lz}`} position={[0, 0.03, lz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[86, 0.16]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
          </mesh>
        ))}
        {[-7.6, 7.6].map((lz) => (
          <mesh key={`eb-${lz}`} position={[0, 0.03, lz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[90, 0.22]} />
            <meshStandardMaterial color="#FACC15" roughness={0.5} />
          </mesh>
        ))}
        {/* Uniform Ornamental Trees lining BOTH sides of the straight avenue! */}
        {[-34, -20, -6, 8, 22, 34].map((tx) => (
          <React.Fragment key={`avt-${tx}`}>
            <group position={[tx, 0, -11.4]}>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.15, 0.24, 3.2, 6]} />
                <meshStandardMaterial color="#4A311E" roughness={0.92} />
              </mesh>
              <mesh position={[0, 3.9, 0]}>
                <dodecahedronGeometry args={[1.6, 0]} />
                <meshStandardMaterial color={night ? '#123A24' : '#1E6B3E'} roughness={0.84} />
              </mesh>
            </group>
            <group position={[tx, 0, 11.4]}>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.15, 0.24, 3.2, 6]} />
                <meshStandardMaterial color="#4A311E" roughness={0.92} />
              </mesh>
              <mesh position={[0, 3.9, 0]}>
                <dodecahedronGeometry args={[1.6, 0]} />
                <meshStandardMaterial color={night ? '#123A24' : '#1E6B3E'} roughness={0.84} />
              </mesh>
            </group>
          </React.Fragment>
        ))}
        {/* Directional Totem Signs at BOTH ends (no obstruction!) */}
        <group position={[-36, 0, -8.8]}>
          <mesh position={[0, 1.9, 0]}>
            <boxGeometry args={[4.4, 1.2, 0.25]} />
            <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[0.25, 1.6, 0.2]} />
            <meshStandardMaterial color="#475569" metalness={0.7} />
          </mesh>
        </group>
        <group position={[36, 0, -8.8]}>
          <mesh position={[0, 1.9, 0]}>
            <boxGeometry args={[4.4, 1.2, 0.25]} />
            <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[0.25, 1.6, 0.2]} />
            <meshStandardMaterial color="#475569" metalness={0.7} />
          </mesh>
        </group>
      </group>

      {/* === ZONE A: STRICTLY 2-FLOOR NGUYỄN ANH TUẤN MOTORS HQ (T1 Showroom + T2 17-Zone Offices!) === */}
      <HeadquartersCampus3D
        rooms={rooms}
        selectedRoomId={selectedRoom?.id}
        activeFloor={activeFloor}
        facadeVisible={facadeVisible}
        showLabels={showLabels}
        night={night}
        quality={quality}
        meetingActive={meetingPhase !== 'idle'}
        vipDoorOpen={vipDoorOpen}
        vipCupHeld={vipCupHeld}
        onSelectRoom={onSelectRoom}
      />

      {/* === ALL 41 EXACT EMPLOYEES (4 Showroom T1 + 37 Offices T2 + T2 Boardroom Meetings!) === */}
      <CampusPeople
        employees={employees}
        rooms={rooms}
        activeFloor={activeFloor}
        facadeVisible={facadeVisible}
        quality={quality}
        showLabels={showLabels}
        meetingPhase={meetingPhase}
        speakingEmployeeId={speakingEmployeeId}
        chairmanSpeaking={chairmanSpeaking}
        vipHiddenEmployeeIds={vipHiddenEmployeeIds}
        selectedEmployeeId={selectedEmployee?.id}
        onSelectEmployee={onSelectEmployee}
        onNavStateChange={onNavStateChange}
      />

      {/* === VIP CUSTOMER PURCHASE SIMULATION: LÊ TRUNG HIẾU + GRAND BIRTHDAY GALA & DELIVERY STAGE === */}
      <VipDeliveryStage3D
        visible={vipStageVisible}
        stage={vipStage}
        birthdayPhase={vipBirthdayPhase}
        birthdayPhaseElapsed={vipBirthdayPhaseElapsed}
        effectLevel={vipBirthdayEffectLevel}
        paused={Boolean(vipJourney?.paused)}
        fireworksActive={Boolean(vipFireworksActive && (vipStage === 'ceremony_fireworks' || vipBirthdayActive))}
        night={night}
        carModelLabel={
          vipJourney?.carModel
            ? `${vipJourney.carModel}${vipJourney.carVariant ? ` · ${vipJourney.carVariant}` : ''}`
            : 'NGUYỄN ANH TUẤN EV'
        }
        carColorName={vipJourney?.carColor || ''}
        speakingSpeaker={vipSpeakingSpeaker}
      />
      {vipTrackRef && (
        <VipCustomerJourney3D
          journey={vipJourney}
          salesEmployee={vipSalesEmployee}
          night={night}
          speakingSpeaker={vipSpeakingSpeaker}
          birthdayPhase={vipBirthdayPhase}
          birthdayPhaseElapsed={vipBirthdayPhaseElapsed}
          comedyMode={vipComedyMode}
          comedyReplayActive={vipComedyReplayActive}
          comedyReplayNonce={vipComedyReplayNonce}
          comedySkipped={vipComedySkipped}
          trackRef={vipTrackRef}
          onAutoAdvanceStage={(next) => onVipAutoAdvance?.(next)}
          onDriveAwayCompleted={() => onVipDriveAwayCompleted?.()}
          onTourCarFocus={(code) => onVipTourCarFocus?.(code)}
          onVipDoorOpenChange={setVipDoorOpen}
          onVipCupHeldChange={setVipCupHeld}
          onComedyPhaseChange={(ph) => onVipComedyPhaseChange?.(ph)}
        />
      )}

      {/* === ZONE B: 8-WORKSHOP HIGH-TECH EV GIGAFACTORY + FLAGSHIP DOUBLE-DECK CAR CARRIER === */}
      <GigafactoryCampus3D
        facadeVisible={facadeVisible}
        night={night}
        quality={quality}
        warehouseUnits={warehouseUnits}
        activeTourStage={factoryTourStage}
        onOpenFactory={() => onOpenGarage()}
      />
      <EvCarrierTruck3D
        shipment={activeShipment}
        night={night}
        tourStage={factoryTourStage}
        tourPaused={factoryTourPaused}
        tourTrackRef={factoryTourTrackRef}
        onTourStageComplete={onFactoryTourStageComplete}
        onShipmentAnimFinished={onShipmentAnimFinished}
      />

      {/* Full 360° Surrounding Modern Metropolis (zero empty wasteland!) */}
      <SurroundingCity3D night={night} quality={quality} />

      {/* Overhauled HQ & Factory Grounds: Monumental Futuristic HQ Main Gate, Barriers, Parking, Street Furniture & Bollard Lights */}
      <CampusGroundsOverhaul
        night={night}
        sunset={sunset}
        vipGateOpen={vipGateOpen}
        factoryGateOpen={factoryTourStage === 1 || factoryTourStage === 9 || factoryTourStage === 10}
      />

      {/* Dedicated Architectural Perimeter Security Fences, Secondary Gates, CCTV & Safety Signage for BOTH HQ & EV Factory */}
      <CampusPerimeterFences3D night={night} sunset={sunset} />

      {/* Distributed Urban Roadside EV Fast-Charging Network (10 Roadside Pull-In Bays + Live 3D Simulation!) */}
      <UrbanEvChargingNetwork3D
        timeMode={timeMode}
        quality={quality}
        selectedStationId={selectedEvStationId}
        stationOverrides={evStationOverrides}
        dispatchNonces={evDispatchNonces}
        onSelectStation={onSelectEvStation}
      />

      {/* Mega Landscape Enhancements: Terraced Water Cascade, Outdoor EV Launch Deck, Café Terrace & Multi-Species Flora! */}
      <CampusLandscapeEnhancements night={night} />

      {/* Modern North Urban District (completely replaces the 3 deleted rear parking/charging hubs with 8 diverse city blocks, roads, traffic & pocket parks!) */}
      <NorthUrbanDistrict3D timeMode={timeMode} quality={quality} />

      {/* Shanghai Pudong Megacity Layer: River, Cable Bridges, 7 Unique Skyscrapers, Opera, Stadium, University, Helipad, Metro Viaduct & Horizon Ring! */}
      <ShanghaiMegacity3D night={night} />

      {/* Citywide Instanced Streetlamps (5 styles + ground radial light pools), Synchronized 4-Way Traffic Signals, 28 Smart Vehicles & Glowing Storefronts! */}
      <CityLightingAndTraffic3D timeMode={timeMode} />

      {/* Living 3D Pedestrian System (~120+ diverse animated walkers across boulevards, shops, parks, campus & Bund!) */}
      <CityPedestrians3D />

      {/* Greenbelt Forest (old pole-only ParkwayStreetLamps replaced by CityLightingAndTraffic3D!) */}
      <MasterplanForest night={night} />

      {qCfg.contactShadows && (
        <ContactShadows position={[20, 0.04, -20]} opacity={night ? 0.2 : 0.28} scale={360} blur={2.4} far={50} frames={1} />
      )}
    </>
  );
});
