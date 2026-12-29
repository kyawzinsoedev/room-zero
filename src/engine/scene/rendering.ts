import * as T from 'three';
import type { Quality } from '../../storage/settings';

export const renderProfiles = {
  low: { scale: .72, maxRatio: 1, shadow: 0, dust: 22, fps: 22 },
  medium: { scale: .94, maxRatio: 1.5, shadow: 768, dust: 56, fps: 30 },
  high: { scale: 1, maxRatio: 1.9, shadow: 1536, dust: 92, fps: 48 },
};

export function createRoomRenderer(quality: Quality, scene?: T.Scene) {
  const profile = renderProfiles[quality];
  const renderer = new T.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'low-power' });
  const mobile = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(profile.scale * Math.min(window.devicePixelRatio || 1, mobile ? Math.min(profile.maxRatio, 1.35) : profile.maxRatio));
  renderer.shadowMap.enabled = profile.shadow > 0;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.domElement.dataset.quality = quality;
  scene?.traverse((object) => {
    if (object instanceof T.DirectionalLight && object.castShadow) {
      object.shadow.mapSize.set(profile.shadow, profile.shadow);
    }
  });
  return renderer;
}

export function disposeRoom(scene: T.Scene, renderer?: T.WebGLRenderer) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  scene.traverse((object) => {
    if (object instanceof T.Mesh || object instanceof T.Points) {
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
        if (material.map instanceof T.Texture) textures.add(material.map);
      }
    }
    if (object instanceof T.DirectionalLight || object instanceof T.PointLight || object instanceof T.SpotLight) {
      object.shadow.dispose();
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  if (!renderer) return;
  renderer.dispose();
  renderer.forceContextLoss();
  renderer.domElement.remove();
}
