import React from 'react';
import * as THREE from 'three';

interface ATLogo3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  night?: boolean;
}

// === MODULE-LEVEL SHARED GEOMETRIES & MATERIALS (0 per-instance allocations across 25+ logos!) ===
const _hexGeo = new THREE.CylinderGeometry(2.1, 2.1, 0.24, 6);
const _rimGeo = new THREE.RingGeometry(1.92, 2.08, 6);
const _legGeo = new THREE.BoxGeometry(0.34, 2.15, 0.22);
const _barGeo = new THREE.BoxGeometry(1.95, 0.32, 0.24);
const _stemGeo = new THREE.BoxGeometry(0.34, 1.9, 0.22);
const _slashGeo = new THREE.BoxGeometry(1.45, 0.16, 0.18);

const _backingMat = new THREE.MeshStandardMaterial({ color: '#090D14', metalness: 0.86, roughness: 0.22 });
const _silverMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.94, roughness: 0.14 });

const _rimDay = new THREE.MeshStandardMaterial({ color: '#00D4FF', emissive: '#00D4FF', emissiveIntensity: 1.0, metalness: 0.7 });
const _rimNight = new THREE.MeshStandardMaterial({ color: '#00D4FF', emissive: '#00D4FF', emissiveIntensity: 3.2, metalness: 0.7 });
const _barDay = new THREE.MeshStandardMaterial({ color: '#38E8FF', emissive: '#00C4F0', emissiveIntensity: 0.7, metalness: 0.85, roughness: 0.16 });
const _barNight = new THREE.MeshStandardMaterial({ color: '#38E8FF', emissive: '#00C4F0', emissiveIntensity: 2.4, metalness: 0.85, roughness: 0.16 });
const _stemDay = new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#00D4FF', emissiveIntensity: 0.45, metalness: 0.88, roughness: 0.18 });
const _stemNight = new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#00D4FF', emissiveIntensity: 1.8, metalness: 0.88, roughness: 0.18 });
const _slashDay = new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#D4AF37', emissiveIntensity: 0.55, metalness: 0.95, roughness: 0.12 });
const _slashNight = new THREE.MeshStandardMaterial({ color: '#FDE68A', emissive: '#D4AF37', emissiveIntensity: 2.6, metalness: 0.95, roughness: 0.12 });

/**
 * Exclusive 3D Metallic "AT" Emblem for NGUYỄN ANH TUẤN MOTORS (100% shared GPU buffers!).
 */
export const ATLogo3D: React.FC<ATLogo3DProps> = React.memo(({
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
  night = false
}) => (
  <group position={position} rotation={rotation} scale={scale} name="at-3d-emblem">
    <mesh rotation={[Math.PI / 2, Math.PI / 6, 0]} geometry={_hexGeo} material={_backingMat} />
    <mesh rotation={[0, 0, Math.PI / 6]} position={[0, 0, 0.14]} geometry={_rimGeo} material={night ? _rimNight : _rimDay} />
    <mesh position={[-0.68, -0.05, 0.2]} rotation={[0, 0, -0.34]} geometry={_legGeo} material={_silverMat} />
    <mesh position={[0.25, 0.86, 0.2]} geometry={_barGeo} material={night ? _barNight : _barDay} />
    <mesh position={[0.28, -0.1, 0.2]} rotation={[0, 0, -0.22]} geometry={_stemGeo} material={night ? _stemNight : _stemDay} />
    <mesh position={[-0.1, -0.18, 0.26]} rotation={[0, 0, 0.16]} geometry={_slashGeo} material={night ? _slashNight : _slashDay} />
  </group>
));
