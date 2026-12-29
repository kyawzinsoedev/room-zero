import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function batchScene(scene: T.Scene, moving?: T.Object3D) {
  const groups = new Map<string, T.Mesh[]>();
  const replaced = new Set<T.BufferGeometry>();
  const excluded = new Set<T.Object3D>();
  moving?.traverse((object) => excluded.add(object));
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || excluded.has(object) || Array.isArray(object.material)) return;
    const key = [object.material.uuid, object.castShadow, object.receiveShadow, Boolean(object.geometry.index)].join(':');
    const meshes = groups.get(key) ?? [];
    meshes.push(object);
    groups.set(key, meshes);
  });
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const copies = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(copies);
    copies.forEach((copy) => copy.dispose());
    if (!geometry) continue;
    const batch = new T.Mesh(geometry, meshes[0].material);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = meshes[0].receiveShadow;
    scene.add(batch);
    for (const mesh of meshes) {
      replaced.add(mesh.geometry);
      mesh.removeFromParent();
    }
  }
  scene.traverse((object) => {
    if (object instanceof T.Mesh) replaced.delete(object.geometry);
  });
  replaced.forEach((geometry) => geometry.dispose());
}

