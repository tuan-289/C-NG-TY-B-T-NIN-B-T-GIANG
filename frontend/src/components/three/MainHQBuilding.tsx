import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  FLOOR_THEMES,
  HQ_CENTER,
  HQ_DEPTH,
  HQ_HEIGHT,
  HQ_WIDTH,
  TOTAL_FLOORS
} from './campusLayout';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getBillboardTexture, getMarbleFloorTexture } from './proceduralTextures';

interface MainHQBuildingProps {
  activeFloor: number | null;
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
  onSelectShowroom?: () => void;
}

// === SHARED LIGHTWEIGHT GPU BUFFERS FOR 12 FLOORS (smooth FPS!) ===
const _panelGeo = new THREE.PlaneGeometry(4.4, 2.0);
const _panelMat = new THREE.MeshBasicMaterial({ color: '#FFF7E8', toneMapped: false });
const _execPanelMat = new THREE.MeshBasicMaterial({ color: '#FFECC2', toneMapped: false });
const _coolPanelMat = new THREE.MeshBasicMaterial({ color: '#EEF8FF', toneMapped: false });
const _linearMat = new THREE.MeshBasicMaterial({ color: '#FFF4DC', toneMapped: false });
const _coneGeo = new THREE.ConeGeometry(2.1, 3.9, 10, 1, true);
const _coneMat = new THREE.MeshBasicMaterial({
  color: '#FFF6E0',
  transparent: true,
  opacity: 0.06,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});

const PANEL_XS = [-15.2, -7.6, 0, 7.6, 15.2];
const PANEL_ZS = [-5.5, 4.5];

// Integrated Floor 2 EV Showroom: ALL 5 Pure BEV AT Models on circular plinths!
const SHOWROOM_EV_BAY: Array<{
  name: string;
  spec: string;
  x: number;
  z: number;
  rotY: number;
  color: string;
  variant: ProceduralCarVariant;
}> = [
  { name: 'AT S1 · Sedan', spec: '660 km · 480 HP', x: -15.0, z: 3.5, rotY: 0.25, color: '#090D14', variant: 'sedan' },
  { name: 'AT X1 · SUV', spec: '620 km · 536 HP', x: -7.6, z: 3.5, rotY: 0.14, color: '#F8FAFC', variant: 'suv' },
  { name: 'AT R1 · Supercar', spec: '540 km · 885 HP', x: 0.0, z: 4.5, rotY: 0.0, color: '#00B4D8', variant: 'coupe' },
  { name: 'AT M1 · MPV 7S', spec: '580 km · 410 HP', x: 7.6, z: 3.5, rotY: -0.14, color: '#CBD5E1', variant: 'mpv' },
  { name: 'AT T1 · Pickup', spec: '610 km · 650 HP', x: 15.0, z: 3.5, rotY: -0.25, color: '#1E293B', variant: 'pickup' },
  // Back luxury color showcase row
  { name: 'AT S1 · Silver', spec: 'Executive AWD', x: -12.0, z: -5.2, rotY: 0.18, color: '#CBD5E1', variant: 'sedan' },
  { name: 'AT X1 · Champagne', spec: 'Flagship AWD', x: -4.0, z: -5.2, rotY: 0.08, color: '#D4AF37', variant: 'suv' },
  { name: 'AT R1 · Carbon', spec: '940 HP Track', x: 4.0, z: -5.2, rotY: -0.08, color: '#090D14', variant: 'coupe' },
  { name: 'AT T1 · Ocean', spec: 'V2L 9.6 kW', x: 12.0, z: -5.2, rotY: -0.18, color: '#0369A1', variant: 'pickup' }
];

const SkyPlanter: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.24, 0]}>
      <boxGeometry args={[0.75, 0.48, 0.75]} />
      <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.3} />
    </mesh>
    <mesh position={[0, 0.96, 0]}>
      <dodecahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color="#15803D" roughness={0.85} />
    </mesh>
  </group>
);

const OfficeDeskCluster: React.FC<{
  x: number;
  z: number;
  deskColor?: string;
  accent?: string;
}> = ({ x, z, deskColor = '#F1F5F9', accent = '#00D4FF' }) => (
  <group position={[x, 0.1, z]}>
    <mesh position={[0, 0.72, 0]}>
      <boxGeometry args={[3.4, 0.08, 1.35]} />
      <meshStandardMaterial color={deskColor} roughness={0.28} />
    </mesh>
    <mesh position={[-1.4, 0.36, 0]}>
      <boxGeometry args={[0.1, 0.72, 1.1]} />
      <meshStandardMaterial color="#334155" metalness={0.6} />
    </mesh>
    <mesh position={[1.4, 0.36, 0]}>
      <boxGeometry args={[0.1, 0.72, 1.1]} />
      <meshStandardMaterial color="#334155" metalness={0.6} />
    </mesh>
    {[-0.85, 0.85].map((mx) => (
      <mesh key={mx} position={[mx, 1.04, -0.2]}>
        <boxGeometry args={[0.92, 0.42, 0.04]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.2} />
      </mesh>
    ))}
    {[-0.85, 0.85].map((cx) => (
      <mesh key={`ch-${cx}`} position={[cx, 0.45, 0.92]}>
        <boxGeometry args={[0.56, 0.78, 0.56]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} />
      </mesh>
    ))}
  </group>
);

/**
 * Rear panoramic glass elevator rising all 12 floors.
 */
const PanoramicElevator: React.FC<{ visibleTop: number; night: boolean }> = ({
  visibleTop,
  night
}) => {
  const cabinRef = useRef<THREE.Group>(null);
  const maxTravel = Math.max(0.2, visibleTop - 3.8);

  useFrame(({ clock }) => {
    if (!cabinRef.current || document.hidden) return;
    const wave = (Math.sin(clock.elapsedTime * 0.25) + 1) * 0.5;
    cabinRef.current.position.y = 1.6 + wave * maxTravel;
  });

  const shaftZ = -HQ_DEPTH / 2 - 1.6;
  return (
    <group position={[0, 0, shaftZ]}>
      {[-3.2, 3.2].map((x) =>
        [-1.4, 1.4].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, visibleTop / 2, z]}>
            <boxGeometry args={[0.32, visibleTop, 0.32]} />
            <meshStandardMaterial color="#24354C" metalness={0.82} roughness={0.2} />
          </mesh>
        ))
      )}
      <mesh position={[0, visibleTop / 2, -1.4]} renderOrder={5}>
        <planeGeometry args={[6.2, visibleTop]} />
        <meshPhysicalMaterial
          color="#BAE6FD"
          transparent
          opacity={night ? 0.14 : 0.15}
          roughness={0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[-3.1, 3.1].map((x) => (
        <mesh key={x} position={[x, visibleTop / 2, -1.46]}>
          <boxGeometry args={[0.12, visibleTop, 0.1]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.2 : 1.0} />
        </mesh>
      ))}
      <group ref={cabinRef} position={[0, 2.0, 0]}>
        <mesh>
          <boxGeometry args={[4.4, 2.9, 2.1]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#FFF3D6' : '#000000'} emissiveIntensity={night ? 0.4 : 0} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.1, -1.07]}>
          <planeGeometry args={[3.8, 2.0]} />
          <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={night ? 2.6 : 1.2} />
        </mesh>
      </group>
    </group>
  );
};

export const MainHQBuilding: React.FC<MainHQBuildingProps> = ({
  activeFloor,
  facadeVisible,
  night,
  sunset,
  onSelectShowroom
}) => {
  const lightMarble = useMemo(() => getMarbleFloorTexture('light'), []);
  const lobbyBanner = useMemo(
    () =>
      getBillboardTexture(
        'NGUYỄN ANH TUẤN MOTORS',
        'DRIVE THE FUTURE · AT S1 · X1 · R1 · M1 · T1',
        '#090D14',
        '#0C3558',
        '#38E8FF'
      ),
    []
  );
  const cmdTex = useMemo(
    () =>
      getBillboardTexture(
        'HỘI ĐỒNG TẬP ĐOÀN',
        'CHỦ TỊCH NGUYỄN ANH TUẤN · 41 NHÂN SỰ',
        '#090D14',
        '#172554',
        '#FDE68A'
      ),
    []
  );

  const allFloors = Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1);
  const floorsToRender = activeFloor ? [activeFloor] : allFloors;
  const visibleTop = activeFloor ? activeFloor * FLOOR_HEIGHT : HQ_HEIGHT;
  const glassOpacity = night ? 0.10 : sunset ? 0.10 : 0.08;

  return (
    <group position={HQ_CENTER} name="at-motors-headquarters-12f">
      {/* Grand Sculpted Titanium & Granite Podium Plinth */}
      <mesh position={[0, -0.06, 1.5]} receiveShadow castShadow>
        <boxGeometry args={[HQ_WIDTH + 6.0, 0.18, HQ_DEPTH + 7.5]} />
        <meshStandardMaterial color="#1E293B" emissive={night ? '#0E2440' : '#000000'} emissiveIntensity={night ? 0.3 : 0} roughness={0.42} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0.06, HQ_DEPTH / 2 + 5.2]}>
        <boxGeometry args={[HQ_WIDTH + 6.2, 0.1, 0.18]} />
        <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.2 : 0.7} />
      </mesh>

      {/* Rear Panoramic Glass Elevator */}
      <PanoramicElevator visibleTop={visibleTop} night={night} />

      {/* Sweeping Sculptural Titanium Side Fins (iconic curved automotive architecture!) */}
      {!activeFloor &&
        [-1, 1].map((side) => (
          <group key={`fin-${side}`} position={[side * (HQ_WIDTH / 2 + 1.0), 0, 0]}>
            <mesh position={[0, HQ_HEIGHT / 2, 2.0]}>
              <boxGeometry args={[1.1, HQ_HEIGHT + 2.4, 2.4]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.86} roughness={0.18} />
            </mesh>
            <mesh position={[side * 0.58, HQ_HEIGHT / 2, 3.22]}>
              <boxGeometry args={[0.16, HQ_HEIGHT + 2.6, 0.16]} />
              <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.8 : 1.0} />
            </mesh>
            {/* Diagonal sculpted lower wing */}
            <mesh position={[side * 0.4, 5.2, 7.6]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.7, 10.6, 2.2]} />
              <meshStandardMaterial color="#D4AF37" emissive={night ? '#B48A28' : '#000000'} emissiveIntensity={night ? 0.4 : 0} metalness={0.9} roughness={0.16} />
            </mesh>
          </group>
        ))}

      {/* Balanced Low-Decay Interior Lighting across ALL 12 Floors (ONLY 3 pointLights for 52.8m tower!) */}
      {activeFloor ? (
        <pointLight
          position={[0, (activeFloor - 1) * FLOOR_HEIGHT + 3.2, 2.0]}
          intensity={night ? 52 : 20}
          distance={46}
          decay={0.85}
          color={activeFloor === 12 || activeFloor === 10 ? '#FFEEC4' : '#FFF6E8'}
        />
      ) : (
        <>
          <pointLight position={[0, 7.2, 3.0]} intensity={night ? 58 : 22} distance={54} decay={0.85} color="#FFF8EC" />
          <pointLight position={[0, 26.5, 2.5]} intensity={night ? 52 : 18} distance={56} decay={0.85} color="#FFF5E1" />
          <pointLight position={[0, 47.0, 2.5]} intensity={night ? 56 : 18} distance={54} decay={0.85} color="#FFEEC2" />
        </>
      )}

      {/* === RENDER ALL 12 ARCHITECTURAL FLOORS === */}
      {floorsToRender.map((floor) => {
        const y0 = (floor - 1) * FLOOR_HEIGHT;
        const theme = FLOOR_THEMES[floor] || FLOOR_THEMES[1];
        const midY = y0 + FLOOR_HEIGHT / 2;
        const isLobby = floor === 1;
        const isShowroom = floor === 2;
        const isBoardroom = floor === 10;
        const isChairman = floor === 12;
        const cantilever = floor >= 10 ? 1.6 : 0; // Dramatic stepped luxury crown!
        const wFloor = HQ_WIDTH + cantilever;
        const dFloor = HQ_DEPTH + cantilever;
        const pMat = isChairman || isBoardroom ? _execPanelMat : isShowroom ? _coolPanelMat : _panelMat;

        return (
          <group key={floor} name={`hq-floor-${floor}`}>
            {/* Floor Slab (pearl marble on Lobby & Showroom, crisp bright bounce on offices!) */}
            <mesh position={[0, y0 - 0.04, 0]} receiveShadow>
              <boxGeometry args={[wFloor, 0.22, dFloor]} />
              <meshPhysicalMaterial
                map={isLobby || isShowroom ? lightMarble : undefined}
                color={isLobby || isShowroom ? '#E8EEF5' : isChairman ? '#E5DAC8' : '#CBD5E1'}
                emissive={isChairman || isBoardroom ? '#FFE8BA' : isShowroom ? '#EEF8FF' : '#FFF4DC'}
                emissiveIntensity={night ? (isShowroom ? 0.36 : 0.24) : 0.08}
                roughness={isLobby || isShowroom ? 0.14 : 0.36}
                metalness={isLobby || isShowroom ? 0.18 : 0.1}
                clearcoat={isLobby || isShowroom ? 0.85 : 0}
              />
            </mesh>

            {/* Satin-white illuminated ceiling underside */}
            <mesh position={[0, y0 + FLOOR_HEIGHT - 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[wFloor - 0.5, dFloor - 0.5]} />
              <meshStandardMaterial
                color="#F1F5F9"
                emissive={isChairman || isBoardroom ? '#FFEEC4' : isShowroom ? '#F0FAFF' : '#FFF6E5'}
                emissiveIntensity={night ? 0.58 : 0.16}
              />
            </mesh>

            {/* Overhead 4200K LED Softbox Grid (shared GPU buffers — 10 panels per floor!) */}
            {PANEL_ZS.map((pz) =>
              PANEL_XS.map((px) => (
                <mesh
                  key={`p-${floor}-${px}-${pz}`}
                  geometry={_panelGeo}
                  material={pMat}
                  position={[px, y0 + FLOOR_HEIGHT - 0.19, pz]}
                  rotation={[Math.PI / 2, 0, 0]}
                />
              ))
            )}

            {/* Architectural Spandrel Fascia + Electric-Blue LED Ribbon */}
            <group position={[0, y0 + 0.06, 0]}>
              <mesh position={[0, 0, dFloor / 2 + 0.12]}>
                <boxGeometry args={[wFloor + 0.55, 0.52, 0.36]} />
                <meshStandardMaterial color={theme.primary} emissive={night ? theme.primary : '#000000'} emissiveIntensity={night ? 0.42 : 0} metalness={0.62} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.2, dFloor / 2 + 0.32]}>
                <boxGeometry args={[wFloor + 0.6, 0.12, 0.08]} />
                <meshStandardMaterial color={theme.led} emissive={theme.led} emissiveIntensity={night ? 3.8 : 1.0} />
              </mesh>
              <mesh position={[0, -0.18, dFloor / 2 + 0.31]}>
                <boxGeometry args={[wFloor + 0.6, 0.09, 0.07]} />
                <meshStandardMaterial color={theme.accent} emissive={theme.accent} emissiveIntensity={night ? 1.8 : 0.25} metalness={0.88} />
              </mesh>
            </group>

            {/* Bright Architectural Back Wall */}
            <mesh position={[0, midY, -dFloor / 2 + 0.16]} receiveShadow>
              <boxGeometry args={[wFloor - 0.6, FLOOR_HEIGHT - 0.22, 0.28]} />
              <meshStandardMaterial
                color="#D5DFEA"
                emissive="#FFF5E1"
                emissiveIntensity={night ? 0.28 : 0.06}
                roughness={0.48}
              />
            </mesh>

            {/* === FLOOR 1: GRAND ATRIUM LOBBY === */}
            {isLobby && (
              <group position={[0, y0, 0]}>
                <mesh position={[0, 2.2, -dFloor / 2 + 0.42]}>
                  <planeGeometry args={[18.0, 3.6]} />
                  <meshStandardMaterial map={lobbyBanner} emissive="#FFFFFF" emissiveMap={lobbyBanner} emissiveIntensity={night ? 1.4 : 0.75} />
                </mesh>
                {/* Reception counter + 3D AT emblem */}
                <mesh position={[0, 0.65, -7.2]}>
                  <boxGeometry args={[9.0, 1.2, 1.6]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.2} />
                </mesh>
                <mesh position={[0, 1.28, -7.2]}>
                  <boxGeometry args={[9.2, 0.08, 1.75]} />
                  <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.14} />
                </mesh>
                <ATLogo3D position={[0, 2.2, -6.3]} scale={0.5} night={night} />
                {/* Rotating Hero AT R1 Electric Supercar inside Lobby */}
                <group position={[0, 0.12, 3.0]}>
                  <mesh>
                    <cylinderGeometry args={[3.4, 3.6, 0.16, 40]} />
                    <meshPhysicalMaterial color="#090D14" roughness={0.14} metalness={0.5} clearcoat={1} />
                  </mesh>
                  <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[3.25, 3.45, 40]} />
                    <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.0 : 1.0} />
                  </mesh>
                  <CarModel3D position={[0, 0.12, 0]} color="#00B4D8" variant="coupe" scale={0.98} rotateSlowly headlightsOn={night} />
                </group>
                {/* VIP Lobby Sofas */}
                {[-12.5, 12.5].map((sx) => (
                  <group key={sx} position={[sx, 0.1, 4.0]}>
                    <mesh position={[0, 0.4, 0]}>
                      <boxGeometry args={[4.4, 0.56, 1.2]} />
                      <meshStandardMaterial color="#0F766E" roughness={0.7} />
                    </mesh>
                    <mesh position={[0, 0.34, 1.5]}>
                      <boxGeometry args={[2.2, 0.36, 0.9]} />
                      <meshStandardMaterial color="#D4AF37" metalness={0.88} roughness={0.18} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}

            {/* === FLOOR 2: INTEGRATED MEGA EV SHOWROOM (ALL 5 PURE BEV AT MODELS!) === */}
            {isShowroom && (
              <group
                position={[0, y0, 0]}
                onClick={(e) => {
                  if (onSelectShowroom) {
                    e.stopPropagation();
                    onSelectShowroom();
                  }
                }}
              >
                <mesh position={[0, 2.2, -dFloor / 2 + 0.42]}>
                  <planeGeometry args={[22.0, 3.4]} />
                  <meshStandardMaterial map={lobbyBanner} emissive="#FFFFFF" emissiveMap={lobbyBanner} emissiveIntensity={night ? 1.5 : 0.75} />
                </mesh>
                {SHOWROOM_EV_BAY.map((ev) => (
                  <group key={ev.name} position={[ev.x, 0.08, ev.z]}>
                    {/* Individual circular EV display plinth */}
                    <mesh>
                      <cylinderGeometry args={[2.55, 2.75, 0.12, 24]} />
                      <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <ringGeometry args={[2.45, 2.6, 24]} />
                      <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 2.6 : 0.8} />
                    </mesh>
                    <CarModel3D
                      position={[0, 0.08, 0]}
                      rotation={[0, ev.rotY, 0]}
                      color={ev.color}
                      variant={ev.variant}
                      scale={0.88}
                      headlightsOn={night}
                      rotateSlowly={ev.name.includes('AT R1 · Supercar')}
                    />
                    {night && (
                      <mesh geometry={_coneGeo} material={_coneMat} position={[0, 2.25, 0]} />
                    )}
                  </group>
                ))}
                {/* Showroom Consultation & Contract Desks */}
                {[-16.8, 16.8].map((dx) => (
                  <OfficeDeskCluster key={`sd-${dx}`} x={dx} z={-5.0} deskColor="#F8FAFC" accent="#00D4FF" />
                ))}
              </group>
            )}

            {/* === FLOORS 3–9 & 11: FURNISHED MODERN CORPORATE OFFICES === */}
            {((floor >= 3 && floor <= 9) || floor === 11) && (
              <group position={[0, y0, 0]}>
                {[-13.5, -4.5, 4.5, 13.5].map((dx) => (
                  <OfficeDeskCluster
                    key={`od-${floor}-${dx}`}
                    x={dx}
                    z={floor === 8 ? -4.5 : 2.2}
                    deskColor={floor === 11 ? '#5C3A21' : '#F1F5F9'}
                    accent={theme.led}
                  />
                ))}
                {/* Floor 8 Staff Lounge / Pantry Bar */}
                {floor === 8 && (
                  <mesh position={[0, 0.6, 5.5]}>
                    <boxGeometry args={[12.0, 1.1, 1.6]} />
                    <meshStandardMaterial color="#7C4A2D" roughness={0.4} />
                  </mesh>
                )}
              </group>
            )}

            {/* === FLOOR 10: GRAND 42-SEAT EXECUTIVE BOARDROOM === */}
            {isBoardroom && (
              <group position={[0, y0, 0]}>
                <mesh position={[0, 0.78, 0]}>
                  <boxGeometry args={[28.0, 0.14, 5.4]} />
                  <meshStandardMaterial color="#5C341E" roughness={0.2} metalness={0.2} />
                </mesh>
                <mesh position={[0, 0.36, 0]}>
                  <boxGeometry args={[24.0, 0.72, 2.8]} />
                  <meshStandardMaterial color="#090D14" metalness={0.6} />
                </mesh>
                <mesh position={[0, 2.15, -dFloor / 2 + 0.45]}>
                  <planeGeometry args={[18.0, 3.2]} />
                  <meshStandardMaterial map={cmdTex} emissive="#FFFFFF" emissiveMap={cmdTex} emissiveIntensity={night ? 1.5 : 0.8} />
                </mesh>
                {/* Chairman Head Chair */}
                <mesh position={[-15.6, 0.7, 0]}>
                  <boxGeometry args={[0.9, 1.3, 0.9]} />
                  <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.22} />
                </mesh>
              </group>
            )}

            {/* === FLOOR 12: CHAIRMAN NGUYỄN ANH TUẤN SUITE === */}
            {isChairman && (
              <group position={[0, y0, 0]}>
                <mesh position={[0, 0.82, -2.5]}>
                  <boxGeometry args={[6.4, 0.16, 2.4]} />
                  <meshStandardMaterial color="#4A2B16" roughness={0.2} metalness={0.25} />
                </mesh>
                <mesh position={[0, 0.38, -2.5]}>
                  <boxGeometry args={[5.6, 0.76, 1.8]} />
                  <meshStandardMaterial color="#090D14" metalness={0.75} />
                </mesh>
                <mesh position={[0, 2.15, -dFloor / 2 + 0.45]}>
                  <planeGeometry args={[16.0, 3.1]} />
                  <meshStandardMaterial map={cmdTex} emissive="#FFFFFF" emissiveMap={cmdTex} emissiveIntensity={night ? 1.5 : 0.85} />
                </mesh>
                <ATLogo3D position={[-13.5, 2.2, -dFloor / 2 + 0.8]} scale={0.75} night={night} />
                <group position={[11.5, 0.1, 3.0]}>
                  <mesh position={[0, 0.42, 0]}>
                    <boxGeometry args={[5.0, 0.6, 1.4]} />
                    <meshStandardMaterial color="#1E293B" roughness={0.65} />
                  </mesh>
                  <mesh position={[0, 0.35, 1.8]}>
                    <boxGeometry args={[2.6, 0.36, 1.1]} />
                    <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.16} />
                  </mesh>
                </group>
              </group>
            )}

            {/* Structural Columns + Floor Number Plaque */}
            {[-wFloor / 2 + 0.35, -7.5, 7.5, wFloor / 2 - 0.35].map((cx) =>
              [-dFloor / 2 + 0.35, dFloor / 2 - 0.35].map((cz) => (
                <mesh key={`col-${cx}-${cz}`} position={[cx, midY, cz]}>
                  <boxGeometry args={[0.42, FLOOR_HEIGHT, 0.42]} />
                  <meshStandardMaterial color="#27364A" metalness={0.78} roughness={0.22} />
                </mesh>
              ))
            )}
            <Text position={[-wFloor / 2 + 1.4, midY, dFloor / 2 + 0.34]} fontSize={0.62} color={theme.led} anchorX="center" anchorY="middle" fontWeight="bold">
              {theme.label}
            </Text>

            {/* Sky-Garden Balcony on Floor 8 */}
            {floor === 8 && (
              <group position={[0, y0 + 0.1, dFloor / 2 + 1.5]}>
                <mesh>
                  <boxGeometry args={[22.0, 0.22, 2.8]} />
                  <meshStandardMaterial color="#334155" roughness={0.4} />
                </mesh>
                <SkyPlanter position={[-8.5, 0.12, 0.4]} scale={1.1} />
                <SkyPlanter position={[-3.0, 0.12, 0.4]} scale={0.95} />
                <SkyPlanter position={[3.0, 0.12, 0.4]} scale={0.95} />
                <SkyPlanter position={[8.5, 0.12, 0.4]} scale={1.1} />
              </group>
            )}

            {/* Ultra-clear Curtain-Wall Glass */}
            {facadeVisible && (
              <group name={`hq-glass-${floor}`}>
                <mesh position={[0, midY + 0.1, dFloor / 2 + 0.04]} renderOrder={6}>
                  <planeGeometry args={[wFloor - 0.5, FLOOR_HEIGHT - 0.56]} />
                  <meshPhysicalMaterial
                    color="#CFE9FA"
                    transparent
                    opacity={glassOpacity}
                    roughness={0.04}
                    metalness={0.14}
                    clearcoat={1}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {[-1, 1].map((side) => (
                  <mesh
                    key={side}
                    position={[side * (wFloor / 2 + 0.03), midY + 0.1, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                    renderOrder={6}
                  >
                    <planeGeometry args={[dFloor - 0.5, FLOOR_HEIGHT - 0.56]} />
                    <meshPhysicalMaterial
                      color="#CFE9FA"
                      transparent
                      opacity={glassOpacity}
                      roughness={0.04}
                      metalness={0.14}
                      clearcoat={1}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}

      {/* Grand Automated Ground Entrance Canopy */}
      {(!activeFloor || activeFloor === 1) && (
        <group position={[0, 0, HQ_DEPTH / 2 + 3.2]}>
          <mesh position={[0, 4.4, 0]}>
            <boxGeometry args={[18.0, 0.38, 6.2]} />
            <meshStandardMaterial color="#1E293B" emissive={night ? '#0E2440' : '#000000'} emissiveIntensity={night ? 0.45 : 0} metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0, 4.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[17.2, 5.6]} />
            <meshStandardMaterial color="#F8FAFC" emissive="#FFF5E1" emissiveIntensity={night ? 0.72 : 0.2} />
          </mesh>
          <mesh position={[0, 4.22, 3.12]}>
            <boxGeometry args={[18.2, 0.14, 0.12]} />
            <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 4.0 : 1.2} />
          </mesh>
          <mesh material={_linearMat} position={[0, 4.16, 0]}>
            <boxGeometry args={[15.6, 0.06, 0.4]} />
          </mesh>
          {[-7.6, 7.6].map((x) => (
            <mesh key={x} position={[x, 2.2, 2.4]}>
              <cylinderGeometry args={[0.26, 0.34, 4.4, 18]} />
              <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.14} />
            </mesh>
          ))}
          <Text position={[0, 5.0, 3.1]} fontSize={0.78} color="#FFF3C4" anchorX="center" anchorY="middle" fontWeight="bold">
            NGUYỄN ANH TUẤN MOTORS
          </Text>
        </group>
      )}

      {/* === ICONIC ROOFTOP CROWN + 3D METALLIC AT LOGO + GIANT SIGN === */}
      {!activeFloor && (
        <group position={[0, HQ_HEIGHT, 0]} name="hq-rooftop-crown">
          <mesh position={[0, 0.4, 0]}>
            <boxGeometry args={[HQ_WIDTH + 3.2, 0.85, HQ_DEPTH + 3.2]} />
            <meshStandardMaterial color="#1E293B" emissive={night ? '#0E2440' : '#000000'} emissiveIntensity={night ? 0.45 : 0} metalness={0.76} roughness={0.2} />
          </mesh>
          {/* Glowing electric-blue & champagne perimeter halo */}
          <mesh position={[0, 0.84, (HQ_DEPTH + 3.2) / 2 + 0.06]}>
            <boxGeometry args={[HQ_WIDTH + 3.4, 0.22, 0.16]} />
            <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 4.4 : 1.2} />
          </mesh>
          <mesh position={[0, 0.84, -(HQ_DEPTH + 3.2) / 2 - 0.06]}>
            <boxGeometry args={[HQ_WIDTH + 3.4, 0.22, 0.16]} />
            <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 3.8 : 1.0} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * ((HQ_WIDTH + 3.2) / 2 + 0.06), 0.84, 0]}>
              <boxGeometry args={[0.16, 0.22, HQ_DEPTH + 3.4]} />
              <meshStandardMaterial color="#FDE68A" emissive="#D4AF37" emissiveIntensity={night ? 3.6 : 0.8} />
            </mesh>
          ))}
          {/* Rooftop 3D AT Metallic Emblem Beacon */}
          <ATLogo3D position={[0, 6.2, (HQ_DEPTH + 3.2) / 2 - 0.8]} scale={2.1} night={night} />
          {/* Rooftop Signboard */}
          <group position={[0, 2.5, (HQ_DEPTH + 3.2) / 2 - 0.2]}>
            <mesh>
              <boxGeometry args={[36.0, 2.9, 0.65]} />
              <meshStandardMaterial color="#090D14" emissive={night ? '#0C2B47' : '#000000'} emissiveIntensity={night ? 0.65 : 0} metalness={0.82} roughness={0.2} />
            </mesh>
            <mesh position={[0, 1.48, 0]}>
              <boxGeometry args={[36.4, 0.16, 0.72]} />
              <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 4.4 : 1.2} />
            </mesh>
            <mesh position={[0, -1.48, 0]}>
              <boxGeometry args={[36.4, 0.16, 0.72]} />
              <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 3.6 : 0.9} />
            </mesh>
            <Text position={[0, 0.25, 0.38]} fontSize={1.72} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
              NGUYỄN ANH TUẤN MOTORS
            </Text>
            <Text position={[0, -0.78, 0.38]} fontSize={0.5} color="#38E8FF" anchorX="center" anchorY="middle" letterSpacing={0.2}>
              DRIVE THE FUTURE · HEADQUARTERS
            </Text>
          </group>
        </group>
      )}
    </group>
  );
};
