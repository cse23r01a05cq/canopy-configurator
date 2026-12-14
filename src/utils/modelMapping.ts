import * as THREE from 'three';

export interface MappedTentScene {
  fabricMeshes: THREE.Mesh[];
  fabricExteriorMaterials: THREE.MeshStandardMaterial[];
  fabricInteriorMaterials: THREE.MeshStandardMaterial[];
  frameNodes: THREE.Object3D[];
  metalMaterials: THREE.MeshStandardMaterial[];
  /** Normalized scale applied so footprint spans targetWidth meters */
  normalizedScale: number;
  /** Bounds in local (pre-scale) model coordinates */
  localBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    eaveY: number;
  };
}

/**
 * Reusable GLB node and material mapper.
 *
 * Inspected GLB structures across the supplied models:
 * - Tent_8_8.glb: nodes [fabric, leg, mechanism], materials [Inner_fabric, fabric_Mat, Metal_mat]
 * - Tent 6.5_6.5.glb: nodes [fabric, leg, mechanism], materials [fabric_Mat, Inner_fabric, Metal_mat]
 * - Tent_5_5.glb: nodes [fabric, leg5, mechanism3], materials [fabric_Mat, Inner_fabric, Metal_mat]
 *
 * This mapper handles material/node order variations by matching role patterns and
 * cloning materials per component instance so multiple viewers or resets never mutate
 * shared GLTF cache state.
 */
export function mapAndCloneTentScene(
  sourceScene: THREE.Object3D,
  targetFootprintMeters = 3.048
): { root: THREE.Group; mapped: MappedTentScene } {
  const root = sourceScene.clone(true) as THREE.Group;

  const fabricMeshes: THREE.Mesh[] = [];
  const fabricExteriorMaterials: THREE.MeshStandardMaterial[] = [];
  const fabricInteriorMaterials: THREE.MeshStandardMaterial[] = [];
  const frameNodes: THREE.Object3D[] = [];
  const metalMaterials: THREE.MeshStandardMaterial[] = [];

  const clonedMaterialMap = new Map<THREE.Material, THREE.Material>();

  const cloneMat = (mat: THREE.Material): THREE.Material => {
    const existing = clonedMaterialMap.get(mat);
    if (existing) return existing;
    const cloned = mat.clone();
    clonedMaterialMap.set(mat, cloned);
    return cloned;
  };

  root.traverse((obj) => {
    const lowerName = (obj.name || '').toLowerCase();

    if (lowerName.startsWith('leg') || lowerName.startsWith('mechanism')) {
      frameNodes.push(obj);
    }

    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Some supplied GLBs (Tent_5_5, Tent 6.5_6.5) carry COLOR_0..2 attributes that darken/tint
      // base textures unpredictably when baseColorTexture is replaced. Strip vertex colors on fabric
      // so dynamic CanvasTextures display true colors.
      const isFabricNode = lowerName.includes('fabric');
      if (isFabricNode && mesh.geometry) {
        mesh.geometry = mesh.geometry.clone();
        if (mesh.geometry.attributes.color) {
          mesh.geometry.deleteAttribute('color');
        }
        fabricMeshes.push(mesh);
      }

      const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const nextMats = rawMats.map((m) => {
        if (!m) return m;
        const cloned = cloneMat(m) as THREE.MeshStandardMaterial;
        const matName = (cloned.name || '').toLowerCase();

        if (matName.includes('inner')) {
          cloned.side = THREE.DoubleSide;
          if (!fabricInteriorMaterials.includes(cloned)) {
            fabricInteriorMaterials.push(cloned);
          }
        } else if (matName.includes('fabric')) {
          cloned.side = THREE.DoubleSide;
          cloned.vertexColors = false;
          if (!fabricExteriorMaterials.includes(cloned)) {
            fabricExteriorMaterials.push(cloned);
          }
        } else if (matName.includes('metal') || !isFabricNode) {
          if (!metalMaterials.includes(cloned)) {
            metalMaterials.push(cloned);
          }
        }
        return cloned;
      });

      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
    }
  });

  // Compute raw bounding box for centering & scaling
  root.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  fullBox.getSize(size);
  const center = new THREE.Vector3();
  fullBox.getCenter(center);

  // Center X and Z at origin, rest bottom (min.y) cleanly at y = 0
  root.position.set(-center.x, -fullBox.min.y, -center.z);
  root.updateMatrixWorld(true);

  const horizontalSpan = Math.max(size.x, size.z, 0.001);
  const normalizedScale = targetFootprintMeters / horizontalSpan;

  // Determine eave height from fabric bounding box bottom
  let eaveY = fullBox.min.y + size.y * 0.46;
  if (fabricMeshes.length > 0) {
    const fabricBox = new THREE.Box3();
    fabricMeshes.forEach((fm) => fabricBox.expandByObject(fm));
    eaveY = fabricBox.min.y - fullBox.min.y;
  }

  return {
    root,
    mapped: {
      fabricMeshes,
      fabricExteriorMaterials,
      fabricInteriorMaterials,
      frameNodes,
      metalMaterials,
      normalizedScale,
      localBounds: {
        minX: fullBox.min.x - center.x,
        maxX: fullBox.max.x - center.x,
        minY: 0,
        maxY: size.y,
        minZ: fullBox.min.z - center.z,
        maxZ: fullBox.max.z - center.z,
        eaveY,
      },
    },
  };
}
