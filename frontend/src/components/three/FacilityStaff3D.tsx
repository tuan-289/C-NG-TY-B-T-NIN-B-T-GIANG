import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type FacilityStaffRole = 'consult' | 'work' | 'sit' | 'browse' | 'inspect';

export interface FacilityStaffSpec {
  id: string;
  position: [number, number, number];
  rotationY: number;
  suitColor: string;
  pantsColor: string;
  hairColor: string;
  skinColor?: string;
  role: FacilityStaffRole;
  female?: boolean;
}

// Shared GPU geometries & materials across ALL Showroom & Service Center staff!
const _legGeo = new THREE.CapsuleGeometry(0.068, 0.44, 6, 8);
const _torsoGeo = new THREE.CylinderGeometry(0.19, 0.15, 0.46, 12);
const _armGeo = new THREE.CapsuleGeometry(0.048, 0.34, 6, 8);
const _headGeo = new THREE.SphereGeometry(0.148, 14, 14);
const _hairGeo = new THREE.SphereGeometry(0.156, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
const _shirtMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });
const _shoeMat = new THREE.MeshStandardMaterial({ color: '#090D16', roughness: 0.35, metalness: 0.25 });

const FacilityPerson: React.FC<{ spec: FacilityStaffSpec; phase: number }> = React.memo(({ spec, phase }) => {
  const armR = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const skin = spec.skinColor || '#F0C49A';
  const isSit = spec.role === 'sit';

  useFrame(({ clock }) => {
    if (document.hidden) return;
    const t = clock.elapsedTime + phase;
    if (head.current) {
      if (spec.role === 'consult' || spec.role === 'browse') {
        head.current.rotation.y = Math.sin(t * 0.7) * 0.22;
      } else if (spec.role === 'inspect') {
        head.current.rotation.x = 0.28 + Math.sin(t * 1.4) * 0.08;
      }
    }
    if (armR.current) {
      if (spec.role === 'consult') {
        armR.current.rotation.x = -0.45 + Math.sin(t * 2.2) * 0.18;
      } else if (spec.role === 'work' || spec.role === 'inspect') {
        armR.current.rotation.x = -0.68 + Math.sin(t * 3.0) * 0.15;
      } else if (isSit) {
        armR.current.rotation.x = -0.7;
      }
    }
  });

  return (
    <group position={spec.position} rotation={[0, spec.rotationY, 0]} scale={spec.female ? 0.96 : 1.0}>
      {/* Legs */}
      <mesh
        geometry={_legGeo}
        position={[-0.095, isSit ? 0.46 : 0.38, isSit ? 0.18 : 0]}
        rotation={[isSit ? -Math.PI / 2 : 0, 0, 0]}
      >
        <meshStandardMaterial color={spec.pantsColor} roughness={0.6} />
      </mesh>
      <mesh
        geometry={_legGeo}
        position={[0.095, isSit ? 0.46 : 0.38, isSit ? 0.18 : 0]}
        rotation={[isSit ? -Math.PI / 2 : 0, 0, 0]}
      >
        <meshStandardMaterial color={spec.pantsColor} roughness={0.6} />
      </mesh>
      {/* Shoes */}
      {!isSit && (
        <>
          <mesh material={_shoeMat} position={[-0.095, 0.04, 0.05]}>
            <boxGeometry args={[0.1, 0.07, 0.2]} />
          </mesh>
          <mesh material={_shoeMat} position={[0.095, 0.04, 0.05]}>
            <boxGeometry args={[0.1, 0.07, 0.2]} />
          </mesh>
        </>
      )}

      {/* Upper body */}
      <group position={[0, isSit ? 0.72 : 1.0, 0]}>
        <mesh geometry={_torsoGeo}>
          <meshStandardMaterial color={spec.suitColor} roughness={0.45} metalness={0.18} />
        </mesh>
        <mesh material={_shirtMat} position={[0, 0.12, 0.145]}>
          <boxGeometry args={[0.11, 0.22, 0.04]} />
        </mesh>
        {/* Left & Right Arms */}
        <mesh geometry={_armGeo} position={[-0.22, 0.0, 0]} rotation={[-0.1, 0, 0.1]}>
          <meshStandardMaterial color={spec.suitColor} roughness={0.48} />
        </mesh>
        <mesh ref={armR} geometry={_armGeo} position={[0.22, 0.0, 0]} rotation={[-0.15, 0, -0.1]}>
          <meshStandardMaterial color={spec.suitColor} roughness={0.48} />
        </mesh>
        {/* Head + Hair */}
        <group ref={head} position={[0, 0.44, 0]}>
          <mesh geometry={_headGeo}>
            <meshStandardMaterial color={skin} roughness={0.48} />
          </mesh>
          <mesh geometry={_hairGeo} position={[0, 0.045, -0.01]}>
            <meshStandardMaterial color={spec.hairColor} roughness={0.68} />
          </mesh>
        </group>
      </group>
    </group>
  );
});

export const FacilityStaffGroup: React.FC<{ staff: FacilityStaffSpec[] }> = ({ staff }) => (
  <group>
    {staff.map((spec, idx) => (
      <FacilityPerson key={spec.id} spec={spec} phase={idx * 1.13} />
    ))}
  </group>
);
