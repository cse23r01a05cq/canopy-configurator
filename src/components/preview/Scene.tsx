import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle, Camera, Loader2, RotateCcw } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';

const LazyTent3D = React.lazy(() =>
  import('./Tent3D').then((m) => ({ default: m.Tent3D }))
);

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class ModelErrorBoundary extends Component<
  { children: React.ReactNode; onReset?: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMsg: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMsg: error.message || 'Failed to load 3D GLB model.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-slate-50">
          <AlertTriangle className="w-10 h-10 text-amber-500 mb-3" />
          <h3 className="text-sm font-semibold text-slate-900">3D Model Load Error</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">{this.state.errorMsg}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMsg: '' });
              this.props.onReset?.();
            }}
            className="mt-4 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            Retry Model Load
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

type CameraPreset = 'hero' | 'front' | 'side' | 'top';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [3.9, 2.35, 4.6], target: [0, 1.35, 0] },
  front: { pos: [0, 1.65, 5.4], target: [0, 1.35, 0] },
  side: { pos: [5.4, 1.75, 0.1], target: [0, 1.35, 0] },
  top: { pos: [0.01, 6.2, 1.4], target: [0, 1.2, 0] },
};

const CameraController: React.FC<{
  preset: CameraPreset;
  presetNonce: number;
}> = ({ preset, presetNonce }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const cameraResetTick = useConfiguratorStore((s) => s.cameraResetTick);

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    camera.position.set(...cfg.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...cfg.target);
      controlsRef.current.update();
    }
  }, [preset, presetNonce, cameraResetTick, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={2.4}
      maxDistance={11}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={[0, 1.35, 0]}
    />
  );
};

interface SceneProps {
  onRegister3DSnapshotGetter?: (getter: () => string | null) => void;
}

export const Scene: React.FC<SceneProps> = ({ onRegister3DSnapshotGetter }) => {
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [presetNonce, setPresetNonce] = useState(0);
  const [modelLoaded, setModelLoaded] = useState(false);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modelKey = useConfiguratorStore((s) => s.modelKey);
  const frameOption = useConfiguratorStore((s) => s.frameOption);
  const triggerCameraReset = useConfiguratorStore((s) => s.triggerCameraReset);

  useEffect(() => {
    if (!onRegister3DSnapshotGetter) return;
    onRegister3DSnapshotGetter(() => {
      try {
        return glCanvasRef.current ? glCanvasRef.current.toDataURL('image/png') : null;
      } catch {
        return null;
      }
    });
  }, [onRegister3DSnapshotGetter]);

  const applyPreset = (p: CameraPreset) => {
    setPreset(p);
    setPresetNonce((n) => n + 1);
  };

  const handleResetCamera = () => {
    setPreset('hero');
    triggerCameraReset();
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[540px] bg-gradient-to-b from-slate-100 via-slate-50 to-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      {/* Top Overlay Bar: Status Badge + Camera Presets */}
      <div className="absolute top-3 inset-x-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur border border-slate-200 text-[11px] font-medium text-slate-700 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Interactive 3D Preview
          </span>
          {frameOption === 'light-up-frame' && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50/95 border border-amber-200 text-[11px] font-medium text-amber-800 shadow-sm">
              LED Frame Active
            </span>
          )}
        </div>

        <div className="pointer-events-auto ml-auto flex items-center gap-1 bg-white/90 backdrop-blur border border-slate-200 rounded-xl p-1 shadow-sm">
          {(['hero', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => applyPreset(p)}
              className={`px-2 sm:px-2.5 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                preset === p
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {p === 'hero' ? '3/4' : p}
            </button>
          ))}
          <div className="w-px h-4 bg-slate-200 mx-0.5" />
          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset camera view"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Loading Indicator Overlay */}
      {!modelLoaded && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-50/80 backdrop-blur-sm pointer-events-none">
          <Loader2 className="w-8 h-8 text-slate-700 animate-spin mb-2" />
          <p className="text-xs font-medium text-slate-600">Loading 3D GLB canopy model...</p>
        </div>
      )}

      <div className="w-full h-full">
        <ModelErrorBoundary key={modelKey}>
          <Canvas
            shadows
            dpr={[1, 2]}
            style={{ width: '100%', height: '100%' }}
            gl={{ preserveDrawingBuffer: true, antialias: true, toneMappingExposure: 1.05 }}
            camera={{ position: CAMERA_PRESETS.hero.pos, fov: 40, near: 0.1, far: 100 }}
            onCreated={({ gl }) => {
              glCanvasRef.current = gl.domElement;
              setModelLoaded(true);
            }}
          >
          <color attach="background" args={['#f8fafc']} />

          <ambientLight intensity={frameOption === 'light-up-frame' ? 0.45 : 0.65} />
          <directionalLight
            position={[5, 8, 6]}
            intensity={1.35}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={1}
            shadow-camera-far={22}
            shadow-camera-left={-4}
            shadow-camera-right={4}
            shadow-camera-top={4}
            shadow-camera-bottom={-4}
          />
          <directionalLight position={[-5, 4, -4]} intensity={0.45} />

          <Suspense fallback={null}>
            <Environment preset="city" environmentIntensity={0.45} />
            <LazyTent3D />
            <ContactShadows
              position={[0, 0.002, 0]}
              opacity={0.38}
              scale={8}
              blur={2.1}
              far={4}
            />
          </Suspense>

          {/* Subtle showroom floor grid */}
          <gridHelper args={[10, 20, '#cbd5e1', '#e2e8f0']} position={[0, 0.001, 0]} />

          <CameraController preset={preset} presetNonce={presetNonce} />
        </Canvas>
      </ModelErrorBoundary>
      </div>

      {/* Bottom Hint */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 backdrop-blur border border-slate-200/80 text-[11px] text-slate-500 pointer-events-none">
        <Camera className="w-3.5 h-3.5 text-slate-400" />
        <span>Drag to orbit • Scroll to zoom • Click roof or wall to select section</span>
      </div>
    </div>
  );
};
