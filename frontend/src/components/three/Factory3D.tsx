import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  FACTORY_CENTER,
  FACTORY_DEPTH,
  FACTORY_HEIGHT,
  FACTORY_WIDTH
} from './campusLayout';
import { ATLogo3D } from './ATLogo3D';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getMarbleFloorTexture } from './proceduralTextures';
import { ProductionOrder } from '../../types';

interface Factory3DProps {
  facadeVisible: boolean;
  night: boolean;
  productionOrders?: ProductionOrder[];
  onOpenFactory?: () => void;
}

// Shared lightweight GPU buffers for industrial high-bay LEDs & robotic arms
const _panelGeo = new THREE.PlaneGeometry(5.6, 2.0);
const _panelMat = new THREE.MeshBasicMaterial({ color: '#F5FAFF', toneMapped: false });
const _barMat = new THREE.MeshBasicMaterial({ color: '#FFF8EB', toneMapped: false });
const _armOrangeMat = new THREE.MeshStandardMaterial({ color: '#F97316', metalness: 0.55, roughness: 0.3 });
const _robotBaseMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.25 });
const _solarMat = new THREE.MeshStandardMaterial({ color: '#0F2A4D', metalness: 0.78, roughness: 0.2 });

const RobotWelder: React.FC<{ position: [number, number, number]; phase: number; night: boolean }> = ({
  position,
  phase,
  night
}) => {
  const armRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!armRef.current || document.hidden) return;
    armRef.current.rotation.y = Math.sin(clock.elapsedTime * 1.4 + phase) * 0.48;
    armRef.current.rotation.z = Math.sin(clock.elapsedTime * 2.1 + phase) * 0.22;
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} material={_robotBaseMat}>
        <cylinderGeometry args={[0.52, 0.65, 0.7, 10]} />
      </mesh>
      <group ref={armRef} position={[0, 0.7, 0]}>
        <mesh position={[0, 1.15, 0]} rotation={[0, 0, -0.2]} material={_armOrangeMat}>
          <boxGeometry args={[0.32, 2.3, 0.32]} />
        </mesh>
        <mesh position={[0.7, 2.15, 0]} rotation={[0, 0, 1.2]} material={_armOrangeMat}>
          <boxGeometry args={[0.24, 1.7, 0.24]} />
        </mesh>
        {/* Electric welding arc spark dot */}
        <mesh position={[1.4, 1.82, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshBasicMaterial color={night ? '#38E8FF' : '#00D4FF'} />
        </mesh>
      </group>
    </group>
  );
};

const MovingAssemblyLine: React.FC<{ night: boolean }> = ({ night }) => {
  const carsRef = useRef<THREE.Group>(null);
  const lineSpecs: Array<{ offset: number; color: string; variant: ProceduralCarVariant }> = [
    { offset: -24, color: '#090D14', variant: 'sedan' },
    { offset: -12, color: '#F8FAFC', variant: 'suv' },
    { offset: 0, color: '#00B4D8', variant: 'coupe' },
    { offset: 12, color: '#CBD5E1', variant: 'mpv' },
    { offset: 24, color: '#1E293B', variant: 'pickup' }
  ];

  useFrame(({ clock }) => {
    if (!carsRef.current || document.hidden) return;
    const shift = ((clock.elapsedTime * 1.4) % 12) - 6;
    carsRef.current.position.x = shift * 0.45;
  });

  return (
    <group position={[0, 0.08, -2.5]}>
      {/* Main Conveyor Track */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[68, 0.28, 3.8]} />
        <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.34} />
      </mesh>
      {[-1.7, 1.7].map((rz) => (
        <mesh key={rz} position={[0, 0.3, rz]}>
          <boxGeometry args={[68, 0.08, 0.16]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 2.4 : 0.7} />
        </mesh>
      ))}
      <group ref={carsRef}>
        {lineSpecs.map((c, i) => (
          <CarModel3D
            key={i}
            position={[c.offset, 0.28, 0]}
            rotation={[0, Math.PI / 2, 0]}
            color={c.color}
            variant={c.variant}
            scale={0.92}
            headlightsOn={night && i >= 3}
          />
        ))}
      </group>
    </group>
  );
};

export const Factory3D: React.FC<Factory3DProps> = ({
  facadeVisible,
  night,
  onOpenFactory
}) => {
  const floorTex = useMemo(() => getMarbleFloorTexture('light'), []);

  return (
    <group
      position={FACTORY_CENTER}
      name="at-motors-ev-factory"
      onClick={(e) => {
        if (onOpenFactory) {
          e.stopPropagation();
          onOpenFactory();
        }
      }}
    >
      {/* Bright Industrial Epoxy Floor Slab */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[FACTORY_WIDTH, 0.16, FACTORY_DEPTH]} />
        <meshStandardMaterial
          map={floorTex}
          color={night ? '#CBD5E1' : '#94A3B8'}
          emissive={night ? '#EFF6FF' : '#000000'}
          emissiveIntensity={night ? 0.28 : 0.06}
          roughness={0.32}
          metalness={0.14}
        />
      </mesh>

      {/* Zone Paint Floor Strips (distinct functional areas!) */}
      {[
        { x: -30, w: 18, color: '#10B981', label: 'PIN BEV & R&D' },
        { x: -10, w: 20, color: '#00D4FF', label: 'TRUYỀN ĐỘNG & ROBOT' },
        { x: 10, w: 18, color: '#F97316', label: 'SƠN & NỘI THẤT' },
        { x: 30, w: 18, color: '#22C55E', label: 'QC & XUẤT XƯỞNG' }
      ].map((z) => (
        <group key={z.label} position={[z.x, 0.11, -18]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[z.w, 6.0]} />
            <meshStandardMaterial color={z.color} emissive={z.color} emissiveIntensity={night ? 0.45 : 0.1} roughness={0.6} />
          </mesh>
          <Text position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={1.15} color="#090D14" anchorX="center" anchorY="middle" fontWeight="bold">
            {z.label}
          </Text>
        </group>
      ))}

      {/* Back Solid Bright Industrial Wall */}
      <mesh position={[0, FACTORY_HEIGHT / 2, -FACTORY_DEPTH / 2 + 0.3]}>
        <boxGeometry args={[FACTORY_WIDTH, FACTORY_HEIGHT, 0.6]} />
        <meshStandardMaterial color="#DCE4EE" emissive="#FFF7EB" emissiveIntensity={night ? 0.26 : 0.06} roughness={0.48} />
      </mesh>

      {/* === 1. BATTERY GIGALINE & E-POWERTRAIN (West Wing) === */}
      <group position={[-30, 0.1, -10]}>
        {[-5, 0, 5].map((bx) => (
          <group key={bx} position={[bx, 0, 0]}>
            <mesh position={[0, 1.3, 0]}>
              <boxGeometry args={[3.4, 2.4, 4.8]} />
              <meshStandardMaterial color="#1E293B" metalness={0.68} roughness={0.28} />
            </mesh>
            <mesh position={[0, 2.55, 0]}>
              <boxGeometry args={[3.0, 0.14, 4.4]} />
              <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 2.4 : 0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 2. ANIMATED BODY-IN-WHITE CONVEYOR + 6 ROBOTIC WELDING ARMS === */}
      <MovingAssemblyLine night={night} />
      {[-22, -10, 2].map((rx, i) => (
        <React.Fragment key={rx}>
          <RobotWelder position={[rx, 0.1, -7.2]} phase={i * 1.1} night={night} />
          <RobotWelder position={[rx, 0.1, 2.2]} phase={i * 1.1 + 1.8} night={night} />
        </React.Fragment>
      ))}

      {/* === 3. AUTOMATED GLASS PAINT BOOTH === */}
      <group position={[12, 0.1, -2.5]}>
        <mesh position={[0, 3.4, 0]} renderOrder={5}>
          <boxGeometry args={[12.5, 6.4, 7.6]} />
          <meshPhysicalMaterial
            color="#38BDF8"
            transparent
            opacity={0.18}
            roughness={0.08}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 6.65, 0]}>
          <boxGeometry args={[12.8, 0.25, 7.9]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 2.8 : 0.8} />
        </mesh>
      </group>

      {/* === 4. HIGH-VOLTAGE QC INSPECTION ARCH === */}
      <group position={[28, 0.1, -2.5]}>
        {[-3.4, 3.4].map((pz) => (
          <mesh key={pz} position={[0, 2.8, pz]}>
            <boxGeometry args={[1.1, 5.6, 0.6]} />
            <meshStandardMaterial color="#0F172A" metalness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 5.6, 0]}>
          <boxGeometry args={[1.2, 0.6, 7.4]} />
          <meshStandardMaterial color="#22C55E" emissive="#22C55E" emissiveIntensity={night ? 3.2 : 1.0} />
        </mesh>
      </group>

      {/* === 5. COMPONENT WAREHOUSE RACKS (South-West inside hall) === */}
      {[-34, -27, -20].map((wx) => (
        <group key={wx} position={[wx, 2.4, 15]}>
          <mesh>
            <boxGeometry args={[4.4, 4.6, 2.2]} />
            <meshStandardMaterial color="#334155" metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.9, 1.15]}>
            <boxGeometry args={[3.8, 0.6, 0.1]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
          <mesh position={[0, -0.6, 1.15]}>
            <boxGeometry args={[3.8, 0.6, 0.1]} />
            <meshStandardMaterial color="#38BDF8" />
          </mesh>
        </group>
      ))}

      {/* === 6. FINISHED EV EXPORT YARD (Right exterior apron!) === */}
      <group position={[0, 0.04, FACTORY_DEPTH / 2 + 12.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[68, 16]} />
          <meshStandardMaterial color="#27303F" roughness={0.86} />
        </mesh>
        {[
          { x: -24, c: '#090D14', v: 'sedan' as ProceduralCarVariant },
          { x: -16, c: '#CBD5E1', v: 'sedan' as ProceduralCarVariant },
          { x: -8, c: '#F8FAFC', v: 'suv' as ProceduralCarVariant },
          { x: 0, c: '#D4AF37', v: 'suv' as ProceduralCarVariant },
          { x: 8, c: '#00B4D8', v: 'coupe' as ProceduralCarVariant },
          { x: 16, c: '#F1F5F9', v: 'mpv' as ProceduralCarVariant },
          { x: 24, c: '#1E293B', v: 'pickup' as ProceduralCarVariant }
        ].map((car, idx) => (
          <CarModel3D key={idx} position={[car.x, 0.04, 0]} color={car.c} variant={car.v} scale={0.92} headlightsOn={night} />
        ))}
      </group>

      {/* === 7. OUTDOOR EV TEST TRACK (East Side Oval Loop!) === */}
      <group position={[FACTORY_WIDTH / 2 + 18, 0.03, 0]} name="ev-test-track">
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[10, 16, 40]} />
          <meshStandardMaterial color="#1F2937" roughness={0.86} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[12.8, 13.1, 40]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 1.8 : 0.4} />
        </mesh>
      </group>

      {/* Structural Columns */}
      {[-FACTORY_WIDTH / 2 + 0.6, -22, 0, 22, FACTORY_WIDTH / 2 - 0.6].map((cx) =>
        [-FACTORY_DEPTH / 2 + 0.6, FACTORY_DEPTH / 2 - 0.6].map((cz) => (
          <mesh key={`fc-${cx}-${cz}`} position={[cx, FACTORY_HEIGHT / 2, cz]}>
            <boxGeometry args={[0.7, FACTORY_HEIGHT, 0.7]} />
            <meshStandardMaterial color="#27364A" metalness={0.78} roughness={0.25} />
          </mesh>
        ))
      )}

      {/* Bright Dual Industrial Night Lights (2 low-decay lights covering full 86m hall!) */}
      <pointLight position={[-22, 11.2, 0]} intensity={night ? 58 : 22} distance={56} decay={0.85} color="#F5FAFF" />
      <pointLight position={[22, 11.2, 0]} intensity={night ? 58 : 22} distance={56} decay={0.85} color="#F5FAFF" />

      {/* Overhead High-Bay Industrial LED Panels (shared buffers!) */}
      {[-30, -15, 0, 15, 30].map((lx) => (
        <React.Fragment key={`fl-${lx}`}>
          <mesh geometry={_panelGeo} material={_panelMat} position={[lx, FACTORY_HEIGHT - 0.25, -10]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={_panelGeo} material={_panelMat} position={[lx, FACTORY_HEIGHT - 0.25, 6]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh material={_barMat} position={[lx, FACTORY_HEIGHT - 0.22, -2]}>
            <boxGeometry args={[0.45, 0.08, FACTORY_DEPTH - 8]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Crystal-clear Industrial Glass Walls */}
      {facadeVisible && (
        <group name="factory-glass">
          <mesh position={[0, FACTORY_HEIGHT / 2, FACTORY_DEPTH / 2 + 0.02]} renderOrder={6}>
            <planeGeometry args={[FACTORY_WIDTH - 1.2, FACTORY_HEIGHT - 1.2]} />
            <meshPhysicalMaterial color="#CFE9FA" transparent opacity={night ? 0.11 : 0.10} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (FACTORY_WIDTH / 2 + 0.02), FACTORY_HEIGHT / 2, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={6}>
              <planeGeometry args={[FACTORY_DEPTH - 1.2, FACTORY_HEIGHT - 1.2]} />
              <meshPhysicalMaterial color="#CFE9FA" transparent opacity={night ? 0.11 : 0.10} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}

      {/* Cantilevered Roof + White Ceiling Soffit + Rooftop Solar Panels + AT Sign */}
      <group position={[0, FACTORY_HEIGHT, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[FACTORY_WIDTH + 2.0, 0.75, FACTORY_DEPTH + 2.0]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#0E2440' : '#000000'} emissiveIntensity={night ? 0.42 : 0} metalness={0.72} roughness={0.25} />
        </mesh>
        {/* Bright ceiling underside */}
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[FACTORY_WIDTH - 0.8, FACTORY_DEPTH - 0.8]} />
          <meshStandardMaterial color="#F1F5F9" emissive="#F0F9FF" emissiveIntensity={night ? 0.56 : 0.18} />
        </mesh>
        {/* Rooftop Green-Energy Solar Panel Arrays */}
        {[-28, -14, 0, 14, 28].map((sx) =>
          [-10, 8].map((sz) => (
            <mesh key={`sol-${sx}-${sz}`} position={[sx, 0.82, sz]} rotation={[0.14, 0, 0]} material={_solarMat}>
              <boxGeometry args={[10.5, 0.1, 8.2]} />
            </mesh>
          ))
        )}
        {/* Perimeter LED Crown */}
        <mesh position={[0, 0.25, FACTORY_DEPTH / 2 + 1.04]}>
          <boxGeometry args={[FACTORY_WIDTH + 2.2, 0.22, 0.16]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 4.2 : 1.1} />
        </mesh>
        <mesh position={[0, -0.05, FACTORY_DEPTH / 2 + 1.0]}>
          <boxGeometry args={[FACTORY_WIDTH + 2.0, 0.14, 0.12]} />
          <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 3.2 : 0.7} />
        </mesh>

        {/* Main Factory Sign & 3D AT Emblem */}
        <group position={[0, 2.2, FACTORY_DEPTH / 2 + 0.4]}>
          <mesh>
            <boxGeometry args={[40.0, 2.8, 0.6]} />
            <meshStandardMaterial color="#090D14" emissive={night ? '#0C2B47' : '#000000'} emissiveIntensity={night ? 0.65 : 0} metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.44, 0]}>
            <boxGeometry args={[40.4, 0.16, 0.66]} />
            <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={night ? 4.4 : 1.2} />
          </mesh>
          <mesh position={[0, -1.44, 0]}>
            <boxGeometry args={[40.4, 0.16, 0.66]} />
            <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={night ? 3.6 : 0.8} />
          </mesh>
          <ATLogo3D position={[-17.2, 0, 0.45]} scale={0.55} night={night} />
          <Text position={[1.2, 0.28, 0.36]} fontSize={1.55} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
            ANH TUẤN MOTORS FACTORY
          </Text>
          <Text position={[1.2, -0.72, 0.36]} fontSize={0.44} color="#34D399" anchorX="center" anchorY="middle" letterSpacing={0.16}>
            NHÀ MÁY SẢN XUẤT Ô TÔ ĐIỆN 100% BEV · DRIVE THE FUTURE
          </Text>
        </group>
      </group>
    </group>
  );
};
