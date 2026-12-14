import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { mapAndCloneTentScene } from '../../utils/modelMapping';
import { TENT_MODEL_VARIANTS } from '../../utils/sectionSpecs';
import { renderRoofAtlasCanvas, renderWallCanvas } from '../../utils/textureCompositor';
import type { SectionConfig } from '../../types/configurator';

// Preload primary tent model for snappy first render
useGLTF.preload(TENT_MODEL_VARIANTS['tent-8x8'].url);

interface WallPanelProps {
  width: number;
  height: number;
  position: [number, number, number];
  rotationY: number;
  section: SectionConfig;
  doubleSided: boolean;
  isHalfWall?: boolean;
  onClick?: () => void;
}

const WallPanel3D: React.FC<WallPanelProps> = ({
  width,
  height,
  position,
  rotationY,
  section,
  doubleSided,
  isHalfWall = false,
  onClick,
}) => {
  // Initialize canvas + CanvasTexture synchronously so meshStandardMaterial compiles with USE_MAP from frame 0
  const { offscreenCanvas, texture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = isHalfWall ? 350 : 592;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = section.color || '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { offscreenCanvas: canvas, texture: tex };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHalfWall]);

  useEffect(() => {
    let active = true;
    const updateTex = async () => {
      await renderWallCanvas(section, offscreenCanvas);
      if (!active) return;
      texture.needsUpdate = true;
    };
    void updateTex();
    return () => {
      active = false;
    };
  }, [section, offscreenCanvas, texture]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const backingColor = '#f1f5f9';

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Primary Printed Face (+Z local) */}
      <mesh position={[0, 0, 0.004]} castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          color="#ffffff"
          roughness={0.82}
          metalness={0.02}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Reverse Face (-Z local): printed if double-sided, neutral fabric backing if single-sided */}
      <mesh position={[0, 0, -0.004]} rotation={[0, Math.PI, 0]} castShadow receiveShadow>
        <planeGeometry args={[width, height]} />
        {doubleSided ? (
          <meshStandardMaterial
            key="double-printed"
            map={texture}
            color="#ffffff"
            roughness={0.82}
            metalness={0.02}
            side={THREE.FrontSide}
          />
        ) : (
          <meshStandardMaterial
            key="single-backing"
            color={backingColor}
            roughness={0.9}
            metalness={0.0}
            side={THREE.FrontSide}
          />
        )}
      </mesh>

      {/* Aluminum mounting rail bar for half-walls */}
      {isHalfWall && (
        <mesh position={[0, height / 2 + 0.015, 0]} castShadow>
          <boxGeometry args={[width + 0.04, 0.03, 0.03]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
};

export const Tent3D: React.FC = () => {
  const modelKey = useConfiguratorStore((s) => s.modelKey);
  const frameOption = useConfiguratorStore((s) => s.frameOption);
  const sideWallOption = useConfiguratorStore((s) => s.sideWallOption);
  const halfWallOption = useConfiguratorStore((s) => s.halfWallOption);
  const mirrorRoofToAllSides = useConfiguratorStore((s) => s.mirrorRoofToAllSides);
  const roofSection = useConfiguratorStore((s) => s.sections.roof);
  const frontWallSection = useConfiguratorStore((s) => s.sections.frontWall);
  const leftWallSection = useConfiguratorStore((s) => s.sections.leftWall);
  const rightWallSection = useConfiguratorStore((s) => s.sections.rightWall);
  const halfWallsSection = useConfiguratorStore((s) => s.sections.halfWalls);
  const setActiveSection = useConfiguratorStore((s) => s.setActiveSection);

  const modelUrl = TENT_MODEL_VARIANTS[modelKey].url;
  const gltf = useGLTF(modelUrl);

  const roofCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const roofTextureRef = useRef<THREE.CanvasTexture | null>(null);

  const { root, mapped } = useMemo(() => {
    return mapAndCloneTentScene(gltf.scene, 3.048);
  }, [gltf.scene]);

  // Dispose cloned GLB geometries & materials when switching models or unmounting
  useEffect(() => {
    return () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [root]);

  useEffect(() => {
    return () => {
      roofTextureRef.current?.dispose();
      roofTextureRef.current = null;
    };
  }, []);

  // Toggle Frame visibility and Light-Up Frame material response
  useEffect(() => {
    const showFrame = frameOption !== 'canopy-only';
    for (const node of mapped.frameNodes) {
      node.visible = showFrame;
    }

    const isLightUp = frameOption === 'light-up-frame';
    for (const mat of mapped.metalMaterials) {
      mat.emissive.set(isLightUp ? '#fef3c7' : '#000000');
      mat.emissiveIntensity = isLightUp ? 0.25 : 0;
      mat.needsUpdate = true;
    }
  }, [frameOption, mapped]);

  // Synchronize 2D Roof section -> GLB fabric_Mat CanvasTexture
  useEffect(() => {
    let active = true;
    const applyRoofTexture = async () => {
      const canvas = await renderRoofAtlasCanvas(
        roofSection,
        mirrorRoofToAllSides,
        roofCanvasRef.current ?? undefined
      );
      if (!active) return;
      roofCanvasRef.current = canvas;

      if (!roofTextureRef.current) {
        const tex = new THREE.CanvasTexture(canvas);
        // Critical: GLTF UV coordinates use flipY = false
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        roofTextureRef.current = tex;
      } else {
        roofTextureRef.current.needsUpdate = true;
      }

      for (const mat of mapped.fabricExteriorMaterials) {
        mat.map = roofTextureRef.current;
        mat.color.set('#ffffff');
        mat.roughness = 0.78;
        mat.metalness = 0.02;
        mat.needsUpdate = true;
      }

      for (const mat of mapped.fabricInteriorMaterials) {
        mat.color.set('#f8fafc');
        mat.needsUpdate = true;
      }
    };

    void applyRoofTexture();
    return () => {
      active = false;
    };
  }, [roofSection, mirrorRoofToAllSides, mapped]);

  // Compute exact scaled footprint dimensions from inspected GLB bounds
  const dims = useMemo(() => {
    const s = mapped.normalizedScale;
    const b = mapped.localBounds;
    const widthX = (b.maxX - b.minX) * s;
    const depthZ = (b.maxZ - b.minZ) * s;
    const eaveY = b.eaveY * s;
    const wallHeight = Math.max(1.4, eaveY + 0.08);
    const halfW = widthX * 0.5;
    const halfD = depthZ * 0.5;
    return { s, widthX, depthZ, eaveY, wallHeight, halfW, halfD };
  }, [mapped]);

  const showBackWall = sideWallOption !== 'no-walls';
  const showSideWalls =
    sideWallOption === '3-walls-single' || sideWallOption === '3-walls-double';
  const isSideWallDoubleSided =
    sideWallOption === '1-wall-double' || sideWallOption === '3-walls-double';

  const showHalfWalls = halfWallOption !== 'none';
  const isHalfWallDoubleSided = halfWallOption === 'set-of-2-double';
  const halfWallH = dims.wallHeight * 0.48;

  return (
    <group>
      {/* Supplied GLB Canopy Tent Model */}
      <primitive
        object={root}
        scale={[dims.s, dims.s, dims.s]}
        onClick={(e: { stopPropagation: () => void }) => {
          e.stopPropagation();
          setActiveSection('roof');
        }}
      />

      {/* Light-Up Frame LED Truss Strips & Ambient Canopy Glow */}
      {frameOption === 'light-up-frame' && (
        <group position={[0, dims.eaveY + 0.04, 0]}>
          <pointLight position={[0, 0.35, 0]} intensity={2.2} distance={6} color="#fff7ed" />
          {[
            { pos: [0, 0, dims.halfD - 0.08] as [number, number, number], rot: 0, len: dims.widthX - 0.2 },
            { pos: [0, 0, -dims.halfD + 0.08] as [number, number, number], rot: 0, len: dims.widthX - 0.2 },
            { pos: [dims.halfW - 0.08, 0, 0] as [number, number, number], rot: Math.PI / 2, len: dims.depthZ - 0.2 },
            { pos: [-dims.halfW + 0.08, 0, 0] as [number, number, number], rot: Math.PI / 2, len: dims.depthZ - 0.2 },
          ].map((bar, idx) => (
            <mesh key={idx} position={bar.pos} rotation={[0, bar.rot, 0]}>
              <boxGeometry args={[bar.len, 0.028, 0.028]} />
              <meshStandardMaterial
                color="#fffbeb"
                emissive="#fde68a"
                emissiveIntensity={2.4}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Subtle Canopy-Only Reference Shadow Frame Guide when Frame is Removed */}
      {frameOption === 'canopy-only' && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[dims.halfW * 1.32, dims.halfW * 1.36, 4]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.35} />
        </mesh>
      )}

      {/* Back Wall (Main Backdrop) */}
      {showBackWall && (
        <WallPanel3D
          width={dims.widthX - 0.08}
          height={dims.wallHeight}
          position={[0, dims.wallHeight / 2, -dims.halfD + 0.04]}
          rotationY={0}
          section={frontWallSection}
          doubleSided={isSideWallDoubleSided}
          onClick={() => setActiveSection('frontWall')}
        />
      )}

      {/* Left & Right Full Side Walls (3-Wall Kits) — exterior-facing primary print */}
      {showSideWalls && (
        <>
          <WallPanel3D
            width={dims.depthZ - 0.08}
            height={dims.wallHeight}
            position={[-dims.halfW + 0.04, dims.wallHeight / 2, 0]}
            rotationY={-Math.PI / 2}
            section={leftWallSection}
            doubleSided={isSideWallDoubleSided}
            onClick={() => setActiveSection('leftWall')}
          />
          <WallPanel3D
            width={dims.depthZ - 0.08}
            height={dims.wallHeight}
            position={[dims.halfW - 0.04, dims.wallHeight / 2, 0]}
            rotationY={Math.PI / 2}
            section={rightWallSection}
            doubleSided={isSideWallDoubleSided}
            onClick={() => setActiveSection('rightWall')}
          />
        </>
      )}

      {/* Set of 2 Half Walls: placed on Left/Right bays, or Front Counter Wings if 3 full walls are active */}
      {showHalfWalls && !showSideWalls && (
        <>
          <WallPanel3D
            width={dims.depthZ - 0.1}
            height={halfWallH}
            position={[-dims.halfW + 0.04, halfWallH / 2, 0]}
            rotationY={-Math.PI / 2}
            section={halfWallsSection}
            doubleSided={isHalfWallDoubleSided}
            isHalfWall
            onClick={() => setActiveSection('halfWalls')}
          />
          <WallPanel3D
            width={dims.depthZ - 0.1}
            height={halfWallH}
            position={[dims.halfW - 0.04, halfWallH / 2, 0]}
            rotationY={Math.PI / 2}
            section={halfWallsSection}
            doubleSided={isHalfWallDoubleSided}
            isHalfWall
            onClick={() => setActiveSection('halfWalls')}
          />
        </>
      )}

      {showHalfWalls && showSideWalls && (
        <>
          <WallPanel3D
            width={(dims.widthX - 0.24) * 0.42}
            height={halfWallH}
            position={[-(dims.halfW - (dims.widthX - 0.24) * 0.21 - 0.05), halfWallH / 2, dims.halfD - 0.04]}
            rotationY={0}
            section={halfWallsSection}
            doubleSided={isHalfWallDoubleSided}
            isHalfWall
            onClick={() => setActiveSection('halfWalls')}
          />
          <WallPanel3D
            width={(dims.widthX - 0.24) * 0.42}
            height={halfWallH}
            position={[dims.halfW - (dims.widthX - 0.24) * 0.21 - 0.05, halfWallH / 2, dims.halfD - 0.04]}
            rotationY={0}
            section={halfWallsSection}
            doubleSided={isHalfWallDoubleSided}
            isHalfWall
            onClick={() => setActiveSection('halfWalls')}
          />
        </>
      )}
    </group>
  );
};
