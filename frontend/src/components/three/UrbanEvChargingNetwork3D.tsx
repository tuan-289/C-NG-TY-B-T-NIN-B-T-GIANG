import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getLightPoolTexture } from './proceduralTextures';
import { QualityLevel, TimeMode } from './campusLayout';

const _evStationWorldPos = new THREE.Vector3();

export type EvStationStatus = 'available' | 'charging' | 'full' | 'offline';
export type EvStationStyle = 'canopy_350' | 'curbside_180' | 'park_smart';

export interface UrbanEvStationSpec {
  id: string;
  code: string;
  name: string;
  district: string;
  x: number;
  z: number;
  rotY: number; // +Z local points OUT toward the adjacent roadway!
  style: EvStationStyle;
  powerKw: number;
  initialStatus: EvStationStatus;
  autoCycle: boolean; // Live 3D EV pull-in -> plug-in -> charge -> unplug -> depart simulation!
  phaseOffset: number;
  demoCarColor: string;
  demoCarVariant: ProceduralCarVariant;
}

export interface EvStationLiveSnapshot {
  id: string;
  code: string;
  name: string;
  district: string;
  style: EvStationStyle;
  powerKw: number;
  status: EvStationStatus;
  batteryPct: number;
  isSimulated: true;
}

export const EV_STATUS_META: Record<
  EvStationStatus,
  { label: string; color: string; badgeBg: string; short: string }
> = {
  available: { label: 'TRẠM SẠC TRỐNG', color: '#22C55E', badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40', short: 'TRỐNG' },
  charging: { label: 'ĐANG SẠC', color: '#00C8FF', badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-400/40', short: 'ĐANG SẠC' },
  full: { label: 'ĐÃ SẠC ĐẦY', color: '#34D399', badgeBg: 'bg-teal-500/20 text-teal-200 border-teal-400/40', short: '100% ĐẦY' },
  offline: { label: 'TẠM NGỪNG HOẠT ĐỘNG', color: '#F59E0B', badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40', short: 'BẢO TRÌ' }
};

// === 10 DISTRIBUTED ROADSIDE URBAN EV CHARGING STATIONS (0 overlap with roads/sidewalks/buildings!) ===
export const URBAN_EV_STATIONS: UrbanEvStationSpec[] = [
  {
    id: 'ev-st-01', code: 'AT-EV-01', name: 'Trạm Sạc Đại Lộ Trung Tâm Tây', district: 'Đại lộ Doanh nghiệp · Phía Nam',
    x: -128, z: 112.2, rotY: Math.PI, style: 'canopy_350', powerKw: 350,
    initialStatus: 'charging', autoCycle: true, phaseOffset: 2.0, demoCarColor: '#00C8FF', demoCarVariant: 'sedan'
  },
  {
    id: 'ev-st-02', code: 'AT-EV-02', name: 'Trạm Sạc Quảng Trường Công Dân', district: 'Đại lộ Doanh nghiệp · Đối diện Trụ sở',
    x: -44, z: 112.2, rotY: Math.PI, style: 'curbside_180', powerKw: 180,
    initialStatus: 'available', autoCycle: true, phaseOffset: 11.5, demoCarColor: '#F8FAFC', demoCarVariant: 'suv'
  },
  {
    id: 'ev-st-03', code: 'AT-EV-03', name: 'Trạm Sạc Phố Thương Mại Nam', district: 'Khu Shophouse & Ẩm thực Nam',
    x: 48, z: 112.2, rotY: Math.PI, style: 'canopy_350', powerKw: 350,
    initialStatus: 'charging', autoCycle: true, phaseOffset: 6.0, demoCarColor: '#DC2626', demoCarVariant: 'coupe'
  },
  {
    id: 'ev-st-04', code: 'AT-EV-04', name: 'Trạm Sạc Đại Lộ Công Nghiệp Đông', district: 'Đại lộ Doanh nghiệp · Đối diện Nhà máy',
    x: 162, z: 112.2, rotY: Math.PI, style: 'curbside_180', powerKw: 180,
    initialStatus: 'available', autoCycle: false, phaseOffset: 0, demoCarColor: '#CBD5E1', demoCarVariant: 'mpv'
  },
  {
    id: 'ev-st-05', code: 'AT-EV-05', name: 'Trạm Sạc Công Viên Đô Thị Bắc', district: 'Khu phố Bắc · Công viên Đài phun nước',
    x: -12, z: -84.0, rotY: Math.PI, style: 'park_smart', powerKw: 240,
    initialStatus: 'charging', autoCycle: true, phaseOffset: 15.0, demoCarColor: '#D4AF37', demoCarVariant: 'suv'
  },
  {
    id: 'ev-st-06', code: 'AT-EV-06', name: 'Trạm Sạc Phố Ẩm Thực & Văn Phòng Bắc', district: 'Đại lộ Phố Bắc · Trung tâm Thương mại',
    x: 78, z: -84.0, rotY: Math.PI, style: 'canopy_350', powerKw: 350,
    initialStatus: 'charging', autoCycle: true, phaseOffset: 8.5, demoCarColor: '#0284C7', demoCarVariant: 'sedan'
  },
  {
    id: 'ev-st-07', code: 'AT-EV-07', name: 'Trạm Sạc Quảng Trường Pergola Đông', district: 'Khu phố Bắc Đông · Khu Dân cư',
    x: 194, z: -84.0, rotY: Math.PI, style: 'park_smart', powerKw: 240,
    initialStatus: 'full', autoCycle: false, phaseOffset: 0, demoCarColor: '#E2E8F0', demoCarVariant: 'suv'
  },
  {
    id: 'ev-st-08', code: 'AT-EV-08', name: 'Trạm Sạc Đại Lộ Tài Chính Tây', district: 'Khu Cao ốc Tài chính Phía Tây',
    x: -169.5, z: -48, rotY: Math.PI / 2, style: 'curbside_180', powerKw: 180,
    initialStatus: 'charging', autoCycle: false, phaseOffset: 0, demoCarColor: '#1E293B', demoCarVariant: 'coupe'
  },
  {
    id: 'ev-st-09', code: 'AT-EV-09', name: 'Trạm Sạc Khu Chung Cư Phía Nam', district: 'Đại lộ Dân cư Nam · Khu Căn hộ',
    x: -64, z: 182.2, rotY: Math.PI, style: 'curbside_180', powerKw: 180,
    initialStatus: 'offline', autoCycle: false, phaseOffset: 0, demoCarColor: '#94A3B8', demoCarVariant: 'sedan'
  },
  {
    id: 'ev-st-10', code: 'AT-EV-10', name: 'Trạm Sạc Đại Lộ Đông · East Park', district: 'Đại lộ Đông · Cánh Đông Nhà máy',
    x: 257.8, z: -42, rotY: -Math.PI / 2, style: 'canopy_350', powerKw: 350,
    initialStatus: 'charging', autoCycle: true, phaseOffset: 4.0, demoCarColor: '#10B981', demoCarVariant: 'pickup'
  }
];

// === SHARED LIGHTWEIGHT MATERIALS (Graphite + Titanium + Electric Blue) ===
const _bayPadMat = new THREE.MeshStandardMaterial({ color: '#1E2634', roughness: 0.82, metalness: 0.1 });
const _curbStoneMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.68 });
const _graphiteMat = new THREE.MeshStandardMaterial({ color: '#141B26', metalness: 0.68, roughness: 0.28 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.84, roughness: 0.20 });
const _cableMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.55, metalness: 0.35 });
const _plugMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', metalness: 0.65, roughness: 0.25 });
const _evSignBlueMat = new THREE.MeshStandardMaterial({ color: '#0369A1', roughness: 0.38, metalness: 0.3 });
const _wheelStopMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });
const _canopyGlassMat = new THREE.MeshPhysicalMaterial({
  color: '#0C2440',
  metalness: 0.32,
  roughness: 0.08,
  clearcoat: 1,
  transparent: true,
  opacity: 0.56
});

// Prebuilt curved charging cable TubeGeometries (holstered vs plugged-into-car!)
const _pluggedCableGeo = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 1.32, 0.16),
    new THREE.Vector3(0.55, 0.72, 0.72),
    new THREE.Vector3(0.32, 0.56, 1.38),
    new THREE.Vector3(-0.08, 0.92, 1.72)
  ]),
  14,
  0.036,
  6,
  false
);
const _holsteredCableGeo = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 1.32, 0.14),
    new THREE.Vector3(0.42, 0.84, 0.16),
    new THREE.Vector3(0.30, 1.05, 0.18)
  ]),
  10,
  0.032,
  6,
  false
);

interface SingleEvStationProps {
  spec: UrbanEvStationSpec;
  night: boolean;
  sunset: boolean;
  quality: QualityLevel;
  selected: boolean;
  overrideStatus?: EvStationStatus;
  dispatchNonce?: number;
  onSelect: (snap: EvStationLiveSnapshot) => void;
}

const UrbanEvStationUnit: React.FC<SingleEvStationProps> = React.memo(
  ({ spec, night, sunset, quality, selected, overrideStatus, dispatchNonce = 0, onSelect }) => {
    const lit = night || sunset;
    const ledIntensity = night ? 2.6 : sunset ? 1.5 : 0.75;
    const cyanPoolTex = useMemo(() => getLightPoolTexture('rgba(165,243,252,0.88)', 'rgba(14,165,233,0.36)'), []);

    const carRef = useRef<THREE.Group>(null);
    const detailGroupRef = useRef<THREE.Group>(null);
    const cablePluggedRef = useRef<THREE.Group>(null);
    const cableHolsterRef = useRef<THREE.Group>(null);
    const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);
    const screenMatRef = useRef<THREE.MeshBasicMaterial>(null);
    const liveStatusRef = useRef<EvStationStatus>(overrideStatus ?? spec.initialStatus);
    const livePctRef = useRef<number>(spec.initialStatus === 'full' ? 100 : spec.initialStatus === 'charging' ? 64 : 0);
    const dispatchStartRef = useRef<number>(-999);
    const lastDispatchRef = useRef<number>(dispatchNonce);
    const isNearRef = useRef<boolean>(selected || quality === 'ultra');
    const lodInitRef = useRef<boolean>(false);
    const lodTickRef = useRef<number>(0);
    const maxDetailDistSq = (quality === 'performance' ? 95 : 145) ** 2;

    React.useEffect(() => {
      lodInitRef.current = false;
    }, [quality, selected]);

    // Light throttled display text so 3D LCD screen updates smoothly (~1Hz) ONLY when camera is near!
    const [screenLabel, setScreenLabel] = useState<string>(
      spec.initialStatus === 'charging'
        ? '64%'
        : spec.initialStatus === 'full'
        ? '100%'
        : spec.initialStatus === 'offline'
        ? 'OFF'
        : 'READY'
    );
    const lastScreenTick = useRef(0);

    useFrame(({ clock, camera }) => {
      if (document.hidden) return;
      const t = clock.elapsedTime;

      // Distance-based LOD check immediately on frame 1, then every 8 frames (hides sub-pixel Texts, cables & tiny signs at overview!)
      let doLodCheck = false;
      if (!lodInitRef.current) {
        lodInitRef.current = true;
        doLodCheck = true;
      } else {
        lodTickRef.current = (lodTickRef.current + 1) % 8;
        doLodCheck = lodTickRef.current === 0;
      }
      if (doLodCheck) {
        _evStationWorldPos.set(spec.x, 1.5, spec.z);
        const near =
          selected ||
          quality === 'ultra' ||
          camera.position.distanceToSquared(_evStationWorldPos) <= maxDetailDistSq;
        isNearRef.current = near;
        if (detailGroupRef.current && detailGroupRef.current.visible !== near) {
          detailGroupRef.current.visible = near;
        }
      }

      if (dispatchNonce !== lastDispatchRef.current) {
        lastDispatchRef.current = dispatchNonce;
        dispatchStartRef.current = t;
      }

      let curStatus: EvStationStatus = overrideStatus ?? spec.initialStatus;
      let pct = curStatus === 'full' ? 100 : curStatus === 'charging' ? 68 : 0;
      let showCar = curStatus === 'charging' || curStatus === 'full';
      let plugged = curStatus === 'charging';
      let carX = -1.65;
      let carZ = 0.65;
      let carRotY = Math.PI / 2;

      const forcedDemoElapsed = t - dispatchStartRef.current;
      const runCycle =
        overrideStatus === undefined && (spec.autoCycle || (forcedDemoElapsed >= 0 && forcedDemoElapsed < 28));

      if (runCycle) {
        // 28-second complete realistic charging simulation loop:
        // 0..4.5s  : TRẠM SẠC TRỐNG (bay empty)
        // 4.5..8.0s: EV glides smoothly from adjacent lane (+Z) into painted bay
        // 8.0..20.5s: ĐANG SẠC (cable plugged in, battery 24% -> 100%!)
        // 20.5..24.0s: ĐÃ SẠC ĐẦY (100%, cable retracts!)
        // 24.0..28.0s: EV smoothly pulls out along exit path and departs!
        const c =
          forcedDemoElapsed >= 0 && forcedDemoElapsed < 28
            ? forcedDemoElapsed + 4.5 // start approaching immediately on manual dispatch!
            : (t + spec.phaseOffset) % 28;
        const phase = c % 28;

        if (phase < 4.5) {
          curStatus = 'available';
          pct = 0;
          showCar = false;
          plugged = false;
        } else if (phase < 8.0) {
          const u = (phase - 4.5) / 3.5;
          const ease = 1 - Math.pow(1 - u, 2);
          curStatus = 'available';
          pct = 24;
          showCar = true;
          plugged = false;
          carX = -6.2 + ease * 4.55;
          carZ = 2.65 - ease * 2.0;
          carRotY = Math.PI / 2 + (1 - ease) * 0.42;
        } else if (phase < 20.5) {
          const u = (phase - 8.0) / 12.5;
          curStatus = 'charging';
          pct = Math.min(99, Math.round(24 + u * 75));
          showCar = true;
          plugged = true;
          carX = -1.65;
          carZ = 0.65;
          carRotY = Math.PI / 2;
        } else if (phase < 24.0) {
          curStatus = 'full';
          pct = 100;
          showCar = true;
          plugged = false;
          carX = -1.65;
          carZ = 0.65;
          carRotY = Math.PI / 2;
        } else {
          const u = (phase - 24.0) / 4.0;
          const ease = u * u;
          curStatus = 'available';
          pct = 100;
          showCar = u < 0.96;
          plugged = false;
          carX = -1.65 + ease * 6.8;
          carZ = 0.65 + ease * 2.3;
          carRotY = Math.PI / 2 - ease * 0.45;
        }
      } else if (curStatus === 'charging') {
        pct = 35 + Math.round(((t * 3.5 + spec.phaseOffset * 7) % 63));
      }

      liveStatusRef.current = curStatus;
      livePctRef.current = pct;

      if (carRef.current) {
        carRef.current.visible = showCar;
        carRef.current.position.set(carX, 0.06, carZ);
        carRef.current.rotation.y = carRotY;
      }
      if (cablePluggedRef.current) cablePluggedRef.current.visible = plugged;
      if (cableHolsterRef.current) cableHolsterRef.current.visible = !plugged;

      const meta = EV_STATUS_META[curStatus];
      if (ledMatRef.current) {
        ledMatRef.current.color.set(meta.color);
        ledMatRef.current.emissive.set(meta.color);
        const pulse = curStatus === 'charging' ? 0.8 + Math.sin(t * 3.2) * 0.25 : 1.0;
        ledMatRef.current.emissiveIntensity = ledIntensity * pulse;
      }
      if (screenMatRef.current) {
        screenMatRef.current.color.set(curStatus === 'offline' ? '#78350F' : '#082F49');
      }

      if (isNearRef.current && t - lastScreenTick.current > 0.85) {
        lastScreenTick.current = t;
        const nextText =
          curStatus === 'charging'
            ? `${pct}%`
            : curStatus === 'full'
            ? '100%'
            : curStatus === 'offline'
            ? 'BẢO TRÌ'
            : 'TRỐNG';
        setScreenLabel((prev) => (prev === nextText ? prev : nextText));
      }
    });

    const handleClick = (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect({
        id: spec.id,
        code: spec.code,
        name: spec.name,
        district: spec.district,
        style: spec.style,
        powerKw: spec.powerKw,
        status: liveStatusRef.current,
        batteryPct: livePctRef.current,
        isSimulated: true
      });
    };

    const statusColor = EV_STATUS_META[liveStatusRef.current].color;

    return (
      <group
        position={[spec.x, 0.02, spec.z]}
        rotation={[0, spec.rotY, 0]}
        name={`urban-ev-station-${spec.id}`}
        onClick={handleClick}
      >
        {/* =============================================================== */}
        {/* 1. DEDICATED ROADSIDE EV PULL-IN BAY PAD & PAVEMENT MARKINGS    */}
        {/* =============================================================== */}
        <mesh position={[0, 0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]} material={_bayPadMat} receiveShadow>
          <planeGeometry args={[10.4, 4.6]} />
        </mesh>
        {/* Raised Curb Plinth Behind Pedestals (keeps pedestals cleanly off roadway!) */}
        <mesh position={[0, 0.09, -1.55]} material={_curbStoneMat} receiveShadow>
          <boxGeometry args={[10.4, 0.18, 1.35]} />
        </mesh>
        {/* Luminous Electric-Cyan EV Bay Perimeter Frame Lines */}
        {[-5.05, 5.05].map((bx) => (
          <mesh key={`bl-${bx}`} position={[bx, 0.036, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 4.2]} />
            <meshStandardMaterial color={selected ? '#FACC15' : '#00C8FF'} emissive="#00C8FF" emissiveIntensity={lit ? 1.5 : 0.35} />
          </mesh>
        ))}
        <mesh position={[0, 0.036, 2.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10.2, 0.14]} />
          <meshStandardMaterial color="#38BDF8" emissive="#00C8FF" emissiveIntensity={lit ? 1.2 : 0.3} />
        </mesh>
        {/* =============================================================== */}
        {/* 2. STYLE-SPECIFIC ARCHITECTURAL CANOPY / SMART STRUCTURE        */}
        {/* =============================================================== */}
        {spec.style === 'canopy_350' && (
          <group name="ev-canopy-350kw">
            {/* Twin Swept Graphite Cantilever Columns */}
            {[-3.4, 3.4].map((cx) => (
              <mesh key={cx} position={[cx, 1.95, -1.65]} rotation={[-0.14, 0, 0]} material={_graphiteMat}>
                <boxGeometry args={[0.42, 3.9, 0.56]} />
              </mesh>
            ))}
            {/* Sculpted Titanium & Smoked-Glass Solar Micro-Canopy */}
            <mesh position={[0, 3.85, -0.15]} rotation={[0.05, 0, 0]} material={_graphiteMat}>
              <boxGeometry args={[8.8, 0.26, 4.1]} />
            </mesh>
            <mesh position={[0, 4.02, -0.15]} rotation={[0.05, 0, 0]} material={_canopyGlassMat}>
              <boxGeometry args={[8.2, 0.08, 3.6]} />
            </mesh>
            {/* Glowing Electric-Blue Canopy Edge Fascia */}
            <mesh position={[0, 3.74, 1.92]}>
              <boxGeometry args={[8.8, 0.11, 0.1]} />
              <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
            {/* Warm Canopy Ceiling Down-Light Panel */}
            <mesh position={[0, 3.7, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[7.4, 1.2]} />
              <meshStandardMaterial color="#FFFBEB" emissive="#E0F2FE" emissiveIntensity={lit ? 2.2 : 0.25} toneMapped={false} />
            </mesh>
          </group>
        )}

        {spec.style === 'park_smart' && (
          <group name="ev-park-smart-arch">
            {/* Sleek Brushed Titanium Mini Information Arch */}
            {[-3.8, 3.8].map((px) => (
              <mesh key={px} position={[px, 1.5, -1.6]} material={_titaniumMat}>
                <boxGeometry args={[0.24, 3.0, 0.24]} />
              </mesh>
            ))}
            <mesh position={[0, 3.02, -1.6]} material={_graphiteMat}>
              <boxGeometry args={[8.0, 0.56, 0.42]} />
            </mesh>
            <mesh position={[0, 2.72, -1.38]}>
              <boxGeometry args={[7.8, 0.08, 0.06]} />
              <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
          </group>
        )}

        {/* Primary Charger Core Body + Status LED (ALWAYS visible at all distances!) */}
        <group position={[-1.65, 0.18, -1.42]}>
          <mesh position={[0, 1.18, 0]} material={_graphiteMat}>
            <boxGeometry args={[0.78, 2.36, 0.48]} />
          </mesh>
          <mesh position={[0, 2.41, 0]}>
            <boxGeometry args={[0.82, 0.14, 0.52]} />
            <meshStandardMaterial
              ref={ledMatRef}
              color={statusColor}
              emissive={statusColor}
              emissiveIntensity={ledIntensity}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* =============================================================== */}
        {/* 3. CLOSE-UP LOD FINE DETAILS (Texts, Cables, Standby Unit, Sign)*/}
        {/* =============================================================== */}
        <group ref={detailGroupRef} visible={selected || quality === 'ultra'}>
          {/* Rubber Wheel Stops + Painted Ground EV Emblem */}
          {[-1.65, 2.55].map((wx) => (
            <mesh key={`ws-${wx}`} position={[wx, 0.08, -0.55]} material={_wheelStopMat}>
              <boxGeometry args={[2.1, 0.12, 0.22]} />
            </mesh>
          ))}
          <Text position={[2.55, 0.042, 0.85]} rotation={[-Math.PI / 2, 0, 0]} fontSize={1.05} color="#38BDF8" anchorX="center" fontWeight="bold">
            ⚡ EV
          </Text>
          {spec.style === 'canopy_350' && (
            <Text position={[0, 3.88, 1.98]} fontSize={0.34} color="#FFFFFF" anchorX="center" fontWeight="bold">
              AT SUPERCHARGE {spec.powerKw}kW · Ô TÔ ĐIỆN
            </Text>
          )}
          {spec.style === 'park_smart' && (
            <Text position={[0, 3.04, -1.36]} fontSize={0.32} color="#E2E8F0" anchorX="center" fontWeight="bold">
              AT GREEN CHARGE · {spec.powerKw}kW DC
            </Text>
          )}

          {/* Primary Pedestal Close-Up LCD, Trim, AT Logo & Cables */}
          <group position={[-1.65, 0.18, -1.42]}>
            {[-0.41, 0.41].map((sx) => (
              <mesh key={sx} position={[sx, 1.18, 0]} material={_titaniumMat}>
                <boxGeometry args={[0.07, 2.28, 0.44]} />
              </mesh>
            ))}
            <mesh position={[0, 1.56, 0.255]}>
              <planeGeometry args={[0.56, 0.72]} />
              <meshBasicMaterial ref={screenMatRef} color="#082F49" toneMapped={false} />
            </mesh>
            <Text position={[0, 1.72, 0.27]} fontSize={0.14} color="#38BDF8" anchorX="center" fontWeight="bold">
              {spec.powerKw}kW DC
            </Text>
            <Text position={[0, 1.48, 0.27]} fontSize={0.19} color="#FFFFFF" anchorX="center" fontWeight="bold">
              {screenLabel}
            </Text>
            <ATLogo3D position={[0, 0.65, 0.28]} scale={0.14} night={night} />

            <group ref={cablePluggedRef} visible={spec.initialStatus === 'charging'}>
              <mesh geometry={_pluggedCableGeo} material={_cableMat} />
              <mesh position={[-0.08, 0.92, 1.74]} material={_plugMat}>
                <boxGeometry args={[0.14, 0.16, 0.22]} />
              </mesh>
            </group>
            <group ref={cableHolsterRef} visible={spec.initialStatus !== 'charging'}>
              <mesh geometry={_holsteredCableGeo} material={_cableMat} />
              <mesh position={[0.30, 1.06, 0.21]} material={_plugMat}>
                <boxGeometry args={[0.12, 0.22, 0.12]} />
              </mesh>
            </group>
          </group>

          {/* Secondary Standby DC Fast Pedestal */}
          <group position={[2.55, 0.18, -1.42]}>
            <mesh position={[0, 1.12, 0]} material={_graphiteMat}>
              <boxGeometry args={[0.72, 2.24, 0.44]} />
            </mesh>
            <mesh position={[0, 2.28, 0]}>
              <boxGeometry args={[0.76, 0.12, 0.48]} />
              <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
            <mesh position={[0, 1.48, 0.235]}>
              <planeGeometry args={[0.5, 0.62]} />
              <meshBasicMaterial color="#064E3B" toneMapped={false} />
            </mesh>
            <Text position={[0, 1.5, 0.25]} fontSize={0.14} color="#6EE7B7" anchorX="center" fontWeight="bold">
              TRỐNG
            </Text>
            <mesh geometry={_holsteredCableGeo} material={_cableMat} />
          </group>

          {/* Dedicated Blue/Cyan EV Parking Signpost */}
          <group position={[-4.55, 0, -1.55]}>
            <mesh position={[0, 1.4, 0]} material={_titaniumMat}>
              <cylinderGeometry args={[0.05, 0.06, 2.8, 6]} />
            </mesh>
            <mesh position={[0, 2.55, 0.06]} material={_evSignBlueMat}>
              <boxGeometry args={[1.15, 0.85, 0.08]} />
            </mesh>
            <Text position={[0, 2.7, 0.12]} fontSize={0.22} color="#FEF08A" anchorX="center" fontWeight="bold">
              ⚡ EV ONLY
            </Text>
            <Text position={[0, 2.38, 0.12]} fontSize={0.12} color="#FFFFFF" anchorX="center" fontWeight="bold">
              CHỈ DÀNH CHO Ô TÔ ĐIỆN
            </Text>
          </group>
        </group>

        {/* Live Animated / Parked Electric Vehicle in Charging Bay */}
        <group ref={carRef} position={[-1.65, 0.06, 0.65]} rotation={[0, Math.PI / 2, 0]}>
          <CarModel3D color={spec.demoCarColor} variant={spec.demoCarVariant} detail="low" scale={0.86} headlightsOn={lit} />
        </group>

        {/* Night Additive Illumination Halo Washing the Charging Bay */}
        {lit && (
          <mesh position={[0, 0.055, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[13.5, 9.5]} />
            <meshBasicMaterial
              map={cyanPoolTex}
              transparent
              opacity={night ? 0.44 : 0.2}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        )}
      </group>
    );
  }
);

interface UrbanEvChargingNetwork3DProps {
  timeMode: TimeMode;
  quality?: QualityLevel;
  selectedStationId?: string | null;
  stationOverrides?: Record<string, EvStationStatus>;
  dispatchNonces?: Record<string, number>;
  onSelectStation?: (snap: EvStationLiveSnapshot) => void;
}

export const UrbanEvChargingNetwork3D: React.FC<UrbanEvChargingNetwork3DProps> = React.memo(({
  timeMode,
  quality = 'balanced',
  selectedStationId = null,
  stationOverrides = {},
  dispatchNonces = {},
  onSelectStation
}) => {
  const night = timeMode === 'night';
  const sunset = timeMode === 'sunset';

  return (
    <group name="urban-roadside-ev-charging-network">
      {URBAN_EV_STATIONS.map((spec) => (
        <UrbanEvStationUnit
          key={spec.id}
          spec={spec}
          night={night}
          sunset={sunset}
          quality={quality}
          selected={selectedStationId === spec.id}
          overrideStatus={stationOverrides[spec.id]}
          dispatchNonce={dispatchNonces[spec.id] || 0}
          onSelect={(snap) => onSelectStation?.(snap)}
        />
      ))}
    </group>
  );
});
