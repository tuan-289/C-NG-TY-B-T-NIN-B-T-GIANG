import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D } from './CarModel3D';

interface CampusLandscapeEnhancementsProps {
  night: boolean;
}

// === SHARED LIGHTWEIGHT MATERIALS (huge GPU draw-call savings!) ===
const _graniteDark = new THREE.MeshStandardMaterial({ color: '#1F2631', roughness: 0.46, metalness: 0.25 });
const _graniteMid = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.62, metalness: 0.14 });
const _graniteLight = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.65, metalness: 0.1 });
const _woodDeck = new THREE.MeshStandardMaterial({ color: '#784A24', roughness: 0.72, metalness: 0.05 });
const _lawnRich = new THREE.MeshStandardMaterial({ color: '#1E6B3E', roughness: 0.94 });
const _titanium = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.76, roughness: 0.26 });
const _waterMat = new THREE.MeshPhysicalMaterial({ color: '#0A4F78', roughness: 0.05, metalness: 0.22, clearcoat: 1 });
const _trunkMat = new THREE.MeshStandardMaterial({ color: '#4A311E', roughness: 0.92 });
const _palmTrunk = new THREE.MeshStandardMaterial({ color: '#6E553E', roughness: 0.9 });
const _canopyGreen = new THREE.MeshStandardMaterial({ color: '#1E6B3E', roughness: 0.84 });
const _mapleRed = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.78 });
const _mapleAmber = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.78 });
const _shrubGreen = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.86 });
const _flowerPink = new THREE.MeshStandardMaterial({ color: '#EC4899', roughness: 0.8 });
const _flowerGold = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.8 });
const _umbrellaMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.65 });
const _chargerBlue = new THREE.MeshStandardMaterial({ color: '#00C8FF', emissive: '#00C8FF', emissiveIntensity: 1.5 });
const _warmGlow = new THREE.MeshBasicMaterial({ color: '#FEF08A', toneMapped: false });
const _coolGlow = new THREE.MeshBasicMaterial({ color: '#E0F2FE', toneMapped: false });

/** Sleek EV Fast-Charger Pedestal Row */
const EvChargerBank: React.FC<{ pos: [number, number, number]; count?: number; spacing?: number; night: boolean }> = ({
  pos,
  count = 4,
  spacing = 4.2,
  night
}) => (
  <group position={pos}>
    {Array.from({ length: count }).map((_, i) => {
      const x = (i - (count - 1) / 2) * spacing;
      return (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 1.05, 0]} material={_graniteDark}>
            <boxGeometry args={[0.55, 2.1, 0.38]} />
          </mesh>
          <mesh position={[0, 1.5, 0.2]} material={night ? _chargerBlue : _coolGlow}>
            <boxGeometry args={[0.38, 0.55, 0.04]} />
          </mesh>
          <mesh position={[0, 2.12, 0]} material={_chargerBlue}>
            <boxGeometry args={[0.58, 0.08, 0.42]} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/** Outdoor Café Umbrella Table Set (lively street & courtyard plazas!) */
const CafeTableSet: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.42, 0]} material={_woodDeck}>
      <cylinderGeometry args={[0.9, 0.9, 0.08, 12]} />
    </mesh>
    <mesh position={[0, 1.25, 0]} material={_graniteDark}>
      <cylinderGeometry args={[0.04, 0.05, 2.5, 6]} />
    </mesh>
    <mesh position={[0, 2.55, 0]} material={_umbrellaMat}>
      <coneGeometry args={[1.65, 0.72, 8]} />
    </mesh>
  </group>
);

/** Animated Mist / Water Curtain Jets for Terraced Cascade Amphitheater */
const WaterCascadeJets: React.FC<{ night: boolean }> = ({ night }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || document.hidden) return;
    ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.1;
  });
  return (
    <group ref={ref} position={[0, 0.65, -4.4]}>
      {[-3.2, -1.6, 0, 1.6, 3.2].map((x) => (
        <mesh key={x} position={[x, 1.8, 0]}>
          <cylinderGeometry args={[0.06, 0.16, 3.6, 8]} />
          <meshBasicMaterial color={night ? '#BAE6FD' : '#E0F2FE'} transparent opacity={0.58} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Multi-species INSTANCED landscape flora covering ALL campus gardens, parks & boulevards!
 * Uses only 8 draw calls for ~200 trees, crimson maples, palms, hedges & flower beds!
 */
const MultiSpeciesCampusFlora: React.FC<{ night: boolean }> = ({ night }) => {
  const greenTrunks = useRef<THREE.InstancedMesh>(null);
  const greenCrowns = useRef<THREE.InstancedMesh>(null);
  const mapleTrunks = useRef<THREE.InstancedMesh>(null);
  const mapleCrowns = useRef<THREE.InstancedMesh>(null);
  const palmTrunks = useRef<THREE.InstancedMesh>(null);
  const palmCrowns = useRef<THREE.InstancedMesh>(null);
  const hedgeRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);

  const data = useMemo(() => {
    const greens: Array<[number, number, number, number]> = [];
    const maples: Array<[number, number, number, number]> = [];
    const palms: Array<[number, number, number, number]> = [];
    const hedges: Array<[number, number, number, number]> = [];
    const flowers: Array<[number, number, number, number]> = [];

    // 1. HQ Rear Garden & Terraced Amphitheater (strictly south of Z = -84, clear of North Urban District!)
    for (const [x, z] of [
      [-118, -48], [-110, -68], [-58, -48], [-44, -68],
      [-20, -48], [-20, -78],
      [12, -48], [12, -78]
    ]) {
      greens.push([x, 0, z, 1.05 + ((Math.abs(x + z) % 4) * 0.12)]);
    }
    // Autumn crimson Japanese Maple accents framing Terraced Cascade & Park! (Ref Photo 1!)
    for (const [x, z] of [
      [-98, -50], [-74, -50], [-102, -62], [-70, -62],
      [-16, -6], [8, -6], [-16, 12], [8, 12],
      [-96, 36], [-76, 36]
    ]) {
      maples.push([x, 0, z, 0.92 + ((Math.abs(x) % 3) * 0.1)]);
    }
    // Ornamental Palms flanking Main Boulevard & Gates!
    for (const [x, z] of [
      [-116, 78], [-56, 78], [-106, 86], [-66, 86],
      [106, 78], [166, 78], [114, 86], [158, 86],
      [-126, 22], [-46, 22], [18, 86], [-32, 86]
    ]) {
      palms.push([x, 0, z, 1.0]);
    }
    // Low manicured hedges bordering HQ plaza, rear park & Factory greenbelt (strictly south of Z = -84!)
    for (let x = -132; x <= -40; x += 8) {
      hedges.push([x, 0, -28, 1.0]);
      if (Math.abs(x - (-86)) > 16) hedges.push([x, 0, -82, 1.0]);
    }
    for (let x = 44; x <= 220; x += 14) {
      hedges.push([x, 0, -76, 1.0]);
    }
    // Multi-color flower beds around HQ plaza, cascade, central park & avenues
    for (const [x, z] of [
      [-104, -54], [-68, -54], [-96, -66], [-76, -66],
      [-48, -58], [-124, -58], [-22, -16], [14, -16],
      [-22, 20], [14, 20], [-104, 42], [-68, 42]
    ]) {
      flowers.push([x, 0, z, 1.0]);
    }
    // Compact Factory North Greenbelt Buffer along fence (Z = -81, strictly south of North Urban Avenue!)
    for (const [x, z] of [
      [52, -81], [94, -81], [136, -81], [178, -81], [218, -81]
    ]) {
      greens.push([x, 0, z, 1.02]);
    }

    return { greens, maples, palms, hedges, flowers };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const fill = (
      ref: React.RefObject<THREE.InstancedMesh>,
      arr: Array<[number, number, number, number]>,
      yOff: number,
      sx = 1,
      sy = 1,
      sz = 1
    ) => {
      if (!ref.current) return;
      arr.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y + yOff * s, z);
        dummy.rotation.set(0, i * 0.77, 0);
        dummy.scale.set(s * sx, s * sy, s * sz);
        dummy.updateMatrix();
        ref.current!.setMatrixAt(i, dummy.matrix);
      });
      ref.current.instanceMatrix.needsUpdate = true;
    };

    fill(greenTrunks, data.greens, 1.6);
    fill(greenCrowns, data.greens, 4.1, 1.25, 1.08, 1.25);
    fill(mapleTrunks, data.maples, 1.45);
    fill(mapleCrowns, data.maples, 3.6, 1.35, 0.92, 1.35);
    fill(palmTrunks, data.palms, 2.8);
    fill(palmCrowns, data.palms, 5.7, 1.5, 0.45, 1.5);
    fill(hedgeRef, data.hedges, 0.45, 2.4, 0.9, 1.1);
    fill(flowerRef, data.flowers, 0.32, 1.4, 0.65, 1.4);
  }, [data]);

  return (
    <group name="multi-species-campus-flora">
      <instancedMesh ref={greenTrunks} args={[undefined, undefined, data.greens.length]} material={_trunkMat}>
        <cylinderGeometry args={[0.16, 0.28, 3.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={greenCrowns} args={[undefined, undefined, data.greens.length]} material={night ? _shrubGreen : _canopyGreen}>
        <dodecahedronGeometry args={[1.65, 0]} />
      </instancedMesh>

      <instancedMesh ref={mapleTrunks} args={[undefined, undefined, data.maples.length]} material={_trunkMat}>
        <cylinderGeometry args={[0.13, 0.22, 2.9, 6]} />
      </instancedMesh>
      <instancedMesh ref={mapleCrowns} args={[undefined, undefined, data.maples.length]} material={_mapleRed}>
        <dodecahedronGeometry args={[1.45, 1]} />
      </instancedMesh>

      <instancedMesh ref={palmTrunks} args={[undefined, undefined, data.palms.length]} material={_palmTrunk}>
        <cylinderGeometry args={[0.11, 0.2, 5.6, 6]} />
      </instancedMesh>
      <instancedMesh ref={palmCrowns} args={[undefined, undefined, data.palms.length]} material={_mapleAmber}>
        <coneGeometry args={[1.9, 1.8, 7]} />
      </instancedMesh>

      <instancedMesh ref={hedgeRef} args={[undefined, undefined, data.hedges.length]} material={_shrubGreen}>
        <boxGeometry args={[2.4, 0.9, 1.1]} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, data.flowers.length]} material={_flowerPink}>
        <dodecahedronGeometry args={[0.85, 0]} />
      </instancedMesh>
    </group>
  );
};

export const CampusLandscapeEnhancements: React.FC<CampusLandscapeEnhancementsProps> = ({ night }) => {
  return (
    <group name="campus-mega-landscape-enhancements">
      {/* ================================================================= */}
      {/* 1. HQ REAR TERRACED WATER CASCADE AMPHITHEATER (Ref Photo 1!)     */}
      {/*    Located directly behind HQ [-86, 0, -56] (ZERO blocking wall!) */}
      {/* ================================================================= */}
      <group position={[-86, 0, -56]} name="hq-terraced-water-cascade">
        {/* Paved dark granite plaza framing the cascade */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[64, 42]} />
          <meshStandardMaterial color="#2D3542" roughness={0.6} metalness={0.14} />
        </mesh>
        {/* Multi-tier illuminated wooden amphitheater seating steps */}
        {[0, 1, 2, 3].map((step) => (
          <group key={step} position={[0, step * 0.34 + 0.17, 7.5 - step * 1.9]}>
            <mesh material={_woodDeck}>
              <boxGeometry args={[18, 0.32, 1.8]} />
            </mesh>
            <mesh position={[0, 0.14, 0.92]} material={_warmGlow}>
              <boxGeometry args={[17.2, 0.06, 0.06]} />
            </mesh>
          </group>
        ))}
        {/* Flanking stepped cascading reflecting pools! */}
        {[-12.5, 12.5].map((px) =>
          [0, 1, 2].map((tier) => (
            <group key={`${px}-${tier}`} position={[px, tier * 0.38, 3.8 - tier * 3.4]}>
              <mesh position={[0, 0.2, 0]} material={_graniteDark}>
                <boxGeometry args={[6.4, 0.4, 3.2]} />
              </mesh>
              <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
                <planeGeometry args={[5.8, 2.7]} />
              </mesh>
              <mesh position={[0, 0.43, 1.38]} material={night ? _coolGlow : _chargerBlue}>
                <boxGeometry args={[5.8, 0.08, 0.06]} />
              </mesh>
            </group>
          ))
        )}
        {/* Main upper granite mirror pool + animated mist jets */}
        <mesh position={[0, 0.42, -5.8]} material={_graniteDark}>
          <boxGeometry args={[20, 0.84, 7.4]} />
        </mesh>
        <mesh position={[0, 0.86, -5.8]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
          <planeGeometry args={[18.8, 6.4]} />
        </mesh>
        <WaterCascadeJets night={night} />
        {/* Warm vertical garden light columns (Ref Photo 2!) */}
        {[-22, -16, 16, 22].map((lx) => (
          <group key={`lc-${lx}`} position={[lx, 0, 12]}>
            <mesh position={[0, 1.9, 0]} material={_graniteDark}>
              <boxGeometry args={[0.24, 3.8, 0.24]} />
            </mesh>
            <mesh position={[0, 2.4, 0.14]} material={_warmGlow}>
              <boxGeometry args={[0.08, 1.8, 0.04]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 2. HQ OUTDOOR EV LAUNCH & EVENT PAVILION (West-Rear [-132,0,-38]) */}
      {/* ================================================================= */}
      <group position={[-132, 0, -44]} name="hq-outdoor-ev-launch-deck">
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[28, 34]} />
          <meshStandardMaterial color="#374151" roughness={0.48} metalness={0.2} />
        </mesh>
        {/* Cantilevered Dark Steel Event Canopy */}
        <mesh position={[0, 4.6, 0]} material={_graniteDark} castShadow>
          <boxGeometry args={[22, 0.34, 28]} />
        </mesh>
        <mesh position={[0, 4.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 26]} />
          <meshStandardMaterial color="#E2E8F0" emissive="#FFF4E0" emissiveIntensity={night ? 0.45 : 0.18} />
        </mesh>
        {[-9, 9].map((cx) =>
          [-12, 12].map((cz) => (
            <mesh key={`ep-${cx}-${cz}`} position={[cx, 2.3, cz]} material={_titanium}>
              <cylinderGeometry args={[0.22, 0.26, 4.6, 8]} />
            </mesh>
          ))
        )}
        <ATLogo3D position={[0, 5.4, 14.1]} scale={0.5} night={night} />
        {/* 3 Launch Showcase EVs */}
        <CarModel3D position={[0, 0.08, 7]} color="#F8FAFC" variant="coupe" scale={0.98} rotation={[0, 0.35, 0]} headlightsOn={night} />
        <CarModel3D position={[-4.5, 0.08, -2]} color="#00C8FF" variant="suv" scale={0.96} rotation={[0, 0.25, 0]} headlightsOn={night} />
        <CarModel3D position={[4.5, 0.08, -8]} color="#D4AF37" variant="sedan" scale={0.96} rotation={[0, -0.3, 0]} headlightsOn={night} />
      </group>

      {/* ================================================================= */}
      {/* 3. HQ STAFF CAFÉ TERRACE & LOUNGE PAVILION (East-Rear [-42,0,-68])*/}
      {/* ================================================================= */}
      <group position={[-42, 0, -68]} name="hq-outdoor-cafe-pavilion">
        <mesh position={[0, 0.1, 0]} material={_graniteLight}>
          <boxGeometry args={[22, 0.2, 20]} />
        </mesh>
        <mesh position={[0, 0.22, -4]} material={_graniteDark}>
          <boxGeometry args={[12, 0.4, 5.2]} />
        </mesh>
        <mesh position={[0, 2.2, -4]} material={_graniteDark}>
          <boxGeometry args={[11, 3.6, 4.4]} />
        </mesh>
        <mesh position={[0, 4.1, -3]} material={_titanium} castShadow>
          <boxGeometry args={[15, 0.28, 9]} />
        </mesh>
        <Text position={[0, 3.2, -1.72]} fontSize={0.52} color="#FDE68A" anchorX="center" fontWeight="bold">
          AT COFFEE & LOUNGE
        </Text>
        <CafeTableSet pos={[-6, 0.2, 4]} />
        <CafeTableSet pos={[0, 0.2, 5.5]} />
        <CafeTableSet pos={[6, 0.2, 4]} />
      </group>

      {/* ================================================================= */}
      {/* 4. CITY PUBLIC EV CHARGING & CAFÉ PLAZAS (FRONT BOULEVARD ONLY)   */}
      {/*    (All 3 obsolete rear parking / charging / PDI hubs deleted and */}
      {/*     replaced by NorthUrbanDistrict3D!)                            */}
      {/* ================================================================= */}
      <group position={[-176, 0, 126]} name="city-west-cafe-ev-plaza">
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={_graniteMid} receiveShadow>
          <planeGeometry args={[28, 22]} />
        </mesh>
        <EvChargerBank pos={[-6, 0, -6]} count={3} spacing={4.0} night={night} />
        <CafeTableSet pos={[6, 0.05, 4]} />
        <CafeTableSet pos={[10, 0.05, -2]} />
      </group>

      <group position={[236, 0, 134]} name="city-east-service-ev-plaza">
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={_graniteMid} receiveShadow>
          <planeGeometry args={[32, 26]} />
        </mesh>
        <mesh position={[0, 3.2, -5]} material={_graniteDark} castShadow>
          <boxGeometry args={[22, 6.4, 10]} />
        </mesh>
        <Text position={[0, 5.2, 0.2]} fontSize={0.95} color="#38BDF8" anchorX="center" fontWeight="bold">
          AT EV SERVICE & CHARGE
        </Text>
        <EvChargerBank pos={[0, 0, 6]} count={4} spacing={5.0} night={night} />
      </group>

      {/* Clean Low Connecting Stone Promenade between HQ Rear Garden & Central Park (strictly south of Z = -86!) */}
      <mesh position={[-38, 0.03, -64]} rotation={[-Math.PI / 2, 0, 0]} material={_graniteMid} receiveShadow>
        <planeGeometry args={[64, 5.2]} />
      </mesh>
      <mesh position={[-4, 0.03, -68]} rotation={[-Math.PI / 2, 0, 0]} material={_lawnRich} receiveShadow>
        <planeGeometry args={[64, 34]} />
      </mesh>
      {/* Low Flower & Sculpture Focal Point linking Rear Parks */}
      <group position={[-4, 0.05, -72]}>
        <mesh position={[0, 0.16, 0]} material={_graniteDark}>
          <cylinderGeometry args={[6.2, 6.6, 0.32, 28]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_waterMat}>
          <circleGeometry args={[5.5, 28]} />
        </mesh>
        <mesh position={[0, 0.52, 0]} material={_flowerGold}>
          <dodecahedronGeometry args={[1.2, 0]} />
        </mesh>
      </group>

      {/* Multi-Species Instanced Flora across ALL Gardens, Parks & Avenues */}
      <MultiSpeciesCampusFlora night={night} />
    </group>
  );
};
