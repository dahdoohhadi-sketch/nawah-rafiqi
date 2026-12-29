import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { createWalnutDeskTexture } from './proceduralTextures';

interface DeskEnvironmentProps {
  ledColor: string;
  reducedMotion?: boolean;
}

export const DeskEnvironment: React.FC<DeskEnvironmentProps> = ({ ledColor, reducedMotion = false }) => {
  const walnutTexture = useMemo(() => createWalnutDeskTexture(), []);
  const steamGroupRef = useRef<THREE.Group>(null);
  const stripMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => {
    return () => {
      walnutTexture.dispose();
    };
  }, [walnutTexture]);

  // Mechanical keyboard keycap layout coordinates
  const keys = useMemo(() => {
    const arr: { x: number; z: number; w: number; accent: boolean }[] = [];
    const rows = [
      { z: -0.32, count: 11, wide: false },
      { z: -0.1, count: 11, wide: false },
      { z: 0.12, count: 10, wide: false },
      { z: 0.34, count: 5, wide: true },
    ];
    rows.forEach((row, rIdx) => {
      if (row.wide) {
        arr.push({ x: -1.18, z: row.z, w: 0.28, accent: false });
        arr.push({ x: -0.82, z: row.z, w: 0.28, accent: false });
        arr.push({ x: 0, z: row.z, w: 1.18, accent: true }); // spacebar
        arr.push({ x: 0.82, z: row.z, w: 0.28, accent: false });
        arr.push({ x: 1.18, z: row.z, w: 0.28, accent: false });
      } else {
        const spacing = 0.26;
        const startX = -((row.count - 1) * spacing) / 2;
        for (let i = 0; i < row.count; i++) {
          arr.push({
            x: startX + i * spacing,
            z: row.z,
            w: 0.21,
            accent: (rIdx === 0 && i === 0) || (rIdx === 1 && i === row.count - 1),
          });
        }
      }
    });
    return arr;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (reducedMotion) return;
    if (steamGroupRef.current) {
      steamGroupRef.current.children.forEach((child, i) => {
        const phase = (t * 0.45 + i * 0.33) % 1;
        child.position.y = 0.48 + phase * 0.56;
        child.position.x = Math.sin(t * 1.4 + i * 2.1) * 0.06;
        child.position.z = Math.cos(t * 1.1 + i * 1.7) * 0.04;
        const s = 0.65 + phase * 0.9;
        child.scale.setScalar(s);
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(phase * Math.PI) * 0.26;
      });
    }
    if (stripMatRef.current) {
      stripMatRef.current.emissiveIntensity = 1.6 + Math.sin(t * 1.8) * 0.25;
    }
  });

  return (
    <group name="desk-environment" position={[0, -0.02, 0]}>
      {/* Dark walnut wood desktop */}
      <mesh position={[0, -0.18, -0.35]} receiveShadow>
        <boxGeometry args={[12.5, 0.32, 6.8]} />
        <meshStandardMaterial
          map={walnutTexture}
          roughness={0.62}
          metalness={0.04}
        />
      </mesh>

      {/* Dark charcoal felt desk mat */}
      <RoundedBox args={[7.2, 0.036, 3.6]} radius={0.016} smoothness={2} position={[0, 0.0, 0.3]} receiveShadow>
        <meshStandardMaterial color="#151922" roughness={0.94} metalness={0.02} />
      </RoundedBox>

      {/* Subtle stitched brass mat edge accent */}
      <mesh position={[0, 0.019, 2.04]}>
        <boxGeometry args={[7.0, 0.004, 0.012]} />
        <meshStandardMaterial color="#D6A24C" roughness={0.5} metalness={0.7} />
      </mesh>

      {/* Mood-synced rear ambient LED light strip */}
      <mesh position={[0, 0.14, -2.55]}>
        <boxGeometry args={[7.4, 0.08, 0.08]} />
        <meshStandardMaterial
          ref={stripMatRef}
          color={ledColor}
          emissive={ledColor}
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, 0.85, -2.2]} color={ledColor} intensity={3.8} distance={7.5} decay={2} />

      {/* Mechanical backlit keyboard resting slightly forward & left-skewed */}
      <group position={[-1.45, 0.05, 1.55]} rotation={[0.04, 0.12, 0]}>
        <RoundedBox args={[3.2, 0.14, 1.12]} radius={0.04} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#1B202B" roughness={0.52} metalness={0.45} />
        </RoundedBox>
        {/* Subtle key glow underplate */}
        <mesh position={[0, 0.072, 0]}>
          <boxGeometry args={[2.98, 0.012, 0.92]} />
          <meshStandardMaterial
            color={ledColor}
            emissive={ledColor}
            emissiveIntensity={0.65}
            roughness={0.4}
          />
        </mesh>
        {keys.map((k, idx) => (
          <RoundedBox
            key={idx}
            args={[k.w, 0.085, 0.17]}
            radius={0.02}
            smoothness={2}
            position={[k.x, 0.115, k.z]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={k.accent ? '#2B3242' : '#141821'}
              roughness={0.6}
              metalness={0.18}
            />
          </RoundedBox>
        ))}
      </group>

      {/* Ceramic coffee mug on the right side with animated steam */}
      <group position={[2.25, 0.02, 0.65]}>
        {/* Coaster */}
        <mesh position={[0, 0.018, 0]} receiveShadow>
          <cylinderGeometry args={[0.46, 0.48, 0.036, 32]} />
          <meshStandardMaterial color="#3A281E" roughness={0.8} />
        </mesh>
        {/* Mug body */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.28, 0.52, 32]} />
          <meshStandardMaterial color="#E9E3D8" roughness={0.34} metalness={0.05} />
        </mesh>
        {/* Coffee liquid */}
        <mesh position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.27, 28]} />
          <meshStandardMaterial color="#2C160C" roughness={0.15} metalness={0.2} />
        </mesh>
        {/* Handle */}
        <mesh position={[0.32, 0.29, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.14, 0.036, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#E9E3D8" roughness={0.34} />
        </mesh>
        {/* Animated rising steam rings */}
        <group ref={steamGroupRef}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0.52 + i * 0.14, 0]}>
              <sphereGeometry args={[0.095, 12, 12]} />
              <meshBasicMaterial color="#F5F2EA" transparent opacity={0.18} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Small matte desktop speaker accent back-left */}
      <group position={[-2.95, 0.56, -1.05]} rotation={[0, 0.38, 0]}>
        <RoundedBox args={[0.96, 1.12, 0.92]} radius={0.08} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color="#161A22" roughness={0.72} metalness={0.15} />
        </RoundedBox>
        <mesh position={[0, 0.12, 0.465]}>
          <torusGeometry args={[0.28, 0.025, 16, 32]} />
          <meshStandardMaterial color="#D6A24C" roughness={0.32} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0.12, 0.458]}>
          <circleGeometry args={[0.26, 32]} />
          <meshStandardMaterial color="#0A0D12" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};
