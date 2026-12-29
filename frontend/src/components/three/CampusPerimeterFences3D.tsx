import React, { useEffect, useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { getLightPoolTexture } from './proceduralTextures';

interface CampusPerimeterFences3DProps {
  night: boolean;
  sunset?: boolean;
}

interface FenceSpan {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  glass?: boolean;
  led?: boolean;
  planters?: boolean;
}

// === SHARED GRAPHITE / TITANIUM / INDUSTRIAL STEEL / SMOKED GLASS MATERIALS ===
const _hqPlinthMat = new THREE.MeshStandardMaterial({ color: '#1E2633', metalness: 0.34, roughness: 0.48 });
const _hqCapMat = new THREE.MeshStandardMaterial({ color: '#7D8B9E', metalness: 0.82, roughness: 0.22 });
const _hqRailMat = new THREE.MeshStandardMaterial({ color: '#141A24', metalness: 0.78, roughness: 0.28 });
const _hqPillarMat = new THREE.MeshStandardMaterial({ color: '#1A2230', metalness: 0.64, roughness: 0.32 });
const _hqGlassMat = new THREE.MeshPhysicalMaterial({
  color: '#0D223A',
  metalness: 0.32,
  roughness: 0.08,
  clearcoat: 1,
  transparent: true,
  opacity: 0.36
});

const _facPlinthMat = new THREE.MeshStandardMaterial({ color: '#273140', metalness: 0.28, roughness: 0.64 });
const _facSteelMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.78, roughness: 0.28 });
const _facPillarMat = new THREE.MeshStandardMaterial({ color: '#1C2534', metalness: 0.72, roughness: 0.30 });
const _facGlassMat = new THREE.MeshPhysicalMaterial({
  color: '#0F2A42',
  metalness: 0.38,
  roughness: 0.1,
  transparent: true,
  opacity: 0.42
});

const _safetyYellowMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
const _shrubMat = new THREE.MeshStandardMaterial({ color: '#186A3B', roughness: 0.86 });
const _flowerMat = new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.8 });
const _planterBoxMat = new THREE.MeshStandardMaterial({ color: '#2D3748', roughness: 0.58, metalness: 0.2 });

/** Helper: converts a list of linear fence spans into instanced pillar, slat & rail transforms */
function sampleSpans(spans: FenceSpan[], pillarStep: number, slatStep: number) {
  const pillars: Array<{ x: number; z: number; rotY: number; isEnd: boolean }> = [];
  const slats: Array<{ x: number; z: number; rotY: number }> = [];
  const glassPanels: Array<{ x: number; z: number; len: number; rotY: number }> = [];
  const segments: Array<{ x: number; z: number; len: number; rotY: number; led?: boolean; planters?: boolean }> = [];

  for (const s of spans) {
    const dx = s.x2 - s.x1;
    const dz = s.z2 - s.z1;
    const len = Math.hypot(dx, dz);
    if (len < 1.5) continue;
    const rotY = Math.atan2(dx, dz); // Local Z runs along span!
    const cx = (s.x1 + s.x2) / 2;
    const cz = (s.z1 + s.z2) / 2;
    segments.push({ x: cx, z: cz, len, rotY, led: s.led, planters: s.planters });

    const pCount = Math.max(2, Math.round(len / pillarStep) + 1);
    for (let i = 0; i < pCount; i++) {
      const u = i / (pCount - 1);
      pillars.push({ x: s.x1 + dx * u, z: s.z1 + dz * u, rotY, isEnd: i === 0 || i === pCount - 1 });
    }

    if (s.glass) {
      glassPanels.push({ x: cx, z: cz, len: Math.max(1, len - 0.8), rotY });
    } else {
      const sCount = Math.max(2, Math.floor(len / slatStep));
      for (let i = 1; i < sCount; i++) {
        const u = i / sCount;
        slats.push({ x: s.x1 + dx * u, z: s.z1 + dz * u, rotY });
      }
    }
  }
  return { pillars, slats, glassPanels, segments };
}

/** Secondary Architectural Portal Gate (Staff / Pedestrian / Logistics / Carrier) */
const SecondaryPortalGate: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  width: number;
  clearHeight: number;
  title: string;
  subtitle?: string;
  accent: string;
  night: boolean;
  withBooth?: boolean;
  withBarrier?: boolean;
  industrial?: boolean;
}> = ({
  pos,
  rotY = 0,
  width,
  clearHeight,
  title,
  subtitle,
  accent,
  night,
  withBooth = false,
  withBarrier = false,
  industrial = false
}) => {
  const half = width / 2;
  const beamH = industrial ? 1.5 : 1.25;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Left & Right Gate Piers */}
      {[-half, half].map((px) => (
        <group key={px} position={[px, 0, 0]}>
          <mesh position={[0, (clearHeight + beamH) / 2, 0]} material={industrial ? _facPillarMat : _hqPillarMat} castShadow>
            <boxGeometry args={[1.45, clearHeight + beamH, 1.55]} />
          </mesh>
          <mesh position={[0, (clearHeight + beamH) * 0.5, 0.8]} material={_hqCapMat}>
            <boxGeometry args={[0.24, clearHeight, 0.08]} />
          </mesh>
          {/* CCTV bullet camera on pier */}
          <mesh position={[px < 0 ? 0.72 : -0.72, clearHeight - 0.5, 0.7]} material={_hqRailMat}>
            <boxGeometry args={[0.22, 0.16, 0.34]} />
          </mesh>
          <mesh position={[px < 0 ? 0.72 : -0.72, clearHeight - 0.52, 0.88]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshBasicMaterial color={night ? '#EF4444' : '#38BDF8'} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Overhead High-Clearance Gantry Beam */}
      <mesh position={[0, clearHeight + beamH / 2, 0]} material={industrial ? _facPillarMat : _hqPillarMat} castShadow>
        <boxGeometry args={[width + 2.6, beamH, 1.65]} />
      </mesh>
      <mesh position={[0, clearHeight + 0.08, 0.86]}>
        <boxGeometry args={[width + 2.0, 0.14, 0.1]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={night ? 2.4 : 0.65} toneMapped={false} />
      </mesh>
      <Text
        position={[0, clearHeight + (subtitle ? 0.88 : 0.68), 0.88]}
        fontSize={Math.min(0.74, width * 0.042)}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {title}
      </Text>
      {subtitle && (
        <Text
          position={[0, clearHeight + 0.34, 0.88]}
          fontSize={0.34}
          color={accent}
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {subtitle}
        </Text>
      )}
      {/* Optional Compact Security Checkpoint Kiosk */}
      {withBooth && (
        <group position={[half + 2.6, 0, -1.2]}>
          <mesh position={[0, 1.45, 0]} material={industrial ? _facPillarMat : _hqPillarMat}>
            <boxGeometry args={[3.2, 2.9, 2.8]} />
          </mesh>
          <mesh position={[0, 1.65, 1.44]}>
            <planeGeometry args={[2.4, 1.3]} />
            <meshStandardMaterial color="#BAE6FD" emissive="#FEF3C7" emissiveIntensity={night ? 0.65 : 0.1} />
          </mesh>
        </group>
      )}
      {/* Optional Side Open/Raised Industrial Barrier Housing */}
      {withBarrier && (
        <group position={[-half + 1.2, 0, 0.4]}>
          <mesh position={[0, 0.55, 0]} material={_hqRailMat}>
            <boxGeometry args={[0.38, 1.1, 0.38]} />
          </mesh>
          {/* Open vertical arm so logistics vehicles never clip! */}
          <mesh position={[0.1, 2.6, 0]} rotation={[0, 0, 0.15]} material={_safetyYellowMat}>
            <boxGeometry args={[0.11, 3.6, 0.11]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/** CCTV Security Mast for Perimeter Corners */
const PerimeterCctvPost: React.FC<{ pos: [number, number, number]; rotY?: number; night: boolean }> = ({
  pos,
  rotY = 0,
  night
}) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 2.4, 0]} material={_facSteelMat}>
      <cylinderGeometry args={[0.07, 0.1, 4.8, 8]} />
    </mesh>
    <mesh position={[0, 4.68, 0.32]} material={_hqRailMat}>
      <boxGeometry args={[0.24, 0.18, 0.42]} />
    </mesh>
    <mesh position={[0, 4.65, 0.55]}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshBasicMaterial color={night ? '#EF4444' : '#38BDF8'} toneMapped={false} />
    </mesh>
  </group>
);

/**
 * COMPLETE ARCHITECTURAL PERIMETER FENCING FOR BOTH:
 *  A) HQ & Flagship Showroom (X: -148..-30, Z: -81..+80) — Luxury Graphite + Titanium Slats + Smoked Glass + Electric Blue LEDs + AT Logos + Planters
 *  B) EV Gigafactory (X: +38..+234, Z: -70..+74) — Heavy Industrial High-Tech Fence + Safety Plaques + CCTV + Perimeter Lights + Wide Truck & Staff Gates
 */
export const CampusPerimeterFences3D: React.FC<CampusPerimeterFences3DProps> = ({ night, sunset = false }) => {
  const lit = night || sunset;
  const ledIntensity = night ? 2.2 : sunset ? 1.25 : 0.55;
  const lightPoolTex = useMemo(() => getLightPoolTexture('rgba(200,238,255,0.88)', 'rgba(56,189,248,0.34)'), []);

  // =========================================================================
  // A. HQ & SHOWROOM PERIMETER SPANS (100% Clear of Main Gate, VIP & Roads!)
  // =========================================================================
  const hqSpans = useMemo<FenceSpan[]>(
    () => [
      // South Frontage (Z = +80) flanking Grand Main Gate (X: -114..-58)
      { x1: -148, z1: 80, x2: -114, z2: 80, glass: true, led: true, planters: true },
      { x1: -58, z1: 80, x2: -30, z2: 80, glass: true, led: true, planters: true },
      // West Boundary (X = -148, clear of West Ave -151) with West VIP/Staff Gate opening (Z: +30..+44)
      { x1: -148, z1: 80, x2: -148, z2: 44, led: true },
      { x1: -148, z1: 30, x2: -148, z2: -81, led: false },
      // North Boundary (Z = -81, south of new North Urban Boulevard -96) with North Staff Gate (X: -94..-78)
      { x1: -148, z1: -81, x2: -94, z2: -81, led: true },
      { x1: -78, z1: -81, x2: -30, z2: -81, led: true },
      // East Boundary (X = -30) with 3 functional openings:
      //  - Connector Carrier Avenue Gateway (Z: +37..+63, 26m wide!)
      //  - Central Park Pedestrian Arch (Z: -4..+8, 12m wide)
      //  - Rear Promenade Arch (Z: -68..-60, 8m wide)
      { x1: -30, z1: 80, x2: -30, z2: 63, glass: true, led: true, planters: true },
      { x1: -30, z1: 37, x2: -30, z2: 8, glass: true, led: true, planters: true },
      { x1: -30, z1: -4, x2: -30, z2: -60, led: false },
      { x1: -30, z1: -68, x2: -30, z2: -81, led: false }
    ],
    []
  );

  // =========================================================================
  // B. EV FACTORY PERIMETER SPANS (Replaces old plain dark boxes cleanly!)
  //    World X: +38..+234, Z: -70..+74 (aligned to FACTORY_CENTER = [136,0,0])
  // =========================================================================
  const facSpans = useMemo<FenceSpan[]>(
    () => [
      // South Frontage (Z = +74) with 48m-wide Factory Main Gate Opening (X: +112..+160)
      { x1: 38, z1: 74, x2: 112, z2: 74, glass: true, led: true },
      { x1: 160, z1: 74, x2: 234, z2: 74, glass: true, led: true },
      // West Boundary (X = +38) with 22m-wide Carrier Export Truck Gateway (Z: +39..+61)
      { x1: 38, z1: 74, x2: 38, z2: 61, led: true },
      { x1: 38, z1: 39, x2: 38, z2: -70, led: false },
      // North Boundary (Z = -70) with 14m-wide Staff Security Gate (X: +129..+143)
      { x1: 38, z1: -70, x2: 129, z2: -70, led: true },
      { x1: 143, z1: -70, x2: 234, z2: -70, led: true },
      // East Boundary (X = +234, 5m west of extended East Ave X=246) with 16m Logistics Gate (Z: -8..+8)
      { x1: 234, z1: 74, x2: 234, z2: 8, led: false },
      { x1: 234, z1: -8, x2: 234, z2: -70, led: false }
    ],
    []
  );

  const hqGeo = useMemo(() => sampleSpans(hqSpans, 11, 0.85), [hqSpans]);
  const facGeo = useMemo(() => sampleSpans(facSpans, 12, 0.95), [facSpans]);

  // Instanced mesh refs for butter-smooth FPS
  const hqPillarRef = useRef<THREE.InstancedMesh>(null);
  const hqLampRef = useRef<THREE.InstancedMesh>(null);
  const hqSlatRef = useRef<THREE.InstancedMesh>(null);

  const facPillarRef = useRef<THREE.InstancedMesh>(null);
  const facLampRef = useRef<THREE.InstancedMesh>(null);
  const facSlatRef = useRef<THREE.InstancedMesh>(null);
  const facPoolRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    hqGeo.pillars.forEach((p, i) => {
      dummy.position.set(p.x, 1.48, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hqPillarRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 3.04, p.z);
      dummy.updateMatrix();
      hqLampRef.current?.setMatrixAt(i, dummy.matrix);
    });

    hqGeo.slats.forEach((sl, i) => {
      dummy.position.set(sl.x, 1.82, sl.z);
      dummy.rotation.set(0, sl.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hqSlatRef.current?.setMatrixAt(i, dummy.matrix);
    });

    facGeo.pillars.forEach((p, i) => {
      dummy.position.set(p.x, 1.88, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      facPillarRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 3.84, p.z);
      dummy.updateMatrix();
      facLampRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 0.06, p.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(10, 10, 1);
      dummy.updateMatrix();
      facPoolRef.current?.setMatrixAt(i, dummy.matrix);
    });

    facGeo.slats.forEach((sl, i) => {
      dummy.position.set(sl.x, 2.3, sl.z);
      dummy.rotation.set(0, sl.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      facSlatRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [hqPillarRef, hqLampRef, hqSlatRef, facPillarRef, facLampRef, facSlatRef, facPoolRef].forEach((r) => {
      if (r.current) r.current.instanceMatrix.needsUpdate = true;
    });
  }, [hqGeo, facGeo]);

  return (
    <group name="campus-perimeter-security-fences">
      {/* ================================================================= */}
      {/* PART A: HQ & SHOWROOM LUXURY PERIMETER FENCE (2.6m + 3.0m Pillars)*/}
      {/* ================================================================= */}
      {hqGeo.segments.map((seg, i) => (
        <group key={`hq-seg-${i}`} position={[seg.x, 0, seg.z]} rotation={[0, seg.rotY, 0]}>
          {/* Graphite Architectural Concrete Plinth Wall */}
          <mesh position={[0, 0.48, 0]} material={_hqPlinthMat} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.96, seg.len]} />
          </mesh>
          {/* Brushed Titanium Coping Cap */}
          <mesh position={[0, 0.99, 0]} material={_hqCapMat}>
            <boxGeometry args={[0.5, 0.08, seg.len]} />
          </mesh>
          {/* Upper & Lower Horizontal Metal Structural Rails */}
          <mesh position={[0, 2.66, 0]} material={_hqRailMat}>
            <boxGeometry args={[0.18, 0.14, seg.len]} />
          </mesh>
          <mesh position={[0, 1.15, 0]} material={_hqRailMat}>
            <boxGeometry args={[0.16, 0.1, seg.len]} />
          </mesh>
          {/* Optional Electric-Blue Linear LED Accent along Top Rail */}
          {seg.led && (
            <mesh position={[0, 2.75, 0]}>
              <boxGeometry args={[0.1, 0.07, Math.max(1, seg.len - 0.6)]} />
              <meshStandardMaterial color="#00C8FF" emissive="#00C8FF" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
          )}
          {/* Exterior Ornamental Greenery & Flower Planters along Prestige Frontage */}
          {seg.planters && seg.len > 14 && (
            <group position={[0.92, 0, 0]}>
              {[-seg.len * 0.28, seg.len * 0.28].map((pz, idx) => (
                <group key={idx} position={[0, 0, pz]}>
                  <mesh position={[0, 0.28, 0]} material={_planterBoxMat}>
                    <boxGeometry args={[1.1, 0.56, 5.4]} />
                  </mesh>
                  <mesh position={[0, 0.68, 0]} material={_shrubMat}>
                    <boxGeometry args={[0.82, 0.45, 4.9]} />
                  </mesh>
                  <mesh position={[0, 0.94, idx === 0 ? 1.2 : -1.2]} material={_flowerMat}>
                    <dodecahedronGeometry args={[0.35, 0]} />
                  </mesh>
                </group>
              ))}
            </group>
          )}
        </group>
      ))}
      {/* Tinted Smoked Glass Showcase Fence Panels along HQ South & East Frontage */}
      {hqGeo.glassPanels.map((gp, i) => (
        <mesh key={`hq-gl-${i}`} position={[gp.x, 1.84, gp.z]} rotation={[0, gp.rotY, 0]} material={_hqGlassMat}>
          <boxGeometry args={[0.08, 1.56, gp.len]} />
        </mesh>
      ))}

      {/* Instanced HQ Pillars, Cap Lamps & Vertical Titanium/Black Louver Slats */}
      <instancedMesh ref={hqPillarRef} args={[undefined, undefined, hqGeo.pillars.length]} material={_hqPillarMat} castShadow>
        <boxGeometry args={[0.64, 2.96, 0.64]} />
      </instancedMesh>
      <instancedMesh ref={hqLampRef} args={[undefined, undefined, hqGeo.pillars.length]}>
        <boxGeometry args={[0.52, 0.16, 0.52]} />
        <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={lit ? 2.6 : 0.25} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={hqSlatRef} args={[undefined, undefined, hqGeo.slats.length]} material={_hqCapMat}>
        <boxGeometry args={[0.08, 1.62, 0.12]} />
      </instancedMesh>

      {/* Branded AT Emblem Plaques on Key HQ Frontage & Corner Pillars */}
      {[
        [-131, 1.85, 80.38, 0],
        [-44, 1.85, 80.38, 0],
        [-148.38, 1.85, 10, -Math.PI / 2],
        [-29.62, 1.85, 22, Math.PI / 2]
      ].map(([lx, ly, lz, ry], i) => (
        <group key={`hq-at-${i}`} position={[lx, ly, lz]} rotation={[0, ry, 0]}>
          <mesh material={_hqPillarMat}>
            <boxGeometry args={[2.2, 1.4, 0.12]} />
          </mesh>
          <ATLogo3D position={[0, 0, 0.16]} scale={0.34} night={night} />
        </group>
      ))}

      {/* HQ Secondary Gates & Functional Portals (ZERO road blocking!) */}
      {/* 1. HQ East Connector Logistics & AT Carrier Portal (X = -30, Z = +50, 26m wide, 8.6m clear!) */}
      <SecondaryPortalGate
        pos={[-30, 0, 50]}
        rotY={Math.PI / 2}
        width={25.5}
        clearHeight={8.6}
        title="CỔNG KẾT NỐI NHÀ MÁY · XE VẬN CHUYỂN AT"
        subtitle="CONNECTOR AVENUE · LOGISTICS & SHOWROOM DELIVERY"
        accent="#00C8FF"
        night={night}
      />
      {/* 2. HQ West Staff & VIP Parking Side Gate (X = -148, Z = +37, 14m wide) */}
      <SecondaryPortalGate
        pos={[-148, 0, 37]}
        rotY={-Math.PI / 2}
        width={13.5}
        clearHeight={5.6}
        title="CỔNG PHỤ NHÂN VIÊN & BÃI XE VIP"
        accent="#38BDF8"
        night={night}
        withBarrier
      />
      {/* 3. HQ North Rear Staff & Garden Gate (X = -86, Z = -81, 16m wide) */}
      <SecondaryPortalGate
        pos={[-86, 0, -81]}
        rotY={Math.PI}
        width={15.5}
        clearHeight={5.4}
        title="CỔNG PHỤ NHÂN VIÊN · ĐẠI LỘ BẮC"
        accent="#38BDF8"
        night={night}
        withBooth
      />
      {/* 4. HQ East Central Park Pedestrian Arch (X = -30, Z = +2, 12m wide) */}
      <SecondaryPortalGate
        pos={[-30, 0, 2]}
        rotY={Math.PI / 2}
        width={11.5}
        clearHeight={4.6}
        title="LỐI ĐI BỘ CÔNG VIÊN TRUNG TÂM"
        accent="#34D399"
        night={night}
      />

      {/* ================================================================= */}
      {/* PART B: EV FACTORY HIGH-SECURITY INDUSTRIAL PERIMETER FENCE       */}
      {/*         (World X: +38..+234, Z: -70..+74, 3.35m tall + CCTV!)     */}
      {/* ================================================================= */}
      {facGeo.segments.map((seg, i) => (
        <group key={`fac-seg-${i}`} position={[seg.x, 0, seg.z]} rotation={[0, seg.rotY, 0]}>
          {/* Heavy Reinforced Precast Concrete Industrial Plinth */}
          <mesh position={[0, 0.62, 0]} material={_facPlinthMat} castShadow receiveShadow>
            <boxGeometry args={[0.52, 1.24, seg.len]} />
          </mesh>
          {/* Industrial Safety Bevel Cap */}
          <mesh position={[0, 1.28, 0]} material={_facSteelMat}>
            <boxGeometry args={[0.6, 0.1, seg.len]} />
          </mesh>
          {/* Three Rigid Horizontal Steel Security Rails */}
          {[1.65, 2.48, 3.32].map((ry) => (
            <mesh key={ry} position={[0, ry, 0]} material={_facSteelMat}>
              <boxGeometry args={[0.2, 0.14, seg.len]} />
            </mesh>
          ))}
          {/* High-Tech Cyan/Blue Industrial Perimeter LED Accent */}
          {seg.led && (
            <mesh position={[0, 3.44, 0]}>
              <boxGeometry args={[0.12, 0.08, Math.max(1, seg.len - 0.8)]} />
              <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={ledIntensity} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {/* Tinted Industrial Showcase Glass Sections on South Factory Frontage */}
      {facGeo.glassPanels.map((gp, i) => (
        <mesh key={`fac-gl-${i}`} position={[gp.x, 2.32, gp.z]} rotation={[0, gp.rotY, 0]} material={_facGlassMat}>
          <boxGeometry args={[0.09, 1.92, gp.len]} />
        </mesh>
      ))}

      {/* Instanced Factory Heavy Pillars, Perimeter Flood Lamps, Steel Bars & Night Wash Pools */}
      <instancedMesh ref={facPillarRef} args={[undefined, undefined, facGeo.pillars.length]} material={_facPillarMat} castShadow>
        <boxGeometry args={[0.82, 3.76, 0.82]} />
      </instancedMesh>
      <instancedMesh ref={facLampRef} args={[undefined, undefined, facGeo.pillars.length]}>
        <boxGeometry args={[0.62, 0.18, 0.62]} />
        <meshStandardMaterial color="#E0F2FE" emissive="#7DD3FC" emissiveIntensity={lit ? 2.8 : 0.25} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={facSlatRef} args={[undefined, undefined, facGeo.slats.length]} material={_facSteelMat}>
        <boxGeometry args={[0.09, 2.02, 0.12]} />
      </instancedMesh>
      {lit && (
        <instancedMesh ref={facPoolRef} args={[undefined, undefined, facGeo.pillars.length]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={lightPoolTex}
            transparent
            opacity={night ? 0.36 : 0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </instancedMesh>
      )}

      {/* Factory Brand Signage & Industrial Safety Warning Plaques on Fence */}
      {[
        { pos: [74, 2.25, 74.38] as [number, number, number], rotY: 0, text: 'NGUYỄN ANH TUẤN MOTORS · NHÀ MÁY Ô TÔ ĐIỆN', safety: false },
        { pos: [198, 2.25, 74.38] as [number, number, number], rotY: 0, text: 'KHU VỰC SẢN XUẤT · HẠN CHẾ RA VÀO', safety: true },
        { pos: [234.4, 2.25, 38] as [number, number, number], rotY: Math.PI / 2, text: 'AN TOÀN LAO ĐỘNG · KHU VỰC HẠN CHẾ', safety: true },
        { pos: [84, 2.25, -70.4] as [number, number, number], rotY: Math.PI, text: 'NGUYỄN ANH TUẤN MOTORS · EV GIGAFACTORY', safety: false },
        { pos: [188, 2.25, -70.4] as [number, number, number], rotY: Math.PI, text: 'KHU VỰC AN NINH · CAMERA GIÁM SÁT 24/7', safety: true }
      ].map((sign, i) => (
        <group key={`fac-sign-${i}`} position={sign.pos} rotation={[0, sign.rotY, 0]}>
          <mesh material={sign.safety ? _safetyYellowMat : _facPillarMat}>
            <boxGeometry args={[12.8, 1.35, 0.14]} />
          </mesh>
          <Text
            position={[0, 0, 0.1]}
            fontSize={0.44}
            color={sign.safety ? '#0F172A' : '#38E8FF'}
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
          >
            {sign.text}
          </Text>
        </group>
      ))}

      {/* Corner & Strategic Perimeter Security CCTV Masts (Factory & HQ Corners) */}
      {[
        [38.5, 0, 73.5, Math.PI * 0.25],
        [233.5, 0, 73.5, -Math.PI * 0.25],
        [38.5, 0, -69.5, Math.PI * 0.75],
        [233.5, 0, -69.5, -Math.PI * 0.75],
        [-147.5, 0, 79.5, Math.PI * 0.25],
        [-30.5, 0, 79.5, -Math.PI * 0.25],
        [-147.5, 0, -80.5, Math.PI * 0.75],
        [-30.5, 0, -80.5, -Math.PI * 0.75]
      ].map(([cx, cy, cz, ry], i) => (
        <PerimeterCctvPost key={`cctv-${i}`} pos={[cx, cy, cz]} rotY={ry} night={night} />
      ))}

      {/* Factory Secondary Gates (100% Clear for Multi-Deck AT Carrier Truck & Logistics!) */}
      {/* 1. West Heavy-Truck Carrier Export Gate (X = +38, Z = +50, 22m wide, 8.8m clear!) */}
      <SecondaryPortalGate
        pos={[38, 0, 50]}
        rotY={-Math.PI / 2}
        width={21.5}
        clearHeight={8.8}
        title="CỔNG XUẤT XƯỞNG · XE TẢI CHUYÊN DỤNG AT CARRIER"
        subtitle="HEAVY EV TRANSPORT GATEWAY · KIỂM SOÁT AN NINH"
        accent="#00D4FF"
        night={night}
        industrial
        withBooth
      />
      {/* 2. East Logistics & Supplier Gate connecting to East Avenue X = +246 (X = +234, Z = 0, 16m wide) */}
      <SecondaryPortalGate
        pos={[234, 0, 0]}
        rotY={Math.PI / 2}
        width={15.5}
        clearHeight={7.2}
        title="CỔNG PHỤ LOGISTICS & VẬT TƯ NHÀ MÁY"
        subtitle="LỐI RA VÀO XE VẬN CHUYỂN · ĐẠI LỘ ĐÔNG"
        accent="#FACC15"
        night={night}
        industrial
        withBooth
        withBarrier
      />
      {/* 3. North Staff & Utility Control Gate (X = +136, Z = -70, 14m wide) */}
      <SecondaryPortalGate
        pos={[136, 0, -70]}
        rotY={Math.PI}
        width={13.5}
        clearHeight={5.4}
        title="CỔNG NHÂN VIÊN · KIỂM SOÁT AN NINH"
        accent="#34D399"
        night={night}
        industrial
        withBooth
      />
    </group>
  );
};
