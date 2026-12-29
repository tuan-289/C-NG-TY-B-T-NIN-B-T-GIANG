import React, { useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  SHOWROOM_CENTER,
  SHOWROOM_DEPTH,
  SHOWROOM_HEIGHT,
  SHOWROOM_LEVEL_HEIGHT,
  SHOWROOM_WIDTH
} from './campusLayout';
import { getBillboardTexture, getMarbleFloorTexture } from './proceduralTextures';
import { FacilityStaffGroup, FacilityStaffSpec } from './FacilityStaff3D';

interface LuxuryShowroomProps {
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
}

const SHOWROOM_STAFF: FacilityStaffSpec[] = [
  { id: 'sr-rec', position: [-15.5, 0.08, -11.4], rotationY: 0, suitColor: '#0B1F3A', pantsColor: '#0F172A', hairColor: '#2E1A16', female: true, role: 'consult' },
  { id: 'sr-adv1', position: [-19.4, 0.08, -4.4], rotationY: Math.PI / 2, suitColor: '#1E3A5F', pantsColor: '#0F172A', hairColor: '#1C1917', role: 'sit' },
  { id: 'sr-adv2', position: [19.4, 0.08, -4.4], rotationY: -Math.PI / 2, suitColor: '#0B1F3A', pantsColor: '#0F172A', hairColor: '#3B2314', female: true, role: 'sit' },
  { id: 'sr-sp1', position: [-12.8, 0.08, 2.6], rotationY: 0.9, suitColor: '#1E293B', pantsColor: '#090D16', hairColor: '#18181B', role: 'consult' },
  { id: 'sr-sp2', position: [0.0, 0.08, 5.2], rotationY: -0.4, suitColor: '#0F3D3E', pantsColor: '#090D16', hairColor: '#4A2C2A', female: true, role: 'consult' },
  { id: 'sr-sp3', position: [12.8, 0.08, 6.2], rotationY: -0.8, suitColor: '#0B1F3A', pantsColor: '#090D16', hairColor: '#27272A', role: 'consult' },
  { id: 'sr-cus1', position: [4.2, 0.08, 10.6], rotationY: 1.1, suitColor: '#7C2D12', pantsColor: '#1E293B', hairColor: '#1E1B18', role: 'browse' },
  { id: 'sr-mgr', position: [-5.0, SHOWROOM_LEVEL_HEIGHT + 0.16, 1.0], rotationY: 0.2, suitColor: '#111827', pantsColor: '#090D16', hairColor: '#1C1917', role: 'consult' }
];

// Shared lightweight materials & geometry for overhead LED softboxes & soft light cones (zero lag!)
const _panelGeo = new THREE.PlaneGeometry(4.4, 2.6);
const _panelMat = new THREE.MeshBasicMaterial({ color: '#FFF7E8', toneMapped: false });
const _barMat = new THREE.MeshBasicMaterial({ color: '#FFF4DC', toneMapped: false });
const _coneGeo = new THREE.ConeGeometry(2.35, 5.6, 12, 1, true);
const _coneMat = new THREE.MeshBasicMaterial({
  color: '#FFF6E0',
  transparent: true,
  opacity: 0.075,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});

// Exact showcase car XZ coordinates for dedicated overhead spotlights
const L1_BACK_XS = [-16.5, -10.0, -3.4, 3.4, 10.0, 16.5];
const L2_CAR_XS = [-17.0, -12.0, -7.0, -2.0, 3.0, 8.0, 13.0, 17.8];

const ShowroomPlant: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.34, 0]}>
      <cylinderGeometry args={[0.38, 0.28, 0.68, 12]} />
      <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.2} />
    </mesh>
    <mesh position={[0, 1.55, 0]}>
      <dodecahedronGeometry args={[0.58, 1]} />
      <meshStandardMaterial color="#16A34A" roughness={0.78} />
    </mesh>
  </group>
);

const ConsultationDesk: React.FC<{ position: [number, number, number]; rotY?: number }> = ({
  position,
  rotY = 0
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.72, 0]}>
      <boxGeometry args={[1.6, 0.07, 0.85]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
    </mesh>
    <mesh position={[0, 0.36, 0]}>
      <boxGeometry args={[1.35, 0.68, 0.1]} />
      <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.3} />
    </mesh>
    <mesh position={[0, 1.0, -0.18]}>
      <boxGeometry args={[0.65, 0.38, 0.04]} />
      <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={1.1} />
    </mesh>
  </group>
);

export const LuxuryShowroom: React.FC<LuxuryShowroomProps> = ({
  facadeVisible,
  night
}) => {
  // Bright pearl-alabaster marble floor like real Mercedes-Benz / Porsche / BMW flagship dealers!
  const lightMarble = useMemo(() => getMarbleFloorTexture('light'), []);
  const ledBanner = useMemo(
    () =>
      getBillboardTexture(
        'ANH TUẤN AUTO',
        'FLAGSHIP SHOWROOM · 22 SIÊU XE CHÍNH HÃNG',
        '#0C2340',
        '#115E59',
        '#FDE68A'
      ),
    []
  );
  const glassOpacity = night ? 0.11 : 0.09;

  return (
    <group position={SHOWROOM_CENTER} name="mega-luxury-showroom">
      {/* === BRIGHT POLISHED PEARL-MARBLE LEVEL 1 FLOOR (reflects showroom light!) === */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[SHOWROOM_WIDTH, 0.14, SHOWROOM_DEPTH]} />
        <meshPhysicalMaterial
          map={lightMarble}
          color="#E6ECF2"
          emissive="#FFF5E1"
          emissiveIntensity={night ? 0.34 : 0.12}
          roughness={0.14}
          metalness={0.16}
          clearcoat={0.9}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {/* Glowing champagne & cyan floor perimeter curb */}
      <mesh position={[0, 0.06, SHOWROOM_DEPTH / 2 + 0.16]}>
        <boxGeometry args={[SHOWROOM_WIDTH + 0.6, 0.16, 0.28]} />
        <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 1.9 : 0.3} metalness={0.85} roughness={0.18} />
      </mesh>

      {/* === LEVEL 2 MEZZANINE GALLERY (bright pearl floor + crisp illuminated underside ceiling!) === */}
      <group position={[0, SHOWROOM_LEVEL_HEIGHT, -3.6]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[SHOWROOM_WIDTH - 0.8, 0.28, SHOWROOM_DEPTH - 8.6]} />
          <meshPhysicalMaterial
            map={lightMarble}
            color="#E8EEF5"
            emissive="#FFF5E1"
            emissiveIntensity={night ? 0.34 : 0.12}
            roughness={0.14}
            metalness={0.14}
            clearcoat={0.85}
          />
        </mesh>
        {/* Bright satin-white ceiling soffit underneath mezzanine */}
        <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[SHOWROOM_WIDTH - 1.2, SHOWROOM_DEPTH - 9.0]} />
          <meshStandardMaterial color="#F1F5F9" emissive="#FFF4DC" emissiveIntensity={night ? 0.48 : 0.18} />
        </mesh>
        {/* Glass balustrade */}
        <mesh position={[0, 0.68, (SHOWROOM_DEPTH - 8.6) / 2]} renderOrder={5}>
          <boxGeometry args={[SHOWROOM_WIDTH - 1.2, 1.05, 0.08]} />
          <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.2} roughness={0.05} clearcoat={1} depthWrite={false} />
        </mesh>
        <mesh position={[0, 1.2, (SHOWROOM_DEPTH - 8.6) / 2]}>
          <boxGeometry args={[SHOWROOM_WIDTH - 1.1, 0.08, 0.1]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.9} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.02, (SHOWROOM_DEPTH - 8.6) / 2 + 0.06]}>
          <boxGeometry args={[SHOWROOM_WIDTH - 0.8, 0.14, 0.08]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.2 : 1.0} />
        </mesh>
      </group>

      {/* Grand Staircase to Level 2 (with subtle glowing step risers!) */}
      <group position={[SHOWROOM_WIDTH / 2 - 2.8, 0.1, 6.4]}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i} position={[0, i * 0.58 + 0.29, -i * 0.72]}>
            <boxGeometry args={[3.2, 0.14, 0.78]} />
            <meshStandardMaterial
              color="#CBD5E1"
              emissive="#FFF3D6"
              emissiveIntensity={night ? 0.22 : 0.05}
              metalness={0.35}
              roughness={0.28}
            />
          </mesh>
        ))}
      </group>

      {/* === BRIGHT ARCHITECTURAL REAR WALL (no longer absorbing light!) === */}
      <group position={[0, SHOWROOM_HEIGHT / 2, -SHOWROOM_DEPTH / 2 + 0.22]}>
        <mesh receiveShadow>
          <boxGeometry args={[SHOWROOM_WIDTH, SHOWROOM_HEIGHT, 0.44]} />
          <meshStandardMaterial
            color="#D7E0EA"
            emissive="#FFF4E0"
            emissiveIntensity={night ? 0.26 : 0.08}
            roughness={0.48}
            metalness={0.12}
          />
        </mesh>
        {/* Subtle vertical architectural accent slats */}
        {[-14, -12.5, 12.5, 14].map((x) => (
          <mesh key={x} position={[x, 0, 0.24]}>
            <boxGeometry args={[0.35, SHOWROOM_HEIGHT - 1.2, 0.1]} />
            <meshStandardMaterial color="#926239" roughness={0.5} />
          </mesh>
        ))}
        {/* Giant Illuminated Brand Screen */}
        <mesh position={[0, 1.3, 0.28]}>
          <planeGeometry args={[21.5, 6.4]} />
          <meshStandardMaterial
            map={ledBanner}
            emissive="#FFFFFF"
            emissiveMap={ledBanner}
            emissiveIntensity={night ? 1.4 : 0.8}
          />
        </mesh>
        {/* Left Accessory Display Wall */}
        <group position={[-17.2, -3.5, 0.52]}>
          <mesh>
            <boxGeometry args={[5.4, 3.6, 0.6]} />
            <meshStandardMaterial color="#1E293B" emissive="#1E3A5F" emissiveIntensity={0.25} roughness={0.32} />
          </mesh>
          {[-1.7, 0, 1.7].map((wx) => (
            <mesh key={wx} position={[wx, 0.6, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 0.16, 16]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.95} roughness={0.12} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Structural Steel Columns (slender satin charcoal with soft LED edge trim) */}
      {[-SHOWROOM_WIDTH / 2 + 0.4, -11, 0, 11, SHOWROOM_WIDTH / 2 - 0.4].map((cx) =>
        [-SHOWROOM_DEPTH / 2 + 0.4, SHOWROOM_DEPTH / 2 - 0.4].map((cz) => (
          <group key={`${cx}-${cz}`} position={[cx, SHOWROOM_HEIGHT / 2, cz]}>
            <mesh>
              <boxGeometry args={[0.42, SHOWROOM_HEIGHT, 0.42]} />
              <meshStandardMaterial color="#27364A" metalness={0.78} roughness={0.24} />
            </mesh>
            {cz > 0 && (
              <mesh position={[0, 0, 0.24]}>
                <boxGeometry args={[0.08, SHOWROOM_HEIGHT - 0.6, 0.06]} />
                <meshStandardMaterial color="#FFF3D6" emissive="#FDE68A" emissiveIntensity={night ? 2.4 : 0.6} />
              </mesh>
            )}
          </group>
        ))
      )}

      {/* Bright Reception Desk */}
      <group position={[-15.5, 0.08, -10.2]}>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[6.2, 1.18, 1.3]} />
          <meshStandardMaterial color="#F8FAFC" emissive="#FFF7E6" emissiveIntensity={night ? 0.25 : 0} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[6.4, 0.09, 1.44]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.92} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.6, 0.68]}>
          <boxGeometry args={[5.8, 0.08, 0.05]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={2.2} />
        </mesh>
      </group>

      {/* Advisory Consultation Desks */}
      <ConsultationDesk position={[-19.6, 0.08, -3.4]} rotY={Math.PI / 2} />
      <ConsultationDesk position={[19.6, 0.08, -3.4]} rotY={-Math.PI / 2} />

      {/* Celebratory VIP Delivery Zone Carpet */}
      <mesh position={[0, 0.09, 10.6]} receiveShadow>
        <boxGeometry args={[7.4, 0.03, 6.2]} />
        <meshStandardMaterial color="#991B1B" emissive={night ? '#450A0A' : '#000000'} emissiveIntensity={night ? 0.4 : 0} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.11, 10.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.5, 2.7, 36]} />
        <meshStandardMaterial color="#FDE68A" emissive="#FDE68A" emissiveIntensity={night ? 2.4 : 0.8} />
      </mesh>

      {/* VIP Lounge Sofas */}
      <group position={[16.8, 0.08, 10.2]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[3.6, 0.52, 0.95]} />
          <meshStandardMaterial color="#0F766E" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.34, 1.15]}>
          <boxGeometry args={[1.8, 0.36, 0.85]} />
          <meshStandardMaterial color="#D4AF37" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      <ShowroomPlant position={[-21.0, 0.08, -12.0]} />
      <ShowroomPlant position={[21.0, 0.08, -12.0]} />
      <ShowroomPlant position={[-21.0, 0.08, 12.0]} />

      {/* Showroom Sales, Reception, Manager & Customer 3D Staff */}
      <FacilityStaffGroup staff={SHOWROOM_STAFF} />

      {/* === REAL 4000K-4500K INTERIOR SHOWROOM LIGHTING (balanced, low decay, full coverage!) === */}
      {/* Level 1 under-mezzanine left & right (hits back row cars, reception & rear wall!) */}
      <pointLight position={[-12, 5.4, -3.5]} intensity={night ? 42 : 18} distance={36} decay={0.9} color="#FFF5E1" />
      <pointLight position={[12, 5.4, -3.5]} intensity={night ? 42 : 18} distance={36} decay={0.9} color="#FFF5E1" />
      {/* Level 1 front gallery & hero turntables */}
      <pointLight position={[0, 6.2, 8.2]} intensity={night ? 46 : 20} distance={42} decay={0.9} color="#FFF8EB" />
      {/* Level 2 VIP gallery full sweep */}
      <pointLight position={[0, 12.6, -2.5]} intensity={night ? 44 : 18} distance={46} decay={0.9} color="#FFF6E5" />

      {/* === FULL-CEILING LED SOFTBOX PANELS + DEDICATED CAR SPOTLIGHT CONES === */}
      {/* Level 1 under-mezzanine panels & soft cones over all 6 back-row cars + mid-row panels */}
      {L1_BACK_XS.map((bx) => (
        <React.Fragment key={`l1b-${bx}`}>
          <mesh geometry={_panelGeo} material={_panelMat} position={[bx, SHOWROOM_LEVEL_HEIGHT - 0.19, -7.2]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={_panelGeo} material={_panelMat} position={[bx, SHOWROOM_HEIGHT - 0.28, 1.8]} rotation={[Math.PI / 2, 0, 0]} />
          {night && (
            <>
              <mesh geometry={_coneGeo} material={_coneMat} position={[bx, 3.9, -7.2]} />
              <mesh geometry={_coneGeo} material={_coneMat} position={[bx, 7.1, 1.8]} scale={[1.0, 2.35, 1.0]} />
            </>
          )}
        </React.Fragment>
      ))}

      {/* Level 2 VIP Gallery overhead panels & soft cones over all 8 L2 cars */}
      {L2_CAR_XS.map((bx) => (
        <React.Fragment key={`l2-${bx}`}>
          <mesh geometry={_panelGeo} material={_panelMat} position={[bx, SHOWROOM_HEIGHT - 0.28, -3.5]} rotation={[Math.PI / 2, 0, 0]} scale={[0.85, 0.9, 1]} />
          {night && (
            <mesh geometry={_coneGeo} material={_coneMat} position={[bx, SHOWROOM_LEVEL_HEIGHT + 3.9, -3.5]} scale={[0.85, 1.0, 0.85]} />
          )}
        </React.Fragment>
      ))}

      {/* Front Hero Turntable Spotlight Halos + Dramatic Cones */}
      {[-9.0, 8.0].map((tx) => (
        <group key={`hero-${tx}`}>
          <mesh position={[tx, SHOWROOM_HEIGHT - 0.38, 9.2]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.45, 2.85, 32]} />
            <meshBasicMaterial color="#FFF3C4" toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[tx, SHOWROOM_HEIGHT - 0.32, 9.2]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.4, 24]} />
            <meshBasicMaterial color="#FFFBEB" toneMapped={false} />
          </mesh>
          {night && (
            <mesh geometry={_coneGeo} material={_coneMat} position={[tx, 7.1, 9.2]} scale={[1.25, 2.3, 1.25]} />
          )}
        </group>
      ))}

      {/* Full-length satin-white LED ceiling soffit runners */}
      {[-10, 0, 10].map((lz) => (
        <mesh key={`runner-${lz}`} material={_barMat} position={[0, SHOWROOM_HEIGHT - 0.22, lz]}>
          <boxGeometry args={[SHOWROOM_WIDTH - 2.4, 0.08, 0.32]} />
        </mesh>
      ))}

      {/* Glowing vertical cyan corner columns */}
      {[-SHOWROOM_WIDTH / 2 + 0.15, SHOWROOM_WIDTH / 2 - 0.15].map((sx) =>
        [-SHOWROOM_DEPTH / 2 + 0.15, SHOWROOM_DEPTH / 2 - 0.15].map((sz) => (
          <mesh key={`scol-${sx}-${sz}`} position={[sx, SHOWROOM_HEIGHT / 2, sz]}>
            <boxGeometry args={[0.18, SHOWROOM_HEIGHT, 0.18]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.8 : 1.0} />
          </mesh>
        ))
      )}

      {/* Cantilevered Roof Crown + Bright White Ceiling Underside + All-Around LEDs + Giant Sign */}
      <group position={[0, SHOWROOM_HEIGHT, 0]}>
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.8, 0.62, SHOWROOM_DEPTH + 1.8]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#0E2944' : '#000000'} emissiveIntensity={night ? 0.4 : 0} metalness={0.68} roughness={0.26} />
        </mesh>
        {/* Bright ceiling underside so top gallery glows cleanly! */}
        <mesh position={[0, -0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[SHOWROOM_WIDTH - 0.4, SHOWROOM_DEPTH - 0.4]} />
          <meshStandardMaterial color="#F1F5F9" emissive="#FFF6E5" emissiveIntensity={night ? 0.65 : 0.22} />
        </mesh>
        <mesh position={[0, 0.16, SHOWROOM_DEPTH / 2 + 0.94]}>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.9, 0.24, 0.14]} />
          <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 3.4 : 0.3} metalness={0.9} roughness={0.14} />
        </mesh>
        <mesh position={[0, 0.16, -SHOWROOM_DEPTH / 2 - 0.94]}>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.9, 0.24, 0.14]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.4 : 0.6} />
        </mesh>
        <mesh position={[0, -0.08, SHOWROOM_DEPTH / 2 + 0.9]}>
          <boxGeometry args={[SHOWROOM_WIDTH + 1.7, 0.14, 0.1]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 4.2 : 1.2} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={`sroof-${side}`} position={[side * (SHOWROOM_WIDTH / 2 + 0.94), 0.14, 0]}>
            <boxGeometry args={[0.14, 0.22, SHOWROOM_DEPTH + 1.9]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.8 : 0.8} />
          </mesh>
        ))}

        {/* Rooftop Mega Showroom Sign */}
        <group position={[0, 1.9, SHOWROOM_DEPTH / 2 + 0.4]}>
          <mesh>
            <boxGeometry args={[30.0, 2.6, 0.56]} />
            <meshStandardMaterial color="#07111F" emissive={night ? '#0F2E4E' : '#000000'} emissiveIntensity={night ? 0.65 : 0} metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0, 1.34, 0]}>
            <boxGeometry args={[30.4, 0.16, 0.64]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 4.4 : 1.2} />
          </mesh>
          <mesh position={[0, -1.34, 0]}>
            <boxGeometry args={[30.4, 0.14, 0.64]} />
            <meshStandardMaterial color="#D4AF37" emissive="#FDE68A" emissiveIntensity={night ? 3.4 : 0.8} />
          </mesh>
          <Text position={[0, 0.26, 0.34]} fontSize={1.38} color="#FFF3C4" anchorX="center" anchorY="middle" fontWeight="bold">
            ANH TUẤN AUTO SHOWROOM
          </Text>
          <Text position={[0, -0.7, 0.34]} fontSize={0.44} color="#67E8F9" anchorX="center" anchorY="middle" letterSpacing={0.14}>
            MEGA 2-STORY LUXURY PAVILION · 22 SHOWCASE BAYS
          </Text>
        </group>
      </group>

      {/* Ultra-clear Wrap-Around Glass Facade (crystal clear so interior blazes brightly!) */}
      {facadeVisible && (
        <group name="mega-showroom-glass">
          <mesh position={[0, SHOWROOM_HEIGHT / 2, SHOWROOM_DEPTH / 2 + 0.02]} renderOrder={6}>
            <planeGeometry args={[SHOWROOM_WIDTH - 0.6, SHOWROOM_HEIGHT - 0.4]} />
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
              position={[side * (SHOWROOM_WIDTH / 2 + 0.02), SHOWROOM_HEIGHT / 2, 0]}
              rotation={[0, Math.PI / 2, 0]}
              renderOrder={6}
            >
              <planeGeometry args={[SHOWROOM_DEPTH - 0.6, SHOWROOM_HEIGHT - 0.4]} />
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
};
