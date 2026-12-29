import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D } from './CarModel3D';
import { getLightPoolTexture } from './proceduralTextures';

interface HQGrandMainGate3DProps {
  pos?: [number, number, number];
  night: boolean;
  sunset?: boolean;
  vipGateOpen?: boolean;
}

// === FLAGSHIP GRAPHITE · TITANIUM · SMOKED GLASS · ELECTRIC BLUE MATERIALS ===
const _graphiteMat = new THREE.MeshStandardMaterial({ color: '#141A24', metalness: 0.68, roughness: 0.28 });
const _gunmetalMat = new THREE.MeshStandardMaterial({ color: '#242E3E', metalness: 0.72, roughness: 0.26 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#8A98AA', metalness: 0.86, roughness: 0.20 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.88, roughness: 0.22 });
const _stoneBaseMat = new THREE.MeshStandardMaterial({ color: '#2C3544', metalness: 0.22, roughness: 0.56 });
const _asphaltLaneMat = new THREE.MeshStandardMaterial({ color: '#1F2633', roughness: 0.84 });
const _stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
const _stripeAmberMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 });
const _waterMat = new THREE.MeshPhysicalMaterial({ color: '#0A4F78', roughness: 0.05, metalness: 0.24, clearcoat: 1 });
const _shrubMat = new THREE.MeshStandardMaterial({ color: '#186A3B', roughness: 0.86 });
const _smokedGlassMat = new THREE.MeshPhysicalMaterial({
  color: '#0D1E32',
  metalness: 0.35,
  roughness: 0.08,
  clearcoat: 1,
  transparent: true,
  opacity: 0.62
});
const _barrierRedMat = new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 0.35, roughness: 0.35 });
const _barrierWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35 });

/**
 * Animated Luxury Automated Boom Barrier with Reflective Red/White Striped Arm + Status Beacon
 */
const AnimatedBoomBarrier: React.FC<{
  pos: [number, number, number];
  armLength: number;
  armDir?: 1 | -1; // +1 extends +X, -1 extends -X
  openRef: React.MutableRefObject<boolean>;
  night: boolean;
}> = ({ pos, armLength, armDir = 1, openRef, night }) => {
  const pivotRef = useRef<THREE.Group>(null);
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_, delta) => {
    if (!pivotRef.current || document.hidden) return;
    const isOpen = openRef.current;
    const targetRot = isOpen ? armDir * 1.38 : 0;
    pivotRef.current.rotation.z = THREE.MathUtils.lerp(pivotRef.current.rotation.z, targetRot, Math.min(1, delta * 5.2));
    if (beaconMatRef.current) {
      beaconMatRef.current.color.set(isOpen ? '#22C55E' : '#EF4444');
    }
  });

  const segments = 5;
  const segLen = armLength / segments;

  return (
    <group position={pos}>
      {/* Sleek Graphite Access Pedestal */}
      <mesh position={[0, 0.62, 0]} material={_graphiteMat} castShadow>
        <boxGeometry args={[0.48, 1.24, 0.48]} />
      </mesh>
      <mesh position={[0, 1.26, 0]} material={_titaniumMat}>
        <boxGeometry args={[0.52, 0.1, 0.52]} />
      </mesh>
      {/* Top Status Beacon (Green = Open / Red = Closed) */}
      <mesh position={[0, 1.38, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.16, 12]} />
        <meshBasicMaterial ref={beaconMatRef} color="#EF4444" toneMapped={false} />
      </mesh>
      {/* Electric Blue Trim Accent */}
      <mesh position={[0, 0.72, 0.25]}>
        <boxGeometry args={[0.08, 0.72, 0.04]} />
        <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={night ? 2.2 : 0.6} toneMapped={false} />
      </mesh>
      {/* Pivoting Striped Aluminum Barrier Arm */}
      <group ref={pivotRef} position={[0, 1.05, 0]}>
        {Array.from({ length: segments }).map((_, i) => (
          <mesh
            key={i}
            position={[armDir * (i * segLen + segLen / 2), 0, 0]}
            material={i % 2 === 0 ? _barrierRedMat : _barrierWhiteMat}
          >
            <boxGeometry args={[segLen - 0.02, 0.13, 0.09]} />
          </mesh>
        ))}
        {/* Subtle underside LED safety bar */}
        <mesh position={[armDir * (armLength / 2), -0.08, 0]}>
          <boxGeometry args={[armLength * 0.9, 0.03, 0.04]} />
          <meshStandardMaterial color="#38BDF8" emissive="#00C8FF" emissiveIntensity={night ? 1.8 : 0.4} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

/** Security CCTV Camera Assembly mounted on Pylons & Guard Cabin */
const GateCctvCamera: React.FC<{ pos: [number, number, number]; rotY?: number; night: boolean }> = ({ pos, rotY = 0, night }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0, 0.22]} material={_titaniumMat}>
      <boxGeometry args={[0.1, 0.1, 0.44]} />
    </mesh>
    <mesh position={[0, -0.04, 0.48]} rotation={[0.25, 0, 0]} material={_graphiteMat}>
      <boxGeometry args={[0.22, 0.18, 0.36]} />
    </mesh>
    <mesh position={[0, -0.06, 0.67]}>
      <sphereGeometry args={[0.055, 8, 8]} />
      <meshBasicMaterial color={night ? '#EF4444' : '#38BDF8'} toneMapped={false} />
    </mesh>
  </group>
);

/**
 * MONUMENTAL FUTURISTIC GRAND MAIN GATE — NGUYỄN ANH TUẤN MOTORS HQ & SHOWROOM
 * Local center [0, 0, 80] inside HQ (world [-86, 0, +80]).
 * Preserves 100% clear VIP paths:
 *  - VIP Arrival Walk: local X = -6.0 (inside 10m-wide INBOUND lane X: -12.2..-2.2)
 *  - VIP Drive-Away Car: local X = +10.5 (inside 15m-wide OUTBOUND lane X: +2.2..+17.2)
 *  - Clear vertical headroom = 8.2m (effortlessly clears double-deck AT Carrier Semi-Truck!)
 */
export const HQGrandMainGate3D: React.FC<HQGrandMainGate3DProps> = ({
  pos = [0, 0, 80],
  night,
  sunset = false,
  vipGateOpen = false
}) => {
  const lit = night || sunset;
  const ledIntensity = night ? 2.4 : sunset ? 1.35 : 0.65;

  const warmPoolTex = useMemo(() => getLightPoolTexture('rgba(255,236,188,0.92)', 'rgba(255,210,128,0.42)'), []);
  const cyanPoolTex = useMemo(() => getLightPoolTexture('rgba(165,243,252,0.88)', 'rgba(14,165,233,0.36)'), []);

  // Smart barrier states controlled smoothly inside useFrame (ZERO React re-render cost!)
  const inBarrierOpen = useRef(false);
  const outBarrierOpen = useRef(false);
  const demoCarRef = useRef<THREE.Group>(null);
  const inSignalMat = useRef<THREE.MeshBasicMaterial>(null);
  const outSignalMat = useRef<THREE.MeshBasicMaterial>(null);

  // Live courteous access-control check-in demonstration on Inbound lane when VIP isn't actively using gate
  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.elapsedTime;

    if (vipGateOpen) {
      inBarrierOpen.current = true;
      outBarrierOpen.current = true;
      if (demoCarRef.current) demoCarRef.current.visible = false;
    } else {
      // 18-second realistic entry cycle:
      // 0..3.5s: EV approaches stop line (Z=+13.5 -> +5.2), barrier CLOSED (RED)
      // 3.5..5.2s: EV waits at check-in line while guard verifies -> barrier starts OPENING at 4.5s
      // 5.2..10.5s: Barrier OPEN (GREEN), EV proceeds smoothly into showroom plaza (Z=+5.2 -> -10.5)
      // 10.5..18.0s: Barrier lowers smoothly (RED), car resets cleanly out of sight for next arrival
      const cycle = t % 18;
      const carVisible = cycle < 11.2;
      if (demoCarRef.current) {
        demoCarRef.current.visible = carVisible;
        if (cycle < 3.5) {
          const u = cycle / 3.5;
          const easeOut = 1 - Math.pow(1 - u, 2);
          demoCarRef.current.position.z = 13.5 - easeOut * 8.1; // stops at +5.4 (cleanly before barrier Z=+0.4!)
        } else if (cycle < 5.3) {
          demoCarRef.current.position.z = 5.4;
        } else if (cycle < 11.2) {
          const u = (cycle - 5.3) / 5.9;
          const easeIn = u * u * (3 - 2 * u);
          demoCarRef.current.position.z = 5.4 - easeIn * 16.5; // glides cleanly to -11.1
        }
      }
      inBarrierOpen.current = cycle >= 4.4 && cycle <= 10.6;
      // Outbound barrier stays smoothly cycling open briefly on opposite phase for realism
      outBarrierOpen.current = cycle >= 12.2 && cycle <= 15.8;
    }

    if (inSignalMat.current) inSignalMat.current.color.set(inBarrierOpen.current ? '#22C55E' : '#EF4444');
    if (outSignalMat.current) outSignalMat.current.color.set(outBarrierOpen.current ? '#22C55E' : '#EF4444');
  });

  return (
    <group position={pos} name="hq-grand-futuristic-main-gate">
      {/* ================================================================= */}
      {/* 1. DEDICATED ROADWAY APRON, CHECK-IN ZONE & DUAL PEDESTRIAN PATHS */}
      {/* ================================================================= */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_asphaltLaneMat} receiveShadow>
        <planeGeometry args={[56, 18]} />
      </mesh>
      {/* Twin Elevated Granite Pedestrian Sidewalks (outer wings: X=-20 & X=+20) */}
      {[-20, 20].map((px) => (
        <mesh key={`ped-w-${px}`} position={[px, 0.07, 0]} material={_stoneBaseMat} receiveShadow>
          <boxGeometry args={[4.8, 0.14, 17.6]} />
        </mesh>
      ))}
      {/* Inbound & Outbound White Stop Lines & Directional Ground Arrows */}
      {/* Inbound Check-In Stop Bay (local X = -7.2, Z = +3.6) */}
      <mesh position={[-7.2, 0.045, 3.6]} rotation={[-Math.PI / 2, 0, 0]} material={_stripeWhiteMat}>
        <planeGeometry args={[8.4, 0.34]} />
      </mesh>
      <Text position={[-7.2, 0.052, 5.2]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.82} color="#38BDF8" anchorX="center" fontWeight="bold">
        LỐI VÀO · DỪNG KIỂM TRA
      </Text>
      {/* Outbound Exit Bay (local X = +9.8, Z = -3.6) */}
      <mesh position={[9.8, 0.045, -3.6]} rotation={[-Math.PI / 2, 0, 0]} material={_stripeWhiteMat}>
        <planeGeometry args={[12.8, 0.34]} />
      </mesh>
      <Text position={[9.8, 0.052, 5.2]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.82} color="#FDE68A" anchorX="center" fontWeight="bold">
        LỐI RA · EXIT
      </Text>
      {/* Lane boundary stripes */}
      {[-12.2, -2.1, 2.1, 17.2].map((lx) => (
        <mesh key={`lb-${lx}`} position={[lx, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_stripeAmberMat}>
          <planeGeometry args={[0.16, 17.2]} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 2. TWIN MONUMENTAL SCULPTED ARCHITECTURAL PYLONS (X = ±25.5)      */}
      {/* ================================================================= */}
      {[-25.5, 25.5].map((px, idx) => {
        const dir = px < 0 ? -1 : 1;
        return (
          <group key={`pylon-${idx}`} position={[px, 0, 0]}>
            {/* Heavy Granite Stepped Foundation Plinth */}
            <mesh position={[0, 0.55, 0]} material={_stoneBaseMat} castShadow receiveShadow>
              <boxGeometry args={[5.4, 1.1, 6.2]} />
            </mesh>
            {/* Primary Graphite Monolith Tower */}
            <mesh position={[0, 5.6, 0]} material={_graphiteMat} castShadow receiveShadow>
              <boxGeometry args={[4.2, 10.2, 4.8]} />
            </mesh>
            {/* Sculpted Forward-Swept Titanium Diagonal Blade (AT-inspired!) */}
            <mesh position={[-dir * 1.45, 5.4, 0]} rotation={[0, 0, dir * 0.16]} material={_titaniumMat} castShadow>
              <boxGeometry args={[1.15, 10.8, 5.2]} />
            </mesh>
            {/* Outer Angled Architectural Rib Wing */}
            <mesh position={[dir * 2.15, 4.8, 0]} rotation={[0, 0, -dir * 0.12]} material={_gunmetalMat} castShadow>
              <boxGeometry args={[0.9, 9.2, 4.2]} />
            </mesh>
            {/* Smoked Tempered Glass Vertical Inlay (Front & Rear) */}
            {[2.44, -2.44].map((gz) => (
              <mesh key={gz} position={[0, 5.2, gz]} material={_smokedGlassMat}>
                <boxGeometry args={[2.3, 7.6, 0.12]} />
              </mesh>
            ))}
            {/* Vertical Electric-Blue Contour LED Blades (Front & Outer Edges) */}
            <mesh position={[-dir * 1.98, 5.4, 2.58]} rotation={[0, 0, dir * 0.16]}>
              <boxGeometry args={[0.14, 10.4, 0.12]} />
              <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
            <mesh position={[dir * 2.12, 5.1, 2.48]}>
              <boxGeometry args={[0.12, 9.0, 0.12]} />
              <meshStandardMaterial color="#38BDF8" emissive="#00C8FF" emissiveIntensity={ledIntensity * 0.85} toneMapped={false} />
            </mesh>
            {/* Horizontal Champagne Gold Architectural Reveal Rings */}
            {[2.8, 6.4].map((ry) => (
              <mesh key={ry} position={[0, ry, 2.48]} material={_champagneMat}>
                <boxGeometry args={[3.9, 0.14, 0.14]} />
              </mesh>
            ))}
            {/* Illuminated Metallic AT Logo Emblem on Pylon Face */}
            <ATLogo3D position={[0, 4.6, 2.66]} scale={0.58} night={night} />
            {/* Security CCTV Camera monitoring approach & lanes */}
            <GateCctvCamera pos={[-dir * 2.1, 7.6, 2.1]} rotY={-dir * 0.45} night={night} />
            {/* Landscaped Base Planter flanking outer pylon foot */}
            <mesh position={[dir * 3.1, 0.36, 2.6]} material={_stoneBaseMat}>
              <boxGeometry args={[2.2, 0.72, 1.8]} />
            </mesh>
            <mesh position={[dir * 3.1, 0.85, 2.6]} material={_shrubMat}>
              <dodecahedronGeometry args={[0.68, 0]} />
            </mesh>
          </group>
        );
      })}

      {/* ================================================================= */}
      {/* 3. MONUMENTAL MULTI-LAYER FUTURISTIC OVERHEAD CANOPY (58m WIDE!)  */}
      {/*    Clear underside height = 8.2m (clears EV Carrier Semi-Truck!)  */}
      {/* ================================================================= */}
      {/* Tier 1: Wide Aerodynamic Titanium-Edged Canopy Deck (Y = 8.55m, clear below = 8.2m) */}
      <mesh position={[0, 8.55, 0]} material={_graphiteMat} castShadow receiveShadow>
        <boxGeometry args={[57.5, 0.7, 9.2]} />
      </mesh>
      {/* Brushed Titanium Cantilevered Underside Trim Frame */}
      <mesh position={[0, 8.32, 4.62]} material={_titaniumMat}>
        <boxGeometry args={[57.8, 0.24, 0.24]} />
      </mesh>
      <mesh position={[0, 8.32, -4.62]} material={_titaniumMat}>
        <boxGeometry args={[57.8, 0.24, 0.24]} />
      </mesh>
      {/* Warm Architectural Linear Under-Canopy Lighting Strips (shining down onto roadway!) */}
      {[-16, -7, 2, 11, 19].map((lx) => (
        <mesh key={`ucl-${lx}`} position={[lx, 8.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 0.42]} />
          <meshStandardMaterial
            color="#FFFBEB"
            emissive="#FDE68A"
            emissiveIntensity={night ? 3.0 : sunset ? 1.5 : 0.35}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Tier 2: Sculptural Smoked-Glass & Graphite Main Branding Fascia (Y = 10.1m) */}
      <mesh position={[0, 10.1, 0]} material={_graphiteMat} castShadow>
        <boxGeometry args={[59.5, 2.4, 5.2]} />
      </mesh>
      {/* Smoked Glass Architectural Side Bands flanking Main Nameplate */}
      {[-23.2, 23.2].map((gx) => (
        <mesh key={`fg-${gx}`} position={[gx, 10.1, 2.66]} material={_smokedGlassMat}>
          <boxGeometry args={[10.5, 1.85, 0.14]} />
        </mesh>
      ))}
      {/* Electric-Blue Precision LED Contour Rails (Top & Bottom of Main Fascia!) */}
      {[11.34, 8.88].map((ly, idx) => (
        <React.Fragment key={`led-${idx}`}>
          <mesh position={[0, ly, 2.66]}>
            <boxGeometry args={[59.2, 0.15, 0.14]} />
            <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
          </mesh>
          <mesh position={[0, ly, -2.66]}>
            <boxGeometry args={[59.2, 0.15, 0.14]} />
            <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity * 0.8} toneMapped={false} />
          </mesh>
        </React.Fragment>
      ))}
      {/* AT-Inspired Angled Titanium Chevron Accents framing the Brand Name */}
      {[-17.2, 17.2].map((cx) => (
        <mesh key={`chev-${cx}`} position={[cx, 10.1, 2.68]} rotation={[0, 0, cx < 0 ? 0.36 : -0.36]} material={_titaniumMat}>
          <boxGeometry args={[0.42, 2.5, 0.22]} />
        </mesh>
      ))}

      {/* Tier 3: Soaring Sculptural Wing Crown + Monumental Backlit 3D AT Emblem (Y = 11.8..14.0m) */}
      <mesh position={[0, 11.75, -0.3]} material={_gunmetalMat} castShadow>
        <boxGeometry args={[42, 0.9, 6.2]} />
      </mesh>
      <mesh position={[0, 12.24, -0.3]} material={_titaniumMat}>
        <boxGeometry args={[42.6, 0.16, 6.4]} />
      </mesh>
      {/* Central Sculpted Crest Frame Holding Giant 3D Metallic AT Logo */}
      <group position={[0, 13.05, 1.2]}>
        <mesh material={_graphiteMat} castShadow>
          <boxGeometry args={[7.4, 2.75, 1.0]} />
        </mesh>
        <mesh position={[0, 0, 0.52]}>
          <boxGeometry args={[6.9, 2.35, 0.08]} />
          <meshStandardMaterial color="#0B1730" emissive="#00C8FF" emissiveIntensity={night ? 0.45 : 0.12} roughness={0.22} />
        </mesh>
        <mesh position={[0, 1.42, 0.45]}>
          <boxGeometry args={[7.6, 0.14, 0.18]} />
          <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
        </mesh>
        <ATLogo3D position={[0, 0, 0.74]} scale={0.96} night={night} />
      </group>

      {/* CRISP ILLUMINATED CORPORATE BRANDING TYPOGRAPHY (Front +Z & Interior -Z!) */}
      <Text
        position={[0, 10.42, 2.76]}
        fontSize={1.58}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
        letterSpacing={0.09}
      >
        NGUYỄN ANH TUẤN MOTORS
      </Text>
      <Text
        position={[0, 9.38, 2.76]}
        fontSize={0.58}
        color={night ? '#38E8FF' : '#BAE6FD'}
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
        letterSpacing={0.24}
      >
        DRIVE THE FUTURE · FLAGSHIP HEADQUARTERS & SHOWROOM
      </Text>
      {/* Backside Welcome-Out Typography */}
      <Text
        position={[0, 10.22, -2.76]}
        rotation={[0, Math.PI, 0]}
        fontSize={1.26}
        color="#E2E8F0"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
        letterSpacing={0.08}
      >
        NGUYỄN ANH TUẤN MOTORS · DRIVE THE FUTURE
      </Text>

      {/* ================================================================= */}
      {/* 4. ACCESS CONTROL: MODERN SECURITY CABIN, BARRIERS & MEDIAN       */}
      {/* ================================================================= */}
      {/* Modern Glass & Graphite Security Guardhouse (West Island X = -15.0) */}
      <group position={[-15.0, 0, -0.4]} name="hq-gate-security-cabin">
        <mesh position={[0, 0.15, 0]} material={_stoneBaseMat}>
          <boxGeometry args={[4.8, 0.3, 4.6]} />
        </mesh>
        <mesh position={[0, 1.65, 0]} material={_graphiteMat} castShadow>
          <boxGeometry args={[4.3, 2.9, 3.8]} />
        </mesh>
        {/* Cantilevered Dark-Titanium Guardhouse Canopy */}
        <mesh position={[0, 3.22, 0.25]} material={_titaniumMat} castShadow>
          <boxGeometry args={[5.2, 0.26, 4.8]} />
        </mesh>
        <mesh position={[0, 3.06, 2.66]}>
          <boxGeometry args={[5.0, 0.08, 0.08]} />
          <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
        </mesh>
        {/* Wrap-around Illuminated Glass Windows */}
        <mesh position={[0, 1.85, 1.93]}>
          <planeGeometry args={[3.6, 1.65]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#FEF3C7"
            emissiveIntensity={night ? 0.72 : sunset ? 0.35 : 0.12}
            roughness={0.14}
            metalness={0.3}
          />
        </mesh>
        <mesh position={[2.18, 1.85, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.9, 1.65]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#FEF3C7"
            emissiveIntensity={night ? 0.68 : 0.1}
            roughness={0.14}
            metalness={0.3}
          />
        </mesh>
        <Text position={[0, 2.86, 1.96]} fontSize={0.34} color="#38BDF8" anchorX="center" fontWeight="bold">
          AN NINH · KIỂM SOÁT RA VÀO
        </Text>
        <GateCctvCamera pos={[2.1, 3.1, 2.0]} rotY={0.5} night={night} />
      </group>

      {/* Central Sculpted Median Island (local X = -1.9..+1.9 — 100% clear of VIP walk -6 & VIP car +10.5!) */}
      <group position={[0, 0, 0]} name="hq-gate-median-island">
        <mesh position={[0, 0.24, 0]} material={_graphiteMat} receiveShadow>
          <boxGeometry args={[3.6, 0.48, 10.6]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
          <planeGeometry args={[2.6, 8.8]} />
        </mesh>
        <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.2, 24]} />
          <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
        </mesh>
        {/* Central Entry/Exit Overhead Lane Status Indicator Mast */}
        <mesh position={[0, 2.4, 3.8]} material={_graphiteMat}>
          <boxGeometry args={[0.42, 4.2, 0.42]} />
        </mesh>
        {/* Inbound Status Light (West face -> Inbound lane) */}
        <mesh position={[-0.65, 3.85, 3.8]} material={_graphiteMat}>
          <boxGeometry args={[0.9, 0.52, 0.36]} />
        </mesh>
        <mesh position={[-0.65, 3.85, 4.02]}>
          <circleGeometry args={[0.16, 14]} />
          <meshBasicMaterial ref={inSignalMat} color="#EF4444" toneMapped={false} />
        </mesh>
        {/* Outbound Status Light (East face -> Outbound lane) */}
        <mesh position={[0.65, 3.85, 3.8]} material={_graphiteMat}>
          <boxGeometry args={[0.9, 0.52, 0.36]} />
        </mesh>
        <mesh position={[0.65, 3.85, 4.02]}>
          <circleGeometry args={[0.16, 14]} />
          <meshBasicMaterial ref={outSignalMat} color="#EF4444" toneMapped={false} />
        </mesh>
      </group>

      {/* Automated Dual-Lane Boom Barriers (Inbound X=-12.0 -> +X across Inbound; Outbound X=+2.2 -> +X across Outbound) */}
      <AnimatedBoomBarrier pos={[-12.0, 0, 0.4]} armLength={8.6} armDir={1} openRef={inBarrierOpen} night={night} />
      <AnimatedBoomBarrier pos={[2.3, 0, -0.4]} armLength={12.4} armDir={1} openRef={outBarrierOpen} night={night} />

      {/* Live Courteous Gate Check-In Demo EV (pauses before closed barrier, proceeds smoothly on green!) */}
      <group ref={demoCarRef} position={[-7.2, 0.06, 12.0]} rotation={[0, Math.PI, 0]}>
        <CarModel3D color="#0284C7" variant="suv" scale={0.94} headlightsOn={lit} />
      </group>

      {/* ================================================================= */}
      {/* 5. NIGHT GROUND ILLUMINATION POOLS (ZERO EXTRA POINTLIGHT LAG!)   */}
      {/* ================================================================= */}
      {lit && (
        <group name="hq-gate-night-ground-wash">
          {[-25.5, -14.5, -7.2, 9.8, 25.5].map((gx, i) => (
            <mesh key={`gw-${i}`} position={[gx, 0.065, i === 0 || i === 4 ? 2.5 : 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[i === 0 || i === 4 ? 15 : 22, i === 0 || i === 4 ? 15 : 22]} />
              <meshBasicMaterial
                map={i === 0 || i === 4 ? cyanPoolTex : warmPoolTex}
                transparent
                opacity={night ? 0.58 : 0.28}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
