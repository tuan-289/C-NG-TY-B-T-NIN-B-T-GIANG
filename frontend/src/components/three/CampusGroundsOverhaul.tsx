import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { ATLogo3D } from './ATLogo3D';
import { HQGrandMainGate3D } from './HQGrandMainGate3D';
import { CONNECTOR_ROAD_Z, FACTORY_CENTER, HQ_CENTER } from './campusLayout';

interface CampusGroundsOverhaulProps {
  night: boolean;
  sunset?: boolean;
  vipGateOpen?: boolean;
  factoryGateOpen?: boolean;
}

const _darkMat = new THREE.MeshStandardMaterial({ color: '#141922', metalness: 0.72, roughness: 0.28 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#4B5668', metalness: 0.76, roughness: 0.24 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.88, roughness: 0.22 });
const _woodMat = new THREE.MeshStandardMaterial({ color: '#784A24', roughness: 0.74 });
const _stoneMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.58 });
const _grassMat = new THREE.MeshStandardMaterial({ color: '#1E6B3E', roughness: 0.92 });
const _stripeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 });
const _yellowWalkMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.6 });
const _asphaltMat = new THREE.MeshStandardMaterial({ color: '#232A35', roughness: 0.88 });
const _solarMat = new THREE.MeshStandardMaterial({ color: '#0B2545', metalness: 0.78, roughness: 0.22 });
const _waterMat = new THREE.MeshPhysicalMaterial({ color: '#0A4F78', roughness: 0.05, metalness: 0.22, clearcoat: 1 });

const BarrierArm: React.FC<{ pos: [number, number, number]; phase?: number; rotY?: number; forceOpen?: boolean }> = ({
  pos,
  phase = 0,
  rotY = 0,
  forceOpen = false
}) => {
  const armRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!armRef.current || document.hidden) return;
    const targetZ = forceOpen ? 1.28 : Math.sin(clock.elapsedTime * 0.45 + phase) > 0.35 ? 1.1 : 0;
    armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetZ, 0.14);
  });
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.55, 0]} material={_darkMat}>
        <boxGeometry args={[0.38, 1.1, 0.38]} />
      </mesh>
      <group ref={armRef} position={[0, 0.95, 0]}>
        <mesh position={[2.4, 0, 0]}>
          <boxGeometry args={[4.8, 0.12, 0.12]} />
          <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={0.28} />
        </mesh>
      </group>
    </group>
  );
};

/** Sleek Sweeping Aerodynamic Wing Gate (inspired by modern EV campus gate photo!) */
const AerodynamicWingGate: React.FC<{
  pos: [number, number, number];
  title: string;
  accent: string;
  night: boolean;
  forceOpen?: boolean;
}> = ({ pos, title, accent, night, forceOpen = false }) => (
  <group position={pos}>
    {/* Slanted angled support wings far outside the center sightline (±21m!) */}
    <mesh position={[-21, 4.2, 0]} rotation={[0, 0, -0.34]} material={_darkMat} castShadow>
      <boxGeometry args={[1.6, 9.2, 2.2]} />
    </mesh>
    <mesh position={[21, 4.2, 0]} rotation={[0, 0, 0.34]} material={_darkMat} castShadow>
      <boxGeometry args={[1.6, 9.2, 2.2]} />
    </mesh>
    {/* Sweeping thin titanium overhead blade */}
    <mesh position={[0, 8.8, 0]} material={_titaniumMat} castShadow>
      <boxGeometry args={[52, 0.95, 2.4]} />
    </mesh>
    <mesh position={[0, 8.26, 1.24]}>
      <boxGeometry args={[50, 0.12, 0.08]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={night ? 2.4 : 0.65} />
    </mesh>
    <ATLogo3D position={[-15.5, 8.82, 1.38]} scale={0.56} night={night} />
    <Text position={[1.8, 8.84, 1.28]} fontSize={1.08} color="#F8FAFC" anchorX="center" anchorY="middle" fontWeight="bold" letterSpacing={0.08}>
      {title}
    </Text>
    {/* Central low landscaped island dividing ENTRY / EXIT lanes */}
    <mesh position={[0, 0.18, 0]} material={_darkMat}>
      <boxGeometry args={[3.8, 0.36, 7.6]} />
    </mesh>
    <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
      <planeGeometry args={[2.8, 6.2]} />
    </mesh>
    {/* Modern low glass security booth on the far flank */}
    <group position={[-25.5, 0, -1.6]}>
      <mesh position={[0, 1.5, 0]} material={_darkMat}>
        <boxGeometry args={[4.6, 3.0, 3.6]} />
      </mesh>
      <mesh position={[0, 1.65, 1.84]}>
        <planeGeometry args={[3.8, 1.6]} />
        <meshPhysicalMaterial color="#BBD8F0" transparent opacity={0.45} />
      </mesh>
    </group>
    {/* Entry / Exit automated barriers */}
    <BarrierArm pos={[-14.5, 0, 0]} phase={0.8} forceOpen={forceOpen} />
    <BarrierArm pos={[9.7, 0, 0]} phase={2.9} forceOpen={forceOpen} />
  </group>
);

const FlowerPlanter: React.FC<{ pos: [number, number, number]; size: [number, number]; color: string }> = ({
  pos,
  size,
  color
}) => (
  <group position={pos}>
    <mesh position={[0, 0.24, 0]} material={_stoneMat}>
      <boxGeometry args={[size[0], 0.48, size[1]]} />
    </mesh>
    <mesh position={[0, 0.5, 0]} material={_grassMat}>
      <boxGeometry args={[size[0] - 0.4, 0.1, size[1] - 0.4]} />
    </mesh>
    {[-0.3, 0, 0.3].map((f, i) => (
      <mesh key={i} position={[f * size[0], 0.68, (i % 2 === 0 ? -0.15 : 0.15) * size[1]]}>
        <dodecahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

const PlazaBench: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.42, 0]} material={_woodMat}>
      <boxGeometry args={[2.8, 0.14, 0.68]} />
    </mesh>
    <mesh position={[0, 0.78, -0.28]} material={_woodMat}>
      <boxGeometry args={[2.8, 0.42, 0.12]} />
    </mesh>
    <mesh position={[-1.0, 0.2, 0]} material={_darkMat}>
      <boxGeometry args={[0.14, 0.4, 0.6]} />
    </mesh>
    <mesh position={[1.0, 0.2, 0]} material={_darkMat}>
      <boxGeometry args={[0.14, 0.4, 0.6]} />
    </mesh>
  </group>
);

/** Dark-slate architectural reflecting pool lined with tall vertical warm bollards! */
const ReflectingPool: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => (
  <group position={pos}>
    <mesh position={[0, 0.18, 0]} material={_darkMat}>
      <boxGeometry args={[12.5, 0.36, 22]} />
    </mesh>
    <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
      <planeGeometry args={[11.2, 20.6]} />
    </mesh>
    {/* Subtle underwater LED cyan strip */}
    <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.18, 18.6]} />
      <meshStandardMaterial color="#38BDF8" emissive="#00C8FF" emissiveIntensity={night ? 1.8 : 0.4} />
    </mesh>
    {/* Tall slim architectural warm bollards flanking pool (reference photo 4!) */}
    {[-6.8, 6.8].map((bx) =>
      [-8, 0, 8].map((bz) => (
        <group key={`bol-${bx}-${bz}`} position={[bx, 0, bz]}>
          <mesh position={[0, 1.4, 0]} material={_darkMat}>
            <cylinderGeometry args={[0.07, 0.08, 2.8, 6]} />
          </mesh>
          <mesh position={[0, 2.75, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.55, 6]} />
            <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={night ? 3.2 : 0.5} />
          </mesh>
        </group>
      ))
    )}
  </group>
);

const InstancedBollardLights: React.FC<{ positions: Array<[number, number, number]>; night: boolean }> = ({
  positions,
  night
}) => {
  const postRef = useRef<THREE.InstancedMesh>(null);
  const glowRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 0.55, z);
      dummy.updateMatrix();
      postRef.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + 1.15, z);
      dummy.updateMatrix();
      glowRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (postRef.current) postRef.current.instanceMatrix.needsUpdate = true;
    if (glowRef.current) glowRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={postRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.09, 0.12, 1.1, 6]} />
        <meshStandardMaterial color="#1E293B" metalness={0.78} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={glowRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.1, 0.1, 0.22, 6]} />
        <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={night ? 3.2 : 0.35} />
      </instancedMesh>
    </group>
  );
};

export const CampusGroundsOverhaul: React.FC<CampusGroundsOverhaulProps> = ({
  night,
  sunset = false,
  vipGateOpen = false,
  factoryGateOpen = false
}) => {
  const bollardPositions = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [];
    // HQ Grand Promenade
    for (let z = 34; z <= 74; z += 10) {
      pts.push([HQ_CENTER[0] - 8, 0, z], [HQ_CENTER[0] + 8, 0, z]);
    }
    // Straight Horizontal Connector Avenue sidewalks (Z = 50)
    for (let x = -36; x <= 36; x += 12) {
      pts.push([x, 0, CONNECTOR_ROAD_Z - 11.4], [x, 0, CONNECTOR_ROAD_Z + 11.4]);
    }
    // Factory pedestrian walkways (aligned to FACTORY_CENTER = [136, 0, 0])
    for (let x = 66; x <= 206; x += 20) {
      pts.push([x, 0, 44], [x, 0, 62]);
    }
    return pts;
  }, []);

  return (
    <group name="campus-grounds-overhaul-parallel">
      {/* ================================================================= */}
      {/* 1. HQ GROUNDS (CENTERED ON HQ_CENTER = [-86, 0, 0]!)              */}
      {/*    STRAY SOLAR PARKING BOX REMOVED — CLEAN SYMMETRICAL PLAZA!     */}
      {/* ================================================================= */}
      <group position={HQ_CENTER} name="hq-luxury-plaza-grounds">
        {/* Grand Axial Promenade Carpet Leading Straight to Sliding Doors */}
        <mesh position={[0, 0.045, 50]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12.5, 48]} />
          <meshStandardMaterial color="#333C4B" roughness={0.48} metalness={0.22} />
        </mesh>
        {/* Inlaid Champagne Gold Centerline */}
        <mesh position={[0, 0.055, 50]} rotation={[-Math.PI / 2, 0, 0]} material={_champagneMat}>
          <ringGeometry args={[4.4, 4.9, 40]} />
        </mesh>

        {/* Twin Dark-Slate Reflecting Pools flanking the Promenade (Ref Photo 4!) */}
        <ReflectingPool pos={[-15.5, 0, 52]} night={night} />
        <ReflectingPool pos={[15.5, 0, 52]} night={night} />

        {/* Symmetrical Flower Beds & Benches */}
        <FlowerPlanter pos={[-29, 0, 52]} size={[6.2, 2.8]} color="#EC4899" />
        <FlowerPlanter pos={[29, 0, 52]} size={[6.2, 2.8]} color="#F59E0B" />
        <PlazaBench pos={[-8.2, 0, 48]} rotY={Math.PI / 2} />
        <PlazaBench pos={[8.2, 0, 48]} rotY={-Math.PI / 2} />
        <PlazaBench pos={[-8.2, 0, 60]} rotY={Math.PI / 2} />
        <PlazaBench pos={[8.2, 0, 60]} rotY={-Math.PI / 2} />

        {/* Customer & VIP EV Parking (West Flank — neatly enclosed inside HQ West Fence X = -148!) */}
        <group position={[-51, 0.03, 44]} name="hq-customer-vip-parking">
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={_asphaltMat} receiveShadow>
            <planeGeometry args={[16, 32]} />
          </mesh>
          {[-12, -4, 4, 12].map((pz) => (
            <mesh key={`vp-${pz}`} position={[0, 0.02, pz]} rotation={[-Math.PI / 2, 0, 0]} material={_stripeMat}>
              <planeGeometry args={[13.5, 0.16]} />
            </mesh>
          ))}
          {[
            [-3.8, -8, '#0284C7', 'sedan' as ProceduralCarVariant],
            [3.8, -8, '#F8FAFC', 'suv' as ProceduralCarVariant],
            [-3.8, 0, '#1E293B', 'coupe' as ProceduralCarVariant],
            [3.8, 8, '#CBD5E1', 'mpv' as ProceduralCarVariant],
            [-3.8, 8, '#DC2626', 'pickup' as ProceduralCarVariant]
          ].map(([x, z, c, v], i) => (
            <CarModel3D key={i} position={[x as number, 0.06, z as number]} rotation={[0, Math.PI / 2, 0]} color={c as string} variant={v as ProceduralCarVariant} detail="low" scale={0.9} headlightsOn={night} />
          ))}
        </group>

        {/* Delivery EV Waiting Bay (East Flank facing Connector Avenue — zero park overlap!) */}
        <group position={[44, 0.03, 4]} name="hq-delivery-waiting-bay">
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={_asphaltMat} receiveShadow>
            <planeGeometry args={[8.5, 34]} />
          </mesh>
          {[-10, 0, 10].map((pz) => (
            <CarModel3D key={pz} position={[0, 0.05, pz]} rotation={[0, Math.PI / 2, 0]} color={['#00C8FF', '#CBD5E1', '#F8FAFC'][pz === -10 ? 0 : pz === 0 ? 1 : 2]} variant={pz === 0 ? 'suv' : 'sedan'} detail="low" scale={0.9} headlightsOn={night} />
          ))}
        </group>

        {/* MONUMENTAL FUTURISTIC GRAND MAIN GATE — NGUYỄN ANH TUẤN MOTORS HQ & SHOWROOM */}
        <HQGrandMainGate3D pos={[0, 0, 80]} night={night} sunset={sunset} vipGateOpen={vipGateOpen} />
      </group>

      {/* ================================================================= */}
      {/* 2. FACTORY GROUNDS (STRICTLY PARALLEL ON FACTORY_CENTER=[136,0,0])*/}
      {/* ================================================================= */}
      <group position={FACTORY_CENTER} name="factory-grounds-overhaul-parallel">
        {/* Painted Yellow Safe Pedestrian Walkways */}
        <mesh position={[-42, 0.06, 52]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowWalkMat}>
          <planeGeometry args={[2.6, 36]} />
        </mesh>
        <mesh position={[0, 0.06, 46]} rotation={[-Math.PI / 2, 0, 0]} material={_yellowWalkMat}>
          <planeGeometry args={[132, 2.6]} />
        </mesh>

        {/* Factory Zone Directory Monolith Sign */}
        <group position={[26, 0, 68]}>
          <mesh position={[0, 2.4, 0]} material={_darkMat}>
            <boxGeometry args={[3.4, 4.8, 0.45]} />
          </mesh>
          <Text position={[0, 3.3, 0.28]} fontSize={0.28} color="#34D399" anchorX="center" fontWeight="bold">
            EV FACTORY ZONE
          </Text>
          <Text position={[0, 2.5, 0.28]} fontSize={0.18} color="#F8FAFC" anchorX="center">
            1–2: R&D & Pin Gigapack
          </Text>
          <Text position={[0, 1.9, 0.28]} fontSize={0.18} color="#F8FAFC" anchorX="center">
            3–6: Thân xe, Sơn, Lắp ráp
          </Text>
          <Text position={[0, 1.3, 0.28]} fontSize={0.18} color="#FDE68A" anchorX="center">
            7–8: QC, Kho & Bãi Xuất Xưởng
          </Text>
        </group>

        {/* Solar-Shaded Factory Employee & Visitor Parking Lot (shifted cleanly south of Truck Highway Z=50!) */}
        <group position={[-68, 0.04, 67]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={_asphaltMat} receiveShadow>
            <planeGeometry args={[38, 13]} />
          </mesh>
          <mesh position={[0, 3.8, 0]} material={_solarMat} castShadow>
            <boxGeometry args={[34, 0.2, 10]} />
          </mesh>
          {[-12, -6, 0, 6, 12].map((x, i) => (
            <CarModel3D
              key={i}
              position={[x, 0.06, 0]}
              color={['#CBD5E1', '#090D14', '#1D4ED8', '#F8FAFC', '#0F766E'][i]}
              variant={i % 2 === 0 ? 'sedan' : 'suv'}
              detail="low"
              scale={0.85}
              headlightsOn={night}
            />
          ))}
        </group>

        {/* Covered Outdoor Factory Staff Rest Pavilion */}
        <group position={[56, 0, 56]}>
          <mesh position={[0, 0.14, 0]} material={_stoneMat}>
            <boxGeometry args={[18, 0.28, 12]} />
          </mesh>
          <mesh position={[0, 3.8, 0]} material={_darkMat}>
            <boxGeometry args={[17, 0.28, 11]} />
          </mesh>
          <PlazaBench pos={[-4, 0.28, -2]} />
          <PlazaBench pos={[4, 0.28, -2]} />
          <PlazaBench pos={[0, 0.28, 3]} rotY={Math.PI} />
          <FlowerPlanter pos={[-9.5, 0, 0]} size={[2.2, 8.0]} color="#22C55E" />
          <FlowerPlanter pos={[9.5, 0, 0]} size={[2.2, 8.0]} color="#10B981" />
        </group>

        {/* Matching Sweeping Aerodynamic Factory Main Gate (PARALLEL at Z = +80!) */}
        <AerodynamicWingGate
          pos={[0, 0, 80]}
          title="NGUYỄN ANH TUẤN MOTORS · NHÀ MÁY EV"
          accent="#00D4FF"
          night={night}
          forceOpen={factoryGateOpen}
        />
      </group>

      {/* ================================================================= */}
      {/* 3. CITY BUS SHELTERS & TRAFFIC SIGNALS ON MAIN BOULEVARD Z = 97   */}
      {/* ================================================================= */}
      {[-148, -26, 78, 198].map((bx) => (
        <group key={`shelter-${bx}`} position={[bx, 0, 108]}>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[6.4, 3.0, 0.16]} />
            <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.28} depthWrite={false} />
          </mesh>
          <mesh position={[0, 3.05, -0.8]} material={_darkMat}>
            <boxGeometry args={[6.8, 0.22, 2.4]} />
          </mesh>
          <PlazaBench pos={[0, 0, -0.6]} />
        </group>
      ))}
      {/* Note: Static traffic lights removed — replaced by live synchronized 4-way signals in CityLightingAndTraffic3D! */}
      <InstancedBollardLights positions={bollardPositions} night={night} />
    </group>
  );
};
