import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import {
  type DeckAppId,
  type EnclosurePreset,
  type MediaState,
  type MoodState,
  type PixelPetId,
  type PomoState,
  type ScreenMode,
  type TaskItem,
  type WorldId,
} from '../../types';
import { preloadAllScreenImages, renderNawahScreen } from '../../canvas/screenRenderer';
import { createMatteGrainTexture, createPcbTexture } from './proceduralTextures';

interface NawahRafiqiModelProps {
  enclosure: EnclosurePreset;
  world: WorldId;
  pixelPet: PixelPetId;
  screenMode: ScreenMode;
  mood: MoodState;
  xp: number;
  level: number;
  deckApp: DeckAppId;
  deckPage: number;
  deckFlashIndex: number | null;
  tasks: TaskItem[];
  media: MediaState;
  pomo: PomoState;
  ledColor: string;
  explodedAmount: number; // 0..1
  activeLayerId: string | null;
  showLayerCallouts: boolean;
  pokeTrigger: number;
  feedTimestamp: number;
  onScreenTap: (canvasX: number, canvasY: number) => void;
  onSelectLayer?: (id: string) => void;
  bubbleText: string | null;
  toastText?: string | null;
  reducedMotion?: boolean;
}

// Accurate real-world proportions: 96 mm x 66 mm x 38 mm at scale 1 unit = 40 mm
const BODY_W = 2.4;
const BODY_H = 1.65;
const BODY_D = 0.84; // Main shell; front bezel + back depth bring overall to 0.95 (38 mm)
const SCREEN_W = 1.84; // Exact 4:3 matching 640x480
const SCREEN_H = 1.38;
const BAR_T = 0.072; // 4 separate outer bezel bars around perimeter
const BAR_D = 0.068;
const TILT_RAD = -15 * (Math.PI / 180); // 15 deg upward tilt toward user's eyes

export const NawahRafiqiModel: React.FC<NawahRafiqiModelProps> = ({
  enclosure,
  world,
  pixelPet,
  screenMode,
  mood,
  xp,
  level,
  deckApp,
  deckPage,
  deckFlashIndex,
  tasks,
  media,
  pomo,
  ledColor,
  explodedAmount,
  activeLayerId,
  showLayerCallouts,
  pokeTrigger,
  feedTimestamp,
  onScreenTap,
  onSelectLayer,
  bubbleText,
  toastText,
  reducedMotion = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodySpringRef = useRef({ y: 0, vy: 0, scaleY: 1, vsy: 0 });
  const lastPokeRef = useRef(0);
  const lastDrawRef = useRef(0);

  // Layer refs for smooth exploded interpolation
  const bezelRef = useRef<THREE.Group>(null);
  const screenRef = useRef<THREE.Group>(null);
  const pcbRef = useRef<THREE.Group>(null);
  const shellRef = useRef<THREE.Group>(null);
  const stylusRef = useRef<THREE.Group>(null);
  const cableRef = useRef<THREE.Mesh>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);

  // Live 640x480 offscreen canvas & texture backed by real firmware PNGs
  const { screenCanvas, screenTexture } = useMemo(() => {
    preloadAllScreenImages();
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.anisotropy = 8;
    return { screenCanvas: canvas, screenTexture: texture };
  }, []);

  const grainBump = useMemo(() => createMatteGrainTexture('#808080'), []);
  const pcbTexture = useMemo(() => createPcbTexture(), []);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
      grainBump.dispose();
      pcbTexture.dispose();
    };
  }, [screenTexture, grainBump, pcbTexture]);

  // Braided USB-C cable path curving gently from rear port back onto the desk
  const cableGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.44, -0.52),
      new THREE.Vector3(0, -0.52, -0.92),
      new THREE.Vector3(-0.24, -0.68, -1.25),
      new THREE.Vector3(-0.85, -0.78, -1.55),
      new THREE.Vector3(-1.85, -0.82, -1.85),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.036, 12, false);
  }, []);

  useEffect(() => {
    return () => {
      cableGeometry.dispose();
    };
  }, [cableGeometry]);

  // Trigger elastic bounce when poked
  useEffect(() => {
    if (pokeTrigger !== lastPokeRef.current) {
      lastPokeRef.current = pokeTrigger;
      if (screenMode === 'face' && !reducedMotion) {
        bodySpringRef.current.vy = mood === 'angry' ? 1.6 : 2.9;
        bodySpringRef.current.vsy = -1.6;
      }
    }
  }, [pokeTrigger, mood, screenMode]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const tMs = performance.now();

    // Update live 640x480 screen texture at ~30 FPS
    if (tMs - lastDrawRef.current >= 32) {
      lastDrawRef.current = tMs;
      const ctx = screenCanvas.getContext('2d');
      if (ctx) {
        const feedAge = (Date.now() - feedTimestamp) / 2200;
        const feedProgress = feedAge >= 0 && feedAge <= 1 ? 1 - Math.abs(feedAge * 2 - 1) : 0;
        renderNawahScreen(ctx, {
          screenMode,
          world,
          pixelPet,
          mood,
          xp,
          level,
          deckApp,
          deckPage,
          deckFlashIndex,
          tasks,
          media,
          pomo,
          feedProgress,
          timeMs: tMs,
        });
        screenTexture.needsUpdate = true;
      }
    }

    // Spring jump & squash/stretch physics
    const sp = bodySpringRef.current;
    const stiffness = 175;
    const damping = 13;
    const ay = -stiffness * sp.y - damping * sp.vy;
    sp.vy += ay * dt;
    sp.y += sp.vy * dt;

    const asy = -210 * (sp.scaleY - 1) - 15 * sp.vsy;
    sp.vsy += asy * dt;
    sp.scaleY += sp.vsy * dt;

    if (rootRef.current) {
      const isFaceAngry = !reducedMotion && screenMode === 'face' && mood === 'angry';
      const angryShakeX = isFaceAngry ? Math.sin(state.clock.elapsedTime * 48) * 0.032 : 0;
      const angryShakeZ = isFaceAngry ? Math.sin(state.clock.elapsedTime * 54) * 0.024 : 0;
      const idleFloat = !reducedMotion && explodedAmount > 0.05 ? Math.sin(state.clock.elapsedTime * 1.1) * 0.025 : 0;
      rootRef.current.position.set(angryShakeX, sp.y + idleFloat, 0);
      rootRef.current.rotation.z = angryShakeZ;
      const invXZ = 1 / Math.sqrt(Math.max(0.75, sp.scaleY));
      rootRef.current.scale.set(invXZ, sp.scaleY, invXZ);
    }

    // Pulse RGB status LED
    if (ledMatRef.current) {
      const pulse = reducedMotion ? 1.85 :
        mood === 'angry'
          ? 2.6 + Math.sin(state.clock.elapsedTime * 16) * 1.4
          : mood === 'love'
            ? 2.4 + Math.sin(state.clock.elapsedTime * 8) * 0.8
            : 1.9 + Math.sin(state.clock.elapsedTime * 2.5) * 0.45;
      ledMatRef.current.emissiveIntensity = pulse;
    }

    // Smooth exploded-view layer separation
    const e = explodedAmount;
    const damp = 1 - Math.exp(-8 * dt);
    if (bezelRef.current) {
      bezelRef.current.position.z = THREE.MathUtils.lerp(bezelRef.current.position.z, e * 1.25, damp);
    }
    if (screenRef.current) {
      screenRef.current.position.z = THREE.MathUtils.lerp(screenRef.current.position.z, e * 0.62, damp);
    }
    if (pcbRef.current) {
      pcbRef.current.position.z = THREE.MathUtils.lerp(pcbRef.current.position.z, 0, damp);
    }
    if (shellRef.current) {
      shellRef.current.position.z = THREE.MathUtils.lerp(shellRef.current.position.z, -e * 0.92, damp);
    }
    if (stylusRef.current) {
      stylusRef.current.position.x = THREE.MathUtils.lerp(stylusRef.current.position.x, 1.27 + e * 0.72, damp);
      stylusRef.current.position.z = THREE.MathUtils.lerp(stylusRef.current.position.z, 0.08 + e * 0.35, damp);
    }
    if (cableRef.current) {
      cableRef.current.position.z = THREE.MathUtils.lerp(cableRef.current.position.z, -e * 1.15, damp);
    }
  });

  // Base resting height so bottom edge sits flush at y = 0 in the local parent
  // With height 1.65 and tilt -15°, lower rear corner dips slightly — center at y = 0.91
  const highlightRing = (layerId: string) => activeLayerId === layerId;

  return (
    <group ref={rootRef} name="nawah-rafiqi-root">
      {/* Main device body tilted 15° toward the viewer */}
      <group position={[0, 0.94, 0]} rotation={[TILT_RAD, 0, 0]}>
        {/* ---------------------------------------------------------------- */}
        {/* LAYER 1: REAR 3D-PRINTED MATTE SHELL                             */}
        {/* ---------------------------------------------------------------- */}
        <group ref={shellRef} name="layer-shell">
          <RoundedBox args={[BODY_W, BODY_H, BODY_D]} radius={0.11} smoothness={5} position={[0, 0, -0.05]} castShadow receiveShadow>
            <meshStandardMaterial
              color={enclosure.bodyHex}
              roughness={0.78}
              metalness={0.08}
              bumpMap={grainBump}
              bumpScale={0.008}
            />
          </RoundedBox>

          {/* Subtle stepped inner recess lip on front face (behind bezel bars) */}
          <RoundedBox args={[BODY_W - 0.14, BODY_H - 0.14, 0.06]} radius={0.08} smoothness={4} position={[0, 0, 0.35]} receiveShadow>
            <meshStandardMaterial
              color={enclosure.bodyDarkHex}
              roughness={0.68}
              metalness={0.18}
            />
          </RoundedBox>

          {/* Glowing vertical RGB Status LED (on right outer front margin, outside bezel bars!) */}
          <RoundedBox args={[0.045, 0.22, 0.028]} radius={0.014} smoothness={3} position={[1.095, -0.42, 0.378]}>
            <meshStandardMaterial
              ref={ledMatRef}
              color={ledColor}
              emissive={ledColor}
              emissiveIntensity={2.0}
              toneMapped={false}
              roughness={0.2}
            />
          </RoundedBox>

          {/* Micro tactile power/menu dot button on right upper margin */}
          <mesh position={[1.095, 0.44, 0.378]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.052, 0.032, 24]} />
            <meshStandardMaterial color={enclosure.bezelHex} roughness={0.28} metalness={0.9} />
          </mesh>

          {/* Left margin minimalist brass emblem strip (Teenage Engineering industrial vibe) */}
          <RoundedBox args={[0.04, 0.36, 0.016]} radius={0.008} smoothness={2} position={[-1.095, 0.42, 0.376]}>
            <meshStandardMaterial color={enclosure.bezelHex} roughness={0.26} metalness={0.9} />
          </RoundedBox>
          <mesh position={[-1.095, -0.48, 0.378]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.02, 16]} />
            <meshStandardMaterial color="#05070B" roughness={0.9} />
          </mesh>

          {/* Rear ventilation slots */}
          {Array.from({ length: 6 }).map((_, i) => (
            <RoundedBox
              key={i}
              args={[0.92, 0.038, 0.03]}
              radius={0.012}
              smoothness={2}
              position={[0, 0.42 - i * 0.11, -0.468]}
            >
              <meshStandardMaterial color="#05070B" roughness={0.95} metalness={0.1} />
            </RoundedBox>
          ))}

          {/* Rear brass brand plate */}
          <RoundedBox args={[0.88, 0.18, 0.018]} radius={0.02} smoothness={2} position={[0, 0.62, -0.472]}>
            <meshStandardMaterial color={enclosure.bezelHex} roughness={0.28} metalness={0.92} />
          </RoundedBox>

          {/* Rear USB-C port collar + inner dark socket */}
          <RoundedBox args={[0.32, 0.13, 0.06]} radius={0.04} smoothness={3} position={[0, -0.44, -0.465]}>
            <meshStandardMaterial color="#94A3B8" roughness={0.3} metalness={0.88} />
          </RoundedBox>
          <RoundedBox args={[0.24, 0.07, 0.05]} radius={0.025} smoothness={2} position={[0, -0.44, -0.485]}>
            <meshStandardMaterial color="#05070B" roughness={0.9} />
          </RoundedBox>

          {/* Rubber anti-slip desk feet at bottom rear/front corners */}
          {[
            [-0.85, -0.825, 0.18],
            [0.85, -0.825, 0.18],
            [-0.85, -0.825, -0.32],
            [0.85, -0.825, -0.32],
          ].map((pos, idx) => (
            <mesh key={idx} position={[pos[0], pos[1], pos[2]]}>
              <cylinderGeometry args={[0.1, 0.1, 0.04, 16]} />
              <meshStandardMaterial color="#090B0E" roughness={0.95} />
            </mesh>
          ))}

          {/* Side stylus retention clips */}
          <RoundedBox args={[0.09, 0.12, 0.16]} radius={0.02} smoothness={2} position={[1.22, 0.34, 0.08]}>
            <meshStandardMaterial color={enclosure.bodyDarkHex} roughness={0.7} metalness={0.18} />
          </RoundedBox>
          <RoundedBox args={[0.09, 0.12, 0.16]} radius={0.02} smoothness={2} position={[1.22, -0.26, 0.08]}>
            <meshStandardMaterial color={enclosure.bodyDarkHex} roughness={0.7} metalness={0.18} />
          </RoundedBox>

          {showLayerCallouts && explodedAmount > 0.25 && (
            <Html position={[-0.1, 1.05, -0.45]} center>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectLayer?.('shell');
                }}
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-md transition ${
                  highlightRing('shell')
                    ? 'border-[#F0C77B] bg-[#D6A24C]/30 text-[#F5F2EA]'
                    : 'border-white/20 bg-[#0B1019]/90 text-[#E2E8F0] hover:border-[#D6A24C]/60'
                }`}
              >
                04 الغلاف 3D
              </button>
            </Html>
          )}
        </group>

        {/* Braided flexible USB-C cable plugged into rear port */}
        <mesh ref={cableRef} geometry={cableGeometry} castShadow receiveShadow>
          <meshStandardMaterial color="#181C24" roughness={0.88} metalness={0.12} bumpMap={grainBump} bumpScale={0.014} />
        </mesh>

        {/* ---------------------------------------------------------------- */}
        {/* LAYER 2: INTERNAL ESP32-CYD MAINBOARD (visible in exploded view) */}
        {/* ---------------------------------------------------------------- */}
        <group ref={pcbRef} name="layer-pcb" position={[0, 0, 0.16]}>
          {/* PCB Substrate */}
          <RoundedBox args={[BODY_W - 0.34, BODY_H - 0.28, 0.048]} radius={0.03} smoothness={2}>
            <meshStandardMaterial map={pcbTexture} roughness={0.55} metalness={0.25} />
          </RoundedBox>
          {/* ESP32-WROOM metallic RF shield */}
          <RoundedBox args={[0.56, 0.64, 0.095]} radius={0.02} smoothness={2} position={[0.42, 0.04, 0.065]}>
            <meshStandardMaterial color="#CBD5E1" roughness={0.25} metalness={0.92} />
          </RoundedBox>
          {/* CH340 USB-Serial chip */}
          <mesh position={[-0.42, -0.34, 0.048]}>
            <boxGeometry args={[0.24, 0.16, 0.04]} />
            <meshStandardMaterial color="#111318" roughness={0.6} />
          </mesh>
          {/* Copper piezo buzzer cylinder */}
          <mesh position={[-0.55, 0.26, 0.065]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.075, 24]} />
            <meshStandardMaterial color="#D6A24C" roughness={0.26} metalness={0.9} />
          </mesh>
          {/* Ribbon cable gold header */}
          <mesh position={[-0.08, -0.52, 0.048]}>
            <boxGeometry args={[0.62, 0.1, 0.035]} />
            <meshStandardMaterial color="#E2B25C" roughness={0.28} metalness={0.85} />
          </mesh>

          {showLayerCallouts && explodedAmount > 0.25 && (
            <Html position={[0, 1.08, 0.08]} center>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectLayer?.('pcb');
                }}
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-md transition ${
                  highlightRing('pcb')
                    ? 'border-[#F0C77B] bg-[#D6A24C]/30 text-[#F5F2EA]'
                    : 'border-white/20 bg-[#0B1019]/90 text-[#E2E8F0] hover:border-[#D6A24C]/60'
                }`}
              >
                03 لوحة ESP32
              </button>
            </Html>
          )}
        </group>

        {/* ---------------------------------------------------------------- */}
        {/* LAYER 3: 2.8" TOUCH DISPLAY (Zero overlays / cleanly recessed display)   */}
        {/* ---------------------------------------------------------------- */}
        <group ref={screenRef} name="layer-screen">
          {/* Opaque backing plate cleanly behind the live LCD plane */}
          <mesh position={[0, 0, 0.39]}>
            <boxGeometry args={[SCREEN_W + 0.08, SCREEN_H + 0.08, 0.034]} />
            <meshStandardMaterial color="#0A0D12" roughness={0.5} metalness={0.35} />
          </mesh>

          {/* Crisp Live 640x480 CanvasTexture plane clearly in front at z = 0.422 */}
          {/* ZERO glass, overlay, or brass mesh placed on top of this plane! */}
          <mesh
            position={[0, 0, 0.422]}
            name="nawah-live-lcd"
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (!e.uv) return;
              const cx = Math.max(0, Math.min(640, e.uv.x * 640));
              const cy = Math.max(0, Math.min(480, (1 - e.uv.y) * 480));
              onScreenTap(cx, cy);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <planeGeometry args={[SCREEN_W, SCREEN_H]} />
            <meshBasicMaterial map={screenTexture} toneMapped={false} />
          </mesh>

          {showLayerCallouts && explodedAmount > 0.25 && (
            <Html position={[0.15, -1.02, 0.42]} center>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectLayer?.('screen');
                }}
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-md transition ${
                  highlightRing('screen')
                    ? 'border-[#F0C77B] bg-[#D6A24C]/30 text-[#F5F2EA]'
                    : 'border-white/20 bg-[#0B1019]/90 text-[#E2E8F0] hover:border-[#D6A24C]/60'
                }`}
              >
                02 شاشة <span className="font-mono-spec">2.8&quot;</span>
              </button>
            </Html>
          )}
        </group>

        {/* ---------------------------------------------------------------- */}
        {/* LAYER 4: 4 SEPARATE OUTER PERIMETER BEZEL BARS (separate perimeter framing) */}
        {/* ---------------------------------------------------------------- */}
        <group ref={bezelRef} name="layer-bezel">
          {/* Top Bar */}
          <RoundedBox
            args={[SCREEN_W + BAR_T * 2, BAR_T, BAR_D]}
            radius={0.016}
            smoothness={3}
            position={[0, SCREEN_H / 2 + BAR_T / 2, 0.432]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={enclosure.bezelHex}
              roughness={enclosure.bezelRoughness}
              metalness={enclosure.bezelMetalness}
            />
          </RoundedBox>
          {/* Bottom Bar */}
          <RoundedBox
            args={[SCREEN_W + BAR_T * 2, BAR_T, BAR_D]}
            radius={0.016}
            smoothness={3}
            position={[0, -SCREEN_H / 2 - BAR_T / 2, 0.432]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={enclosure.bezelHex}
              roughness={enclosure.bezelRoughness}
              metalness={enclosure.bezelMetalness}
            />
          </RoundedBox>
          {/* Left Bar */}
          <RoundedBox
            args={[BAR_T, SCREEN_H, BAR_D]}
            radius={0.016}
            smoothness={3}
            position={[-SCREEN_W / 2 - BAR_T / 2, 0, 0.432]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={enclosure.bezelHex}
              roughness={enclosure.bezelRoughness}
              metalness={enclosure.bezelMetalness}
            />
          </RoundedBox>
          {/* Right Bar */}
          <RoundedBox
            args={[BAR_T, SCREEN_H, BAR_D]}
            radius={0.016}
            smoothness={3}
            position={[SCREEN_W / 2 + BAR_T / 2, 0, 0.432]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={enclosure.bezelHex}
              roughness={enclosure.bezelRoughness}
              metalness={enclosure.bezelMetalness}
            />
          </RoundedBox>

          {showLayerCallouts && explodedAmount > 0.25 && (
            <Html position={[0.0, 1.05, 0.45]} center>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectLayer?.('bezel');
                }}
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-md transition ${
                  highlightRing('bezel')
                    ? 'border-[#F0C77B] bg-[#D6A24C]/30 text-[#F5F2EA]'
                    : 'border-white/20 bg-[#0B1019]/90 text-[#E2E8F0] hover:border-[#D6A24C]/60'
                }`}
              >
                01 الإطار النحاسي
              </button>
            </Html>
          )}
        </group>

        {/* ---------------------------------------------------------------- */}
        {/* LAYER 5: SIDE-CLIPPED STYLUS PEN                                 */}
        {/* ---------------------------------------------------------------- */}
        <group ref={stylusRef} name="layer-stylus" position={[1.27, 0.04, 0.08]}>
          {/* Pen barrel */}
          <mesh castShadow>
            <cylinderGeometry args={[0.042, 0.042, 1.32, 20]} />
            <meshStandardMaterial color={enclosure.bezelHex} roughness={0.28} metalness={0.85} />
          </mesh>
          {/* Matte grip collar */}
          <mesh position={[0, -0.42, 0]}>
            <cylinderGeometry args={[0.045, 0.044, 0.34, 20]} />
            <meshStandardMaterial color="#1A1F28" roughness={0.85} metalness={0.1} />
          </mesh>
          {/* Tapered stylus tip */}
          <mesh position={[0, -0.73, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.042, 0.14, 20]} />
            <meshStandardMaterial color="#111419" roughness={0.7} />
          </mesh>
          {/* Top cap */}
          <mesh position={[0, 0.68, 0]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial color={enclosure.bodyDarkHex} roughness={0.45} metalness={0.5} />
          </mesh>

          {showLayerCallouts && explodedAmount > 0.25 && (
            <Html position={[0.08, -0.92, 0]} center>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectLayer?.('stylus');
                }}
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-md transition ${
                  highlightRing('stylus')
                    ? 'border-[#F0C77B] bg-[#D6A24C]/30 text-[#F5F2EA]'
                    : 'border-white/20 bg-[#0B1019]/90 text-[#E2E8F0] hover:border-[#D6A24C]/60'
                }`}
              >
                05 قلم اللمس
              </button>
            </Html>
          )}
        </group>

        {/* Face-only speech bubble when poked or fed */}
        {screenMode === 'face' && bubbleText && explodedAmount < 0.2 && (
          <Html position={[0, 1.12, 0.45]} center style={{ pointerEvents: 'none' }}>
            <div className="animate-bubble-pop whitespace-nowrap rounded-2xl border border-[#F0C77B]/45 bg-[#0B1019]/92 px-3.5 py-1 text-xs font-bold text-[#F5F2EA] shadow-2xl backdrop-blur-md">
              {bubbleText}
            </div>
          </Html>
        )}
        {/* Non-emotional command toast for Deck / Media / Tasks interactions */}
        {screenMode !== 'face' && toastText && explodedAmount < 0.2 && (
          <Html position={[0, 1.1, 0.45]} center style={{ pointerEvents: 'none' }}>
            <div className="animate-bubble-pop whitespace-nowrap rounded-xl border border-[#14B8A6]/55 bg-[#09111B]/95 px-3.5 py-1 text-xs font-bold text-[#5EEAD4] shadow-xl backdrop-blur-md">
              {toastText}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
};
