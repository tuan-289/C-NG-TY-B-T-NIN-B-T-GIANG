import React, { useMemo, useState } from 'react';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import { GarageServiceOrder } from '../../types';
import { GARAGE_CENTER, GARAGE_DEPTH, GARAGE_HEIGHT, GARAGE_WIDTH } from './campusLayout';
import { CarModel3D, ProceduralCarVariant } from './CarModel3D';
import { getMarbleFloorTexture } from './proceduralTextures';
import { FacilityStaffGroup, FacilityStaffSpec } from './FacilityStaff3D';

interface ServiceCenter3DProps {
  orders: GarageServiceOrder[];
  facadeVisible: boolean;
  night: boolean;
  sunset: boolean;
  onOpenGarage: (orderId?: string) => void;
}

const BAY_SLOTS: Array<{ pos: [number, number, number]; lift: boolean; color: string; variant: ProceduralCarVariant }> = [
  { pos: [-11.5, 0.08, 3.0], lift: false, color: '#CBD5E1', variant: 'suv' },
  { pos: [-5.5, 0.08, -3.5], lift: true, color: '#1D4ED8', variant: 'sedan' },
  { pos: [0.2, 0.08, -3.5], lift: true, color: '#991B1B', variant: 'suv' },
  { pos: [6.0, 0.08, -3.5], lift: true, color: '#0F766E', variant: 'offroad' },
  { pos: [11.6, 0.08, -3.5], lift: false, color: '#38BDF8', variant: 'sedan' },
  { pos: [11.6, 0.08, 4.2], lift: false, color: '#C89D3C', variant: 'suv' }
];

const SERVICE_STAFF: FacilityStaffSpec[] = [
  // Service Advisor at Reception
  { id: 'sv-adv', position: [-11.5, 0.08, 6.2], rotationY: 0, suitColor: '#0F3D3E', pantsColor: '#090D16', hairColor: '#1E1B18', role: 'consult' },
  // Technicians working near Hydraulic Lifts
  { id: 'sv-t1', position: [-3.4, 0.08, -3.2], rotationY: -Math.PI / 2, suitColor: '#1E293B', pantsColor: '#0F172A', hairColor: '#18181B', role: 'inspect' },
  { id: 'sv-t2', position: [2.3, 0.08, -3.2], rotationY: -Math.PI / 2, suitColor: '#1E293B', pantsColor: '#0F172A', hairColor: '#27272A', role: 'work' },
  { id: 'sv-t3', position: [8.1, 0.08, -3.2], rotationY: -Math.PI / 2, suitColor: '#0F172A', pantsColor: '#090D16', hairColor: '#1C1917', role: 'inspect' },
  // Tire & Oil technician near tool cabinets
  { id: 'sv-oil', position: [-2.0, 0.08, -8.2], rotationY: 0, suitColor: '#1E293B', pantsColor: '#090D16', hairColor: '#3B2314', role: 'work' },
  // Wash & Detailing specialist
  { id: 'sv-wash', position: [9.5, 0.08, -3.5], rotationY: Math.PI / 2, suitColor: '#0369A1', pantsColor: '#0F172A', hairColor: '#1E1B18', role: 'work' },
  // Spare parts clerk
  { id: 'sv-parts', position: [-10.0, 0.08, -8.2], rotationY: 0.2, suitColor: '#334155', pantsColor: '#090D16', hairColor: '#2E1A16', female: true, role: 'consult' },
  // QC Inspector at delivery bay
  { id: 'sv-qc', position: [9.2, 0.08, 4.4], rotationY: Math.PI / 2, suitColor: '#0B1F3A', pantsColor: '#090D16', hairColor: '#1C1917', role: 'inspect' }
];

// Shared Workshop Equipment Geometries & Materials
const _redCabinetMat = new THREE.MeshStandardMaterial({ color: '#B91C1C', metalness: 0.6, roughness: 0.28 });
const _liftOrangeMat = new THREE.MeshStandardMaterial({ color: '#EA580C', metalness: 0.58, roughness: 0.3 });
const _darkMetalMat = new THREE.MeshStandardMaterial({ color: '#27364A', metalness: 0.68, roughness: 0.28 });
const _colMetalMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.62, roughness: 0.28 });

// Shared high-bay industrial LED softbox & bay spotlight cone buffers (minimal GPU overhead!)
const _svPanelGeo = new THREE.PlaneGeometry(3.8, 1.8);
const _svPanelMat = new THREE.MeshBasicMaterial({ color: '#F5F9FF', toneMapped: false });
const _svWashPanelMat = new THREE.MeshBasicMaterial({ color: '#E0F7FF', toneMapped: false });
const _svBarMat = new THREE.MeshBasicMaterial({ color: '#FFF8EB', toneMapped: false });
const _svConeGeo = new THREE.ConeGeometry(2.3, 7.2, 12, 1, true);
const _svConeMat = new THREE.MeshBasicMaterial({
  color: '#EEF6FF',
  transparent: true,
  opacity: 0.068,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});
const _svBayXs = [-11.5, -5.5, 0.2, 6.0, 11.6];

const HydraulicLift: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {[-1.55, 1.55].map((lx) => (
      <group key={lx} position={[lx, 0, 0]}>
        <mesh position={[0, 1.8, 0]} material={_liftOrangeMat}>
          <boxGeometry args={[0.26, 3.6, 0.28]} />
        </mesh>
        <mesh position={[0, 0.08, 0]} material={_darkMetalMat}>
          <boxGeometry args={[0.56, 0.16, 0.65]} />
        </mesh>
      </group>
    ))}
  </group>
);

const ToolCabinet: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.62, 0]} material={_redCabinetMat}>
      <boxGeometry args={[1.15, 1.15, 0.6]} />
    </mesh>
    <mesh position={[0, 1.24, 0]} material={_darkMetalMat}>
      <boxGeometry args={[1.2, 0.08, 0.64]} />
    </mesh>
  </group>
);

export const ServiceCenter3D: React.FC<ServiceCenter3DProps> = ({
  orders,
  facadeVisible,
  night,
  onOpenGarage
}) => {
  const floorTex = useMemo(() => getMarbleFloorTexture('light'), []);
  const [hoveredOrder, setHoveredOrder] = useState<string | null>(null);

  return (
    <group position={GARAGE_CENTER} name="service-center-garage">
      {/* Light Polished Industrial Epoxy Slab (reflects overhead workshop LEDs vividly!) */}
      <mesh
        position={[0, 0.02, 0]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onOpenGarage();
        }}
      >
        <boxGeometry args={[GARAGE_WIDTH, 0.12, GARAGE_DEPTH]} />
        <meshStandardMaterial
          map={floorTex}
          color={night ? '#CBD5E1' : '#94A3B8'}
          emissive={night ? '#FFF5E1' : '#000000'}
          emissiveIntensity={night ? 0.30 : 0.06}
          roughness={0.28}
          metalness={0.14}
        />
      </mesh>

      {/* Painted Bay Safety Markings */}
      {[-11.5, -5.5, 0.2, 6.0, 11.6].map((bx) => (
        <mesh key={bx} position={[bx, 0.09, -3.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.15, 2.26, 4]} />
          <meshStandardMaterial color="#F59E0B" emissive={night ? '#D97706' : '#000000'} emissiveIntensity={night ? 0.35 : 0} roughness={0.5} />
        </mesh>
      ))}

      {/* Bright Architectural Back Wall + Spare Parts Shelves + Air Compressor + Oil Drum */}
      <group position={[0, GARAGE_HEIGHT / 2, -GARAGE_DEPTH / 2 + 0.25]}>
        <mesh receiveShadow>
          <boxGeometry args={[GARAGE_WIDTH, GARAGE_HEIGHT, 0.45]} />
          <meshStandardMaterial
            color="#DCE4EE"
            emissive="#FFF5E1"
            emissiveIntensity={night ? 0.28 : 0.06}
            roughness={0.48}
            metalness={0.1}
          />
        </mesh>
        <mesh position={[0, 2.0, 0.26]}>
          <boxGeometry args={[GARAGE_WIDTH - 0.8, 0.22, 0.08]} />
          <meshStandardMaterial color="#F97316" emissive="#FB923C" emissiveIntensity={night ? 2.6 : 0.35} />
        </mesh>
        {/* Dedicated rear wall warm wash LED strip above spare parts & tool wall */}
        <mesh material={_svBarMat} position={[0, 3.65, 0.3]}>
          <boxGeometry args={[GARAGE_WIDTH - 1.6, 0.12, 0.12]} />
        </mesh>

        {/* Multi-tier Spare Parts Rack Zone */}
        {[-12.5, -9.8, -7.1].map((rx) => (
          <group key={rx} position={[rx, -2.5, 1.1]}>
            <mesh material={_darkMetalMat}>
              <boxGeometry args={[2.1, 3.4, 0.9]} />
            </mesh>
            {[0.8, -0.1, -1.0].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.48]}>
                <boxGeometry args={[1.75, 0.36, 0.12]} />
                <meshStandardMaterial color="#38BDF8" emissive={night ? '#0284C7' : '#000000'} emissiveIntensity={night ? 0.35 : 0} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Air Compressor Tank & Oil Drain Station */}
        <mesh position={[2.8, -3.2, 1.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.45, 0.45, 1.4, 14]} />
          <meshStandardMaterial color="#0284C7" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[5.0, -3.4, 1.1]}>
          <cylinderGeometry args={[0.35, 0.35, 1.1, 12]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>

      {/* Rolling Tool Cabinets & OBD-II Diagnostic Carts */}
      <ToolCabinet position={[-3.2, 0.08, -9.2]} />
      <ToolCabinet position={[2.5, 0.08, -9.2]} />
      <ToolCabinet position={[8.2, 0.08, -9.2]} />
      {/* Tire Balancer / Changer Station */}
      <mesh position={[-5.5, 0.65, -9.2]} material={_darkMetalMat}>
        <boxGeometry args={[1.1, 1.2, 0.85]} />
      </mesh>
      <mesh position={[-5.5, 0.95, -8.72]}>
        <cylinderGeometry args={[0.28, 0.28, 0.12, 14]} />
        <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 1.8 : 0.6} />
      </mesh>

      {/* Dedicated Wash & Detailing Bay Cyan Glass Partition + Illuminated Framing */}
      <mesh position={[8.8, GARAGE_HEIGHT / 2 - 1.2, -3.5]} rotation={[0, Math.PI / 2, 0]} renderOrder={5}>
        <planeGeometry args={[11.2, GARAGE_HEIGHT - 2.4]} />
        <meshPhysicalMaterial
          color="#7DD3FC"
          transparent
          opacity={0.14}
          roughness={0.06}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {night && (
        <mesh position={[8.8, GARAGE_HEIGHT - 2.4, -3.5]}>
          <boxGeometry args={[0.08, 0.12, 11.2]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={3.0} />
        </mesh>
      )}

      {/* Structural steel columns (satin charcoal with slender front LED accent trim!) */}
      {[-GARAGE_WIDTH / 2 + 0.4, -8.5, -2.5, 3.2, 8.8, GARAGE_WIDTH / 2 - 0.4].map((cx) =>
        [-GARAGE_DEPTH / 2 + 0.4, GARAGE_DEPTH / 2 - 0.4].map((cz) => (
          <group key={`${cx}-${cz}`} position={[cx, GARAGE_HEIGHT / 2, cz]}>
            <mesh material={_colMetalMat}>
              <boxGeometry args={[0.45, GARAGE_HEIGHT, 0.45]} />
            </mesh>
            {cz > 0 && night && (
              <mesh position={[0, 0, 0.25]}>
                <boxGeometry args={[0.07, GARAGE_HEIGHT - 0.4, 0.05]} />
                <meshStandardMaterial color="#FFF4DC" emissive="#FDE68A" emissiveIntensity={2.3} />
              </mesh>
            )}
          </group>
        ))
      )}

      {/* Side transparent glass walls (crystal clear so interior blazes out!) */}
      {facadeVisible &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (GARAGE_WIDTH / 2 + 0.02), GARAGE_HEIGHT / 2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            renderOrder={6}
          >
            <planeGeometry args={[GARAGE_DEPTH - 0.4, GARAGE_HEIGHT - 0.8]} />
            <meshPhysicalMaterial
              color={side > 0 ? '#CFE9FA' : '#E2E8F0'}
              transparent
              opacity={night ? 0.10 : 0.12}
              roughness={0.06}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

      {/* Large Open Rolling Garage Doors + Bright Under-Lintel Bay Entrance Lights */}
      {[-11.5, -5.5, 0.2, 6.0, 11.6].map((dx, i) => (
        <group key={dx} position={[dx, 0, GARAGE_DEPTH / 2 - 0.1]}>
          <mesh position={[0, 5.4, 0]}>
            <boxGeometry args={[4.6, 1.35, 0.24]} />
            <meshStandardMaterial color="#5A6B82" metalness={0.68} roughness={0.28} />
          </mesh>
          <mesh position={[0, 4.65, 0.14]}>
            <boxGeometry args={[4.7, 0.14, 0.08]} />
            <meshStandardMaterial
              color={i === 4 ? '#22D3EE' : '#F97316'}
              emissive={i === 4 ? '#22D3EE' : '#FB923C'}
              emissiveIntensity={night ? 3.2 : 0.6}
            />
          </mesh>
          {/* Bright crisp under-lintel doorway LED bar illuminating incoming vehicles */}
          <mesh material={i === 4 ? _svWashPanelMat : _svBarMat} position={[0, 4.56, -0.05]}>
            <boxGeometry args={[4.1, 0.08, 0.22]} />
          </mesh>
        </group>
      ))}

      {/* Customer Waiting Lounge (Front-Left Booth) */}
      <group position={[-11.5, 0.1, 8.2]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[3.4, 0.52, 0.9]} />
          <meshStandardMaterial color="#0F766E" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.34, 1.1]}>
          <boxGeometry args={[1.6, 0.38, 0.7]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
        </mesh>
      </group>

      {/* Live Service Vehicles synced with GarageServiceOrders + Per-Bay Spotlight Cones */}
      {BAY_SLOTS.map((slot, idx) => {
        const ord = orders[idx];
        return (
          <group key={idx} position={slot.pos}>
            {slot.lift && <HydraulicLift position={[0, 0, 0]} />}
            <group
              position={[0, slot.lift ? 0.55 : 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onOpenGarage(ord?.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredOrder(ord?.id || `bay-${idx}`);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredOrder(null);
                document.body.style.cursor = 'auto';
              }}
            >
              <CarModel3D color={slot.color} variant={slot.variant} scale={0.94} headlightsOn={night} />
            </group>
            {/* Lightweight additive bay spotlight descending straight from overhead LED panel */}
            {night && (
              <mesh geometry={_svConeGeo} material={_svConeMat} position={[0, 4.9, 0]} />
            )}
            {ord && hoveredOrder === ord.id && (
              <Html position={[0, 2.35, 0]} center distanceFactor={24} zIndexRange={[15, 0]}>
                <div className="whitespace-nowrap rounded-lg border border-cyan-400 bg-[#071022]/95 px-2.5 py-1 text-[10px] font-bold text-white shadow-xl">
                  {ord.carModel} · {ord.status} ({ord.progress}%)
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Dedicated Technicians, Advisors, Parts Clerk & QC Staff */}
      <FacilityStaffGroup staff={SERVICE_STAFF} />

      {/* Balanced Dual Workshop Low-Decay Lighting (full 32m coverage — zero dark corners!) */}
      <pointLight position={[-9.0, 7.0, 0.5]} intensity={night ? 48 : 20} distance={38} decay={0.9} color="#F5F9FF" />
      <pointLight position={[9.0, 7.0, 0.5]} intensity={night ? 48 : 20} distance={38} decay={0.9} color="#F5F9FF" />

      {/* High-Bay Industrial Overhead LED Grid: 5 linear runners + 10 softbox panels + 3 cross-beams */}
      {_svBayXs.map((lx) => (
        <React.Fragment key={`sv-led-${lx}`}>
          <mesh material={lx === 11.6 ? _svWashPanelMat : _svBarMat} position={[lx, GARAGE_HEIGHT - 0.16, -0.5]}>
            <boxGeometry args={[0.42, 0.08, 19.5]} />
          </mesh>
          <mesh
            geometry={_svPanelGeo}
            material={lx === 11.6 ? _svWashPanelMat : _svPanelMat}
            position={[lx, GARAGE_HEIGHT - 0.18, -3.5]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <mesh
            geometry={_svPanelGeo}
            material={lx === 11.6 ? _svWashPanelMat : _svPanelMat}
            position={[lx, GARAGE_HEIGHT - 0.18, 4.2]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </React.Fragment>
      ))}
      {/* Dedicated LED softboxes over Spare Parts Racks & Customer Waiting Lounge */}
      <mesh geometry={_svPanelGeo} material={_svPanelMat} position={[-10.2, GARAGE_HEIGHT - 0.18, -8.8]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={_svPanelGeo} material={_svBarMat} position={[-11.5, GARAGE_HEIGHT - 0.18, 8.2]} rotation={[Math.PI / 2, 0, 0]} />
      {/* Cross-beam LED truss tubes */}
      {[-8.2, -3.5, 5.2].map((lz) => (
        <mesh key={`sv-cross-${lz}`} material={_svPanelMat} position={[0, GARAGE_HEIGHT - 0.16, lz]}>
          <boxGeometry args={[GARAGE_WIDTH - 2.6, 0.07, 0.24]} />
        </mesh>
      ))}

      {/* Glowing corner LED ribs on ALL 4 corners of Service Center */}
      {night &&
        [-GARAGE_WIDTH / 2 + 0.15, GARAGE_WIDTH / 2 - 0.15].map((sx) =>
          [-GARAGE_DEPTH / 2 + 0.15, GARAGE_DEPTH / 2 - 0.15].map((sz) => (
            <mesh key={`gcol-${sx}-${sz}`} position={[sx, GARAGE_HEIGHT / 2, sz]}>
              <boxGeometry args={[0.16, GARAGE_HEIGHT, 0.16]} />
              <meshStandardMaterial color={sx > 0 ? '#22D3EE' : '#FB923C'} emissive={sx > 0 ? '#22D3EE' : '#F97316'} emissiveIntensity={3.6} />
            </mesh>
          ))
        )}

      {/* Cantilevered Roof + Bright White Ceiling Soffit + All-Around LEDs + Glowing Sign */}
      <group
        position={[0, GARAGE_HEIGHT, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onOpenGarage();
        }}
      >
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[GARAGE_WIDTH + 1.4, 0.55, GARAGE_DEPTH + 1.4]} />
          <meshStandardMaterial color="#1E293B" emissive={night ? '#0F2538' : '#000000'} emissiveIntensity={night ? 0.45 : 0} metalness={0.68} roughness={0.26} />
        </mesh>
        {/* Bright satin-white ceiling underside spanning full workshop + front overhang! */}
        <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[GARAGE_WIDTH + 0.8, GARAGE_DEPTH + 0.8]} />
          <meshStandardMaterial color="#F1F5F9" emissive="#FFF7E8" emissiveIntensity={night ? 0.62 : 0.20} />
        </mesh>
        <mesh position={[0, 0.14, GARAGE_DEPTH / 2 + 0.74]}>
          <boxGeometry args={[GARAGE_WIDTH + 1.5, 0.22, 0.12]} />
          <meshStandardMaterial color="#F97316" emissive="#FB923C" emissiveIntensity={night ? 3.8 : 0.5} />
        </mesh>
        <mesh position={[0, -0.05, GARAGE_DEPTH / 2 + 0.7]}>
          <boxGeometry args={[GARAGE_WIDTH + 1.3, 0.14, 0.1]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 4.2 : 0.9} />
        </mesh>
        <mesh position={[0, 0.14, -GARAGE_DEPTH / 2 - 0.74]}>
          <boxGeometry args={[GARAGE_WIDTH + 1.5, 0.18, 0.12]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 3.0 : 0.6} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={`groof-${side}`} position={[side * (GARAGE_WIDTH / 2 + 0.74), 0.14, 0]}>
            <boxGeometry args={[0.12, 0.2, GARAGE_DEPTH + 1.5]} />
            <meshStandardMaterial color="#FB923C" emissive="#F97316" emissiveIntensity={night ? 3.4 : 0.5} />
          </mesh>
        ))}

        <group position={[0, 1.45, GARAGE_DEPTH / 2 + 0.3]}>
          <mesh>
            <boxGeometry args={[24.0, 1.9, 0.48]} />
            <meshStandardMaterial color="#071022" emissive={night ? '#12293D' : '#000000'} emissiveIntensity={night ? 0.6 : 0} metalness={0.75} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <boxGeometry args={[24.4, 0.12, 0.56]} />
            <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={night ? 4.2 : 1.0} />
          </mesh>
          <mesh position={[0, -0.98, 0]}>
            <boxGeometry args={[24.4, 0.12, 0.56]} />
            <meshStandardMaterial color="#F97316" emissive="#FB923C" emissiveIntensity={night ? 3.8 : 0.8} />
          </mesh>
          <Text position={[0, 0.2, 0.28]} fontSize={0.98} color="#FFFFFF" anchorX="center" anchorY="middle" fontWeight="bold">
            ANH TUẤN AUTO SERVICE CENTER
          </Text>
          <Text position={[0, -0.52, 0.28]} fontSize={0.36} color="#FDBA74" anchorX="center" anchorY="middle" letterSpacing={0.14}>
            SỬA CHỮA · BẢO DƯỠNG · PHỤ TÙNG · CHĂM SÓC XE
          </Text>
        </group>
      </group>
    </group>
  );
};
