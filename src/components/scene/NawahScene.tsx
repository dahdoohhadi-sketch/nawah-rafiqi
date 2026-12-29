import React, { Component, useImperativeHandle, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  type DeckAppId,
  type EnclosurePreset,
  type EnvironmentMode,
  type MediaState,
  type MoodState,
  type PixelPetId,
  type PomoState,
  type ScreenMode,
  type TaskItem,
  type WorldId,
} from '../../types';
import { NawahRafiqiModel } from './NawahRafiqiModel';
import { DeskEnvironment } from './DeskEnvironment';
import { MeasurementStudio } from './MeasurementStudio';

export interface NawahSceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
}

interface NawahSceneProps {
  enclosure: EnclosurePreset;
  world: WorldId;
  pixelPet: PixelPetId;
  screenMode: ScreenMode;
  environmentMode: EnvironmentMode;
  showPhoneComparison: boolean;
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
  explodedAmount: number;
  activeLayerId: string | null;
  showLayerCallouts?: boolean;
  pokeTrigger: number;
  feedTimestamp: number;
  bubbleText: string | null;
  toastText?: string | null;
  onScreenTap: (canvasX: number, canvasY: number) => void;
  onSelectLayer?: (id: string) => void;
  onZoomChange?: (percent: number) => void;
  cameraPreset?: 'hero' | 'exploded' | 'studio';
  reducedMotion?: boolean;
  className?: string;
}

const DEFAULT_DIST = 5.65;
const MIN_DIST = 2.6;
const MAX_DIST = 11.2;

interface SceneInnerProps extends Omit<NawahSceneProps, 'className'> {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

const CameraRig: React.FC<{
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  cameraPreset: 'hero' | 'exploded' | 'studio';
  showPhoneComparison: boolean;
  onZoomChange?: (percent: number) => void;
  lastReportedZoomRef: React.MutableRefObject<number>;
}> = ({ controlsRef, cameraPreset, showPhoneComparison, onZoomChange, lastReportedZoomRef }) => {
  const { camera } = useThree();
  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);
  const prevKeyRef = useRef('');

  useFrame((_, delta) => {
    const key = `${cameraPreset}-${showPhoneComparison ? 'phone' : 'solo'}`;
    if (key !== prevKeyRef.current) {
      prevKeyRef.current = key;
      if (cameraPreset === 'exploded') {
        desiredPosRef.current = new THREE.Vector3(4.7, 2.75, 5.95);
        desiredTargetRef.current = new THREE.Vector3(0.15, 0.9, 0.05);
      } else if (cameraPreset === 'studio') {
        desiredPosRef.current = showPhoneComparison
          ? new THREE.Vector3(1.15, 2.35, 6.85)
          : new THREE.Vector3(1.65, 2.05, 5.4);
        desiredTargetRef.current = showPhoneComparison
          ? new THREE.Vector3(-0.85, 1.35, 0)
          : new THREE.Vector3(0, 0.92, 0);
      } else {
        desiredPosRef.current = new THREE.Vector3(1.1, 1.92, 5.35);
        desiredTargetRef.current = new THREE.Vector3(0, 0.92, 0);
      }
    }

    if (desiredPosRef.current && desiredTargetRef.current && controlsRef.current) {
      const k = 1 - Math.exp(-5.2 * Math.min(delta, 0.05));
      camera.position.lerp(desiredPosRef.current, k);
      controlsRef.current.target.lerp(desiredTargetRef.current, k);
      controlsRef.current.update();
      if (camera.position.distanceTo(desiredPosRef.current) < 0.04) {
        desiredPosRef.current = null;
        desiredTargetRef.current = null;
      }
    }

    if (onZoomChange && controlsRef.current) {
      const dist = camera.position.distanceTo(controlsRef.current.target);
      const pct = Math.round(THREE.MathUtils.clamp((DEFAULT_DIST / dist) * 100, 45, 220));
      if (Math.abs(pct - lastReportedZoomRef.current) >= 2) {
        lastReportedZoomRef.current = pct;
        onZoomChange(pct);
      }
    }
  });

  return null;
};

const SceneInner: React.FC<SceneInnerProps> = (props) => {
  const lastReportedZoomRef = useRef(100);
  const preset = props.cameraPreset ?? (props.explodedAmount > 0.2 ? 'exploded' : props.environmentMode === 'studio' ? 'studio' : 'hero');

  return (
    <>
      <color attach="background" args={['#070A10']} />
      <fog attach="fog" args={['#070A10', 11.5, 24]} />

      {/* Studio softbox lighting + warm brass rim + cool teal fill */}
      <ambientLight intensity={0.42} color="#E2E8F0" />
      <directionalLight
        position={[4.5, 7.2, 5.5]}
        intensity={1.9}
        color="#FFF5E4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[-5.2, 3.8, -3.5]} intensity={0.9} color="#7DD3FC" />
      <pointLight position={[2.8, 2.2, 3.2]} intensity={0.7} color="#F0C77B" distance={8} />

      {/* Procedural HDR-like Lightformer reflections (zero external fetches!) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.72}>
        <Lightformer form="rect" intensity={2.1} color="#FFF8EB" scale={[8, 4, 1]} position={[0, 5, 4]} rotation={[Math.PI / 3, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#D6A24C" scale={[4, 8, 1]} position={[6, 2, 1]} rotation={[0, -Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={1.3} color="#14B8A6" scale={[5, 6, 1]} position={[-6, 2, -1]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer form="ring" intensity={0.9} color="#CBD5E1" scale={10} position={[0, 8, -2]} rotation={[Math.PI / 2, 0, 0]} />
      </Environment>

      <NawahRafiqiModel
        enclosure={props.enclosure}
        world={props.world}
        pixelPet={props.pixelPet}
        screenMode={props.screenMode}
        mood={props.mood}
        xp={props.xp}
        level={props.level}
        deckApp={props.deckApp}
        deckPage={props.deckPage}
        deckFlashIndex={props.deckFlashIndex}
        tasks={props.tasks}
        media={props.media}
        pomo={props.pomo}
        ledColor={props.ledColor}
        explodedAmount={props.explodedAmount}
        activeLayerId={props.activeLayerId}
        showLayerCallouts={Boolean(props.showLayerCallouts)}
        pokeTrigger={props.pokeTrigger}
        feedTimestamp={props.feedTimestamp}
        onScreenTap={props.onScreenTap}
        onSelectLayer={props.onSelectLayer}
        bubbleText={props.bubbleText}
        toastText={props.toastText}
        reducedMotion={props.reducedMotion}
      />

      {props.explodedAmount < 0.15 && props.environmentMode === 'desk' && (
        <DeskEnvironment ledColor={props.ledColor} reducedMotion={props.reducedMotion} />
      )}
      {(props.explodedAmount < 0.15 && props.environmentMode === 'studio') && (
        <MeasurementStudio showPhoneComparison={props.showPhoneComparison} accentHex={props.ledColor} />
      )}

      <ContactShadows
        key={`${props.environmentMode}-${props.showPhoneComparison}-${props.explodedAmount > 0.15}`}
        frames={1}
        resolution={256}
        position={[0, 0.01, 0]}
        opacity={0.58}
        scale={11}
        blur={2.1}
        far={4.2}
        color="#020408"
      />

      <OrbitControls
        ref={props.controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={MIN_DIST}
        maxDistance={MAX_DIST}
        maxPolarAngle={Math.PI * 0.49}
        minPolarAngle={Math.PI * 0.12}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
      />

      <CameraRig
        controlsRef={props.controlsRef}
        cameraPreset={preset}
        showPhoneComparison={props.showPhoneComparison}
        onZoomChange={props.onZoomChange}
        lastReportedZoomRef={lastReportedZoomRef}
      />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={1.0} intensity={0.42} radius={0.6} />
      </EffectComposer>
    </>
  );
};

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-3xl bg-[#0B1019] p-8 text-center">
          <div className="text-3xl">✦</div>
          <p className="text-base font-bold text-[#F5F2EA]">تعذر تشغيل محرك العرض ثلاثي الأبعاد على هذا المتصفح</p>
          <p className="text-sm text-[#94A3B8]">يرجى تفعيل تسريع الرسوميات (WebGL) أو تحديث المتصفح لمعاينة المجسم.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export const NawahScene = React.forwardRef<NawahSceneHandle, NawahSceneProps>((props, ref) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      const dir = new THREE.Vector3().subVectors(ctrl.object.position, ctrl.target);
      const nextLen = Math.max(MIN_DIST, dir.length() * 0.82);
      dir.setLength(nextLen);
      ctrl.object.position.copy(ctrl.target).add(dir);
      ctrl.update();
    },
    zoomOut: () => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      const dir = new THREE.Vector3().subVectors(ctrl.object.position, ctrl.target);
      const nextLen = Math.min(MAX_DIST, dir.length() * 1.22);
      dir.setLength(nextLen);
      ctrl.object.position.copy(ctrl.target).add(dir);
      ctrl.update();
    },
    resetView: () => {
      const ctrl = controlsRef.current;
      if (!ctrl) return;
      ctrl.object.position.set(1.1, 1.92, 5.35);
      ctrl.target.set(0, 0.92, 0);
      ctrl.update();
    },
  }));

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-3xl bg-[#0B1019] p-6 text-center text-sm text-[#94A3B8]">
        تم إعادة ضبط سياق العرض ثلاثي الأبعاد. يرجى تحديث الصفحة.
      </div>
    );
  }

  return (
    <WebGLErrorBoundary>
      <div className={`touch-canvas-container relative h-full w-full ${props.className ?? ''}`}>
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ position: [1.1, 1.92, 5.35], fov: 36, near: 0.1, far: 60 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (ev) => {
              ev.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <SceneInner {...props} controlsRef={controlsRef} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
});

NawahScene.displayName = 'NawahScene';

export default NawahScene;
