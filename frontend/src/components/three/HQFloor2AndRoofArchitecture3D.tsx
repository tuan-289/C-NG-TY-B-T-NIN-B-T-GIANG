import React from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ATLogo3D } from './ATLogo3D';
import { QualityLevel } from './campusLayout';
import { T2_FLOOR_Y } from './hqFloor2Layout';

interface HQFloor2AndRoofArchitecture3DProps {
  night: boolean;
  facadeVisible: boolean;
  isFloor2Cutaway: boolean;
  showRoof: boolean;
  quality?: QualityLevel;
}

// === LUXURY HIGH-TECH AUTOMOTIVE HQ MATERIALS (GRAPHITE / TITANIUM / GUNMETAL / SMOKED GLASS / ELECTRIC BLUE) ===
const _graphiteMat = new THREE.MeshStandardMaterial({ color: '#1B222D', metalness: 0.56, roughness: 0.34 });
const _graphiteDeepMat = new THREE.MeshStandardMaterial({ color: '#11161F', metalness: 0.62, roughness: 0.30 });
const _gunmetalMat = new THREE.MeshStandardMaterial({ color: '#283242', metalness: 0.68, roughness: 0.28 });
const _titaniumMat = new THREE.MeshStandardMaterial({ color: '#69778C', metalness: 0.80, roughness: 0.22 });
const _titaniumBrightMat = new THREE.MeshStandardMaterial({ color: '#9BA8BC', metalness: 0.88, roughness: 0.16 });
const _matteBlackMat = new THREE.MeshStandardMaterial({ color: '#0C1017', metalness: 0.72, roughness: 0.30 });
const _champagneMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.88, roughness: 0.20 });
const _terraceFloorMat = new THREE.MeshStandardMaterial({ color: '#27303E', metalness: 0.26, roughness: 0.48 });
const _walnutDeckMat = new THREE.MeshStandardMaterial({ color: '#473324', metalness: 0.12, roughness: 0.46 });
const _leatherMat = new THREE.MeshStandardMaterial({ color: '#1B212C', roughness: 0.46, metalness: 0.14 });
const _solarBlackMat = new THREE.MeshStandardMaterial({ color: '#091A30', metalness: 0.84, roughness: 0.20 });
const _leafMat = new THREE.MeshStandardMaterial({ color: '#1F6B43', roughness: 0.76 });
const _potMat = new THREE.MeshStandardMaterial({ color: '#141922', metalness: 0.4, roughness: 0.44 });
const _warmGlowLed = new THREE.MeshBasicMaterial({ color: '#FFE0B0', toneMapped: false });

/** Sculpted Terrace Planter Box for Floor 2 Recessed Balconies & Expanded Perimeter Galleries */
const SkyBalconyPlanter: React.FC<{ pos: [number, number, number]; length?: number }> = ({ pos, length = 3.6 }) => (
  <group position={pos}>
    <mesh position={[0, 0.32, 0]} material={_potMat}>
      <boxGeometry args={[length, 0.64, 0.72]} />
    </mesh>
    <mesh position={[0, 0.66, 0]} material={_titaniumMat}>
      <boxGeometry args={[length + 0.08, 0.06, 0.78]} />
    </mesh>
    {[-0.32, 0, 0.32].map((f, i) => (
      <mesh key={i} position={[f * length, 0.96, 0]} material={_leafMat}>
        <dodecahedronGeometry args={[0.42, 0]} />
      </mesh>
    ))}
  </group>
);

/** Luxury Executive Sky-Gallery Lounge Pod on Expanded Floor 2 Perimeter */
const PerimeterLoungePod: React.FC<{ pos: [number, number, number]; rotY?: number }> = ({ pos, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.26, -0.75]} material={_leatherMat}>
      <boxGeometry args={[2.8, 0.44, 0.92]} />
    </mesh>
    <mesh position={[0, 0.62, -1.12]} material={_gunmetalMat}>
      <boxGeometry args={[2.8, 0.48, 0.22]} />
    </mesh>
    <mesh position={[0, 0.22, 0.48]} material={_graphiteDeepMat}>
      <boxGeometry args={[1.65, 0.34, 0.85]} />
    </mesh>
    <mesh position={[0, 0.41, 0.48]} material={_titaniumBrightMat}>
      <boxGeometry args={[1.68, 0.04, 0.88]} />
    </mesh>
  </group>
);

/**
 * EXPANDED FLOOR 2 STRUCTURAL SUPPORT PIERS, FURNISHED PERIMETER GALLERIES,
 * MULTI-LAYERED SMOKED-GRAPHITE GLASS FACADE & SCULPTURAL MULTI-TIER ROOF!
 *
 * - Keeps Floor 1 Showroom (92×46m, Y=0..7.4m) 100% UNTOUCHED & UNOBSTRUCTED.
 * - Keeps ALL 17 Floor 2 Rooms & 41 Employees (92×46m core at Y=7.68m) 100% INTACT.
 * - Expands Floor 2 superstructure to a monumental 104m × 56m multi-layered architectural showcase
 *   supported by realistic angled structural piers, with strictly 2 functional floors and ZERO rooftop cars!
 */
export const HQFloor2AndRoofArchitecture3D: React.FC<HQFloor2AndRoofArchitecture3DProps> = React.memo(({
  night,
  facadeVisible,
  isFloor2Cutaway,
  showRoof,
  quality = 'balanced'
}) => {
  // Crystal-Clear Lightly-Smoked Architectural Glass (preserves graphite-titanium luxury look while
  // letting you clearly see ALL 17 Floor 2 offices, desks, monitors & working staff from outside Day & Night!)
  const smokedGlassProps = {
    color: night ? '#B8D4EA' : '#9DC2DE',
    emissive: '#000000',
    emissiveIntensity: 0,
    metalness: 0.07,
    roughness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.06,
    ior: 1.48,
    transparent: true,
    opacity: facadeVisible ? (night ? 0.105 : 0.145) : 0.04,
    depthWrite: false,
    side: THREE.DoubleSide
  } as const;

  const electricBlueMat = React.useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#00D4FF',
        emissive: '#00C8FF',
        emissiveIntensity: night ? 2.6 : 0.95,
        toneMapped: false
      }),
    [night]
  );

  React.useEffect(() => () => electricBlueMat.dispose(), [electricBlueMat]);

  // Expanded Floor 2 envelope dimensions:
  // Core 17 offices sit cleanly inside X[-44..+44], Z[-21.5..+21.5].
  // Expanded Floor 2 slab stretches X[-52..+52] (104m wide!) and Z[-27.5..+28.5] (56m deep!).
  // Double-height sculptural Floor 2 exterior envelope rises from Y = 7.4m to Y = 15.2m (strictly 2 functional floors!).
  const F2_TOP_Y = 15.2;
  const F2_MID_Y = 11.4;
  const F2_GLASS_H = 6.9;

  return (
    <group name="hq-floor2-expanded-luxury-architecture">
      {/* ===================================================================== */}
      {/* 1. REALISTIC STRUCTURAL TRANSFER PIERS SUPPORTING EXPANDED FLOOR 2    */}
      {/*    (Placed 100% clear of Floor 1 glass, doors, VIP lane & showroom!)  */}
      {/* ===================================================================== */}
      {!isFloor2Cutaway && (
        <group name="hq-cantilever-support-columns">
          {/* 4 Monumental Flank V-Strut Mega-Columns supporting the East & West +6m Wings (local X = ±49.8) */}
          {[-49.8, 49.8].map((cx) =>
            [-17, 15].map((cz) => (
              <group key={`flank-col-${cx}-${cz}`} position={[cx, 0, cz]}>
                {/* Sculpted granite plinth */}
                <mesh position={[0, 0.35, 0]} material={_graphiteDeepMat} castShadow>
                  <boxGeometry args={[1.6, 0.7, 1.8]} />
                </mesh>
                {/* Main tapered dark-gunmetal vertical pier */}
                <mesh position={[0, 3.85, 0]} material={_gunmetalMat} castShadow>
                  <boxGeometry args={[0.92, 6.9, 1.18]} />
                </mesh>
                {/* Diagonal structural tension brace locking back into Floor 1 core */}
                <mesh
                  position={[cx > 0 ? -1.4 : 1.4, 5.45, 0]}
                  rotation={[0, 0, cx > 0 ? 0.52 : -0.52]}
                  material={_titaniumMat}
                >
                  <boxGeometry args={[0.44, 4.2, 0.64]} />
                </mesh>
                {/* Brushed titanium edge trim + subtle vertical electric-blue accent */}
                <mesh position={[cx > 0 ? 0.48 : -0.48, 3.85, 0]} material={electricBlueMat}>
                  <boxGeometry args={[0.06, 6.2, 0.14]} />
                </mesh>
              </group>
            ))
          )}

          {/* 4 Sculpted Front Cantilever Columns (clear of central VIP lane X[-8..+8] & canopy X[-10.25..+10.25]!) */}
          {[-38.5, -17.2, 17.2, 38.5].map((cx) => (
            <group key={`front-col-${cx}`} position={[cx, 0, 26.8]}>
              <mesh position={[0, 0.25, 0]} material={_graphiteDeepMat}>
                <boxGeometry args={[1.35, 0.5, 1.35]} />
              </mesh>
              <mesh position={[0, 3.85, 0]} material={_gunmetalMat} castShadow>
                <boxGeometry args={[0.78, 7.0, 0.92]} />
              </mesh>
              <mesh position={[0, 5.6, -1.6]} rotation={[0.52, 0, 0]} material={_titaniumMat}>
                <boxGeometry args={[0.48, 3.8, 0.5]} />
              </mesh>
              <mesh position={[0, 3.85, 0.48]} material={_champagneMat}>
                <boxGeometry args={[0.12, 6.4, 0.06]} />
              </mesh>
            </group>
          ))}

          {/* 2 Rear Structural Cantilever Piers supporting North Executive Terrace */}
          {[-34, 34].map((cx) => (
            <group key={`rear-col-${cx}`} position={[cx, 0, -26.2]}>
              <mesh position={[0, 3.85, 0]} material={_gunmetalMat} castShadow>
                <boxGeometry args={[0.92, 7.2, 1.1]} />
              </mesh>
              <mesh position={[0, 5.5, 1.5]} rotation={[-0.48, 0, 0]} material={_titaniumMat}>
                <boxGeometry args={[0.48, 3.8, 0.5]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* ===================================================================== */}
      {/* 2. EXPANDED FLOOR 2 STRUCTURAL DECK & FURNISHED PERIMETER GALLERIES   */}
      {/*    (Stays 100% visible in Tầng 2 Cutaway mode — enriching all rooms!) */}
      {/* ===================================================================== */}
      <group name="hq-floor2-expanded-deck-and-galleries">
        {/* Main Monumental Expanded Floor 2 Slab (104m × 55.5m, Y = 7.36..7.68m!) */}
        <mesh position={[0, 7.52, 0.4]} material={_graphiteDeepMat} receiveShadow castShadow={!isFloor2Cutaway}>
          <boxGeometry args={[104.0, 0.32, 55.5]} />
        </mesh>
        {/* Brushed Titanium Perimeter Slab Band + Recessed Cyan Under-Soffit LED */}
        <mesh position={[0, 7.54, 28.22]} material={_titaniumBrightMat}>
          <boxGeometry args={[104.4, 0.36, 0.18]} />
        </mesh>
        <mesh position={[0, 7.32, 27.95]} material={electricBlueMat}>
          <boxGeometry args={[102.6, 0.08, 0.09]} />
        </mesh>
        {[-52.08, 52.08].map((sx) => (
          <mesh key={`slab-led-${sx}`} position={[sx, 7.34, 0.4]} material={electricBlueMat}>
            <boxGeometry args={[0.09, 0.08, 54.6]} />
          </mesh>
        ))}

        {/* Furnished South Panoramic Executive Sky Gallery & Recessed Balconies (Z = +22.2..+27.6) */}
        <mesh position={[0, T2_FLOOR_Y + 0.02, 24.8]} rotation={[-Math.PI / 2, 0, 0]} material={_terraceFloorMat} receiveShadow>
          <planeGeometry args={[102.0, 6.2]} />
        </mesh>
        {/* Warm Walnut Inlay Decks on the Two Recessed Architectural Sky Balconies (X: -36..-22 & +22..+36) */}
        {[-29, 29].map((bx) => (
          <group key={`balcony-${bx}`} position={[bx, T2_FLOOR_Y + 0.03, 25.4]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={_walnutDeckMat} receiveShadow>
              <planeGeometry args={[13.2, 4.4]} />
            </mesh>
            {/* Low Smoked-Glass Balcony Safety Railing + Titanium Handrail */}
            <mesh position={[0, 0.62, 2.25]}>
              <boxGeometry args={[13.2, 1.15, 0.08]} />
              <meshPhysicalMaterial color="#1E293B" transparent opacity={0.38} roughness={0.08} depthWrite={false} />
            </mesh>
            <mesh position={[0, 1.22, 2.25]} material={_titaniumBrightMat}>
              <boxGeometry args={[13.4, 0.07, 0.14]} />
            </mesh>
            <SkyBalconyPlanter pos={[-4.6, 0, 1.55]} length={3.0} />
            <SkyBalconyPlanter pos={[4.6, 0, 1.55]} length={3.0} />
            <PerimeterLoungePod pos={[0, 0, -0.35]} rotY={0} />
          </group>
        ))}

        {/* Center Executive Sky Reception Lounge Inside Protruding Glass Bay (X: -20..+20, Z = +24.8) */}
        <PerimeterLoungePod pos={[-11.5, T2_FLOOR_Y, 25.0]} rotY={0.18} />
        <PerimeterLoungePod pos={[11.5, T2_FLOOR_Y, 25.0]} rotY={-0.18} />
        <SkyBalconyPlanter pos={[-18.8, T2_FLOOR_Y, 26.2]} length={2.8} />
        <SkyBalconyPlanter pos={[18.8, T2_FLOOR_Y, 26.2]} length={2.8} />
        {/* Illuminated Architectural Scale Display Pedestal at Center Sky Gallery */}
        <group position={[0, T2_FLOOR_Y, 24.8]}>
          <mesh position={[0, 0.52, 0]} material={_graphiteDeepMat}>
            <boxGeometry args={[4.8, 1.04, 1.65]} />
          </mesh>
          <mesh position={[0, 1.06, 0]} material={electricBlueMat}>
            <boxGeometry args={[4.6, 0.06, 1.55]} />
          </mesh>
          <ATLogo3D position={[0, 1.82, 0]} scale={0.34} night={night} />
        </group>

        {/* West & East Expanded Side Perimeter Observation Galleries (X = ±47.6, Z = -20..+20) */}
        {[-47.6, 47.6].map((gx) => (
          <group key={`side-gal-${gx}`} position={[gx, T2_FLOOR_Y, 0]}>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_terraceFloorMat} receiveShadow>
              <planeGeometry args={[6.4, 43.0]} />
            </mesh>
            <PerimeterLoungePod pos={[0, 0, -8.5]} rotY={gx > 0 ? -Math.PI / 2 : Math.PI / 2} />
            <PerimeterLoungePod pos={[0, 0, 8.5]} rotY={gx > 0 ? -Math.PI / 2 : Math.PI / 2} />
            <SkyBalconyPlanter pos={[gx > 0 ? 2.1 : -2.1, 0, -17.5]} length={2.4} />
            <SkyBalconyPlanter pos={[gx > 0 ? 2.1 : -2.1, 0, 0]} length={2.8} />
            <SkyBalconyPlanter pos={[gx > 0 ? 2.1 : -2.1, 0, 17.5]} length={2.4} />
          </group>
        ))}

        {/* North Executive Veranda Terrace Behind Chairman & Boardroom (Z = -24.5) */}
        <group position={[0, T2_FLOOR_Y, -24.5]}>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={_walnutDeckMat} receiveShadow>
            <planeGeometry args={[98.0, 5.2]} />
          </mesh>
          {[-34, 0, 34].map((nx) => (
            <SkyBalconyPlanter key={`np-${nx}`} pos={[nx, 0, -2.0]} length={4.8} />
          ))}
        </group>
      </group>

      {/* ===================================================================== */}
      {/* 3. MULTI-LAYERED SMOKED-GRAPHITE GLASS EXTERIOR FACADE                */}
      {/*    (Hidden automatically in T2 Cutaway so all 17 offices stay clear!) */}
      {/* ===================================================================== */}
      {!isFloor2Cutaway && (
        <group name="hq-floor2-layered-smoked-glass-facade">
          {/* ----- LAYER A: FRONT MAIN ELEVATION (MOST IMPRESSIVE MULTI-DEPTH COMPOSITION!) ----- */}

          {/* A1. CENTRAL PROTRUDING SMOKED-GLASS EXECUTIVE SKYBOX (X: -22..+22, Z = +28.4, Y = 7.7..15.2) */}
          <group position={[0, 0, 28.4]}>
            {/* Deep Sculpted Titanium Portal Frame Wrapping the Protruding Center Box */}
            <mesh position={[0, 8.02, 0.1]} material={_graphiteMat} castShadow>
              <boxGeometry args={[45.6, 0.72, 1.35]} />
            </mesh>
            <mesh position={[0, 14.88, 0.15]} material={_gunmetalMat} castShadow>
              <boxGeometry args={[46.2, 0.96, 1.55]} />
            </mesh>
            {[-22.6, 22.6].map((fx) => (
              <mesh key={`cframe-${fx}`} position={[fx, F2_MID_Y, 0.12]} material={_titaniumMat} castShadow>
                <boxGeometry args={[0.92, 7.6, 1.48]} />
              </mesh>
            ))}
            {/* Horizontal Architectural Illusion Ribbon (creates layered multi-tier depth WITHOUT adding a 3rd floor!) */}
            <mesh position={[0, 11.45, 0.56]} material={_titaniumBrightMat}>
              <boxGeometry args={[44.8, 0.32, 0.72]} />
            </mesh>
            <mesh position={[0, 11.45, 0.94]} material={electricBlueMat}>
              <boxGeometry args={[44.2, 0.08, 0.06]} />
            </mesh>
            {/* Electric-Blue Under-Header Glow Accent */}
            <mesh position={[0, 14.36, 0.88]} material={electricBlueMat}>
              <boxGeometry args={[44.8, 0.09, 0.07]} />
            </mesh>
            {/* Expansive Reflective Smoked-Graphite Glass Curtain Wall */}
            <mesh position={[0, 11.45, 0.02]} renderOrder={11}>
              <planeGeometry args={[44.4, F2_GLASS_H]} />
              <meshPhysicalMaterial {...smokedGlassProps} />
            </mesh>
            {/* Matte-Black Slim Architectural Curtain Mullions */}
            {[-18, -12, -6, 0, 6, 12, 18].map((mx) => (
              <mesh key={`cm-${mx}`} position={[mx, 11.45, 0.1]} material={_matteBlackMat}>
                <boxGeometry args={[0.16, F2_GLASS_H, 0.24]} />
              </mesh>
            ))}
            {/* Side Glass Return Walls Connecting Protruding Skybox Back to Recessed Balconies */}
            {[-22.2, 22.2].map((rx) => (
              <mesh key={`cret-${rx}`} position={[rx, 11.45, -2.5]} rotation={[0, Math.PI / 2, 0]} renderOrder={11}>
                <planeGeometry args={[5.0, F2_GLASS_H]} />
                <meshPhysicalMaterial {...smokedGlassProps} />
              </mesh>
            ))}
          </group>

          {/* A2. LEFT & RIGHT RECESSED SKY BALCONY BACK WALLS (X: -36..-22 & +22..+36, Z = +23.4) */}
          {[-29, 29].map((bx) => (
            <group key={`rec-wall-${bx}`} position={[bx, 0, 23.4]}>
              <mesh position={[0, 11.45, 0]} renderOrder={11}>
                <planeGeometry args={[14.0, F2_GLASS_H]} />
                <meshPhysicalMaterial {...smokedGlassProps} />
              </mesh>
              {[-4.5, 0, 4.5].map((mx) => (
                <mesh key={`rm-${mx}`} position={[mx, 11.45, 0.08]} material={_matteBlackMat}>
                  <boxGeometry args={[0.15, F2_GLASS_H, 0.2]} />
                </mesh>
              ))}
              {/* Overhead Balcony Soffit Canopy + Warm Architectural Downlight Bar */}
              <mesh position={[0, 14.88, 2.2]} material={_graphiteDeepMat} castShadow>
                <boxGeometry args={[14.6, 0.64, 4.8]} />
              </mesh>
              <mesh position={[0, 14.52, 2.4]} material={_warmGlowLed}>
                <boxGeometry args={[12.4, 0.06, 0.16]} />
              </mesh>
            </group>
          ))}

          {/* A3. FAR WEST & EAST CANTILEVERED MONOLITH WINGS (X: -52..-36 & +36..+52, Z = +27.6) */}
          {[-44, 44].map((wx) => {
            const sign = wx > 0 ? 1 : -1;
            return (
              <group key={`wing-${wx}`} position={[wx, 0, 27.6]}>
                {/* Sculpted Gunmetal & Titanium Outer Wing Frame */}
                <mesh position={[0, 8.15, 0]} material={_graphiteMat} castShadow>
                  <boxGeometry args={[16.8, 0.96, 1.4]} />
                </mesh>
                <mesh position={[0, 14.78, 0.1]} material={_gunmetalMat} castShadow>
                  <boxGeometry args={[17.2, 1.15, 1.6]} />
                </mesh>
                {/* Smoked-Graphite Wing Glazing */}
                <mesh position={[0, 11.45, 0.02]} renderOrder={11}>
                  <planeGeometry args={[16.0, 6.4]} />
                  <meshPhysicalMaterial {...smokedGlassProps} />
                </mesh>
                {/* Signature Multi-Layer Horizontal Titanium Fin Blades & Vertical Louvers */}
                {[9.85, 11.45, 13.05].map((fy) => (
                  <mesh key={`hfin-${fy}`} position={[0, fy, 0.54]} material={_titaniumMat}>
                    <boxGeometry args={[16.6, 0.16, 0.72]} />
                  </mesh>
                ))}
                {[-6.4, -3.2, 0, 3.2, 6.4].map((lx) => (
                  <mesh key={`vfin-${lx}`} position={[lx, 11.45, 0.42]} material={_matteBlackMat}>
                    <boxGeometry args={[0.18, 6.4, 0.62]} />
                  </mesh>
                ))}
                {/* Outer Corner Vertical Sculptural Titanium Blade + Electric-Blue LED Edge */}
                <mesh position={[sign * 8.2, 11.45, 0.25]} material={_titaniumBrightMat} castShadow>
                  <boxGeometry args={[0.76, 7.6, 1.85]} />
                </mesh>
                <mesh position={[sign * 8.6, 11.45, 0.85]} material={electricBlueMat}>
                  <boxGeometry args={[0.08, 6.8, 0.09]} />
                </mesh>
                {/* Inner Return Wall into Recessed Balcony */}
                <mesh position={[-sign * 8.0, 11.45, -2.1]} rotation={[0, Math.PI / 2, 0]} renderOrder={11}>
                  <planeGeometry args={[4.4, 6.4]} />
                  <meshPhysicalMaterial {...smokedGlassProps} />
                </mesh>
              </group>
            );
          })}

          {/* ----- LAYER B: EAST & WEST SIDE ELEVATIONS (X = ±52.0 — COHESIVE MULTI-LAYERED SIDES!) ----- */}
          {[-52.0, 52.0].map((sx) => {
            const sign = sx > 0 ? 1 : -1;
            return (
              <group key={`side-elev-${sx}`} position={[sx, 0, 0]}>
                {/* Continuous Side Smoked-Graphite Glass Curtain Wall */}
                <mesh position={[0, 11.45, 0.2]} rotation={[0, Math.PI / 2, 0]} renderOrder={11}>
                  <planeGeometry args={[54.8, 6.8]} />
                  <meshPhysicalMaterial {...smokedGlassProps} />
                </mesh>
                {/* Lower & Upper Architectural Side Spandrel Bands */}
                <mesh position={[0, 8.05, 0.2]} material={_graphiteMat}>
                  <boxGeometry args={[0.65, 0.78, 55.2]} />
                </mesh>
                <mesh position={[0, 14.82, 0.2]} material={_gunmetalMat}>
                  <boxGeometry args={[0.85, 0.92, 55.6]} />
                </mesh>
                {/* Mid-Level Titanium Horizontal Fin Ribbon + Cyan Accent */}
                <mesh position={[sign * 0.42, 11.45, 0.2]} material={_titaniumMat}>
                  <boxGeometry args={[0.68, 0.26, 54.6]} />
                </mesh>
                {/* Protruding Mid-Wing Smoked-Glass Cantilever Box (Z: -10..+12, jutting +1.8m!) */}
                <group position={[sign * 1.15, 11.45, 1.0]}>
                  <mesh position={[sign * 0.75, 0, 0]} rotation={[0, Math.PI / 2, 0]} renderOrder={11}>
                    <planeGeometry args={[22.0, 5.4]} />
                    <meshPhysicalMaterial {...smokedGlassProps} />
                  </mesh>
                  <mesh position={[0, 2.85, 0]} material={_titaniumBrightMat}>
                    <boxGeometry args={[1.9, 0.36, 22.8]} />
                  </mesh>
                  <mesh position={[0, -2.85, 0]} material={_graphiteDeepMat}>
                    <boxGeometry args={[1.9, 0.36, 22.8]} />
                  </mesh>
                  <mesh position={[sign * 0.98, 2.85, 0]} material={electricBlueMat}>
                    <boxGeometry args={[0.07, 0.08, 22.4]} />
                  </mesh>
                </group>
                {/* Rhythm of Sculpted Titanium Exoskeleton Ribs Along Flank */}
                {[-22, -14, -6, 2, 10, 18, 24].map((rz) => (
                  <mesh key={`srib-${rz}`} position={[sign * 0.36, 11.45, rz]} material={_matteBlackMat}>
                    <boxGeometry args={[0.45, 6.8, 0.28]} />
                  </mesh>
                ))}
              </group>
            );
          })}

          {/* ----- LAYER C: REAR NORTH ELEVATION (Z = -27.2 — OVERLOOKING WATER CASCADE!) ----- */}
          <group position={[0, 0, -27.2]}>
            <mesh position={[0, 11.45, 0]} renderOrder={11}>
              <planeGeometry args={[103.6, 6.8]} />
              <meshPhysicalMaterial {...smokedGlassProps} />
            </mesh>
            <mesh position={[0, 8.05, 0]} material={_graphiteMat}>
              <boxGeometry args={[104.2, 0.82, 0.72]} />
            </mesh>
            <mesh position={[0, 14.82, 0]} material={_gunmetalMat}>
              <boxGeometry args={[104.4, 0.96, 0.86]} />
            </mesh>
            <mesh position={[0, 11.45, -0.42]} material={_titaniumMat}>
              <boxGeometry args={[103.6, 0.26, 0.65]} />
            </mesh>
            <mesh position={[0, 14.34, -0.45]} material={electricBlueMat}>
              <boxGeometry args={[98.0, 0.08, 0.07]} />
            </mesh>
            {[-42, -28, -14, 0, 14, 28, 42].map((mx) => (
              <mesh key={`rmul-${mx}`} position={[mx, 11.45, -0.22]} material={_matteBlackMat}>
                <boxGeometry args={[0.26, 6.8, 0.42]} />
              </mesh>
            ))}
          </group>

          {/* Subtle Exterior Night Grazing Lights on Protruding Front Blocks & Balconies (Ultra only — balanced/perf use emissive cove LEDs!) */}
          {night && quality === 'ultra' && (
            <>
              <pointLight position={[-29, 13.8, 28.5]} intensity={18} distance={28} decay={1.6} color="#FFE4B5" />
              <pointLight position={[29, 13.8, 28.5]} intensity={18} distance={28} decay={1.6} color="#FFE4B5" />
            </>
          )}
        </group>
      )}

      {/* ===================================================================== */}
      {/* 4. SCULPTURAL MULTI-TIER MODERN ARCHITECTURAL ROOF (Y = 15.2..19.2m)  */}
      {/*    ZERO ROOFTOP CARS! NO 3RD USABLE FLOOR! HIDDEN IN T2 CUTAWAY!      */}
      {/* ===================================================================== */}
      {showRoof && (
        <group position={[0, F2_TOP_Y, 0]} name="hq-sculptural-multitier-roof-no-cars">
          {/* Warm-Lit Architectural Interior Ceiling Soffit visible from outside looking through Floor 2 glass! */}
          <mesh position={[0, -0.04, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[102.0, 54.0]} />
            <meshStandardMaterial
              color="#333F52"
              emissive="#FFE8C2"
              emissiveIntensity={night ? 0.34 : 0.22}
              roughness={0.55}
              metalness={0.18}
            />
          </mesh>
          {/* TIER 1: Sweeping Primary Dark-Metal Cantilevered Eave Slab (109m × 61m) */}
          <mesh position={[0, 0.48, 0.8]} material={_graphiteDeepMat} castShadow receiveShadow>
            <boxGeometry args={[109.0, 0.98, 61.0]} />
          </mesh>
          {/* Bright Titanium Razor Edge Cap */}
          <mesh position={[0, 1.02, 0.8]} material={_titaniumBrightMat}>
            <boxGeometry args={[109.8, 0.16, 61.8]} />
          </mesh>
          {/* Electric-Blue Perimeter Eave LED Contour (Front, East, West, Rear!) */}
          <mesh position={[0, 0.02, 31.38]} material={electricBlueMat}>
            <boxGeometry args={[108.6, 0.12, 0.09]} />
          </mesh>
          <mesh position={[0, 0.02, -29.78]} material={electricBlueMat}>
            <boxGeometry args={[108.6, 0.12, 0.09]} />
          </mesh>
          {[-54.56, 54.56].map((rx) => (
            <mesh key={`rled-${rx}`} position={[rx, 0.02, 0.8]} material={electricBlueMat}>
              <boxGeometry args={[0.09, 0.12, 60.6]} />
            </mesh>
          ))}

          {/* TIER 2: Floating Cantilevered Architectural Upper Wing Canopy (78m × 34m, sculpted staggered crown!) */}
          <group position={[0, 1.65, 6.2]}>
            {/* Sloped Dark Titanium Structural Roof Wing */}
            <mesh position={[0, 0.45, 0]} rotation={[-0.025, 0, 0]} material={_gunmetalMat} castShadow>
              <boxGeometry args={[78.0, 0.86, 34.0]} />
            </mesh>
            <mesh position={[0, 0.92, 0]} rotation={[-0.025, 0, 0]} material={_titaniumBrightMat}>
              <boxGeometry args={[78.8, 0.14, 34.8]} />
            </mesh>
            {/* Supporting Sculpted Standoff Fins Beneath Tier 2 Wing */}
            {[-34, -18, 18, 34].map((fx) => (
              <mesh key={`t2fin-${fx}`} position={[fx, -0.35, 13.5]} material={_titaniumMat}>
                <boxGeometry args={[0.45, 0.9, 5.2]} />
              </mesh>
            ))}
            {/* Subtle Electric-Blue & Warm Grazing Rim Underneath Tier 2 Canopy */}
            <mesh position={[0, -0.02, 17.05]} material={electricBlueMat}>
              <boxGeometry args={[77.2, 0.10, 0.08]} />
            </mesh>
            <mesh position={[0, -0.04, 15.8]} material={_warmGlowLed}>
              <boxGeometry args={[74.0, 0.06, 0.12]} />
            </mesh>
          </group>

          {/* TIER 3: Stepped Offset Architectural Side Roof Blades (Asymmetric Layered Depth!) */}
          <group position={[-38, 1.35, -8.5]}>
            <mesh material={_graphiteMat} castShadow>
              <boxGeometry args={[24.0, 0.58, 22.0]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} material={_titaniumMat}>
              <boxGeometry args={[24.4, 0.1, 22.4]} />
            </mesh>
          </group>
          <group position={[38, 1.35, -8.5]}>
            <mesh material={_graphiteMat} castShadow>
              <boxGeometry args={[24.0, 0.58, 22.0]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} material={_titaniumMat}>
              <boxGeometry args={[24.4, 0.1, 22.4]} />
            </mesh>
          </group>

          {/* Central Architectural Smoked-Glass Roof Skylight Atrium Spine */}
          <group position={[0, 2.58, 4.5]}>
            <mesh position={[0, 0.16, 0]} material={_matteBlackMat}>
              <boxGeometry args={[36.0, 0.34, 14.5]} />
            </mesh>
            <mesh position={[0, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[34.2, 12.8]} />
              <meshPhysicalMaterial
                color={night ? '#163052' : '#7DD3FC'}
                emissive={night ? '#1E4A7A' : '#000000'}
                emissiveIntensity={night ? 0.55 : 0}
                roughness={0.06}
                metalness={0.35}
                clearcoat={1}
              />
            </mesh>
            {/* Skylight Structural Cross-Beams */}
            {[-12, -4, 4, 12].map((bx) => (
              <mesh key={`skb-${bx}`} position={[bx, 0.4, 0]} material={_titaniumBrightMat}>
                <boxGeometry args={[0.24, 0.14, 13.6]} />
              </mesh>
            ))}
          </group>

          {/* Architectural Rooftop Black Solar Arrays & Concealed Technical Louvers (ZERO CARS!) */}
          {[-26, -12, 12, 26].map((sx) => (
            <mesh key={`rsol-${sx}`} position={[sx, 1.38, -16.5]} rotation={[0.16, 0, 0]} material={_solarBlackMat}>
              <boxGeometry args={[11.2, 0.12, 12.5]} />
            </mesh>
          ))}
          {[-38, 38].map((hx) => (
            <group key={`hvac-${hx}`} position={[hx, 2.05, -8.5]}>
              <mesh material={_gunmetalMat}>
                <boxGeometry args={[11.0, 1.15, 7.6]} />
              </mesh>
              <mesh position={[0, 0.62, 0]} material={_titaniumMat}>
                <boxGeometry args={[11.4, 0.08, 8.0]} />
              </mesh>
            </group>
          ))}

          {/* HERO BRAND IDENTITY ON MAIN FRONT ROOF FASCIA CROWN (UNCLIPPED & GLOWING!) */}
          <ATLogo3D position={[-28.5, 0.72, 31.68]} scale={1.08} night={night} />
          <group position={[4.5, 0.76, 31.48]}>
            <Text fontSize={2.02} color="#F8FAFC" anchorX="center" anchorY="middle" fontWeight="bold" letterSpacing={0.08}>
              NGUYỄN ANH TUẤN MOTORS
            </Text>
            <Text position={[0, -0.84, 0]} fontSize={0.46} color="#38E8FF" anchorX="center" anchorY="middle" fontWeight="bold" letterSpacing={0.3}>
              DRIVE THE FUTURE
            </Text>
          </group>

          {/* SIGNATURE SCULPTURAL ROOFTOP 3D AT EMBLEM CROWN (Visible from Aerial & Skyline Views!) */}
          <group position={[0, 3.65, 22.8]}>
            <mesh position={[0, -0.55, 0]} material={_graphiteDeepMat}>
              <boxGeometry args={[7.2, 0.5, 1.4]} />
            </mesh>
            <ATLogo3D position={[0, 0.85, 0]} scale={0.95} night={night} />
          </group>
        </group>
      )}
    </group>
  );
});
