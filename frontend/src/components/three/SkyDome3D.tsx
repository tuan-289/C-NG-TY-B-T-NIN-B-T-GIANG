import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TimeMode } from './campusLayout';

interface SkyDome3DProps {
  timeMode: TimeMode;
}

const SKY_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunSize;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth atmospheric vertical gradient (never flat white, never pure black!)
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.24, 0.88, h));

    // Soft sun / moon halo glow
    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunAmt, uSunSize) * 0.85;
    col += uSunColor * pow(sunAmt, 12.0) * 0.22;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PALETTES: Record<
  TimeMode,
  { top: string; mid: string; horizon: string; sunDir: [number, number, number]; sunColor: string; sunSize: number }
> = {
  day: {
    top: '#1B5CAE',
    mid: '#4C9CE2',
    horizon: '#CBE6F8',
    sunDir: [0.55, 0.42, 0.38],
    sunColor: '#FFF3C4',
    sunSize: 120
  },
  sunset: {
    top: '#1B244E',
    mid: '#B8545A',
    horizon: '#FFC87C',
    sunDir: [-0.62, 0.16, 0.48],
    sunColor: '#FFB86C',
    sunSize: 80
  },
  night: {
    // Rich blue-violet Manhattan night sky (never pitch black!)
    top: '#050E24',
    mid: '#0D214A',
    horizon: '#203E73',
    sunDir: [-0.45, 0.52, -0.58],
    sunColor: '#CBE0FF',
    sunSize: 320
  }
};

export const SkyDome3D: React.FC<SkyDome3DProps> = React.memo(({ timeMode }) => {
  const pal = PALETTES[timeMode];

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(pal.top) },
      uMidColor: { value: new THREE.Color(pal.mid) },
      uHorizonColor: { value: new THREE.Color(pal.horizon) },
      uSunDir: { value: new THREE.Vector3(...pal.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(pal.sunColor) },
      uSunSize: { value: pal.sunSize }
    }),
    []
  );

  // Sync shader uniforms cleanly on day/sunset/night toggle (zero remount, zero flicker!)
  uniforms.uTopColor.value.set(pal.top);
  uniforms.uMidColor.value.set(pal.mid);
  uniforms.uHorizonColor.value.set(pal.horizon);
  uniforms.uSunDir.value.set(...pal.sunDir).normalize();
  uniforms.uSunColor.value.set(pal.sunColor);
  uniforms.uSunSize.value = pal.sunSize;

  return (
    <mesh scale={[2200, 2200, 2200]} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1, 24, 16]} />
      <shaderMaterial
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
});
