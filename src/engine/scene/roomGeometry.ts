import type { Quality } from '../../storage/settings';
import * as T from 'three';

type Target = { id: string; position: T.Vector3 };
type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export type RoomPositions = Record<string, number>;

export type RoomBuilder = (scene: T.Scene, quality?: Quality) => {
  rotations?: (positions: RoomPositions) => void;
  release?: () => void;
  targets: Target[];
  hitMeshes: T.Mesh[];
  openExit: () => void;
  update?: (flags: ReadonlySet<string>) => void;
  smoothCamera?: boolean;
  animate?: (step: number, time: number, snap: boolean, idle: boolean) => boolean;
};

export function roomGeometry(scene: T.Scene) {
  const targets: Target[] = [];
  const hitMeshes: T.Mesh[] = [];
  const boxGeometry = new T.BoxGeometry();
  const cylinderGeometry = new T.CylinderGeometry(1, 1, 1, 32);
  const planeGeometry = new T.PlaneGeometry();
  const texture = (draw: Painter, w = 512, h = w) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!, w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  const materials = new Map<string, T.MeshStandardMaterial>();
  const mat = (color: string) => {
    let material = materials.get(color);
    if (!material) {
      material = new T.MeshStandardMaterial({ color, roughness: .83 });
      materials.set(color, material);
    }
    return material;
  };
  const mapped = (draw: Painter, w?: number, h?: number) =>
    new T.MeshStandardMaterial({ map: texture(draw, w, h), roughness: .88 });
  function mesh(geometry: T.BufferGeometry, material: string | T.Material, x: number, y: number, z: number, parent: T.Object3D) {
    const part = new T.Mesh(geometry, typeof material === 'string' ? mat(material) : material);
    part.position.set(x, y, z);
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }
  function box(w: number, h: number, d: number, x: number, y: number, z: number, color: string | T.Material, parent: T.Object3D = scene, shadow = false) {
    const part = mesh(boxGeometry, color, x, y, z, parent);
    part.scale.set(w, h, d);
    part.castShadow = shadow;
    return part;
  }
  function cylinder(r: number, h: number, x: number, y: number, z: number, color: string | T.Material, parent: T.Object3D = scene) {
    const part = mesh(cylinderGeometry, color, x, y, z, parent);
    part.scale.set(r, h, r);
    return part;
  }
  function plane(w: number, h: number, x: number, y: number, z: number, material: T.Material) {
    const part = mesh(planeGeometry, material, x, y, z, scene);
    part.scale.set(w, h, 1);
    return part;
  }
  const group = (x: number, y: number, z: number) => {
    const node = new T.Group();
    node.position.set(x, y, z);
    scene.add(node);
    return node;
  };
  const target = (id: string, x: number, y: number, z: number, object: T.Object3D) => {
    targets.push({ id, position: new T.Vector3(x, y, z) });
    object.traverse((part) => {
      if (part instanceof T.Mesh) {
        part.userData.hotspot = id;
        hitMeshes.push(part);
      }
    });
  };

  return { targets, hitMeshes, texture, mapped, mesh, planeGeometry, box, cylinder, plane, group, target };
}



