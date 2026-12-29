import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { getBillboardTexture, getBuildingFacadeTexture } from './proceduralTextures';

interface ShanghaiMegacity3DProps {
  night: boolean;
}

// === SHARED LIGHTWEIGHT ARCHITECTURAL MATERIALS (ZERO extra pointLights!) ===
const _concrete = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72, metalness: 0.14 });
const _graniteDark = new THREE.MeshStandardMaterial({ color: '#1E2530', roughness: 0.48, metalness: 0.34 });
const _steelWhite = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.32, metalness: 0.65 });
const _steelSilver = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.28, metalness: 0.78 });
const _goldTrim = new THREE.MeshStandardMaterial({ color: '#D4AF37', roughness: 0.22, metalness: 0.88 });
const _parkGrass = new THREE.MeshStandardMaterial({ color: '#1D6B3E', roughness: 0.94 });
const _cableMat = new THREE.MeshBasicMaterial({ color: '#CBD5E1' });
const _trainBody = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.28, metalness: 0.55 });
const _cyanEdge = new THREE.MeshStandardMaterial({ color: '#00C8FF', emissive: '#00C8FF', emissiveIntensity: 1.6 });
const _goldEdge = new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#F59E0B', emissiveIntensity: 1.4 });
const _magentaEdge = new THREE.MeshStandardMaterial({ color: '#E879F9', emissive: '#C026D3', emissiveIntensity: 1.6 });
const _emeraldEdge = new THREE.MeshStandardMaterial({ color: '#34D399', emissive: '#10B981', emissiveIntensity: 1.5 });

/** 1. ORIENTAL PEARL–INSPIRED SPIRE (twin glowing spheres + tripod legs + soaring needle!) */
const PearlOrientSpire: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => (
  <group position={pos} name="landmark-pearl-orient-spire">
    {/* Podium base */}
    <mesh position={[0, 5, 0]} material={_graniteDark}>
      <cylinderGeometry args={[20, 24, 10, 18]} />
    </mesh>
    {/* Tripod angled support legs */}
    {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, i) => (
      <mesh key={i} position={[Math.sin(a) * 14, 34, Math.cos(a) * 14]} rotation={[Math.cos(a) * -0.26, 0, Math.sin(a) * 0.26]} material={_steelWhite}>
        <cylinderGeometry args={[2.2, 3.2, 62, 10]} />
      </mesh>
    ))}
    {/* Central vertical shafts */}
    {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, i) => (
      <mesh key={`s-${i}`} position={[Math.sin(a) * 6.2, 92, Math.cos(a) * 6.2]} material={_steelWhite}>
        <cylinderGeometry args={[2.1, 2.5, 138, 10]} />
      </mesh>
    ))}
    {/* Lower Mega-Sphere */}
    <mesh position={[0, 52, 0]}>
      <sphereGeometry args={[17.5, 22, 18]} />
      <meshPhysicalMaterial
        color={night ? '#9333EA' : '#D8B4FE'}
        emissive={night ? '#C026D3' : '#000000'}
        emissiveIntensity={night ? 0.72 : 0}
        metalness={0.62}
        roughness={0.18}
        clearcoat={1}
      />
    </mesh>
    <mesh position={[0, 52, 0]} rotation={[Math.PI / 2, 0, 0]} material={night ? _cyanEdge : _steelSilver}>
      <torusGeometry args={[17.8, 0.7, 8, 28]} />
    </mesh>
    {/* Upper Observation Sphere */}
    <mesh position={[0, 148, 0]}>
      <sphereGeometry args={[12.5, 20, 16]} />
      <meshPhysicalMaterial
        color={night ? '#0284C7' : '#BAE6FD'}
        emissive={night ? '#00C8FF' : '#000000'}
        emissiveIntensity={night ? 0.75 : 0}
        metalness={0.68}
        roughness={0.16}
        clearcoat={1}
      />
    </mesh>
    <mesh position={[0, 148, 0]} rotation={[Math.PI / 2, 0, 0]} material={night ? _magentaEdge : _goldTrim}>
      <torusGeometry args={[12.8, 0.6, 8, 28]} />
    </mesh>
    {/* Space Module & Needle Spire */}
    <mesh position={[0, 188, 0]} material={_steelWhite}>
      <cylinderGeometry args={[0.9, 3.6, 68, 10]} />
    </mesh>
    <mesh position={[0, 198, 0]} material={night ? _magentaEdge : _steelSilver}>
      <sphereGeometry args={[4.4, 12, 12]} />
    </mesh>
    <mesh position={[0, 232, 0]}>
      <cylinderGeometry args={[0.35, 0.85, 34, 8]} />
      <meshStandardMaterial color="#FFFFFF" emissive={night ? '#EF4444' : '#000000'} emissiveIntensity={night ? 1.8 : 0} />
    </mesh>
  </group>
);

/** 2. SHANGHAI TOWER–INSPIRED HELICAL TWISTING MEGATOWER (272m!) */
const TwistMegatower: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => {
  const tex = useMemo(() => getBuildingFacadeTexture('sh-twist', '#0F2744', '#67E8F9', '#0B1730', night, 10, 8), [night]);
  return (
    <group position={pos} name="landmark-shanghai-twist-tower">
      {Array.from({ length: 8 }).map((_, i) => {
        const y = 17 + i * 31;
        const rBot = 24 - i * 1.9;
        const rTop = 22.2 - i * 1.9;
        return (
          <group key={i} position={[0, y, 0]} rotation={[0, i * 0.2, 0]}>
            <mesh>
              <cylinderGeometry args={[rTop, rBot, 30.2, 16]} />
              <meshStandardMaterial
                map={tex}
                emissive={night ? '#FFFFFF' : '#000000'}
                emissiveMap={night ? tex : undefined}
                emissiveIntensity={night ? 0.56 : 0}
                metalness={0.58}
                roughness={0.22}
              />
            </mesh>
            {/* Glowing sky-garden terrace ring between twisted tiers */}
            <mesh position={[0, 15.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[rTop - 1.2, rTop + 0.8, 16]} />
              <meshStandardMaterial
                color={night ? '#00C8FF' : '#94A3B8'}
                emissive={night ? '#00C8FF' : '#000000'}
                emissiveIntensity={night ? 1.7 : 0}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        );
      })}
      {/* Spiral crown cap */}
      <mesh position={[0, 266, 0]} material={night ? _cyanEdge : _steelSilver}>
        <cylinderGeometry args={[2.2, 9.2, 14, 12]} />
      </mesh>
    </group>
  );
};

/** 3. SWFC–INSPIRED APERTURE FINANCIAL TOWER (244m hollow sky portal!) */
const ApertureTower: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => {
  const tex = useMemo(() => getBuildingFacadeTexture('sh-swfc', '#1E293B', '#BAE6FD', '#0F172A', night, 9, 24), [night]);
  return (
    <group position={pos} name="landmark-swfc-aperture-tower">
      {/* Main lower body */}
      <mesh position={[0, 96, 0]}>
        <boxGeometry args={[38, 192, 24]} />
        <meshStandardMaterial map={tex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? tex : undefined} emissiveIntensity={night ? 0.54 : 0} metalness={0.52} roughness={0.26} />
      </mesh>
      {/* Left & Right upper framing piers creating iconic hollow sky portal! */}
      {[-14, 14].map((px) => (
        <mesh key={px} position={[px, 212, 0]}>
          <boxGeometry args={[9.5, 42, 20]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#0EA5E9' : '#000000'} emissiveIntensity={night ? 0.3 : 0} metalness={0.62} roughness={0.24} />
        </mesh>
      ))}
      {/* Glowing Top Bridge Beam */}
      <mesh position={[0, 236, 0]} material={_graniteDark}>
        <boxGeometry args={[37.5, 8.5, 20]} />
      </mesh>
      <mesh position={[0, 232, 0]} material={night ? _emeraldEdge : _steelSilver}>
        <boxGeometry args={[28, 1.2, 20.6]} />
      </mesh>
      <mesh position={[0, 192.8, 0]} material={night ? _cyanEdge : _steelSilver}>
        <boxGeometry args={[28, 1.2, 20.6]} />
      </mesh>
    </group>
  );
};

/** 4. JINMAO–INSPIRED STEPPED ART-DECO PAGODA TOWER (208m!) */
const PagodaSpireTower: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => {
  const tex = useMemo(() => getBuildingFacadeTexture('sh-jinmao', '#262936', '#FDE68A', '#111827', night, 8, 8), [night]);
  return (
    <group position={pos} name="landmark-jinmao-pagoda-tower">
      {[
        [34, 48, 24], [30, 38, 66], [26, 32, 99], [22, 26, 126],
        [18, 22, 148], [14, 18, 166], [10, 14, 180]
      ].map(([w, h, y], i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh>
            <boxGeometry args={[w, h, w]} />
            <meshStandardMaterial map={tex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? tex : undefined} emissiveIntensity={night ? 0.56 : 0} metalness={0.5} roughness={0.28} />
          </mesh>
          <mesh position={[0, h / 2 + 0.3, 0]} material={night ? _goldEdge : _goldTrim}>
            <boxGeometry args={[w + 1.2, 0.8, w + 1.2]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 198, 0]} material={night ? _goldEdge : _steelWhite}>
        <cylinderGeometry args={[0.5, 2.8, 24, 8]} />
      </mesh>
    </group>
  );
};

/** 5. TWIN SKYBRIDGE TOWERS (164m linked corporate glass towers!) */
const TwinSkybridgeTowers: React.FC<{ pos: [number, number, number]; night: boolean }> = ({ pos, night }) => {
  const tex = useMemo(() => getBuildingFacadeTexture('sh-twin', '#16253B', '#93C5FD', '#0F172A', night, 7, 18), [night]);
  return (
    <group position={pos} name="landmark-twin-skybridge-towers">
      {[-24, 24].map((tx) => (
        <group key={tx} position={[tx, 0, 0]}>
          <mesh position={[0, 76, 0]}>
            <boxGeometry args={[28, 152, 22]} />
            <meshStandardMaterial map={tex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? tex : undefined} emissiveIntensity={night ? 0.52 : 0} metalness={0.54} roughness={0.24} />
          </mesh>
          <mesh position={[0, 154, 0]} material={night ? _cyanEdge : _steelSilver}>
            <boxGeometry args={[29, 2.2, 23]} />
          </mesh>
        </group>
      ))}
      {/* Glowing Suspended Skybridge at Y = 108m */}
      <mesh position={[0, 108, 0]}>
        <boxGeometry args={[26, 9, 12]} />
        <meshStandardMaterial color="#BAE6FD" emissive={night ? '#38BDF8' : '#000000'} emissiveIntensity={night ? 0.95 : 0} metalness={0.7} roughness={0.18} />
      </mesh>
    </group>
  );
};

/** Cable-Stayed Huangpu River Bridge (sweeping A-frame pylons + fan cables!) */
const CableStayedBridge: React.FC<{ x: number; zCenter: number; night: boolean }> = ({ x, zCenter, night }) => (
  <group position={[x, 0, zCenter]} name={`cable-stayed-bridge-${x}`}>
    {/* Elevated Highway Deck spanning river */}
    <mesh position={[0, 8.5, 0]} material={_concrete}>
      <boxGeometry args={[18, 2.0, 126]} />
    </mesh>
    {/* Edge glowing LED rails */}
    {[-8.8, 8.8].map((rx) => (
      <mesh key={rx} position={[rx, 9.8, 0]} material={night ? _goldEdge : _steelWhite}>
        <boxGeometry args={[0.35, 0.5, 124]} />
      </mesh>
    ))}
    {/* Twin iconic A-frame Steel Pylons */}
    {[-28, 28].map((pz) => (
      <group key={pz} position={[0, 0, pz]}>
        <mesh position={[-8.2, 28, 0]} rotation={[0, 0, -0.14]} material={_steelWhite}>
          <boxGeometry args={[2.2, 58, 2.8]} />
        </mesh>
        <mesh position={[8.2, 28, 0]} rotation={[0, 0, 0.14]} material={_steelWhite}>
          <boxGeometry args={[2.2, 58, 2.8]} />
        </mesh>
        <mesh position={[0, 42, 0]} material={_steelWhite}>
          <boxGeometry args={[12, 2.4, 2.6]} />
        </mesh>
        <mesh position={[0, 56.5, 0]} material={night ? _cyanEdge : _steelWhite}>
          <boxGeometry args={[4.5, 3.0, 2.8]} />
        </mesh>
        {/* Fan stay cables */}
        {[-18, -10, 10, 18].map((off) => (
          <mesh key={off} position={[0, 31, off]} rotation={[off * -0.025, 0, 0]} material={_cableMat}>
            <cylinderGeometry args={[0.14, 0.14, 42, 4]} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** Animated Elevated High-Speed Metro Bullet Train gliding across South Skyline! */
const ElevatedMetroTrain: React.FC<{ night: boolean }> = ({ night }) => {
  const trainRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!trainRef.current || document.hidden) return;
    const t = clock.elapsedTime * 34;
    trainRef.current.position.x = ((t % 1200) - 600);
  });
  return (
    <group position={[0, 12.6, 315]}>
      {/* Concrete Viaduct Track */}
      <mesh position={[0, -1.6, 0]} material={_concrete}>
        <boxGeometry args={[1280, 1.8, 9.5]} />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i} position={[-560 + i * 66, -7.2, 0]} material={_concrete}>
          <boxGeometry args={[2.4, 11.2, 3.8]} />
        </mesh>
      ))}
      <group ref={trainRef}>
        {[-18, 0, 18].map((cx) => (
          <group key={cx} position={[cx, 0.6, 0]}>
            <mesh material={_trainBody}>
              <boxGeometry args={[16.2, 3.2, 3.2]} />
            </mesh>
            <mesh position={[0, 0.4, 0]} material={night ? _cyanEdge : _steelSilver}>
              <boxGeometry args={[16.3, 0.75, 3.26]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Instanced Distant Horizon Cityscape (~96 varied towers extending to fog horizon in ALL 4 directions — 2 draw calls!) */
const OuterHorizonCityRing: React.FC<{ night: boolean }> = ({ night }) => {
  const towerRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const towers = useMemo(() => {
    const arr: Array<[number, number, number, number, number]> = [];
    // Far North behind Pudong skyline (Z = -580..-680)
    for (let x = -720; x <= 720; x += 68) {
      arr.push([x, -595 - ((Math.abs(x) % 5) * 18), 34, 85 + ((Math.abs(x * 7) % 9) * 18), 30]);
    }
    // Far East & West horizon walls
    for (let z = -520; z <= 480; z += 68) {
      arr.push([-585 - ((Math.abs(z) % 4) * 18), z, 32, 60 + ((Math.abs(z * 5) % 8) * 15), 28]);
      arr.push([605 + ((Math.abs(z) % 4) * 18), z, 32, 65 + ((Math.abs(z * 3) % 8) * 16), 28]);
    }
    // Far South horizon behind Metro Viaduct (Z = +410..+480)
    for (let x = -520; x <= 560; x += 72) {
      arr.push([x, 425 + ((Math.abs(x) % 4) * 16), 34, 52 + ((Math.abs(x * 11) % 7) * 14), 28]);
    }
    return arr;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    towers.forEach(([x, z, w, h, d], i) => {
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      towerRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, h + 1.0, z);
      dummy.scale.set(w * 1.03, 1.8, d * 1.03);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (towerRef.current) towerRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [towers]);

  return (
    <group name="outer-horizon-skyline-ring">
      <instancedMesh ref={towerRef} args={[undefined, undefined, towers.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={night ? '#162844' : '#7B8CA3'}
          emissive={night ? '#1E3A5F' : '#000000'}
          emissiveIntensity={night ? 0.42 : 0}
          roughness={0.5}
          metalness={0.32}
        />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, towers.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={night ? '#38BDF8' : '#CBD5E1'}
          emissive={night ? '#38BDF8' : '#000000'}
          emissiveIntensity={night ? 1.1 : 0}
        />
      </instancedMesh>
    </group>
  );
};

export const ShanghaiMegacity3D: React.FC<ShanghaiMegacity3DProps> = ({ night }) => {
  const bundBillboardTex = useMemo(
    () => getBillboardTexture('SHANGHAI BUND MALL', 'LUXURY · DINING · GLOBAL BRANDS', '#071426', '#1E3A8A', '#FDE68A'),
    []
  );
  const cbdTex = useMemo(() => getBuildingFacadeTexture('east-cbd', '#142238', '#7DD3FC', '#0B1730', night, 8, 18), [night]);
  const resTex = useMemo(() => getBuildingFacadeTexture('west-res', '#334155', '#FDE68A', '#1E293B', night, 7, 14), [night]);

  return (
    <group name="shanghai-pudong-megacity-layer">
      {/* === 1. HUANGPU-INSPIRED WATERFRONT RIVER (Z = -345, 1960m wide!) === */}
      <group position={[0, -0.05, -345]} name="huangpu-waterfront-river">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1960, 112]} />
          <meshPhysicalMaterial
            color={night ? '#07223B' : '#0A4F78'}
            roughness={night ? 0.08 : 0.1}
            metalness={0.35}
            clearcoat={1}
          />
        </mesh>
        {/* South & North Granite Bund Embankment Promenades + Glowing Rails */}
        {[-58, 58].map((bz) => (
          <group key={bz} position={[0, 0.35, bz]}>
            <mesh material={_graniteDark}>
              <boxGeometry args={[1960, 1.2, 8.5]} />
            </mesh>
            <mesh position={[0, 0.72, bz > 0 ? -4.0 : 4.0]} material={night ? (bz > 0 ? _goldEdge : _cyanEdge) : _steelSilver}>
              <boxGeometry args={[1960, 0.25, 0.3]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Two Iconic Cable-Stayed Bridges Crossing the River cleanly aligned with N–S Avenues! */}
      <CableStayedBridge x={-158} zCenter={-345} night={night} />
      <CableStayedBridge x={246} zCenter={-345} night={night} />

      {/* === 2. PUDONG FINANCIAL SKYLINE (7 UNIQUE ICONIC SKYSCRAPERS!) === */}
      <PearlOrientSpire pos={[-180, 0, -455]} night={night} />
      <TwistMegatower pos={[0, 0, -475]} night={night} />
      <ApertureTower pos={[150, 0, -460]} night={night} />
      <PagodaSpireTower pos={[295, 0, -450]} night={night} />
      <TwinSkybridgeTowers pos={[455, 0, -230]} night={night} />

      {/* Diamond Prism Crown Tower (West Pudong) */}
      <group position={[-330, 0, -465]} name="landmark-diamond-crown-tower">
        <mesh position={[0, 92, 0]}>
          <boxGeometry args={[36, 184, 28]} />
          <meshStandardMaterial map={cbdTex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? cbdTex : undefined} emissiveIntensity={night ? 0.54 : 0} metalness={0.55} roughness={0.24} />
        </mesh>
        <mesh position={[0, 198, 0]} rotation={[0, Math.PI / 4, 0]} material={night ? _goldEdge : _goldTrim}>
          <coneGeometry args={[24, 34, 4]} />
        </mesh>
      </group>

      {/* Slanted Waterfront 5-Star Sail Hotel (East Pudong) */}
      <group position={[450, 0, -445]} name="landmark-sail-hotel">
        {[0, 1, 2, 3, 4].map((t) => (
          <mesh key={t} position={[t * 2.2, 18 + t * 30, 0]}>
            <boxGeometry args={[38 - t * 5.2, 29, 20]} />
            <meshStandardMaterial map={resTex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? resTex : undefined} emissiveIntensity={night ? 0.58 : 0} metalness={0.48} roughness={0.26} />
          </mesh>
        ))}
        <mesh position={[8, 166, 0]} material={night ? _cyanEdge : _steelWhite}>
          <boxGeometry args={[18, 2.2, 21]} />
        </mesh>
      </group>

      {/* === 3. EAST CBD OFFICE CLUSTER & WEST RESIDENTIAL HIGH-RISES === */}
      {[
        [445, -110, 34, 118, 28], [505, -145, 32, 92, 26], [495, -40, 34, 108, 28],
        [445, 180, 32, 74, 24], [505, 160, 30, 62, 24], [460, 260, 32, 54, 22]
      ].map(([x, z, w, h, d], i) => (
        <group key={`ecbd-${i}`} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial map={cbdTex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? cbdTex : undefined} emissiveIntensity={night ? 0.5 : 0} metalness={0.46} roughness={0.28} />
          </mesh>
          <mesh position={[0, h + 1, 0]} material={night ? (i % 2 === 0 ? _cyanEdge : _goldEdge) : _steelSilver}>
            <boxGeometry args={[w + 0.8, 1.8, d + 0.8]} />
          </mesh>
        </group>
      ))}
      {[
        [-430, -240, 32, 86, 24], [-480, -140, 30, 72, 24], [-420, 145, 32, 66, 24],
        [-480, 200, 30, 58, 24], [-410, 250, 34, 62, 22]
      ].map(([x, z, w, h, d], i) => (
        <group key={`wres-${i}`} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial map={resTex} emissive={night ? '#FFFFFF' : '#000000'} emissiveMap={night ? resTex : undefined} emissiveIntensity={night ? 0.52 : 0} metalness={0.34} roughness={0.36} />
          </mesh>
          {/* Rooftop Sky-Garden Green Terrace */}
          <mesh position={[0, h + 0.4, 0]} material={_parkGrass}>
            <boxGeometry args={[w - 3, 0.8, d - 3]} />
          </mesh>
        </group>
      ))}

      {/* === 4. BUND WATERFRONT MEGA-BILLBOARD MALL (South Bank Promenade) === */}
      <group position={[40, 0, -268]} name="bund-waterfront-mall">
        <mesh position={[0, 12, 0]} material={_graniteDark}>
          <boxGeometry args={[124, 24, 34]} />
        </mesh>
        <mesh position={[0, 14, -17.3]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[52, 12]} />
          <meshStandardMaterial map={bundBillboardTex} emissive="#FFFFFF" emissiveMap={bundBillboardTex} emissiveIntensity={night ? 1.5 : 0.7} />
        </mesh>
        <mesh position={[0, 24.4, 0]} material={night ? _goldEdge : _steelSilver}>
          <boxGeometry args={[126, 0.8, 36]} />
        </mesh>
      </group>

      {/* === 5. CULTURAL & ENTERTAINMENT: LOTUS OPERA HOUSE + OVAL STADIUM === */}
      <group position={[-415, 0, -145]} name="lotus-grand-opera-house">
        <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_graniteDark}>
          <circleGeometry args={[36, 32]} />
        </mesh>
        {[0, 0.8, -0.8].map((rx, i) => (
          <mesh key={i} position={[i === 0 ? 0 : i === 1 ? -11 : 11, 10 + (i === 0 ? 4 : 0), 0]} rotation={[0, rx, 0]} scale={[1.2, 0.7, 1.0]}>
            <sphereGeometry args={[16 - i * 1.5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial
              color="#F1F5F9"
              emissive={night ? '#FEF3C7' : '#000000'}
              emissiveIntensity={night ? 0.32 : 0}
              roughness={0.22}
              metalness={0.35}
              clearcoat={0.85}
            />
          </mesh>
        ))}
        <Text position={[0, 24, 24]} fontSize={2.4} color="#FDE68A" anchorX="center" fontWeight="bold">
          GRAND OPERA HOUSE
        </Text>
      </group>

      <group position={[-425, 0, 40]} name="metro-oval-stadium">
        <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.35, 1.0, 1]}>
          <circleGeometry args={[32, 32]} />
          <meshStandardMaterial color={night ? '#165532' : '#16A34A'} roughness={0.85} />
        </mesh>
        <mesh position={[0, 10, 0]} scale={[1.35, 1.0, 1]}>
          <torusGeometry args={[34, 8.5, 10, 32]} />
          <meshStandardMaterial color="#E2E8F0" emissive={night ? '#38BDF8' : '#000000'} emissiveIntensity={night ? 0.48 : 0} roughness={0.35} metalness={0.4} />
        </mesh>
      </group>

      {/* === 6. UNIVERSITY & LIBRARY ROTUNDA (East Campus) === */}
      <group position={[435, 0, 68]} name="international-university-campus">
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_parkGrass}>
          <planeGeometry args={[86, 98]} />
        </mesh>
        <mesh position={[-12, 10, -18]} material={_steelWhite}>
          <boxGeometry args={[42, 20, 20]} />
        </mesh>
        <mesh position={[20, 11, 14]} material={_graniteDark}>
          <cylinderGeometry args={[14, 15, 22, 24]} />
        </mesh>
        <mesh position={[20, 22.5, 14]} material={night ? _goldEdge : _goldTrim}>
          <sphereGeometry args={[13.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <Text position={[-12, 23, -18]} fontSize={2.0} color="#F8FAFC" anchorX="center" fontWeight="bold">
          AT UNIVERSITY
        </Text>
      </group>

      {/* === 7. GENERAL HOSPITAL EXPANSION WING + HELIPAD H === */}
      <group position={[116, 0, 206]} name="hospital-expansion-helipad-wing">
        <mesh position={[0, 11, 0]} material={_steelWhite}>
          <boxGeometry args={[32, 22, 20]} />
        </mesh>
        <mesh position={[0, 22.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_graniteDark}>
          <circleGeometry args={[7.2, 24]} />
        </mesh>
        <Text position={[0, 22.35, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={6.2} color="#FACC15" anchorX="center" anchorY="middle" fontWeight="bold">
          H
        </Text>
      </group>

      {/* === 8. ELEVATED HIGH-SPEED METRO VIADUCT & CENTRAL STATION === */}
      <ElevatedMetroTrain night={night} />
      <group position={[20, 0, 338]} name="central-metro-station">
        <mesh position={[0, 9.5, 0]} material={_steelWhite}>
          <boxGeometry args={[76, 19, 28]} />
        </mesh>
        <mesh position={[0, 19.6, 0]} material={night ? _cyanEdge : _steelSilver}>
          <boxGeometry args={[78, 1.2, 30]} />
        </mesh>
        <Text position={[0, 14.5, -14.4]} rotation={[0, Math.PI, 0]} fontSize={2.4} color="#38BDF8" anchorX="center" fontWeight="bold">
          CENTRAL METRO HUB
        </Text>
      </group>

      {/* === 9. OUTER HORIZON SKYLINE RING (~96 DISTANT TOWERS, 2 DRAW CALLS!) === */}
      <OuterHorizonCityRing night={night} />
    </group>
  );
};
