import React from 'react';
import { Html, Line, RoundedBox } from '@react-three/drei';

interface MeasurementStudioProps {
  showPhoneComparison: boolean;
  accentHex: string;
}

export const MeasurementStudio: React.FC<MeasurementStudioProps> = ({
  showPhoneComparison,
  accentHex,
}) => {
  const lineCol = '#F0C77B';
  const dimCol = 'rgba(245, 242, 234, 0.9)';

  return (
    <group name="measurement-studio" position={[0, -0.02, 0]}>
      {/* Machined circular turntable display pedestal */}
      <mesh position={[0, -0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.45, 3.65, 0.24, 64]} />
        <meshStandardMaterial color="#121722" roughness={0.42} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.55, 2.58, 64]} />
        <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.35, 3.38, 64]} />
        <meshStandardMaterial color="#D6A24C" roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Architectural width line: 96 mm */}
      <group position={[0, 0.04, 0.98]}>
        <Line points={[[-1.2, 0, 0], [1.2, 0, 0]]} color={lineCol} lineWidth={1.6} />
        <Line points={[[-1.2, -0.08, 0], [-1.2, 0.08, 0]]} color={lineCol} lineWidth={1.6} />
        <Line points={[[1.2, -0.08, 0], [1.2, 0.08, 0]]} color={lineCol} lineWidth={1.6} />
        <Html position={[0, 0.06, 0.14]} center distanceFactor={7}>
          <div className="font-mono-spec whitespace-nowrap rounded-md border border-[#D6A24C]/55 bg-[#090D16]/90 px-2 py-0.5 text-[11px] font-bold text-[#F0C77B] backdrop-blur-md">
            96 mm
          </div>
        </Html>
      </group>

      {/* Architectural height line: 66 mm */}
      <group position={[-1.62, 0.94, 0.06]}>
        <Line points={[[0, -0.825, 0], [0, 0.825, 0]]} color={lineCol} lineWidth={1.6} />
        <Line points={[[-0.08, -0.825, 0], [0.08, -0.825, 0]]} color={lineCol} lineWidth={1.6} />
        <Line points={[[-0.08, 0.825, 0], [0.08, 0.825, 0]]} color={lineCol} lineWidth={1.6} />
        <Html position={[-0.24, 0, 0]} center distanceFactor={7}>
          <div className="font-mono-spec whitespace-nowrap rounded-md border border-[#D6A24C]/55 bg-[#090D16]/90 px-2 py-0.5 text-[11px] font-bold text-[#F0C77B] backdrop-blur-md">
            66 mm
          </div>
        </Html>
      </group>

      {/* Architectural depth line: 38 mm */}
      <group position={[1.56, 0.06, 0]}>
        <Line points={[[0, 0, -0.475], [0, 0, 0.475]]} color="#14B8A6" lineWidth={1.6} />
        <Line points={[[-0.08, 0, -0.475], [0.08, 0, -0.475]]} color="#14B8A6" lineWidth={1.6} />
        <Line points={[[-0.08, 0, 0.475], [0.08, 0, 0.475]]} color="#14B8A6" lineWidth={1.6} />
        <Html position={[0.28, 0.05, 0]} center distanceFactor={7}>
          <div className="font-mono-spec whitespace-nowrap rounded-md border border-[#14B8A6]/60 bg-[#090D16]/90 px-2 py-0.5 text-[11px] font-bold text-[#5EEAD4] backdrop-blur-md">
            38 mm
          </div>
        </Html>
      </group>

      {/* Tilt angle callout: 15° */}
      <group position={[1.38, 1.48, 0.25]}>
        <Line points={[[-0.22, -0.25, 0], [0.16, 0.05, 0]]} color={dimCol} lineWidth={1.2} dashed dashSize={0.05} gapSize={0.04} />
        <Html position={[0.22, 0.14, 0]} center distanceFactor={7}>
          <div className="font-mono-spec whitespace-nowrap rounded-md border border-white/25 bg-[#090D16]/90 px-2 py-0.5 text-[11px] font-bold text-[#F5F2EA] backdrop-blur-md">
            15° TILT
          </div>
        </Html>
      </group>

      {/* Real-scale 6.1" Smartphone Comparison (71.5 x 146.7 x 7.8 mm -> 1.79 x 3.67 x 0.195 units) */}
      {showPhoneComparison && (
        <group position={[-2.95, 1.84, -0.15]} rotation={[0, 0.18, 0]}>
          {/* Phone anodized titanium chassis */}
          <RoundedBox args={[1.79, 3.67, 0.195]} radius={0.22} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial color="#1E2532" roughness={0.28} metalness={0.82} />
          </RoundedBox>
          {/* Phone dark OLED screen face */}
          <RoundedBox args={[1.64, 3.5, 0.02]} radius={0.18} smoothness={3} position={[0, 0, 0.095]}>
            <meshStandardMaterial color="#0A0E15" roughness={0.14} metalness={0.55} />
          </RoundedBox>
          {/* Subtle Dynamic Island */}
          <RoundedBox args={[0.42, 0.1, 0.024]} radius={0.04} smoothness={2} position={[0, 1.54, 0.105]}>
            <meshStandardMaterial color="#020305" roughness={0.4} />
          </RoundedBox>
          {/* Subtle phone UI preview clock bars */}
          <mesh position={[0, 0.92, 0.108]}>
            <planeGeometry args={[0.88, 0.24]} />
            <meshBasicMaterial color="#94A3B8" transparent opacity={0.22} />
          </mesh>
          <mesh position={[0, 0.56, 0.108]}>
            <planeGeometry args={[0.58, 0.08]} />
            <meshBasicMaterial color="#64748B" transparent opacity={0.22} />
          </mesh>
          <Html position={[0, 2.08, 0]} center distanceFactor={7.2}>
            <div className="whitespace-nowrap rounded-lg border border-white/20 bg-[#090D16]/90 px-2.5 py-1 text-[11px] font-bold text-[#F5F2EA] backdrop-blur-md">
              هاتف <span className="font-mono-spec">6.1&quot;</span> للمقارنة
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};
