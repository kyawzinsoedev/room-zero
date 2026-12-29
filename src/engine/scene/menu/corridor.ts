import * as T from 'three';
import type { Quality } from '../../../storage/settings';
import { renderProfiles } from '../rendering';
import { batchScene } from './batchScene';

const depth = -9.55;

function noise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function grain(wood: boolean) {
  return paint(128, 256, (ctx) => {
    const random = noise(wood ? 27305 : 17);
    ctx.fillStyle = wood ? '#806653' : '#888079';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 2500; i++) {
      const x = random() * 128, y = random() * 256, size = random();
      ctx.fillStyle = random() > .57 ? 'rgba(244,208,163,.13)' : 'rgba(17,14,19,.16)';
      ctx.fillRect(x, y, wood ? .5 + size * 2 : 1 + size * 6, wood ? 8 + size * 63 : 1 + size * 5);
    }
    const shade = ctx.createLinearGradient(0, 0, 128, 128);
    shade.addColorStop(0, '#15121868');
    shade.addColorStop(.48, '#11101400');
    shade.addColorStop(1, '#130f174c');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 256);
  });
}

function aura() {
  return paint(128, 128, (ctx) => {
    const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, '#ffdd9db5');
    light.addColorStop(.35, '#e48b3f46');
    light.addColorStop(1, '#c9622300');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 128, 128);
  });
}

export function buildCorridor(scene: T.Scene, quality: Quality) {
  scene.background = new T.Color('#151518');
  scene.fog = new T.FogExp2('#191719', .041);

  const rock = grain(false);
  const wood = grain(true);
  const glow = aura();
  const stone = [0x77747a, 0x63626a, 0x6d6564].map((color) =>
    new T.MeshStandardMaterial({ color, map: rock, roughness: .97 }));
  const joints = new T.MeshStandardMaterial({ color: 0x191820, roughness: 1 });
  const trim = new T.MeshStandardMaterial({ color: 0x8d8176, map: rock, roughness: .81 });
  const walnut = new T.MeshStandardMaterial({ color: 0x69514d, map: wood, roughness: .88 });
  const panels = new T.MeshStandardMaterial({ color: 0x453330, map: wood, roughness: .88 });
  const edge = new T.MeshStandardMaterial({ color: 0x8c6550, map: wood, roughness: .78 });
  const brass = new T.MeshStandardMaterial({ color: 0xa07547, metalness: .52, roughness: .5 });
  const blackMetal = new T.MeshStandardMaterial({ color: 0x2a272b, metalness: .55, roughness: .67 });
  const lamp = new T.MeshBasicMaterial({ color: '#ffd898' });
  const seam = new T.MeshBasicMaterial({ color: '#ffae59' });
  const halo = new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const box = new T.BoxGeometry(1, 1, 1);
  const plane = new T.PlaneGeometry(1, 1);
  const ball = new T.SphereGeometry(1, 10, 7);

  function block(parent: T.Object3D, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function arch(parent: T.Object3D, material: T.Material, radius: number, breadth: number, height: number, z: number) {
    const bands = new T.Mesh(new T.TorusGeometry(radius, breadth, 5, 24, Math.PI), material);
    bands.position.set(0, height, z);
    bands.receiveShadow = true;
    parent.add(bands);
  }

  block(scene, joints, 0, -.15, .3, 8.7, .25, 23);
  block(scene, joints, 0, 6.1, .3, 8.7, .3, 23);
  for (const x of [-4.35, 4.35]) block(scene, joints, x, 3, .3, .23, 6.1, 23);
  block(scene, joints, 0, 3, depth - .2, 8.7, 6.1, .4);
  const random = noise(789);
  for (let row = 0; row < 9; row++) {
    for (let course = 0; course < 14; course++) {
      const z = -10 + course * 1.6 + (row % 2) * .8;
      const y = .34 + row * .66;
      const material = stone[Math.floor(random() * stone.length)];
      for (const x of [-4.21, 4.21]) block(scene, material, x, y, z, .15, .63, 1.57);
    }
    for (let course = 0; course < 6; course++) {
      const x = -3.85 + course * 1.48 + (row % 2) * .67;
      block(scene, stone[(row + course) % 3], x, .34 + row * .66, depth, 1.46, .63, .19);
    }
  }
  for (let i = 0; i < 15; i++) {
    for (let j = 0; j < 6; j++) {
      const tile = block(scene, stone[Math.floor(random() * 3)], (j - 2.5) * 1.42, -.05, -9.7 + i * 1.48, 1.39, .095, 1.45);
      tile.rotation.y = (random() - .5) * .007;
    }
  }
  for (const x of [-4.03, 4.03]) {
    block(scene, trim, x, .24, .4, .24, .28, 22);
    block(scene, trim, x, 5.71, .4, .25, .27, 22);
    block(scene, trim, x * .89, .005, .4, .07, .03, 22);
  }
  for (const z of [-8.7, -4.5, -.3, 3.9, 8.1]) {
    block(scene, joints, 0, 5.7, z, 8.35, .42, .47);
    block(scene, trim, 0, 5.48, z, 8.4, .095, .52);
    for (const x of [-3.99, 3.99]) {
      block(scene, trim, x, 2.68, z, .31, 5.1, .32);
      block(scene, stone[2], x, 2.63, z, .38, 4.71, .38);
      for (const y of [.25, 5.11]) block(scene, trim, x, y, z, .54, .27, .51);
    }
  }

  function doorway(x: number, z: number, rotation: number, central = false) {
    const frame = new T.Group();
    frame.position.set(x, 0, z);
    frame.rotation.y = rotation;
    frame.scale.setScalar(central ? 1.18 : .81);
    scene.add(frame);
    const width = 2.12;
    block(frame, joints, 0, 1.85, -.035, 2.73, 3.71, .22);
    for (const side of [-1, 1]) {
      block(frame, trim, side * 1.19, 1.59, .095, .34, 3.1, .4);
      block(frame, blackMetal, side * 1.02, 1.6, .31, .085, 3.18, .095);
      block(frame, trim, side * 1.19, .21, .13, .52, .36, .49);
      block(frame, trim, side * 1.19, 3.09, .145, .43, .19, .46);
    }
    arch(frame, trim, 1.18, .128, 3.11, .115);
    arch(frame, blackMetal, 1.06, .039, 3.11, .314);
    block(frame, trim, 0, 4.29, .21, .32, .26, .37);
    block(frame, trim, 0, .045, .22, 2.57, .1, .68);
    if (central) {
      block(frame, seam, 0, 1.45, .155, width, 2.88, .027);
      block(frame, blackMetal, 0, 2.99, .236, width, .15, .05);
      const spill = new T.Mesh(plane, halo);
      spill.position.set(0, .032, 2.01);
      spill.rotation.x = -Math.PI / 2;
      spill.scale.set(3.5, 5.7, 1);
      frame.add(spill);
    }

    // The middle leaf stays separate from the batched masonry so it can swing inward.
    const pivot = new T.Group();
    pivot.position.set(-width / 2, .08, .28);
    const leaf = new T.Group();
    leaf.position.x = width / 2;
    pivot.add(leaf);
    block(leaf, walnut, -.016, 1.51, .062, width - .055, 3.02, .125);
    for (const y of [.76, 2.08]) {
      block(leaf, edge, 0, y, .134, 1.71, 1.03, .063);
      block(leaf, panels, 0, y, .173, 1.52, .86, .058);
      for (const x of [-.71, .71]) block(leaf, edge, x, y, .211, .036, .83, .027);
    }
    for (const x of [-.94, .94]) block(leaf, edge, x, 1.52, .135, .07, 2.95, .055);
    block(leaf, brass, .81, 1.38, .178, .125, .29, .032);
    const knob = new T.Mesh(ball, brass);
    knob.position.set(.81, 1.43, .239);
    knob.scale.set(.074, .074, .069);
    leaf.add(knob);
    if (central) {
      const plateMap = paint(256, 128, (ctx) => {
        ctx.fillStyle = '#684324';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = '#f1c17f';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, 240, 112);
        ctx.fillStyle = '#ffebbf';
        ctx.font = 'bold 77px Georgia';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('00', 128, 66);
      });
      const plate = new T.Mesh(plane, new T.MeshBasicMaterial({ map: plateMap }));
      plate.position.set(0, 2.8, .149);
      plate.scale.set(.70, .35, 1);
      leaf.add(plate);
    } else {
      block(leaf, brass, 0, 2.73, .144, .28, .12, .028);
    }
    frame.add(pivot);
    leaf.traverse((child) => { if (child instanceof T.Mesh) child.castShadow = quality !== 'low'; });
    return pivot;
  }

  for (const x of [-4, 4]) {
    const turn = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    for (const z of [-6.55, -2.23, 2.05]) doorway(x, z, turn);
    for (const z of [-4.65, -.34, 4]) {
      block(scene, blackMetal, x, 3.37, z, .28, .56, .31);
      block(scene, brass, x * .95, 3.37, z, .15, .46, .34);
      block(scene, lamp, x * .938, 3.37, z, .08, .33, .23);
      const flare = new T.Mesh(plane, halo);
      flare.position.set(x * .918, 3.37, z);
      flare.rotation.y = turn;
      flare.scale.set(.91, 1.1, 1);
      scene.add(flare);
      const wallLight = new T.PointLight('#f4a955', quality === 'low' ? 6 : 9, 4.7, 2);
      wallLight.position.set(x * .88, 3.42, z + .04);
      scene.add(wallLight);
    }
  }

  const central = doorway(0, depth + .25, 0, true);
  const marks = paint(256, 128, (ctx) => {
    ctx.strokeStyle = '#bca69096';
    ctx.lineWidth = 1.7;
    for (const x of [43, 201]) {
      ctx.beginPath();
      ctx.arc(x, 62, 19, Math.PI * .12, Math.PI * 1.85);
      ctx.moveTo(x - 27, 77);
      ctx.lineTo(x + 22, 50);
      ctx.stroke();
      ctx.strokeRect(x - 12, 51, 18, 18);
    }
  });
  const faded = new T.Mesh(plane, new T.MeshBasicMaterial({ map: marks, transparent: true, opacity: .48, depthWrite: false }));
  faded.position.set(0, 4.42, depth + .14);
  faded.scale.set(6.9, 1.35, 1);
  scene.add(faded);

  const fill = new T.HemisphereLight('#b7bedb', '#675046', 1.26);
  const moon = new T.DirectionalLight('#b7c7ee', 1.67);
  moon.position.set(-2, 7.75, 4);
  moon.target.position.set(0, 2, -6);
  moon.castShadow = quality !== 'low';
  Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: .4, far: 25 });
  moon.shadow.normalBias = .017;
  scene.add(fill, moon, moon.target);
  const threshold = new T.PointLight('#ff9f42', 10, 10, 2);
  threshold.position.set(0, .35, depth + 1.01);
  scene.add(threshold);
  const warmFill = new T.PointLight('#ffb869', 25, 7, 2);
  warmFill.position.set(.22, 3.15, depth + 2.2);
  scene.add(warmFill);

  batchScene(scene, central);

  let drift: T.Points<T.BufferGeometry, T.PointsMaterial> | undefined;
  const dustCount = renderProfiles[quality].dust;
  if (quality !== 'low') {
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = (random() - .5) * 7;
      positions[i * 3 + 1] = .3 + random() * 4.8;
      positions[i * 3 + 2] = -9 + random() * 15;
    }
    const particles = new T.BufferGeometry();
    particles.setAttribute('position', new T.BufferAttribute(positions, 3));
    drift = new T.Points(particles, new T.PointsMaterial({
      size: .075, color: '#f1c79d', map: glow, transparent: true, depthWrite: false, opacity: .48,
    }));
    scene.add(drift);
  }

  return { door: central, threshold, drift };
}
